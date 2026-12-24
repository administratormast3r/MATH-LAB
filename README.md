# AHA MATH LAB — Media Pembelajaran Matematika Interaktif, Manajemen Lisensi & Suite Excel VBA

**Versi Terbaru:** `v2.10.0`  
**Slogan:** *Where Math Comes Alive*  
**Server Lokal:** Port `9510` (`http://localhost:9510` & `http://127.0.0.1:9510`)  
**Email Resmi & Notifikasi Admin:** `admin@aha-mathlab.com` & `poncow@aha-mathlab.com`  
**Pembuat & Pengembang:** **Dominicus Ponco Wibowo, S.Pd** & **Antonius Seno Pratomo, S.Kom**

---

## Tentang Aplikasi AHA MATH LAB

**AHA MATH LAB** menghadirkan pengalaman belajar matematika yang interaktif berbasis Microsoft Excel VBA: pengguna memasukkan data, mencoba berbagai kemungkinan, mengamati perubahan visual secara langsung, dan menemukan sendiri konsep matematikanya. Aplikasi web progresif (PWA) ini menghubungkan beranda toko publik (dilengkapi penghitung pengunjung real yang tersimpan di Google Sheets, halaman Kontak ringkas tanpa alamat kantor, harga per modul induk, dan **widget Chat Pengunjung ↔ Admin yang dapat ditutup + tombol Chat Admin di footer**), proses pemesanan resmi (`ORD.AHA-`), dashboard admin ringkas (**menu Pengaturan 3 item**, **ikon status Google Sheets di header**, tanpa menu **Test API**), manajemen lisensi tahunan (prefix alfanumerik `AHA` + 3 segmen, maks. 2 perangkat), **Template Otomatis & Upload Excel Kustom Lossless OOXML**, generator & unduhan langsung file Excel VBA (`.xlsm` bebas error ActiveX dengan **Popup Gerbang Akses HTML5 2-tab berlogo resmi AHA MathLab** serta modul VBA terpecah `< 64 KB`), serta backend Google Sheets **9 tab** & Google Apps Script (`Code.gs v2.10.0`).

### Katalog 4 Grup Utama (Seluruh Modul Induk Menggunakan Generator Terbaru)
- **GEO LAB → Function Lab**:
  - **Transformasi Fungsi** (`AHA111` — *Tersedia*): Terhadap Sumbu X, Terhadap Sumbu Y, Terhadap Garis `x = h`, Terhadap Garis `y = k`.
  - **Rotasi Fungsi** (`AHA116` — *Tersedia*): Dengan Sudut `0°`, `90°`, `180°`, `270°`, `-90°`.
  - Modul baru yang ditambahkan admin melalui **Pengaturan → Modul & Sub-Sub** otomatis memakai template Dashboard hijau emerald, logo resmi, 8 warna sheet, Gerbang Akses, panduan membuka blokir makro, dan UserForm interaktif yang sama.
  - Sub-menu lainnya serta grup **MATRIX LAB**, **STAT LAB**, dan **QUIZ LAB** menampilkan penanda **"Dalam Proses Pengembangan"**.

---

## Pembaruan Utama `v2.10.0` & Tangkapan Layar

### 0A. Template Modul Otomatis, Upload Excel Kustom Lossless OOXML, Popup Gerbang HTML5 Modern & Modul VBA `< 64 KB`
- **Template Modul Otomatis (`.xlsx`)**: Di menu **Modul LAB → Upload Excel Anda & Terapkan VBA**, setiap modul induk dari **Pengaturan → Modul & Prefix** otomatis memiliki tombol **`Download Template (.xlsx)`** berisi tab `Dashboard` + sheet untuk setiap sub-modul beserta sheet tersembunyi `AHA_TEMPLATE_META`.
- **Upload Excel Kustom Lossless OOXML & Tombol `Hapus (Kembali Default)`**: Mengunggah kembali file Excel interaktif pengguna ke `.xlsm` menjaga 100% rumus, nilai sel, border, warna, tabel, shape, dan grafik tetap utuh. Baris `1–21` digeser sekali (`AHA_HDR_SHIFTED`) untuk banner hero & pita biru, sedangkan isi sheet pengguna mulai baris `22+` hanya diberi bingkai `BorderAround` tanpa kotak putih penutup. Tombol **`Hapus (Kembali Default)`** tersedia di Katalog 4 LAB dan daftar template aktif untuk langsung kembali ke Excel bawaan.
- **Bebas Error ActiveX TypeInfo di `.xlsm` & Popup Gerbang Akses HTML5 Modern**: Komponen biner MSForms UserForm dihapus dari unduhan langsung `.xlsm` (menghilangkan permanen peringatan *"The ActiveX Designer's Type Information does not match what was saved"*), sementara **Generator Excel VBA (`.vbs`)** tetap menyediakan UserForm native. File `.xlsm` menampilkan **Popup Gerbang Akses HTML5 2-tab** (`mshta.exe`) lengkap dengan **logo resmi gelas kimia AHA MathLab**, tombol *Tempel* / *Bersihkan*, *Lihat Password*, validasi inline, serta **tanpa teks petunjuk password default** pada tab Login Admin.
- **Pemisahan Modul VBA `< 64 KB` & Penghapusan Menu `Test API`**: Kode VBA dipecah menjadi **`Mod_AHA_Sheet`** (`~56 KB`) dan **`Mod_AHA_Gate`** (`~30 KB`) dengan penempatan deklarasi `Private mAW...` di atas prosedur di bawah `Option Explicit` serta perbaikan `Tab.Color` agar kompilasi `Workbook_Open` bebas error. Menu **Test API** juga dihapus agar dashboard admin ringkas dan fokus.

![Template Otomatis, Upload Excel Kustom Lossless, Gerbang HTML5 Modern & VBA <64KB](public/screenshots/14-custom-template-modern-gate-v210.svg)

---

### 0B. Menu Pengaturan Ringkas (3 Item), Ikon Status Header, Hapus Alamat Kantor, Prefix Alfanumerik `AHA` & Sinkron Penuh Sheets
- **Menu `Pengaturan` Diringkas Menjadi 3 Item**: Dari 9 item sidebar sebelumnya menjadi **Tampilan & Toko** (tab horizontal: *Umum & Brand*, *Logo & Gambar*, *Tampilan & Harga*, *Cara Pesan & Bayar*, *Halaman Info*, *Dashboard Admin*), **Modul & Prefix** (tab horizontal: *Modul & Sub-Sub*, *Prefix Lisensi*), dan **Database**.
- **Indikator `Google Sheets Aktif` Ikon-Only di Header**: Dipindah dari banner besar di footer sidebar ke bar atas (desktop & mobile) sebagai tombol ikon ringkas (`h-9 w-9`) lengkap dengan tooltip status dan akses cepat.
- **Alamat Kantor / Instansi Dihapus**: Halaman Kontak & editor Kontak kini ringkas berfokus pada telepon, WhatsApp, email resmi, jam operasional, dan item kontak tambahan dinamis.
- **Prefix Kode Lisensi Alfanumerik `AHA` + 3 Segmen**: Format pasti `AHA<ModulUtama><ModulInduk><SubModul>-XXXX-XXXX` mendukung huruf `A–Z` & angka `0–9` (contoh: `AHA111-XXXX-XXXX` atau `AHAGTX-XXXX-XXXX`) dan tersinkron otomatis ke seluruh fitur.
- **Penyimpanan Penuh di Google Sheets**: Seluruh pengaturan situs (`site_config_json` terpecah/chunked + sinkron otomatis ke `Metode_Pembayaran`, `Prefix_Lisensi`, dan `Referensi_Kode_Modul`) serta statistik pengunjung (`get_visitor_stats` & `record_visit`) tersimpan langsung di Google Sheets.
- **Chat Admin Lebih Nyaman**: Widget mengambang dilengkapi tombol tutup (`×`) dan tombol **Chat Admin** tersedia di dalam footer (jarak footer kembali normal) sehingga tautan **Masuk Admin** tidak pernah tertutup.

![Pengaturan Ringkas 3 Item, Ikon Status Header, Prefix Alfanumerik AHA & Kontak Tanpa Alamat](public/screenshots/13-compact-settings-topbar-v29.svg)

---

### 1. UserForm Interaktif 2-Tab Tertanam di `.xlsm` & Panduan Membuka Blokir Makro
- **Pop-up Download Excel (`.xlsm`) Identik dengan `Generator Excel VBA`**: MSForms `frmGerbangAkses` kini disematkan langsung ke dalam `xl/vbaProject.bin` dengan judul jendela **`AHA MATH LAB - Gerbang Akses Interaktif`** (bukan `UserForm1`), header hijau emerald, 2 tab (**Aktivasi Lisensi** & **Login Admin**), tombol tampilkan password, status inline, dan tombol **Zoom `100% ↔ 125%`**.
- **Panduan Membuka Blokir Makro di Seluruh File Excel Unduhan**: Ditampilkan baik pada sel statis sebelum makro diaktifkan maupun pada kartu visual VBA (`CARD_UNBLOCK_WARN`) dengan **4 langkah jelas** (*Tutup Excel → Klik Kanan & Properties → Centang Unblock → Buka Ulang & Enable Content*) beserta tips **Trusted Locations**.

![UserForm Interaktif Tertanam di .xlsm & Panduan Membuka Blokir Makro](public/screenshots/11-xlsm-userform-unblock-guide-v28.svg)

---

### 2. Prefix Hierarkis (Minimize per Modul Utama), Harga Per Modul, Kontak & Chat Pengunjung
- **Tombol Simpan Khusus Password Admin Excel**: Di tab **Pengaturan → Umum & Brand**, tersedia tombol **`Simpan Password`** mandiri untuk `excelAdminPassword` (default `admin123456`). Duplikasi pengaturan password di menu **Prefix** telah dihapus (kini bernama **Prefix Lisensi**).
- **Prefix Kode Lisensi Hierarkis 1 Kesatuan & Minimize**: Pengaturan prefix disusun berjenjang **Modul Utama → Modul Induk → Sub Modul** (`GROUP-MOD-SUB-XXXX`) dengan tombol **Minimize/Perbesar per Modul Utama**, **Minimize Semua / Buka Semua**, serta sinkronisasi otomatis ke halaman **Modul & Sub-Sub**.
- **Harga Per Modul Induk**: Di **Pengaturan → Tampilan & Harga**, admin dapat mengatur `pricePerYear` untuk setiap modul induk yang dijual dan langsung tampil di bagian harga beranda toko.
- **Halaman Kontak Terstruktur**: Mendukung nomor telepon (`tel:`), WhatsApp (`wa.me`), email resmi (`mailto:`), jam operasional, alamat, serta item kontak tambahan dinamis.
- **Chat Pengunjung ↔ Admin AHA-MathLab**: Widget chat mengambang di beranda publik yang terhubung langsung ke inbox admin **Chat Pengunjung** di dashboard lengkap dengan badge pesan belum dibaca, balas cepat, tandai selesai/buka kembali, dan sinkronisasi Google Sheets tab ke-9 **`Chat_Pesan`**.

![Prefix Hierarkis, Harga Per Modul, Kontak Terstruktur, Chat Pengunjung & 9 Tab DB](public/screenshots/12-prefix-hierarchy-pricing-chat-v28.svg)

---

### 3. UserForm Interaktif 2-Tab & Tombol `Excel Mode Admin (.xlsm)`
- **`Excel Mode Admin (.xlsm)`** di setiap modul induk: Membuat file `.xlsm` yang langsung terbuka dalam Mode Edit Admin penuh **tanpa memasukkan password**, dengan seluruh kode VBA tetap aktif.
- Auto-unblock Mark-of-the-Web (`Zone.Identifier`) otomatis di dalam **`Generator Excel VBA`** tanpa perlu tombol `.bat` terpisah.

![UserForm Interaktif 2-Tab & Tombol Excel Mode Admin (.xlsm)](public/screenshots/09-interactive-userform-admin-mode-v27.svg)

---

### 4. Siklus Lisensi Tahunan & Penghitung Pengunjung Real
- Seluruh opsi masa berlaku di bawah 1 tahun (`30/90/180 hari`) dihapus — lisensi sepenuhnya **tahunan (`1, 2, 3 Tahun`, atau `Selamanya`)**.
- Beranda toko menampilkan statistik **Pengunjung Website** real (**Total**, **Hari Ini**, **Unik**).

![Siklus Lisensi Tahunan, Password Admin & Pengunjung Web](public/screenshots/10-annual-cycle-codegs-v27.svg)

---

### 5. Dashboard Excel Hijau Emerald, 8 Warna Sheet & UserForm Anti-Terpotong
- **Dashboard Tema Hijau Emerald**, logo resmi **AHA MathLab** offline, **8 variasi warna tab & tema Sub Judul**, gambar kartu sesuai topik, indikator mode **`PENGGUNA LISENSI`** / **`MODE ADMIN`**, dan bar informasi live.

![Dashboard Excel Hijau Emerald, 8 Warna Sheet & UserForm Anti-Terpotong](public/screenshots/07-excel-dashboard-gerbang-v26.svg)

---

### 6. Download Langsung `.XLSM` & Pengiriman Instan Saat Konfirmasi Pembayaran
- Tombol **`Download Excel (.xlsm)`** langsung tersedia di **Modul LAB**, **Tambah Lisensi**, **Produk & Lisensi**, dan **Manajemen Pesanan**.
- Opsi aktif default **"Langsung kirim lisensi & file Excel VBA (.xlsm) ke pembeli"** saat konfirmasi pembayaran.

![Download Langsung .XLSM & Pengiriman Instan Saat Konfirmasi Pembayaran](public/screenshots/08-download-xlsm-kirim-instan-v26.svg)

---

### 7. Checkout `ORD.AHA-`, Bukti Hasil Pemesanan PDF & Lampiran Bukti Bayar
- Nomor pesanan berformat **`ORD.AHA-<YYYYMMDD><8_HURUF_ACAK>`**, bukti pemesanan PDF & email otomatis ke pembeli, serta notifikasi + lampiran bukti bayar ke **`admin@aha-mathlab.com`** dan **`poncow@aha-mathlab.com`**.

![Checkout ORD.AHA-, Bukti Pemesanan Resmi & Upload Bukti Bayar](public/screenshots/01-katalog-checkout-ord-aha.svg)

---

### 8. Tambah/Edit Lisensi & Manajemen Pesanan Admin
- Form **Tambah/Edit Lisensi** memisahkan **Nama Klien \*** dan **Asal Sekolah / Instansi** dengan siklus tahunan fleksibel (**1–5 Tahun**, **Selamanya**, dan stepper **1–20 Tahun**).

![Tambah Lisensi Klien Instansi, Siklus Tahun & Unduh Excel VBA](public/screenshots/02-produk-lisensi-excel-vba.svg)

![Manajemen Pesanan Konfirmasi & Terbitkan Lisensi Excel VBA](public/screenshots/03-manajemen-pesanan-dua-tahap.svg)

---

### 9. Side Menu `Pengaturan` Ringkas (3 Item) & Editor `Modul & Sub-Sub`
- Seluruh tab konfigurasi toko (**Umum & Brand**, **Logo & Gambar**, **Tampilan & Harga**, **Cara Pesan & Bayar**, **Halaman Info**, **Dashboard Admin**, **Modul & Sub-Sub**, **Prefix Lisensi**, dan **Database**) kini diringkas rapi menjadi **3 item** di dalam grup menu **`Pengaturan`** pada sidebar desktop & drawer mobile (**Tampilan & Toko**, **Modul & Prefix**, **Database**), lengkap dengan tab horizontal di masing-masing halaman.

![Side Menu Pengaturan & Editor Modul Sub-Sub](public/screenshots/04-pengaturan-modul-sub-sub.svg)

---

### 10. Database 9 Tab Google Sheets & `Code.gs v2.10.0`
Struktur Google Spreadsheet & Template Excel (`Template_Kosong_Database_AHA_MATH_LAB_v2.10.xlsx`) terdiri atas **9 tab** sinkron:
1. **`Lisensi`** *(11 kolom: `License_Key`, `Nama_Klien`, `Status`, `Expired_Date`, `Slot_1_ID`, `Slot_1_Info`, `Slot_2_ID`, `Slot_2_Info`, `Last_Seen`, `Allowed_Labs`, `Kode_Modul`)*
2. **`Pembelian`** *(25 kolom termasuk format `ORD.AHA-`, `Kode_Modul`, `Nama_Modul`, `Bukti_Bayar`, dan `File_Modul_Url`)*
3. **`Log_Aktivitas`** *(5 kolom)*
4. **`Admin`** *(3 kolom RBAC: `Super Admin` & `Admin`)*
5. **`Pengaturan`** *(memuat `app_version: v2.10.0`, `script_version: 2.10.0`, `vba_module_version: 2.10.0`, `xlsm_userform_embedded: false`, `xlsm_activex_userform_removed: true`, `modern_hta_gate_enabled: true`, `custom_template_upload_enabled: true`, `lossless_ooxml_vba_injection: true`, `vba_split_modules_64kb: true`, `test_api_tab_removed: true`, `compact_settings_menu: true`, `topbar_sheets_icon: true`, `contact_has_address: false`, `visitor_stats_in_sheets: true`, `prefix_format: AHA<ModulUtama><ModulInduk><SubModul>-XXXX-XXXX`, `site_config_json` terpecah/chunked, kunci `visitor_*`, `macro_unblock_guide`, `per_module_pricing`, `hierarchical_prefixes`, `visitor_chat_enabled`, `direct_xlsm_enabled`, `direct_admin_xlsm_enabled`, `interactive_userform_v2`, `admin_password_sync`, `excel_admin_password`, `license_cycle: annual`, `auto_unblock_vbs`, `userform_resizable`, `default_validity_days: 365`, `admin_notify_emails`, `format_order_id`, dan `role_permissions`)*
6. **`Referensi_Kode_Modul`** *(9 kolom referensi modul & status pengembangan yang tersinkron dinamis dengan katalog terbaru)*
7. **`Prefix_Lisensi`** *(hierarkis khusus Admin per sub-modul: `AHA` + 3 segmen alfanumerik `A–Z / 0–9` dari Modul Utama → Modul Induk → Sub Modul)*
8. **`Metode_Pembayaran`** *(multi-metode dengan kontrol tampil/sembunyi; Bank BCA `7640 7979 11 a/n Dominiscus Ponco Wibowo` aktif default)*
9. **`Chat_Pesan`** *(12 kolom: `Message_ID`, `Thread_ID`, `Sender_Role`, `Sender_Name`, `Visitor_Name`, `Visitor_Email`, `Visitor_WhatsApp`, `Text`, `Created_At`, `Read_By_Admin`, `Read_By_Visitor`, dan `Thread_Status`)*

![Database 9 Tab & Code.gs v2.10.0](public/screenshots/06-database-codegs-v210.svg)

---

## Panduan Pembaruan Google Apps Script (`Code.gs v2.10.0`)

1. Login sebagai **Super Admin**, buka menu **Pengaturan → Database**.
2. Pada panel **Script Google Apps Script (`Code.gs`)**, klik **Salin Code.gs** atau **Unduh Code.gs** (`v2.10.0`).
3. Buka Google Sheets database Anda → **Extensions > Apps Script**, tempel seluruh isi `Code.gs v2.10.0`, lalu simpan.
4. Jalankan fungsi **`setupDatabase`** agar seluruh **9 tab** (termasuk **`Chat_Pesan`**, **`Referensi_Kode_Modul`**, dan **`Prefix_Lisensi`**), kunci pengaturan `v2.10.0` (`custom_template_upload_enabled`, `lossless_ooxml_vba_injection`, `modern_hta_gate_enabled`, `xlsm_activex_userform_removed`, `vba_split_modules_64kb`, `test_api_tab_removed`), serta izin **MailApp** tersinkronisasi.
5. Klik **Deploy > Manage deployments > Edit > New version > Deploy** (*Execute as: Me*, *Who has access: Anyone*) agar seluruh endpoint `v2.10.0` aktif penuh.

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
