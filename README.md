# AHA MATH LAB — Media Pembelajaran Matematika Interaktif, Manajemen Lisensi & Suite Excel VBA

**Versi Terbaru:** `v2.11.0`  
**Slogan:** *Where Math Comes Alive*  
**Server Lokal:** Port `9510` (`http://localhost:9510` & `http://127.0.0.1:9510`)  
**Email Resmi & Notifikasi Admin:** `admin@aha-mathlab.com` & `poncow@aha-mathlab.com`  
**Pembuat & Pengembang:** **Dominicus Ponco Wibowo, S.Pd** & **Antonius Seno Pratomo, S.Kom**

---

## Tentang Aplikasi AHA MATH LAB

**AHA MATH LAB** menghadirkan pengalaman belajar matematika yang interaktif berbasis Microsoft Excel VBA: pengguna memasukkan data, mencoba berbagai kemungkinan, mengamati perubahan visual secara langsung, dan menemukan sendiri konsep matematikanya. Aplikasi web progresif (PWA) ini menghubungkan beranda toko publik (dilengkapi portal mandiri **Perpanjang / +Perangkat**, dukungan **Kode Promo Diskon & Paket Bundel Otomatis**, penghitung pengunjung real yang tersimpan di Google Sheets, halaman Kontak ringkas, dan **widget Chat Pengunjung ↔ Admin**), proses pemesanan resmi (`ORD.AHA-`), dashboard admin ringkas (**operasional harian + menu lipat Pengaturan Lanjutan**, **modal Riwayat Perangkat Multi-Slot**, serta **pengingat H-14 via WhatsApp & Email**), manajemen lisensi tahunan (`2..25` perangkat), **Template Otomatis & Upload Excel Kustom lokal browser (IndexedDB)**, proteksi Excel VBA (`v2.11.0`: **toleransi offline 7 hari**, **deteksi jam mundur & tanda tangan integritas**, **FormulaHidden + Auto-Relock Save**, dan **anti-salin/pindah sheet**), serta backend Google Sheets **9 tab** & Google Apps Script (`Code.gs v2.11.0`).

### Katalog 4 Grup Utama (Seluruh Modul Induk Menggunakan Generator Terbaru)
- **GEO LAB → Function Lab**:
  - **Transformasi Fungsi** (`AHA111` — *Tersedia*): Terhadap Sumbu X, Terhadap Sumbu Y, Terhadap Garis `x = h`, Terhadap Garis `y = k`.
  - **Rotasi Fungsi** (`AHA116` — *Tersedia*): Dengan Sudut `0°`, `90°`, `180°`, `270°`, `-90°`.
  - Modul baru yang ditambahkan admin melalui **Pengaturan → Modul & Sub-Sub** otomatis memakai template Dashboard hijau emerald, logo resmi, 8 warna sheet, Gerbang Akses, panduan membuka blokir makro, dan proteksi VBA v2.11.0 yang sama.
  - Sub-menu lainnya serta grup **MATRIX LAB**, **STAT LAB**, dan **QUIZ LAB** menampilkan penanda **"Dalam Proses Pengembangan"**.

---

## Pembaruan Utama `v2.11.0` & Tangkapan Layar

### 0. Keamanan Excel VBA (Offline 7 Hari & Anti-Salin Sheet), Perpanjangan Mandiri + Slot, Promo/Bundel & Dasbor Ringkas
- **Proteksi Excel VBA v2.11.0**: Toleransi offline **7 hari** (`AHA_OFFLINE_GRACE_DAYS = 7`) sebelum wajib verifikasi online Google Sheets, tanda tangan integritas (`B14`) & deteksi jam mundur, penyembunyian rumus (`FormulaHidden = True`) + penguncian ulang saat menyimpan (`Workbook_BeforeSave`), serta proteksi struktur workbook (`Structure:=True`) & pemblokiran klik kanan/salin-pindah sheet.
- **Perpanjang Mandiri & Tambah Slot Perangkat**: Pembeli dapat mengecek kunci lisensi di tab **`Perpanjang / +Perangkat`** beranda toko untuk menambah durasi (`1–3 Tahun`) atau kuota perangkat (`+1 s.d. +5`), dan saat admin mengonfirmasi pesanan, masa berlaku & `Max_Slots` di Google Sheets otomatis bertambah.
- **Kode Promo Diskon & Paket Bundel Otomatis**: Admin dapat mengelola kode promo (`HEMAT20`, dll.), diskon bundel otomatis (mulai `2+` & `3+` modul), dan tarif per tambah perangkat di **Pengaturan → Tampilan & Toko → Cara Pesan & Bayar**.
- **Dasbor Admin Ringkas, Riwayat Perangkat & Pengingat WA/Email H-14**: Menu jarang pakai (`Pengguna & Peran`, `Brankas Modul LAB`, `Database & Code.gs`, `Panduan`) dirapikan ke dalam menu **`Pengaturan Lanjutan`**. Tersedia modal **Detail Perangkat & Riwayat Aktivasi** multi-slot (`Slot 1`, `Slot 2`, `Slot 3..N`), tombol pengingat **WA** & **Email** per lisensi, serta strip peringatan **H-14** dengan tombol kirim email otomatis dan trigger harian `installExpiryReminderTrigger()`.
- **Template Excel Kustom Tetap Lokal**: Template kustom tetap tersimpan privat di browser ini (IndexedDB) tanpa unggahan cloud.

![Keamanan VBA Offline 7 Hari, Perpanjang/+Slot, Promo/Bundel, Riwayat Perangkat & Pengingat H-14](public/screenshots/15-keamanan-perpanjangan-v211.svg)

---

## Pembaruan `v2.10.0` & Tangkapan Layar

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

### 10. Database 9 Tab Google Sheets & `Code.gs v2.11.0`
Struktur Google Spreadsheet & Template Excel (`Template_Kosong_Database_AHA_MATH_LAB_v2.11.xlsx`) terdiri atas **9 tab** sinkron:
1. **`Lisensi`** *(16 kolom: `License_Key`, `Nama_Klien`, `Status`, `Expired_Date`, `Slot_1_ID`, `Slot_1_Info`, `Slot_2_ID`, `Slot_2_Info`, `Last_Seen`, `Allowed_Labs`, `Kode_Modul`, `Max_Slots`, `Extra_Slots_Json`, `Email_Klien`, `No_WhatsApp`, `Last_Reminder_At`)*
2. **`Pembelian`** *(30 kolom termasuk format `ORD.AHA-`, `Kode_Modul`, `Nama_Modul`, `Bukti_Bayar`, `File_Modul_Url`, `Order_Type`, `Target_License_Key`, `Extra_Slots`, `Promo_Code`, dan `Discount_Amount`)*
3. **`Log_Aktivitas`** *(5 kolom)*
4. **`Admin`** *(3 kolom RBAC: `Super Admin` & `Admin`)*
5. **`Pengaturan`** *(memuat `app_version: v2.11.0`, `script_version: 2.11.0`, `vba_module_version: 2.11.0`, `offline_grace_days: 7`, `anti_tamper_signature: true`, `formula_hidden_relock: true`, `prevent_sheet_copy: true`, `self_service_renewal_enabled: true`, `promo_bundle_enabled: true`, `expiry_reminder_days: 14`, `custom_template_upload_enabled: true`, `lossless_ooxml_vba_injection: true`, `modern_hta_gate_enabled: true`, `vba_split_modules_64kb: true`, `site_config_json` terpecah/chunked, kunci `visitor_*`, `excel_admin_password`, `license_cycle: annual`, `default_validity_days: 365`, `admin_notify_emails`, dan `role_permissions`)*
6. **`Referensi_Kode_Modul`** *(9 kolom referensi modul & status pengembangan yang tersinkron dinamis dengan katalog terbaru)*
7. **`Prefix_Lisensi`** *(hierarkis khusus Admin per sub-modul: `AHA` + 3 segmen alfanumerik `A–Z / 0–9` dari Modul Utama → Modul Induk → Sub Modul)*
8. **`Metode_Pembayaran`** *(multi-metode dengan kontrol tampil/sembunyi; Bank BCA `7640 7979 11 a/n Dominiscus Ponco Wibowo` aktif default)*
9. **`Chat_Pesan`** *(12 kolom: `Message_ID`, `Thread_ID`, `Sender_Role`, `Sender_Name`, `Visitor_Name`, `Visitor_Email`, `Visitor_WhatsApp`, `Text`, `Created_At`, `Read_By_Admin`, `Read_By_Visitor`, dan `Thread_Status`)*

![Database 9 Tab & Code.gs v2.11.0](public/screenshots/06-database-codegs-v210.svg)

---

## Panduan Pembaruan Google Apps Script (`Code.gs v2.11.0`)

1. Login sebagai **Super Admin**, buka menu **Pengaturan Lanjutan → Database & Code.gs**.
2. Pada panel **Script Google Apps Script (`Code.gs`)**, klik **Salin Code.gs** atau **Unduh Code.gs** (`v2.11.0`).
3. Buka Google Sheets database Anda → **Extensions > Apps Script**, tempel seluruh isi `Code.gs v2.11.0`, lalu simpan.
4. Jalankan fungsi **`setupDatabase`** agar seluruh **9 tab** (`Lisensi` 16 kolom, `Pembelian` 30 kolom, `Chat_Pesan` 12 kolom, dll.), kunci pengaturan `v2.11.0`, serta izin **MailApp** tersinkronisasi; jalankan juga **`installExpiryReminderTrigger`** (opsional) untuk mengaktifkan pengingat otomatis H-14 harian.
5. Klik **Deploy > Manage deployments > Edit > New version > Deploy** (*Execute as: Me*, *Who has access: Anyone*) agar seluruh endpoint `v2.11.0` aktif penuh.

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
