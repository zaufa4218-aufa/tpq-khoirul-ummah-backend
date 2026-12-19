import { pool } from '../config/database.js';

export async function findByApplicantId(applicantId) {
  const [rows] = await pool.execute(
    `SELECT id, applicant_id, previous_status, new_status, stage_title, notes_text, changed_by, changed_at
     FROM applicant_status_histories
     WHERE applicant_id = ?
     ORDER BY changed_at ASC, id ASC`,
    [applicantId]
  );
  return rows;
}

export async function createHistory(
  connection,
  { applicantId, previousStatus = null, newStatus, stageTitle, notesText = null, changedBy = null }
) {
  const [result] = await connection.execute(
    `INSERT INTO applicant_status_histories (
       applicant_id, previous_status, new_status, stage_title, notes_text, changed_by, changed_at
     ) VALUES (?, ?, ?, ?, ?, ?, NOW())`,
    [applicantId, previousStatus, newStatus, stageTitle, notesText, changedBy]
  );
  return Number(result.insertId);
}
