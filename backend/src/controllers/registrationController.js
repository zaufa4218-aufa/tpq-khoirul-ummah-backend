import * as registrationService from '../services/registrationService.js';
import { sendSuccess } from '../utils/response.js';

export async function getMyRegistration(req, res, next) {
  try {
    const data = await registrationService.getMyRegistration(req.user.id);
    return sendSuccess(res, {
      statusCode: 200,
      message: data ? 'Data pendaftaran berhasil dimuat.' : 'Belum ada data pendaftaran.',
      data,
    });
  } catch (error) {
    return next(error);
  }
}

export async function createRegistration(req, res, next) {
  try {
    const data = await registrationService.createRegistration(req.user, req.body || {});
    return sendSuccess(res, {
      statusCode: 201,
      message: 'Draf pendaftaran calon santri berhasil dibuat.',
      data,
    });
  } catch (error) {
    return next(error);
  }
}

export async function updateDraft(req, res, next) {
  try {
    const data = await registrationService.updateDraft(
      req.user,
      req.params.registrationNumber,
      req.body || {}
    );
    return sendSuccess(res, {
      statusCode: 200,
      message: 'Draf formulir pendaftaran berhasil disimpan.',
      data,
    });
  } catch (error) {
    return next(error);
  }
}

export async function uploadDocument(req, res, next) {
  try {
    const result = await registrationService.saveUploadedDocument(
      req.applicant,
      req.docRequirement,
      req.file
    );
    return sendSuccess(res, {
      statusCode: 201,
      message: `Berkas ${req.docRequirement.doc_title} berhasil diunggah.`,
      data: result.data,
      meta: result.meta,
    });
  } catch (error) {
    return next(error);
  }
}

export async function deleteDocument(req, res, next) {
  try {
    const data = await registrationService.deleteDocument(
      req.user,
      req.params.registrationNumber,
      req.params.docKey
    );
    return sendSuccess(res, {
      statusCode: 200,
      message: 'Berkas berhasil dihapus.',
      data,
    });
  } catch (error) {
    return next(error);
  }
}

export async function submitRegistration(req, res, next) {
  try {
    const data = await registrationService.submitRegistration(
      req.user,
      req.params.registrationNumber
    );
    return sendSuccess(res, {
      statusCode: 200,
      message: 'Pendaftaran berhasil dikirim dan sedang menunggu verifikasi panitia TPQ.',
      data,
    });
  } catch (error) {
    return next(error);
  }
}

export async function getMyStatus(req, res, next) {
  try {
    const data = await registrationService.getMyStatus(req.user.id);
    return sendSuccess(res, {
      statusCode: 200,
      message: 'Status dan riwayat seleksi berhasil dimuat.',
      data,
    });
  } catch (error) {
    return next(error);
  }
}
