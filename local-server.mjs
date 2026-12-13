import express from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 9510;
const DIST_DIR = path.resolve(__dirname, 'dist');

const DEFAULT_SPREADSHEET_URL =
  process.env.AHA_SPREADSHEET_URL ||
  'https://docs.google.com/spreadsheets/d/1Zed4Fee_XTN7DS8Z0yVetfq-nKbLUixY6595IxwBIsk/edit?usp=sharing';

const DEFAULT_GAS_URL =
  process.env.AHA_GAS_URL ||
  'https://script.google.com/macros/s/AKfycbyGuu98I4hx1a7DGMiAd5F8tRYpBZqk7uS5iNppepHD8gIlEa3g8xyvXeCswNr65HMpCQ/exec';

const app = express();
app.use(express.json());

app.get('/api/server-config', (_req, res) => {
  res.json({
    appName: 'AHA MATH LAB',
    version: '1.8.0',
    port: PORT,
    preconnected: Boolean(DEFAULT_GAS_URL),
    gasUrl: DEFAULT_GAS_URL,
    spreadsheetUrl: DEFAULT_SPREADSHEET_URL,
    autoSyncIntervalMs: 60000,
  });
});

if (fs.existsSync(DIST_DIR)) {
  app.use(express.static(DIST_DIR));
  app.get('*', (_req, res) => {
    res.sendFile(path.join(DIST_DIR, 'index.html'));
  });
} else {
  app.get('*', (_req, res) => {
    res
      .status(503)
      .send('Folder dist/ belum tersedia. Jalankan "npm run build" terlebih dahulu sebelum menjalankan server lokal port 9510.');
  });
}

app.listen(PORT, '0.0.0.0', () => {
  console.log(`AHA MATH LAB local server berjalan di http://localhost:${PORT}`);
});
