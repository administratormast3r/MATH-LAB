import { APP_VERSION } from './versionHistory';

/**
 * ============================================================================
 * Brankas Script Tersembunyi — AHA MATH LAB (${APP_VERSION})
 * Hanya dapat diakses oleh Super Admin setelah login.
 * ============================================================================
 */

export const CODE_GS_VERSION = '1.8.0';
const FALLBACK_SPREADSHEET_URL = 'https://s.id/db-mathlab';
const FALLBACK_SPREADSHEET_ID = '1Zed4Fee_XTN7DS8Z0yVetfq-nKbLUixY6595IxwBIsk';

function extractSheetIdClient(urlOrId: string): string {
  const raw = String(urlOrId || '').trim();
  const m = raw.match(/\/d\/([a-zA-Z0-9-_]+)/);
  if (m && m[1]) return m[1];
  if (/^[a-zA-Z0-9-_]{20,}$/.test(raw)) return raw;
  return FALLBACK_SPREADSHEET_ID;
}

export const APPSSCRIPT_JSON_MANIFEST = JSON.stringify(
  {
    timeZone: 'Asia/Jakarta',
    dependencies: {},
    exceptionLogging: 'STACKDRIVER',
    runtimeVersion: 'V8',
    webapp: {
      executeAs: 'USER_DEPLOYING',
      access: 'ANYONE_ANONYMOUS',
    },
    oauthScopes: [
      'https://www.googleapis.com/auth/spreadsheets',
      'https://www.googleapis.com/auth/drive',
      'https://www.googleapis.com/auth/script.external_request',
      'https://www.googleapis.com/auth/script.send_mail',
      'https://www.googleapis.com/auth/userinfo.email',
    ],
  },
  null,
  2
);

export function buildCodeGsScript(spreadsheetUrl?: string): string {
  const targetUrl = (spreadsheetUrl || '').trim() || FALLBACK_SPREADSHEET_URL;
  const targetId = extractSheetIdClient(targetUrl);

  return `/**
 * ============================================================================
 * AHA MATH LAB - Google Apps Script Backend (Code.gs)
 * @version ${CODE_GS_VERSION} (App ${APP_VERSION})
 *
 * Riwayat Versi Code.gs:
 * - v1.8.0 (Sync App ${APP_VERSION}):
 *   - Multi-sumber link unduh file di Pembelian.File_Modul_URL (menyimpan tautan
 *     Google Drive sekaligus Server Resmi dipisah baris baru, tidak lagi membuang
 *     link Server Resmi saat Google Drive dipilih).
 *   - handleBuyerRedownload_ selalu menggabungkan tautan modul resmi dari tab
 *     Prefix_Lisensi (deduplikasi URL) serta mendukung URL unduhan berparameter
 *     query (.xlsm/.xlsx/.zip).
 *   - Sinkronisasi flag setupDatabase() untuk popup gagal kirim konfirmasi email,
 *     portal tanpa pencarian order, dan tampilan link Server Resmi.
 * - v1.7.0 (Sync App v1.7.0):
 *   - Keamanan Portal Unduh Ulang (/unduh): pembatasan percobaan verifikasi gagal
 *     (rate limiting anti-brute force via CacheService) serta pencatatan riwayat
 *     unduh ulang ke tab Log_Aktivitas (Device_ID: PORTAL-UNDUH, email disamarkan).
 *   - Endpoint baru get_redownload_logs untuk panel Riwayat Unduh Ulang Terbaru
 *     di menu Admin (Pengaturan → Portal Unduh Ulang).
 *   - Penanda pengaturan setupDatabase() terbaru untuk menu Pengaturan Portal,
 *     unduh otomatis pasca-verifikasi, rate limit, dan logging unduh ulang.
 * - v1.6.0 (Sync App v1.6.0):
 *   - Endpoint baru buyer_redownload (verifikasi ganda Kode Lisensi + Email pembeli)
 *     untuk Portal Unduh Ulang Modul pembeli (/unduh) tanpa membuka data pesanan lain.
 *   - Endpoint baru system_health untuk Panel Kesehatan Sistem & Sinkronisasi Versi
 *     Code.gs (cek 10 tab database, sisa kuota MailApp, akses Drive, versi script,
 *     serta metadata backup terakhir).
 *   - Endpoint baru backup_spreadsheet (manual oleh Admin) dengan LockService untuk
 *     membuat salinan Google Spreadsheet bertanda waktu ke folder Drive
 *     AHA_MATH_LAB_Backups dan mencatat riwayat backup di tab Pengaturan.
 *   - Penguatan handlePing_ agar turut mengembalikan app_version & script_version.
 * - v1.5.0 (Sync App v1.5.0):
 *   - Sinkronisasi rilis AHA MATH LAB v1.5.0: LockService & proteksi idempoten pada
 *     handleConfirmOrder_ agar kode lisensi tidak pernah terbuat 2x, penamaan netral
 *     "Server Resmi", penghapusan fitur "Tambah Slot Perangkat" pada alur baru
 *     (kompatibilitas baca riwayat lama tetap terjaga), aktivasi lisensi manual di
 *     file Excel VBA pembeli, serta perbaikan tombol Ganti Lisensi (Unprotect workbook).
 * - v1.4.0 (Sync App v1.4.0):
 *   - Sinkronisasi rilis AHA MATH LAB v1.4.0: warna status pesanan mode gelap,
 *     sidebar & seluruh submenu terbuka pada tampilan awal, tombol Generate Code
 *     VBA otomatis menerapkan kode ke Excel (.xlsm/.vbs) yang diunduh & dikirim,
 *     tombol Excel Mode Admin lebih ringkas (tanpa Mode Admin & Ganti Lisensi)
 *     dengan popup InfoModeAktif pada lencana Mode Admin (Akses Penuh), serta
 *     pemisahan jelas 2 tabel Log Lisensi (emerald) & Log Aktivitas (biru langit).
 * - v1.3.0 (Sync App v1.3.0):
 *   - Desain baru seluruh email pembeli & admin menggunakan template HTML responsif
 *     bertabel rapi (header emerald, kotak sorotan lisensi/tagihan, tabel rincian
 *     bergaris & belang, callout instruksi, serta footer resmi).
 *   - Sinkronisasi rilis AHA MATH LAB v1.3.0: rename modul induk AHA111 menjadi
 *     "Pencerminan / Refleksi Fungsi", penggabungan tombol Konfirmasi & Terbitkan
 *     Lisensi, Clean URL Routing (/beranda, /katalog, /modul, /harga, /panduan,
 *     /pesan), menu Aksi portal pada tabel Pengguna, perluasan hak akses RBAC,
 *     versi & ikon Pull/Push di header admin, serta validasi identitas awal Chat.
 *   - Seluruh mutasi dan setupDatabase() tetap memanggil SpreadsheetApp.flush()
 *     untuk menjamin konsistensi database Google Sheets 10 tab.
 * - v1.2.0:
 *   - Tombol Aksi portal anti-terpotong (Grid & Tabel lisensi), halaman gabungan
 *     Log Lisensi & Aktivitas, serta konsolidasi Harga ke menu Harga, Promo & Bundling.
 * - v1.1.0:
 *   - Rilis bersih backend Google Apps Script AHA MATH LAB (10 tab Google Sheets:
 *     Lisensi 16 kol, Pembelian 30 kol, Log_Aktivitas, Pengaturan, Users,
 *     Referensi_Kode_Modul, Prefix_Lisensi, Metode_Pembayaran, Chat_Pesan 12 kol,
 *     dan Histori_Penggunaan 9 kol).
 *   - Endpoint get_license_logs untuk popup "Lihat Log" agar selaras dengan
 *     halaman Log Lisensi beserta delete_usage_history, clear_usage_history,
 *     dan delete_log untuk tombol hapus pada setiap baris.
 *   - Validasi ketat kecocokan prefix/kode modul antara file Excel (.xlsm) dan
 *     kode lisensi (module_code & prefix), aturan validasi 1 hari kalender,
 *     pengingat WA/Email H-14, chat "Mas AHA (admin)", serta SpreadsheetApp.flush()
 *     pada setupDatabase() dan setiap mutasi database.
 * ============================================================================
 */

var SCRIPT_VERSION = '${CODE_GS_VERSION}';
var APP_VERSION_STR = '${APP_VERSION}';
var ADMIN_EMAIL = 'admin@aha-mathlab.com';
var ADMIN_NOTIFY_EMAILS = ['admin@aha-mathlab.com', 'poncow@aha-mathlab.com'];
var BRAND_NAME = 'AHA MATH LAB';
var BRAND_SLOGAN = 'Where Math Comes Alive';
var BANK_BCA_INFO = 'BANK BCA : 7640 7979 11 a/n Dominiscus Ponco Wibowo';
var DEFAULT_SPREADSHEET_URL = '${targetUrl.replace(/'/g, "\\'")}';
var DEFAULT_SPREADSHEET_ID = '${targetId}';
var CURRENT_REQUEST_SHEET_URL_ = '';

// Sub-menu yang sedang dijual & tidak dalam proses pengembangan
var SELLABLE_MODULE_CODES_ = ['AHA111', 'AHA116'];
var SELLABLE_LAB_IDS_ = ['FUNCTION_LAB'];

// Daftar lengkap Lab_ID (tetap dipertahankan untuk kompatibilitas lisensi lama)
var ALL_LAB_IDS_ = [
  'GEO_LAB',
  'MATRIX_LAB',
  'FUNCTION_LAB',
  'ALGEBRA_LAB',
  'POLYNOM_LAB',
  'CALCULUS_LAB',
  'TRIGONO_LAB',
  'VECTOR_LAB',
  'STATPROB_LAB'
];

var DEFAULT_ROLE_PERMISSIONS_JSON_ = JSON.stringify({
  'Super Admin': {
    tabs: { licenses: true, orders: true, logs: true, license_usage: true, chat: true, users: true, appearance: true, scripts: true, database: true, guide: true },
    actions: {
      can_add_license: true,
      can_edit_license: true,
      can_delete_license: true,
      can_reset_slot: true,
      can_toggle_status: true,
      can_bulk_action: true,
      can_export_pdf: true,
      can_clear_logs: true,
      can_test_api: true,
      can_confirm_order: true,
      can_manage_prefixes: true,
      can_download_sheets: true,
      can_manage_catalog: true,
      can_manage_payments: true,
      can_manage_info_pages: true,
      can_manage_branding_media: true,
      can_manage_theme_dashboard: true,
      can_manage_promo_bundle: true,
      can_manage_reminders: true,
      can_manage_chat_settings: true,
      can_reply_chat: true,
      can_delete_chat: true,
      can_manage_database: true,
      can_manage_users: true
    }
  },
  'Admin': {
    tabs: { licenses: true, orders: true, logs: true, license_usage: true, chat: true, users: false, appearance: false, scripts: false, database: false, guide: true },
    actions: {
      can_add_license: true,
      can_edit_license: true,
      can_delete_license: true,
      can_reset_slot: true,
      can_toggle_status: true,
      can_bulk_action: true,
      can_export_pdf: true,
      can_clear_logs: true,
      can_test_api: true,
      can_confirm_order: true,
      can_manage_prefixes: false,
      can_download_sheets: false,
      can_manage_catalog: false,
      can_manage_payments: false,
      can_manage_info_pages: false,
      can_manage_branding_media: false,
      can_manage_theme_dashboard: false,
      can_manage_promo_bundle: false,
      can_manage_reminders: false,
      can_manage_chat_settings: false,
      can_reply_chat: true,
      can_delete_chat: false,
      can_manage_database: false,
      can_manage_users: false
    }
  }
});

var SHEET_NAMES = {
  LISENSI: 'Lisensi',
  LOG: 'Log_Aktivitas',
  HISTORI: 'Histori_Penggunaan',
  ADMIN: 'Admin',
  PENGATURAN: 'Pengaturan',
  PEMBELIAN: 'Pembelian',
  REFERENSI: 'Referensi_Kode_Modul',
  PREFIX: 'Prefix_Lisensi',
  METODE_BAYAR: 'Metode_Pembayaran',
  CHAT: 'Chat_Pesan'
};

var HEADERS = {
  LISENSI: [
    'License_Key',
    'Nama_Klien',
    'Status',
    'Expired_Date',
    'Slot_1_ID',
    'Slot_1_Info',
    'Slot_2_ID',
    'Slot_2_Info',
    'Last_Seen',
    'Allowed_Labs',
    'Kode_Modul',
    'Max_Slots',
    'Extra_Slots_JSON',
    'Email_Klien',
    'No_WhatsApp',
    'Last_Reminder_At'
  ],
  LOG: ['Waktu', 'License_Key', 'Device_ID', 'Device_Name', 'Hasil'],
  HISTORI: ['Waktu', 'License_Key', 'Nama_Klien', 'Kode_Modul', 'Status_Penggunaan', 'Device_ID', 'Device_Name', 'Slot_Digunakan', 'Keterangan'],
  ADMIN: ['Username', 'Password', 'Role'],
  PENGATURAN: ['Key', 'Value'],
  PEMBELIAN: [
    'Order_ID',
    'Nama_Pembeli',
    'Email_Pembeli',
    'No_WhatsApp',
    'Instansi',
    'Paket_ID',
    'Paket_Nama',
    'Durasi_Hari',
    'Allowed_Labs',
    'Total_Harga',
    'Metode_Pembayaran',
    'Status',
    'Nama_Pengirim',
    'Referensi_Pembayaran',
    'Catatan_Pembeli',
    'Waktu_Dibuat',
    'Waktu_Bayar',
    'Waktu_Konfirmasi',
    'Dikonfirmasi_Oleh',
    'Catatan_Admin',
    'License_Key',
    'Kode_Modul',
    'Nama_Modul',
    'Bukti_Bayar',
    'File_Modul_Url',
    'Order_Type',
    'Target_License_Key',
    'Extra_Slots',
    'Promo_Code',
    'Discount_Amount'
  ],
  REFERENSI: ['Kode_Prefix', 'Grup_Utama', 'Sub_Grup', 'Nama_Modul', 'Status', 'Harga_Per_Tahun', 'Isi_Materi', 'Lab_ID_Terkait', 'Pilih_Modul_LAB'],
  PREFIX: ['Kode_Modul', 'Prefix_Kustom', 'Nama_Sheet', 'Status', 'Link_File_Modul'],
  METODE_BAYAR: ['ID_Metode', 'Tipe', 'Nomor_Tujuan', 'Atas_Nama', 'Tampil', 'Instruksi'],
  CHAT: [
    'Message_ID',
    'Thread_ID',
    'Sender_Role',
    'Sender_Name',
    'Visitor_Name',
    'Visitor_Email',
    'Visitor_WhatsApp',
    'Text',
    'Created_At',
    'Read_By_Admin',
    'Read_By_Visitor',
    'Thread_Status'
  ]
};

var DEFAULT_PAYMENT_METHOD_ROWS_ = [
  ['Transfer Bank BCA', 'Bank', '7640 7979 11', 'Dominiscus Ponco Wibowo', 'Ya (Tampil)', 'Transfer sesuai nominal tagihan ke rekening BANK BCA : 7640 7979 11 a/n Dominiscus Ponco Wibowo, lalu unggah bukti bayar pada langkah konfirmasi pembayaran.'],
  ['Transfer Bank Mandiri', 'Bank', 'Belum diatur', 'Dominiscus Ponco Wibowo', 'Tidak (Disembunyikan)', 'Transfer sesuai nominal tagihan ke rekening Bank Mandiri yang tertera, lalu unggah bukti bayar.'],
  ['Transfer Bank BRI', 'Bank', 'Belum diatur', 'Dominiscus Ponco Wibowo', 'Tidak (Disembunyikan)', 'Transfer sesuai nominal tagihan ke rekening Bank BRI yang tertera, lalu unggah bukti bayar.'],
  ['Transfer Bank BNI', 'Bank', 'Belum diatur', 'Dominiscus Ponco Wibowo', 'Tidak (Disembunyikan)', 'Transfer sesuai nominal tagihan ke rekening Bank BNI yang tertera, lalu unggah bukti bayar.'],
  ['QRIS', 'QRIS', 'Scan QRIS Resmi (isi NMID / instruksi)', 'AHA MATH LAB', 'Tidak (Disembunyikan)', 'Lakukan pembayaran menggunakan QRIS resmi AHA MATH LAB sesuai nominal tagihan, lalu unggah tangkapan layar bukti bayar.'],
  ['DANA', 'E-Wallet', 'Belum diatur', 'Dominiscus Ponco Wibowo', 'Tidak (Disembunyikan)', 'Kirim saldo DANA sesuai nominal tagihan ke nomor tujuan, lalu unggah bukti transaksi.'],
  ['GoPay', 'E-Wallet', 'Belum diatur', 'Dominiscus Ponco Wibowo', 'Tidak (Disembunyikan)', 'Kirim saldo GoPay sesuai nominal tagihan ke nomor tujuan, lalu unggah bukti transaksi.'],
  ['OVO', 'E-Wallet', 'Belum diatur', 'Dominiscus Ponco Wibowo', 'Tidak (Disembunyikan)', 'Kirim saldo OVO sesuai nominal tagihan ke nomor tujuan, lalu unggah bukti transaksi.']
];

var MODULE_REFERENCE_ROWS_ = [
  ['AHA111', 'GEO LAB', 'Function Lab', 'Pencerminan / Refleksi Fungsi', 'Tersedia', '100000', 'Terhadap Sumbu X; Terhadap Sumbu Y; Terhadap Garis x = h; Terhadap Garis y = k', 'FUNCTION_LAB', 'Ya (Dijual)'],
  ['AHA112', 'GEO LAB', 'Function Lab', 'Fungsi Kuadrat', 'Dalam Proses Pengembangan', '100000', '', 'FUNCTION_LAB', 'Tidak'],
  ['AHA113', 'GEO LAB', 'Function Lab', 'Komposisi Fungsi (f∘g)', 'Dalam Proses Pengembangan', '100000', '', 'FUNCTION_LAB', 'Tidak'],
  ['AHA114', 'GEO LAB', 'Function Lab', 'Fungsi Invers', 'Dalam Proses Pengembangan', '100000', '', 'FUNCTION_LAB', 'Tidak'],
  ['AHA115', 'GEO LAB', 'Function Lab', 'Eksponen & Logaritma', 'Dalam Proses Pengembangan', '100000', '', 'FUNCTION_LAB', 'Tidak'],
  ['AHA116', 'GEO LAB', 'Function Lab', 'Rotasi Fungsi', 'Tersedia', '100000', 'Dengan Sudut 0°; 90°; 180°; 270°; -90°', 'FUNCTION_LAB', 'Ya (Dijual)'],
  ['AHA117', 'GEO LAB', 'Function Lab', 'Dilatasi Fungsi', 'Dalam Proses Pengembangan', '100000', '', 'FUNCTION_LAB', 'Tidak'],
  ['AHA118', 'GEO LAB', 'Function Lab', 'Translasi Fungsi', 'Dalam Proses Pengembangan', '100000', '', 'FUNCTION_LAB', 'Tidak'],
  ['AHA120', 'GEO LAB', 'Plane Geometry', 'Plane Geometry', 'Dalam Proses Pengembangan', '100000', '', 'GEO_LAB', 'Tidak'],
  ['AHA130', 'GEO LAB', 'Solid Geometry', 'Solid Geometry', 'Dalam Proses Pengembangan', '100000', '', 'GEO_LAB', 'Tidak'],
  ['AHA140', 'GEO LAB', 'Analytic Geometry', 'Analytic Geometry', 'Dalam Proses Pengembangan', '100000', '', 'GEO_LAB', 'Tidak'],
  ['AHA150', 'GEO LAB', 'Vector Geometry', 'Vector Geometry', 'Dalam Proses Pengembangan', '100000', '', 'VECTOR_LAB', 'Tidak'],
  ['AHA160', 'GEO LAB', 'Trigonometric Geo', 'Trigonometric Geo', 'Dalam Proses Pengembangan', '100000', '', 'TRIGONO_LAB', 'Tidak'],
  ['AHA200', 'MATRIX LAB', 'MATRIX LAB', 'Matrix Lab', 'Dalam Proses Pengembangan', '100000', '', 'MATRIX_LAB', 'Tidak'],
  ['AHA300', 'STAT LAB', 'STAT LAB', 'Stat Lab', 'Dalam Proses Pengembangan', '100000', '', 'STATPROB_LAB', 'Tidak'],
  ['AHA400', 'QUIZ LAB', 'QUIZ LAB', 'Quiz Lab', 'Dalam Proses Pengembangan', '100000', '', 'ALGEBRA_LAB', 'Tidak']
];

/**
 * Catatan: Fungsi onOpen(e) dihapus agar Google Apps Script Editor tidak menampilkan
 * peringatan "Mencoba menjalankan onOpen, namun tidak dapat disimpan" saat penyalinan kode.
 * Menu Setup Database dapat dijalankan langsung dengan mengeksekusi fungsi setupDatabase.
 */

function extractSpreadsheetId_(urlOrId) {
  var raw = String(urlOrId || '').trim();
  if (!raw) return '';
  
  // Jika berupa ID murni minimal 20 karakter
  if (/^[a-zA-Z0-9-_]{20,}$/.test(raw)) return raw;

  // Cari posisi /d/ di dalam URL
  var dPos = raw.indexOf('/d/');
  if (dPos !== -1) {
    var sub = raw.substring(dPos + 3);
    var slashPos = sub.indexOf('/');
    var idPart = slashPos !== -1 ? sub.substring(0, slashPos) : sub;
    if (idPart && idPart.length >= 20) {
      return idPart;
    }
  }

  // Jika menggunakan pemendek link (s.id, bit.ly, dll.)
  if (raw.indexOf('http://') === 0 || raw.indexOf('https://') === 0 || raw.indexOf('.') !== -1) {
    try {
      var normUrl = (raw.indexOf('http://') === 0 || raw.indexOf('https://') === 0) ? raw : 'https://' + raw;
      var resp = UrlFetchApp.fetch(normUrl, { followRedirects: true, muteHttpExceptions: true });
      var text = resp.getContentText();
      var finalUrl = resp.getResponseCode() === 200 ? normUrl : '';
      
      // Cari /d/ pada teks atau URL hasil fetch
      var foundPos = text.indexOf('/spreadsheets/d/');
      if (foundPos !== -1) {
        var subText = text.substring(foundPos + 16);
        var endPos = subText.indexOf('/');
        var extractedId = endPos !== -1 ? subText.substring(0, endPos) : subText.substring(0, 44);
        if (extractedId && extractedId.length >= 20) {
          return extractedId;
        }
      }
    } catch (eShort) {
      Logger.log('extractSpreadsheetId_ shortlink resolving: ' + eShort.message);
    }
  }

  return '';
}

function getTargetSpreadsheet_(customUrlOrId) {
  var targetInput = customUrlOrId || CURRENT_REQUEST_SHEET_URL_ || '';
  var explicitId = extractSpreadsheetId_(targetInput);
  if (explicitId) {
    try {
      var explicitSs = SpreadsheetApp.openById(explicitId);
      if (explicitSs) return explicitSs;
    } catch (errExplicit) {
      Logger.log('openById explicit gagal: ' + errExplicit.message);
    }
  }

  try {
    var savedId = PropertiesService.getScriptProperties().getProperty('SPREADSHEET_ID');
    if (savedId) {
      var savedSs = SpreadsheetApp.openById(savedId);
      if (savedSs) return savedSs;
    }
  } catch (err) {
    // Abaikan jika PropertiesService belum tersedia
  }

  try {
    var active = SpreadsheetApp.getActiveSpreadsheet();
    if (active) return active;
  } catch (err2) {
    // Abaikan bila script berdiri sendiri (standalone)
  }

  try {
    var fallbackSs = SpreadsheetApp.openById(DEFAULT_SPREADSHEET_ID);
    if (fallbackSs) return fallbackSs;
  } catch (errFallback) {
    throw new Error('Gagal membuka Spreadsheet (' + DEFAULT_SPREADSHEET_ID + '): ' + errFallback.message);
  }

  throw new Error('Spreadsheet database tidak ditemukan. Pastikan ID Spreadsheet valid dan izin Apps Script sudah diberikan.');
}

function formatLisensiColumns_(lisensiSheet) {
  lisensiSheet.getRange('A:A').setNumberFormat('@');
  lisensiSheet.getRange('D:D').setNumberFormat('@');
  lisensiSheet.getRange('E:E').setNumberFormat('@');
  lisensiSheet.getRange('G:G').setNumberFormat('@');
  lisensiSheet.getRange('I:I').setNumberFormat('@');
  lisensiSheet.getRange('J:J').setNumberFormat('@');
  lisensiSheet.getRange('K:K').setNumberFormat('@');
  lisensiSheet.getRange('L:P').setNumberFormat('@');
}

function backfillAllowedLabs_(lisensiSheet) {
  var lastRow = lisensiSheet.getLastRow();
  if (lastRow < 2) return 0;
  var rows = lisensiSheet.getRange(2, 1, lastRow - 1, 10).getValues();
  var defaultLabs = ALL_LAB_IDS_.join(',');
  var updated = 0;
  for (var i = 0; i < rows.length; i++) {
    var key = String(rows[i][0] || '').trim();
    var currentLabs = String(rows[i][9] === undefined || rows[i][9] === null ? '' : rows[i][9]).trim();
    if (key && !currentLabs) {
      lisensiSheet.getRange(i + 2, 10).setNumberFormat('@').setValue(defaultLabs);
      updated++;
    }
  }
  return updated;
}

function ensureDefaultAdmin_(adminSheet) {
  adminSheet.getRange('A:C').setNumberFormat('@');
  if (adminSheet.getLastRow() < 2) {
    adminSheet.appendRow(['superadmin', 'super123', 'Super Admin']);
    adminSheet.appendRow(['admin', 'admin123', 'Admin']);
  }
}

function ensureDefaultSettings_(settingsSheet, targetUrl) {
  settingsSheet.getRange('A:B').setNumberFormat('@');
  var existingKeys = {};
  if (settingsSheet.getLastRow() >= 2) {
    var rows = settingsSheet.getRange(2, 1, settingsSheet.getLastRow() - 1, 2).getValues();
    for (var i = 0; i < rows.length; i++) {
      var k = String(rows[i][0] || '').trim();
      if (k) existingKeys[k] = String(rows[i][1] || '').trim();
    }
  }
  if (!Object.prototype.hasOwnProperty.call(existingKeys, 'default_validity_days')) {
    settingsSheet.appendRow(['default_validity_days', '365']);
  } else {
    var existingDays = Number(existingKeys['default_validity_days']);
    if (existingKeys['default_validity_days'] !== '' && (!isNaN(existingDays) && existingDays > 0 && existingDays < 365)) {
      upsertSetting_(settingsSheet, 'default_validity_days', '365');
    }
  }
  if (!existingKeys['spreadsheet_url']) {
    settingsSheet.appendRow(['spreadsheet_url', targetUrl || DEFAULT_SPREADSHEET_URL]);
  }
  if (!existingKeys['role_permissions']) {
    settingsSheet.appendRow(['role_permissions', DEFAULT_ROLE_PERMISSIONS_JSON_]);
  }
}

function applyColumnWidths_(sheet, widths) {
  try {
    for (var i = 0; i < widths.length; i++) {
      sheet.setColumnWidth(i + 1, widths[i]);
    }
  } catch (err) {
    // Abaikan jika gagal mengatur lebar kolom
  }
}

function checkMailAuth_() {
  try {
    var quota = MailApp.getRemainingDailyQuota();
    return {
      authorized: true,
      remainingQuota: quota,
      error: ''
    };
  } catch (err) {
    return {
      authorized: false,
      remainingQuota: 0,
      error: 'Izin pengiriman email (MailApp) belum disetujui: ' + (err && err.message ? err.message : String(err))
    };
  }
}

function otorisasiEmail() {
  var quota = MailApp.getRemainingDailyQuota();
  var ownerEmail = '';
  try {
    ownerEmail = Session.getEffectiveUser().getEmail() || '';
  } catch (e) {
    ownerEmail = '';
  }
  var target = ownerEmail || ADMIN_EMAIL;
  MailApp.sendEmail({
    to: target,
    replyTo: ADMIN_EMAIL,
    name: BRAND_NAME,
    subject: '[AHA MATH LAB] Otorisasi Pengiriman Email Berhasil (v' + SCRIPT_VERSION + ')',
    body: 'Izin MailApp (script.send_mail) berhasil diaktifkan pada Web App AHA MATH LAB. Sisa kuota harian: ' + quota + '. Jangan lupa klik Deploy > Manage deployments > Edit > New version (Execute as: Me, Who has access: Anyone).'
  });
  Logger.log('Otorisasi email berhasil ke ' + target + '. Kuota harian tersisa: ' + quota);
  return {
    success: true,
    recipient: target,
    remaining_quota: quota,
    message: 'Izin script.send_mail aktif! Sekarang wajib Deploy > Manage deployments > Edit > New version.'
  };
}

function testEmailSetup(recipientEmail) {
  var target = String(recipientEmail || ADMIN_EMAIL).trim() || ADMIN_EMAIL;
  var auth = checkMailAuth_();
  var sent = sendEmailSafe_(
    target,
    '[AHA MATH LAB] Uji Pengiriman Email Code.gs v' + SCRIPT_VERSION,
    '<div style="font-family:Arial,sans-serif;padding:18px;border:1px solid #d1fae5;border-radius:10px;max-width:560px;">' +
      '<h3 style="margin-top:0;color:#064e3b;">Uji Pengiriman Email Berhasil</h3>' +
      '<p>Google Apps Script <strong>Code.gs v' + SCRIPT_VERSION + '</strong> berhasil mengirim email dari akun penyebar Web App.</p>' +
      '<p style="font-size:12px;color:#475569;">Sisa kuota harian MailApp: <strong>' + auth.remainingQuota + '</strong> · Admin notifikasi: <strong>' + ADMIN_NOTIFY_EMAILS.join(', ') + '</strong></p>' +
    '</div>',
    'Uji pengiriman email AHA MATH LAB Code.gs v' + SCRIPT_VERSION + ' berhasil. Sisa kuota harian: ' + auth.remainingQuota + '.'
  );
  return {
    success: sent.ok,
    version: SCRIPT_VERSION,
    recipient: target,
    authorized: auth.authorized,
    remaining_quota: auth.remainingQuota,
    method: sent.method,
    error: sent.error || auth.error || '',
    message: sent.ok
      ? 'Email uji berhasil dikirim ke ' + target + ' (' + sent.method + '). Sisa kuota hari ini: ' + auth.remainingQuota + '.'
      : 'Gagal mengirim email uji ke ' + target + ': ' + (sent.error || auth.error || 'Izin MailApp belum aktif.')
  };
}

function setupDatabase(params) {
  var customUrl = params && params.spreadsheet_url ? params.spreadsheet_url : '';
  var customId = extractSpreadsheetId_(customUrl);
  if (customId) {
    PropertiesService.getScriptProperties().setProperty('SPREADSHEET_ID', customId);
    PropertiesService.getScriptProperties().setProperty('SPREADSHEET_URL', String(customUrl).trim());
  }

  var ss = getTargetSpreadsheet_(customUrl);

  var lisensiSheet = ensureSheetWithHeaders_(ss, SHEET_NAMES.LISENSI, HEADERS.LISENSI);
  formatLisensiColumns_(lisensiSheet);
  var backfilled = backfillAllowedLabs_(lisensiSheet);
  applyColumnWidths_(lisensiSheet, [165, 195, 95, 115, 150, 195, 150, 195, 165, 300, 115, 95, 220, 195, 135, 155]);

  var logSheet = ensureSheetWithHeaders_(ss, SHEET_NAMES.LOG, HEADERS.LOG);
  logSheet.getRange('A:C').setNumberFormat('@');
  applyColumnWidths_(logSheet, [165, 165, 150, 210, 145]);

  var histSheet = ensureSheetWithHeaders_(ss, SHEET_NAMES.HISTORI, HEADERS.HISTORI);
  histSheet.getRange('A:I').setNumberFormat('@');
  applyColumnWidths_(histSheet, [165, 165, 195, 115, 175, 150, 195, 110, 290]);

  var adminSheet = ensureSheetWithHeaders_(ss, SHEET_NAMES.ADMIN, HEADERS.ADMIN);
  ensureDefaultAdmin_(adminSheet);
  applyColumnWidths_(adminSheet, [145, 145, 125]);

  var settingsSheet = ensureSheetWithHeaders_(ss, SHEET_NAMES.PENGATURAN, HEADERS.PENGATURAN);
  ensureDefaultSettings_(settingsSheet, customUrl || DEFAULT_SPREADSHEET_URL);
  upsertSetting_(settingsSheet, 'app_version', APP_VERSION_STR);
  upsertSetting_(settingsSheet, 'script_version', SCRIPT_VERSION);
  upsertSetting_(settingsSheet, 'vba_module_version', APP_VERSION_STR.replace(/^v/i, ''));
  upsertSetting_(settingsSheet, 'direct_xlsm_enabled', 'true');
  upsertSetting_(settingsSheet, 'direct_admin_xlsm_enabled', 'true');
  upsertSetting_(settingsSheet, 'interactive_userform_v2', 'true');
  upsertSetting_(settingsSheet, 'admin_password_sync', 'true');
  upsertSetting_(settingsSheet, 'license_cycle', 'annual');
  upsertSetting_(settingsSheet, 'auto_unblock_vbs', 'true');
  upsertSetting_(settingsSheet, 'userform_resizable', 'true');
  upsertSetting_(settingsSheet, 'xlsm_userform_embedded', 'false');
  upsertSetting_(settingsSheet, 'xlsm_activex_userform_removed', 'true');
  upsertSetting_(settingsSheet, 'modern_hta_gate_enabled', 'true');
  upsertSetting_(settingsSheet, 'custom_template_upload_enabled', 'true');
  upsertSetting_(settingsSheet, 'lossless_ooxml_vba_injection', 'true');
  upsertSetting_(settingsSheet, 'vba_split_modules_64kb', 'true');
  upsertSetting_(settingsSheet, 'test_api_tab_removed', 'true');
  upsertSetting_(settingsSheet, 'vba_offline_grace_days', '1');
  upsertSetting_(settingsSheet, 'same_day_license_validation', 'true');
  upsertSetting_(settingsSheet, 'prefix_excel_validation', 'true');
  upsertSetting_(settingsSheet, 'license_usage_history_tab', 'true');
  upsertSetting_(settingsSheet, 'menu_titles_no_truncate', 'true');
  upsertSetting_(settingsSheet, 'license_log_popup_enabled', 'true');
  upsertSetting_(settingsSheet, 'merged_ordering_guide_page', 'true');
  upsertSetting_(settingsSheet, 'license_action_menu_portal', 'true');
  upsertSetting_(settingsSheet, 'unified_logs_page', 'true');
  upsertSetting_(settingsSheet, 'pricing_promo_bundle_menu', 'true');
  upsertSetting_(settingsSheet, 'branded_html_emails', 'true');
  upsertSetting_(settingsSheet, 'merged_order_confirm_issue', 'true');
  upsertSetting_(settingsSheet, 'clean_url_routing', 'true');
  upsertSetting_(settingsSheet, 'users_action_menu_portal', 'true');
  upsertSetting_(settingsSheet, 'module_refleksi_fungsi', 'true');
  upsertSetting_(settingsSheet, 'header_version_sync_icons', 'true');
  upsertSetting_(settingsSheet, 'chat_identity_gate_first', 'true');
  upsertSetting_(settingsSheet, 'orders_status_dark_palette', 'true');
  upsertSetting_(settingsSheet, 'sidebar_expanded_default', 'true');
  upsertSetting_(settingsSheet, 'vba_auto_apply_excel', 'true');
  upsertSetting_(settingsSheet, 'excel_admin_mode_info_dialog', 'true');
  upsertSetting_(settingsSheet, 'separate_license_activity_tables', 'true');
  upsertSetting_(settingsSheet, 'manual_excel_license_entry', 'true');
  upsertSetting_(settingsSheet, 'ganti_lisensi_unprotect_fix', 'true');
  upsertSetting_(settingsSheet, 'dedupe_confirm_license', 'true');
  upsertSetting_(settingsSheet, 'neutral_server_branding', 'true');
  upsertSetting_(settingsSheet, 'add_slot_removed', 'true');
  upsertSetting_(settingsSheet, 'buyer_redownload_portal', 'true');
  upsertSetting_(settingsSheet, 'manual_sheets_backup_button', 'true');
  upsertSetting_(settingsSheet, 'system_health_panel', 'true');
  upsertSetting_(settingsSheet, 'codegs_version_sync_check', 'true');
  upsertSetting_(settingsSheet, 'persistent_modul_storage', 'true');
  upsertSetting_(settingsSheet, 'excel_unblock_guide_sheet', 'true');
  upsertSetting_(settingsSheet, 'excel_admin_pwd_masked', 'true');
  upsertSetting_(settingsSheet, 'portal_auto_download_after_verify', 'true');
  upsertSetting_(settingsSheet, 'portal_admin_settings_menu', 'true');
  upsertSetting_(settingsSheet, 'portal_redownload_logging', 'true');
  upsertSetting_(settingsSheet, 'portal_rate_limit_enabled', 'true');
  upsertSetting_(settingsSheet, 'portal_max_failed_attempts', '5');
  upsertSetting_(settingsSheet, 'portal_lockout_minutes', '15');
  upsertSetting_(settingsSheet, 'confirm_email_failure_popup', 'true');
  upsertSetting_(settingsSheet, 'portal_server_resmi_links', 'true');
  upsertSetting_(settingsSheet, 'portal_no_order_search', 'true');
  upsertSetting_(settingsSheet, 'multi_source_file_urls_saved', 'true');
  upsertSetting_(settingsSheet, 'vba_formula_hidden', 'true');
  upsertSetting_(settingsSheet, 'vba_anti_copy_move', 'true');
  upsertSetting_(settingsSheet, 'self_service_renewal_enabled', 'true');
  upsertSetting_(settingsSheet, 'promo_bundle_enabled', 'true');
  upsertSetting_(settingsSheet, 'auto_expiry_reminder_enabled', 'true');
  upsertSetting_(settingsSheet, 'dashboard_advanced_menu_grouped', 'true');
  upsertSetting_(settingsSheet, 'macro_unblock_guide', 'true');
  upsertSetting_(settingsSheet, 'per_module_pricing', 'true');
  upsertSetting_(settingsSheet, 'hierarchical_prefixes', 'true');
  upsertSetting_(settingsSheet, 'visitor_chat_enabled', 'true');
  upsertSetting_(settingsSheet, 'chat_auto_greeting_enabled', 'true');
  upsertSetting_(settingsSheet, 'chat_admin_display_name', 'Mas AHA (admin)');
  upsertSetting_(settingsSheet, 'chat_end_button_enabled', 'true');
  upsertSetting_(settingsSheet, 'pwa_install_button_removed', 'true');
  upsertSetting_(settingsSheet, 'rbac_full_settings_coverage', 'true');
  upsertSetting_(settingsSheet, 'compact_settings_menu', 'true');
  upsertSetting_(settingsSheet, 'topbar_sheets_icon', 'true');
  upsertSetting_(settingsSheet, 'contact_has_address', 'false');
  upsertSetting_(settingsSheet, 'visitor_stats_in_sheets', 'true');
  upsertSetting_(settingsSheet, 'prefix_format', 'AHA<ModulUtama><ModulInduk><SubModul>-XXXX-XXXX');
  upsertSetting_(settingsSheet, 'sellable_module_codes', SELLABLE_MODULE_CODES_.join(','));
  upsertSetting_(settingsSheet, 'sellable_lab_ids', SELLABLE_LAB_IDS_.join(','));
  upsertSetting_(settingsSheet, 'active_payment_methods', 'Transfer Bank BCA');
  upsertSetting_(settingsSheet, 'info_pages_keys', 'tentang,profil,kontak,privasi,ketentuan');
  upsertSetting_(settingsSheet, 'admin_email', ADMIN_EMAIL);
  upsertSetting_(settingsSheet, 'admin_notify_emails', ADMIN_NOTIFY_EMAILS.join(','));
  upsertSetting_(settingsSheet, 'format_order_id', 'ORD.AHA-YYYYMMDDXXXXXXXX');
  upsertSetting_(settingsSheet, 'bank_bca', BANK_BCA_INFO);
  applyColumnWidths_(settingsSheet, [190, 480]);

  var pembelianSheet = ensureSheetWithHeaders_(ss, SHEET_NAMES.PEMBELIAN, HEADERS.PEMBELIAN);
  pembelianSheet.getRange('A:AD').setNumberFormat('@');
  applyColumnWidths_(pembelianSheet, [155, 175, 185, 130, 160, 110, 195, 95, 220, 110, 165, 190, 155, 165, 190, 155, 155, 155, 130, 200, 170, 105, 240, 240, 260, 105, 170, 95, 130, 120]);

  var refSheet = ensureSheetWithHeaders_(ss, SHEET_NAMES.REFERENSI, HEADERS.REFERENSI);
  if (refSheet.getLastRow() >= 2) {
    refSheet.getRange(2, 1, refSheet.getLastRow() - 1, Math.max(refSheet.getLastColumn(), HEADERS.REFERENSI.length)).clearContent();
  }
  refSheet.getRange(2, 1, MODULE_REFERENCE_ROWS_.length, HEADERS.REFERENSI.length).setValues(MODULE_REFERENCE_ROWS_);
  refSheet.getRange('A:I').setNumberFormat('@');
  applyColumnWidths_(refSheet, [105, 120, 155, 210, 185, 120, 360, 135, 135]);

  var prefixSheet = ensureSheetWithHeaders_(ss, SHEET_NAMES.PREFIX, HEADERS.PREFIX);
  if (prefixSheet.getLastRow() < 2) {
    var seedPrefixRows = [];
    for (var pi = 0; pi < MODULE_REFERENCE_ROWS_.length; pi++) {
      var mr = MODULE_REFERENCE_ROWS_[pi];
      var slugMod = String(mr[3] || '').toUpperCase().replace(/[^A-Z0-9]+/g, '-').replace(/^-|-$/g, '');
      var grpToken = String(mr[1] || '').toUpperCase().replace(/[^A-Z0-9]+/g, '-').replace(/^-|-$/g, '');
      var catToken = String(mr[2] || '').toLowerCase().indexOf('function') !== -1 ? 'FUNC' : '';
      var canonical = catToken ? 'AHA_' + grpToken + '_' + catToken + '_' + slugMod : 'AHA_' + grpToken;
      seedPrefixRows.push([mr[0], mr[0], canonical, mr[4], '']);
    }
    prefixSheet.getRange(2, 1, seedPrefixRows.length, HEADERS.PREFIX.length).setValues(seedPrefixRows);
  }
  prefixSheet.getRange('A:E').setNumberFormat('@');
  applyColumnWidths_(prefixSheet, [110, 135, 310, 185, 290]);

  var paySheet = ensureSheetWithHeaders_(ss, SHEET_NAMES.METODE_BAYAR, HEADERS.METODE_BAYAR);
  if (paySheet.getLastRow() < 2) {
    paySheet.getRange(2, 1, DEFAULT_PAYMENT_METHOD_ROWS_.length, HEADERS.METODE_BAYAR.length).setValues(DEFAULT_PAYMENT_METHOD_ROWS_);
  }
  paySheet.getRange('A:F').setNumberFormat('@');
  applyColumnWidths_(paySheet, [185, 100, 210, 210, 165, 380]);

  var chatSheet = ensureSheetWithHeaders_(ss, SHEET_NAMES.CHAT, HEADERS.CHAT);
  chatSheet.getRange('A:L').setNumberFormat('@');
  applyColumnWidths_(chatSheet, [155, 155, 95, 165, 165, 185, 130, 360, 165, 95, 95, 105]);

  // Perbaiki nomor WhatsApp lama yang kehilangan angka 0 di depan & kunci format kolom sebagai teks ('@')
  var repairedWaOrders = repairWhatsappColumn_(ss.getSheetByName(SHEET_NAMES.PEMBELIAN), 4);
  var repairedWaLicenses = repairWhatsappColumn_(ss.getSheetByName(SHEET_NAMES.LISENSI), 15);
  var repairedWaChats = repairWhatsappColumn_(chatSheet, 7);
  var repairedWaTotal = repairedWaOrders + repairedWaLicenses + repairedWaChats;

  // Panggil MailApp agar Google Apps Script langsung meminta izin kirim email saat setupDatabase dijalankan
  SpreadsheetApp.flush();
  var mailAuth = checkMailAuth_();

  return {
    success: true,
    version: SCRIPT_VERSION,
    spreadsheet_id: ss.getId(),
    spreadsheet_name: ss.getName(),
    backfilled_rows: backfilled,
    repaired_wa_rows: repairedWaTotal,
    sellable_modules: SELLABLE_MODULE_CODES_,
    mail_authorized: mailAuth.authorized,
    mail_quota: mailAuth.remainingQuota,
    mail_error: mailAuth.error,
    message: 'Struktur database 10 tab AHA MATH LAB ' + APP_VERSION_STR + ' (Code.gs v' + SCRIPT_VERSION + ') siap digunakan.' + (repairedWaTotal > 0 ? ' Memperbaiki ' + repairedWaTotal + ' nomor WhatsApp.' : '') + ' Status email: ' + (mailAuth.authorized ? 'Aktif (kuota ' + mailAuth.remainingQuota + ')' : mailAuth.error)
  };
}

function ensureSheetWithHeaders_(ss, sheetName, headers) {
  if (!ss) {
    throw new Error('Objek Spreadsheet bernilai null. Jalankan setupDatabase atau periksa akses Spreadsheet.');
  }
  var sheet = ss.getSheetByName(sheetName);
  if (!sheet) {
    sheet = ss.insertSheet(sheetName);
  }

  var lastCol = Math.max(sheet.getLastColumn(), headers.length);
  var existingHeaders = sheet.getLastRow() >= 1
    ? sheet.getRange(1, 1, 1, lastCol).getValues()[0]
    : [];

  var needsHeader = sheet.getLastRow() === 0;
  if (!needsHeader) {
    for (var i = 0; i < headers.length; i++) {
      if (String(existingHeaders[i] || '').trim() !== headers[i]) {
        needsHeader = true;
        break;
      }
    }
  }

  if (needsHeader) {
    sheet.getRange(1, 1, 1, headers.length).setValues([headers]);
  }

  var headerRange = sheet.getRange(1, 1, 1, headers.length);
  headerRange
    .setBackground('#0F172A')
    .setFontColor('#FFFFFF')
    .setFontWeight('bold');
  sheet.setFrozenRows(1);

  return sheet;
}

function doGet(e) {
  var params = (e && e.parameter) ? e.parameter : {};
  return handleRequest_(params);
}

function doPost(e) {
  var params = {};
  if (e && e.parameter) {
    for (var k in e.parameter) {
      if (Object.prototype.hasOwnProperty.call(e.parameter, k)) {
        params[k] = e.parameter[k];
      }
    }
  }

  if (e && e.postData && e.postData.contents) {
    try {
      var parsed = JSON.parse(e.postData.contents);
      if (parsed && typeof parsed === 'object') {
        for (var key in parsed) {
          if (Object.prototype.hasOwnProperty.call(parsed, key)) {
            params[key] = parsed[key];
          }
        }
      }
    } catch (err) {
      // Abaikan jika body bukan JSON
    }
  }

  return handleRequest_(params);
}

function handleRequest_(params) {
  var action = String(params.action || '').trim();
  var result;
  CURRENT_REQUEST_SHEET_URL_ = String((params && params.spreadsheet_url) || '').trim();

  try {
    switch (action) {
      case 'ping':
        result = handlePing_(params);
        break;
      case 'verify':
        result = handleVerify_(params);
        break;
      case 'login':
        result = handleLogin_(params);
        break;
      case 'get_dashboard':
        result = handleGetDashboard_(params);
        break;
      case 'add_license':
        result = handleAddLicense_(params);
        break;
      case 'bulk_add_licenses':
        result = handleBulkAddLicenses_(params);
        break;
      case 'update_license':
        result = handleUpdateLicense_(params);
        break;
      case 'bulk_licenses':
        result = handleBulkLicenses_(params);
        break;
      case 'update_expiry':
        result = handleUpdateExpiry_(params);
        break;
      case 'toggle_status':
        result = handleToggleStatus_(params);
        break;
      case 'toggle_license_lab':
        result = handleToggleLicenseLab_(params);
        break;
      case 'reset_slot':
        result = handleResetSlot_(params);
        break;
      case 'delete_license':
        result = handleDeleteLicense_(params);
        break;
      case 'clear_logs':
        result = handleClearLogs_();
        break;
      case 'delete_log':
        result = handleDeleteLog_(params);
        break;
      case 'clear_usage_history':
        result = handleClearUsageHistory_();
        break;
      case 'delete_usage_history':
        result = handleDeleteUsageHistory_(params);
        break;
      case 'get_license_logs':
        result = handleGetLicenseLogs_(params);
        break;
      case 'get_users':
        result = handleGetUsers_(params);
        break;
      case 'add_user':
        result = handleAddUser_(params);
        break;
      case 'update_user_role':
        result = handleUpdateUserRole_(params);
        break;
      case 'update_user':
        result = handleUpdateUser_(params);
        break;
      case 'change_own_password':
        result = handleChangeOwnPassword_(params);
        break;
      case 'delete_user':
        result = handleDeleteUser_(params);
        break;
      case 'save_settings':
        result = handleSaveSettings_(params);
        break;
      case 'sync_push':
        result = handleSyncPush_(params);
        break;
      case 'get_orders':
        result = handleGetOrders_();
        break;
      case 'create_order':
        result = handleCreateOrder_(params);
        break;
      case 'submit_payment':
        result = handleSubmitPayment_(params);
        break;
      case 'confirm_order_payment':
        result = handleConfirmOrderPayment_(params);
        break;
      case 'confirm_order':
        result = handleConfirmOrder_(params);
        break;
      case 'reject_order':
        result = handleRejectOrder_(params);
        break;
      case 'cancel_confirm_order':
        result = handleCancelOrderConfirm_(params);
        break;
      case 'delete_order':
        result = handleDeleteOrder_(params);
        break;
      case 'get_prefixes':
        result = handleGetPrefixes_(params);
        break;
      case 'save_prefixes':
        result = handleSavePrefixes_(params);
        break;
      case 'test_email':
        result = handleTestEmail_(params);
        break;
      case 'resend_order_email':
        result = handleResendOrderEmail_(params);
        break;
      case 'get_chat_threads':
        result = handleGetChatThreads_(params);
        break;
      case 'get_chat_messages':
        result = handleGetChatMessages_(params);
        break;
      case 'send_chat_message':
        result = handleSendChatMessage_(params);
        break;
      case 'mark_chat_read':
        result = handleMarkChatRead_(params);
        break;
      case 'delete_chat_thread':
        result = handleDeleteChatThread_(params);
        break;
      case 'get_site_config':
        result = handleGetSiteConfig_(params);
        break;
      case 'save_site_config':
        result = handleSaveSiteConfig_(params);
        break;
      case 'get_visitor_stats':
        result = handleGetVisitorStats_();
        break;
      case 'record_visit':
        result = handleRecordVisit_(params);
        break;
      case 'lookup_license':
        result = handleLookupLicense_(params);
        break;
      case 'buyer_redownload':
        result = handleBuyerRedownload_(params);
        break;
      case 'get_redownload_logs':
        result = handleGetRedownloadLogs_(params);
        break;
      case 'system_health':
        result = handleSystemHealth_(params);
        break;
      case 'backup_spreadsheet':
        result = handleBackupSpreadsheet_(params);
        break;
      case 'send_license_reminder':
        result = handleSendLicenseReminder_(params);
        break;
      case 'send_expiry_reminders':
        result = checkAndSendExpiryReminders_(params);
        break;
      case 'install_expiry_trigger':
        result = handleInstallExpiryTrigger_(params);
        break;
      case 'ensure_drive_module_folder':
        result = handleEnsureDriveModuleFolder_(params);
        break;
      case 'upload_module_to_drive':
        result = handleUploadModuleToDrive_(params);
        break;
      case 'setup_database':
        result = setupDatabase(params);
        break;
      default:
        result = {
          success: false,
          status: 'ERROR',
          message: 'Parameter action tidak valid atau kosong.'
        };
    }
  } catch (err) {
    result = {
      success: false,
      status: 'ERROR',
      message: 'Terjadi kesalahan server: ' + err.message
    };
  } finally {
    CURRENT_REQUEST_SHEET_URL_ = '';
  }

  return ContentService
    .createTextOutput(JSON.stringify(result))
    .setMimeType(ContentService.MimeType.JSON);
}

function handlePing_(params) {
  var ss = getTargetSpreadsheet_(params && params.spreadsheet_url ? params.spreadsheet_url : '');
  return {
    success: true,
    status: 'OK',
    version: SCRIPT_VERSION,
    script_version: SCRIPT_VERSION,
    app_version: APP_VERSION_STR,
    admin_email: ADMIN_EMAIL,
    admin_notify_emails: ADMIN_NOTIFY_EMAILS,
    spreadsheet_id: ss.getId(),
    spreadsheet_name: ss.getName(),
    message: 'Koneksi Google Apps Script & Google Sheets AHA MATH LAB v' + SCRIPT_VERSION + ' aktif.'
  };
}

function isSuperAdmin_(username) {
  var uTarget = String(username || '').trim();
  if (!uTarget) return false;
  var ss = getTargetSpreadsheet_();
  var adminSheet = ensureSheetWithHeaders_(ss, SHEET_NAMES.ADMIN, HEADERS.ADMIN);
  if (adminSheet.getLastRow() < 2) return false;
  var rows = adminSheet.getRange(2, 1, adminSheet.getLastRow() - 1, 3).getValues();
  for (var i = 0; i < rows.length; i++) {
    if (String(rows[i][0] || '').trim() === uTarget) {
      var role = String(rows[i][2] || '').trim();
      if (!role && (uTarget === 'superadmin' || uTarget === 'admin')) return true;
      return role === 'Super Admin';
    }
  }
  return false;
}

function hasRolePermission_(username, tabKey, actionKey, defaultAllowIfMissing) {
  var uTarget = String(username || '').trim();
  if (!uTarget) return false;
  if (isSuperAdmin_(uTarget)) return true;
  var ss = getTargetSpreadsheet_();
  var adminSheet = ensureSheetWithHeaders_(ss, SHEET_NAMES.ADMIN, HEADERS.ADMIN);
  var found = false;
  var role = 'Admin';
  if (adminSheet.getLastRow() >= 2) {
    var rows = adminSheet.getRange(2, 1, adminSheet.getLastRow() - 1, 3).getValues();
    for (var i = 0; i < rows.length; i++) {
      if (String(rows[i][0] || '').trim() === uTarget) {
        found = true;
        role = String(rows[i][2] || 'Admin').trim() === 'Super Admin' ? 'Super Admin' : 'Admin';
        break;
      }
    }
  }
  if (!found) return false;
  if (role === 'Super Admin') return true;
  var settingsSheet = ensureSheetWithHeaders_(ss, SHEET_NAMES.PENGATURAN, HEADERS.PENGATURAN);
  var cfgMap = getSettingMap_(settingsSheet);
  var rpRaw = cfgMap.role_permissions || DEFAULT_ROLE_PERMISSIONS_JSON_;
  try {
    var rp = JSON.parse(rpRaw);
    var rc = rp && rp[role];
    if (!rc) return false;
    if (tabKey) {
      var tabVal = rc.tabs ? rc.tabs[tabKey] : undefined;
      if (tabVal === undefined ? !defaultAllowIfMissing : tabVal !== true) return false;
    }
    if (actionKey) {
      var actVal = rc.actions ? rc.actions[actionKey] : undefined;
      if (actVal === undefined ? !defaultAllowIfMissing : actVal !== true) return false;
    }
    return true;
  } catch (e) {
    return false;
  }
}

function parseAllowedLabsList_(rawVal) {
  if (rawVal === undefined || rawVal === null) return ALL_LAB_IDS_.slice();
  if (Array.isArray(rawVal)) {
    var outArr = [];
    for (var i = 0; i < rawVal.length; i++) {
      var idUp = String(rawVal[i] || '').trim().toUpperCase();
      if (ALL_LAB_IDS_.indexOf(idUp) !== -1 && outArr.indexOf(idUp) === -1) {
        outArr.push(idUp);
      }
    }
    return outArr;
  }
  var s = String(rawVal || '').trim();
  if (!s) return ALL_LAB_IDS_.slice();
  if (s.toUpperCase() === 'NONE') return [];
  if (s.toUpperCase() === 'ALL') return ALL_LAB_IDS_.slice();
  var parts = s.split(/[,;|]+/);
  var list = [];
  for (var j = 0; j < parts.length; j++) {
    var p = String(parts[j] || '').trim().toUpperCase();
    if (ALL_LAB_IDS_.indexOf(p) !== -1 && list.indexOf(p) === -1) {
      list.push(p);
    }
  }
  return list;
}

function serializeAllowedLabsVal_(rawVal) {
  if (rawVal === undefined || rawVal === null || rawVal === '') {
    return ALL_LAB_IDS_.join(',');
  }
  var parsed = parseAllowedLabsList_(rawVal);
  return parsed.length === 0 ? 'NONE' : parsed.join(',');
}

function handleVerify_(params) {
  var key = String(params.key || params.license_key || '').trim().toUpperCase();
  var devId = String(params.dev_id || '').trim();
  var devName = String(params.dev_name || 'Perangkat Tidak Dikenal').trim();
  var targetLab = String(params.lab || '').trim().toUpperCase();
  var reqModuleCode = String(params.module_code || '').trim().toUpperCase();
  var reqPrefix = String(params.prefix || '').trim().toUpperCase();

  if (!key || !devId) {
    return { status: 'INVALID', message: 'Parameter key dan dev_id wajib diisi' };
  }

  var lock = LockService.getScriptLock();
  lock.waitLock(10000);

  try {
    var ss = getTargetSpreadsheet_();
    var sheet = ensureSheetWithHeaders_(ss, SHEET_NAMES.LISENSI, HEADERS.LISENSI);
    var logSheet = ensureSheetWithHeaders_(ss, SHEET_NAMES.LOG, HEADERS.LOG);
    var histSheet = ensureSheetWithHeaders_(ss, SHEET_NAMES.HISTORI, HEADERS.HISTORI);

    var nowStr = formatTimestamp_(ss, new Date());
    var todayStr = formatDateOnly_(ss, new Date());
    var lastRow = sheet.getLastRow();

    if (lastRow < 2) {
      appendLog_(logSheet, nowStr, key, devId, devName, 'INVALID');
      return { status: 'INVALID', message: 'Kode lisensi tidak terdaftar' };
    }

    var values = sheet.getRange(2, 1, lastRow - 1, 16).getValues();
    var targetRowIndex = -1;
    var rowData = null;

    for (var i = 0; i < values.length; i++) {
      if (String(values[i][0] || '').trim().toUpperCase() === key) {
        targetRowIndex = i + 2;
        rowData = values[i];
        break;
      }
    }

    if (targetRowIndex === -1) {
      appendLog_(logSheet, nowStr, key, devId, devName, 'INVALID');
      appendUsageHistory_(histSheet, nowStr, key, '-', reqModuleCode || '-', 'TIDAK VALID', devId, devName, '-', 'Kode lisensi tidak ditemukan');
      return { status: 'INVALID', message: 'Kode lisensi tidak terdaftar' };
    }

    var clientNameVal = String(rowData[1] || '').trim();
    var statusVal = String(rowData[2] || '').trim();
    var expiredStr = normalizeDateString_(ss, rowData[3]);
    var slot1Id = String(rowData[4] || '').trim();
    var slot2Id = String(rowData[6] || '').trim();
    var allowedLabs = parseAllowedLabsList_(rowData[9]);
    var licModulesRaw = String(rowData[10] || '').trim().toUpperCase();
    var maxSlots = Math.max(2, Number(rowData[11] || 2) || 2);
    var extraSlots = parseExtraSlotsJson_(rowData[12]);

    // Validasi ketat kecocokan prefix & kode modul file Excel yang diunduh
    var keyPrefixPart = key.indexOf('-') !== -1 ? key.split('-')[0].trim() : '';
    if (reqPrefix && keyPrefixPart && reqPrefix !== keyPrefixPart) {
      appendLog_(logSheet, nowStr, key, devId, devName, 'INVALID_MODULE_PREFIX');
      appendUsageHistory_(histSheet, nowStr, key, clientNameVal, licModulesRaw || reqModuleCode || '-', 'DITOLAK (PREFIX TIDAK COCOK)', devId, devName, '-', 'Prefix dikirim (' + reqPrefix + ') tidak cocok dengan kode lisensi');
      return {
        status: 'BLOCKED',
        message: 'Prefix kode lisensi (' + reqPrefix + ') tidak valid untuk kode ini.'
      };
    }

    if (reqModuleCode) {
      var modTokens = licModulesRaw
        ? licModulesRaw.split(/[,;|/\\s]+/).filter(function (x) { return Boolean(x); })
        : [];
      if (modTokens.length > 0 && modTokens.indexOf(reqModuleCode) === -1) {
        appendLog_(logSheet, nowStr, key, devId, devName, 'INVALID_MODULE_PREFIX');
        appendUsageHistory_(histSheet, nowStr, key, clientNameVal, licModulesRaw, 'DITOLAK (PREFIX TIDAK COCOK)', devId, devName, '-', 'Lisensi untuk modul ' + licModulesRaw + ', dicoba pada file Excel ' + reqModuleCode);
        return {
          status: 'BLOCKED',
          message: 'Prefix/kode modul tidak cocok: lisensi ' + key + ' hanya berlaku untuk modul ' + licModulesRaw + ', bukan file Excel ' + reqModuleCode + '.'
        };
      }
    }

    if (statusVal.toLowerCase() !== 'aktif') {
      appendLog_(logSheet, nowStr, key, devId, devName, 'BLOCKED');
      appendUsageHistory_(histSheet, nowStr, key, clientNameVal, licModulesRaw || reqModuleCode || '-', 'DIBLOKIR', devId, devName, '-', 'Status lisensi nonaktif');
      return { status: 'BLOCKED', message: 'Lisensi dinonaktifkan oleh admin' };
    }

    if (expiredStr && expiredStr < todayStr) {
      appendLog_(logSheet, nowStr, key, devId, devName, 'EXPIRED');
      appendUsageHistory_(histSheet, nowStr, key, clientNameVal, licModulesRaw || reqModuleCode || '-', 'KADALUARSA', devId, devName, '-', 'Masa aktif berakhir pada ' + expiredStr);
      return { status: 'EXPIRED', message: 'Masa aktif lisensi habis' };
    }

    if (targetLab && ALL_LAB_IDS_.indexOf(targetLab) !== -1 && allowedLabs.indexOf(targetLab) === -1) {
      appendLog_(logSheet, nowStr, key, devId, devName, 'BLOCKED_' + targetLab);
      appendUsageHistory_(histSheet, nowStr, key, clientNameVal, licModulesRaw || reqModuleCode || '-', 'DIBLOKIR', devId, devName, '-', 'Lab ' + targetLab + ' tidak termasuk lisensi');
      return {
        status: 'BLOCKED',
        lab: targetLab,
        message: 'Lisensi tidak aktif untuk modul ' + targetLab
      };
    }

    if (devId === slot1Id || devId === slot2Id) {
      var existingSlotNo = devId === slot1Id ? 1 : 2;
      sheet.getRange(targetRowIndex, 9).setValue(nowStr);
      appendLog_(logSheet, nowStr, key, devId, devName, targetLab ? 'VALID_' + targetLab : 'VALID');
      appendUsageHistory_(histSheet, nowStr, key, clientNameVal, licModulesRaw || reqModuleCode || '-', 'SUDAH DIGUNAKAN', devId, devName, 'Slot ' + existingSlotNo, 'Validasi harian berhasil (berlaku hari ini)');
      return {
        status: 'VALID',
        message: 'Perangkat terverifikasi (berlaku 1 hari kalender)',
        slot: existingSlotNo,
        nama_klien: clientNameVal,
        expired_date: expiredStr || null,
        lab: targetLab || undefined
      };
    }

    for (var ei = 0; ei < extraSlots.length; ei++) {
      if (String(extraSlots[ei].id || '').trim() === devId) {
        var extraSlotNo = 3 + ei;
        extraSlots[ei].last_seen = nowStr;
        sheet.getRange(targetRowIndex, 9).setValue(nowStr);
        sheet.getRange(targetRowIndex, 13).setNumberFormat('@').setValue(JSON.stringify(extraSlots));
        appendLog_(logSheet, nowStr, key, devId, devName, targetLab ? 'VALID_' + targetLab : 'VALID');
        appendUsageHistory_(histSheet, nowStr, key, clientNameVal, licModulesRaw || reqModuleCode || '-', 'SUDAH DIGUNAKAN', devId, devName, 'Slot ' + extraSlotNo, 'Validasi harian berhasil (Slot ' + extraSlotNo + ')');
        return {
          status: 'VALID',
          message: 'Perangkat terverifikasi (Slot ' + extraSlotNo + ')',
          slot: extraSlotNo,
          nama_klien: clientNameVal,
          expired_date: expiredStr || null,
          lab: targetLab || undefined
        };
      }
    }

    if (!slot1Id) {
      sheet.getRange(targetRowIndex, 5).setNumberFormat('@').setValue(devId);
      sheet.getRange(targetRowIndex, 6).setValue(devName + ' (' + nowStr + ')');
      sheet.getRange(targetRowIndex, 9).setValue(nowStr);
      appendLog_(logSheet, nowStr, key, devId, devName, targetLab ? 'VALID_' + targetLab : 'VALID');
      appendUsageHistory_(histSheet, nowStr, key, clientNameVal, licModulesRaw || reqModuleCode || '-', 'SUDAH DIGUNAKAN', devId, devName, 'Slot 1', 'Aktivasi perdana Slot 1');
      return {
        status: 'VALID',
        message: 'Terdaftar di Slot 1',
        slot: 1,
        nama_klien: clientNameVal,
        expired_date: expiredStr || null,
        lab: targetLab || undefined
      };
    }

    if (!slot2Id) {
      sheet.getRange(targetRowIndex, 7).setNumberFormat('@').setValue(devId);
      sheet.getRange(targetRowIndex, 8).setValue(devName + ' (' + nowStr + ')');
      sheet.getRange(targetRowIndex, 9).setValue(nowStr);
      appendLog_(logSheet, nowStr, key, devId, devName, targetLab ? 'VALID_' + targetLab : 'VALID');
      appendUsageHistory_(histSheet, nowStr, key, clientNameVal, licModulesRaw || reqModuleCode || '-', 'SUDAH DIGUNAKAN', devId, devName, 'Slot 2', 'Aktivasi perdana Slot 2');
      return {
        status: 'VALID',
        message: 'Terdaftar di Slot 2',
        slot: 2,
        nama_klien: clientNameVal,
        expired_date: expiredStr || null,
        lab: targetLab || undefined
      };
    }

    if (2 + extraSlots.length < maxSlots) {
      var newSlotNo = 3 + extraSlots.length;
      extraSlots.push({ id: devId, info: devName + ' (' + nowStr + ')', last_seen: nowStr });
      sheet.getRange(targetRowIndex, 9).setValue(nowStr);
      sheet.getRange(targetRowIndex, 13).setNumberFormat('@').setValue(JSON.stringify(extraSlots));
      appendLog_(logSheet, nowStr, key, devId, devName, targetLab ? 'VALID_' + targetLab : 'VALID');
      appendUsageHistory_(histSheet, nowStr, key, clientNameVal, licModulesRaw || reqModuleCode || '-', 'SUDAH DIGUNAKAN', devId, devName, 'Slot ' + newSlotNo, 'Aktivasi perdana Slot ' + newSlotNo);
      return {
        status: 'VALID',
        message: 'Terdaftar di Slot ' + newSlotNo,
        slot: newSlotNo,
        nama_klien: clientNameVal,
        expired_date: expiredStr || null,
        lab: targetLab || undefined
      };
    }

    appendLog_(logSheet, nowStr, key, devId, devName, 'LIMIT_REACHED');
    appendUsageHistory_(histSheet, nowStr, key, clientNameVal, licModulesRaw || reqModuleCode || '-', 'KUOTA PENUH', devId, devName, '-', 'Batas ' + maxSlots + ' perangkat tercapai');
    return { status: 'LIMIT_REACHED', message: 'Batas maksimal ' + maxSlots + ' perangkat telah tercapai' };
  } finally {
    lock.releaseLock();
  }
}

function parseExtraSlotsJson_(raw) {
  var s = String(raw || '').trim();
  if (!s) return [];
  try {
    var parsed = JSON.parse(s);
    return Array.isArray(parsed) ? parsed : [];
  } catch (e) {
    return [];
  }
}

function handleLogin_(params) {
  var username = String(params.username || '').trim();
  var password = String(params.password || '').trim();

  if (!username || !password) {
    return { success: false, message: 'Username dan password wajib diisi.' };
  }

  var ss = getTargetSpreadsheet_();
  var adminSheet = ensureSheetWithHeaders_(ss, SHEET_NAMES.ADMIN, HEADERS.ADMIN);
  if (adminSheet.getLastRow() < 2) {
    adminSheet.appendRow(['superadmin', 'super123', 'Super Admin']);
    adminSheet.appendRow(['admin', 'admin123', 'Admin']);
  }

  var rows = adminSheet.getRange(2, 1, adminSheet.getLastRow() - 1, 3).getValues();
  for (var i = 0; i < rows.length; i++) {
    var u = String(rows[i][0] || '').trim();
    var p = String(rows[i][1] || '').trim();
    var rawRole = String(rows[i][2] || '').trim();
    var resolvedRole = rawRole
      ? (rawRole === 'Super Admin' ? 'Super Admin' : 'Admin')
      : (u === 'superadmin' || u === 'admin' ? 'Super Admin' : 'Admin');

    if (u === username && p === password) {
      return {
        success: true,
        username: u,
        role: resolvedRole,
        message: 'Login berhasil'
      };
    }
  }

  return { success: false, message: 'Username atau password tidak sesuai.' };
}

function handleGetDashboard_(params) {
  var ss = getTargetSpreadsheet_();
  var lisensiSheet = ensureSheetWithHeaders_(ss, SHEET_NAMES.LISENSI, HEADERS.LISENSI);
  var logSheet = ensureSheetWithHeaders_(ss, SHEET_NAMES.LOG, HEADERS.LOG);
  var histSheet = ensureSheetWithHeaders_(ss, SHEET_NAMES.HISTORI, HEADERS.HISTORI);
  var settingsSheet = ensureSheetWithHeaders_(ss, SHEET_NAMES.PENGATURAN, HEADERS.PENGATURAN);
  var pembelianSheet = ensureSheetWithHeaders_(ss, SHEET_NAMES.PEMBELIAN, HEADERS.PEMBELIAN);

  var orderContactMap = {};
  if (pembelianSheet.getLastRow() >= 2) {
    var pRows = pembelianSheet.getRange(2, 1, pembelianSheet.getLastRow() - 1, 22).getValues();
    for (var pi = 0; pi < pRows.length; pi++) {
      var oKey = String(pRows[pi][20] || '').trim().toUpperCase();
      if (oKey) {
        orderContactMap[oKey] = {
          email: String(pRows[pi][2] || '').trim(),
          wa: String(pRows[pi][3] || '').trim()
        };
      }
    }
  }

  var licenses = [];
  var lLast = lisensiSheet.getLastRow();
  if (lLast >= 2) {
    var lRows = lisensiSheet.getRange(2, 1, lLast - 1, 16).getValues();
    for (var i = 0; i < lRows.length; i++) {
      var r = lRows[i];
      var key = String(r[0] || '').trim();
      if (!key) continue;
      var kUp = key.toUpperCase();
      var fallbackContact = orderContactMap[kUp] || { email: '', wa: '' };
      licenses.push({
        license_key: key,
        nama_klien: String(r[1] || '').trim(),
        status: String(r[2] || 'Aktif').trim() || 'Aktif',
        expired_date: normalizeDateString_(ss, r[3]),
        slot_1_id: String(r[4] || '').trim(),
        slot_1_info: String(r[5] || '').trim(),
        slot_2_id: String(r[6] || '').trim(),
        slot_2_info: String(r[7] || '').trim(),
        last_seen: normalizeDateTimeString_(ss, r[8]),
        allowed_labs: parseAllowedLabsList_(r[9]),
        kode_modul: String(r[10] || '').trim(),
        max_slots: Math.max(2, Number(r[11] || 2) || 2),
        extra_slots: parseExtraSlotsJson_(r[12]),
        email_klien: String(r[13] || '').trim() || fallbackContact.email,
        no_whatsapp: normalizeWhatsappGas_(r[14]) || normalizeWhatsappGas_(fallbackContact.wa),
        last_reminder_at: normalizeDateTimeString_(ss, r[15])
      });
    }
  }

  var logs = [];
  var logLast = logSheet.getLastRow();
  if (logLast >= 2) {
    var totalLogRows = logLast - 1;
    var count = Math.min(200, totalLogRows);
    var startRow = logLast - count + 1;
    var logRows = logSheet.getRange(startRow, 1, count, 5).getValues();
    for (var j = logRows.length - 1; j >= 0; j--) {
      var lr = logRows[j];
      logs.push({
        waktu: normalizeDateTimeString_(ss, lr[0]),
        license_key: String(lr[1] || '').trim(),
        device_id: String(lr[2] || '').trim(),
        device_name: String(lr[3] || '').trim(),
        hasil: String(lr[4] || '').trim()
      });
    }
  }

  var defaultValidityDays = '365';
  var spreadsheetUrl = DEFAULT_SPREADSHEET_URL;
  var rolePermissionsJson = '';
  if (settingsSheet.getLastRow() >= 2) {
    var sRows = settingsSheet.getRange(2, 1, settingsSheet.getLastRow() - 1, 2).getValues();
    for (var s = 0; s < sRows.length; s++) {
      var kName = String(sRows[s][0] || '').trim();
      if (kName === 'default_validity_days') {
        defaultValidityDays = String(sRows[s][1] || '');
      } else if (kName === 'spreadsheet_url' && sRows[s][1]) {
        spreadsheetUrl = String(sRows[s][1]).trim();
      } else if (kName === 'role_permissions' && sRows[s][1]) {
        rolePermissionsJson = String(sRows[s][1]).trim();
      }
    }
  }

  var users = [];
  if (isSuperAdmin_(params.actor_username)) {
    users = readUsersList_(ss);
  }

  var isAdminActor = isAuthorizedAdminUser_(params && params.actor_username);
  var rawSiteCfg = readChunkedSetting_(settingsSheet, 'site_config_json');
  var parsedSiteCfg = null;
  if (rawSiteCfg) {
    try {
      parsedSiteCfg = JSON.parse(rawSiteCfg);
      if (!isAdminActor && parsedSiteCfg && typeof parsedSiteCfg === 'object') {
        delete parsedSiteCfg.excelAdminPassword;
        delete parsedSiteCfg.hostingerUploadSecret;
        if (parsedSiteCfg.expiryReminder && typeof parsedSiteCfg.expiryReminder === 'object') {
          delete parsedSiteCfg.expiryReminder.waApiToken;
        }
      }
    } catch (eCfg) {
      parsedSiteCfg = null;
    }
  }

  var usageHistory = [];
  var histLast = histSheet.getLastRow();
  if (histLast >= 2) {
    var totalHistRows = histLast - 1;
    var hCount = Math.min(300, totalHistRows);
    var hStart = histLast - hCount + 1;
    var histRows = histSheet.getRange(hStart, 1, hCount, 9).getValues();
    for (var hi = histRows.length - 1; hi >= 0; hi--) {
      var hr = histRows[hi];
      usageHistory.push({
        waktu: normalizeDateTimeString_(ss, hr[0]),
        license_key: String(hr[1] || '').trim(),
        nama_klien: String(hr[2] || '').trim(),
        kode_modul: String(hr[3] || '').trim(),
        status_penggunaan: String(hr[4] || '').trim(),
        device_id: String(hr[5] || '').trim(),
        device_name: String(hr[6] || '').trim(),
        slot_digunakan: String(hr[7] || '').trim(),
        keterangan: String(hr[8] || '').trim()
      });
    }
  }

  return {
    success: true,
    version: SCRIPT_VERSION,
    licenses: licenses,
    logs: logs,
    usage_history: usageHistory,
    users: users,
    site_config: parsedSiteCfg,
    visitor_stats: readVisitorStatsFromSheet_(settingsSheet),
    settings: {
      default_validity_days: defaultValidityDays,
      spreadsheet_url: spreadsheetUrl,
      role_permissions: rolePermissionsJson
    }
  };
}

function handleAddLicense_(params) {
  var key = String(params.license_key || '').trim().toUpperCase();
  var nama = String(params.nama_klien || '').trim();
  var ss = getTargetSpreadsheet_();
  var expired = normalizeDateString_(ss, params.expired_date || '');
  var status = String(params.status || 'Aktif').trim();
  var allowedLabsStr = serializeAllowedLabsVal_(params.allowed_labs);

  if (!key || !nama) {
    return { success: false, message: 'Kode lisensi dan nama klien wajib diisi.' };
  }

  var lock = LockService.getScriptLock();
  lock.waitLock(10000);

  try {
    var sheet = ensureSheetWithHeaders_(ss, SHEET_NAMES.LISENSI, HEADERS.LISENSI);
    var lastRow = sheet.getLastRow();

    if (lastRow >= 2) {
      var existing = sheet.getRange(2, 1, lastRow - 1, 1).getValues();
      for (var i = 0; i < existing.length; i++) {
        if (String(existing[i][0] || '').trim().toUpperCase() === key) {
          return { success: false, message: 'Kode lisensi sudah terdaftar.' };
        }
      }
    }

    var kodeModul = String(params.kode_modul || '').trim().toUpperCase();
    if (!kodeModul && key.indexOf('-') !== -1) {
      kodeModul = key.split('-')[0].replace(/[^A-Z0-9]/g, '').slice(0, 12);
    }

    var maxSlots = Math.max(2, Number(params.max_slots || 2) || 2);
    var emailKlien = String(params.email_klien || '').trim();
    var waKlien = normalizeWhatsappGas_(params.no_whatsapp || '');

    var newRow = lastRow + 1;
    // Wajib setNumberFormat('@') SEBELUM setValues agar angka 0 di depan WA & tanggal tidak hilang
    sheet.getRange(newRow, 1, 1, 16).setNumberFormat('@');
    sheet.getRange(newRow, 1, 1, 16).setValues([[
      key,
      nama,
      status === 'Nonaktif' ? 'Nonaktif' : 'Aktif',
      expired,
      '',
      '',
      '',
      '',
      '',
      allowedLabsStr,
      kodeModul,
      String(maxSlots),
      '[]',
      emailKlien,
      waKlien,
      ''
    ]]);
    SpreadsheetApp.flush();

    return { success: true, message: 'Lisensi berhasil ditambahkan.' };
  } finally {
    lock.releaseLock();
  }
}

function handleBulkAddLicenses_(params) {
  var items = Array.isArray(params.items) ? params.items : [];
  if (items.length === 0) {
    return { success: false, message: 'Daftar lisensi yang dikirim kosong.' };
  }
  if (items.length > 50) {
    items = items.slice(0, 50);
  }

  var lock = LockService.getScriptLock();
  lock.waitLock(15000);

  try {
    var ss = getTargetSpreadsheet_();
    var sheet = ensureSheetWithHeaders_(ss, SHEET_NAMES.LISENSI, HEADERS.LISENSI);
    var lastRow = sheet.getLastRow();
    var existingSet = {};

    if (lastRow >= 2) {
      var existing = sheet.getRange(2, 1, lastRow - 1, 1).getValues();
      for (var i = 0; i < existing.length; i++) {
        var ek = String(existing[i][0] || '').trim().toUpperCase();
        if (ek) existingSet[ek] = true;
      }
    }

    var toAppend = [];
    var duplicates = [];
    var invalidCount = 0;

    for (var j = 0; j < items.length; j++) {
      var rawItem = items[j];
      if (!rawItem) continue;
      var k = String(rawItem.license_key || '').trim().toUpperCase();
      var nama = String(rawItem.nama_klien || '').trim();
      var st = String(rawItem.status || 'Aktif').trim() === 'Nonaktif' ? 'Nonaktif' : 'Aktif';
      var exp = normalizeDateString_(ss, rawItem.expired_date || '');
      var labs = serializeAllowedLabsVal_(rawItem.allowed_labs);

      var kodeModul = String(rawItem.kode_modul || '').trim().toUpperCase();
      if (rawItem.kode_modul === undefined && k.indexOf('-') !== -1) {
        kodeModul = k.split('-')[0].replace(/[^A-Z0-9]/g, '').slice(0, 12);
      }

      if (!k || !nama) {
        invalidCount++;
        continue;
      }
      if (existingSet[k]) {
        duplicates.push(k);
        continue;
      }
      existingSet[k] = true;
      toAppend.push([k, nama, st, exp, '', '', '', '', '', labs, kodeModul]);
    }

    if (toAppend.length > 0) {
      var startRow = lastRow + 1;
      sheet.getRange(startRow, 1, toAppend.length, 11).setValues(toAppend);
      sheet.getRange(startRow, 1, toAppend.length, 1).setNumberFormat('@');
      sheet.getRange(startRow, 4, toAppend.length, 1).setNumberFormat('@');
      sheet.getRange(startRow, 10, toAppend.length, 1).setNumberFormat('@');
      sheet.getRange(startRow, 11, toAppend.length, 1).setNumberFormat('@');
    }

    var msgParts = [toAppend.length + ' lisensi berhasil ditambahkan'];
    if (duplicates.length > 0) msgParts.push(duplicates.length + ' duplikat dilewati');
    if (invalidCount > 0) msgParts.push(invalidCount + ' baris tidak lengkap dilewati');
    SpreadsheetApp.flush();

    return {
      success: true,
      added_count: toAppend.length,
      skipped_duplicates: duplicates,
      message: msgParts.join(', ') + '.'
    };
  } finally {
    lock.releaseLock();
  }
}

function handleUpdateLicense_(params) {
  var key = String(params.license_key || '').trim().toUpperCase();
  var nama = String(params.nama_klien || '').trim();
  var status = String(params.status || 'Aktif').trim() === 'Nonaktif' ? 'Nonaktif' : 'Aktif';
  var ss = getTargetSpreadsheet_();
  var expired = normalizeDateString_(ss, params.expired_date || '');

  if (!key || !nama) {
    return { success: false, message: 'Kode lisensi dan nama klien wajib diisi.' };
  }

  var lock = LockService.getScriptLock();
  lock.waitLock(10000);

  try {
    var sheet = ensureSheetWithHeaders_(ss, SHEET_NAMES.LISENSI, HEADERS.LISENSI);
    var rowIdx = findLicenseRow_(sheet, key);
    if (rowIdx === -1) return { success: false, message: 'Lisensi tidak ditemukan.' };

    sheet.getRange(rowIdx, 2).setValue(nama);
    sheet.getRange(rowIdx, 3).setValue(status);
    sheet.getRange(rowIdx, 4).setNumberFormat('@').setValue(expired);
    if (params.allowed_labs !== undefined) {
      sheet.getRange(rowIdx, 10).setNumberFormat('@').setValue(serializeAllowedLabsVal_(params.allowed_labs));
    }
    if (params.kode_modul !== undefined) {
      sheet.getRange(rowIdx, 11).setNumberFormat('@').setValue(String(params.kode_modul || '').trim().toUpperCase());
    }
    if (params.max_slots !== undefined) {
      sheet.getRange(rowIdx, 12).setNumberFormat('@').setValue(String(Math.max(2, Number(params.max_slots || 2) || 2)));
    }
    if (params.email_klien !== undefined) {
      sheet.getRange(rowIdx, 14).setNumberFormat('@').setValue(String(params.email_klien || '').trim());
    }
    if (params.no_whatsapp !== undefined) {
      sheet.getRange(rowIdx, 15).setNumberFormat('@').setValue(normalizeWhatsappGas_(params.no_whatsapp || ''));
    }
    SpreadsheetApp.flush();
    return { success: true, message: 'Data lisensi berhasil diperbarui.' };
  } finally {
    lock.releaseLock();
  }
}

function handleBulkLicenses_(params) {
  var keys = params.license_keys || [];
  var operation = String(params.operation || '').trim().toLowerCase();

  if (!Array.isArray(keys) || keys.length === 0) {
    return { success: false, message: 'Pilih minimal 1 kode lisensi.' };
  }

  var keySet = {};
  for (var i = 0; i < keys.length; i++) {
    keySet[String(keys[i] || '').trim().toUpperCase()] = true;
  }

  var lock = LockService.getScriptLock();
  lock.waitLock(10000);

  try {
    var ss = getTargetSpreadsheet_();
    var sheet = ensureSheetWithHeaders_(ss, SHEET_NAMES.LISENSI, HEADERS.LISENSI);
    var lastRow = sheet.getLastRow();
    if (lastRow < 2) return { success: false, message: 'Data lisensi kosong.' };

    var allKeys = sheet.getRange(2, 1, lastRow - 1, 1).getValues();
    var affected = 0;

    for (var r = allKeys.length - 1; r >= 0; r--) {
      var k = String(allKeys[r][0] || '').trim().toUpperCase();
      if (!keySet[k]) continue;
      var rowNum = r + 2;

      if (operation === 'activate') {
        sheet.getRange(rowNum, 3).setValue('Aktif');
        affected++;
      } else if (operation === 'block') {
        sheet.getRange(rowNum, 3).setValue('Nonaktif');
        affected++;
      } else if (operation === 'reset_slots') {
        sheet.getRange(rowNum, 5, 1, 4).setValues([['', '', '', '']]);
        affected++;
      } else if (operation === 'set_labs' && params.allowed_labs !== undefined) {
        sheet.getRange(rowNum, 10).setNumberFormat('@').setValue(serializeAllowedLabsVal_(params.allowed_labs));
        affected++;
      } else if (operation === 'delete') {
        sheet.deleteRow(rowNum);
        affected++;
      }
    }

    SpreadsheetApp.flush();
    return {
      success: true,
      message: affected + ' lisensi berhasil diproses (' + operation + ').'
    };
  } finally {
    lock.releaseLock();
  }
}

function handleUpdateExpiry_(params) {
  var key = String(params.license_key || '').trim().toUpperCase();
  var ss = getTargetSpreadsheet_();
  var expired = normalizeDateString_(ss, params.expired_date || '');
  if (!key) return { success: false, message: 'Parameter license_key wajib diisi.' };

  var lock = LockService.getScriptLock();
  lock.waitLock(10000);

  try {
    var sheet = ensureSheetWithHeaders_(ss, SHEET_NAMES.LISENSI, HEADERS.LISENSI);
    var rowIdx = findLicenseRow_(sheet, key);
    if (rowIdx === -1) return { success: false, message: 'Lisensi tidak ditemukan.' };
    sheet.getRange(rowIdx, 4).setNumberFormat('@').setValue(expired);
    SpreadsheetApp.flush();
    return { success: true, message: 'Masa berlaku lisensi berhasil diperbarui.' };
  } finally {
    lock.releaseLock();
  }
}

function handleToggleStatus_(params) {
  var key = String(params.license_key || '').trim().toUpperCase();
  if (!key) return { success: false, message: 'Parameter license_key wajib diisi.' };

  var lock = LockService.getScriptLock();
  lock.waitLock(10000);

  try {
    var ss = getTargetSpreadsheet_();
    var sheet = ensureSheetWithHeaders_(ss, SHEET_NAMES.LISENSI, HEADERS.LISENSI);
    var rowIdx = findLicenseRow_(sheet, key);
    if (rowIdx === -1) return { success: false, message: 'Lisensi tidak ditemukan.' };

    var current = String(sheet.getRange(rowIdx, 3).getValue() || '').trim();
    var nextStatus = current.toLowerCase() === 'aktif' ? 'Nonaktif' : 'Aktif';
    sheet.getRange(rowIdx, 3).setValue(nextStatus);
    SpreadsheetApp.flush();

    return { success: true, status: nextStatus, message: 'Status diubah menjadi ' + nextStatus };
  } finally {
    lock.releaseLock();
  }
}

function handleToggleLicenseLab_(params) {
  var key = String(params.license_key || '').trim().toUpperCase();
  var labId = String(params.lab_id || '').trim().toUpperCase();
  if (!key || !labId) {
    return { success: false, message: 'Parameter license_key dan lab_id wajib diisi.' };
  }
  if (ALL_LAB_IDS_.indexOf(labId) === -1) {
    return { success: false, message: 'ID Lab tidak dikenali: ' + labId };
  }

  var lock = LockService.getScriptLock();
  lock.waitLock(10000);

  try {
    var ss = getTargetSpreadsheet_();
    var sheet = ensureSheetWithHeaders_(ss, SHEET_NAMES.LISENSI, HEADERS.LISENSI);
    var rowIdx = findLicenseRow_(sheet, key);
    if (rowIdx === -1) return { success: false, message: 'Lisensi tidak ditemukan.' };

    var currentLabs = parseAllowedLabsList_(sheet.getRange(rowIdx, 10).getValue());
    var hasLab = currentLabs.indexOf(labId) !== -1;
    var nextEnabled = params.enabled !== undefined ? Boolean(params.enabled) : !hasLab;

    if (nextEnabled && !hasLab) {
      currentLabs.push(labId);
    } else if (!nextEnabled && hasLab) {
      currentLabs = currentLabs.filter(function (id) { return id !== labId; });
    }

    var serialized = currentLabs.length === 0 ? 'NONE' : currentLabs.join(',');
    sheet.getRange(rowIdx, 10).setNumberFormat('@').setValue(serialized);
    SpreadsheetApp.flush();

    return {
      success: true,
      allowed_labs: currentLabs,
      message: labId + (nextEnabled ? ' diaktifkan' : ' dinonaktifkan') + ' pada lisensi ' + key
    };
  } finally {
    lock.releaseLock();
  }
}

function handleResetSlot_(params) {
  var key = String(params.license_key || '').trim().toUpperCase();
  var slot = String(params.slot || 'all').trim().toLowerCase();
  if (!key) return { success: false, message: 'Parameter license_key wajib diisi.' };

  var lock = LockService.getScriptLock();
  lock.waitLock(10000);

  try {
    var ss = getTargetSpreadsheet_();
    var sheet = ensureSheetWithHeaders_(ss, SHEET_NAMES.LISENSI, HEADERS.LISENSI);
    var rowIdx = findLicenseRow_(sheet, key);
    if (rowIdx === -1) return { success: false, message: 'Lisensi tidak ditemukan.' };

    if (slot === '1' || slot === 'all') {
      sheet.getRange(rowIdx, 5, 1, 2).setValues([['', '']]);
    }
    if (slot === '2' || slot === 'all') {
      sheet.getRange(rowIdx, 7, 1, 2).setValues([['', '']]);
    }
    if (slot === 'all') {
      sheet.getRange(rowIdx, 13).setNumberFormat('@').setValue('[]');
    } else if (Number(slot) >= 3) {
      var idxExtra = Number(slot) - 3;
      var exArr = parseExtraSlotsJson_(sheet.getRange(rowIdx, 13).getValue());
      if (idxExtra >= 0 && idxExtra < exArr.length) {
        exArr.splice(idxExtra, 1);
        sheet.getRange(rowIdx, 13).setNumberFormat('@').setValue(JSON.stringify(exArr));
      }
    }

    SpreadsheetApp.flush();
    return { success: true, message: 'Slot perangkat berhasil direset.' };
  } finally {
    lock.releaseLock();
  }
}

function handleDeleteLicense_(params) {
  var key = String(params.license_key || '').trim().toUpperCase();
  if (!key) return { success: false, message: 'Parameter license_key wajib diisi.' };

  var lock = LockService.getScriptLock();
  lock.waitLock(10000);

  try {
    var ss = getTargetSpreadsheet_();
    var sheet = ensureSheetWithHeaders_(ss, SHEET_NAMES.LISENSI, HEADERS.LISENSI);
    var lastRow = sheet.getLastRow();
    if (lastRow < 2) return { success: false, message: 'Lisensi tidak ditemukan.' };

    var allKeys = sheet.getRange(2, 1, lastRow - 1, 1).getValues();
    var deletedCount = 0;
    for (var i = allKeys.length - 1; i >= 0; i--) {
      if (String(allKeys[i][0] || '').trim().toUpperCase() === key) {
        sheet.deleteRow(i + 2);
        deletedCount++;
      }
    }

    if (deletedCount === 0) {
      return { success: false, message: 'Lisensi tidak ditemukan.' };
    }

    SpreadsheetApp.flush();
    return { success: true, deleted_count: deletedCount, message: 'Lisensi berhasil dihapus dari database.' };
  } finally {
    lock.releaseLock();
  }
}

function handleClearLogs_() {
  var lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    var ss = getTargetSpreadsheet_();
    var logSheet = ensureSheetWithHeaders_(ss, SHEET_NAMES.LOG, HEADERS.LOG);
    var lastRow = logSheet.getLastRow();
    if (lastRow >= 2) {
      logSheet.deleteRows(2, lastRow - 1);
    }
    SpreadsheetApp.flush();
    return { success: true, message: 'Seluruh log aktivitas berhasil dihapus.' };
  } finally {
    lock.releaseLock();
  }
}

function handleDeleteLog_(params) {
  var waktu = String(params.waktu || '').trim();
  var key = String(params.license_key || '').trim().toUpperCase();
  var devId = String(params.device_id || '').trim();

  var lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    var ss = getTargetSpreadsheet_();
    var logSheet = ensureSheetWithHeaders_(ss, SHEET_NAMES.LOG, HEADERS.LOG);
    var lastRow = logSheet.getLastRow();
    if (lastRow < 2) return { success: false, message: 'Log tidak ditemukan.' };

    var rows = logSheet.getRange(2, 1, lastRow - 1, 5).getValues();
    for (var i = rows.length - 1; i >= 0; i--) {
      var rWaktu = normalizeDateTimeString_(ss, rows[i][0]);
      var rKey = String(rows[i][1] || '').trim().toUpperCase();
      var rDev = String(rows[i][2] || '').trim();
      if (rWaktu === waktu && rKey === key && rDev === devId) {
        logSheet.deleteRow(i + 2);
        SpreadsheetApp.flush();
        return { success: true, message: 'Log aktivitas dihapus.' };
      }
    }
    return { success: false, message: 'Log aktivitas tidak ditemukan.' };
  } finally {
    lock.releaseLock();
  }
}

function handleClearUsageHistory_() {
  var lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    var ss = getTargetSpreadsheet_();
    var histSheet = ensureSheetWithHeaders_(ss, SHEET_NAMES.HISTORI, HEADERS.HISTORI);
    var lastRow = histSheet.getLastRow();
    if (lastRow >= 2) {
      histSheet.deleteRows(2, lastRow - 1);
    }
    SpreadsheetApp.flush();
    return { success: true, message: 'Seluruh histori Log Lisensi berhasil dihapus.' };
  } finally {
    lock.releaseLock();
  }
}

function handleDeleteUsageHistory_(params) {
  var key = String(params.license_key || '').trim().toUpperCase();
  var waktu = String(params.waktu || '').trim();
  var devId = String(params.device_id || '').trim();
  var deleteAllForKey = params.delete_all_for_key === true || String(params.delete_all_for_key || '') === 'true' || (!waktu && Boolean(key));

  if (!key) {
    return { success: false, message: 'Parameter license_key wajib diisi.' };
  }

  var lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    var ss = getTargetSpreadsheet_();
    var histSheet = ensureSheetWithHeaders_(ss, SHEET_NAMES.HISTORI, HEADERS.HISTORI);
    var lastRow = histSheet.getLastRow();
    if (lastRow < 2) return { success: false, message: 'Histori penggunaan lisensi tidak ditemukan.' };

    var rows = histSheet.getRange(2, 1, lastRow - 1, 9).getValues();
    var deleted = 0;
    for (var i = rows.length - 1; i >= 0; i--) {
      var rWaktu = normalizeDateTimeString_(ss, rows[i][0]);
      var rKey = String(rows[i][1] || '').trim().toUpperCase();
      var rDev = String(rows[i][5] || '').trim();
      if (rKey !== key) continue;
      if (deleteAllForKey) {
        histSheet.deleteRow(i + 2);
        deleted++;
      } else if (rWaktu === waktu && rDev === devId) {
        histSheet.deleteRow(i + 2);
        deleted++;
        break;
      }
    }

    if (deleted === 0) {
      return { success: false, message: 'Data histori penggunaan tidak ditemukan di Google Sheets.' };
    }
    SpreadsheetApp.flush();
    return {
      success: true,
      deleted_count: deleted,
      message: deleteAllForKey
        ? deleted + ' histori Log Lisensi untuk ' + key + ' dihapus.'
        : 'Baris histori Log Lisensi berhasil dihapus.'
    };
  } finally {
    lock.releaseLock();
  }
}

function handleGetLicenseLogs_(params) {
  var key = String((params && params.license_key) || '').trim().toUpperCase();
  if (!key) {
    return { success: false, message: 'Parameter license_key wajib diisi.' };
  }
  var ss = getTargetSpreadsheet_();
  var logSheet = ensureSheetWithHeaders_(ss, SHEET_NAMES.LOG, HEADERS.LOG);
  var histSheet = ensureSheetWithHeaders_(ss, SHEET_NAMES.HISTORI, HEADERS.HISTORI);

  var logs = [];
  if (logSheet.getLastRow() >= 2) {
    var logRows = logSheet.getRange(2, 1, logSheet.getLastRow() - 1, 5).getValues();
    for (var i = logRows.length - 1; i >= 0; i--) {
      var rKey = String(logRows[i][1] || '').trim().toUpperCase();
      if (rKey !== key) continue;
      logs.push({
        waktu: normalizeDateTimeString_(ss, logRows[i][0]),
        license_key: String(logRows[i][1] || '').trim(),
        device_id: String(logRows[i][2] || '').trim(),
        device_name: String(logRows[i][3] || '').trim(),
        hasil: String(logRows[i][4] || '').trim()
      });
    }
  }

  var usageHistory = [];
  if (histSheet.getLastRow() >= 2) {
    var hRows = histSheet.getRange(2, 1, histSheet.getLastRow() - 1, 9).getValues();
    for (var j = hRows.length - 1; j >= 0; j--) {
      var hKey = String(hRows[j][1] || '').trim().toUpperCase();
      if (hKey !== key) continue;
      usageHistory.push({
        waktu: normalizeDateTimeString_(ss, hRows[j][0]),
        license_key: String(hRows[j][1] || '').trim(),
        nama_klien: String(hRows[j][2] || '').trim(),
        kode_modul: String(hRows[j][3] || '').trim(),
        status_penggunaan: String(hRows[j][4] || '').trim(),
        device_id: String(hRows[j][5] || '').trim(),
        device_name: String(hRows[j][6] || '').trim(),
        slot_digunakan: String(hRows[j][7] || '').trim(),
        keterangan: String(hRows[j][8] || '').trim()
      });
    }
  }

  return {
    success: true,
    license_key: key,
    logs: logs,
    usage_history: usageHistory
  };
}

function readUsersList_(ss) {
  var adminSheet = ensureSheetWithHeaders_(ss, SHEET_NAMES.ADMIN, HEADERS.ADMIN);
  var users = [];
  if (adminSheet.getLastRow() >= 2) {
    var rows = adminSheet.getRange(2, 1, adminSheet.getLastRow() - 1, 3).getValues();
    for (var i = 0; i < rows.length; i++) {
      var u = String(rows[i][0] || '').trim();
      if (!u) continue;
      users.push({
        username: u,
        role: String(rows[i][2] || 'Admin').trim() === 'Super Admin' ? 'Super Admin' : 'Admin'
      });
    }
  }
  return users;
}

function handleGetUsers_(params) {
  if (!hasRolePermission_(params.actor_username, 'users')) {
    return { success: false, message: 'Akses ditolak. Akun Anda tidak memiliki izin melihat daftar pengguna.' };
  }
  var ss = getTargetSpreadsheet_();
  return { success: true, users: readUsersList_(ss) };
}

function handleAddUser_(params) {
  if (!hasRolePermission_(params.actor_username, 'users', 'can_manage_users')) {
    return { success: false, message: 'Akses ditolak. Akun Anda tidak memiliki izin menambahkan pengguna.' };
  }
  var username = String(params.username || '').trim();
  var password = String(params.password || '').trim();
  var role = String(params.role || 'Admin').trim() === 'Super Admin' ? 'Super Admin' : 'Admin';

  if (!username || !password) {
    return { success: false, message: 'Username dan password wajib diisi.' };
  }

  var lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    var ss = getTargetSpreadsheet_();
    var adminSheet = ensureSheetWithHeaders_(ss, SHEET_NAMES.ADMIN, HEADERS.ADMIN);
    if (adminSheet.getLastRow() >= 2) {
      var rows = adminSheet.getRange(2, 1, adminSheet.getLastRow() - 1, 1).getValues();
      for (var i = 0; i < rows.length; i++) {
        if (String(rows[i][0] || '').trim().toLowerCase() === username.toLowerCase()) {
          return { success: false, message: 'Username sudah terdaftar.' };
        }
      }
    }
    var newRow = adminSheet.getLastRow() + 1;
    adminSheet.getRange(newRow, 1, 1, 3).setNumberFormat('@').setValues([[username, password, role]]);
    SpreadsheetApp.flush();
    return { success: true, message: 'Pengguna ' + username + ' (' + role + ') ditambahkan.' };
  } finally {
    lock.releaseLock();
  }
}

function handleUpdateUserRole_(params) {
  if (!hasRolePermission_(params.actor_username, 'users', 'can_manage_users')) {
    return { success: false, message: 'Akses ditolak.' };
  }
  var username = String(params.username || '').trim();
  var role = String(params.role || 'Admin').trim() === 'Super Admin' ? 'Super Admin' : 'Admin';
  if (!username) return { success: false, message: 'Username wajib diisi.' };

  var lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    var ss = getTargetSpreadsheet_();
    var adminSheet = ensureSheetWithHeaders_(ss, SHEET_NAMES.ADMIN, HEADERS.ADMIN);
    if (adminSheet.getLastRow() < 2) return { success: false, message: 'Pengguna tidak ditemukan.' };
    var rows = adminSheet.getRange(2, 1, adminSheet.getLastRow() - 1, 3).getValues();
    for (var i = 0; i < rows.length; i++) {
      if (String(rows[i][0] || '').trim() === username) {
        adminSheet.getRange(i + 2, 3).setValue(role);
        SpreadsheetApp.flush();
        return { success: true, message: 'Role pengguna diperbarui.' };
      }
    }
    return { success: false, message: 'Pengguna tidak ditemukan.' };
  } finally {
    lock.releaseLock();
  }
}

function handleUpdateUser_(params) {
  if (!hasRolePermission_(params.actor_username, 'users', 'can_manage_users')) {
    return { success: false, message: 'Akses ditolak. Akun Anda tidak memiliki izin mengubah data pengguna.' };
  }
  var origUsername = String(params.original_username || params.username || '').trim();
  var nextUsername = String(params.username || '').trim();
  var nextPassword = String(params.password || '').trim();
  var nextRole = String(params.role || 'Admin').trim() === 'Super Admin' ? 'Super Admin' : 'Admin';
  var actor = String(params.actor_username || '').trim();

  if (!origUsername || !nextUsername) {
    return { success: false, message: 'Username wajib diisi.' };
  }

  var lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    var ss = getTargetSpreadsheet_();
    var adminSheet = ensureSheetWithHeaders_(ss, SHEET_NAMES.ADMIN, HEADERS.ADMIN);
    if (adminSheet.getLastRow() < 2) return { success: false, message: 'Pengguna tidak ditemukan.' };

    var rows = adminSheet.getRange(2, 1, adminSheet.getLastRow() - 1, 3).getValues();
    var targetRowIdx = -1;

    for (var i = 0; i < rows.length; i++) {
      var rowUser = String(rows[i][0] || '').trim();
      if (rowUser === origUsername) {
        targetRowIdx = i + 2;
      } else if (rowUser.toLowerCase() === nextUsername.toLowerCase()) {
        return { success: false, message: 'Username baru sudah digunakan oleh akun lain.' };
      }
    }

    if (targetRowIdx === -1) {
      return { success: false, message: 'Pengguna tidak ditemukan.' };
    }

    if (origUsername === actor && nextRole !== 'Super Admin') {
      return { success: false, message: 'Tidak dapat menurunkan role akun yang sedang aktif.' };
    }

    adminSheet.getRange(targetRowIdx, 1).setNumberFormat('@').setValue(nextUsername);
    if (nextPassword) {
      adminSheet.getRange(targetRowIdx, 2).setNumberFormat('@').setValue(nextPassword);
    }
    adminSheet.getRange(targetRowIdx, 3).setValue(nextRole);
    SpreadsheetApp.flush();

    return { success: true, message: 'Data pengguna ' + nextUsername + ' berhasil diperbarui.' };
  } finally {
    lock.releaseLock();
  }
}

function handleChangeOwnPassword_(params) {
  var username = String(params.username || '').trim();
  var oldPass = String(params.old_password || '').trim();
  var newPass = String(params.new_password || '').trim();

  if (!username || !oldPass || !newPass) {
    return { success: false, message: 'Username, password lama, dan password baru wajib diisi.' };
  }
  if (newPass.length < 4) {
    return { success: false, message: 'Password baru minimal 4 karakter.' };
  }

  var lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    var ss = getTargetSpreadsheet_();
    var adminSheet = ensureSheetWithHeaders_(ss, SHEET_NAMES.ADMIN, HEADERS.ADMIN);
    if (adminSheet.getLastRow() < 2) return { success: false, message: 'Akun tidak ditemukan.' };

    var rows = adminSheet.getRange(2, 1, adminSheet.getLastRow() - 1, 3).getValues();
    for (var i = 0; i < rows.length; i++) {
      var u = String(rows[i][0] || '').trim();
      var p = String(rows[i][1] || '').trim();
      if (u === username) {
        if (p !== oldPass) {
          return { success: false, message: 'Password lama tidak sesuai.' };
        }
        adminSheet.getRange(i + 2, 2).setNumberFormat('@').setValue(newPass);
        SpreadsheetApp.flush();
        return { success: true, message: 'Password akun ' + username + ' berhasil diperbarui.' };
      }
    }
    return { success: false, message: 'Akun pengguna tidak ditemukan.' };
  } finally {
    lock.releaseLock();
  }
}

function handleDeleteUser_(params) {
  if (!hasRolePermission_(params.actor_username, 'users', 'can_manage_users')) {
    return { success: false, message: 'Akses ditolak. Role Anda tidak memiliki izin menghapus pengguna.' };
  }
  var username = String(params.username || '').trim();
  if (username === String(params.actor_username || '').trim()) {
    return { success: false, message: 'Tidak dapat menghapus akun yang sedang aktif.' };
  }

  var lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    var ss = getTargetSpreadsheet_();
    var adminSheet = ensureSheetWithHeaders_(ss, SHEET_NAMES.ADMIN, HEADERS.ADMIN);
    if (adminSheet.getLastRow() < 2) return { success: false, message: 'Pengguna tidak ditemukan.' };
    var rows = adminSheet.getRange(2, 1, adminSheet.getLastRow() - 1, 3).getValues();
    for (var i = 0; i < rows.length; i++) {
      if (String(rows[i][0] || '').trim() === username) {
        adminSheet.deleteRow(i + 2);
        SpreadsheetApp.flush();
        return { success: true, message: 'Pengguna ' + username + ' dihapus.' };
      }
    }
    return { success: false, message: 'Pengguna tidak ditemukan.' };
  } finally {
    lock.releaseLock();
  }
}

function handleSaveSettings_(params) {
  var isRoleChange = params.role_permissions !== undefined && params.default_validity_days === undefined && !params.spreadsheet_url;
  var allowedSettings = isRoleChange
    ? hasRolePermission_(params.actor_username, 'users', 'can_manage_users')
    : (hasRolePermission_(params.actor_username, 'database', 'can_manage_database') ||
       hasRolePermission_(params.actor_username, 'users', 'can_manage_users'));
  if (!allowedSettings) {
    return { success: false, message: 'Akses ditolak. Role Anda tidak memiliki izin mengubah pengaturan database/hak akses.' };
  }

  var lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    var spreadsheetUrl = params.spreadsheet_url ? String(params.spreadsheet_url).trim() : '';
    if (spreadsheetUrl) {
      var sid = extractSpreadsheetId_(spreadsheetUrl);
      if (!sid) {
        return { success: false, message: 'Link Google Spreadsheet tidak valid.' };
      }
      PropertiesService.getScriptProperties().setProperty('SPREADSHEET_ID', sid);
      PropertiesService.getScriptProperties().setProperty('SPREADSHEET_URL', spreadsheetUrl);
    }

    var ss = getTargetSpreadsheet_(spreadsheetUrl);
    var settingsSheet = ensureSheetWithHeaders_(ss, SHEET_NAMES.PENGATURAN, HEADERS.PENGATURAN);

    if (params.default_validity_days !== undefined) {
      upsertSetting_(settingsSheet, 'default_validity_days', String(params.default_validity_days || '').trim());
    }
    if (spreadsheetUrl) {
      upsertSetting_(settingsSheet, 'spreadsheet_url', spreadsheetUrl);
    }
    if (params.role_permissions !== undefined) {
      var rpVal = typeof params.role_permissions === 'string'
        ? params.role_permissions
        : JSON.stringify(params.role_permissions);
      upsertSetting_(settingsSheet, 'role_permissions', rpVal);
    }
    SpreadsheetApp.flush();

    return { success: true, message: 'Pengaturan database, hak akses role & masa berlaku disimpan.' };
  } finally {
    lock.releaseLock();
  }
}

function handleSyncPush_(params) {
  var lock = LockService.getScriptLock();
  lock.waitLock(15000);
  try {
    var reqSheetUrl = params && params.spreadsheet_url ? String(params.spreadsheet_url).trim() : '';
    var reqSheetId = extractSpreadsheetId_(reqSheetUrl);
    if (reqSheetId) {
      PropertiesService.getScriptProperties().setProperty('SPREADSHEET_ID', reqSheetId);
      PropertiesService.getScriptProperties().setProperty('SPREADSHEET_URL', reqSheetUrl);
    }

    var ss = getTargetSpreadsheet_(reqSheetUrl);
    var lisensiSheet = ensureSheetWithHeaders_(ss, SHEET_NAMES.LISENSI, HEADERS.LISENSI);
    formatLisensiColumns_(lisensiSheet);

    var logSheet = ensureSheetWithHeaders_(ss, SHEET_NAMES.LOG, HEADERS.LOG);
    logSheet.getRange('A:C').setNumberFormat('@');

    var adminSheet = ensureSheetWithHeaders_(ss, SHEET_NAMES.ADMIN, HEADERS.ADMIN);
    var adminWasEmpty = adminSheet.getLastRow() < 2;
    ensureDefaultAdmin_(adminSheet);

    var settingsSheet = ensureSheetWithHeaders_(ss, SHEET_NAMES.PENGATURAN, HEADERS.PENGATURAN);
    settingsSheet.getRange('A:B').setNumberFormat('@');

    var incomingLicenses = Array.isArray(params.licenses) ? params.licenses : [];
    var existingMap = {};
    var lLast = lisensiSheet.getLastRow();
    if (lLast >= 2) {
      var keys = lisensiSheet.getRange(2, 1, lLast - 1, 1).getValues();
      for (var i = 0; i < keys.length; i++) {
        var existingKey = String(keys[i][0] || '').trim().toUpperCase();
        if (existingKey) existingMap[existingKey] = i + 2;
      }
    }

    var upsertedCount = 0;
    var incomingKeySet = {};
    for (var j = 0; j < incomingLicenses.length; j++) {
      var item = incomingLicenses[j];
      if (!item || !item.license_key) continue;
      var kUpper = String(item.license_key).trim().toUpperCase();
      incomingKeySet[kUpper] = true;
      var rowKodeModul = String(item.kode_modul || '').trim().toUpperCase();
      if (!rowKodeModul && kUpper.indexOf('-') !== -1) {
        var kp = kUpper.split('-')[0];
        if (/^AHA\\d{3}$/.test(kp)) rowKodeModul = kp;
      }
      var rowValues = [
        kUpper,
        String(item.nama_klien || '').trim(),
        String(item.status || 'Aktif').trim() === 'Nonaktif' ? 'Nonaktif' : 'Aktif',
        normalizeDateString_(ss, item.expired_date || ''),
        String(item.slot_1_id || '').trim(),
        String(item.slot_1_info || '').trim(),
        String(item.slot_2_id || '').trim(),
        String(item.slot_2_info || '').trim(),
        normalizeDateTimeString_(ss, item.last_seen || ''),
        serializeAllowedLabsVal_(item.allowed_labs),
        rowKodeModul,
        String(Math.max(2, Number(item.max_slots || 2) || 2)),
        JSON.stringify(Array.isArray(item.extra_slots) ? item.extra_slots : []),
        String(item.email_klien || '').trim(),
        normalizeWhatsappGas_(item.no_whatsapp || ''),
        String(item.last_reminder_at || '').trim()
      ];

      var targetRowNum;
      if (existingMap[kUpper]) {
        targetRowNum = existingMap[kUpper];
      } else {
        targetRowNum = lisensiSheet.getLastRow() + 1;
        existingMap[kUpper] = targetRowNum;
      }

      // Wajib setNumberFormat('@') SEBELUM setValues agar angka 0 di depan WA tidak terpotong
      lisensiSheet.getRange(targetRowNum, 1, 1, 16).setNumberFormat('@');
      lisensiSheet.getRange(targetRowNum, 1, 1, 16).setValues([rowValues]);
      upsertedCount++;
    }

    if (params.replace_licenses === true && lisensiSheet.getLastRow() >= 2) {
      var allAfter = lisensiSheet.getRange(2, 1, lisensiSheet.getLastRow() - 1, 1).getValues();
      for (var d = allAfter.length - 1; d >= 0; d--) {
        var checkK = String(allAfter[d][0] || '').trim().toUpperCase();
        if (checkK && !incomingKeySet[checkK]) {
          lisensiSheet.deleteRow(d + 2);
        }
      }
    }

    var backfilledCount = backfillAllowedLabs_(lisensiSheet);

    var incomingLogs = Array.isArray(params.logs) ? params.logs : [];
    var existingLogSet = {};
    var logLast = logSheet.getLastRow();
    if (logLast >= 2) {
      var scanCount = Math.min(300, logLast - 1);
      var logStart = logLast - scanCount + 1;
      var existingLogs = logSheet.getRange(logStart, 1, scanCount, 5).getValues();
      for (var m = 0; m < existingLogs.length; m++) {
        var sig = normalizeDateTimeString_(ss, existingLogs[m][0]) + '|' +
          String(existingLogs[m][1] || '').trim().toUpperCase() + '|' +
          String(existingLogs[m][2] || '').trim() + '|' +
          String(existingLogs[m][4] || '').trim();
        existingLogSet[sig] = true;
      }
    }

    var appendedLogs = 0;
    for (var n = incomingLogs.length - 1; n >= 0; n--) {
      var lg = incomingLogs[n];
      if (!lg || !lg.license_key) continue;
      var lgWaktu = normalizeDateTimeString_(ss, lg.waktu || '');
      var lgKey = String(lg.license_key || '').trim().toUpperCase();
      var lgDev = String(lg.device_id || '').trim();
      var lgName = String(lg.device_name || '').trim();
      var lgHasil = String(lg.hasil || '').trim();
      var lgSig = lgWaktu + '|' + lgKey + '|' + lgDev + '|' + lgHasil;
      if (!existingLogSet[lgSig]) {
        var nextLogRow = logSheet.getLastRow() + 1;
        logSheet.getRange(nextLogRow, 1, 1, 5).setValues([[lgWaktu, lgKey, lgDev, lgName, lgHasil]]);
        logSheet.getRange(nextLogRow, 1, 1, 3).setNumberFormat('@');
        existingLogSet[lgSig] = true;
        appendedLogs++;
      }
    }

    var upsertedUsers = 0;
    var incomingUsers = Array.isArray(params.users) ? params.users : [];
    if (incomingUsers.length > 0 && (adminWasEmpty || isSuperAdmin_(params.actor_username))) {
      var userRowMap = {};
      if (adminSheet.getLastRow() >= 2) {
        var uRows = adminSheet.getRange(2, 1, adminSheet.getLastRow() - 1, 3).getValues();
        for (var ui = 0; ui < uRows.length; ui++) {
          var uName = String(uRows[ui][0] || '').trim();
          if (uName) userRowMap[uName.toLowerCase()] = ui + 2;
        }
      }
      for (var uj = 0; uj < incomingUsers.length; uj++) {
        var uItem = incomingUsers[uj];
        if (!uItem || !uItem.username) continue;
        var uname = String(uItem.username || '').trim();
        var urole = String(uItem.role || 'Admin').trim() === 'Super Admin' ? 'Super Admin' : 'Admin';
        var upass = String(uItem.password || '').trim();
        var existingUserRow = userRowMap[uname.toLowerCase()];
        if (existingUserRow) {
          adminSheet.getRange(existingUserRow, 1).setNumberFormat('@').setValue(uname);
          if (upass) {
            adminSheet.getRange(existingUserRow, 2).setNumberFormat('@').setValue(upass);
          }
          adminSheet.getRange(existingUserRow, 3).setNumberFormat('@').setValue(urole);
          upsertedUsers++;
        } else if (upass) {
          var newUserRow = adminSheet.getLastRow() + 1;
          adminSheet.getRange(newUserRow, 1, 1, 3).setNumberFormat('@').setValues([[uname, upass, urole]]);
          userRowMap[uname.toLowerCase()] = newUserRow;
          upsertedUsers++;
        }
      }
    }

    if (params.settings && typeof params.settings === 'object') {
      if (params.settings.default_validity_days !== undefined) {
        upsertSetting_(settingsSheet, 'default_validity_days', String(params.settings.default_validity_days || '').trim());
      }
      if (params.settings.spreadsheet_url) {
        upsertSetting_(settingsSheet, 'spreadsheet_url', String(params.settings.spreadsheet_url).trim());
      }
      if (params.settings.role_permissions !== undefined) {
        var rpStr = typeof params.settings.role_permissions === 'string'
          ? params.settings.role_permissions
          : JSON.stringify(params.settings.role_permissions);
        upsertSetting_(settingsSheet, 'role_permissions', rpStr);
      }
    }
    ensureDefaultSettings_(settingsSheet, reqSheetUrl || DEFAULT_SPREADSHEET_URL);
    var histSheet = ensureSheetWithHeaders_(ss, SHEET_NAMES.HISTORI, HEADERS.HISTORI);
    histSheet.getRange('A:I').setNumberFormat('@');

    if (Array.isArray(params.usage_history)) {
      if (params.replace_usage_history === true) {
        var hLast = histSheet.getLastRow();
        if (hLast >= 2) {
          histSheet.deleteRows(2, hLast - 1);
        }
        var hRows = [];
        for (var hi = params.usage_history.length - 1; hi >= 0; hi--) {
          var uh = params.usage_history[hi];
          if (!uh || !uh.license_key) continue;
          hRows.push([
            normalizeDateTimeString_(ss, uh.waktu || ''),
            String(uh.license_key || '').trim().toUpperCase(),
            String(uh.nama_klien || '').trim(),
            String(uh.kode_modul || '').trim(),
            String(uh.status_penggunaan || '').trim(),
            String(uh.device_id || '').trim(),
            String(uh.device_name || '').trim(),
            String(uh.slot_digunakan || '-').trim(),
            String(uh.keterangan || '').trim()
          ]);
        }
        if (hRows.length > 0) {
          histSheet.getRange(2, 1, hRows.length, 9).setNumberFormat('@').setValues(hRows);
        }
      }
    }

    SpreadsheetApp.flush();

    return {
      success: true,
      version: SCRIPT_VERSION,
      spreadsheet_id: ss.getId(),
      spreadsheet_name: ss.getName(),
      upserted_licenses: upsertedCount,
      appended_logs: appendedLogs,
      upserted_users: upsertedUsers,
      backfilled_rows: backfilledCount,
      message: 'Sinkronisasi berhasil: ' + upsertedCount + ' lisensi & ' + appendedLogs + ' log baru dikirim ke Google Sheets.'
    };
  } finally {
    lock.releaseLock();
  }
}

function escapeHtml_(val) {
  return String(val === undefined || val === null ? '' : val)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function formatRupiahGas_(amount) {
  var num = Math.round(Number(amount || 0));
  return 'Rp ' + num.toString().replace(/\\B(?=(\\d{3})+(?!\\d))/g, '.');
}

function generateOrderIdBackend_() {
  var datePart = Utilities.formatDate(new Date(), 'Asia/Jakarta', 'yyyyMMdd');
  var letters = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
  var suffix = '';
  for (var i = 0; i < 8; i++) {
    suffix += letters.charAt(Math.floor(Math.random() * letters.length));
  }
  return 'ORD.AHA-' + datePart + suffix;
}

function resolveAdminNotifyList_(params) {
  var list = ADMIN_NOTIFY_EMAILS.slice();
  if (params && params.admin_notify_emails) {
    var incoming = Array.isArray(params.admin_notify_emails)
      ? params.admin_notify_emails
      : String(params.admin_notify_emails).split(/[,\s;]+/);
    for (var i = 0; i < incoming.length; i++) {
      var email = String(incoming[i] || '').trim().toLowerCase();
      if (email && email.indexOf('@') !== -1 && list.indexOf(email) === -1) {
        list.push(email);
      }
    }
  }
  return list;
}

function parseDataUrlBlob_(rawUrl, fallbackName) {
  var raw = String(rawUrl || '').trim();
  if (!raw || raw.indexOf('data:') !== 0) return null;
  var commaIdx = raw.indexOf(',');
  if (commaIdx === -1) return null;
  var meta = raw.substring(5, commaIdx);
  var b64 = raw.substring(commaIdx + 1);
  if (!b64 || meta.indexOf(';base64') === -1) return null;
  try {
    var mimeType = meta.split(';')[0] || 'application/octet-stream';
    var ext = mimeType.indexOf('/') !== -1 ? mimeType.split('/')[1].split('+')[0] : 'bin';
    if (ext === 'jpeg') ext = 'jpg';
    var safeName = String(fallbackName || 'bukti_bayar').replace(/[^a-zA-Z0-9._-]/g, '_');
    if (safeName.indexOf('.') === -1) safeName += '.' + ext;
    var decoded = Utilities.base64Decode(b64);
    return Utilities.newBlob(decoded, mimeType, safeName);
  } catch (e) {
    return null;
  }
}

function parseExcelAttachments_(rawVal) {
  var items = [];
  if (Array.isArray(rawVal)) {
    items = rawVal;
  } else if (typeof rawVal === 'string' && rawVal.trim().indexOf('[') === 0) {
    try {
      items = JSON.parse(rawVal);
    } catch (e) {
      items = [];
    }
  }
  var blobs = [];
  var totalBytes = 0;
  for (var i = 0; i < items.length; i++) {
    var att = items[i];
    if (!att || !att.base64) continue;
    try {
      var decoded = Utilities.base64Decode(String(att.base64));
      if (decoded.length > 9 * 1024 * 1024 || totalBytes + decoded.length > 18 * 1024 * 1024) {
        continue;
      }
      var mime = String(att.mimeType || 'application/vnd.ms-excel.sheet.macroEnabled.12');
      var fname = String(att.filename || ('AHA_MATH_LAB_' + (i + 1) + '.xlsm'));
      blobs.push(Utilities.newBlob(decoded, mime, fname));
      totalBytes += decoded.length;
    } catch (e) {
      // Abaikan lampiran yang korup
    }
  }
  return blobs;
}

function buildFallbackExcelBlobGas_(licenseKey, clientName, expiredDate, moduleCode, moduleName) {
  var xml =
    '<?xml version="1.0" encoding="UTF-8"?>' +
    '<?mso-application progid="Excel.Sheet"?>' +
    '<Workbook xmlns="urn:schemas-microsoft-com:office:spreadsheet" xmlns:ss="urn:schemas-microsoft-com:office:spreadsheet">' +
    '<Worksheet ss:Name="AHA_MATH_LAB_LISENSI">' +
    '<Table>' +
    '<Row><Cell><Data ss:Type="String">AHA MATH LAB - Paket Modul Excel VBA</Data></Cell></Row>' +
    '<Row><Cell><Data ss:Type="String">Kode Lisensi</Data></Cell><Cell><Data ss:Type="String">' + escapeHtml_(licenseKey) + '</Data></Cell></Row>' +
    '<Row><Cell><Data ss:Type="String">Nama Klien</Data></Cell><Cell><Data ss:Type="String">' + escapeHtml_(clientName) + '</Data></Cell></Row>' +
    '<Row><Cell><Data ss:Type="String">Kode Modul</Data></Cell><Cell><Data ss:Type="String">' + escapeHtml_(moduleCode || 'AHA111') + '</Data></Cell></Row>' +
    '<Row><Cell><Data ss:Type="String">Nama Modul</Data></Cell><Cell><Data ss:Type="String">' + escapeHtml_(moduleName || 'Modul AHA MATH LAB') + '</Data></Cell></Row>' +
    '<Row><Cell><Data ss:Type="String">Masa Berlaku</Data></Cell><Cell><Data ss:Type="String">' + escapeHtml_(expiredDate || 'Selamanya') + '</Data></Cell></Row>' +
    '</Table></Worksheet></Workbook>';
  var safeCode = String(moduleCode || 'AHA_MODUL').replace(/[^A-Z0-9_-]/gi, '_');
  return Utilities.newBlob(xml, 'application/vnd.ms-excel', 'AHA_MATH_LAB_' + safeCode + '.xls');
}

function buildBrandedEmailHtml_(opts) {
  var subtitle = String(opts.subtitle || BRAND_SLOGAN);
  var badge = String(opts.badge || '');
  var greeting = String(opts.greeting || '');
  var introHtml = String(opts.introHtml || '');
  var highlightHtml = String(opts.highlightHtml || '');
  var rows = Array.isArray(opts.rows) ? opts.rows : [];
  var calloutHtml = String(opts.calloutHtml || '');
  var noteHtml = String(opts.noteHtml || '');
  var ctaLabel = String(opts.ctaLabel || '');
  var ctaUrl = String(opts.ctaUrl || '');

  var tableHtml = '';
  if (rows.length > 0) {
    tableHtml =
      '<table role="presentation" cellspacing="0" cellpadding="0" border="0" style="width:100%;border-collapse:collapse;border:1px solid #d1fae5;border-radius:10px;overflow:hidden;margin:18px 0;font-size:13px;">';
    for (var i = 0; i < rows.length; i++) {
      var r = rows[i];
      if (!r || r.length < 2) continue;
      var bg = i % 2 === 0 ? '#f8fafc' : '#ffffff';
      var isBorderBottom = i < rows.length - 1 ? 'border-bottom:1px solid #e2e8f0;' : '';
      var valStyle = r[2] === 'mono'
        ? 'font-family:Consolas,Menlo,monospace;font-weight:700;color:#064e3b;letter-spacing:0.3px;'
        : r[2] === 'total'
          ? 'font-family:Consolas,Menlo,monospace;font-size:15px;font-weight:800;color:#064e3b;'
          : 'font-weight:600;color:#0f172a;';
      tableHtml +=
        '<tr style="background:' + bg + ';">' +
          '<td style="padding:10px 14px;width:40%;color:#475569;vertical-align:top;' + isBorderBottom + '">' + escapeHtml_(r[0]) + '</td>' +
          '<td style="padding:10px 14px;width:60%;vertical-align:top;' + isBorderBottom + valStyle + '">' + escapeHtml_(r[1]) + '</td>' +
        '</tr>';
    }
    tableHtml += '</table>';
  }

  var ctaBlock = '';
  if (ctaLabel && ctaUrl && /^https?:\\/\\//i.test(ctaUrl)) {
    ctaBlock =
      '<div style="text-align:center;margin:20px 0 8px;">' +
        '<a href="' + escapeHtml_(ctaUrl) + '" style="display:inline-block;background:#064e3b;color:#ffffff;text-decoration:none;font-weight:700;font-size:13px;padding:12px 24px;border-radius:8px;">' + escapeHtml_(ctaLabel) + '</a>' +
      '</div>';
  }

  return (
    '<div style="background:#f0f6f3;padding:24px 12px;font-family:Arial,Helvetica,sans-serif;color:#0f172a;">' +
      '<div style="max-width:620px;margin:0 auto;background:#ffffff;border:1px solid #d1fae5;border-radius:14px;overflow:hidden;box-shadow:0 2px 10px rgba(6,78,59,0.06);">' +
        '<div style="background:#064e3b;padding:22px 26px;color:#ffffff;">' +
          (badge
            ? '<span style="display:inline-block;background:rgba(255,255,255,0.16);color:#ecfdf5;font-size:10px;font-weight:700;letter-spacing:0.8px;text-transform:uppercase;padding:4px 10px;border-radius:999px;margin-bottom:8px;">' + escapeHtml_(badge) + '</span>'
            : '') +
          '<h2 style="margin:0;font-size:21px;line-height:1.25;letter-spacing:0.2px;">' + BRAND_NAME + '</h2>' +
          '<p style="margin:5px 0 0;font-size:12px;color:#d1fae5;">' + escapeHtml_(subtitle) + '</p>' +
        '</div>' +
        '<div style="padding:26px;font-size:14px;line-height:1.65;color:#1e293b;">' +
          (greeting ? '<p style="margin:0 0 12px;font-size:15px;">' + greeting + '</p>' : '') +
          (introHtml ? '<div style="margin:0 0 14px;">' + introHtml + '</div>' : '') +
          highlightHtml +
          tableHtml +
          calloutHtml +
          ctaBlock +
          noteHtml +
        '</div>' +
        '<div style="background:#f8fafc;border-top:1px solid #e2e8f0;padding:16px 26px;font-size:11px;line-height:1.6;color:#64748b;text-align:center;">' +
          '<p style="margin:0;"><strong>' + BRAND_NAME + '</strong> · ' + BRAND_SLOGAN + '</p>' +
          '<p style="margin:3px 0 0;">Email resmi: <a href="mailto:' + ADMIN_EMAIL + '" style="color:#065f46;text-decoration:none;font-weight:600;">' + ADMIN_EMAIL + '</a> · <a href="https://aha-mathlab.com" style="color:#065f46;text-decoration:none;font-weight:600;">aha-mathlab.com</a></p>' +
          '<p style="margin:4px 0 0;color:#94a3b8;">Mohon simpan email ini sebagai arsip transaksi resmi Anda.</p>' +
        '</div>' +
      '</div>' +
    '</div>'
  );
}

function sendEmailSafe_(toEmail, subject, htmlBody, plainBody, attachments) {
  var cleanTo = '';
  if (Array.isArray(toEmail)) {
    var filtered = [];
    for (var i = 0; i < toEmail.length; i++) {
      var addr = String(toEmail[i] || '').trim();
      if (addr && addr.indexOf('@') !== -1 && filtered.indexOf(addr) === -1) {
        filtered.push(addr);
      }
    }
    cleanTo = filtered.join(',');
  } else {
    cleanTo = String(toEmail || '').trim();
  }
  if (!cleanTo || cleanTo.indexOf('@') === -1) {
    return { ok: false, error: 'Alamat email tujuan tidak valid atau kosong.', to: cleanTo, method: 'none' };
  }

  var hasAttachments = Array.isArray(attachments) && attachments.length > 0;
  var mailErrMsg = '';
  try {
    var opts = {
      to: cleanTo,
      replyTo: ADMIN_EMAIL,
      name: BRAND_NAME,
      subject: subject,
      htmlBody: htmlBody,
      body: plainBody || subject
    };
    if (hasAttachments) {
      opts.attachments = attachments;
    }
    MailApp.sendEmail(opts);
    return { ok: true, error: '', to: cleanTo, method: 'MailApp' };
  } catch (err) {
    mailErrMsg = err && err.message ? String(err.message) : String(err);
    Logger.log('MailApp.sendEmail gagal (' + cleanTo + '): ' + mailErrMsg);
  }

  try {
    var gmailOpts = {
      htmlBody: htmlBody,
      name: BRAND_NAME,
      replyTo: ADMIN_EMAIL
    };
    if (hasAttachments) {
      gmailOpts.attachments = attachments;
    }
    GmailApp.sendEmail(cleanTo, subject, plainBody || subject, gmailOpts);
    return { ok: true, error: '', to: cleanTo, method: 'GmailApp' };
  } catch (gmailErr) {
    var gmailErrMsg = gmailErr && gmailErr.message ? String(gmailErr.message) : String(gmailErr);
    Logger.log('GmailApp.sendEmail gagal (' + cleanTo + '): ' + gmailErrMsg);
    if (mailErrMsg.indexOf('authorization') === -1 && mailErrMsg.indexOf('permission') === -1) {
      mailErrMsg = mailErrMsg + ' | GmailApp: ' + gmailErrMsg;
    }
  }

  // Retry tanpa lampiran bila kegagalan terjadi karena ukuran / tipe lampiran
  if (hasAttachments) {
    try {
      var fallbackHtml = htmlBody +
        '<p style="font-size:12px;color:#b45309;background:#fffbeb;padding:10px 12px;border-radius:6px;border:1px solid #fcd34d;">' +
        'Catatan: Lampiran file tidak dapat dikirim otomatis (' + escapeHtml_(mailErrMsg) + '). Silakan unduh melalui tautan atau hubungi ' + ADMIN_EMAIL + '.</p>';
      MailApp.sendEmail({
        to: cleanTo,
        replyTo: ADMIN_EMAIL,
        name: BRAND_NAME,
        subject: subject,
        htmlBody: fallbackHtml,
        body: (plainBody || subject) + '\\n\\n(Catatan: Lampiran file tidak disertakan otomatis. Hubungi ' + ADMIN_EMAIL + ' bila memerlukan salinan file.)'
      });
      return { ok: true, error: 'Terkirim tanpa lampiran: ' + mailErrMsg, to: cleanTo, method: 'MailApp-no-att' };
    } catch (retryErr) {
      Logger.log('Retry tanpa lampiran gagal (' + cleanTo + '): ' + (retryErr && retryErr.message ? retryErr.message : retryErr));
    }
  }

  if (mailErrMsg && (mailErrMsg.indexOf('script.send_mail') !== -1 || mailErrMsg.indexOf('permission') !== -1)) {
    mailErrMsg =
      'Izin kirim email Apps Script (script.send_mail) belum aktif pada Web App ini. Jalankan fungsi "otorisasiEmail" di Apps Script Editor (klik Review Permissions > centang Send email as you > Allow), pastikan "Execute as: Me", lalu Deploy > Manage deployments > Edit > New version. Detail: ' +
      mailErrMsg;
  }

  return { ok: false, error: mailErrMsg || 'Gagal mengirim email melalui MailApp/GmailApp.', to: cleanTo, method: 'failed' };
}

function sendEmailToAdmins_(params, subject, htmlBody, plainBody, attachments) {
  var recipients = resolveAdminNotifyList_(params);
  var bulkRes = sendEmailSafe_(recipients, subject, htmlBody, plainBody, attachments);
  if (bulkRes.ok || recipients.length <= 1) {
    return bulkRes;
  }
  // Jika kirim gabungan gagal (mis. satu alamat bermasalah), coba satu per satu
  var anyOk = false;
  var errors = [];
  for (var i = 0; i < recipients.length; i++) {
    var singleRes = sendEmailSafe_(recipients[i], subject, htmlBody, plainBody, attachments);
    if (singleRes.ok) {
      anyOk = true;
    } else if (singleRes.error) {
      errors.push(recipients[i] + ': ' + singleRes.error);
    }
  }
  return {
    ok: anyOk,
    error: errors.join('; '),
    to: recipients.join(','),
    method: anyOk ? 'per-admin' : 'failed'
  };
}

function handleGetPrefixes_(params) {
  if (!hasRolePermission_(params.actor_username, 'appearance', 'can_manage_prefixes')) {
    return { success: false, message: 'Akses ditolak. Akun Anda tidak memiliki izin melihat prefix rahasia.' };
  }
  var ss = getTargetSpreadsheet_();
  var sheet = ensureSheetWithHeaders_(ss, SHEET_NAMES.PREFIX, HEADERS.PREFIX);
  var items = [];
  if (sheet.getLastRow() >= 2) {
    var rows = sheet.getRange(2, 1, sheet.getLastRow() - 1, 5).getValues();
    for (var i = 0; i < rows.length; i++) {
      var code = String(rows[i][0] || '').trim();
      if (!code) continue;
      items.push({
        kode_modul: code,
        prefix_kustom: String(rows[i][1] || code).trim().toUpperCase(),
        nama_sheet: String(rows[i][2] || ''),
        status: String(rows[i][3] || ''),
        link_file_modul: String(rows[i][4] || '')
      });
    }
  }
  return { success: true, version: SCRIPT_VERSION, prefixes: items };
}

function handleSavePrefixes_(params) {
  if (!hasRolePermission_(params.actor_username, 'appearance', 'can_manage_prefixes')) {
    return { success: false, message: 'Akses ditolak. Akun Anda tidak memiliki izin mengubah prefix rahasia.' };
  }
  var ss = getTargetSpreadsheet_();
  var sheet = ensureSheetWithHeaders_(ss, SHEET_NAMES.PREFIX, HEADERS.PREFIX);
  var list = Array.isArray(params.prefixes) ? params.prefixes : [];
  if (list.length === 0) {
    return { success: false, message: 'Daftar prefix kosong.' };
  }
  var rows = list.map(function (item) {
    return [
      String(item.kode_modul || '').trim().toUpperCase(),
      String(item.prefix_kustom || item.kode_modul || '').trim().toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 12),
      String(item.nama_sheet || ''),
      String(item.status || ''),
      String(item.link_file_modul || '')
    ];
  });
  if (sheet.getLastRow() >= 2) {
    sheet.getRange(2, 1, sheet.getLastRow() - 1, 5).clearContent();
  }
  sheet.getRange(2, 1, rows.length, 5).setNumberFormat('@').setValues(rows);
  SpreadsheetApp.flush();
  return { success: true, message: 'Prefix kustom & link file modul tersimpan di tab Prefix_Lisensi.' };
}

function handleGetOrders_() {
  var ss = getTargetSpreadsheet_();
  var sheet = ensureSheetWithHeaders_(ss, SHEET_NAMES.PEMBELIAN, HEADERS.PEMBELIAN);
  var orders = [];
  var lastRow = sheet.getLastRow();
  if (lastRow >= 2) {
    var rows = sheet.getRange(2, 1, lastRow - 1, 30).getValues();
    for (var i = rows.length - 1; i >= 0; i--) {
      var r = rows[i];
      var oid = String(r[0] || '').trim();
      if (!oid) continue;
      orders.push({
        order_id: oid,
        nama_pembeli: String(r[1] || ''),
        email_pembeli: String(r[2] || ''),
        no_whatsapp: normalizeWhatsappGas_(r[3]),
        instansi: String(r[4] || ''),
        paket_id: String(r[5] || 'satuan_1'),
        paket_nama: String(r[6] || ''),
        durasi_hari: String(r[7] || ''),
        allowed_labs: parseAllowedLabsList_(r[8]),
        total_harga: Number(r[9] || 0),
        metode_pembayaran: String(r[10] || 'Transfer Bank BCA'),
        status: String(r[11] || 'Menunggu Pembayaran'),
        nama_pengirim: String(r[12] || ''),
        referensi_pembayaran: String(r[13] || ''),
        catatan_pembeli: String(r[14] || ''),
        waktu_dibuat: String(r[15] || ''),
        waktu_bayar: String(r[16] || ''),
        waktu_konfirmasi: String(r[17] || ''),
        dikonfirmasi_oleh: String(r[18] || ''),
        catatan_admin: String(r[19] || ''),
        license_key: String(r[20] || ''),
        kode_modul: String(r[21] || ''),
        nama_modul: String(r[22] || ''),
        bukti_bayar: String(r[23] || ''),
        file_modul_url: String(r[24] || ''),
        order_type: String(r[25] || 'new'),
        target_license_key: String(r[26] || ''),
        extra_slots: Number(r[27] || 0),
        promo_code: String(r[28] || ''),
        discount_amount: Number(r[29] || 0)
      });
    }
  }
  return { success: true, orders: orders };
}

function isAuthorizedAdminUser_(username) {
  var u = String(username || '').trim();
  if (!u) return false;
  var ss = getTargetSpreadsheet_();
  var adminSheet = ensureSheetWithHeaders_(ss, SHEET_NAMES.ADMIN, HEADERS.ADMIN);
  if (adminSheet.getLastRow() < 2) return false;
  var rows = adminSheet.getRange(2, 1, adminSheet.getLastRow() - 1, 3).getValues();
  for (var i = 0; i < rows.length; i++) {
    if (String(rows[i][0] || '').trim() === u) return true;
  }
  return false;
}

function handleGetChatThreads_(params) {
  if (!isAuthorizedAdminUser_(params && params.admin_username)) {
    return { success: false, status: 'UNAUTHORIZED', message: 'Akses inbox chat khusus Admin.' };
  }
  var ss = getTargetSpreadsheet_();
  var sheet = ensureSheetWithHeaders_(ss, SHEET_NAMES.CHAT, HEADERS.CHAT);
  var lastRow = sheet.getLastRow();
  var map = {};
  if (lastRow >= 2) {
    var rows = sheet.getRange(2, 1, lastRow - 1, HEADERS.CHAT.length).getValues();
    for (var i = 0; i < rows.length; i++) {
      var r = rows[i];
      var tid = String(r[1] || '').trim();
      if (!tid) continue;
      var senderRole = String(r[2] || 'visitor').trim().toLowerCase() === 'admin' ? 'admin' : 'visitor';
      var readAdmin = String(r[9] || '').toLowerCase() === 'true';
      var readVisitor = String(r[10] || '').toLowerCase() === 'true';
      var ts = String(r[8] || '');
      var status = String(r[11] || 'open').toLowerCase() === 'resolved' ? 'resolved' : 'open';
      if (!map[tid]) {
        map[tid] = {
          threadId: tid,
          visitorName: String(r[4] || r[3] || 'Pengunjung'),
          visitorEmail: String(r[5] || ''),
          visitorWhatsapp: normalizeWhatsappGas_(r[6]),
          status: status,
          lastMessage: String(r[7] || ''),
          lastSenderRole: senderRole,
          createdAt: ts,
          updatedAt: ts,
          unreadCountAdmin: 0,
          unreadCountVisitor: 0
        };
      }
      var t = map[tid];
      if (String(r[4] || '').trim()) t.visitorName = String(r[4] || '').trim();
      if (String(r[5] || '').trim()) t.visitorEmail = String(r[5] || '').trim();
      if (String(r[6] || '').trim()) t.visitorWhatsapp = normalizeWhatsappGas_(r[6]);
      t.status = status;
      if (ts >= t.updatedAt) {
        t.updatedAt = ts;
        t.lastMessage = String(r[7] || '');
        t.lastSenderRole = senderRole;
      }
      if (senderRole === 'visitor' && !readAdmin) t.unreadCountAdmin++;
      if (senderRole === 'admin' && !readVisitor) t.unreadCountVisitor++;
    }
  }
  var threads = Object.keys(map).map(function (k) { return map[k]; });
  threads.sort(function (a, b) { return String(b.updatedAt).localeCompare(String(a.updatedAt)); });
  return { success: true, threads: threads };
}

function handleGetChatMessages_(params) {
  var tid = String(params && params.thread_id || '').trim();
  if (!tid) return { success: true, messages: [] };
  var ss = getTargetSpreadsheet_();
  var sheet = ensureSheetWithHeaders_(ss, SHEET_NAMES.CHAT, HEADERS.CHAT);
  var lastRow = sheet.getLastRow();
  var messages = [];
  if (lastRow >= 2) {
    var rows = sheet.getRange(2, 1, lastRow - 1, HEADERS.CHAT.length).getValues();
    for (var i = 0; i < rows.length; i++) {
      var r = rows[i];
      if (String(r[1] || '').trim() !== tid) continue;
      messages.push({
        id: String(r[0] || ''),
        threadId: tid,
        senderRole: String(r[2] || 'visitor').toLowerCase() === 'admin' ? 'admin' : 'visitor',
        senderName: String(r[3] || ''),
        text: String(r[7] || ''),
        createdAt: String(r[8] || ''),
        readByAdmin: String(r[9] || '').toLowerCase() === 'true',
        readByVisitor: String(r[10] || '').toLowerCase() === 'true'
      });
    }
  }
  return { success: true, messages: messages };
}

function handleSendChatMessage_(params) {
  var tid = String(params && params.thread_id || '').trim();
  var text = String(params && params.text || '').trim().slice(0, 1500);
  if (!tid || !text) {
    return { success: false, message: 'thread_id dan text wajib diisi.' };
  }
  var role = String(params && params.sender_role || 'visitor').toLowerCase() === 'admin' ? 'admin' : 'visitor';
  if (role === 'admin' && !hasRolePermission_(params && params.admin_username, 'chat', 'can_reply_chat', true)) {
    return { success: false, status: 'UNAUTHORIZED', message: 'Balasan admin memerlukan akun admin dengan izin chat.' };
  }
  var ss = getTargetSpreadsheet_();
  var sheet = ensureSheetWithHeaders_(ss, SHEET_NAMES.CHAT, HEADERS.CHAT);
  var msgId = String(params && params.message_id || ('MSG-' + new Date().getTime()));
  var nowIso = String(params && params.created_at || new Date().toISOString());
  var chatRowVals = [
    msgId,
    tid,
    role,
    String(params && params.sender_name || (role === 'admin' ? 'Mas AHA (admin)' : 'Pengunjung')),
    String(params && params.visitor_name || ''),
    String(params && params.visitor_email || ''),
    normalizeWhatsappGas_(params && params.visitor_whatsapp || ''),
    text,
    nowIso,
    role === 'admin' ? 'true' : 'false',
    role === 'visitor' ? 'true' : 'false',
    'open'
  ];
  var nextChatRow = sheet.getLastRow() + 1;
  sheet.getRange(nextChatRow, 1, 1, chatRowVals.length).setNumberFormat('@');
  sheet.getRange(nextChatRow, 1, 1, chatRowVals.length).setValues([chatRowVals]);
  SpreadsheetApp.flush();
  return { success: true, message_id: msgId, thread_id: tid };
}

function handleMarkChatRead_(params) {
  var tid = String(params && params.thread_id || '').trim();
  if (!tid) return { success: false, message: 'thread_id wajib diisi.' };
  var reader = String(params && params.reader || 'visitor').toLowerCase() === 'admin' ? 'admin' : 'visitor';
  var newStatus = params && params.status ? String(params.status).toLowerCase() : '';
  var ss = getTargetSpreadsheet_();
  var sheet = ensureSheetWithHeaders_(ss, SHEET_NAMES.CHAT, HEADERS.CHAT);
  var lastRow = sheet.getLastRow();
  if (lastRow >= 2) {
    var rows = sheet.getRange(2, 1, lastRow - 1, HEADERS.CHAT.length).getValues();
    for (var i = 0; i < rows.length; i++) {
      if (String(rows[i][1] || '').trim() !== tid) continue;
      if (reader === 'admin') rows[i][9] = 'true';
      else rows[i][10] = 'true';
      if (newStatus === 'open' || newStatus === 'resolved') rows[i][11] = newStatus;
    }
    sheet.getRange(2, 1, lastRow - 1, HEADERS.CHAT.length).setValues(rows);
    SpreadsheetApp.flush();
  }
  return { success: true };
}

function handleDeleteChatThread_(params) {
  if (!hasRolePermission_(params && params.admin_username, 'chat', 'can_delete_chat', false)) {
    return { success: false, status: 'UNAUTHORIZED', message: 'Akses ditolak. Role Anda tidak memiliki izin menghapus riwayat chat.' };
  }
  var tid = String(params && params.thread_id || '').trim();
  if (!tid) return { success: false, message: 'thread_id wajib diisi.' };
  var ss = getTargetSpreadsheet_();
  var sheet = ensureSheetWithHeaders_(ss, SHEET_NAMES.CHAT, HEADERS.CHAT);
  var lastRow = sheet.getLastRow();
  for (var r = lastRow; r >= 2; r--) {
    if (String(sheet.getRange(r, 2).getValue() || '').trim() === tid) {
      sheet.deleteRow(r);
    }
  }
  SpreadsheetApp.flush();
  return { success: true };
}

// ============================================================================
// PENGATURAN PENUH APLIKASI (siteConfig) & PENGUNJUNG WEB DI GOOGLE SHEETS
// ============================================================================
function writeChunkedSetting_(sheet, baseKey, strValue) {
  var CHUNK_SIZE = 38000;
  var text = String(strValue || '');
  var parts = [];
  if (text.length === 0) {
    parts.push('');
  } else {
    for (var i = 0; i < text.length; i += CHUNK_SIZE) {
      parts.push(text.slice(i, i + CHUNK_SIZE));
    }
  }
  upsertSetting_(sheet, baseKey + '_chunks', String(parts.length));
  for (var p = 0; p < parts.length; p++) {
    upsertSetting_(sheet, baseKey + '_part_' + p, parts[p]);
  }
  // Bersihkan chunk lama yang tidak terpakai jika jumlah mengecil
  var lastRow = sheet.getLastRow();
  if (lastRow >= 2) {
    var rows = sheet.getRange(2, 1, lastRow - 1, 2).getValues();
    for (var r = rows.length - 1; r >= 0; r--) {
      var k = String(rows[r][0] || '').trim();
      var prefix = baseKey + '_part_';
      if (k.indexOf(prefix) === 0) {
        var idx = Number(k.slice(prefix.length));
        if (!isNaN(idx) && idx >= parts.length) {
          sheet.deleteRow(r + 2);
        }
      }
    }
  }
}

function readChunkedSetting_(sheet, baseKey) {
  var lastRow = sheet.getLastRow();
  if (lastRow < 2) return '';
  var rows = sheet.getRange(2, 1, lastRow - 1, 2).getValues();
  var map = {};
  for (var i = 0; i < rows.length; i++) {
    var k = String(rows[i][0] || '').trim();
    if (k) map[k] = String(rows[i][1] || '');
  }
  var count = Number(map[baseKey + '_chunks'] || 0);
  if (count > 0) {
    var out = '';
    for (var p = 0; p < count; p++) {
      out += (map[baseKey + '_part_' + p] || '');
    }
    return out;
  }
  return map[baseKey] || '';
}

function cleanAhaSegment_(val, fallback) {
  var c = String(val || '').trim().toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 3);
  return c || String(fallback || '1');
}

function composeAhaPrefixBackend_(groupSeg, modSeg, subSeg) {
  return 'AHA' + cleanAhaSegment_(groupSeg, '1') + cleanAhaSegment_(modSeg, '1') + cleanAhaSegment_(subSeg, '1');
}

function handleGetSiteConfig_(params) {
  var ss = getTargetSpreadsheet_();
  var settingsSheet = ensureSheetWithHeaders_(ss, SHEET_NAMES.PENGATURAN, HEADERS.PENGATURAN);
  var raw = readChunkedSetting_(settingsSheet, 'site_config_json');
  var cfg = null;
  if (raw) {
    try {
      cfg = JSON.parse(raw);
    } catch (e) {
      cfg = null;
    }
  }
  var isAdminActor = isAuthorizedAdminUser_(params && params.actor_username);
  if (cfg && typeof cfg === 'object' && !isAdminActor) {
    // Jangan pernah ekspos password admin Excel, token Hostinger uploader, atau API token WhatsApp gateway ke publik
    delete cfg.excelAdminPassword;
    delete cfg.hostingerUploadSecret;
    if (cfg.expiryReminder && typeof cfg.expiryReminder === 'object') {
      delete cfg.expiryReminder.waApiToken;
    }
  }
  return {
    success: true,
    version: SCRIPT_VERSION,
    site_config: cfg,
    visitor_stats: readVisitorStatsFromSheet_(settingsSheet)
  };
}

function handleSaveSiteConfig_(params) {
  var allowedSaveSite =
    hasRolePermission_(params && params.actor_username, 'appearance') ||
    hasRolePermission_(params && params.actor_username, 'database', 'can_manage_database');
  if (!allowedSaveSite) {
    return { success: false, message: 'Akses ditolak. Akun Anda tidak memiliki izin menyimpan pengaturan tampilan/toko/database.' };
  }
  var raw = params && params.site_config;
  var cfg = null;
  if (typeof raw === 'string' && raw.trim()) {
    try {
      cfg = JSON.parse(raw);
    } catch (e) {
      return { success: false, message: 'Format JSON pengaturan tidak valid.' };
    }
  } else if (raw && typeof raw === 'object') {
    cfg = raw;
  }
  if (!cfg || typeof cfg !== 'object') {
    return { success: false, message: 'Data pengaturan kosong.' };
  }

  var lock = LockService.getScriptLock();
  lock.waitLock(15000);
  try {
    var ss = getTargetSpreadsheet_();
    var settingsSheet = ensureSheetWithHeaders_(ss, SHEET_NAMES.PENGATURAN, HEADERS.PENGATURAN);

    writeChunkedSetting_(settingsSheet, 'site_config_json', JSON.stringify(cfg));
    upsertSetting_(settingsSheet, 'app_version', APP_VERSION_STR);
    upsertSetting_(settingsSheet, 'script_version', SCRIPT_VERSION);
    upsertSetting_(settingsSheet, 'vba_module_version', APP_VERSION_STR.replace(/^v/i, ''));
    upsertSetting_(settingsSheet, 'vba_offline_grace_days', '1');
    upsertSetting_(settingsSheet, 'same_day_license_validation', 'true');
    upsertSetting_(settingsSheet, 'prefix_excel_validation', 'true');
    upsertSetting_(settingsSheet, 'license_usage_history_tab', 'true');
    upsertSetting_(settingsSheet, 'prefix_format', 'AHA<ModulUtama><ModulInduk><SubModul>-XXXX-XXXX');
    upsertSetting_(settingsSheet, 'settings_last_synced_at', formatTimestamp_(ss, new Date()));

    if (cfg.brandName) upsertSetting_(settingsSheet, 'brand_name', String(cfg.brandName));
    if (cfg.slogan) upsertSetting_(settingsSheet, 'slogan', String(cfg.slogan));
    if (cfg.accentTheme) upsertSetting_(settingsSheet, 'accent_theme', String(cfg.accentTheme));
    if (cfg.adminEmail) upsertSetting_(settingsSheet, 'admin_email', String(cfg.adminEmail));
    if (cfg.excelAdminPassword) upsertSetting_(settingsSheet, 'excel_admin_password', String(cfg.excelAdminPassword));
    if (cfg.contactInfo) upsertSetting_(settingsSheet, 'contact_info_json', JSON.stringify(cfg.contactInfo));
    if (cfg.groupPrefixes) upsertSetting_(settingsSheet, 'group_prefixes', JSON.stringify(cfg.groupPrefixes));
    if (cfg.moduleSegmentPrefixes) upsertSetting_(settingsSheet, 'module_segment_prefixes', JSON.stringify(cfg.moduleSegmentPrefixes));
    if (cfg.modulePrefixes) upsertSetting_(settingsSheet, 'module_prefixes', JSON.stringify(cfg.modulePrefixes));
    if (cfg.subTopicPrefixes) upsertSetting_(settingsSheet, 'sub_topic_prefixes', JSON.stringify(cfg.subTopicPrefixes));

    // Pengaturan Metode & Link Pengiriman (Google Drive & Hostinger)
    if (cfg.defaultExcelDeliveryMode) {
      upsertSetting_(settingsSheet, 'default_excel_delivery_mode', String(cfg.defaultExcelDeliveryMode));
    }
    if (Array.isArray(cfg.defaultExcelDeliveryModes)) {
      upsertSetting_(settingsSheet, 'default_excel_delivery_modes', JSON.stringify(cfg.defaultExcelDeliveryModes));
    }
    upsertSetting_(settingsSheet, 'default_drive_folder_url', String(cfg.defaultModuleFileBaseUrl || ''));
    upsertSetting_(settingsSheet, 'default_hostinger_folder_url', String(cfg.defaultHostingerBaseUrl || ''));
    upsertSetting_(settingsSheet, 'hostinger_upload_endpoint_url', String(cfg.hostingerUploadEndpointUrl || ''));
    if (cfg.hostingerUploadSecret !== undefined) {
      upsertSetting_(settingsSheet, 'hostinger_upload_secret', String(cfg.hostingerUploadSecret || ''));
    }

    // Pengaturan Paket, Promo, Bundel, Durasi & Chat
    if (Array.isArray(cfg.packages)) upsertSetting_(settingsSheet, 'packages_json', JSON.stringify(cfg.packages));
    if (cfg.extraSlotPrice !== undefined) upsertSetting_(settingsSheet, 'extra_slot_price', String(cfg.extraSlotPrice));
    if (Array.isArray(cfg.bundleTiers)) upsertSetting_(settingsSheet, 'bundle_tiers_json', JSON.stringify(cfg.bundleTiers));
    if (Array.isArray(cfg.promoCodes)) upsertSetting_(settingsSheet, 'promo_codes_json', JSON.stringify(cfg.promoCodes));
    if (Array.isArray(cfg.yearOptions)) upsertSetting_(settingsSheet, 'year_options_json', JSON.stringify(cfg.yearOptions));
    if (cfg.chatSettings && typeof cfg.chatSettings === 'object') {
      upsertSetting_(settingsSheet, 'chat_settings_json', JSON.stringify(cfg.chatSettings));
    }

    if (cfg.expiryReminder && typeof cfg.expiryReminder === 'object') {
      upsertSetting_(settingsSheet, 'expiry_reminder_enabled', cfg.expiryReminder.enabled === false ? 'false' : 'true');
      upsertSetting_(settingsSheet, 'expiry_reminder_days_before', String(cfg.expiryReminder.daysBefore || 14));
      upsertSetting_(settingsSheet, 'expiry_reminder_daily_hour', String(typeof cfg.expiryReminder.dailyHour === 'number' ? cfg.expiryReminder.dailyHour : 8));
      upsertSetting_(settingsSheet, 'expiry_reminder_auto_email', cfg.expiryReminder.autoEmailEnabled === false ? 'false' : 'true');
      upsertSetting_(settingsSheet, 'expiry_reminder_auto_wa', cfg.expiryReminder.autoWhatsappEnabled ? 'true' : 'false');
    }

    // Sinkronkan tab Metode_Pembayaran
    if (Array.isArray(cfg.paymentMethods) && cfg.paymentMethods.length > 0) {
      var paySheet = ensureSheetWithHeaders_(ss, SHEET_NAMES.METODE_BAYAR, HEADERS.METODE_BAYAR);
      var payRows = cfg.paymentMethods.map(function (pm) {
        return [
          String(pm.id || ''),
          String(pm.tipe || 'Bank'),
          String(pm.nomorTujuan || ''),
          String(pm.atasNama || ''),
          pm.enabled === false ? 'TIDAK' : 'YA',
          String(pm.instruksi || '')
        ];
      });
      if (paySheet.getLastRow() >= 2) {
        paySheet.getRange(2, 1, paySheet.getLastRow() - 1, HEADERS.METODE_BAYAR.length).clearContent();
      }
      paySheet.getRange(2, 1, payRows.length, HEADERS.METODE_BAYAR.length).setNumberFormat('@').setValues(payRows);
    }

    // Sinkronkan tab Prefix_Lisensi & Referensi_Kode_Modul dari catalogGroups
    if (Array.isArray(cfg.catalogGroups) && cfg.catalogGroups.length > 0) {
      var refSheet = ensureSheetWithHeaders_(ss, SHEET_NAMES.REFERENSI, HEADERS.REFERENSI);
      var prefixSheet = ensureSheetWithHeaders_(ss, SHEET_NAMES.PREFIX, HEADERS.PREFIX);
      var refRows = [];
      var prefixRows = [];
      var gMap = cfg.groupPrefixes || {};
      var mSegMap = cfg.moduleSegmentPrefixes || {};
      var sMap = cfg.subTopicPrefixes || {};

      for (var gi = 0; gi < cfg.catalogGroups.length; gi++) {
        var g = cfg.catalogGroups[gi];
        var gSeg = cleanAhaSegment_(gMap[g.id] || g.code || String(gi + 1), String(gi + 1));
        var cats = Array.isArray(g.categories) ? g.categories : [];
        for (var ci = 0; ci < cats.length; ci++) {
          var c = cats[ci];
          var mods = Array.isArray(c.modules) ? c.modules : [];
          for (var mi = 0; mi < mods.length; mi++) {
            var m = mods[mi];
            var mSegRaw = mSegMap[m.code];
            if (!mSegRaw) {
              var mt = String(m.code || '').match(/^AHA\d\d([A-Z0-9])$/i);
              mSegRaw = mt ? mt[1] : String(mi + 1);
            }
            var mSeg = cleanAhaSegment_(mSegRaw, String(mi + 1));
            var contents = Array.isArray(m.contents) ? m.contents : [];
            var firstSubKey = String(m.code || '').toUpperCase() + '::01';
            var firstSubSeg = cleanAhaSegment_(sMap[firstSubKey] || '1', '1');
            var primaryPrefix = composeAhaPrefixBackend_(gSeg, mSeg, firstSubSeg);
            var isiLabels = contents.map(function (st) { return (st && st.label) ? st.label : String(st || ''); }).join('; ');
            var statusLabel = m.status === 'available' ? 'Tersedia' : 'Dalam Proses Pengembangan';
            var labsStr = Array.isArray(m.labMapping) ? m.labMapping.join(',') : '';

            refRows.push([
              primaryPrefix,
              String(g.title || g.shortTitle || ''),
              String(c.name || ''),
              String(m.name || ''),
              statusLabel,
              String(m.pricePerYear || 100000),
              isiLabels,
              labsStr,
              String(m.legacyLabel || '')
            ]);

            if (contents.length > 0) {
              for (var si = 0; si < contents.length; si++) {
                var stObj = contents[si];
                var sKey = String(m.code || '').toUpperCase() + '::' + ('0' + (si + 1)).slice(-2);
                var sSeg = cleanAhaSegment_(sMap[sKey] || String(si + 1), String(si + 1));
                var fullPfx = composeAhaPrefixBackend_(gSeg, mSeg, sSeg);
                prefixRows.push([
                  String(m.code || '').toUpperCase(),
                  fullPfx,
                  String(m.name || '') + ' — ' + ((stObj && stObj.label) ? stObj.label : String(stObj || '')),
                  statusLabel,
                  String(cfg.defaultModuleFileBaseUrl || '')
                ]);
              }
            } else {
              prefixRows.push([
                String(m.code || '').toUpperCase(),
                primaryPrefix,
                String(m.name || ''),
                statusLabel,
                String(cfg.defaultModuleFileBaseUrl || '')
              ]);
            }
          }
        }
      }

      if (refRows.length > 0) {
        if (refSheet.getLastRow() >= 2) {
          refSheet.getRange(2, 1, refSheet.getLastRow() - 1, HEADERS.REFERENSI.length).clearContent();
        }
        refSheet.getRange(2, 1, refRows.length, HEADERS.REFERENSI.length).setNumberFormat('@').setValues(refRows);
      }
      if (prefixRows.length > 0) {
        if (prefixSheet.getLastRow() >= 2) {
          prefixSheet.getRange(2, 1, prefixSheet.getLastRow() - 1, HEADERS.PREFIX.length).clearContent();
        }
        prefixSheet.getRange(2, 1, prefixRows.length, HEADERS.PREFIX.length).setNumberFormat('@').setValues(prefixRows);
      }
    }

    SpreadsheetApp.flush();
    return {
      success: true,
      version: SCRIPT_VERSION,
      message: 'Seluruh pengaturan, harga modul, kontak, metode bayar, dan prefix AHA berhasil disimpan ke Google Spreadsheet.'
    };
  } finally {
    lock.releaseLock();
  }
}

function getSettingMap_(settingsSheet) {
  var map = {};
  if (settingsSheet.getLastRow() >= 2) {
    var rows = settingsSheet.getRange(2, 1, settingsSheet.getLastRow() - 1, 2).getValues();
    for (var i = 0; i < rows.length; i++) {
      var k = String(rows[i][0] || '').trim();
      if (k) map[k] = String(rows[i][1] || '').trim();
    }
  }
  return map;
}

function getTodayIsoKey_(ss) {
  var tz = ss.getSpreadsheetTimeZone() || 'Asia/Jakarta';
  return Utilities.formatDate(new Date(), tz, 'yyyy-MM-dd');
}

function readVisitorStatsFromSheet_(settingsSheet) {
  var ss = settingsSheet.getParent();
  var today = getTodayIsoKey_(ss);
  var map = getSettingMap_(settingsSheet);
  var prevDate = map['visitor_today_date'] || '';
  return {
    totalVisits: Math.max(0, Number(map['visitor_total_visits'] || 0) || 0),
    uniqueVisitors: Math.max(0, Number(map['visitor_unique_count'] || 0) || 0),
    todayVisits: prevDate === today ? Math.max(0, Number(map['visitor_today_visits'] || 0) || 0) : 0,
    todayDate: today
  };
}

function handleGetVisitorStats_() {
  var ss = getTargetSpreadsheet_();
  var settingsSheet = ensureSheetWithHeaders_(ss, SHEET_NAMES.PENGATURAN, HEADERS.PENGATURAN);
  var stats = readVisitorStatsFromSheet_(settingsSheet);
  return {
    success: true,
    totalVisits: stats.totalVisits,
    uniqueVisitors: stats.uniqueVisitors,
    todayVisits: stats.todayVisits,
    todayDate: stats.todayDate
  };
}

function handleRecordVisit_(params) {
  var lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    var ss = getTargetSpreadsheet_();
    var settingsSheet = ensureSheetWithHeaders_(ss, SHEET_NAMES.PENGATURAN, HEADERS.PENGATURAN);
    var today = getTodayIsoKey_(ss);
    var map = getSettingMap_(settingsSheet);
    var prevDate = map['visitor_today_date'] || '';
    var totalVisits = Math.max(0, Number(map['visitor_total_visits'] || 0) || 0) + 1;
    var todayVisits = (prevDate === today ? Math.max(0, Number(map['visitor_today_visits'] || 0) || 0) : 0) + 1;
    var uniqueCount = Math.max(0, Number(map['visitor_unique_count'] || 0) || 0);
    var seenIds = [];
    if (map['visitor_seen_ids']) {
      try { seenIds = JSON.parse(map['visitor_seen_ids']); } catch (e) { seenIds = []; }
      if (!Array.isArray(seenIds)) seenIds = [];
    }
    var vid = String((params && params.visitor_id) || '').trim();
    if (vid && seenIds.indexOf(vid) === -1) {
      seenIds.push(vid);
      if (seenIds.length > 500) seenIds = seenIds.slice(seenIds.length - 500);
      uniqueCount += 1;
    } else if (uniqueCount === 0) {
      uniqueCount = 1;
    }
    upsertSetting_(settingsSheet, 'visitor_total_visits', String(totalVisits));
    upsertSetting_(settingsSheet, 'visitor_today_visits', String(todayVisits));
    upsertSetting_(settingsSheet, 'visitor_today_date', today);
    upsertSetting_(settingsSheet, 'visitor_unique_count', String(uniqueCount));
    upsertSetting_(settingsSheet, 'visitor_seen_ids', JSON.stringify(seenIds));
    return {
      success: true,
      totalVisits: totalVisits,
      uniqueVisitors: uniqueCount,
      todayVisits: todayVisits,
      todayDate: today
    };
  } finally {
    lock.releaseLock();
  }
}

function handleCreateOrder_(params) {
  var ss = getTargetSpreadsheet_();
  var sheet = ensureSheetWithHeaders_(ss, SHEET_NAMES.PEMBELIAN, HEADERS.PEMBELIAN);
  var oid = String(params.order_id || '').trim() || generateOrderIdBackend_();
  var nowStr = String(params.waktu_dibuat || formatTimestamp_(ss, new Date()));
  var buyerName = String(params.nama_pembeli || '');
  var buyerEmail = String(params.email_pembeli || '');
  var buyerWa = normalizeWhatsappGas_(params.no_whatsapp || '');
  var instansi = String(params.instansi || '');
  var paketNama = String(params.paket_nama || '');
  var durasiHari = String(params.durasi_hari || '365');
  var kodeModul = String(params.kode_modul || '').trim().toUpperCase();
  var namaModul = String(params.nama_modul || paketNama || '');
  var totalHarga = Number(params.total_harga || 0);
  var metodePembayaran = String(params.metode_pembayaran || 'Transfer Bank BCA').trim() || 'Transfer Bank BCA';
  var paymentTargetNo = String(params.payment_target_number || '7640 7979 11');
  var paymentTargetName = String(params.payment_target_name || 'Dominiscus Ponco Wibowo');
  var fileModulUrl = String(params.file_modul_url || '').trim();
  var orderType = String(params.order_type || 'new').trim();
  var targetLicKey = String(params.target_license_key || '').trim().toUpperCase();
  var extraSlots = Math.max(0, Number(params.extra_slots || 0) || 0);
  var promoCode = String(params.promo_code || '').trim().toUpperCase();
  var discountAmount = Math.max(0, Number(params.discount_amount || 0) || 0);

  var rowVals = [
    oid,
    buyerName,
    buyerEmail,
    buyerWa,
    instansi,
    String(params.paket_id || 'satuan_1'),
    paketNama,
    durasiHari,
    serializeAllowedLabsVal_(params.allowed_labs),
    String(totalHarga),
    metodePembayaran,
    String(params.status || 'Menunggu Pembayaran'),
    String(params.nama_pengirim || ''),
    String(params.referensi_pembayaran || ''),
    String(params.catatan_pembeli || ''),
    nowStr,
    String(params.waktu_bayar || ''),
    String(params.waktu_konfirmasi || ''),
    String(params.dikonfirmasi_oleh || ''),
    String(params.catatan_admin || ''),
    String(params.license_key || targetLicKey || ''),
    kodeModul,
    namaModul,
    String(params.bukti_bayar || ''),
    fileModulUrl,
    orderType,
    targetLicKey,
    String(extraSlots),
    promoCode,
    String(discountAmount)
  ];
  // Wajib setNumberFormat('@') SEBELUM setValues agar angka 0 di depan nomor WA tidak hilang di Google Sheets
  var newOrderRow = sheet.getLastRow() + 1;
  sheet.getRange(newOrderRow, 1, 1, rowVals.length).setNumberFormat('@');
  sheet.getRange(newOrderRow, 1, 1, rowVals.length).setValues([rowVals]);
  SpreadsheetApp.flush();

  var emailHtml = buildBrandedEmailHtml_({
    badge: 'Bukti Hasil Pemesanan',
    subtitle: BRAND_SLOGAN + ' · Pemesanan Resmi',
    greeting: 'Halo <strong>' + escapeHtml_(buyerName) + '</strong>,',
    introHtml: '<p style="margin:0;">Terima kasih telah memesan modul di <strong>' + BRAND_NAME + '</strong>. Pesanan Anda telah kami catat dengan rincian berikut:</p>',
    rows: [
      ['Nomor Pesanan (Order ID)', oid, 'mono'],
      ['Tanggal Pemesanan', formatDateTimeIndoGas_(ss, nowStr)],
      ['Nama Pemesan', buyerName + (instansi ? ' (' + instansi + ')' : '')],
      ['Email Pembeli', buyerEmail],
      ['No. WhatsApp', buyerWa || '-'],
      ['Modul & Paket', namaModul || 'Modul AHA MATH LAB'],
      ['Metode Pembayaran', metodePembayaran],
      ['Total Tagihan', formatRupiahGas_(totalHarga), 'total']
    ],
    calloutHtml:
      '<div style="background:#ecfdf5;border:1px solid #6ee7b7;border-radius:10px;padding:16px 18px;margin:18px 0;">' +
        '<p style="margin:0 0 6px;font-size:12px;font-weight:700;text-transform:uppercase;letter-spacing:0.5px;color:#065f46;">Instruksi Pembayaran · ' + escapeHtml_(metodePembayaran) + '</p>' +
        '<p style="margin:0;font-family:Consolas,Menlo,monospace;font-size:16px;font-weight:800;color:#064e3b;">' + escapeHtml_(paymentTargetNo) + '</p>' +
        '<p style="margin:4px 0 0;font-size:12px;color:#047857;">a/n <strong>' + escapeHtml_(paymentTargetName) + '</strong></p>' +
      '</div>',
    noteHtml: '<p style="margin:12px 0 0;font-size:13px;color:#334155;">Setelah menyelesaikan transfer, silakan kembali ke menu <strong>Cek Pesanan</strong> menggunakan Order ID <strong>' + escapeHtml_(oid) + '</strong> untuk mengisi rincian transfer dan mengunggah bukti pembayaran.</p>',
    ctaLabel: 'Konfirmasi Pembayaran',
    ctaUrl: 'https://aha-mathlab.com/pesan?tab=status&order=' + encodeURIComponent(oid)
  });

  var buyerEmailRes = sendEmailSafe_(
    buyerEmail,
    '[AHA MATH LAB] Bukti Hasil Pemesanan ' + oid,
    emailHtml,
    'Bukti Hasil Pemesanan ' + oid + ' atas nama ' + buyerName + ' (' + formatRupiahGas_(totalHarga) + ') untuk ' + namaModul + '. Silakan transfer melalui ' + metodePembayaran + ' (' + paymentTargetNo + ' a/n ' + paymentTargetName + ') lalu upload bukti bayar Anda.'
  );

  var adminNewHtml = buildBrandedEmailHtml_({
    badge: 'Notifikasi Admin',
    subtitle: 'Pesanan Baru Masuk',
    introHtml: '<p style="margin:0;">Pesanan baru telah masuk melalui website <strong>' + BRAND_NAME + '</strong>:</p>',
    rows: [
      ['Order ID', oid, 'mono'],
      ['Pembeli', buyerName],
      ['Email / WA', buyerEmail + ' / ' + (buyerWa || '-')],
      ['Sekolah / Instansi', instansi || '-'],
      ['Modul', namaModul || 'Modul AHA MATH LAB'],
      ['Metode Pembayaran', metodePembayaran],
      ['Total Tagihan', formatRupiahGas_(totalHarga), 'total'],
      ['Waktu Dibuat', nowStr]
    ]
  });

  var adminEmailRes = sendEmailToAdmins_(
    params,
    '[Admin AHA MATH LAB] Pesanan Baru ' + oid + ' (' + buyerName + ')',
    adminNewHtml,
    'Pesanan baru ' + oid + ' oleh ' + buyerName + ' (' + buyerEmail + ') untuk ' + namaModul + ' senilai ' + formatRupiahGas_(totalHarga) + '.'
  );

  return {
    success: true,
    order_id: oid,
    email_sent: buyerEmailRes.ok,
    email_error: buyerEmailRes.error || '',
    admin_notified: adminEmailRes.ok,
    admin_notify_error: adminEmailRes.error || '',
    message: buyerEmailRes.ok
      ? 'Pesanan ' + oid + ' tersimpan. Bukti hasil pemesanan dikirim ke pembeli & notifikasi ke admin@aha-mathlab.com dan poncow@aha-mathlab.com.'
      : 'Pesanan tersimpan di Google Sheets, namun pengiriman email gagal: ' + (buyerEmailRes.error || 'Periksa izin MailApp di Apps Script.')
  };
}

function findOrderRow_(sheet, orderId) {
  var lastRow = sheet.getLastRow();
  if (lastRow < 2) return -1;
  var ids = sheet.getRange(2, 1, lastRow - 1, 1).getValues();
  for (var i = 0; i < ids.length; i++) {
    if (String(ids[i][0] || '').trim() === orderId) return i + 2;
  }
  return -1;
}

function upsertMissingOrderRow_(sheet, ss, oid, params) {
  if (!oid || (!params.email_pembeli && !params.nama_pembeli)) {
    return -1;
  }
  var nowStr = String(params.waktu_dibuat || formatTimestamp_(ss, new Date()));
  var rowVals = [
    oid,
    String(params.nama_pembeli || ''),
    String(params.email_pembeli || ''),
    normalizeWhatsappGas_(params.no_whatsapp || ''),
    String(params.instansi || ''),
    String(params.paket_id || 'satuan_1'),
    String(params.paket_nama || params.nama_modul || 'Lisensi Per Modul'),
    String(params.durasi_hari || '365'),
    serializeAllowedLabsVal_(params.allowed_labs),
    String(Number(params.total_harga || 0)),
    String(params.metode_pembayaran || 'Transfer Bank BCA').trim() || 'Transfer Bank BCA',
    String(params.status || 'Menunggu Pembayaran'),
    String(params.nama_pengirim || ''),
    String(params.referensi_pembayaran || ''),
    String(params.catatan_pembeli || ''),
    nowStr,
    String(params.waktu_bayar || ''),
    String(params.waktu_konfirmasi || ''),
    String(params.dikonfirmasi_oleh || ''),
    String(params.catatan_admin || ''),
    String(params.license_key || '').trim().toUpperCase(),
    String(params.kode_modul || '').trim().toUpperCase(),
    String(params.nama_modul || params.paket_nama || ''),
    '',
    String(params.file_modul_url || '').trim()
  ];
  var newRow = sheet.getLastRow() + 1;
  sheet.getRange(newRow, 1, 1, rowVals.length).setNumberFormat('@');
  sheet.getRange(newRow, 1, 1, rowVals.length).setValues([rowVals]);
  return newRow;
}

function handleSubmitPayment_(params) {
  var ss = getTargetSpreadsheet_();
  var sheet = ensureSheetWithHeaders_(ss, SHEET_NAMES.PEMBELIAN, HEADERS.PEMBELIAN);
  var oid = String(params.order_id || '').trim();
  var rowIdx = findOrderRow_(sheet, oid);
  if (rowIdx === -1) {
    rowIdx = upsertMissingOrderRow_(sheet, ss, oid, params);
  }
  if (rowIdx === -1) return { success: false, message: 'Order tidak ditemukan.' };
  var nowStr = String(params.waktu_bayar || formatTimestamp_(ss, new Date()));
  var metode = String(params.metode_pembayaran || sheet.getRange(rowIdx, 11).getValue() || 'Transfer Bank BCA').trim();
  var senderName = String(params.nama_pengirim || '');
  var refCode = String(params.referensi_pembayaran || '');
  var rawProofDataUrl = String(params.bukti_bayar || '');
  var proofFileName = String(params.bukti_bayar_nama || ('bukti_bayar_' + oid));
  var proofBlob = parseDataUrlBlob_(rawProofDataUrl, proofFileName);
  var buktiBayarCell = rawProofDataUrl.length > 48000
    ? '[Bukti Bayar dikirim ke Email Admin: ' + proofFileName + ']'
    : rawProofDataUrl;

  sheet.getRange(rowIdx, 11).setValue(metode);
  sheet.getRange(rowIdx, 12).setValue('Menunggu Konfirmasi Admin');
  sheet.getRange(rowIdx, 13).setValue(senderName);
  sheet.getRange(rowIdx, 14).setValue(refCode);
  if (params.catatan_pembeli !== undefined) {
    sheet.getRange(rowIdx, 15).setValue(String(params.catatan_pembeli || ''));
  }
  sheet.getRange(rowIdx, 17).setValue(nowStr);
  if (buktiBayarCell) {
    sheet.getRange(rowIdx, 24).setValue(buktiBayarCell);
  }
  SpreadsheetApp.flush();

  var rowData = sheet.getRange(rowIdx, 1, 1, 24).getValues()[0];
  var buyerName = String(params.nama_pembeli || rowData[1] || '');
  var buyerEmail = String(params.email_pembeli || rowData[2] || '');
  var buyerWa = normalizeWhatsappGas_(params.no_whatsapp || rowData[3] || '');
  var instansi = String(params.instansi || rowData[4] || '');
  var totalHarga = Number(params.total_harga || rowData[9] || 0);
  var kodeModul = String(params.kode_modul || rowData[21] || '');
  var namaModul = String(params.nama_modul || rowData[22] || rowData[6] || '');

  var buyerHtml = buildBrandedEmailHtml_({
    badge: 'Bukti Bayar Diterima',
    subtitle: 'Menunggu Verifikasi Admin',
    greeting: 'Halo <strong>' + escapeHtml_(buyerName) + '</strong>,',
    introHtml: '<p style="margin:0;">Terima kasih! Konfirmasi pembayaran beserta bukti bayar Anda untuk pesanan <strong>' + escapeHtml_(oid) + '</strong> telah kami terima dan sedang dalam proses verifikasi oleh tim admin.</p>',
    rows: [
      ['Order ID', oid, 'mono'],
      ['Modul', namaModul || kodeModul],
      ['Nominal Transfer', formatRupiahGas_(totalHarga), 'total'],
      ['Metode Pembayaran', metode],
      ['Nama Pengirim', senderName || '-'],
      ['Rek. Penerima / Ref / Jam', refCode || '-'],
      ['Status Saat Ini', 'Menunggu Konfirmasi Admin']
    ],
    calloutHtml:
      '<div style="background:#f0fdf4;border:1px solid #86efac;border-radius:10px;padding:14px 16px;margin:16px 0;">' +
        '<p style="margin:0;font-size:12px;font-weight:700;color:#065f46;">Tahap Selanjutnya</p>' +
        '<p style="margin:4px 0 0;font-size:13px;color:#064e3b;">Setelah admin memverifikasi pembayaran, kode lisensi aktif beserta file Excel VBA (<strong>.xlsm</strong>) akan langsung dikirim ke email ini.</p>' +
      '</div>'
  });

  var buyerEmailRes = sendEmailSafe_(
    buyerEmail,
    '[AHA MATH LAB] Bukti Pembayaran Diterima - ' + oid,
    buyerHtml,
    'Bukti pembayaran untuk order ' + oid + ' telah diterima dan sedang diverifikasi admin.'
  );

  var adminHtml = buildBrandedEmailHtml_({
    badge: 'Verifikasi Pembayaran',
    subtitle: 'Bukti Bayar Masuk dari Pembeli',
    introHtml: '<p style="margin:0;">Bukti pembayaran baru telah diunggah dan memerlukan konfirmasi admin:</p>',
    rows: [
      ['Order ID', oid, 'mono'],
      ['Pembeli', buyerName + (instansi ? ' (' + instansi + ')' : '')],
      ['Email / WA', buyerEmail + ' / ' + (buyerWa || '-')],
      ['Modul', namaModul || kodeModul],
      ['Nominal', formatRupiahGas_(totalHarga), 'total'],
      ['Metode', metode],
      ['Pengirim', senderName || '-'],
      ['Rek. Penerima / Ref / Jam', refCode || '-'],
      ['Waktu Kirim', nowStr]
    ],
    noteHtml: '<p style="margin:12px 0 0;font-size:13px;color:#334155;">' + (proofBlob ? 'Lampiran file bukti bayar disertakan pada email ini.' : 'Catatan: Tidak ada lampiran gambar base64 valid pada unggahan ini.') + ' Silakan buka dashboard admin untuk klik <strong>Konfirmasi &amp; Terbitkan Lisensi</strong>.</p>'
  });

  var adminEmailRes = sendEmailToAdmins_(
    params,
    '[Admin AHA MATH LAB] Bukti Bayar Masuk - ' + oid,
    adminHtml,
    'Pembayaran baru untuk ' + oid + ' dari ' + buyerName + ' (' + formatRupiahGas_(totalHarga) + ').',
    proofBlob ? [proofBlob] : []
  );

  return {
    success: true,
    email_sent: buyerEmailRes.ok,
    email_error: buyerEmailRes.error || '',
    admin_notified: adminEmailRes.ok,
    admin_notify_error: adminEmailRes.error || '',
    message: buyerEmailRes.ok
      ? 'Pembayaran & bukti bayar tersimpan. Email dikirim ke pembeli serta admin@aha-mathlab.com dan poncow@aha-mathlab.com.'
      : 'Pembayaran disimpan, namun pengiriman email gagal: ' + (buyerEmailRes.error || adminEmailRes.error || 'Periksa izin MailApp di Apps Script.')
  };
}

function handleConfirmOrderPayment_(params) {
  var ss = getTargetSpreadsheet_();
  var sheet = ensureSheetWithHeaders_(ss, SHEET_NAMES.PEMBELIAN, HEADERS.PEMBELIAN);
  var oid = String(params.order_id || '').trim();
  var rowIdx = findOrderRow_(sheet, oid);
  if (rowIdx === -1) {
    rowIdx = upsertMissingOrderRow_(sheet, ss, oid, params);
  }
  if (rowIdx === -1) return { success: false, message: 'Order tidak ditemukan.' };

  var nowStr = String(params.waktu_konfirmasi || formatTimestamp_(ss, new Date()));
  var adminActor = String(params.dikonfirmasi_oleh || 'Admin');
  var adminNote = String(
    params.catatan_admin ||
    'Pemesanan dan pembayaran Anda telah diverifikasi VALID oleh Admin. Kode lisensi & file Excel VBA sedang disiapkan.'
  );

  sheet.getRange(rowIdx, 12).setValue('Pembayaran Valid');
  sheet.getRange(rowIdx, 18).setValue(nowStr);
  sheet.getRange(rowIdx, 19).setValue(adminActor);
  sheet.getRange(rowIdx, 20).setValue(adminNote);
  SpreadsheetApp.flush();

  var rowData = sheet.getRange(rowIdx, 1, 1, 25).getValues()[0];
  var buyerName = String(params.nama_pembeli || rowData[1] || '');
  var buyerEmail = String(params.email_pembeli || rowData[2] || '');
  var namaModul = String(params.nama_modul || rowData[22] || rowData[6] || 'Modul AHA MATH LAB');
  var totalHarga = Number(params.total_harga || rowData[9] || 0);

  var validHtml = buildBrandedEmailHtml_({
    badge: 'Pembayaran Valid',
    subtitle: 'Pesanan Telah Diverifikasi Admin',
    greeting: 'Halo <strong>' + escapeHtml_(buyerName) + '</strong>,',
    introHtml: '<p style="margin:0;">Kabar baik! Pembayaran untuk pesanan Anda telah diverifikasi dan dinyatakan <strong>VALID</strong> oleh admin.</p>',
    rows: [
      ['Order ID', oid, 'mono'],
      ['Modul', namaModul],
      ['Total Pembayaran', formatRupiahGas_(totalHarga), 'total'],
      ['Status', 'Pembayaran Valid'],
      ['Diverifikasi Oleh', adminActor],
      ['Waktu Verifikasi', nowStr]
    ],
    calloutHtml:
      '<div style="background:#ecfdf5;border:1px solid #6ee7b7;border-radius:10px;padding:15px 18px;margin:16px 0;">' +
        '<p style="margin:0;color:#065f46;font-size:12px;font-weight:700;text-transform:uppercase;letter-spacing:0.4px;">Langkah Berikutnya</p>' +
        '<p style="margin:4px 0 0;font-size:13px;color:#064e3b;">Admin sedang menyiapkan kode aktivasi lisensi beserta file Excel VBA (<strong>.xlsm</strong>) untuk modul pesanan Anda dan akan segera mengirimkannya ke email ini.</p>' +
      '</div>',
    noteHtml: adminNote ? '<p style="margin:12px 0 0;font-size:13px;color:#334155;"><strong>Catatan Admin:</strong> ' + escapeHtml_(adminNote) + '</p>' : ''
  });

  var buyerEmailRes = sendEmailSafe_(
    buyerEmail,
    '[AHA MATH LAB] Pemesanan & Pembayaran Valid - ' + oid,
    validHtml,
    'Pesanan ' + oid + ' dan pembayaran Anda untuk ' + namaModul + ' telah diverifikasi VALID oleh admin. Kode lisensi dan file Excel VBA (.xlsm) segera dikirim.'
  );

  return {
    success: true,
    status: 'Pembayaran Valid',
    email_sent: buyerEmailRes.ok,
    email_error: buyerEmailRes.error || '',
    message: buyerEmailRes.ok
      ? 'Pemesanan & pembayaran dikonfirmasi VALID, notifikasi terkirim ke pembeli.'
      : 'Pemesanan & pembayaran ditandai VALID, tetapi email gagal dikirim: ' + (buyerEmailRes.error || 'Periksa izin MailApp.')
  };
}

function addDaysToIsoDate_(baseIso, days) {
  var d = new Date();
  if (baseIso && /^\\d{4}-\\d{2}-\\d{2}$/.test(baseIso)) {
    var parts = baseIso.split('-');
    var parsed = new Date(Number(parts[0]), Number(parts[1]) - 1, Number(parts[2]));
    if (parsed.getTime() > d.getTime()) d = parsed;
  }
  d.setDate(d.getDate() + Math.max(1, Number(days || 0) || 0));
  return Utilities.formatDate(d, 'Asia/Jakarta', 'yyyy-MM-dd');
}

function handleConfirmOrder_(params) {
  var lock = LockService.getScriptLock();
  var hasLock = false;
  try {
    hasLock = lock.tryLock(15000);
  } catch (lockErr) {}
  try {
  var ss = getTargetSpreadsheet_();
  var sheet = ensureSheetWithHeaders_(ss, SHEET_NAMES.PEMBELIAN, HEADERS.PEMBELIAN);
  var lisensiSheet = ensureSheetWithHeaders_(ss, SHEET_NAMES.LISENSI, HEADERS.LISENSI);
  var oid = String(params.order_id || '').trim();
  var rowIdx = findOrderRow_(sheet, oid);
  if (rowIdx === -1) {
    rowIdx = upsertMissingOrderRow_(sheet, ss, oid, params);
  }
  if (rowIdx === -1) return { success: false, message: 'Order tidak ditemukan.' };

  var rowData = sheet.getRange(rowIdx, 1, 1, 30).getValues()[0];
  var existingOrderStatus = String(rowData[11] || '').trim();
  var existingOrderKey = String(rowData[20] || '').trim().toUpperCase();
  var nowStr = String(params.waktu_konfirmasi || formatTimestamp_(ss, new Date()));
  var orderType = String(params.order_type || rowData[25] || 'new').trim();
  var targetLicKey = String(params.target_license_key || rowData[26] || '').trim().toUpperCase();
  var extraSlots = Math.max(0, Number(params.extra_slots !== undefined ? params.extra_slots : (rowData[27] || 0)) || 0);
  var durasiHariNum = Math.max(0, Number(params.durasi_hari !== undefined ? params.durasi_hari : (rowData[7] || 0)) || 0);

  var licenseKey = String(params.license_key || targetLicKey || '').trim().toUpperCase();
  // Idempoten: jika pesanan baru sudah pernah dikonfirmasi dengan kunci lisensi, pakai kunci yang sama agar tidak dobel
  if (orderType === 'new' && existingOrderStatus === 'Dikonfirmasi' && existingOrderKey) {
    licenseKey = existingOrderKey;
  }
  var expiredDate = normalizeDateString_(ss, params.expired_date || '');
  var updatedMaxSlots = 2;

  var buyerName = String(params.nama_pembeli || rowData[1] || '');
  var buyerEmail = String(params.email_pembeli || rowData[2] || '');
  var buyerWa = normalizeWhatsappGas_(params.no_whatsapp || rowData[3] || '');
  var instansi = String(params.instansi || rowData[4] || '');
  var kodeModul = String(params.kode_modul || rowData[21] || '').trim().toUpperCase();
  var namaModul = String(params.nama_modul || rowData[22] || rowData[6] || 'Modul AHA MATH LAB');

  if ((orderType === 'renewal' || orderType === 'add_slot') && targetLicKey) {
    var targetRow = findLicenseRow_(lisensiSheet, targetLicKey);
    if (targetRow !== -1) {
      licenseKey = targetLicKey;
      var curExp = normalizeDateString_(ss, lisensiSheet.getRange(targetRow, 4).getValue());
      if (durasiHariNum > 0) {
        expiredDate = expiredDate || addDaysToIsoDate_(curExp, durasiHariNum);
        lisensiSheet.getRange(targetRow, 4).setNumberFormat('@').setValue(expiredDate);
      } else {
        expiredDate = expiredDate || curExp;
      }
      var curMaxSlots = Math.max(2, Number(lisensiSheet.getRange(targetRow, 12).getValue() || 2) || 2);
      updatedMaxSlots = curMaxSlots + extraSlots;
      lisensiSheet.getRange(targetRow, 3).setValue('Aktif');
      lisensiSheet.getRange(targetRow, 12).setNumberFormat('@').setValue(String(updatedMaxSlots));
      if (buyerEmail) lisensiSheet.getRange(targetRow, 14).setNumberFormat('@').setValue(buyerEmail);
      if (buyerWa) lisensiSheet.getRange(targetRow, 15).setNumberFormat('@').setValue(buyerWa);
    }
  } else if (licenseKey) {
    var existingRow = findLicenseRow_(lisensiSheet, licenseKey);
    if (existingRow !== -1) {
      if (buyerEmail) lisensiSheet.getRange(existingRow, 14).setNumberFormat('@').setValue(buyerEmail);
      if (buyerWa) lisensiSheet.getRange(existingRow, 15).setNumberFormat('@').setValue(buyerWa);
      updatedMaxSlots = Math.max(2, Number(lisensiSheet.getRange(existingRow, 12).getValue() || 2) || 2);
    }
  }

  var adminNote = String(params.catatan_admin || (orderType === 'new' ? 'Lisensi diterbitkan & file Excel VBA (.xlsm) dikirim.' : 'Perpanjangan masa aktif lisensi ' + licenseKey + ' berhasil dikonfirmasi.'));
  var isDriveFolderUrlGas_ = function(u) {
    return /drive\\.google\\.com\\/drive\\/(?:u\\/\\d+\\/)?folders\\//i.test(String(u || ''));
  };
  var isDirectDriveFileGas_ = function(u) {
    var s = String(u || '').trim();
    if (!/^https?:\\/\\//i.test(s) || isDriveFolderUrlGas_(s)) return false;
    return /drive\\.google\\.com\\/file\\/d\\/[A-Za-z0-9_-]{10,}/i.test(s) ||
      /drive\\.google\\.com\\/uc\\?.*id=[A-Za-z0-9_-]{10,}/i.test(s) ||
      /drive\\.google\\.com\\/open\\?.*id=[A-Za-z0-9_-]{10,}/i.test(s);
  };
  var isDirectServerFileGas_ = function(u) {
    var s = String(u || '').trim();
    if (!/^https?:\\/\\//i.test(s) || isDriveFolderUrlGas_(s)) return false;
    var pathPart = s.split(/[?#]/)[0];
    if (!pathPart || pathPart.charAt(pathPart.length - 1) === '/') return false;
    return /\\.(xlsm|xlsx|zip)$/i.test(pathPart);
  };
  var parseFileLinksArray_ = function(rawList, fallbackSingle, validator) {
    var out = [];
    var seen = {};
    if (Array.isArray(rawList)) {
      for (var fi = 0; fi < rawList.length; fi++) {
        var entry = rawList[fi];
        var eUrl = '';
        var eName = '';
        if (typeof entry === 'string') {
          eUrl = entry.trim();
        } else if (entry && typeof entry === 'object') {
          eUrl = String(entry.url || '').trim();
          eName = String(entry.filename || '').trim();
        }
        if (eUrl && validator(eUrl) && !seen[eUrl]) {
          seen[eUrl] = true;
          out.push({ filename: eName, url: eUrl });
        }
      }
    }
    if (out.length === 0 && fallbackSingle) {
      var lines = String(fallbackSingle).split(/[\\r\\n]+/);
      for (var li = 0; li < lines.length; li++) {
        var lUrl = String(lines[li] || '').trim();
        if (lUrl && validator(lUrl) && !seen[lUrl]) {
          seen[lUrl] = true;
          out.push({ filename: '', url: lUrl });
        }
      }
    }
    return out;
  };

  var rawFileUrl = String(params.file_modul_url || '').trim();
  var safeFileUrl = (/^https?:\\/\\//i.test(rawFileUrl) && !isDriveFolderUrlGas_(rawFileUrl) && (isDirectDriveFileGas_(rawFileUrl) || isDirectServerFileGas_(rawFileUrl))) ? rawFileUrl : '';
  var driveFileLinks = parseFileLinksArray_(params.drive_modul_files, params.drive_modul_url, isDirectDriveFileGas_);
  var hostingerFileLinks = parseFileLinksArray_(params.hostinger_modul_files, params.hostinger_modul_url, isDirectServerFileGas_);
  var safeDriveUrl = driveFileLinks.length > 0 ? driveFileLinks[0].url : '';
  var safeHostingerUrl = hostingerFileLinks.length > 0 ? hostingerFileLinks[0].url : '';
  var allStoredUrlList = [];
  var seenStoredUrl = {};
  var pushStoredUrl_ = function(u) {
    var lines = String(u || '').split(/[\\r\\n]+/);
    for (var li = 0; li < lines.length; li++) {
      var trimmed = String(lines[li] || '').trim();
      if (!trimmed || seenStoredUrl[trimmed]) continue;
      if (!/^https?:\\/\\//i.test(trimmed) || isDriveFolderUrlGas_(trimmed)) continue;
      if (isDirectDriveFileGas_(trimmed) || isDirectServerFileGas_(trimmed)) {
        seenStoredUrl[trimmed] = true;
        allStoredUrlList.push(trimmed);
      }
    }
  };
  for (var di = 0; di < driveFileLinks.length; di++) pushStoredUrl_(driveFileLinks[di].url);
  for (var hi = 0; hi < hostingerFileLinks.length; hi++) pushStoredUrl_(hostingerFileLinks[hi].url);
  pushStoredUrl_(rawFileUrl);
  var primaryStoredUrl = allStoredUrlList.join('\\n');

  sheet.getRange(rowIdx, 12).setValue('Dikonfirmasi');
  sheet.getRange(rowIdx, 18).setValue(nowStr);
  sheet.getRange(rowIdx, 19).setValue(String(params.dikonfirmasi_oleh || 'Admin'));
  sheet.getRange(rowIdx, 20).setValue(adminNote);
  sheet.getRange(rowIdx, 21).setValue(licenseKey);
  if (primaryStoredUrl) {
    sheet.getRange(rowIdx, 25).setValue(primaryStoredUrl);
  }
  SpreadsheetApp.flush();

  var existingRowFileUrl = String(rowData[24] || '').trim();
  var safeExistingRowUrl = (/^https?:\\/\\//i.test(existingRowFileUrl) && !isDriveFolderUrlGas_(existingRowFileUrl) && (isDirectDriveFileGas_(existingRowFileUrl) || isDirectServerFileGas_(existingRowFileUrl))) ? existingRowFileUrl : '';
  var finalFileUrl = primaryStoredUrl || safeExistingRowUrl;
  var hasFileLink = /^https?:\\/\\//i.test(finalFileUrl);
  var deliveryMode = String(params.delivery_mode || '').trim().toLowerCase();
  var rawModes = params.delivery_modes;
  var selectedModes = [];
  if (Array.isArray(rawModes)) {
    for (var mi = 0; mi < rawModes.length; mi++) {
      var mItem = String(rawModes[mi] || '').trim().toLowerCase();
      if (mItem && selectedModes.indexOf(mItem) === -1) selectedModes.push(mItem);
    }
  } else if (typeof rawModes === 'string' && rawModes.trim()) {
    var splitModes = rawModes.split(',');
    for (var sm = 0; sm < splitModes.length; sm++) {
      var smItem = String(splitModes[sm] || '').trim().toLowerCase();
      if (smItem && selectedModes.indexOf(smItem) === -1) selectedModes.push(smItem);
    }
  }
  if (selectedModes.length === 0) {
    if (deliveryMode === 'drive' || deliveryMode === 'hostinger' || deliveryMode === 'attach') {
      selectedModes.push(deliveryMode);
    } else if (String(params.skip_excel_attachment || '').toLowerCase() === 'true' && hasFileLink) {
      selectedModes.push(/drive\\.google\\.com/i.test(finalFileUrl) ? 'drive' : 'hostinger');
    } else {
      selectedModes.push('attach');
    }
  }

  var wantsAttach = selectedModes.indexOf('attach') !== -1 &&
    String(params.skip_excel_attachment || '').toLowerCase() !== 'true';
  var wantsDrive = selectedModes.indexOf('drive') !== -1;
  var wantsHostinger = selectedModes.indexOf('hostinger') !== -1;

  var effectiveDriveUrl = safeDriveUrl || (wantsDrive && isDirectDriveFileGas_(finalFileUrl) ? finalFileUrl : '');
  var effectiveHostingerUrl = safeHostingerUrl || (wantsHostinger && isDirectServerFileGas_(finalFileUrl) ? finalFileUrl : '');
  if (driveFileLinks.length === 0 && effectiveDriveUrl) {
    driveFileLinks.push({ filename: '', url: effectiveDriveUrl });
  }
  if (hostingerFileLinks.length === 0 && effectiveHostingerUrl) {
    hostingerFileLinks.push({ filename: '', url: effectiveHostingerUrl });
  }
  var hasDriveLink = driveFileLinks.length > 0;
  var hasHostingerLink = hostingerFileLinks.length > 0;
  var hasSafeFallbackLink = isDirectDriveFileGas_(finalFileUrl) || isDirectServerFileGas_(finalFileUrl);

  var excelAttachments = wantsAttach ? parseExcelAttachments_(params.excel_attachments) : [];
  if (wantsAttach && excelAttachments.length === 0) {
    var clientLabel = instansi ? (buyerName + ' (' + instansi + ')') : buyerName;
    excelAttachments.push(
      buildFallbackExcelBlobGas_(licenseKey, clientLabel, expiredDate, kodeModul, namaModul)
    );
  }

  var fileCards = [];
  if (wantsAttach && excelAttachments.length > 0) {
    fileCards.push(
      '<div style="background:#f0fdf4;border:1px solid #86efac;border-radius:10px;padding:14px 16px;margin:10px 0;">' +
        '<p style="margin:0;font-size:13px;font-weight:bold;color:#065f46;">File Excel VBA (.xlsm) Terlampir Langsung (' + excelAttachments.length + ' file)</p>' +
        '<p style="margin:4px 0 0;font-size:12px;color:#064e3b;">Silakan unduh lampiran file Excel (.xlsm) pada email ini, klik Enable Content saat membuka di Excel, lalu masukkan kode lisensi di bawah.</p>' +
      '</div>'
    );
  }
  if (hasDriveLink) {
    var driveButtonsHtml = [];
    for (var di = 0; di < driveFileLinks.length; di++) {
      var dItem = driveFileLinks[di];
      var dLabel = dItem.filename
        ? 'Download: ' + dItem.filename
        : (driveFileLinks.length > 1 ? 'Download File #' + (di + 1) + ' (Google Drive)' : 'Download File Modul (Google Drive)');
      driveButtonsHtml.push(
        '<div style="margin:6px 0;"><a href="' + escapeHtml_(dItem.url) + '" style="display:inline-block;background:#064e3b;color:#ffffff;text-decoration:none;font-weight:bold;padding:10px 18px;border-radius:8px;font-size:12px;word-break:break-all;">' + escapeHtml_(dLabel) + '</a></div>'
      );
    }
    fileCards.push(
      '<div style="background:#f0fdf4;border:1px solid #86efac;border-radius:10px;padding:16px;text-align:center;margin:10px 0;">' +
        '<p style="margin:0 0 6px;font-size:13px;font-weight:bold;color:#065f46;">Download Langsung File Modul — Google Drive (' + driveFileLinks.length + ' file)</p>' +
        '<p style="margin:0 0 10px;font-size:12px;color:#064e3b;">Tautan mengarah langsung ke file modul yang Anda beli (aman dari filter email).</p>' +
        driveButtonsHtml.join('') +
      '</div>'
    );
  }
  if (hasHostingerLink) {
    var hostButtonsHtml = [];
    for (var hi = 0; hi < hostingerFileLinks.length; hi++) {
      var hItem = hostingerFileLinks[hi];
      var hLabel = hItem.filename
        ? 'Download: ' + hItem.filename
        : (hostingerFileLinks.length > 1 ? 'Download File #' + (hi + 1) + ' (Server Resmi)' : 'Download File Modul (Server Resmi)');
      hostButtonsHtml.push(
        '<div style="margin:6px 0;"><a href="' + escapeHtml_(hItem.url) + '" style="display:inline-block;background:#065f46;color:#ffffff;text-decoration:none;font-weight:bold;padding:10px 18px;border-radius:8px;font-size:12px;word-break:break-all;">' + escapeHtml_(hLabel) + '</a></div>'
      );
    }
    fileCards.push(
      '<div style="background:#f0fdf4;border:1px solid #86efac;border-radius:10px;padding:16px;text-align:center;margin:10px 0;">' +
        '<p style="margin:0 0 6px;font-size:13px;font-weight:bold;color:#065f46;">Download Langsung File Modul — Server Resmi (' + hostingerFileLinks.length + ' file)</p>' +
        '<p style="margin:0 0 10px;font-size:12px;color:#064e3b;">Unduhan langsung file yang Anda beli dari server resmi AHA MATH LAB.</p>' +
        hostButtonsHtml.join('') +
      '</div>'
    );
  }
  if (fileCards.length === 0 && hasSafeFallbackLink) {
    fileCards.push(
      '<div style="background:#f0fdf4;border:1px solid #86efac;border-radius:10px;padding:16px;text-align:center;margin:10px 0;">' +
        '<p style="margin:0 0 8px;font-size:13px;font-weight:bold;color:#065f46;">Tautan Download File Modul</p>' +
        '<a href="' + escapeHtml_(finalFileUrl) + '" style="display:inline-block;background:#064e3b;color:#ffffff;text-decoration:none;font-weight:bold;padding:10px 20px;border-radius:8px;font-size:13px;">Download File Modul</a>' +
      '</div>'
    );
  }
  var fileSectionHtml = fileCards.join('');

  var summaryParts = [];
  if (wantsAttach && excelAttachments.length > 0) summaryParts.push(excelAttachments.length + ' file .xlsm terlampir');
  if (hasDriveLink) summaryParts.push(driveFileLinks.length + ' link file Google Drive');
  if (hasHostingerLink) summaryParts.push(hostingerFileLinks.length + ' link file Server Resmi');
  if (summaryParts.length === 0 && hasSafeFallbackLink) summaryParts.push('Link file download');
  var deliverySummaryLabel = summaryParts.join(' + ') || 'Konfirmasi Lisensi';

  var hasAnyFileLinkCard = hasDriveLink || hasHostingerLink || hasSafeFallbackLink;
  var ctaFinalLabel = hasAnyFileLinkCard ? '' : 'Buka Panduan Aktivasi';
  var ctaFinalUrl = hasAnyFileLinkCard ? '' : 'https://aha-mathlab.com/panduan';

  var plainLinks = [];
  for (var pdi = 0; pdi < driveFileLinks.length; pdi++) {
    plainLinks.push('Google Drive' + (driveFileLinks[pdi].filename ? ' (' + driveFileLinks[pdi].filename + ')' : '') + ': ' + driveFileLinks[pdi].url);
  }
  for (var phi = 0; phi < hostingerFileLinks.length; phi++) {
    plainLinks.push('Server Resmi' + (hostingerFileLinks[phi].filename ? ' (' + hostingerFileLinks[phi].filename + ')' : '') + ': ' + hostingerFileLinks[phi].url);
  }
  if (!hasDriveLink && !hasHostingerLink && hasSafeFallbackLink) plainLinks.push('Download: ' + finalFileUrl);

  var keyHtml = buildBrandedEmailHtml_({
    badge: orderType === 'new' ? 'Lisensi Aktif' : 'Pembaruan Lisensi',
    subtitle: orderType === 'new' ? 'Kode Lisensi & File Excel VBA (.xlsm) Siap Digunakan' : 'Pembaruan Masa Aktif & Kuota Perangkat Berhasil',
    greeting: 'Halo <strong>' + escapeHtml_(buyerName) + '</strong>,',
    introHtml: '<p style="margin:0;">Pesanan <strong>' + escapeHtml_(oid) + '</strong> telah resmi dikonfirmasi. Berikut adalah kode lisensi aktif beserta rincian lengkap pembelian Anda:</p>',
    highlightHtml:
      '<div style="background:#ecfdf5;border:2px solid #059669;border-radius:12px;padding:18px;text-align:center;margin:18px 0;">' +
        '<p style="margin:0 0 6px;font-size:11px;color:#065f46;font-weight:700;text-transform:uppercase;letter-spacing:0.8px;">Kode Lisensi Resmi Anda</p>' +
        '<p style="margin:0;font-size:23px;font-family:Consolas,Menlo,monospace;font-weight:800;letter-spacing:2px;color:#064e3b;">' + escapeHtml_(licenseKey) + '</p>' +
        '<p style="margin:8px 0 0;font-size:12px;color:#047857;">Kuota: <strong>' + updatedMaxSlots + ' perangkat aktif</strong> · Berlaku s/d: <strong>' + escapeHtml_(expiredDate ? formatDateIndoGas_(ss, expiredDate) : 'Selamanya') + '</strong></p>' +
      '</div>',
    rows: [
      ['Order ID', oid, 'mono'],
      ['Nama Pemesan', buyerName + (instansi ? ' (' + instansi + ')' : '')],
      ['Modul Aktif', namaModul],
      ['Kode Lisensi', licenseKey, 'mono'],
      ['Kuota Perangkat', updatedMaxSlots + ' Perangkat Aktif'],
      ['Masa Berlaku', expiredDate ? formatDateIndoGas_(ss, expiredDate) : 'Selamanya'],
      ['Pengiriman File', deliverySummaryLabel]
    ],
    calloutHtml: fileSectionHtml,
    noteHtml: adminNote ? '<p style="margin:12px 0 0;font-size:13px;color:#334155;"><strong>Catatan Admin:</strong> ' + escapeHtml_(adminNote) + '</p>' : '',
    ctaLabel: ctaFinalLabel,
    ctaUrl: ctaFinalUrl
  });

  var buyerEmailRes = sendEmailSafe_(
    buyerEmail,
    '[AHA MATH LAB] Kode Lisensi & File Excel VBA (.xlsm) Anda - ' + oid,
    keyHtml,
    'Pesanan ' + oid + ' selesai diproses. Kode lisensi (maks. ' + updatedMaxSlots + ' perangkat) untuk ' + namaModul + ': ' + licenseKey + ' (Berlaku s/d: ' + (expiredDate ? formatDateIndoGas_(ss, expiredDate) : 'Selamanya') + ').' + (plainLinks.length > 0 ? ' ' + plainLinks.join(' | ') : ''),
    excelAttachments
  );

  var attachmentNames = [];
  for (var ai = 0; ai < excelAttachments.length; ai++) {
    try {
      attachmentNames.push(excelAttachments[ai].getName());
    } catch (nameErr) {
      attachmentNames.push('AHA_MATH_LAB_' + (ai + 1) + '.xlsm');
    }
  }

  return {
    success: true,
    version: SCRIPT_VERSION,
    license_key: licenseKey,
    expired_date: expiredDate,
    max_slots: updatedMaxSlots,
    email_sent: buyerEmailRes.ok,
    email_error: buyerEmailRes.error || '',
    attachments_sent: excelAttachments.length,
    attachments_names: attachmentNames,
    message: buyerEmailRes.ok
      ? 'Lisensi dikonfirmasi (' + licenseKey + '), kuota ' + updatedMaxSlots + ' perangkat, & email dikirim ke pembeli.'
      : 'Lisensi aktif, tetapi email gagal dikirim: ' + (buyerEmailRes.error || 'Periksa izin MailApp di Apps Script.')
  };
  } finally {
    if (hasLock) {
      try { lock.releaseLock(); } catch (relErr) {}
    }
  }
}

function handleLookupLicense_(params) {
  var key = String(params.license_key || params.key || '').trim().toUpperCase();
  if (!key) return { success: false, message: 'Masukkan kode lisensi.' };
  var ss = getTargetSpreadsheet_();
  var sheet = ensureSheetWithHeaders_(ss, SHEET_NAMES.LISENSI, HEADERS.LISENSI);
  var rowIdx = findLicenseRow_(sheet, key);
  if (rowIdx === -1) return { success: false, found: false, message: 'Kode lisensi tidak ditemukan.' };
  var row = sheet.getRange(rowIdx, 1, 1, 16).getValues()[0];
  var extraSlots = parseExtraSlotsJson_(row[12]);
  var used = (String(row[4] || '').trim() ? 1 : 0) + (String(row[6] || '').trim() ? 1 : 0) + extraSlots.length;
  var maxSlots = Math.max(2, Number(row[11] || 2) || 2);
  return {
    success: true,
    found: true,
    license_key: String(row[0] || '').trim(),
    nama_klien: String(row[1] || '').trim(),
    status: String(row[2] || 'Aktif').trim(),
    expired_date: normalizeDateString_(ss, row[3]),
    used_slots: used,
    max_slots: maxSlots,
    allowed_labs: parseAllowedLabsList_(row[9]),
    kode_modul: String(row[10] || '').trim()
  };
}

function isSafeBuyerDownloadUrlGas_(url) {
  var s = String(url || '').trim();
  if (!/^https?:\\/\\//i.test(s)) return false;
  if (/drive\\.google\\.com\\/drive\\/(?:u\\/\\d+\\/)?folders\\//i.test(s)) return false;
  if (
    /drive\\.google\\.com\\/file\\/d\\/[A-Za-z0-9_-]{10,}/i.test(s) ||
    /drive\\.google\\.com\\/uc\\?.*id=[A-Za-z0-9_-]{10,}/i.test(s) ||
    /drive\\.google\\.com\\/open\\?.*id=[A-Za-z0-9_-]{10,}/i.test(s)
  ) {
    return true;
  }
  var pathPart = s.split(/[?#]/)[0];
  if (pathPart && pathPart.charAt(pathPart.length - 1) !== '/' && /\\.(xlsm|xlsx|zip)$/i.test(pathPart)) {
    return true;
  }
  return /[?&](file|download|filename)=[^&#]*\\.(xlsm|xlsx|zip)(?:&|$)/i.test(s);
}

function extractFilenameFromUrlGas_(url, fallbackLabel) {
  var s = String(url || '').trim();
  if (/drive\\.google\\.com/i.test(s)) {
    return fallbackLabel || 'File Modul (Google Drive)';
  }
  try {
    var pathOnly = s.split(/[?#]/)[0];
    var parts = pathOnly.split('/');
    var last = decodeURIComponent(parts[parts.length - 1] || '');
    if (last && /\\.(xlsm|xlsx|zip)$/i.test(last)) return last;
  } catch (e) {}
  return fallbackLabel || 'File Modul (.xlsm)';
}

function maskEmailForLogGas_(email) {
  var clean = String(email || '').trim().toLowerCase();
  var parts = clean.split('@');
  if (parts.length !== 2) return clean ? '***' : '-';
  var local = parts[0];
  var domain = parts[1];
  var vis = local.length <= 2 ? local.charAt(0) : local.substring(0, 2);
  return vis + '***@' + domain;
}

function getRedownloadRateKeyGas_(key, email) {
  var seed = (String(key || '').trim().toUpperCase() + '|' + String(email || '').trim().toLowerCase());
  var raw = Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, seed, Utilities.Charset.UTF_8);
  var hex = '';
  for (var i = 0; i < 12 && i < raw.length; i++) {
    var b = (raw[i] + 256) % 256;
    hex += (b < 16 ? '0' : '') + b.toString(16);
  }
  return 'aha_rl_portal_' + hex;
}

function formatNowLogTimeGas_() {
  try {
    return Utilities.formatDate(new Date(), Session.getScriptTimeZone() || 'Asia/Jakarta', 'yyyy-MM-dd HH:mm:ss');
  } catch (e) {
    return new Date().toISOString();
  }
}

function handleGetRedownloadLogs_(params) {
  var ss = getTargetSpreadsheet_(params && params.spreadsheet_url ? params.spreadsheet_url : '');
  var logSheet = ensureSheetWithHeaders_(ss, SHEET_NAMES.LOG, HEADERS.LOG);
  var limit = Math.max(1, Math.min(200, Number(params && params.limit) || 50));
  var logs = [];
  if (logSheet.getLastRow() >= 2) {
    var rows = logSheet.getRange(2, 1, logSheet.getLastRow() - 1, 5).getValues();
    for (var i = rows.length - 1; i >= 0 && logs.length < limit; i--) {
      var r = rows[i];
      if (String(r[2] || '').trim().toUpperCase() !== 'PORTAL-UNDUH') continue;
      logs.push({
        waktu: r[0] ? String(r[0]) : '',
        license_key: String(r[1] || '').trim(),
        device_id: String(r[2] || '').trim(),
        masked_email: String(r[3] || '').trim(),
        hasil: String(r[4] || '').trim()
      });
    }
  }
  return {
    success: true,
    logs: logs
  };
}

function handleBuyerRedownload_(params) {
  var key = String(params.license_key || params.key || '').trim().toUpperCase();
  var email = String(params.email || '').trim().toLowerCase();
  if (!key || !email) {
    return {
      success: false,
      message: 'Kode Lisensi dan Email pembeli wajib diisi keduanya.'
    };
  }
  if (email.indexOf('@') === -1 || email.indexOf('.') === -1) {
    return {
      success: false,
      message: 'Format email pembeli tidak valid.'
    };
  }

  var ss = getTargetSpreadsheet_();
  var settingsSheet = ensureSheetWithHeaders_(ss, SHEET_NAMES.PENGATURAN, HEADERS.PENGATURAN);
  var logSheet = ensureSheetWithHeaders_(ss, SHEET_NAMES.LOG, HEADERS.LOG);
  var lisensiSheet = ensureSheetWithHeaders_(ss, SHEET_NAMES.LISENSI, HEADERS.LISENSI);
  var orderSheet = ensureSheetWithHeaders_(ss, SHEET_NAMES.PEMBELIAN, HEADERS.PEMBELIAN);

  var rateLimitEnabled = String(params.rate_limit_enabled !== undefined ? params.rate_limit_enabled : (getSettingValue_(settingsSheet, 'portal_rate_limit_enabled') || 'true')).toLowerCase() !== 'false';
  var maxFailed = Math.max(2, Math.min(20, Number(params.max_failed_attempts || getSettingValue_(settingsSheet, 'portal_max_failed_attempts') || 5) || 5));
  var lockoutMinutes = Math.max(1, Math.min(120, Number(params.lockout_minutes || getSettingValue_(settingsSheet, 'portal_lockout_minutes') || 15) || 15));
  var logRedownloads = String(params.log_redownloads !== undefined ? params.log_redownloads : (getSettingValue_(settingsSheet, 'portal_redownload_logging') || 'true')).toLowerCase() !== 'false';

  var maskedEmail = maskEmailForLogGas_(email);
  var nowTimeStr = formatNowLogTimeGas_();
  var cache = CacheService.getScriptCache();
  var rlKey = getRedownloadRateKeyGas_(key, email);
  var rlLockKey = rlKey + '_lock';

  if (rateLimitEnabled) {
    var lockedUntilMs = Number(cache.get(rlLockKey) || 0);
    if (lockedUntilMs && lockedUntilMs > Date.now()) {
      var remainSec = Math.max(1, Math.ceil((lockedUntilMs - Date.now()) / 1000));
      var remainMin = Math.max(1, Math.ceil(remainSec / 60));
      if (logRedownloads) {
        appendLog_(logSheet, nowTimeStr, key, 'PORTAL-UNDUH', maskedEmail, 'DIBATASI: Terlalu banyak percobaan gagal (tunggu ' + remainMin + ' menit)');
      }
      return {
        success: false,
        found: false,
        rate_limited: true,
        retry_after_seconds: remainSec,
        message: 'Terlalu banyak percobaan verifikasi gagal. Silakan tunggu sekitar ' + remainMin + ' menit sebelum mencoba lagi.'
      };
    }
  }

  var matchedLic = null;
  var licEmail = '';
  var licRowIdx = findLicenseRow_(lisensiSheet, key);
  if (licRowIdx !== -1) {
    var lr = lisensiSheet.getRange(licRowIdx, 1, 1, 16).getValues()[0];
    var extraSlots = parseExtraSlotsJson_(lr[12]);
    var used = (String(lr[4] || '').trim() ? 1 : 0) + (String(lr[6] || '').trim() ? 1 : 0) + extraSlots.length;
    var maxSlots = Math.max(2, Number(lr[11] || 2) || 2);
    licEmail = String(lr[13] || '').trim().toLowerCase();
    matchedLic = {
      license_key: String(lr[0] || '').trim().toUpperCase(),
      nama_klien: String(lr[1] || '').trim(),
      status: String(lr[2] || 'Aktif').trim(),
      expired_date: normalizeDateString_(ss, lr[3]),
      allowed_labs: parseAllowedLabsList_(lr[9]),
      kode_modul: String(lr[10] || '').trim(),
      used_slots: used,
      max_slots: maxSlots
    };
  }

  var emailMatched = Boolean(licEmail && licEmail === email);
  var collectedUrls = [];
  var seenUrls = {};
  var matchedOrderId = '';
  var matchedModuleName = '';

  var pushDownloadUrl_ = function(rawUrl, fallbackName) {
    var lines = String(rawUrl || '').split(/[\\r\\n]+/);
    for (var li = 0; li < lines.length; li++) {
      var u = String(lines[li] || '').trim();
      if (!u || seenUrls[u] || !isSafeBuyerDownloadUrlGas_(u)) continue;
      seenUrls[u] = true;
      var isDrive = /drive\\.google\\.com/i.test(u);
      collectedUrls.push({
        url: u,
        source: isDrive ? 'Google Drive' : 'Server Resmi',
        filename: extractFilenameFromUrlGas_(u, fallbackName || '')
      });
    }
  };

  if (orderSheet.getLastRow() >= 2) {
    var oRows = orderSheet.getRange(2, 1, orderSheet.getLastRow() - 1, 30).getValues();
    for (var i = oRows.length - 1; i >= 0; i--) {
      var or = oRows[i];
      var oKey = String(or[20] || '').trim().toUpperCase();
      var oTarget = String(or[26] || '').trim().toUpperCase();
      var oEmail = String(or[2] || '').trim().toLowerCase();
      var oStatus = String(or[11] || '').trim();
      if (oKey !== key && oTarget !== key) continue;
      if (oEmail === email && oStatus === 'Dikonfirmasi') {
        emailMatched = true;
        if (!matchedOrderId) matchedOrderId = String(or[0] || '').trim();
        if (!matchedModuleName) matchedModuleName = String(or[22] || or[6] || '').trim();
        pushDownloadUrl_(or[24], matchedModuleName ? (matchedModuleName + ' (.xlsm)') : '');
      } else if (licEmail && licEmail === email && oStatus === 'Dikonfirmasi' && String(or[24] || '').trim()) {
        if (!matchedModuleName) matchedModuleName = String(or[22] || or[6] || '').trim();
        pushDownloadUrl_(or[24], matchedModuleName ? (matchedModuleName + ' (.xlsm)') : '');
      }
    }
  }

  if (!matchedLic || !emailMatched) {
    var failedCount = 1;
    var isNowLocked = false;
    var retrySec = lockoutMinutes * 60;
    if (rateLimitEnabled) {
      failedCount = (Number(cache.get(rlKey) || 0) || 0) + 1;
      cache.put(rlKey, String(failedCount), retrySec);
      if (failedCount >= maxFailed) {
        isNowLocked = true;
        cache.put(rlLockKey, String(Date.now() + retrySec * 1000), retrySec);
        cache.remove(rlKey);
      }
    }
    var remaining = rateLimitEnabled ? Math.max(0, maxFailed - failedCount) : undefined;
    if (logRedownloads) {
      appendLog_(
        logSheet,
        nowTimeStr,
        key,
        'PORTAL-UNDUH',
        maskedEmail,
        isNowLocked
          ? ('DIBATASI: ' + failedCount + 'x gagal, terkunci ' + lockoutMinutes + ' menit')
          : ('GAGAL: Verifikasi portal tidak cocok (percobaan ke-' + failedCount + ')')
      );
    }
    return {
      success: false,
      found: false,
      rate_limited: isNowLocked,
      retry_after_seconds: isNowLocked ? retrySec : undefined,
      failed_attempts: failedCount,
      remaining_attempts: remaining,
      message: isNowLocked
        ? ('Terlalu banyak percobaan verifikasi gagal (' + maxFailed + 'x). Akses dikunci sementara selama ' + lockoutMinutes + ' menit.')
        : ('Kombinasi Kode Lisensi dan Email pembeli tidak cocok atau belum terkonfirmasi.' + (rateLimitEnabled ? ' Sisa percobaan: ' + remaining + 'x.' : ''))
    };
  }

  // Bersihkan counter gagal setelah berhasil
  cache.remove(rlKey);
  cache.remove(rlLockKey);

  // Gabungkan tautan file modul resmi dari tab Prefix_Lisensi (baik Google Drive maupun Server Resmi)
  if (matchedLic.kode_modul) {
    try {
      var prefixSheet = ensureSheetWithHeaders_(ss, SHEET_NAMES.PREFIX, HEADERS.PREFIX);
      if (prefixSheet.getLastRow() >= 2) {
        var pRows = prefixSheet.getRange(2, 1, prefixSheet.getLastRow() - 1, 5).getValues();
        var licModUp = String(matchedLic.kode_modul || '').trim().toUpperCase();
        for (var pi = 0; pi < pRows.length; pi++) {
          var pCode = String(pRows[pi][0] || '').trim().toUpperCase();
          var pLink = String(pRows[pi][4] || '').trim();
          if (pCode && (pCode === licModUp || licModUp.indexOf(pCode) === 0) && pLink) {
            pushDownloadUrl_(pLink, matchedLic.kode_modul + ' (.xlsm)');
          }
        }
      }
    } catch (e) {}
  }

  var licStatusLow = String(matchedLic.status || '').trim().toLowerCase();
  var isBlockedLic = (licStatusLow === 'diblokir' || licStatusLow === 'nonaktif' || licStatusLow === 'blokir');
  if (logRedownloads) {
    appendLog_(
      logSheet,
      nowTimeStr,
      matchedLic.license_key,
      'PORTAL-UNDUH',
      maskedEmail,
      isBlockedLic
        ? ('DITOLAK: Status lisensi ' + matchedLic.status)
        : ('UNDUH ULANG BERHASIL' + (matchedModuleName ? ' (' + matchedModuleName + ')' : ''))
    );
  }

  return {
    success: true,
    found: true,
    license: matchedLic,
    order_id: matchedOrderId,
    module_name: matchedModuleName,
    downloads: collectedUrls,
    message: collectedUrls.length > 0
      ? 'Verifikasi berhasil. Silakan pilih tautan unduhan file modul Anda di bawah ini.'
      : 'Lisensi terverifikasi, namun tautan file modul belum terlampir pada riwayat pesanan. Hubungi admin@aha-mathlab.com dengan menyertakan kode lisensi Anda.'
  };
}

function getOrCreateBackupFolder_() {
  var folderName = 'AHA_MATH_LAB_Backups';
  var it = DriveApp.getFoldersByName(folderName);
  if (it.hasNext()) return it.next();
  return DriveApp.createFolder(folderName);
}

function handleSystemHealth_(params) {
  var ss = getTargetSpreadsheet_(params && params.spreadsheet_url ? params.spreadsheet_url : '');
  var settingsSheet = ensureSheetWithHeaders_(ss, SHEET_NAMES.PENGATURAN, HEADERS.PENGATURAN);
  var cfg = getSettingMap_(settingsSheet);

  var tabDefs = [
    { key: 'LISENSI', name: SHEET_NAMES.LISENSI, expectedCols: HEADERS.LISENSI.length },
    { key: 'PEMBELIAN', name: SHEET_NAMES.PEMBELIAN, expectedCols: HEADERS.PEMBELIAN.length },
    { key: 'LOG', name: SHEET_NAMES.LOG, expectedCols: HEADERS.LOG.length },
    { key: 'HISTORI', name: SHEET_NAMES.HISTORI, expectedCols: HEADERS.HISTORI.length },
    { key: 'ADMIN', name: SHEET_NAMES.ADMIN, expectedCols: HEADERS.ADMIN.length },
    { key: 'PENGATURAN', name: SHEET_NAMES.PENGATURAN, expectedCols: HEADERS.PENGATURAN.length },
    { key: 'REFERENSI', name: SHEET_NAMES.REFERENSI, expectedCols: HEADERS.REFERENSI.length },
    { key: 'PREFIX', name: SHEET_NAMES.PREFIX, expectedCols: HEADERS.PREFIX.length },
    { key: 'METODE_BAYAR', name: SHEET_NAMES.METODE_BAYAR, expectedCols: HEADERS.METODE_BAYAR.length },
    { key: 'CHAT', name: SHEET_NAMES.CHAT, expectedCols: HEADERS.CHAT.length }
  ];

  var tabs = [];
  var allTabsOk = true;
  for (var i = 0; i < tabDefs.length; i++) {
    var def = tabDefs[i];
    var sh = ss.getSheetByName(def.name);
    if (!sh) {
      allTabsOk = false;
      tabs.push({ name: def.name, exists: false, rows: 0, cols: 0, expectedCols: def.expectedCols, ok: false });
    } else {
      var rows = Math.max(0, sh.getLastRow() - 1);
      var cols = sh.getLastColumn();
      var ok = cols >= def.expectedCols;
      if (!ok) allTabsOk = false;
      tabs.push({ name: def.name, exists: true, rows: rows, cols: cols, expectedCols: def.expectedCols, ok: ok });
    }
  }

  var mailStatus = checkMailAppAuthorization_();
  var driveOk = false;
  var driveError = '';
  try {
    DriveApp.getFileById(ss.getId()).getName();
    driveOk = true;
  } catch (e) {
    driveError = e && e.message ? e.message : String(e);
  }

  return {
    success: true,
    checked_at: formatNow_(),
    script_version: SCRIPT_VERSION,
    app_version: APP_VERSION_STR,
    sheet_app_version: String(cfg.app_version || ''),
    sheet_script_version: String(cfg.script_version || ''),
    spreadsheet_name: ss.getName(),
    all_tabs_ok: allTabsOk,
    tabs: tabs,
    mail: mailStatus,
    drive_ok: driveOk,
    drive_error: driveError,
    last_backup_at: String(cfg.last_backup_at || ''),
    last_backup_name: String(cfg.last_backup_name || ''),
    last_backup_url: String(cfg.last_backup_url || ''),
    last_backup_by: String(cfg.last_backup_by || '')
  };
}

function handleBackupSpreadsheet_(params) {
  var requester = String(params.username || '').trim();
  if (!isAuthorizedAdminUser_(requester)) {
    return {
      success: false,
      message: 'Akses backup ditolak: akun admin tidak valid atau belum memiliki izin.'
    };
  }

  var lock = LockService.getScriptLock();
  try {
    lock.waitLock(15000);
  } catch (e) {
    return {
      success: false,
      message: 'Proses backup sedang berjalan. Tunggu beberapa detik lalu coba lagi.'
    };
  }

  try {
    var ss = getTargetSpreadsheet_(params && params.spreadsheet_url ? params.spreadsheet_url : '');
    var tz = ss.getSpreadsheetTimeZone() || 'Asia/Jakarta';
    var stamp = Utilities.formatDate(new Date(), tz, 'yyyyMMdd_HHmmss');
    var backupName = 'Backup_Database_AHA_MATH_LAB_' + APP_VERSION_STR + '_' + stamp;
    var folder = getOrCreateBackupFolder_();
    var copiedFile = DriveApp.getFileById(ss.getId()).makeCopy(backupName, folder);
    var backupUrl = copiedFile.getUrl();
    var nowStr = formatNow_();

    var settingsSheet = ensureSheetWithHeaders_(ss, SHEET_NAMES.PENGATURAN, HEADERS.PENGATURAN);
    upsertSetting_(settingsSheet, 'last_backup_at', nowStr);
    upsertSetting_(settingsSheet, 'last_backup_name', backupName);
    upsertSetting_(settingsSheet, 'last_backup_url', backupUrl);
    upsertSetting_(settingsSheet, 'last_backup_by', requester);
    SpreadsheetApp.flush();

    return {
      success: true,
      backup_name: backupName,
      backup_url: backupUrl,
      backup_at: nowStr,
      backup_by: requester,
      folder_name: folder.getName(),
      message: 'Backup Google Sheets berhasil dibuat di folder Google Drive "' + folder.getName() + '".'
    };
  } catch (err) {
    return {
      success: false,
      message: 'Gagal membuat backup Google Sheets: ' + (err && err.message ? err.message : String(err))
    };
  } finally {
    try { lock.releaseLock(); } catch (e) {}
  }
}

function getDefaultExpiryReminderConfig_() {
  return {
    enabled: true,
    daysBefore: 14,
    dailyHour: 8,
    autoEmailEnabled: true,
    autoWhatsappEnabled: false,
    waProviderMode: 'fonnte',
    waWebhookUrl: 'https://api.fonnte.com/send',
    waApiToken: '',
    waCustomAuthHeader: 'Authorization',
    emailSubject: '[AHA MATH LAB] Pengingat Perpanjangan Lisensi {kode} (Exp {expired})',
    emailTemplate:
      'Halo {nama}, masa aktif lisensi modul interaktif Anda ({kode} - {modul}) {status_masa}. Silakan lakukan perpanjangan mandiri melalui menu Perpanjang Masa Aktif di portal {portal_url} agar akses Excel VBA tetap aktif tanpa gangguan.',
    waTemplate:
      'Halo {nama}, kami dari *AHA MATH LAB* menginformasikan bahwa lisensi Anda ({kode} · {modul}) {status_masa}. Anda dapat memperpanjang masa aktif secara mandiri lewat menu *Perpanjang Masa Aktif* di portal {portal_url}. Terima kasih.',
    portalUrl: 'https://aha-mathlab.com'
  };
}

function readExpiryReminderConfig_(ss) {
  var def = getDefaultExpiryReminderConfig_();
  try {
    var settingsSheet = ensureSheetWithHeaders_(ss, SHEET_NAMES.PENGATURAN, HEADERS.PENGATURAN);
    var raw = readChunkedSetting_(settingsSheet, 'site_config_json');
    if (raw) {
      var parsed = JSON.parse(raw);
      if (parsed && parsed.expiryReminder && typeof parsed.expiryReminder === 'object') {
        var r = parsed.expiryReminder;
        return {
          enabled: typeof r.enabled === 'boolean' ? r.enabled : def.enabled,
          daysBefore: Math.max(1, Math.min(90, Number(r.daysBefore || def.daysBefore) || def.daysBefore)),
          dailyHour: Math.max(0, Math.min(23, Number(typeof r.dailyHour === 'number' ? r.dailyHour : def.dailyHour))),
          autoEmailEnabled: typeof r.autoEmailEnabled === 'boolean' ? r.autoEmailEnabled : def.autoEmailEnabled,
          autoWhatsappEnabled: typeof r.autoWhatsappEnabled === 'boolean' ? r.autoWhatsappEnabled : def.autoWhatsappEnabled,
          waProviderMode: String(r.waProviderMode || def.waProviderMode),
          waWebhookUrl: String(r.waWebhookUrl || def.waWebhookUrl).trim(),
          waApiToken: String(r.waApiToken || '').trim(),
          waCustomAuthHeader: String(r.waCustomAuthHeader || def.waCustomAuthHeader).trim(),
          emailSubject: String(r.emailSubject || def.emailSubject),
          emailTemplate: String(r.emailTemplate || def.emailTemplate),
          waTemplate: String(r.waTemplate || def.waTemplate),
          portalUrl: String(r.portalUrl || def.portalUrl).trim()
        };
      }
    }
  } catch (e) {}
  return def;
}

function formatReminderTemplate_(tpl, info) {
  var out = String(tpl || '');
  out = out.replace(/\\{nama\\}/gi, info.clientName || 'Pengguna');
  out = out.replace(/\\{kode\\}/gi, info.licKey || '');
  out = out.replace(/\\{modul\\}/gi, info.moduleName || 'Modul AHA MATH LAB');
  out = out.replace(/\\{expired\\}/gi, info.expDate || '-');
  out = out.replace(/\\{sisa_hari\\}/gi, info.sisaHari || '-');
  out = out.replace(/\\{status_masa\\}/gi, info.statusMasa || '-');
  out = out.replace(/\\{portal_url\\}/gi, info.portalUrl || 'https://aha-mathlab.com');
  return out;
}

function normalizeWhatsappPhone_(rawPhone) {
  var norm = normalizeWhatsappGas_(rawPhone);
  if (!norm) return '';
  var hasPlus = norm.charAt(0) === '+';
  var digits = norm.replace(/\\D/g, '');
  if (!digits || digits.length < 8) return '';
  if (digits.indexOf('0062') === 0) digits = digits.slice(2);
  if (digits.indexOf('620') === 0) digits = '62' + digits.slice(3);
  if (digits.indexOf('0') === 0) return '62' + digits.substring(1);
  if (digits.indexOf('62') === 0) return digits;
  if (hasPlus) return digits;
  if (digits.indexOf('8') === 0) return '62' + digits;
  return digits;
}

function sendWhatsAppViaWebhook_(remCfg, rawPhone, messageText, meta) {
  var phone = normalizeWhatsappPhone_(rawPhone);
  if (!phone) {
    return { ok: false, error: 'Nomor WhatsApp klien belum diisi / tidak valid.' };
  }
  var mode = String(remCfg.waProviderMode || 'fonnte');
  if (mode === 'manual_link') {
    return { ok: false, error: 'Mode WA disetel ke Link Manual wa.me (tanpa gateway otomatis).' };
  }
  var endpoint = String(remCfg.waWebhookUrl || '').trim();
  if (!endpoint && mode === 'fonnte') endpoint = 'https://api.fonnte.com/send';
  if (!endpoint) {
    return { ok: false, error: 'URL Webhook WhatsApp Gateway belum diisi.' };
  }
  var token = String(remCfg.waApiToken || '').trim();
  var authHeader = String(remCfg.waCustomAuthHeader || 'Authorization').trim() || 'Authorization';
  var headers = {};
  if (token) {
    headers[authHeader] = token;
  }
  var options = {
    method: 'post',
    muteHttpExceptions: true,
    headers: headers
  };
  if (mode === 'fonnte') {
    options.payload = {
      target: phone,
      message: messageText,
      countryCode: '62'
    };
  } else if (mode === 'wablas') {
    options.contentType = 'application/json';
    options.payload = JSON.stringify({
      phone: phone,
      message: messageText
    });
  } else {
    options.contentType = 'application/json';
    options.payload = JSON.stringify({
      phone: phone,
      target: phone,
      message: messageText,
      license_key: meta && meta.licKey ? meta.licKey : '',
      nama_klien: meta && meta.clientName ? meta.clientName : '',
      expired_date: meta && meta.expDate ? meta.expDate : ''
    });
  }
  try {
    var resp = UrlFetchApp.fetch(endpoint, options);
    var code = resp.getResponseCode();
    var bodyText = resp.getContentText() || '';
    if (code >= 200 && code < 300) {
      return { ok: true, phone: phone, response: bodyText.slice(0, 180) };
    }
    return { ok: false, error: 'WA Gateway HTTP ' + code + ': ' + bodyText.slice(0, 150) };
  } catch (err) {
    return { ok: false, error: 'Gagal menghubungi WA Gateway: ' + err.message };
  }
}

function buildRowReminderInfo_(ss, row, remCfg) {
  var licKey = String(row[0] || '').trim();
  var clientName = String(row[1] || '').trim() || 'Pengguna';
  var expDate = normalizeDateString_(ss, row[3]) || '-';
  var expDateDisplay = expDate !== '-' ? formatDateIndoGas_(ss, expDate) : '-';
  var moduleName = String(row[10] || '').trim() || 'Modul AHA MATH LAB';
  var today = new Date();
  today.setHours(0, 0, 0, 0);
  var statusMasa = 'berlaku hingga ' + expDateDisplay;
  var sisaHari = 'aktif';
  if (/^\\d{4}-\\d{2}-\\d{2}$/.test(expDate)) {
    var ep = expDate.split('-');
    var expDt = new Date(Number(ep[0]), Number(ep[1]) - 1, Number(ep[2]));
    var diff = Math.round((expDt.getTime() - today.getTime()) / 86400000);
    if (diff < 0) {
      statusMasa = 'sudah berakhir ' + Math.abs(diff) + ' hari lalu (' + expDateDisplay + ')';
      sisaHari = 'lewat ' + Math.abs(diff) + ' hari';
    } else {
      statusMasa = 'akan berakhir dalam ' + diff + ' hari (' + expDateDisplay + ')';
      sisaHari = diff + ' hari';
    }
  }
  return {
    licKey: licKey,
    clientName: clientName,
    expDate: expDateDisplay,
    moduleName: moduleName,
    sisaHari: sisaHari,
    statusMasa: statusMasa,
    portalUrl: remCfg.portalUrl || 'https://aha-mathlab.com'
  };
}

function sendReminderEmailForRow_(ss, lisensiSheet, rowIdx, customMessage, recipientOverride, remCfgOverride) {
  var remCfg = remCfgOverride || readExpiryReminderConfig_(ss);
  var row = lisensiSheet.getRange(rowIdx, 1, 1, 16).getValues()[0];
  var info = buildRowReminderInfo_(ss, row, remCfg);
  var toEmail = String(recipientOverride || row[13] || '').trim();
  if (!toEmail || toEmail.indexOf('@') === -1) {
    return { ok: false, error: 'Email klien belum diisi pada lisensi ' + info.licKey };
  }
  var bodyMessage = customMessage
    ? String(customMessage)
    : formatReminderTemplate_(remCfg.emailTemplate, info);
  var subject = formatReminderTemplate_(remCfg.emailSubject, info);
  var html = buildBrandedEmailHtml_({
    badge: 'Pengingat Masa Aktif',
    subtitle: 'Notifikasi Perpanjangan Lisensi ' + BRAND_NAME,
    introHtml: '<p style="margin:0;white-space:pre-line;">' + escapeHtml_(bodyMessage) + '</p>',
    rows: [
      ['Nama Klien', info.clientName || '-'],
      ['Modul', info.moduleName || 'Modul AHA MATH LAB'],
      ['Kode Lisensi', info.licKey, 'mono'],
      ['Berlaku s.d.', info.expDate || '-'],
      ['Status Masa Aktif', info.statusMasa || '-']
    ],
    ctaLabel: 'Perpanjang Lisensi Sekarang',
    ctaUrl: 'https://aha-mathlab.com/pesan?tab=status'
  });
  var res = sendEmailSafe_(
    toEmail,
    subject,
    html,
    bodyMessage
  );
  if (res.ok) {
    lisensiSheet.getRange(rowIdx, 16).setNumberFormat('@').setValue(formatTimestamp_(ss, new Date()));
  }
  return { ok: res.ok, email: toEmail, error: res.error || '' };
}

function handleSendLicenseReminder_(params) {
  var key = String(params.license_key || '').trim().toUpperCase();
  if (!key) return { success: false, message: 'Parameter license_key wajib diisi.' };
  var ss = getTargetSpreadsheet_();
  var lisensiSheet = ensureSheetWithHeaders_(ss, SHEET_NAMES.LISENSI, HEADERS.LISENSI);
  var rowIdx = findLicenseRow_(lisensiSheet, key);
  if (rowIdx === -1) return { success: false, message: 'Lisensi tidak ditemukan.' };
  var remCfg = readExpiryReminderConfig_(ss);
  var res = sendReminderEmailForRow_(ss, lisensiSheet, rowIdx, String(params.custom_message || ''), String(params.email_klien || ''), remCfg);
  return {
    success: res.ok,
    email_sent: res.ok,
    email_to: res.email || '',
    message: res.ok
      ? 'Email pengingat perpanjangan terkirim ke ' + res.email
      : (res.error || 'Gagal mengirim email pengingat.')
  };
}

function checkAndSendExpiryReminders_(params) {
  var ss = getTargetSpreadsheet_();
  var remCfg = readExpiryReminderConfig_(ss);
  var isManual = Boolean(params && params.manual);
  if (!isManual && !remCfg.enabled) {
    return { success: true, sent_count: 0, email_sent: 0, wa_sent: 0, skipped_count: 0, message: 'Pengingat otomatis sedang dinonaktifkan.' };
  }
  var daysAhead = Math.max(1, Number((params && params.days_ahead) || remCfg.daysBefore || 14) || 14);
  var channel = String((params && params.channel) || 'both').toLowerCase();
  var forceResend = Boolean(params && params.force_resend);
  var wantEmail = (channel === 'both' || channel === 'email') && remCfg.autoEmailEnabled !== false;
  var wantWa = (channel === 'both' || channel === 'whatsapp') && remCfg.autoWhatsappEnabled === true;

  var lisensiSheet = ensureSheetWithHeaders_(ss, SHEET_NAMES.LISENSI, HEADERS.LISENSI);
  var lastRow = lisensiSheet.getLastRow();
  if (lastRow < 2) {
    return { success: true, sent_count: 0, email_sent: 0, wa_sent: 0, skipped_count: 0, message: 'Belum ada data lisensi.' };
  }
  var rows = lisensiSheet.getRange(2, 1, lastRow - 1, 16).getValues();
  var today = new Date();
  today.setHours(0, 0, 0, 0);
  var todayIso = Utilities.formatDate(today, 'Asia/Jakarta', 'yyyy-MM-dd');
  var emailSent = 0;
  var waSent = 0;
  var skippedCount = 0;

  for (var i = 0; i < rows.length; i++) {
    var r = rows[i];
    if (String(r[2] || '').trim().toLowerCase() !== 'aktif') continue;
    var expStr = normalizeDateString_(ss, r[3]);
    if (!expStr || !/^\\d{4}-\\d{2}-\\d{2}$/.test(expStr)) continue;
    var ep = expStr.split('-');
    var expDt = new Date(Number(ep[0]), Number(ep[1]) - 1, Number(ep[2]));
    var diffDays = Math.round((expDt.getTime() - today.getTime()) / 86400000);
    if (diffDays <= daysAhead && diffDays >= -3) {
      var lastRem = String(r[15] || '').trim();
      if (!forceResend && lastRem && lastRem.substring(0, 10) === todayIso) {
        skippedCount++;
        continue;
      }
      var anyOk = false;
      if (wantEmail) {
        var resMail = sendReminderEmailForRow_(ss, lisensiSheet, i + 2, '', '', remCfg);
        if (resMail.ok) {
          emailSent++;
          anyOk = true;
        }
      }
      if (wantWa) {
        var info = buildRowReminderInfo_(ss, r, remCfg);
        var waMsg = formatReminderTemplate_(remCfg.waTemplate, info);
        var resWa = sendWhatsAppViaWebhook_(remCfg, r[14], waMsg, info);
        if (resWa.ok) {
          waSent++;
          anyOk = true;
        }
      }
      if (anyOk) {
        lisensiSheet.getRange(i + 2, 16).setNumberFormat('@').setValue(formatTimestamp_(ss, new Date()));
      } else {
        skippedCount++;
      }
    }
  }
  var totalSent = emailSent + waSent;
  return {
    success: true,
    sent_count: totalSent,
    email_sent: emailSent,
    wa_sent: waSent,
    skipped_count: skippedCount,
    message: 'Pengingat H-' + daysAhead + ': ' + emailSent + ' Email & ' + waSent + ' WhatsApp terkirim (' + skippedCount + ' dilewati).'
  };
}

function handleInstallExpiryTrigger_(params) {
  if (!isAuthorizedAdminUser_(params && params.actor_username)) {
    return { success: false, message: 'Hanya Admin yang dapat mengatur jadwal pengingat otomatis.' };
  }
  var ss = getTargetSpreadsheet_();
  var remCfg = readExpiryReminderConfig_(ss);
  var enabled = typeof (params && params.enabled) === 'boolean' ? params.enabled : remCfg.enabled;
  var hour = Math.max(0, Math.min(23, Number((params && params.daily_hour) !== undefined ? params.daily_hour : remCfg.dailyHour) || 8));
  try {
    var triggers = ScriptApp.getProjectTriggers();
    for (var i = 0; i < triggers.length; i++) {
      if (triggers[i].getHandlerFunction() === 'checkAndSendExpiryReminders_') {
        ScriptApp.deleteTrigger(triggers[i]);
      }
    }
    if (enabled) {
      ScriptApp.newTrigger('checkAndSendExpiryReminders_').timeBased().everyDays(1).atHour(hour).create();
    }
    return {
      success: true,
      message: enabled
        ? 'Trigger harian pengingat WhatsApp & Email aktif setiap hari pukul ' + (hour < 10 ? '0' + hour : hour) + ':00 WIB.'
        : 'Trigger harian pengingat otomatis berhasil dimatikan.'
    };
  } catch (err) {
    return {
      success: false,
      message: 'Jalankan fungsi installExpiryReminderTrigger() sekali di editor Google Apps Script untuk memberi izin jadwal otomatis (' + err.message + ').'
    };
  }
}

function installExpiryReminderTrigger() {
  var ss = getTargetSpreadsheet_();
  var remCfg = readExpiryReminderConfig_(ss);
  var hour = Math.max(0, Math.min(23, Number(remCfg.dailyHour || 8)));
  var triggers = ScriptApp.getProjectTriggers();
  for (var i = 0; i < triggers.length; i++) {
    if (triggers[i].getHandlerFunction() === 'checkAndSendExpiryReminders_') {
      ScriptApp.deleteTrigger(triggers[i]);
    }
  }
  if (remCfg.enabled !== false) {
    ScriptApp.newTrigger('checkAndSendExpiryReminders_').timeBased().everyDays(1).atHour(hour).create();
  }
}

function handleTestEmail_(params) {
  var target = String((params && (params.target_email || params.email || params.to)) || ADMIN_EMAIL).trim();
  return testEmailSetup(target);
}

/**
 * Jalankan fungsi ini SATU KALI di editor Apps Script (pilih authorizeDriveAccess lalu klik Run)
 * untuk menyetujui izin Google Drive agar fitur upload otomatis file .xlsm aktif.
 */
function authorizeDriveAccess() {
  var rootName = DriveApp.getRootFolder().getName();
  var folder = getOrCreateModuleDriveFolder_('AHA_MATH_LAB_Modul_Excel', '');
  Logger.log('Izin Google Drive aktif. Root: ' + rootName + ' | Folder modul: ' + folder.getUrl());
  return {
    success: true,
    folderId: folder.getId(),
    folderUrl: folder.getUrl(),
    message: 'Izin Google Drive berhasil diaktifkan!'
  };
}

function extractDriveFolderIdGas_(rawVal) {
  var s = String(rawVal || '').trim();
  if (!s) return '';
  var mFolder = s.match(/\\/folders\\/([A-Za-z0-9_-]{15,})/i);
  if (mFolder && mFolder[1]) return mFolder[1];
  var mQuery = s.match(/[?&]id=([A-Za-z0-9_-]{15,})/i);
  if (mQuery && mQuery[1]) return mQuery[1];
  if (/^[A-Za-z0-9_-]{20,}$/.test(s) && s.indexOf('http') === -1) return s;
  return '';
}

function getOrCreateModuleDriveFolder_(folderNameRaw, folderIdRaw) {
  var resolvedId = extractDriveFolderIdGas_(folderIdRaw);
  if (resolvedId) {
    try {
      var existingById = DriveApp.getFolderById(resolvedId);
      // Jangan buka akses publik pada folder agar pembeli hanya bisa mengunduh file yang dibeli
      return existingById;
    } catch (byIdErr) {
      var byIdMsg = byIdErr && byIdErr.message ? byIdErr.message : String(byIdErr);
      if (/permission|auth\\/drive|authorization/i.test(byIdMsg)) {
        throw byIdErr;
      }
      // Lanjut fallback cari/buat berdasarkan nama jika ID tidak ditemukan
    }
  }

  var safeName = String(folderNameRaw || 'AHA_MATH_LAB_Modul_Excel')
    .replace(/[\\\\\\/:*?"<>|]+/g, '_')
    .trim();
  if (!safeName) safeName = 'AHA_MATH_LAB_Modul_Excel';

  var folders = DriveApp.getFoldersByName(safeName);
  var folder = folders.hasNext() ? folders.next() : DriveApp.createFolder(safeName);
  // Biarkan folder bersifat privat; akses publik hanya dibuka per file yang diunggah untuk pembeli
  return folder;
}

function handleEnsureDriveModuleFolder_(params) {
  if (!isAuthorizedAdminUser_(params && params.actor_username)) {
    return { success: false, message: 'Akses ditolak. Hanya admin yang dapat membuat folder Google Drive.' };
  }
  try {
    var folderName = String((params && params.folder_name) || 'AHA_MATH_LAB_Modul_Excel').trim();
    var reqFolderId = String((params && (params.folder_id || params.folder_url)) || '').trim();
    var folder = getOrCreateModuleDriveFolder_(folderName, reqFolderId);
    return {
      success: true,
      folderId: folder.getId(),
      folderName: folder.getName(),
      folderUrl: folder.getUrl(),
      message: 'Folder Google Drive siap digunakan: ' + folder.getName()
    };
  } catch (err) {
    return {
      success: false,
      message: 'Gagal mengakses Google Drive (' + (err && err.message ? err.message : String(err)) + '). Pastikan Code.gs terbaru sudah disalin, izin Drive disetujui saat Run/Deploy, lalu Deploy > New Version.'
    };
  }
}

function handleUploadModuleToDrive_(params) {
  if (!isAuthorizedAdminUser_(params && params.actor_username)) {
    return { success: false, message: 'Akses ditolak. Hanya admin yang dapat mengunggah file ke Google Drive.' };
  }
  try {
    var rawName = String((params && params.filename) || '').trim();
    var safeName = rawName.replace(/[^A-Za-z0-9._-]+/g, '_').replace(/\\.{2,}/g, '.');
    if (!safeName || safeName.indexOf('..') !== -1 || !/\\.(xlsm|xlsx|zip)$/i.test(safeName)) {
      return { success: false, message: 'Nama atau ekstensi file tidak diizinkan. Hanya mendukung .xlsm, .xlsx, atau .zip.' };
    }
    var base64Data = String((params && params.base64) || '').trim();
    if (!base64Data) {
      return { success: false, message: 'Data file (base64) kosong.' };
    }
    var mimeType = String((params && params.mimeType) || 'application/vnd.ms-excel.sheet.macroEnabled.12').trim();

    var reqFolderId = String((params && (params.folder_id || params.folder_url)) || '').trim();
    var folder = getOrCreateModuleDriveFolder_(
      String((params && params.folder_name) || 'AHA_MATH_LAB_Modul_Excel'),
      reqFolderId
    );

    var existingFiles = folder.getFilesByName(safeName);
    while (existingFiles.hasNext()) {
      try {
        existingFiles.next().setTrashed(true);
      } catch (trashErr) {
        break;
      }
    }

    var decodedBytes = Utilities.base64Decode(base64Data);
    var blob = Utilities.newBlob(decodedBytes, mimeType, safeName);
    var file = folder.createFile(blob);
    try {
      file.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW);
    } catch (fShareErr) {
      // Tetap lanjut jika kebijakan domain membatasi sharing publik
    }

    var fileId = file.getId();
    return {
      success: true,
      folderId: folder.getId(),
      folderUrl: folder.getUrl(),
      fileId: fileId,
      filename: safeName,
      fileUrl: file.getUrl(),
      directDownloadUrl: 'https://drive.google.com/uc?export=download&id=' + fileId,
      message: 'Berhasil mengunggah ' + safeName + ' ke Google Drive Admin.'
    };
  } catch (err) {
    return {
      success: false,
      message: 'Gagal upload ke Google Drive (' + (err && err.message ? err.message : String(err)) + '). Pastikan Code.gs terbaru sudah disalin & di-deploy ulang dengan izin Drive.'
    };
  }
}

function handleResendOrderEmail_(params) {
  var oid = String((params && params.order_id) || '').trim();
  if (!oid) {
    return { success: false, message: 'Parameter order_id wajib diisi.' };
  }
  var ss = getTargetSpreadsheet_();
  var sheet = ensureSheetWithHeaders_(ss, SHEET_NAMES.PEMBELIAN, HEADERS.PEMBELIAN);
  var rowIdx = findOrderRow_(sheet, oid);
  if (rowIdx === -1) {
    rowIdx = upsertMissingOrderRow_(sheet, ss, oid, params);
  }
  if (rowIdx === -1) {
    return { success: false, message: 'Pesanan ' + oid + ' tidak ditemukan.' };
  }

  var rowData = sheet.getRange(rowIdx, 1, 1, 25).getValues()[0];
  var status = String(params.status || rowData[11] || 'Menunggu Pembayaran').trim();
  var emailType = String(params.email_type || 'auto').trim();

  if (emailType === 'license' || (emailType === 'auto' && status === 'Dikonfirmasi')) {
    return handleConfirmOrder_(params);
  }
  if (emailType === 'valid' || (emailType === 'auto' && status === 'Pembayaran Valid')) {
    return handleConfirmOrderPayment_(params);
  }
  if (emailType === 'payment' || (emailType === 'auto' && status === 'Menunggu Konfirmasi Admin')) {
    return handleSubmitPayment_(params);
  }
  if (emailType === 'rejected' || (emailType === 'auto' && status === 'Ditolak')) {
    var rejRes = sendOrderRejectedEmail_(ss, rowData, oid, params);
    return {
      success: rejRes.ok,
      email_sent: rejRes.ok,
      email_error: rejRes.error || '',
      message: rejRes.ok
        ? 'Email pemberitahuan penolakan pesanan ' + oid + ' berhasil dikirim ulang.'
        : 'Gagal mengirim ulang email penolakan: ' + (rejRes.error || 'Periksa izin MailApp.')
    };
  }
  if (emailType === 'cancel_confirm') {
    var cancelRes = sendOrderConfirmationCanceledEmail_(ss, rowData, oid, params);
    return {
      success: cancelRes.ok,
      email_sent: cancelRes.ok,
      email_error: cancelRes.error || '',
      message: cancelRes.ok
        ? 'Email pembatalan konfirmasi pembayaran ' + oid + ' berhasil dikirim ulang.'
        : 'Gagal mengirim ulang email pembatalan konfirmasi: ' + (cancelRes.error || 'Periksa izin MailApp.')
    };
  }

  var buyerName = String(params.nama_pembeli || rowData[1] || '');
  var buyerEmail = String(params.email_pembeli || rowData[2] || '');
  var buyerWa = normalizeWhatsappGas_(params.no_whatsapp || rowData[3] || '');
  var instansi = String(params.instansi || rowData[4] || '');
  var namaModul = String(params.nama_modul || rowData[22] || rowData[6] || 'Modul AHA MATH LAB');
  var totalHarga = Number(params.total_harga || rowData[9] || 0);
  var metodePembayaran = String(params.metode_pembayaran || rowData[10] || 'Transfer Bank BCA');
  var nowStr = String(params.waktu_dibuat || rowData[15] || formatTimestamp_(ss, new Date()));
  var paymentTargetNo = String(params.payment_target_number || '7640 7979 11');
  var paymentTargetName = String(params.payment_target_name || 'Dominiscus Ponco Wibowo');

  var resendOrderHtml = buildBrandedEmailHtml_({
    badge: 'Salinan Pesanan',
    subtitle: BRAND_SLOGAN + ' · Bukti Hasil Pemesanan',
    greeting: 'Halo <strong>' + escapeHtml_(buyerName) + '</strong>,',
    introHtml: '<p style="margin:0;">Berikut adalah salinan <strong>Bukti Hasil Pemesanan Resmi</strong> Anda:</p>',
    rows: [
      ['Order ID', oid, 'mono'],
      ['Tanggal Pemesanan', formatDateTimeIndoGas_(ss, nowStr)],
      ['Modul', namaModul],
      ['Metode Pembayaran', metodePembayaran],
      ['Total Tagihan', formatRupiahGas_(totalHarga), 'total'],
      ['Tujuan Transfer', paymentTargetNo + ' a/n ' + paymentTargetName, 'mono']
    ],
    noteHtml: '<p style="margin:12px 0 0;font-size:13px;color:#334155;">Silakan lanjutkan unggah bukti pembayaran melalui menu <strong>Cek Pesanan</strong> menggunakan Order ID <strong>' + escapeHtml_(oid) + '</strong>.</p>',
    ctaLabel: 'Buka Menu Cek Pesanan',
    ctaUrl: 'https://aha-mathlab.com/pesan?tab=status&order=' + encodeURIComponent(oid)
  });

  var buyerRes = sendEmailSafe_(
    buyerEmail,
    '[AHA MATH LAB] Salinan Bukti Hasil Pemesanan ' + oid,
    resendOrderHtml,
    'Salinan Bukti Pemesanan ' + oid + ' untuk ' + namaModul + ' (' + formatRupiahGas_(totalHarga) + ').'
  );
  var adminRes = sendEmailToAdmins_(
    params,
    '[Admin AHA MATH LAB] Salinan Pesanan ' + oid + ' (' + buyerName + ')',
    '<p>Salinan pesanan <strong>' + escapeHtml_(oid) + '</strong> oleh <strong>' + escapeHtml_(buyerName) + '</strong> (' + escapeHtml_(buyerEmail) + (instansi ? ' · ' + escapeHtml_(instansi) : '') + ', WA: ' + escapeHtml_(buyerWa || '-') + ') untuk <strong>' + escapeHtml_(namaModul) + '</strong> senilai <strong>' + escapeHtml_(formatRupiahGas_(totalHarga)) + '</strong>.</p>',
    'Salinan pesanan ' + oid + ' oleh ' + buyerName + '.'
  );

  return {
    success: buyerRes.ok || adminRes.ok,
    email_sent: buyerRes.ok,
    email_error: buyerRes.error || '',
    admin_notified: adminRes.ok,
    admin_notify_error: adminRes.error || '',
    message: buyerRes.ok
      ? 'Email pesanan ' + oid + ' berhasil dikirim ulang ke ' + buyerEmail + '.'
      : 'Gagal mengirim ulang email: ' + (buyerRes.error || adminRes.error || 'Periksa izin MailApp.')
  };
}

function sendOrderRejectedEmail_(ss, rowData, oid, params) {
  var buyerName = String((params && params.nama_pembeli) || (rowData && rowData[1]) || 'Pelanggan').trim();
  var buyerEmail = String((params && params.email_pembeli) || (rowData && rowData[2]) || '').trim();
  var instansi = String((params && params.instansi) || (rowData && rowData[4]) || '').trim();
  var namaModul = String((params && params.nama_modul) || (rowData && rowData[22]) || (rowData && rowData[6]) || 'Modul AHA MATH LAB').trim();
  var totalHarga = Number((params && params.total_harga) || (rowData && rowData[9]) || 0);
  var metodePembayaran = String((params && params.metode_pembayaran) || (rowData && rowData[10]) || 'Transfer Bank').trim();
  var rejectedBy = String((params && params.dikonfirmasi_oleh) || (rowData && rowData[18]) || 'Admin').trim();
  var rejectedAt = String((params && params.waktu_konfirmasi) || (rowData && rowData[17]) || formatTimestamp_(ss, new Date())).trim();
  var reason = String((params && params.catatan_admin) || (rowData && rowData[19]) || 'Pembayaran tidak ditemukan atau belum sesuai.').trim();
  var statusUrl = 'https://aha-mathlab.com/pesan?tab=status&order=' + encodeURIComponent(oid);

  var rejectHtml = buildBrandedEmailHtml_({
    badge: 'Pesanan Ditolak',
    subtitle: 'Pemberitahuan Status Verifikasi Pesanan',
    greeting: 'Halo <strong>' + escapeHtml_(buyerName) + '</strong>,',
    introHtml: '<p style="margin:0;">Mohon maaf, setelah dilakukan verifikasi oleh tim admin, pesanan Anda dengan Order ID <strong>' + escapeHtml_(oid) + '</strong> belum dapat kami proses dan berstatus <strong>Ditolak</strong>.</p>',
    highlightHtml:
      '<div style="background:#fff1f2;border:2px solid #e11d48;border-radius:12px;padding:16px 18px;margin:18px 0;">' +
        '<p style="margin:0 0 6px;font-size:11px;color:#be123c;font-weight:700;text-transform:uppercase;letter-spacing:0.7px;">Alasan Penolakan</p>' +
        '<p style="margin:0;font-size:14px;font-weight:600;color:#881337;line-height:1.55;">' + escapeHtml_(reason) + '</p>' +
      '</div>',
    rows: [
      ['Order ID', oid, 'mono'],
      ['Nama Pemesan', buyerName + (instansi ? ' (' + instansi + ')' : '')],
      ['Modul', namaModul],
      ['Metode Pembayaran', metodePembayaran],
      ['Total Tagihan', formatRupiahGas_(totalHarga), 'total'],
      ['Status', 'Ditolak'],
      ['Diverifikasi Oleh', rejectedBy + ' (' + formatDateTimeIndoGas_(ss, rejectedAt) + ')']
    ],
    noteHtml:
      '<p style="margin:12px 0 0;font-size:13px;color:#334155;">Jika Anda sudah melakukan transfer atau merasa ada kekeliruan, silakan balas email ini dengan melampirkan bukti transfer terbaru atau buat pesanan ulang melalui halaman pemesanan kami.</p>',
    ctaLabel: 'Cek Status Pesanan',
    ctaUrl: statusUrl
  });

  var plainText =
    'Mohon maaf, pesanan ' + oid + ' untuk ' + namaModul + ' (' + formatRupiahGas_(totalHarga) + ') ditolak oleh admin.\\n' +
    'Alasan penolakan: ' + reason + '\\n' +
    'Silakan cek status pesanan di ' + statusUrl + ' atau balas email ini jika memerlukan bantuan.';

  return sendEmailSafe_(
    buyerEmail,
    '[AHA MATH LAB] Pemberitahuan Pesanan Ditolak - ' + oid,
    rejectHtml,
    plainText
  );
}

function handleRejectOrder_(params) {
  var ss = getTargetSpreadsheet_();
  var sheet = ensureSheetWithHeaders_(ss, SHEET_NAMES.PEMBELIAN, HEADERS.PEMBELIAN);
  var oid = String(params.order_id || '').trim();
  var rowIdx = findOrderRow_(sheet, oid);
  if (rowIdx === -1) {
    rowIdx = upsertMissingOrderRow_(sheet, ss, oid, params);
  }
  if (rowIdx === -1) return { success: false, message: 'Order tidak ditemukan.' };
  var nowStr = String(params.waktu_konfirmasi || formatTimestamp_(ss, new Date()));
  var reason = String(params.catatan_admin || 'Pembayaran tidak ditemukan atau belum sesuai.').trim();
  var adminName = String(params.dikonfirmasi_oleh || 'Admin').trim();
  sheet.getRange(rowIdx, 12).setValue('Ditolak');
  sheet.getRange(rowIdx, 18).setValue(nowStr);
  sheet.getRange(rowIdx, 19).setValue(adminName);
  sheet.getRange(rowIdx, 20).setValue(reason);
  SpreadsheetApp.flush();

  var rowData = sheet.getRange(rowIdx, 1, 1, 25).getValues()[0];
  var emailRes = sendOrderRejectedEmail_(ss, rowData, oid, {
    nama_pembeli: params.nama_pembeli || rowData[1],
    email_pembeli: params.email_pembeli || rowData[2],
    instansi: params.instansi || rowData[4],
    nama_modul: params.nama_modul || rowData[22] || rowData[6],
    total_harga: params.total_harga || rowData[9],
    metode_pembayaran: params.metode_pembayaran || rowData[10],
    dikonfirmasi_oleh: adminName,
    waktu_konfirmasi: nowStr,
    catatan_admin: reason
  });

  return {
    success: true,
    email_sent: emailRes.ok,
    email_error: emailRes.error || '',
    message: emailRes.ok
      ? 'Order ' + oid + ' ditolak & email penjelasan berhasil dikirim ke pembeli.'
      : 'Order ' + oid + ' ditolak, tetapi email gagal dikirim: ' + (emailRes.error || 'Periksa izin MailApp.')
  };
}

function sendOrderConfirmationCanceledEmail_(ss, rowData, oid, params) {
  var buyerName = String((params && params.nama_pembeli) || (rowData && rowData[1]) || 'Pelanggan').trim();
  var buyerEmail = String((params && params.email_pembeli) || (rowData && rowData[2]) || '').trim();
  var instansi = String((params && params.instansi) || (rowData && rowData[4]) || '').trim();
  var namaModul = String((params && params.nama_modul) || (rowData && rowData[22]) || (rowData && rowData[6]) || 'Modul AHA MATH LAB').trim();
  var totalHarga = Number((params && params.total_harga) || (rowData && rowData[9]) || 0);
  var metodePembayaran = String((params && params.metode_pembayaran) || (rowData && rowData[10]) || 'Transfer Bank').trim();
  var adminName = String((params && params.dikonfirmasi_oleh) || (rowData && rowData[18]) || 'Admin').trim();
  var canceledAt = String((params && params.waktu_konfirmasi) || (rowData && rowData[17]) || formatTimestamp_(ss, new Date())).trim();
  var nextStatus = String((params && params.next_status) || 'Menunggu Konfirmasi Admin').trim();
  var reason = String((params && params.catatan_admin) || 'Konfirmasi pembayaran dibatalkan sementara untuk verifikasi ulang.').trim();
  var revokedKey = String((params && params.revoked_license_key) || '').trim().toUpperCase();
  var statusUrl = 'https://aha-mathlab.com/pesan?tab=status&order=' + encodeURIComponent(oid);

  var cancelHtml = buildBrandedEmailHtml_({
    badge: 'Konfirmasi Dibatalkan',
    subtitle: 'Pemberitahuan Pembatalan Konfirmasi Pembayaran',
    greeting: 'Halo <strong>' + escapeHtml_(buyerName) + '</strong>,',
    introHtml: '<p style="margin:0;">Konfirmasi pembayaran untuk pesanan Anda dengan Order ID <strong>' + escapeHtml_(oid) + '</strong> telah dibatalkan oleh tim admin. Status pesanan Anda saat ini dikembalikan menjadi <strong>' + escapeHtml_(nextStatus) + '</strong>.</p>',
    highlightHtml:
      '<div style="background:#fffbeb;border:2px solid #d97706;border-radius:12px;padding:16px 18px;margin:18px 0;">' +
        '<p style="margin:0 0 6px;font-size:11px;color:#b45309;font-weight:700;text-transform:uppercase;letter-spacing:0.7px;">Alasan Pembatalan Konfirmasi</p>' +
        '<p style="margin:0;font-size:14px;font-weight:600;color:#78350f;line-height:1.55;">' + escapeHtml_(reason) + '</p>' +
        (revokedKey ? '<p style="margin:8px 0 0;font-size:12px;color:#92400e;">Kode lisensi <strong>' + escapeHtml_(revokedKey) + '</strong> telah dinonaktifkan/dicabut sementara hingga pembayaran diverifikasi ulang.</p>' : '') +
      '</div>',
    rows: [
      ['Order ID', oid, 'mono'],
      ['Nama Pemesan', buyerName + (instansi ? ' (' + instansi + ')' : '')],
      ['Modul', namaModul],
      ['Metode Pembayaran', metodePembayaran],
      ['Total Tagihan', formatRupiahGas_(totalHarga), 'total'],
      ['Status Terbaru', nextStatus],
      ['Diproses Oleh', adminName + ' (' + formatDateTimeIndoGas_(ss, canceledAt) + ')']
    ],
    noteHtml:
      '<p style="margin:12px 0 0;font-size:13px;color:#334155;">Silakan cek status pesanan Anda atau balas email ini apabila ada informasi tambahan/bukti transfer terbaru untuk mempercepat verifikasi ulang.</p>',
    ctaLabel: 'Cek Status Pesanan',
    ctaUrl: statusUrl
  });

  var plainText =
    'Konfirmasi pembayaran pesanan ' + oid + ' untuk ' + namaModul + ' (' + formatRupiahGas_(totalHarga) + ') telah dibatalkan.\\n' +
    'Status terbaru: ' + nextStatus + '\\n' +
    'Alasan: ' + reason + '\\n' +
    (revokedKey ? 'Lisensi ' + revokedKey + ' dicabut sementara.\\n' : '') +
    'Cek status pesanan di ' + statusUrl;

  return sendEmailSafe_(
    buyerEmail,
    '[AHA MATH LAB] Konfirmasi Pembayaran Dibatalkan - ' + oid,
    cancelHtml,
    plainText
  );
}

function handleCancelOrderConfirm_(params) {
  var ss = getTargetSpreadsheet_();
  var sheet = ensureSheetWithHeaders_(ss, SHEET_NAMES.PEMBELIAN, HEADERS.PEMBELIAN);
  var oid = String(params.order_id || '').trim();
  var rowIdx = findOrderRow_(sheet, oid);
  if (rowIdx === -1) {
    rowIdx = upsertMissingOrderRow_(sheet, ss, oid, params);
  }
  if (rowIdx === -1) return { success: false, message: 'Order tidak ditemukan.' };

  var rowData = sheet.getRange(rowIdx, 1, 1, 30).getValues()[0];
  var existingKey = String(rowData[20] || params.license_key || '').trim().toUpperCase();
  var hasPaymentProof = Boolean(
    String(rowData[13] || params.referensi_pembayaran || '').trim() ||
    String(rowData[16] || params.waktu_bayar || '').trim() ||
    String(rowData[23] || params.bukti_bayar || '').trim()
  );
  var requestedNextStatus = String(params.next_status || '').trim();
  var nextStatus = (requestedNextStatus === 'Menunggu Pembayaran' || requestedNextStatus === 'Menunggu Konfirmasi Admin')
    ? requestedNextStatus
    : (hasPaymentProof ? 'Menunggu Konfirmasi Admin' : 'Menunggu Pembayaran');

  var nowStr = String(params.waktu_konfirmasi || formatTimestamp_(ss, new Date()));
  var reason = String(params.catatan_admin || 'Konfirmasi pembayaran dibatalkan oleh admin untuk verifikasi ulang.').trim();
  var adminName = String(params.dikonfirmasi_oleh || 'Admin').trim();
  var revokeLicense = String(params.revoke_license || '').toLowerCase() === 'true' || params.revoke_license === true;
  var notifyBuyer = String(params.notify_buyer || '').toLowerCase() === 'true' || params.notify_buyer === true;

  var revokedCount = 0;
  var revokedKey = '';
  if (revokeLicense && existingKey) {
    var licSheet = ensureSheetWithHeaders_(ss, SHEET_NAMES.LISENSI, HEADERS.LISENSI);
    var lastLicRow = licSheet.getLastRow();
    if (lastLicRow >= 2) {
      var allKeys = licSheet.getRange(2, 1, lastLicRow - 1, 1).getValues();
      for (var li = allKeys.length - 1; li >= 0; li--) {
        if (String(allKeys[li][0] || '').trim().toUpperCase() === existingKey) {
          licSheet.deleteRow(li + 2);
          revokedCount++;
        }
      }
    }
    revokedKey = existingKey;
  }

  sheet.getRange(rowIdx, 12).setValue(nextStatus);
  sheet.getRange(rowIdx, 18).setValue(nowStr);
  sheet.getRange(rowIdx, 19).setValue(adminName);
  sheet.getRange(rowIdx, 20).setValue(reason);
  if (revokeLicense) {
    sheet.getRange(rowIdx, 21).setValue('');
    sheet.getRange(rowIdx, 25).setValue('');
  }
  SpreadsheetApp.flush();

  var emailSent = null;
  var emailError = '';
  if (notifyBuyer) {
    var emailRes = sendOrderConfirmationCanceledEmail_(ss, rowData, oid, {
      nama_pembeli: params.nama_pembeli || rowData[1],
      email_pembeli: params.email_pembeli || rowData[2],
      instansi: params.instansi || rowData[4],
      nama_modul: params.nama_modul || rowData[22] || rowData[6],
      total_harga: params.total_harga || rowData[9],
      metode_pembayaran: params.metode_pembayaran || rowData[10],
      dikonfirmasi_oleh: adminName,
      waktu_konfirmasi: nowStr,
      next_status: nextStatus,
      catatan_admin: reason,
      revoked_license_key: revokedKey
    });
    emailSent = emailRes.ok;
    emailError = emailRes.error || '';
  }

  return {
    success: true,
    next_status: nextStatus,
    revoked_license_key: revokedKey,
    revoked_license_count: revokedCount,
    email_sent: emailSent,
    email_error: emailError,
    message: 'Konfirmasi pembayaran ' + oid + ' dibatalkan. Status kembali ke ' + nextStatus + (revokedKey ? ' & lisensi ' + revokedKey + ' dicabut.' : '.')
  };
}

function deleteLicenseAndLogsByKey_(ss, keyUpper) {
  var result = { licenses: 0, usageLogs: 0, activityLogs: 0 };
  if (!keyUpper) return result;

  var licSheet = ensureSheetWithHeaders_(ss, SHEET_NAMES.LISENSI, HEADERS.LISENSI);
  var lastLicRow = licSheet.getLastRow();
  if (lastLicRow >= 2) {
    var licKeys = licSheet.getRange(2, 1, lastLicRow - 1, 1).getValues();
    for (var li = licKeys.length - 1; li >= 0; li--) {
      if (String(licKeys[li][0] || '').trim().toUpperCase() === keyUpper) {
        licSheet.deleteRow(li + 2);
        result.licenses++;
      }
    }
  }

  var histSheet = ensureSheetWithHeaders_(ss, SHEET_NAMES.HISTORI, HEADERS.HISTORI);
  var lastHistRow = histSheet.getLastRow();
  if (lastHistRow >= 2) {
    var histKeys = histSheet.getRange(2, 2, lastHistRow - 1, 1).getValues();
    for (var hi = histKeys.length - 1; hi >= 0; hi--) {
      if (String(histKeys[hi][0] || '').trim().toUpperCase() === keyUpper) {
        histSheet.deleteRow(hi + 2);
        result.usageLogs++;
      }
    }
  }

  var logSheet = ensureSheetWithHeaders_(ss, SHEET_NAMES.LOG, HEADERS.LOG);
  var lastLogRow = logSheet.getLastRow();
  if (lastLogRow >= 2) {
    var logKeys = logSheet.getRange(2, 2, lastLogRow - 1, 1).getValues();
    for (var ai = logKeys.length - 1; ai >= 0; ai--) {
      if (String(logKeys[ai][0] || '').trim().toUpperCase() === keyUpper) {
        logSheet.deleteRow(ai + 2);
        result.activityLogs++;
      }
    }
  }

  return result;
}

function handleDeleteOrder_(params) {
  var lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    var ss = getTargetSpreadsheet_();
    var sheet = ensureSheetWithHeaders_(ss, SHEET_NAMES.PEMBELIAN, HEADERS.PEMBELIAN);
    var oid = String(params.order_id || '').trim();
    var rowIdx = findOrderRow_(sheet, oid);
    if (rowIdx === -1) return { success: false, message: 'Order tidak ditemukan.' };

    var rowData = sheet.getRange(rowIdx, 1, 1, 30).getValues()[0];
    var existingKey = String(rowData[20] || params.license_key || '').trim().toUpperCase();
    var orderType = String(rowData[25] || params.order_type || '').trim().toLowerCase();
    var targetKey = String(rowData[26] || params.target_license_key || '').trim().toUpperCase();
    var isRenewalOrSlot = orderType === 'renewal' || orderType === 'add_slot' || (Boolean(targetKey) && targetKey === existingKey);
    var wantsCascade = String(params.delete_license_and_logs || '').toLowerCase() !== 'false';

    sheet.deleteRow(rowIdx);

    var deletedLicenseKey = '';
    var deletedCounts = { licenses: 0, usageLogs: 0, activityLogs: 0 };
    var skippedSharedKey = false;

    if (wantsCascade && existingKey && !isRenewalOrSlot) {
      var remainingRows = sheet.getLastRow();
      var sharedByOtherOrder = false;
      if (remainingRows >= 2) {
        var otherKeys = sheet.getRange(2, 21, remainingRows - 1, 1).getValues();
        for (var oi = 0; oi < otherKeys.length; oi++) {
          if (String(otherKeys[oi][0] || '').trim().toUpperCase() === existingKey) {
            sharedByOtherOrder = true;
            break;
          }
        }
      }
      if (sharedByOtherOrder) {
        skippedSharedKey = true;
      } else {
        deletedCounts = deleteLicenseAndLogsByKey_(ss, existingKey);
        deletedLicenseKey = existingKey;
      }
    }

    SpreadsheetApp.flush();

    var msg = 'Pesanan ' + oid + ' dihapus';
    if (deletedLicenseKey) {
      msg += ' beserta lisensi ' + deletedLicenseKey +
        ' (' + deletedCounts.licenses + ' lisensi, ' +
        deletedCounts.usageLogs + ' Log Lisensi, ' +
        deletedCounts.activityLogs + ' Log Aktivitas).';
    } else if (isRenewalOrSlot && existingKey) {
      msg += '. Lisensi perpanjangan ' + existingKey + ' tetap aman.';
    } else if (skippedSharedKey && existingKey) {
      msg += '. Lisensi ' + existingKey + ' tetap disimpan karena masih terkait pesanan lain.';
    } else {
      msg += '.';
    }

    return {
      success: true,
      deleted_license_key: deletedLicenseKey,
      deleted_licenses: deletedCounts.licenses,
      deleted_usage_logs: deletedCounts.usageLogs,
      deleted_activity_logs: deletedCounts.activityLogs,
      skipped_shared_key: skippedSharedKey,
      message: msg
    };
  } finally {
    lock.releaseLock();
  }
}

function upsertSetting_(settingsSheet, keyName, val) {
  var lastRow = settingsSheet.getLastRow();
  if (lastRow >= 2) {
    var rows = settingsSheet.getRange(2, 1, lastRow - 1, 2).getValues();
    for (var i = 0; i < rows.length; i++) {
      if (String(rows[i][0] || '').trim() === keyName) {
        settingsSheet.getRange(i + 2, 2).setNumberFormat('@').setValue(val);
        return;
      }
    }
  }
  settingsSheet.appendRow([keyName, val]);
}

function findLicenseRow_(sheet, keyUpper) {
  var lastRow = sheet.getLastRow();
  if (lastRow < 2) return -1;
  var keys = sheet.getRange(2, 1, lastRow - 1, 1).getValues();
  for (var i = 0; i < keys.length; i++) {
    if (String(keys[i][0] || '').trim().toUpperCase() === keyUpper) {
      return i + 2;
    }
  }
  return -1;
}

function appendLog_(logSheet, waktu, key, devId, devName, hasil) {
  logSheet.appendRow([waktu, key, devId, devName, hasil]);
}

function appendUsageHistory_(histSheet, waktu, key, namaKlien, kodeModul, statusPenggunaan, devId, devName, slotDigunakan, keterangan) {
  if (!histSheet) return;
  var rowIdx = histSheet.getLastRow() + 1;
  histSheet.getRange(rowIdx, 1, 1, 9).setNumberFormat('@').setValues([[
    String(waktu || ''),
    String(key || ''),
    String(namaKlien || ''),
    String(kodeModul || ''),
    String(statusPenggunaan || ''),
    String(devId || ''),
    String(devName || ''),
    String(slotDigunakan || '-'),
    String(keterangan || '')
  ]]);
}

function getTz_(ss) {
  return (ss && ss.getSpreadsheetTimeZone()) || 'Asia/Jakarta';
}

function formatTimestamp_(ss, dateObj) {
  return Utilities.formatDate(dateObj, getTz_(ss), 'yyyy-MM-dd HH:mm:ss');
}

function formatDateOnly_(ss, dateObj) {
  return Utilities.formatDate(dateObj, getTz_(ss), 'yyyy-MM-dd');
}

function normalizeDateString_(ss, val) {
  if (!val) return '';
  if (Object.prototype.toString.call(val) === '[object Date]' && !isNaN(val.getTime())) {
    return Utilities.formatDate(val, getTz_(ss), 'yyyy-MM-dd');
  }
  var s = String(val).trim();
  var match = s.match(/^(\\d{4}-\\d{2}-\\d{2})/);
  return match ? match[1] : s;
}

function normalizeDateTimeString_(ss, val) {
  if (!val) return '';
  if (Object.prototype.toString.call(val) === '[object Date]' && !isNaN(val.getTime())) {
    return Utilities.formatDate(val, getTz_(ss), 'yyyy-MM-dd HH:mm:ss');
  }
  return String(val).trim();
}

var INDO_MONTHS_GAS_ = [
  'Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni',
  'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'
];

function pad2Gas_(n) {
  var s = String(n);
  return s.length < 2 ? '0' + s : s;
}

function formatDateIndoGas_(ss, val) {
  if (!val) return '';
  var s = normalizeDateString_(ss, val);
  var m = s.match(/^(\\d{4})-(\\d{1,2})-(\\d{1,2})/);
  if (m) {
    var mi = Number(m[2]) - 1;
    if (mi >= 0 && mi <= 11) {
      return pad2Gas_(Number(m[3])) + ' ' + INDO_MONTHS_GAS_[mi] + ' ' + m[1];
    }
  }
  return s;
}

function formatDateTimeIndoGas_(ss, val) {
  if (!val) return '';
  var s = normalizeDateTimeString_(ss, val);
  var m = s.match(/^(\\d{4})-(\\d{1,2})-(\\d{1,2})(?:[ T](\\d{1,2}):(\\d{1,2})(?::(\\d{1,2}))?)?$/);
  if (m) {
    var mi = Number(m[2]) - 1;
    if (mi >= 0 && mi <= 11) {
      var dp = pad2Gas_(Number(m[3])) + ' ' + INDO_MONTHS_GAS_[mi] + ' ' + m[1];
      if (m[4] !== undefined && m[5] !== undefined) {
        return dp + ' ' + pad2Gas_(Number(m[4])) + ':' + pad2Gas_(Number(m[5])) + ':' + pad2Gas_(Number(m[6] || 0));
      }
      return dp;
    }
  }
  return s;
}

function normalizeWhatsappGas_(val) {
  var s = String(val === null || val === undefined ? '' : val).trim();
  if (!s) return '';
  if (s.charAt(0) === "'") s = s.slice(1).trim();
  var digits = s.replace(/\\D/g, '');
  if (!digits) return s;
  if (digits.indexOf('0062') === 0) digits = digits.slice(2);
  if (digits.indexOf('620') === 0) digits = '62' + digits.slice(3);
  if (digits.indexOf('628') === 0 && digits.length >= 10) {
    return '0' + digits.slice(2);
  }
  if (digits.charAt(0) === '8' && digits.length >= 8 && digits.length <= 14) {
    return '0' + digits;
  }
  if (digits.charAt(0) === '0') {
    return digits;
  }
  return s;
}

function repairWhatsappColumn_(sheet, colIdx) {
  if (!sheet || !colIdx) return 0;
  var lastRow = sheet.getLastRow();
  sheet.getRange(1, colIdx, Math.max(2, lastRow), 1).setNumberFormat('@');
  if (lastRow < 2) return 0;
  var range = sheet.getRange(2, colIdx, lastRow - 1, 1);
  var vals = range.getValues();
  var repaired = 0;
  var changed = false;
  for (var i = 0; i < vals.length; i++) {
    var raw = vals[i][0];
    var origStr = String(raw === null || raw === undefined ? '' : raw).trim();
    if (!origStr) continue;
    var norm = normalizeWhatsappGas_(raw);
    if (norm !== origStr || typeof raw === 'number') {
      vals[i][0] = norm;
      repaired++;
      changed = true;
    }
  }
  if (changed) {
    range.setNumberFormat('@');
    range.setValues(vals);
  }
  return repaired;
}
`;
}

export const CODE_GS_SCRIPT = buildCodeGsScript(FALLBACK_SPREADSHEET_URL);

export function buildVbaScript(gasWebAppUrl: string): string {
  const safeUrl =
    gasWebAppUrl.trim() ||
    'https://script.google.com/macros/s/AKfycbw38a7cO133fQDKfRxf6fMr0kM1bhAPk0f5GNss66sP2iPRvlsOllH5mv-ECCKdQ14xNA/exec';

  return `' ============================================================================
' AHA MATH LAB — Modul Lisensi & Navigasi Aplikasi VBA (Microsoft Excel)
' @version 1.8.0
'
' Riwayat Versi VBA:
' - v1.8.0 : Sinkronisasi rilis AHA MATH LAB v1.8.0 (popup gagal kirim email
'            konfirmasi + file/link, Portal Unduh Ulang tanpa pencarian order,
'            serta link unduh langsung dari Server Resmi & multi-sumber URL).
' - v1.7.0 : Sinkronisasi rilis AHA MATH LAB v1.7.0 (Portal Unduh Ulang otomatis
'            pasca-verifikasi ganda, rate limit anti-brute force & log unduh ulang).
'            Tetap menjaga aktivasi lisensi manual, Panduan_Unblock, password admin
'            bertopeng (****), dan tombol Ganti Lisensi aktif.
' - v1.6.1 : Penambahan Mode Edit Admin (.xlsm): Verifikasi username & password
'            sama persis dengan akun pengguna (Super Admin / Admin) pada database
'            untuk membuka & mengedit semua sheet (termasuk AHA_MATH_LAB),
'            menambah/mengubah menu & tombol Dashboard, serta mengunci kembali.
' - v1.6.0 : Sinkronisasi versi v1.6.0 dengan dukungan auto-sync dashboard setiap
'            1 menit, manajemen hak akses role fleksibel, serta server port 9510.
' - v1.5.0 : Sheet AHA_MATH_LAB dibuat VeryHidden & Protected (tidak bisa diedit),
'            sheet pengganti Dashboard ala aplikasi modern menaungi 5 modul
'            Math Lab (Bank Soal, Aljabar, Geometri, Statistika, Laporan Nilai)
'            serta tombol navigasi & penguncian otomatis modul.
' - v1.4.0 : Penyesuaian tampilan sheet AHA_MATH_LAB (sel status C5:C10, nama
'            klien & masa berlaku otomatis + pewarnaan status hijau/merah).
' - v1.3.0 : Sinkronisasi default WEB_APP_URL AHA MATH LAB & Generator .XLSM.
' - v1.1.0 : Modul awal verifikasi Hardware ID (WMI UUID) & batas 2 perangkat.
'
' Cara Pasang Manual:
'   1. Buka Excel > Tekan Alt + F11 (VBA Editor)
'   2. Klik Insert > Module (atau File > Import File .bas), tempel kode ini
'   3. Panggil CekLisensiAHAMathLab() di Workbook_Open() pada ThisWorkbook
' ============================================================================
Option Explicit

Private Const WEB_APP_URL As String = "${safeUrl}"
Private Const APP_VERSION As String = "v1.8.0"
Private Const REG_APP As String = "AHAMathLab"
Private Const REG_SECTION As String = "License"
Private Const REG_KEY As String = "LicenseKey"

Private Const SHEET_LICENSE As String = "AHA_MATH_LAB"
Private Const SHEET_DASHBOARD As String = "Dashboard"
Private Const SHEET_PROTECT_PASS As String = "AHAMATHLAB2026"

Private Const XL_VISIBLE As Long = -1
Private Const XL_VERY_HIDDEN As Long = 2

' Jalankan prosedur ini saat Workbook dibuka (Workbook_Open)
Public Sub CekLisensiAHAMathLab()
    Dim savedKey As String
    Dim inputKey As String
    Dim devId As String
    Dim devName As String
    Dim responseJson As String
    Dim statusVal As String
    Dim msgVal As String
    Dim clientName As String
    Dim expDate As String

    ' Pastikan sheet AHA_MATH_LAB selalu tersembunyi (VeryHidden) & terproteksi
    ProtectAndHideLicenseSheet

    savedKey = Trim(GetSetting(REG_APP, REG_SECTION, REG_KEY, ""))

    If savedKey = "" Then
        inputKey = Trim(UCase(InputBox( _
            "Selamat datang di AHA MATH LAB (" & APP_VERSION & ")." & vbCrLf & vbCrLf & _
            "Masukkan Kode Lisensi Anda (Format: AHA-XXXX-XXXX)" & vbCrLf & _
            "atau ketik ADMIN untuk masuk Mode Edit Admin:", _
            "Aktivasi Lisensi AHA MATH LAB")))
        If inputKey = "ADMIN" Then
            BukaModeEditAdmin
            Exit Sub
        End If
        If inputKey = "" Then
            LockFeatureSheets
            UpdateSheetStatus "-", "DIBATALKAN OLEH PENGGUNA", "-", "-", "-", False
            MsgBox "Aktivasi dibatalkan. Aplikasi AHA MATH LAB akan ditutup.", vbExclamation, "AHA MATH LAB"
            ThisWorkbook.Close SaveChanges:=False
            Exit Sub
        End If
        savedKey = inputKey
    End If

    devId = GetHardwareID()
    devName = Environ("COMPUTERNAME")
    If devName = "" Then devName = "PC-AHA-MATH-LAB"

    responseJson = SendVerifyRequest(savedKey, devId, devName)
    If responseJson = "" Then
        LockFeatureSheets
        UpdateSheetStatus savedKey, "KONEKSI GAGAL KE SERVER", devId & " (" & devName & ")", "-", "-", False
        MsgBox "Tidak dapat terhubung ke server lisensi AHA MATH LAB." & vbCrLf & _
               "Periksa koneksi internet Anda lalu coba kembali.", vbCritical, "Koneksi Gagal"
        ThisWorkbook.Close SaveChanges:=False
        Exit Sub
    End If

    statusVal = ExtractJsonValue(responseJson, "status")
    msgVal = ExtractJsonValue(responseJson, "message")
    clientName = ExtractJsonValue(responseJson, "nama_klien")
    expDate = ExtractJsonValue(responseJson, "expired_date")
    If expDate = "" Then expDate = "Selamanya"

    Select Case UCase(statusVal)
        Case "VALID"
            SaveSetting REG_APP, REG_SECTION, REG_KEY, savedKey
            UnlockFeatureSheets
            UpdateSheetStatus savedKey, "TERVERIFIKASI - " & msgVal, devId & " (" & devName & ")", clientName, expDate, True
            KembaliKeDashboard
            MsgBox "Lisensi AHA MATH LAB aktif!" & vbCrLf & _
                   "Klien: " & IIf(clientName <> "", clientName, "-") & vbCrLf & _
                   "Status: " & msgVal & vbCrLf & _
                   "Perangkat: " & devName, vbInformation, "AHA MATH LAB"

        Case "LIMIT_REACHED"
            DeleteSettingSafe
            LockFeatureSheets
            UpdateSheetStatus savedKey, "DITOLAK (" & statusVal & ") - " & msgVal, devId & " (" & devName & ")", "-", "-", False
            MsgBox "Aktivasi Ditolak (" & statusVal & "):" & vbCrLf & msgVal & vbCrLf & vbCrLf & _
                   "Hubungi Admin AHA MATH LAB untuk reset slot perangkat.", vbCritical, "Batas Perangkat Tercapai"
            ThisWorkbook.Close SaveChanges:=False

        Case "BLOCKED", "EXPIRED", "INVALID"
            DeleteSettingSafe
            LockFeatureSheets
            UpdateSheetStatus savedKey, "DITOLAK (" & statusVal & ") - " & msgVal, devId & " (" & devName & ")", "-", "-", False
            MsgBox "Lisensi Tidak Berlaku (" & statusVal & "):" & vbCrLf & msgVal, vbCritical, "AHA MATH LAB"
            ThisWorkbook.Close SaveChanges:=False

        Case Else
            LockFeatureSheets
            UpdateSheetStatus savedKey, "RESPON TIDAK DIKENALI", devId & " (" & devName & ")", "-", "-", False
            MsgBox "Respon server tidak dikenali:" & vbCrLf & responseJson, vbExclamation, "AHA MATH LAB"
            ThisWorkbook.Close SaveChanges:=False
    End Select
End Sub

' Mengunci & menyembunyikan sheet AHA_MATH_LAB secara permanen (VeryHidden + Read-Only)
Public Sub ProtectAndHideLicenseSheet()
    On Error Resume Next
    Dim wsLic As Worksheet
    Set wsLic = ThisWorkbook.Sheets(SHEET_LICENSE)
    If wsLic Is Nothing Then Exit Sub

    ThisWorkbook.Unprotect SHEET_PROTECT_PASS
    wsLic.Visible = XL_VERY_HIDDEN
    wsLic.Protect SHEET_PROTECT_PASS, True, True, True, True
    ThisWorkbook.Protect SHEET_PROTECT_PASS, True, False
End Sub

' Membuka semua sheet fitur Math Lab saat lisensi valid (AHA_MATH_LAB tetap tersembunyi)
Private Sub UnlockFeatureSheets()
    On Error Resume Next
    Dim ws As Worksheet

    ThisWorkbook.Unprotect SHEET_PROTECT_PASS
    For Each ws In ThisWorkbook.Worksheets
        If ws.Name <> SHEET_LICENSE Then
            ws.Visible = XL_VISIBLE
        End If
    Next ws
    ProtectAndHideLicenseSheet
End Sub

' Menyembunyikan sheet fitur Math Lab saat lisensi tidak valid (Dashboard tetap tampil sebagai pengunci)
Private Sub LockFeatureSheets()
    On Error Resume Next
    Dim ws As Worksheet
    Dim wsDash As Worksheet

    ThisWorkbook.Unprotect SHEET_PROTECT_PASS
    Set wsDash = ThisWorkbook.Sheets(SHEET_DASHBOARD)
    If Not wsDash Is Nothing Then
        wsDash.Visible = XL_VISIBLE
        wsDash.Activate
    End If

    For Each ws In ThisWorkbook.Worksheets
        If ws.Name <> SHEET_DASHBOARD And ws.Name <> SHEET_LICENSE And ws.Name <> "VBA_Script" Then
            ws.Visible = XL_VERY_HIDDEN
        End If
    Next ws
    ProtectAndHideLicenseSheet
End Sub

' Memperbarui data di sheet tersembunyi AHA_MATH_LAB & ringkasannya di Dashboard
Private Sub UpdateSheetStatus(ByVal licKey As String, ByVal statusText As String, ByVal deviceInfo As String, ByVal clientName As String, ByVal expDate As String, ByVal isValid As Boolean)
    On Error Resume Next
    Dim wsLic As Worksheet
    Dim wsDash As Worksheet
    Dim nowStr As String

    nowStr = Format(Now, "yyyy-mm-dd hh:nn:ss")
    ThisWorkbook.Unprotect SHEET_PROTECT_PASS

    Set wsLic = ThisWorkbook.Sheets(SHEET_LICENSE)
    If Not wsLic Is Nothing Then
        wsLic.Unprotect SHEET_PROTECT_PASS
        wsLic.Range("C5").Value = licKey
        wsLic.Range("C6").Value = statusText
        wsLic.Range("C7").Value = deviceInfo
        wsLic.Range("C8").Value = nowStr
        wsLic.Range("C9").Value = IIf(clientName <> "", clientName, "-")
        wsLic.Range("C10").Value = IIf(expDate <> "", expDate, "Selamanya")

        If isValid Then
            wsLic.Range("C6").Interior.Color = RGB(236, 253, 245)
            wsLic.Range("C6").Font.Color = RGB(6, 95, 70)
            wsLic.Range("C6").Font.Bold = True
        Else
            wsLic.Range("C6").Interior.Color = RGB(254, 242, 242)
            wsLic.Range("C6").Font.Color = RGB(153, 27, 27)
            wsLic.Range("C6").Font.Bold = True
        End If

        wsLic.Cells.Locked = True
        wsLic.Visible = XL_VERY_HIDDEN
        wsLic.Protect SHEET_PROTECT_PASS, True, True, True, True
    End If

    Set wsDash = ThisWorkbook.Sheets(SHEET_DASHBOARD)
    If Not wsDash Is Nothing Then
        wsDash.Unprotect SHEET_PROTECT_PASS
        wsDash.Range("C13").Value = IIf(clientName <> "", clientName, "-")
        wsDash.Range("C14").Value = IIf(isValid, "AKTIF", "TERKUNCI")
        wsDash.Range("C15").Value = IIf(expDate <> "", expDate, "Selamanya")
        wsDash.Range("C16").Value = IIf(deviceInfo <> "", Left(deviceInfo, 24), "-")
        wsDash.Range("I2").Value = IIf(isValid, "LISENSI AKTIF | " & licKey, "LISENSI BELUM AKTIF")

        If isValid Then
            wsDash.Range("C14").Interior.Color = RGB(236, 253, 245)
            wsDash.Range("C14").Font.Color = RGB(6, 95, 70)
            wsDash.Range("I2:L3").Interior.Color = RGB(6, 95, 70)
            wsDash.Range("I2").Font.Color = RGB(255, 255, 255)
        Else
            wsDash.Range("C14").Interior.Color = RGB(254, 242, 242)
            wsDash.Range("C14").Font.Color = RGB(153, 27, 27)
            wsDash.Range("I2:L3").Interior.Color = RGB(153, 27, 27)
            wsDash.Range("I2").Font.Color = RGB(255, 255, 255)
        End If
        wsDash.Protect SHEET_PROTECT_PASS, True, True, True, True
    End If

    ThisWorkbook.Protect SHEET_PROTECT_PASS, True, False
End Sub

' ===================== MODE EDIT ADMIN (BUKA & EDIT SHEET / MENU) =====================
Public Sub BukaModeEditAdmin()
    Dim wsDash As Worksheet
    Dim wsLic As Worksheet
    Dim userInput As String
    Dim passInput As String
    Dim respJson As String
    Dim roleVal As String
    Dim msgVal As String

    Set wsDash = ThisWorkbook.Sheets(SHEET_DASHBOARD)
    Set wsLic = ThisWorkbook.Sheets(SHEET_LICENSE)

    If Not wsDash Is Nothing Then
        If Not wsDash.ProtectContents And (wsLic Is Nothing Or wsLic.Visible = XL_VISIBLE) Then
            If MsgBox("Mode Edit Admin sudah aktif. Apakah Anda ingin membuka panel Kelola Menu & Sheet?", vbYesNo + vbQuestion, "Mode Edit Admin") = vbYes Then
                KelolaMenuDashboardAdmin
            End If
            Exit Sub
        End If
    End If

    userInput = Trim(InputBox( _
        "MODE EDIT ADMIN AHA MATH LAB (" & APP_VERSION & ")" & vbCrLf & vbCrLf & _
        "Masukkan Username Akun Pengguna (Admin / Super Admin):" & vbCrLf & _
        "(Gunakan Username & Password yang sama dengan akun login aplikasi)", _
        "Login Mode Edit Sheet"))
    If userInput = "" Then Exit Sub

    passInput = Trim(InputBox( _
        "Masukkan Password untuk akun '" & userInput & "':" & vbCrLf & _
        "(Gunakan Password yang sama dengan akun pengguna di aplikasi)", _
        "Verifikasi Password Akun Pengguna"))
    If passInput = "" Then Exit Sub

    respJson = SendAdminLoginRequest(userInput, passInput)
    If respJson = "" Then
        MsgBox "Tidak dapat terhubung ke server akun pengguna AHA MATH LAB." & vbCrLf & _
               "Pastikan koneksi internet aktif untuk memverifikasi Username dan Password akun pengguna Anda.", _
               vbExclamation, "Koneksi Server Offline"
        Exit Sub
    End If

    If IsJsonSuccessTrue(respJson) Then
        roleVal = ExtractJsonValue(respJson, "role")
        If roleVal = "" Then roleVal = "Admin"
        ActivateAdminEditMode userInput & " - " & roleVal
    Else
        msgVal = ExtractJsonValue(respJson, "message")
        If msgVal = "" Then msgVal = "Username atau password akun pengguna tidak sesuai."
        MsgBox "Login Mode Edit Sheet ditolak: " & msgVal, vbCritical, "Akses Ditolak"
    End If
End Sub

Private Sub ActivateAdminEditMode(ByVal adminLabel As String)
    On Error Resume Next
    Dim ws As Worksheet
    Dim wsDash As Worksheet

    ThisWorkbook.Unprotect SHEET_PROTECT_PASS

    For Each ws In ThisWorkbook.Worksheets
        ws.Visible = XL_VISIBLE
        ws.Unprotect SHEET_PROTECT_PASS
        ws.Cells.Locked = False
    Next ws

    Set wsDash = ThisWorkbook.Sheets(SHEET_DASHBOARD)
    If Not wsDash Is Nothing Then
        wsDash.Range("I2").Value = "MODE ADMIN: " & UCase(adminLabel)
        wsDash.Range("I2:L3").Interior.Color = RGB(79, 70, 229)
        wsDash.Range("I2").Font.Color = RGB(255, 255, 255)
        wsDash.Activate
    End If

    MsgBox "Mode Edit Admin aktif (" & adminLabel & ")!" & vbCrLf & vbCrLf & _
           "1. Seluruh sheet (termasuk AHA_MATH_LAB & 5 sheet modul) telah ditampilkan & dibuka proteksinya." & vbCrLf & _
           "2. Anda bebas mengedit isi sel, rumus, teks/posisi tombol menu, maupun menambah/menghapus sheet." & vbCrLf & _
           "3. Klik 'Edit Menu / Tambah Sheet' untuk bantuan cepat atau 'Kunci Mode Pengguna' bila selesai.", _
           vbInformation, "Mode Admin Aktif"
End Sub

Public Sub KelolaMenuDashboardAdmin()
    Dim wsDash As Worksheet
    Dim choice As String

    Set wsDash = ThisWorkbook.Sheets(SHEET_DASHBOARD)
    If Not wsDash Is Nothing Then
        If wsDash.ProtectContents Then
            BukaModeEditAdmin
            If wsDash.ProtectContents Then Exit Sub
        End If
    End If

    choice = Trim(InputBox( _
        "KELOLA MENU & SHEET ADMIN (AHA MATH LAB)" & vbCrLf & vbCrLf & _
        "1 = Tambah Sheet Modul Baru + Tombol Menu di Dashboard" & vbCrLf & _
        "2 = Ubah Label / Nama Tombol Menu di Dashboard" & vbCrLf & _
        "3 = Ubah Nama Sheet yang Ada" & vbCrLf & _
        "4 = Tampilkan & Buka Proteksi Semua Sheet" & vbCrLf & _
        "5 = Kunci Kembali ke Mode Pengguna" & vbCrLf & vbCrLf & _
        "Masukkan angka pilihan (1 - 5):", _
        "Panel Kelola Menu & Sheet"))

    Select Case choice
        Case "1"
            TambahSheetDanMenuBaru
        Case "2"
            EditLabelMenuDashboard
        Case "3"
            UbahNamaSheetAdmin
        Case "4"
            ActivateAdminEditMode "Admin"
        Case "5"
            KunciKembaliModeUser
    End Select
End Sub

Private Sub TambahSheetDanMenuBaru()
    On Error GoTo ErrCreate
    Dim sheetName As String
    Dim menuLabel As String
    Dim newWs As Worksheet
    Dim wsDash As Worksheet
    Dim targetRow As Long
    Dim targetRange As Range
    Dim shp As Shape
    Dim backBtn As Shape

    sheetName = Trim(InputBox("Masukkan nama Sheet baru (maks. 31 karakter, contoh: 6_Quiz_Math):", "Tambah Sheet Baru"))
    If sheetName = "" Then Exit Sub
    sheetName = Left(Replace(Replace(Replace(Replace(Replace(Replace(Replace(sheetName, "/", "_"), "\\", "_"), "?", ""), "*", ""), "[", "("), "]", ")"), ":", "-"), 31)

    On Error Resume Next
    Set newWs = ThisWorkbook.Sheets(sheetName)
    On Error GoTo ErrCreate
    If Not newWs Is Nothing Then
        MsgBox "Sheet dengan nama '" & sheetName & "' sudah ada.", vbExclamation, "Duplikat Sheet"
        Exit Sub
    End If

    menuLabel = Trim(InputBox("Masukkan label tombol menu di Dashboard (contoh: 6. Quiz Math):", "Label Menu Dashboard", sheetName))
    If menuLabel = "" Then menuLabel = sheetName

    ThisWorkbook.Unprotect SHEET_PROTECT_PASS
    Set newWs = ThisWorkbook.Worksheets.Add(, ThisWorkbook.Sheets(ThisWorkbook.Sheets.Count))
    newWs.Name = sheetName
    newWs.Tab.Color = RGB(37, 99, 235)
    newWs.Columns("A").ColumnWidth = 3
    newWs.Columns("B").ColumnWidth = 24
    newWs.Columns("C").ColumnWidth = 22
    newWs.Columns("D").ColumnWidth = 22
    newWs.Columns("E").ColumnWidth = 22
    newWs.Columns("F").ColumnWidth = 22
    newWs.Columns("G").ColumnWidth = 22
    newWs.Rows(2).RowHeight = 28
    newWs.Range("B2:F2").Merge
    newWs.Range("B2").Value = UCase(menuLabel)
    newWs.Range("B2:F2").Interior.Color = RGB(15, 23, 42)
    newWs.Range("B2").Font.Name = "Segoe UI"
    newWs.Range("B2").Font.Size = 12
    newWs.Range("B2").Font.Bold = True
    newWs.Range("B2").Font.Color = RGB(255, 255, 255)

    Set backBtn = newWs.Shapes.AddShape(5, newWs.Range("G2").Left + 3, newWs.Range("G2").Top + 2, newWs.Range("G2").Width - 6, newWs.Range("G2").Height - 4)
    backBtn.Fill.Visible = -1
    backBtn.Fill.Solid
    backBtn.Fill.ForeColor.RGB = RGB(29, 78, 216)
    backBtn.Line.Visible = 0
    backBtn.TextFrame.Characters.Text = "<- Kembali ke Dashboard"
    backBtn.TextFrame.Characters.Font.Name = "Segoe UI"
    backBtn.TextFrame.Characters.Font.Size = 9.5
    backBtn.TextFrame.Characters.Font.Bold = True
    backBtn.TextFrame.Characters.Font.Color = RGB(255, 255, 255)
    backBtn.TextFrame.HorizontalAlignment = -4108
    backBtn.TextFrame.VerticalAlignment = -4108
    backBtn.OnAction = "KembaliKeDashboard"

    Set wsDash = ThisWorkbook.Sheets(SHEET_DASHBOARD)
    If Not wsDash Is Nothing Then
        targetRow = 24
        Do While Trim(CStr(wsDash.Cells(targetRow, 2).Value)) <> "" And targetRow < 60
            targetRow = targetRow + 1
        Loop
        wsDash.Rows(targetRow).RowHeight = 25
        wsDash.Cells(targetRow, 2).Value = "Menu: " & sheetName
        wsDash.Cells(targetRow, 2).Font.Color = RGB(241, 245, 249)
        Set targetRange = wsDash.Range(wsDash.Cells(targetRow, 2), wsDash.Cells(targetRow, 3))

        Set shp = wsDash.Shapes.AddShape(5, targetRange.Left + 3, targetRange.Top + 2, targetRange.Width - 6, targetRange.Height - 4)
        shp.Fill.Visible = -1
        shp.Fill.Solid
        shp.Fill.ForeColor.RGB = RGB(29, 78, 216)
        shp.Line.Visible = 0
        shp.TextFrame.Characters.Text = menuLabel
        shp.TextFrame.Characters.Font.Name = "Segoe UI"
        shp.TextFrame.Characters.Font.Size = 9.5
        shp.TextFrame.Characters.Font.Bold = True
        shp.TextFrame.Characters.Font.Color = RGB(255, 255, 255)
        shp.TextFrame.HorizontalAlignment = -4108
        shp.TextFrame.VerticalAlignment = -4108
        shp.OnAction = "'BukaSheetDinamis """ & Replace(sheetName, """", """""") & """'"
    End If

    newWs.Activate
    MsgBox "Sheet '" & sheetName & "' dan tombol menu '" & menuLabel & "' di Dashboard berhasil dibuat!", vbInformation, "Berhasil"
    Exit Sub
ErrCreate:
    MsgBox "Gagal membuat sheet baru: " & Err.Description, vbCritical, "AHA MATH LAB"
End Sub

Private Sub EditLabelMenuDashboard()
    On Error GoTo ErrEditMenu
    Dim wsDash As Worksheet
    Dim shp As Shape
    Dim btnNames() As String
    Dim btnCount As Long
    Dim listTxt As String
    Dim pickStr As String
    Dim pickIdx As Long
    Dim newText As String

    Set wsDash = ThisWorkbook.Sheets(SHEET_DASHBOARD)
    If wsDash Is Nothing Then Exit Sub

    btnCount = 0
    listTxt = ""
    For Each shp In wsDash.Shapes
        If shp.OnAction <> "" Then
            btnCount = btnCount + 1
            ReDim Preserve btnNames(1 To btnCount)
            btnNames(btnCount) = shp.Name
            listTxt = listTxt & btnCount & ". " & shp.TextFrame.Characters.Text & vbCrLf
        End If
    Next shp

    If btnCount = 0 Then
        MsgBox "Tidak ada tombol menu pada sheet Dashboard.", vbInformation, "Info"
        Exit Sub
    End If

    pickStr = Trim(InputBox("Pilih nomor tombol menu yang ingin diubah teksnya:" & vbCrLf & vbCrLf & listTxt, "Edit Label Tombol Menu"))
    If pickStr = "" Or Not IsNumeric(pickStr) Then Exit Sub
    pickIdx = CLng(pickStr)
    If pickIdx < 1 Or pickIdx > btnCount Then Exit Sub

    Set shp = wsDash.Shapes(btnNames(pickIdx))
    newText = Trim(InputBox("Masukkan teks label baru:", "Ubah Teks Menu", shp.TextFrame.Characters.Text))
    If newText = "" Then Exit Sub

    shp.TextFrame.Characters.Text = newText
    MsgBox "Label menu berhasil diubah menjadi '" & newText & "'.", vbInformation, "Menu Diperbarui"
    Exit Sub
ErrEditMenu:
    MsgBox "Gagal mengubah label menu: " & Err.Description, vbCritical, "AHA MATH LAB"
End Sub

Private Sub UbahNamaSheetAdmin()
    On Error GoTo ErrRename
    Dim i As Long
    Dim listTxt As String
    Dim pickStr As String
    Dim pickIdx As Long
    Dim oldName As String
    Dim newName As String

    listTxt = ""
    For i = 1 To ThisWorkbook.Worksheets.Count
        listTxt = listTxt & i & ". " & ThisWorkbook.Worksheets(i).Name & vbCrLf
    Next i

    pickStr = Trim(InputBox("Pilih nomor sheet yang ingin diubah namanya:" & vbCrLf & vbCrLf & listTxt, "Ubah Nama Sheet"))
    If pickStr = "" Or Not IsNumeric(pickStr) Then Exit Sub
    pickIdx = CLng(pickStr)
    If pickIdx < 1 Or pickIdx > ThisWorkbook.Worksheets.Count Then Exit Sub

    oldName = ThisWorkbook.Worksheets(pickIdx).Name
    If oldName = SHEET_DASHBOARD Or oldName = SHEET_LICENSE Then
        If MsgBox("Sheet '" & oldName & "' dipakai oleh macro sistem. Tetap ubah namanya?", vbYesNo + vbExclamation, "Konfirmasi") <> vbYes Then
            Exit Sub
        End If
    End If

    newName = Trim(InputBox("Masukkan nama baru untuk sheet '" & oldName & "':", "Nama Sheet Baru", oldName))
    If newName = "" Or newName = oldName Then Exit Sub

    ThisWorkbook.Unprotect SHEET_PROTECT_PASS
    ThisWorkbook.Worksheets(pickIdx).Name = Left(newName, 31)
    MsgBox "Nama sheet diubah menjadi '" & ThisWorkbook.Worksheets(pickIdx).Name & "'.", vbInformation, "Berhasil"
    Exit Sub
ErrRename:
    MsgBox "Gagal mengubah nama sheet: " & Err.Description, vbCritical, "AHA MATH LAB"
End Sub

Public Sub KunciKembaliModeUser()
    On Error Resume Next
    Dim wsDash As Worksheet
    Dim savedKey As String

    ThisWorkbook.Unprotect SHEET_PROTECT_PASS
    ProtectAndHideLicenseSheet

    Set wsDash = ThisWorkbook.Sheets(SHEET_DASHBOARD)
    If Not wsDash Is Nothing Then
        savedKey = Trim(GetSetting(REG_APP, REG_SECTION, REG_KEY, ""))
        If savedKey <> "" Then
            wsDash.Range("I2").Value = "LISENSI AKTIF | " & savedKey
            wsDash.Range("I2:L3").Interior.Color = RGB(6, 95, 70)
        Else
            wsDash.Range("I2").Value = "LISENSI BELUM AKTIF"
            wsDash.Range("I2:L3").Interior.Color = RGB(30, 41, 59)
        End If
        wsDash.Range("I2").Font.Color = RGB(255, 255, 255)
        wsDash.Protect SHEET_PROTECT_PASS, True, True, True, True
        wsDash.Activate
    End If

    ThisWorkbook.Protect SHEET_PROTECT_PASS, True, False
    MsgBox "Mode Pengguna diaktifkan kembali. Sheet AHA_MATH_LAB disembunyikan (VeryHidden) dan tata letak Dashboard dikunci.", _
           vbInformation, "Mode Pengguna Aktif"
End Sub

Public Sub BukaSheetDinamis(ByVal targetSheet As String)
    BukaSheetModul targetSheet
End Sub

' ===================== NAVIGASI MODUL APLIKASI DASHBOARD =====================
Public Sub KembaliKeDashboard()
    On Error Resume Next
    ThisWorkbook.Sheets(SHEET_DASHBOARD).Activate
    ThisWorkbook.Sheets(SHEET_DASHBOARD).Range("E5").Select
End Sub

Public Sub BukaModulBankSoal()
    BukaSheetModul "1_Bank_Soal"
End Sub

Public Sub BukaModulAljabar()
    BukaSheetModul "2_Kalkulator_Aljabar"
End Sub

Public Sub BukaModulGeometri()
    BukaSheetModul "3_Geometri_Visual"
End Sub

Public Sub BukaModulStatistika()
    BukaSheetModul "4_Statistika_Data"
End Sub

Public Sub BukaModulLaporan()
    BukaSheetModul "5_Laporan_Nilai"
End Sub

Private Sub BukaSheetModul(ByVal sheetName As String)
    On Error GoTo ErrOpen
    Dim ws As Worksheet
    Set ws = ThisWorkbook.Sheets(sheetName)
    If ws.Visible <> XL_VISIBLE Then
        MsgBox "Modul ini terkunci. Aktifkan lisensi AHA MATH LAB atau masuk Mode Edit Admin terlebih dahulu.", vbExclamation, "Akses Terkunci"
        Exit Sub
    End If
    ws.Activate
    ws.Range("B5").Select
    Exit Sub
ErrOpen:
    MsgBox "Sheet modul '" & sheetName & "' tidak ditemukan.", vbExclamation, "AHA MATH LAB"
End Sub

' Mengambil Hardware ID unik perangkat Windows (UUID Motherboard / Fallback Nama PC)
Public Function GetHardwareID() As String
    On Error GoTo FallbackHW
    Dim objWMI As Object
    Dim colItems As Object
    Dim objItem As Object
    Dim uuid As String

    Set objWMI = GetObject("winmgmts:{impersonationLevel=impersonate}!\\\\.\\root\\cimv2")
    Set colItems = objWMI.ExecQuery("Select UUID from Win32_ComputerSystemProduct")

    For Each objItem In colItems
        uuid = Trim(CStr(objItem.UUID))
        If uuid <> "" And uuid <> "FFFFFFFF-FFFF-FFFF-FFFF-FFFFFFFFFFFF" Then
            GetHardwareID = "WIN-" & Left(Replace(uuid, "-", ""), 12)
            Exit Function
        End If
    Next objItem

FallbackHW:
    GetHardwareID = "PC-" & UCase(Environ("COMPUTERNAME")) & "-" & UCase(Environ("USERNAME"))
End Function

' Helper HTTP GET dengan fallback ServerXMLHTTP -> XMLHTTP agar andal di berbagai jaringan Windows
Private Function HttpGetText(ByVal reqUrl As String) As String
    Dim http As Object

    On Error Resume Next
    Set http = CreateObject("MSXML2.ServerXMLHTTP.6.0")
    If Not http Is Nothing Then
        http.setTimeouts 5000, 5000, 10000, 10000
        http.Open "GET", reqUrl, False
        http.setRequestHeader "Accept", "application/json"
        http.send
        If Err.Number = 0 And http.Status = 200 Then
            HttpGetText = http.responseText
            Exit Function
        End If
    End If
    Err.Clear

    Set http = CreateObject("MSXML2.XMLHTTP")
    If Not http Is Nothing Then
        http.Open "GET", reqUrl, False
        http.setRequestHeader "Accept", "application/json"
        http.send
        If Err.Number = 0 And http.Status = 200 Then
            HttpGetText = http.responseText
            Exit Function
        End If
    End If
    On Error GoTo 0

    HttpGetText = ""
End Function

' Mengirim HTTP GET ke Endpoint verify Google Apps Script
Private Function SendVerifyRequest(ByVal licKey As String, ByVal devId As String, ByVal devName As String) As String
    Dim reqUrl As String

    reqUrl = WEB_APP_URL & _
             "?action=verify" & _
             "&key=" & UrlEncode(licKey) & _
             "&dev_id=" & UrlEncode(devId) & _
             "&dev_name=" & UrlEncode(devName)

    SendVerifyRequest = HttpGetText(reqUrl)
End Function

' Mengirim HTTP GET ke Endpoint login Google Apps Script untuk verifikasi akun pengguna di Mode Edit Admin
Private Function SendAdminLoginRequest(ByVal adminUser As String, ByVal adminPass As String) As String
    Dim reqUrl As String

    reqUrl = WEB_APP_URL & _
             "?action=login" & _
             "&username=" & UrlEncode(adminUser) & _
             "&password=" & UrlEncode(adminPass)

    SendAdminLoginRequest = HttpGetText(reqUrl)
End Function

Private Function IsJsonSuccessTrue(ByVal jsonText As String) As Boolean
    Dim compact As String
    compact = Replace(Replace(Replace(jsonText, " ", ""), vbCr, ""), vbLf, "")
    IsJsonSuccessTrue = (InStr(1, compact, """success"":true", vbTextCompare) > 0)
End Function

' Parser JSON sederhana tanpa library eksternal
Private Function ExtractJsonValue(ByVal jsonText As String, ByVal fieldName As String) As String
    Dim pattern As String
    Dim posStart As Long
    Dim posQuote1 As Long
    Dim posQuote2 As Long

    pattern = """" & fieldName & """"
    posStart = InStr(1, jsonText, pattern, vbTextCompare)
    If posStart = 0 Then Exit Function

    posStart = InStr(posStart + Len(pattern), jsonText, ":")
    If posStart = 0 Then Exit Function

    posQuote1 = InStr(posStart, jsonText, """")
    If posQuote1 = 0 Then Exit Function

    posQuote2 = InStr(posQuote1 + 1, jsonText, """")
    If posQuote2 = 0 Then Exit Function

    ExtractJsonValue = Mid(jsonText, posQuote1 + 1, posQuote2 - posQuote1 - 1)
End Function

Private Function UrlEncode(ByVal txt As String) As String
    Dim i As Long
    Dim ch As String
    Dim code As Long
    Dim outStr As String

    For i = 1 To Len(txt)
        ch = Mid(txt, i, 1)
        code = AscW(ch)
        If (code >= 48 And code <= 57) Or (code >= 65 And code <= 90) Or (code >= 97 And code <= 122) Or ch = "-" Or ch = "_" Or ch = "." Then
            outStr = outStr & ch
        ElseIf ch = " " Then
            outStr = outStr & "%20"
        Else
            outStr = outStr & "%" & Right("0" & Hex(code And &HFF), 2)
        End If
    Next i
    UrlEncode = outStr
End Function

' Jalankan macro ini bila ingin menghapus cache kode lisensi di PC ini
Public Sub ResetLisensiLokalVBA()
    DeleteSettingSafe
    UpdateSheetStatus "(Direset)", "CACHE LOKAL DIHAPUS", "-", "-", "-", False
    MsgBox "Cache kode lisensi lokal AHA MATH LAB berhasil dihapus.", vbInformation, "Reset Selesai"
End Sub

Private Sub DeleteSettingSafe()
    On Error Resume Next
    DeleteSetting REG_APP, REG_SECTION, REG_KEY
End Sub
`;
}

/**
 * Menghasilkan file Excel (.xls) bertema AHA MATH LAB:
 * - Sheet pengganti utama: Dashboard (tampilan aplikasi modern berisi 5 fitur Math Lab)
 * - 5 Sheet fitur Math Lab siap pakai (Bank Soal, Aljabar, Geometri, Statistika, Laporan Nilai)
 * - Sheet AHA_MATH_LAB: disembunyikan (SheetVeryHidden) & diproteksi (ProtectContents)
 * - Sheet VBA_Script: kode VBA siap salin untuk aktivasi macro
 */
export function downloadExcelStarterWithVba(gasWebAppUrl: string): void {
  const safeUrl =
    gasWebAppUrl.trim() ||
    'https://script.google.com/macros/s/AKfycbyGuu98I4hx1a7DGMiAd5F8tRYpBZqk7uS5iNppepHD8gIlEa3g8xyvXeCswNr65HMpCQ/exec';
  const vbaLines = buildVbaScript(safeUrl).split(/\r?\n/);

  const esc = (s: string) =>
    s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

  const dashboardRows = `
   <Row ss:Height="10"><Cell ss:MergeAcross="11" ss:StyleID="AppBg"><Data ss:Type="String"></Data></Cell></Row>
   <Row ss:Height="28">
    <Cell ss:StyleID="AppBg"><Data ss:Type="String"></Data></Cell>
    <Cell ss:MergeAcross="6" ss:StyleID="TopBarTitle"><Data ss:Type="String">AHA MATH LAB — Aplikasi Matematika &amp; Evaluasi Belajar (v1.8.0)</Data></Cell>
    <Cell ss:MergeAcross="3" ss:StyleID="TopBarBadgePending" ss:Formula="=IF(AHA_MATH_LAB!C6=&quot;BELUM DIVERIFIKASI&quot;,&quot;STATUS: BELUM AKTIF&quot;,&quot;STATUS: &quot;&amp;AHA_MATH_LAB!C6)"><Data ss:Type="String">STATUS: BELUM AKTIF</Data></Cell>
   </Row>
   <Row ss:Height="20">
    <Cell ss:StyleID="AppBg"><Data ss:Type="String"></Data></Cell>
    <Cell ss:MergeAcross="6" ss:StyleID="TopBarSub"><Data ss:Type="String">Dashboard Terpadu 5 Modul Utama · Lisensi Terproteksi Google Sheets &amp; Hardware ID</Data></Cell>
    <Cell ss:MergeAcross="3" ss:StyleID="TopBarBadgeSub"><Data ss:Type="String">Sheet AHA_MATH_LAB Tersembunyi &amp; Terproteksi</Data></Cell>
   </Row>
   <Row ss:Height="12"><Cell ss:MergeAcross="11" ss:StyleID="AppBg"><Data ss:Type="String"></Data></Cell></Row>

   <Row ss:Height="24">
    <Cell ss:StyleID="AppBg"><Data ss:Type="String"></Data></Cell>
    <Cell ss:MergeAcross="1" ss:StyleID="SideHeader"><Data ss:Type="String">MENU NAVIGASI</Data></Cell>
    <Cell ss:StyleID="AppBg"><Data ss:Type="String"></Data></Cell>
    <Cell ss:MergeAcross="7" ss:StyleID="WelcomeTitle"><Data ss:Type="String">Selamat Datang di Workspace Aplikasi AHA MATH LAB</Data></Cell>
   </Row>
   <Row ss:Height="22">
    <Cell ss:StyleID="AppBg"><Data ss:Type="String"></Data></Cell>
    <Cell ss:MergeAcross="1" ss:StyleID="SideNav" ss:HRef="#'1_Bank_Soal'!A1"><Data ss:Type="String">1. Bank Soal &amp; Latihan</Data></Cell>
    <Cell ss:StyleID="AppBg"><Data ss:Type="String"></Data></Cell>
    <Cell ss:MergeAcross="7" ss:StyleID="WelcomeSub"><Data ss:Type="String">Pilih salah satu dari 5 modul Math Lab di bawah ini untuk bekerja. Klik menu di samping atau kartu modul untuk berpindah halaman.</Data></Cell>
   </Row>
   <Row ss:Height="22">
    <Cell ss:StyleID="AppBg"><Data ss:Type="String"></Data></Cell>
    <Cell ss:MergeAcross="1" ss:StyleID="SideNav" ss:HRef="#'2_Kalkulator_Aljabar'!A1"><Data ss:Type="String">2. Kalkulator Aljabar</Data></Cell>
    <Cell ss:StyleID="AppBg"><Data ss:Type="String"></Data></Cell>
    <Cell ss:MergeAcross="7" ss:StyleID="AppBg"><Data ss:Type="String"></Data></Cell>
   </Row>
   <Row ss:Height="22">
    <Cell ss:StyleID="AppBg"><Data ss:Type="String"></Data></Cell>
    <Cell ss:MergeAcross="1" ss:StyleID="SideNav" ss:HRef="#'3_Geometri_Visual'!A1"><Data ss:Type="String">3. Geometri &amp; Ruang</Data></Cell>
    <Cell ss:StyleID="AppBg"><Data ss:Type="String"></Data></Cell>
    <Cell ss:MergeAcross="1" ss:StyleID="KpiLabel"><Data ss:Type="String">MODUL TERSEDIA</Data></Cell>
    <Cell ss:StyleID="AppBg"><Data ss:Type="String"></Data></Cell>
    <Cell ss:MergeAcross="1" ss:StyleID="KpiLabel"><Data ss:Type="String">BATAS PERANGKAT</Data></Cell>
    <Cell ss:StyleID="AppBg"><Data ss:Type="String"></Data></Cell>
    <Cell ss:MergeAcross="1" ss:StyleID="KpiLabel"><Data ss:Type="String">KEAMANAN SHEET</Data></Cell>
   </Row>
   <Row ss:Height="26">
    <Cell ss:StyleID="AppBg"><Data ss:Type="String"></Data></Cell>
    <Cell ss:MergeAcross="1" ss:StyleID="SideNav" ss:HRef="#'4_Statistika_Data'!A1"><Data ss:Type="String">4. Statistika &amp; Data</Data></Cell>
    <Cell ss:StyleID="AppBg"><Data ss:Type="String"></Data></Cell>
    <Cell ss:MergeAcross="1" ss:StyleID="KpiValueBlue"><Data ss:Type="String">5 Fitur Math Lab</Data></Cell>
    <Cell ss:StyleID="AppBg"><Data ss:Type="String"></Data></Cell>
    <Cell ss:MergeAcross="1" ss:StyleID="KpiValueDark"><Data ss:Type="String">Maks. 2 Perangkat</Data></Cell>
    <Cell ss:StyleID="AppBg"><Data ss:Type="String"></Data></Cell>
    <Cell ss:MergeAcross="1" ss:StyleID="KpiValueGreen"><Data ss:Type="String">VeryHidden + Lock</Data></Cell>
   </Row>
   <Row ss:Height="22">
    <Cell ss:StyleID="AppBg"><Data ss:Type="String"></Data></Cell>
    <Cell ss:MergeAcross="1" ss:StyleID="SideNav" ss:HRef="#'5_Laporan_Nilai'!A1"><Data ss:Type="String">5. Laporan &amp; Nilai</Data></Cell>
    <Cell ss:StyleID="AppBg"><Data ss:Type="String"></Data></Cell>
    <Cell ss:MergeAcross="7" ss:StyleID="AppBg"><Data ss:Type="String"></Data></Cell>
   </Row>
   <Row ss:Height="10"><Cell ss:MergeAcross="11" ss:StyleID="AppBg"><Data ss:Type="String"></Data></Cell></Row>

   <Row ss:Height="24">
    <Cell ss:StyleID="AppBg"><Data ss:Type="String"></Data></Cell>
    <Cell ss:MergeAcross="1" ss:StyleID="SideHeader"><Data ss:Type="String">INFO LISENSI AKTIF</Data></Cell>
    <Cell ss:StyleID="AppBg"><Data ss:Type="String"></Data></Cell>
    <Cell ss:MergeAcross="7" ss:StyleID="SectionBar"><Data ss:Type="String">5 FITUR UTAMA AHA MATH LAB — PELUNCUR MODUL</Data></Cell>
   </Row>

   <Row ss:Height="22">
    <Cell ss:StyleID="AppBg"><Data ss:Type="String"></Data></Cell>
    <Cell ss:StyleID="SideInfoKey"><Data ss:Type="String">Klien</Data></Cell>
    <Cell ss:StyleID="SideInfoVal" ss:Formula="=AHA_MATH_LAB!C9"><Data ss:Type="String">-</Data></Cell>
    <Cell ss:StyleID="AppBg"><Data ss:Type="String"></Data></Cell>
    <Cell ss:MergeAcross="1" ss:StyleID="CardTitle"><Data ss:Type="String">1. Bank Soal</Data></Cell>
    <Cell ss:StyleID="AppBg"><Data ss:Type="String"></Data></Cell>
    <Cell ss:MergeAcross="1" ss:StyleID="CardTitle"><Data ss:Type="String">2. Kalkulator Aljabar</Data></Cell>
    <Cell ss:StyleID="AppBg"><Data ss:Type="String"></Data></Cell>
    <Cell ss:MergeAcross="1" ss:StyleID="CardTitle"><Data ss:Type="String">3. Geometri Visual</Data></Cell>
   </Row>
   <Row ss:Height="24">
    <Cell ss:StyleID="AppBg"><Data ss:Type="String"></Data></Cell>
    <Cell ss:StyleID="SideInfoKey"><Data ss:Type="String">Status</Data></Cell>
    <Cell ss:StyleID="SideInfoStatus" ss:Formula="=AHA_MATH_LAB!C6"><Data ss:Type="String">BELUM DIVERIFIKASI</Data></Cell>
    <Cell ss:StyleID="AppBg"><Data ss:Type="String"></Data></Cell>
    <Cell ss:MergeAcross="1" ss:StyleID="CardDesc"><Data ss:Type="String">Kumpulan soal matematika terstruktur &amp; skor</Data></Cell>
    <Cell ss:StyleID="AppBg"><Data ss:Type="String"></Data></Cell>
    <Cell ss:MergeAcross="1" ss:StyleID="CardDesc"><Data ss:Type="String">Hitung persamaan kuadrat, diskriminan &amp; akar</Data></Cell>
    <Cell ss:StyleID="AppBg"><Data ss:Type="String"></Data></Cell>
    <Cell ss:MergeAcross="1" ss:StyleID="CardDesc"><Data ss:Type="String">Luas, keliling &amp; volume bangun datar/ruang</Data></Cell>
   </Row>
   <Row ss:Height="24">
    <Cell ss:StyleID="AppBg"><Data ss:Type="String"></Data></Cell>
    <Cell ss:StyleID="SideInfoKey"><Data ss:Type="String">Berlaku</Data></Cell>
    <Cell ss:StyleID="SideInfoVal" ss:Formula="=AHA_MATH_LAB!C10"><Data ss:Type="String">-</Data></Cell>
    <Cell ss:StyleID="AppBg"><Data ss:Type="String"></Data></Cell>
    <Cell ss:MergeAcross="1" ss:StyleID="CardBtn" ss:HRef="#'1_Bank_Soal'!A1"><Data ss:Type="String">Buka Bank Soal →</Data></Cell>
    <Cell ss:StyleID="AppBg"><Data ss:Type="String"></Data></Cell>
    <Cell ss:MergeAcross="1" ss:StyleID="CardBtn" ss:HRef="#'2_Kalkulator_Aljabar'!A1"><Data ss:Type="String">Buka Aljabar →</Data></Cell>
    <Cell ss:StyleID="AppBg"><Data ss:Type="String"></Data></Cell>
    <Cell ss:MergeAcross="1" ss:StyleID="CardBtn" ss:HRef="#'3_Geometri_Visual'!A1"><Data ss:Type="String">Buka Geometri →</Data></Cell>
   </Row>

   <Row ss:Height="22">
    <Cell ss:StyleID="AppBg"><Data ss:Type="String"></Data></Cell>
    <Cell ss:StyleID="SideInfoKey"><Data ss:Type="String">Perangkat</Data></Cell>
    <Cell ss:StyleID="SideInfoVal" ss:Formula="=AHA_MATH_LAB!C7"><Data ss:Type="String">-</Data></Cell>
    <Cell ss:StyleID="AppBg"><Data ss:Type="String"></Data></Cell>
    <Cell ss:MergeAcross="7" ss:StyleID="AppBg"><Data ss:Type="String"></Data></Cell>
   </Row>

   <Row ss:Height="22">
    <Cell ss:StyleID="AppBg"><Data ss:Type="String"></Data></Cell>
    <Cell ss:MergeAcross="1" ss:StyleID="SideNote"><Data ss:Type="String">Tab AHA_MATH_LAB disembunyikan &amp; dikunci.</Data></Cell>
    <Cell ss:StyleID="AppBg"><Data ss:Type="String"></Data></Cell>
    <Cell ss:MergeAcross="1" ss:StyleID="CardTitle"><Data ss:Type="String">4. Statistika Data</Data></Cell>
    <Cell ss:StyleID="AppBg"><Data ss:Type="String"></Data></Cell>
    <Cell ss:MergeAcross="1" ss:StyleID="CardTitle"><Data ss:Type="String">5. Laporan Nilai</Data></Cell>
    <Cell ss:StyleID="AppBg"><Data ss:Type="String"></Data></Cell>
    <Cell ss:MergeAcross="1" ss:StyleID="CardTitleDark"><Data ss:Type="String">Proteksi Lisensi VBA</Data></Cell>
   </Row>
   <Row ss:Height="24">
    <Cell ss:StyleID="AppBg"><Data ss:Type="String"></Data></Cell>
    <Cell ss:MergeAcross="1" ss:StyleID="SideNote"><Data ss:Type="String">Gunakan Generator .XLSM untuk tombol macro 1-klik.</Data></Cell>
    <Cell ss:StyleID="AppBg"><Data ss:Type="String"></Data></Cell>
    <Cell ss:MergeAcross="1" ss:StyleID="CardDesc"><Data ss:Type="String">Mean, median, min, max &amp; simpangan baku</Data></Cell>
    <Cell ss:StyleID="AppBg"><Data ss:Type="String"></Data></Cell>
    <Cell ss:MergeAcross="1" ss:StyleID="CardDesc"><Data ss:Type="String">Rekap tugas, UTS, UAS &amp; predikat otomatis</Data></Cell>
    <Cell ss:StyleID="AppBg"><Data ss:Type="String"></Data></Cell>
    <Cell ss:MergeAcross="1" ss:StyleID="CardDesc"><Data ss:Type="String">Sheet AHA_MATH_LAB tersembunyi &amp; Read-Only</Data></Cell>
   </Row>
   <Row ss:Height="24">
    <Cell ss:StyleID="AppBg"><Data ss:Type="String"></Data></Cell>
    <Cell ss:MergeAcross="1" ss:StyleID="AppBg"><Data ss:Type="String"></Data></Cell>
    <Cell ss:StyleID="AppBg"><Data ss:Type="String"></Data></Cell>
    <Cell ss:MergeAcross="1" ss:StyleID="CardBtn" ss:HRef="#'4_Statistika_Data'!A1"><Data ss:Type="String">Buka Statistika →</Data></Cell>
    <Cell ss:StyleID="AppBg"><Data ss:Type="String"></Data></Cell>
    <Cell ss:MergeAcross="1" ss:StyleID="CardBtn" ss:HRef="#'5_Laporan_Nilai'!A1"><Data ss:Type="String">Buka Laporan →</Data></Cell>
    <Cell ss:StyleID="AppBg"><Data ss:Type="String"></Data></Cell>
    <Cell ss:MergeAcross="1" ss:StyleID="CardBtnDark" ss:HRef="#'VBA_Script'!A1"><Data ss:Type="String">Lihat Script VBA →</Data></Cell>
   </Row>
   <Row ss:Height="10"><Cell ss:MergeAcross="11" ss:StyleID="AppBg"><Data ss:Type="String"></Data></Cell></Row>
   <Row ss:Height="24">
    <Cell ss:StyleID="AppBg"><Data ss:Type="String"></Data></Cell>
    <Cell ss:MergeAcross="1" ss:StyleID="SideHeader"><Data ss:Type="String">KONTROL ADMIN (.XLSM)</Data></Cell>
    <Cell ss:StyleID="AppBg"><Data ss:Type="String"></Data></Cell>
    <Cell ss:MergeAcross="7" ss:StyleID="WelcomeSub"><Data ss:Type="String">Di file .XLSM (via Generator VBA), Admin dapat mengklik Mode Edit Admin / ketik ADMIN untuk membuka &amp; mengedit seluruh sheet dan menu Dashboard.</Data></Cell>
   </Row>`;

  const module1Rows = `
   <Row ss:Height="10"><Cell ss:MergeAcross="6" ss:StyleID="AppBg"><Data ss:Type="String"></Data></Cell></Row>
   <Row ss:Height="28">
    <Cell ss:StyleID="AppBg"><Data ss:Type="String"></Data></Cell>
    <Cell ss:MergeAcross="4" ss:StyleID="TopBarTitle"><Data ss:Type="String">MODUL 1 — BANK SOAL &amp; LATIHAN MATEMATIKA</Data></Cell>
    <Cell ss:StyleID="CardBtn" ss:HRef="#'Dashboard'!A1"><Data ss:Type="String">← Kembali ke Dashboard</Data></Cell>
   </Row>
   <Row ss:Height="10"><Cell ss:MergeAcross="6" ss:StyleID="AppBg"><Data ss:Type="String"></Data></Cell></Row>
   <Row ss:Height="24">
    <Cell ss:StyleID="AppBg"><Data ss:Type="String"></Data></Cell>
    <Cell ss:StyleID="TableHeader"><Data ss:Type="String">No</Data></Cell>
    <Cell ss:StyleID="TableHeader"><Data ss:Type="String">Topik / Bab</Data></Cell>
    <Cell ss:StyleID="TableHeader"><Data ss:Type="String">Tingkat</Data></Cell>
    <Cell ss:StyleID="TableHeader"><Data ss:Type="String">Pertanyaan Matematika</Data></Cell>
    <Cell ss:StyleID="TableHeader"><Data ss:Type="String">Kunci Jawaban</Data></Cell>
    <Cell ss:StyleID="TableHeader"><Data ss:Type="String">Skor</Data></Cell>
   </Row>
   <Row ss:Height="24">
    <Cell ss:StyleID="AppBg"><Data ss:Type="String"></Data></Cell>
    <Cell ss:StyleID="LabelCell"><Data ss:Type="Number">1</Data></Cell>
    <Cell ss:StyleID="DescCell"><Data ss:Type="String">Persamaan Kuadrat</Data></Cell>
    <Cell ss:StyleID="DescCell"><Data ss:Type="String">Sedang</Data></Cell>
    <Cell ss:StyleID="DescCell"><Data ss:Type="String">Tentukan akar-akar dari x^2 - 5x + 6 = 0</Data></Cell>
    <Cell ss:StyleID="MonoValue"><Data ss:Type="String">x = 2 atau x = 3</Data></Cell>
    <Cell ss:StyleID="ValueCell"><Data ss:Type="Number">20</Data></Cell>
   </Row>
   <Row ss:Height="24">
    <Cell ss:StyleID="AppBg"><Data ss:Type="String"></Data></Cell>
    <Cell ss:StyleID="LabelCellAlt"><Data ss:Type="Number">2</Data></Cell>
    <Cell ss:StyleID="DescCellAlt"><Data ss:Type="String">Geometri Lingkaran</Data></Cell>
    <Cell ss:StyleID="DescCellAlt"><Data ss:Type="String">Mudah</Data></Cell>
    <Cell ss:StyleID="DescCellAlt"><Data ss:Type="String">Hitung luas lingkaran dengan jari-jari r = 7 cm</Data></Cell>
    <Cell ss:StyleID="MonoValueAlt"><Data ss:Type="String">154 cm^2</Data></Cell>
    <Cell ss:StyleID="ValueCell"><Data ss:Type="Number">15</Data></Cell>
   </Row>
   <Row ss:Height="24">
    <Cell ss:StyleID="AppBg"><Data ss:Type="String"></Data></Cell>
    <Cell ss:StyleID="LabelCell"><Data ss:Type="Number">3</Data></Cell>
    <Cell ss:StyleID="DescCell"><Data ss:Type="String">Statistika Dasar</Data></Cell>
    <Cell ss:StyleID="DescCell"><Data ss:Type="String">Mudah</Data></Cell>
    <Cell ss:StyleID="DescCell"><Data ss:Type="String">Hitung rata-rata dari data 70, 80, 90, 80</Data></Cell>
    <Cell ss:StyleID="MonoValue"><Data ss:Type="String">80</Data></Cell>
    <Cell ss:StyleID="ValueCell"><Data ss:Type="Number">15</Data></Cell>
   </Row>`;

  const module2Rows = `
   <Row ss:Height="10"><Cell ss:MergeAcross="5" ss:StyleID="AppBg"><Data ss:Type="String"></Data></Cell></Row>
   <Row ss:Height="28">
    <Cell ss:StyleID="AppBg"><Data ss:Type="String"></Data></Cell>
    <Cell ss:MergeAcross="3" ss:StyleID="TopBarTitle"><Data ss:Type="String">MODUL 2 — KALKULATOR ALJABAR (ax^2 + bx + c = 0)</Data></Cell>
    <Cell ss:StyleID="CardBtn" ss:HRef="#'Dashboard'!A1"><Data ss:Type="String">← Kembali ke Dashboard</Data></Cell>
   </Row>
   <Row ss:Height="10"><Cell ss:MergeAcross="5" ss:StyleID="AppBg"><Data ss:Type="String"></Data></Cell></Row>
   <Row ss:Height="24">
    <Cell ss:StyleID="AppBg"><Data ss:Type="String"></Data></Cell>
    <Cell ss:StyleID="TableHeader"><Data ss:Type="String">Parameter</Data></Cell>
    <Cell ss:StyleID="TableHeader"><Data ss:Type="String">Nilai Input / Hasil</Data></Cell>
    <Cell ss:StyleID="TableHeader"><Data ss:Type="String">Rumus / Keterangan</Data></Cell>
   </Row>
   <Row ss:Height="24">
    <Cell ss:StyleID="AppBg"><Data ss:Type="String"></Data></Cell>
    <Cell ss:StyleID="LabelCell"><Data ss:Type="String">Koefisien a</Data></Cell>
    <Cell ss:StyleID="MonoValue"><Data ss:Type="Number">1</Data></Cell>
    <Cell ss:StyleID="DescCell"><Data ss:Type="String">Koefisien x^2 (ubah nilai sel C5)</Data></Cell>
   </Row>
   <Row ss:Height="24">
    <Cell ss:StyleID="AppBg"><Data ss:Type="String"></Data></Cell>
    <Cell ss:StyleID="LabelCellAlt"><Data ss:Type="String">Koefisien b</Data></Cell>
    <Cell ss:StyleID="MonoValueAlt"><Data ss:Type="Number">-5</Data></Cell>
    <Cell ss:StyleID="DescCellAlt"><Data ss:Type="String">Koefisien x (ubah nilai sel C6)</Data></Cell>
   </Row>
   <Row ss:Height="24">
    <Cell ss:StyleID="AppBg"><Data ss:Type="String"></Data></Cell>
    <Cell ss:StyleID="LabelCell"><Data ss:Type="String">Konstanta c</Data></Cell>
    <Cell ss:StyleID="MonoValue"><Data ss:Type="Number">6</Data></Cell>
    <Cell ss:StyleID="DescCell"><Data ss:Type="String">Konstanta bebas (ubah nilai sel C7)</Data></Cell>
   </Row>
   <Row ss:Height="24">
    <Cell ss:StyleID="AppBg"><Data ss:Type="String"></Data></Cell>
    <Cell ss:StyleID="LabelCellAlt"><Data ss:Type="String">Diskriminan (D)</Data></Cell>
    <Cell ss:StyleID="MonoValueAlt" ss:Formula="=C6^2-4*C5*C7"><Data ss:Type="Number">1</Data></Cell>
    <Cell ss:StyleID="DescCellAlt"><Data ss:Type="String">D = b^2 - 4ac</Data></Cell>
   </Row>
   <Row ss:Height="24">
    <Cell ss:StyleID="AppBg"><Data ss:Type="String"></Data></Cell>
    <Cell ss:StyleID="LabelCell"><Data ss:Type="String">Akar x1</Data></Cell>
    <Cell ss:StyleID="MonoValue" ss:Formula="=IF(C8&lt;0,&quot;Akar Imajiner&quot;,(-C6+SQRT(C8))/(2*C5))"><Data ss:Type="Number">3</Data></Cell>
    <Cell ss:StyleID="DescCell"><Data ss:Type="String">(-b + akar(D)) / 2a</Data></Cell>
   </Row>
   <Row ss:Height="24">
    <Cell ss:StyleID="AppBg"><Data ss:Type="String"></Data></Cell>
    <Cell ss:StyleID="LabelCellAlt"><Data ss:Type="String">Akar x2</Data></Cell>
    <Cell ss:StyleID="MonoValueAlt" ss:Formula="=IF(C8&lt;0,&quot;Akar Imajiner&quot;,(-C6-SQRT(C8))/(2*C5))"><Data ss:Type="Number">2</Data></Cell>
    <Cell ss:StyleID="DescCellAlt"><Data ss:Type="String">(-b - akar(D)) / 2a</Data></Cell>
   </Row>`;

  const module3Rows = `
   <Row ss:Height="10"><Cell ss:MergeAcross="6" ss:StyleID="AppBg"><Data ss:Type="String"></Data></Cell></Row>
   <Row ss:Height="28">
    <Cell ss:StyleID="AppBg"><Data ss:Type="String"></Data></Cell>
    <Cell ss:MergeAcross="4" ss:StyleID="TopBarTitle"><Data ss:Type="String">MODUL 3 — GEOMETRI BANGUN DATAR &amp; BANGUN RUANG</Data></Cell>
    <Cell ss:StyleID="CardBtn" ss:HRef="#'Dashboard'!A1"><Data ss:Type="String">← Kembali ke Dashboard</Data></Cell>
   </Row>
   <Row ss:Height="10"><Cell ss:MergeAcross="6" ss:StyleID="AppBg"><Data ss:Type="String"></Data></Cell></Row>
   <Row ss:Height="24">
    <Cell ss:StyleID="AppBg"><Data ss:Type="String"></Data></Cell>
    <Cell ss:StyleID="TableHeader"><Data ss:Type="String">Bangun Geometri</Data></Cell>
    <Cell ss:StyleID="TableHeader"><Data ss:Type="String">Dimensi 1</Data></Cell>
    <Cell ss:StyleID="TableHeader"><Data ss:Type="String">Dimensi 2</Data></Cell>
    <Cell ss:StyleID="TableHeader"><Data ss:Type="String">Luas / L. Permukaan</Data></Cell>
    <Cell ss:StyleID="TableHeader"><Data ss:Type="String">Keliling / Volume</Data></Cell>
   </Row>
   <Row ss:Height="24">
    <Cell ss:StyleID="AppBg"><Data ss:Type="String"></Data></Cell>
    <Cell ss:StyleID="LabelCell"><Data ss:Type="String">Persegi Panjang (p, l)</Data></Cell>
    <Cell ss:StyleID="MonoValue"><Data ss:Type="Number">12</Data></Cell>
    <Cell ss:StyleID="MonoValue"><Data ss:Type="Number">8</Data></Cell>
    <Cell ss:StyleID="ValueCell" ss:Formula="=C5*D5"><Data ss:Type="Number">96</Data></Cell>
    <Cell ss:StyleID="ValueCell" ss:Formula="=2*(C5+D5)"><Data ss:Type="Number">40</Data></Cell>
   </Row>
   <Row ss:Height="24">
    <Cell ss:StyleID="AppBg"><Data ss:Type="String"></Data></Cell>
    <Cell ss:StyleID="LabelCellAlt"><Data ss:Type="String">Lingkaran (r)</Data></Cell>
    <Cell ss:StyleID="MonoValueAlt"><Data ss:Type="Number">7</Data></Cell>
    <Cell ss:StyleID="DescCellAlt"><Data ss:Type="String">-</Data></Cell>
    <Cell ss:StyleID="ValueCell" ss:Formula="=ROUND(PI()*C6^2,2)"><Data ss:Type="Number">153.94</Data></Cell>
    <Cell ss:StyleID="ValueCell" ss:Formula="=ROUND(2*PI()*C6,2)"><Data ss:Type="Number">43.98</Data></Cell>
   </Row>
   <Row ss:Height="24">
    <Cell ss:StyleID="AppBg"><Data ss:Type="String"></Data></Cell>
    <Cell ss:StyleID="LabelCell"><Data ss:Type="String">Tabung (r, t)</Data></Cell>
    <Cell ss:StyleID="MonoValue"><Data ss:Type="Number">7</Data></Cell>
    <Cell ss:StyleID="MonoValue"><Data ss:Type="Number">10</Data></Cell>
    <Cell ss:StyleID="ValueCell" ss:Formula="=ROUND(2*PI()*C7*(C7+D7),2)"><Data ss:Type="Number">747.7</Data></Cell>
    <Cell ss:StyleID="ValueCell" ss:Formula="=ROUND(PI()*C7^2*D7,2)"><Data ss:Type="Number">1539.38</Data></Cell>
   </Row>`;

  const module4Rows = `
   <Row ss:Height="10"><Cell ss:MergeAcross="5" ss:StyleID="AppBg"><Data ss:Type="String"></Data></Cell></Row>
   <Row ss:Height="28">
    <Cell ss:StyleID="AppBg"><Data ss:Type="String"></Data></Cell>
    <Cell ss:MergeAcross="3" ss:StyleID="TopBarTitle"><Data ss:Type="String">MODUL 4 — STATISTIKA &amp; ANALISIS DATA</Data></Cell>
    <Cell ss:StyleID="CardBtn" ss:HRef="#'Dashboard'!A1"><Data ss:Type="String">← Kembali ke Dashboard</Data></Cell>
   </Row>
   <Row ss:Height="10"><Cell ss:MergeAcross="5" ss:StyleID="AppBg"><Data ss:Type="String"></Data></Cell></Row>
   <Row ss:Height="24">
    <Cell ss:StyleID="AppBg"><Data ss:Type="String"></Data></Cell>
    <Cell ss:StyleID="TableHeader"><Data ss:Type="String">Sampel Ke-</Data></Cell>
    <Cell ss:StyleID="TableHeader"><Data ss:Type="String">Nilai Data</Data></Cell>
    <Cell ss:StyleID="TableHeader"><Data ss:Type="String">Ukuran Statistik</Data></Cell>
    <Cell ss:StyleID="TableHeader"><Data ss:Type="String">Hasil Perhitungan</Data></Cell>
   </Row>
   <Row ss:Height="24">
    <Cell ss:StyleID="AppBg"><Data ss:Type="String"></Data></Cell>
    <Cell ss:StyleID="LabelCell"><Data ss:Type="Number">1</Data></Cell>
    <Cell ss:StyleID="MonoValue"><Data ss:Type="Number">78</Data></Cell>
    <Cell ss:StyleID="LabelCell"><Data ss:Type="String">Jumlah Data (n)</Data></Cell>
    <Cell ss:StyleID="ValueCell" ss:Formula="=COUNT(C5:C10)"><Data ss:Type="Number">6</Data></Cell>
   </Row>
   <Row ss:Height="24">
    <Cell ss:StyleID="AppBg"><Data ss:Type="String"></Data></Cell>
    <Cell ss:StyleID="LabelCellAlt"><Data ss:Type="Number">2</Data></Cell>
    <Cell ss:StyleID="MonoValueAlt"><Data ss:Type="Number">85</Data></Cell>
    <Cell ss:StyleID="LabelCellAlt"><Data ss:Type="String">Rata-rata (Mean)</Data></Cell>
    <Cell ss:StyleID="ValueCell" ss:Formula="=ROUND(AVERAGE(C5:C10),2)"><Data ss:Type="Number">85.17</Data></Cell>
   </Row>
   <Row ss:Height="24">
    <Cell ss:StyleID="AppBg"><Data ss:Type="String"></Data></Cell>
    <Cell ss:StyleID="LabelCell"><Data ss:Type="Number">3</Data></Cell>
    <Cell ss:StyleID="MonoValue"><Data ss:Type="Number">92</Data></Cell>
    <Cell ss:StyleID="LabelCell"><Data ss:Type="String">Median (Nilai Tengah)</Data></Cell>
    <Cell ss:StyleID="ValueCell" ss:Formula="=MEDIAN(C5:C10)"><Data ss:Type="Number">84</Data></Cell>
   </Row>
   <Row ss:Height="24">
    <Cell ss:StyleID="AppBg"><Data ss:Type="String"></Data></Cell>
    <Cell ss:StyleID="LabelCellAlt"><Data ss:Type="Number">4</Data></Cell>
    <Cell ss:StyleID="MonoValueAlt"><Data ss:Type="Number">80</Data></Cell>
    <Cell ss:StyleID="LabelCellAlt"><Data ss:Type="String">Nilai Minimum</Data></Cell>
    <Cell ss:StyleID="ValueCell" ss:Formula="=MIN(C5:C10)"><Data ss:Type="Number">78</Data></Cell>
   </Row>
   <Row ss:Height="24">
    <Cell ss:StyleID="AppBg"><Data ss:Type="String"></Data></Cell>
    <Cell ss:StyleID="LabelCell"><Data ss:Type="Number">5</Data></Cell>
    <Cell ss:StyleID="MonoValue"><Data ss:Type="Number">83</Data></Cell>
    <Cell ss:StyleID="LabelCell"><Data ss:Type="String">Nilai Maksimum</Data></Cell>
    <Cell ss:StyleID="ValueCell" ss:Formula="=MAX(C5:C10)"><Data ss:Type="Number">93</Data></Cell>
   </Row>
   <Row ss:Height="24">
    <Cell ss:StyleID="AppBg"><Data ss:Type="String"></Data></Cell>
    <Cell ss:StyleID="LabelCellAlt"><Data ss:Type="Number">6</Data></Cell>
    <Cell ss:StyleID="MonoValueAlt"><Data ss:Type="Number">93</Data></Cell>
    <Cell ss:StyleID="LabelCellAlt"><Data ss:Type="String">Simpangan Baku</Data></Cell>
    <Cell ss:StyleID="ValueCell" ss:Formula="=ROUND(STDEV(C5:C10),2)"><Data ss:Type="Number">6.18</Data></Cell>
   </Row>`;

  const module5Rows = `
   <Row ss:Height="10"><Cell ss:MergeAcross="7" ss:StyleID="AppBg"><Data ss:Type="String"></Data></Cell></Row>
   <Row ss:Height="28">
    <Cell ss:StyleID="AppBg"><Data ss:Type="String"></Data></Cell>
    <Cell ss:MergeAcross="5" ss:StyleID="TopBarTitle"><Data ss:Type="String">MODUL 5 — LAPORAN &amp; REKAP NILAI SISWA</Data></Cell>
    <Cell ss:StyleID="CardBtn" ss:HRef="#'Dashboard'!A1"><Data ss:Type="String">← Kembali ke Dashboard</Data></Cell>
   </Row>
   <Row ss:Height="10"><Cell ss:MergeAcross="7" ss:StyleID="AppBg"><Data ss:Type="String"></Data></Cell></Row>
   <Row ss:Height="24">
    <Cell ss:StyleID="AppBg"><Data ss:Type="String"></Data></Cell>
    <Cell ss:StyleID="TableHeader"><Data ss:Type="String">Nama Siswa</Data></Cell>
    <Cell ss:StyleID="TableHeader"><Data ss:Type="String">Tugas (30%)</Data></Cell>
    <Cell ss:StyleID="TableHeader"><Data ss:Type="String">UTS (30%)</Data></Cell>
    <Cell ss:StyleID="TableHeader"><Data ss:Type="String">UAS (40%)</Data></Cell>
    <Cell ss:StyleID="TableHeader"><Data ss:Type="String">Nilai Akhir</Data></Cell>
    <Cell ss:StyleID="TableHeader"><Data ss:Type="String">Predikat</Data></Cell>
    <Cell ss:StyleID="TableHeader"><Data ss:Type="String">Keterangan</Data></Cell>
   </Row>
   <Row ss:Height="24">
    <Cell ss:StyleID="AppBg"><Data ss:Type="String"></Data></Cell>
    <Cell ss:StyleID="LabelCell"><Data ss:Type="String">Ahmad Pratama</Data></Cell>
    <Cell ss:StyleID="MonoValue"><Data ss:Type="Number">88</Data></Cell>
    <Cell ss:StyleID="MonoValue"><Data ss:Type="Number">84</Data></Cell>
    <Cell ss:StyleID="MonoValue"><Data ss:Type="Number">90</Data></Cell>
    <Cell ss:StyleID="ValueCell" ss:Formula="=ROUND(0.3*C5+0.3*D5+0.4*E5,1)"><Data ss:Type="Number">87.6</Data></Cell>
    <Cell ss:StyleID="ValueCell" ss:Formula="=IF(F5&gt;=85,&quot;A&quot;,IF(F5&gt;=75,&quot;B&quot;,&quot;C&quot;))"><Data ss:Type="String">A</Data></Cell>
    <Cell ss:StyleID="ValueCell" ss:Formula="=IF(F5&gt;=75,&quot;Lulus&quot;,&quot;Remidi&quot;)"><Data ss:Type="String">Lulus</Data></Cell>
   </Row>
   <Row ss:Height="24">
    <Cell ss:StyleID="AppBg"><Data ss:Type="String"></Data></Cell>
    <Cell ss:StyleID="LabelCellAlt"><Data ss:Type="String">Siti Rahmawati</Data></Cell>
    <Cell ss:StyleID="MonoValueAlt"><Data ss:Type="Number">80</Data></Cell>
    <Cell ss:StyleID="MonoValueAlt"><Data ss:Type="Number">78</Data></Cell>
    <Cell ss:StyleID="MonoValueAlt"><Data ss:Type="Number">82</Data></Cell>
    <Cell ss:StyleID="ValueCell" ss:Formula="=ROUND(0.3*C6+0.3*D6+0.4*E6,1)"><Data ss:Type="Number">80.2</Data></Cell>
    <Cell ss:StyleID="ValueCell" ss:Formula="=IF(F6&gt;=85,&quot;A&quot;,IF(F6&gt;=75,&quot;B&quot;,&quot;C&quot;))"><Data ss:Type="String">B</Data></Cell>
    <Cell ss:StyleID="ValueCell" ss:Formula="=IF(F6&gt;=75,&quot;Lulus&quot;,&quot;Remidi&quot;)"><Data ss:Type="String">Lulus</Data></Cell>
   </Row>`;

  const licenseSheetRows = `
   <Row ss:Height="32">
    <Cell ss:MergeAcross="3" ss:StyleID="TopBarTitle"><Data ss:Type="String">AHA MATH LAB — LEMBAR KONTROL LISENSI INTERNAL (v1.8.0)</Data></Cell>
   </Row>
   <Row ss:Height="22">
    <Cell ss:MergeAcross="3" ss:StyleID="WelcomeSub"><Data ss:Type="String">Sheet ini disembunyikan (VeryHidden) &amp; diproteksi otomatis oleh VBA.</Data></Cell>
   </Row>
   <Row ss:Height="10"><Cell ss:MergeAcross="3"><Data ss:Type="String"></Data></Cell></Row>
   <Row ss:Height="24">
    <Cell ss:StyleID="TableHeader"><Data ss:Type="String">Parameter Lisensi</Data></Cell>
    <Cell ss:StyleID="TableHeader"><Data ss:Type="String">Deskripsi</Data></Cell>
    <Cell ss:StyleID="TableHeader"><Data ss:Type="String">Nilai / Status Live (VBA)</Data></Cell>
    <Cell ss:StyleID="TableHeader"><Data ss:Type="String">Keterangan</Data></Cell>
   </Row>
   <Row ss:Height="24">
    <Cell ss:StyleID="LabelCell"><Data ss:Type="String">Kode Lisensi</Data></Cell>
    <Cell ss:StyleID="DescCell"><Data ss:Type="String">Kode aktif perangkat ini</Data></Cell>
    <Cell ss:StyleID="MonoValue"><Data ss:Type="String">Menunggu Aktivasi...</Data></Cell>
    <Cell ss:StyleID="DescCell"><Data ss:Type="String">Sel C5 otomatis diisi VBA</Data></Cell>
   </Row>
   <Row ss:Height="24">
    <Cell ss:StyleID="LabelCellAlt"><Data ss:Type="String">Status Aktivasi</Data></Cell>
    <Cell ss:StyleID="DescCellAlt"><Data ss:Type="String">Hasil validasi server</Data></Cell>
    <Cell ss:StyleID="StatusPending"><Data ss:Type="String">BELUM DIVERIFIKASI</Data></Cell>
    <Cell ss:StyleID="DescCellAlt"><Data ss:Type="String">Sel C6 berubah hijau bila VALID</Data></Cell>
   </Row>
   <Row ss:Height="24">
    <Cell ss:StyleID="LabelCell"><Data ss:Type="String">Perangkat &amp; HWID</Data></Cell>
    <Cell ss:StyleID="DescCell"><Data ss:Type="String">ID perangkat terikat (Slot 1/2)</Data></Cell>
    <Cell ss:StyleID="MonoValue"><Data ss:Type="String">-</Data></Cell>
    <Cell ss:StyleID="DescCell"><Data ss:Type="String">Sel C7 otomatis diisi VBA</Data></Cell>
   </Row>
   <Row ss:Height="24">
    <Cell ss:StyleID="LabelCellAlt"><Data ss:Type="String">Terakhir Verifikasi</Data></Cell>
    <Cell ss:StyleID="DescCellAlt"><Data ss:Type="String">Waktu cek lisensi terakhir</Data></Cell>
    <Cell ss:StyleID="MonoValueAlt"><Data ss:Type="String">-</Data></Cell>
    <Cell ss:StyleID="DescCellAlt"><Data ss:Type="String">Sel C8 otomatis diisi VBA</Data></Cell>
   </Row>
   <Row ss:Height="24">
    <Cell ss:StyleID="LabelCell"><Data ss:Type="String">Nama Klien</Data></Cell>
    <Cell ss:StyleID="DescCell"><Data ss:Type="String">Pemilik lisensi terdaftar</Data></Cell>
    <Cell ss:StyleID="ValueCell"><Data ss:Type="String">-</Data></Cell>
    <Cell ss:StyleID="DescCell"><Data ss:Type="String">Sel C9 otomatis diisi VBA</Data></Cell>
   </Row>
   <Row ss:Height="24">
    <Cell ss:StyleID="LabelCellAlt"><Data ss:Type="String">Masa Berlaku</Data></Cell>
    <Cell ss:StyleID="DescCellAlt"><Data ss:Type="String">Batas tanggal kedaluwarsa</Data></Cell>
    <Cell ss:StyleID="MonoValueAlt"><Data ss:Type="String">-</Data></Cell>
    <Cell ss:StyleID="DescCellAlt"><Data ss:Type="String">Sel C10 otomatis diisi VBA</Data></Cell>
   </Row>
   <Row ss:Height="24">
    <Cell ss:StyleID="LabelCell"><Data ss:Type="String">Endpoint Server</Data></Cell>
    <Cell ss:StyleID="DescCell"><Data ss:Type="String">URL Web App Apps Script</Data></Cell>
    <Cell ss:MergeAcross="1" ss:StyleID="MonoSmall"><Data ss:Type="String">${esc(safeUrl)}</Data></Cell>
   </Row>`;

  const vbaScriptRows = [
    `<Row ss:Height="24"><Cell ss:StyleID="TableHeader"><Data ss:Type="String">Baris Script VBA AHA MATH LAB v1.8.0 (Salin Kolom A ke Module VBA Alt+F11)</Data></Cell></Row>`,
    ...vbaLines.map(
      (line) => `<Row ss:Height="18"><Cell ss:StyleID="CodeLine"><Data ss:Type="String">${esc(line)}</Data></Cell></Row>`
    ),
  ].join('');

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<?mso-application progid="Excel.Sheet"?>
<Workbook xmlns="urn:schemas-microsoft-com:office:spreadsheet"
 xmlns:x="urn:schemas-microsoft-com:office:excel"
 xmlns:ss="urn:schemas-microsoft-com:office:spreadsheet">
 <Styles>
  <Style ss:ID="Default" ss:Name="Normal">
   <Alignment ss:Vertical="Center"/>
   <Font ss:FontName="Segoe UI" ss:Size="10" ss:Color="#0F172A"/>
  </Style>
  <Style ss:ID="AppBg">
   <Interior ss:Color="#F1F5F9" ss:Pattern="Solid"/>
  </Style>
  <Style ss:ID="TopBarTitle">
   <Alignment ss:Vertical="Center" ss:Horizontal="Left" ss:Indent="1"/>
   <Font ss:FontName="Segoe UI" ss:Size="13" ss:Bold="1" ss:Color="#FFFFFF"/>
   <Interior ss:Color="#0F172A" ss:Pattern="Solid"/>
  </Style>
  <Style ss:ID="TopBarSub">
   <Alignment ss:Vertical="Center" ss:Horizontal="Left" ss:Indent="1"/>
   <Font ss:FontName="Segoe UI" ss:Size="9" ss:Color="#93C5FD"/>
   <Interior ss:Color="#0F172A" ss:Pattern="Solid"/>
  </Style>
  <Style ss:ID="TopBarBadgePending">
   <Alignment ss:Vertical="Center" ss:Horizontal="Center"/>
   <Font ss:FontName="Segoe UI" ss:Size="9.5" ss:Bold="1" ss:Color="#FEF3C7"/>
   <Interior ss:Color="#1E293B" ss:Pattern="Solid"/>
  </Style>
  <Style ss:ID="TopBarBadgeSub">
   <Alignment ss:Vertical="Center" ss:Horizontal="Center"/>
   <Font ss:FontName="Segoe UI" ss:Size="8.5" ss:Color="#CBD5E1"/>
   <Interior ss:Color="#1E293B" ss:Pattern="Solid"/>
  </Style>
  <Style ss:ID="SideHeader">
   <Alignment ss:Vertical="Center" ss:Horizontal="Left" ss:Indent="1"/>
   <Font ss:FontName="Segoe UI" ss:Size="9.5" ss:Bold="1" ss:Color="#FFFFFF"/>
   <Interior ss:Color="#1E293B" ss:Pattern="Solid"/>
  </Style>
  <Style ss:ID="SideNav">
   <Alignment ss:Vertical="Center" ss:Horizontal="Left" ss:Indent="1"/>
   <Font ss:FontName="Segoe UI" ss:Size="9.5" ss:Bold="1" ss:Color="#1D4ED8"/>
   <Interior ss:Color="#FFFFFF" ss:Pattern="Solid"/>
   <Borders><Border ss:Position="Bottom" ss:LineStyle="Continuous" ss:Weight="1" ss:Color="#E2E8F0"/><Border ss:Position="Left" ss:LineStyle="Continuous" ss:Weight="2" ss:Color="#1D4ED8"/><Border ss:Position="Right" ss:LineStyle="Continuous" ss:Weight="1" ss:Color="#E2E8F0"/></Borders>
  </Style>
  <Style ss:ID="SideInfoKey">
   <Alignment ss:Vertical="Center" ss:Indent="1"/>
   <Font ss:FontName="Segoe UI" ss:Size="9" ss:Bold="1" ss:Color="#475569"/>
   <Interior ss:Color="#FFFFFF" ss:Pattern="Solid"/>
   <Borders><Border ss:Position="Bottom" ss:LineStyle="Continuous" ss:Weight="1" ss:Color="#E2E8F0"/></Borders>
  </Style>
  <Style ss:ID="SideInfoVal">
   <Alignment ss:Vertical="Center" ss:Indent="1"/>
   <Font ss:FontName="Consolas" ss:Size="9" ss:Bold="1" ss:Color="#0F172A"/>
   <Interior ss:Color="#FFFFFF" ss:Pattern="Solid"/>
   <Borders><Border ss:Position="Bottom" ss:LineStyle="Continuous" ss:Weight="1" ss:Color="#E2E8F0"/></Borders>
  </Style>
  <Style ss:ID="SideInfoStatus">
   <Alignment ss:Vertical="Center" ss:Indent="1"/>
   <Font ss:FontName="Segoe UI" ss:Size="9" ss:Bold="1" ss:Color="#B45309"/>
   <Interior ss:Color="#FFFBEB" ss:Pattern="Solid"/>
   <Borders><Border ss:Position="Bottom" ss:LineStyle="Continuous" ss:Weight="1" ss:Color="#FDE68A"/></Borders>
  </Style>
  <Style ss:ID="SideNote">
   <Alignment ss:Vertical="Center" ss:Indent="1" ss:WrapText="1"/>
   <Font ss:FontName="Segoe UI" ss:Size="8.5" ss:Italic="1" ss:Color="#64748B"/>
   <Interior ss:Color="#F8FAFC" ss:Pattern="Solid"/>
  </Style>
  <Style ss:ID="WelcomeTitle">
   <Alignment ss:Vertical="Center" ss:Indent="1"/>
   <Font ss:FontName="Segoe UI" ss:Size="11" ss:Bold="1" ss:Color="#1E3A8A"/>
   <Interior ss:Color="#EFF6FF" ss:Pattern="Solid"/>
   <Borders><Border ss:Position="Top" ss:LineStyle="Continuous" ss:Weight="1" ss:Color="#BFDBFE"/><Border ss:Position="Left" ss:LineStyle="Continuous" ss:Weight="2" ss:Color="#1D4ED8"/></Borders>
  </Style>
  <Style ss:ID="WelcomeSub">
   <Alignment ss:Vertical="Center" ss:Indent="1" ss:WrapText="1"/>
   <Font ss:FontName="Segoe UI" ss:Size="9.5" ss:Color="#1E40AF"/>
   <Interior ss:Color="#EFF6FF" ss:Pattern="Solid"/>
   <Borders><Border ss:Position="Bottom" ss:LineStyle="Continuous" ss:Weight="1" ss:Color="#BFDBFE"/><Border ss:Position="Left" ss:LineStyle="Continuous" ss:Weight="2" ss:Color="#1D4ED8"/></Borders>
  </Style>
  <Style ss:ID="KpiLabel">
   <Alignment ss:Vertical="Center" ss:Indent="1"/>
   <Font ss:FontName="Segoe UI" ss:Size="8.5" ss:Bold="1" ss:Color="#64748B"/>
   <Interior ss:Color="#FFFFFF" ss:Pattern="Solid"/>
   <Borders><Border ss:Position="Top" ss:LineStyle="Continuous" ss:Weight="1" ss:Color="#E2E8F0"/></Borders>
  </Style>
  <Style ss:ID="KpiValueBlue">
   <Alignment ss:Vertical="Center" ss:Indent="1"/>
   <Font ss:FontName="Segoe UI" ss:Size="12" ss:Bold="1" ss:Color="#1D4ED8"/>
   <Interior ss:Color="#FFFFFF" ss:Pattern="Solid"/>
   <Borders><Border ss:Position="Bottom" ss:LineStyle="Continuous" ss:Weight="2" ss:Color="#1D4ED8"/></Borders>
  </Style>
  <Style ss:ID="KpiValueDark">
   <Alignment ss:Vertical="Center" ss:Indent="1"/>
   <Font ss:FontName="Segoe UI" ss:Size="12" ss:Bold="1" ss:Color="#0F172A"/>
   <Interior ss:Color="#FFFFFF" ss:Pattern="Solid"/>
   <Borders><Border ss:Position="Bottom" ss:LineStyle="Continuous" ss:Weight="2" ss:Color="#0F172A"/></Borders>
  </Style>
  <Style ss:ID="KpiValueGreen">
   <Alignment ss:Vertical="Center" ss:Indent="1"/>
   <Font ss:FontName="Segoe UI" ss:Size="12" ss:Bold="1" ss:Color="#047857"/>
   <Interior ss:Color="#FFFFFF" ss:Pattern="Solid"/>
   <Borders><Border ss:Position="Bottom" ss:LineStyle="Continuous" ss:Weight="2" ss:Color="#059669"/></Borders>
  </Style>
  <Style ss:ID="SectionBar">
   <Alignment ss:Vertical="Center" ss:Indent="1"/>
   <Font ss:FontName="Segoe UI" ss:Size="10" ss:Bold="1" ss:Color="#FFFFFF"/>
   <Interior ss:Color="#1D4ED8" ss:Pattern="Solid"/>
  </Style>
  <Style ss:ID="CardTitle">
   <Alignment ss:Vertical="Center" ss:Indent="1"/>
   <Font ss:FontName="Segoe UI" ss:Size="10.5" ss:Bold="1" ss:Color="#0F172A"/>
   <Interior ss:Color="#FFFFFF" ss:Pattern="Solid"/>
   <Borders><Border ss:Position="Top" ss:LineStyle="Continuous" ss:Weight="2" ss:Color="#1D4ED8"/></Borders>
  </Style>
  <Style ss:ID="CardTitleDark">
   <Alignment ss:Vertical="Center" ss:Indent="1"/>
   <Font ss:FontName="Segoe UI" ss:Size="10.5" ss:Bold="1" ss:Color="#0F172A"/>
   <Interior ss:Color="#FFFFFF" ss:Pattern="Solid"/>
   <Borders><Border ss:Position="Top" ss:LineStyle="Continuous" ss:Weight="2" ss:Color="#0F172A"/></Borders>
  </Style>
  <Style ss:ID="CardDesc">
   <Alignment ss:Vertical="Center" ss:Indent="1" ss:WrapText="1"/>
   <Font ss:FontName="Segoe UI" ss:Size="8.5" ss:Color="#475569"/>
   <Interior ss:Color="#FFFFFF" ss:Pattern="Solid"/>
  </Style>
  <Style ss:ID="CardBtn">
   <Alignment ss:Vertical="Center" ss:Horizontal="Center"/>
   <Font ss:FontName="Segoe UI" ss:Size="9.5" ss:Bold="1" ss:Color="#FFFFFF"/>
   <Interior ss:Color="#1D4ED8" ss:Pattern="Solid"/>
  </Style>
  <Style ss:ID="CardBtnDark">
   <Alignment ss:Vertical="Center" ss:Horizontal="Center"/>
   <Font ss:FontName="Segoe UI" ss:Size="9.5" ss:Bold="1" ss:Color="#FFFFFF"/>
   <Interior ss:Color="#0F172A" ss:Pattern="Solid"/>
  </Style>
  <Style ss:ID="TableHeader">
   <Alignment ss:Vertical="Center" ss:Horizontal="Left" ss:Indent="1"/>
   <Font ss:FontName="Segoe UI" ss:Size="10" ss:Bold="1" ss:Color="#FFFFFF"/>
   <Interior ss:Color="#1D4ED8" ss:Pattern="Solid"/>
   <Borders><Border ss:Position="Bottom" ss:LineStyle="Continuous" ss:Weight="1" ss:Color="#1E40AF"/></Borders>
  </Style>
  <Style ss:ID="LabelCell">
   <Alignment ss:Vertical="Center" ss:Indent="1"/>
   <Font ss:FontName="Segoe UI" ss:Size="10" ss:Bold="1" ss:Color="#0F172A"/>
   <Interior ss:Color="#FFFFFF" ss:Pattern="Solid"/>
   <Borders><Border ss:Position="Bottom" ss:LineStyle="Continuous" ss:Weight="1" ss:Color="#E2E8F0"/><Border ss:Position="Right" ss:LineStyle="Continuous" ss:Weight="1" ss:Color="#E2E8F0"/></Borders>
  </Style>
  <Style ss:ID="LabelCellAlt">
   <Alignment ss:Vertical="Center" ss:Indent="1"/>
   <Font ss:FontName="Segoe UI" ss:Size="10" ss:Bold="1" ss:Color="#0F172A"/>
   <Interior ss:Color="#F8FAFC" ss:Pattern="Solid"/>
   <Borders><Border ss:Position="Bottom" ss:LineStyle="Continuous" ss:Weight="1" ss:Color="#E2E8F0"/><Border ss:Position="Right" ss:LineStyle="Continuous" ss:Weight="1" ss:Color="#E2E8F0"/></Borders>
  </Style>
  <Style ss:ID="DescCell">
   <Alignment ss:Vertical="Center" ss:Indent="1" ss:WrapText="1"/>
   <Font ss:FontName="Segoe UI" ss:Size="9.5" ss:Color="#475569"/>
   <Interior ss:Color="#FFFFFF" ss:Pattern="Solid"/>
   <Borders><Border ss:Position="Bottom" ss:LineStyle="Continuous" ss:Weight="1" ss:Color="#E2E8F0"/><Border ss:Position="Right" ss:LineStyle="Continuous" ss:Weight="1" ss:Color="#E2E8F0"/></Borders>
  </Style>
  <Style ss:ID="DescCellAlt">
   <Alignment ss:Vertical="Center" ss:Indent="1" ss:WrapText="1"/>
   <Font ss:FontName="Segoe UI" ss:Size="9.5" ss:Color="#475569"/>
   <Interior ss:Color="#F8FAFC" ss:Pattern="Solid"/>
   <Borders><Border ss:Position="Bottom" ss:LineStyle="Continuous" ss:Weight="1" ss:Color="#E2E8F0"/><Border ss:Position="Right" ss:LineStyle="Continuous" ss:Weight="1" ss:Color="#E2E8F0"/></Borders>
  </Style>
  <Style ss:ID="ValueCell">
   <Alignment ss:Vertical="Center" ss:Indent="1"/>
   <Font ss:FontName="Segoe UI" ss:Size="10" ss:Bold="1" ss:Color="#0F172A"/>
   <Interior ss:Color="#FFFFFF" ss:Pattern="Solid"/>
   <Borders><Border ss:Position="Bottom" ss:LineStyle="Continuous" ss:Weight="1" ss:Color="#E2E8F0"/><Border ss:Position="Right" ss:LineStyle="Continuous" ss:Weight="1" ss:Color="#E2E8F0"/></Borders>
  </Style>
  <Style ss:ID="MonoValue">
   <Alignment ss:Vertical="Center" ss:Indent="1"/>
   <Font ss:FontName="Consolas" ss:Size="10" ss:Bold="1" ss:Color="#1D4ED8"/>
   <Interior ss:Color="#FFFFFF" ss:Pattern="Solid"/>
   <Borders><Border ss:Position="Bottom" ss:LineStyle="Continuous" ss:Weight="1" ss:Color="#E2E8F0"/><Border ss:Position="Right" ss:LineStyle="Continuous" ss:Weight="1" ss:Color="#E2E8F0"/></Borders>
  </Style>
  <Style ss:ID="MonoValueAlt">
   <Alignment ss:Vertical="Center" ss:Indent="1"/>
   <Font ss:FontName="Consolas" ss:Size="10" ss:Bold="1" ss:Color="#0F172A"/>
   <Interior ss:Color="#F8FAFC" ss:Pattern="Solid"/>
   <Borders><Border ss:Position="Bottom" ss:LineStyle="Continuous" ss:Weight="1" ss:Color="#E2E8F0"/><Border ss:Position="Right" ss:LineStyle="Continuous" ss:Weight="1" ss:Color="#E2E8F0"/></Borders>
  </Style>
  <Style ss:ID="MonoSmall">
   <Alignment ss:Vertical="Center" ss:Indent="1"/>
   <Font ss:FontName="Consolas" ss:Size="8.5" ss:Color="#334155"/>
   <Interior ss:Color="#FFFFFF" ss:Pattern="Solid"/>
   <Borders><Border ss:Position="Bottom" ss:LineStyle="Continuous" ss:Weight="1" ss:Color="#E2E8F0"/><Border ss:Position="Right" ss:LineStyle="Continuous" ss:Weight="1" ss:Color="#E2E8F0"/></Borders>
  </Style>
  <Style ss:ID="StatusPending">
   <Alignment ss:Vertical="Center" ss:Indent="1"/>
   <Font ss:FontName="Segoe UI" ss:Size="10" ss:Bold="1" ss:Color="#B45309"/>
   <Interior ss:Color="#FFFBEB" ss:Pattern="Solid"/>
   <Borders><Border ss:Position="Bottom" ss:LineStyle="Continuous" ss:Weight="1" ss:Color="#FDE68A"/><Border ss:Position="Right" ss:LineStyle="Continuous" ss:Weight="1" ss:Color="#E2E8F0"/></Borders>
  </Style>
  <Style ss:ID="CodeLine">
   <Alignment ss:Vertical="Center"/>
   <Font ss:FontName="Consolas" ss:Size="9.5" ss:Color="#0F172A"/>
  </Style>
 </Styles>
 <Worksheet ss:Name="Dashboard">
  <Table>
   <Column ss:Width="18"/>
   <Column ss:Width="92"/>
   <Column ss:Width="135"/>
   <Column ss:Width="18"/>
   <Column ss:Width="110"/>
   <Column ss:Width="95"/>
   <Column ss:Width="16"/>
   <Column ss:Width="110"/>
   <Column ss:Width="95"/>
   <Column ss:Width="16"/>
   <Column ss:Width="110"/>
   <Column ss:Width="95"/>
   ${dashboardRows}
  </Table>
  <WorksheetOptions xmlns="urn:schemas-microsoft-com:office:excel">
   <DoNotDisplayGridlines/>
   <ProtectContents>True</ProtectContents>
   <ProtectObjects>True</ProtectObjects>
   <ProtectScenarios>True</ProtectScenarios>
  </WorksheetOptions>
 </Worksheet>
 <Worksheet ss:Name="1_Bank_Soal">
  <Table>
   <Column ss:Width="18"/>
   <Column ss:Width="45"/>
   <Column ss:Width="140"/>
   <Column ss:Width="90"/>
   <Column ss:Width="260"/>
   <Column ss:Width="145"/>
   <Column ss:Width="135"/>
   ${module1Rows}
  </Table>
  <WorksheetOptions xmlns="urn:schemas-microsoft-com:office:excel">
   <DoNotDisplayGridlines/>
  </WorksheetOptions>
 </Worksheet>
 <Worksheet ss:Name="2_Kalkulator_Aljabar">
  <Table>
   <Column ss:Width="18"/>
   <Column ss:Width="145"/>
   <Column ss:Width="160"/>
   <Column ss:Width="230"/>
   <Column ss:Width="165"/>
   ${module2Rows}
  </Table>
  <WorksheetOptions xmlns="urn:schemas-microsoft-com:office:excel">
   <DoNotDisplayGridlines/>
  </WorksheetOptions>
 </Worksheet>
 <Worksheet ss:Name="3_Geometri_Visual">
  <Table>
   <Column ss:Width="18"/>
   <Column ss:Width="165"/>
   <Column ss:Width="95"/>
   <Column ss:Width="95"/>
   <Column ss:Width="140"/>
   <Column ss:Width="165"/>
   ${module3Rows}
  </Table>
  <WorksheetOptions xmlns="urn:schemas-microsoft-com:office:excel">
   <DoNotDisplayGridlines/>
  </WorksheetOptions>
 </Worksheet>
 <Worksheet ss:Name="4_Statistika_Data">
  <Table>
   <Column ss:Width="18"/>
   <Column ss:Width="95"/>
   <Column ss:Width="120"/>
   <Column ss:Width="160"/>
   <Column ss:Width="165"/>
   ${module4Rows}
  </Table>
  <WorksheetOptions xmlns="urn:schemas-microsoft-com:office:excel">
   <DoNotDisplayGridlines/>
  </WorksheetOptions>
 </Worksheet>
 <Worksheet ss:Name="5_Laporan_Nilai">
  <Table>
   <Column ss:Width="18"/>
   <Column ss:Width="150"/>
   <Column ss:Width="85"/>
   <Column ss:Width="85"/>
   <Column ss:Width="85"/>
   <Column ss:Width="95"/>
   <Column ss:Width="80"/>
   <Column ss:Width="155"/>
   ${module5Rows}
  </Table>
  <WorksheetOptions xmlns="urn:schemas-microsoft-com:office:excel">
   <DoNotDisplayGridlines/>
  </WorksheetOptions>
 </Worksheet>
 <Worksheet ss:Name="AHA_MATH_LAB">
  <Table>
   <Column ss:Width="150"/>
   <Column ss:Width="200"/>
   <Column ss:Width="260"/>
   <Column ss:Width="230"/>
   ${licenseSheetRows}
  </Table>
  <WorksheetOptions xmlns="urn:schemas-microsoft-com:office:excel">
   <Visible>SheetVeryHidden</Visible>
   <ProtectContents>True</ProtectContents>
   <ProtectObjects>True</ProtectObjects>
   <ProtectScenarios>True</ProtectScenarios>
  </WorksheetOptions>
 </Worksheet>
 <Worksheet ss:Name="VBA_Script">
  <Table>
   <Column ss:Width="780"/>
   ${vbaScriptRows}
  </Table>
 </Worksheet>
</Workbook>`;

  const blob = new Blob([xml], { type: 'application/vnd.ms-excel;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = 'AHA_MATH_LAB_Excel_VBA_v1.8.0.xls';
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

/**
 * Menghasilkan script VBScript (.vbs) 1-klik di Windows untuk otomatis membuat file .XLSM
 * bertema aplikasi AHA MATH LAB:
 * - Sheet pengganti utama: Dashboard (ala aplikasi modern dengan tombol macro 5 fitur Math Lab)
 * - 5 Sheet fitur Math Lab siap pakai (1_Bank_Soal .. 5_Laporan_Nilai)
 * - Sheet AHA_MATH_LAB tersembunyi (xlSheetVeryHidden) & terproteksi (tidak dapat diedit)
 * - Modul VBA + Workbook_Open() otomatis terpasang
 */
export function downloadAutoXlsmBuilderVbs(gasWebAppUrl: string): void {
  const safeUrl =
    gasWebAppUrl.trim() ||
    'https://script.google.com/macros/s/AKfycbyGuu98I4hx1a7DGMiAd5F8tRYpBZqk7uS5iNppepHD8gIlEa3g8xyvXeCswNr65HMpCQ/exec';
  const vbaCode = buildVbaScript(safeUrl);
  const encodedLines = vbaCode
    .split(/\r?\n/)
    .map((line) => `"${line.replace(/"/g, '""')}"`)
    .join(' & vbCrLf & _\r\n    ');

  const vbs = `' ============================================================================
' AHA MATH LAB - Auto Builder File Excel Macro (.XLSM) v1.8.0
' Klik ganda file ini di Windows untuk otomatis membuat file:
'   AHA_MATH_LAB_Protected.xlsm
' Fitur:
'   - Sheet AHA_MATH_LAB tersembunyi (VeryHidden) & terproteksi (Read-Only)
'   - Sheet pengganti Dashboard ala aplikasi modern + tombol navigasi 5 modul
'   - 5 Sheet Fitur Math Lab siap pakai + Macro CekLisensiAHAMathLab otomatis
' ============================================================================
Option Explicit

Dim fso, outPath, xlApp, wb, wsDash, wsLic, wsM1, wsM2, wsM3, wsM4, wsM5
Dim vbMod, vbThis, vbaCode, rng, r, saveErr

Sub AddAppButton(ws, targetRange, caption, macroName, fillRgb, fontRgb)
    Dim shp
    Set shp = ws.Shapes.AddShape(5, targetRange.Left + 3, targetRange.Top + 2, targetRange.Width - 6, targetRange.Height - 4)
    shp.Fill.Visible = -1
    shp.Fill.Solid
    shp.Fill.ForeColor.RGB = fillRgb
    shp.Line.Visible = 0
    shp.TextFrame.Characters.Text = caption
    shp.TextFrame.Characters.Font.Name = "Segoe UI"
    shp.TextFrame.Characters.Font.Size = 9.5
    shp.TextFrame.Characters.Font.Bold = True
    shp.TextFrame.Characters.Font.Color = fontRgb
    shp.TextFrame.HorizontalAlignment = -4108
    shp.TextFrame.VerticalAlignment = -4108
    shp.OnAction = macroName
End Sub

Sub AddBackToDashButton(ws, targetRange)
    AddAppButton ws, targetRange, "<- Kembali ke Dashboard", "KembaliKeDashboard", RGB(29, 78, 216), RGB(255, 255, 255)
End Sub

Sub HideGridlines(ws)
    On Error Resume Next
    ws.Activate
    If Not xlApp.ActiveWindow Is Nothing Then
        xlApp.ActiveWindow.DisplayGridlines = False
    End If
    On Error GoTo 0
End Sub

Sub StyleKpiTile(ws, rowTop, colStart, colEnd, labelTxt, valueTxt, valRgb)
    Dim rLabel, rVal, rBox
    Set rLabel = ws.Range(ws.Cells(rowTop, colStart), ws.Cells(rowTop, colEnd))
    Set rVal = ws.Range(ws.Cells(rowTop + 1, colStart), ws.Cells(rowTop + 1, colEnd))
    Set rBox = ws.Range(ws.Cells(rowTop, colStart), ws.Cells(rowTop + 1, colEnd))

    rLabel.Merge
    rVal.Merge
    rBox.Interior.Color = RGB(255, 255, 255)
    rBox.Borders.LineStyle = 1
    rBox.Borders.Color = RGB(226, 232, 240)

    ws.Cells(rowTop, colStart).Value = labelTxt
    ws.Cells(rowTop, colStart).Font.Size = 8.5
    ws.Cells(rowTop, colStart).Font.Bold = True
    ws.Cells(rowTop, colStart).Font.Color = RGB(100, 116, 139)
    ws.Cells(rowTop, colStart).IndentLevel = 1

    ws.Cells(rowTop + 1, colStart).Value = valueTxt
    ws.Cells(rowTop + 1, colStart).Font.Size = 11.5
    ws.Cells(rowTop + 1, colStart).Font.Bold = True
    ws.Cells(rowTop + 1, colStart).Font.Color = valRgb
    ws.Cells(rowTop + 1, colStart).IndentLevel = 1
End Sub

Sub StyleModuleCard(ws, rowTop, colStart, colEnd, titleTxt, descTxt, btnCaption, macroName, btnRgb)
    Dim rTitle, rDesc, rBtn, rBox
    Set rTitle = ws.Range(ws.Cells(rowTop, colStart), ws.Cells(rowTop, colEnd))
    Set rDesc = ws.Range(ws.Cells(rowTop + 1, colStart), ws.Cells(rowTop + 1, colEnd))
    Set rBtn = ws.Range(ws.Cells(rowTop + 2, colStart), ws.Cells(rowTop + 2, colEnd))
    Set rBox = ws.Range(ws.Cells(rowTop, colStart), ws.Cells(rowTop + 2, colEnd))

    rTitle.Merge
    rDesc.Merge
    rBtn.Merge

    rBox.Interior.Color = RGB(255, 255, 255)
    rBox.Borders.LineStyle = 1
    rBox.Borders.Color = RGB(226, 232, 240)

    ws.Rows(rowTop).RowHeight = 22
    ws.Rows(rowTop + 1).RowHeight = 26
    ws.Rows(rowTop + 2).RowHeight = 26

    ws.Cells(rowTop, colStart).Value = titleTxt
    ws.Cells(rowTop, colStart).Font.Bold = True
    ws.Cells(rowTop, colStart).Font.Size = 10.5
    ws.Cells(rowTop, colStart).Font.Color = RGB(15, 23, 42)
    ws.Cells(rowTop, colStart).IndentLevel = 1

    ws.Cells(rowTop + 1, colStart).Value = descTxt
    ws.Cells(rowTop + 1, colStart).Font.Size = 8.5
    ws.Cells(rowTop + 1, colStart).Font.Color = RGB(71, 85, 105)
    ws.Cells(rowTop + 1, colStart).WrapText = True
    ws.Cells(rowTop + 1, colStart).IndentLevel = 1

    AddAppButton ws, rBtn, btnCaption, macroName, btnRgb, RGB(255, 255, 255)
End Sub

Set fso = CreateObject("Scripting.FileSystemObject")
outPath = fso.GetParentFolderName(WScript.ScriptFullName) & "\\AHA_MATH_LAB_Protected.xlsm"

vbaCode = ${encodedLines}

On Error Resume Next
Set xlApp = CreateObject("Excel.Application")
If Err.Number <> 0 Then
    MsgBox "Microsoft Excel tidak ditemukan di komputer ini.", 16, "AHA MATH LAB"
    WScript.Quit 1
End If
On Error GoTo 0

xlApp.Visible = False
xlApp.DisplayAlerts = False

Set wb = xlApp.Workbooks.Add
Do While wb.Worksheets.Count > 1
    wb.Worksheets(wb.Worksheets.Count).Delete
Loop

' ==================== 1. SHEET PENGGANTI: DASHBOARD ====================
Set wsDash = wb.Sheets(1)
wsDash.Name = "Dashboard"
wsDash.Tab.Color = RGB(29, 78, 216)

wsDash.Columns("A").ColumnWidth = 3
wsDash.Columns("B").ColumnWidth = 13
wsDash.Columns("C").ColumnWidth = 20
wsDash.Columns("D").ColumnWidth = 3
wsDash.Columns("E").ColumnWidth = 17
wsDash.Columns("F").ColumnWidth = 15
wsDash.Columns("G").ColumnWidth = 2.5
wsDash.Columns("H").ColumnWidth = 17
wsDash.Columns("I").ColumnWidth = 15
wsDash.Columns("J").ColumnWidth = 2.5
wsDash.Columns("K").ColumnWidth = 17
wsDash.Columns("L").ColumnWidth = 15

wsDash.Range("A1:M30").Interior.Color = RGB(241, 245, 249)
wsDash.Range("A1:M30").Font.Name = "Segoe UI"
wsDash.Range("A1:M30").Font.Size = 10
wsDash.Range("A1:M30").VerticalAlignment = -4108

' Top App Bar
wsDash.Rows(2).RowHeight = 28
wsDash.Rows(3).RowHeight = 20
wsDash.Range("B2:H2").Merge
wsDash.Range("B2").Value = "AHA MATH LAB - Aplikasi Matematika & Evaluasi Belajar (v1.8.0)"
wsDash.Range("B2:H2").Interior.Color = RGB(15, 23, 42)
wsDash.Range("B2").Font.Size = 13
wsDash.Range("B2").Font.Bold = True
wsDash.Range("B2").Font.Color = RGB(255, 255, 255)
wsDash.Range("B2").IndentLevel = 1

wsDash.Range("B3:H3").Merge
wsDash.Range("B3").Value = "Workspace Terpadu 5 Modul Math Lab | Proteksi Lisensi Maks. 2 Perangkat"
wsDash.Range("B3:H3").Interior.Color = RGB(15, 23, 42)
wsDash.Range("B3").Font.Size = 9
wsDash.Range("B3").Font.Color = RGB(147, 197, 253)
wsDash.Range("B3").IndentLevel = 1

wsDash.Range("I2:L3").Merge
wsDash.Range("I2").Value = "LISENSI BELUM AKTIF"
wsDash.Range("I2:L3").Interior.Color = RGB(30, 41, 59)
wsDash.Range("I2").Font.Bold = True
wsDash.Range("I2").Font.Size = 10
wsDash.Range("I2").Font.Color = RGB(254, 243, 199)
wsDash.Range("I2").HorizontalAlignment = -4108

' Sidebar Menu Navigasi
wsDash.Rows(5).RowHeight = 24
wsDash.Range("B5:C5").Merge
wsDash.Range("B5").Value = "MENU NAVIGASI"
wsDash.Range("B5:C5").Interior.Color = RGB(30, 41, 59)
wsDash.Range("B5").Font.Bold = True
wsDash.Range("B5").Font.Color = RGB(255, 255, 255)
wsDash.Range("B5").IndentLevel = 1

For r = 6 To 10
    wsDash.Rows(r).RowHeight = 25
Next
AddAppButton wsDash, wsDash.Range("B6:C6"), "1. Bank Soal", "BukaModulBankSoal", RGB(255, 255, 255), RGB(29, 78, 216)
AddAppButton wsDash, wsDash.Range("B7:C7"), "2. Kalkulator Aljabar", "BukaModulAljabar", RGB(255, 255, 255), RGB(29, 78, 216)
AddAppButton wsDash, wsDash.Range("B8:C8"), "3. Geometri Visual", "BukaModulGeometri", RGB(255, 255, 255), RGB(29, 78, 216)
AddAppButton wsDash, wsDash.Range("B9:C9"), "4. Statistika Data", "BukaModulStatistika", RGB(255, 255, 255), RGB(29, 78, 216)
AddAppButton wsDash, wsDash.Range("B10:C10"), "5. Laporan Nilai", "BukaModulLaporan", RGB(255, 255, 255), RGB(29, 78, 216)

' Sidebar Info Lisensi (disinkronkan dari hidden sheet AHA_MATH_LAB)
wsDash.Rows(12).RowHeight = 24
wsDash.Range("B12:C12").Merge
wsDash.Range("B12").Value = "INFO LISENSI AKTIF"
wsDash.Range("B12:C12").Interior.Color = RGB(30, 41, 59)
wsDash.Range("B12").Font.Bold = True
wsDash.Range("B12").Font.Color = RGB(255, 255, 255)
wsDash.Range("B12").IndentLevel = 1

For r = 13 To 16
    wsDash.Rows(r).RowHeight = 22
Next
wsDash.Range("B13:C16").Interior.Color = RGB(255, 255, 255)
wsDash.Range("B13:C16").Borders.LineStyle = 1
wsDash.Range("B13:C16").Borders.Color = RGB(226, 232, 240)
wsDash.Range("B13:B16").Font.Bold = True
wsDash.Range("B13:B16").Font.Size = 9
wsDash.Range("B13:B16").Font.Color = RGB(71, 85, 105)
wsDash.Range("B13:B16").IndentLevel = 1
wsDash.Range("B13").Value = "Klien"
wsDash.Range("B14").Value = "Status"
wsDash.Range("B15").Value = "Berlaku"
wsDash.Range("B16").Value = "Perangkat"
wsDash.Range("C13:C16").Font.Name = "Consolas"
wsDash.Range("C13:C16").Font.Size = 9
wsDash.Range("C13:C16").Font.Bold = True
wsDash.Range("C13").Value = "-"
wsDash.Range("C14").Value = "BELUM AKTIF"
wsDash.Range("C15").Value = "-"
wsDash.Range("C16").Value = "-"

wsDash.Rows(18).RowHeight = 25
wsDash.Rows(19).RowHeight = 25
AddAppButton wsDash, wsDash.Range("B18:C18"), "Cek / Aktivasi Lisensi", "CekLisensiAHAMathLab", RGB(29, 78, 216), RGB(255, 255, 255)
AddAppButton wsDash, wsDash.Range("B19:C19"), "Reset Lisensi PC Ini", "ResetLisensiLokalVBA", RGB(100, 116, 139), RGB(255, 255, 255)

' Welcome Banner
wsDash.Range("E5:L5").Merge
wsDash.Range("E5").Value = "Selamat Datang di Workspace Aplikasi AHA MATH LAB"
wsDash.Range("E5").Font.Bold = True
wsDash.Range("E5").Font.Size = 11.5
wsDash.Range("E5").Font.Color = RGB(30, 58, 138)
wsDash.Range("E5:L5").Interior.Color = RGB(239, 246, 255)
wsDash.Range("E5").IndentLevel = 1

wsDash.Range("E6:L6").Merge
wsDash.Range("E6").Value = "Pilih salah satu dari 5 modul Math Lab di bawah ini. Sheet kontrol lisensi AHA_MATH_LAB tersembunyi & terproteksi otomatis."
wsDash.Range("E6").Font.Size = 9
wsDash.Range("E6").Font.Color = RGB(30, 64, 175)
wsDash.Range("E6:L6").Interior.Color = RGB(239, 246, 255)
wsDash.Range("E6").IndentLevel = 1

' 3 KPI Tiles (tanpa range multi-area koma)
StyleKpiTile wsDash, 8, 5, 6, "MODUL TERSEDIA", "5 Fitur Math Lab", RGB(29, 78, 216)
StyleKpiTile wsDash, 8, 8, 9, "BATAS PERANGKAT", "Maks. 2 Perangkat", RGB(15, 23, 42)
StyleKpiTile wsDash, 8, 11, 12, "PROTEKSI LISENSI", "VeryHidden + Lock", RGB(4, 120, 87)

' Section Bar 5 Fitur Math Lab
wsDash.Range("E12:L12").Merge
wsDash.Range("E12").Value = "5 FITUR UTAMA AHA MATH LAB - PELUNCUR MODUL"
wsDash.Range("E12:L12").Interior.Color = RGB(29, 78, 216)
wsDash.Range("E12").Font.Bold = True
wsDash.Range("E12").Font.Color = RGB(255, 255, 255)
wsDash.Range("E12").IndentLevel = 1

' Bento Grid 6 Kartu (Baris 14-16 & 18-20)
StyleModuleCard wsDash, 14, 5, 6, "1. Bank Soal", "Latihan & penyimpanan soal matematika terstruktur", "Buka Bank Soal ->", "BukaModulBankSoal", RGB(29, 78, 216)
StyleModuleCard wsDash, 14, 8, 9, "2. Kalkulator Aljabar", "Pemecah persamaan kuadrat, diskriminan & akar", "Buka Aljabar ->", "BukaModulAljabar", RGB(29, 78, 216)
StyleModuleCard wsDash, 14, 11, 12, "3. Geometri Visual", "Luas, keliling & volume bangun datar/ruang", "Buka Geometri ->", "BukaModulGeometri", RGB(29, 78, 216)

StyleModuleCard wsDash, 18, 5, 6, "4. Statistika Data", "Mean, median, min, max & simpangan baku", "Buka Statistika ->", "BukaModulStatistika", RGB(29, 78, 216)
StyleModuleCard wsDash, 18, 8, 9, "5. Laporan Nilai", "Rekap tugas, UTS, UAS & predikat otomatis", "Buka Laporan ->", "BukaModulLaporan", RGB(29, 78, 216)
StyleModuleCard wsDash, 18, 11, 12, "Keamanan & Lisensi", "Sheet AHA_MATH_LAB tersembunyi & terkunci", "Verifikasi Ulang", "CekLisensiAHAMathLab", RGB(15, 23, 42)

' Bar Kontrol Admin (.XLSM): Buka & Edit Sheet/Menu atau Kunci Mode Pengguna
wsDash.Rows(22).RowHeight = 26
wsDash.Range("B22:C22").Merge
wsDash.Range("B22").Value = "KONTROL ADMIN (.XLSM)"
wsDash.Range("B22:C22").Interior.Color = RGB(30, 41, 59)
wsDash.Range("B22").Font.Bold = True
wsDash.Range("B22").Font.Size = 9.5
wsDash.Range("B22").Font.Color = RGB(255, 255, 255)
wsDash.Range("B22").IndentLevel = 1

AddAppButton wsDash, wsDash.Range("E22:F22"), "Mode Edit Admin (Buka Semua)", "BukaModeEditAdmin", RGB(79, 70, 229), RGB(255, 255, 255)
AddAppButton wsDash, wsDash.Range("H22:I22"), "Edit Menu / Tambah Sheet", "KelolaMenuDashboardAdmin", RGB(15, 118, 110), RGB(255, 255, 255)
AddAppButton wsDash, wsDash.Range("K22:L22"), "Kunci Mode Pengguna", "KunciKembaliModeUser", RGB(71, 85, 105), RGB(255, 255, 255)

HideGridlines wsDash

' ==================== 2. LIMA SHEET FITUR MATH LAB ====================
' Modul 1: Bank Soal
Set wsM1 = wb.Worksheets.Add(, wb.Sheets(wb.Sheets.Count))
wsM1.Name = "1_Bank_Soal"
wsM1.Tab.Color = RGB(37, 99, 235)
wsM1.Columns("A").ColumnWidth = 3
wsM1.Columns("B").ColumnWidth = 6
wsM1.Columns("C").ColumnWidth = 22
wsM1.Columns("D").ColumnWidth = 14
wsM1.Columns("E").ColumnWidth = 38
wsM1.Columns("F").ColumnWidth = 20
wsM1.Columns("G").ColumnWidth = 22
wsM1.Rows(2).RowHeight = 28
wsM1.Range("B2:F2").Merge
wsM1.Range("B2").Value = "MODUL 1 - BANK SOAL & LATIHAN MATEMATIKA"
wsM1.Range("B2:F2").Interior.Color = RGB(15, 23, 42)
wsM1.Range("B2").Font.Bold = True
wsM1.Range("B2").Font.Size = 12
wsM1.Range("B2").Font.Color = RGB(255, 255, 255)
AddBackToDashButton wsM1, wsM1.Range("G2")
wsM1.Rows(4).RowHeight = 24
wsM1.Range("B4:G4").Value = Array("No", "Topik / Bab", "Tingkat", "Pertanyaan Matematika", "Kunci Jawaban", "Skor")
wsM1.Range("B4:G4").Interior.Color = RGB(29, 78, 216)
wsM1.Range("B4:G4").Font.Bold = True
wsM1.Range("B4:G4").Font.Color = RGB(255, 255, 255)
wsM1.Range("B5:G5").Value = Array(1, "Persamaan Kuadrat", "Sedang", "Tentukan akar-akar dari x^2 - 5x + 6 = 0", "x = 2 atau x = 3", 20)
wsM1.Range("B6:G6").Value = Array(2, "Geometri Lingkaran", "Mudah", "Hitung luas lingkaran jari-jari r = 7 cm", "154 cm^2", 15)
wsM1.Range("B7:G7").Value = Array(3, "Statistika Dasar", "Mudah", "Hitung rata-rata data 70, 80, 90, 80", "80", 15)
For r = 5 To 7
    wsM1.Rows(r).RowHeight = 22
Next
wsM1.Range("B5:G7").Borders.LineStyle = 1
wsM1.Range("B5:G7").Borders.Color = RGB(226, 232, 240)
HideGridlines wsM1

' Modul 2: Kalkulator Aljabar
Set wsM2 = wb.Worksheets.Add(, wb.Sheets(wb.Sheets.Count))
wsM2.Name = "2_Kalkulator_Aljabar"
wsM2.Tab.Color = RGB(37, 99, 235)
wsM2.Columns("A").ColumnWidth = 3
wsM2.Columns("B").ColumnWidth = 22
wsM2.Columns("C").ColumnWidth = 22
wsM2.Columns("D").ColumnWidth = 34
wsM2.Rows(2).RowHeight = 28
wsM2.Range("B2:C2").Merge
wsM2.Range("B2").Value = "MODUL 2 - KALKULATOR ALJABAR (ax^2 + bx + c = 0)"
wsM2.Range("B2:C2").Interior.Color = RGB(15, 23, 42)
wsM2.Range("B2").Font.Bold = True
wsM2.Range("B2").Font.Size = 11
wsM2.Range("B2").Font.Color = RGB(255, 255, 255)
AddBackToDashButton wsM2, wsM2.Range("D2")
wsM2.Rows(4).RowHeight = 24
wsM2.Range("B4:D4").Value = Array("Parameter", "Nilai Input / Hasil", "Rumus / Keterangan")
wsM2.Range("B4:D4").Interior.Color = RGB(29, 78, 216)
wsM2.Range("B4:D4").Font.Bold = True
wsM2.Range("B4:D4").Font.Color = RGB(255, 255, 255)
wsM2.Range("B5:D5").Value = Array("Koefisien a", 1, "Koefisien x^2 (ubah nilai sel C5)")
wsM2.Range("B6:D6").Value = Array("Koefisien b", -5, "Koefisien x (ubah nilai sel C6)")
wsM2.Range("B7:D7").Value = Array("Konstanta c", 6, "Konstanta bebas (ubah nilai sel C7)")
wsM2.Range("B8").Value = "Diskriminan (D)"
wsM2.Range("C8").Formula = "=C6^2-4*C5*C7"
wsM2.Range("D8").Value = "D = b^2 - 4ac"
wsM2.Range("B9").Value = "Akar x1"
wsM2.Range("C9").Formula = "=IF(C8<0,""Akar Imajiner"",(-C6+SQRT(C8))/(2*C5))"
wsM2.Range("D9").Value = "(-b + akar(D)) / 2a"
wsM2.Range("B10").Value = "Akar x2"
wsM2.Range("C10").Formula = "=IF(C8<0,""Akar Imajiner"",(-C6-SQRT(C8))/(2*C5))"
wsM2.Range("D10").Value = "(-b - akar(D)) / 2a"
For r = 5 To 10
    wsM2.Rows(r).RowHeight = 22
Next
wsM2.Range("B5:D10").Borders.LineStyle = 1
wsM2.Range("B5:D10").Borders.Color = RGB(226, 232, 240)
wsM2.Range("C5:C10").Font.Bold = True
HideGridlines wsM2

' Modul 3: Geometri Visual
Set wsM3 = wb.Worksheets.Add(, wb.Sheets(wb.Sheets.Count))
wsM3.Name = "3_Geometri_Visual"
wsM3.Tab.Color = RGB(37, 99, 235)
wsM3.Columns("A").ColumnWidth = 3
wsM3.Columns("B").ColumnWidth = 24
wsM3.Columns("C").ColumnWidth = 14
wsM3.Columns("D").ColumnWidth = 14
wsM3.Columns("E").ColumnWidth = 20
wsM3.Columns("F").ColumnWidth = 24
wsM3.Rows(2).RowHeight = 28
wsM3.Range("B2:E2").Merge
wsM3.Range("B2").Value = "MODUL 3 - GEOMETRI BANGUN DATAR & BANGUN RUANG"
wsM3.Range("B2:E2").Interior.Color = RGB(15, 23, 42)
wsM3.Range("B2").Font.Bold = True
wsM3.Range("B2").Font.Size = 11.5
wsM3.Range("B2").Font.Color = RGB(255, 255, 255)
AddBackToDashButton wsM3, wsM3.Range("F2")
wsM3.Rows(4).RowHeight = 24
wsM3.Range("B4:F4").Value = Array("Bangun Geometri", "Dimensi 1", "Dimensi 2", "Luas / Permukaan", "Keliling / Volume")
wsM3.Range("B4:F4").Interior.Color = RGB(29, 78, 216)
wsM3.Range("B4:F4").Font.Bold = True
wsM3.Range("B4:F4").Font.Color = RGB(255, 255, 255)
wsM3.Range("B5:D5").Value = Array("Persegi Panjang (p, l)", 12, 8)
wsM3.Range("E5").Formula = "=C5*D5"
wsM3.Range("F5").Formula = "=2*(C5+D5)"
wsM3.Range("B6:D6").Value = Array("Lingkaran (r)", 7, "-")
wsM3.Range("E6").Formula = "=ROUND(PI()*C6^2,2)"
wsM3.Range("F6").Formula = "=ROUND(2*PI()*C6,2)"
wsM3.Range("B7:D7").Value = Array("Tabung (r, t)", 7, 10)
wsM3.Range("E7").Formula = "=ROUND(2*PI()*C7*(C7+D7),2)"
wsM3.Range("F7").Formula = "=ROUND(PI()*C7^2*D7,2)"
For r = 5 To 7
    wsM3.Rows(r).RowHeight = 22
Next
wsM3.Range("B5:F7").Borders.LineStyle = 1
wsM3.Range("B5:F7").Borders.Color = RGB(226, 232, 240)
HideGridlines wsM3

' Modul 4: Statistika Data
Set wsM4 = wb.Worksheets.Add(, wb.Sheets(wb.Sheets.Count))
wsM4.Name = "4_Statistika_Data"
wsM4.Tab.Color = RGB(37, 99, 235)
wsM4.Columns("A").ColumnWidth = 3
wsM4.Columns("B").ColumnWidth = 14
wsM4.Columns("C").ColumnWidth = 16
wsM4.Columns("D").ColumnWidth = 24
wsM4.Columns("E").ColumnWidth = 24
wsM4.Rows(2).RowHeight = 28
wsM4.Range("B2:D2").Merge
wsM4.Range("B2").Value = "MODUL 4 - STATISTIKA & ANALISIS DATA"
wsM4.Range("B2:D2").Interior.Color = RGB(15, 23, 42)
wsM4.Range("B2").Font.Bold = True
wsM4.Range("B2").Font.Size = 11.5
wsM4.Range("B2").Font.Color = RGB(255, 255, 255)
AddBackToDashButton wsM4, wsM4.Range("E2")
wsM4.Rows(4).RowHeight = 24
wsM4.Range("B4:E4").Value = Array("Sampel Ke-", "Nilai Data", "Ukuran Statistik", "Hasil Perhitungan")
wsM4.Range("B4:E4").Interior.Color = RGB(29, 78, 216)
wsM4.Range("B4:E4").Font.Bold = True
wsM4.Range("B4:E4").Font.Color = RGB(255, 255, 255)
wsM4.Range("B5:C5").Value = Array(1, 78)
wsM4.Range("B6:C6").Value = Array(2, 85)
wsM4.Range("B7:C7").Value = Array(3, 92)
wsM4.Range("B8:C8").Value = Array(4, 80)
wsM4.Range("B9:C9").Value = Array(5, 83)
wsM4.Range("B10:C10").Value = Array(6, 93)
wsM4.Range("D5").Value = "Jumlah Data (n)"
wsM4.Range("E5").Formula = "=COUNT(C5:C10)"
wsM4.Range("D6").Value = "Rata-rata (Mean)"
wsM4.Range("E6").Formula = "=ROUND(AVERAGE(C5:C10),2)"
wsM4.Range("D7").Value = "Median (Nilai Tengah)"
wsM4.Range("E7").Formula = "=MEDIAN(C5:C10)"
wsM4.Range("D8").Value = "Nilai Minimum"
wsM4.Range("E8").Formula = "=MIN(C5:C10)"
wsM4.Range("D9").Value = "Nilai Maksimum"
wsM4.Range("E9").Formula = "=MAX(C5:C10)"
wsM4.Range("D10").Value = "Simpangan Baku"
wsM4.Range("E10").Formula = "=ROUND(STDEV(C5:C10),2)"
For r = 5 To 10
    wsM4.Rows(r).RowHeight = 22
Next
wsM4.Range("B5:E10").Borders.LineStyle = 1
wsM4.Range("B5:E10").Borders.Color = RGB(226, 232, 240)
HideGridlines wsM4

' Modul 5: Laporan Nilai
Set wsM5 = wb.Worksheets.Add(, wb.Sheets(wb.Sheets.Count))
wsM5.Name = "5_Laporan_Nilai"
wsM5.Tab.Color = RGB(37, 99, 235)
wsM5.Columns("A").ColumnWidth = 3
wsM5.Columns("B").ColumnWidth = 22
wsM5.Columns("C").ColumnWidth = 14
wsM5.Columns("D").ColumnWidth = 12
wsM5.Columns("E").ColumnWidth = 12
wsM5.Columns("F").ColumnWidth = 14
wsM5.Columns("G").ColumnWidth = 12
wsM5.Columns("H").ColumnWidth = 22
wsM5.Rows(2).RowHeight = 28
wsM5.Range("B2:G2").Merge
wsM5.Range("B2").Value = "MODUL 5 - LAPORAN & REKAP NILAI SISWA"
wsM5.Range("B2:G2").Interior.Color = RGB(15, 23, 42)
wsM5.Range("B2").Font.Bold = True
wsM5.Range("B2").Font.Size = 11.5
wsM5.Range("B2").Font.Color = RGB(255, 255, 255)
AddBackToDashButton wsM5, wsM5.Range("H2")
wsM5.Rows(4).RowHeight = 24
wsM5.Range("B4:H4").Value = Array("Nama Siswa", "Tugas (30%)", "UTS (30%)", "UAS (40%)", "Nilai Akhir", "Predikat", "Keterangan")
wsM5.Range("B4:H4").Interior.Color = RGB(29, 78, 216)
wsM5.Range("B4:H4").Font.Bold = True
wsM5.Range("B4:H4").Font.Color = RGB(255, 255, 255)
wsM5.Range("B5:E5").Value = Array("Ahmad Pratama", 88, 84, 90)
wsM5.Range("F5").Formula = "=ROUND(0.3*C5+0.3*D5+0.4*E5,1)"
wsM5.Range("G5").Formula = "=IF(F5>=85,""A"",IF(F5>=75,""B"",""C""))"
wsM5.Range("H5").Formula = "=IF(F5>=75,""Lulus"",""Remidi"")"
wsM5.Range("B6:E6").Value = Array("Siti Rahmawati", 80, 78, 82)
wsM5.Range("F6").Formula = "=ROUND(0.3*C6+0.3*D6+0.4*E6,1)"
wsM5.Range("G6").Formula = "=IF(F6>=85,""A"",IF(F6>=75,""B"",""C""))"
wsM5.Range("H6").Formula = "=IF(F6>=75,""Lulus"",""Remidi"")"
For r = 5 To 6
    wsM5.Rows(r).RowHeight = 22
Next
wsM5.Range("B5:H6").Borders.LineStyle = 1
wsM5.Range("B5:H6").Borders.Color = RGB(226, 232, 240)
HideGridlines wsM5

' ==================== 3. SHEET TERSEMBUNYI & TERPROTEKSI: AHA_MATH_LAB ====================
Set wsLic = wb.Worksheets.Add(, wb.Sheets(wb.Sheets.Count))
wsLic.Name = "AHA_MATH_LAB"

wsLic.Columns("A").ColumnWidth = 22
wsLic.Columns("B").ColumnWidth = 28
wsLic.Columns("C").ColumnWidth = 38
wsLic.Columns("D").ColumnWidth = 34

wsLic.Rows(1).RowHeight = 30
wsLic.Range("A1:D1").Merge
wsLic.Range("A1").Value = "AHA MATH LAB - LEMBAR KONTROL LISENSI INTERNAL (v1.8.0)"
wsLic.Range("A1:D1").Interior.Color = RGB(15, 23, 42)
wsLic.Range("A1").Font.Name = "Segoe UI"
wsLic.Range("A1").Font.Size = 13
wsLic.Range("A1").Font.Bold = True
wsLic.Range("A1").Font.Color = RGB(255, 255, 255)
wsLic.Range("A1").VerticalAlignment = -4108

wsLic.Rows(2).RowHeight = 20
wsLic.Range("A2:D2").Merge
wsLic.Range("A2").Value = "Sheet ini disembunyikan (VeryHidden) & diproteksi agar tidak dapat diedit pengguna"
wsLic.Range("A2:D2").Interior.Color = RGB(239, 246, 255)
wsLic.Range("A2").Font.Name = "Segoe UI"
wsLic.Range("A2").Font.Size = 9.5
wsLic.Range("A2").Font.Bold = True
wsLic.Range("A2").Font.Color = RGB(30, 58, 138)
wsLic.Range("A2").VerticalAlignment = -4108

wsLic.Rows(4).RowHeight = 24
wsLic.Range("A4:D4").Value = Array("Parameter Lisensi", "Deskripsi", "Nilai / Status Live (VBA)", "Keterangan")
wsLic.Range("A4:D4").Interior.Color = RGB(29, 78, 216)
wsLic.Range("A4:D4").Font.Name = "Segoe UI"
wsLic.Range("A4:D4").Font.Bold = True
wsLic.Range("A4:D4").Font.Color = RGB(255, 255, 255)
wsLic.Range("A4:D4").VerticalAlignment = -4108

wsLic.Range("A5:D5").Value = Array("Kode Lisensi", "Kode aktif perangkat ini", "Menunggu Aktivasi...", "Sel C5 otomatis diisi oleh VBA")
wsLic.Range("A6:D6").Value = Array("Status Aktivasi", "Hasil validasi server", "BELUM DIVERIFIKASI", "Sel C6 berubah hijau bila VALID")
wsLic.Range("A7:D7").Value = Array("Perangkat & HWID", "ID perangkat terikat (Slot 1/2)", "-", "Sel C7 otomatis diisi oleh VBA")
wsLic.Range("A8:D8").Value = Array("Terakhir Verifikasi", "Waktu cek lisensi terakhir", "-", "Sel C8 otomatis diisi oleh VBA")
wsLic.Range("A9:D9").Value = Array("Nama Klien", "Pemilik lisensi terdaftar", "-", "Sel C9 otomatis diisi oleh VBA")
wsLic.Range("A10:D10").Value = Array("Masa Berlaku", "Batas tanggal kedaluwarsa", "-", "Sel C10 otomatis diisi oleh VBA")
wsLic.Range("A11:C11").Value = Array("Endpoint Server", "URL Web App Apps Script", "${safeUrl}")
wsLic.Range("C11:D11").Merge

For r = 5 To 11
    wsLic.Rows(r).RowHeight = 22
Next
Set rng = wsLic.Range("A5:D11")
rng.Font.Name = "Segoe UI"
rng.Font.Size = 10
rng.VerticalAlignment = -4108
rng.Borders.LineStyle = 1
rng.Borders.Color = RGB(226, 232, 240)
wsLic.Range("A5:A11").Font.Bold = True
wsLic.Range("C5:C10").Font.Name = "Consolas"
wsLic.Range("C5:C10").Font.Bold = True
wsLic.Range("C6").Interior.Color = RGB(255, 251, 235)
wsLic.Range("C6").Font.Color = RGB(180, 83, 9)

' Kunci seluruh sel, sembunyikan VeryHidden (2), dan proteksi dengan password
wsLic.Cells.Locked = True
wsLic.Protect "AHAMATHLAB2026", True, True, True, True
wsLic.Visible = 2 ' xlSheetVeryHidden

' Kunci tata letak Dashboard sambil menjaga tombol macro tetap bisa diklik
wsDash.Protect "AHAMATHLAB2026", True, True, True, True
wb.Protect "AHAMATHLAB2026", True, False
wsDash.Activate

On Error Resume Next
Set vbMod = wb.VBProject.VBComponents.Add(1) ' vbext_ct_StdModule
If Err.Number <> 0 Then
    wb.Close False
    xlApp.Quit
    MsgBox "Aktifkan opsi di Excel: File > Options > Trust Center > Trust Center Settings > Macro Settings > centang 'Trust access to the VBA project object model', lalu jalankan ulang file ini.", 48, "Izin VBA Project Diperlukan"
    WScript.Quit 1
End If
On Error GoTo 0

vbMod.Name = "AHA_Math_Lab_License"
vbMod.CodeModule.AddFromString vbaCode

Set vbThis = wb.VBProject.VBComponents("ThisWorkbook")
vbThis.CodeModule.AddFromString "Private Sub Workbook_Open()" & vbCrLf & "    CekLisensiAHAMathLab" & vbCrLf & "End Sub"

On Error Resume Next
wb.SaveAs outPath, 52 ' xlOpenXMLWorkbookMacroEnabled (.xlsm)
If Err.Number <> 0 Then
    saveErr = Err.Description
    On Error GoTo 0
    wb.Close False
    xlApp.Quit
    MsgBox "Gagal menyimpan file .xlsm (pastikan file AHA_MATH_LAB_Protected.xlsm tidak sedang terbuka di Excel):" & vbCrLf & saveErr, 16, "AHA MATH LAB"
    WScript.Quit 1
End If
On Error GoTo 0

wb.Close False
xlApp.Quit

MsgBox "Berhasil! File Excel bermacro dengan Dashboard Aplikasi (5 Modul Math Lab) & sheet AHA_MATH_LAB tersembunyi/terproteksi telah dibuat di:" & vbCrLf & outPath, 64, "AHA MATH LAB v1.8.0"
`;

  const blob = new Blob([vbs], { type: 'text/vbscript;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = 'Buat_File_Excel_VBA_AHA_MATH_LAB.vbs';
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}


