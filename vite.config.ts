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
  const sendConfig = (
    req: { url?: string },
    res: { setHeader: (k: string, v: string) => void; end: (b: string) => void },
    next: () => void
  ) => {
    if (req.url && req.url.split('?')[0] === '/api/server-config') {
      res.setHeader('Content-Type', 'application/json; charset=utf-8');
      res.end(
        JSON.stringify({
          appName: 'AHA MATH LAB',
          version: '1.9.0',
          port: 9510,
          preconnected: Boolean(DEFAULT_GAS_URL),
          gasUrl: DEFAULT_GAS_URL,
          spreadsheetUrl: DEFAULT_SPREADSHEET_URL,
          autoSyncIntervalMs: 60000,
        })
      );
      return;
    }
    next();
  };

  return {
    name: 'aha-server-config-endpoint',
    configureServer(server) {
      server.middlewares.use(sendConfig);
    },
    configurePreviewServer(server) {
      server.middlewares.use(sendConfig);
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
