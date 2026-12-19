# implementation_plan.md — Rencana Implementasi Backend PPDB TPQ Khoirul Ummah

**Status:** Draft Source of Truth (Phase 0 — Menunggu Persetujuan Pengguna) · **Versi:** 1.0  
**Stack:** Node.js + Express.js + MySQL 8+ (`mysql2/promise`, tanpa ORM)

---

## 1. Prinsip Eksekusi Phase-Gated
1. Seluruh kode backend wajib merujuk pada `sot_backend/docs/prd.md`, `sot_backend/database/demoData.sql`, `sot_backend/docs/API_SPECH.md`, dan `sot_backend/agent.md`.
2. **Phase Gate Keras:** Agent hanya boleh mengerjakan 1 fase yang sudah disetujui pengguna, menjalankan verifikasi fase tersebut, lalu berhenti untuk meminta persetujuan eksplisit sebelum masuk ke fase berikutnya.
3. Tidak boleh menambah modul di luar 8 modul PRD maupun menginstal ORM/library tidak relevan.

---

## 2. Arsitektur Folder Modular Backend
Direkomendasikan menempatkan source code backend di folder terpisah `backend/` pada root proyek (atau repo terpisah sesuai kesepakatan saat Phase 1 disetujui), dengan struktur modular berikut:

```text
backend/
├── .env.example              # Template variabel lingkungan (PORT, DB_*, JWT_SECRET, UPLOAD_DIR)
├── .gitignore                # Mengabaikan node_modules/, .env, uploads/
├── package.json              # Dependencies: express, mysql2, dotenv, cors, helmet, bcryptjs, jsonwebtoken, multer
├── uploads/                  # Penyimpanan lokal file unggahan berkas calon santri
└── src/
    ├── server.js             # Entry point: load env, cek koneksi DB, listen HTTP server
    ├── app.js                # Konfigurasi Express: cors, helmet, json parser, routes /api/v1, error handler
    ├── config/
    │   ├── env.js            # Validasi dan ekspor environment variables
    │   └── database.js       # Konfigurasi mysql2/promise connection pool + helper withTransaction
    ├── middleware/
    │   ├── authMiddleware.js # Verifikasi Bearer JWT & injeksi req.user
    │   ├── roleMiddleware.js # Pembatasan akses berdasarkan user_role ('parent' | 'admin')
    │   ├── uploadMiddleware.js # Konfigurasi Multer + validasi tipe & batas ukuran dokumen
    │   └── errorHandler.js   # Custom AppError class, 404 handler, dan global error handler
    ├── repositories/
    │   ├── authRepository.js
    │   ├── publicRepository.js
    │   ├── applicantRepository.js
    │   ├── documentRepository.js
    │   ├── historyRepository.js
    │   └── reportRepository.js
    ├── services/
    │   ├── authService.js
    │   ├── publicService.js
    │   ├── registrationService.js
    │   ├── adminApplicantService.js
    │   ├── verificationService.js
    │   └── reportService.js
    ├── controllers/
    │   ├── healthController.js
    │   ├── authController.js
    │   ├── publicController.js
    │   ├── registrationController.js
    │   ├── adminApplicantController.js
    │   ├── verificationController.js
    │   └── reportController.js
    ├── routes/
    │   ├── index.js          # Menggabungkan seluruh router di bawah prefix /api/v1
    │   ├── healthRoutes.js
    │   ├── authRoutes.js
    │   ├── publicRoutes.js
    │   ├── registrationRoutes.js
    │   └── adminRoutes.js
    └── utils/
        ├── response.js       # Helper sendSuccess & sendError sesuai Standard Response Envelope
        ├── validators.js     # Fungsi validasi input (NIK 16 digit, WA, email, tanggal, enum)
        └── regNumber.js      # Generator nomor registrasi PPD-YYYY-XXX
```

---

## 3. Rencana Tahapan (Phases)

| Fase | Judul Fase | Deliverable Utama | Kriteria Verifikasi (Quality Gate) |
|---|---|---|---|
| **Phase 0** | **SOT Approval** *(Aktif)* | `demoData.sql`, `prd.md`, `implementation_plan.md`, `API_SPECH.md`, `agent.md`, `EXECUTION_PROMPT_BACKEND_PHASE_1.md` | Seluruh dokumen konsisten 100% dengan frontend, bebas reserved keyword SQL, dan disetujui pengguna. |
| **Phase 1** | **Foundation & DB Pool** | Struktur `backend/`, `package.json`, `.env.example`, `config/database.js` (`mysql2/promise` pool), `utils/response.js`, `middleware/errorHandler.js`, `GET /api/v1/health`, import `demoData.sql` | Server menyala tanpa error, `demoData.sql` berhasil ter-import di MySQL 8+, `GET /api/v1/health` mengembalikan `200 OK` dengan status DB `connected`. |
| **Phase 2** | **Auth & Dashboard/Public Info** | Modul Auth (`register`, `login`, `me` dengan JWT & `bcryptjs`), `authMiddleware`, `roleMiddleware`, modul Public Info (`GET /api/v1/public/ppdb-info`, `/programs`, `/schedules`, `/requirements`, `/faqs`), dan `GET /api/v1/admin/dashboard` | Login akun demo (`ortu@demo.id`, `admin@demo.id`) & register user baru menghasilkan JWT valid; RBAC menolak role tidak sah (`403`); statistik dashboard admin sesuai isi DB (`total: 8`). |
| **Phase 3** | **Master Data, Pendaftaran & Upload Berkas (Portal Orang Tua)** | CRUD draf formulir santri & wali (`GET /registrations/me`, `POST /registrations`, `PUT /registrations/:id/draft`), Upload/Hapus berkas via Multer (`POST/DELETE /registrations/:id/documents/:docKey`), Submit pendaftaran transaksional (`POST /registrations/:id/submit`), dan Timeline Status (`GET /registrations/me/status`) | Orang tua dapat membuat draf, mengunggah 4 berkas wajib, mengirim pendaftaran (`draft` → `pending`), serta melihat timeline riwayat dari tabel `applicant_status_histories`. |
| **Phase 4** | **Admin Management, Verifikasi, Hasil & Laporan** | Daftar & filter/pagination pendaftar (`GET /admin/applicants`), Detail & Edit pendaftar (`GET/PUT /admin/applicants/:id`), Antrean Verifikasi (`GET /admin/verifications`), Toggle ceklis berkas (`PATCH .../documents/:docKey`), Update status verifikasi `fix`/`verified` (`PATCH .../status`), Penetapan Hasil `accepted`/`rejected` (`PATCH .../decision`), Laporan Rekap (`GET /admin/reports`), serta Admin Update Jadwal/Profil/FAQ | Seluruh alur admin berjalan dengan parameterized query & transaksi SQL; setiap perubahan status tercatat di `applicant_status_histories`; filter status/program/periode laporan akurat. |
| **Phase 5** | **Final Verification & Integrasi Frontend** | Script smoke test seluruh endpoint API, pemeriksaan keamanan (tidak ada SQL string concat, tidak ada bocor `password_hash`), dokumentasi cara koneksi frontend (`VITE_API_BASE_URL`), dan verifikasi end-to-end | Semua endpoint mengembalikan response envelope seragam, seluruh quality gate terpenuhi, dan siap dihubungkan ke frontend React. |

---

## 4. Strategi Koneksi & Transaksi Database
1. **Connection Pool:** Menggunakan `mysql.createPool()` dengan `waitForConnections: true`, `connectionLimit: 10`, `namedPlaceholders: false` (menggunakan `?` positional placeholders), dan `timezone: '+07:00'` atau UTC konsisten.
2. **Helper Transaksi (`withTransaction`):**
   ```js
   // Pola wajib di config/database.js untuk dipakai pada service multi-query
   export async function withTransaction(callback) {
     const connection = await pool.getConnection();
     try {
       await connection.beginTransaction();
       const result = await callback(connection);
       await connection.commit();
       return result;
     } catch (error) {
       await connection.rollback();
       throw error;
     } finally {
       connection.release();
     }
   }
   ```
3. **Seed Password Akun Demo pada Phase 2:**
   - `demoData.sql` menyertakan placeholder hash untuk `ortu@demo.id` dan `admin@demo.id`. Pada Phase 2, perlu disediakan script seed / mekanisme hash `bcryptjs` asli untuk `demo1234` dan `admin1234` agar login demo bekerja langsung dengan `bcrypt.compare()`.

---

## 5. Quality Gate Sebelum Integrasi Frontend
- [ ] Seluruh query menggunakan `?` parameterized query (0 string interpolation pada query SQL).
- [ ] Semua route terproteksi memverifikasi JWT & `user_role`.
- [ ] Semua error mengembalikan format `{ success: false, message, data: null, meta: ... }`.
- [ ] Upload file menolak ekstensi dan ukuran melebihi batas (`1 MB` pasFoto, `2 MB` lainnya).
- [ ] Perubahan status (`submit`, `fix`, `verified`, `accepted`, `rejected`) selalu menuliskan baris baru di `applicant_status_histories` dalam satu transaksi SQL.
