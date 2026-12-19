import env from '../config/env.js';
import { AppError } from '../middleware/errorHandler.js';
import * as applicantRepository from '../repositories/applicantRepository.js';
import { isValidPhone } from '../utils/validators.js';

function assertFonnteConfigured() {
  if (!env.fonnte.token) {
    throw new AppError('Token WhatsApp Gateway (Fonnte) belum dikonfigurasi.', 503, {
      errorCode: 'FONNTE_NOT_CONFIGURED',
    });
  }
  if (!env.fonnte.enabled) {
    throw new AppError('Integrasi WhatsApp Gateway (Fonnte) sedang dinonaktifkan.', 503, {
      errorCode: 'FONNTE_DISABLED',
    });
  }
}

async function callFonnteEndpoint(endpointPath, formData) {
  const response = await fetch(`${env.fonnte.baseUrl}${endpointPath}`, {
    method: 'POST',
    headers: {
      Authorization: env.fonnte.token,
    },
    body: formData,
    signal: AbortSignal.timeout(10000),
  });

  let payload;
  try {
    payload = await response.json();
  } catch {
    throw new AppError('Respons dari server Fonnte tidak valid.', 502, {
      errorCode: 'FONNTE_INVALID_RESPONSE',
    });
  }

  if (!response.ok || payload?.status === false) {
    const reason = payload?.reason || `HTTP ${response.status}`;
    throw new AppError(`Gagal memproses permintaan Fonnte: ${reason}.`, 502, {
      errorCode: 'FONNTE_API_ERROR',
      details: { reason },
    });
  }

  return payload;
}

/**
 * Mengecek status perangkat WhatsApp yang terhubung ke token Fonnte.
 */
export async function getDeviceStatus() {
  assertFonnteConfigured();
  const payload = await callFonnteEndpoint('/device');

  return {
    configured: Boolean(env.fonnte.token),
    enabled: env.fonnte.enabled,
    device: payload.device || null,
    deviceStatus: payload.device_status || null,
    name: payload.name || null,
    package: payload.package || null,
    quota: payload.quota ?? null,
    messages: payload.messages ?? null,
    expired: payload.expired || null,
  };
}

/**
 * Mengirim pesan WhatsApp melalui Fonnte API (/send).
 */
export async function sendWhatsAppMessage({
  target,
  message,
  countryCode = env.fonnte.countryCode,
  delay,
  typing,
  url,
  filename,
}) {
  assertFonnteConfigured();

  const cleanTarget = typeof target === 'string' ? target.trim() : '';
  if (!cleanTarget) {
    throw new AppError('Nomor WhatsApp tujuan (target) wajib diisi.', 400, {
      errorCode: 'VALIDATION_ERROR',
      details: { field: 'target' },
    });
  }

  const targets = cleanTarget
    .split(',')
    .map((item) => item.trim())
    .filter(Boolean);
  if (targets.length === 0 || targets.some((item) => !isValidPhone(item))) {
    throw new AppError('Format nomor WhatsApp tujuan tidak valid (minimal 10 digit).', 400, {
      errorCode: 'VALIDATION_ERROR',
      details: { field: 'target' },
    });
  }

  const cleanMessage = typeof message === 'string' ? message.trim() : '';
  const cleanUrl = typeof url === 'string' ? url.trim() : '';
  if (!cleanMessage && !cleanUrl) {
    throw new AppError('Isi pesan (message) atau tautan media (url) wajib diisi.', 400, {
      errorCode: 'VALIDATION_ERROR',
      details: { field: 'message' },
    });
  }

  const formData = new FormData();
  formData.append('target', targets.join(','));
  if (cleanMessage) formData.append('message', cleanMessage);
  if (countryCode !== undefined && countryCode !== null) {
    formData.append('countryCode', String(countryCode));
  }
  if (delay !== undefined && delay !== null && String(delay).trim() !== '') {
    formData.append('delay', String(delay).trim());
  }
  if (typeof typing === 'boolean') {
    formData.append('typing', String(typing));
  }
  if (cleanUrl) {
    formData.append('url', cleanUrl);
  }
  if (typeof filename === 'string' && filename.trim() !== '') {
    formData.append('filename', filename.trim());
  }

  const payload = await callFonnteEndpoint('/send', formData);

  return {
    target: targets.join(','),
    detail: payload.detail || 'Pesan dikirim ke antrean Fonnte.',
    messageIds: Array.isArray(payload.id) ? payload.id : [],
    process: payload.process || null,
  };
}

/**
 * Menyusun pesan notifikasi PPDB otomatis sesuai status pendaftar.
 */
export function buildApplicantNotificationMessage(applicant, statusOverride = null, customNotes = null) {
  const status = statusOverride || applicant.application_status;
  const wali = applicant.guardian_name || 'Orang Tua/Wali';
  const santri = applicant.student_full_name;
  const regNo = applicant.registration_number;
  const program = applicant.program_name || 'TPQ Khoirul Ummah';
  const notes = customNotes ?? applicant.verifier_notes ?? '';

  switch (status) {
    case 'pending':
      return (
        `Assalamu'alaikum Bapak/Ibu ${wali},\n\n` +
        `Pendaftaran PPDB TPQ Khoirul Ummah untuk calon santri *${santri}* (*${regNo}*) telah kami terima dan sedang menunggu verifikasi berkas oleh panitia.`
      );
    case 'fix':
      return (
        `Assalamu'alaikum Bapak/Ibu ${wali},\n\n` +
        `Berkas pendaftaran *${santri}* (*${regNo}*) berstatus *Perlu Perbaikan*.\n` +
        (notes ? `Catatan panitia: ${notes}\n` : '') +
        `Mohon segera lengkapi/perbaiki melalui Portal Orang Tua.`
      );
    case 'verified':
      return (
        `Assalamu'alaikum Bapak/Ibu ${wali},\n\n` +
        `Alhamdulillah, seluruh berkas pendaftaran *${santri}* (*${regNo}*) telah *Terverifikasi* oleh panitia PPDB TPQ Khoirul Ummah. Mohon menunggu pengumuman hasil seleksi.`
      );
    case 'accepted':
      return (
        `Assalamu'alaikum Bapak/Ibu ${wali},\n\n` +
        `Selamat! Calon santri *${santri}* (*${regNo}*) dinyatakan *DITERIMA* pada program *${program}* di TPQ Khoirul Ummah.` +
        (notes ? `\nCatatan panitia: ${notes}` : '')
      );
    case 'rejected':
      return (
        `Assalamu'alaikum Bapak/Ibu ${wali},\n\n` +
        `Mohon maaf, pendaftaran calon santri *${santri}* (*${regNo}*) belum dapat diterima pada periode ini.` +
        (notes ? `\nCatatan panitia: ${notes}` : '')
      );
    default:
      return (
        `Assalamu'alaikum Bapak/Ibu ${wali},\n\n` +
        `Pembaruan status pendaftaran *${santri}* (*${regNo}*): *${status}*.`
      );
  }
}

/**
 * Mengirim notifikasi WhatsApp ke pendaftar tertentu (digunakan oleh endpoint admin).
 */
export async function notifyApplicant(registrationNumber, customMessage = null) {
  const applicant = await applicantRepository.findByRegistrationNumber(registrationNumber);
  if (!applicant) {
    throw new AppError(`Pendaftar dengan nomor ${registrationNumber} tidak ditemukan.`, 404, {
      errorCode: 'APPLICANT_NOT_FOUND',
    });
  }

  if (!applicant.whatsapp_number || !isValidPhone(applicant.whatsapp_number)) {
    throw new AppError(
      `Pendaftar ${registrationNumber} belum memiliki nomor WhatsApp yang valid.`,
      400,
      { errorCode: 'MISSING_WHATSAPP_NUMBER' }
    );
  }

  const text =
    typeof customMessage === 'string' && customMessage.trim() !== ''
      ? customMessage.trim()
      : buildApplicantNotificationMessage(applicant);

  const result = await sendWhatsAppMessage({
    target: applicant.whatsapp_number,
    message: text,
  });

  return {
    registrationNumber: applicant.registration_number,
    status: applicant.application_status,
    ...result,
  };
}

/**
 * Mengirim notifikasi WhatsApp secara best-effort tanpa menggagalkan transaksi utama.
 */
export async function notifyApplicantSafely(applicant, statusOverride = null, customNotes = null) {
  if (!env.fonnte.enabled || !env.fonnte.token) {
    return { sent: false, skipped: true, reason: 'FONNTE_DISABLED' };
  }
  if (!applicant?.whatsapp_number || !isValidPhone(applicant.whatsapp_number)) {
    return { sent: false, skipped: true, reason: 'NO_VALID_WHATSAPP' };
  }

  try {
    const message = buildApplicantNotificationMessage(applicant, statusOverride, customNotes);
    const result = await sendWhatsAppMessage({
      target: applicant.whatsapp_number,
      message,
    });
    return { sent: true, ...result };
  } catch (error) {
    console.warn(`[WhatsApp] Gagal mengirim notifikasi ke ${applicant.registration_number}:`, error.message);
    return { sent: false, skipped: false, reason: error.message };
  }
}
