# agent.md — Kontrak Kerja AI Agent Backend

**Proyek:** Backend API Sistem Informasi PPDB — TPQ Khoirul Ummah  
**Status:** Source of Truth Awal (Phase 0 — Menunggu Persetujuan Pengguna)

---

## 1. Identitas Proyek
- **Nama Sistem:** `ppdb-tpq-khoirul-ummah-backend`
- **Tujuan:** Menyediakan REST API resmi berbasis Express.js dan MySQL 8+ untuk melayani ke-8 modul aplikasi frontend React + Vite (`ppdb-tpq-khoirul-ummah-sot`).
- **Tech Stack Wajib:**
  - Runtime: Node.js (LTS v18+/v20+)
  - Web Framework: Express.js
  - Database Driver: `mysql2/promise` (Connection Pool)
  - Database: MySQL 8.0+
  - Autentikasi: JSON Web Token (`jsonwebtoken`) + Password Hashing (`bcryptjs`)
  - Upload Berkas: `multer` (disk storage lokal tervalidasi tipe & ukuran, atau sesuai konfigurasi)
  - Konfigurasi & Keamanan Dasar: `dotenv`, `cors`, `helmet`

---

## 2. Urutan Prioritas Source of Truth (SOT)
Jika terjadi konflik informasi antar dokumen, agent wajib mengikuti urutan prioritas berikut dan **tidak menebak** (laporkan konflik ke pengguna):
1. `PRD.md` (Root Frontend) & `sot_backend/docs/prd.md` — Ruang lingkup 8 modul, aktor, dan acceptance criteria.
2. `sot_backend/database/demoData.sql` — Struktur tabel, tipe data, relasi FK, dan data seed resmi.
3. `sot_backend/docs/API_SPECH.md` — Kontrak endpoint, request/response envelope, dan HTTP status codes.
4. `sot_backend/docs/implementation_plan.md` — Urutan fase, arsitektur folder, dan quality gate.
5. `sot_backend/agent.md` — Aturan kerja dan batasan teknis agent.

---

## 3. Aturan Wajib (Mandatory Rules)
1. **Arsitektur Berlapis (Layered Architecture):**
   - Wajib memisahkan tanggung jawab antar layer:
     - `routes/` → Definisi endpoint dan pemasangan middleware (`auth`, `role`, `validate`).
     - `controllers/` → Parsing `req.params`/`req.query`/`req.body`, memanggil service, mengembalikan response envelope standar. Dilarang menulis query SQL atau logika bisnis kompleks di controller.
     - `services/` → Logika bisnis inti, validasi aturan domain (transisi status, usia program, kelengkapan berkas wajib), dan orkestrasi transaksi SQL (`connection.beginTransaction()`).
     - `repositories/` → Eksekusi query SQL murni menggunakan `pool.execute()` / `connection.execute()`.
2. **Parameterized Query 100%:**
   - Seluruh input pengguna (WHERE, INSERT, UPDATE, LIMIT, OFFSET, SEARCH) wajib menggunakan placeholder `?` pada `mysql2/promise`.
3. **Transaksi SQL pada Operasi Multi-Tabel:**
   - Operasi yang menyentuh lebih dari satu tabel (misal: submit pendaftaran + catat status history, verifikasi status + catat riwayat, hapus/ganti dokumen + sinkron status) wajib dibungkus transaksi (`beginTransaction`, `commit`, `rollback`, dan `release()` di blok `finally`).
4. **Standard Response Envelope:**
   - Seluruh endpoint wajib mengembalikan struktur JSON seragam `{ success, message, data, meta }` melalui helper terpusat di `utils/response.js`.
5. **Phase Gate Ketat:**
   - Kerjakan **hanya** deliverable pada fase aktif yang sudah disetujui pengguna.
   - Setelah setiap fase selesai, verifikasi dengan checklist fase tersebut, laporkan hasilnya secara jujur, lalu **BERHENTI** dan minta persetujuan eksplisit sebelum lanjut ke fase berikutnya.
6. **Keselarasan 100% dengan Frontend:**
   - Penamaan field JSON dan nilai enum (`draft`, `pending`, `fix`, `verified`, `accepted`, `rejected`; `parent`, `admin`; `tahsin`, `tahfidz`, `adab`; `aktaKelahiran`, `kartuKeluarga`, `pasFoto`, `ktpWali`, `domisili`) harus konsisten dengan `sot_backend/docs/API_SPECH.md` dan `src/data/mockData.js`.

---

## 4. Larangan Keras (Hard Prohibitions)
1. **DILARANG menggunakan ORM atau Query Builder:** Tidak boleh menginstal atau memakai Prisma, Sequelize, TypeORM, Knex, Drizzle, Mongoose, dll. Wajib `mysql2/promise` murni.
2. **DILARANG String Concatenation / Template Literal pada Query SQL:** Dilarang menulis `` `SELECT * FROM applicants WHERE id = '${id}'` `` atau menggabungkan input user langsung ke string SQL (cegah SQL Injection). Untuk filter dinamis, susun array `conditions` dengan `?` dan array `params`.
3. **DILARANG memodifikasi SOT secara sepihak:** Perubahan pada `demoData.sql`, `API_SPECH.md`, `prd.md`, atau `implementation_plan.md` hanya boleh dilakukan atas persetujuan pengguna.
4. **DILARANG melompati Phase Gate:** Tidak boleh mulai menulis kode Phase 2 saat baru Phase 1 disetujui, atau menulis kode aplikasi sebelum Phase 0 (SOT) disetujui.
5. **DILARANG menambah modul di luar 8 modul PRD:** Tidak ada modul absensi harian, nilai mengaji, SPP rutin, WhatsApp gateway berbayar, atau payment gateway tanpa persetujuan eksplisit.
6. **DILARANG membocorkan data sensitif:** Jangan pernah mengembalikan `password_hash`, stack trace produksi, atau kredensial database di respons API maupun file repository.
7. **DILARANG menyembunyikan error:** Jika koneksi database gagal, query error, atau tes gagal, laporkan error apa adanya.

---

## 5. Format Pelaporan Akhir Fase
Setiap kali menyelesaikan 1 fase, agent wajib melaporkan:
1. Ringkasan deliverable yang dibuat.
2. Daftar file yang dibuat/diubah.
3. Perintah pemeriksaan (smoke test / endpoint test / query check) yang dijalankan beserta output nyatanya.
4. Batasan atau catatan teknis yang ditemukan.
5. Permintaan persetujuan eksplisit untuk melanjutkan ke fase berikutnya.
