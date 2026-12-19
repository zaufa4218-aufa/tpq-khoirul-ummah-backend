import { withTransaction } from '../config/database.js';
import { AppError } from '../middleware/errorHandler.js';
import * as applicantRepository from '../repositories/applicantRepository.js';
import * as documentRepository from '../repositories/documentRepository.js';
import * as historyRepository from '../repositories/historyRepository.js';
import { buildBerkasChecklist } from './adminApplicantService.js';
import * as whatsappService from './whatsappService.js';
import {
  DOC_KEYS,
  REQUIRED_DOC_KEYS,
  formatDateOnly,
  formatIsoDateTime,
  normalizeDocKey,
} from '../utils/validators.js';

export async function listVerificationQueue(tab = 'pending') {
  const allowedTabs = ['pending', 'fix', 'all'];
  if (!allowedTabs.includes(tab)) {
    throw new AppError(`Parameter tab harus salah satu dari: ${allowedTabs.join(', ')}.`, 400, {
      errorCode: 'INVALID_TAB_PARAM',
    });
  }

  const statuses = tab === 'all' ? ['pending', 'fix', 'verified'] : [tab];
  const rows = await applicantRepository.findApplicantsForList({ statuses });
  const applicantIds = rows.map((r) => Number(r.id));
  const allDocs = await documentRepository.findByApplicantIds(applicantIds);

  const docsMap = new Map();
  for (const doc of allDocs) {
    const id = Number(doc.applicant_id);
    if (!docsMap.has(id)) docsMap.set(id, []);
    docsMap.get(id).push(doc);
  }

  return rows.map((row) => {
    const docs = docsMap.get(Number(row.id)) || [];
    const uploadedSet = new Set(docs.filter((d) => d.is_uploaded).map((d) => d.doc_key));
    const verifiedSet = new Set(docs.filter((d) => d.is_verified).map((d) => d.doc_key));

    return {
      id: row.registration_number,
      namaSantri: row.student_full_name,
      namaWali: row.guardian_name,
      usia: Number(row.age_years),
      program: row.program_name,
      programCode: row.program_code,
      tanggalDaftar: formatDateOnly(row.registration_date),
      status: row.application_status,
      catatan: row.verifier_notes || '',
      berkas: buildBerkasChecklist(docs),
      requiredUploadedCount: REQUIRED_DOC_KEYS.filter((k) => uploadedSet.has(k)).length,
      requiredVerifiedCount: REQUIRED_DOC_KEYS.filter((k) => verifiedSet.has(k)).length,
      requiredTotalCount: REQUIRED_DOC_KEYS.length,
      documents: docs.map((d) => ({
        docKey: d.doc_key,
        fileName: d.file_name,
        fileSizeLabel: d.file_size_label || null,
        isUploaded: Boolean(d.is_uploaded),
        isVerified: Boolean(d.is_verified),
      })),
    };
  });
}

export async function toggleDocumentVerification(adminUserId, registrationNumber, rawDocKey, isVerified) {
  if (typeof isVerified !== 'boolean') {
    throw new AppError('Field isVerified wajib bernilai boolean (true/false).', 400, {
      errorCode: 'VALIDATION_ERROR',
      details: { field: 'isVerified' },
    });
  }

  const docKey = normalizeDocKey(rawDocKey);
  if (!DOC_KEYS.includes(docKey)) {
    throw new AppError(`Jenis dokumen "${rawDocKey}" tidak dikenal.`, 404, {
      errorCode: 'DOC_KEY_NOT_FOUND',
    });
  }

  const applicant = await applicantRepository.findByRegistrationNumber(registrationNumber);
  if (!applicant) {
    throw new AppError(`Pendaftar dengan nomor ${registrationNumber} tidak ditemukan.`, 404, {
      errorCode: 'APPLICANT_NOT_FOUND',
    });
  }

  const existingDoc = await documentRepository.findByApplicantAndDocKey(Number(applicant.id), docKey);
  if (!existingDoc || !existingDoc.is_uploaded) {
    throw new AppError(`Berkas ${docKey} belum diunggah oleh pendaftar.`, 404, {
      errorCode: 'DOCUMENT_NOT_FOUND',
    });
  }

  await documentRepository.updateDocumentVerification(Number(applicant.id), docKey, {
    isVerified,
    verifiedBy: adminUserId,
  });

  const updatedDocs = await documentRepository.findByApplicantId(Number(applicant.id));
  return {
    id: applicant.registration_number,
    docKey,
    isVerified,
    berkas: buildBerkasChecklist(updatedDocs),
  };
}

export async function updateVerificationStatus(adminUserId, registrationNumber, { status, catatan }) {
  if (!['fix', 'verified'].includes(status)) {
    throw new AppError('Status verifikasi harus bernilai "fix" atau "verified".', 400, {
      errorCode: 'VALIDATION_ERROR',
      details: { field: 'status' },
    });
  }

  const cleanNotes = typeof catatan === 'string' ? catatan.trim() : '';
  if (status === 'fix' && !cleanNotes) {
    throw new AppError('Catatan verifikator wajib diisi jika status diubah menjadi Perlu Perbaikan.', 400, {
      errorCode: 'VALIDATION_ERROR',
      details: { field: 'catatan' },
    });
  }

  const applicant = await applicantRepository.findByRegistrationNumber(registrationNumber);
  if (!applicant) {
    throw new AppError(`Pendaftar dengan nomor ${registrationNumber} tidak ditemukan.`, 404, {
      errorCode: 'APPLICANT_NOT_FOUND',
    });
  }

  if (!['pending', 'fix', 'verified'].includes(applicant.application_status)) {
    throw new AppError(
      `Status pendaftar saat ini ("${applicant.application_status}") tidak dapat diubah melalui verifikasi.`,
      409,
      { errorCode: 'INVALID_STATE_TRANSITION' }
    );
  }

  const notesText =
    cleanNotes ||
    (status === 'verified' ? 'Seluruh berkas persyaratan telah diperiksa dan dinyatakan lengkap.' : '');

  await withTransaction(async (connection) => {
    await applicantRepository.updateVerificationStatus(connection, Number(applicant.id), {
      status,
      notes: status === 'fix' ? cleanNotes : cleanNotes,
    });

    await historyRepository.createHistory(connection, {
      applicantId: Number(applicant.id),
      previousStatus: applicant.application_status,
      newStatus: status,
      stageTitle: 'Verifikasi Berkas oleh Panitia TPQ',
      notesText,
      changedBy: adminUserId,
    });
  });

  await whatsappService.notifyApplicantSafely(applicant, status, cleanNotes);

  const label = status === 'fix' ? 'Perlu Perbaikan' : 'Terverifikasi';
  return {
    message: `Status berhasil diperbarui menjadi "${label}".`,
    data: {
      id: applicant.registration_number,
      status,
      catatan: cleanNotes,
    },
  };
}

export async function setFinalDecision(adminUserId, registrationNumber, { decision, catatan }) {
  if (!['accepted', 'rejected'].includes(decision)) {
    throw new AppError('Keputusan seleksi harus bernilai "accepted" atau "rejected".', 400, {
      errorCode: 'VALIDATION_ERROR',
      details: { field: 'decision' },
    });
  }

  const applicant = await applicantRepository.findByRegistrationNumber(registrationNumber);
  if (!applicant) {
    throw new AppError(`Pendaftar dengan nomor ${registrationNumber} tidak ditemukan.`, 404, {
      errorCode: 'APPLICANT_NOT_FOUND',
    });
  }

  if (applicant.application_status !== 'verified') {
    throw new AppError(
      'Penetapan hasil seleksi hanya dapat dilakukan untuk pendaftar berstatus Terverifikasi.',
      409,
      { errorCode: 'INVALID_STATE_TRANSITION' }
    );
  }

  const cleanNotes = typeof catatan === 'string' ? catatan.trim() : '';
  const historyNotes =
    cleanNotes ||
    (decision === 'accepted'
      ? `Calon santri dinyatakan diterima pada program ${applicant.program_name}.`
      : 'Calon santri belum memenuhi kriteria penerimaan pada periode ini.');

  await withTransaction(async (connection) => {
    await applicantRepository.updateFinalDecision(connection, Number(applicant.id), {
      decision,
      notes: cleanNotes || applicant.verifier_notes || '',
    });

    await historyRepository.createHistory(connection, {
      applicantId: Number(applicant.id),
      previousStatus: applicant.application_status,
      newStatus: decision,
      stageTitle: 'Pengumuman Hasil Seleksi PPDB',
      notesText: historyNotes,
      changedBy: adminUserId,
    });
  });

  const updated = await applicantRepository.findByRegistrationNumber(registrationNumber);
  await whatsappService.notifyApplicantSafely(updated, decision, cleanNotes);

  const label = decision === 'accepted' ? 'Diterima' : 'Tidak Diterima';

  return {
    message: `Keputusan seleksi berhasil ditetapkan: ${label}.`,
    data: {
      id: updated.registration_number,
      status: updated.application_status,
      decidedAt: formatIsoDateTime(updated.decided_at),
    },
  };
}
