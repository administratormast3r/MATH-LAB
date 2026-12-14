import 'dotenv/config';
import express from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Port default 9510 untuk akses server lokal
const PORT = Number(process.env.AHA_LOCAL_PORT) || 9510;
const DIST_DIR = path.resolve(__dirname, 'dist');

const DEFAULT_SPREADSHEET_URL =
  process.env.AHA_SPREADSHEET_URL ||
  'https://docs.google.com/spreadsheets/d/1Zed4Fee_XTN7DS8Z0yVetfq-nKbLUixY6595IxwBIsk/edit?usp=sharing';

const DEFAULT_GAS_URL =
  process.env.AHA_GAS_URL ||
  'https://script.google.com/macros/s/AKfycbyGuu98I4hx1a7DGMiAd5F8tRYpBZqk7uS5iNppepHD8gIlEa3g8xyvXeCswNr65HMpCQ/exec';

async function startLocalServer() {
  const app = express();
  app.use(express.json());

  // CORS sederhana untuk akses lokal
  app.use((_req, res, next) => {
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
    next();
  });

  // Endpoint Konfigurasi Server
  app.get('/api/server-config', (_req, res) => {
    res.json({
      appName: 'AHA MATH LAB',
      version: '1.9.1',
      port: PORT,
      preconnected: Boolean(DEFAULT_GAS_URL),
      gasUrl: DEFAULT_GAS_URL,
      spreadsheetUrl: DEFAULT_SPREADSHEET_URL,
      autoSyncIntervalMs: 60000,
    });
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
          'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AHA-MATH-LAB/1.9.1',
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
