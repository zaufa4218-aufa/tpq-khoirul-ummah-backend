import { withTransaction } from '../config/database.js';
import { AppError } from '../middleware/errorHandler.js';
import * as publicRepository from '../repositories/publicRepository.js';
import { SCHEDULE_STATUSES } from '../utils/validators.js';

const ALLOWED_SETTING_KEYS = ['tpq_profile', 'general_requirements', 'ppdb_config'];

export async function updateSchedule(scheduleId, payload) {
  const id = Number.parseInt(scheduleId, 10);
  if (!Number.isInteger(id) || id <= 0) {
    throw new AppError('ID jadwal tidak valid.', 400, { errorCode: 'VALIDATION_ERROR' });
  }

  const existing = await publicRepository.getScheduleById(id);
  if (!existing) {
    throw new AppError(`Jadwal dengan ID ${id} tidak ditemukan.`, 404, {
      errorCode: 'SCHEDULE_NOT_FOUND',
    });
  }

  const phaseName =
    payload.fase !== undefined ? String(payload.fase).trim() : existing.phase_name;
  const dateLabel =
    payload.tanggal !== undefined ? String(payload.tanggal).trim() : existing.date_label;
  const scheduleStatus =
    payload.status !== undefined ? String(payload.status).trim() : existing.schedule_status;
  const isCurrent =
    payload.current !== undefined
      ? Boolean(payload.current)
      : payload.is_current !== undefined
        ? Boolean(payload.is_current)
        : Boolean(existing.is_current);

  if (!phaseName || !dateLabel) {
    throw new AppError('Nama fase dan label tanggal jadwal tidak boleh kosong.', 400, {
      errorCode: 'VALIDATION_ERROR',
    });
  }
  if (!SCHEDULE_STATUSES.includes(scheduleStatus)) {
    throw new AppError(`Status jadwal harus salah satu dari: ${SCHEDULE_STATUSES.join(', ')}.`, 400, {
      errorCode: 'VALIDATION_ERROR',
    });
  }

  await withTransaction(async (connection) => {
    await publicRepository.updateScheduleById(connection, id, {
      phaseName,
      dateLabel,
      scheduleStatus,
      isCurrent,
    });
  });

  const updated = await publicRepository.getScheduleById(id);
  return {
    id: Number(updated.id),
    fase: updated.phase_name,
    tanggal: updated.date_label,
    status: updated.schedule_status,
    current: Boolean(updated.is_current),
  };
}

export async function updateSetting(adminUserId, key, value) {
  if (!ALLOWED_SETTING_KEYS.includes(key)) {
    throw new AppError(`Kunci konfigurasi "${key}" tidak dikenal.`, 404, {
      errorCode: 'SETTING_KEY_NOT_FOUND',
    });
  }

  if (value === undefined || value === null || typeof value !== 'object') {
    throw new AppError('Nilai pengaturan harus berupa JSON object atau array yang valid.', 400, {
      errorCode: 'VALIDATION_ERROR',
    });
  }

  if (key === 'general_requirements' && !Array.isArray(value)) {
    throw new AppError('Pengaturan general_requirements harus berupa array teks.', 400, {
      errorCode: 'VALIDATION_ERROR',
    });
  }

  await publicRepository.updateSettingByKey(key, value, adminUserId);
  const updated = await publicRepository.getSettingByKey(key);
  return {
    key: updated.key,
    value: updated.value,
  };
}

export async function createFaq(payload) {
  const questionText = typeof payload.q === 'string' ? payload.q.trim() : '';
  const answerText = typeof payload.a === 'string' ? payload.a.trim() : '';
  if (!questionText || !answerText) {
    throw new AppError('Pertanyaan (q) dan jawaban (a) FAQ wajib diisi.', 400, {
      errorCode: 'VALIDATION_ERROR',
    });
  }

  const sortOrder = Number.isInteger(Number(payload.sortOrder)) ? Number(payload.sortOrder) : 0;
  const isPublished = payload.isPublished !== undefined ? Boolean(payload.isPublished) : true;
  const id = await publicRepository.createFaq({
    questionText,
    answerText,
    sortOrder,
    isPublished,
  });

  const created = await publicRepository.getFaqById(id);
  return {
    id: Number(created.id),
    q: created.question_text,
    a: created.answer_text,
    isPublished: Boolean(created.is_published),
  };
}

export async function updateFaq(faqId, payload) {
  const id = Number.parseInt(faqId, 10);
  if (!Number.isInteger(id) || id <= 0) {
    throw new AppError('ID FAQ tidak valid.', 400, { errorCode: 'VALIDATION_ERROR' });
  }

  const existing = await publicRepository.getFaqById(id);
  if (!existing) {
    throw new AppError(`FAQ dengan ID ${id} tidak ditemukan.`, 404, {
      errorCode: 'FAQ_NOT_FOUND',
    });
  }

  const questionText = payload.q !== undefined ? String(payload.q).trim() : existing.question_text;
  const answerText = payload.a !== undefined ? String(payload.a).trim() : existing.answer_text;
  if (!questionText || !answerText) {
    throw new AppError('Pertanyaan (q) dan jawaban (a) FAQ tidak boleh kosong.', 400, {
      errorCode: 'VALIDATION_ERROR',
    });
  }

  const sortOrder =
    payload.sortOrder !== undefined ? Number.parseInt(payload.sortOrder, 10) || 0 : existing.sort_order;
  const isPublished =
    payload.isPublished !== undefined ? Boolean(payload.isPublished) : Boolean(existing.is_published);

  await publicRepository.updateFaqById(id, {
    questionText,
    answerText,
    sortOrder,
    isPublished,
  });

  const updated = await publicRepository.getFaqById(id);
  return {
    id: Number(updated.id),
    q: updated.question_text,
    a: updated.answer_text,
    isPublished: Boolean(updated.is_published),
  };
}

export async function deleteFaq(faqId) {
  const id = Number.parseInt(faqId, 10);
  if (!Number.isInteger(id) || id <= 0) {
    throw new AppError('ID FAQ tidak valid.', 400, { errorCode: 'VALIDATION_ERROR' });
  }

  const deleted = await publicRepository.deleteFaqById(id);
  if (!deleted) {
    throw new AppError(`FAQ dengan ID ${id} tidak ditemukan.`, 404, {
      errorCode: 'FAQ_NOT_FOUND',
    });
  }

  return { id, deleted: true };
}
