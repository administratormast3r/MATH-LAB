# AHA MATH LAB — Media Pembelajaran Matematika Interaktif, Manajemen Lisensi & Suite Excel VBA

**Versi Saat Ini:** `v1.8.0` (`Code.gs v1.8.0`)  
**Slogan:** *Where Math Comes Alive*  
**Server Lokal:** Port `9510` (`http://localhost:9510` & `http://127.0.0.1:9510`)  
**Email Resmi & Notifikasi Admin:** `admin@aha-mathlab.com` & `poncow@aha-mathlab.com`  
**Pembuat & Pengembang:** **Dominicus Ponco Wibowo, S.Pd** & **Antonius Seno Pratomo, S.Kom**

---

## Tentang Aplikasi AHA MATH LAB

**AHA MATH LAB** menghadirkan pengalaman belajar matematika yang interaktif berbasis Microsoft Excel VBA: pengguna memasukkan data, mencoba berbagai kemungkinan, mengamati perubahan visual secara langsung, dan menemukan sendiri konsep matematikanya. Aplikasi web ini menghubungkan beranda toko publik dengan **Clean URL** (`/beranda`, `/modul`, `/katalog`, `/harga`, `/panduan`, `/pesan`, `/unduh`), **Portal Pembeli Unduh Ulang Modul** (fokus verifikasi ganda **Kode Lisensi + Email pembeli** tanpa tab cari berdasarkan pesanan, menyembunyikan seluruh file sampai lolos verifikasi, menampilkan **Link Unduh dari Server Resmi** beserta **Cadangan Google Drive**, **unduh otomatis `.xlsm`**, dilindungi **pembatasan percobaan gagal** & **log audit email bertopeng**), informasi **Paket Bundling & Validator Cek Kode Promo** di halaman `/harga`, halaman terpadu **Cara Pesan & Panduan**, proses pemesanan resmi (`ORD.AHA-`) dengan **template email HTML bermerek bertabel** dan **popup peringatan otomatis bila email konfirmasi beserta file/link gagal terkirim**, **widget Chat Pengunjung ↔ `Mas AHA (admin)`**, dashboard admin ringkas (menu mandiri **Pengaturan → Portal Unduh Ulang** beserta tabel **Riwayat Unduh Ulang Terbaru**, sidebar desktop ringkas berikon saat diminimize, format tanggal **`dd MMMM YYYY`** & waktu **`HH:mm:ss`**, nomor WA kompatibel **`08...`/`62...`/`wa.me`**, Panel **Kesehatan Sistem & Sinkronisasi Versi Code.gs**, tombol **Backup Sekarang** manual ke Google Drive, 1 tombol `Aksi ▾` portal, 1 tombol **`Konfirmasi & Terbitkan Lisensi`** anti-duplikat, **2 tabel terpisah `Log Lisensi` (hijau) & `Log Aktivitas` (biru)**, pengiriman **Google Drive Admin & Server Resmi** dengan penyimpanan permanen di luar `public_html`), proteksi Excel VBA (`v1.8.0`) dengan **sheet `Panduan_Unblock`**, **kolom password admin bertopeng (`****`) + tombol Lihat/Tutup**, **aktivasi lisensi manual oleh pembeli**, dan **tombol `Ganti Lisensi` aktif**, serta backend Google Sheets **10 tab** & Google Apps Script (`Code.gs v1.8.0`).

---

## Fitur Utama Rilis `v1.8.0` (`Code.gs v1.8.0`)

- **Popup Peringatan Gagal Kirim Email Konfirmasi Pembayaran**: Jika pengiriman email konfirmasi pembayaran yang menyertakan lampiran file dan link unduhan gagal, sistem langsung memunculkan popup peringatan dengan info pesanan/lisensi, peringatan anti-duplikat (bila lisensi sudah aktif), detail galat, link file modul, serta tombol **Salin Pesan Manual**, **Kirim via WA**, dan **Kirim Ulang Email**.
- **Portal Unduh Ulang Fokus Lisensi & Email (Tanpa Cari Order)**: Tab **Cek Status Pesanan** dihapus dari tampilan **Unduh Ulang Modul** (`/unduh`) sehingga pembeli langsung fokus memverifikasi **Kode Lisensi + Email**.
- **Link Unduh dari Server Resmi & Penyimpanan Multi-Sumber**: Perbaikan penyimpanan ganda pada `confirmOrderByAdmin` dan `Code.gs v1.8.0` agar tautan **Server Resmi** dan **Cadangan Google Drive** sama-sama tersimpan utuh (tidak saling menimpa), sekaligus otomatis menggabungkan link dari tab `Prefix_Lisensi` kolom E dan mendukung URL query seperti `dl.php?file=*.xlsm`.
- **Sinkronisasi Google Sheets 10 Tab & Generator Excel VBA `v1.8.0`**: `setupDatabase()` menambahkan 4 flag baru (`confirm_email_failure_popup`, `portal_server_resmi_links`, `portal_no_order_search`, `multi_source_file_urls_saved`), Template database `Template_Kosong_Database_AHA_MATH_LAB_v1.8.0.xlsx` diperbarui, dan generator `.xlsm`/`.vbs` otomatis memakai `APP_VERSION = "v1.8.0"` baik untuk file yang diunduh maupun yang dikirim lewat email.
- **Perbaikan Operasional Terpadu**: Hapus pesanan otomatis menghapus lisensi & log lisensinya, normalisasi nomor WhatsApp (`08...` / `62...`) agar kompatibel penuh dengan `wa.me` & pengingat, format tanggal/waktu seragam **`dd MMMM YYYY`** & **`HH:mm:ss`**, serta sidebar desktop yang tetap menampilkan deretan ikon yang dapat diklik saat diminimize.
- **Fondasi `v1.7.0` Tetap Utuh**: Pencatatan log unduh ulang bertopeng email (`PORTAL-UNDUH`), rate limit anti-brute force (default 5x / 15 menit), menu mandiri **Pengaturan → Portal Unduh Ulang**, tombol **Backup Sekarang** manual, dan **Panel Kesehatan Sistem**.

![Ringkasan Rilis AHA MATH LAB v1.8.0 & Code.gs v1.8.0](public/screenshots/25-rilis-v180.svg)

---

## Katalog 4 Grup Utama

- **GEO LAB → Function Lab**:
  - **Pencerminan / Refleksi Fungsi** (`AHA111` — *Tersedia*): Terhadap Sumbu X, Terhadap Sumbu Y, Terhadap Garis `x = h`, Terhadap Garis `y = k`.
  - **Rotasi Fungsi** (`AHA116` — *Tersedia*): Dengan Sudut `0°`, `90°`, `180°`, `270°`, `-90°`.
  - Modul baru yang ditambahkan admin melalui **Pengaturan → Modul & Prefix** otomatis memakai template Dashboard hijau emerald, logo resmi, 8 warna sheet, Gerbang Akses manual, panduan membuka blokir makro, dan nama tab sesuai prefix.
  - Sub-menu lainnya serta grup **MATRIX LAB**, **STAT LAB**, dan **QUIZ LAB** menampilkan penanda **"Dalam Proses Pengembangan"**.

---

## Database 10 Tab Google Sheets & `Code.gs v1.8.0`

Struktur Google Spreadsheet & Template Excel (`Template_Kosong_Database_AHA_MATH_LAB_v1.8.0.xlsx`) terdiri atas **10 tab** sinkron:
1. **`Lisensi`** *(16 kolom: `License_Key`, `Nama_Klien`, `Status`, `Expired_Date`, `Slot_1_ID`, `Slot_1_Info`, `Slot_2_ID`, `Slot_2_Info`, `Last_Seen`, `Allowed_Labs`, `Kode_Modul`, `Max_Slots`, `Extra_Slots_Json`, `Email_Klien`, `No_WhatsApp`, `Last_Reminder_At`)*
2. **`Pembelian`** *(30 kolom termasuk format `ORD.AHA-`, `Kode_Modul`, `Nama_Modul`, `Bukti_Bayar`, `File_Modul_Url` [menyimpan multi-baris Drive + Server Resmi], `Order_Type`, `Target_License_Key`, `Extra_Slots` [kompatibilitas riwayat lama], `Promo_Code`, dan `Discount_Amount`)*
3. **`Log_Aktivitas`** *(5 kolom — Tabel Biru Langit: `Waktu`, `License_Key`, `Device_ID`, `Device_Name`, `Hasil`; juga menyimpan log unduh ulang portal dengan `Device_ID = PORTAL-UNDUH` dan email bertopeng)*
4. **`Histori_Penggunaan`** *(Tab ke-10, 9 kolom — Tabel Hijau Emerald: `Waktu`, `License_Key`, `Nama_Klien`, `Kode_Modul`, `Status_Penggunaan`, `Device_ID`, `Device_Name`, `Slot_Digunakan`, `Keterangan`)*
5. **`Admin`** *(3 kolom RBAC: `Super Admin` & `Admin`)*
6. **`Pengaturan`** *(`app_version: v1.8.0`, `script_version: 1.8.0`, `confirm_email_failure_popup: true`, `portal_server_resmi_links: true`, `portal_no_order_search: true`, `multi_source_file_urls_saved: true`, `portal_auto_download_after_verify: true`, `portal_admin_settings_menu: true`, `portal_redownload_logging: true`, `portal_rate_limit_enabled: true`, `portal_max_failed_attempts: 5`, `portal_lockout_minutes: 15`, `buyer_redownload_portal: true`, `manual_sheets_backup_button: true`, `system_health_panel: true`, `codegs_version_sync_check: true`, `persistent_modul_storage: true`, `excel_unblock_guide_sheet: true`, `excel_admin_pwd_masked: true`, `last_backup_at`, `last_backup_name`, `last_backup_url`, `last_backup_by`, `manual_excel_license_entry: true`, `ganti_lisensi_unprotect_fix: true`, `dedupe_confirm_license: true`, `neutral_server_branding: true`, `add_slot_removed: true`, `site_config_json` terpecah/chunked, `vba_offline_grace_days: 1`, `prefix_excel_validation: true`, `excel_admin_password`, `role_permissions`, dll.)*
7. **`Referensi_Kode_Modul`** *(9 kolom referensi modul & status pengembangan yang tersinkron dinamis dengan katalog terbaru)*
8. **`Prefix_Lisensi`** *(hierarkis khusus Admin per sub-modul: `AHA` + 3 segmen alfanumerik `A–Z / 0–9` dari Modul Utama → Modul Induk → Sub Modul; kolom E untuk tautan Server Resmi / Drive otomatis digabung saat unduh ulang)*
9. **`Metode_Pembayaran`** *(multi-metode dengan kontrol tampil/sembunyi; Bank BCA `7640 7979 11 a/n Dominiscus Ponco Wibowo` aktif default)*
10. **`Chat_Pesan`** *(12 kolom: `Message_ID`, `Thread_ID`, `Sender_Role`, `Sender_Name` [default `Mas AHA (admin)`], `Visitor_Name`, `Visitor_Email`, `Visitor_WhatsApp`, `Text`, `Created_At`, `Read_By_Admin`, `Read_By_Visitor`, dan `Thread_Status`)*

![Database 10 Tab & Code.gs v1.8.0](public/screenshots/06-database-codegs-v210.svg)

---

## Panduan Pembaruan Google Apps Script (`Code.gs v1.8.0`)

1. Login sebagai **Super Admin**, buka menu **Pengaturan Lanjutan → Database & Code.gs**.
2. Pada panel **Script Google Apps Script (`Code.gs`)**, klik **Salin Code.gs** atau **Unduh Code.gs** (`v1.8.0`).
3. Buka Google Sheets database Anda → **Extensions > Apps Script**, tempel seluruh isi `Code.gs v1.8.0`, lalu simpan.
4. Jalankan fungsi **`setupDatabase`** agar seluruh **10 tab**, kunci pengaturan `app_version: v1.8.0` / `script_version: 1.8.0`, 4 flag baru `v1.8.0`, 6 flag keamanan portal unduh ulang, serta izin **MailApp** dan **DriveApp** tersinkronisasi (langsung ter-commit via `SpreadsheetApp.flush()`); jalankan juga **`installExpiryReminderTrigger`** (opsional) untuk mengaktifkan pengingat otomatis H-14 harian.
5. Klik **Deploy > Manage deployments > Edit > New version > Deploy** (*Execute as: Me*, *Who has access: Anyone*) agar penyimpanan multi-sumber link (Server Resmi + Google Drive), merge otomatis link `Prefix_Lisensi` kolom E, hapus pesanan berantai (beserta lisensi & log), normalisasi WhatsApp `wa.me`, endpoint **`get_redownload_logs`**, pembatasan percobaan gagal (`CacheService`), dan template email HTML berformat `dd MMMM YYYY` / `HH:mm:ss` di `Code.gs v1.8.0` aktif penuh.

---

## Tangkapan Layar Utama Aplikasi

- ![Checkout ORD.AHA- & Bukti Bayar](public/screenshots/01-katalog-checkout-ord-aha.svg)
- ![Tambah Lisensi & Unduh Excel VBA](public/screenshots/02-produk-lisensi-excel-vba.svg)
- ![Manajemen Pesanan](public/screenshots/03-manajemen-pesanan-dua-tahap.svg)
- ![Pengaturan Modul & Prefix](public/screenshots/04-pengaturan-modul-sub-sub.svg)
- ![Dashboard Excel Hijau Emerald](public/screenshots/07-excel-dashboard-gerbang-v26.svg)
- ![Template Otomatis & Gerbang HTML5 Modern](public/screenshots/14-custom-template-modern-gate-v210.svg)
- ![Chat Mas AHA (admin), Promo/Bundel & RBAC](public/screenshots/16-chat-promo-rbac-v212.svg)
- ![Panduan Publik, Validasi Prefix 1 Hari & Log Lisensi](public/screenshots/17-panduan-prefix-1hari-histori-v213.svg)
- ![Tombol Aksi Portal, Log Gabungan & Harga, Promo & Bundling v1.2.0](public/screenshots/19-aksi-log-gabung-harga-promo-v120.svg)
- ![Ringkasan Rilis AHA MATH LAB v1.3.0 & Code.gs v1.3.0](public/screenshots/20-rilis-v130.svg)
- ![Ringkasan Rilis AHA MATH LAB v1.4.0 & Code.gs v1.4.0](public/screenshots/21-rilis-v140.svg)
- ![Ringkasan Rilis AHA MATH LAB v1.5.0 & Code.gs v1.5.0](public/screenshots/22-rilis-v150.svg)
- ![Ringkasan Rilis AHA MATH LAB v1.6.0 & Code.gs v1.6.0](public/screenshots/23-rilis-v160.svg)
- ![Ringkasan Rilis AHA MATH LAB v1.7.0 & Code.gs v1.7.0](public/screenshots/24-rilis-v170.svg)
- ![Ringkasan Rilis AHA MATH LAB v1.8.0 & Code.gs v1.8.0](public/screenshots/25-rilis-v180.svg)

---

## Menjalankan Server Lokal Port `9510`

```bash
npm install
npm run dev:local     # Mode pengembangan port 9510
# atau untuk produksi mandiri:
npm run build
npm run start:local   # Menjalankan dist/ di port 9510
```

> **Akun Login Aplikasi Web (Bawaan):** `superadmin` / `super123` (Super Admin) · `admin` / `admin123` (Admin)  
> **Password Mode Admin di Excel VBA:** Default `admin123456` dan diatur melalui menu **Pengaturan → Umum & Brand** menggunakan tombol **Simpan Password** khusus (juga mendukung verifikasi online via Google Sheets).
