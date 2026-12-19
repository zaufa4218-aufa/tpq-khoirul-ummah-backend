import * as publicRepository from '../repositories/publicRepository.js';

function mapProgram(row) {
  return {
    id: row.program_code,
    programId: Number(row.id),
    nama: row.program_name,
    usia: row.age_range,
    deskripsi: row.description_text,
    durasi: row.schedule_duration,
    badge: row.level_badge,
  };
}

function mapSchedule(row) {
  return {
    id: Number(row.id),
    fase: row.phase_name,
    tanggal: row.date_label,
    status: row.schedule_status,
    current: Boolean(row.is_current),
  };
}

function mapDocumentRequirement(row) {
  return {
    key: row.doc_key,
    nama: row.doc_title,
    deskripsi: row.description_text,
    format: row.allowed_formats,
    maks: row.max_size_label,
    wajib: Boolean(row.is_required),
  };
}

function mapStep(row) {
  return {
    step: Number(row.step_number),
    label: row.label_text,
    desc: row.description_text,
  };
}

function mapFaq(row) {
  return {
    id: Number(row.id),
    q: row.question_text,
    a: row.answer_text,
  };
}

/**
 * Mengambil seluruh informasi publik PPDB dalam satu paket.
 */
export async function getPpdbInfo() {
  const [settings, programRows, scheduleRows, docReqRows, stepRows, faqRows] = await Promise.all([
    publicRepository.getAllSettings(),
    publicRepository.getActivePrograms(),
    publicRepository.getAllSchedules(),
    publicRepository.getDocumentRequirements(),
    publicRepository.getRegistrationSteps(),
    publicRepository.getPublishedFaqs(),
  ]);

  const ppdbConfig = settings.ppdb_config || {};

  return {
    data: {
      profile: settings.tpq_profile || null,
      programs: programRows.map(mapProgram),
      schedules: scheduleRows.map(mapSchedule),
      requirements: {
        umum: settings.general_requirements || [],
        dokumen: docReqRows.map(mapDocumentRequirement),
      },
      registrationSteps: stepRows.map(mapStep),
      faqs: faqRows.map(mapFaq),
    },
    meta: {
      academicPeriod: ppdbConfig.academicPeriod || '2026/2027',
      isRegistrationOpen: Boolean(ppdbConfig.isRegistrationOpen),
    },
  };
}

export async function getPrograms() {
  const rows = await publicRepository.getActivePrograms();
  return rows.map(mapProgram);
}

export async function getSchedules() {
  const rows = await publicRepository.getAllSchedules();
  return rows.map(mapSchedule);
}

export async function getRequirements() {
  const [generalSetting, docReqRows] = await Promise.all([
    publicRepository.getSettingByKey('general_requirements'),
    publicRepository.getDocumentRequirements(),
  ]);

  return {
    umum: generalSetting?.value || [],
    dokumen: docReqRows.map(mapDocumentRequirement),
  };
}

export async function getFaqs() {
  const rows = await publicRepository.getPublishedFaqs();
  return rows.map(mapFaq);
}
