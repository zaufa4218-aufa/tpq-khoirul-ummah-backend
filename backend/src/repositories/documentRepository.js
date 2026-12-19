import { pool } from '../config/database.js';

export async function findByApplicantId(applicantId) {
  const [rows] = await pool.execute(
    `SELECT id, applicant_id, doc_key, file_name, file_path, mime_type, file_size_bytes,
            file_size_label, is_uploaded, is_verified, verified_by, verified_at, uploaded_at
     FROM applicant_documents
     WHERE applicant_id = ?
     ORDER BY id ASC`,
    [applicantId]
  );
  return rows;
}

export async function findByApplicantIds(applicantIds) {
  if (!Array.isArray(applicantIds) || applicantIds.length === 0) return [];
  const placeholders = applicantIds.map(() => '?').join(', ');
  const [rows] = await pool.execute(
    `SELECT applicant_id, doc_key, file_name, file_size_label, is_uploaded, is_verified, uploaded_at
     FROM applicant_documents
     WHERE applicant_id IN (${placeholders})`,
    applicantIds
  );
  return rows;
}

export async function findByApplicantAndDocKey(applicantId, docKey) {
  const [rows] = await pool.execute(
    `SELECT id, applicant_id, doc_key, file_name, file_path, mime_type, file_size_bytes,
            file_size_label, is_uploaded, is_verified, verified_by, verified_at, uploaded_at
     FROM applicant_documents
     WHERE applicant_id = ? AND doc_key = ?
     LIMIT 1`,
    [applicantId, docKey]
  );
  return rows[0] || null;
}

export async function upsertDocument({
  applicantId,
  docKey,
  fileName,
  filePath,
  mimeType,
  fileSizeBytes,
  fileSizeLabel,
}) {
  await pool.execute(
    `INSERT INTO applicant_documents (
       applicant_id, doc_key, file_name, file_path, mime_type,
       file_size_bytes, file_size_label, is_uploaded, is_verified,
       verified_by, verified_at, uploaded_at
     ) VALUES (?, ?, ?, ?, ?, ?, ?, 1, 0, NULL, NULL, NOW())
     ON DUPLICATE KEY UPDATE
       file_name = VALUES(file_name),
       file_path = VALUES(file_path),
       mime_type = VALUES(mime_type),
       file_size_bytes = VALUES(file_size_bytes),
       file_size_label = VALUES(file_size_label),
       is_uploaded = 1,
       is_verified = 0,
       verified_by = NULL,
       verified_at = NULL,
       uploaded_at = NOW()`,
    [applicantId, docKey, fileName, filePath, mimeType, fileSizeBytes, fileSizeLabel]
  );
}

export async function deleteDocument(applicantId, docKey) {
  const [result] = await pool.execute(
    'DELETE FROM applicant_documents WHERE applicant_id = ? AND doc_key = ?',
    [applicantId, docKey]
  );
  return result.affectedRows > 0;
}

export async function updateDocumentVerification(applicantId, docKey, { isVerified, verifiedBy }) {
  const [result] = await pool.execute(
    `UPDATE applicant_documents
     SET is_verified = ?,
         verified_by = ?,
         verified_at = ?
     WHERE applicant_id = ? AND doc_key = ?`,
    [isVerified ? 1 : 0, isVerified ? verifiedBy : null, isVerified ? new Date() : null, applicantId, docKey]
  );
  return result.affectedRows > 0;
}
