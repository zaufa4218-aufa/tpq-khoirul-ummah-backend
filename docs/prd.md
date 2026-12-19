# PRD Backend — Sistem Informasi PPDB TPQ Khoirul Ummah

**Status:** Draft Source of Truth (Menunggu Persetujuan Pengguna) · **Versi:** 1.0  
**Stack Backend:** Node.js + Express.js + MySQL 8+ (`mysql2/promise`, tanpa ORM)  
**Referensi Frontend:** `PRD.md`, `src/data/mockData.js`, `src/features/*`

---

## 1. Product Vision
Menyediakan layanan REST API yang aman, terstruktur, transparan, dan mudah diintegrasikan dengan aplikasi web frontend React + Vite TPQ Khoirul Ummah, guna mendigitalisasi seluruh siklus Penerimaan Peserta Didik Baru (PPDB) — mulai dari publikasi informasi resmi, pendaftaran santri dan unggah berkas oleh orang tua/wali, hingga verifikasi, penetapan kelulusan, dan rekapitulasi laporan oleh admin pengelola TPQ.

---

## 2. Problem Statement
Pada tahap prototipe frontend awal, seluruh data pendaftar, berkas, status seleksi, dan akun masih bersifat statis (`mockData.js`) dan hanya tersimpan di memori sesi browser (`sessionStorage` / React state). Kondisi tersebut menimbulkan kendala:
1. Data pendaftaran hilang saat browser di-refresh atau dibuka dari perangkat berbeda.
2. Tidak ada autentikasi dan otorisasi nyata berbasis peran (`parent` vs `admin`).
3. Admin tidak dapat menyimpan perubahan status verifikasi, checklist kelengkapan berkas, maupun keputusan kelulusan secara permanen.
4. Laporan PPDB belum dapat difilter berdasarkan data riil dari database.

Backend dibutuhkan sebagai *single source of truth* data persisten dengan aturan validasi dan audit riwayat status yang konsisten.

---

## 3. Goals & Non-Goals

### Goals (Tujuan Backend)
1. Melayani seluruh kebutuhan data dan transaksi untuk **8 modul PRD frontend** melalui REST API `/api/v1/*`.
2. Mengimplementasikan autentikasi berbasis JWT dan kontrol akses berbasis peran (`parent` dan `admin`).
3. Menjamin integritas data pendaftaran, berkas persyaratan, dan riwayat transisi status menggunakan relasi foreign key dan transaksi SQL (`mysql2/promise`).
4. Menyediakan statistik ringkas dashboard (admin & orang tua) serta laporan rekapitulasi PPDB siap filter.
5. Menegakkan keamanan query SQL menggunakan *parameterized queries* 100%.

### Non-Goals (Di Luar Ruang Lingkup)
Sesuai `PRD.md` frontend Pasal 9 & `AGENTS.md`:
1. Tidak mencakup modul absensi harian, penilaian mengaji, kelas harian, atau pembayaran SPP rutin.
2. Tidak mengintegrasikan payment gateway pembayaran infaq atau gateway WhatsApp blast otomatis (kecuali disetujui sebagai perubahan ruang lingkup).
3. Tidak menggunakan ORM (Prisma/Sequelize/TypeORM) maupun query builder.
4. Tidak menangani migrasi data pribadi santri produksi nyata sebelum persetujuan resmi TPQ.

---

## 4. Target Consumer & Aktor

| Aktor / Consumer | Peran (`user_role`) | Hak Akses Utama |
|---|---|---|
| **Frontend React SPA (Publik)** | Guest (tanpa token) | Mengakses profil TPQ, daftar program belajar, jadwal PPDB, syarat pendaftaran, langkah pendaftaran, dan FAQ. |
| **Orang Tua / Wali** | `parent` | Registrasi akun, login, membuat/menyimpan draf formulir calon santri, mengunggah/menghapus berkas persyaratan, mengirim pendaftaran (`draft` → `pending`), memperbaiki berkas jika status `fix`, serta memantau status & timeline seleksi miliknya sendiri. |
| **Admin / Pengelola TPQ** | `admin` | Login admin, melihat ringkasan statistik dashboard, mencari & memfilter seluruh pendaftar, melihat detail biodata pendaftar, memverifikasi/toggle kelengkapan berkas, mengubah status (`fix`, `verified`, `accepted`, `rejected`) beserta catatan verifikator, melihat laporan rekapitulasi, serta memperbarui informasi publik PPDB (jadwal, profil, FAQ, program). |

---

## 5. Database Schema Overview
Mengacu sepenuhnya pada `sot_backend/database/demoData.sql` (MySQL 8.0+, InnoDB, `utf8mb4_unicode_ci`):

1. **`users`** *(Tabel Operasional Auth)* — Menyimpan akun `parent` dan `admin` (`id`, `full_name`, `email`, `phone`, `password_hash`, `user_role`, `is_active`).
2. **`tpq_settings`** *(Konfigurasi & Profil)* — Menyimpan data JSON untuk `tpq_profile` (`nama`, `tagline`, `visi`, `misi`, `keunggulan`), `general_requirements`, dan `ppdb_config` (`academicPeriod`, `isRegistrationOpen`, `statusLabels`).
3. **`programs`** *(Master Program)* — Menyimpan 3 program belajar (`tahsin`, `tahfidz`, `adab`) lengkap dengan batas usia (`min_age`, `max_age`), deskripsi, durasi, dan badge level.
4. **`ppdb_schedules`** *(Jadwal PPDB)* — Menyimpan 6 fase jadwal PPDB beserta status (`pending`, `active`, `completed`) dan flag `is_current`.
5. **`registration_steps`** *(Alur Pendaftaran)* — Menyimpan 4 langkah panduan pendaftaran publik.
6. **`document_requirements`** *(Master Persyaratan Berkas)* — Menyimpan aturan dokumen (`aktaKelahiran`, `kartuKeluarga`, `pasFoto`, `ktpWali`, `domisili`), format yang diizinkan, batas ukuran (`max_size_bytes`), dan status wajib/opsional.
7. **`faqs`** *(FAQ Publik)* — Menyimpan daftar pertanyaan dan jawaban seputar PPDB.
8. **`applicants`** *(Data Inti Pendaftar)* — Menggabungkan kolom ringkas `DEMO_APPLICANTS` (`registration_number`, `student_full_name`, `guardian_name`, `age_years`, `program_id`, `registration_date`, `application_status`, `verifier_notes`) dan kolom detail formulir `INITIAL_FORM` (`student_nickname`, `nik`, `birth_place`, `birth_date`, `gender`, `child_order`, `siblings_count`, `medical_history`, `father_name`, `father_job`, `mother_name`, `mother_job`, `whatsapp_number`, `guardian_email`, `domicile_address`, `special_notes`, `academic_period`).
9. **`applicant_documents`** *(Berkas Pendaftar)* — Menyimpan metadata berkas yang diunggah per `applicant_id` dan `doc_key`, serta flag verifikasi admin (`is_uploaded`, `is_verified`, `verified_by`, `verified_at`).
10. **`applicant_status_histories`** *(Riwayat & Timeline Seleksi)* — Audit trail setiap perubahan status pendaftar untuk ditampilkan di timeline orang tua (`ApplicationStatus.jsx`) dan log verifikasi admin.

---

## 6. Functional Requirements (FR)

Pemetaan langsung terhadap **8 Modul PRD Frontend**:

- **FR-01 — Health Check & Public Info (Modul 1: Beranda & Informasi PPDB):**
  - Endpoint publik `GET /api/v1/health` memverifikasi status aplikasi dan konektivitas pool MySQL.
  - Endpoint publik `GET /api/v1/public/ppdb-info` (dan endpoint per bagian: `/programs`, `/schedules`, `/requirements`, `/faqs`) mengembalikan profil TPQ, program, jadwal, alur pendaftaran, persyaratan umum/dokumen, dan FAQ.
  - Admin dapat memperbarui profil TPQ, jadwal PPDB, dan FAQ melalui endpoint admin konfigurasi.

- **FR-02 — Autentikasi & Hak Akses RBAC (Modul 4: Login & Hak Akses):**
  - `POST /api/v1/auth/register` mendaftarkan akun baru dengan peran default `parent`, memvalidasi email unik, mengenkripsi password (`bcryptjs`), dan mengembalikan JWT token + profil user (tanpa `password_hash`).
  - `POST /api/v1/auth/login` memvalidasi email & password, mengembalikan JWT token berisi `{ id, email, role }`.
  - `GET /api/v1/auth/me` mengembalikan profil user terautentikasi saat ini beserta ID pendaftar aktif (jika `parent`).
  - Middleware proteksi rute menolak token tidak valid (`401`) dan peran yang tidak berwenang (`403`).

- **FR-03 — Pendaftaran Calon Santri (Modul 2: Pendaftaran Calon Santri):**
  - Orang tua dapat mengambil data formulir pendaftaran miliknya (`GET /api/v1/registrations/me`), menyimpan draf (`POST /api/v1/registrations` atau `PUT /api/v1/registrations/:id/draft`), serta melihat ringkasan pratinjau.
  - Sistem memvalidasi NIK (16 digit angka jika dikirim), tanggal lahir (hitung `age_years` otomatis), nomor WhatsApp (minimal 10 digit), jenis kelamin (`L`/`P`), dan keberadaan `program_id` / `program_code`.
  - Nomor registrasi unik berformat `PPD-YYYY-XXX` digenerate otomatis saat pembuatan registrasi baru.

- **FR-04 — Unggah & Manajemen Berkas Persyaratan (Modul 3: Unggah Berkas):**
  - Orang tua dapat mengunggah berkas (`POST /api/v1/registrations/:id/documents/:docKey`) sesuai format (`PDF/JPG/PNG`) dan batas ukuran (`1 MB` untuk `pasFoto`, `2 MB` untuk dokumen lain).
  - Orang tua dapat melihat daftar/pratinjau metadata berkas dan menghapus berkas (`DELETE /api/v1/registrations/:id/documents/:docKey`) selama status masih `draft` atau `fix`.
  - Sistem menghitung indikator kelengkapan dokumen wajib (`aktaKelahiran`, `kartuKeluarga`, `pasFoto`, `ktpWali` — 4 dokumen wajib).

- **FR-05 — Pengiriman Pendaftaran & Timeline Status Orang Tua (Modul 7: Status & Hasil Penerimaan):**
  - `POST /api/v1/registrations/:id/submit` memvalidasi kelengkapan data wajib + seluruh berkas wajib, lalu dalam **1 transaksi SQL** mengubah `application_status` menjadi `'pending'`, mengisi `submitted_at`, dan menambah entri ke `applicant_status_histories`.
  - `GET /api/v1/registrations/me/status` mengembalikan status terkini, `verifier_notes`, ringkasan biodata, dan timeline tahapan seleksi secara kronologis.

- **FR-06 — Dashboard & Pengelolaan Data Pendaftar Admin (Modul 5: Pengelolaan Data Santri):**
  - `GET /api/v1/admin/dashboard` mengembalikan statistik agregat real-time dari tabel `applicants` (`total`, `draft`, `pending`, `fix`, `verified`, `accepted`, `rejected`) dan 5 pendaftar terbaru.
  - `GET /api/v1/admin/applicants` mendukung pencarian (`search` pada `student_full_name`, `guardian_name`, `registration_number`), filter `status`, filter `program`, filter `academicPeriod`, serta pagination (`page`, `limit`).
  - `GET /api/v1/admin/applicants/:id` dan `PUT /api/v1/admin/applicants/:id` memungkinkan admin meninjau dan memperbarui biodata pendaftar.

- **FR-07 — Verifikasi Berkas & Status Pendaftaran (Modul 6: Verifikasi Pendaftaran):**
  - `GET /api/v1/admin/verifications` memfilter antrean verifikasi berdasarkan tab (`pending`, `fix`, `all`) beserta hitungan kelengkapan berkas.
  - `PATCH /api/v1/admin/applicants/:id/documents/:docKey` melakukan toggle status verifikasi per dokumen (`is_verified`).
  - `PATCH /api/v1/admin/applicants/:id/status` memvalidasi transisi status (`fix`, `verified`), menyimpan `verifier_notes` (wajib diisi saat status `fix`), dan mencatat riwayat ke `applicant_status_histories` dalam transaksi SQL.

- **FR-08 — Penetapan Hasil Penerimaan (Modul 7: Status & Hasil Penerimaan - Sisi Admin):**
  - `PATCH /api/v1/admin/applicants/:id/decision` menetapkan keputusan akhir (`accepted` atau `rejected`), mengisi `decided_at` serta catatan opsional, dan mencatat riwayat ke `applicant_status_histories` dalam transaksi SQL.

- **FR-09 — Laporan & Rekapitulasi PPDB (Modul 8: Laporan PPDB):**
  - `GET /api/v1/admin/reports` mengembalikan ringkasan metrik agregat dan daftar pendaftar terfilter berdasarkan `status`, `program`, dan `academicPeriod` untuk kebutuhan tampilan cetak (`window.print()` di frontend) maupun ekspor JSON/CSV terstruktur.

---

## 7. Non-Functional Requirements (NFR)

1. **Keamanan Database (100% Parameterized Query):**
   - Seluruh operasi SQL memakai `mysql2/promise` dengan placeholder `?` tanpa string concatenation atau query builder/ORM.
2. **Integritas Transaksional:**
   - Operasi multi-tabel wajib memakai transaksi (`BEGIN`, `COMMIT`, `ROLLBACK`) dan selalu melepaskan koneksi (`connection.release()`) pada blok `finally`.
3. **Standard Response Envelope:**
   - Semua endpoint (sukses & gagal) mengembalikan format JSON seragam `{ success, message, data, meta }` dengan HTTP status code yang akurat.
4. **Error Handling Terpusat:**
   - Middleware error handler global menangkap error validasi (`400`), auth (`401`), otorisasi (`403`), not found (`404`), duplikasi/konflik (`409`), payload berkas (`413`/`415`), dan internal server error (`500`) tanpa membocorkan stack trace di mode `production`.
5. **Validasi Input & File Upload:**
   - Validasi eksplisit untuk tipe, panjang, format email, NIK 16 digit, serta batasan MIME type (`application/pdf`, `image/jpeg`, `image/png`) dan ukuran file pada upload dokumen.
6. **Keamanan Kredensial & Privasi:**
   - Kata sandi di-hash dengan `bcryptjs` (cost >= 10), JWT memakai secret dari `.env` dengan masa berlaku terukur, dan data sensitif santri (NIK, alamat, dokumen) dilarang keras terekspos di endpoint publik.
