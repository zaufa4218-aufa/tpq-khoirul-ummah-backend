import * as adminApplicantService from '../services/adminApplicantService.js';
import { sendSuccess } from '../utils/response.js';

export async function getDashboard(_req, res, next) {
  try {
    const data = await adminApplicantService.getDashboardSummary();
    return sendSuccess(res, {
      statusCode: 200,
      message: 'Ringkasan dashboard admin berhasil dimuat.',
      data,
    });
  } catch (error) {
    return next(error);
  }
}

export async function listApplicants(req, res, next) {
  try {
    const { search, status, program, academicPeriod, page, limit } = req.query;
    const result = await adminApplicantService.listApplicants({
      search,
      status,
      program,
      academicPeriod,
      page,
      limit,
    });
    return sendSuccess(res, {
      statusCode: 200,
      message: 'Daftar pendaftar berhasil dimuat.',
      data: result.data,
      meta: result.meta,
    });
  } catch (error) {
    return next(error);
  }
}

export async function getApplicantDetail(req, res, next) {
  try {
    const data = await adminApplicantService.getApplicantDetail(req.params.registrationNumber);
    return sendSuccess(res, {
      statusCode: 200,
      message: 'Detail pendaftar berhasil dimuat.',
      data,
    });
  } catch (error) {
    return next(error);
  }
}

export async function updateApplicant(req, res, next) {
  try {
    const data = await adminApplicantService.updateApplicantBiodata(
      req.params.registrationNumber,
      req.body || {}
    );
    return sendSuccess(res, {
      statusCode: 200,
      message: 'Data biodata pendaftar berhasil diperbarui.',
      data,
    });
  } catch (error) {
    return next(error);
  }
}
