import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import fs from 'fs';
import type { IncomingMessage, ServerResponse } from 'http';
import path from 'path';
import { fileURLToPath } from 'url';
import type { Plugin } from 'vite';
import { defineConfig } from 'vite';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const DEFAULT_SPREADSHEET_URL =
  process.env.AHA_SPREADSHEET_URL ||
  'https://docs.google.com/spreadsheets/d/1Zed4Fee_XTN7DS8Z0yVetfq-nKbLUixY6595IxwBIsk/edit?usp=sharing';

const DEFAULT_GAS_URL =
  process.env.AHA_GAS_URL ||
  'https://script.google.com/macros/s/AKfycbw38a7cO133fQDKfRxf6fMr0kM1bhAPk0f5GNss66sP2iPRvlsOllH5mv-ECCKdQ14xNA/exec';

const ORDERS_DATA_DIR = path.resolve(__dirname, '.aha-data');
const ORDERS_DATA_FILE = path.join(ORDERS_DATA_DIR, 'orders.json');
const VISITORS_DATA_FILE = path.join(ORDERS_DATA_DIR, 'visitors.json');

interface StoredVisitors {
  totalVisits: number;
  uniqueTotal: number;
  uniqueIds: string[];
  daily: Record<string, number>;
  lastUpdated: string;
}

function getTodayDateKey(): string {
  const d = new Date();
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

function readStoredVisitors(): StoredVisitors {
  try {
    if (!fs.existsSync(VISITORS_DATA_FILE)) {
      return { totalVisits: 0, uniqueTotal: 0, uniqueIds: [], daily: {}, lastUpdated: '' };
    }
    const raw = fs.readFileSync(VISITORS_DATA_FILE, 'utf-8');
    const parsed = JSON.parse(raw) as Partial<StoredVisitors>;
    const uniqueIds = Array.isArray(parsed.uniqueIds)
      ? parsed.uniqueIds.filter((id): id is string => typeof id === 'string')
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

function writeStoredVisitors(data: StoredVisitors): void {
  fs.mkdirSync(ORDERS_DATA_DIR, { recursive: true });
  fs.writeFileSync(VISITORS_DATA_FILE, JSON.stringify(data, null, 2), 'utf-8');
}

function toVisitorResponse(data: StoredVisitors) {
  const todayDate = getTodayDateKey();
  return {
    success: true,
    totalVisits: data.totalVisits,
    uniqueVisitors: Math.max(data.uniqueTotal, data.uniqueIds.length),
    todayVisits: Number(data.daily[todayDate] || 0),
    todayDate,
  };
}

interface StoredOrder {
  order_id: string;
  nama_pembeli: string;
  email_pembeli: string;
  no_whatsapp: string;
  instansi: string;
  paket_id: string;
  paket_nama: string;
  durasi_hari: string;
  allowed_labs: string[];
  kode_modul?: string;
  nama_modul?: string;
  total_harga: number;
  metode_pembayaran: string;
  status: string;
  nama_pengirim: string;
  referensi_pembayaran: string;
  bukti_bayar?: string;
  bukti_bayar_nama?: string;
  catatan_pembeli: string;
  waktu_dibuat: string;
  waktu_bayar: string;
  waktu_konfirmasi: string;
  dikonfirmasi_oleh: string;
  catatan_admin: string;
  license_key: string;
  file_modul_url?: string;
}

function readStoredOrders(): StoredOrder[] {
  try {
    if (!fs.existsSync(ORDERS_DATA_FILE)) return [];
    const raw = fs.readFileSync(ORDERS_DATA_FILE, 'utf-8');
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as StoredOrder[]) : [];
  } catch {
    return [];
  }
}

function writeStoredOrders(orders: StoredOrder[]): void {
  fs.mkdirSync(ORDERS_DATA_DIR, { recursive: true });
  fs.writeFileSync(ORDERS_DATA_FILE, JSON.stringify(orders, null, 2), 'utf-8');
}

function sendJson(res: ServerResponse, statusCode: number, data: unknown): void {
  res.statusCode = statusCode;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  res.end(JSON.stringify(data));
}

const MAX_JSON_BODY_BYTES = 8 * 1024 * 1024; // 8 MB (cukup untuk bukti bayar base64)

function isPrivateOrBlockedHost(hostname: string): boolean {
  const h = hostname.trim().toLowerCase().replace(/^\[|\]$/g, '');
  if (
    !h ||
    h === 'localhost' ||
    h.endsWith('.localhost') ||
    h.endsWith('.local') ||
    h === '::1' ||
    h === '0.0.0.0' ||
    h === 'metadata.google.internal'
  ) {
    return true;
  }
  const ipv4Match = h.match(/^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/);
  if (ipv4Match) {
    const [a, b] = [Number(ipv4Match[1]), Number(ipv4Match[2])];
    if (
      a === 0 ||
      a === 10 ||
      a === 127 ||
      (a === 169 && b === 254) ||
      (a === 172 && b >= 16 && b <= 31) ||
      (a === 192 && b === 168)
    ) {
      return true;
    }
  }
  return false;
}

function readJsonBody<T = Record<string, unknown>>(req: IncomingMessage): Promise<T> {
  return new Promise((resolve, reject) => {
    let raw = '';
    let byteLength = 0;
    req.on('data', (chunk) => {
      const str = String(chunk);
      byteLength += Buffer.byteLength(str, 'utf8');
      if (byteLength > MAX_JSON_BODY_BYTES) {
        req.destroy();
        reject(new Error('Ukuran payload melebihi batas maksimum 8 MB.'));
        return;
      }
      raw += str;
    });
    req.on('end', () => {
      if (!raw.trim()) {
        resolve({} as T);
        return;
      }
      try {
        resolve(JSON.parse(raw) as T);
      } catch (err) {
        reject(err);
      }
    });
    req.on('error', reject);
  });
}

function formatNow(): string {
  const d = new Date();
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(
    d.getHours()
  )}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`;
}

function serverConfigPlugin(): Plugin {
  const sendConfig = async (req: IncomingMessage, res: ServerResponse, next: () => void) => {
    const rawUrl = req.url || '';
    const rawPath = rawUrl.split('?')[0];
    const method = (req.method || 'GET').toUpperCase();

    if (rawPath === '/api/server-config') {
      sendJson(res, 200, {
        appName: 'AHA MATH LAB',
        version: '1.4.0',
        port: Number(process.env.AHA_LOCAL_PORT) || 9510,
        preconnected: Boolean(DEFAULT_GAS_URL),
        gasUrl: DEFAULT_GAS_URL,
        spreadsheetUrl: DEFAULT_SPREADSHEET_URL,
        autoSyncIntervalMs: 60000,
      });
      return;
    }

    if (rawPath === '/api/health') {
      sendJson(res, 200, { status: 'ok', port: Number(process.env.AHA_LOCAL_PORT) || 9510 });
      return;
    }

    if (rawPath === '/api/visitors') {
      if (method === 'GET') {
        sendJson(res, 200, toVisitorResponse(readStoredVisitors()));
        return;
      }
      if (method === 'POST') {
        try {
          const body = await readJsonBody<{ visitorId?: string }>(req);
          const rawVisitorId = String(body.visitorId || '').trim();
          const visitorId = /^[A-Za-z0-9_-]{4,64}$/.test(rawVisitorId) ? rawVisitorId : '';
          const data = readStoredVisitors();
          const today = getTodayDateKey();
          data.totalVisits += 1;
          data.daily[today] = Number(data.daily[today] || 0) + 1;
          // Simpan maksimal 90 hari terakhir agar file tetap ramping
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
          sendJson(res, 200, toVisitorResponse(data));
          return;
        } catch (err) {
          sendJson(res, 400, {
            success: false,
            message: err instanceof Error ? err.message : 'Gagal mencatat kunjungan.',
          });
          return;
        }
      }
    }

    if (rawPath === '/api/orders') {
      if (method === 'GET') {
        const urlObj = new URL(rawUrl, 'http://localhost');
        const query = String(urlObj.searchParams.get('q') || '').trim().toLowerCase();
        const orders = readStoredOrders();
        const filtered = query
          ? orders.filter(
              (o) =>
                o.order_id.toLowerCase() === query ||
                o.email_pembeli.toLowerCase() === query ||
                o.no_whatsapp.replace(/\D/g, '') === query.replace(/\D/g, '')
            )
          : orders;
        sendJson(res, 200, { success: true, orders: filtered });
        return;
      }

      if (method === 'POST') {
        try {
          const body = await readJsonBody<Partial<StoredOrder>>(req);
          const orders = readStoredOrders();
          const now = formatNow();
          const letters = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
          const rand8 = Array.from({ length: 8 }, () =>
            letters.charAt(Math.floor(Math.random() * letters.length))
          ).join('');
          const orderId =
            String(body.order_id || '').trim() ||
            `ORD.AHA-${now.slice(0, 10).replace(/-/g, '')}${rand8}`;

          const existingIdx = orders.findIndex((o) => o.order_id === orderId);
          const newOrder: StoredOrder = {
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
            metode_pembayaran: String(body.metode_pembayaran || 'Transfer Bank BCA'),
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

          if (existingIdx >= 0) {
            orders[existingIdx] = newOrder;
          } else {
            orders.unshift(newOrder);
          }
          writeStoredOrders(orders);
          sendJson(res, 200, { success: true, order: newOrder });
          return;
        } catch (err) {
          sendJson(res, 400, {
            success: false,
            message: err instanceof Error ? err.message : 'Payload pesanan tidak valid.',
          });
          return;
        }
      }

      if (method === 'DELETE') {
        const urlObj = new URL(rawUrl, 'http://localhost');
        const orderId = String(urlObj.searchParams.get('order_id') || '').trim();
        const orders = readStoredOrders().filter((o) => o.order_id !== orderId);
        writeStoredOrders(orders);
        sendJson(res, 200, { success: true });
        return;
      }
    }

    if (rawPath === '/api/orders/pay' && method === 'POST') {
      try {
        const body = await readJsonBody<{
          order_id?: string;
          metode_pembayaran?: string;
          nama_pengirim?: string;
          referensi_pembayaran?: string;
          bukti_bayar?: string;
          bukti_bayar_nama?: string;
          catatan_pembeli?: string;
        }>(req);
        const orderId = String(body.order_id || '').trim();
        const orders = readStoredOrders();
        const idx = orders.findIndex((o) => o.order_id === orderId);
        if (idx < 0) {
          sendJson(res, 404, { success: false, message: 'Pesanan tidak ditemukan.' });
          return;
        }
        orders[idx] = {
          ...orders[idx],
          metode_pembayaran: body.metode_pembayaran || orders[idx].metode_pembayaran,
          nama_pengirim: String(body.nama_pengirim || '').trim(),
          referensi_pembayaran: String(body.referensi_pembayaran || '').trim(),
          bukti_bayar:
            body.bukti_bayar !== undefined ? String(body.bukti_bayar || '') : orders[idx].bukti_bayar,
          bukti_bayar_nama:
            body.bukti_bayar_nama !== undefined
              ? String(body.bukti_bayar_nama || '').trim()
              : orders[idx].bukti_bayar_nama,
          catatan_pembeli:
            body.catatan_pembeli !== undefined
              ? String(body.catatan_pembeli).trim()
              : orders[idx].catatan_pembeli,
          status: 'Menunggu Konfirmasi Admin',
          waktu_bayar: formatNow(),
        };
        writeStoredOrders(orders);
        sendJson(res, 200, { success: true, order: orders[idx] });
        return;
      } catch (err) {
        sendJson(res, 400, {
          success: false,
          message: err instanceof Error ? err.message : 'Gagal menyimpan pembayaran.',
        });
        return;
      }
    }

    if (rawPath === '/api/orders/validate-payment' && method === 'POST') {
      try {
        const body = await readJsonBody<{
          order_id?: string;
          dikonfirmasi_oleh?: string;
          catatan_admin?: string;
        }>(req);
        const orderId = String(body.order_id || '').trim();
        const orders = readStoredOrders();
        const idx = orders.findIndex((o) => o.order_id === orderId);
        if (idx < 0) {
          sendJson(res, 404, { success: false, message: 'Pesanan tidak ditemukan.' });
          return;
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
        sendJson(res, 200, { success: true, order: orders[idx] });
        return;
      } catch (err) {
        sendJson(res, 400, {
          success: false,
          message: err instanceof Error ? err.message : 'Gagal memvalidasi pembayaran.',
        });
        return;
      }
    }

    if (rawPath === '/api/orders/confirm' && method === 'POST') {
      try {
        const body = await readJsonBody<{
          order_id?: string;
          license_key?: string;
          file_modul_url?: string;
          dikonfirmasi_oleh?: string;
          catatan_admin?: string;
        }>(req);
        const orderId = String(body.order_id || '').trim();
        const orders = readStoredOrders();
        const idx = orders.findIndex((o) => o.order_id === orderId);
        if (idx < 0) {
          sendJson(res, 404, { success: false, message: 'Pesanan tidak ditemukan.' });
          return;
        }
        orders[idx] = {
          ...orders[idx],
          status: 'Dikonfirmasi',
          license_key: String(body.license_key || '').trim().toUpperCase(),
          file_modul_url:
            body.file_modul_url !== undefined
              ? String(body.file_modul_url || '').trim()
              : orders[idx].file_modul_url,
          dikonfirmasi_oleh: String(body.dikonfirmasi_oleh || 'Admin').trim(),
          catatan_admin: String(body.catatan_admin || '').trim(),
          waktu_konfirmasi: formatNow(),
        };
        writeStoredOrders(orders);
        sendJson(res, 200, { success: true, order: orders[idx] });
        return;
      } catch (err) {
        sendJson(res, 400, {
          success: false,
          message: err instanceof Error ? err.message : 'Gagal mengonfirmasi pesanan.',
        });
        return;
      }
    }

    if (rawPath === '/api/orders/reject' && method === 'POST') {
      try {
        const body = await readJsonBody<{
          order_id?: string;
          dikonfirmasi_oleh?: string;
          catatan_admin?: string;
        }>(req);
        const orderId = String(body.order_id || '').trim();
        const orders = readStoredOrders();
        const idx = orders.findIndex((o) => o.order_id === orderId);
        if (idx < 0) {
          sendJson(res, 404, { success: false, message: 'Pesanan tidak ditemukan.' });
          return;
        }
        orders[idx] = {
          ...orders[idx],
          status: 'Ditolak',
          dikonfirmasi_oleh: String(body.dikonfirmasi_oleh || 'Admin').trim(),
          catatan_admin: String(body.catatan_admin || '').trim(),
          waktu_konfirmasi: formatNow(),
        };
        writeStoredOrders(orders);
        sendJson(res, 200, { success: true, order: orders[idx] });
        return;
      } catch (err) {
        sendJson(res, 400, {
          success: false,
          message: err instanceof Error ? err.message : 'Gagal menolak pesanan.',
        });
        return;
      }
    }

    if (rawPath === '/api/resolve-url') {
      const urlObj = new URL(rawUrl, 'http://localhost');
      const target = String(urlObj.searchParams.get('url') || '').trim();
      if (!target) {
        sendJson(res, 200, { success: false, message: 'Parameter url diperlukan.' });
        return;
      }

      let clean = target;
      if (!/^https?:\/\//i.test(clean)) {
        clean = 'https://' + clean;
      }

      let parsedTarget: URL;
      try {
        parsedTarget = new URL(clean);
      } catch {
        sendJson(res, 400, { success: false, message: 'Format URL tidak valid.' });
        return;
      }
      if (parsedTarget.protocol !== 'https:' && parsedTarget.protocol !== 'http:') {
        sendJson(res, 400, { success: false, message: 'Hanya protokol HTTP/HTTPS yang diizinkan.' });
        return;
      }
      if (isPrivateOrBlockedHost(parsedTarget.hostname)) {
        sendJson(res, 403, {
          success: false,
          message: 'Host lokal atau alamat jaringan internal tidak diizinkan.',
        });
        return;
      }

      try {
        const resp = await fetch(parsedTarget.toString(), {
          method: 'GET',
          redirect: 'follow',
          headers: {
            'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AHA-MATH-LAB/1.4.0',
          },
        });
        const resolved = resp.url || parsedTarget.toString();
        const resolvedParsed = new URL(resolved);
        if (isPrivateOrBlockedHost(resolvedParsed.hostname)) {
          sendJson(res, 403, {
            success: false,
            message: 'Redirect menuju host internal diblokir demi keamanan.',
          });
          return;
        }
        const sheetMatch = resolved.match(/\/d\/([a-zA-Z0-9-_]+)/);
        const isGas = resolved.includes('script.google.com') || resolved.includes('/exec');
        const isSheet = resolved.includes('docs.google.com/spreadsheets') || Boolean(sheetMatch);

        sendJson(res, 200, {
          success: true,
          originalUrl: target,
          resolvedUrl: resolved,
          isShortlink: target.toLowerCase() !== resolved.toLowerCase(),
          isGas,
          isSheet,
          spreadsheetId: sheetMatch ? sheetMatch[1] : null,
          message: 'URL berhasil diurai.',
        });
        return;
      } catch (err) {
        sendJson(res, 200, {
          success: false,
          originalUrl: target,
          resolvedUrl: clean,
          message:
            'Tidak dapat mengikuti redirect: ' +
            (err instanceof Error ? err.message : String(err)),
        });
        return;
      }
    }

    next();
  };

  return {
    name: 'aha-server-config-endpoint',
    configureServer(server) {
      server.middlewares.use((req, res, next) => {
        void sendConfig(req, res, next);
      });
    },
    configurePreviewServer(server) {
      server.middlewares.use((req, res, next) => {
        void sendConfig(req, res, next);
      });
    },
  };
}

export default defineConfig(() => {
  return {
    plugins: [
      react(),
      tailwindcss(),
      serverConfigPlugin(),
      // Copies src/assets into dist/ so root-relative URLs like
      // "/src/assets/images/..." (e.g. generate_image output) still resolve
      // in production builds. Do not remove.
      {
        name: 'copy-unbundled-src-assets',
        apply: 'build',
        closeBundle(error?: Error): void {
          if (error) {
            return;
          }
          const distDir = path.resolve(__dirname, 'dist');
          const srcAssets = path.resolve(__dirname, 'src/assets');
          const distAssets = path.resolve(distDir, 'src/assets');
          if (fs.existsSync(distDir) && fs.existsSync(srcAssets)) {
            fs.cpSync(srcAssets, distAssets, { recursive: true, force: true });
          }
        },
      },
    ],
    resolve: {
      alias: {
        '@': path.resolve(__dirname, '.'),
      },
    },
    build: {
      chunkSizeWarningLimit: 1200,
      rollupOptions: {
        output: {
          manualChunks(id) {
            if (!id.includes('node_modules')) return undefined;
            if (id.includes('xlsx')) return 'vendor-xlsx';
            if (id.includes('jspdf')) return 'vendor-pdf';
            if (id.includes('jszip')) return 'vendor-zip';
            if (id.includes('recharts') || id.includes('d3-')) return 'vendor-charts';
            if (id.includes('motion') || id.includes('framer-motion')) return 'vendor-motion';
            if (id.includes('lucide-react')) return 'vendor-icons';
            return undefined;
          },
        },
      },
    },
    preview: {
      port: 9510,
      host: '0.0.0.0',
    },
    server: {
      host: '0.0.0.0',
      port: Number(process.env.AHA_LOCAL_PORT || process.env.PORT) || 9510,
      allowedHosts: true as const,
      // HMR is disabled in AI Studio via DISABLE_HMR env var.
      // Do not modify—file watching is disabled to prevent flickering during agent edits.
      hmr: process.env.DISABLE_HMR !== 'true',
      // Disable file watching when DISABLE_HMR is true to save CPU during agent edits.
      watch: process.env.DISABLE_HMR === 'true' ? null : {},
    },
  };
});
