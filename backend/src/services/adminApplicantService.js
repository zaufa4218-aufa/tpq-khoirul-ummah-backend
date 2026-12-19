import { AppError } from '../middleware/errorHandler.js';
import * as applicantRepository from '../repositories/applicantRepository.js';
import * as documentRepository from '../repositories/documentRepository.js';
import * as historyRepository from '../repositories/historyRepository.js';
import { validateAndBuildBiodata } from './registrationService.js';
import { APPLICANT_STATUSES, formatDateOnly, formatIsoDateTime } from '../utils/validators.js';

export function buildBerkasChecklist(documentRows) {
  const uploadedMap = {};
  for (const doc of documentRows) {
    if (doc.is_uploaded) {
      uploadedMap[doc.doc_key] = true;
    }
  }
  return {
    aktaKelahiran: Boolean(uploadedMap.aktaKelahiran),
    kartuKeluarga: Boolean(uploadedMap.kartuKeluarga),
    foto: Boolean(uploadedMap.pasFoto),
    ktpWali: Boolean(uploadedMap.ktpWali),
    domisili: Boolean(uploadedMap.domisili),
  };
}

function groupDocsByApplicantId(docRows) {
  const grouped = new Map();
  for (const doc of docRows) {
    const key = Number(doc.applicant_id);
    if (!grouped.has(key)) {
      grouped.set(key, []);
    }
    grouped.get(key).push(doc);
  }
  return grouped;
}

function mapAdminApplicantRow(row, docs = []) {
  return {
    id: row.registration_number,
    namaSantri: row.student_full_name,
    namaWali: row.guardian_name,
    usia: Number(row.age_years),
    program: row.program_name,
    programCode: row.program_code,
    tanggalDaftar: formatDateOnly(row.registration_date),
    status: row.application_status,
    berkas: buildBerkasChecklist(docs),
    catatan: row.verifier_notes || '',
  };
}

function mapAdminApplicantDetail(row, docs, histories) {
  return {
    id: row.registration_number,
    namaSantri: row.student_full_name,
    namaWali: row.guardian_name,
    usia: Number(row.age_years),
    program: row.program_name,
    programCode: row.program_code,
    academicPeriod: row.academic_period,
    tanggalDaftar: formatDateOnly(row.registration_date),
    status: row.application_status,
    catatan: row.verifier_notes || '',
    biodata: {
      namaPanggilan: row.student_nickname || null,
      nik: row.nik || null,
      tempatLahir: row.birth_place || null,
      tanggalLahir: formatDateOnly(row.birth_date),
      jenisKelamin: row.gender || null,
      anakKe: row.child_order !== null ? Number(row.child_order) : null,
      jumlahSaudara: row.siblings_count !== null ? Number(row.siblings_count) : null,
      riwayatPenyakit: row.medical_history || null,
      namaAyah: row.father_name || null,
      pekerjaanAyah: row.father_job || null,
      namaIbu: row.mother_name || null,
      pekerjaanIbu: row.mother_job || null,
      noWa: row.whatsapp_number || null,
      emailWali: row.guardian_email || null,
      alamat: row.domicile_address || null,
      catatanKhusus: row.special_notes || null,
    },
    berkas: buildBerkasChecklist(docs),
    documents: docs.map((d) => ({
      docKey: d.doc_key,
      fileName: d.file_name,
      fileSizeLabel: d.file_size_label || null,
      isUploaded: Boolean(d.is_uploaded),
      isVerified: Boolean(d.is_verified),
      uploadedAt: formatIsoDateTime(d.uploaded_at),
      verifiedAt: formatIsoDateTime(d.verified_at),
    })),
    histories: histories.map((h) => ({
      id: Number(h.id),
      previousStatus: h.previous_status,
      newStatus: h.new_status,
      stageTitle: h.stage_title,
      notes: h.notes_text || '',
      changedAt: formatIsoDateTime(h.changed_at),
    })),
  };
}

/**
 * Mengambil statistik ringkasan dan 5 pendaftar terbaru untuk dashboard admin.
 */
export async function getDashboardSummary() {
  const [stats, recentRows] = await Promise.all([
    applicantRepository.getStatusSummary(),
    applicantRepository.findRecentApplicants(5),
  ]);

  const recentApplicants = recentRows.map((row) => ({
    id: row.registration_number,
    namaSantri: row.student_full_name,
    namaWali: row.guardian_name,
    usia: Number(row.age_years),
    program: row.program_name,
    tanggalDaftar: formatDateOnly(row.registration_date),
    status: row.application_status,
  }));

  return {
    stats,
    recentApplicants,
  };
}

export async function listApplicants({ search, status, program, academicPeriod, page, limit }) {
  if (status && status !== 'all' && !APPLICANT_STATUSES.includes(status)) {
    throw new AppError(`Filter status "${status}" tidak valid.`, 400, {
      errorCode: 'INVALID_STATUS_FILTER',
    });
  }

  const result = await applicantRepository.findApplicantsPaginated({
    search,
    status,
    program,
    academicPeriod,
    page,
    limit,
  });

  const applicantIds = result.rows.map((r) => Number(r.id));
  const allDocs = await documentRepository.findByApplicantIds(applicantIds);
  const docsByApplicant = groupDocsByApplicantId(allDocs);

  return {
    data: result.rows.map((row) => mapAdminApplicantRow(row, docsByApplicant.get(Number(row.id)) || [])),
    meta: {
      page: result.page,
      limit: result.limit,
      total: result.total,
      totalPages: result.totalPages,
    },
  };
}

export async function getApplicantDetail(registrationNumber) {
  const applicant = await applicantRepository.findByRegistrationNumber(registrationNumber);
  if (!applicant) {
    throw new AppError(`Pendaftar dengan nomor ${registrationNumber} tidak ditemukan.`, 404, {
      errorCode: 'APPLICANT_NOT_FOUND',
    });
  }

  const [docs, histories] = await Promise.all([
    documentRepository.findByApplicantId(Number(applicant.id)),
    historyRepository.findByApplicantId(Number(applicant.id)),
  ]);

  return mapAdminApplicantDetail(applicant, docs, histories);
}

export async function updateApplicantBiodata(registrationNumber, payload) {
  const existing = await applicantRepository.findByRegistrationNumber(registrationNumber);
  if (!existing) {
    throw new AppError(`Pendaftar dengan nomor ${registrationNumber} tidak ditemukan.`, 404, {
      errorCode: 'APPLICANT_NOT_FOUND',
    });
  }

  const biodata = await validateAndBuildBiodata(payload, {
    existing,
    fallbackGuardianName: existing.guardian_name,
  });

  await applicantRepository.updateApplicantBiodata(Number(existing.id), biodata);
  return getApplicantDetail(registrationNumber);
}
