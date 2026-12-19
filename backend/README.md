# Backend REST API — PPDB TPQ Khoirul Ummah

REST API resmi berbasis Node.js, Express.js (ES Modules), dan `mysql2/promise` (tanpa ORM) untuk melayani 8 modul aplikasi frontend React + Vite.

## Prasyarat
- Node.js LTS v18+ / v20+
- MySQL 8.0+ (atau MariaDB 10.4+ via XAMPP)

## Setup & Menjalankan Server
1. Masuk ke folder `backend/` dan instal dependensi:
   ```bash
   cd backend
   npm install
   ```
2. Salin `.env.example` menjadi `.env` lalu sesuaikan konfigurasi database dan `JWT_SECRET`.
3. Impor skema dan data demo dari root proyek:
   ```bash
   mysql -u root < ../database/demoData.sql
   ```
4. Isi hash password `bcryptjs` untuk akun demo (`ortu@demo.id` / `demo1234` dan `admin@demo.id` / `admin1234`):
   ```bash
   npm run seed:demo
   ```
5. Jalankan server:
   ```bash
   npm run dev
   # atau mode produksi
   npm start
   ```
6. Jalankan verifikasi smoke test end-to-end:
   ```bash
   npm run test:smoke
   ```

## WhatsApp Gateway (Fonnte)
Backend terintegrasi dengan Fonnte API (`https://api.fonnte.com`) untuk notifikasi otomatis status pendaftaran (`pending`, `fix`, `verified`, `accepted`, `rejected`) serta pengiriman pesan manual oleh admin:
- Atur `FONNTE_ENABLED=true`, `FONNTE_TOKEN=<token_fonnte>`, `FONNTE_BASE_URL=https://api.fonnte.com`, dan `FONNTE_COUNTRY_CODE=62` di `backend/.env`.
- Endpoint admin:
  - `GET /api/v1/admin/whatsapp/status` — Cek status device Fonnte.
  - `POST /api/v1/admin/whatsapp/send` — Kirim pesan ke nomor WhatsApp (`{ target, message, countryCode?, delay?, typing? }`).
  - `POST /api/v1/admin/whatsapp/notify/:registrationNumber` — Kirim notifikasi status otomatis/kustom ke nomor WhatsApp pendaftar.

## Integrasi dengan Frontend React + Vite
1. Pastikan variabel lingkungan di proyek frontend (`.env` pada root frontend) diset ke base URL API backend:
   ```env
   VITE_API_BASE_URL=http://localhost:5000/api/v1
   ```
2. Pastikan `CORS_ORIGIN` di `backend/.env` sesuai dengan origin dev/produksi frontend (default: `http://localhost:5173`; pisahkan dengan koma jika lebih dari satu origin).
3. Untuk endpoint terproteksi (`/auth/me`, `/registrations/*`, `/admin/*`), kirim header:
   ```http
   Authorization: Bearer <jwt_token>
   ```
4. Seluruh respons API mengikuti Standard Response Envelope:
   ```json
   {
     "success": true,
     "message": "...",
     "data": {},
     "meta": null
   }
   ```
