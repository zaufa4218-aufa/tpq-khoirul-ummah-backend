import * as whatsappService from '../services/whatsappService.js';
import { sendSuccess } from '../utils/response.js';

export async function getDeviceStatus(_req, res, next) {
  try {
    const data = await whatsappService.getDeviceStatus();
    return sendSuccess(res, {
      statusCode: 200,
      message: 'Status perangkat WhatsApp Gateway (Fonnte) berhasil dimuat.',
      data,
    });
  } catch (error) {
    return next(error);
  }
}

export async function sendMessage(req, res, next) {
  try {
    const data = await whatsappService.sendWhatsAppMessage(req.body || {});
    return sendSuccess(res, {
      statusCode: 200,
      message: 'Pesan WhatsApp berhasil dikirim melalui Fonnte.',
      data,
    });
  } catch (error) {
    return next(error);
  }
}

export async function notifyApplicant(req, res, next) {
  try {
    const data = await whatsappService.notifyApplicant(
      req.params.registrationNumber,
      req.body?.message
    );
    return sendSuccess(res, {
      statusCode: 200,
      message: `Notifikasi WhatsApp berhasil dikirim ke wali pendaftar ${data.registrationNumber}.`,
      data,
    });
  } catch (error) {
    return next(error);
  }
}
