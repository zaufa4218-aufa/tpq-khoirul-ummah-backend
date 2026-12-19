import { pool } from '../config/database.js';
import { APPLICANT_STATUSES } from '../utils/validators.js';

const APPLICANT_SELECT_FIELDS = `
  a.id, a.registration_number, a.user_id, a.program_id, a.academic_period,
  a.student_full_name, a.student_nickname, a.nik, a.birth_place, a.birth_date,
  a.age_years, a.gender, a.child_order, a.siblings_count, a.medical_history,
  a.father_name, a.father_job, a.mother_name, a.mother_job, a.guardian_name,
  a.whatsapp_number, a.guardian_email, a.domicile_address, a.special_notes,
  a.registration_date, a.application_status, a.verifier_notes,
  a.submitted_at, a.verified_at, a.decided_at, a.last_saved_at,
  p.program_code, p.program_name
`;

/**
 * Mengambil agregat jumlah pendaftar per status.
 */
export async function getStatusSummary(filters = {}) {
  const { conditions, params } = buildFilterConditions(filters);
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

/**
 * Mengambil N pendaftar terbaru beserta nama program.
 * @param {number} [limit=5]
 */
export async function findRecentApplicants(limit = 5) {
  const safeLimit = Math.max(1, Math.min(50, Number.parseInt(limit, 10) || 5));
  const [rows] = await pool.query(
    `SELECT a.registration_number, a.student_full_name, a.guardian_name, a.age_years,
            p.program_name, a.registration_date, a.application_status
     FROM applicants a
     INNER JOIN programs p ON p.id = a.program_id
     ORDER BY a.registration_date DESC, a.id DESC
     LIMIT ?`,
    [safeLimit]
  );
  return rows;
}

export async function findProgramByCodeOrId(programInput) {
  if (programInput === undefined || programInput === null || String(programInput).trim() === '') {
    return null;
  }
  const str = String(programInput).trim();
  const numericId = /^\d+$/.test(str) ? Number.parseInt(str, 10) : -1;
  const [rows] = await pool.execute(
    'SELECT id, program_code, program_name, min_age, max_age FROM programs WHERE is_active = 1 AND (program_code = ? OR id = ?) LIMIT 1',
    [str, numericId]
  );
  return rows[0] || null;
}

export async function findLatestByUserId(userId) {
  const [rows] = await pool.execute(
    `SELECT ${APPLICANT_SELECT_FIELDS}
     FROM applicants a
     INNER JOIN programs p ON p.id = a.program_id
     WHERE a.user_id = ?
     ORDER BY a.id DESC
     LIMIT 1`,
    [userId]
  );
  return rows[0] || null;
}

export async function findByRegistrationNumber(registrationNumber) {
  const [rows] = await pool.execute(
    `SELECT ${APPLICANT_SELECT_FIELDS}
     FROM applicants a
     INNER JOIN programs p ON p.id = a.program_id
     WHERE a.registration_number = ?
     LIMIT 1`,
    [registrationNumber]
  );
  return rows[0] || null;
}

export async function createApplicant(connection, data) {
  const [result] = await connection.execute(
    `INSERT INTO applicants (
       registration_number, user_id, program_id, academic_period,
       student_full_name, student_nickname, nik, birth_place, birth_date,
       age_years, gender, child_order, siblings_count, medical_history,
       father_name, father_job, mother_name, mother_job, guardian_name,
       whatsapp_number, guardian_email, domicile_address, special_notes,
       registration_date, application_status, verifier_notes, last_saved_at
     ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, CURDATE(), 'draft', '', NOW())`,
    [
      data.registrationNumber,
      data.userId,
      data.programId,
      data.academicPeriod,
      data.studentFullName,
      data.studentNickname,
      data.nik,
      data.birthPlace,
      data.birthDate,
      data.ageYears,
      data.gender,
      data.childOrder,
      data.siblingsCount,
      data.medicalHistory,
      data.fatherName,
      data.fatherJob,
      data.motherName,
      data.motherJob,
      data.guardianName,
      data.whatsappNumber,
      data.guardianEmail,
      data.domicileAddress,
      data.specialNotes,
    ]
  );
  return Number(result.insertId);
}

export async function updateApplicantBiodata(applicantId, data) {
  await pool.execute(
    `UPDATE applicants
     SET program_id = ?,
         student_full_name = ?,
         student_nickname = ?,
         nik = ?,
         birth_place = ?,
         birth_date = ?,
         age_years = ?,
         gender = ?,
         child_order = ?,
         siblings_count = ?,
         medical_history = ?,
         father_name = ?,
         father_job = ?,
         mother_name = ?,
         mother_job = ?,
         guardian_name = ?,
         whatsapp_number = ?,
         guardian_email = ?,
         domicile_address = ?,
         special_notes = ?,
         last_saved_at = NOW()
     WHERE id = ?`,
    [
      data.programId,
      data.studentFullName,
      data.studentNickname,
      data.nik,
      data.birthPlace,
      data.birthDate,
      data.ageYears,
      data.gender,
      data.childOrder,
      data.siblingsCount,
      data.medicalHistory,
      data.fatherName,
      data.fatherJob,
      data.motherName,
      data.motherJob,
      data.guardianName,
      data.whatsappNumber,
      data.guardianEmail,
      data.domicileAddress,
      data.specialNotes,
      applicantId,
    ]
  );
}

export async function markSubmitted(connection, applicantId) {
  await connection.execute(
    `UPDATE applicants
     SET application_status = 'pending',
         submitted_at = NOW(),
         last_saved_at = NOW()
     WHERE id = ?`,
    [applicantId]
  );
}

export async function updateVerificationStatus(connection, applicantId, { status, notes }) {
  const verifiedAt = status === 'verified' ? new Date() : null;
  await connection.execute(
    `UPDATE applicants
     SET application_status = ?,
         verifier_notes = ?,
         verified_at = ?
     WHERE id = ?`,
    [status, notes, verifiedAt, applicantId]
  );
}

export async function updateFinalDecision(connection, applicantId, { decision, notes }) {
  await connection.execute(
    `UPDATE applicants
     SET application_status = ?,
         verifier_notes = ?,
         decided_at = NOW()
     WHERE id = ?`,
    [decision, notes, applicantId]
  );
}

function buildFilterConditions({ search, status, statuses, program, academicPeriod } = {}) {
  const conditions = [];
  const params = [];

  if (search && String(search).trim() !== '') {
    const term = `%${String(search).trim()}%`;
    conditions.push('(a.student_full_name LIKE ? OR a.guardian_name LIKE ? OR a.registration_number LIKE ?)');
    params.push(term, term, term);
  }

  if (Array.isArray(statuses) && statuses.length > 0) {
    const placeholders = statuses.map(() => '?').join(', ');
    conditions.push(`a.application_status IN (${placeholders})`);
    params.push(...statuses);
  } else if (status && status !== 'all') {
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

export async function findApplicantsPaginated({ search, status, program, academicPeriod, page = 1, limit = 20 }) {
  const { conditions, params } = buildFilterConditions({ search, status, program, academicPeriod });
  const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';

  const [countRows] = await pool.execute(
    `SELECT COUNT(*) AS total
     FROM applicants a
     INNER JOIN programs p ON p.id = a.program_id
     ${whereClause}`,
    params
  );
  const total = Number(countRows[0]?.total || 0);

  const safeLimit = Math.max(1, Math.min(100, Number.parseInt(limit, 10) || 20));
  const safePage = Math.max(1, Number.parseInt(page, 10) || 1);
  const offset = (safePage - 1) * safeLimit;

  const [rows] = await pool.query(
    `SELECT ${APPLICANT_SELECT_FIELDS}
     FROM applicants a
     INNER JOIN programs p ON p.id = a.program_id
     ${whereClause}
     ORDER BY a.registration_date DESC, a.id DESC
     LIMIT ? OFFSET ?`,
    [...params, safeLimit, offset]
  );

  return {
    rows,
    total,
    page: safePage,
    limit: safeLimit,
    totalPages: Math.max(1, Math.ceil(total / safeLimit)),
  };
}

export async function findApplicantsForList({ search, status, statuses, program, academicPeriod } = {}) {
  const { conditions, params } = buildFilterConditions({ search, status, statuses, program, academicPeriod });
  const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';

  const [rows] = await pool.execute(
    `SELECT ${APPLICANT_SELECT_FIELDS}
     FROM applicants a
     INNER JOIN programs p ON p.id = a.program_id
     ${whereClause}
     ORDER BY a.registration_date DESC, a.id DESC`,
    params
  );
  return rows;
}
