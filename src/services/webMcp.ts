import {
  ALL_CATALOG_MODULES,
  OFFICIAL_ADMIN_EMAIL,
  OFFICIAL_BANK_BCA,
  OFFICIAL_SLOGAN,
  PRICE_PER_MODULE_PER_YEAR,
  SELLABLE_MODULES,
  calculateModuleTotalPrice,
} from '../data/productCatalog';

interface WebMcpToolDefinition {
  name: string;
  description: string;
  inputSchema: Record<string, unknown>;
  execute: (input?: Record<string, unknown>) => Promise<Record<string, unknown>>;
}

interface NavigatorModelContext {
  registerTool?: (tool: WebMcpToolDefinition) => unknown;
  provideContext?: (context: { tools: WebMcpToolDefinition[] }) => unknown;
}

const registeredToolNames = new Set<string>();
let lifecycleListenersBound = false;

function buildTools(): WebMcpToolDefinition[] {
  return [
    {
      name: 'list_lab_modules',
      description:
        'Menampilkan katalog modul AHA MATH LAB (GEO LAB, MATRIX LAB, STAT LAB, QUIZ LAB) beserta status ketersediaan dan harga tahunan.',
      inputSchema: {
        type: 'object',
        properties: {},
      },
      execute: async () => ({
        brand: 'AHA MATH LAB',
        slogan: OFFICIAL_SLOGAN,
        availableModules: SELLABLE_MODULES.map((m) => ({
          id: m.id,
          group: m.groupName,
          subGroup: m.categoryName || null,
          title: m.name,
          contents: m.contents.map((c) => c.label),
          annualPriceIDR: PRICE_PER_MODULE_PER_YEAR,
        })),
        allModules: ALL_CATALOG_MODULES.map((m) => ({
          id: m.id,
          group: m.groupName,
          subGroup: m.categoryName || null,
          title: m.name,
          status: m.status,
        })),
      }),
    },
    {
      name: 'list_pricing_packages',
      description:
        'Menampilkan informasi harga lisensi tahunan AHA MATH LAB (Rp 100.000 per modul per tahun) dan rekening pembayaran resmi.',
      inputSchema: {
        type: 'object',
        properties: {},
      },
      execute: async () => ({
        currency: 'IDR',
        billingPeriod: 'annual',
        pricePerModulePerYear: PRICE_PER_MODULE_PER_YEAR,
        paymentMethod: {
          bank: OFFICIAL_BANK_BCA.bank,
          accountNumber: OFFICIAL_BANK_BCA.nomorTujuan,
          accountHolder: OFFICIAL_BANK_BCA.atasNama,
        },
        contactEmail: OFFICIAL_ADMIN_EMAIL,
      }),
    },
    {
      name: 'calculate_license_price',
      description:
        'Menghitung total biaya pembelian lisensi tahunan berdasarkan jumlah modul dan jumlah tahun (Rp 100.000 per modul per tahun).',
      inputSchema: {
        type: 'object',
        properties: {
          moduleCount: { type: 'number', minimum: 1, maximum: 20 },
          years: { type: 'number', minimum: 1, maximum: 20 },
        },
        required: ['moduleCount', 'years'],
      },
      execute: async (input = {}) => {
        const moduleCount = Math.min(20, Math.max(1, Math.round(Number(input.moduleCount || 1))));
        const years = Math.min(20, Math.max(1, Math.round(Number(input.years || 1))));
        const total = calculateModuleTotalPrice(moduleCount, years);
        return {
          moduleCount,
          years,
          pricePerModulePerYear: PRICE_PER_MODULE_PER_YEAR,
          currency: 'IDR',
          totalPrice: total,
        };
      },
    },
  ];
}

function tryRegisterToolsWithModelContext(tools: WebMcpToolDefinition[]): void {
  if (typeof navigator === 'undefined') return;
  const modelContext = (navigator as Navigator & { modelContext?: NavigatorModelContext })
    .modelContext;
  if (!modelContext) return;

  if (typeof modelContext.registerTool === 'function') {
    for (const tool of tools) {
      if (registeredToolNames.has(tool.name)) continue;
      try {
        const result = modelContext.registerTool(tool);
        registeredToolNames.add(tool.name);
        if (result && typeof (result as Promise<unknown>).catch === 'function') {
          (result as Promise<unknown>).catch(() => {
            registeredToolNames.delete(tool.name);
          });
        }
      } catch {
        // Abaikan jika browser/agen menolak registrasi duplikat
      }
    }
    return;
  }

  if (typeof modelContext.provideContext === 'function' && registeredToolNames.size === 0) {
    try {
      const result = modelContext.provideContext({ tools });
      for (const tool of tools) {
        registeredToolNames.add(tool.name);
      }
      if (result && typeof (result as Promise<unknown>).catch === 'function') {
        (result as Promise<unknown>).catch(() => {
          registeredToolNames.clear();
        });
      }
    } catch {
      // Abaikan jika context sudah disediakan
    }
  }
}

export function registerWebMcpTools(): void {
  if (typeof window === 'undefined') return;

  try {
    const origin = window.location.origin;
    const rawPath = window.location.pathname || '/';
    const normalizedPath =
      rawPath === '/' ||
      rawPath === '/index.html' ||
      rawPath === '/beranda' ||
      rawPath === '/modul' ||
      rawPath === '/modul/' ||
      rawPath === '/katalog' ||
      rawPath === '/harga' ||
      rawPath === '/panduan' ||
      rawPath === '/pesan' ||
      rawPath === '/unduh' ||
      rawPath === '/portal'
        ? '/'
        : rawPath.replace(/\.html$/i, '');
    const canonicalUrl = `${origin}${normalizedPath}`;
    let canonicalLink = document.querySelector<HTMLLinkElement>('link[rel="canonical"]');
    if (!canonicalLink) {
      canonicalLink = document.createElement('link');
      canonicalLink.rel = 'canonical';
      document.head.appendChild(canonicalLink);
    }
    canonicalLink.href = canonicalUrl;

    const jsonLdScript = document.querySelector('script[type="application/ld+json"]');
    if (jsonLdScript?.textContent) {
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
            node.email = OFFICIAL_ADMIN_EMAIL;
            node.logo = {
              '@type': 'ImageObject',
              url: `${origin}/pwa-512x512.png`,
              width: 512,
              height: 512,
            };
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
    }
  } catch {
    // Abaikan kegagalan sinkronisasi metadata non-kritis
  }

  const tools = buildTools();
  tryRegisterToolsWithModelContext(tools);

  if (!lifecycleListenersBound) {
    lifecycleListenersBound = true;
    const retry = () => tryRegisterToolsWithModelContext(tools);
    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', retry, { once: true });
    }
    window.addEventListener('load', retry, { once: true });
    window.setTimeout(retry, 300);
  }
}

