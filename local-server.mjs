import 'dotenv/config';
import express from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Selalu gunakan port 9510 secara default (tidak terpengaruh PORT=8080/3000 dari environment lain)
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

  app.get('/api/server-config', (_req, res) => {
    res.json({
      appName: 'AHA MATH LAB',
      version: '1.9.0',
      port: PORT,
      preconnected: Boolean(DEFAULT_GAS_URL),
      gasUrl: DEFAULT_GAS_URL,
      spreadsheetUrl: DEFAULT_SPREADSHEET_URL,
      autoSyncIntervalMs: 60000,
    });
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

  const server = app.listen(PORT, '0.0.0.0', () => {
    console.log(`AHA MATH LAB local server berjalan di:`);
    console.log(`  - Local:   http://localhost:${PORT}`);
    console.log(`  - Network: http://127.0.0.1:${PORT}`);
  });

  server.on('error', (err) => {
    if (err && 'code' in err && err.code === 'EADDRINUSE') {
      console.error(
        `Gagal menjalankan server: Port ${PORT} sedang digunakan oleh proses lain. Tutup proses tersebut atau jalankan dengan AHA_LOCAL_PORT=<port>.`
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
