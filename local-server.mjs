import 'dotenv/config';
import crypto from 'crypto';
import express from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Gunakan PORT dari host (mis. Hostinger Node.js App), fallback ke AHA_LOCAL_PORT atau 9510 lokal
const PORT = Number(process.env.PORT) || Number(process.env.AHA_LOCAL_PORT) || 9510;
const DIST_DIR = path.resolve(__dirname, 'dist');
const ORDERS_DATA_DIR = path.resolve(__dirname, '.aha-data');
const ORDERS_DATA_FILE = path.join(ORDERS_DATA_DIR, 'orders.json');
const VISITORS_DATA_FILE = path.join(ORDERS_DATA_DIR, 'visitors.json');
const HOSTINGER_DOMAIN_ROOT = (() => {
  const m = __dirname.match(/^(.*?)[/\\]hbuilds[/\\]versions[/\\][^/\\]+[/\\]nodejs$/i);
  return m && m[1] ? path.resolve(m[1]) : '';
})();
const MODULES_STORAGE_DIR = process.env.AHA_MODULES_DIR
  ? path.resolve(process.env.AHA_MODULES_DIR)
  : HOSTINGER_DOMAIN_ROOT
  ? path.join(HOSTINGER_DOMAIN_ROOT, 'modul')
  : path.join(ORDERS_DATA_DIR, 'modul');
const MODULE_SECRET_FILE = HOSTINGER_DOMAIN_ROOT
  ? path.join(HOSTINGER_DOMAIN_ROOT, 'aha-secret.json')
  : path.join(ORDERS_DATA_DIR, 'aha-secret.json');
const MODULE_STORAGE_LABEL = process.env.AHA_MODULES_DIR
  ? path.basename(MODULES_STORAGE_DIR)
  : HOSTINGER_DOMAIN_ROOT
  ? `${path.basename(HOSTINGER_DOMAIN_ROOT)}/modul`
  : '.aha-data/modul';
const MODULE_ALLOWED_EXTENSIONS = new Set(['xlsm', 'xlsx', 'zip']);
const MODULE_MAX_BYTES = 25 * 1024 * 1024;
const MODULE_TOKEN_REGEX = /^[A-Za-z0-9_.\-~+=\/]{16,128}$/;

function isValidModuleToken(token) {
  return typeof token === 'string' && MODULE_TOKEN_REGEX.test(token.trim());
}

function constantTimeEquals(a, b) {
  const bufA = Buffer.from(String(a || ''), 'utf8');
  const bufB = Buffer.from(String(b || ''), 'utf8');
  if (bufA.length !== bufB.length || bufA.length === 0) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

function loadActiveModuleSecret() {
  const envSecret = String(process.env.AHA_UPLOAD_SECRET || '').trim();
  if (isValidModuleToken(envSecret)) {
    return { token: envSecret, source: 'env' };
  }
  try {
    if (fs.existsSync(MODULE_SECRET_FILE)) {
      const parsed = JSON.parse(fs.readFileSync(MODULE_SECRET_FILE, 'utf-8'));
      const fileToken = String(parsed?.token || '').trim();
      if (isValidModuleToken(fileToken)) {
        return { token: fileToken, source: 'node_secret_file' };
      }
    }
  } catch {
    // ignore corrupt secret file
  }
  return { token: '', source: 'none' };
}

function resolveModuleAllowedOrigin(req) {
  const origin = String(req.headers.origin || '').trim();
  if (!origin) return '';
  try {
    const parsed = new URL(origin);
    if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') return '';
    const host = parsed.hostname.toLowerCase();
    const serverHost = String(req.headers['x-forwarded-host'] || req.headers.host || '')
      .split(',')[0]
      .trim()
      .replace(/:\d+$/, '')
      .toLowerCase();
    if (serverHost && host === serverHost) return origin;
    if (host === 'aha-mathlab.com' || host === 'www.aha-mathlab.com') return origin;
    if (parsed.protocol === 'https:' && host.endsWith('.run.app')) return origin;
    if (host === 'localhost' || host === '127.0.0.1') return origin;
    return '';
  } catch {
    return '';
  }
}

const DEFAULT_SPREADSHEET_URL =
  process.env.AHA_SPREADSHEET_URL || 'https://s.id/db-mathlab';

const DEFAULT_GAS_URL =
  process.env.AHA_GAS_URL ||
  'https://script.google.com/macros/s/AKfycbw38a7cO133fQDKfRxf6fMr0kM1bhAPk0f5GNss66sP2iPRvlsOllH5mv-ECCKdQ14xNA/exec';

function readStoredOrders() {
  try {
    if (!fs.existsSync(ORDERS_DATA_FILE)) return [];
    const raw = fs.readFileSync(ORDERS_DATA_FILE, 'utf-8');
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function writeStoredOrders(orders) {
  fs.mkdirSync(ORDERS_DATA_DIR, { recursive: true });
  fs.writeFileSync(ORDERS_DATA_FILE, JSON.stringify(orders, null, 2), 'utf-8');
}

function getTodayDateKey() {
  const d = new Date();
  const pad = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

function readStoredVisitors() {
  try {
    if (!fs.existsSync(VISITORS_DATA_FILE)) {
      return { totalVisits: 0, uniqueTotal: 0, uniqueIds: [], daily: {}, lastUpdated: '' };
    }
    const raw = fs.readFileSync(VISITORS_DATA_FILE, 'utf-8');
    const parsed = JSON.parse(raw);
    const uniqueIds = Array.isArray(parsed.uniqueIds)
      ? parsed.uniqueIds.filter((id) => typeof id === 'string')
      : [];
    return {
      totalVisits: Number.isFinite(Number(parsed.totalVisits)) ? Math.max(0, Number(parsed.totalVisits)) : 0,
      uniqueTotal: Number.isFinite(Number(parsed.uniqueTotal))
        ? Math.max(uniqueIds.length, Number(parsed.uniqueTotal))
        : uniqueIds.length,
      uniqueIds,
      daily: parsed.daily && typeof parsed.daily === 'object' ? parsed.daily : {},
      lastUpdated: typeof parsed.lastUpdated === 'string' ? parsed.lastUpdated : '',
    };
  } catch {
    return { totalVisits: 0, uniqueTotal: 0, uniqueIds: [], daily: {}, lastUpdated: '' };
  }
}

function writeStoredVisitors(data) {
  fs.mkdirSync(ORDERS_DATA_DIR, { recursive: true });
  fs.writeFileSync(VISITORS_DATA_FILE, JSON.stringify(data, null, 2), 'utf-8');
}

function toVisitorResponse(data) {
  const todayDate = getTodayDateKey();
  return {
    success: true,
    totalVisits: data.totalVisits,
    uniqueVisitors: Math.max(data.uniqueTotal, data.uniqueIds.length),
    todayVisits: Number(data.daily[todayDate] || 0),
    todayDate,
  };
}

function formatNow() {
  const d = new Date();
  const pad = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(
    d.getHours()
  )}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`;
}

async function startLocalServer() {
  const app = express();
  const defaultJsonParser = express.json({ limit: '5mb' });
  app.use((req, res, next) => {
    if (req.path === '/modul/aha-upload' || req.path === '/modul/aha-upload.php') {
      return next();
    }
    return defaultJsonParser(req, res, next);
  });

  // CORS sederhana untuk endpoint publik non-upload
  app.use((req, res, next) => {
    if (req.path === '/modul/aha-upload' || req.path === '/modul/aha-upload.php') {
      res.setHeader('Vary', 'Origin');
      const allowedOrigin = resolveModuleAllowedOrigin(req);
      if (allowedOrigin) {
        res.setHeader('Access-Control-Allow-Origin', allowedOrigin);
        res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
        res.setHeader('Access-Control-Allow-Headers', 'Content-Type, X-Upload-Token, Authorization');
      }
      return next();
    }
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Access-Control-Allow-Methods', 'GET, POST, DELETE, OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
    next();
  });

  // Endpoint Upload Modul Native Node.js (untuk Hostinger Web app / Node.js Hosting)
  const moduleUploadBodyParsers = [
    express.text({ type: 'text/plain', limit: '40mb' }),
    express.json({ limit: '40mb' }),
  ];

  app.options(['/modul/aha-upload', '/modul/aha-upload.php'], (_req, res) => {
    return res.status(204).end();
  });

  app.post(['/modul/aha-upload', '/modul/aha-upload.php'], ...moduleUploadBodyParsers, (req, res) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');

    const secretMeta = loadActiveModuleSecret();
    if (!isValidModuleToken(secretMeta.token)) {
      return res.status(500).json({
        success: false,
        secretSource: 'none',
        message:
          'AHA_UPLOAD_SECRET belum diatur di server Node.js. Buka Hostinger > Web app > Variabel environment, tambahkan AHA_UPLOAD_SECRET (minimal 16 karakter, sama dengan Token Rahasia di dashboard), lalu Redeploy.',
      });
    }

    let payload = {};
    if (typeof req.body === 'string' && req.body.trim()) {
      try {
        payload = JSON.parse(req.body);
      } catch {
        return res.status(400).json({ success: false, message: 'Payload JSON tidak valid.' });
      }
    } else if (req.body && typeof req.body === 'object') {
      payload = req.body;
    }

    const providedToken = String(
      req.headers['x-upload-token'] || payload.token || ''
    ).trim();

    if (!providedToken || !constantTimeEquals(secretMeta.token, providedToken)) {
      return res.status(403).json({
        success: false,
        message: 'Token autentikasi Hostinger tidak valid.',
      });
    }

    const baseUrl = `${getBaseUrl(req)}/modul/`;
    const action = String(payload.action || 'upload').trim();

    if (action === 'ping') {
      fs.mkdirSync(MODULES_STORAGE_DIR, { recursive: true });
      return res.json({
        success: true,
        baseUrl,
        secretSource: secretMeta.source,
        message: `Koneksi Hostinger Node.js Uploader aktif (folder simpan: ${MODULE_STORAGE_LABEL}).`,
      });
    }

    if (action === 'save_secret') {
      if (secretMeta.source === 'env') {
        return res.status(400).json({
          success: false,
          message:
            'Token saat ini dikunci oleh Variabel Environment AHA_UPLOAD_SECRET di Hostinger. Ubah nilainya langsung di menu Web app > Variabel environment lalu Redeploy.',
        });
      }
      const newToken = String(payload.new_token || '').trim();
      if (!isValidModuleToken(newToken)) {
        return res.status(400).json({
          success: false,
          message:
            'Format token baru tidak valid. Gunakan 16-128 karakter huruf, angka, atau simbol aman (_ . - ~ + = /).',
        });
      }
      try {
        fs.mkdirSync(path.dirname(MODULE_SECRET_FILE), { recursive: true });
        fs.writeFileSync(
          MODULE_SECRET_FILE,
          JSON.stringify({ token: newToken, updatedAt: formatNow() }, null, 2),
          { encoding: 'utf-8', mode: 0o600 }
        );
        return res.json({
          success: true,
          secretLocation: 'node_secret_file',
          message: 'Token rahasia server Node.js berhasil diperbarui.',
        });
      } catch {
        return res.status(500).json({
          success: false,
          message: 'Gagal menyimpan token rahasia ke penyimpanan server.',
        });
      }
    }

    const rawFilename = String(payload.filename || '').trim();
    const baseName = path.basename(rawFilename.replace(/\\/g, '/'));
    const safeFilename = baseName
      .replace(/[^A-Za-z0-9._-]+/g, '_')
      .replace(/\.{2,}/g, '.');
    const ext = path.extname(safeFilename).slice(1).toLowerCase();

    if (!safeFilename || safeFilename.includes('..') || !MODULE_ALLOWED_EXTENSIONS.has(ext)) {
      return res.status(400).json({
        success: false,
        message: 'Nama atau ekstensi file tidak diizinkan. Hanya .xlsm, .xlsx, atau .zip.',
      });
    }

    const rawB64 = String(payload.base64 || '')
      .trim()
      .replace(/^data:[^;]+;base64,/, '');
    if (!rawB64) {
      return res.status(400).json({ success: false, message: 'Data file kosong.' });
    }

    const binaryBuffer = Buffer.from(rawB64, 'base64');
    if (binaryBuffer.length === 0) {
      return res.status(400).json({ success: false, message: 'Data base64 tidak valid.' });
    }
    if (binaryBuffer.length > MODULE_MAX_BYTES) {
      return res.status(413).json({
        success: false,
        message: 'Ukuran file melebihi batas 25 MB.',
      });
    }

    try {
      fs.mkdirSync(MODULES_STORAGE_DIR, { recursive: true });
      const targetPath = path.resolve(MODULES_STORAGE_DIR, safeFilename);
      if (!targetPath.startsWith(MODULES_STORAGE_DIR + path.sep)) {
        return res.status(400).json({ success: false, message: 'Lokasi file tidak valid.' });
      }
      fs.writeFileSync(targetPath, binaryBuffer);
      return res.json({
        success: true,
        filename: safeFilename,
        url: `${baseUrl}${encodeURIComponent(safeFilename)}`,
        baseUrl,
        bytes: binaryBuffer.length,
        message: `Berhasil mengunggah ${safeFilename} ke folder ${MODULE_STORAGE_LABEL}.`,
      });
    } catch {
      return res.status(500).json({
        success: false,
        message: 'Gagal menyimpan file modul ke server.',
      });
    }
  });

  // Unduhan langsung hanya untuk file modul yang diizinkan (.xlsm/.xlsx/.zip)
  app.get('/modul/:filename', (req, res, next) => {
    const requested = String(req.params.filename || '').trim();
    const safeName = path.basename(requested);
    const ext = path.extname(safeName).slice(1).toLowerCase();
    if (!MODULE_ALLOWED_EXTENSIONS.has(ext) || safeName !== requested) {
      return next();
    }
    const candidateDirs = [
      MODULES_STORAGE_DIR,
      ...(HOSTINGER_DOMAIN_ROOT
        ? [path.join(HOSTINGER_DOMAIN_ROOT, 'public_html', 'modul')]
        : []),
      path.resolve(DIST_DIR, 'modul'),
    ];
    for (const dir of candidateDirs) {
      const resolvedFile = path.resolve(dir, safeName);
      if (
        resolvedFile.startsWith(dir + path.sep) &&
        fs.existsSync(resolvedFile) &&
        fs.statSync(resolvedFile).isFile()
      ) {
        res.setHeader('X-Content-Type-Options', 'nosniff');
        return res.download(resolvedFile, safeName);
      }
    }
    return res.status(404).type('text/plain').send('File modul tidak ditemukan.');
  });

  // Endpoint Konfigurasi Server
  app.get('/api/server-config', (_req, res) => {
    res.json({
      appName: 'AHA MATH LAB',
      version: '2.7.0',
      adminEmail: 'admin@aha-mathlab.com',
      port: PORT,
      preconnected: Boolean(DEFAULT_GAS_URL),
      gasUrl: DEFAULT_GAS_URL,
      spreadsheetUrl: DEFAULT_SPREADSHEET_URL,
      autoSyncIntervalMs: 60000,
    });
  });

  // Endpoint Penghitung Pengunjung Website
  app.get('/api/visitors', (_req, res) => {
    res.json(toVisitorResponse(readStoredVisitors()));
  });

  app.post('/api/visitors', (req, res) => {
    const body = req.body || {};
    const rawVisitorId = String(body.visitorId || '').trim();
    const visitorId = /^[A-Za-z0-9_-]{4,64}$/.test(rawVisitorId) ? rawVisitorId : '';
    const data = readStoredVisitors();
    const today = getTodayDateKey();
    data.totalVisits += 1;
    data.daily[today] = Number(data.daily[today] || 0) + 1;
    const dayKeys = Object.keys(data.daily).sort();
    if (dayKeys.length > 90) {
      for (const oldKey of dayKeys.slice(0, dayKeys.length - 90)) {
        delete data.daily[oldKey];
      }
    }
    if (visitorId && !data.uniqueIds.includes(visitorId)) {
      data.uniqueTotal = Math.max(data.uniqueTotal, data.uniqueIds.length) + 1;
      data.uniqueIds.push(visitorId);
      if (data.uniqueIds.length > 5000) {
        data.uniqueIds = data.uniqueIds.slice(data.uniqueIds.length - 5000);
      }
    }
    data.lastUpdated = formatNow();
    writeStoredVisitors(data);
    res.json(toVisitorResponse(data));
  });

  // Endpoint Database Pembelian & Konfirmasi Admin
  app.get('/api/orders', (req, res) => {
    const query = String(req.query.q || '').trim().toLowerCase();
    const orders = readStoredOrders();
    const filtered = query
      ? orders.filter(
          (o) =>
            String(o.order_id || '').toLowerCase() === query ||
            String(o.email_pembeli || '').toLowerCase() === query ||
            String(o.no_whatsapp || '').replace(/\D/g, '') === query.replace(/\D/g, '')
        )
      : orders;
    res.json({ success: true, orders: filtered });
  });

  app.post('/api/orders', (req, res) => {
    const body = req.body || {};
    const orders = readStoredOrders();
    const now = formatNow();
    const letters = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
    const rand8 = Array.from({ length: 8 }, () =>
      letters.charAt(Math.floor(Math.random() * letters.length))
    ).join('');
    const orderId =
      String(body.order_id || '').trim() ||
      `ORD.AHA-${now.slice(0, 10).replace(/-/g, '')}${rand8}`;

    const newOrder = {
      order_id: orderId,
      nama_pembeli: String(body.nama_pembeli || '').trim(),
      email_pembeli: String(body.email_pembeli || '').trim(),
      no_whatsapp: String(body.no_whatsapp || '').trim(),
      instansi: String(body.instansi || '').trim(),
      paket_id: String(body.paket_id || 'satuan_1'),
      paket_nama: String(body.paket_nama || 'Lisensi Per Modul'),
      durasi_hari: String(body.durasi_hari ?? '365'),
      allowed_labs: Array.isArray(body.allowed_labs) ? body.allowed_labs : [],
      kode_modul: String(body.kode_modul || '').trim().toUpperCase(),
      nama_modul: String(body.nama_modul || '').trim(),
      total_harga: Number(body.total_harga || 0),
      metode_pembayaran: String(body.metode_pembayaran || 'Transfer Bank BCA').trim() || 'Transfer Bank BCA',
      status: String(body.status || 'Menunggu Pembayaran'),
      nama_pengirim: String(body.nama_pengirim || '').trim(),
      referensi_pembayaran: String(body.referensi_pembayaran || '').trim(),
      bukti_bayar: String(body.bukti_bayar || ''),
      bukti_bayar_nama: String(body.bukti_bayar_nama || '').trim(),
      catatan_pembeli: String(body.catatan_pembeli || '').trim(),
      waktu_dibuat: String(body.waktu_dibuat || now),
      waktu_bayar: String(body.waktu_bayar || ''),
      waktu_konfirmasi: String(body.waktu_konfirmasi || ''),
      dikonfirmasi_oleh: String(body.dikonfirmasi_oleh || ''),
      catatan_admin: String(body.catatan_admin || ''),
      license_key: String(body.license_key || ''),
      file_modul_url: String(body.file_modul_url || ''),
    };

    const idx = orders.findIndex((o) => o.order_id === orderId);
    if (idx >= 0) {
      orders[idx] = newOrder;
    } else {
      orders.unshift(newOrder);
    }
    writeStoredOrders(orders);
    res.json({ success: true, order: newOrder });
  });

  app.post('/api/orders/pay', (req, res) => {
    const body = req.body || {};
    const orderId = String(body.order_id || '').trim();
    const orders = readStoredOrders();
    const idx = orders.findIndex((o) => o.order_id === orderId);
    if (idx < 0) {
      return res.status(404).json({ success: false, message: 'Pesanan tidak ditemukan.' });
    }
    const proofData = body.bukti_bayar !== undefined ? String(body.bukti_bayar || '') : String(orders[idx].bukti_bayar || '');
    if (proofData && !/^data:(image\/(png|jpeg|jpg|webp)|application\/pdf);base64,/i.test(proofData)) {
      return res.status(400).json({ success: false, message: 'Format bukti bayar harus JPG, PNG, WEBP, atau PDF.' });
    }
    orders[idx] = {
      ...orders[idx],
      metode_pembayaran: String(body.metode_pembayaran || orders[idx].metode_pembayaran || 'Transfer Bank BCA').trim(),
      nama_pengirim: String(body.nama_pengirim || '').trim(),
      referensi_pembayaran: String(body.referensi_pembayaran || '').trim(),
      bukti_bayar: proofData,
      bukti_bayar_nama:
        body.bukti_bayar_nama !== undefined
          ? String(body.bukti_bayar_nama || '').trim()
          : orders[idx].bukti_bayar_nama || '',
      catatan_pembeli:
        body.catatan_pembeli !== undefined
          ? String(body.catatan_pembeli).trim()
          : orders[idx].catatan_pembeli,
      status: 'Menunggu Konfirmasi Admin',
      waktu_bayar: formatNow(),
    };
    writeStoredOrders(orders);
    return res.json({ success: true, order: orders[idx] });
  });

  app.post('/api/orders/validate-payment', (req, res) => {
    const body = req.body || {};
    const orderId = String(body.order_id || '').trim();
    const orders = readStoredOrders();
    const idx = orders.findIndex((o) => o.order_id === orderId);
    if (idx < 0) {
      return res.status(404).json({ success: false, message: 'Pesanan tidak ditemukan.' });
    }
    orders[idx] = {
      ...orders[idx],
      status: 'Pembayaran Valid',
      dikonfirmasi_oleh: String(body.dikonfirmasi_oleh || 'Admin').trim(),
      catatan_admin:
        String(body.catatan_admin || '').trim() ||
        'Pemesanan dan pembayaran telah diverifikasi VALID oleh Admin.',
      waktu_konfirmasi: formatNow(),
    };
    writeStoredOrders(orders);
    return res.json({ success: true, order: orders[idx] });
  });

  app.post('/api/orders/confirm', (req, res) => {
    const body = req.body || {};
    const orderId = String(body.order_id || '').trim();
    const orders = readStoredOrders();
    const idx = orders.findIndex((o) => o.order_id === orderId);
    if (idx < 0) {
      return res.status(404).json({ success: false, message: 'Pesanan tidak ditemukan.' });
    }
    orders[idx] = {
      ...orders[idx],
      status: 'Dikonfirmasi',
      license_key: String(body.license_key || '').trim().toUpperCase(),
      file_modul_url:
        body.file_modul_url !== undefined
          ? String(body.file_modul_url || '').trim()
          : orders[idx].file_modul_url || '',
      dikonfirmasi_oleh: String(body.dikonfirmasi_oleh || 'Admin').trim(),
      catatan_admin: String(body.catatan_admin || '').trim(),
      waktu_konfirmasi: formatNow(),
    };
    writeStoredOrders(orders);
    return res.json({ success: true, order: orders[idx] });
  });

  app.post('/api/orders/reject', (req, res) => {
    const body = req.body || {};
    const orderId = String(body.order_id || '').trim();
    const orders = readStoredOrders();
    const idx = orders.findIndex((o) => o.order_id === orderId);
    if (idx < 0) {
      return res.status(404).json({ success: false, message: 'Pesanan tidak ditemukan.' });
    }
    orders[idx] = {
      ...orders[idx],
      status: 'Ditolak',
      dikonfirmasi_oleh: String(body.dikonfirmasi_oleh || 'Admin').trim(),
      catatan_admin: String(body.catatan_admin || '').trim(),
      waktu_konfirmasi: formatNow(),
    };
    writeStoredOrders(orders);
    return res.json({ success: true, order: orders[idx] });
  });

  app.post('/api/orders/cancel-confirm', (req, res) => {
    const body = req.body || {};
    const orderId = String(body.order_id || '').trim();
    const orders = readStoredOrders();
    const idx = orders.findIndex((o) => o.order_id === orderId);
    if (idx < 0) {
      return res.status(404).json({ success: false, message: 'Pesanan tidak ditemukan.' });
    }
    const existing = orders[idx];
    const hasPaymentProof = Boolean(
      String(existing.referensi_pembayaran || '').trim() ||
      String(existing.waktu_bayar || '').trim() ||
      String(existing.bukti_bayar || '').trim()
    );
    const nextStatus =
      body.next_status === 'Menunggu Pembayaran' || body.next_status === 'Menunggu Konfirmasi Admin'
        ? body.next_status
        : hasPaymentProof
        ? 'Menunggu Konfirmasi Admin'
        : 'Menunggu Pembayaran';
    const revokeLicense = Boolean(body.revoke_license);
    orders[idx] = {
      ...existing,
      status: nextStatus,
      license_key: revokeLicense ? '' : existing.license_key || '',
      file_modul_url: revokeLicense ? '' : existing.file_modul_url || '',
      dikonfirmasi_oleh: String(body.dikonfirmasi_oleh || 'Admin').trim(),
      catatan_admin: String(body.catatan_admin || '').trim(),
      waktu_konfirmasi: formatNow(),
    };
    writeStoredOrders(orders);
    return res.json({ success: true, order: orders[idx] });
  });

  app.delete('/api/orders', (req, res) => {
    const orderId = String(req.query.order_id || '').trim();
    const orders = readStoredOrders().filter((o) => o.order_id !== orderId);
    writeStoredOrders(orders);
    res.json({ success: true });
  });

  // Endpoint Pengurai Shortlink (s.id, bit.ly, tinyurl, dll.)
  app.get('/api/resolve-url', async (req, res) => {
    const rawUrl = String(req.query.url || '').trim();
    if (!rawUrl) {
      return res.status(400).json({ success: false, message: 'Parameter url diperlukan.' });
    }
    let target = rawUrl;
    if (!/^https?:\/\//i.test(target)) {
      target = 'https://' + target;
    }
    try {
      const response = await fetch(target, {
        method: 'GET',
        redirect: 'follow',
        headers: {
          'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AHA-MATH-LAB/2.1.0',
        },
      });
      const resolved = response.url || target;
      const sheetMatch = resolved.match(/\/d\/([a-zA-Z0-9-_]+)/);
      const isGas = resolved.includes('script.google.com') || resolved.includes('/exec');
      const isSheet = resolved.includes('docs.google.com/spreadsheets') || Boolean(sheetMatch);

      return res.json({
        success: true,
        originalUrl: rawUrl,
        resolvedUrl: resolved,
        isShortlink: rawUrl.toLowerCase() !== resolved.toLowerCase(),
        isGas,
        isSheet,
        spreadsheetId: sheetMatch ? sheetMatch[1] : null,
        message: 'URL berhasil diurai.',
      });
    } catch (err) {
      return res.json({
        success: false,
        originalUrl: rawUrl,
        resolvedUrl: target,
        message: 'Tidak dapat mengikuti redirect: ' + (err instanceof Error ? err.message : String(err)),
      });
    }
  });

  app.get('/api/health', (_req, res) => {
    res.json({ status: 'ok', port: PORT, timestamp: new Date().toISOString() });
  });

  // Unknown API routes return real 404 JSON
  app.all('/api/*', (_req, res) => {
    res.status(404).json({ success: false, error: 'Endpoint API tidak ditemukan.' });
  });

  const PUBLIC_DIR = path.resolve(__dirname, 'public');
  const resolveAssetFile = (relativePath) => {
    const inDist = path.join(DIST_DIR, relativePath);
    if (fs.existsSync(inDist)) return inDist;
    const inPublic = path.join(PUBLIC_DIR, relativePath);
    if (fs.existsSync(inPublic)) return inPublic;
    return null;
  };

  const getBaseUrl = (req) => {
    if (process.env.APP_URL) return process.env.APP_URL.replace(/\/+$/, '');
    const rawProto = String(req.headers['x-forwarded-proto'] || req.protocol || 'http').split(',')[0].trim().toLowerCase();
    const proto = rawProto === 'https' ? 'https' : 'http';
    const rawHost = String(req.headers['x-forwarded-host'] || req.get('host') || `localhost:${PORT}`).split(',')[0].trim();
    const safeHost = /^[a-zA-Z0-9.-]+(?::\d{1,5})?$/.test(rawHost) ? rawHost : `localhost:${PORT}`;
    return `${proto}://${safeHost}`;
  };

  const wantsMarkdown = (req) => {
    if (String(req.query.format || '').toLowerCase() === 'md') return true;
    const accept = String(req.headers.accept || '').toLowerCase();
    return accept.includes('text/markdown') || accept.includes('text/x-markdown');
  };

  const setDiscoverabilityHeaders = (res, baseUrl, canonicalPath) => {
    const canonical = `${baseUrl}${canonicalPath}`;
    res.setHeader('Vary', 'Accept');
    res.setHeader(
      'Link',
      [
        `<${canonical}>; rel="canonical"`,
        `<${baseUrl}/sitemap.xml>; rel="sitemap"; type="application/xml"`,
        `<${baseUrl}/.well-known/mcp/server-card.json>; rel="service-desc"; type="application/json"`,
      ].join(', ')
    );
  };

  const getHomeMarkdown = (baseUrl) =>
    [
      '# AHA MATH LAB — Where Math Comes Alive',
      '',
      'Media Pembelajaran Matematika Interaktif berbasis Excel VBA dengan lisensi tahunan (Rp 100.000/modul/tahun) untuk maksimal 2 perangkat aktif.',
      '',
      '## Katalog Utama',
      '- GEO LAB (Function Lab: Pencerminan / Refleksi Fungsi & Rotasi Fungsi tersedia; lainnya Dalam Proses Pengembangan)',
      '- MATRIX LAB (Dalam Proses Pengembangan)',
      '- STAT LAB (Dalam Proses Pengembangan)',
      '- QUIZ LAB (Dalam Proses Pengembangan)',
      '',
      '## Pembayaran & Kontak Resmi',
      '- Transfer Bank BCA: 7640 7979 11 a/n Dominiscus Ponco Wibowo',
      '- Email resmi: admin@aha-mathlab.com',
      '',
      `[Beranda](${baseUrl}/) | [Profil](${baseUrl}/about) | [Kontak](${baseUrl}/contact) | [Privasi](${baseUrl}/privacy) | [Ketentuan](${baseUrl}/terms)`,
      '',
    ].join('\n');

  const enrichJsonLdWithBaseUrl = (html, baseUrl) => {
    const orgId = `${baseUrl}/#organization`;
    const siteId = `${baseUrl}/#website`;
    const logoUrl = `${baseUrl}/pwa-512x512.png`;
    return html.replace(
      /(<script\s+type="application\/ld\+json">)([\s\S]*?)(<\/script>)/i,
      (full, openTag, rawJson, closeTag) => {
        try {
          const data = JSON.parse(rawJson);
          const enrichOrg = (org) => {
            if (!org || org['@type'] !== 'Organization') return;
            org['@id'] = orgId;
            org.url = `${baseUrl}/`;
            org.logo = { '@type': 'ImageObject', url: logoUrl };
            org.foundingDate = org.foundingDate || '2026';
            org.areaServed = org.areaServed || { '@type': 'Country', name: 'Indonesia' };
          };
          if (Array.isArray(data['@graph'])) {
            for (const node of data['@graph']) {
              if (node['@type'] === 'Organization') {
                enrichOrg(node);
              } else if (node['@type'] === 'WebSite') {
                node['@id'] = siteId;
                node.url = `${baseUrl}/`;
                node.publisher = { '@id': orgId };
              } else if (node['@type'] === 'SoftwareApplication') {
                node.url = `${baseUrl}/`;
                node.publisher = { '@id': orgId };
              }
            }
          } else if (data.mainEntity && data.mainEntity['@type'] === 'Organization') {
            enrichOrg(data.mainEntity);
            data.url = `${baseUrl}/`;
          }
          return `${openTag}\n${JSON.stringify(data, null, 2)}\n    ${closeTag}`;
        } catch {
          return full;
        }
      }
    );
  };

  const sendHtmlWithCanonical = (res, htmlPath, baseUrl, canonicalPath, statusCode = 200) => {
    let html = fs.readFileSync(htmlPath, 'utf-8');
    const canonical = `${baseUrl}${canonicalPath}`;
    if (html.includes('rel="canonical"')) {
      html = html.replace(/<link\s+rel="canonical"\s+href="[^"]*"\s*\/?>/i, `<link rel="canonical" href="${canonical}" />`);
    } else {
      html = html.replace('</head>', `  <link rel="canonical" href="${canonical}" />\n  </head>`);
    }
    html = enrichJsonLdWithBaseUrl(html, baseUrl);
    setDiscoverabilityHeaders(res, baseUrl, canonicalPath);
    res.status(statusCode).type('html').send(html);
  };

  // Discoverability & AI Agent endpoints
  app.get('/robots.txt', (req, res) => {
    const baseUrl = getBaseUrl(req);
    const body = [
      'User-agent: *',
      'Allow: /',
      'Disallow: /api/',
      '',
      'Content-Signal: search=yes, ai-input=yes, ai-train=no',
      '',
      `Sitemap: ${baseUrl}/sitemap.xml`,
      '',
    ].join('\n');
    res.type('text/plain; charset=utf-8').send(body);
  });

  app.get('/sitemap.xml', (req, res) => {
    const baseUrl = getBaseUrl(req);
    const pages = [
      { path: '/', freq: 'weekly', priority: '1.0' },
      { path: '/about', freq: 'monthly', priority: '0.8' },
      { path: '/contact', freq: 'monthly', priority: '0.8' },
      { path: '/privacy', freq: 'yearly', priority: '0.5' },
      { path: '/terms', freq: 'yearly', priority: '0.5' },
    ];
    const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${pages
      .map(
        (p) =>
          `  <url>\n    <loc>${baseUrl}${p.path}</loc>\n    <lastmod>2026-12-22</lastmod>\n    <changefreq>${p.freq}</changefreq>\n    <priority>${p.priority}</priority>\n  </url>`
      )
      .join('\n')}\n</urlset>\n`;
    res.type('application/xml; charset=utf-8').send(xml);
  });

  app.get('/.well-known/mcp/server-card.json', (req, res) => {
    const baseUrl = getBaseUrl(req);
    const cardPath = resolveAssetFile(path.join('.well-known', 'mcp', 'server-card.json'));
    const card = cardPath
      ? JSON.parse(fs.readFileSync(cardPath, 'utf-8'))
      : { serverInfo: { name: 'aha-math-lab', version: '2.1.0' } };
    card.transport = { type: 'webmcp', endpoint: `${baseUrl}/` };
    card.documentationUrl = `${baseUrl}/about`;
    card.contactUrl = `${baseUrl}/contact`;
    res.type('application/json; charset=utf-8').json(card);
  });

  // Trust & Legal pages (with Markdown negotiation)
  const staticPages = [
    {
      route: '/about',
      file: 'about.html',
      md: (base) => `# Tentang AHA MATH LAB — Where Math Comes Alive\n\nMedia Pembelajaran Matematika Interaktif dengan manajemen lisensi, pembelian tahunan (Rp 100.000/modul/tahun), dan kontrol aktivasi perangkat (maks. 2 perangkat per kode) untuk katalog GEO LAB, MATRIX LAB, STAT LAB, dan QUIZ LAB.\n\n## Tim Pengembang\n- Dominicus Ponco Wibowo, S.Pd\n- Antonius Seno Pratomo, S.Kom\n\nEmail resmi: admin@aha-mathlab.com\n\n[Beranda](${base}/) | [Kontak](${base}/contact)\n`,
    },
    {
      route: '/contact',
      file: 'contact.html',
      md: (base) => `# Kontak & Dukungan AHA MATH LAB\n\n- Email resmi: admin@aha-mathlab.com\n- Pembayaran resmi: BANK BCA 7640 7979 11 a/n Dominiscus Ponco Wibowo\n- Cek status pesanan & pembelian: ${base}/\n- Dukungan teknis: https://github.com/administratormast3r/MATH-LAB/issues\n- Repository: https://github.com/administratormast3r/MATH-LAB\n\nTim pengelola: Dominicus Ponco Wibowo, S.Pd & Antonius Seno Pratomo, S.Kom.\n`,
    },
    {
      route: '/privacy',
      file: 'privacy.html',
      md: (base) => `# Kebijakan Privasi — AHA MATH LAB\n\nAHA MATH LAB hanya menyimpan data yang diperlukan untuk verifikasi pembayaran, penyimpanan bukti bayar, pengiriman email konfirmasi melalui admin@aha-mathlab.com, penerbitan kode lisensi beserta file modul yang dipesan, pembatasan maksimal 2 perangkat aktif, dan pencatatan log aktivitas pada Google Sheets milik pengelola.\n\nUntuk pertanyaan privasi, hubungi admin@aha-mathlab.com atau kunjungi [Kontak](${base}/contact).\n`,
    },
    {
      route: '/terms',
      file: 'terms.html',
      md: (base) => `# Syarat & Ketentuan — AHA MATH LAB\n\n- Harga lisensi Rp 100.000 per modul per tahun dengan pilihan jumlah tahun aktivasi.\n- Pembayaran hanya melalui BANK BCA 7640 7979 11 a/n Dominiscus Ponco Wibowo.\n- Pembeli mengunggah bukti bayar dan menunggu konfirmasi Admin sebelum kode lisensi aktif.\n- Setelah pembayaran dikonfirmasi admin, kode lisensi (untuk maks. 2 perangkat aktif) beserta file modul yang dipesan akan dikirimkan ke email Anda.\n\nInformasi lebih lanjut: admin@aha-mathlab.com | [Kontak](${base}/contact).\n`,
    },
  ];

  for (const page of staticPages) {
    app.get([page.route, `${page.route}.html`], (req, res) => {
      const baseUrl = getBaseUrl(req);
      if (wantsMarkdown(req)) {
        setDiscoverabilityHeaders(res, baseUrl, page.route);
        return res.type('text/markdown; charset=utf-8').send(page.md(baseUrl));
      }
      const htmlPath = resolveAssetFile(page.file);
      if (!htmlPath) {
        return res.status(404).type('text/plain').send('Halaman tidak ditemukan.');
      }
      return sendHtmlWithCanonical(res, htmlPath, baseUrl, page.route, 200);
    });
  }

  const distIndexPath = path.join(DIST_DIR, 'index.html');
  if (fs.existsSync(distIndexPath)) {
    // Homepage with Markdown negotiation, Link headers, and dynamic canonical
    app.get(
      ['/', '/index.html', '/beranda', '/modul', '/katalog', '/harga', '/panduan', '/pesan'],
      (req, res) => {
        const baseUrl = getBaseUrl(req);
        const routePath = req.path === '/index.html' ? '/' : req.path;
        if (routePath === '/' && wantsMarkdown(req)) {
          setDiscoverabilityHeaders(res, baseUrl, '/');
          return res.type('text/markdown; charset=utf-8').send(getHomeMarkdown(baseUrl));
        }
        return sendHtmlWithCanonical(res, distIndexPath, baseUrl, routePath, 200);
      }
    );

    // Blokir akses HTTP langsung ke file sensitif (.php, .htaccess, aha-secret)
    app.use((req, res, next) => {
      const lowerPath = String(req.path || '').toLowerCase();
      if (
        lowerPath.endsWith('.php') ||
        lowerPath.includes('aha-secret') ||
        lowerPath.endsWith('/.htaccess') ||
        lowerPath === '/.htaccess' ||
        lowerPath.includes('/.aha-')
      ) {
        return res.status(403).type('text/plain').send('Akses ditolak.');
      }
      return next();
    });

    app.use(express.static(DIST_DIR, { index: false, dotfiles: 'deny' }));

    // Real HTTP 404 for unknown routes (no soft-404 index.html fallback)
    app.use((req, res) => {
      const baseUrl = getBaseUrl(req);
      if (wantsMarkdown(req)) {
        return res
          .status(404)
          .type('text/markdown; charset=utf-8')
          .send(`# 404 — Halaman Tidak Ditemukan\n\nAlamat halaman yang Anda minta tidak tersedia. Kembali ke [Beranda](${baseUrl}/).\n`);
      }
      setDiscoverabilityHeaders(res, baseUrl, '/');
      return res
        .status(404)
        .type('html')
        .send(
          `<!doctype html><html lang="id"><head><meta charset="UTF-8" /><meta name="viewport" content="width=device-width,initial-scale=1" /><title>404 — Halaman Tidak Ditemukan | AHA MATH LAB</title></head><body style="margin:0;font-family:system-ui,-apple-system,sans-serif;background:#F2F7F4;color:#0F172A;display:grid;min-height:100vh;place-items:center;padding:1.5rem"><main style="max-width:460px;background:#fff;padding:2rem;border-radius:14px;border:1px solid #D1FAE5;text-align:center"><h1 style="color:#064E3B;margin-top:0">404 — Halaman Tidak Ditemukan</h1><p>Alamat halaman yang Anda buka tidak tersedia di AHA MATH LAB.</p><nav style="margin-top:1.25rem;display:flex;gap:1rem;justify-content:center;flex-wrap:wrap"><a href="/" style="color:#064E3B;font-weight:700">Beranda</a><a href="/about" style="color:#065F46">Tentang</a><a href="/contact" style="color:#065F46">Kontak</a></nav></main></body></html>`
        );
    });
  } else {
    // Fallback otomatis ke Vite dev middleware jika folder dist/ belum dibuild
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true, hmr: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  }

  // Bind tanpa string host agar mendukung dual-stack IPv4 (127.0.0.1) & IPv6 (::1/localhost) di Windows & Linux
  const server = app.listen(PORT, () => {
    console.log(`\n===============================================================`);
    console.log(`  AHA MATH LAB — Server Lokal Port ${PORT} Berhasil Berjalan!`);
    console.log(`===============================================================`);
    console.log(`  Buka di browser melalui salah satu tautan di bawah:`);
    console.log(`    👉 http://localhost:${PORT}`);
    console.log(`    👉 http://127.0.0.1:${PORT}`);
    console.log(`\n  Tekan Ctrl + C untuk menghentikan server.`);
    console.log(`===============================================================\n`);
  });

  server.on('error', (err) => {
    if (err && 'code' in err && err.code === 'EADDRINUSE') {
      console.error(
        `\n[ERROR] Port ${PORT} sedang digunakan oleh aplikasi lain.\n` +
        `Solusi:\n` +
        `1. Tutup aplikasi/terminal yang sedang memakai port ${PORT}\n` +
        `2. Atau jalankan dengan port lain, contoh: set AHA_LOCAL_PORT=9511 && npm run start:local\n`
      );
      process.exit(1);
    }
    throw err;
  });
}

startLocalServer().catch((err) => {
  console.error('Gagal memulai AHA MATH LAB local server:', err);
  process.exit(1);
});
