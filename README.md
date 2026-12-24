# AHA MATH LAB — Media Pembelajaran Matematika Interaktif, Manajemen Lisensi & Suite Excel VBA

**Versi Terbaru:** `v2.8.0`  
**Slogan:** *Where Math Comes Alive*  
**Server Lokal:** Port `9510` (`http://localhost:9510` & `http://127.0.0.1:9510`)  
**Email Resmi & Notifikasi Admin:** `admin@aha-mathlab.com` & `poncow@aha-mathlab.com`  
**Pembuat & Pengembang:** **Dominicus Ponco Wibowo, S.Pd** & **Antonius Seno Pratomo, S.Kom**

---

## Tentang Aplikasi AHA MATH LAB

**AHA MATH LAB** menghadirkan pengalaman belajar matematika yang interaktif berbasis Microsoft Excel VBA: pengguna memasukkan data, mencoba berbagai kemungkinan, mengamati perubahan visual secara langsung, dan menemukan sendiri konsep matematikanya. Aplikasi web progresif (PWA) ini menghubungkan beranda toko publik (dilengkapi penghitung pengunjung real, halaman Kontak terstruktur, harga per modul induk, dan **widget Chat Pengunjung ↔ Admin**), proses pemesanan resmi (`ORD.AHA-`), dashboard admin manajemen lisensi tahunan (maksimal 2 perangkat per kode lisensi), generator & unduhan langsung file Excel VBA (`.xlsm` dengan **UserForm interaktif 2-tab tertanam** & **panduan membuka blokir makro**), serta backend Google Sheets **9 tab** & Google Apps Script (`Code.gs v2.8.0`).

### Katalog 4 Grup Utama (Seluruh Modul Induk Menggunakan Generator Terbaru)
- **GEO LAB → Function Lab**:
  - **Transformasi Fungsi** (`AHA111` — *Tersedia*): Terhadap Sumbu X, Terhadap Sumbu Y, Terhadap Garis `x = h`, Terhadap Garis `y = k`.
  - **Rotasi Fungsi** (`AHA116` — *Tersedia*): Dengan Sudut `0°`, `90°`, `180°`, `270°`, `-90°`.
  - Modul baru yang ditambahkan admin melalui **Pengaturan → Modul & Sub-Sub** otomatis memakai template Dashboard hijau emerald, logo resmi, 8 warna sheet, Gerbang Akses, panduan membuka blokir makro, dan UserForm interaktif yang sama.
  - Sub-menu lainnya serta grup **MATRIX LAB**, **STAT LAB**, dan **QUIZ LAB** menampilkan penanda **"Dalam Proses Pengembangan"**.

---

## Pembaruan Utama `v2.8.0` & Tangkapan Layar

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

### 9. Side Menu `Pengaturan` & Editor `Modul & Sub-Sub`
- Seluruh tab konfigurasi toko (**Umum & Brand**, **Logo & Gambar**, **Tampilan & Harga**, **Modul & Sub-Sub**, **Cara Pesan & Bayar**, **Halaman Info**, **Prefix Lisensi**, dan **Database**) tertata rapi di dalam grup menu **`Pengaturan`** pada sidebar desktop & drawer mobile.

![Side Menu Pengaturan & Editor Modul Sub-Sub](public/screenshots/04-pengaturan-modul-sub-sub.svg)

---

### 10. Database 9 Tab Google Sheets & `Code.gs v2.8.0`
Struktur Google Spreadsheet & Template Excel (`Template_Kosong_Database_AHA_MATH_LAB_v2.8.xlsx`) terdiri atas **9 tab** sinkron:
1. **`Lisensi`** *(11 kolom: `License_Key`, `Nama_Klien`, `Status`, `Expired_Date`, `Slot_1_ID`, `Slot_1_Info`, `Slot_2_ID`, `Slot_2_Info`, `Last_Seen`, `Allowed_Labs`, `Kode_Modul`)*
2. **`Pembelian`** *(25 kolom termasuk format `ORD.AHA-`, `Kode_Modul`, `Nama_Modul`, `Bukti_Bayar`, dan `File_Modul_Url`)*
3. **`Log_Aktivitas`** *(5 kolom)*
4. **`Admin`** *(3 kolom RBAC: `Super Admin` & `Admin`)*
5. **`Pengaturan`** *(memuat `app_version: v2.8.0`, `script_version: 2.8.0`, `vba_module_version: 2.8.0`, `xlsm_userform_embedded: true`, `macro_unblock_guide: true`, `per_module_pricing: true`, `hierarchical_prefixes: true`, `visitor_chat_enabled: true`, `direct_xlsm_enabled: true`, `direct_admin_xlsm_enabled: true`, `interactive_userform_v2: true`, `admin_password_sync: true`, `license_cycle: annual`, `auto_unblock_vbs: true`, `userform_resizable: true`, `default_validity_days: 365`, `admin_notify_emails`, `format_order_id`, `role_permissions`)*
6. **`Referensi_Kode_Modul`** *(9 kolom referensi modul & status pengembangan)*
7. **`Prefix_Lisensi`** *(hierarkis khusus Admin: Modul Utama → Modul Induk → Sub Modul)*
8. **`Metode_Pembayaran`** *(multi-metode dengan kontrol tampil/sembunyi; Bank BCA `7640 7979 11 a/n Dominiscus Ponco Wibowo` aktif default)*
9. **`Chat_Pesan`** *(12 kolom **BARU v2.8.0**: `Message_ID`, `Thread_ID`, `Sender_Role`, `Sender_Name`, `Sender_Email`, `Sender_Phone`, `Body`, `Created_At`, `Read_By_Admin`, `Read_By_Visitor`, `Thread_Status`, dan metadata sesi)*

![Database 9 Tab & Code.gs v2.8.0](public/screenshots/06-database-codegs-v26.svg)

---

## Panduan Pembaruan Google Apps Script (`Code.gs v2.8.0`)

1. Login sebagai **Super Admin**, buka menu **Pengaturan → Database**.
2. Pada panel **Script Google Apps Script (`Code.gs`)**, klik **Salin Code.gs** atau **Unduh Code.gs** (`v2.8.0`).
3. Buka Google Sheets database Anda → **Extensions > Apps Script**, tempel seluruh isi `Code.gs v2.8.0`, lalu simpan.
4. Jalankan fungsi **`setupDatabase`** agar seluruh **9 tab** (termasuk tab **`Chat_Pesan`**), kunci pengaturan `v2.8.0` (`xlsm_userform_embedded`, `macro_unblock_guide`, `per_module_pricing`, `hierarchical_prefixes`, `visitor_chat_enabled`), dan izin **MailApp** tersinkronisasi.
5. Klik **Deploy > Manage deployments > Edit > New version > Deploy** (*Execute as: Me*, *Who has access: Anyone*) agar seluruh endpoint `v2.8.0` (termasuk `get_chat_threads`, `get_chat_messages`, `send_chat_message`, `mark_chat_read`, dan `delete_chat_thread`) aktif penuh.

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
