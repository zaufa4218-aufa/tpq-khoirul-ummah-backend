# API_SPECH.md — Spesifikasi REST API Backend PPDB TPQ Khoirul Ummah

**Versi API:** `v1` · **Base URL:** `/api/v1` · **Format:** JSON (`application/json`)  
**Status:** Source of Truth (Phase 0 — Menunggu Persetujuan Pengguna)  
**Referensi Database:** `sot_backend/database/demoData.sql`

---

## 1. Standard Response Envelope
Seluruh endpoint (sukses maupun gagal) wajib mengembalikan struktur JSON berikut:

```json
{
  "success": true,
  "message": "Pesan ringkas berbahasa Indonesia yang jelas.",
  "data": {},
  "meta": null
}
```

- `success` (`boolean`): `true` untuk HTTP `2xx`, `false` untuk `4xx`/`5xx`.
- `message` (`string`): Penjelasan hasil eksekusi atau pesan kesalahan ramah pengguna.
- `data` (`object | array | null`): Payload utama; `null` jika error atau tidak ada body.
- `meta` (`object | null`): Metadata pagination (`page`, `limit`, `total`, `totalPages`), ringkasan filter, atau kode error (`errorCode`, `details`).

---

## 2. HTTP Status Codes

| Kode | Arti | Penggunaan |
|---|---|---|
| `200 OK` | Sukses | GET, PUT, PATCH, atau aksi submit yang berhasil. |
| `201 Created` | Data baru terbuat | `POST /auth/register`, `POST /registrations`, upload dokumen baru. |
| `400 Bad Request` | Request tidak valid | Validasi input gagal (NIK bukan 16 digit, email salah format, field wajib kosong). |
| `401 Unauthorized` | Belum terautentikasi | Token tidak ada, kedaluwarsa, atau kredensial login salah. |
| `403 Forbidden` | Tidak punya hak akses | Akun `parent` mencoba akses `/admin/*` atau mengakses registrasi milik orang lain. |
| `404 Not Found` | Resource tidak ditemukan | ID pendaftar, nomor registrasi, atau `docKey` tidak ada di DB. |
| `409 Conflict` | Konflik data / state | Email sudah terdaftar, atau mencoba submit saat berkas wajib belum lengkap. |
| `413 Payload Too Large` | Ukuran file berlebih | Pasfoto > 1 MB atau dokumen lain > 2 MB. |
| `415 Unsupported Media Type` | Format file tidak didukung | File bukan PDF/JPG/PNG sesuai `document_requirements`. |
| `500 Internal Server Error` | Kesalahan server | Error tak terduga atau koneksi database bermasalah. |

---

## 3. Autentikasi & Otorisasi (Bearer JWT)
Endpoint terproteksi mewajibkan header:
```http
Authorization: Bearer <jwt_token>
```
Payload JWT standar:
```json
{
  "sub": 1,
  "email": "ortu@demo.id",
  "role": "parent",
  "iat": 1760000000,
  "exp": 1760086400
}
```

---

## 4. Health Check

### `GET /api/v1/health` *(Publik)*
Memastikan API dan koneksi pool MySQL berjalan normal.

**Response `200 OK`:**
```json
{
  "success": true,
  "message": "Layanan API PPDB TPQ Khoirul Ummah berjalan normal.",
  "data": {
    "service": "ppdb-tpq-khoirul-ummah-backend",
    "status": "ok",
    "database": "connected",
    "timestamp": "2026-10-10T07:30:00.000Z"
  },
  "meta": null
}
```

---

## 5. Modul Autentikasi (`/api/v1/auth`)

### 5.1 `POST /api/v1/auth/register` *(Publik)*
Mendaftarkan akun baru Orang Tua/Wali (peran otomatis `parent`).

**Request Body:**
```json
{
  "namaWali": "Siti Aminah",
  "email": "siti.aminah@email.com",
  "phone": "081298765432",
  "password": "password123"
}
```
**Response `201 Created`:**
```json
{
  "success": true,
  "message": "Akun orang tua/wali berhasil didaftarkan.",
  "data": {
    "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
    "user": {
      "id": 3,
      "name": "Siti Aminah",
      "email": "siti.aminah@email.com",
      "phone": "081298765432",
      "role": "parent",
      "applicantId": null
    }
  },
  "meta": null
}
```

### 5.2 `POST /api/v1/auth/login` *(Publik)*
Login untuk peran `parent` maupun `admin`.

**Request Body:**
```json
{
  "email": "ortu@demo.id",
  "password": "demo1234"
}
```
**Response `200 OK`:**
```json
{
  "success": true,
  "message": "Berhasil masuk ke portal.",
  "data": {
    "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
    "user": {
      "id": 1,
      "name": "Budi Santoso",
      "email": "ortu@demo.id",
      "phone": "081234567890",
      "role": "parent",
      "applicantId": "PPD-2026-001"
    }
  },
  "meta": null
}
```

### 5.3 `GET /api/v1/auth/me` *(Auth: `parent` | `admin`)*
Mengambil data profil pengguna aktif dari JWT.

**Response `200 OK`:**
```json
{
  "success": true,
  "message": "Profil pengguna berhasil dimuat.",
  "data": {
    "id": 2,
    "name": "Admin TPQ",
    "email": "admin@demo.id",
    "phone": "081100000001",
    "role": "admin",
    "applicantId": null
  },
  "meta": null
}
```

---

## 6. Modul Informasi Publik PPDB (`/api/v1/public`)

### 6.1 `GET /api/v1/public/ppdb-info` *(Publik)*
Mengembalikan seluruh data landing page & halaman informasi PPDB (`TPQ_PROFILE`, `PROGRAM_LIST`, `PPDB_SCHEDULE`, `REQUIREMENTS`, `REGISTRATION_STEPS`, `FAQ_LIST`).

**Response `200 OK`:**
```json
{
  "success": true,
  "message": "Informasi publik PPDB berhasil dimuat.",
  "data": {
    "profile": {
      "nama": "TPQ Khoirul Ummah",
      "tagline": "Membentuk Generasi Qur'ani yang Berakhlak Mulia",
      "visi": "Menjadi lembaga pendidikan Al-Qur'an terpercaya yang melahirkan generasi berkarakter Islami, cerdas, dan berakhlak mulia.",
      "misi": [
        "Menyelenggarakan pembelajaran Al-Qur'an yang terstruktur, menyenangkan, dan berbasis metode terkini."
      ],
      "keunggulan": [
        {
          "icon": "book",
          "label": "Metode Tilawati",
          "desc": "Pembelajaran tartil menggunakan metode Tilawati yang terstruktur dan teruji."
        }
      ]
    },
    "programs": [
      {
        "id": "tahsin",
        "programId": 1,
        "nama": "Tahsin & Tilawati",
        "usia": "5–8 tahun",
        "deskripsi": "Belajar membaca Al-Qur'an dengan tartil dan benar menggunakan metode Tilawati...",
        "durasi": "3x seminggu, 60 menit/sesi",
        "badge": "Pemula"
      }
    ],
    "schedules": [
      {
        "id": 2,
        "fase": "Pendaftaran Online Dibuka",
        "tanggal": "Menunggu konfirmasi TPQ",
        "status": "pending",
        "current": true
      }
    ],
    "requirements": {
      "umum": [
        "Calon santri berusia 4–12 tahun pada saat pendaftaran."
      ],
      "dokumen": [
        {
          "key": "aktaKelahiran",
          "nama": "Akta Kelahiran Santri",
          "format": "PDF,JPG,PNG",
          "maks": "2 MB",
          "wajib": true
        }
      ]
    },
    "registrationSteps": [
      {
        "step": 1,
        "label": "Buat Akun",
        "desc": "Daftarkan email dan buat kata sandi untuk akun orang tua/wali."
      }
    ],
    "faqs": [
      {
        "id": 1,
        "q": "Apakah pendaftaran gratis?",
        "a": "Informasi mengenai biaya pendaftaran dan infaq akan disampaikan oleh pihak TPQ. Hubungi kami untuk konfirmasi lebih lanjut."
      }
    ]
  },
  "meta": {
    "academicPeriod": "2026/2027",
    "isRegistrationOpen": true
  }
}
```

### 6.2 Endpoint Publik Terpisah (Opsional Granular)
- `GET /api/v1/public/programs` — Daftar program aktif dari tabel `programs`.
- `GET /api/v1/public/schedules` — Daftar jadwal fase dari tabel `ppdb_schedules`.
- `GET /api/v1/public/requirements` — Persyaratan umum & dokumen dari `tpq_settings` + `document_requirements`.
- `GET /api/v1/public/faqs` — Daftar FAQ terbit dari `faqs`.

---

## 7. Modul Portal Orang Tua / Pendaftaran (`/api/v1/registrations`)
Seluruh endpoint di bawah ini wajib JWT dengan `role: 'parent'`.

### 7.1 `GET /api/v1/registrations/me`
Mengambil pendaftaran aktif milik akun `parent` yang login (menyelaraskan `RegistrationContext.jsx`).

**Response `200 OK`:**
```json
{
  "success": true,
  "message": "Data pendaftaran berhasil dimuat.",
  "data": {
    "registrationId": "PPD-2026-001",
    "status": "verified",
    "catatanVerifikasi": "",
    "lastSaved": "2026-10-10T14:30:00.000Z",
    "formData": {
      "namaLengkap": "Ahmad Fauzi Ramadhan",
      "namaPanggilan": "Fauzi",
      "nik": "3201012304190001",
      "tempatLahir": "Jakarta",
      "tanggalLahir": "2019-05-15",
      "jenisKelamin": "L",
      "anakKe": 1,
      "jumlahSaudara": 2,
      "program": "tahsin",
      "riwayatPenyakit": "",
      "namaAyah": "Budi Santoso",
      "pekerjaanAyah": "Karyawan Swasta",
      "namaIbu": "Siti Rahmah",
      "pekerjaanIbu": "Ibu Rumah Tangga",
      "noWa": "081234567890",
      "emailWali": "budi.santoso@email.com",
      "alamat": "Jl. Melati No. 12, RT 02/RW 05, Kel. Sukamaju",
      "catatanKhusus": "Anak sangat antusias belajar membaca Iqro."
    },
    "uploadedFiles": {
      "aktaKelahiran": {
        "name": "akta_kelahiran_fauzi.pdf",
        "size": "1.2 MB",
        "uploadedAt": "2026-10-10 14:20:00",
        "isVerified": true
      },
      "kartuKeluarga": {
        "name": "kk_keluarga_santoso.pdf",
        "size": "1.8 MB",
        "uploadedAt": "2026-10-10 14:22:00",
        "isVerified": true
      },
      "pasFoto": {
        "name": "pasfoto_fauzi_3x4.jpg",
        "size": "640 KB",
        "uploadedAt": "2026-10-10 14:25:00",
        "isVerified": true
      },
      "ktpWali": {
        "name": "ktp_budi_santoso.jpg",
        "size": "850 KB",
        "uploadedAt": "2026-10-10 14:26:00",
        "isVerified": true
      }
    }
  },
  "meta": null
}
```
*(Jika user baru mendaftar dan belum membuat formulir, `data` bernilai `null` dengan pesan `"Belum ada data pendaftaran."`)*

### 7.2 `POST /api/v1/registrations`
Membuat draf pendaftaran calon santri baru untuk akun `parent` aktif.

**Request Body:**
```json
{
  "namaLengkap": "Zaid Abdillah",
  "namaPanggilan": "Zaid",
  "nik": "3201012304190099",
  "tempatLahir": "Bekasi",
  "tanggalLahir": "2019-08-20",
  "jenisKelamin": "L",
  "anakKe": 1,
  "jumlahSaudara": 1,
  "program": "tahsin",
  "riwayatPenyakit": "",
  "namaAyah": "Ahmad",
  "pekerjaanAyah": "Guru",
  "namaIbu": "Aminah",
  "pekerjaanIbu": "Wiraswasta",
  "noWa": "081298765432",
  "emailWali": "siti.aminah@email.com",
  "alamat": "Jl. Anggrek No. 5, Bekasi",
  "catatanKhusus": ""
}
```
**Response `201 Created`:** Mengembalikan objek pendaftaran dengan `registrationId` (contoh: `PPD-2026-009`) dan `status: "draft"`.

### 7.3 `PUT /api/v1/registrations/:registrationNumber/draft`
Menyimpan pembaruan draf formulir (hanya diizinkan jika `application_status` adalah `draft` atau `fix`).

**Response `200 OK`:** Mengembalikan objek registrasi terbaru + `lastSaved`.

### 7.4 `POST /api/v1/registrations/:registrationNumber/documents/:docKey`
Mengunggah atau mengganti satu berkas persyaratan (`docKey` salah satu dari: `aktaKelahiran`, `kartuKeluarga`, `pasFoto`, `ktpWali`, `domisili`).

- **Content-Type:** `multipart/form-data`
- **Field File:** `file`

**Response `201 Created`:**
```json
{
  "success": true,
  "message": "Berkas Akta Kelahiran Santri berhasil diunggah.",
  "data": {
    "docKey": "aktaKelahiran",
    "name": "akta_kelahiran_santri.pdf",
    "size": "1.4 MB",
    "uploadedAt": "2026-10-18T08:15:00.000Z",
    "isVerified": false
  },
  "meta": {
    "requiredUploadedCount": 4,
    "requiredTotalCount": 4,
    "isComplete": true
  }
}
```

### 7.5 `DELETE /api/v1/registrations/:registrationNumber/documents/:docKey`
Menghapus berkas terunggah (diizinkan selama status `draft` atau `fix`).

**Response `200 OK`:**
```json
{
  "success": true,
  "message": "Berkas berhasil dihapus.",
  "data": {
    "docKey": "domisili",
    "deleted": true
  },
  "meta": null
}
```

### 7.6 `POST /api/v1/registrations/:registrationNumber/submit`
Mengirim pendaftaran ke antrean verifikasi admin (`draft` / `fix` → `pending`). Menjalankan validasi kelengkapan biodata wajib + 4 berkas wajib dalam transaksi SQL dan menambahkan log ke `applicant_status_histories`.

**Response `200 OK`:**
```json
{
  "success": true,
  "message": "Pendaftaran berhasil dikirim dan sedang menunggu verifikasi panitia TPQ.",
  "data": {
    "registrationId": "PPD-2026-009",
    "status": "pending",
    "submittedAt": "2026-10-18T08:20:00.000Z"
  },
  "meta": null
}
```

### 7.7 `GET /api/v1/registrations/me/status`
Mengembalikan status pendaftaran terkini beserta timeline riwayat tahapan seleksi dari `applicant_status_histories`.

**Response `200 OK`:**
```json
{
  "success": true,
  "message": "Status dan riwayat seleksi berhasil dimuat.",
  "data": {
    "registrationId": "PPD-2026-001",
    "namaSantri": "Ahmad Fauzi Ramadhan",
    "program": "Tahsin & Tilawati",
    "status": "verified",
    "statusLabel": "Terverifikasi",
    "catatanVerifikasi": "",
    "timeline": [
      {
        "id": 1,
        "previousStatus": null,
        "newStatus": "draft",
        "title": "Pembuatan Akun & Formulir Draf",
        "desc": "Orang tua melengkapi data diri santri dan data keluarga.",
        "time": "2026-10-10T14:15:00.000Z"
      },
      {
        "id": 2,
        "previousStatus": "draft",
        "newStatus": "pending",
        "title": "Pendaftaran Dikirim & Menunggu Verifikasi",
        "desc": "Berkas masuk ke antrean verifikasi administrasi panitia PPDB.",
        "time": "2026-10-10T14:30:00.000Z"
      },
      {
        "id": 3,
        "previousStatus": "pending",
        "newStatus": "verified",
        "title": "Verifikasi Berkas oleh Panitia TPQ",
        "desc": "Seluruh berkas persyaratan telah diperiksa dan dinyatakan lengkap.",
        "time": "2026-10-12T10:00:00.000Z"
      }
    ]
  },
  "meta": null
}
```

---

## 8. Modul Admin / Pengelola (`/api/v1/admin`)
Seluruh endpoint di bawah ini wajib JWT dengan `role: 'admin'`.

### 8.1 `GET /api/v1/admin/dashboard`
Mengembalikan statistik ringkasan (`ADMIN_STATS`) dan 5 pendaftar terbaru (`AdminDashboard.jsx`).

**Response `200 OK`:**
```json
{
  "success": true,
  "message": "Ringkasan dashboard admin berhasil dimuat.",
  "data": {
    "stats": {
      "total": 8,
      "draft": 1,
      "pending": 1,
      "fix": 1,
      "verified": 2,
      "accepted": 2,
      "rejected": 1
    },
    "recentApplicants": [
      {
        "id": "PPD-2026-008",
        "namaSantri": "Salwa Qonita Bilqis",
        "namaWali": "Fajar Nugraha",
        "usia": 8,
        "program": "Tahfidz Juz 'Amma",
        "tanggalDaftar": "2026-10-17",
        "status": "accepted"
      }
    ]
  },
  "meta": null
}
```

### 8.2 `GET /api/v1/admin/applicants`
Daftar seluruh pendaftar dengan pencarian, filter, dan pagination (`ApplicantList.jsx`).

- **Query Params:**
  - `search` (opsional): mencari di `student_full_name`, `guardian_name`, `registration_number`
  - `status` (opsional): `all` | `draft` | `pending` | `fix` | `verified` | `accepted` | `rejected`
  - `program` (opsional): `all` | `tahsin` | `tahfidz` | `adab` atau nama program
  - `academicPeriod` (opsional): misal `2026/2027`
  - `page` (default `1`), `limit` (default `20`)

**Response `200 OK`:**
```json
{
  "success": true,
  "message": "Daftar pendaftar berhasil dimuat.",
  "data": [
    {
      "id": "PPD-2026-001",
      "namaSantri": "Ahmad Fauzi Ramadhan",
      "namaWali": "Budi Santoso",
      "usia": 7,
      "program": "Tahsin & Tilawati",
      "programCode": "tahsin",
      "tanggalDaftar": "2026-10-10",
      "status": "verified",
      "berkas": {
        "aktaKelahiran": true,
        "kartuKeluarga": true,
        "foto": true,
        "ktpWali": true,
        "domisili": false
      },
      "catatan": ""
    }
  ],
  "meta": {
    "page": 1,
    "limit": 20,
    "total": 8,
    "totalPages": 1
  }
}
```
> **Catatan Keselarasan Frontend:** Key `berkas.foto` pada respons admin dipetakan dari `doc_key = 'pasFoto'` di `applicant_documents` agar kompatibel 100% dengan `ApplicantDetail.jsx` dan `VerificationPage.jsx`.

### 8.3 `GET /api/v1/admin/applicants/:registrationNumber`
Detail lengkap 1 pendaftar beserta daftar berkas dan riwayat perubahan status (`ApplicantDetail.jsx`).

**Response `200 OK`:**
```json
{
  "success": true,
  "message": "Detail pendaftar berhasil dimuat.",
  "data": {
    "id": "PPD-2026-003",
    "namaSantri": "Muhammad Hafidz Al-Ghifari",
    "namaWali": "Rizal Maulana",
    "usia": 6,
    "program": "Tahsin & Tilawati",
    "tanggalDaftar": "2026-10-12",
    "status": "fix",
    "catatan": "Akta kelahiran belum diunggah. Harap segera melengkapi.",
    "biodata": {
      "namaPanggilan": "Hafidz",
      "nik": null,
      "jenisKelamin": "L",
      "noWa": null,
      "alamat": null
    },
    "berkas": {
      "aktaKelahiran": false,
      "foto": true,
      "ktpWali": true,
      "domisili": false
    },
    "documents": [
      {
        "docKey": "pasFoto",
        "fileName": "foto_hafidz.jpg",
        "fileSizeLabel": "469 KB",
        "isUploaded": true,
        "isVerified": true
      }
    ],
    "histories": [
      {
        "id": 6,
        "previousStatus": "pending",
        "newStatus": "fix",
        "stageTitle": "Verifikasi Berkas oleh Panitia TPQ",
        "notes": "Akta kelahiran belum diunggah. Harap segera melengkapi.",
        "changedAt": "2026-10-12T14:00:00.000Z"
      }
    ]
  },
  "meta": null
}
```

### 8.4 `PUT /api/v1/admin/applicants/:registrationNumber`
Pembaruan data biodata pendaftar oleh admin (Modul 5 PRD).

### 8.5 `GET /api/v1/admin/verifications`
Antrean verifikasi berkas (`VerificationPage.jsx`).

- **Query Param:** `tab` = `pending` (default) | `fix` | `all` (mengembalikan `pending`, `fix`, `verified`).

### 8.6 `PATCH /api/v1/admin/applicants/:registrationNumber/documents/:docKey`
Toggle status checklist verifikasi berkas spesifik oleh admin (`toggleBerkas` di `ApplicantDetail.jsx`). Mendukung `docKey` = `foto` (alias `pasFoto`), `aktaKelahiran`, `kartuKeluarga`, `ktpWali`, `domisili`.

**Request Body:**
```json
{
  "isVerified": true
}
```
**Response `200 OK`:** Mengembalikan status dokumen terbaru dan ringkasan `berkas`.

### 8.7 `PATCH /api/v1/admin/applicants/:registrationNumber/status`
Pembaruan status verifikasi berkas (`fix` atau `verified`) beserta `catatan` verifikator. Wajib menyertakan `catatan` jika `status === 'fix'`.

**Request Body:**
```json
{
  "status": "fix",
  "catatan": "Akta kelahiran belum terbaca jelas, mohon unggah ulang format PDF."
}
```
**Response `200 OK`:**
```json
{
  "success": true,
  "message": "Status berhasil diperbarui menjadi \"Perlu Perbaikan\".",
  "data": {
    "id": "PPD-2026-002",
    "status": "fix",
    "catatan": "Akta kelahiran belum terbaca jelas, mohon unggah ulang format PDF."
  },
  "meta": null
}
```

### 8.8 `PATCH /api/v1/admin/applicants/:registrationNumber/decision`
Penetapan hasil akhir seleksi penerimaan (`ResultsPage.jsx`: `accepted` atau `rejected`).

**Request Body:**
```json
{
  "decision": "accepted",
  "catatan": "Dinyatakan lulus seleksi administrasi."
}
```
**Response `200 OK`:**
```json
{
  "success": true,
  "message": "Keputusan seleksi berhasil ditetapkan: Diterima.",
  "data": {
    "id": "PPD-2026-001",
    "status": "accepted",
    "decidedAt": "2026-10-19T09:00:00.000Z"
  },
  "meta": null
}
```

### 8.9 `GET /api/v1/admin/reports`
Rekapitulasi data laporan PPDB (`ReportsPage.jsx`) dengan filter `status`, `program`, dan `academicPeriod`.

**Query Params:** `?status=all&academicPeriod=2026/2027`

**Response `200 OK`:**
```json
{
  "success": true,
  "message": "Laporan rekapitulasi PPDB berhasil dimuat.",
  "data": {
    "summary": {
      "total": 8,
      "draft": 1,
      "pending": 1,
      "fix": 1,
      "verified": 2,
      "accepted": 2,
      "rejected": 1
    },
    "rows": [
      {
        "id": "PPD-2026-001",
        "namaSantri": "Ahmad Fauzi Ramadhan",
        "namaWali": "Budi Santoso",
        "usia": 7,
        "program": "Tahsin & Tilawati",
        "tanggalDaftar": "2026-10-10",
        "status": "verified"
      }
    ]
  },
  "meta": {
    "academicPeriod": "2026/2027",
    "statusFilter": "all",
    "totalRows": 8
  }
}
```

### 8.10 Pengaturan Informasi PPDB Admin (Sesuai `UI-GUIDELINE.md` & `PRD.md` Pasal 4)
- `PUT /api/v1/admin/schedules/:id` — Memperbarui label tanggal, status, dan `is_current` pada fase jadwal PPDB.
- `PUT /api/v1/admin/settings/:key` — Memperbarui konfigurasi `tpq_profile`, `general_requirements`, atau `ppdb_config`.
