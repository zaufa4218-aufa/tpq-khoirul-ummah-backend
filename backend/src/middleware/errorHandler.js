import multer from 'multer';
import env from '../config/env.js';
import { sendError } from '../utils/response.js';

/**
 * Custom error untuk kesalahan operasional API yang terstruktur.
 */
export class AppError extends Error {
  /**
   * @param {string} message
   * @param {number} [statusCode=500]
   * @param {Record<string, unknown> | null} [meta=null]
   */
  constructor(message, statusCode = 500, meta = null) {
    super(message);
    this.name = 'AppError';
    this.statusCode = statusCode;
    this.meta = meta;
    this.isOperational = true;
    Error.captureStackTrace(this, this.constructor);
  }
}

/**
 * Middleware untuk menangani rute yang tidak terdaftar (404 Not Found).
 */
export function notFoundHandler(req, _res, next) {
  next(
    new AppError(`Endpoint ${req.method} ${req.originalUrl} tidak ditemukan.`, 404, {
      errorCode: 'ROUTE_NOT_FOUND',
    })
  );
}

/**
 * Global error handler yang menjaga format Standard Response Envelope.
 */
export function errorHandler(err, _req, res, _next) {
  if (err instanceof SyntaxError && err.status === 400 && 'body' in err) {
    return sendError(res, {
      statusCode: 400,
      message: 'Format JSON pada body request tidak valid.',
      meta: { errorCode: 'INVALID_JSON' },
    });
  }

  if (err instanceof multer.MulterError) {
    if (err.code === 'LIMIT_FILE_SIZE') {
      return sendError(res, {
        statusCode: 413,
        message: 'Ukuran berkas melebihi batas maksimal yang diizinkan.',
        meta: { errorCode: 'FILE_TOO_LARGE' },
      });
    }
    return sendError(res, {
      statusCode: 400,
      message: `Gagal mengunggah berkas: ${err.message}`,
      meta: { errorCode: err.code || 'UPLOAD_ERROR' },
    });
  }

  if (err instanceof AppError || err?.isOperational) {
    return sendError(res, {
      statusCode: err.statusCode || 500,
      message: err.message,
      meta: err.meta ?? null,
    });
  }

  if (env.nodeEnv !== 'production') {
    console.error('[Unhandled Error]', err);
  } else {
    console.error('[Unhandled Error]', err?.message || 'Unknown internal error');
  }

  return sendError(res, {
    statusCode: 500,
    message: 'Terjadi kesalahan internal pada server.',
    meta: { errorCode: 'INTERNAL_SERVER_ERROR' },
  });
}
