# AHA MATH LAB — Media Pembelajaran Matematika Interaktif, Manajemen Lisensi & Suite Excel VBA

**Versi Saat Ini:** `v1.2.0` (`Code.gs v1.2.0`)  
**Slogan:** *Where Math Comes Alive*  
**Server Lokal:** Port `9510` (`http://localhost:9510` & `http://127.0.0.1:9510`)  
**Email Resmi & Notifikasi Admin:** `admin@aha-mathlab.com` & `poncow@aha-mathlab.com`  
**Pembuat & Pengembang:** **Dominicus Ponco Wibowo, S.Pd** & **Antonius Seno Pratomo, S.Kom**

---

## Tentang Aplikasi AHA MATH LAB

**AHA MATH LAB** menghadirkan pengalaman belajar matematika yang interaktif berbasis Microsoft Excel VBA: pengguna memasukkan data, mencoba berbagai kemungkinan, mengamati perubahan visual secara langsung, dan menemukan sendiri konsep matematikanya. Aplikasi web ini menghubungkan beranda toko publik (dilengkapi halaman terpadu **Cara Pesan & Panduan** lengkap dengan rekening resmi + tombol **Salin**, tangkapan layar, dan FAQ, portal mandiri **Perpanjang / +Perangkat**, dukungan **Kode Promo Diskon & Paket Bundel Otomatis**, statistik pengunjung real di Google Sheets, halaman Kontak ringkas, dan **widget Chat Pengunjung ↔ `Mas AHA (admin)`** lengkap dengan **kalimat pembuka & penutup terima kasih otomatis** serta tombol **Sudahi Chat**), proses pemesanan resmi (`ORD.AHA-`), dashboard admin ringkas (**1 tombol `Aksi ▾` portal anti-terpotong** di Grid & Tabel Produk & Lisensi, halaman gabungan **`Log Lisensi & Aktivitas`**, menu **`Harga, Promo & Bundling`**, judul menu utuh tanpa terpotong, tombol **Hapus** pada setiap baris log, matriks hak akses menyeluruh, modal Riwayat Perangkat Multi-Slot, serta pengingat H-14 via WhatsApp & Email), **Template Otomatis & Upload Excel Kustom lokal browser (IndexedDB)**, proteksi Excel VBA (`v1.2.0`: **validasi ketat kecocokan prefix kode lisensi per file modul**, **aturan validasi 1 hari kalender / wajib online di hari berikutnya**, **deteksi jam mundur & tanda tangan integritas**, **FormulaHidden + Auto-Relock Save**, dan **anti-salin/pindah sheet**), serta backend Google Sheets **10 tab** & Google Apps Script (`Code.gs v1.2.0`).

---

## Fitur Utama Rilis `v1.2.0` (`Code.gs v1.2.0`)

- **1 Tombol `Aksi ▾` Portal Anti-Terpotong (`Produk & Lisensi`)**: Seluruh tombol aksi pada kartu (Grid) dan baris (Tabel) kini dirangkum ke dalam 1 tombol dropdown **`Aksi ▾`** berbasis React Portal (`position: fixed`) yang otomatis menyesuaikan posisi viewport sehingga tidak pernah terpotong.
- **Halaman Gabungan `Log Lisensi & Aktivitas`**: Menu **Log Lisensi** dan **Log Aktivitas** kini menyatu dalam 1 halaman dengan navigasi tab bersih, lengkap dengan tombol **Hapus** di setiap baris log, hapus per kode lisensi, hapus semua, dan ekspor PDF.
- **Menu `Harga, Promo & Bundling`**: Menu *Promo, Bundel & +Slot* berganti nama menjadi **`Harga, Promo & Bundling`**, dan seluruh pengaturan **Harga** (judul/subjudul/catatan harga, opsi durasi tahun, harga per modul induk, dan skema paket lisensi) telah dipindahkan ke dalamnya dari *Tampilan & Toko*.
- **Sinkronisasi Penuh `Lihat Log` & `Log Lisensi`**: Kedua tampilan menggunakan logika yang sama persis (`computeLicenseUsageRow`) sehingga lencana **Sudah Digunakan / Belum Digunakan**, jumlah slot, info perangkat, kode modul, dan daftar baris selalu identik.
- **Sheet Excel Otomatis Mengikuti Halaman `Modul & Prefix`**: Setiap file Excel hasil unduhan (`.xlsm` tunggal, `.xlsm` gabungan/bundel, template `.xlsx`, Generator `.vbs`, maupun lampiran email) membentuk nama tab dan daftar sheet berdasarkan **Modul Induk**, **Sub-Sub Modul**, dan **Prefix** aktif.
- **Chat Pengunjung ↔ `Mas AHA (admin)`**: Kontras input jelas saat diklik/fokus, tidak auto-scroll paksa di Inbox Admin, tombol **Hapus Chat**, dan tombol **Sudahi Chat** yang otomatis mengirim ucapan terima kasih.
- **Validasi Prefix Excel & Aturan Akses 1 Hari Kalender**: Kode lisensi modul lain langsung ditolak (`INVALID_MODULE_PREFIX`), dan koneksi internet wajib 1x per hari kalender saat file Excel pertama kali dibuka di hari tersebut (`AHA_OFFLINE_GRACE_DAYS = 1`).

![Tombol Aksi Portal, Log Gabungan & Harga, Promo & Bundling v1.2.0](public/screenshots/19-aksi-log-gabung-harga-promo-v120.svg)

---

## Katalog 4 Grup Utama

- **GEO LAB → Function Lab**:
  - **Transformasi Fungsi** (`AHA111` — *Tersedia*): Terhadap Sumbu X, Terhadap Sumbu Y, Terhadap Garis `x = h`, Terhadap Garis `y = k`.
  - **Rotasi Fungsi** (`AHA116` — *Tersedia*): Dengan Sudut `0°`, `90°`, `180°`, `270°`, `-90°`.
  - Modul baru yang ditambahkan admin melalui **Pengaturan → Modul & Prefix** otomatis memakai template Dashboard hijau emerald, logo resmi, 8 warna sheet, Gerbang Akses, panduan membuka blokir makro, dan nama tab sesuai prefix.
  - Sub-menu lainnya serta grup **MATRIX LAB**, **STAT LAB**, dan **QUIZ LAB** menampilkan penanda **"Dalam Proses Pengembangan"**.

---

## Database 10 Tab Google Sheets & `Code.gs v1.2.0`

Struktur Google Spreadsheet & Template Excel (`Template_Kosong_Database_AHA_MATH_LAB_v1.2.0.xlsx`) terdiri atas **10 tab** sinkron:
1. **`Lisensi`** *(16 kolom: `License_Key`, `Nama_Klien`, `Status`, `Expired_Date`, `Slot_1_ID`, `Slot_1_Info`, `Slot_2_ID`, `Slot_2_Info`, `Last_Seen`, `Allowed_Labs`, `Kode_Modul`, `Max_Slots`, `Extra_Slots_Json`, `Email_Klien`, `No_WhatsApp`, `Last_Reminder_At`)*
2. **`Pembelian`** *(30 kolom termasuk format `ORD.AHA-`, `Kode_Modul`, `Nama_Modul`, `Bukti_Bayar`, `File_Modul_Url`, `Order_Type`, `Target_License_Key`, `Extra_Slots`, `Promo_Code`, dan `Discount_Amount`)*
3. **`Log_Aktivitas`** *(5 kolom: `Waktu`, `License_Key`, `Device_ID`, `Device_Name`, `Hasil`)*
4. **`Histori_Penggunaan`** *(Tab ke-10, 9 kolom: `Waktu`, `License_Key`, `Nama_Klien`, `Kode_Modul`, `Status_Penggunaan`, `Device_ID`, `Device_Name`, `Slot_Digunakan`, `Keterangan`)*
5. **`Admin`** *(3 kolom RBAC: `Super Admin` & `Admin`)*
6. **`Pengaturan`** *(`app_version: v1.2.0`, `script_version: 1.2.0`, `license_action_menu_portal: true`, `unified_logs_page: true`, `pricing_promo_bundle_menu: true`, `site_config_json` terpecah/chunked, `vba_offline_grace_days: 1`, `prefix_excel_validation: true`, `excel_admin_password`, `role_permissions`, dll.)*
7. **`Referensi_Kode_Modul`** *(9 kolom referensi modul & status pengembangan yang tersinkron dinamis dengan katalog terbaru)*
8. **`Prefix_Lisensi`** *(hierarkis khusus Admin per sub-modul: `AHA` + 3 segmen alfanumerik `A–Z / 0–9` dari Modul Utama → Modul Induk → Sub Modul)*
9. **`Metode_Pembayaran`** *(multi-metode dengan kontrol tampil/sembunyi; Bank BCA `7640 7979 11 a/n Dominiscus Ponco Wibowo` aktif default)*
10. **`Chat_Pesan`** *(12 kolom: `Message_ID`, `Thread_ID`, `Sender_Role`, `Sender_Name` [default `Mas AHA (admin)`], `Visitor_Name`, `Visitor_Email`, `Visitor_WhatsApp`, `Text`, `Created_At`, `Read_By_Admin`, `Read_By_Visitor`, dan `Thread_Status`)*

![Database 10 Tab & Code.gs v1.2.0](public/screenshots/06-database-codegs-v210.svg)

---

## Panduan Pembaruan Google Apps Script (`Code.gs v1.2.0`)

1. Login sebagai **Super Admin**, buka menu **Pengaturan Lanjutan → Database & Code.gs**.
2. Pada panel **Script Google Apps Script (`Code.gs`)**, klik **Salin Code.gs** atau **Unduh Code.gs** (`v1.2.0`).
3. Buka Google Sheets database Anda → **Extensions > Apps Script**, tempel seluruh isi `Code.gs v1.2.0`, lalu simpan.
4. Jalankan fungsi **`setupDatabase`** agar seluruh **10 tab**, kunci pengaturan `app_version: v1.2.0` / `script_version: 1.2.0`, serta izin **MailApp** tersinkronisasi (langsung ter-commit via `SpreadsheetApp.flush()`); jalankan juga **`installExpiryReminderTrigger`** (opsional) untuk mengaktifkan pengingat otomatis H-14 harian.
5. Klik **Deploy > Manage deployments > Edit > New version > Deploy** (*Execute as: Me*, *Who has access: Anyone*) agar seluruh endpoint `Code.gs v1.2.0` aktif penuh.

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
