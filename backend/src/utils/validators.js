export const APPLICANT_STATUSES = ['draft', 'pending', 'fix', 'verified', 'accepted', 'rejected'];
export const GENDERS = ['L', 'P'];
export const SCHEDULE_STATUSES = ['pending', 'active', 'completed'];
export const DOC_KEYS = ['aktaKelahiran', 'kartuKeluarga', 'pasFoto', 'ktpWali', 'domisili'];
export const REQUIRED_DOC_KEYS = ['aktaKelahiran', 'kartuKeluarga', 'pasFoto', 'ktpWali'];

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const NIK_REGEX = /^\d{16}$/;
const DATE_REGEX = /^\d{4}-\d{2}-\d{2}$/;

/**
 * Mengurai nilai JSON dari MySQL/MariaDB secara aman (string atau object).
 * @param {unknown} value
 * @returns {any}
 */
export function parseJsonColumn(value) {
  if (typeof value === 'string') {
    return JSON.parse(value);
  }
  return value;
}

/**
 * Memformat tanggal dari MySQL (Date atau string) menjadi YYYY-MM-DD.
 * @param {Date | string | null | undefined} value
 * @returns {string | null}
 */
export function formatDateOnly(value) {
  if (!value) return null;
  if (value instanceof Date) {
    const year = value.getFullYear();
    const month = String(value.getMonth() + 1).padStart(2, '0');
    const day = String(value.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  }
  const str = String(value);
  return str.length >= 10 ? str.slice(0, 10) : str;
}

/**
 * Memformat nilai Date/timestamp menjadi ISO string atau null.
 * @param {Date | string | null | undefined} value
 * @returns {string | null}
 */
export function formatIsoDateTime(value) {
  if (!value) return null;
  const date = value instanceof Date ? value : new Date(value);
  return Number.isNaN(date.getTime()) ? null : date.toISOString();
}

/**
 * Memformat ukuran file dalam byte menjadi label mudah dibaca (KB / MB).
 * @param {number} bytes
 * @returns {string}
 */
export function formatFileSizeLabel(bytes) {
  if (!Number.isFinite(bytes) || bytes < 0) return '0 KB';
  if (bytes >= 1024 * 1024) {
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  }
  return `${Math.max(1, Math.round(bytes / 1024))} KB`;
}

/**
 * Validasi format email.
 * @param {unknown} value
 * @returns {boolean}
 */
export function isValidEmail(value) {
  return typeof value === 'string' && EMAIL_REGEX.test(value.trim());
}

/**
 * Validasi NIK tepat 16 digit angka.
 * @param {unknown} value
 * @returns {boolean}
 */
export function isValidNik(value) {
  return typeof value === 'string' && NIK_REGEX.test(value.trim());
}

/**
 * Validasi nomor telepon/WhatsApp (minimal 10 digit angka, maksimal 15 digit).
 * @param {unknown} value
 * @returns {boolean}
 */
export function isValidPhone(value) {
  if (typeof value !== 'string') return false;
  const normalized = value.trim().replace(/[\s\-()]/g, '');
  const digits = normalized.startsWith('+') ? normalized.slice(1) : normalized;
  return /^\d{10,15}$/.test(digits);
}

/**
 * Validasi tanggal format YYYY-MM-DD yang valid secara kalender dan tidak di masa depan.
 * @param {unknown} value
 * @returns {boolean}
 */
export function isValidBirthDate(value) {
  if (typeof value !== 'string' || !DATE_REGEX.test(value.trim())) return false;
  const [y, m, d] = value.trim().split('-').map(Number);
  const parsed = new Date(Date.UTC(y, m - 1, d));
  if (
    parsed.getUTCFullYear() !== y ||
    parsed.getUTCMonth() !== m - 1 ||
    parsed.getUTCDate() !== d
  ) {
    return false;
  }
  const today = new Date();
  const todayUtc = Date.UTC(today.getUTCFullYear(), today.getUTCMonth(), today.getUTCDate());
  return parsed.getTime() <= todayUtc;
}

/**
 * Menghitung usia dalam tahun penuh berdasarkan tanggal lahir (YYYY-MM-DD).
 * @param {string} birthDateStr
 * @returns {number}
 */
export function calculateAgeYears(birthDateStr) {
  const [y, m, d] = birthDateStr.trim().split('-').map(Number);
  const now = new Date();
  let age = now.getFullYear() - y;
  const monthDiff = now.getMonth() + 1 - m;
  if (monthDiff < 0 || (monthDiff === 0 && now.getDate() < d)) {
    age -= 1;
  }
  return Math.max(0, age);
}

/**
 * Memetakan docKey alias dari admin frontend ('foto' -> 'pasFoto').
 * @param {string} docKey
 * @returns {string}
 */
export function normalizeDocKey(docKey) {
  if (docKey === 'foto') return 'pasFoto';
  return docKey;
}
