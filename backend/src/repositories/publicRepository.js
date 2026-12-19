import { pool } from '../config/database.js';
import { parseJsonColumn } from '../utils/validators.js';

export async function getAllSettings() {
  const [rows] = await pool.execute(
    'SELECT setting_key, setting_value FROM tpq_settings'
  );
  const settingsMap = {};
  for (const row of rows) {
    settingsMap[row.setting_key] = parseJsonColumn(row.setting_value);
  }
  return settingsMap;
}

export async function getSettingByKey(key) {
  const [rows] = await pool.execute(
    'SELECT setting_key, setting_value, updated_at FROM tpq_settings WHERE setting_key = ? LIMIT 1',
    [key]
  );
  if (rows.length === 0) return null;
  return {
    key: rows[0].setting_key,
    value: parseJsonColumn(rows[0].setting_value),
    updatedAt: rows[0].updated_at,
  };
}

export async function updateSettingByKey(key, value, updatedBy) {
  const [result] = await pool.execute(
    'UPDATE tpq_settings SET setting_value = ?, updated_by = ? WHERE setting_key = ?',
    [JSON.stringify(value), updatedBy, key]
  );
  return result.affectedRows > 0;
}

export async function getActivePrograms() {
  const [rows] = await pool.execute(
    'SELECT id, program_code, program_name, age_range, description_text, schedule_duration, level_badge, min_age, max_age FROM programs WHERE is_active = 1 ORDER BY sort_order ASC, id ASC'
  );
  return rows;
}

export async function getAllSchedules() {
  const [rows] = await pool.execute(
    'SELECT id, phase_name, date_label, schedule_status, is_current, sort_order FROM ppdb_schedules ORDER BY sort_order ASC, id ASC'
  );
  return rows;
}

export async function getScheduleById(id) {
  const [rows] = await pool.execute(
    'SELECT id, phase_name, date_label, schedule_status, is_current, sort_order FROM ppdb_schedules WHERE id = ? LIMIT 1',
    [id]
  );
  return rows[0] || null;
}

export async function updateScheduleById(connection, id, { phaseName, dateLabel, scheduleStatus, isCurrent }) {
  if (isCurrent) {
    await connection.execute('UPDATE ppdb_schedules SET is_current = 0 WHERE id <> ?', [id]);
  }
  const [result] = await connection.execute(
    'UPDATE ppdb_schedules SET phase_name = ?, date_label = ?, schedule_status = ?, is_current = ? WHERE id = ?',
    [phaseName, dateLabel, scheduleStatus, isCurrent ? 1 : 0, id]
  );
  return result.affectedRows > 0;
}

export async function getRegistrationSteps() {
  const [rows] = await pool.execute(
    'SELECT step_number, label_text, description_text FROM registration_steps ORDER BY step_number ASC'
  );
  return rows;
}

export async function getDocumentRequirements() {
  const [rows] = await pool.execute(
    'SELECT id, doc_key, doc_title, description_text, allowed_formats, max_size_label, max_size_bytes, is_required, sort_order FROM document_requirements ORDER BY sort_order ASC, id ASC'
  );
  return rows;
}

export async function getDocumentRequirementByKey(docKey) {
  const [rows] = await pool.execute(
    'SELECT id, doc_key, doc_title, description_text, allowed_formats, max_size_label, max_size_bytes, is_required FROM document_requirements WHERE doc_key = ? LIMIT 1',
    [docKey]
  );
  return rows[0] || null;
}

export async function getPublishedFaqs() {
  const [rows] = await pool.execute(
    'SELECT id, question_text, answer_text, sort_order FROM faqs WHERE is_published = 1 ORDER BY sort_order ASC, id ASC'
  );
  return rows;
}

export async function getFaqById(id) {
  const [rows] = await pool.execute(
    'SELECT id, question_text, answer_text, sort_order, is_published FROM faqs WHERE id = ? LIMIT 1',
    [id]
  );
  return rows[0] || null;
}

export async function createFaq({ questionText, answerText, sortOrder, isPublished }) {
  const [result] = await pool.execute(
    'INSERT INTO faqs (question_text, answer_text, sort_order, is_published) VALUES (?, ?, ?, ?)',
    [questionText, answerText, sortOrder, isPublished ? 1 : 0]
  );
  return Number(result.insertId);
}

export async function updateFaqById(id, { questionText, answerText, sortOrder, isPublished }) {
  const [result] = await pool.execute(
    'UPDATE faqs SET question_text = ?, answer_text = ?, sort_order = ?, is_published = ? WHERE id = ?',
    [questionText, answerText, sortOrder, isPublished ? 1 : 0, id]
  );
  return result.affectedRows > 0;
}

export async function deleteFaqById(id) {
  const [result] = await pool.execute('DELETE FROM faqs WHERE id = ?', [id]);
  return result.affectedRows > 0;
}
