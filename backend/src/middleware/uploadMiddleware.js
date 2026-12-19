import fs from 'node:fs';
import path from 'node:path';
import multer from 'multer';
import env from '../config/env.js';
import * as applicantRepository from '../repositories/applicantRepository.js';
import * as publicRepository from '../repositories/publicRepository.js';
import { AppError } from './errorHandler.js';

const FORMAT_MIME_MAP = {
  PDF: { mimes: ['application/pdf'], exts: ['.pdf'] },
  JPG: { mimes: ['image/jpeg', 'image/jpg'], exts: ['.jpg', '.jpeg'] },
  PNG: { mimes: ['image/png'], exts: ['.png'] },
};

function isAllowedFile(file, allowedFormatsStr) {
  const formats = allowedFormatsStr
    .split(',')
    .map((f) => f.trim().toUpperCase())
    .filter(Boolean);

  const ext = path.extname(file.originalname || '').toLowerCase();
  const mime = (file.mimetype || '').toLowerCase();

  return formats.some((fmt) => {
    const spec = FORMAT_MIME_MAP[fmt];
    if (!spec) return false;
    return spec.mimes.includes(mime) && spec.exts.includes(ext);
  });
}

/**
 * Memvalidasi kepemilikan registrasi, status editable, dan docKey lalu
 * mengunggah satu file menggunakan Multer dengan batas ukuran & format per dokumen.
 */
export async function handleDocumentUpload(req, res, next) {
  try {
    const { registrationNumber, docKey } = req.params;

    const applicant = await applicantRepository.findByRegistrationNumber(registrationNumber);
    if (!applicant) {
      throw new AppError(`Data pendaftaran ${registrationNumber} tidak ditemukan.`, 404, {
        errorCode: 'REGISTRATION_NOT_FOUND',
      });
    }

    if (Number(applicant.user_id) !== Number(req.user.id)) {
      throw new AppError('Anda tidak memiliki izin untuk mengunggah berkas pada pendaftaran ini.', 403, {
        errorCode: 'FORBIDDEN',
      });
    }

    if (!['draft', 'fix'].includes(applicant.application_status)) {
      throw new AppError('Berkas hanya dapat diunggah atau diubah saat status Draf atau Perlu Perbaikan.', 409, {
        errorCode: 'INVALID_STATUS_FOR_UPLOAD',
      });
    }

    const docRequirement = await publicRepository.getDocumentRequirementByKey(docKey);
    if (!docRequirement) {
      throw new AppError(`Jenis dokumen "${docKey}" tidak dikenal.`, 404, {
        errorCode: 'DOC_KEY_NOT_FOUND',
      });
    }

    req.applicant = applicant;
    req.docRequirement = docRequirement;

    const storage = multer.diskStorage({
      destination: (_req, _file, cb) => {
        const targetDir = path.join(env.uploadDir, applicant.registration_number);
        fs.mkdirSync(targetDir, { recursive: true });
        cb(null, targetDir);
      },
      filename: (_req, file, cb) => {
        const ext = path.extname(file.originalname || '').toLowerCase();
        cb(null, `${docRequirement.doc_key}-${Date.now()}${ext}`);
      },
    });

    const upload = multer({
      storage,
      limits: {
        fileSize: Number(docRequirement.max_size_bytes),
        files: 1,
      },
      fileFilter: (_req, file, cb) => {
        if (!isAllowedFile(file, docRequirement.allowed_formats)) {
          return cb(
            new AppError(
              `Format berkas tidak didukung. Format yang diizinkan untuk ${docRequirement.doc_title}: ${docRequirement.allowed_formats}.`,
              415,
              { errorCode: 'UNSUPPORTED_MEDIA_TYPE' }
            )
          );
        }
        return cb(null, true);
      },
    }).single('file');

    return upload(req, res, (err) => {
      if (err) {
        if (err instanceof multer.MulterError && err.code === 'LIMIT_FILE_SIZE') {
          return next(
            new AppError(
              `Ukuran berkas melebihi batas maksimal (${docRequirement.max_size_label}) untuk ${docRequirement.doc_title}.`,
              413,
              { errorCode: 'FILE_TOO_LARGE' }
            )
          );
        }
        return next(err);
      }
      return next();
    });
  } catch (error) {
    return next(error);
  }
}
