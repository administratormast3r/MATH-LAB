import type { LabId } from '../types/license';

export const OFFICIAL_ADMIN_EMAIL = 'admin@aha-mathlab.com';
export const OFFICIAL_SLOGAN = 'Where Math Comes Alive';
export const OFFICIAL_LOGO_LIGHT_BG = '/assets/aha-mathlab-logo.png';
export const OFFICIAL_LOGO_DARK_BG = '/assets/aha-mathlab-logo-light.png';
export const PRICE_PER_MODULE_PER_YEAR = 100000;

export const OFFICIAL_BANK_BCA = {
  bank: 'Transfer Bank BCA',
  nomorTujuan: '7640 7979 11',
  atasNama: 'Dominiscus Ponco Wibowo',
  instruksi:
    'Transfer tepat sesuai total tagihan ke rekening BANK BCA 7640 7979 11 a/n Dominiscus Ponco Wibowo. Simpan struk/tangkapan layar lalu unggah pada langkah konfirmasi pembayaran.',
} as const;

export type CatalogItemStatus = 'available' | 'coming_soon';

export interface CatalogSubTopic {
  id: string;
  label: string;
  description?: string;
}

export interface CatalogLeafModule {
  code: string; // e.g. 'AHA111' -> license key AHA111-XXXX-XXXX
  id: string;
  name: string;
  groupCode: string; // e.g. '1'
  groupName: string; // e.g. 'GEO LAB'
  categoryCode: string; // e.g. '1'
  categoryName: string; // e.g. 'Function Lab'
  status: CatalogItemStatus;
  pricePerYear: number;
  summary: string;
  contents: CatalogSubTopic[];
  labMapping: LabId[];
  legacyLabel: string;
}

export interface CatalogCategoryNode {
  id: string;
  code: string; // e.g. '11' -> prefix AHA11x
  name: string;
  description: string;
  status: CatalogItemStatus;
  pricePerYear: number;
  labMapping: LabId[];
  modules: CatalogLeafModule[];
}

export interface CatalogGroupNode {
  id: string;
  code: string; // '1', '2', '3', '4'
  shortTitle: string; // 'GEO LAB', 'MATRIX LAB', 'STAT LAB', 'QUIZ LAB'
  title: string;
  tagline: string;
  description: string;
  status: CatalogItemStatus;
  badgeText: string;
  categories: CatalogCategoryNode[];
}

/**
 * Hierarki resmi Katalog Modul AHA MATH LAB (v1.1.0)
 * Hanya 4 judul utama: GEO LAB, MATRIX LAB, STAT LAB, dan QUIZ LAB.
 * Format kode lisensi: AHA<L1><L2><L3>-<RANDOM>
 * Contoh: AHA111-XXXX-XXXX = GEO LAB (1) -> Function Lab (1) -> Pencerminan / Refleksi Fungsi (1)
 */
export const MODULE_CATALOG_GROUPS: CatalogGroupNode[] = [
  {
    id: 'geo-lab',
    code: '1',
    shortTitle: 'GEO LAB',
    title: 'GEO LAB',
    tagline: 'Eksplorasi geometri, fungsi, dan transformasi secara visual & interaktif',
    description:
      'Laboratorium visual untuk memahami konsep fungsi, grafik, dan berbagai cabang geometri melalui manipulasi input secara langsung.',
    status: 'available',
    badgeText: 'Tersedia (Function Lab)',
    categories: [
      {
        id: 'function-lab',
        code: '11',
        name: 'Function Lab',
        description:
          'Eksplorasi interaktif pencerminan / refleksi fungsi, grafik kuadrat, komposisi, invers, eksponen, logaritma, rotasi, dilatasi, dan translasi.',
        status: 'available',
        pricePerYear: PRICE_PER_MODULE_PER_YEAR,
        labMapping: ['FUNCTION_LAB'],
        modules: [
          {
            code: 'AHA111',
            id: 'transformasi-fungsi',
            name: 'Pencerminan / Refleksi Fungsi',
            groupCode: '1',
            groupName: 'GEO LAB',
            categoryCode: '1',
            categoryName: 'Function Lab',
            status: 'available',
            pricePerYear: PRICE_PER_MODULE_PER_YEAR,
            summary:
              'Amati pencerminan (refleksi) kurva fungsi secara real-time saat persamaan dan parameter garis cermin diubah.',
            contents: [
              { id: 'sumbu-x', label: 'Terhadap Sumbu X' },
              { id: 'sumbu-y', label: 'Terhadap Sumbu Y' },
              { id: 'garis-xh', label: 'Terhadap Garis x = h' },
              { id: 'garis-yk', label: 'Terhadap Garis y = k' },
            ],
            labMapping: ['FUNCTION_LAB'],
            legacyLabel: 'GEO LAB → Function Lab → Pencerminan / Refleksi Fungsi',
          },
          {
            code: 'AHA112',
            id: 'fungsi-kuadrat',
            name: 'Fungsi Kuadrat',
            groupCode: '1',
            groupName: 'GEO LAB',
            categoryCode: '1',
            categoryName: 'Function Lab',
            status: 'coming_soon',
            pricePerYear: PRICE_PER_MODULE_PER_YEAR,
            summary:
              'Visualisasi parabola, titik puncak, sumbu simetri, serta pengaruh nilai koefisien a, b, dan c.',
            contents: [],
            labMapping: ['FUNCTION_LAB'],
            legacyLabel: 'GEO LAB → Function Lab → Fungsi Kuadrat',
          },
          {
            code: 'AHA113',
            id: 'komposisi-fungsi',
            name: 'Komposisi Fungsi (f∘g)',
            groupCode: '1',
            groupName: 'GEO LAB',
            categoryCode: '1',
            categoryName: 'Function Lab',
            status: 'coming_soon',
            pricePerYear: PRICE_PER_MODULE_PER_YEAR,
            summary:
              'Telusuri alur pemetaan fungsi majemuk (f∘g)(x) dan (g∘f)(x) dari domain ke kodomain secara visual.',
            contents: [],
            labMapping: ['FUNCTION_LAB'],
            legacyLabel: 'GEO LAB → Function Lab → Komposisi Fungsi (f∘g)',
          },
          {
            code: 'AHA114',
            id: 'fungsi-invers',
            name: 'Fungsi Invers',
            groupCode: '1',
            groupName: 'GEO LAB',
            categoryCode: '1',
            categoryName: 'Function Lab',
            status: 'coming_soon',
            pricePerYear: PRICE_PER_MODULE_PER_YEAR,
            summary:
              'Bandingkan kurva fungsi asli dan inversnya beserta pencerminan terhadap garis y = x.',
            contents: [],
            labMapping: ['FUNCTION_LAB'],
            legacyLabel: 'GEO LAB → Function Lab → Fungsi Invers',
          },
          {
            code: 'AHA115',
            id: 'eksponen-logaritma',
            name: 'Eksponen & Logaritma',
            groupCode: '1',
            groupName: 'GEO LAB',
            categoryCode: '1',
            categoryName: 'Function Lab',
            status: 'coming_soon',
            pricePerYear: PRICE_PER_MODULE_PER_YEAR,
            summary:
              'Eksplorasi pertumbuhan, peluruhan, asimtot, dan hubungan invers antara eksponen dan logaritma.',
            contents: [],
            labMapping: ['FUNCTION_LAB'],
            legacyLabel: 'GEO LAB → Function Lab → Eksponen & Logaritma',
          },
          {
            code: 'AHA116',
            id: 'rotasi-fungsi',
            name: 'Rotasi Fungsi',
            groupCode: '1',
            groupName: 'GEO LAB',
            categoryCode: '1',
            categoryName: 'Function Lab',
            status: 'available',
            pricePerYear: PRICE_PER_MODULE_PER_YEAR,
            summary:
              'Simulasi perputaran kurva fungsi terhadap titik pusat pada sudut-sudut istimewa secara akurat.',
            contents: [
              { id: 'rot-0', label: 'Dengan Sudut 0°' },
              { id: 'rot-90', label: 'Dengan Sudut 90°' },
              { id: 'rot-180', label: 'Dengan Sudut 180°' },
              { id: 'rot-270', label: 'Dengan Sudut 270°' },
              { id: 'rot-neg90', label: 'Dengan Sudut -90°' },
            ],
            labMapping: ['FUNCTION_LAB'],
            legacyLabel: 'GEO LAB → Function Lab → Rotasi Fungsi',
          },
          {
            code: 'AHA117',
            id: 'dilatasi-fungsi',
            name: 'Dilatasi Fungsi',
            groupCode: '1',
            groupName: 'GEO LAB',
            categoryCode: '1',
            categoryName: 'Function Lab',
            status: 'coming_soon',
            pricePerYear: PRICE_PER_MODULE_PER_YEAR,
            summary:
              'Perubahan skala vertikal dan horizontal kurva fungsi menggunakan faktor dilatasi yang dapat diatur.',
            contents: [],
            labMapping: ['FUNCTION_LAB'],
            legacyLabel: 'GEO LAB → Function Lab → Dilatasi Fungsi',
          },
          {
            code: 'AHA118',
            id: 'translasi-fungsi',
            name: 'Translasi Fungsi',
            groupCode: '1',
            groupName: 'GEO LAB',
            categoryCode: '1',
            categoryName: 'Function Lab',
            status: 'coming_soon',
            pricePerYear: PRICE_PER_MODULE_PER_YEAR,
            summary:
              'Pergeseran grafik fungsi ke arah horizontal dan vertikal berdasarkan vektor translasi (h, k).',
            contents: [],
            labMapping: ['FUNCTION_LAB'],
            legacyLabel: 'GEO LAB → Function Lab → Translasi Fungsi',
          },
        ],
      },
      {
        id: 'plane-geometry',
        code: '12',
        name: 'Plane Geometry',
        description:
          'Bangun datar, kesebangunan, kekongruenan, luas, keliling, dan sifat sudut pada bidang 2D.',
        status: 'coming_soon',
        pricePerYear: PRICE_PER_MODULE_PER_YEAR,
        labMapping: ['GEO_LAB'],
        modules: [
          {
            code: 'AHA120',
            id: 'plane-geometry-core',
            name: 'Plane Geometry',
            groupCode: '1',
            groupName: 'GEO LAB',
            categoryCode: '2',
            categoryName: 'Plane Geometry',
            status: 'coming_soon',
            pricePerYear: PRICE_PER_MODULE_PER_YEAR,
            summary: 'Eksplorasi sifat dan perhitungan bangun datar 2 dimensi.',
            contents: [],
            labMapping: ['GEO_LAB'],
            legacyLabel: 'GEO LAB → Plane Geometry',
          },
        ],
      },
      {
        id: 'solid-geometry',
        code: '13',
        name: 'Solid Geometry',
        description:
          'Bangun ruang 3D, jaring-jaring, volume, luas permukaan, dan jarak titik ke garis/bidang.',
        status: 'coming_soon',
        pricePerYear: PRICE_PER_MODULE_PER_YEAR,
        labMapping: ['GEO_LAB'],
        modules: [
          {
            code: 'AHA130',
            id: 'solid-geometry-core',
            name: 'Solid Geometry',
            groupCode: '1',
            groupName: 'GEO LAB',
            categoryCode: '3',
            categoryName: 'Solid Geometry',
            status: 'coming_soon',
            pricePerYear: PRICE_PER_MODULE_PER_YEAR,
            summary: 'Visualisasi bangun ruang, volume, dan jarak dimensi tiga.',
            contents: [],
            labMapping: ['GEO_LAB'],
            legacyLabel: 'GEO LAB → Solid Geometry',
          },
        ],
      },
      {
        id: 'analytic-geometry',
        code: '14',
        name: 'Analytic Geometry',
        description:
          'Persamaan garis lurus, lingkaran, irisan kerucut (parabola, elips, hiperbola) pada koordinat kartesius.',
        status: 'coming_soon',
        pricePerYear: PRICE_PER_MODULE_PER_YEAR,
        labMapping: ['GEO_LAB'],
        modules: [
          {
            code: 'AHA140',
            id: 'analytic-geometry-core',
            name: 'Analytic Geometry',
            groupCode: '1',
            groupName: 'GEO LAB',
            categoryCode: '4',
            categoryName: 'Analytic Geometry',
            status: 'coming_soon',
            pricePerYear: PRICE_PER_MODULE_PER_YEAR,
            summary: 'Geometri koordinat, persamaan garis, dan irisan kerucut.',
            contents: [],
            labMapping: ['GEO_LAB'],
            legacyLabel: 'GEO LAB → Analytic Geometry',
          },
        ],
      },
      {
        id: 'vector-geometry',
        code: '15',
        name: 'Vector Geometry',
        description:
          'Operasi vektor 2D & 3D, panjang vektor, perkalian titik (dot), proyeksi, dan sudut antar vektor.',
        status: 'coming_soon',
        pricePerYear: PRICE_PER_MODULE_PER_YEAR,
        labMapping: ['VECTOR_LAB'],
        modules: [
          {
            code: 'AHA150',
            id: 'vector-geometry-core',
            name: 'Vector Geometry',
            groupCode: '1',
            groupName: 'GEO LAB',
            categoryCode: '5',
            categoryName: 'Vector Geometry',
            status: 'coming_soon',
            pricePerYear: PRICE_PER_MODULE_PER_YEAR,
            summary: 'Manipulasi vektor, proyeksi ortogonal, dan operasi bidang.',
            contents: [],
            labMapping: ['VECTOR_LAB'],
            legacyLabel: 'GEO LAB → Vector Geometry',
          },
        ],
      },
      {
        id: 'trigonometric-geometry',
        code: '16',
        name: 'Trigonometric Geo',
        description:
          'Lingkaran satuan, rasio trigonometri, grafik sinus-kosinus-tangen, serta aturan sinus dan kosinus.',
        status: 'coming_soon',
        pricePerYear: PRICE_PER_MODULE_PER_YEAR,
        labMapping: ['TRIGONO_LAB'],
        modules: [
          {
            code: 'AHA160',
            id: 'trigonometric-geo-core',
            name: 'Trigonometric Geo',
            groupCode: '1',
            groupName: 'GEO LAB',
            categoryCode: '6',
            categoryName: 'Trigonometric Geo',
            status: 'coming_soon',
            pricePerYear: PRICE_PER_MODULE_PER_YEAR,
            summary: 'Eksplorasi trigonometri pada segitiga dan lingkaran satuan.',
            contents: [],
            labMapping: ['TRIGONO_LAB'],
            legacyLabel: 'GEO LAB → Trigonometric Geo',
          },
        ],
      },
    ],
  },
  {
    id: 'matrix-lab',
    code: '2',
    shortTitle: 'MATRIX LAB',
    title: 'MATRIX LAB',
    tagline: 'Operasi matriks, determinan, invers, dan sistem persamaan linear',
    description:
      'Laboratorium aljabar linear interaktif untuk bereksperimen dengan operasi matriks dan melihat perubahan hasil secara langsung.',
    status: 'coming_soon',
    badgeText: 'Dalam Proses Pengembangan',
    categories: [
      {
        id: 'matrix-core',
        code: '20',
        name: 'MATRIX LAB',
        description: 'Penjumlahan, perkalian, determinan, invers matriks, dan metode eliminasi.',
        status: 'coming_soon',
        pricePerYear: PRICE_PER_MODULE_PER_YEAR,
        labMapping: ['MATRIX_LAB'],
        modules: [
          {
            code: 'AHA200',
            id: 'matrix-lab-core',
            name: 'MATRIX LAB',
            groupCode: '2',
            groupName: 'MATRIX LAB',
            categoryCode: '0',
            categoryName: 'MATRIX LAB',
            status: 'coming_soon',
            pricePerYear: PRICE_PER_MODULE_PER_YEAR,
            summary: 'Eksplorasi operasi matriks, determinan, dan invers.',
            contents: [],
            labMapping: ['MATRIX_LAB'],
            legacyLabel: 'MATRIX LAB',
          },
        ],
      },
    ],
  },
  {
    id: 'stat-lab',
    code: '3',
    shortTitle: 'STAT LAB',
    title: 'STAT LAB',
    tagline: 'Analisis data, ukuran pemusatan, penyebaran, dan visualisasi grafik',
    description:
      'Laboratorium statistika untuk mengolah data tunggal maupun kelompok, mengamati distribusi, dan membaca tren secara visual.',
    status: 'coming_soon',
    badgeText: 'Dalam Proses Pengembangan',
    categories: [
      {
        id: 'stat-core',
        code: '30',
        name: 'STAT LAB',
        description: 'Mean, median, modus, kuartil, simpangan baku, histogram, dan peluang.',
        status: 'coming_soon',
        pricePerYear: PRICE_PER_MODULE_PER_YEAR,
        labMapping: ['STATPROB_LAB'],
        modules: [
          {
            code: 'AHA300',
            id: 'stat-lab-core',
            name: 'STAT LAB',
            groupCode: '3',
            groupName: 'STAT LAB',
            categoryCode: '0',
            categoryName: 'STAT LAB',
            status: 'coming_soon',
            pricePerYear: PRICE_PER_MODULE_PER_YEAR,
            summary: 'Pengolahan data statistika deskriptif dan grafik interaktif.',
            contents: [],
            labMapping: ['STATPROB_LAB'],
            legacyLabel: 'STAT LAB',
          },
        ],
      },
    ],
  },
  {
    id: 'quiz-lab',
    code: '4',
    shortTitle: 'QUIZ LAB',
    title: 'QUIZ LAB',
    tagline: 'Latihan soal adaptif, kuis interaktif, dan evaluasi pemahaman konsep',
    description:
      'Laboratorium evaluasi untuk menguji pemahaman siswa melalui soal interaktif dan umpan balik langsung di kelas.',
    status: 'coming_soon',
    badgeText: 'Dalam Proses Pengembangan',
    categories: [
      {
        id: 'quiz-core',
        code: '40',
        name: 'QUIZ LAB',
        description: 'Bank soal terstruktur, mode latihan, dan penilaian otomatis.',
        status: 'coming_soon',
        pricePerYear: PRICE_PER_MODULE_PER_YEAR,
        labMapping: ['ALGEBRA_LAB'],
        modules: [
          {
            code: 'AHA400',
            id: 'quiz-lab-core',
            name: 'QUIZ LAB',
            groupCode: '4',
            groupName: 'QUIZ LAB',
            categoryCode: '0',
            categoryName: 'QUIZ LAB',
            status: 'coming_soon',
            pricePerYear: PRICE_PER_MODULE_PER_YEAR,
            summary: 'Kuis dan latihan soal matematika interaktif.',
            contents: [],
            labMapping: ['ALGEBRA_LAB'],
            legacyLabel: 'QUIZ LAB',
          },
        ],
      },
    ],
  },
];

/**
 * Daftar datar seluruh modul (tersedia & dalam pengembangan) untuk pemetaan kode lisensi.
 */
export const ALL_CATALOG_MODULES: CatalogLeafModule[] = MODULE_CATALOG_GROUPS.flatMap((group) =>
  group.categories.flatMap((cat) => cat.modules)
);

/**
 * Modul yang siap dibeli dan diterbitkan lisensinya saat ini.
 */
export const SELLABLE_MODULES: CatalogLeafModule[] = ALL_CATALOG_MODULES.filter(
  (item) => item.status === 'available'
);

export function cloneCatalogGroups(
  groups: CatalogGroupNode[] = MODULE_CATALOG_GROUPS
): CatalogGroupNode[] {
  return groups.map((group) => ({
    ...group,
    categories: (group.categories || []).map((cat) => ({
      ...cat,
      labMapping: Array.isArray(cat.labMapping) ? [...cat.labMapping] : ['GEO_LAB'],
      modules: (cat.modules || []).map((mod) => ({
        ...mod,
        groupCode: group.code,
        groupName: group.title || group.shortTitle,
        categoryCode: cat.code,
        categoryName: cat.name,
        labMapping: Array.isArray(mod.labMapping) ? [...mod.labMapping] : ['FUNCTION_LAB'],
        contents: (mod.contents || []).map((sub) => ({ ...sub })),
      })),
    })),
  }));
}

export function getLiveAllModules(groups?: CatalogGroupNode[] | null): CatalogLeafModule[] {
  const source = Array.isArray(groups) && groups.length > 0 ? groups : MODULE_CATALOG_GROUPS;
  return source.flatMap((group) =>
    (group.categories || []).flatMap((cat) =>
      (cat.modules || []).map((mod) => ({
        ...mod,
        groupCode: mod.groupCode || group.code,
        groupName: group.title || group.shortTitle || mod.groupName,
        categoryCode: mod.categoryCode || cat.code,
        categoryName: cat.name || mod.categoryName,
        legacyLabel:
          mod.legacyLabel ||
          `${group.title || group.shortTitle} → ${cat.name} → ${mod.name}`,
      }))
    )
  );
}

export function getLiveSellableModules(groups?: CatalogGroupNode[] | null): CatalogLeafModule[] {
  const source = Array.isArray(groups) && groups.length > 0 ? groups : MODULE_CATALOG_GROUPS;
  return source.flatMap((group) => {
    if (group.status === 'coming_soon') return [];
    return (group.categories || []).flatMap((cat) => {
      if (cat.status === 'coming_soon') return [];
      return (cat.modules || [])
        .filter((mod) => mod.status === 'available')
        .map((mod) => ({
          ...mod,
          groupCode: mod.groupCode || group.code,
          groupName: group.title || group.shortTitle || mod.groupName,
          categoryCode: mod.categoryCode || cat.code,
          categoryName: cat.name || mod.categoryName,
          legacyLabel:
            mod.legacyLabel ||
            `${group.title || group.shortTitle} → ${cat.name} → ${mod.name}`,
        }));
    });
  });
}

/**
 * Cari metadata modul berdasarkan kode prefix (misal: 'AHA111' atau 'AHA111-XXXX-XXXX').
 */
export function getModuleByCode(codeOrKey?: string | null): CatalogLeafModule | undefined {
  if (!codeOrKey) return undefined;
  const cleaned = String(codeOrKey).trim().toUpperCase();
  const prefix = cleaned.split('-')[0];
  return ALL_CATALOG_MODULES.find((m) => m.code === prefix || m.id.toUpperCase() === cleaned);
}

/**
 * Ekstrak kode prefix modul dari license key atau kembalikan default 'AHA111'.
 */
export function extractModuleCodeFromKey(licenseKey?: string | null): string {
  if (!licenseKey) return 'AHA111';
  const cleaned = String(licenseKey).trim().toUpperCase();
  const first = cleaned.split('-')[0];
  if (/^AHA[A-Z0-9]{2,12}$/.test(first)) {
    return first;
  }
  return 'AHA111';
}

/**
 * Format label kode modul untuk ditampilkan ke admin/pembeli.
 */
export function formatModuleLabel(codeOrKey?: string | null, fallbackName?: string): string {
  const mod = getModuleByCode(codeOrKey);
  if (mod) {
    return `${mod.code} · ${mod.legacyLabel}`;
  }
  if (fallbackName) {
    return fallbackName;
  }
  return 'AHA111 · GEO LAB → Function Lab → Pencerminan / Refleksi Fungsi';
}

/**
 * Bangkitkan kode lisensi acak dengan prefix modul resmi:
 * Contoh: generateModuleLicenseKey('AHA111') -> 'AHA111-K92M-X4LP'
 */
export function generateModuleLicenseKey(moduleCode = 'AHA111'): string {
  const normalized = String(moduleCode || 'AHA111')
    .trim()
    .toUpperCase()
    .split('-')[0];
  const prefix = /^AHA[A-Z0-9]{2,12}$/.test(normalized) ? normalized : 'AHA111';
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  const makeBlock = (len: number) =>
    Array.from({ length: len }, () => chars[Math.floor(Math.random() * chars.length)]).join('');
  return `${prefix}-${makeBlock(4)}-${makeBlock(4)}`;
}

/**
 * Hitung total harga pembelian berdasarkan jumlah modul dan jumlah tahun aktivasi.
 */
export function calculateModuleTotalPrice(moduleCount: number, years: number): number {
  const safeCount = Math.max(1, Math.floor(Number(moduleCount) || 1));
  const safeYears = Math.max(1, Math.min(20, Math.floor(Number(years) || 1)));
  return safeCount * PRICE_PER_MODULE_PER_YEAR * safeYears;
}

/**
 * Ambil prefix kode lisensi khusus Admin (dapat dikustomisasi di Pengaturan Admin).
 */
export function getModulePrefix(
  moduleCode?: string | null,
  customPrefixes?: Record<string, string>
): string {
  const baseCode = String(moduleCode || 'AHA111')
    .trim()
    .toUpperCase()
    .split('-')[0];
  const custom = customPrefixes?.[baseCode];
  if (custom && custom.trim()) {
    return custom
      .trim()
      .toUpperCase()
      .replace(/[^A-Z0-9]/g, '')
      .slice(0, 12);
  }
  return baseCode || 'AHA111';
}

/**
 * Bangkitkan kode lisensi acak dengan dukungan prefix kustom Admin.
 */
export function generateCustomModuleLicenseKey(
  moduleCode = 'AHA111',
  customPrefixes?: Record<string, string>,
  overridePrefix?: string
): string {
  const cleanedOverride = overridePrefix
    ? overridePrefix
        .trim()
        .toUpperCase()
        .replace(/[^A-Z0-9]/g, '')
        .slice(0, 12)
    : '';
  const prefix = cleanedOverride || getModulePrefix(moduleCode, customPrefixes);
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  const makeBlock = (len: number) =>
    Array.from({ length: len }, () => chars[Math.floor(Math.random() * chars.length)]).join('');
  return `${prefix}-${makeBlock(4)}-${makeBlock(4)}`;
}

/**
 * Normalisasi token untuk nama file/sheet kanonik (uppercase, strip spasi & simbol).
 */
function slugToken(input: string): string {
  return String(input || '')
    .toUpperCase()
    .replace(/-(\d+)/g, 'MIN-$1')
    .replace(/∘/g, 'O')
    .replace(/°/g, 'DEG')
    .replace(/&/g, 'DAN')
    .replace(/=/g, '-')
    .replace(/[^A-Z0-9]+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '');
}

/**
 * Singkatan kategori agar nama sheet tetap ringkas dan seragam.
 * Contoh: Function Lab -> FUNC, Plane Geometry -> PLANE, Pencerminan / Refleksi Fungsi -> PENCERMINAN-REFLEKSI-FUNGSI
 */
function categoryShortToken(categoryName: string): string {
  const lower = categoryName.toLowerCase();
  if (lower.includes('function')) return 'FUNC';
  if (lower.includes('plane')) return 'PLANE';
  if (lower.includes('solid')) return 'SOLID';
  if (lower.includes('analytic')) return 'ANALYTIC';
  if (lower.includes('vector')) return 'VECTOR';
  if (lower.includes('trigon')) return 'TRIG';
  if (lower.includes('matrix')) return 'CORE';
  if (lower.includes('stat')) return 'CORE';
  if (lower.includes('quiz')) return 'CORE';
  return slugToken(categoryName);
}

/**
 * Nama kanonik untuk file sheet (.xlsx), modul VBA (.bas), dan judul internal.
 * Contoh output:
 * - AHA_GEO-LAB_FUNC_PENCERMINAN-REFLEKSI-FUNGSI
 * - AHA_GEO-LAB_FUNC_PENCERMINAN-REFLEKSI-FUNGSI_SUMBU-X
 * - AHA_GEO-LAB_FUNC_ROTASI-FUNGSI_SUDUT-90DEG
 */
export function getCanonicalSheetName(
  mod: Pick<CatalogLeafModule, 'groupName' | 'categoryName' | 'name'>,
  subTopic?: Pick<CatalogSubTopic, 'id' | 'label'>
): string {
  const groupToken = slugToken(mod.groupName);
  const catToken = categoryShortToken(mod.categoryName);
  const modToken = slugToken(mod.name);
  const base =
    catToken === 'CORE' && groupToken === modToken
      ? `AHA_${groupToken}`
      : catToken === 'CORE'
      ? `AHA_${groupToken}_${modToken}`
      : `AHA_${groupToken}_${catToken}_${modToken}`;
  if (!subTopic) return base;
  const subToken = slugToken(subTopic.label.replace(/^TERHADAP\s+/i, '').replace(/^DENGAN\s+/i, ''));
  return `${base}_${subToken}`;
}

/**
 * Excel membatasi nama tab worksheet maksimal 31 karakter dan melarang [ ] : * ? / \
 * Fungsi ini menghasilkan nama tab aman <= 31 karakter sambil mempertahankan identitas AHA_.
 */
export function getExcelSafeTabName(canonicalName: string): string {
  const sanitized = String(canonicalName || 'AHA_SHEET')
    .toUpperCase()
    .replace(/[[\]:*?/\\]/g, '')
    .replace(/\s+/g, '_');
  if (sanitized.length <= 31) return sanitized;

  const compact = sanitized
    .replace(/AHA_GEO-LAB_FUNC_/g, 'AHA_FUNC_')
    .replace(/-LAB_/g, '_')
    .replace(/PENCERMINAN-REFLEKSI-FUNGSI_/g, 'REFL_')
    .replace(/PENCERMINAN-REFLEKSI-FUNGSI/g, 'REFL-FUNGSI')
    .replace(/TRANSFORMASI-FUNGSI_/g, 'REFL_')
    .replace(/TRANSFORMASI-FUNGSI/g, 'REFL-FUNGSI')
    .replace(/KOMPOSISI-FUNGSI/g, 'KOMP-FUNGSI')
    .replace(/EKSPONEN-DAN-LOGARITMA/g, 'EKSP-LOG')
    .replace(/DILATASI-FUNGSI/g, 'DILAT-FUNGSI')
    .replace(/TRANSLASI-FUNGSI/g, 'TRANSL-FUNGSI')
    .replace(/ROTASI-FUNGSI_/g, 'ROTASI_')
    .replace(/ROTASI-FUNGSI/g, 'ROT-FUNGSI')
    .replace(/FUNGSI-KUADRAT/g, 'KUADRAT')
    .replace(/FUNGSI-INVERS/g, 'INVERS')
    .replace(/GEOMETRY/g, 'GEO')
    .replace(/TRIGONOMETRIC/g, 'TRIG')
    .replace(/SUDUT-/g, '')
    .replace(/GARIS-/g, 'GRS-');

  if (compact.length <= 31) return compact;
  return compact.slice(0, 31).replace(/[_-]+$/, '');
}

export function getDefaultModulePrefixMap(): Record<string, string> {
  const map: Record<string, string> = {};
  for (const mod of ALL_CATALOG_MODULES) {
    map[mod.code] = mod.code;
  }
  return map;
}

