import { pool } from '../config/database.js';
import { APPLICANT_STATUSES } from '../utils/validators.js';

function buildReportConditions({ status, program, academicPeriod } = {}) {
  const conditions = [];
  const params = [];

  if (status && status !== 'all') {
    conditions.push('a.application_status = ?');
    params.push(status);
  }
  if (program && program !== 'all') {
    conditions.push('(p.program_code = ? OR p.program_name = ?)');
    params.push(program, program);
  }
  if (academicPeriod && academicPeriod !== 'all') {
    conditions.push('a.academic_period = ?');
    params.push(academicPeriod);
  }

  return { conditions, params };
}

export async function getReportSummary({ program, academicPeriod } = {}) {
  const { conditions, params } = buildReportConditions({ program, academicPeriod });
  const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';

  const [rows] = await pool.execute(
    `SELECT a.application_status, COUNT(*) AS total
     FROM applicants a
     INNER JOIN programs p ON p.id = a.program_id
     ${whereClause}
     GROUP BY a.application_status`,
    params
  );

  const summary = {
    total: 0,
    draft: 0,
    pending: 0,
    fix: 0,
    verified: 0,
    accepted: 0,
    rejected: 0,
  };

  for (const row of rows) {
    const count = Number(row.total) || 0;
    if (APPLICANT_STATUSES.includes(row.application_status)) {
      summary[row.application_status] = count;
    }
    summary.total += count;
  }

  return summary;
}

export async function getReportRows({ status, program, academicPeriod } = {}) {
  const { conditions, params } = buildReportConditions({ status, program, academicPeriod });
  const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';

  const [rows] = await pool.execute(
    `SELECT a.registration_number, a.student_full_name, a.guardian_name, a.age_years,
            p.program_name, p.program_code, a.registration_date, a.application_status, a.academic_period
     FROM applicants a
     INNER JOIN programs p ON p.id = a.program_id
     ${whereClause}
     ORDER BY a.registration_date DESC, a.id DESC`,
    params
  );

  return rows;
}
