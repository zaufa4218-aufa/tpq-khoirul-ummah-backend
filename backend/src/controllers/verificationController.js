import * as verificationService from '../services/verificationService.js';
import { sendSuccess } from '../utils/response.js';

export async function listVerifications(req, res, next) {
  try {
    const tab = req.query.tab || 'pending';
    const data = await verificationService.listVerificationQueue(tab);
    return sendSuccess(res, {
      statusCode: 200,
      message: 'Antrean verifikasi berkas berhasil dimuat.',
      data,
      meta: { tab, total: data.length },
    });
  } catch (error) {
    return next(error);
  }
}

export async function toggleDocumentVerification(req, res, next) {
  try {
    const data = await verificationService.toggleDocumentVerification(
      req.user.id,
      req.params.registrationNumber,
      req.params.docKey,
      req.body?.isVerified
    );
    return sendSuccess(res, {
      statusCode: 200,
      message: 'Status verifikasi berkas berhasil diperbarui.',
      data,
    });
  } catch (error) {
    return next(error);
  }
}

export async function updateVerificationStatus(req, res, next) {
  try {
    const result = await verificationService.updateVerificationStatus(
      req.user.id,
      req.params.registrationNumber,
      req.body || {}
    );
    return sendSuccess(res, {
      statusCode: 200,
      message: result.message,
      data: result.data,
    });
  } catch (error) {
    return next(error);
  }
}

export async function setFinalDecision(req, res, next) {
  try {
    const result = await verificationService.setFinalDecision(
      req.user.id,
      req.params.registrationNumber,
      req.body || {}
    );
    return sendSuccess(res, {
      statusCode: 200,
      message: result.message,
      data: result.data,
    });
  } catch (error) {
    return next(error);
  }
}
