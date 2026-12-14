import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import fs from 'fs';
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
  'https://script.google.com/macros/s/AKfycbyGuu98I4hx1a7DGMiAd5F8tRYpBZqk7uS5iNppepHD8gIlEa3g8xyvXeCswNr65HMpCQ/exec';

function serverConfigPlugin(): Plugin {
  const sendConfig = async (
    req: { url?: string },
    res: { setHeader: (k: string, v: string) => void; end: (b: string) => void },
    next: () => void
  ) => {
    const rawPath = req.url ? req.url.split('?')[0] : '';
    if (rawPath === '/api/server-config') {
      res.setHeader('Content-Type', 'application/json; charset=utf-8');
      res.end(
        JSON.stringify({
          appName: 'AHA MATH LAB',
          version: '1.9.1',
          port: 9510,
          preconnected: Boolean(DEFAULT_GAS_URL),
          gasUrl: DEFAULT_GAS_URL,
          spreadsheetUrl: DEFAULT_SPREADSHEET_URL,
          autoSyncIntervalMs: 60000,
        })
      );
      return;
    }

    if (rawPath === '/api/health') {
      res.setHeader('Content-Type', 'application/json; charset=utf-8');
      res.end(JSON.stringify({ status: 'ok', port: 9510 }));
      return;
    }

    if (rawPath === '/api/resolve-url') {
      const urlObj = new URL(req.url || '', 'http://localhost');
      const target = String(urlObj.searchParams.get('url') || '').trim();
      if (!target) {
        res.setHeader('Content-Type', 'application/json; charset=utf-8');
        res.end(JSON.stringify({ success: false, message: 'Parameter url diperlukan.' }));
        return;
      }

      let clean = target;
      if (!/^https?:\/\//i.test(clean)) {
        clean = 'https://' + clean;
      }

      try {
        const resp = await fetch(clean, {
          method: 'GET',
          redirect: 'follow',
          headers: {
            'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AHA-MATH-LAB/1.9.1',
          },
        });
        const resolved = resp.url || clean;
        const sheetMatch = resolved.match(/\/d\/([a-zA-Z0-9-_]+)/);
        const isGas = resolved.includes('script.google.com') || resolved.includes('/exec');
        const isSheet = resolved.includes('docs.google.com/spreadsheets') || Boolean(sheetMatch);

        res.setHeader('Content-Type', 'application/json; charset=utf-8');
        res.end(
          JSON.stringify({
            success: true,
            originalUrl: target,
            resolvedUrl: resolved,
            isShortlink: target.toLowerCase() !== resolved.toLowerCase(),
            isGas,
            isSheet,
            spreadsheetId: sheetMatch ? sheetMatch[1] : null,
            message: 'URL berhasil diurai.',
          })
        );
        return;
      } catch (err) {
        res.setHeader('Content-Type', 'application/json; charset=utf-8');
        res.end(
          JSON.stringify({
            success: false,
            originalUrl: target,
            resolvedUrl: clean,
            message: 'Tidak dapat mengikuti redirect: ' + (err instanceof Error ? err.message : String(err)),
          })
        );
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
    preview: {
      port: 9510,
      host: '0.0.0.0',
    },
    server: {
      // HMR is disabled in AI Studio via DISABLE_HMR env var.
      // Do not modify—file watching is disabled to prevent flickering during agent edits.
      hmr: process.env.DISABLE_HMR !== 'true',
      // Disable file watching when DISABLE_HMR is true to save CPU during agent edits.
      watch: process.env.DISABLE_HMR === 'true' ? null : {},
    },
  };
});
