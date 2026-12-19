import * as publicService from '../services/publicService.js';
import { sendSuccess } from '../utils/response.js';

export async function getPpdbInfo(_req, res, next) {
  try {
    const result = await publicService.getPpdbInfo();
    return sendSuccess(res, {
      statusCode: 200,
      message: 'Informasi publik PPDB berhasil dimuat.',
      data: result.data,
      meta: result.meta,
    });
  } catch (error) {
    return next(error);
  }
}

export async function getPrograms(_req, res, next) {
  try {
    const data = await publicService.getPrograms();
    return sendSuccess(res, {
      statusCode: 200,
      message: 'Daftar program belajar berhasil dimuat.',
      data,
    });
  } catch (error) {
    return next(error);
  }
}

export async function getSchedules(_req, res, next) {
  try {
    const data = await publicService.getSchedules();
    return sendSuccess(res, {
      statusCode: 200,
      message: 'Jadwal PPDB berhasil dimuat.',
      data,
    });
  } catch (error) {
    return next(error);
  }
}

export async function getRequirements(_req, res, next) {
  try {
    const data = await publicService.getRequirements();
    return sendSuccess(res, {
      statusCode: 200,
      message: 'Persyaratan pendaftaran PPDB berhasil dimuat.',
      data,
    });
  } catch (error) {
    return next(error);
  }
}

export async function getFaqs(_req, res, next) {
  try {
    const data = await publicService.getFaqs();
    return sendSuccess(res, {
      statusCode: 200,
      message: 'Daftar FAQ PPDB berhasil dimuat.',
      data,
    });
  } catch (error) {
    return next(error);
  }
}
