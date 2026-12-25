export interface VersionEntry {
  version: string;
  date: string;
  title: string;
  changes: string[];
}

export const APP_VERSION = 'v1.2.0';

export const VERSION_HISTORY: VersionEntry[] = [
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
