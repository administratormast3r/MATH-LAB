# AHA MATH LAB — Dashboard Manajemen Lisensi & Suite Excel VBA (PWA)

**Versi Terbaru:** `v1.9.0`  
**Server Lokal:** Port `9510` (`http://localhost:9510`)  
**Pembuat & Pengembang:** **Dominicus Ponco Wibowo, S.Pd** & **Antonius Seno Pratomo, S.Kom**

---

## Tentang Aplikasi AHA MATH LAB

**AHA MATH LAB** adalah aplikasi web progresif (Progressive Web App / PWA) yang dapat diakses melalui browser desktop, server lokal **port 9510**, maupun diinstal di HP Android untuk mengelola aktivasi lisensi 9 suite pembelajaran & praktikum matematika berbasis Excel VBA (**maksimal 2 perangkat aktif per kode lisensi** serta **kontrol aktif/nonaktif per modul LAB**).

### Pembuat & Pengembang Aplikasi
- **Dominicus Ponco Wibowo, S.Pd** — Pembuat Konsep, Kurikulum & Modul Matematika AHA MATH LAB
- **Antonius Seno Pratomo, S.Kom** — Pengembang Aplikasi Web PWA, Backend Google Apps Script & Sistem Proteksi Excel VBA

Fitur utama `v1.9.0`:
- **Aktivasi Lisensi Per Modul LAB (9 Suite LAB):** Setiap kode lisensi dapat diaktifkan atau dinonaktifkan secara selektif pada masing-masing dari **9 modul LAB** (`GEO_LAB`, `MATRIX_LAB`, `FUNCTION_LAB`, `ALGEBRA_LAB`, `POLYNOM_LAB`, `CALCULUS_LAB`, `TRIGONO_LAB`, `VECTOR_LAB`, `STATPROB_LAB`) melalui kartu lisensi, tabel, filter Lab, modal Tambah/Edit, Wizard Bulk/Import, API `verify (&lab=...)`, `Code.gs` (kolom `Allowed_Labs`), serta laporan PDF.
- **Toolbar Halaman Lisensi & Menu `Informasi Pengguna` Pojok Kanan Atas:** Tombol **Bulk / Import** (maks. 50 lisensi) dan **+ Tambah Lisensi** berada langsung di toolbar halaman **Lisensi**, sedangkan pojok kanan atas menampilkan menu **Informasi Pengguna** (Informasi Profil Akun, Reset Password mandiri untuk Admin & Super Admin, Tema Terang/Gelap, dan Keluar).
- **Urutan Menu Navigasi Terbaru:** `Lisensi` &rarr; `Pengguna` &rarr; `LAB` &rarr; `Log` (di antara `LAB` dan `Database`) &rarr; `Database` &rarr; `Panduan`.
- **Wizard Bulk License Generator & Import CSV/Excel (Maks. 50 Lisensi):** Generate 1–50 kode lisensi acak atau impor dari `.csv`, `.xlsx`, maupun `.xls` dengan pemetaan kolom otomatis (termasuk `Allowed_Labs`), pratinjau edit inline, validasi duplikat, serta penyimpanan batch (`bulk_add_licenses`).
- **Menu LAB — 9 Suite Excel & Script VBA Matematika (45 Sheet Berumus):** Setiap paket memiliki unduhan **Excel Starter (`.xls`)**, **Generator `.XLSM` Otomatis (`.vbs`)**, modul **`.bas`**, sheet kontrol **VeryHidden & Terproteksi**, sheet **Dashboard**, serta tombol **`Mode Edit Admin`**:
  1. **`GEO_LAB`** (`AHA_GEO_LAB`): `1_Transformasi_Titik`, `2_Translasi_Fungsi`, `3_Refleksi_Fungsi` (**5 sub-modul**: `x=h`, `y=k`, pusat `(0,0)`, `x=y`, `x=-y`), `4_Dilatasi_Fungsi`, dan `5_Rotasi_Fungsi` (**5 sub-modul**: sudut `θ`, `90°`, `180°`, `270°`, `-90°`).
  2. **`MATRIX_LAB`** (`AHA_MATRIX_LAB`): `1_Operasi_Matriks`, `2_Determinan_Invers`, `3_SPLDV_SPLTV_Cramer`, `4_Transpose_Trace_Pangkat`, `5_Transformasi_Matriks`.
  3. **`FUNCTION_LAB`** (`AHA_FUNCTION_LAB`): `1_Evaluasi_Domain_Range`, `2_Komposisi_Fungsi`, `3_Fungsi_Invers`, `4_Eksponen_Logaritma`, `5_Fungsi_Piecewise_Mutlak`.
  4. **`ALGEBRA_LAB`** (`AHA_ALGEBRA_LAB`): `1_Persamaan_Kuadrat_ABC`, `2_Pertidaksamaan_Mutlak`, `3_Eksponen_Bentuk_Akar`, `4_Barisan_Deret`, `5_Program_Linear_2Var`.
  5. **`POLYNOM_LAB`** (`AHA_POLYNOM_LAB`): `1_Operasi_Polinomial`, `2_Metode_Horner_Sisa`, `3_Teorema_Faktor_Akar`, `4_Teorema_Vieta_Kubik`, `5_Identitas_Ekspansi`.
  6. **`CALCULUS_LAB`** (`AHA_CALCULUS_LAB`): `1_Limit_Aljabar_TakHingga`, `2_Turunan_Polinomial`, `3_Nilai_Stasioner_Optimum`, `4_Integral_Tentu_Luas`, `5_Volume_Benda_Putar`.
  7. **`TRIGONO_LAB`** (`AHA_TRIGONO_LAB`): `1_Sudut_Istimewa_Kuadran`, `2_Identitas_Persamaan`, `3_Aturan_Sinus_Cosinus`, `4_Grafik_Gelombang_Trig`, `5_Aplikasi_Sudut_Elevasi`.
  8. **`VECTOR_LAB`** (`AHA_VECTOR_LAB`): `1_Operasi_Vektor_R2_R3`, `2_Dot_Product_Sudut`, `3_Proyeksi_Vektor`, `4_Cross_Product_Luas`, `5_Vektor_Posisi_Segaris`.
  9. **`STATPROB_LAB`** (`AHA_STATPROB_LAB`): `1_Statistika_Data_Tunggal`, `2_Statistika_Data_Kelompok`, `3_Kaidah_Pencacahan`, `4_Peluang_Kejadian`, `5_Distribusi_Binomial_Normal`.
- **Google Apps Script (`Code.gs v1.9.0`) & Template Excel (`.xlsx`) di Menu Database:** Mendukung kolom ke-10 `Allowed_Labs` pada sheet `Lisensi`, backfill otomatis baris lama di `setupDatabase` & `sync_push`, sinkronisasi 4 tab penuh saat **Kirim Data** (`Lisensi`, `Log_Aktivitas`, `Admin`, `Pengaturan` + `role_permissions`), endpoint `toggle_license_lab`, `change_own_password`, `verify (&lab=...)`, `bulk_add_licenses`, serta unduhan **Template Kosong & Backup Full Database (`.xlsx`)** lengkap dengan sheet `Referensi_LAB`.

---

## Menjalankan di Server Lokal (Port 9510)

Aplikasi sudah dikonfigurasi agar terhubung otomatis ke server database default saat dibuka (`preconnected`).

1. **Instalasi dependensi:**
   ```bash
   npm install
   ```
2. **Mode Development Lokal (Port 9510):**
   ```bash
   npm run dev:local
   ```
   Akses melalui `http://localhost:9510`.
3. **Mode Produksi Lokal (Port 9510):**
   ```bash
   npm run build
   npm run start:local
   ```
   Akses melalui `http://localhost:9510`.

---

## Panduan Setup Google Sheets & Apps Script (`Code.gs v1.9.0`)

1. Login sebagai **Super Admin**, lalu buka menu **Database**.
2. Pada panel **Script Google Apps Script (`Code.gs`)**, salin kode terbaru (`v1.9.0`) atau klik **Unduh Code.gs**.
3. Buka Google Sheets Anda &rarr; **Extensions &gt; Apps Script** &rarr; tempel kode tersebut.
4. Jalankan fungsi **`setupDatabase`** untuk membuat/menyelaraskan 4 tab sheet otomatis (`Lisensi` 10 kolom termasuk `Allowed_Labs` + backfill otomatis, `Log_Aktivitas`, `Admin`, `Pengaturan` termasuk `role_permissions`).
5. Klik **Deploy &gt; Manage deployments &gt; Edit &gt; New version &gt; Deploy** (*Execute as: Me*, *Who has access: Anyone*).

### Akun Bawaan & Edit File Excel `.xlsm`
- **Super Admin:** `superadmin` / `super123`
- **Admin:** `admin` / `admin123`

*(Akun **Admin** maupun **Super Admin** dapat membuka dan mengedit seluruh sheet pada workbook `.xlsm` melalui tombol **`Mode Edit Admin`** — atau dengan mengetikkan `ADMIN` pada kotak input verifikasi — lalu memasukkan Username & Password akun di atas; sistem otomatis menampilkan sheet kontrol tersembunyi serta membuka proteksi dan `Locked` pada seluruh sel).*

---

## Catatan Rilis Terbaru (`v1.9.0`)
- Lisensi per modul **LAB** (aktif/nonaktif masing-masing dari 9 LAB di kartu, tabel, filter, modal tambah/edit, Bulk/Import, `Code.gs`, VBA, dan PDF).
- Pemindahan tombol **Bulk / Import** & **+ Tambah Lisensi** ke halaman **Lisensi**, serta menu **Informasi Pengguna** di pojok kanan atas (Profil, Reset Password mandiri, Tema, Keluar).
- Penambahan bagian **Tentang Aplikasi** beserta kredit pembuat & pengembang (**Dominicus Ponco Wibowo, S.Pd** & **Antonius Seno Pratomo, S.Kom**).
- Penempatan halaman **Log** di antara **LAB** dan **Database** (`Lisensi · Pengguna · LAB · Log · Database · Panduan`).
- Penyempurnaan proteksi/unprotect **`Mode Edit Admin`** di seluruh 9 file `.xlsm`.
