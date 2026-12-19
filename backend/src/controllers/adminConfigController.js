import * as adminConfigService from '../services/adminConfigService.js';
import { sendSuccess } from '../utils/response.js';

export async function updateSchedule(req, res, next) {
  try {
    const data = await adminConfigService.updateSchedule(req.params.id, req.body || {});
    return sendSuccess(res, {
      statusCode: 200,
      message: 'Jadwal PPDB berhasil diperbarui.',
      data,
    });
  } catch (error) {
    return next(error);
  }
}

export async function updateSetting(req, res, next) {
  try {
    const payload = req.body?.value !== undefined ? req.body.value : req.body;
    const data = await adminConfigService.updateSetting(req.user.id, req.params.key, payload);
    return sendSuccess(res, {
      statusCode: 200,
      message: `Konfigurasi ${req.params.key} berhasil diperbarui.`,
      data,
    });
  } catch (error) {
    return next(error);
  }
}

export async function createFaq(req, res, next) {
  try {
    const data = await adminConfigService.createFaq(req.body || {});
    return sendSuccess(res, {
      statusCode: 201,
      message: 'FAQ baru berhasil ditambahkan.',
      data,
    });
  } catch (error) {
    return next(error);
  }
}

export async function updateFaq(req, res, next) {
  try {
    const data = await adminConfigService.updateFaq(req.params.id, req.body || {});
    return sendSuccess(res, {
      statusCode: 200,
      message: 'FAQ berhasil diperbarui.',
      data,
    });
  } catch (error) {
    return next(error);
  }
}

export async function deleteFaq(req, res, next) {
  try {
    const data = await adminConfigService.deleteFaq(req.params.id);
    return sendSuccess(res, {
      statusCode: 200,
      message: 'FAQ berhasil dihapus.',
      data,
    });
  } catch (error) {
    return next(error);
  }
}
