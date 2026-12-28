# Rencana Migrasi Database Google Sheets → PostgreSQL (SQL)

Dokumen ini adalah blueprint persiapan migrasi jangka panjang **AHA MATH LAB** dari backend **Google Sheets 10 Tab + Google Apps Script (`Code.gs v1.4.0`)** ke database relasional **PostgreSQL** (misalnya Cloud SQL / Supabase / Neon) menggunakan ORM bertipe (**Drizzle ORM** atau **Prisma**) tanpa mengganggu operasional saat ini.

> **Status:** Perencanaan Arsitektur (*belum diaktifkan — Google Sheets 10 tab tetap menjadi database aktif*).

---

## 1. Alasan Migrasi di Masa Depan
- **Kecepatan & Konkurensi:** Menghilangkan batas latensi Apps Script (1–3 detik/request) dan risiko benturan tulis saat banyak admin/pembeli aktif bersamaan.
- **Kueri & Audit Efisien:** Pencarian lisensi, filter pesanan per status/tanggal, agregasi pendapatan, dan pemisahan Log Lisensi vs Log Aktivitas berjalan dalam milidetik dengan indeks SQL.
- **Keamanan Kredensial & Sesi:** Password admin disimpan dengan `bcrypt`/`argon2` (bukan teks biasa di tab spreadsheet), akses API memakai session cookie `HttpOnly` / JWT server-side, dan tidak ada batas 5MB `localStorage` atau 50.000 karakter sel Google Sheets.
- **Penyimpanan Kode VBA Lintas Perangkat:** Hasil **Generate Code VBA** dapat disimpan penuh di tabel `vba_templates` (tipe `TEXT`) sehingga langsung tersinkron ke semua perangkat admin.

---

## 2. Pemetaan 10 Tab Google Sheets → Tabel PostgreSQL

| Tab Google Sheets | Tabel SQL | Primary Key | Indeks Utama & Catatan |
|---|---|---|---|
| `Lisensi` (16 kol) | `licenses` | `license_key VARCHAR(64)` | `INDEX(status, expired_date)`, `INDEX(kode_modul)`; kolom `extra_slots_json` → `JSONB` atau tabel anak `license_devices` |
| `Pembelian` (30 kol) | `orders` | `order_id VARCHAR(64)` | `INDEX(status, waktu_dibuat DESC)`, `INDEX(email_pembeli)`, `FK(target_license_key)` |
| `Log_Aktivitas` (5 kol) | `activity_logs` | `id BIGSERIAL` | `INDEX(license_key, waktu DESC)`, `INDEX(hasil)` — retensi otomatis > 180 hari |
| `Histori_Penggunaan` (9 kol) | `license_usage_history` | `id BIGSERIAL` | `INDEX(license_key, waktu DESC)` — mendukung hapus per baris & per lisensi cepat |
| `Admin` (3 kol) | `admin_users` | `username VARCHAR(64)` | `password_hash TEXT` (`argon2`/`bcrypt`), `role VARCHAR(32)` + `permissions JSONB` |
| `Pengaturan` | `app_settings` | `setting_key VARCHAR(128)` | `setting_value JSONB`, `updated_at TIMESTAMPTZ` (tanpa perlu chunking 50k karakter) |
| `Referensi_Kode_Modul` (9 kol) | `catalog_modules` | `module_code VARCHAR(32)` | `group_id`, `category_id`, `parent_code`, `status`, `sort_order` |
| `Prefix_Lisensi` | `license_prefixes` | `prefix_key VARCHAR(128)` | `UNIQUE(module_code, sub_topic_key)` — akses khusus server/admin |
| `Metode_Pembayaran` | `payment_methods` | `id VARCHAR(64)` | `is_active BOOLEAN`, `sort_order`, `account_number` |
| `Chat_Pesan` (12 kol) | `chat_messages` | `message_id VARCHAR(64)` | `INDEX(thread_id, created_at)`, `INDEX(read_by_admin)` |
| *(Baru — Pengganti IDB)* | `vba_templates` | `module_id VARCHAR(128)` | `vba_code TEXT`, `xlsm_vba_code TEXT`, `sub_tabs_spec TEXT`, `app_version`, `updated_by`, `updated_at` |

---

## 3. Tahapan Eksekusi Aman (Zero Downtime)
1. **Tahap 1 — Provisioning & Skema:** Siapkan instance PostgreSQL + skema Drizzle/Prisma + endpoint Express `/api/v2/*` dengan autentikasi `HttpOnly` cookie & rate limiting.
2. **Tahap 2 — Dual-Read / Impor Sekali Jalan:** Bangun skrip ekspor dari Google Sheets (`Backup_Database_AHA_MATH_LAB_v1.4.0_*.xlsx` / JSON) → impor ke PostgreSQL sambil membandingkan jumlah baris di semua 10 tabel.
3. **Tahap 3 — Dual-Write & Uji Paralel:** Selama 1–2 minggu, setiap mutasi (pesanan baru, konfirmasi, aktivasi lisensi, chat) menulis ke PostgreSQL utama sekaligus mencadangkan ke Google Sheets.
4. **Tahap 4 — Cutover & Arsip:** Alihkan endpoint Excel VBA (`AHA_GAS_URL` → endpoint HTTPS server SQL yang tetap mempertahankan format respons JSON kompatibel) agar file `.xlsm` lama tetap berjalan tanpa wajib diunduh ulang.
5. **Tahap 5 — Decommission Aman:** Nonaktifkan penulisan aktif ke Google Sheets dan pertahankan Sheets sebagai arsip/laporan ekspor terjadwal.

---

## 4. Checklist Keamanan Sebelum Cutover
- Hashing password seluruh akun (`argon2id` / `bcrypt` cost ≥ 10), paksa rotasi password default (`super123`, `admin123`, `admin123456`).
- Simpan seluruh secret (`DATABASE_URL`, SMTP/Resend key, signing secret) hanya di environment server (`.env`), tidak pernah di bundle klien.
- Aktifkan validasi input (`zod`), parameterized queries (Drizzle/Prisma), proteksi CSRF, dan pembatasan ukuran upload bukti bayar di object storage (bukan base64 di kolom teks DB).
- Pindahkan verifikasi lisensi & admin Excel VBA ke HTTPS API dengan audit log serta rate limit per IP/perangkat.
