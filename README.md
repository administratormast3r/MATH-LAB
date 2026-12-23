# AHA MATH LAB — Media Pembelajaran Matematika Interaktif, Manajemen Lisensi & Suite Excel VBA

**Versi Terbaru:** `v2.4.0`  
**Slogan:** *Where Math Comes Alive*  
**Server Lokal:** Port `9510` (`http://localhost:9510` & `http://127.0.0.1:9510`)  
**Email Resmi & Notifikasi Admin:** `admin@aha-mathlab.com` & `poncow@aha-mathlab.com`  
**Pembuat & Pengembang:** **Dominicus Ponco Wibowo, S.Pd** & **Antonius Seno Pratomo, S.Kom**

---

## Tentang Aplikasi AHA MATH LAB

**AHA MATH LAB** menghadirkan pengalaman belajar matematika yang interaktif berbasis Microsoft Excel VBA: pengguna memasukkan data, mencoba berbagai kemungkinan, mengamati perubahan visual secara langsung, dan menemukan sendiri konsep matematikanya. Aplikasi web progresif (PWA) ini menghubungkan beranda toko publik, proses pemesanan resmi (`ORD.AHA-`), dashboard admin manajemen lisensi (maksimal 2 perangkat per kode lisensi), generator sheet VBA satuan, serta backend Google Sheets & Google Apps Script (`Code.gs v2.4.0`).

### Katalog 4 Grup Utama
- **GEO LAB → Function Lab**:
  - **Transformasi Fungsi** (`AHA111` — *Tersedia*): Terhadap Sumbu X, Terhadap Sumbu Y, Terhadap Garis `x = h`, Terhadap Garis `y = k`.
  - **Rotasi Fungsi** (`AHA116` — *Tersedia*): Dengan Sudut `0°`, `90°`, `180°`, `270°`, `-90°`.
  - Sub-menu lainnya (*Fungsi Kuadrat, Komposisi Fungsi (f∘g), Fungsi Invers, Eksponen & Logaritma, Dilatasi Fungsi, Translasi Fungsi, Plane Geometry, Solid Geometry, Analytic Geometry, Vector Geometry, Trigonometric Geo*) serta grup **MATRIX LAB**, **STAT LAB**, dan **QUIZ LAB** menampilkan penanda **"Dalam Proses Pengembangan"**.

---

## Pembaruan Utama `v2.4.0` & Tangkapan Layar

### 1. Checkout `ORD.AHA-`, Bukti Hasil Pemesanan PDF & Lampiran Bukti Bayar ke Dua Email Admin
- Nomor pesanan kini berformat **`ORD.AHA-<YYYYMMDD><8_HURUF_ACAK>`** (contoh: `ORD.AHA-20261222XKQPTRWM`).
- Setelah pesanan dibuat, pembeli langsung memperoleh **Bukti Hasil Pemesanan Resmi** di layar, tombol **Unduh Bukti (PDF)**, serta email bukti pesanan.
- Pesanan baru dan unggahan **bukti bayar** dikirimkan secara otomatis ke kedua email admin sekaligus: **`admin@aha-mathlab.com`** dan **`poncow@aha-mathlab.com`**.

![Checkout ORD.AHA-, Bukti Pemesanan Resmi & Upload Bukti Bayar](public/screenshots/01-katalog-checkout-ord-aha.svg)

---

### 2. Tambah/Edit Lisensi (Nama Klien + Instansi, Siklus Tahunan) & Unduh Excel VBA per Lab Aktif
- Form **Tambah Lisensi** dan **Edit Lisensi** memisahkan input **Nama Klien \*** dan **Asal Sekolah / Instansi**.
- Pengaturan masa berlaku kini mendukung siklus tahunan yang fleksibel (**1–5 Tahun**, **Selamanya**, serta stepper **1–20 Tahun**).
- Begitu lisensi dibuat (dan melalui tombol **`Excel VBA`** pada setiap kartu maupun baris tabel di menu **Produk & Lisensi**), admin dapat langsung mengunduh file Excel VBA (`.xlsx`, `.bas`, `.vbs`, maupun workbook gabungan) khusus lab yang aktif dengan kode lisensi tertanam di sheet `AHA_LIC_CTRL`.

![Tambah Lisensi Klien Instansi, Siklus Tahun & Unduh Excel VBA](public/screenshots/02-produk-lisensi-excel-vba.svg)

---

### 3. Manajemen Pesanan Admin 2 Tahap (`Konfirmasi Pesanan` & `Terbitkan Lisensi` + Excel VBA)
- Tombol **1. Konfirmasi Pesanan**: Menandai pesanan berstatus **`Pembayaran Valid`** dan langsung mengirim pesan validasi resmi ke email pembeli bahwa pemesanan & pembayaran telah valid.
- Tombol **2. Terbitkan Lisensi**: Mengizinkan admin menyesuaikan kode lisensi, mengatur siklus tahun kedaluwarsa, serta membangun file **Excel VBA** yang langsung dilampirkan ke email pembeli bersama kode lisensi (maks. 2 perangkat).

![Manajemen Pesanan 2 Tombol & Terbitkan Lisensi + Excel VBA](public/screenshots/03-manajemen-pesanan-dua-tahap.svg)

---

### 4. Side Menu `Pengaturan` & Editor `Modul & Sub-Sub`
- Sidebar desktop dan drawer mobile kini mengelompokkan menu konfigurasi dalam grup **`Pengaturan`** yang dapat dibuka-tutup, berisi:
  - **Tampilan & Toko**
  - **Modul & Sub-Sub** *(dipindahkan langsung ke sini agar mudah diakses)*
  - **Database**

![Side Menu Pengaturan & Editor Modul Sub-Sub](public/screenshots/04-pengaturan-modul-sub-sub.svg)

---

### 5. Menu `Modul LAB` — 1 Tombol Aksi & Penghapusan `Suite 9 Lab Lama`
- Tab arsip **Suite 9 Lab Lama** dihapus sehingga fokus penuh pada katalog aktif 4 Lab & generator Excel kustom.
- Lima tombol aksi per baris dikonsolidasikan menjadi **1 tombol dropdown `Aksi ▾`** (*Download Excel (.xlsx)*, *Download VBA (.bas)*, *Generator .XLSM (.vbs)*, *Lihat Kode VBA*, dan *Salin Kode VBA*).

![Menu Modul LAB dengan 1 Tombol Dropdown Aksi](public/screenshots/05-modul-lab-satu-tombol-aksi.svg)

---

### 6. Database 8 Tab Google Sheets & `Code.gs v2.4.0`
Struktur Google Spreadsheet & Template Excel (`Template_Kosong_Database_AHA_MATH_LAB_v2.4.xlsx`) terdiri atas **8 tab** sinkron:
1. **`Lisensi`** *(11 kolom: `License_Key`, `Nama_Klien`, `Status`, `Expired_Date`, `Slot_1_ID`, `Slot_1_Info`, `Slot_2_ID`, `Slot_2_Info`, `Last_Seen`, `Allowed_Labs`, `Kode_Modul`)*
2. **`Pembelian`** *(25 kolom termasuk format `ORD.AHA-`, `Kode_Modul`, `Nama_Modul`, `Bukti_Bayar`, dan `File_Modul_Url`)*
3. **`Log_Aktivitas`** *(5 kolom)*
4. **`Admin`** *(3 kolom RBAC: `Super Admin` & `Admin`)*
5. **`Pengaturan`** *(memuat `app_version: v2.4.0`, `script_version: 2.4.0`, `admin_notify_emails`, `format_order_id`, `role_permissions`)*
6. **`Referensi_Kode_Modul`** *(9 kolom referensi modul & status pengembangan)*
7. **`Prefix_Lisensi`** *(khusus Admin untuk kustomisasi prefix rahasia)*
8. **`Metode_Pembayaran`** *(multi-metode dengan kontrol tampil/sembunyi; Bank BCA `7640 7979 11 a/n Dominiscus Ponco Wibowo` aktif default)*

![Database 8 Tab & Code.gs v2.4.0](public/screenshots/06-database-codegs-v24.svg)

---

## Panduan Pembaruan Google Apps Script (`Code.gs v2.4.0`)

1. Login sebagai **Super Admin**, buka menu **Pengaturan → Database**.
2. Pada panel **Script Google Apps Script (`Code.gs`)**, klik **Salin Code.gs** atau **Unduh Code.gs** (`v2.4.0`).
3. Buka Google Sheets database Anda → **Extensions > Apps Script**, tempel seluruh isi `Code.gs v2.4.0`, lalu simpan.
4. Jalankan fungsi **`setupDatabase`** agar seluruh 8 tab, pengaturan `admin_notify_emails` (`admin@aha-mathlab.com,poncow@aha-mathlab.com`), dan `format_order_id` (`ORD.AHA-YYYYMMDDXXXXXXXX`) tersinkronisasi. Setujui izin **MailApp** saat diminta.
5. Klik **Deploy > Manage deployments > Edit > New version > Deploy** (*Execute as: Me*, *Who has access: Anyone*) agar endpoint **`confirm_order_payment`**, lampiran file bukti bayar ke dua admin, dan lampiran **Excel VBA** pada **`confirm_order`** aktif.

---

## Menjalankan Server Lokal Port `9510`

### Via Launcher 1-Klik Windows
1. Unduh **`Jalankan_Server_Lokal_Port_9510.bat`** dari menu **Pengaturan → Database** (atau buka langsung dari root folder).
2. Klik dua kali file `.bat` tersebut — browser otomatis membuka `http://localhost:9510` dan `http://127.0.0.1:9510`.

### Via Terminal
```bash
npm install
npm run dev:local     # Mode pengembangan port 9510
# atau untuk produksi mandiri:
npm run build
npm run start:local   # Menjalankan dist/ di port 9510
```

> **Akun Bawaan:** `superadmin` / `super123` (Super Admin) · `admin` / `admin123` (Admin).
