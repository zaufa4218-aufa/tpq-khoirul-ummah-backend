import * as authService from '../services/authService.js';
import { sendSuccess } from '../utils/response.js';

export async function register(req, res, next) {
  try {
    const result = await authService.registerParent(req.body || {});
    return sendSuccess(res, {
      statusCode: 201,
      message: 'Akun orang tua/wali berhasil didaftarkan.',
      data: result,
    });
  } catch (error) {
    return next(error);
  }
}

export async function login(req, res, next) {
  try {
    const result = await authService.login(req.body || {});
    return sendSuccess(res, {
      statusCode: 200,
      message: 'Berhasil masuk ke portal.',
      data: result,
    });
  } catch (error) {
    return next(error);
  }
}

export async function me(req, res, next) {
  try {
    const profile = await authService.getCurrentProfile(req.user);
    return sendSuccess(res, {
      statusCode: 200,
      message: 'Profil pengguna berhasil dimuat.',
      data: profile,
    });
  } catch (error) {
    return next(error);
  }
}
