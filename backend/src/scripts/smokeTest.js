import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';

// Nonaktifkan pengiriman eksternal Fonnte selama smoke test agar deterministik dan tidak mengirim pesan ke nomor uji.
process.env.FONNTE_ENABLED = 'false';

const { default: app } = await import('../app.js');
const { pool } = await import('../config/database.js');
const { default: env } = await import('../config/env.js');

let server;
let baseUrl;

function assertEnvelope(body, expectedSuccess) {
  assert.equal(typeof body, 'object');
  assert.equal(body.success, expectedSuccess);
  assert.equal(typeof body.message, 'string');
  assert.ok('data' in body);
  assert.ok('meta' in body);
  if (!expectedSuccess) {
    assert.equal(body.data, null);
  }
}

async function api(pathname, options = {}) {
  const res = await fetch(`${baseUrl}${pathname}`, options);
  const body = await res.json();
  return { status: res.status, body };
}

function buildUploadForm(filename, mimeType, sizeBytes) {
  const form = new FormData();
  const content = new Uint8Array(sizeBytes).fill(65);
  const blob = new Blob([content], { type: mimeType });
  form.append('file', blob, filename);
  return form;
}

async function cleanupTestArtifacts(testEmail, createdRegNumber, createdFaqId, originalSchedule) {
  if (createdRegNumber) {
    await pool.execute('DELETE FROM applicants WHERE registration_number = ?', [createdRegNumber]);
    await fs.rm(path.join(env.uploadDir, createdRegNumber), { recursive: true, force: true });
  }
  if (testEmail) {
    await pool.execute('DELETE FROM users WHERE email = ?', [testEmail]);
  }
  if (createdFaqId) {
    await pool.execute('DELETE FROM faqs WHERE id = ?', [createdFaqId]);
  }
  if (originalSchedule) {
    await pool.execute(
      'UPDATE ppdb_schedules SET phase_name = ?, date_label = ?, schedule_status = ?, is_current = ? WHERE id = ?',
      [
        originalSchedule.fase,
        originalSchedule.tanggal,
        originalSchedule.status,
        originalSchedule.current ? 1 : 0,
        originalSchedule.id,
      ]
    );
  }
}

async function runSmokeTests() {
  const testEmail = 'smoke.parent@test.id';
  let createdRegNumber = null;
  let createdFaqId = null;
  let originalSchedule = null;

  await new Promise((resolve) => {
    server = app.listen(0, () => {
      const address = server.address();
      baseUrl = `http://127.0.0.1:${address.port}/api/v1`;
      resolve();
    });
  });

  try {
    await pool.execute('DELETE FROM users WHERE email = ?', [testEmail]);

    // 1. Health & 404
    const health = await api('/health');
    assert.equal(health.status, 200);
    assertEnvelope(health.body, true);
    assert.equal(health.body.data.database, 'connected');

    const notFound = await api('/tidak-ada');
    assert.equal(notFound.status, 404);
    assertEnvelope(notFound.body, false);

    // 2. Public endpoints
    const pubInfo = await api('/public/ppdb-info');
    assert.equal(pubInfo.status, 200);
    assertEnvelope(pubInfo.body, true);
    assert.equal(pubInfo.body.data.programs.length, 3);
    assert.equal(pubInfo.body.data.schedules.length, 6);
    assert.equal(pubInfo.body.data.faqs.length, 6);
    originalSchedule = pubInfo.body.data.schedules[1];

    for (const ep of ['/public/programs', '/public/schedules', '/public/requirements', '/public/faqs']) {
      const r = await api(ep);
      assert.equal(r.status, 200);
      assertEnvelope(r.body, true);
    }

    // 3. Auth Register, Duplicate 409, Login, Me, Security check (no password_hash)
    const regRes = await api('/auth/register', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        namaWali: 'Siti Smoke',
        email: testEmail,
        phone: '081298765432',
        password: 'password123',
      }),
    });
    assert.equal(regRes.status, 201);
    assertEnvelope(regRes.body, true);
    assert.equal('password_hash' in regRes.body.data.user, false);
    const parentToken = regRes.body.data.token;

    const dupReg = await api('/auth/register', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        namaWali: 'Siti Smoke',
        email: testEmail,
        phone: '081298765432',
        password: 'password123',
      }),
    });
    assert.equal(dupReg.status, 409);
    assertEnvelope(dupReg.body, false);

    const ortuLogin = await api('/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'ortu@demo.id', password: 'demo1234' }),
    });
    assert.equal(ortuLogin.status, 200);
    assert.equal(ortuLogin.body.data.user.applicantId, 'PPD-2026-001');

    const adminLogin = await api('/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'admin@demo.id', password: 'admin1234' }),
    });
    assert.equal(adminLogin.status, 200);
    const adminToken = adminLogin.body.data.token;

    const meRes = await api('/auth/me', {
      headers: { Authorization: `Bearer ${parentToken}` },
    });
    assert.equal(meRes.status, 200);
    assert.equal(meRes.body.data.email, testEmail);

    // 4. RBAC Checks (401 & 403)
    const unauth = await api('/admin/dashboard');
    assert.equal(unauth.status, 401);

    const forbiddenAdmin = await api('/admin/dashboard', {
      headers: { Authorization: `Bearer ${parentToken}` },
    });
    assert.equal(forbiddenAdmin.status, 403);

    const forbiddenParent = await api('/registrations/me', {
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    assert.equal(forbiddenParent.status, 403);

    // 5. Parent Portal Flow (Create Draft -> Update Draft -> Upload Docs -> Submit -> Timeline)
    const emptyMe = await api('/registrations/me', {
      headers: { Authorization: `Bearer ${parentToken}` },
    });
    assert.equal(emptyMe.status, 200);
    assert.equal(emptyMe.body.data, null);

    const createDraft = await api('/registrations', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${parentToken}`,
      },
      body: JSON.stringify({
        namaLengkap: 'Zaid Abdillah',
        namaPanggilan: 'Zaid',
        nik: '3201012304190099',
        tempatLahir: 'Bekasi',
        tanggalLahir: '2019-08-20',
        jenisKelamin: 'L',
        anakKe: 1,
        jumlahSaudara: 1,
        program: 'tahsin',
        namaAyah: 'Ahmad',
        namaIbu: 'Aminah',
        noWa: '081298765432',
        emailWali: testEmail,
        alamat: 'Jl. Anggrek No. 5, Bekasi',
      }),
    });
    assert.equal(createDraft.status, 201);
    createdRegNumber = createDraft.body.data.registrationId;
    assert.match(createdRegNumber, /^PPD-\d{4}-\d{3}$/);

    // Submit before docs uploaded must fail with 409
    const earlySubmit = await api(`/registrations/${createdRegNumber}/submit`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${parentToken}` },
    });
    assert.equal(earlySubmit.status, 409);

    // Invalid file type -> 415
    const badMime = await api(`/registrations/${createdRegNumber}/documents/pasFoto`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${parentToken}` },
      body: buildUploadForm('foto.txt', 'text/plain', 1024),
    });
    assert.equal(badMime.status, 415);

    // Oversized pasFoto (>1MB) -> 413
    const bigFoto = await api(`/registrations/${createdRegNumber}/documents/pasFoto`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${parentToken}` },
      body: buildUploadForm('foto.jpg', 'image/jpeg', 1048576 + 512),
    });
    assert.equal(bigFoto.status, 413);

    // Upload 4 required docs + 1 optional, then delete optional
    for (const [docKey, fileName, mime, size] of [
      ['aktaKelahiran', 'akta.pdf', 'application/pdf', 2048],
      ['kartuKeluarga', 'kk.pdf', 'application/pdf', 2048],
      ['pasFoto', 'foto.jpg', 'image/jpeg', 2048],
      ['ktpWali', 'ktp.png', 'image/png', 2048],
      ['domisili', 'domisili.pdf', 'application/pdf', 2048],
    ]) {
      const up = await api(`/registrations/${createdRegNumber}/documents/${docKey}`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${parentToken}` },
        body: buildUploadForm(fileName, mime, size),
      });
      assert.equal(up.status, 201);
    }

    const delOpt = await api(`/registrations/${createdRegNumber}/documents/domisili`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${parentToken}` },
    });
    assert.equal(delOpt.status, 200);

    const updateDraft = await api(`/registrations/${createdRegNumber}/draft`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${parentToken}`,
      },
      body: JSON.stringify({ catatanKhusus: 'Siap belajar Iqro.' }),
    });
    assert.equal(updateDraft.status, 200);
    assert.equal(updateDraft.body.data.formData.catatanKhusus, 'Siap belajar Iqro.');

    // Submit registration
    const submitRes = await api(`/registrations/${createdRegNumber}/submit`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${parentToken}` },
    });
    assert.equal(submitRes.status, 200);
    assert.equal(submitRes.body.data.status, 'pending');

    // 6. Admin Flow (Dashboard, List, Detail, Edit, Verifications, Toggle Doc, Fix/Verify, Decision, Reports, Config)
    const dash = await api('/admin/dashboard', {
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    assert.equal(dash.status, 200);
    assert.equal(dash.body.data.stats.total, 9);

    const listSearch = await api(`/admin/applicants?search=${createdRegNumber}&status=pending&page=1&limit=10`, {
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    assert.equal(listSearch.status, 200);
    assert.equal(listSearch.body.data.length, 1);
    assert.equal(listSearch.body.data[0].berkas.foto, true);

    const detail = await api(`/admin/applicants/${createdRegNumber}`, {
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    assert.equal(detail.status, 200);
    assert.equal(detail.body.data.documents.length, 4);

    const adminEdit = await api(`/admin/applicants/${createdRegNumber}`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${adminToken}`,
      },
      body: JSON.stringify({ namaPanggilan: 'Zaid A.' }),
    });
    assert.equal(adminEdit.status, 200);
    assert.equal(adminEdit.body.data.biodata.namaPanggilan, 'Zaid A.');

    const queue = await api('/admin/verifications?tab=pending', {
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    assert.equal(queue.status, 200);
    assert.ok(queue.body.data.some((item) => item.id === createdRegNumber));

    const toggleDoc = await api(`/admin/applicants/${createdRegNumber}/documents/foto`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${adminToken}`,
      },
      body: JSON.stringify({ isVerified: true }),
    });
    assert.equal(toggleDoc.status, 200);
    assert.equal(toggleDoc.body.data.docKey, 'pasFoto');
    assert.equal(toggleDoc.body.data.isVerified, true);

    // Fix without catatan -> 400
    const badFix = await api(`/admin/applicants/${createdRegNumber}/status`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${adminToken}`,
      },
      body: JSON.stringify({ status: 'fix', catatan: '' }),
    });
    assert.equal(badFix.status, 400);

    // Fix with catatan -> Parent resubmit -> Verify -> Accept
    const markFix = await api(`/admin/applicants/${createdRegNumber}/status`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${adminToken}`,
      },
      body: JSON.stringify({ status: 'fix', catatan: 'Mohon perjelas scan akta.' }),
    });
    assert.equal(markFix.status, 200);
    assert.equal(markFix.body.data.status, 'fix');

    const resubmit = await api(`/registrations/${createdRegNumber}/submit`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${parentToken}` },
    });
    assert.equal(resubmit.status, 200);

    const markVerified = await api(`/admin/applicants/${createdRegNumber}/status`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${adminToken}`,
      },
      body: JSON.stringify({ status: 'verified', catatan: 'Berkas lengkap.' }),
    });
    assert.equal(markVerified.status, 200);

    const decide = await api(`/admin/applicants/${createdRegNumber}/decision`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${adminToken}`,
      },
      body: JSON.stringify({ decision: 'accepted', catatan: 'Lulus seleksi administrasi.' }),
    });
    assert.equal(decide.status, 200);
    assert.equal(decide.body.data.status, 'accepted');

    // Timeline check for parent
    const statusTimeline = await api('/registrations/me/status', {
      headers: { Authorization: `Bearer ${parentToken}` },
    });
    assert.equal(statusTimeline.status, 200);
    assert.equal(statusTimeline.body.data.status, 'accepted');
    assert.equal(statusTimeline.body.data.timeline.length, 6);

    // Report check
    const report = await api('/admin/reports?status=accepted&academicPeriod=2026/2027', {
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    assert.equal(report.status, 200);
    assert.ok(report.body.data.rows.some((r) => r.id === createdRegNumber));

    // Config updates (Schedule + FAQ)
    const schedUpdate = await api(`/admin/schedules/${originalSchedule.id}`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${adminToken}`,
      },
      body: JSON.stringify({ tanggal: '10 - 30 Oktober 2026', status: 'active', current: true }),
    });
    assert.equal(schedUpdate.status, 200);
    assert.equal(schedUpdate.body.data.status, 'active');

    const faqCreate = await api('/admin/faqs', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${adminToken}`,
      },
      body: JSON.stringify({ q: 'Pertanyaan uji coba?', a: 'Jawaban uji coba.' }),
    });
    assert.equal(faqCreate.status, 201);
    createdFaqId = faqCreate.body.data.id;

    // WhatsApp Gateway (Fonnte) RBAC & disabled-state check
    const waParentForbidden = await api('/admin/whatsapp/status', {
      headers: { Authorization: `Bearer ${parentToken}` },
    });
    assert.equal(waParentForbidden.status, 403);

    const waDisabledStatus = await api('/admin/whatsapp/status', {
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    assert.equal(waDisabledStatus.status, 503);
    assert.equal(waDisabledStatus.body.meta.errorCode, 'FONNTE_DISABLED');

    console.log('ALL_SMOKE_TESTS_PASSED');
  } finally {
    await cleanupTestArtifacts(testEmail, createdRegNumber, createdFaqId, originalSchedule);
    if (server) {
      await new Promise((resolve) => server.close(resolve));
    }
    await pool.end();
  }
}

runSmokeTests().catch((error) => {
  console.error('SMOKE_TEST_FAILED:', error);
  process.exit(1);
});
