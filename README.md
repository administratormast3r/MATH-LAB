# AHA MATH LAB — Media Pembelajaran Matematika Interaktif, Manajemen Lisensi & Suite Excel VBA

**Versi Saat Ini:** `v1.4.0` (`Code.gs v1.4.0`)  
**Slogan:** *Where Math Comes Alive*  
**Server Lokal:** Port `9510` (`http://localhost:9510` & `http://127.0.0.1:9510`)  
**Email Resmi & Notifikasi Admin:** `admin@aha-mathlab.com` & `poncow@aha-mathlab.com`  
**Pembuat & Pengembang:** **Dominicus Ponco Wibowo, S.Pd** & **Antonius Seno Pratomo, S.Kom**

---

## Tentang Aplikasi AHA MATH LAB

**AHA MATH LAB** menghadirkan pengalaman belajar matematika yang interaktif berbasis Microsoft Excel VBA: pengguna memasukkan data, mencoba berbagai kemungkinan, mengamati perubahan visual secara langsung, dan menemukan sendiri konsep matematikanya. Aplikasi web ini menghubungkan beranda toko publik dengan **Clean URL** (`/beranda`, `/modul`, `/katalog`, `/harga`, `/panduan`, `/pesan`), informasi **Paket Bundling & Validator Cek Kode Promo** di halaman `/harga`, halaman terpadu **Cara Pesan & Panduan**, proses pemesanan resmi (`ORD.AHA-`) dengan **template email HTML bermerek bertabel**, **widget Chat Pengunjung ↔ `Mas AHA (admin)`** (pengunjung baru wajib isi identitas sebelum sambutan otomatis muncul), dashboard admin ringkas (sidebar & seluruh submenu **terbuka penuh sejak awal**, header atas menampilkan **Versi Aplikasi + ikon Tarik/Kirim Data**, warna status pesanan tegas di mode terang maupun gelap, **1 tombol `Aksi ▾` portal** pada tabel Produk & Lisensi serta tabel Pengguna, 1 tombol **`Konfirmasi & Terbitkan Lisensi`** di halaman Pesanan, **2 tabel terpisah `Log Lisensi` (hijau) & `Log Aktivitas` (biru)**, menu **`Harga, Promo & Bundling`**, judul Pengaturan seragam dengan sidebar, dan RBAC diperluas), proteksi Excel VBA (`v1.4.0`) dengan **auto-terap hasil `Generate Code VBA`**, serta backend Google Sheets **10 tab** & Google Apps Script (`Code.gs v1.4.0`).

---

## Fitur Utama Rilis `v1.4.0` (`Code.gs v1.4.0`)

- **Warna Status Pesanan Mode Terang & Gelap**: Setiap kartu pesanan pada halaman **Pesanan** memiliki warna berbeda dan tegas baik di mode terang maupun mode gelap — **Dikonfirmasi** (`#062E22` emerald), **Pembayaran Valid** (`#072B33` teal), **Menunggu Konfirmasi Admin** (`#2F2107` amber), **Ditolak** (`#31101B` rose), dan **Menunggu Pembayaran** (`#17202E` slate) — dengan teks & border netral berdaya baca tinggi.
- **Side Menu Terbuka Utuh pada Tampilan Awal**: Sidebar beserta grup **Pengaturan** dan **Pengaturan Lanjutan** langsung ditampilkan terbuka penuh saat halaman dimuat sehingga tidak ada menu yang tersembunyi atau diminimize secara default.
- **`Generate Code VBA (.bas)` Otomatis Menerap ke Excel**: Menekan **`Generate Code VBA (.bas)`** di **Brankas Modul Lab** tidak hanya mengunduh file `.bas`, tetapi juga langsung menyimpan dan menerapkan kode VBA terbaru tersebut ke seluruh file Excel (`.xlsm` / `.vbs`) yang diunduh maupun dikirim lewat email saat konfirmasi pesanan.
- **Excel Mode Admin Lebih Ringkas & Dialog `InfoModeAktif`**: Saat Excel berada dalam **Mode Admin**, tombol `Mode Admin` dan `Ganti Lisensi` disembunyikan sehingga hanya tampil **`Mode User`** dan **`Kunci`**. Mengklik lencana **`MODE ADMIN (AKSES PENUH)`** menampilkan popup **`InfoModeAktif`** berisi mode aktif, hak edit, proteksi sheet, status lisensi, dan versi. Saat login lisensi, tombol **`Ganti Lisensi`** & **`Kunci`** tampil dan mengklik **`PENGGUNA LISENSI`** menampilkan informasi & status lisensi.
- **Pemisahan Jelas 2 Tabel Log (`Log Lisensi` & `Log Aktivitas`)**: Secara default halaman **Log Lisensi & Aktivitas** menampilkan **2 tabel terpisah dengan tema warna berbeda**: **Tabel 1 — Log Lisensi** (tema hijau emerald, rekap per kode lisensi dari tab `Histori_Penggunaan`) dan **Tabel 2 — Log Aktivitas** (tema biru langit, kronologis verifikasi perangkat dari tab `Log_Aktivitas`), lengkap dengan tab fokus opsional.
- **Pembaruan Terpadu `v1.4.0`**: Sinkronisasi `Code.gs v1.4.0`, penanda `setupDatabase()` Spreadsheet 10 tab, tangkapan layar SVG baru (`21-rilis-v140.svg` & pembaruan `06-database-codegs-v210.svg`), Buku Panduan PDF, `llms.txt`, Service Worker, dan `README.md`.

![Ringkasan Rilis AHA MATH LAB v1.4.0 & Code.gs v1.4.0](public/screenshots/21-rilis-v140.svg)

---

## Katalog 4 Grup Utama

- **GEO LAB → Function Lab**:
  - **Pencerminan / Refleksi Fungsi** (`AHA111` — *Tersedia*): Terhadap Sumbu X, Terhadap Sumbu Y, Terhadap Garis `x = h`, Terhadap Garis `y = k`.
  - **Rotasi Fungsi** (`AHA116` — *Tersedia*): Dengan Sudut `0°`, `90°`, `180°`, `270°`, `-90°`.
  - Modul baru yang ditambahkan admin melalui **Pengaturan → Modul & Prefix** otomatis memakai template Dashboard hijau emerald, logo resmi, 8 warna sheet, Gerbang Akses, panduan membuka blokir makro, dan nama tab sesuai prefix.
  - Sub-menu lainnya serta grup **MATRIX LAB**, **STAT LAB**, dan **QUIZ LAB** menampilkan penanda **"Dalam Proses Pengembangan"**.

---

## Database 10 Tab Google Sheets & `Code.gs v1.4.0`

Struktur Google Spreadsheet & Template Excel (`Template_Kosong_Database_AHA_MATH_LAB_v1.4.0.xlsx`) terdiri atas **10 tab** sinkron:
1. **`Lisensi`** *(16 kolom: `License_Key`, `Nama_Klien`, `Status`, `Expired_Date`, `Slot_1_ID`, `Slot_1_Info`, `Slot_2_ID`, `Slot_2_Info`, `Last_Seen`, `Allowed_Labs`, `Kode_Modul`, `Max_Slots`, `Extra_Slots_Json`, `Email_Klien`, `No_WhatsApp`, `Last_Reminder_At`)*
2. **`Pembelian`** *(30 kolom termasuk format `ORD.AHA-`, `Kode_Modul`, `Nama_Modul`, `Bukti_Bayar`, `File_Modul_Url`, `Order_Type`, `Target_License_Key`, `Extra_Slots`, `Promo_Code`, dan `Discount_Amount`)*
3. **`Log_Aktivitas`** *(5 kolom — Tabel Biru Langit: `Waktu`, `License_Key`, `Device_ID`, `Device_Name`, `Hasil`)*
4. **`Histori_Penggunaan`** *(Tab ke-10, 9 kolom — Tabel Hijau Emerald: `Waktu`, `License_Key`, `Nama_Klien`, `Kode_Modul`, `Status_Penggunaan`, `Device_ID`, `Device_Name`, `Slot_Digunakan`, `Keterangan`)*
5. **`Admin`** *(3 kolom RBAC: `Super Admin` & `Admin`)*
6. **`Pengaturan`** *(`app_version: v1.4.0`, `script_version: 1.4.0`, `orders_status_dark_palette: true`, `sidebar_expanded_default: true`, `vba_auto_apply_excel: true`, `excel_admin_mode_info_dialog: true`, `separate_license_activity_tables: true`, `branded_html_emails: true`, `clean_url_routing: true`, `merged_order_confirm_issue: true`, `module_refleksi_fungsi: true`, `users_action_menu_portal: true`, `header_version_sync_icons: true`, `chat_identity_gate_first: true`, `site_config_json` terpecah/chunked, `vba_offline_grace_days: 1`, `prefix_excel_validation: true`, `excel_admin_password`, `role_permissions`, dll.)*
7. **`Referensi_Kode_Modul`** *(9 kolom referensi modul & status pengembangan yang tersinkron dinamis dengan katalog terbaru)*
8. **`Prefix_Lisensi`** *(hierarkis khusus Admin per sub-modul: `AHA` + 3 segmen alfanumerik `A–Z / 0–9` dari Modul Utama → Modul Induk → Sub Modul)*
9. **`Metode_Pembayaran`** *(multi-metode dengan kontrol tampil/sembunyi; Bank BCA `7640 7979 11 a/n Dominiscus Ponco Wibowo` aktif default)*
10. **`Chat_Pesan`** *(12 kolom: `Message_ID`, `Thread_ID`, `Sender_Role`, `Sender_Name` [default `Mas AHA (admin)`], `Visitor_Name`, `Visitor_Email`, `Visitor_WhatsApp`, `Text`, `Created_At`, `Read_By_Admin`, `Read_By_Visitor`, dan `Thread_Status`)*

![Database 10 Tab & Code.gs v1.4.0](public/screenshots/06-database-codegs-v210.svg)

---

## Panduan Pembaruan Google Apps Script (`Code.gs v1.4.0`)

1. Login sebagai **Super Admin**, buka menu **Pengaturan Lanjutan → Database & Code.gs**.
2. Pada panel **Script Google Apps Script (`Code.gs`)**, klik **Salin Code.gs** atau **Unduh Code.gs** (`v1.4.0`).
3. Buka Google Sheets database Anda → **Extensions > Apps Script**, tempel seluruh isi `Code.gs v1.4.0`, lalu simpan.
4. Jalankan fungsi **`setupDatabase`** agar seluruh **10 tab**, kunci pengaturan `app_version: v1.4.0` / `script_version: 1.4.0`, penanda fitur `v1.4.0`, serta izin **MailApp** tersinkronisasi (langsung ter-commit via `SpreadsheetApp.flush()`); jalankan juga **`installExpiryReminderTrigger`** (opsional) untuk mengaktifkan pengingat otomatis H-14 harian.
5. Klik **Deploy > Manage deployments > Edit > New version > Deploy** (*Execute as: Me*, *Who has access: Anyone*) agar seluruh endpoint dan template email HTML `Code.gs v1.4.0` aktif penuh.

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
