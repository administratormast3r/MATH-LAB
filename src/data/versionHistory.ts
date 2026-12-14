export interface VersionEntry {
  version: string;
  date: string;
  title: string;
  changes: string[];
}

export const APP_VERSION = 'v1.9.2';

export const VERSION_HISTORY: VersionEntry[] = [
  {
    version: 'v1.9.2',
    date: '2026-12-13',
    title:
      'Dukungan Username Berbasis Email & Enkripsi Password Aman (SHA-256) di Database Google Sheets',
    changes: [
      'Menambahkan dukungan login menggunakan Username atau Alamat Email pada halaman login dan manajemen pengguna.',
      'Menerapkan enkripsi hashing SHA-256 (serta pelindung fallback Base64/Salt) pada password di sisi klien dan server Google Apps Script (Code.gs v1.9.2), memastikan password di dalam database Google Spreadsheet tersimpan dalam bentuk kode terenkripsi dan tidak terlihat secara teks biasa (plain text).',
      'Memperbarui Code.gs v1.9.2 dan fungsi migrasi otomatis agar kredensial bawaan maupun baru otomatis ter-hash dengan aman.',
    ],
  },
  {
    version: 'v1.9.1',
    date: '2026-12-13',
    title:
      'Dukungan Pemendek Link (s.id/bit.ly), Perbaikan & Launcher Server Port 9510 Lokal, serta Upload Excel Interaktif di Menu LAB',
    changes: [
      'Menambahkan dukungan pemendek link (s.id, bit.ly, tinyurl.com, cutt.ly, dll.) pada Link Database Google Spreadsheet dan URL Web App Apps Script (/exec) lengkap dengan auto-resolve HTTP redirect follower agar pengiriman data metode POST tidak terpotong menjadi GET.',
      'Menyempurnakan konfigurasi server lokal port 9510 dengan dual-stack listening (localhost & 127.0.0.1), kartu pengujian ping kesehatan server di halaman Database, panduan troubleshooting pemetaan IPv6 Windows, serta launcher batch 1-klik Jalankan_Server_Lokal_Port_9510.bat.',
      'Menambahkan fitur "Upload Excel Anda & Terapkan VBA" pada menu LAB: pengguna dapat mengunggah file Excel interaktif (.xlsx, .xlsm, .xls) milik mereka sendiri; sistem otomatis menganalisis seluruh sheet, menyuntikkan sheet Dashboard modern ber-hyperlink, menyisipkan tombol kembali di setiap sheet, menyematkan sheet kontrol lisensi tersembunyi (VeryHidden) & proteksi password, serta menghasilkan skrip VBA (.bas) dan generator .XLSM (.vbs) otomatis.',
      'Memperbarui Google Apps Script (Code.gs v1.9.1) dengan pelacak redirect pada extractSpreadsheetId_, serta sinkronisasi Buku Panduan, galeri tangkapan layar, ekspor PDF, dan README.md.',
    ],
  },
  {
    version: 'v1.9.0',
    date: '2026-12-13',
    title:
      'Lisensi Per-Modul LAB (9 LAB), Menu Informasi Pengguna, Relokasi Tombol Lisensi, Urutan Menu & Tentang Aplikasi',
    changes: [
      'Menambahkan pengaturan aktivasi lisensi per modul LAB (GEO_LAB, MATRIX_LAB, FUNCTION_LAB, ALGEBRA_LAB, POLYNOM_LAB, CALCULUS_LAB, TRIGONO_LAB, VECTOR_LAB, STATPROB_LAB) pada filter, kartu, tabel, modal Tambah/Edit, Bulk Generator & Import CSV/Excel, Test API, Code.gs (Allowed_Labs), VBA Excel, serta ekspor PDF.',
      'Memindahkan tombol Bulk / Import dan + Tambah Lisensi ke dalam toolbar halaman Lisensi, serta mengganti pojok kanan atas bar utama menjadi menu Informasi Pengguna berisi informasi profil akun, Reset Password mandiri (Admin & Super Admin), pengaturan tema, dan tombol Keluar.',
      'Menyesuaikan urutan navigasi utama menjadi Lisensi, Pengguna, LAB, Log (di antara LAB dan Database), Database, dan Panduan.',
      'Menambahkan profil Tentang Aplikasi beserta kredit Pembuat & Pengembang: Dominicus Ponco Wibowo, S.Pd dan Antonius Seno Pratomo, S.Kom pada Buku Panduan, halaman Login, PDF Dokumentasi, dan README.md.',
      'Menyempurnakan Mode Edit Admin pada seluruh 9 workbook .xlsm (termasuk unlock seluruh sel ws.Cells.Locked = False dan fallback MSXML2.ServerXMLHTTP.6.0) agar akun Admin maupun Super Admin tetap dapat membuka dan mengedit seluruh sheet secara penuh.',
    ],
  },
  {
    version: 'v1.8.0',
    date: '2026-12-13',
    title:
      'Rebrand AHA MATH LAB, Tangkapan Layar Buku Panduan, serta 9 Suite Excel VBA (GEO, MATRIX, FUNCTION, ALGEBRA, POLYNOM, CALCULUS, TRIGONO, VECTOR & STATPROB LAB)',
    changes: [
      'Mengubah identitas aplikasi kembali secara menyeluruh menjadi AHA MATH LAB pada seluruh antarmuka, Code.gs (v1.8.0), ekspor PDF, server lokal port 9510, README.md, dan seluruh modul VBA Excel.',
      'Menghapus skrip generic MATH LAB dari menu LAB dan menggantikannya dengan 8 modul LAB VBA baru lengkap beserta sheet-sheet berumus Excel: MATRIX_LAB, FUNCTION_LAB, ALGEBRA_LAB, POLYNOM_LAB, CALCULUS_LAB, TRIGONO_LAB, VECTOR_LAB, dan STATPROB_LAB mendampingi GEO_LAB.',
      'Setiap modul LAB dilengkapi unduhan Excel Starter (.xls), Generator .XLSM Otomatis (.vbs), skrip VBA (.bas), sheet kontrol tersembunyi (VeryHidden) & terproteksi, Dashboard aplikasi modern, serta tombol Mode Edit Admin dengan login Username & Password aplikasi.',
      'Menambahkan galeri Tangkapan Layar Antarmuka interaktif (dengan fitur perbesar/zoom) pada halaman Buku Panduan dan menyertakan cuplikan visual pada ekspor PDF.',
    ],
  },
  {
    version: 'v1.7.0',
    date: '2026-12-13',
    title:
      'Bulk Generator & Import CSV/Excel (50 Lisensi), Relokasi Code.gs ke Database & Penambahan Menu LAB',
    changes: [
      'Menambahkan Wizard Bulk License Generator & Import CSV/Excel (.csv, .xlsx, .xls) hingga 50 lisensi sekaligus dengan pemetaan kolom, pratinjau edit inline, validasi duplikat, dan penyimpanan batch (bulk_add_licenses).',
      'Memindahkan panel script Google Apps Script (Code.gs) ke halaman Database agar pengelolaan koneksi & backend menyatu, serta mengganti nama menu Script menjadi LAB.',
      'Menambahkan modul GEO LAB di dalam menu LAB dengan 5 sheet berumus otomatis: 1. TRANSFORMASI TITIK, 2. TRANSLASI FUNGSI, 3. REFLEKSI FUNGSI (5 sub modul: x=h, y=k, titik pusat (0,0), x=y, x=-y), 4. DILATASI FUNGSI, dan 5. ROTASI FUNGSI (5 sub modul: sudut θ, 90°, 180°, 270°, -90°).',
    ],
  },
  {
    version: 'v1.6.0',
    date: '2026-12-12',
    title:
      'Auto-Sync 1 Menit, Push/Pull Database Top Bar & Login, Hak Akses Role Dinamis, Server Lokal Port 9510 & Ekspor Panduan PDF',
    changes: [
      'Menambahkan sinkronisasi otomatis ke database Google Sheets setiap 1 menit (60 detik) di latar belakang.',
      'Menambahkan tombol ikon Kirim Data dan Tarik Data ke database langsung di bar atas Dashboard dan halaman Login.',
      'Menambahkan pengaturan matriks hak akses setiap role (Super Admin & Admin) untuk menu dan aksi CRUD/ekspor di tab Pengguna.',
      'Menambahkan deteksi & koneksi otomatis server database saat aplikasi dimuat sehingga pengguna tidak perlu mengatur ulang database bila server sudah terhubung.',
      'Menyediakan mode server lokal di port 9510 (npm run dev:local, npm run preview, dan npm run start:local) serta memperbarui Code.gs, script VBA Excel, README.md, dan fitur Download Panduan & Dokumentasi PDF.',
    ],
  },
  {
    version: 'v1.5.0',
    date: '2026-12-12',
    title: 'Dashboard Aplikasi Excel 5 Fitur Math Lab, Proteksi & Sembunyikan Sheet AHA_MATH_LAB, serta Login Lokal',
    changes: [
      'Menyembunyikan (VeryHidden) dan memproteksi sheet AHA_MATH_LAB pada file download Excel (.xls & .xlsm) agar data lisensi tidak dapat dilihat maupun diedit pengguna.',
      'Menambahkan sheet pengganti utama bernama Dashboard dengan tampilan ala aplikasi modern (bilah navigasi, kartu status lisensi, kartu KPI, dan 5 tombol modul interaktif).',
      'Menyediakan 5 sheet fitur Math Lab siap pakai (1_Bank_Soal, 2_Kalkulator_Aljabar, 3_Geometri_Visual, 4_Statistika_Data, 5_Laporan_Nilai) lengkap dengan tombol Kembali ke Dashboard.',
      'Menambahkan tombol Masuk Lokal serta indikator status koneksi database dan pengaturan DB/GS tersembunyi di halaman login.',
    ],
  },
  {
    version: 'v1.4.0',
    date: '2026-12-12',
    title: 'CRUD Penuh Tabel Pengguna, Sinkronisasi Link DB di Code.gs & Tampilan Excel VBA',
    changes: [
      'Menyematkan link database Google Spreadsheet langsung ke dalam Code.gs (serta sinkronisasi otomatis bila link diubah di Pengaturan Database).',
      'Menambahkan fitur CRUD lengkap (Tambah, Cari, Edit Username/Password/Role, dan Hapus) langsung di tabel Manajemen Pengguna beserta endpoint update_user pada Code.gs.',
      'Menyesuaikan tata letak dan tampilan visual file Excel (.xls dan generator .xlsm) agar selaras dengan antarmuka AHA MATH LAB, termasuk pewarnaan status otomatis di sel C5:C9 dari script VBA.',
      'Menambahkan pratinjau tampilan sheet Excel langsung di Brankas Script VBA serta memperbarui buku panduan setiap role, tentang aplikasi, README.md, Code.gs, dan VBA script.',
    ],
  },
  {
    version: 'v1.3.0',
    date: '2026-12-12',
    title: 'Grafik Tren Bulanan, Kontras Dark Mode & Koneksi Default Langsung',
    changes: [
      'Menambahkan grafik statistik Recharts untuk memvisualisasikan tren aktivasi lisensi per bulan di dashboard utama.',
      'Menyempurnakan kontras warna dan transisi dark mode pada seluruh modal, form, dan tabel agar nyaman digunakan di malam hari.',
      'Menambahkan pengaturan Link Spreadsheet Database serta tombol download file Excel Starter & Generator .XLSM pada tab Script VBA.',
      'Memperbaiki error SpreadsheetApp.getUi() pada fungsi onOpen() di Code.gs agar aman dijalankan di semua konteks Apps Script.',
      'Menetapkan koneksi default langsung ke Google Spreadsheet dan Web App Google Apps Script AHA MATH LAB.',
      'Memperbarui buku panduan setiap role, tentang aplikasi, README.md, Code.gs, dan VBA script beserta riwayat versi.',
    ],
  },
  {
    version: 'v1.2.0',
    date: '2026-12-12',
    title: 'Ekspor PDF, Cetak Sertifikat, Bulk Print & CRUD Penuh',
    changes: [
      'Menambahkan ekspor laporan daftar lisensi dan log aktivitas ke format dokumen PDF.',
      'Menambahkan tombol Print PDF pada setiap kartu dan baris lisensi.',
      'Menambahkan pemilihan massal (checkbox) untuk Bulk Print PDF dan Bulk CRUD (Aktifkan, Blokir, Reset Slot, Hapus).',
      'Menambahkan modal Edit Data Lisensi lengkap serta menyederhanakan form Login hanya untuk Username dan Password.',
      'Menambahkan indikator status koneksi database di bar atas serta animasi halus dan efek hover interaktif.',
    ],
  },
  {
    version: 'v1.1.0',
    date: '2026-12-12',
    title: 'Rebranding AHA MATH LAB, RBAC & Brankas Script Tersembunyi',
    changes: [
      'Menetapkan identitas aplikasi menjadi AHA MATH LAB dengan latar belakang gambar arsitektural modern.',
      'Menerapkan kontrol akses role Super Admin dan Admin beserta menu manajemen pengguna.',
      'Menyembunyikan Code.gs dan menambahkan script VBA Excel khusus untuk Super Admin.',
      'Menambahkan tampilan Grid & Tabel, pembatasan 10 data per halaman, pengaturan masa berlaku lisensi, template kosong database, hapus log aktivitas, dan buku panduan.',
    ],
  },
  {
    version: 'v1.0.0',
    date: '2026-12-12',
    title: 'Rilis Awal PWA & Backend Google Sheets',
    changes: [
      'Membangun dashboard PWA (manifest.json, Service Worker, ikon Android/iOS) untuk manajemen lisensi maksimal 2 perangkat.',
      'Membuat backend REST API Google Apps Script (doGet/doPost) dengan endpoint verify, login, dan CRUD lisensi.',
      'Menyertakan simulator pengujian API Slot 1, Slot 2, dan penolakan perangkat ke-3.',
    ],
  },
];
