import fs from 'node:fs/promises';
import path from 'node:path';
import { withTransaction } from '../config/database.js';
import env from '../config/env.js';
import { AppError } from '../middleware/errorHandler.js';
import * as applicantRepository from '../repositories/applicantRepository.js';
import * as documentRepository from '../repositories/documentRepository.js';
import * as historyRepository from '../repositories/historyRepository.js';
import * as publicRepository from '../repositories/publicRepository.js';
import * as whatsappService from './whatsappService.js';
import { generateNextRegistrationNumber } from '../utils/regNumber.js';
import {
  GENDERS,
  REQUIRED_DOC_KEYS,
  calculateAgeYears,
  formatDateOnly,
  formatFileSizeLabel,
  formatIsoDateTime,
  isValidBirthDate,
  isValidEmail,
  isValidNik,
  isValidPhone,
} from '../utils/validators.js';

function cleanNullableString(value) {
  if (value === undefined || value === null) return null;
  const str = String(value).trim();
  return str === '' ? null : str;
}

function cleanOptionalInt(value, fieldName) {
  if (value === undefined || value === null || value === '') return null;
  const parsed = Number.parseInt(value, 10);
  if (!Number.isInteger(parsed) || parsed < 0) {
    throw new AppError(`Field ${fieldName} harus berupa bilangan bulat positif.`, 400, {
      errorCode: 'VALIDATION_ERROR',
      details: { field: fieldName },
    });
  }
  return parsed;
}

function mapUploadedFiles(documentRows) {
  const uploadedFiles = {};
  for (const doc of documentRows) {
    if (!doc.is_uploaded) continue;
    uploadedFiles[doc.doc_key] = {
      name: doc.file_name,
      size: doc.file_size_label || formatFileSizeLabel(Number(doc.file_size_bytes || 0)),
      uploadedAt: formatIsoDateTime(doc.uploaded_at),
      isVerified: Boolean(doc.is_verified),
    };
  }
  return uploadedFiles;
}

export function formatRegistrationDetail(applicant, documentRows) {
  return {
    registrationId: applicant.registration_number,
    status: applicant.application_status,
    catatanVerifikasi: applicant.verifier_notes || '',
    lastSaved: formatIsoDateTime(applicant.last_saved_at),
    formData: {
      namaLengkap: applicant.student_full_name,
      namaPanggilan: applicant.student_nickname || '',
      nik: applicant.nik || '',
      tempatLahir: applicant.birth_place || '',
      tanggalLahir: formatDateOnly(applicant.birth_date) || '',
      jenisKelamin: applicant.gender || '',
      anakKe: applicant.child_order !== null ? Number(applicant.child_order) : null,
      jumlahSaudara: applicant.siblings_count !== null ? Number(applicant.siblings_count) : null,
      program: applicant.program_code,
      riwayatPenyakit: applicant.medical_history || '',
      namaAyah: applicant.father_name || '',
      pekerjaanAyah: applicant.father_job || '',
      namaIbu: applicant.mother_name || '',
      pekerjaanIbu: applicant.mother_job || '',
      noWa: applicant.whatsapp_number || '',
      emailWali: applicant.guardian_email || '',
      alamat: applicant.domicile_address || '',
      catatanKhusus: applicant.special_notes || '',
    },
    uploadedFiles: mapUploadedFiles(documentRows),
  };
}

/**
 * Memvalidasi & menormalisasi payload formulir untuk create atau update draf.
 * @param {Record<string, unknown>} payload
 * @param {{ existing?: any, fallbackGuardianName?: string }} [options]
 */
export async function validateAndBuildBiodata(payload, { existing = null, fallbackGuardianName = '' } = {}) {
  const rawName = payload.namaLengkap !== undefined ? String(payload.namaLengkap).trim() : existing?.student_full_name;
  if (!rawName) {
    throw new AppError('Nama lengkap calon santri wajib diisi.', 400, {
      errorCode: 'VALIDATION_ERROR',
      details: { field: 'namaLengkap' },
    });
  }

  let programId = existing?.program_id || null;
  if (payload.program !== undefined || !existing) {
    const program = await applicantRepository.findProgramByCodeOrId(payload.program);
    if (!program) {
      throw new AppError('Program belajar yang dipilih tidak ditemukan atau tidak aktif.', 400, {
        errorCode: 'VALIDATION_ERROR',
        details: { field: 'program' },
      });
    }
    programId = Number(program.id);
  }

  const nik =
    payload.nik !== undefined ? cleanNullableString(payload.nik) : existing?.nik ?? null;
  if (nik !== null && !isValidNik(nik)) {
    throw new AppError('NIK harus terdiri dari tepat 16 digit angka.', 400, {
      errorCode: 'VALIDATION_ERROR',
      details: { field: 'nik' },
    });
  }

  let birthDate = existing ? formatDateOnly(existing.birth_date) : null;
  let ageYears = existing ? Number(existing.age_years) : 0;
  if (payload.tanggalLahir !== undefined) {
    const rawBirthDate = cleanNullableString(payload.tanggalLahir);
    if (rawBirthDate !== null) {
      if (!isValidBirthDate(rawBirthDate)) {
        throw new AppError('Tanggal lahir harus berformat YYYY-MM-DD yang valid dan tidak di masa depan.', 400, {
          errorCode: 'VALIDATION_ERROR',
          details: { field: 'tanggalLahir' },
        });
      }
      birthDate = rawBirthDate;
      ageYears = calculateAgeYears(rawBirthDate);
    } else {
      birthDate = null;
    }
  }

  const gender =
    payload.jenisKelamin !== undefined
      ? cleanNullableString(payload.jenisKelamin)
      : existing?.gender ?? null;
  if (gender !== null && !GENDERS.includes(gender)) {
    throw new AppError('Jenis kelamin harus bernilai L atau P.', 400, {
      errorCode: 'VALIDATION_ERROR',
      details: { field: 'jenisKelamin' },
    });
  }

  const whatsappNumber =
    payload.noWa !== undefined ? cleanNullableString(payload.noWa) : existing?.whatsapp_number ?? null;
  if (whatsappNumber !== null && !isValidPhone(whatsappNumber)) {
    throw new AppError('Nomor WhatsApp minimal terdiri dari 10 digit angka.', 400, {
      errorCode: 'VALIDATION_ERROR',
      details: { field: 'noWa' },
    });
  }

  const guardianEmail =
    payload.emailWali !== undefined
      ? cleanNullableString(payload.emailWali)
      : existing?.guardian_email ?? null;
  if (guardianEmail !== null && !isValidEmail(guardianEmail)) {
    throw new AppError('Format email wali tidak valid.', 400, {
      errorCode: 'VALIDATION_ERROR',
      details: { field: 'emailWali' },
    });
  }

  const fatherName =
    payload.namaAyah !== undefined ? cleanNullableString(payload.namaAyah) : existing?.father_name ?? null;
  const motherName =
    payload.namaIbu !== undefined ? cleanNullableString(payload.namaIbu) : existing?.mother_name ?? null;
  const explicitGuardian =
    payload.namaWali !== undefined ? cleanNullableString(payload.namaWali) : null;
  const guardianName =
    explicitGuardian || fatherName || motherName || existing?.guardian_name || fallbackGuardianName || rawName;

  return {
    programId,
    studentFullName: rawName,
    studentNickname:
      payload.namaPanggilan !== undefined
        ? cleanNullableString(payload.namaPanggilan)
        : existing?.student_nickname ?? null,
    nik,
    birthPlace:
      payload.tempatLahir !== undefined
        ? cleanNullableString(payload.tempatLahir)
        : existing?.birth_place ?? null,
    birthDate,
    ageYears,
    gender,
    childOrder:
      payload.anakKe !== undefined
        ? cleanOptionalInt(payload.anakKe, 'anakKe')
        : existing?.child_order ?? null,
    siblingsCount:
      payload.jumlahSaudara !== undefined
        ? cleanOptionalInt(payload.jumlahSaudara, 'jumlahSaudara')
        : existing?.siblings_count ?? null,
    medicalHistory:
      payload.riwayatPenyakit !== undefined
        ? cleanNullableString(payload.riwayatPenyakit)
        : existing?.medical_history ?? null,
    fatherName,
    fatherJob:
      payload.pekerjaanAyah !== undefined
        ? cleanNullableString(payload.pekerjaanAyah)
        : existing?.father_job ?? null,
    motherName,
    motherJob:
      payload.pekerjaanIbu !== undefined
        ? cleanNullableString(payload.pekerjaanIbu)
        : existing?.mother_job ?? null,
    guardianName,
    whatsappNumber,
    guardianEmail,
    domicileAddress:
      payload.alamat !== undefined
        ? cleanNullableString(payload.alamat)
        : existing?.domicile_address ?? null,
    specialNotes:
      payload.catatanKhusus !== undefined
        ? cleanNullableString(payload.catatanKhusus)
        : existing?.special_notes ?? null,
  };
}

async function getOwnedEditableRegistration(userId, registrationNumber) {
  const applicant = await applicantRepository.findByRegistrationNumber(registrationNumber);
  if (!applicant) {
    throw new AppError(`Data pendaftaran ${registrationNumber} tidak ditemukan.`, 404, {
      errorCode: 'REGISTRATION_NOT_FOUND',
    });
  }
  if (Number(applicant.user_id) !== Number(userId)) {
    throw new AppError('Anda tidak memiliki izin untuk mengakses pendaftaran ini.', 403, {
      errorCode: 'FORBIDDEN',
    });
  }
  if (!['draft', 'fix'].includes(applicant.application_status)) {
    throw new AppError('Operasi ini hanya diizinkan saat status pendaftaran masih Draf atau Perlu Perbaikan.', 409, {
      errorCode: 'INVALID_REGISTRATION_STATUS',
    });
  }
  return applicant;
}

export async function getMyRegistration(userId) {
  const applicant = await applicantRepository.findLatestByUserId(userId);
  if (!applicant) {
    return null;
  }
  const docs = await documentRepository.findByApplicantId(Number(applicant.id));
  return formatRegistrationDetail(applicant, docs);
}

export async function createRegistration(currentUser, payload) {
  const existing = await applicantRepository.findLatestByUserId(currentUser.id);
  if (existing) {
    throw new AppError(
      `Akun ini sudah memiliki pendaftaran aktif (${existing.registration_number}). Gunakan pembaruan draf.`,
      409,
      { errorCode: 'REGISTRATION_ALREADY_EXISTS' }
    );
  }

  const biodata = await validateAndBuildBiodata(payload, {
    fallbackGuardianName: currentUser.name,
  });

  const ppdbConfigSetting = await publicRepository.getSettingByKey('ppdb_config');
  const academicPeriod = ppdbConfigSetting?.value?.academicPeriod || '2026/2027';

  const registrationNumber = await withTransaction(async (connection) => {
    const regNum = await generateNextRegistrationNumber(connection);
    const applicantId = await applicantRepository.createApplicant(connection, {
      registrationNumber: regNum,
      userId: currentUser.id,
      academicPeriod,
      ...biodata,
    });

    await historyRepository.createHistory(connection, {
      applicantId,
      previousStatus: null,
      newStatus: 'draft',
      stageTitle: 'Pembuatan Akun & Formulir Draf',
      notesText: 'Orang tua melengkapi data diri santri dan data keluarga.',
      changedBy: currentUser.id,
    });

    return regNum;
  });

  const created = await applicantRepository.findByRegistrationNumber(registrationNumber);
  return formatRegistrationDetail(created, []);
}

export async function updateDraft(currentUser, registrationNumber, payload) {
  const existing = await getOwnedEditableRegistration(currentUser.id, registrationNumber);
  const biodata = await validateAndBuildBiodata(payload, {
    existing,
    fallbackGuardianName: currentUser.name,
  });

  await applicantRepository.updateApplicantBiodata(Number(existing.id), biodata);

  const updated = await applicantRepository.findByRegistrationNumber(registrationNumber);
  const docs = await documentRepository.findByApplicantId(Number(updated.id));
  return formatRegistrationDetail(updated, docs);
}

async function safelyRemovePhysicalFile(filePathInDb, registrationNumber) {
  if (!filePathInDb) return;
  try {
    const fileName = path.basename(filePathInDb);
    const fullPath = path.join(env.uploadDir, registrationNumber, fileName);
    await fs.unlink(fullPath);
  } catch (_err) {
    // Abaikan jika file fisik sudah tidak ada di disk (misal data seed)
  }
}

export async function saveUploadedDocument(applicant, docRequirement, file) {
  if (!file) {
    throw new AppError('File berkas wajib disertakan pada field "file".', 400, {
      errorCode: 'FILE_REQUIRED',
    });
  }

  const previousDoc = await documentRepository.findByApplicantAndDocKey(
    Number(applicant.id),
    docRequirement.doc_key
  );

  const cleanOriginalName = path.basename(file.originalname || file.filename);
  const relativeFilePath = `/uploads/${applicant.registration_number}/${file.filename}`;
  const fileSizeLabel = formatFileSizeLabel(file.size);

  try {
    await documentRepository.upsertDocument({
      applicantId: Number(applicant.id),
      docKey: docRequirement.doc_key,
      fileName: cleanOriginalName,
      filePath: relativeFilePath,
      mimeType: file.mimetype,
      fileSizeBytes: file.size,
      fileSizeLabel,
    });
  } catch (error) {
    await safelyRemovePhysicalFile(file.filename, applicant.registration_number);
    throw error;
  }

  if (previousDoc && previousDoc.file_path && previousDoc.file_path !== relativeFilePath) {
    await safelyRemovePhysicalFile(previousDoc.file_path, applicant.registration_number);
  }

  const allDocs = await documentRepository.findByApplicantId(Number(applicant.id));
  const uploadedKeySet = new Set(
    allDocs.filter((d) => d.is_uploaded).map((d) => d.doc_key)
  );
  const requiredUploadedCount = REQUIRED_DOC_KEYS.filter((k) => uploadedKeySet.has(k)).length;
  const savedDoc = allDocs.find((d) => d.doc_key === docRequirement.doc_key);

  return {
    data: {
      docKey: docRequirement.doc_key,
      name: savedDoc.file_name,
      size: savedDoc.file_size_label,
      uploadedAt: formatIsoDateTime(savedDoc.uploaded_at),
      isVerified: Boolean(savedDoc.is_verified),
    },
    meta: {
      requiredUploadedCount,
      requiredTotalCount: REQUIRED_DOC_KEYS.length,
      isComplete: requiredUploadedCount === REQUIRED_DOC_KEYS.length,
    },
  };
}

export async function deleteDocument(currentUser, registrationNumber, docKey) {
  const applicant = await getOwnedEditableRegistration(currentUser.id, registrationNumber);
  const docRequirement = await publicRepository.getDocumentRequirementByKey(docKey);
  if (!docRequirement) {
    throw new AppError(`Jenis dokumen "${docKey}" tidak dikenal.`, 404, {
      errorCode: 'DOC_KEY_NOT_FOUND',
    });
  }

  const existingDoc = await documentRepository.findByApplicantAndDocKey(
    Number(applicant.id),
    docRequirement.doc_key
  );
  if (!existingDoc) {
    throw new AppError(`Berkas ${docRequirement.doc_title} belum diunggah.`, 404, {
      errorCode: 'DOCUMENT_NOT_FOUND',
    });
  }

  await documentRepository.deleteDocument(Number(applicant.id), docRequirement.doc_key);
  await safelyRemovePhysicalFile(existingDoc.file_path, applicant.registration_number);

  return {
    docKey: docRequirement.doc_key,
    deleted: true,
  };
}

export async function submitRegistration(currentUser, registrationNumber) {
  const applicant = await getOwnedEditableRegistration(currentUser.id, registrationNumber);

  const missingFields = [];
  if (!applicant.student_full_name) missingFields.push('namaLengkap');
  if (!applicant.nik || !isValidNik(applicant.nik)) missingFields.push('nik');
  if (!applicant.birth_place) missingFields.push('tempatLahir');
  if (!applicant.birth_date) missingFields.push('tanggalLahir');
  if (!applicant.gender) missingFields.push('jenisKelamin');
  if (!applicant.father_name && !applicant.mother_name) missingFields.push('namaAyah/namaIbu');
  if (!applicant.whatsapp_number) missingFields.push('noWa');
  if (!applicant.domicile_address) missingFields.push('alamat');

  if (missingFields.length > 0) {
    throw new AppError('Data formulir wajib belum lengkap untuk dikirim.', 400, {
      errorCode: 'INCOMPLETE_FORM',
      details: { missingFields },
    });
  }

  const docs = await documentRepository.findByApplicantId(Number(applicant.id));
  const uploadedKeys = new Set(docs.filter((d) => d.is_uploaded).map((d) => d.doc_key));
  const missingDocuments = REQUIRED_DOC_KEYS.filter((k) => !uploadedKeys.has(k));

  if (missingDocuments.length > 0) {
    throw new AppError(
      'Berkas persyaratan wajib belum lengkap. Unggah seluruh 4 dokumen wajib terlebih dahulu.',
      409,
      {
        errorCode: 'INCOMPLETE_DOCUMENTS',
        details: { missingDocuments },
      }
    );
  }

  await withTransaction(async (connection) => {
    await applicantRepository.markSubmitted(connection, Number(applicant.id));
    await historyRepository.createHistory(connection, {
      applicantId: Number(applicant.id),
      previousStatus: applicant.application_status,
      newStatus: 'pending',
      stageTitle: 'Pendaftaran Dikirim & Menunggu Verifikasi',
      notesText: 'Berkas masuk ke antrean verifikasi administrasi panitia PPDB.',
      changedBy: currentUser.id,
    });
  });

  const updated = await applicantRepository.findByRegistrationNumber(registrationNumber);
  await whatsappService.notifyApplicantSafely(updated, 'pending');

  return {
    registrationId: updated.registration_number,
    status: updated.application_status,
    submittedAt: formatIsoDateTime(updated.submitted_at),
  };
}

export async function getMyStatus(userId) {
  const applicant = await applicantRepository.findLatestByUserId(userId);
  if (!applicant) {
    throw new AppError('Belum ada data pendaftaran untuk akun ini.', 404, {
      errorCode: 'REGISTRATION_NOT_FOUND',
    });
  }

  const [histories, ppdbConfigSetting] = await Promise.all([
    historyRepository.findByApplicantId(Number(applicant.id)),
    publicRepository.getSettingByKey('ppdb_config'),
  ]);

  const statusLabels = ppdbConfigSetting?.value?.statusLabels || {};
  const statusLabel = statusLabels[applicant.application_status] || applicant.application_status;

  return {
    registrationId: applicant.registration_number,
    namaSantri: applicant.student_full_name,
    program: applicant.program_name,
    status: applicant.application_status,
    statusLabel,
    catatanVerifikasi: applicant.verifier_notes || '',
    timeline: histories.map((h) => ({
      id: Number(h.id),
      previousStatus: h.previous_status,
      newStatus: h.new_status,
      title: h.stage_title,
      desc: h.notes_text || '',
      time: formatIsoDateTime(h.changed_at),
    })),
  };
}
