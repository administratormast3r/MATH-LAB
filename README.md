# AHA MATH LAB — Media Pembelajaran Matematika Interaktif, Manajemen Lisensi & Suite Excel VBA

**Versi Terbaru:** `v2.7.0`  
**Slogan:** *Where Math Comes Alive*  
**Server Lokal:** Port `9510` (`http://localhost:9510` & `http://127.0.0.1:9510`)  
**Email Resmi & Notifikasi Admin:** `admin@aha-mathlab.com` & `poncow@aha-mathlab.com`  
**Pembuat & Pengembang:** **Dominicus Ponco Wibowo, S.Pd** & **Antonius Seno Pratomo, S.Kom**

---

## Tentang Aplikasi AHA MATH LAB

**AHA MATH LAB** menghadirkan pengalaman belajar matematika yang interaktif berbasis Microsoft Excel VBA: pengguna memasukkan data, mencoba berbagai kemungkinan, mengamati perubahan visual secara langsung, dan menemukan sendiri konsep matematikanya. Aplikasi web progresif (PWA) ini menghubungkan beranda toko publik (dilengkapi penghitung pengunjung real `/api/visitors`), proses pemesanan resmi (`ORD.AHA-`), dashboard admin manajemen lisensi tahunan (maksimal 2 perangkat per kode lisensi), generator & unduhan langsung file Excel VBA (`.xlsm` termasuk **Mode Admin langsung tanpa password**), serta backend Google Sheets & Google Apps Script (`Code.gs v2.7.0`).

### Katalog 4 Grup Utama (Seluruh Modul Induk Menggunakan Generator Terbaru)
- **GEO LAB → Function Lab**:
  - **Transformasi Fungsi** (`AHA111` — *Tersedia*): Terhadap Sumbu X, Terhadap Sumbu Y, Terhadap Garis `x = h`, Terhadap Garis `y = k`.
  - **Rotasi Fungsi** (`AHA116` — *Tersedia*): Dengan Sudut `0°`, `90°`, `180°`, `270°`, `-90°`.
  - Modul baru yang ditambahkan admin melalui **Pengaturan → Modul & Sub-Sub** otomatis memakai template Dashboard hijau emerald, logo resmi, 8 warna sheet, Gerbang Akses, dan UserForm yang sama.
  - Sub-menu lainnya serta grup **MATRIX LAB**, **STAT LAB**, dan **QUIZ LAB** menampilkan penanda **"Dalam Proses Pengembangan"**.

---

## Pembaruan Utama `v2.7.0` & Tangkapan Layar

### 0. UserForm Interaktif 2-Tab, `Excel Mode Admin (.xlsm)` & Auto-Unblock Makro
- **Tanpa tombol terpisah `Buka Blokir Makro (.bat)`**: Pembersihan blokir Mark-of-the-Web (`Zone.Identifier`) otomatis dijalankan di dalam generator `.vbs`, disertai perbaikan struktur OOXML (`<workbookPr>` & `<sheetPr codeName>`) dan penghapusan proteksi korup / path `MSO.DLL`.
- **`Excel Mode Admin (.xlsm)`** di setiap modul induk: Membuat file `.xlsm` yang langsung terbuka dalam Mode Edit Admin penuh **tanpa memasukkan password**, dengan seluruh kode VBA tetap aktif.
- **UserForm Interaktif `frmGerbangAkses` 2-Tab** (seragam baik di tampilan awal maupun saat klik tombol sheet): Tab **Aktivasi Lisensi** & **Login Admin** dengan fitur *Tampilkan password*, status inline, Zoom `100% ↔ 125%`, serta **Password Admin Excel default `admin123456`** yang dapat dikustomisasi di menu **Pengaturan** (+ verifikasi online ke Google Sheets).

![UserForm Interaktif 2-Tab & Tombol Excel Mode Admin (.xlsm)](public/screenshots/09-interactive-userform-admin-mode-v27.svg)

---

### 0B. Siklus Lisensi Tahunan, Penghitung Pengunjung Real & `Code.gs v2.7.0`
- Seluruh opsi masa berlaku di bawah 1 tahun (`30/90/180 hari`) dihapus — lisensi kini sepenuhnya **tahunan (`1, 2, 3 Tahun`, atau `Selamanya`)**.
- Beranda toko menampilkan statistik **Pengunjung Website** real (**Total**, **Hari Ini**, **Unik**) tersimpan di `.aha-data/visitors.json` melalui `GET/POST /api/visitors`.

![Siklus Lisensi Tahunan, Password Admin Sinkron & Code.gs v2.7.0](public/screenshots/10-annual-cycle-codegs-v27.svg)

---

### 1. Dashboard Excel Hijau Emerald, 8 Warna Sheet & UserForm Anti-Terpotong
- **Dashboard Tema Hijau Emerald** (selaras warna website), logo resmi **AHA MathLab** tertanam offline, **8 variasi warna tab & tema tiap sheet Sub Judul**, gambar kartu sesuai topik, indikator mode **`PENGGUNA LISENSI`** / **`MODE ADMIN`**, bar informasi live (pengguna, lisensi, masa aktif, status, perangkat), dan bersih dari teks nyasar di pojok kiri atas.
- **Pop-up UserForm `frmGerbangAkses` (via `.vbs`)**: Ukuran diperbesar, mendukung `WordWrap` penuh, auto-fit DPI Windows sehingga tidak terpotong, serta dilengkapi tombol **`Perbesar Tampilan (+) / Ukuran Normal (-)`** berbasis `Zoom 100% ↔ 125%`.

![Dashboard Excel Hijau Emerald, 8 Warna Sheet & UserForm Anti-Terpotong](public/screenshots/07-excel-dashboard-gerbang-v26.svg)

---

### 2. Download Langsung `.XLSM` & Pengiriman Instan Saat Konfirmasi Pembayaran
- Tersedia tombol **`Download Excel (.xlsm)`** langsung (file sudah berisi kode VBA, Dashboard hijau emerald, 8 warna sheet, dan logo tanpa harus menjalankan `.vbs`) di:
  - Menu **Modul LAB**
  - Modal **Tambah Lisensi** (setelah lisensi dibuat)
  - Modal **Download Excel VBA** pada menu **Produk & Lisensi**
  - Kartu pesanan & modal **Terbitkan Lisensi** pada menu **Manajemen Pesanan**
- Tombol **`Generator Excel VBA`** tetap tersedia bagi admin yang ingin membangun pop-up grafis `frmGerbangAkses` melalui Excel COM di Windows (lengkap dengan auto-unblock makro).
- Pada modal **Konfirmasi Pesanan**, tersedia centang aktif default **"Langsung kirim lisensi & file Excel VBA (.xlsm) ke pembeli"** sehingga begitu pembayaran dikonfirmasi, file `.xlsm` yang sudah di-generate langsung dikirim ke email pembeli dalam 1 langkah.

![Download Langsung .XLSM & Pengiriman Instan Saat Konfirmasi Pembayaran](public/screenshots/08-download-xlsm-kirim-instan-v26.svg)

---

### 3. Checkout `ORD.AHA-`, Bukti Hasil Pemesanan PDF & Lampiran Bukti Bayar ke Dua Email Admin
- Nomor pesanan berformat **`ORD.AHA-<YYYYMMDD><8_HURUF_ACAK>`**.
- Bukti hasil pemesanan PDF & email otomatis terkirim ke pembeli, sementara notifikasi + lampiran bukti bayar dikirim ke **`admin@aha-mathlab.com`** dan **`poncow@aha-mathlab.com`**.

![Checkout ORD.AHA-, Bukti Pemesanan Resmi & Upload Bukti Bayar](public/screenshots/01-katalog-checkout-ord-aha.svg)

---

### 4. Tambah/Edit Lisensi (Nama Klien + Instansi, Siklus Tahunan) & Unduh Excel VBA
- Form **Tambah Lisensi** dan **Edit Lisensi** memisahkan input **Nama Klien \*** dan **Asal Sekolah / Instansi** dengan siklus masa berlaku fleksibel (**1–5 Tahun**, **Selamanya**, dan stepper **1–20 Tahun**).

![Tambah Lisensi Klien Instansi, Siklus Tahun & Unduh Excel VBA](public/screenshots/02-produk-lisensi-excel-vba.svg)

---

### 5. Manajemen Pesanan Admin (`Konfirmasi Pesanan` & `Terbitkan Lisensi` + `.XLSM`)
- Admin dapat langsung mengonfirmasi pembayaran **sekaligus** menerbitkan lisensi & mengirim `.xlsm`, atau memproses secara 2 tahap terpisah sesuai kebutuhan.

![Manajemen Pesanan Konfirmasi & Terbitkan Lisensi Excel VBA](public/screenshots/03-manajemen-pesanan-dua-tahap.svg)

---

### 6. Side Menu `Pengaturan` & Editor `Modul & Sub-Sub`
- Seluruh tab konfigurasi toko (**Umum & Brand**, **Logo & Gambar**, **Tampilan & Harga**, **Modul & Sub-Sub**, **Cara Pesan & Bayar**, **Halaman Info**, **Prefix Lisensi Admin**, dan **Database**) tertata rapi di dalam grup menu **`Pengaturan`** pada sidebar desktop & drawer mobile.

![Side Menu Pengaturan & Editor Modul Sub-Sub](public/screenshots/04-pengaturan-modul-sub-sub.svg)

---

### 7. Database 8 Tab Google Sheets & `Code.gs v2.7.0`
Struktur Google Spreadsheet & Template Excel (`Template_Kosong_Database_AHA_MATH_LAB_v2.7.xlsx`) terdiri atas **8 tab** sinkron:
1. **`Lisensi`** *(11 kolom: `License_Key`, `Nama_Klien`, `Status`, `Expired_Date`, `Slot_1_ID`, `Slot_1_Info`, `Slot_2_ID`, `Slot_2_Info`, `Last_Seen`, `Allowed_Labs`, `Kode_Modul`)*
2. **`Pembelian`** *(25 kolom termasuk format `ORD.AHA-`, `Kode_Modul`, `Nama_Modul`, `Bukti_Bayar`, dan `File_Modul_Url`)*
3. **`Log_Aktivitas`** *(5 kolom)*
4. **`Admin`** *(3 kolom RBAC: `Super Admin` & `Admin`)*
5. **`Pengaturan`** *(memuat `app_version: v2.7.0`, `script_version: 2.7.0`, `vba_module_version: 2.7.0`, `direct_xlsm_enabled: true`, `direct_admin_xlsm_enabled: true`, `interactive_userform_v2: true`, `admin_password_sync: true`, `license_cycle: annual`, `auto_unblock_vbs: true`, `userform_resizable: true`, `default_validity_days: 365`, `admin_notify_emails`, `format_order_id`, `role_permissions`)*
6. **`Referensi_Kode_Modul`** *(9 kolom referensi modul & status pengembangan)*
7. **`Prefix_Lisensi`** *(khusus Admin untuk kustomisasi prefix rahasia)*
8. **`Metode_Pembayaran`** *(multi-metode dengan kontrol tampil/sembunyi; Bank BCA `7640 7979 11 a/n Dominiscus Ponco Wibowo` aktif default)*

![Database 8 Tab & Code.gs v2.7.0](public/screenshots/06-database-codegs-v26.svg)

---

## Panduan Pembaruan Google Apps Script (`Code.gs v2.7.0`)

1. Login sebagai **Super Admin**, buka menu **Pengaturan → Database**.
2. Pada panel **Script Google Apps Script (`Code.gs`)**, klik **Salin Code.gs** atau **Unduh Code.gs** (`v2.7.0`).
3. Buka Google Sheets database Anda → **Extensions > Apps Script**, tempel seluruh isi `Code.gs v2.7.0`, lalu simpan.
4. Jalankan fungsi **`setupDatabase`** agar seluruh 8 tab, kunci pengaturan baru (`admin_password_sync`, `license_cycle`, `direct_admin_xlsm_enabled`, `interactive_userform_v2`, `auto_unblock_vbs`), penegakan `default_validity_days >= 365`, dan izin **MailApp** tersinkronisasi.
5. Klik **Deploy > Manage deployments > Edit > New version > Deploy** (*Execute as: Me*, *Who has access: Anyone*) agar seluruh endpoint `v2.7.0` aktif penuh.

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
> **Password Mode Admin di Excel VBA:** Default `admin123456` dan dapat diubah melalui menu **Pengaturan** (`Umum & Brand`, `Prefix & Password Excel`, atau `Database`), serta mendukung verifikasi online via Google Sheets.
