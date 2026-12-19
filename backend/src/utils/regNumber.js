/**
 * Menghasilkan nomor registrasi unik berformat PPD-YYYY-XXX.
 * Wajib dipanggil di dalam transaksi aktif untuk mencegah race condition.
 * @param {import('mysql2/promise').PoolConnection} connection
 * @param {number} [year]
 * @returns {Promise<string>}
 */
export async function generateNextRegistrationNumber(connection, year = new Date().getFullYear()) {
  const prefix = `PPD-${year}-`;
  const [rows] = await connection.execute(
    'SELECT registration_number FROM applicants WHERE registration_number LIKE ? ORDER BY registration_number DESC LIMIT 1 FOR UPDATE',
    [`${prefix}%`]
  );

  let nextSeq = 1;
  if (rows.length > 0 && rows[0].registration_number) {
    const parts = rows[0].registration_number.split('-');
    const lastSeq = Number.parseInt(parts[2], 10);
    if (Number.isInteger(lastSeq) && lastSeq >= 1) {
      nextSeq = lastSeq + 1;
    }
  }

  return `${prefix}${String(nextSeq).padStart(3, '0')}`;
}
