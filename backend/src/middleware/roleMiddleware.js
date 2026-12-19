import { AppError } from './errorHandler.js';

/**
 * Membatasi akses endpoint berdasarkan peran pengguna (RBAC).
 * @param {...('parent' | 'admin')} allowedRoles
 */
export function authorize(...allowedRoles) {
  return (req, _res, next) => {
    if (!req.user) {
      return next(
        new AppError('Autentikasi diperlukan untuk mengakses resource ini.', 401, {
          errorCode: 'UNAUTHORIZED',
        })
      );
    }

    if (!allowedRoles.includes(req.user.role)) {
      return next(
        new AppError('Anda tidak memiliki izin untuk mengakses resource ini.', 403, {
          errorCode: 'FORBIDDEN',
        })
      );
    }

    return next();
  };
}
