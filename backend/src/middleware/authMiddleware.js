import jwt from 'jsonwebtoken';
import env from '../config/env.js';
import { AppError } from './errorHandler.js';
import * as authRepository from '../repositories/authRepository.js';

/**
 * Memverifikasi Bearer JWT dan menginjeksikan profil user aktif ke req.user.
 */
export async function authenticate(req, _res, next) {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      throw new AppError('Token autentikasi tidak ditemukan.', 401, {
        errorCode: 'UNAUTHORIZED',
      });
    }

    const token = authHeader.slice(7).trim();
    if (!token) {
      throw new AppError('Token autentikasi tidak valid.', 401, {
        errorCode: 'UNAUTHORIZED',
      });
    }

    let payload;
    try {
      payload = jwt.verify(token, env.jwt.secret);
    } catch (error) {
      const message =
        error.name === 'TokenExpiredError'
          ? 'Sesi login telah berakhir. Silakan masuk kembali.'
          : 'Token autentikasi tidak valid.';
      throw new AppError(message, 401, { errorCode: 'INVALID_TOKEN' });
    }

    const userId = Number(payload.sub);
    if (!Number.isInteger(userId) || userId <= 0) {
      throw new AppError('Token autentikasi tidak valid.', 401, {
        errorCode: 'INVALID_TOKEN',
      });
    }

    const user = await authRepository.findUserById(userId);
    if (!user || !user.is_active) {
      throw new AppError('Akun pengguna tidak ditemukan atau tidak aktif.', 401, {
        errorCode: 'ACCOUNT_INACTIVE',
      });
    }

    req.user = {
      id: Number(user.id),
      name: user.full_name,
      email: user.email,
      phone: user.phone,
      role: user.user_role,
    };

    return next();
  } catch (error) {
    return next(error);
  }
}
