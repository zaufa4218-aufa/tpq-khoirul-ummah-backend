import { testConnection } from '../config/database.js';
import { sendError, sendSuccess } from '../utils/response.js';

const SERVICE_NAME = 'ppdb-tpq-khoirul-ummah-backend';

/**
 * Health check API dan konektivitas pool MySQL.
 */
export async function getHealth(_req, res) {
  const timestamp = new Date().toISOString();

  try {
    await testConnection();
    return sendSuccess(res, {
      statusCode: 200,
      message: 'Layanan API PPDB TPQ Khoirul Ummah berjalan normal.',
      data: {
        service: SERVICE_NAME,
        status: 'ok',
        database: 'connected',
        timestamp,
      },
    });
  } catch (_error) {
    return sendError(res, {
      statusCode: 503,
      message: 'Layanan API berjalan, namun koneksi database terputus.',
      meta: {
        errorCode: 'DATABASE_DISCONNECTED',
        service: SERVICE_NAME,
        status: 'error',
        database: 'disconnected',
        timestamp,
      },
    });
  }
}
