import * as reportService from '../services/reportService.js';
import { sendSuccess } from '../utils/response.js';

export async function getReports(req, res, next) {
  try {
    const { status, program, academicPeriod } = req.query;
    const result = await reportService.getPpdbReport({
      status,
      program,
      academicPeriod,
    });
    return sendSuccess(res, {
      statusCode: 200,
      message: 'Laporan rekapitulasi PPDB berhasil dimuat.',
      data: result.data,
      meta: result.meta,
    });
  } catch (error) {
    return next(error);
  }
}
