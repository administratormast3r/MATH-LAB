import 'dotenv/config';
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

const DEFAULT_SPREADSHEET_URL =
  process.env.AHA_SPREADSHEET_URL || 'https://s.id/db-mathlab';

const DEFAULT_GAS_URL =
  process.env.AHA_GAS_URL || 'https://s.id/gs-mathlab';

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

function formatNow() {
  const d = new Date();
  const pad = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(
    d.getHours()
  )}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`;
}

async function startLocalServer() {
  const app = express();
  app.use(express.json());

  // CORS sederhana untuk akses lokal
  app.use((_req, res, next) => {
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Access-Control-Allow-Methods', 'GET, POST, DELETE, OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
    next();
  });

  // Endpoint Konfigurasi Server
  app.get('/api/server-config', (_req, res) => {
    res.json({
      appName: 'AHA MATH LAB',
      version: '1.9.2',
      port: PORT,
      preconnected: Boolean(DEFAULT_GAS_URL),
      gasUrl: DEFAULT_GAS_URL,
      spreadsheetUrl: DEFAULT_SPREADSHEET_URL,
      autoSyncIntervalMs: 60000,
    });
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
    const orderId =
      String(body.order_id || '').trim() ||
      `ORD-${now.slice(0, 10).replace(/-/g, '')}-${Math.random()
        .toString(36)
        .slice(2, 6)
        .toUpperCase()}`;

    const newOrder = {
      order_id: orderId,
      nama_pembeli: String(body.nama_pembeli || '').trim(),
      email_pembeli: String(body.email_pembeli || '').trim(),
      no_whatsapp: String(body.no_whatsapp || '').trim(),
      instansi: String(body.instansi || '').trim(),
      paket_id: String(body.paket_id || 'starter_3'),
      paket_nama: String(body.paket_nama || 'Paket Pilihan'),
      durasi_hari: String(body.durasi_hari ?? '365'),
      allowed_labs: Array.isArray(body.allowed_labs) ? body.allowed_labs : [],
      total_harga: Number(body.total_harga || 0),
      metode_pembayaran: String(body.metode_pembayaran || 'Transfer Bank BCA'),
      status: String(body.status || 'Menunggu Pembayaran'),
      nama_pengirim: String(body.nama_pengirim || '').trim(),
      referensi_pembayaran: String(body.referensi_pembayaran || '').trim(),
      catatan_pembeli: String(body.catatan_pembeli || '').trim(),
      waktu_dibuat: String(body.waktu_dibuat || now),
      waktu_bayar: String(body.waktu_bayar || ''),
      waktu_konfirmasi: String(body.waktu_konfirmasi || ''),
      dikonfirmasi_oleh: String(body.dikonfirmasi_oleh || ''),
      catatan_admin: String(body.catatan_admin || ''),
      license_key: String(body.license_key || ''),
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
    orders[idx] = {
      ...orders[idx],
      metode_pembayaran: body.metode_pembayaran || orders[idx].metode_pembayaran,
      nama_pengirim: String(body.nama_pengirim || '').trim(),
      referensi_pembayaran: String(body.referensi_pembayaran || '').trim(),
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
          'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AHA-MATH-LAB/1.9.2',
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

  if (fs.existsSync(path.join(DIST_DIR, 'index.html'))) {
    app.use(express.static(DIST_DIR));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(DIST_DIR, 'index.html'));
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
