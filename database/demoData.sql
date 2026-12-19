-- ============================================================================
-- demoData.sql — Skema Database & Data Demo Fiktif Backend PPDB TPQ Khoirul Ummah
-- Target RDBMS : MySQL 8.0+ (InnoDB, utf8mb4_unicode_ci)
-- Sumber Data  : src/data/mockData.js, src/features/registration/RegistrationContext.jsx,
--                src/features/registration/UploadFiles.jsx, src/app/AuthContext.jsx
-- Catatan      : Semua data bersifat fiktif/demo untuk prototipe & pengembangan awal.
--                Hindari reserved keywords SQL sebagai nama kolom.
-- ============================================================================

CREATE DATABASE IF NOT EXISTS `ppdb_tpq_khoirul_ummah`
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE `ppdb_tpq_khoirul_ummah`;

-- ============================================================================
-- 1. TABEL PENGGUNA (Operasional Auth + DEMO_ACCOUNTS)
-- ============================================================================
CREATE TABLE IF NOT EXISTS `users` (
  `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  `full_name` VARCHAR(150) NOT NULL,
  `email` VARCHAR(150) NOT NULL,
  `phone` VARCHAR(30) NULL,
  `password_hash` VARCHAR(255) NOT NULL,
  `user_role` ENUM('parent', 'admin') NOT NULL DEFAULT 'parent',
  `is_active` TINYINT(1) NOT NULL DEFAULT 1,
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_users_email` (`email`),
  KEY `idx_users_role` (`user_role`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ============================================================================
-- 2. TABEL KONFIGURASI & PROFIL TPQ (TPQ_PROFILE & REQUIREMENTS.umum)
-- ============================================================================
CREATE TABLE IF NOT EXISTS `tpq_settings` (
  `setting_key` VARCHAR(100) NOT NULL,
  `setting_value` JSON NOT NULL,
  `updated_by` BIGINT UNSIGNED NULL,
  `updated_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`setting_key`),
  CONSTRAINT `fk_tpq_settings_user`
    FOREIGN KEY (`updated_by`) REFERENCES `users` (`id`)
    ON DELETE SET NULL ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ============================================================================
-- 3. TABEL PROGRAM BELAJAR (PROGRAM_LIST)
-- ============================================================================
CREATE TABLE IF NOT EXISTS `programs` (
  `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  `program_code` VARCHAR(50) NOT NULL,
  `program_name` VARCHAR(150) NOT NULL,
  `age_range` VARCHAR(50) NOT NULL,
  `description_text` TEXT NOT NULL,
  `schedule_duration` VARCHAR(100) NOT NULL,
  `level_badge` VARCHAR(50) NOT NULL,
  `min_age` TINYINT UNSIGNED NOT NULL,
  `max_age` TINYINT UNSIGNED NOT NULL,
  `sort_order` INT NOT NULL DEFAULT 0,
  `is_active` TINYINT(1) NOT NULL DEFAULT 1,
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_programs_code` (`program_code`),
  UNIQUE KEY `uq_programs_name` (`program_name`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ============================================================================
-- 4. TABEL JADWAL PPDB (PPDB_SCHEDULE)
-- ============================================================================
CREATE TABLE IF NOT EXISTS `ppdb_schedules` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `phase_name` VARCHAR(150) NOT NULL,
  `date_label` VARCHAR(150) NOT NULL,
  `schedule_status` ENUM('pending', 'active', 'completed') NOT NULL DEFAULT 'pending',
  `is_current` TINYINT(1) NOT NULL DEFAULT 0,
  `sort_order` INT NOT NULL DEFAULT 0,
  `updated_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ============================================================================
-- 5. TABEL ALUR PENDAFTARAN & PERSYARATAN DOKUMEN & FAQ
-- ============================================================================
CREATE TABLE IF NOT EXISTS `registration_steps` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `step_number` TINYINT UNSIGNED NOT NULL,
  `label_text` VARCHAR(100) NOT NULL,
  `description_text` TEXT NOT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_registration_steps_number` (`step_number`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `document_requirements` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `doc_key` VARCHAR(50) NOT NULL,
  `doc_title` VARCHAR(150) NOT NULL,
  `description_text` TEXT NOT NULL,
  `allowed_formats` VARCHAR(50) NOT NULL,
  `max_size_label` VARCHAR(30) NOT NULL,
  `max_size_bytes` BIGINT UNSIGNED NOT NULL,
  `is_required` TINYINT(1) NOT NULL DEFAULT 1,
  `sort_order` INT NOT NULL DEFAULT 0,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_document_requirements_key` (`doc_key`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `faqs` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `question_text` VARCHAR(255) NOT NULL,
  `answer_text` TEXT NOT NULL,
  `sort_order` INT NOT NULL DEFAULT 0,
  `is_published` TINYINT(1) NOT NULL DEFAULT 1,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ============================================================================
-- 6. TABEL PENDAFTAR / CALON SANTRI (DEMO_APPLICANTS + INITIAL_FORM)
-- ============================================================================
CREATE TABLE IF NOT EXISTS `applicants` (
  `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  `registration_number` VARCHAR(30) NOT NULL,
  `user_id` BIGINT UNSIGNED NULL,
  `program_id` BIGINT UNSIGNED NOT NULL,
  `academic_period` VARCHAR(20) NOT NULL DEFAULT '2026/2027',
  `student_full_name` VARCHAR(150) NOT NULL,
  `student_nickname` VARCHAR(80) NULL,
  `nik` VARCHAR(16) NULL,
  `birth_place` VARCHAR(100) NULL,
  `birth_date` DATE NULL,
  `age_years` TINYINT UNSIGNED NOT NULL,
  `gender` ENUM('L', 'P') NULL,
  `child_order` TINYINT UNSIGNED NULL,
  `siblings_count` TINYINT UNSIGNED NULL,
  `medical_history` VARCHAR(255) NULL,
  `father_name` VARCHAR(150) NULL,
  `father_job` VARCHAR(100) NULL,
  `mother_name` VARCHAR(150) NULL,
  `mother_job` VARCHAR(100) NULL,
  `guardian_name` VARCHAR(150) NOT NULL,
  `whatsapp_number` VARCHAR(30) NULL,
  `guardian_email` VARCHAR(150) NULL,
  `domicile_address` TEXT NULL,
  `special_notes` TEXT NULL,
  `registration_date` DATE NOT NULL,
  `application_status` ENUM('draft', 'pending', 'fix', 'verified', 'accepted', 'rejected') NOT NULL DEFAULT 'draft',
  `verifier_notes` TEXT NULL,
  `submitted_at` DATETIME NULL,
  `verified_at` DATETIME NULL,
  `decided_at` DATETIME NULL,
  `last_saved_at` DATETIME NULL,
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_applicants_reg_number` (`registration_number`),
  KEY `idx_applicants_user` (`user_id`),
  KEY `idx_applicants_program` (`program_id`),
  KEY `idx_applicants_status` (`application_status`),
  KEY `idx_applicants_period` (`academic_period`),
  CONSTRAINT `fk_applicants_user`
    FOREIGN KEY (`user_id`) REFERENCES `users` (`id`)
    ON DELETE SET NULL ON UPDATE CASCADE,
  CONSTRAINT `fk_applicants_program`
    FOREIGN KEY (`program_id`) REFERENCES `programs` (`id`)
    ON DELETE RESTRICT ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ============================================================================
-- 7. TABEL BERKAS PENDAFTAR (INITIAL_FILES + berkas checklist)
-- ============================================================================
CREATE TABLE IF NOT EXISTS `applicant_documents` (
  `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  `applicant_id` BIGINT UNSIGNED NOT NULL,
  `doc_key` ENUM('aktaKelahiran', 'kartuKeluarga', 'pasFoto', 'ktpWali', 'domisili') NOT NULL,
  `file_name` VARCHAR(255) NOT NULL,
  `file_path` VARCHAR(500) NULL,
  `mime_type` VARCHAR(100) NULL,
  `file_size_bytes` BIGINT UNSIGNED NULL,
  `file_size_label` VARCHAR(30) NULL,
  `is_uploaded` TINYINT(1) NOT NULL DEFAULT 1,
  `is_verified` TINYINT(1) NOT NULL DEFAULT 0,
  `verified_by` BIGINT UNSIGNED NULL,
  `verified_at` DATETIME NULL,
  `uploaded_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_applicant_documents_key` (`applicant_id`, `doc_key`),
  CONSTRAINT `fk_applicant_documents_applicant`
    FOREIGN KEY (`applicant_id`) REFERENCES `applicants` (`id`)
    ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT `fk_applicant_documents_verifier`
    FOREIGN KEY (`verified_by`) REFERENCES `users` (`id`)
    ON DELETE SET NULL ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ============================================================================
-- 8. TABEL RIWAYAT STATUS & AUDIT LOG (Timeline ApplicationStatus.jsx)
-- ============================================================================
CREATE TABLE IF NOT EXISTS `applicant_status_histories` (
  `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  `applicant_id` BIGINT UNSIGNED NOT NULL,
  `previous_status` ENUM('draft', 'pending', 'fix', 'verified', 'accepted', 'rejected') NULL,
  `new_status` ENUM('draft', 'pending', 'fix', 'verified', 'accepted', 'rejected') NOT NULL,
  `stage_title` VARCHAR(150) NOT NULL,
  `notes_text` TEXT NULL,
  `changed_by` BIGINT UNSIGNED NULL,
  `changed_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_status_history_applicant` (`applicant_id`),
  CONSTRAINT `fk_status_history_applicant`
    FOREIGN KEY (`applicant_id`) REFERENCES `applicants` (`id`)
    ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT `fk_status_history_user`
    FOREIGN KEY (`changed_by`) REFERENCES `users` (`id`)
    ON DELETE SET NULL ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ============================================================================
-- SEED DATA (Mengacu langsung pada mockData.js & RegistrationContext.jsx)
-- ============================================================================

-- 1) Users (DEMO_ACCOUNTS: parent password = demo1234, admin password = admin1234)
-- Catatan: Hash di bawah adalah placeholder bcrypt format untuk dev seed;
-- pada Phase 2 Auth, seeder/service memverifikasi password menggunakan bcryptjs.
INSERT INTO `users` (`id`, `full_name`, `email`, `phone`, `password_hash`, `user_role`, `is_active`) VALUES
  (1, 'Budi Santoso', 'ortu@demo.id', '081234567890', '$2a$10$demoPlaceholderHashForDemo1234OnlyDoNotUseProd000001', 'parent', 1),
  (2, 'Admin TPQ', 'admin@demo.id', '081100000001', '$2a$10$demoPlaceholderHashForAdmin1234OnlyDoNotUseProd00002', 'admin', 1)
ON DUPLICATE KEY UPDATE
  `full_name` = VALUES(`full_name`),
  `phone` = VALUES(`phone`),
  `user_role` = VALUES(`user_role`);

-- 2) TPQ Settings (TPQ_PROFILE & REQUIREMENTS.umum & PPDB Metadata)
INSERT INTO `tpq_settings` (`setting_key`, `setting_value`, `updated_by`) VALUES
  (
    'tpq_profile',
    JSON_OBJECT(
      'nama', 'TPQ Khoirul Ummah',
      'tagline', 'Membentuk Generasi Qur''ani yang Berakhlak Mulia',
      'visi', 'Menjadi lembaga pendidikan Al-Qur''an terpercaya yang melahirkan generasi berkarakter Islami, cerdas, dan berakhlak mulia.',
      'misi', JSON_ARRAY(
        'Menyelenggarakan pembelajaran Al-Qur''an yang terstruktur, menyenangkan, dan berbasis metode terkini.',
        'Membentuk karakter santri yang berakhlak mulia, disiplin, dan bertanggung jawab.',
        'Membangun kemitraan yang erat antara TPQ, orang tua, dan masyarakat dalam mendidik generasi Qur''ani.'
      ),
      'keunggulan', JSON_ARRAY(
        JSON_OBJECT('icon', 'book', 'label', 'Metode Tilawati', 'desc', 'Pembelajaran tartil menggunakan metode Tilawati yang terstruktur dan teruji.'),
        JSON_OBJECT('icon', 'users', 'label', 'Ustadz Berpengalaman', 'desc', 'Pengajar bersertifikat dengan pengalaman lebih dari 5 tahun di bidang pendidikan Al-Qur''an.'),
        JSON_OBJECT('icon', 'star', 'label', 'Lingkungan Islami', 'desc', 'Suasana belajar yang kondusif, ramah anak, dan berorientasi pada akhlak mulia.'),
        JSON_OBJECT('icon', 'award', 'label', 'Kurikulum Terpadu', 'desc', 'Program belajar mencakup tahsin, tahfidz, adab, dan sirah untuk pembentukan karakter holistik.')
      )
    ),
    2
  ),
  (
    'general_requirements',
    JSON_ARRAY(
      'Calon santri berusia 4–12 tahun pada saat pendaftaran.',
      'Belum pernah terdaftar sebagai santri aktif TPQ Khoirul Ummah.',
      'Orang tua/wali bersedia mendampingi proses belajar.',
      'Bersedia mengikuti tata tertib dan aturan TPQ.'
    ),
    2
  ),
  (
    'ppdb_config',
    JSON_OBJECT(
      'academicPeriod', '2026/2027',
      'isRegistrationOpen', TRUE,
      'statusLabels', JSON_OBJECT(
        'draft', 'Draf',
        'pending', 'Menunggu Verifikasi',
        'fix', 'Perlu Perbaikan',
        'verified', 'Terverifikasi',
        'accepted', 'Diterima',
        'rejected', 'Tidak Diterima'
      )
    ),
    2
  )
ON DUPLICATE KEY UPDATE
  `setting_value` = VALUES(`setting_value`);

-- 3) Programs (PROGRAM_LIST)
INSERT INTO `programs` (`id`, `program_code`, `program_name`, `age_range`, `description_text`, `schedule_duration`, `level_badge`, `min_age`, `max_age`, `sort_order`, `is_active`) VALUES
  (1, 'tahsin', 'Tahsin & Tilawati', '5–8 tahun', 'Belajar membaca Al-Qur''an dengan tartil dan benar menggunakan metode Tilawati. Santri diajarkan makharijul huruf, tajwid dasar, dan kelancaran membaca.', '3x seminggu, 60 menit/sesi', 'Pemula', 5, 8, 1, 1),
  (2, 'tahfidz', 'Tahfidz Juz ''Amma', '7–12 tahun', 'Program hafalan Juz 30 (Juz ''Amma) secara bertahap dengan metode muraja''ah rutin. Santri dibimbing menghafal dan menjaga hafalan dengan baik.', '4x seminggu, 90 menit/sesi', 'Menengah', 7, 12, 2, 1),
  (3, 'adab', 'Adab & Karakter Islami', '6–12 tahun', 'Pembentukan akhlak mulia melalui pengajaran adab sehari-hari, kisah teladan, dan sirah Nabawiyah. Dirancang untuk menumbuhkan karakter Islami yang kuat.', '2x seminggu, 60 menit/sesi', 'Semua Usia', 6, 12, 3, 1)
ON DUPLICATE KEY UPDATE
  `program_name` = VALUES(`program_name`),
  `age_range` = VALUES(`age_range`),
  `description_text` = VALUES(`description_text`);

-- 4) PPDB Schedules (PPDB_SCHEDULE)
INSERT INTO `ppdb_schedules` (`id`, `phase_name`, `date_label`, `schedule_status`, `is_current`, `sort_order`) VALUES
  (1, 'Pengumuman Pembukaan PPDB', 'Menunggu konfirmasi TPQ', 'pending', 0, 1),
  (2, 'Pendaftaran Online Dibuka', 'Menunggu konfirmasi TPQ', 'pending', 1, 2),
  (3, 'Batas Akhir Pendaftaran', 'Menunggu konfirmasi TPQ', 'pending', 0, 3),
  (4, 'Verifikasi Berkas oleh Admin', 'Menunggu konfirmasi TPQ', 'pending', 0, 4),
  (5, 'Pengumuman Hasil Penerimaan', 'Menunggu konfirmasi TPQ', 'pending', 0, 5),
  (6, 'Daftar Ulang Santri Baru', 'Menunggu konfirmasi TPQ', 'pending', 0, 6)
ON DUPLICATE KEY UPDATE
  `phase_name` = VALUES(`phase_name`),
  `date_label` = VALUES(`date_label`),
  `is_current` = VALUES(`is_current`);

-- 5) Registration Steps (REGISTRATION_STEPS)
INSERT INTO `registration_steps` (`id`, `step_number`, `label_text`, `description_text`) VALUES
  (1, 1, 'Buat Akun', 'Daftarkan email dan buat kata sandi untuk akun orang tua/wali.'),
  (2, 2, 'Isi Formulir', 'Lengkapi data diri calon santri dan data orang tua/wali.'),
  (3, 3, 'Unggah Berkas', 'Unggah dokumen yang dipersyaratkan sesuai format dan ukuran yang ditentukan.'),
  (4, 4, 'Kirim & Tunggu', 'Tinjau kembali data, kirim pendaftaran, dan pantau status verifikasi.')
ON DUPLICATE KEY UPDATE
  `label_text` = VALUES(`label_text`),
  `description_text` = VALUES(`description_text`);

-- 6) Document Requirements (REQUIRED_DOCS di UploadFiles.jsx & REQUIREMENTS.dokumen)
INSERT INTO `document_requirements` (`id`, `doc_key`, `doc_title`, `description_text`, `allowed_formats`, `max_size_label`, `max_size_bytes`, `is_required`, `sort_order`) VALUES
  (1, 'aktaKelahiran', 'Akta Kelahiran Santri', 'Format PDF atau JPG/PNG, maksimal ukuran berkas 2 MB.', 'PDF,JPG,PNG', '2 MB', 2097152, 1, 1),
  (2, 'kartuKeluarga', 'Kartu Keluarga (KK)', 'Format PDF atau JPG/PNG, pastikan nama calon santri tercantum jelas. Maks 2 MB.', 'PDF,JPG,PNG', '2 MB', 2097152, 1, 2),
  (3, 'pasFoto', 'Pasfoto Santri (3x4)', 'Pasfoto berwarna terbaru berbusana muslim/sopan. Format JPG/PNG, maks 1 MB.', 'JPG,PNG', '1 MB', 1048576, 1, 3),
  (4, 'ktpWali', 'KTP Orang Tua / Wali', 'Foto KTP Ayah atau Ibu/Wali yang masih berlaku. Format JPG/PNG/PDF, maks 2 MB.', 'PDF,JPG,PNG', '2 MB', 2097152, 1, 4),
  (5, 'domisili', 'Surat Keterangan Domisili (Opsional)', 'Wajib hanya jika alamat domisili saat ini berbeda dengan alamat KK. Format PDF, maks 2 MB.', 'PDF', '2 MB', 2097152, 0, 5)
ON DUPLICATE KEY UPDATE
  `doc_title` = VALUES(`doc_title`),
  `is_required` = VALUES(`is_required`);

-- 7) FAQs (FAQ_LIST)
INSERT INTO `faqs` (`id`, `question_text`, `answer_text`, `sort_order`, `is_published`) VALUES
  (1, 'Apakah pendaftaran gratis?', 'Informasi mengenai biaya pendaftaran dan infaq akan disampaikan oleh pihak TPQ. Hubungi kami untuk konfirmasi lebih lanjut.', 1, 1),
  (2, 'Apakah ada tes masuk?', 'Kebijakan tes masuk ditentukan oleh pihak TPQ dan akan diinformasikan saat pengumuman PPDB resmi diterbitkan.', 2, 1),
  (3, 'Berapa kuota santri baru?', 'Kuota per angkatan/kelas menunggu konfirmasi dari pihak TPQ Khoirul Ummah.', 3, 1),
  (4, 'Apakah data saya aman?', 'Sistem ini adalah prototipe demo. Pada implementasi produksi, data akan dijaga kerahasiaannya sesuai kebijakan privasi yang berlaku. Jangan masukkan data pribadi nyata pada sistem demo ini.', 4, 1),
  (5, 'Bagaimana cara memantau status pendaftaran?', 'Setelah mendaftar, Anda dapat masuk ke portal orang tua menggunakan akun yang dibuat dan memantau status pendaftaran secara real-time.', 5, 1),
  (6, 'Dokumen apa saja yang perlu disiapkan?', 'Siapkan akta kelahiran/kartu keluarga, foto calon santri terbaru, dan KTP orang tua/wali. Lihat halaman Informasi PPDB untuk daftar lengkap.', 6, 1)
ON DUPLICATE KEY UPDATE
  `question_text` = VALUES(`question_text`),
  `answer_text` = VALUES(`answer_text`);

-- 8) Applicants (DEMO_APPLICANTS 1-8 + detail INITIAL_FORM untuk PPD-2026-001)
INSERT INTO `applicants` (
  `id`, `registration_number`, `user_id`, `program_id`, `academic_period`,
  `student_full_name`, `student_nickname`, `nik`, `birth_place`, `birth_date`,
  `age_years`, `gender`, `child_order`, `siblings_count`, `medical_history`,
  `father_name`, `father_job`, `mother_name`, `mother_job`, `guardian_name`,
  `whatsapp_number`, `guardian_email`, `domicile_address`, `special_notes`,
  `registration_date`, `application_status`, `verifier_notes`,
  `submitted_at`, `verified_at`, `decided_at`, `last_saved_at`
) VALUES
  (
    1, 'PPD-2026-001', 1, 1, '2026/2027',
    'Ahmad Fauzi Ramadhan', 'Fauzi', '3201012304190001', 'Jakarta', '2019-05-15',
    7, 'L', 1, 2, NULL,
    'Budi Santoso', 'Karyawan Swasta', 'Siti Rahmah', 'Ibu Rumah Tangga', 'Budi Santoso',
    '081234567890', 'budi.santoso@email.com', 'Jl. Melati No. 12, RT 02/RW 05, Kel. Sukamaju', 'Anak sangat antusias belajar membaca Iqro.',
    '2026-10-10', 'verified', '',
    '2026-10-10 14:30:00', '2026-10-12 10:00:00', NULL, '2026-10-10 14:30:00'
  ),
  (
    2, 'PPD-2026-002', NULL, 2, '2026/2027',
    'Siti Aisyah Nabila', 'Aisyah', NULL, NULL, NULL,
    9, 'P', NULL, NULL, NULL,
    NULL, NULL, 'Dewi Rahayu', NULL, 'Dewi Rahayu',
    NULL, NULL, NULL, NULL,
    '2026-10-11', 'pending', '',
    '2026-10-11 09:15:00', NULL, NULL, '2026-10-11 09:15:00'
  ),
  (
    3, 'PPD-2026-003', NULL, 1, '2026/2027',
    'Muhammad Hafidz Al-Ghifari', 'Hafidz', NULL, NULL, NULL,
    6, 'L', NULL, NULL, NULL,
    'Rizal Maulana', NULL, NULL, NULL, 'Rizal Maulana',
    NULL, NULL, NULL, NULL,
    '2026-10-12', 'fix', 'Akta kelahiran belum diunggah. Harap segera melengkapi.',
    '2026-10-12 10:00:00', NULL, NULL, '2026-10-12 10:00:00'
  ),
  (
    4, 'PPD-2026-004', NULL, 3, '2026/2027',
    'Zahra Fatimah Azzahra', 'Zahra', NULL, NULL, NULL,
    8, 'P', NULL, NULL, NULL,
    'Hendra Wijaya', NULL, NULL, NULL, 'Hendra Wijaya',
    NULL, NULL, NULL, NULL,
    '2026-10-13', 'accepted', '',
    '2026-10-13 08:45:00', '2026-10-14 11:00:00', '2026-10-15 09:00:00', '2026-10-13 08:45:00'
  ),
  (
    5, 'PPD-2026-005', NULL, 2, '2026/2027',
    'Ridho Bagas Pratama', 'Ridho', NULL, NULL, NULL,
    10, 'L', NULL, NULL, NULL,
    NULL, NULL, 'Sari Yuliana', NULL, 'Sari Yuliana',
    NULL, NULL, NULL, NULL,
    '2026-10-14', 'draft', '',
    NULL, NULL, NULL, '2026-10-14 13:20:00'
  ),
  (
    6, 'PPD-2026-006', NULL, 1, '2026/2027',
    'Nurul Hidayah Putri', 'Nurul', NULL, NULL, NULL,
    5, 'P', NULL, NULL, NULL,
    'Agus Firmansyah', NULL, NULL, NULL, 'Agus Firmansyah',
    NULL, NULL, NULL, NULL,
    '2026-10-15', 'rejected', 'Usia tidak memenuhi syarat minimum program yang dipilih.',
    '2026-10-15 10:10:00', '2026-10-15 15:00:00', '2026-10-16 09:00:00', '2026-10-15 10:10:00'
  ),
  (
    7, 'PPD-2026-007', NULL, 3, '2026/2027',
    'Ilham Dwi Saputra', 'Ilham', NULL, NULL, NULL,
    11, 'L', NULL, NULL, NULL,
    NULL, NULL, 'Nina Marlina', NULL, 'Nina Marlina',
    NULL, NULL, NULL, NULL,
    '2026-10-16', 'verified', '',
    '2026-10-16 11:30:00', '2026-10-17 09:40:00', NULL, '2026-10-16 11:30:00'
  ),
  (
    8, 'PPD-2026-008', NULL, 2, '2026/2027',
    'Salwa Qonita Bilqis', 'Salwa', NULL, NULL, NULL,
    8, 'P', NULL, NULL, NULL,
    'Fajar Nugraha', NULL, NULL, NULL, 'Fajar Nugraha',
    NULL, NULL, NULL, NULL,
    '2026-10-17', 'accepted', '',
    '2026-10-17 14:00:00', '2026-10-18 10:30:00', '2026-10-19 09:00:00', '2026-10-17 14:00:00'
  )
ON DUPLICATE KEY UPDATE
  `application_status` = VALUES(`application_status`),
  `verifier_notes` = VALUES(`verifier_notes`);

-- 9) Applicant Documents (Mengacu pada INITIAL_FILES & DEMO_APPLICANTS.berkas)
INSERT INTO `applicant_documents` (
  `applicant_id`, `doc_key`, `file_name`, `file_path`, `mime_type`, `file_size_bytes`, `file_size_label`, `is_uploaded`, `is_verified`, `verified_by`, `verified_at`, `uploaded_at`
) VALUES
  -- PPD-2026-001 (INITIAL_FILES dari RegistrationContext.jsx + berkas: akta=true, foto=true, ktpWali=true, domisili=false)
  (1, 'aktaKelahiran', 'akta_kelahiran_fauzi.pdf', '/uploads/PPD-2026-001/akta_kelahiran_fauzi.pdf', 'application/pdf', 1258291, '1.2 MB', 1, 1, 2, '2026-10-12 10:00:00', '2026-10-10 14:20:00'),
  (1, 'kartuKeluarga', 'kk_keluarga_santoso.pdf', '/uploads/PPD-2026-001/kk_keluarga_santoso.pdf', 'application/pdf', 1887436, '1.8 MB', 1, 1, 2, '2026-10-12 10:00:00', '2026-10-10 14:22:00'),
  (1, 'pasFoto', 'pasfoto_fauzi_3x4.jpg', '/uploads/PPD-2026-001/pasfoto_fauzi_3x4.jpg', 'image/jpeg', 655360, '640 KB', 1, 1, 2, '2026-10-12 10:00:00', '2026-10-10 14:25:00'),
  (1, 'ktpWali', 'ktp_budi_santoso.jpg', '/uploads/PPD-2026-001/ktp_budi_santoso.jpg', 'image/jpeg', 870400, '850 KB', 1, 1, 2, '2026-10-12 10:00:00', '2026-10-10 14:26:00'),

  -- PPD-2026-002 (berkas: akta=true, foto=true, ktpWali=true, domisili=true)
  (2, 'aktaKelahiran', 'akta_aisyah.pdf', '/uploads/PPD-2026-002/akta_aisyah.pdf', 'application/pdf', 1100000, '1.1 MB', 1, 0, NULL, NULL, '2026-10-11 09:05:00'),
  (2, 'pasFoto', 'foto_aisyah.jpg', '/uploads/PPD-2026-002/foto_aisyah.jpg', 'image/jpeg', 520000, '508 KB', 1, 0, NULL, NULL, '2026-10-11 09:07:00'),
  (2, 'ktpWali', 'ktp_dewi_rahayu.jpg', '/uploads/PPD-2026-002/ktp_dewi_rahayu.jpg', 'image/jpeg', 790000, '771 KB', 1, 0, NULL, NULL, '2026-10-11 09:10:00'),
  (2, 'domisili', 'domisili_aisyah.pdf', '/uploads/PPD-2026-002/domisili_aisyah.pdf', 'application/pdf', 950000, '928 KB', 1, 0, NULL, NULL, '2026-10-11 09:12:00'),

  -- PPD-2026-003 (berkas: akta=false, foto=true, ktpWali=true, domisili=false)
  (3, 'pasFoto', 'foto_hafidz.jpg', '/uploads/PPD-2026-003/foto_hafidz.jpg', 'image/jpeg', 480000, '469 KB', 1, 1, 2, '2026-10-12 14:00:00', '2026-10-12 09:50:00'),
  (3, 'ktpWali', 'ktp_rizal_maulana.jpg', '/uploads/PPD-2026-003/ktp_rizal_maulana.jpg', 'image/jpeg', 820000, '801 KB', 1, 1, 2, '2026-10-12 14:00:00', '2026-10-12 09:55:00'),

  -- PPD-2026-004 (berkas: akta=true, foto=true, ktpWali=true, domisili=false)
  (4, 'aktaKelahiran', 'akta_zahra.pdf', '/uploads/PPD-2026-004/akta_zahra.pdf', 'application/pdf', 1300000, '1.2 MB', 1, 1, 2, '2026-10-14 11:00:00', '2026-10-13 08:30:00'),
  (4, 'pasFoto', 'foto_zahra.jpg', '/uploads/PPD-2026-004/foto_zahra.jpg', 'image/jpeg', 510000, '498 KB', 1, 1, 2, '2026-10-14 11:00:00', '2026-10-13 08:35:00'),
  (4, 'ktpWali', 'ktp_hendra_wijaya.jpg', '/uploads/PPD-2026-004/ktp_hendra_wijaya.jpg', 'image/jpeg', 880000, '859 KB', 1, 1, 2, '2026-10-14 11:00:00', '2026-10-13 08:40:00'),

  -- PPD-2026-006 (berkas: akta=true, foto=true, ktpWali=true, domisili=false)
  (6, 'aktaKelahiran', 'akta_nurul.pdf', '/uploads/PPD-2026-006/akta_nurul.pdf', 'application/pdf', 1150000, '1.1 MB', 1, 1, 2, '2026-10-15 15:00:00', '2026-10-15 10:00:00'),
  (6, 'pasFoto', 'foto_nurul.jpg', '/uploads/PPD-2026-006/foto_nurul.jpg', 'image/jpeg', 490000, '479 KB', 1, 1, 2, '2026-10-15 15:00:00', '2026-10-15 10:03:00'),
  (6, 'ktpWali', 'ktp_agus_firmansyah.jpg', '/uploads/PPD-2026-006/ktp_agus_firmansyah.jpg', 'image/jpeg', 760000, '742 KB', 1, 1, 2, '2026-10-15 15:00:00', '2026-10-15 10:06:00'),

  -- PPD-2026-007 (berkas: akta=true, foto=true, ktpWali=true, domisili=true)
  (7, 'aktaKelahiran', 'akta_ilham.pdf', '/uploads/PPD-2026-007/akta_ilham.pdf', 'application/pdf', 1400000, '1.3 MB', 1, 1, 2, '2026-10-17 09:40:00', '2026-10-16 11:10:00'),
  (7, 'pasFoto', 'foto_ilham.jpg', '/uploads/PPD-2026-007/foto_ilham.jpg', 'image/jpeg', 560000, '547 KB', 1, 1, 2, '2026-10-17 09:40:00', '2026-10-16 11:15:00'),
  (7, 'ktpWali', 'ktp_nina_marlina.jpg', '/uploads/PPD-2026-007/ktp_nina_marlina.jpg', 'image/jpeg', 810000, '791 KB', 1, 1, 2, '2026-10-17 09:40:00', '2026-10-16 11:20:00'),
  (7, 'domisili', 'domisili_ilham.pdf', '/uploads/PPD-2026-007/domisili_ilham.pdf', 'application/pdf', 980000, '957 KB', 1, 1, 2, '2026-10-17 09:40:00', '2026-10-16 11:25:00'),

  -- PPD-2026-008 (berkas: akta=true, foto=true, ktpWali=true, domisili=false)
  (8, 'aktaKelahiran', 'akta_salwa.pdf', '/uploads/PPD-2026-008/akta_salwa.pdf', 'application/pdf', 1220000, '1.2 MB', 1, 1, 2, '2026-10-18 10:30:00', '2026-10-17 13:45:00'),
  (8, 'pasFoto', 'foto_salwa.jpg', '/uploads/PPD-2026-008/foto_salwa.jpg', 'image/jpeg', 540000, '527 KB', 1, 1, 2, '2026-10-18 10:30:00', '2026-10-17 13:50:00'),
  (8, 'ktpWali', 'ktp_fajar_nugraha.jpg', '/uploads/PPD-2026-008/ktp_fajar_nugraha.jpg', 'image/jpeg', 840000, '820 KB', 1, 1, 2, '2026-10-18 10:30:00', '2026-10-17 13:55:00')
ON DUPLICATE KEY UPDATE
  `is_uploaded` = VALUES(`is_uploaded`),
  `is_verified` = VALUES(`is_verified`);

-- 10) Applicant Status Histories (Timeline awal untuk pendaftar demo)
INSERT INTO `applicant_status_histories` (`applicant_id`, `previous_status`, `new_status`, `stage_title`, `notes_text`, `changed_by`, `changed_at`) VALUES
  (1, NULL, 'draft', 'Pembuatan Akun & Formulir Draf', 'Orang tua melengkapi data diri santri dan data keluarga.', 1, '2026-10-10 14:15:00'),
  (1, 'draft', 'pending', 'Pendaftaran Dikirim & Menunggu Verifikasi', 'Berkas masuk ke antrean verifikasi administrasi panitia PPDB.', 1, '2026-10-10 14:30:00'),
  (1, 'pending', 'verified', 'Verifikasi Berkas oleh Panitia TPQ', 'Seluruh berkas persyaratan telah diperiksa dan dinyatakan lengkap.', 2, '2026-10-12 10:00:00'),
  (2, NULL, 'draft', 'Pembuatan Akun & Formulir Draf', 'Formulir awal dibuat.', NULL, '2026-10-11 09:00:00'),
  (2, 'draft', 'pending', 'Pendaftaran Dikirim & Menunggu Verifikasi', 'Pendaftaran dikirim untuk verifikasi.', NULL, '2026-10-11 09:15:00'),
  (3, 'pending', 'fix', 'Verifikasi Berkas oleh Panitia TPQ', 'Akta kelahiran belum diunggah. Harap segera melengkapi.', 2, '2026-10-12 14:00:00'),
  (4, 'verified', 'accepted', 'Pengumuman Hasil Seleksi PPDB', 'Calon santri dinyatakan diterima pada program Adab & Karakter Islami.', 2, '2026-10-15 09:00:00'),
  (5, NULL, 'draft', 'Pembuatan Akun & Formulir Draf', 'Draf formulir disimpan.', NULL, '2026-10-14 13:20:00'),
  (6, 'verified', 'rejected', 'Pengumuman Hasil Seleksi PPDB', 'Usia tidak memenuhi syarat minimum program yang dipilih.', 2, '2026-10-16 09:00:00'),
  (7, 'pending', 'verified', 'Verifikasi Berkas oleh Panitia TPQ', 'Berkas lengkap dan terverifikasi.', 2, '2026-10-17 09:40:00'),
  (8, 'verified', 'accepted', 'Pengumuman Hasil Seleksi PPDB', 'Calon santri dinyatakan diterima pada program Tahfidz Juz ''Amma.', 2, '2026-10-19 09:00:00');
