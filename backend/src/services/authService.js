import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import env from '../config/env.js';
import { AppError } from '../middleware/errorHandler.js';
import * as authRepository from '../repositories/authRepository.js';
import { isValidEmail, isValidPhone } from '../utils/validators.js';

function signToken(user) {
  return jwt.sign(
    {
      sub: Number(user.id),
      email: user.email,
      role: user.user_role || user.role,
    },
    env.jwt.secret,
    { expiresIn: env.jwt.expiresIn }
  );
}

function formatUserResponse(user, applicantId = null) {
  return {
    id: Number(user.id),
    name: user.full_name || user.name,
    email: user.email,
    phone: user.phone || null,
    role: user.user_role || user.role,
    applicantId,
  };
}

/**
 * Mendaftarkan akun baru Orang Tua/Wali dengan peran default 'parent'.
 */
export async function registerParent({ namaWali, email, phone, password }) {
  const cleanName = typeof namaWali === 'string' ? namaWali.trim() : '';
  const cleanEmail = typeof email === 'string' ? email.trim().toLowerCase() : '';
  const cleanPhone = typeof phone === 'string' ? phone.trim() : '';

  if (!cleanName) {
    throw new AppError('Nama lengkap orang tua/wali wajib diisi.', 400, {
      errorCode: 'VALIDATION_ERROR',
      details: { field: 'namaWali' },
    });
  }
  if (!isValidEmail(cleanEmail)) {
    throw new AppError('Format email tidak valid.', 400, {
      errorCode: 'VALIDATION_ERROR',
      details: { field: 'email' },
    });
  }
  if (!isValidPhone(cleanPhone)) {
    throw new AppError('Nomor telepon/WhatsApp minimal 10 digit angka.', 400, {
      errorCode: 'VALIDATION_ERROR',
      details: { field: 'phone' },
    });
  }
  if (typeof password !== 'string' || password.length < 6) {
    throw new AppError('Kata sandi minimal terdiri dari 6 karakter.', 400, {
      errorCode: 'VALIDATION_ERROR',
      details: { field: 'password' },
    });
  }

  const existing = await authRepository.findUserByEmail(cleanEmail);
  if (existing) {
    throw new AppError('Email sudah terdaftar. Silakan gunakan email lain atau masuk ke portal.', 409, {
      errorCode: 'EMAIL_ALREADY_EXISTS',
    });
  }

  const passwordHash = await bcrypt.hash(password, 10);
  const newUserId = await authRepository.createParentUser({
    fullName: cleanName,
    email: cleanEmail,
    phone: cleanPhone,
    passwordHash,
  });

  const user = await authRepository.findUserById(newUserId);
  const token = signToken(user);

  return {
    token,
    user: formatUserResponse(user, null),
  };
}

/**
 * Memverifikasi kredensial dan menghasilkan JWT untuk peran 'parent' maupun 'admin'.
 */
export async function login({ email, password }) {
  const cleanEmail = typeof email === 'string' ? email.trim().toLowerCase() : '';
  if (!isValidEmail(cleanEmail) || typeof password !== 'string' || password === '') {
    throw new AppError('Email dan kata sandi wajib diisi dengan format yang benar.', 400, {
      errorCode: 'VALIDATION_ERROR',
    });
  }

  const user = await authRepository.findUserByEmail(cleanEmail);
  if (!user) {
    throw new AppError('Email atau kata sandi salah.', 401, {
      errorCode: 'INVALID_CREDENTIALS',
    });
  }

  if (!user.is_active) {
    throw new AppError('Akun Anda sedang dinonaktifkan. Hubungi panitia TPQ.', 403, {
      errorCode: 'ACCOUNT_DISABLED',
    });
  }

  const isPasswordMatch = await bcrypt.compare(password, user.password_hash);
  if (!isPasswordMatch) {
    throw new AppError('Email atau kata sandi salah.', 401, {
      errorCode: 'INVALID_CREDENTIALS',
    });
  }

  const applicantId =
    user.user_role === 'parent'
      ? await authRepository.findLatestApplicantRegNumberByUserId(Number(user.id))
      : null;

  const token = signToken(user);

  return {
    token,
    user: formatUserResponse(user, applicantId),
  };
}

/**
 * Mengambil profil pengguna yang sedang login beserta ID pendaftar aktif (jika parent).
 */
export async function getCurrentProfile(currentUser) {
  const applicantId =
    currentUser.role === 'parent'
      ? await authRepository.findLatestApplicantRegNumberByUserId(currentUser.id)
      : null;

  return formatUserResponse(currentUser, applicantId);
}
