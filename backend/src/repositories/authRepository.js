import { pool } from '../config/database.js';

/**
 * Mencari pengguna berdasarkan email.
 * @param {string} email
 */
export async function findUserByEmail(email) {
  const [rows] = await pool.execute(
    'SELECT id, full_name, email, phone, password_hash, user_role, is_active FROM users WHERE email = ? LIMIT 1',
    [email]
  );
  return rows[0] || null;
}

/**
 * Mencari pengguna berdasarkan ID tanpa mengembalikan password_hash.
 * @param {number} id
 */
export async function findUserById(id) {
  const [rows] = await pool.execute(
    'SELECT id, full_name, email, phone, user_role, is_active FROM users WHERE id = ? LIMIT 1',
    [id]
  );
  return rows[0] || null;
}

/**
 * Mengambil nomor registrasi pendaftar terbaru milik akun orang tua.
 * @param {number} userId
 * @returns {Promise<string | null>}
 */
export async function findLatestApplicantRegNumberByUserId(userId) {
  const [rows] = await pool.execute(
    'SELECT registration_number FROM applicants WHERE user_id = ? ORDER BY id DESC LIMIT 1',
    [userId]
  );
  return rows[0]?.registration_number || null;
}

/**
 * Menyimpan akun orang tua baru.
 * @param {{ fullName: string, email: string, phone: string, passwordHash: string }} data
 */
export async function createParentUser({ fullName, email, phone, passwordHash }) {
  const [result] = await pool.execute(
    'INSERT INTO users (full_name, email, phone, password_hash, user_role, is_active) VALUES (?, ?, ?, ?, ?, 1)',
    [fullName, email, phone, passwordHash, 'parent']
  );
  return Number(result.insertId);
}
