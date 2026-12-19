/**
 * Mengirim respons sukses sesuai Standard Response Envelope API_SPECH.md.
 * @param {import('express').Response} res
 * @param {{ statusCode?: number, message?: string, data?: unknown, meta?: Record<string, unknown> | null }} [options]
 */
export function sendSuccess(res, { statusCode = 200, message = 'Permintaan berhasil diproses.', data = null, meta = null } = {}) {
  return res.status(statusCode).json({
    success: true,
    message,
    data,
    meta,
  });
}

/**
 * Mengirim respons gagal sesuai Standard Response Envelope API_SPECH.md.
 * @param {import('express').Response} res
 * @param {{ statusCode?: number, message?: string, meta?: Record<string, unknown> | null }} [options]
 */
export function sendError(res, { statusCode = 500, message = 'Terjadi kesalahan pada server.', meta = null } = {}) {
  return res.status(statusCode).json({
    success: false,
    message,
    data: null,
    meta,
  });
}
