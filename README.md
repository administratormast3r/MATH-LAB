# AHA MATH LAB — Dashboard Manajemen Lisensi & Suite Excel VBA (PWA)

**Versi Terbaru:** `v1.9.1`  
**Server Lokal:** Port `9510` (`http://localhost:9510` & `http://127.0.0.1:9510`)  
**Pembuat & Pengembang:** **Dominicus Ponco Wibowo, S.Pd** & **Antonius Seno Pratomo, S.Kom**

---

## Tentang Aplikasi AHA MATH LAB

**AHA MATH LAB** adalah aplikasi web progresif (Progressive Web App / PWA) yang dapat diakses melalui browser desktop, server lokal **port 9510**, maupun diinstal di HP Android untuk mengelola aktivasi lisensi 9 suite pembelajaran & praktikum matematika berbasis Excel VBA (**maksimal 2 perangkat aktif per kode lisensi**, **kontrol aktif/nonaktif per modul LAB**, serta **fitur upload Excel kustom untuk menerapkan skrip VBA lisensi**).

### Pembuat & Pengembang Aplikasi
- **Dominicus Ponco Wibowo, S.Pd** — Pembuat Konsep, Kurikulum & Modul Matematika AHA MATH LAB
- **Antonius Seno Pratomo, S.Kom** — Pengembang Aplikasi Web PWA, Backend Google Apps Script & Sistem Proteksi Excel VBA

---

## Fitur Utama & Pembaruan `v1.9.1`

1. **Dukungan Pemendek Link (`s.id`, `bit.ly`, `tinyurl.com`, dll.):**
   - Tautan Google Spreadsheet utama dan URL Web App Google Apps Script (`/exec`) kini dapat menggunakan URL pendek seperti `https://s.id/xyz`, `https://bit.ly/xyz`, dsb.
   - Dilengkapi pelacak redirect HTTP otomatis (`/api/resolve-url`) agar request `POST` tidak terpotong menjadi `GET` kosong akibat status HTTP 302 redirect.

2. **Server Lokal Mandiri Port 9510 (Dual-Stack & Launcher 1-Klik Windows):**
   - Server lokal mendengarkan di dual-stack (`localhost` dan `127.0.0.1`) sehingga tidak lagi terbentur pemetaan IPv6 `::1` di sistem operasi Windows.
   - Disediakan kartu pengujian kesehatan server langsung di halaman Database dengan tombol **Uji Koneksi Port 9510**.
   - Disediakan script batch 1-klik **`Jalankan_Server_Lokal_Port_9510.bat`** (otomatis memeriksa instalasi Node.js, melakukan `npm run build`, menjalankan server di port 9510, dan meluncurkan browser).

3. **Fitur "Upload Excel Anda & Terapkan VBA" di Menu LAB:**
   - Pengguna yang memiliki file Excel interaktif sendiri (`.xlsx`, `.xlsm`, `.xls`) dapat mengunggahnya langsung di menu LAB.
   - Sistem secara otomatis:
     - Menganalisis dan mendeteksi seluruh sheet yang ada di file Excel Anda.
     - Menyuntikkan sheet **Dashboard** bergaya aplikasi modern dengan tombol-tombol modul ber-hyperlink ke masing-masing sheet Anda.
     - Menyisipkan tombol **`⬅ Kembali ke Dashboard`** di setiap sheet pengguna.
     - Menyematkan sheet kontrol lisensi tersembunyi (**`xlSheetVeryHidden`**) dan terproteksi password.
     - Menghasilkan file **Excel Starter (`.xlsx`)**, **Generator `.XLSM` Otomatis (`.vbs`)**, serta file **Skrip VBA (`.bas`)** yang disesuaikan persis dengan sheet file Anda.

4. **Aktivasi Lisensi Per Modul LAB (9 Suite LAB):**
   - Setiap kode lisensi dapat diatur aktif atau nonaktif secara spesifik pada masing-masing dari 9 suite (`GEO_LAB`, `MATRIX_LAB`, `FUNCTION_LAB`, `ALGEBRA_LAB`, `POLYNOM_LAB`, `CALCULUS_LAB`, `TRIGONO_LAB`, `VECTOR_LAB`, `STATPROB_LAB`).

5. **Wizard Bulk License Generator & Import CSV/Excel (Maks. 50 Lisensi):**
   - Generate hingga 50 lisensi acak sekaligus atau impor file data dengan pemetaan kolom otomatis.

6. **Informasi Pengguna di Pojok Kanan Atas & Mode Edit Admin di File Excel:**
   - Menu profil akun, ganti tema, dan **Reset Password** mandiri untuk Super Admin & Admin.
   - Seluruh workbook `.xlsm` memiliki tombol **`Mode Edit Admin`** (atau ketik `ADMIN` pada input verifikasi) dengan login Username & Password akun untuk membuka dan mengedit seluruh sheet secara penuh.

---

## Panduan Menjalankan Server Lokal Port 9510

### Cara 1: Menggunakan Launcher Batch 1-Klik (Windows — Paling Praktis)
1. Buka folder aplikasi AHA MATH LAB.
2. Klik ganda file **`Jalankan_Server_Lokal_Port_9510.bat`** (atau unduh dari menu Database).
3. Browser otomatis terbuka ke `http://localhost:9510` dan `http://127.0.0.1:9510`.

### Cara 2: Menjalankan via Terminal (Windows, macOS, Linux)
```bash
# 1. Install dependensi (cukup sekali di awal)
npm install

# 2. Mode Pengembangan di Port 9510:
npm run dev:local

# Atau 3. Mode Produksi Mandiri (Rekomendasi untuk pemakaian sehari-hari):
npm run build
npm run start:local
```

> **Catatan Troubleshooting Windows:**  
> Jika browser menampilkan error saat membuka `http://localhost:9510`, buka langsung alamat IP angka:  
> **`http://127.0.0.1:9510`**  
> (Hal ini disebabkan oleh beberapa sistem Windows yang memetakan nama `localhost` ke IPv6 `::1`).

---

## Panduan Setup Google Sheets & Apps Script (`Code.gs v1.9.1`)

1. Login sebagai **Super Admin**, lalu buka menu **Database**.
2. Pada panel **Script Google Apps Script (`Code.gs`)**, salin kode terbaru (`v1.9.1`) atau klik **Unduh Code.gs**.
3. Buka Google Sheets Anda &rarr; **Extensions &gt; Apps Script** &rarr; tempel kode tersebut.
4. Jalankan fungsi **`setupDatabase`** untuk membuat/menyelaraskan 4 tab sheet otomatis (`Lisensi` 10 kolom termasuk `Allowed_Labs`, `Log_Aktivitas`, `Admin`, `Pengaturan` termasuk `role_permissions`).
5. Klik **Deploy &gt; Manage deployments &gt; Edit &gt; New version &gt; Deploy** (*Execute as: Me*, *Who has access: Anyone*).
6. Salin URL Web App (`/exec`) yang dihasilkan atau buat pemendek link (`https://s.id/...`), lalu tempelkan ke kolom URL di aplikasi.

### Akun Bawaan & Edit File Excel `.xlsm`
- **Super Admin:** `superadmin` / `super123`
- **Admin:** `admin` / `admin123`

---

## Catatan Riwayat Versi (`v1.9.1`)
- Penambahan dukungan pemendek link (`s.id`, `bit.ly`, dll.) dengan HTTP redirect follower otomatis.
- Penyempurnaan server lokal port 9510 dual-stack (`localhost` & `127.0.0.1`), diagnostik ping UI, dan launcher `Jalankan_Server_Lokal_Port_9510.bat`.
- Penambahan fitur Upload Excel interaktif & penerapan VBA otomatis di menu LAB.
- Pembaruan `Code.gs` ke `v1.9.1` dengan pelacak shortlink `UrlFetchApp`.
- Pembaruan buku panduan, tangkapan layar antarmuka, ekspor PDF, dan dokumentasi lengkap.

