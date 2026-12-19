import {
  calculatePurchasePrice,
  LAB_CATALOG,
  PURCHASE_PACKAGES,
  type PurchasePackageId,
} from '../types/license';

interface WebMcpToolDefinition {
  name: string;
  description: string;
  inputSchema: Record<string, unknown>;
  execute: (input?: Record<string, unknown>) => Promise<Record<string, unknown>>;
}

interface NavigatorModelContext {
  registerTool?: (tool: WebMcpToolDefinition) => void;
}

export function registerWebMcpTools(): void {
  if (typeof window === 'undefined') return;

  // Sinkronisasi URL canonical secara dinamis untuk SPA
  const origin = window.location.origin;
  const canonicalUrl = `${origin}${window.location.pathname}`;
  let canonicalLink = document.querySelector<HTMLLinkElement>('link[rel="canonical"]');
  if (!canonicalLink) {
    canonicalLink = document.createElement('link');
    canonicalLink.rel = 'canonical';
    document.head.appendChild(canonicalLink);
  }
  canonicalLink.href = canonicalUrl;

  // Pastikan URL Organization/WebSite di JSON-LD sesuai origin aktif
  const jsonLdScript = document.querySelector('script[type="application/ld+json"]');
  if (jsonLdScript?.textContent) {
    try {
      const data = JSON.parse(jsonLdScript.textContent) as {
        '@graph'?: Array<Record<string, unknown>>;
      };
      if (Array.isArray(data['@graph'])) {
        const orgId = `${origin}/#organization`;
        const siteId = `${origin}/#website`;
        for (const node of data['@graph']) {
          if (node['@type'] === 'Organization') {
            node['@id'] = orgId;
            node.url = `${origin}/`;
            node.logo = { '@type': 'ImageObject', url: `${origin}/pwa-512x512.png` };
          } else if (node['@type'] === 'WebSite') {
            node['@id'] = siteId;
            node.url = `${origin}/`;
            node.publisher = { '@id': orgId };
          } else if (node['@type'] === 'SoftwareApplication') {
            node.url = `${origin}/`;
            node.publisher = { '@id': orgId };
          }
        }
        jsonLdScript.textContent = JSON.stringify(data);
      }
    } catch {
      // Abaikan jika JSON-LD tidak dapat diparse
    }
  }

  const tools: WebMcpToolDefinition[] = [
    {
      name: 'list_lab_modules',
      description: 'Menampilkan daftar 9 modul praktikum matematika AHA MATH LAB.',
      inputSchema: {
        type: 'object',
        properties: {},
      },
      execute: async () => ({
        modules: LAB_CATALOG.map((lab) => ({
          id: lab.id,
          label: lab.shortLabel,
          title: lab.title,
        })),
      }),
    },
    {
      name: 'list_pricing_packages',
      description:
        'Menampilkan paket harga satuan dan bundling (nominal per bulan, pembelian wajib per tahun).',
      inputSchema: {
        type: 'object',
        properties: {},
      },
      execute: async () => ({
        currency: 'IDR',
        billingPeriod: 'annual',
        packages: PURCHASE_PACKAGES.map((pkg) => ({
          id: pkg.id,
          name: pkg.nama,
          pricingMode: pkg.pricingMode,
          monthlyRate: pkg.hargaBulanan,
          annualTotal: pkg.hargaTahunan,
          maxLabs: pkg.maxLabs,
        })),
      }),
    },
    {
      name: 'calculate_license_price',
      description:
        'Menghitung total biaya pembelian lisensi tahunan berdasarkan packageId, jumlah tahun (1-3), dan jumlah modul.',
      inputSchema: {
        type: 'object',
        properties: {
          packageId: {
            type: 'string',
            enum: ['satuan_1', 'starter_3', 'bundling_5', 'full_9'],
          },
          years: { type: 'number', minimum: 1, maximum: 3 },
          labCount: { type: 'number', minimum: 1, maximum: 9 },
        },
        required: ['packageId'],
      },
      execute: async (input = {}) => {
        const pkgId = String(input.packageId || 'satuan_1') as PurchasePackageId;
        const pkg = PURCHASE_PACKAGES.find((p) => p.id === pkgId) || PURCHASE_PACKAGES[0];
        const years = Math.min(3, Math.max(1, Math.round(Number(input.years || 1))));
        const labCount = Math.min(pkg.maxLabs, Math.max(pkg.minLabs, Math.round(Number(input.labCount || 1))));
        const total = calculatePurchasePrice(pkg, years, labCount);
        return {
          packageId: pkg.id,
          packageName: pkg.nama,
          years,
          months: years * 12,
          labCount,
          currency: 'IDR',
          totalPrice: total,
        };
      },
    },
  ];

  // Daftarkan ke navigator.modelContext jika browser/agen mendukung WebMCP
  const modelContext = (navigator as Navigator & { modelContext?: NavigatorModelContext })
    .modelContext;
  if (modelContext && typeof modelContext.registerTool === 'function') {
    for (const tool of tools) {
      try {
        modelContext.registerTool(tool);
      } catch {
        // Abaikan jika tool sudah terdaftar
      }
    }
  }
}
