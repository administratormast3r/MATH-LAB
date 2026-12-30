export interface VersionEntry {
  version: string;
  date: string;
  title: string;
  changes: string[];
}

export const APP_VERSION = 'v1.8.0';

export const VERSION_HISTORY: VersionEntry[] = [
  {
    version: 'v1.8.0',
    date: '2026-12-30',
    title:
      'AHA MATH LAB v1.8.0 & Code.gs v1.8.0 — Popup Gagal Kirim Email Konfirmasi, Link Server Resmi di Portal Unduh Ulang & VBA v1.8.0',
    changes: [
      'Menambahkan popup peringatan jelas (dialog modal) saat pengiriman pesan konfirmasi pembayaran beserta file Excel & link download gagal dikirim (termasuk detail kesalahan, penanda apakah lisensi sudah aktif agar tidak duplikat, tombol Salin Pesan Manual, Kirim via WA, dan Kirim Ulang Email).',
      'Menyederhanakan tampilan Portal Unduh Ulang Modul (/unduh & /portal) dengan menghapus pencarian/label berbasis Order ID agar murni memakai verifikasi ganda Kode Lisensi + Email.',
      'Memperbaiki penyimpanan multi-sumber link file (Google Drive & Server Resmi sekaligus) pada kolom Pembelian.File_Modul_URL serta selalu menggabungkan link resmi dari tab Prefix_Lisensi pada endpoint buyer_redownload.',
      'Menambahkan bagian khusus "Link Unduh dari Server Resmi" (terpisah jelas dari Cadangan Google Drive) di Portal Unduh Ulang Modul lengkap dengan dukungan URL unduhan berparameter query.',
      'Memperbarui Google Apps Script (Code.gs v1.8.0), 4 flag pengaturan setupDatabase() pada Google Sheets 10 tab & Template_..._v1.8.0.xlsx, generator Excel VBA (.xlsm/.vbs/.bas) v1.8.0, tangkapan layar SVG baru (25-rilis-v180.svg), Buku Panduan, Ekspor PDF, dan README.md.',
    ],
  },
  {
    version: 'v1.7.0',
    date: '2026-12-29',
    title:
      'AHA MATH LAB v1.7.0 & Code.gs v1.7.0 — Keamanan Portal Unduh Ulang (Rate Limit & Log), Menu Pengaturan Portal & Unduh Otomatis',
    changes: [
      'Menambahkan menu khusus "Pengaturan → Portal Unduh Ulang" di dashboard Admin (dipisah dari Tampilan & Toko) untuk mengatur status aktif/nonaktif portal, unduh otomatis file Excel (.xlsm), izin lisensi kedaluwarsa, tampil/sembunyikan tautan arsip resmi, pintasan Perpanjang Lisensi, teks portal, serta kontrol keamanan.',
      'Menyempurnakan Portal Unduh Ulang Modul (/unduh & /portal) agar tidak menampilkan file apa pun sebelum pembeli memasukkan Email pembeli dan Kode Lisensi yang cocok, lalu langsung mengunduh otomatis file Excel VBA (.xlsm) setelah verifikasi berhasil.',
      'Menambahkan pembatasan percobaan verifikasi gagal (rate limiting anti-brute force, default 5x gagal / 15 menit via CacheService di Code.gs v1.7.0 + hitung mundur sisi browser) pada Portal Unduh Ulang Modul.',
      'Menambahkan pencatatan log unduh ulang (berhasil, gagal, dibatasi, dan ditolak) ke tab Log_Aktivitas (Device_ID: PORTAL-UNDUH) dengan email disamarkan serta panel "Riwayat Unduh Ulang Terbaru" di Pengaturan → Portal Unduh Ulang.',
      'Memperbarui Code.gs v1.7.0 (endpoint get_redownload_logs, rate limit & logging handleBuyerRedownload_), setupDatabase() Spreadsheet 10 tab & Template_..._v1.7.0.xlsx, generator Excel VBA (.xlsm/.vbs/.bas) v1.7.0, tangkapan layar SVG baru (24-rilis-v170.svg), Buku Panduan, Ekspor PDF, dan README.md.',
    ],
  },
  {
    version: 'v1.6.0',
    date: '2026-12-28',
    title:
      'AHA MATH LAB v1.6.0 & Code.gs v1.6.0 — Portal Unduh Ulang Pembeli, Backup Manual Google Sheets, Panel Kesehatan Sistem & Sinkronisasi Versi Code.gs',
    changes: [
      'Menambahkan Portal Pembeli "Unduh Ulang Modul" (rute bersih /unduh & tab di /pesan) dengan verifikasi ganda Kode Lisensi + Email pembeli untuk mengunduh ulang file modul (.xlsm/.xlsx/.zip) dari Google Drive atau Server Resmi tanpa membuka data pesanan pengguna lain.',
      'Menambahkan tombol "Backup Sekarang" manual pada menu Database Admin yang membuat salinan Google Spreadsheet bertanda waktu ke folder Google Drive AHA_MATH_LAB_Backups dan mencatat waktu serta tautan backup terakhir di tab Pengaturan.',
      'Menambahkan Panel Kesehatan Sistem & Sinkronisasi Versi Code.gs di menu Database Admin untuk memantau keselarasan versi aplikasi vs Code.gs live, kelengkapan 10 tab Google Sheets, sisa kuota MailApp, dan status sinkronisasi penyimpanan file modul permanen di Server Resmi.',
      'Memperkuat penyimpanan file modul Server Resmi agar salinan utama tersimpan permanen di luar public_html dan otomatis memulihkan folder public_html/modul beserta file penjaga (.htaccess & index.html) saat deploy ulang.',
      'Menyempurnakan Excel VBA (.xlsm) dengan sheet panduan Panduan_Unblock saat makro belum dibuka, kolom password admin bertopeng (****) dengan tombol Lihat/Tutup, dan penghapusan tombol unduh ganda pada template email HTML.',
      'Memperbarui Code.gs v1.6.0, Template Database 10 tab (v1.6.0), tangkapan layar SVG baru (23-rilis-v160.svg), Buku Panduan, Ekspor PDF, sitemap/llms.txt, dan README.md.',
    ],
  },
  {
    version: 'v1.5.0',
    date: '2026-12-28',
    title:
      'AHA MATH LAB v1.5.0 & Code.gs v1.5.0 — Aktivasi Lisensi Manual di Excel, Perbaikan Tombol Ganti Lisensi, Anti-Duplikat Lisensi, Nama Server Netral & Hapus Tambah Slot',
    changes: [
      'Menghilangkan nama penyedia server pihak ketiga dari seluruh antarmuka, pesan status, notifikasi, dan panduan menjadi penamaan netral "Server Resmi" / "Server".',
      'Memperbaiki duplikasi pembuatan kode lisensi saat menekan "Konfirmasi & Terbitkan Lisensi" dengan guard klik-ganda sinkron, pengurutan upload file sebelum pencatatan lisensi baru, serta LockService & validasi idempoten pada Code.gs v1.5.0.',
      'Mengubah file Excel VBA (.xlsm / .vbs) hasil email, unduhan, maupun upload server agar tidak mengisi otomatis kode lisensi sehingga pembeli wajib memasukkan kode lisensi miliknya sendiri.',
      'Memperbaiki tombol "Ganti Lisensi" di Dashboard Excel VBA (serta tombol "Mode Admin") dengan membuka proteksi struktur workbook (ThisWorkbook.Unprotect) sebelum menampilkan sheet Gerbang_Akses, menghentikan jam digital sementara, dan mengosongkan kolom input lisensi.',
      'Menghapus opsi & UI "Tambah Slot Perangkat" pada halaman Harga, alur Perpanjang Masa Aktif, pengaturan harga, dan panduan (tetap kompatibel untuk membaca riwayat pesanan lama).',
      'Memperbarui Code.gs v1.5.0, penanda pengaturan setupDatabase() (Spreadsheet 10 tab & Template_..._v1.5.0.xlsx), generator kode VBA Excel, tangkapan layar baru (22-rilis-v150.svg), Buku Panduan, Ekspor PDF, dan README.md.',
    ],
  },
  {
    version: 'v1.4.0',
    date: '2026-12-26',
    title:
      'AHA MATH LAB v1.4.0 & Code.gs v1.4.0 — Warna Status Pesanan Mode Gelap, Sidebar Terbuka Penuh, VBA Auto-Terap ke Excel, Mode Admin Ringkas & 2 Tabel Log Terpisah',
    changes: [
      'Menajamkan warna kartu status pesanan (Dikonfirmasi emerald, Pembayaran Valid teal, Menunggu Konfirmasi Admin amber, Ditolak rose, Menunggu Pembayaran slate) serta menetralkan teks & border dalam kartu agar kontras optimal pada mode terang maupun mode gelap.',
      'Menampilkan side menu secara utuh sejak tampilan awal (sidebar terbuka dan grup Pengaturan serta Pengaturan Lanjutan langsung terekspos tanpa tersembunyi/diminimize).',
      'Menghubungkan tombol "Generate Code VBA (.bas)" di Brankas Modul Lab agar selain mengunduh file .bas juga otomatis menerapkan kode VBA terbaru ke seluruh file Excel (.xlsm / .vbs) yang diunduh maupun dikirim lewat email saat konfirmasi pesanan.',
      'Menyederhanakan tombol aksi Excel saat Mode Admin (menyembunyikan tombol Mode Admin & Ganti Lisensi sehingga hanya tampil Mode User & Kunci), serta menambahkan popup InfoModeAktif saat lencana Mode Admin (Akses Penuh) diklik untuk menampilkan status mode, hak edit, proteksi sheet, dan status lisensi.',
      'Memisahkan halaman Log Lisensi & Aktivitas menjadi 2 tabel yang jelas berbeda secara default: Tabel 1 Log Lisensi (tema hijau emerald, Histori_Penggunaan per kode lisensi) dan Tabel 2 Log Aktivitas (tema biru langit, Log_Aktivitas kronologis verifikasi perangkat) dengan tab fokus opsional.',
      'Memperbarui Code.gs v1.4.0, penanda pengaturan setupDatabase() (Spreadsheet 10 tab & Template_..._v1.4.0.xlsx), tangkapan layar SVG (Gambar 6 & Gambar 21), Buku Panduan, Ekspor PDF, llms.txt, Service Worker, dan README.md.',
    ],
  },
  {
    version: 'v1.3.0',
    date: '2026-12-26',
    title:
      'AHA MATH LAB v1.3.0 & Code.gs v1.3.0 — Email HTML Bertabel, Clean URL, Konfirmasi & Terbitkan Lisensi 1 Tombol, Pencerminan / Refleksi Fungsi, serta Menu Aksi Pengguna',
    changes: [
      'Memperbarui label input bukti transfer menjadi "No. Rekening penerima / Nomor Referensi / Jam Transfer *" dan menyederhanakan notifikasi kirim bukti bayar menjadi "Bukti bayar terkirim. Email konfirmasi dikirim ke [email pembeli].".',
      'Merancang ulang seluruh email pembeli dan admin di Google Apps Script (Code.gs v1.3.0) menggunakan template HTML bermerek hijau emerald (#064E3B) lengkap dengan tabel rapi, kotak kode lisensi/pesanan, dan footer resmi.',
      'Menghapus tombol "Draft Email Manual" di halaman Pesanan serta menggabungkan tombol "Konfirmasi Pesanan" dan "Terbitkan Lisensi" menjadi 1 tombol "Konfirmasi & Terbitkan Lisensi".',
      'Memperbaiki widget Chat Pengunjung agar pengunjung baru tanpa riwayat diarahkan mengisi identitas terlebih dahulu sebelum kalimat pembuka otomatis ditampilkan.',
      'Menambahkan informasi Paket Bundling otomatis, Tambah Slot Perangkat, dan fitur interaktif "Cek Kode Promo" pada halaman Harga publik.',
      'Mengaktifkan Clean URL routing untuk seluruh halaman publik (/beranda, /modul, /katalog, /harga, /panduan, /pesan) lengkap dengan aturan .htaccess dan sitemap.xml terbaru.',
      'Mengubah nama modul induk "Transformasi Fungsi" menjadi "Pencerminan / Refleksi Fungsi" di seluruh antarmuka, kode, generator Excel/VBA, tangkapan layar, PDF, Code.gs, dan dokumentasi (kode kunci AHA111 tetap kompatibel).',
      'Memindahkan informasi Versi Aplikasi serta ikon Tarik Data & Kirim Data (ikon saja) ke header atas Admin menggantikan kolom pencarian lisensi, dan membersihkannya dari bagian bawah sidebar.',
      'Menggabungkan tombol aksi pada tabel Pengguna menjadi 1 tombol dropdown "Aksi ▾" berbasis portal anti-terpotong, menyelaraskan seluruh judul halaman Pengaturan dengan nama sidebar, serta memperluas hak akses RBAC untuk semua role.',
    ],
  },
  {
    version: 'v1.2.0',
    date: '2026-12-25',
    title:
      'AHA MATH LAB v1.2.0 & Code.gs v1.2.0 — Tombol Aksi Anti-Terpotong, Gabungan Log Lisensi & Aktivitas, serta Menu Harga, Promo & Bundling',
    changes: [
      'Menggabungkan seluruh tombol aksi pada setiap kartu (Grid) dan baris (Tabel) di halaman Produk & Lisensi menjadi 1 tombol "Aksi" berbasis React Portal (position: fixed) yang otomatis menyesuaikan posisi viewport sehingga tidak pernah terpotong di tampilan Grid maupun Tabel scroll horizontal.',
      'Menggabungkan menu Log Lisensi dan Log Aktivitas menjadi 1 halaman terpadu "Log Lisensi & Aktivitas" dengan navigasi tab yang bersih dan tetap mempertahankan tombol hapus per baris, hapus per kode lisensi, hapus semua, serta ekspor PDF.',
      'Mengganti nama menu "Promo, Bundel & +Slot" menjadi "Harga, Promo & Bundling" serta memindahkan seluruh pengaturan Harga (judul/subjudul/catatan harga, opsi durasi tahun, harga per modul induk, dan skema paket lisensi) dari Tampilan & Toko ke dalam menu ini.',
      'Memperbarui Google Apps Script (Code.gs v1.2.0), penanda konfigurasi setupDatabase(), template & backup Excel 10 tab (v1.2.0), Buku Panduan, tangkapan layar SVG (Gambar 19), PDF, dan README.md.',
    ],
  },
  {
    version: 'v1.1.0',
    date: '2026-12-25',
    title:
      'Rilis Bersih AHA MATH LAB v1.1.0 & Code.gs v1.1.0 — Sinkronisasi Lihat Log & Log Lisensi, Tombol Hapus per Baris, serta Sheet Excel Sesuai Modul & Prefix',
    changes: [
      'Menyelaraskan popup "Lihat Log" di halaman Produk & Lisensi agar menampilkan status (Sudah Digunakan / Belum Digunakan), jumlah slot, perangkat, kode modul, dan daftar baris yang sama persis dengan halaman Log Lisensi.',
      'Menambahkan tombol "Hapus" pada setiap baris di halaman Log Lisensi (baik data Histori_Penggunaan maupun fallback Log_Aktivitas, di daftar utama, modal Detail Slot, dan popup Lihat Log).',
      'Menyesuaikan pembuatan sheet file Excel hasil unduhan (.xlsm, gabungan/bundel, template .xlsx, dan Generator .vbs) agar tab sheet dan pencocokan modul langsung mengikuti pengaturan Modul Induk, Sub-Sub Modul, dan Prefix pada halaman Modul & Prefix.',
      'Menyetel ulang versi Aplikasi Web dan Google Apps Script (Code.gs) kembali menjadi v1.1.0 / 1.1.0 serta menghapus seluruh riwayat versi sebelumnya agar dokumentasi, template database 10 tab, dan buku panduan bersih dan konsisten.',
    ],
  },
];
