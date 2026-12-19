import { AppError } from '../middleware/errorHandler.js';
import * as publicRepository from '../repositories/publicRepository.js';
import * as reportRepository from '../repositories/reportRepository.js';
import { APPLICANT_STATUSES, formatDateOnly } from '../utils/validators.js';

export async function getPpdbReport({ status = 'all', program = 'all', academicPeriod } = {}) {
  if (status && status !== 'all' && !APPLICANT_STATUSES.includes(status)) {
    throw new AppError(`Filter status "${status}" tidak valid.`, 400, {
      errorCode: 'INVALID_STATUS_FILTER',
    });
  }

  let effectivePeriod = academicPeriod;
  if (!effectivePeriod) {
    const ppdbConfig = await publicRepository.getSettingByKey('ppdb_config');
    effectivePeriod = ppdbConfig?.value?.academicPeriod || 'all';
  }

  const [summary, rawRows] = await Promise.all([
    reportRepository.getReportSummary({ program, academicPeriod: effectivePeriod }),
    reportRepository.getReportRows({ status, program, academicPeriod: effectivePeriod }),
  ]);

  const rows = rawRows.map((row) => ({
    id: row.registration_number,
    namaSantri: row.student_full_name,
    namaWali: row.guardian_name,
    usia: Number(row.age_years),
    program: row.program_name,
    programCode: row.program_code,
    tanggalDaftar: formatDateOnly(row.registration_date),
    status: row.application_status,
  }));

  return {
    data: {
      summary,
      rows,
    },
    meta: {
      academicPeriod: effectivePeriod,
      statusFilter: status || 'all',
      programFilter: program || 'all',
      totalRows: rows.length,
    },
  };
}
