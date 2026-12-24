export interface VersionEntry {
  version: string;
  date: string;
  title: string;
  changes: string[];
}

export const APP_VERSION = 'v2.11.0';

export const VERSION_HISTORY: VersionEntry[] = [
  {
    version: 'v2.11.0',
    date: '2026-12-24',
    title:
      'Keamanan VBA Offline 7 Hari & Anti-Salin Sheet, Perpanjangan Mandiri + Slot Perangkat, Kode Promo & Bundel, Riwayat Perangkat, Pengingat WA/Email H-14 & Dasbor Ringkas',
    changes: [
      'Memperketat keamanan Excel VBA (.xlsm & .vbs): toleransi verifikasi offline 7 hari lalu wajib verifikasi online Google Sheets, tanda tangan integritas (B14) & deteksi jam mundur, FormulaHidden = True, relock sel otomatis saat Save (Workbook_BeforeSave), serta kunci Structure workbook + blokir salin/pindah sheet (SheetBeforeRightClick, SheetSelectionChange, SheetDeactivate).',
      'Mempertahankan penyimpanan Template Excel Kustom tetap lokal privat di IndexedDB browser tanpa unggahan cloud, tetap otomatis mendapatkan seluruh proteksi VBA v2.11.0.',
      'Menambahkan portal Perpanjang / +Perangkat mandiri di halaman beranda toko: pembeli cukup memasukkan kode lisensi untuk memperpanjang masa berlaku (1–3 tahun) atau menambah slot perangkat (+1 s.d. +5 perangkat), lengkap dengan integrasi checkout dan penambahan otomatis Expired_Date serta Max_Slots saat dikonfirmasi admin.',
      'Menambahkan sistem Kode Promo Diskon (persen maupun nominal) dan Paket Bundel Otomatis (mulai 2+ & 3+ modul) beserta tarif per tambahan slot perangkat yang dapat dikelola langsung dari menu Pengaturan → Tampilan & Toko → Cara Pesan & Bayar.',
      'Menghadirkan modal Detail Perangkat & Riwayat Aktivasi per kunci lisensi (Slot 1, Slot 2, dan Extra Slot 3..N dengan 1-klik reset + linimasa log), tombol pengingat langsung via WhatsApp dan Email pada kartu/tabel lisensi, strip peringatan H-14 di dasbor dengan trigger email otomatis Code.gs v2.11.0 (installExpiryReminderTrigger), serta penyederhanaan sidebar via menu Pengaturan Lanjutan.',
      'Memperbarui Google Apps Script (Code.gs v2.11.0), Template & Backup Google Spreadsheet 9 tab v2.11 (Lisensi 16 kolom, Pembelian 30 kolom), Buku Panduan + tangkapan layar Gambar 15, ekspor PDF, dan README.md.',
    ],
  },
  {
    version: 'v2.10.0',
    date: '2026-12-24',
    title:
      'Template Modul Otomatis & Upload Excel Kustom Lossless OOXML, Popup Gerbang Akses HTML5 Modern + Logo Resmi, Bebas Error ActiveX, Pemisahan Modul VBA < 64 KB & Penghapusan Test API',
    changes: [
      'Menghapus menu dan halaman Test API dari antarmuka dashboard agar navigasi admin lebih ringkas dan fokus pada operasional lisensi, pesanan, modul, chat, log, dan database.',
      'Menambahkan pembuat Template Otomatis (.xlsx) di Modul LAB → Upload Excel Anda & Terapkan VBA yang langsung membentuk sheet Dashboard beserta sheet untuk setiap sub modul yang diatur di Pengaturan → Modul & Prefix (dengan deteksi otomatis via AHA_TEMPLATE_META).',
      'Menerapkan injeksi OOXML lossless saat mengunggah Excel interaktif pengguna ke .xlsm sehingga seluruh rumus, nilai sel, format, border, warna, shape, dan grafik tetap utuh — header hero ditempatkan di baris 1–21 dan isi pengguna di baris 22+ hanya diberi bingkai BorderAround tanpa tertutup kotak putih penutup, serta tersedia tombol "Hapus (Kembali Default)" di Katalog 4 LAB maupun daftar template aktif.',
      'Menghapus komponen biner MSForms UserForm dari file unduhan langsung .xlsm untuk menghilangkan permanen popup peringatan Windows "The ActiveX Designer\'s Type Information does not match what was saved", sekaligus tetap mempertahankan MSForms UserForm native pada Generator Excel VBA (.vbs).',
      'Menghadirkan Popup Gerbang Akses HTML5 Modern 2-tab (Aktivasi Lisensi & Login Admin) via mshta.exe dengan logo resmi gelas kimia AHA MathLab, tombol Tempel/Bersihkan, Lihat/Sembunyikan Password, validasi inline, pintasan Enter/Esc, serta menghapus teks petunjuk password default pada tab Login Admin.',
      'Memecah kode VBA menjadi dua modul terpisah (< 64 KB per modul: Mod_AHA_Sheet dan Mod_AHA_Gate), menempatkan deklarasi variabel modul di bawah Option Explicit sebelum prosedur Sub/Function, serta memperbaiki proteksi Tab.Color agar Workbook_Open terkompilasi dan berjalan tanpa error.',
      'Memperbarui Google Apps Script (Code.gs v2.10.0), Template & Backup Database Google Spreadsheet 9 tab (v2.10 dengan sinkronisasi dinamis katalog & Chat_Pesan), Buku Panduan + tangkapan layar SVG baru (Gambar 14 & pembaruan Gambar 6), ekspor PDF, serta README.md v2.10.0.',
    ],
  },
  {
    version: 'v2.9.0',
    date: '2026-12-24',
    title:
      'Menu Pengaturan Ringkas (3 Item), Status Google Sheets Ikon-Only di Header, Hapus Alamat Kantor, Sinkron Penuh Sheets, Prefix Alfanumerik AHA & Chat Footer',
    changes: [
      'Menyederhanakan grup menu Pengaturan di sidebar & drawer mobile dari 9 item menjadi 3 item ringkas: "Tampilan & Toko" (tab horizontal: Umum & Brand, Logo & Gambar, Tampilan & Harga, Cara Pesan & Bayar, Halaman Info, Dashboard Admin), "Modul & Prefix" (tab horizontal: Modul & Sub-Sub, Prefix Lisensi), dan "Database".',
      'Memindahkan indikator status "Google Sheets Aktif" dari kartu besar di footer sidebar ke bar atas (header) dalam bentuk tombol ikon ringkas dengan tooltip & aria-label interaktif (tetap tampil di desktop maupun mobile).',
      'Menghapus kolom dan tampilan "Alamat Kantor / Instansi" dari Pengaturan Kontak, nilai default Kontak, serta jendela Kontak publik agar informasi kontak lebih ringkas dan fokus pada telepon, WhatsApp, email, jam operasional, dan kontak tambahan dinamis.',
      'Menyimpan seluruh pengaturan situs (siteConfig terpecah/chunked di tab Pengaturan + sinkronisasi otomatis ke Metode_Pembayaran, Prefix_Lisensi, dan Referensi_Kode_Modul) serta statistik pengunjung (get_visitor_stats & record_visit) langsung di Google Sheets.',
      'Menyelaraskan format prefix kode lisensi menjadi AHA + 3 segmen alfanumerik (huruf A–Z / angka 0–9) dari Modul Utama + Modul Induk + Sub Modul (contoh: AHA111-XXXX-XXXX atau AHAGTX-XXXX-XXXX) yang otomatis tersinkron ke seluruh fitur.',
      'Menambahkan tombol tutup (×) pada widget mengambang Chat Admin dan menempatkan tombol Chat Admin di dalam footer (mengembalikan jarak normal footer) agar teks Masuk Admin tidak pernah tertutup.',
      'Memperbarui Google Apps Script (Code.gs v2.9.0), Template & Backup Google Spreadsheet 9 tab (v2.9), Buku Panduan + tangkapan layar SVG baru (Gambar 13), ekspor PDF, serta README.md v2.9.0.',
    ],
  },
  {
    version: 'v2.8.0',
    date: '2026-12-24',
    title:
      'UserForm Interaktif Tertanam di .XLSM, Panduan Anti-Blokir Makro, Prefix Hierarki Per Modul Utama, Kontak Terstruktur, Harga Per Modul Induk, Chat Pengunjung ke Admin & DB 9 Tab',
    changes: [
      'Menyematkan MSForms UserForm interaktif 2-tab (frmGerbangAkses) langsung ke dalam binari xl/vbaProject.bin pada seluruh file Download Excel (.xlsm) sehingga pop-up identik dengan Generator Excel VBA (header hijau emerald, tab Aktivasi Lisensi & Login Admin, tampilkan password, status inline, dan Zoom 100% <-> 125%) dengan judul jendela "AHA MATH LAB - Gerbang Akses Interaktif" (bukan UserForm1).',
      'Menambahkan panduan visual menarik cara membuka blokir makro (4 langkah: Tutup Excel -> Klik kanan Properties -> centang Unblock -> buka ulang & klik Enable Content + tips Trusted Locations) di semua file Excel hasil download (sel statis Gerbang_Akses maupun shape VBA dan custom uploader).',
      'Menghapus pengaturan Password Admin Excel dari menu Prefix Lisensi (kini terpusat di Pengaturan -> Umum & Brand dan Database) serta menambahkan tombol "Simpan Password" tersendiri untuk menyimpan password Admin Excel VBA langsung.',
      'Merombak tab Prefix Lisensi menjadi satu kesatuan hierarki terpadu: Modul Utama -> Modul Induk -> Sub Modul, lengkap dengan tombol Minimize/Perbesar per Modul Utama (serta Minimize/Buka Semua), dan menyinkronkan prefix kode lisensi di halaman Modul & Sub-Sub.',
      'Menambahkan editor terstruktur Informasi Kontak Resmi (No. Telepon, WhatsApp, Email Resmi, Jam Operasional, Alamat Kantor, serta daftar informasi kontak tambahan dinamis) yang tampil sebagai kartu interaktif pada jendela Kontak.',
      'Menambahkan pengaturan Harga Per Modul Induk yang dijual di tab Tampilan & Harga dan menampilkannya secara terpisah per modul di bagian Harga beranda toko.',
      'Menambahkan fitur Chat Pengunjung ke Admin AHA-MathLab (widget floating Chat Admin di beranda + Inbox Chat Pengunjung dengan badge pesan belum dibaca di dashboard admin) yang tersinkron dengan tab baru Chat_Pesan.',
      'Memperbarui Google Apps Script (Code.gs v2.8.0), Template & Backup Google Spreadsheet 9 tab (v2.8), Buku Panduan + 2 tangkapan layar SVG baru, serta README.md v2.8.0.',
    ],
  },
  {
    version: 'v2.7.0',
    date: '2026-12-23',
    title:
      'Excel Mode Admin Langsung (.xlsm), UserForm Interaktif 2-Tab, Sinkronisasi Password Admin Web-Excel, Siklus Tahunan & Auto-Unblock Makro',
    changes: [
      'Menghapus tombol terpisah Buka Blokir Makro (.bat): pembersihan blokir Mark-of-the-Web (Zone.Identifier) kini otomatis dijalankan langsung di dalam Generator Excel VBA, disertai perbaikan syntax VBScript/VBA (ASh, GetDeviceId, LCase, pembatasan baris sambungan _), struktur OOXML (workbookPr & sheetPr codeName), dan penghapusan proteksi VBA korup serta path MSO.DLL kaku.',
      'Menetapkan password Admin bawaan di Excel VBA menjadi admin123456 dan menambahkan pengaturan Password Admin Excel di menu Pengaturan (Umum & Brand, Prefix & Password Excel, serta Database) agar Admin dapat mengubah atau me-reset-nya kapan saja, sekaligus tetap mendukung verifikasi online ke Google Apps Script (action: login).',
      'Menghapus pilihan masa berlaku lisensi di bawah 1 tahun (30, 90, 180 hari) pada modal Tambah Massal dan Pengaturan Database — seluruh siklus lisensi resmi AHA MATH LAB kini berbasis tahunan (1, 2, 3 Tahun, hingga Selamanya).',
      'Menambahkan tombol "Excel Mode Admin (.xlsm)" pada setiap modul induk di menu Modul LAB untuk membuat file Excel yang langsung terbuka dalam Mode Edit Admin penuh tanpa memasukkan password, dengan seluruh kode VBA tetap aktif.',
      'Menyeragamkan nama tombol menjadi "Generator Excel VBA" di seluruh aplikasi serta meningkatkan UserForm frmGerbangAkses menjadi dialog interaktif 2-tab (Aktivasi Lisensi & Login Admin dengan fitur Tampilkan password, status inline, dan Zoom 100% <-> 125%).',
      'Memperbarui Google Apps Script (Code.gs v2.7.0), Template & Backup Database Google Spreadsheet 8 tab (v2.7), penghitung pengunjung website real (/api/visitors), Buku Panduan + tangkapan layar SVG baru, ekspor PDF, serta README.md v2.7.0.',
    ],
  },
  {
    version: 'v2.6.0',
    date: '2026-12-23',
    title:
      'Perbaikan UserForm Anti-Terpotong & Perbesar, Download Langsung .XLSM, Pengiriman Instan .XLSM Saat Konfirmasi Pembayaran, Dashboard Hijau + 8 Warna Sheet, serta Code.gs & Spreadsheet v2.6.0',
    changes: [
      'Memperbaiki pop-up UserForm frmGerbangAkses (via .vbs) agar berukuran lebih luas (472x378 pt), mendukung WordWrap penuh, auto-fit DPI Windows sehingga tidak terpotong, serta dilengkapi tombol "Perbesar Tampilan (+) / Ukuran Normal (-)" berbasis Zoom 100% <-> 125%.',
      'Menerapkan Dashboard tema hijau emerald (selaras warna website), logo resmi AHA MathLab offline, 8 variasi warna tab & tema tiap sheet Sub Judul, gambar kartu sesuai topik, indikator mode "PENGGUNA LISENSI", bar info live (pengguna, lisensi, masa aktif, status, perangkat), serta menghilangkan teks nyasar di pojok kiri atas untuk seluruh modul induk.',
      'Menambahkan tombol "Download Excel (.xlsm)" langsung (VBA, logo & Dashboard tertanam tanpa harus menjalankan .vbs) di halaman Modul LAB, modal Tambah Lisensi, modal Unduh Excel Lisensi, dan Manajemen Pesanan — tombol .vbs tetap tersedia untuk membangun pop-up grafis UserForm di Excel Windows.',
      'Menyederhanakan pengiriman file .xlsm ke pembeli: saat admin menekan "Konfirmasi Pesanan", tersedia opsi aktif default "Langsung kirim lisensi & file Excel VBA (.xlsm) ke pembeli" sehingga begitu pembayaran dikonfirmasi, file .xlsm langsung ter-generate dan terkirim ke email pembeli dalam 1 langkah.',
      'Memperbarui Google Apps Script (Code.gs v2.6.0) dan template/backup database Google Spreadsheet 8 tab (Template_Kosong_Database_AHA_MATH_LAB_v2.6.xlsx) dengan kunci pengaturan baru (vba_module_version, direct_xlsm_enabled, userform_resizable), pengembalian daftar nama lampiran (attachments_names), serta sinkronisasi Buku Panduan, tangkapan layar SVG baru, ekspor PDF, dan README.md v2.6.0.',
    ],
  },
  {
    version: 'v2.5.0',
    date: '2026-12-22',
    title:
      'File Excel VBA Asli (.xlsm) Tertanam Langsung, Perbaikan Pengiriman Email & Diagnostik, Tombol Aksi Modul LAB di Bawah, dan Menu Tampilan Toko di Pengaturan Sidebar',
    changes: [
      'Menyematkan binari proyek VBA asli (xl/vbaProject.bin) ke dalam seluruh file Excel yang diunduh (Modul LAB per-sheet, Modal Tambah Lisensi, Modal Unduh Excel Lisensi, Custom Excel Uploader _With_Dashboard.xlsm, serta lampiran email konfirmasi pesanan admin) sehingga berformat .xlsm siap pakai tanpa perlu impor modul .bas secara manual.',
      'Memindahkan tombol "Aksi" dan menu aksinya di halaman Modul LAB agar muncul tepat di bawah tiap item modul, bukan di sisi kanan.',
      'Memindahkan seluruh tab Pengaturan Tampilan Toko (Umum & Brand, Logo & Gambar, Tampilan & Harga, Modul & Sub-Sub, Cara Pesan & Bayar, Halaman Info, Prefix Lisensi Admin, dan Dashboard Admin) langsung ke dalam grup menu Pengaturan di sidebar desktop & drawer mobile.',
      'Memperbaiki alur pengiriman email di Google Apps Script (Code.gs v2.5.0) dengan verifikasi izin MailApp saat setupDatabase/testEmailSetup, fallback GmailApp & retry tanpa lampiran jika terkendala ukuran, auto-upsert baris order agar email bukti bayar/validasi tidak gagal "Order tidak ditemukan", endpoint test_email & resend_order_email, tombol Kirim Ulang Email di Manajemen Pesanan, panel Uji Kirim Email di menu Database, serta laporan status pengiriman email yang akurat di layar pembeli.',
    ],
  },
  {
    version: 'v2.4.0',
    date: '2026-12-22',
    title:
      'Menu Pengaturan Sidebar, 1 Tombol Aksi Modul LAB, Klien & Instansi + Siklus Tahun, Unduh Excel VBA Langsung, ORD.AHA-, Notifikasi Dual Admin & Terbitkan Lisensi + Excel VBA',
    changes: [
      'Menyederhanakan tombol aksi di menu Modul LAB menjadi 1 tombol dropdown "Aksi ▾" per baris (Download Excel .xlsx, VBA .bas, Generator .vbs, Lihat & Salin Kode VBA) serta menghapus tab arsip "Suite 9 Lab Lama".',
      'Membuat grup menu "Pengaturan" di sidebar dan drawer mobile yang berisi sub-menu "Tampilan & Toko", "Modul & Sub-Sub", dan "Database".',
      'Menambahkan input terpisah Nama Klien dan Asal Sekolah/Instansi serta kontrol siklus masa berlaku per tahun (1–5 Tahun, Selamanya, dan stepper custom 1–20 tahun) pada modal Tambah & Edit Lisensi.',
      'Menambahkan panel unduh langsung file Excel VBA (.xlsx / .bas / .vbs) setelah lisensi dibuat serta tombol "Excel VBA" di kartu dan tabel menu Produk & Lisensi untuk setiap lab yang aktif.',
      'Mengubah format kode pemesanan dari ORD-... menjadi ORD.AHA-<YYYYMMDD><8_HURUF_ACAK> dan menambahkan kartu "Bukti Hasil Pemesanan Resmi" lengkap dengan tombol unduh PDF serta pengiriman email otomatis ke pembeli.',
      'Mengirimkan notifikasi email pesanan baru dan lampiran bukti pembayaran secara otomatis ke dua email admin sekaligus: admin@aha-mathlab.com dan poncow@aha-mathlab.com.',
      'Memecah proses admin di Manajemen Pesanan menjadi 2 tombol: "Konfirmasi Pesanan" (status Pembayaran Valid + kirim pesan validasi ke pembeli) dan "Terbitkan Lisensi" (kode kustom/otomatis, siklus tahun, serta pembuat file Excel VBA yang langsung dikirim sebagai lampiran ke email pembeli).',
      'Memperbarui Google Apps Script (Code.gs v2.4.0), template database Google Spreadsheet 8 tab v2.4, Buku Panduan, galeri tangkapan layar (.svg), ekspor PDF, dan README.md v2.4.0.',
    ],
  },
  {
    version: 'v2.3.0',
    date: '2026-12-22',
    title:
      'Editor Modul & Sub-Sub Topik, Multi Metode Pembayaran (Toggle Tampil), Pengaturan Tentang/Profil/Kontak/Privasi/Ketentuan, Hak Akses Baru & Code.gs v2.3.0',
    changes: [
      'Menambahkan editor lengkap "Modul & Sub-Sub" di Pengaturan Tampilan & Toko agar Admin dapat menambah, mengubah, menghapus, serta mengatur status (Tersedia / Dalam Proses Pengembangan) untuk lab utama, sub-menu, modul, hingga sub-sub topik (seperti Terhadap Sumbu X atau Dengan Sudut 90°) secara langsung.',
      'Menambahkan dukungan multi-metode pembayaran (Bank BCA aktif default, plus preset Bank Mandiri, Bank BRI, Bank BNI, QRIS, DANA, GoPay, OVO, dan tambah/hapus metode kustom) lengkap dengan centang "Tampil di Toko & Checkout" agar Admin bebas menentukan metode mana saja yang muncul.',
      'Menambahkan pengaturan halaman "Tentang" di dalam tab Halaman Info bersama Profil, Kontak, Privasi, dan Ketentuan (5 halaman info terintegrasi di footer beserta tombol Download Panduan PDF pada tab Tentang).',
      'Menghapus tautan "Buka versi halaman penuh" pada modal informasi di halaman awal toko.',
      'Memperbarui matriks hak akses setiap role (Super Admin & Admin) dengan 3 izin baru: can_manage_catalog (Kelola Modul & Sub-Sub Topik), can_manage_payments (Kelola Metode Pembayaran & Tampil), dan can_manage_info_pages (Kelola Tentang, Profil, Kontak, Privasi & Ketentuan).',
      'Memperbarui Google Apps Script (Code.gs v2.3.0) dan template database Google Spreadsheet (Template_Kosong_Database_AHA_MATH_LAB_v2.3.xlsx) menjadi 8 tab (+ Metode_Pembayaran), beserta Buku Panduan, galeri tangkapan layar interaktif, dan ekspor Panduan PDF v2.3.0.',
    ],
  },
  {
    version: 'v2.2.0',
    date: '2026-12-22',
    title:
      'Modul LAB Aktif Khusus Sub-Menu yang Dijual, Code.gs v2.2.0, Skema Spreadsheet v2.2 & Pembaruan Buku Panduan',
    changes: [
      'Membatasi pilihan "Modul LAB Aktif" di seluruh aplikasi (Tambah Lisensi, Edit Lisensi, Buat/Impor Banyak, kartu & tabel lisensi, filter dashboard, simulasi API, dan ekspor PDF) hanya untuk sub-menu yang sudah tersedia dan dijual: Transformasi Fungsi (AHA111) dan Rotasi Fungsi (AHA116) pada GEO LAB → Function Lab.',
      'Menyembunyikan seluruh modul yang masih berstatus "Dalam Proses Pengembangan" dari daftar pemilihan lisensi sehingga tidak bisa diaktifkan secara keliru, serta mendukung penyimpanan multi kode sub-modul pada kolom Kode_Modul (contoh: AHA111,AHA116).',
      'Memperbarui Google Apps Script (Code.gs v2.2.0): menyimpan & memperbarui kolom ke-11 Kode_Modul pada handleBulkAddLicenses_ dan handleUpdateLicense_, menambahkan daftar SELLABLE_MODULE_CODES_ & SELLABLE_LAB_IDS_, serta menambahkan kolom Dapat_Dipilih pada tab Referensi_Kode_Modul.',
      'Memperbarui template database Google Spreadsheet (Template_Kosong_Database_AHA_MATH_LAB_v2.2.xlsx) agar selaras dengan Code.gs v2.2.0: 7 tab dengan status jual & flag Pilih_Modul_LAB pada Referensi_Kode_Modul, app_version v2.2.0, dan script_version 2.2.0.',
      'Memperbarui Buku Panduan (RoleGuideAndAboutView), galeri tangkapan layar interaktif (termasuk pratinjau baru Modul LAB Aktif 2/2 khusus sub-menu yang dijual & Database/Code.gs v2.2.0), serta ekspor Panduan PDF v2.2.0.',
    ],
  },
  {
    version: 'v2.1.0',
    date: '2026-12-22',
    title:
      'Katalog Modern, Kode Lisensi Kustom Khusus Admin, Pengiriman File Modul, Sheet VBA Per-Sub-Sub-Menu, Pengaturan Dashboard Lengkap & Code.gs v2.1.0',
    changes: [
      'Memperkuat warna badge dan watermark "Dalam Proses Pengembangan" dengan kontras amber/oranye agar jelas terlihat pada tema terang maupun gelap.',
      'Menyembunyikan seluruh format/prefix kode lisensi dari tampilan publik & pembeli — kode lisensi kini hanya diketahui dan dapat dikustomisasi bebas oleh Admin/Super Admin per modul.',
      'Mengganti gambar utama dashboard/halaman awal dengan foto meja kerja laptop AHA MATH LAB terbaru serta menghapus file llms.txt beserta seluruh tautannya.',
      'Mengaktifkan tautan footer Profil, Kontak, Privasi, dan Ketentuan melalui modal interaktif yang isinya dapat diedit Admin, serta merapikan copyright menjadi "© 2026 AHA MATH LAB · Where Math Comes Alive ·".',
      'Memperbarui kalimat pengiriman pasca-konfirmasi sehingga kode lisensi (maks. 2 perangkat) beserta file modul yang dipesan dikirim langsung ke email pembeli.',
      'Merancang ulang tampilan katalog menjadi lebih modern, memperluas Pengaturan Tampilan Admin untuk seluruh elemen yang dilihat konsumen & pengguna, serta menambahkan hak akses appearance, can_manage_prefixes, dan can_download_sheets.',
      'Menyesuaikan Menu Modul Lab agar mengikuti hierarki 4 lab yang dijual dengan unduhan sheet satuan siap isi (.xlsx) beserta script VBA (.bas & .vbs) berformat nama seperti AHA_GEO-LAB_FUNC_TRANSFORMASI-FUNGSI.',
      'Memperbarui pembuatan lisensi & konfirmasi pesanan agar mendukung kode lisensi kustom dan link file modul, serta menyelaraskan Google Apps Script (Code.gs v2.1.0), skema Google Spreadsheet 7 sheet, Buku Panduan, galeri tangkapan layar, dan ekspor PDF.',
    ],
  },
  {
    version: 'v2.0.0',
    date: '2026-12-22',
    title:
      'Logo Transparan, Slogan Baru, Katalog 4 Judul Hierarki, Lisensi AHAxxx, Bank BCA, Bukti Bayar & Email Konfirmasi (admin@aha-mathlab.com)',
    changes: [
      'Memasang logo AHA MathLab berlatar belakang transparan (versi terang & gelap) beserta slogan resmi "Where Math Comes Alive" tepat di bawah tulisan AHA MATH LAB.',
      'Memperbarui tajuk utama menjadi "Media Pembelajaran Matematika Interaktif" dengan narasi pengalaman belajar eksploratif serta subjudul katalog "Katalog Modul yang Tersedia" tanpa nominal harga pada deskripsi.',
      'Merombak katalog menjadi tepat 4 judul utama: GEO LAB, MATRIX LAB, STAT LAB, dan QUIZ LAB. Di dalam GEO LAB → Function Lab tersedia Transformasi Fungsi (AHA111) dan Rotasi Fungsi (AHA116) lengkap dengan sub-topiknya, sedangkan seluruh modul lain menampilkan watermark "Dalam Proses Pengembangan".',
      'Menetapkan harga tunggal Rp 100.000 per modul per tahun dengan pilihan durasi tahun aktivasi fleksibel.',
      'Menetapkan satu-satunya metode pembayaran resmi: BANK BCA 7640 7979 11 a/n Dominiscus Ponco Wibowo.',
      'Menerapkan format kode lisensi terstruktur berprefix modul (contoh: AHA111-XXXX-XXXX untuk GEO LAB → Function Lab → Transformasi Fungsi) serta label nama/kode modul pada setiap lisensi dan pesanan.',
      'Mengubah seluruh alamat email resmi & pengirim notifikasi menjadi admin@aha-mathlab.com, menambahkan upload bukti bayar pada konfirmasi pembayaran, serta pengiriman email otomatis saat pemesanan, konfirmasi pembayaran, dan penerbitan lisensi via Code.gs v2.0.0.',
      'Memperbarui Google Apps Script (Code.gs v2.0.0), struktur database Google Spreadsheet 5 sheet (Kode_Modul, Nama_Modul, Bukti_Bayar, Referensi_Kode_Modul), Buku Panduan, galeri tangkapan layar, serta ekspor PDF.',
    ],
  },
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
