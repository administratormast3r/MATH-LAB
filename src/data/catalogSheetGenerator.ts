import * as XLSX from 'xlsx';
import {
  MODULE_CATALOG_GROUPS,
  OFFICIAL_ADMIN_EMAIL,
  OFFICIAL_SLOGAN,
  getCanonicalSheetName,
  getExcelSafeTabName,
  type CatalogGroupNode,
  type CatalogItemStatus,
  type CatalogLeafModule,
  type CatalogSubTopic,
} from './productCatalog';
import {
  convertWorkbookToXlsmBytes,
  convertXlsxBytesToXlsmWithVba,
  fetchAhaLogoPngBytes,
  triggerUint8ArrayDownload,
} from './vbaProjectBuilder';
import { AHA_LOGO_EXCEL_JPG_BASE64 } from './ahaLogoBase64';
import { APP_VERSION } from './versionHistory';
import { getCustomModuleWorkbook } from '../services/customModuleTemplates';
import {
  getAppliedVba,
  patchAppliedVbaConstants,
  saveAppliedVba,
  type AppliedVbaRecord,
} from '../services/appliedVbaStore';
import {
  buildSubTopicPrefixKey,
  cleanAhaDigitSegment,
  composeAhaLicensePrefix,
  loadSiteConfig,
} from '../services/siteConfig';
import { getLiveAllModules } from './productCatalog';

export interface CatalogPrefixConfig {
  groupPrefixes?: Record<string, string>;
  moduleSegmentPrefixes?: Record<string, string>;
  subTopicPrefixes?: Record<string, string>;
  modulePrefixes?: Record<string, string>;
}

export interface CatalogSheetEntry {
  id: string;
  level: 'module' | 'subtopic';
  groupId: string;
  groupName: string;
  categoryId: string;
  categoryName: string;
  moduleCode: string;
  moduleName: string;
  prefixCode?: string; // Prefix hasil pengaturan Modul & Prefix (mis. AHA111 / AHAGTX)
  subTopicLabel?: string;
  canonicalName: string; // e.g. AHA_GEO-LAB_FUNC_PENCERMINAN-REFLEKSI-FUNGSI
  excelTabName: string; // guaranteed <= 31 chars & mencerminkan prefix + modul/sub modul
  status: CatalogItemStatus;
  primaryLabId: string;
  summary: string;
}

function getEffectivePrefixConfig(override?: CatalogPrefixConfig): CatalogPrefixConfig {
  if (override) return override;
  try {
    const cfg = loadSiteConfig();
    return {
      groupPrefixes: cfg.groupPrefixes || {},
      moduleSegmentPrefixes: cfg.moduleSegmentPrefixes || {},
      subTopicPrefixes: cfg.subTopicPrefixes || {},
      modulePrefixes: cfg.modulePrefixes || {},
    };
  } catch {
    return {};
  }
}

function resolveEntryPrefixCode(
  mod: CatalogLeafModule,
  groupId: string,
  groupCode: string,
  modIndex: number,
  prefixConfig: CatalogPrefixConfig,
  subTopicIndex?: number
): string {
  const gMap = prefixConfig.groupPrefixes || {};
  const mSegMap = prefixConfig.moduleSegmentPrefixes || {};
  const sMap = prefixConfig.subTopicPrefixes || {};
  const mPrefMap = prefixConfig.modulePrefixes || {};

  const gSeg = cleanAhaDigitSegment(gMap[groupId] ?? groupCode ?? mod.groupCode ?? '1', '1');
  const mMatch = String(mod.code || '').match(/^AHA\d\d([A-Z0-9])$/i);
  const defaultModSeg = mMatch ? mMatch[1].toUpperCase() : String(modIndex + 1);
  const mSeg = cleanAhaDigitSegment(mSegMap[mod.code] ?? defaultModSeg, defaultModSeg);

  if (typeof subTopicIndex === 'number' && subTopicIndex >= 0) {
    const sKey = buildSubTopicPrefixKey(mod.code, subTopicIndex);
    const defaultSub = String(subTopicIndex + 1);
    const sSeg = cleanAhaDigitSegment(sMap[sKey] ?? defaultSub, defaultSub);
    return composeAhaLicensePrefix(gSeg, mSeg, sSeg).toUpperCase();
  }

  // Untuk Modul Induk: selaras dengan tampilan "Hasil Prefix Lisensi" di Modul & Prefix
  const firstSubKey = buildSubTopicPrefixKey(mod.code, 0);
  const firstSubSeg = cleanAhaDigitSegment(sMap[firstSubKey] ?? '1', '1');
  const hasExplicitGroupOrModSeg = Boolean(gMap[groupId] || mSegMap[mod.code]);
  const explicitModPref = String(mPrefMap[mod.code] || '').trim().toUpperCase();
  if (explicitModPref && explicitModPref !== String(mod.code || '').trim().toUpperCase()) {
    return explicitModPref;
  }
  if (hasExplicitGroupOrModSeg || sMap[firstSubKey]) {
    return composeAhaLicensePrefix(gSeg, mSeg, firstSubSeg).toUpperCase();
  }
  return explicitModPref || String(mod.code || '').trim().toUpperCase() || composeAhaLicensePrefix(gSeg, mSeg, firstSubSeg).toUpperCase();
}

function buildPrefixAwareExcelTabName(
  prefixCode: string,
  label: string,
  fallbackCanonical: string
): string {
  const cleanPrefix = String(prefixCode || '')
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, '')
    .slice(0, 12);

  const cleanedLabel = String(label || '')
    .toUpperCase()
    .replace(/°/g, 'DEG')
    .replace(/^TERHADAP\s+/i, '')
    .replace(/^DENGAN\s+/i, '')
    .replace(/^SUDUT\s+/i, '')
    .replace(/[[\]:*?/\\]/g, '')
    .replace(/[^A-Z0-9\s-]+/g, '')
    .trim()
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '');

  const compactLabel = cleanedLabel
    .replace(/PENCERMINAN-REFLEKSI-FUNGSI/g, 'REFL')
    .replace(/TRANSFORMASI-FUNGSI/g, 'REFL')
    .replace(/KOMPOSISI-FUNGSI/g, 'KOMP-F')
    .replace(/EKSPONEN-DAN-LOGARITMA/g, 'EKSP-LOG')
    .replace(/DILATASI-FUNGSI/g, 'DILAT')
    .replace(/TRANSLASI-FUNGSI/g, 'TRANSL')
    .replace(/ROTASI-FUNGSI/g, 'ROTASI')
    .replace(/FUNGSI-KUADRAT/g, 'KUADRAT')
    .replace(/FUNGSI-INVERS/g, 'INVERS')
    .replace(/GARIS-/g, 'GRS-')
    .replace(/TITIK-PUSAT/g, 'PUSAT')
    .replace(/SUMBU-/g, 'SB-');

  if (cleanPrefix && compactLabel) {
    const candidate = `${cleanPrefix}_${compactLabel}`;
    if (candidate.length <= 31) return candidate;
    const maxLabelLen = Math.max(1, 31 - cleanPrefix.length - 1);
    return `${cleanPrefix}_${compactLabel.slice(0, maxLabelLen).replace(/[_-]+$/, '')}`;
  }

  return getExcelSafeTabName(fallbackCanonical);
}

function createEntry(
  mod: CatalogLeafModule,
  groupId: string,
  groupCode: string,
  categoryId: string,
  modIndex: number,
  prefixConfig: CatalogPrefixConfig,
  subTopic?: CatalogSubTopic,
  subTopicIndex?: number
): CatalogSheetEntry {
  const canonicalName = getCanonicalSheetName(mod, subTopic);
  const prefixCode = resolveEntryPrefixCode(
    mod,
    groupId,
    groupCode,
    modIndex,
    prefixConfig,
    subTopic ? subTopicIndex : undefined
  );
  const displayLabel = subTopic?.label || mod.name;
  const excelTabName = buildPrefixAwareExcelTabName(prefixCode, displayLabel, canonicalName);
  return {
    id: subTopic ? `${mod.id}__${subTopic.id}` : mod.id,
    level: subTopic ? 'subtopic' : 'module',
    groupId,
    groupName: mod.groupName,
    categoryId,
    categoryName: mod.categoryName,
    moduleCode: mod.code,
    moduleName: mod.name,
    prefixCode,
    subTopicLabel: subTopic?.label,
    canonicalName,
    excelTabName,
    status: mod.status,
    primaryLabId: mod.labMapping[0] || 'FUNCTION_LAB',
    summary: subTopic
      ? `Lembar kerja interaktif ${mod.name} - ${subTopic.label} (${prefixCode}).`
      : mod.summary,
  };
}

/**
 * Bangun daftar entry katalog (level modul induk & sub-judul) dari struktur katalog dinamis
 * beserta prefix langsung dari halaman Pengaturan -> Modul & Prefix.
 */
export function buildCatalogSheetEntries(
  groups: CatalogGroupNode[] = MODULE_CATALOG_GROUPS,
  prefixConfigOverride?: CatalogPrefixConfig
): CatalogSheetEntry[] {
  const source = Array.isArray(groups) && groups.length > 0 ? groups : MODULE_CATALOG_GROUPS;
  const prefixConfig = getEffectivePrefixConfig(prefixConfigOverride);
  return source.flatMap((group, gIdx) => {
    const groupCode = group.code || String(gIdx + 1);
    return (group.categories || []).flatMap((cat) =>
      (cat.modules || []).flatMap((mod, modIdx) => {
        const normalizedMod: CatalogLeafModule = {
          ...mod,
          groupName: group.title || group.shortTitle || mod.groupName,
          categoryName: cat.name || mod.categoryName,
        };
        const moduleEntry = createEntry(
          normalizedMod,
          group.id,
          groupCode,
          cat.id,
          modIdx,
          prefixConfig
        );
        const subEntries = (normalizedMod.contents || []).map((sub, subIdx) =>
          createEntry(
            normalizedMod,
            group.id,
            groupCode,
            cat.id,
            modIdx,
            prefixConfig,
            sub,
            subIdx
          )
        );
        return [moduleEntry, ...subEntries];
      })
    );
  });
}

/**
 * Daftar lengkap seluruh entry katalog dari 4 lab utama (snapshot awal).
 */
export const CATALOG_SHEET_ENTRIES: CatalogSheetEntry[] = buildCatalogSheetEntries(
  MODULE_CATALOG_GROUPS,
  {}
);

function escapeVbaString(input: string): string {
  return String(input || '')
    .replace(/[^\x20-\x7E]/g, (ch) => (ch === '°' ? ' deg' : '-'))
    .replace(/"/g, '""')
    .replace(/\r?\n/g, ' ');
}

function escapeVbsString(input: string): string {
  return String(input || '').replace(/"/g, '""');
}

function downloadBlob(content: string, filename: string, mime: string): void {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export interface LicenseWorkbookMeta {
  licenseKey?: string;
  clientName?: string;
  expiredDate?: string;
  userRole?: string;
  adminDirectMode?: boolean;
  adminPassword?: string;
}

const DEFAULT_EXCEL_ADMIN_PASSWORD = 'admin123456';

const GATE_TAB_NAME = 'Gerbang_Akses';
const DASHBOARD_TAB_NAME = 'Dashboard';
const CONTROL_TAB_NAME = 'AHA_LIC_CTRL';
const UNBLOCK_TAB_NAME = 'Panduan_Unblock';
export const TEMPLATE_META_SHEET_NAME = 'AHA_TEMPLATE_META';

export interface ParsedTemplateMeta {
  moduleId?: string;
  canonicalName?: string;
  moduleName?: string;
  moduleCode?: string;
  groupId?: string;
  categoryId?: string;
  subTabs: { tabName: string; label: string }[];
}

export function extractTemplateMetaFromWorkbook(wb: XLSX.WorkBook): ParsedTemplateMeta | null {
  const ws = wb.Sheets[TEMPLATE_META_SHEET_NAME];
  if (!ws) return null;
  const rows = XLSX.utils.sheet_to_json<(string | number)[]>(ws, { header: 1 });
  const map = new Map<string, string>();
  for (const row of rows) {
    if (row && row[0] != null) {
      map.set(String(row[0]).trim().toUpperCase(), String(row[1] ?? '').trim());
    }
  }
  const rawSubs = map.get('SUB_TABS') || '';
  const subTabs = rawSubs
    .split(';;')
    .map((part) => part.trim())
    .filter(Boolean)
    .map((part) => {
      const [tabName, label] = part.split('|');
      return { tabName: (tabName || '').trim(), label: (label || tabName || '').trim() };
    })
    .filter((item) => item.tabName);
  return {
    moduleId: map.get('MODULE_ID') || undefined,
    canonicalName: map.get('CANONICAL_NAME') || undefined,
    moduleName: map.get('MODULE_NAME') || undefined,
    moduleCode: map.get('MODULE_CODE') || undefined,
    groupId: map.get('GROUP_ID') || undefined,
    categoryId: map.get('CATEGORY_ID') || undefined,
    subTabs,
  };
}

/**
 * Unduh file Template Excel (.xlsx) kosong siap isi berdasarkan Modul Induk & Sub Modul
 * yang telah dibuat di menu Pengaturan -> Modul & Prefix.
 * Template memuat sheet Dashboard + seluruh sheet Sub Modul + metadata tersembunyi AHA_TEMPLATE_META.
 */
export function downloadModuleTemplateXlsx(
  entry: CatalogSheetEntry,
  subEntries: CatalogSheetEntry[]
): void {
  const contentEntries = subEntries && subEntries.length > 0 ? subEntries : [entry];
  const mappedSubSheets = assignUniqueTabNames(contentEntries);
  const wb = XLSX.utils.book_new();
  const sheetMetaList: { name: string; Hidden: 0 | 1 | 2 }[] = [];

  // 1. Sheet Dashboard Template
  const dashRows: (string | number)[][] = [
    ['AHA MATH LAB — TEMPLATE MODUL SIAP ISI', '', '', '', ''],
    [`Modul Induk: ${entry.moduleName}`, '', `Grup / Kategori: ${entry.groupName} / ${entry.categoryName}`, '', ''],
    [`Kode Modul: ${entry.moduleCode}`, '', `Prefix Modul: ${entry.prefixCode || entry.moduleCode} · Versi ${APP_VERSION}`, '', ''],
    ['', '', '', '', ''],
    ['No', 'Prefix', 'Nama Sub Modul', 'Nama Tab Sheet', 'Navigasi Cepat'],
  ];

  mappedSubSheets.forEach(({ entry: sub, tabName }, idx) => {
    dashRows.push([
      idx + 1,
      sub.prefixCode || entry.prefixCode || entry.moduleCode,
      sub.subTopicLabel || sub.moduleName,
      tabName,
      `Buka Sheet "${tabName}"`,
    ]);
  });

  dashRows.push(['', '', '', '', '']);
  dashRows.push(['PETUNJUK PENGISIAN TEMPLATE:', '', '', '', '']);
  dashRows.push(['1. Isi materi, rumus, tabel, soal, atau media interaktif langsung di masing-masing sheet Sub Modul.', '', '', '', '']);
  dashRows.push(['2. Anda boleh menambah format, warna sel, rumus Excel, maupun grafik di dalam sheet Sub Modul.', '', '', '', '']);
  dashRows.push(['3. JANGAN mengubah atau menghapus sheet tersembunyi AHA_TEMPLATE_META agar sistem mengenali modul ini otomatis.', '', '', '', '']);
  dashRows.push(['4. Simpan file (.xlsx), lalu unggah kembali di menu Modul Lab -> Upload Excel Anda & Terapkan VBA.', '', '', '', '']);
  dashRows.push(['5. Setelah diterapkan, sheet Dashboard berdesain hijau, Gerbang Akses, & VBA siap diunduh sesuai Modul & Prefix.', '', '', '', '']);

  const wsDash = XLSX.utils.aoa_to_sheet(dashRows);
  wsDash['!cols'] = [{ wch: 6 }, { wch: 14 }, { wch: 36 }, { wch: 30 }, { wch: 28 }];
  wsDash['!merges'] = [
    { s: { r: 0, c: 0 }, e: { r: 0, c: 4 } },
    { s: { r: 1, c: 0 }, e: { r: 1, c: 1 } },
    { s: { r: 1, c: 2 }, e: { r: 1, c: 4 } },
    { s: { r: 2, c: 0 }, e: { r: 2, c: 1 } },
    { s: { r: 2, c: 2 }, e: { r: 2, c: 4 } },
  ];
  const guideStartRow = 5 + mappedSubSheets.length + 1;
  for (let r = guideStartRow; r < dashRows.length; r++) {
    wsDash['!merges'].push({ s: { r, c: 0 }, e: { r, c: 4 } });
  }
  mappedSubSheets.forEach(({ tabName }, idx) => {
    const ref = XLSX.utils.encode_cell({ r: 5 + idx, c: 4 });
    if (wsDash[ref]) {
      wsDash[ref].l = {
        Target: `#'${tabName}'!A1`,
        Tooltip: `Klik untuk mengisi sheet ${tabName}`,
      };
    }
  });
  XLSX.utils.book_append_sheet(wb, wsDash, DASHBOARD_TAB_NAME);
  sheetMetaList.push({ name: DASHBOARD_TAB_NAME, Hidden: 0 });

  // 2. Sheet untuk setiap Sub Modul yang ada di Pengaturan Modul & Prefix
  mappedSubSheets.forEach(({ entry: sub, tabName }, idx) => {
    const label = sub.subTopicLabel || sub.moduleName;
    const subPrefix = sub.prefixCode || entry.prefixCode || entry.moduleCode;
    const rows = [
      ['⬅ Kembali ke Dashboard', '', '', ''],
      [`SUB MODUL ${idx + 1}: ${label.toUpperCase()} [${subPrefix}]`, '', '', ''],
      [`Modul Induk: ${entry.moduleName} (${entry.groupName} / ${entry.categoryName}) · Prefix: ${subPrefix}`, '', '', ''],
      ['', '', '', ''],
      ['Silakan isi materi, input, rumus, tabel, atau visualisasi interaktif Anda mulai dari area ini.', '', '', ''],
    ];
    const ws = XLSX.utils.aoa_to_sheet(rows);
    ws['!cols'] = [{ wch: 28 }, { wch: 22 }, { wch: 22 }, { wch: 22 }];
    ws['!merges'] = [
      { s: { r: 1, c: 0 }, e: { r: 1, c: 3 } },
      { s: { r: 2, c: 0 }, e: { r: 2, c: 3 } },
      { s: { r: 4, c: 0 }, e: { r: 4, c: 3 } },
    ];
    if (ws['A1']) {
      ws['A1'].l = {
        Target: `#'${DASHBOARD_TAB_NAME}'!A1`,
        Tooltip: 'Kembali ke Dashboard Template',
      };
    }
    XLSX.utils.book_append_sheet(wb, ws, tabName);
    sheetMetaList.push({ name: tabName, Hidden: 0 });
  });

  // 3. Sheet Metadata Tersembunyi agar Upload otomatis mendeteksi Modul Induk & Prefix
  const subTabsSpec = mappedSubSheets
    .map(({ entry: sub, tabName }) => `${tabName}|${sub.subTopicLabel || sub.moduleName}`)
    .join(';;');
  const metaRows = [
    ['Parameter', 'Nilai'],
    ['MODULE_ID', entry.id],
    ['CANONICAL_NAME', entry.canonicalName],
    ['MODULE_NAME', entry.moduleName],
    ['MODULE_CODE', entry.moduleCode],
    ['PREFIX_CODE', entry.prefixCode || entry.moduleCode],
    ['GROUP_ID', entry.groupId],
    ['CATEGORY_ID', entry.categoryId],
    ['SUB_TABS', subTabsSpec],
    ['APP_VERSION', APP_VERSION],
  ];
  const wsMeta = XLSX.utils.aoa_to_sheet(metaRows);
  wsMeta['!cols'] = [{ wch: 20 }, { wch: 64 }];
  XLSX.utils.book_append_sheet(wb, wsMeta, TEMPLATE_META_SHEET_NAME);
  sheetMetaList.push({ name: TEMPLATE_META_SHEET_NAME, Hidden: 1 });

  wb.Workbook = { Sheets: sheetMetaList };
  const wbOut = XLSX.write(wb, { bookType: 'xlsx', type: 'array' }) as ArrayBuffer;
  triggerUint8ArrayDownload(
    new Uint8Array(wbOut),
    `Template_${entry.canonicalName}.xlsx`
  );
}

const RESERVED_TEMPLATE_TABS = new Set<string>([
  GATE_TAB_NAME.toUpperCase(),
  DASHBOARD_TAB_NAME.toUpperCase(),
  CONTROL_TAB_NAME.toUpperCase(),
  UNBLOCK_TAB_NAME.toUpperCase(),
  TEMPLATE_META_SHEET_NAME.toUpperCase(),
  'AHA_MATH_LAB',
]);

function isZipOoxmlBytes(buf: ArrayBuffer): boolean {
  if (!buf || buf.byteLength < 4) return false;
  const view = new Uint8Array(buf, 0, 4);
  return view[0] === 0x50 && view[1] === 0x4b && view[2] === 0x03 && view[3] === 0x04;
}

function findMatchingSubEntry(
  originalName: string,
  metaLabel: string | undefined,
  subEntries: CatalogSheetEntry[]
): CatalogSheetEntry | undefined {
  const norm = (s: string) =>
    String(s || '')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '');
  const origLower = originalName.trim().toLowerCase();
  const origNorm = norm(originalName);
  const labelNorm = norm(metaLabel || '');

  return (
    subEntries.find((se) => se.excelTabName.toLowerCase() === origLower) ||
    subEntries.find((se) => se.canonicalName.toLowerCase() === origLower) ||
    subEntries.find((se) => se.prefixCode && origLower.startsWith(`${se.prefixCode.toLowerCase()}_`)) ||
    subEntries.find((se) => se.subTopicLabel && norm(se.subTopicLabel) === origNorm) ||
    (labelNorm ? subEntries.find((se) => se.subTopicLabel && norm(se.subTopicLabel) === labelNorm) : undefined) ||
    subEntries.find((se) => {
      const legacy = getExcelSafeTabName(se.canonicalName).toLowerCase();
      return legacy === origLower;
    })
  );
}

function resolveCustomMappedSubSheets(
  parentEntry: CatalogSheetEntry,
  uploadedWb: XLSX.WorkBook,
  selectedSheets: string[] | undefined,
  subEntries: CatalogSheetEntry[]
): { finalSheetNames: string[]; mappedSubSheets: { entry: CatalogSheetEntry; tabName: string }[] } {
  const templateMeta = extractTemplateMetaFromWorkbook(uploadedWb);
  const labelByTab = new Map<string, string>();
  if (templateMeta) {
    for (const s of templateMeta.subTabs) {
      labelByTab.set(s.tabName.toLowerCase(), s.label);
    }
  }

  const candidateSheets = (uploadedWb.SheetNames || []).filter(
    (name) => !RESERVED_TEMPLATE_TABS.has(name.trim().toUpperCase())
  );
  const chosenNames =
    selectedSheets && selectedSheets.length > 0
      ? selectedSheets.filter(
          (name) =>
            uploadedWb.Sheets[name] && !RESERVED_TEMPLATE_TABS.has(name.trim().toUpperCase())
        )
      : candidateSheets;
  const finalSheetNames = chosenNames.length > 0 ? chosenNames : candidateSheets;

  const usedTabs = new Set<string>([
    GATE_TAB_NAME.toUpperCase(),
    DASHBOARD_TAB_NAME.toUpperCase(),
    CONTROL_TAB_NAME.toUpperCase(),
  ]);
  const mappedSubSheets: { entry: CatalogSheetEntry; tabName: string }[] = [];

  for (const originalName of finalSheetNames) {
    let safeTab = originalName.replace(/[\\/?*[\]:]/g, ' ').trim().slice(0, 31) || 'Sheet';
    if (usedTabs.has(safeTab.toUpperCase())) {
      const suffix = `_${usedTabs.size + 1}`;
      safeTab = `${safeTab.slice(0, Math.max(1, 31 - suffix.length))}${suffix}`;
    }
    usedTabs.add(safeTab.toUpperCase());

    const metaLabel = labelByTab.get(originalName.toLowerCase());
    const matchedSub = findMatchingSubEntry(originalName, metaLabel, subEntries);
    const label = matchedSub?.subTopicLabel || metaLabel || originalName;

    mappedSubSheets.push({
      entry: matchedSub || {
        ...parentEntry,
        id: `${parentEntry.id}__custom_${safeTab}`,
        level: 'subtopic',
        subTopicLabel: label,
        excelTabName: safeTab,
      },
      tabName: safeTab,
    });
  }

  return { finalSheetNames, mappedSubSheets };
}

function buildWorkbookFromCustomUpload(
  parentEntry: CatalogSheetEntry,
  customBuffer: ArrayBuffer,
  selectedSheets: string[] | undefined,
  subEntries: CatalogSheetEntry[],
  gasUrl: string,
  licenseMeta?: LicenseWorkbookMeta
): {
  wb: XLSX.WorkBook;
  mappedSubSheets: { entry: CatalogSheetEntry; tabName: string }[];
} {
  const uploadedWb = XLSX.read(customBuffer, {
    type: 'array',
    cellStyles: true,
    cellFormula: true,
    cellNF: true,
    cellDates: true,
  });
  const templateMeta = extractTemplateMetaFromWorkbook(uploadedWb);
  const labelByTab = new Map<string, string>();
  if (templateMeta) {
    for (const s of templateMeta.subTabs) {
      labelByTab.set(s.tabName.toLowerCase(), s.label);
    }
  }

  const candidateSheets = (uploadedWb.SheetNames || []).filter(
    (name) => !RESERVED_TEMPLATE_TABS.has(name.trim().toUpperCase())
  );
  const chosenNames =
    selectedSheets && selectedSheets.length > 0
      ? selectedSheets.filter(
          (name) =>
            uploadedWb.Sheets[name] && !RESERVED_TEMPLATE_TABS.has(name.trim().toUpperCase())
        )
      : candidateSheets;
  const finalSheetNames = chosenNames.length > 0 ? chosenNames : candidateSheets;

  const wb = XLSX.utils.book_new();
  const isDirectAdmin = Boolean(licenseMeta?.adminDirectMode);
  const sheetMetaList: { name: string; Hidden: 0 | 1 | 2 }[] = [];

  // 1. Sheet Pertama: Gerbang_Akses
  const wsGate = buildGateWorksheet([parentEntry], licenseMeta);
  XLSX.utils.book_append_sheet(wb, wsGate, GATE_TAB_NAME);
  sheetMetaList.push({ name: GATE_TAB_NAME, Hidden: isDirectAdmin ? 2 : 0 });

  // 2. Sheet Dashboard (kosong agar shape Dashboard hijau VBA tampil bersih)
  const wsDash = XLSX.utils.aoa_to_sheet([]);
  XLSX.utils.book_append_sheet(wb, wsDash, DASHBOARD_TAB_NAME);
  sheetMetaList.push({ name: DASHBOARD_TAB_NAME, Hidden: isDirectAdmin ? 0 : 2 });

  // 3. Seluruh sheet isi milik pengguna (rumus, tabel, style, nilai tetap utuh!)
  const usedTabs = new Set<string>([
    GATE_TAB_NAME.toUpperCase(),
    DASHBOARD_TAB_NAME.toUpperCase(),
    CONTROL_TAB_NAME.toUpperCase(),
  ]);
  const mappedSubSheets: { entry: CatalogSheetEntry; tabName: string }[] = [];

  for (const originalName of finalSheetNames) {
    const ws = uploadedWb.Sheets[originalName];
    if (!ws) continue;
    let safeTab = originalName.replace(/[\\/?*[\]:]/g, ' ').trim().slice(0, 31) || 'Sheet';
    if (usedTabs.has(safeTab.toUpperCase())) {
      const suffix = `_${usedTabs.size + 1}`;
      safeTab = `${safeTab.slice(0, Math.max(1, 31 - suffix.length))}${suffix}`;
    }
    usedTabs.add(safeTab.toUpperCase());
    XLSX.utils.book_append_sheet(wb, ws, safeTab);
    sheetMetaList.push({ name: safeTab, Hidden: isDirectAdmin ? 0 : 2 });

    const metaLabel = labelByTab.get(originalName.toLowerCase());
    const matchedSub = findMatchingSubEntry(originalName, metaLabel, subEntries);
    const label = matchedSub?.subTopicLabel || metaLabel || originalName;

    mappedSubSheets.push({
      entry: matchedSub || {
        ...parentEntry,
        id: `${parentEntry.id}__custom_${safeTab}`,
        level: 'subtopic',
        subTopicLabel: label,
        excelTabName: safeTab,
      },
      tabName: safeTab,
    });
  }

  // 4. Sheet Kontrol VeryHidden
  const licKey = (licenseMeta?.licenseKey || '').trim().toUpperCase();
  const clientName = (licenseMeta?.clientName || '').trim();
  const expiredDate = (licenseMeta?.expiredDate || '').trim();
  const subTabsSpec = mappedSubSheets
    .map(
      ({ entry, tabName }) =>
        `${tabName}|${entry.subTopicLabel || entry.moduleName}|${entry.moduleName}|${entry.groupName}|${entry.categoryName}`
    )
    .join(';;');

  const ctrlRows = [
    ['Parameter', 'Nilai'],
    ['CANONICAL_NAME', parentEntry.canonicalName],
    ['MODULE_CODE', parentEntry.moduleCode],
    ['LAB_ID', parentEntry.primaryLabId],
    ['LICENSE_KEY', licKey],
    ['CLIENT_NAME', clientName],
    ['EXPIRED_DATE', expiredDate],
    ['DEVICE_ID', ''],
    ['LAST_STATUS', licKey ? 'READY_TO_VERIFY' : 'UNVERIFIED'],
    ['LAST_CHECK', ''],
    ['GAS_URL', (gasUrl || '').trim()],
    ['SUB_TABS', subTabsSpec],
    ['OFFLINE_GRACE_DAYS', '1'],
    ['ANTI_TAMPER_HASH', ''],
    ['APP_VERSION', APP_VERSION],
    ['PREFIX_CODE', parentEntry.prefixCode || parentEntry.moduleCode],
    ['CUSTOM_TEMPLATE', 'YES'],
  ];
  const wsCtrl = XLSX.utils.aoa_to_sheet(ctrlRows);
  wsCtrl['!cols'] = [{ wch: 22 }, { wch: 64 }];
  XLSX.utils.book_append_sheet(wb, wsCtrl, CONTROL_TAB_NAME);
  sheetMetaList.push({ name: CONTROL_TAB_NAME, Hidden: 2 });

  wb.Workbook = { Sheets: sheetMetaList };
  return { wb, mappedSubSheets };
}

function assignUniqueTabNames(entries: CatalogSheetEntry[]): {
  entry: CatalogSheetEntry;
  tabName: string;
}[] {
  const usedTabs = new Set<string>([
    GATE_TAB_NAME.toUpperCase(),
    DASHBOARD_TAB_NAME.toUpperCase(),
    CONTROL_TAB_NAME.toUpperCase(),
  ]);
  return entries.map((entry) => {
    let tabName = entry.excelTabName || 'AHA_SHEET';
    if (usedTabs.has(tabName.toUpperCase())) {
      const suffix = `_${usedTabs.size + 1}`;
      tabName = `${tabName.slice(0, Math.max(1, 31 - suffix.length))}${suffix}`;
    }
    usedTabs.add(tabName.toUpperCase());
    return { entry, tabName };
  });
}



function compactVbaLines(rawVba: string, preserveHeaderLines = 0): string {
  return rawVba
    .split('\n')
    .filter((line, idx) => idx < preserveHeaderLines || (!/^\s*'/.test(line) && line.trim() !== ''))
    .map((line) => line.replace(/^( +)/, (m) => (m.length >= 4 ? '  ' : ' ')))
    .join('\n');
}

function buildHtmlGatePopupVbaBlock(): string {
  // Sengaja tidak membuat file .hta / memanggil WScript.Shell / mshta.exe
  // maupun menyematkan ActiveX Designer binary UserForm di vbaProject.bin
  // agar file Excel (.xlsm) bebas peringatan antivirus Gmail/Google dan
  // bebas error Type Information di semua versi Microsoft Excel.
  return `Public Function TryShowModernHtmlPopup(ByVal initialTab As String, Optional ByVal prefillLic As String = "") As Boolean
    TryShowModernHtmlPopup = False
End Function`;
}

function buildSubCardArtworkVbaBlock(): string {
  return `Public Function DetectSubCardArtKey(ByVal subLabel As String, ByVal modName As String) As String
    Dim k As String
    k = LCase$(subLabel & " " & modName)
    If InStr(k, "x = h") > 0 Or InStr(k, "x=h") > 0 Or InStr(k, "garis x") > 0 Or InStr(k, "sumbu x = h") > 0 Or InStr(k, "sumbu x=h") > 0 Then
        DetectSubCardArtKey = "REFLECT_XH"
    ElseIf InStr(k, "y = k") > 0 Or InStr(k, "y=k") > 0 Or InStr(k, "garis y") > 0 Or InStr(k, "sumbu y = k") > 0 Or InStr(k, "sumbu y=k") > 0 Then
        DetectSubCardArtKey = "REFLECT_YK"
    ElseIf InStr(k, "sumbu x") > 0 Then
        DetectSubCardArtKey = "REFLECT_X"
    ElseIf InStr(k, "sumbu y") > 0 Then
        DetectSubCardArtKey = "REFLECT_Y"
    ElseIf InStr(k, "translasi") > 0 Or InStr(k, "geser") > 0 Then
        DetectSubCardArtKey = "TRANSLATE"
    ElseIf InStr(k, "rotasi") > 0 Or InStr(k, "putar") > 0 Then
        DetectSubCardArtKey = "ROTATE"
    ElseIf InStr(k, "dilatasi") > 0 Or InStr(k, "skala") > 0 Then
        DetectSubCardArtKey = "DILATE"
    ElseIf InStr(k, "matriks") > 0 Or InStr(k, "determinan") > 0 Or InStr(k, "invers") > 0 Or InStr(k, "spl") > 0 Then
        DetectSubCardArtKey = "MATRIX"
    ElseIf InStr(k, "stat") > 0 Or InStr(k, "diagram") > 0 Or InStr(k, "histogram") > 0 Or InStr(k, "mean") > 0 Or InStr(k, "median") > 0 Or InStr(k, "modus") > 0 Or InStr(k, "peluang") > 0 Or InStr(k, "data") > 0 Then
        DetectSubCardArtKey = "STAT"
    ElseIf InStr(k, "kuis") > 0 Or InStr(k, "quiz") > 0 Or InStr(k, "latihan") > 0 Or InStr(k, "evaluasi") > 0 Or InStr(k, "ujian") > 0 Or InStr(k, "soal") > 0 Then
        DetectSubCardArtKey = "QUIZ"
    ElseIf InStr(k, "limit") > 0 Or InStr(k, "turunan") > 0 Or InStr(k, "integral") > 0 Or InStr(k, "kalkulus") > 0 Or InStr(k, "singgung") > 0 Or InStr(k, "gradien") > 0 Then
        DetectSubCardArtKey = "CALCULUS"
    ElseIf InStr(k, "lingkaran") > 0 Or InStr(k, "sudut") > 0 Or InStr(k, "segitiga") > 0 Or InStr(k, "bangun") > 0 Or InStr(k, "trigo") > 0 Or InStr(k, "vektor") > 0 Then
        DetectSubCardArtKey = "GEO"
    Else
        DetectSubCardArtKey = "FUNC"
    End If
End Function

Private Function ASh(ByVal t As Long, ByVal nm As String, ByVal l As Double, ByVal tp As Double, ByVal w As Double, ByVal h As Double, ByVal fc As Long, ByVal lc As Long, Optional ByVal adj As Double = 0, Optional ByVal lw As Double = 1.3) As Shape
    Dim sh As Shape
    Set sh = AddVisualShape(mAW, t, mAP & nm, l, tp, w, h, fc >= 0, IIf(fc >= 0, fc, 0), lc >= 0, IIf(lc >= 0, lc, 0), lw, adj, mAM)
    If Not sh Is Nothing Then sh.AlternativeText = mAT
    Set ASh = sh
End Function
Private Sub ALn(ByVal nm As String, ByVal x1 As Double, ByVal y1 As Double, ByVal x2 As Double, ByVal y2 As Double, ByVal lc As Long, ByVal lw As Double, Optional ByVal dsh As Boolean = False)
    Call AddLineSeg(mAW, mAP & nm, x1, y1, x2, y2, lc, lw, mAM, dsh)
End Sub

Public Sub DrawSubJudulCardArtwork(ByVal ws As Worksheet, ByVal artKey As String, ByVal acc As Long, ByVal x As Double, ByVal y As Double, ByVal mac As String, ByVal tn As String, ByVal seqNum As Long)
    On Error Resume Next
    Const TR As Long = 7, OV As Long = 9, RC As Long = 1, RR As Long = 5, ST As Long = 92
    Dim ink As Long, sky As Long, gld As Long, gry As Long, cx As Double, cy As Double, s As Shape
    Set mAW = ws: mAM = mac: mAT = tn: mAP = "ICO_" & seqNum & "_"
    ink = RGB(15, 23, 42): sky = RGB(186, 230, 253): gld = RGB(245, 176, 45): gry = RGB(148, 163, 184)
    cx = x + 103: cy = y + 55
    Select Case artKey
        Case "REFLECT_X"
            ALn "AY", cx, cy - 38, cx, cy + 38, gry, 1.4: ALn "AX", cx - 58, cy, cx + 58, cy, gld, 2.8
            ASh TR, "T1", cx - 34, cy - 30, 32, 22, acc, ink
            Set s = ASh(TR, "T2", cx - 34, cy + 8, 32, 22, gld, ink): s.Rotation = 180
            ALn "DL", cx + 22, cy - 22, cx + 22, cy + 22, ink, 1.5, True
            ASh OV, "P1", cx + 17, cy - 28, 10, 10, acc, ink, 0, 1
            ASh OV, "P2", cx + 17, cy + 18, 10, 10, gld, ink, 0, 1
            Set s = ASh(RC, "LB", cx + 34, cy - 18, 28, 14, -1, -1)
            SetShapeTextStyled s, "S.X", 7, True, False, gld, AHA_XL_LEFT, AHA_XL_CENTER
        Case "REFLECT_Y"
            ALn "AX", cx - 58, cy, cx + 58, cy, gry, 1.4: ALn "AY", cx, cy - 38, cx, cy + 38, gld, 2.8
            ASh TR, "T1", cx - 42, cy - 24, 28, 26, acc, ink
            Set s = ASh(TR, "T2", cx + 14, cy - 24, 28, 26, gld, ink): s.Flip 0
            ALn "DL", cx - 26, cy + 20, cx + 26, cy + 20, ink, 1.5, True
            ASh OV, "P1", cx - 32, cy + 15, 10, 10, acc, ink, 0, 1
            ASh OV, "P2", cx + 22, cy + 15, 10, 10, gld, ink, 0, 1
            Set s = ASh(RC, "LB", cx + 6, cy - 40, 34, 14, -1, -1)
            SetShapeTextStyled s, "S.Y", 7, True, False, gld, AHA_XL_LEFT, AHA_XL_CENTER
        Case "REFLECT_XH"
            ALn "AY", cx - 46, cy - 36, cx - 46, cy + 36, gry, 1.4: ALn "AX", cx - 60, cy + 20, cx + 60, cy + 20, gry, 1.4
            ALn "XH", cx + 6, cy - 38, cx + 6, cy + 36, gld, 2.5, True
            ASh RC, "B1", cx - 30, cy - 22, 22, 28, acc, ink: ASh RC, "B2", cx + 20, cy - 22, 22, 28, gld, ink
            ALn "DL", cx - 8, cy - 8, cx + 20, cy - 8, ink, 1.3, True
            Set s = ASh(RC, "LB", cx - 18, cy - 42, 48, 14, -1, -1)
            SetShapeTextStyled s, "x = h", 7.5, True, True, ink, AHA_XL_CENTER, AHA_XL_CENTER
        Case "REFLECT_YK"
            ALn "AY", cx - 44, cy - 36, cx - 44, cy + 36, gry, 1.4: ALn "AX", cx - 58, cy + 30, cx + 58, cy + 30, gry, 1.4
            ALn "YK", cx - 58, cy - 4, cx + 58, cy - 4, gld, 2.5, True
            ASh RR, "B1", cx - 22, cy - 30, 44, 18, acc, ink, 0.25: ASh RR, "B2", cx - 22, cy + 4, 44, 18, gld, ink, 0.25
            ALn "DL", cx + 32, cy - 22, cx + 32, cy + 14, ink, 1.3, True
            Set s = ASh(RC, "LB", cx + 24, cy - 20, 42, 14, -1, -1)
            SetShapeTextStyled s, "y = k", 7.5, True, True, ink, AHA_XL_CENTER, AHA_XL_CENTER
        Case "TRANSLATE"
            ALn "AY", cx - 50, cy - 36, cx - 50, cy + 36, gry, 1.3: ALn "AX", cx - 58, cy + 28, cx + 58, cy + 28, gry, 1.3
            ASh RC, "S1", cx - 40, cy - 2, 26, 22, sky, ink: ASh RC, "S2", cx + 14, cy - 30, 26, 22, acc, ink
            ALn "VC", cx - 14, cy + 8, cx + 14, cy - 18, gld, 2.5, True
            ASh OV, "PT", cx + 10, cy - 22, 8, 8, gld, ink, 0, 1
        Case "ROTATE"
            Set s = ASh(OV, "RG", cx - 32, cy - 32, 64, 64, -1, acc, 0, 1.6): s.Line.DashStyle = AHA_MSO_LINE_DASH
            ASh TR, "T1", cx - 38, cy - 10, 24, 24, sky, ink
            Set s = ASh(TR, "T2", cx + 12, cy - 26, 24, 24, gld, ink): s.Rotation = 45
            ASh OV, "PV", cx - 5, cy - 5, 10, 10, ink, -1
        Case "DILATE"
            ALn "R1", cx - 48, cy + 30, cx + 48, cy - 32, gry, 1.3, True: ALn "R2", cx - 48, cy + 30, cx + 52, cy + 28, gry, 1.3, True
            ASh RC, "S1", cx - 22, cy + 4, 20, 20, gld, ink: ASh RC, "S2", cx + 6, cy - 24, 42, 42, acc, ink, 0, 1.4
            ASh OV, "O0", cx - 52, cy + 26, 8, 8, ink, -1
        Case "MATRIX"
            Set s = ASh(RR, "MX", x + 20, y + 28, 52, 56, RGB(248, 250, 252), ink, 0.16, 1.4)
            SetShapeTextStyled s, "[ X ]", 14, True, False, ink, AHA_XL_CENTER, AHA_XL_CENTER
            Set s = ASh(RR, "MG", x + 86, y + 20, 96, 46, RGB(255, 255, 255), ink, 0.12, 1.4)
            SetShapeTextStyled s, "1  2  3" & vbCrLf & "4  5  6" & vbCrLf & "0  1  0", 8.5, True, False, ink, AHA_XL_CENTER, AHA_XL_CENTER
            ASh RC, "B1", x + 100, y + 72, 16, 10, sky, ink, 0, 1: ASh RC, "B2", x + 122, y + 72, 16, 10, gld, ink, 0, 1
            ASh RC, "B3", x + 144, y + 72, 16, 10, acc, ink, 0, 1: ASh RC, "B4", x + 100, y + 86, 16, 10, RGB(226, 232, 240), ink, 0, 1
            ASh RC, "B5", x + 122, y + 86, 16, 10, sky, ink, 0, 1: ASh RC, "B6", x + 144, y + 86, 16, 10, RGB(226, 232, 240), ink, 0, 1
        Case "STAT"
            ALn "AY", x + 40, y + 22, x + 40, y + 94, ink, 2: ALn "AX", x + 36, y + 94, x + 168, y + 94, ink, 2
            ASh RC, "C1", x + 52, y + 68, 18, 26, ink, ink, 0, 1: ASh RC, "C2", x + 78, y + 54, 18, 40, gld, ink, 0, 1
            ASh RC, "C3", x + 104, y + 60, 18, 34, sky, ink, 0, 1: ASh RC, "C4", x + 130, y + 36, 18, 58, acc, ink, 0, 1
            ALn "L1", x + 61, y + 50, x + 87, y + 32, ink, 1.6: ALn "L2", x + 87, y + 32, x + 113, y + 40, ink, 1.6: ALn "L3", x + 113, y + 40, x + 139, y + 20, ink, 1.6
            ASh OV, "N1", x + 57, y + 46, 8, 8, sky, ink, 0, 1.2: ASh OV, "N2", x + 83, y + 28, 8, 8, gld, ink, 0, 1.2
            ASh OV, "N3", x + 109, y + 36, 8, 8, gld, ink, 0, 1.2: ASh OV, "N4", x + 135, y + 16, 8, 8, sky, ink, 0, 1.2
        Case "QUIZ"
            ASh OV, "SL", x + 34, y + 30, 52, 52, sky, ink, 0, 1.6
            Set s = ASh(OV, "CK", x + 45, y + 41, 30, 30, gld, ink)
            SetShapeTextStyled s, ChrW(&H2713), 14, True, False, ink, AHA_XL_CENTER, AHA_XL_CENTER
            ASh OV, "EL", x + 110, y + 34, 14, 24, -1, ink, 0, 1.5: ASh OV, "ER", x + 154, y + 34, 14, 24, -1, ink, 0, 1.5
            ASh RR, "CP", x + 118, y + 26, 42, 42, gld, ink, 0.25, 1.5: ASh ST, "ST", x + 129, y + 36, 20, 20, RGB(255, 255, 255), ink, 0, 1
            ASh RC, "SM", x + 134, y + 68, 10, 14, gld, ink: ASh RC, "BS", x + 120, y + 82, 38, 12, acc, ink, 0, 1.4
        Case "CALCULUS"
            ALn "AY", cx - 44, cy - 36, cx - 44, cy + 36, ink, 1.6: ALn "AX", cx - 54, cy + 28, cx + 56, cy + 28, ink, 1.6
            ALn "C1", cx - 38, cy + 22, cx - 8, cy + 2, acc, 2.4: ALn "C2", cx - 8, cy + 2, cx + 18, cy - 20, acc, 2.4: ALn "C3", cx + 18, cy - 20, cx + 44, cy - 32, acc, 2.4
            ALn "TG", cx - 26, cy + 16, cx + 28, cy - 28, gld, 1.8, True: ASh OV, "PT", cx - 1, cy - 7, 10, 10, gld, ink, 0, 1.2
            Set s = ASh(RC, "LB", cx - 40, cy - 40, 48, 16, -1, -1)
            SetShapeTextStyled s, "f'(x)", 9, True, True, ink, AHA_XL_LEFT, AHA_XL_CENTER
        Case "GEO"
            ALn "AX", cx - 50, cy, cx + 50, cy, ink, 2: ALn "AY", cx, cy - 38, cx, cy + 38, ink, 2
            ASh TR, "TRI", cx - 38, cy - 34, 28, 26, acc, ink, 0, 1.4: ASh OV, "CIR", cx + 12, cy - 34, 26, 26, sky, ink, 0, 1.4
            ASh RC, "SQR", cx - 38, cy + 10, 26, 24, gld, ink, 0, 1.4: ASh RR, "PRO", cx + 10, cy + 12, 34, 22, gld, ink, 0.45, 1.4
        Case Else
            ALn "AY", cx, cy - 38, cx, cy + 38, gry, 1.4: ALn "AX", cx - 56, cy + 10, cx + 56, cy + 10, gry, 1.4
            ALn "L1", cx - 42, cy - 26, cx - 12, cy + 8, acc, 2.5: ALn "L2", cx - 12, cy + 8, cx + 12, cy + 8, acc, 2.5: ALn "L3", cx + 12, cy + 8, cx + 42, cy - 26, acc, 2.5
            ASh OV, "P1", cx - 4, cy + 4, 8, 8, gld, ink, 0, 1.1
            Set s = ASh(RC, "LB", cx + 14, cy - 38, 42, 16, -1, -1)
            SetShapeTextStyled s, "f(x)", 9, True, True, acc, AHA_XL_LEFT, AHA_XL_CENTER
    End Select
    Set mAW = Nothing
End Sub`;
}

function buildExpectedPrefixesCsv(moduleCodes: string[]): string {
  const siteCfg = loadSiteConfig();
  const liveModules = getLiveAllModules(siteCfg.catalogGroups);
  const gMap = siteCfg.groupPrefixes || {};
  const mSegMap = siteCfg.moduleSegmentPrefixes || {};
  const sMap = siteCfg.subTopicPrefixes || {};
  const mPrefMap = siteCfg.modulePrefixes || {};

  const out = new Set<string>();
  moduleCodes.forEach((rawCode) => {
    const code = String(rawCode || '').trim().toUpperCase();
    if (!code) return;
    out.add(code);
    const explicitPref = String(mPrefMap[code] || '').trim().toUpperCase();
    if (explicitPref) out.add(explicitPref);

    const modObj = liveModules.find((m) => m.code.toUpperCase() === code);
    if (modObj) {
      const gNode = (siteCfg.catalogGroups || []).find(
        (g) => (g.title || g.shortTitle) === modObj.groupName || g.code === modObj.groupCode
      );
      const gSeg = cleanAhaDigitSegment((gNode ? gMap[gNode.id] : undefined) || modObj.groupCode || '1', '1');
      const mMatch = String(modObj.code || '').match(/^AHA\d\d([A-Z0-9])$/i);
      const mSeg = cleanAhaDigitSegment(mSegMap[modObj.code] || (mMatch ? mMatch[1] : '1'), '1');
      const contentsCount = Math.max(1, (modObj.contents || []).length);
      for (let si = 0; si < contentsCount; si += 1) {
        const sKey = buildSubTopicPrefixKey(modObj.code, si);
        const sSeg = cleanAhaDigitSegment(sMap[sKey] || String(si + 1), String(si + 1));
        out.add(composeAhaLicensePrefix(gSeg, mSeg, sSeg).toUpperCase());
      }
      Object.entries(sMap).forEach(([k, val]) => {
        if (k.toUpperCase().startsWith(`${code}__`) && val) {
          out.add(composeAhaLicensePrefix(gSeg, mSeg, cleanAhaDigitSegment(val, '1')).toUpperCase());
        }
      });
    }
  });
  return Array.from(out).filter(Boolean).join(',');
}

function buildSecurityProtectionVbaBlock(): string {
  return `Public Const AHA_OFFLINE_GRACE_DAYS As Long = 1

Public Function ValidateLicensePrefixMatch(ByVal licKey As String, ByRef errMsg As String) As Boolean
    On Error GoTo ErrPref
    Dim k As String, dashPos As Long, prefixPart As String
    Dim expectedArr() As String, i As Long, tok As String

    k = UCase$(Trim$(licKey))
    If k = "" Then
        errMsg = "Kode Lisensi belum diisi."
        Exit Function
    End If

    dashPos = InStr(k, "-")
    If dashPos <= 1 Then
        errMsg = "Format Kode Lisensi tidak valid. Gunakan format PREFIX-XXXX-XXXX yang sesuai dengan file modul ini."
        Exit Function
    End If

    prefixPart = Trim$(Left$(k, dashPos - 1))
    If prefixPart = "" Then
        errMsg = "Prefix Kode Lisensi tidak ditemukan."
        Exit Function
    End If

    expectedArr = Split(UCase$(AHA_EXPECTED_PREFIXES), ",")
    For i = LBound(expectedArr) To UBound(expectedArr)
        tok = Trim$(expectedArr(i))
        If tok <> "" Then
            If prefixPart = tok Then
                ValidateLicensePrefixMatch = True
                Exit Function
            End If
        End If
    Next i

    errMsg = "Prefix lisensi (" & prefixPart & ") tidak cocok dengan file modul Excel ini (" & AHA_MODULE_CODE & " - " & AHA_MOD_TITLE & ")." & vbCrLf & _
             "Silakan gunakan Kode Lisensi resmi yang sesuai dengan modul yang diunduh."
    Exit Function
ErrPref:
    errMsg = "Gagal memvalidasi prefix lisensi."
End Function

Public Function ComputeTamperSignature(ByVal licKey As String, ByVal devId As String, ByVal expDate As String) As String
    Dim raw As String, i As Long, ch As Long, h1 As Long, h2 As Long
    raw = UCase$(Trim$(licKey)) & "|" & UCase$(Trim$(devId)) & "|" & Trim$(expDate) & "|" & AHA_PROTECT_PASSWORD & "|" & AHA_MODULE_CODE
    h1 = 5381
    h2 = 21661
    For i = 1 To Len(raw)
        ch = Asc(Mid$(raw, i, 1))
        h1 = ((h1 * 33) + ch) Mod 214748364
        h2 = ((h2 * 131) Xor (ch + i * 17)) Mod 214748364
    Next i
    ComputeTamperSignature = "AHA7-" & Hex$(Abs(h1)) & "-" & Hex$(Abs(h2))
End Function

Private Function ParseIsoDateSafe(ByVal s As String, ByRef outDt As Date) As Boolean
    On Error GoTo ErrParse
    Dim clean As String, dPart As String, tPart As String
    Dim dp() As String, tp() As String, yr As Long, mo As Long, dy As Long
    Dim hh As Long, mm As Long, ss As Long
    clean = Trim$(s)
    If clean = "" Then Exit Function
    dPart = Left$(clean, 10)
    dp = Split(dPart, "-")
    If UBound(dp) <> 2 Then Exit Function
    yr = CLng(dp(0)): mo = CLng(dp(1)): dy = CLng(dp(2))
    outDt = DateSerial(yr, mo, dy)
    If Len(clean) >= 19 Then
        tPart = Mid$(clean, 12, 8)
        tp = Split(tPart, ":")
        If UBound(tp) = 2 Then
            hh = CLng(tp(0)): mm = CLng(tp(1)): ss = CLng(tp(2))
            outDt = outDt + TimeSerial(hh, mm, ss)
        End If
    End If
    ParseIsoDateSafe = True
    Exit Function
ErrParse:
    ParseIsoDateSafe = False
End Function

Public Function CheckCachedOfflineSession(ByRef reasonText As String) As Boolean
    On Error GoTo ErrFail
    Dim wsCtrl As Worksheet, k As String, expS As String, devSaved As String
    Dim st As String, chkS As String, sigSaved As String, sigExpected As String
    Dim curDev As String, dtChk As Date, dtExp As Date

    Set wsCtrl = GetControlSheet()
    If wsCtrl Is Nothing Then
        reasonText = "Sheet kontrol tidak ditemukan. Diperlukan verifikasi online."
        Exit Function
    End If
    k = UCase$(Trim$(CStr(wsCtrl.Range("B5").Value)))
    expS = Trim$(CStr(wsCtrl.Range("B7").Value))
    devSaved = Trim$(CStr(wsCtrl.Range("B8").Value))
    st = UCase$(Trim$(CStr(wsCtrl.Range("B9").Value)))
    chkS = Trim$(CStr(wsCtrl.Range("B10").Value))
    sigSaved = Trim$(CStr(wsCtrl.Range("B14").Value))

    If k = "" Or (st <> "VALID" And st <> "OFFLINE_GRACE") Then
        reasonText = "Lisensi belum pernah terverifikasi atau telah dicabut."
        Exit Function
    End If

    If Not ValidateLicensePrefixMatch(k, reasonText) Then
        Exit Function
    End If

    curDev = GetDeviceId()
    If devSaved = "" Or UCase$(devSaved) <> UCase$(curDev) Then
        reasonText = "Perangkat berbeda dari perangkat terdaftar. Verifikasi online diperlukan."
        Exit Function
    End If

    sigExpected = ComputeTamperSignature(k, curDev, expS)
    If sigSaved = "" Or sigSaved <> sigExpected Then
        reasonText = "Integritas token lisensi lokal berubah. Wajib verifikasi online."
        Exit Function
    End If

    If Not ParseIsoDateSafe(chkS, dtChk) Then
        reasonText = "Waktu verifikasi terakhir tidak valid. Wajib verifikasi online."
        Exit Function
    End If

    If Now < (dtChk - 0.5) Then
        reasonText = "Jam sistem terdeteksi mundur. Sinkronkan waktu & verifikasi online."
        Exit Function
    End If

    If Format$(dtChk, "yyyy-mm-dd") <> Format$(Date, "yyyy-mm-dd") Then
        reasonText = "Validasi lisensi hanya berlaku 1 hari kalender (" & Format$(dtChk, "yyyy-mm-dd") & "). Saat membuka di hari berikutnya wajib terhubung internet untuk memvalidasi ulang kode lisensi."
        Exit Function
    End If

    If expS <> "" And LCase$(expS) <> "selamanya" Then
        If ParseIsoDateSafe(expS, dtExp) Then
            If Now > (dtExp + 1#) Then
                reasonText = "Masa aktif lisensi (" & expS & ") telah berakhir."
                Exit Function
            End If
        End If
    End If

    CheckCachedOfflineSession = True
    Exit Function
ErrFail:
    reasonText = "Gagal membaca cache lisensi lokal. Diperlukan verifikasi online."
End Function

Public Sub TerapkanProteksiRumusSheet(ByVal ws As Worksheet)
    On Error Resume Next
    Dim fCells As Range, hdrRng As Range
    If ws Is Nothing Then Exit Sub
    ws.Unprotect Password:=AHA_PROTECT_PASSWORD
    Set hdrRng = ws.Rows("1:21")
    If Not hdrRng Is Nothing Then
        hdrRng.Locked = True
    End If
    Err.Clear
    Set fCells = ws.UsedRange.SpecialCells(-4123)
    If Err.Number = 0 And Not fCells Is Nothing Then
        fCells.Locked = True
        fCells.FormulaHidden = True
    End If
    Err.Clear
    ws.Protect Password:=AHA_PROTECT_PASSWORD, DrawingObjects:=True, Contents:=True, Scenarios:=True, UserInterfaceOnly:=True, AllowFormattingCells:=False
    ws.EnableSelection = AHA_XL_NO_RESTRICTIONS
End Sub

Private Function HasAnyFormula(ByVal rng As Range) As Boolean
    On Error Resume Next
    Dim v As Variant
    If rng Is Nothing Then Exit Function
    v = rng.HasFormula
    If IsNull(v) Then
        HasAnyFormula = True
    ElseIf VarType(v) = vbBoolean Then
        HasAnyFormula = CBool(v)
    End If
End Function

Public Sub HandleWorkbookBeforeSave(ByVal SaveAsUI As Boolean, ByRef Cancel As Boolean)
    On Error Resume Next
    If AHA_DIRECT_ADMIN_MODE Or gAdminEditMode Then Exit Sub
    If gSessionAccessMode = "" And SaveAsUI Then
        Cancel = True
        MsgBox "Workbook masih terkunci. Aktifkan kode lisensi terlebih dahulu sebelum menyimpan salinan.", vbExclamation, "AHA MATH LAB"
        Exit Sub
    End If
    If gSessionAccessMode = "LICENSE" Then
        Call TerapkanModePenggunaLisensi
    Else
        Call KunciGerbangWorkbook
    End If
End Sub

Public Sub HandleSheetRightClick(ByVal Sh As Object, ByVal Target As Range, ByRef Cancel As Boolean)
    On Error Resume Next
    If AHA_DIRECT_ADMIN_MODE Or gAdminEditMode Then Exit Sub
    If Sh Is Nothing Then Exit Sub
    If Sh.Name = AHA_GATE_SHEET Or Sh.Name = AHA_DASHBOARD_SHEET Then
        Cancel = True
        Exit Sub
    End If
    If HasAnyFormula(Target) Then
        Cancel = True
    End If
End Sub

Public Sub HandleSheetSelectionGuard(ByVal Sh As Object, ByVal Target As Range)
    On Error Resume Next
    If AHA_DIRECT_ADMIN_MODE Or gAdminEditMode Then Exit Sub
    If Application.CutCopyMode = 0 Then Exit Sub
    If Sh Is Nothing Then Exit Sub
    If Sh.Name = AHA_GATE_SHEET Or Sh.Name = AHA_DASHBOARD_SHEET Then
        Application.CutCopyMode = False
        Exit Sub
    End If
    If HasAnyFormula(Target) Then
        Application.CutCopyMode = False
    End If
End Sub

Public Sub TryAutoVerifyOrGate()
    On Error Resume Next
    Dim wsCtrl As Worksheet, savedKey As String, devSaved As String, curDev As String
    Dim wsDash As Worksheet, wsGate As Worksheet, ws As Worksheet
    Dim spec As String, items() As String, parts() As String, i As Long
    Dim offReason As String

    Call HideUnblockSheetIfPresent
    Call BangunGerbangAkses
    Call KunciGerbangWorkbook

    Set wsCtrl = GetControlSheet()
    savedKey = UCase$(Trim$(CStr(wsCtrl.Range("B5").Value)))
    devSaved = UCase$(Trim$(CStr(wsCtrl.Range("B8").Value)))
    curDev = UCase$(GetDeviceId())

    If savedKey <> "" And (devSaved = "" Or devSaved = curDev) Then
        If VerifikasiLisensiKey(savedKey, False, False) Then
            Exit Sub
        End If
        If gLastVerifyStatus = "NET_ERR" And devSaved = curDev Then
            If CheckCachedOfflineSession(offReason) Then
                ThisWorkbook.Unprotect Password:=AHA_PROTECT_PASSWORD

                Set wsDash = ThisWorkbook.Worksheets(AHA_DASHBOARD_SHEET)
                If Not wsDash Is Nothing Then wsDash.Visible = AHA_XL_VISIBLE

                spec = GetSubTabsSpec()
                items = Split(spec, ";;")
                For i = LBound(items) To UBound(items)
                    parts = Split(items(i), "|")
                    If UBound(parts) >= 0 Then
                        Set ws = ThisWorkbook.Worksheets(Trim$(parts(0)))
                        If Not ws Is Nothing Then ws.Visible = AHA_XL_VISIBLE
                    End If
                Next i

                If Not wsCtrl Is Nothing Then
                    wsCtrl.Unprotect Password:=AHA_PROTECT_PASSWORD
                    wsCtrl.Range("B9").Value = "OFFLINE_GRACE"
                    wsCtrl.Protect Password:=AHA_PROTECT_PASSWORD
                    wsCtrl.Visible = AHA_XL_VERY_HIDDEN
                End If

                gAdminEditMode = False
                gSessionAccessMode = "LICENSE"

                Call BangunDashboardInteraktif
                Set wsGate = ThisWorkbook.Worksheets(AHA_GATE_SHEET)
                If Not wsGate Is Nothing Then wsGate.Visible = AHA_XL_VERY_HIDDEN
                Call TerapkanModePenggunaLisensi
                Exit Sub
            ElseIf offReason <> "" Then
                gLastVerifyErr = offReason
            End If
        ElseIf gLastVerifyErr <> "" And devSaved = curDev Then
            ' Status error akan ditampilkan langsung secara inline pada panel Lisensi di sheet Gerbang_Akses
        End If
    End If

    Call GerbangAksesWorkbook
End Sub`;
}

export function buildCatalogSheetVbaGateModule(): string {
  return compactVbaLines(`Option Explicit

Private mAW As Worksheet, mAM As String, mAT As String, mAP As String

${buildSecurityProtectionVbaBlock()}

${buildHtmlGatePopupVbaBlock()}

${buildSubCardArtworkVbaBlock()}`, 0);
}

/**
 * Hasilkan skrip VBA (.bas) untuk Modul Induk beserta Gerbang Akses (Lisensi / Admin),
 * Dashboard terkelompok berbasis kartu visual, & navigasi ke sheet Sub Judul kosong.
 */
export function buildCatalogSheetVbaScript(
  entry: CatalogSheetEntry,
  gasUrl: string,
  licenseMeta?: LicenseWorkbookMeta,
  contentTabInfos?: {
    label: string;
    tabName: string;
    moduleName?: string;
    groupName?: string;
    categoryName?: string;
  }[],
  overrideSummary?: {
    moduleTitle?: string;
    hierarchyText?: string;
    categoryLabel?: string;
    summaryText?: string;
  },
  isCustomTemplate = false,
  splitGateToCompanionModule = false,
  expectedModuleCodes?: string[]
): string {
  const safeGas = escapeVbaString((gasUrl || '').trim());
  const safeCanonical = escapeVbaString(entry.canonicalName);
  const safeTab = escapeVbaString(entry.excelTabName);
  const safeLab = escapeVbaString(entry.primaryLabId);
  const safeKey = escapeVbaString((licenseMeta?.licenseKey || '').trim().toUpperCase());
  const safeClient = escapeVbaString((licenseMeta?.clientName || '').trim());
  const safeExp = escapeVbaString((licenseMeta?.expiredDate || '').trim());
  const effectiveAdminPwd = (licenseMeta?.adminPassword || '').trim() || DEFAULT_EXCEL_ADMIN_PASSWORD;
  const safeAdminPwd = escapeVbaString(effectiveAdminPwd);
  const isDirectAdmin = Boolean(licenseMeta?.adminDirectMode);
  const safeTitle = escapeVbaString(
    overrideSummary?.moduleTitle ||
      (entry.subTopicLabel ? `${entry.moduleName} - ${entry.subTopicLabel}` : entry.moduleName)
  );
  const safePath = escapeVbaString(
    overrideSummary?.hierarchyText ||
      (entry.subTopicLabel
        ? `${entry.groupName} - ${entry.categoryName} - ${entry.moduleName} - ${entry.subTopicLabel}`
        : `${entry.groupName} - ${entry.categoryName} - ${entry.moduleName}`)
  );
  const safeCategory = escapeVbaString(
    overrideSummary?.categoryLabel || `${entry.groupName} / ${entry.categoryName}`
  );
  const safeGroupTitle = escapeVbaString(entry.groupName || 'GEO LAB');
  const safeSummary = escapeVbaString((overrideSummary?.summaryText || entry.summary || '').slice(0, 140));

  const resolvedTabs =
    contentTabInfos && contentTabInfos.length > 0
      ? contentTabInfos
      : [
          {
            label: entry.subTopicLabel || entry.moduleName,
            tabName: entry.excelTabName,
            moduleName: entry.moduleName,
            groupName: entry.groupName,
            categoryName: entry.categoryName,
          },
        ];
  const safeTabList = escapeVbaString(
    resolvedTabs
      .map(
        (t) =>
          `${t.tabName}|${t.label}|${t.moduleName || entry.moduleName}|${t.groupName || entry.groupName}|${t.categoryName || entry.categoryName}`
      )
      .join(';;')
  );
  const dynamicSubNavMacros = resolvedTabs
    .map(
      (t, idx) => `Public Sub BukaSub${idx + 1}()
    Call BukaSheetSubJudul("${escapeVbaString(t.tabName)}")
End Sub`
    )
    .join('\n\n');

  const rawVba = `'==============================================================================
' AHA MATH LAB (${APP_VERSION}) - ${OFFICIAL_SLOGAN}
' Modul Induk  : ${safeTitle}
' Nama Kanonik : ${safeCanonical}
' Hierarki     : ${safePath}
' Lisensi      : ${safeKey || '(Wajib verifikasi lisensi atau login admin saat dibuka)'}
'==============================================================================
Option Explicit

Public Const AHA_SHEET_CANONICAL As String = "${safeCanonical}"
Public Const AHA_SHEET_TAB_NAME As String = "${safeTab}"
Public Const AHA_MODULE_CODE As String = "${entry.moduleCode}"
Public Const AHA_EXPECTED_PREFIXES As String = "${escapeVbaString(buildExpectedPrefixesCsv(expectedModuleCodes && expectedModuleCodes.length > 0 ? expectedModuleCodes : [entry.moduleCode]))}"
Public Const AHA_LAB_ID As String = "${safeLab}"
Public Const AHA_DEFAULT_GROUP As String = "${safeGroupTitle}"
Public Const AHA_GATE_SHEET As String = "${GATE_TAB_NAME}"
Public Const AHA_DASHBOARD_SHEET As String = "${DASHBOARD_TAB_NAME}"
Public Const AHA_CONTROL_SHEET As String = "${CONTROL_TAB_NAME}"
Public Const AHA_UNBLOCK_SHEET As String = "${UNBLOCK_TAB_NAME}"
Public Const AHA_GAS_URL As String = "${safeGas}"
Public Const AHA_DEFAULT_LICENSE_KEY As String = "${safeKey}"
Public Const AHA_DEFAULT_CLIENT_NAME As String = "${safeClient}"
Public Const AHA_DEFAULT_EXPIRED_DATE As String = "${safeExp}"
Public Const AHA_DEFAULT_SUB_TABS As String = "${safeTabList}"
Public Const AHA_MOD_TITLE As String = "${safeTitle}"
Public Const AHA_MOD_HIERARCHY As String = "${safePath}"
Public Const AHA_MOD_CATEGORY As String = "${safeCategory}"
Public Const AHA_MOD_SUMMARY As String = "${safeSummary}"
Public Const AHA_APP_VERSION As String = "${APP_VERSION}"
Public Const AHA_ADMIN_EMAIL As String = "${escapeVbaString(OFFICIAL_ADMIN_EMAIL)}"
Public Const AHA_SLOGAN As String = "${escapeVbaString(OFFICIAL_SLOGAN)}"
Public Const AHA_PROTECT_PASSWORD As String = "${safeAdminPwd}"
Public Const AHA_DIRECT_ADMIN_MODE As Boolean = ${isDirectAdmin ? 'True' : 'False'}
Public Const AHA_IS_CUSTOM_TEMPLATE As Boolean = ${isCustomTemplate ? 'True' : 'False'}

' Konstanta numerik eksplisit agar bebas error TypeLib (MSO.DLL/EXCEL.EXE) di 32/64-bit dan lintas modul
Public Const AHA_MSO_TRUE As Long = -1
Public Const AHA_MSO_FALSE As Long = 0
Public Const AHA_MSO_RECT As Long = 1
Public Const AHA_MSO_ROUND_RECT As Long = 5
Public Const AHA_MSO_TRIANGLE As Long = 7
Public Const AHA_MSO_OVAL As Long = 9
Public Const AHA_MSO_STAR5 As Long = 92
Public Const AHA_MSO_LINE_DASH As Long = 4
Public Const AHA_MSO_BRING_FRONT As Long = 0
Public Const AHA_MSO_SEND_BACK As Long = 1
Public Const AHA_XL_LEFT As Long = -4131
Public Const AHA_XL_CENTER As Long = -4108
Public Const AHA_XL_RIGHT As Long = -4152
Public Const AHA_XL_TOP As Long = -4160
Public Const AHA_XL_VISIBLE As Long = -1
Public Const AHA_XL_VERY_HIDDEN As Long = 2
Public Const AHA_XL_MOVE As Long = 2
Public Const AHA_XL_NO_RESTRICTIONS As Long = 0
Public Const AHA_XL_UNLOCKED_CELLS As Long = 1

Public gAdminEditMode As Boolean
Public gSessionAccessMode As String
Public gGateInitialTab As String
Public gLastVerifyErr As String
Public gLastVerifyStatus As String
Public gShowAdminPwd As Boolean
Public gGateActivePanel As String
Private gClockNextTime As Double
Private gClockRunning As Boolean
Private gCaretNextTime As Double
Private gCaretRunning As Boolean
Private gCaretOn As Boolean
${splitGateToCompanionModule ? '' : 'Private mAW As Worksheet, mAM As String, mAT As String, mAP As String'}

Public Function GetDeviceId() As String
    On Error Resume Next
    Dim compName As String, userName As String, procInfo As String, rawSeed As String
    Dim h As Long, i As Long
    compName = UCase$(Trim$(Environ$("COMPUTERNAME")))
    userName = UCase$(Trim$(Environ$("USERNAME")))
    procInfo = UCase$(Trim$(Environ$("PROCESSOR_IDENTIFIER")))
    rawSeed = compName & "|" & userName & "|" & Left$(procInfo, 24)
    h = 5381
    For i = 1 To Len(rawSeed)
        h = ((h * 33) Xor Asc(Mid$(rawSeed, i, 1))) And &H7FFFFFFF
    Next i
    If compName = "" Then compName = "DEVICE"
    GetDeviceId = "WIN-" & Hex$(h) & "-" & compName
End Function

Public Function GetControlSheet() As Worksheet
    Dim ws As Worksheet
    On Error Resume Next
    Set ws = ThisWorkbook.Worksheets(AHA_CONTROL_SHEET)
    Err.Clear
    If ws Is Nothing Then
        ThisWorkbook.Unprotect Password:=AHA_PROTECT_PASSWORD
        Set ws = ThisWorkbook.Worksheets.Add(After:=ThisWorkbook.Worksheets(ThisWorkbook.Worksheets.Count))
        ws.Name = AHA_CONTROL_SHEET
        ws.Range("A1:B1").Value = Array("Parameter", "Nilai")
        ws.Range("A2").Value = "CANONICAL_NAME": ws.Range("B2").Value = AHA_SHEET_CANONICAL
        ws.Range("A3").Value = "MODULE_CODE": ws.Range("B3").Value = AHA_MODULE_CODE
        ws.Range("A4").Value = "LAB_ID": ws.Range("B4").Value = AHA_LAB_ID
        ws.Range("A5").Value = "LICENSE_KEY": ws.Range("B5").Value = AHA_DEFAULT_LICENSE_KEY
        ws.Range("A6").Value = "CLIENT_NAME": ws.Range("B6").Value = AHA_DEFAULT_CLIENT_NAME
        ws.Range("A7").Value = "EXPIRED_DATE": ws.Range("B7").Value = AHA_DEFAULT_EXPIRED_DATE
        ws.Range("A8").Value = "DEVICE_ID": ws.Range("B8").Value = ""
        ws.Range("A9").Value = "LAST_STATUS": ws.Range("B9").Value = "UNVERIFIED"
        ws.Range("A10").Value = "LAST_CHECK": ws.Range("B10").Value = ""
        ws.Range("A11").Value = "GAS_URL": ws.Range("B11").Value = AHA_GAS_URL
        ws.Range("A12").Value = "SUB_TABS": ws.Range("B12").Value = AHA_DEFAULT_SUB_TABS
        ws.Range("A13").Value = "OFFLINE_GRACE_DAYS": ws.Range("B13").Value = "1"
        ws.Range("A14").Value = "ANTI_TAMPER_HASH": ws.Range("B14").Value = ""
        ws.Protect Password:=AHA_PROTECT_PASSWORD
        ws.Visible = AHA_XL_VERY_HIDDEN
    End If
    Set GetControlSheet = ws
End Function

Private Function GetOrCreateGateSheet() As Worksheet
    Dim ws As Worksheet
    On Error Resume Next
    Set ws = ThisWorkbook.Worksheets(AHA_GATE_SHEET)
    Err.Clear
    If ws Is Nothing Then
        ThisWorkbook.Unprotect Password:=AHA_PROTECT_PASSWORD
        Set ws = ThisWorkbook.Worksheets.Add(Before:=ThisWorkbook.Worksheets(1))
        ws.Name = AHA_GATE_SHEET
    End If
    Set GetOrCreateGateSheet = ws
End Function

Public Sub HideUnblockSheetIfPresent()
    On Error Resume Next
    Dim wsUnb As Worksheet
    Set wsUnb = ThisWorkbook.Worksheets(AHA_UNBLOCK_SHEET)
    If Not wsUnb Is Nothing Then
        If wsUnb.Visible <> AHA_XL_VERY_HIDDEN Then
            ThisWorkbook.Unprotect Password:=AHA_PROTECT_PASSWORD
            wsUnb.Visible = AHA_XL_VERY_HIDDEN
        End If
    End If
End Sub

Private Function GetAdminPwdBox(ByVal wsGate As Worksheet) As Object
    On Error Resume Next
    Dim o As Object
    If wsGate Is Nothing Then Exit Function
    Set o = wsGate.OLEObjects("TXT_PNL_ADM_PWD")
    If Not o Is Nothing Then Set GetAdminPwdBox = o
End Function

Private Function EnsureAdminPwdBox(ByVal wsGate As Worksheet) As Object
    On Error Resume Next
    Dim o As Object, rInp As Range
    If wsGate Is Nothing Then Exit Function
    Set o = GetAdminPwdBox(wsGate)
    Set rInp = wsGate.Range("B20:E20")
    If o Is Nothing Then
        Err.Clear
        Set o = wsGate.OLEObjects.Add(ClassType:="Forms.TextBox.1", Link:=False, DisplayAsIcon:=False, _
            Left:=rInp.Left + 2, Top:=rInp.Top + 2, Width:=rInp.Width - 4, Height:=rInp.Height - 4)
        If Err.Number <> 0 Or o Is Nothing Then
            Err.Clear
            Set EnsureAdminPwdBox = Nothing
            Exit Function
        End If
        o.Name = "TXT_PNL_ADM_PWD"
    End If
    o.Left = rInp.Left + 2
    o.Top = rInp.Top + 2
    o.Width = rInp.Width - 4
    o.Height = rInp.Height - 4
    o.Locked = False
    o.Placement = 1
    o.PrintObject = False
    With o.Object
        .BackColor = &HFFFFFF
        .ForeColor = RGB(15, 23, 42)
        .Font.Name = "Consolas"
        .Font.Size = 12
        .Font.Bold = True
        .BorderStyle = 1
        .BorderColor = RGB(217, 119, 6)
        .SpecialEffect = 0
        .MultiLine = False
        .EnterKeyBehavior = False
        .MaxLength = 128
        .Enabled = True
        .Locked = False
        .TextAlign = 2
        .PasswordChar = IIf(gShowAdminPwd, "", "*")
    End With
    Set EnsureAdminPwdBox = o
End Function

Public Function GetSubTabsSpec() As String
    On Error Resume Next
    Dim wsCtrl As Worksheet, v As String, r As Long, lastR As Long
    Set wsCtrl = GetControlSheet()
    v = ""
    If Not wsCtrl Is Nothing Then
        If UCase$(Trim$(CStr(wsCtrl.Range("A12").Value))) = "SUB_TABS" Then
            v = Trim$(CStr(wsCtrl.Range("B12").Value))
        Else
            lastR = wsCtrl.Cells(wsCtrl.Rows.Count, 1).End(-4162).Row
            If lastR > 40 Then lastR = 40
            For r = 2 To lastR
                If UCase$(Trim$(CStr(wsCtrl.Cells(r, 1).Value))) = "SUB_TABS" Then
                    v = Trim$(CStr(wsCtrl.Cells(r, 2).Value))
                    Exit For
                End If
            Next r
        End If
    End If
    If v = "" Or InStr(1, v, "|") = 0 Then v = AHA_DEFAULT_SUB_TABS
    GetSubTabsSpec = v
End Function

Private Function JsonGetField(ByVal jsonText As String, ByVal fieldName As String) As String
    Dim pat As String, p As Long, s As Long, e As Long
    pat = """" & fieldName & """:"""
    p = InStr(1, jsonText, pat, vbTextCompare)
    If p > 0 Then
        s = p + Len(pat)
        e = InStr(s, jsonText, """")
        If e > s Then JsonGetField = Mid$(jsonText, s, e - s)
    End If
End Function

Private Sub ClearManagedShapes(ByVal ws As Worksheet)
    On Error Resume Next
    Dim i As Long, shpName As String
    For i = ws.Shapes.Count To 1 Step -1
        shpName = ws.Shapes(i).Name
        If Left$(shpName, 4) = "BAR_" Or Left$(shpName, 5) = "SIDE_" Or Left$(shpName, 3) = "BP_" Or _
           Left$(shpName, 4) = "ACC_" Or Left$(shpName, 4) = "ICO_" Or Left$(shpName, 5) = "CARD_" Or _
           Left$(shpName, 4) = "HDR_" Or Left$(shpName, 4) = "TXT_" Or Left$(shpName, 4) = "BTN_" Or _
           Left$(shpName, 4) = "SUB_" Or Left$(shpName, 4) = "MOD_" Or Left$(shpName, 6) = "BADGE_" Or _
           Left$(shpName, 4) = "PNL_" Then
            ws.Shapes(i).Delete
        End If
    Next i
    Dim olePwd As Object
    Set olePwd = ws.OLEObjects("TXT_PNL_ADM_PWD")
    If Not olePwd Is Nothing Then olePwd.Delete
End Sub

Public Sub SetShapeTextStyled(ByVal shp As Shape, ByVal txt As String, ByVal fontSize As Double, ByVal isBold As Boolean, ByVal isItalic As Boolean, ByVal fontRgb As Long, ByVal alignH As Long, ByVal alignV As Long)
    On Error Resume Next
    shp.TextFrame2.WordWrap = AHA_MSO_TRUE
    shp.TextFrame2.MarginLeft = 6
    shp.TextFrame2.MarginRight = 6
    shp.TextFrame2.MarginTop = 4
    shp.TextFrame2.MarginBottom = 4
    shp.TextFrame2.TextRange.Text = txt
    shp.TextFrame2.TextRange.Font.Name = "Segoe UI"
    shp.TextFrame2.TextRange.Font.Size = fontSize
    shp.TextFrame2.TextRange.Font.Bold = IIf(isBold, AHA_MSO_TRUE, AHA_MSO_FALSE)
    shp.TextFrame2.TextRange.Font.Italic = IIf(isItalic, AHA_MSO_TRUE, AHA_MSO_FALSE)
    shp.TextFrame2.TextRange.Font.Fill.ForeColor.RGB = fontRgb
    shp.TextFrame2.VerticalAnchor = IIf(alignV = AHA_XL_TOP, 1, 3)
    shp.TextFrame.HorizontalAlignment = alignH
    If Err.Number <> 0 Then
        Err.Clear
        shp.TextFrame.Characters.Text = Left$(txt, 250)
        shp.TextFrame.Characters.Font.Name = "Segoe UI"
        shp.TextFrame.Characters.Font.Size = fontSize
        shp.TextFrame.Characters.Font.Bold = isBold
        shp.TextFrame.Characters.Font.Italic = isItalic
        shp.TextFrame.Characters.Font.Color = fontRgb
        shp.TextFrame.HorizontalAlignment = alignH
        shp.TextFrame.VerticalAlignment = alignV
    End If
End Sub

Public Function AddVisualShape(ByVal ws As Worksheet, ByVal shpType As Long, ByVal shpName As String, ByVal leftPos As Double, ByVal topPos As Double, ByVal widthVal As Double, ByVal heightVal As Double, ByVal hasFill As Boolean, ByVal fillRgb As Long, ByVal hasLine As Boolean, ByVal lineRgb As Long, ByVal lineWeight As Double, ByVal cornerAdj As Double, ByVal macroName As String) As Shape
    On Error Resume Next
    Dim shp As Shape
    ws.Shapes(shpName).Delete
    Set shp = ws.Shapes.AddShape(shpType, leftPos, topPos, widthVal, heightVal)
    If Not shp Is Nothing Then
        shp.Name = shpName
        shp.Placement = AHA_XL_MOVE
        If shpType = AHA_MSO_ROUND_RECT And cornerAdj >= 0 Then shp.Adjustments(1) = cornerAdj
        If hasFill Then
            shp.Fill.Visible = AHA_MSO_TRUE
            shp.Fill.Solid
            shp.Fill.ForeColor.RGB = fillRgb
        Else
            shp.Fill.Visible = AHA_MSO_FALSE
        End If
        If hasLine Then
            shp.Line.Visible = AHA_MSO_TRUE
            shp.Line.ForeColor.RGB = lineRgb
            shp.Line.Weight = IIf(lineWeight > 0, lineWeight, 1)
        Else
            shp.Line.Visible = AHA_MSO_FALSE
        End If
        If macroName <> "" Then shp.OnAction = macroName
    End If
    Set AddVisualShape = shp
End Function

Public Sub AddLineSeg(ByVal ws As Worksheet, ByVal shpName As String, ByVal x1 As Double, ByVal y1 As Double, ByVal x2 As Double, ByVal y2 As Double, ByVal lineRgb As Long, ByVal weightVal As Double, ByVal macroName As String, Optional ByVal isDashed As Boolean = False)
    On Error Resume Next
    Dim shp As Shape
    ws.Shapes(shpName).Delete
    Set shp = ws.Shapes.AddLine(x1, y1, x2, y2)
    If Not shp Is Nothing Then
        shp.Name = shpName
        shp.Placement = AHA_XL_MOVE
        shp.Line.ForeColor.RGB = lineRgb
        shp.Line.Weight = weightVal
        If isDashed Then shp.Line.DashStyle = AHA_MSO_LINE_DASH
        If macroName <> "" Then shp.OnAction = macroName
    End If
End Sub

Private Function AddVisualPanel(ByVal ws As Worksheet, ByVal shpName As String, ByVal leftPos As Double, ByVal topPos As Double, ByVal widthVal As Double, ByVal heightVal As Double, ByVal hasFill As Boolean, ByVal fillRgb As Long, ByVal hasLine As Boolean, ByVal lineRgb As Long, ByVal cornerAdj As Double) As Shape
    Set AddVisualPanel = AddVisualShape(ws, AHA_MSO_ROUND_RECT, shpName, leftPos, topPos, widthVal, heightVal, hasFill, fillRgb, hasLine, lineRgb, 1, cornerAdj, "")
End Function

Private Sub AddDashboardActionButton(ByVal ws As Worksheet, ByVal btnName As String, ByVal leftPos As Double, ByVal topPos As Double, ByVal widthVal As Double, ByVal heightVal As Double, ByVal caption As String, ByVal macroName As String, ByVal altTab As String, ByVal fillRgb As Long)
    On Error Resume Next
    Dim shp As Shape
    Dim safeWidth As Double
    safeWidth = widthVal
    If safeWidth < 50 Then safeWidth = 140
    ws.Shapes(btnName).Delete
    Set shp = ws.Shapes.AddShape(AHA_MSO_ROUND_RECT, leftPos, topPos, safeWidth, heightVal)
    If Not shp Is Nothing Then
        shp.Name = btnName
        shp.AlternativeText = altTab
        shp.Placement = AHA_XL_MOVE
        shp.Adjustments(1) = 0.2
        shp.Fill.Visible = AHA_MSO_TRUE
        shp.Fill.Solid
        shp.Fill.ForeColor.RGB = fillRgb
        shp.Line.Visible = AHA_MSO_FALSE
        Call SetShapeTextStyled(shp, caption, 9, True, False, RGB(255, 255, 255), AHA_XL_CENTER, AHA_XL_CENTER)
        shp.OnAction = macroName
    End If
End Sub

Private Function GetThemeColor(ByVal themeIdx As Long, ByVal slot As Long) As Long
    Dim k As Long, rows() As String
    If themeIdx = 0 Then k = 0 Else k = ((themeIdx - 1) Mod 8) + 1
    rows = Split("3B4E06,81B910,577804,F5FDEC,99D334,699605,B7E76E,4C640C|66300C,F6823B,D84E1D,FFF6EF,FAA560,EB6325,FDC593,804418|6C1A3E,F65C8B,D9286D,FFF3F5,FA8BA7,ED3A7C,FDB5C4,862A52|0F3578,0B9EF5,0953B4,EBFBFF,24BFFB,0677D9,47E0FD,1A4892|595E11,A6B814,6E760F,FAFDF0,D4EA5E,88940D,E4F699,70761C|371388,5E3FF4,3C12BE,F2F1FF,8571FB,481DE1,AFA4FD,48229E|812E31,F16663,CA3843,FFF2EE,F88C81,E5464F,FCB4A5,983E40|6E4A0C,E9A50E,A16903,FFF9F0,F8BD38,C78402,FCD37D,8A5E14|145336,16CC84,0F7C4D,E7FEF7,35E6A3,0DA365,64F2BE,1E6A48", "|")
    GetThemeColor = CLng("&H" & Split(rows(k), ",")(slot))
End Function

Private Sub GetSessionDisplayInfo(ByRef clientVal As String, ByRef licKeyVal As String, ByRef expVal As String, ByRef statusVal As String, ByRef modeLabel As String, ByRef devVal As String)
    On Error Resume Next
    Dim wsCtrl As Worksheet
    Set wsCtrl = GetControlSheet()
    clientVal = Trim$(CStr(wsCtrl.Range("B6").Value))
    licKeyVal = Trim$(CStr(wsCtrl.Range("B5").Value))
    expVal = Trim$(CStr(wsCtrl.Range("B7").Value))
    devVal = Trim$(CStr(wsCtrl.Range("B8").Value))
    statusVal = Trim$(CStr(wsCtrl.Range("B9").Value))

    If devVal = "" Then devVal = GetDeviceId()

    If gAdminEditMode Or gSessionAccessMode = "ADMIN" Then
        clientVal = "Admin AHA MathLab"
        licKeyVal = "(Mode Admin)"
        expVal = "Akses Penuh (Admin)"
        statusVal = "BEBAS UBAH EXCEL"
        modeLabel = "MODE ADMIN (AKSES PENUH)"
    ElseIf gSessionAccessMode = "LICENSE" Then
        If clientVal = "" Or InStr(1, clientVal, "Administrator AHA", vbTextCompare) > 0 Then
            If AHA_DEFAULT_CLIENT_NAME <> "" Then
                clientVal = AHA_DEFAULT_CLIENT_NAME
            Else
                clientVal = "Pengguna Lisensi"
            End If
        End If
        If licKeyVal = "" Then licKeyVal = "(Lisensi Aktif)"
        If expVal = "" Then expVal = IIf(AHA_DEFAULT_EXPIRED_DATE <> "", AHA_DEFAULT_EXPIRED_DATE, "Selamanya")
        statusVal = "AKTIF (TERVERIFIKASI)"
        modeLabel = "PENGGUNA LISENSI"
    Else
        If clientVal = "" Then clientVal = IIf(AHA_DEFAULT_CLIENT_NAME <> "", AHA_DEFAULT_CLIENT_NAME, "Belum Login")
        If licKeyVal = "" Then licKeyVal = "-"
        If expVal = "" Then expVal = IIf(AHA_DEFAULT_EXPIRED_DATE <> "", AHA_DEFAULT_EXPIRED_DATE, "-")
        statusVal = "MENUNGGU AKTIVASI"
        modeLabel = "TERKUNCI (AKTIVASI)"
    End If
End Sub

Private Sub EnsureLogoOnSheet(ByVal ws As Worksheet, ByVal leftPos As Double, ByVal topPos As Double, ByVal widthVal As Double, ByVal heightVal As Double)
    On Error Resume Next
    Dim logoShp As Shape, wsGate As Worksheet, shp As Shape
    Set logoShp = ws.Shapes("AHA_MATH_LAB_Logo")
    If logoShp Is Nothing Then
        Set wsGate = ThisWorkbook.Worksheets(AHA_GATE_SHEET)
        If Not wsGate Is Nothing And wsGate.Name <> ws.Name Then
            Err.Clear
            wsGate.Shapes("AHA_MATH_LAB_Logo").Copy
            If Err.Number = 0 Then
                ws.Paste
                Set logoShp = ws.Shapes(ws.Shapes.Count)
                logoShp.Name = "AHA_MATH_LAB_Logo"
            End If
        End If
    End If
    If Not logoShp Is Nothing Then
        logoShp.LockAspectRatio = AHA_MSO_TRUE
        logoShp.Left = leftPos
        logoShp.Top = topPos
        logoShp.Width = widthVal
        logoShp.Height = heightVal
        logoShp.Placement = AHA_XL_MOVE
        logoShp.ZOrder AHA_MSO_BRING_FRONT
    Else
        Call AddVisualShape(ws, AHA_MSO_OVAL, "BADGE_LOGO_CIR", leftPos + (widthVal - 30) / 2, topPos + 2, 30, 30, True, RGB(240, 253, 244), True, RGB(22, 163, 74), 2, 0, "")
        Set shp = AddVisualPanel(ws, "TXT_LOGO_MARK", leftPos + (widthVal - 30) / 2, topPos + 2, 30, 30, False, 0, False, 0, 0)
        Call SetShapeTextStyled(shp, "+x", 10, True, False, RGB(22, 163, 74), AHA_XL_CENTER, AHA_XL_CENTER)
        Set shp = AddVisualPanel(ws, "TXT_LOGO_CAP", leftPos - 6, topPos + 34, widthVal + 12, 18, False, 0, False, 0, 0)
        Call SetShapeTextStyled(shp, "AHA MathLab", 6.5, True, False, RGB(15, 23, 42), AHA_XL_CENTER, AHA_XL_CENTER)
    End If
End Sub

Private Sub SetGateShapeVisible(ByVal ws As Worksheet, ByVal shpName As String, ByVal isVis As Boolean)
    On Error Resume Next
    Dim shp As Shape
    Set shp = ws.Shapes(shpName)
    If Not shp Is Nothing Then
        shp.Visible = IIf(isVis, AHA_MSO_TRUE, AHA_MSO_FALSE)
    End If
End Sub

Private Sub CalibrateGateColumns(ByVal wsGate As Worksheet)
    On Error Resume Next
    Dim k As Long, curW As Double, targetColW As Double
    ' Kalibrasi Kolom A agar tepi kiri Kolom B tepat di X = 24 pt (selaras Hero Banner)
    wsGate.Columns("A").ColumnWidth = 4
    For k = 1 To 3
        If wsGate.Columns("B").Left > 0 Then
            targetColW = wsGate.Columns("A").ColumnWidth * (24# / wsGate.Columns("B").Left)
            If targetColW < 2 Then targetColW = 2
            If targetColW > 10 Then targetColW = 10
            wsGate.Columns("A").ColumnWidth = targetColW
        End If
    Next k
    ' Kalibrasi Kolom B:J agar total lebar tepat 912 pt (selaras kanan kiri Hero Banner: 24..936 pt)
    wsGate.Columns("B:J").ColumnWidth = 17.5
    For k = 1 To 3
        curW = wsGate.Range("B1:J1").Width
        If curW > 0 Then
            targetColW = wsGate.Columns("B").ColumnWidth * (912# / curW)
            If targetColW < 10 Then targetColW = 10
            If targetColW > 30 Then targetColW = 30
            wsGate.Columns("B:J").ColumnWidth = targetColW
        End If
    Next k
End Sub

Private Sub LayoutGatePanelButtons(ByVal wsGate As Worksheet, ByVal panelMode As String)
    On Error Resume Next
    Dim areaRight As Double, btnTop As Double, btnLeft As Double, btnH As Double
    Dim availW As Double, gap As Double
    Dim wAct As Double, wClr As Double, wCls As Double
    Dim wOk As Double, wEye As Double
    Dim shpCaret As Shape, rInp As Range

    areaRight = wsGate.Range("B1:J1").Left + wsGate.Range("B1:J1").Width - 8
    If panelMode = "LICENSE" Then
        Set rInp = wsGate.Range("B15:E15")
        btnTop = wsGate.Range("F15").Top + 1
        btnH = wsGate.Range("F15").Height - 2
        If btnH < 24 Then btnH = 28
        btnLeft = wsGate.Range("F15").Left + 8
        availW = areaRight - btnLeft
        gap = 8
        wClr = 88
        wCls = 104
        wAct = availW - wClr - wCls - (gap * 2)
        If wAct < 150 Then wAct = 150
        wsGate.Shapes("BTN_PNL_LIC_ACT").Left = btnLeft: wsGate.Shapes("BTN_PNL_LIC_ACT").Top = btnTop: wsGate.Shapes("BTN_PNL_LIC_ACT").Width = wAct: wsGate.Shapes("BTN_PNL_LIC_ACT").Height = btnH
        wsGate.Shapes("BTN_PNL_LIC_CLR").Left = btnLeft + wAct + gap: wsGate.Shapes("BTN_PNL_LIC_CLR").Top = btnTop: wsGate.Shapes("BTN_PNL_LIC_CLR").Width = wClr: wsGate.Shapes("BTN_PNL_LIC_CLR").Height = btnH
        wsGate.Shapes("BTN_PNL_LIC_CLS").Left = btnLeft + wAct + gap + wClr + gap: wsGate.Shapes("BTN_PNL_LIC_CLS").Top = btnTop: wsGate.Shapes("BTN_PNL_LIC_CLS").Width = wCls: wsGate.Shapes("BTN_PNL_LIC_CLS").Height = btnH
        Set shpCaret = wsGate.Shapes("TXT_PNL_LIC_CARET")
        If Not shpCaret Is Nothing Then
            shpCaret.Left = rInp.Left + 8
            shpCaret.Top = rInp.Top + 3
            shpCaret.Width = 10
            shpCaret.Height = rInp.Height - 6
        End If
    ElseIf panelMode = "ADMIN" Then
        Set rInp = wsGate.Range("B20:E20")
        btnTop = wsGate.Range("F20").Top + 1
        btnH = wsGate.Range("F20").Height - 2
        If btnH < 24 Then btnH = 28
        btnLeft = wsGate.Range("F20").Left + 8
        availW = areaRight - btnLeft
        gap = 6
        wEye = 68
        wClr = 78
        wCls = 96
        wOk = availW - wEye - wClr - wCls - (gap * 3)
        If wOk < 130 Then wOk = 130
        wsGate.Shapes("BTN_PNL_ADM_OK").Left = btnLeft: wsGate.Shapes("BTN_PNL_ADM_OK").Top = btnTop: wsGate.Shapes("BTN_PNL_ADM_OK").Width = wOk: wsGate.Shapes("BTN_PNL_ADM_OK").Height = btnH
        wsGate.Shapes("BTN_PNL_ADM_EYE").Left = btnLeft + wOk + gap: wsGate.Shapes("BTN_PNL_ADM_EYE").Top = btnTop: wsGate.Shapes("BTN_PNL_ADM_EYE").Width = wEye: wsGate.Shapes("BTN_PNL_ADM_EYE").Height = btnH
        wsGate.Shapes("BTN_PNL_ADM_CLR").Left = btnLeft + wOk + gap + wEye + gap: wsGate.Shapes("BTN_PNL_ADM_CLR").Top = btnTop: wsGate.Shapes("BTN_PNL_ADM_CLR").Width = wClr: wsGate.Shapes("BTN_PNL_ADM_CLR").Height = btnH
        wsGate.Shapes("BTN_PNL_ADM_CLS").Left = btnLeft + wOk + gap + wEye + gap + wClr + gap: wsGate.Shapes("BTN_PNL_ADM_CLS").Top = btnTop: wsGate.Shapes("BTN_PNL_ADM_CLS").Width = wCls: wsGate.Shapes("BTN_PNL_ADM_CLS").Height = btnH
        Dim olePwdLyt As Object
        Set olePwdLyt = GetAdminPwdBox(wsGate)
        If Not olePwdLyt Is Nothing Then
            olePwdLyt.Left = rInp.Left + 2
            olePwdLyt.Top = rInp.Top + 2
            olePwdLyt.Width = rInp.Width - 4
            olePwdLyt.Height = rInp.Height - 4
        End If
        Set shpCaret = wsGate.Shapes("TXT_PNL_ADM_CARET")
        If Not shpCaret Is Nothing Then
            shpCaret.Left = rInp.Left + 8
            shpCaret.Top = rInp.Top + 3
            shpCaret.Width = 10
            shpCaret.Height = rInp.Height - 6
        End If
    End If
End Sub

Private Sub RepositionGateLowerSection(ByVal wsGate As Worksheet)
    On Error Resume Next
    Dim headTop As Double, cardsTop As Double, ftrTop As Double
    headTop = wsGate.Range("B23").Top
    wsGate.Shapes("TXT_GATE_HEAD").Top = headTop

    cardsTop = wsGate.Range("B24").Top + 4
    wsGate.Shapes("CARD_GATE_BOX").Top = cardsTop
    wsGate.Shapes("HDR_GATE_TOP").Top = cardsTop
    wsGate.Shapes("TXT_GATE_HDR").Top = cardsTop + 2
    wsGate.Shapes("CARD_GATE_LIC").Top = cardsTop + 34
    wsGate.Shapes("BADGE_GATE_LIC").Top = cardsTop + 43
    wsGate.Shapes("TXT_GATE_LIC_KEY").Top = cardsTop + 43
    wsGate.Shapes("TXT_GATE_LIC_TTL").Top = cardsTop + 40
    wsGate.Shapes("TXT_GATE_LIC_DSC").Top = cardsTop + 59
    wsGate.Shapes("BTN_GATE_LICENSE").Top = cardsTop + 88
    wsGate.Shapes("CARD_GATE_ADM").Top = cardsTop + 34
    wsGate.Shapes("BADGE_GATE_ADM").Top = cardsTop + 43
    wsGate.Shapes("TXT_GATE_ADM_KEY").Top = cardsTop + 43
    wsGate.Shapes("TXT_GATE_ADM_TTL").Top = cardsTop + 40
    wsGate.Shapes("TXT_GATE_ADM_DSC").Top = cardsTop + 59
    wsGate.Shapes("BTN_GATE_ADMIN").Top = cardsTop + 88

    ftrTop = wsGate.Range("B33").Top + 2
    wsGate.Shapes("CARD_GATE_FTR").Top = ftrTop
    wsGate.Shapes("TXT_GATE_DATE").Top = ftrTop + 2
    wsGate.Shapes("BADGE_GATE_MODE").Top = ftrTop + 3
    wsGate.Shapes("TXT_GATE_VER").Top = ftrTop + 2
End Sub

Public Sub HentikanKursorGate()
    On Error Resume Next
    gCaretRunning = False
    gCaretOn = False
    If gCaretNextTime > 0 Then
        Application.OnTime EarliestTime:=gCaretNextTime, Procedure:="UpdateKursorGate", Schedule:=False
        gCaretNextTime = 0
    End If
    Dim wsGate As Worksheet
    Set wsGate = ThisWorkbook.Worksheets(AHA_GATE_SHEET)
    If Not wsGate Is Nothing Then
        Call SetGateShapeVisible(wsGate, "TXT_PNL_LIC_CARET", False)
        Call SetGateShapeVisible(wsGate, "TXT_PNL_ADM_CARET", False)
    End If
End Sub

Public Sub UpdateKursorGate()
    On Error Resume Next
    Dim wsGate As Worksheet, activeCaret As String, otherCaret As String, valStr As String
    If Not gCaretRunning Then Exit Sub
    Set wsGate = ThisWorkbook.Worksheets(AHA_GATE_SHEET)
    If wsGate Is Nothing Or wsGate.Visible <> AHA_XL_VISIBLE Then
        Call HentikanKursorGate
        Exit Sub
    End If
    If gGateActivePanel = "LICENSE" Then
        activeCaret = "TXT_PNL_LIC_CARET"
        otherCaret = "TXT_PNL_ADM_CARET"
        valStr = Trim$(CStr(wsGate.Range("B15").Value))
    ElseIf gGateActivePanel = "ADMIN" Then
        If Not GetAdminPwdBox(wsGate) Is Nothing Then
            Call HentikanKursorGate
            Exit Sub
        End If
        activeCaret = "TXT_PNL_ADM_CARET"
        otherCaret = "TXT_PNL_LIC_CARET"
        valStr = Trim$(CStr(wsGate.Range("B20").Value))
    Else
        Call HentikanKursorGate
        Exit Sub
    End If
    Call SetGateShapeVisible(wsGate, otherCaret, False)
    If valStr <> "" Then
        Call SetGateShapeVisible(wsGate, activeCaret, False)
    Else
        gCaretOn = Not gCaretOn
        Call SetGateShapeVisible(wsGate, activeCaret, gCaretOn)
    End If
    gCaretNextTime = Now + TimeValue("00:00:01")
    Application.OnTime EarliestTime:=gCaretNextTime, Procedure:="UpdateKursorGate", Schedule:=True
End Sub

Public Sub MulaiKursorGate()
    On Error Resume Next
    Call HentikanKursorGate
    If gGateActivePanel <> "LICENSE" And gGateActivePanel <> "ADMIN" Then Exit Sub
    gCaretRunning = True
    gCaretOn = False
    Call UpdateKursorGate
End Sub

Private Sub AturPanelGerbang(ByVal panelMode As String)
    On Error Resume Next
    Dim wsGate As Worksheet, showLic As Boolean, showAdm As Boolean
    Dim rPwd As Range, modeKey As String
    Dim pwdMaskFmt As String
    pwdMaskFmt = "[Black]""********"";[Black]""********"";[Black]""********"";[Black]""********"""

    Set wsGate = GetOrCreateGateSheet()
    If wsGate Is Nothing Then Exit Sub

    modeKey = UCase$(Trim$(panelMode))
    If modeKey <> "LICENSE" And modeKey <> "ADMIN" Then modeKey = "NONE"
    showLic = (modeKey = "LICENSE")
    showAdm = (modeKey = "ADMIN")
    gGateActivePanel = modeKey

    wsGate.Unprotect Password:=AHA_PROTECT_PASSWORD
    wsGate.Visible = AHA_XL_VISIBLE
    wsGate.Activate
    ActiveWindow.DisplayGridlines = False
    wsGate.DisplayPageBreaks = False
    ActiveWindow.Zoom = 82

    ' Tampilkan atau sembunyikan baris panel input (di atas judul Gerbang Akses)
    wsGate.Rows("13:17").Hidden = Not showLic
    wsGate.Rows("18:22").Hidden = Not showAdm

    If showLic Then
        Application.DisplayFormulaBar = True
        Call LayoutGatePanelButtons(wsGate, "LICENSE")
    End If

    Dim olePwd As Object
    If showAdm Then
        gShowAdminPwd = False
        Set rPwd = wsGate.Range("B20:E20")
        rPwd.Value = ""
        rPwd.Font.Color = RGB(15, 23, 42)
        rPwd.FormulaHidden = True
        rPwd.NumberFormat = pwdMaskFmt
        Set olePwd = EnsureAdminPwdBox(wsGate)
        If Not olePwd Is Nothing Then
            olePwd.Object.Text = ""
            olePwd.Object.PasswordChar = "*"
            olePwd.Object.ForeColor = RGB(15, 23, 42)
            olePwd.Visible = True
        End If
        ' Sembunyikan formula bar saat mode input password agar ketikan tidak bocor di formula bar
        Application.DisplayFormulaBar = False
        Call LayoutGatePanelButtons(wsGate, "ADMIN")
        Call SetShapeTextStyled(wsGate.Shapes("BTN_PNL_ADM_EYE"), "Lihat", 8.8, True, False, RGB(255, 255, 255), AHA_XL_CENTER, AHA_XL_CENTER)
    Else
        Set olePwd = GetAdminPwdBox(wsGate)
        If Not olePwd Is Nothing Then
            olePwd.Object.Text = ""
            olePwd.Visible = False
        End If
        Application.DisplayFormulaBar = True
    End If

    Call SetGateShapeVisible(wsGate, "BTN_PNL_LIC_ACT", showLic)
    Call SetGateShapeVisible(wsGate, "BTN_PNL_LIC_CLR", showLic)
    Call SetGateShapeVisible(wsGate, "BTN_PNL_LIC_CLS", showLic)

    Call SetGateShapeVisible(wsGate, "BTN_PNL_ADM_OK", showAdm)
    Call SetGateShapeVisible(wsGate, "BTN_PNL_ADM_EYE", showAdm)
    Call SetGateShapeVisible(wsGate, "BTN_PNL_ADM_CLR", showAdm)
    Call SetGateShapeVisible(wsGate, "BTN_PNL_ADM_CLS", showAdm)

    ' Sembunyikan kursor sementara saat transisi; UpdateKursorGate akan menyalakannya untuk panel aktif
    Call SetGateShapeVisible(wsGate, "TXT_PNL_LIC_CARET", False)
    Call SetGateShapeVisible(wsGate, "TXT_PNL_ADM_CARET", False)

    Call RepositionGateLowerSection(wsGate)

    wsGate.Protect Password:=AHA_PROTECT_PASSWORD, DrawingObjects:=True, Contents:=True, Scenarios:=True, UserInterfaceOnly:=True
    wsGate.EnableSelection = AHA_XL_UNLOCKED_CELLS

    If showLic Then
        wsGate.Range("B15").Select
        Call MulaiKursorGate
    ElseIf showAdm Then
        If Not olePwd Is Nothing Then
            Call HentikanKursorGate
            olePwd.Activate
        Else
            wsGate.Range("B20").Select
            Call MulaiKursorGate
        End If
    Else
        Call HentikanKursorGate
        wsGate.Range("A1").Select
    End If
    ActiveWindow.ScrollRow = 1
    ActiveWindow.ScrollColumn = 1
End Sub

Public Sub BangunGerbangAkses()
    On Error Resume Next
    Dim wsGate As Worksheet, shp As Shape
    Dim rLicHdr As Range, rLicLbl As Range, rLicInp As Range, rLicStat As Range
    Dim rAdmHdr As Range, rAdmLbl As Range, rAdmInp As Range, rAdmStat As Range
    Dim clientVal As String, licKeyVal As String, expVal As String
    Dim statusVal As String, modeLabel As String, devVal As String
    Dim heroRgb As Long, canvasRgb As Long, borderRgb As Long
    Dim headTop As Double, cardsTop As Double, ftrTop As Double
    Dim pwdMaskFmt As String
    pwdMaskFmt = "[Black]""********"";[Black]""********"";[Black]""********"";[Black]""********"""

    Set wsGate = GetOrCreateGateSheet()
    If wsGate Is Nothing Then Exit Sub

    heroRgb = GetThemeColor(0, 0)
    canvasRgb = GetThemeColor(0, 3)
    borderRgb = GetThemeColor(0, 4)
    Call GetSessionDisplayInfo(clientVal, licKeyVal, expVal, statusVal, modeLabel, devVal)

    Call HentikanKursorGate
    ThisWorkbook.Unprotect Password:=AHA_PROTECT_PASSWORD
    wsGate.Unprotect Password:=AHA_PROTECT_PASSWORD
    wsGate.Visible = AHA_XL_VISIBLE
    wsGate.Tab.Color = heroRgb
    wsGate.Activate
    ActiveWindow.DisplayGridlines = False
    wsGate.DisplayPageBreaks = False
    ActiveWindow.Zoom = 82
    wsGate.Rows("1:45").Hidden = False
    wsGate.Range("A1:Z80").ClearContents
    wsGate.Range("A1:Z80").UnMerge
    wsGate.Range("A1:Z80").Borders.LineStyle = 0
    wsGate.Range("A1:Z80").Interior.Color = canvasRgb
    wsGate.Range("A1:Z80").Font.Color = canvasRgb
    wsGate.Range("A1:Z80").Locked = True
    Call ClearManagedShapes(wsGate)

    ' Kalibrasi kolom B:J agar tepat X=24..936 pt (lebar 912 pt) sama persis dengan Hero Banner & Kartu
    Call CalibrateGateColumns(wsGate)

    ' Hero (1..11) + Gap (12) + Panel Lisensi Tersembunyi (13..17) + Panel Admin Tersembunyi (18..22)
    ' + Judul Gerbang Akses (23) + Kartu Dual Akses (24..31) + Gap (32) + Footer (33)
    wsGate.Rows("1:11").RowHeight = 20
    wsGate.Rows(12).RowHeight = 8

    ' Baris Panel Input Lisensi (DI ATAS judul, tersembunyi di awal)
    wsGate.Rows(13).RowHeight = 24
    wsGate.Rows(14).RowHeight = 17
    wsGate.Rows(15).RowHeight = 32
    wsGate.Rows(16).RowHeight = 20
    wsGate.Rows(17).RowHeight = 8

    ' Baris Panel Login Admin (DI ATAS judul, tersembunyi di awal)
    wsGate.Rows(18).RowHeight = 24
    wsGate.Rows(19).RowHeight = 17
    wsGate.Rows(20).RowHeight = 32
    wsGate.Rows(21).RowHeight = 20
    wsGate.Rows(22).RowHeight = 8

    wsGate.Rows(23).RowHeight = 28
    wsGate.Rows("24:31").RowHeight = 18
    wsGate.Rows(32).RowHeight = 8
    wsGate.Rows(33).RowHeight = 30

    ' Hero banner hijau emerald sesuai website AHA MathLab
    Call DrawSharedHeroBanner(wsGate, clientVal, licKeyVal, expVal, "TERKUNCI (WAJIB AKTIVASI)", devVal, False, 0)

    ' --- PANEL TERSEMBUNYI 1: AKTIVASI KODE LISENSI (Baris 13..17, tepat di atas judul) ---
    wsGate.Range("B13:J17").Interior.Color = RGB(240, 253, 244)
    wsGate.Range("B13:J17").BorderAround LineStyle:=1, Weight:=2, Color:=RGB(16, 185, 129)

    Set rLicHdr = wsGate.Range("B13:J13")
    rLicHdr.Merge: rLicHdr.WrapText = False
    rLicHdr.Interior.Color = RGB(5, 150, 105)
    rLicHdr.Font.Name = "Segoe UI": rLicHdr.Font.Size = 9.5: rLicHdr.Font.Bold = True: rLicHdr.Font.Color = RGB(255, 255, 255)
    rLicHdr.HorizontalAlignment = AHA_XL_LEFT: rLicHdr.VerticalAlignment = AHA_XL_CENTER
    rLicHdr.Value = "   AKTIVASI KODE LISENSI  |  Ketik / tempel kode di kotak putih lalu klik 'Aktifkan & Buka Workbook'"

    Set rLicLbl = wsGate.Range("B14:J14")
    rLicLbl.Merge: rLicLbl.WrapText = False
    rLicLbl.Font.Name = "Segoe UI": rLicLbl.Font.Size = 8.5: rLicLbl.Font.Bold = True: rLicLbl.Font.Color = RGB(6, 78, 59)
    rLicLbl.HorizontalAlignment = AHA_XL_LEFT: rLicLbl.VerticalAlignment = AHA_XL_CENTER
    rLicLbl.Value = "  KODE LISENSI (Siap diketik / tempel Ctrl+V langsung pada kotak putih di bawah):"

    Set rLicInp = wsGate.Range("B15:E15")
    rLicInp.Merge
    rLicInp.Interior.Color = RGB(255, 255, 255)
    rLicInp.Font.Name = "Consolas": rLicInp.Font.Size = 12: rLicInp.Font.Bold = True: rLicInp.Font.Color = RGB(6, 78, 59)
    rLicInp.HorizontalAlignment = AHA_XL_CENTER: rLicInp.VerticalAlignment = AHA_XL_CENTER
    rLicInp.Borders.LineStyle = 1: rLicInp.Borders.Color = RGB(5, 150, 105): rLicInp.Borders.Weight = 3
    rLicInp.Locked = False
    rLicInp.Value = ""

    Set shp = AddVisualPanel(wsGate, "TXT_PNL_LIC_CARET", rLicInp.Left + 8, rLicInp.Top + 3, 10, rLicInp.Height - 6, False, 0, False, 0, 0)
    shp.TextFrame2.MarginLeft = 0: shp.TextFrame2.MarginRight = 0: shp.TextFrame2.MarginTop = 0: shp.TextFrame2.MarginBottom = 0: shp.TextFrame2.WordWrap = AHA_MSO_FALSE
    Call SetShapeTextStyled(shp, "|", 14, True, False, RGB(5, 150, 105), AHA_XL_CENTER, AHA_XL_CENTER)
    shp.Visible = AHA_MSO_FALSE

    Call AddDashboardActionButton(wsGate, "BTN_PNL_LIC_ACT", wsGate.Range("F15").Left + 8, rLicInp.Top + 1, 200, rLicInp.Height - 2, "Aktifkan & Buka Workbook", "AktifkanDariKotakGate", "", RGB(5, 150, 105))
    Call AddDashboardActionButton(wsGate, "BTN_PNL_LIC_CLR", wsGate.Range("F15").Left + 216, rLicInp.Top + 1, 88, rLicInp.Height - 2, "Bersihkan", "BersihkanKotakGate", "", RGB(100, 116, 139))
    Call AddDashboardActionButton(wsGate, "BTN_PNL_LIC_CLS", wsGate.Range("F15").Left + 312, rLicInp.Top + 1, 104, rLicInp.Height - 2, "Sembunyikan", "SembunyikanSemuaPanelGate", "", RGB(148, 163, 184))
    Call LayoutGatePanelButtons(wsGate, "LICENSE")

    Set rLicStat = wsGate.Range("B16:J16")
    rLicStat.Merge: rLicStat.WrapText = False
    rLicStat.Font.Name = "Segoe UI": rLicStat.Font.Size = 8.8: rLicStat.Font.Bold = True: rLicStat.Font.Color = RGB(5, 150, 105)
    rLicStat.HorizontalAlignment = AHA_XL_LEFT: rLicStat.VerticalAlignment = AHA_XL_CENTER
    rLicStat.Value = "  Status: Siap diverifikasi. Tempel kode lisensi di kotak putih lalu klik 'Aktifkan & Buka Workbook'."

    ' --- PANEL TERSEMBUNYI 2: LOGIN ADMINISTRATOR (Baris 18..22, tepat di atas judul) ---
    wsGate.Range("B18:J22").Interior.Color = RGB(255, 251, 235)
    wsGate.Range("B18:J22").BorderAround LineStyle:=1, Weight:=2, Color:=RGB(245, 158, 11)

    Set rAdmHdr = wsGate.Range("B18:J18")
    rAdmHdr.Merge: rAdmHdr.WrapText = False
    rAdmHdr.Interior.Color = RGB(6, 78, 59)
    rAdmHdr.Font.Name = "Segoe UI": rAdmHdr.Font.Size = 9.5: rAdmHdr.Font.Bold = True: rAdmHdr.Font.Color = RGB(245, 176, 45)
    rAdmHdr.HorizontalAlignment = AHA_XL_LEFT: rAdmHdr.VerticalAlignment = AHA_XL_CENTER
    rAdmHdr.Value = "   LOGIN ADMINISTRATOR  |  Masukkan Password Admin untuk membuka akses penuh seluruh sheet"

    Set rAdmLbl = wsGate.Range("B19:J19")
    rAdmLbl.Merge: rAdmLbl.WrapText = False
    rAdmLbl.Font.Name = "Segoe UI": rAdmLbl.Font.Size = 8.5: rAdmLbl.Font.Bold = True: rAdmLbl.Font.Color = RGB(146, 64, 14)
    rAdmLbl.HorizontalAlignment = AHA_XL_LEFT: rAdmLbl.VerticalAlignment = AHA_XL_CENTER
    rAdmLbl.Value = "  PASSWORD ADMIN (Tampil **** saat mengetik; klik 'Lihat' untuk melihat atau menyembunyikan):"

    Set rAdmInp = wsGate.Range("B20:E20")
    rAdmInp.Merge
    rAdmInp.Interior.Color = RGB(255, 255, 255)
    rAdmInp.Font.Name = "Consolas": rAdmInp.Font.Size = 12: rAdmInp.Font.Bold = True: rAdmInp.Font.Color = RGB(15, 23, 42)
    rAdmInp.HorizontalAlignment = AHA_XL_CENTER: rAdmInp.VerticalAlignment = AHA_XL_CENTER
    rAdmInp.Borders.LineStyle = 1: rAdmInp.Borders.Color = RGB(217, 119, 6): rAdmInp.Borders.Weight = 3
    rAdmInp.Locked = False
    rAdmInp.FormulaHidden = True
    rAdmInp.NumberFormat = pwdMaskFmt
    rAdmInp.Value = ""

    Dim oleAdmInit As Object
    Set oleAdmInit = EnsureAdminPwdBox(wsGate)
    If Not oleAdmInit Is Nothing Then oleAdmInit.Visible = False

    Set shp = AddVisualPanel(wsGate, "TXT_PNL_ADM_CARET", rAdmInp.Left + 8, rAdmInp.Top + 3, 10, rAdmInp.Height - 6, False, 0, False, 0, 0)
    shp.TextFrame2.MarginLeft = 0: shp.TextFrame2.MarginRight = 0: shp.TextFrame2.MarginTop = 0: shp.TextFrame2.MarginBottom = 0: shp.TextFrame2.WordWrap = AHA_MSO_FALSE
    Call SetShapeTextStyled(shp, "|", 14, True, False, RGB(217, 119, 6), AHA_XL_CENTER, AHA_XL_CENTER)
    shp.Visible = AHA_MSO_FALSE

    Call AddDashboardActionButton(wsGate, "BTN_PNL_ADM_OK", wsGate.Range("F20").Left + 8, rAdmInp.Top + 1, 160, rAdmInp.Height - 2, "Masuk Mode Admin", "AktifkanDariPanelAdmin", "", RGB(6, 78, 59))
    Call AddDashboardActionButton(wsGate, "BTN_PNL_ADM_EYE", wsGate.Range("F20").Left + 174, rAdmInp.Top + 1, 68, rAdmInp.Height - 2, "Lihat", "ToggleLihatPasswordGate", "", RGB(217, 119, 6))
    Call AddDashboardActionButton(wsGate, "BTN_PNL_ADM_CLR", wsGate.Range("F20").Left + 248, rAdmInp.Top + 1, 78, rAdmInp.Height - 2, "Bersihkan", "BersihkanPanelAdmin", "", RGB(100, 116, 139))
    Call AddDashboardActionButton(wsGate, "BTN_PNL_ADM_CLS", wsGate.Range("F20").Left + 332, rAdmInp.Top + 1, 96, rAdmInp.Height - 2, "Sembunyikan", "SembunyikanSemuaPanelGate", "", RGB(148, 163, 184))
    Call LayoutGatePanelButtons(wsGate, "ADMIN")

    Set rAdmStat = wsGate.Range("B21:J21")
    rAdmStat.Merge: rAdmStat.WrapText = False
    rAdmStat.Font.Name = "Segoe UI": rAdmStat.Font.Size = 8.8: rAdmStat.Font.Bold = True: rAdmStat.Font.Color = RGB(146, 64, 14)
    rAdmStat.HorizontalAlignment = AHA_XL_LEFT: rAdmStat.VerticalAlignment = AHA_XL_CENTER
    rAdmStat.Value = "  Status: Masukkan Password Admin (menu Pengaturan atau password aplikasi web)."

    ' Judul Gerbang Akses tepat di Baris 23 (di bawah panel input tersembunyi)
    headTop = wsGate.Range("B23").Top
    Set shp = AddVisualPanel(wsGate, "TXT_GATE_HEAD", 24, headTop, 912, 26, False, 0, False, 0, 0)
    Call SetShapeTextStyled(shp, "GERBANG AKSES  -  " & UCase$(AHA_MOD_TITLE), 14.5, True, False, RGB(6, 78, 59), AHA_XL_CENTER, AHA_XL_CENTER)

    ' Wadah Kartu Dual Akses (Rows 24..31)
    cardsTop = wsGate.Range("B24").Top + 4
    Call AddVisualShape(wsGate, AHA_MSO_ROUND_RECT, "CARD_GATE_BOX", 24, cardsTop, 912, 136, True, RGB(255, 255, 255), True, borderRgb, 1.4, 0.03, "")
    Call AddVisualShape(wsGate, AHA_MSO_ROUND_RECT, "HDR_GATE_TOP", 24, cardsTop, 912, 26, True, RGB(3, 56, 42), False, 0, 0, 0.04, "")
    Set shp = AddVisualPanel(wsGate, "TXT_GATE_HDR", 38, cardsTop + 2, 884, 22, False, 0, False, 0, 0)
    Call SetShapeTextStyled(shp, "Pilih Metode Akses  |  Panel input muncul di atas judul tanpa jendela pop-up", 8.8, True, False, RGB(255, 255, 255), AHA_XL_CENTER, AHA_XL_CENTER)

    ' Kartu Kiri: Pengguna Lisensi (membuka panel baris 13..17)
    Call AddVisualShape(wsGate, AHA_MSO_ROUND_RECT, "CARD_GATE_LIC", 42, cardsTop + 34, 428, 92, True, RGB(240, 253, 244), True, RGB(16, 185, 129), 1.5, 0.05, "")
    Call AddVisualShape(wsGate, AHA_MSO_OVAL, "BADGE_GATE_LIC", 56, cardsTop + 43, 38, 38, True, RGB(5, 150, 105), False, 0, 0, 0, "")
    Set shp = AddVisualPanel(wsGate, "TXT_GATE_LIC_KEY", 53, cardsTop + 43, 44, 38, False, 0, False, 0, 0)
    shp.TextFrame2.MarginLeft = 0: shp.TextFrame2.MarginRight = 0: shp.TextFrame2.WordWrap = AHA_MSO_FALSE
    Call SetShapeTextStyled(shp, "KEY", 8.5, True, False, RGB(255, 255, 255), AHA_XL_CENTER, AHA_XL_CENTER)
    Set shp = AddVisualPanel(wsGate, "TXT_GATE_LIC_TTL", 104, cardsTop + 40, 350, 20, False, 0, False, 0, 0)
    Call SetShapeTextStyled(shp, "Pengguna Lisensi", 11.5, True, False, RGB(6, 78, 59), AHA_XL_LEFT, AHA_XL_CENTER)
    Set shp = AddVisualPanel(wsGate, "TXT_GATE_LIC_DSC", 104, cardsTop + 59, 350, 26, False, 0, False, 0, 0)
    Call SetShapeTextStyled(shp, "Klik tombol di bawah untuk membuka kotak input Kode Lisensi langsung di atas judul.", 8.2, False, False, RGB(51, 65, 85), AHA_XL_LEFT, AHA_XL_TOP)
    Call AddDashboardActionButton(wsGate, "BTN_GATE_LICENSE", 56, cardsTop + 88, 398, 28, "Masukkan Kode Lisensi", "TampilkanPanelLisensi", "", RGB(5, 150, 105))

    ' Kartu Kanan: Login Administrator (membuka panel baris 18..22)
    Call AddVisualShape(wsGate, AHA_MSO_ROUND_RECT, "CARD_GATE_ADM", 486, cardsTop + 34, 428, 92, True, RGB(255, 251, 235), True, RGB(245, 158, 11), 1.5, 0.05, "")
    Call AddVisualShape(wsGate, AHA_MSO_OVAL, "BADGE_GATE_ADM", 500, cardsTop + 43, 38, 38, True, RGB(6, 78, 59), False, 0, 0, 0, "")
    Set shp = AddVisualPanel(wsGate, "TXT_GATE_ADM_KEY", 497, cardsTop + 43, 44, 38, False, 0, False, 0, 0)
    shp.TextFrame2.MarginLeft = 0: shp.TextFrame2.MarginRight = 0: shp.TextFrame2.WordWrap = AHA_MSO_FALSE
    Call SetShapeTextStyled(shp, "ADM", 8.5, True, False, RGB(245, 176, 45), AHA_XL_CENTER, AHA_XL_CENTER)
    Set shp = AddVisualPanel(wsGate, "TXT_GATE_ADM_TTL", 548, cardsTop + 40, 350, 20, False, 0, False, 0, 0)
    Call SetShapeTextStyled(shp, "Login Administrator", 11.5, True, False, RGB(15, 23, 42), AHA_XL_LEFT, AHA_XL_CENTER)
    Set shp = AddVisualPanel(wsGate, "TXT_GATE_ADM_DSC", 548, cardsTop + 59, 350, 26, False, 0, False, 0, 0)
    Call SetShapeTextStyled(shp, "Klik tombol di bawah untuk membuka kotak Password Admin langsung di atas judul.", 8.2, False, False, RGB(51, 65, 85), AHA_XL_LEFT, AHA_XL_TOP)
    Call AddDashboardActionButton(wsGate, "BTN_GATE_ADMIN", 500, cardsTop + 88, 398, 28, "Login Admin (Password)", "TampilkanPanelAdmin", "", RGB(6, 78, 59))

    ' Footer bar Gerbang Akses (otomatis mengikuti posisi baris 33)
    ftrTop = wsGate.Range("B33").Top + 2
    Call AddVisualShape(wsGate, AHA_MSO_ROUND_RECT, "CARD_GATE_FTR", 24, ftrTop, 912, 26, True, RGB(209, 250, 229), True, borderRgb, 1.2, 0.25, "")
    Set shp = AddVisualPanel(wsGate, "TXT_GATE_DATE", 36, ftrTop + 2, 240, 22, False, 0, False, 0, 0)
    Call SetShapeTextStyled(shp, FormatTanggalIndo(Now), 8.5, True, False, RGB(6, 78, 59), AHA_XL_LEFT, AHA_XL_CENTER)
    Set shp = AddVisualShape(wsGate, AHA_MSO_ROUND_RECT, "BADGE_GATE_MODE", 365, ftrTop + 3, 230, 20, True, RGB(100, 116, 139), False, 0, 0, 0.35, "")
    Call SetShapeTextStyled(shp, "TERKUNCI (AKTIVASI)", 8, True, False, RGB(255, 255, 255), AHA_XL_CENTER, AHA_XL_CENTER)
    Set shp = AddVisualPanel(wsGate, "TXT_GATE_VER", 670, ftrTop + 2, 250, 22, False, 0, False, 0, 0)
    Call SetShapeTextStyled(shp, "AHA MATH LAB " & AHA_APP_VERSION, 8.5, True, False, RGB(6, 78, 59), AHA_XL_RIGHT, AHA_XL_CENTER)

    ' Sembunyikan kedua panel input secara default hingga user menekan tombol di kartu
    Call AturPanelGerbang("NONE")
End Sub

Public Sub TampilkanPanelLisensi()
    Call AturPanelGerbang("LICENSE")
    Call SetGateInlineStatus("  Status: Tempel Kode Lisensi Anda di kotak putih lalu klik 'Aktifkan & Buka Workbook'.", False)
End Sub

Public Sub TampilkanPanelAdmin()
    Call AturPanelGerbang("ADMIN")
    Call SetGateAdminStatus("  Status: Ketik Password Admin di kotak putih lalu klik 'Masuk Mode Admin'.", False)
End Sub

Public Sub SembunyikanSemuaPanelGate()
    Call HentikanKursorGate
    Call AturPanelGerbang("NONE")
End Sub

Private Sub SetGateInlineStatus(ByVal msg As String, Optional ByVal isErr As Boolean = False)
    On Error Resume Next
    Dim wsGate As Worksheet, rStat As Range
    Set wsGate = GetOrCreateGateSheet()
    If wsGate Is Nothing Then Exit Sub
    Set rStat = wsGate.Range("B16")
    rStat.Font.Color = IIf(isErr, RGB(185, 28, 28), RGB(5, 150, 105))
    rStat.Value = msg
End Sub

Private Sub SetGateAdminStatus(ByVal msg As String, Optional ByVal isErr As Boolean = False)
    On Error Resume Next
    Dim wsGate As Worksheet, rStat As Range
    Set wsGate = GetOrCreateGateSheet()
    If wsGate Is Nothing Then Exit Sub
    Set rStat = wsGate.Range("B21")
    rStat.Font.Color = IIf(isErr, RGB(185, 28, 28), RGB(146, 64, 14))
    rStat.Value = msg
End Sub

Public Sub BersihkanKotakGate()
    On Error Resume Next
    Dim wsGate As Worksheet
    Set wsGate = GetOrCreateGateSheet()
    If wsGate Is Nothing Then Exit Sub
    wsGate.Range("B15").Value = ""
    Call SetGateInlineStatus("  Status: Kotak dibersihkan. Tempel Kode Lisensi Anda lalu klik 'Aktifkan & Buka Workbook'.", False)
    wsGate.Range("B15").Select
    ActiveWindow.ScrollRow = 1
    ActiveWindow.ScrollColumn = 1
    Call MulaiKursorGate
End Sub

Public Sub AktifkanDariKotakGate()
    On Error Resume Next
    Dim wsGate As Worksheet, candKey As String
    Set wsGate = GetOrCreateGateSheet()
    If wsGate Is Nothing Then Exit Sub
    candKey = UCase$(Trim$(CStr(wsGate.Range("B15").Value)))
    If candKey = "" Then
        Call SetGateInlineStatus("  Gagal: Isi atau tempel Kode Lisensi di kotak putih terlebih dahulu.", True)
        wsGate.Range("B15").Select
        Call MulaiKursorGate
        Exit Sub
    End If
    Call HentikanKursorGate
    wsGate.Range("B15").Value = candKey
    Call SetGateInlineStatus("  Memverifikasi lisensi " & candKey & " ke server...", False)
    DoEvents
    If Not VerifikasiLisensiKey(candKey, False, False) Then
        If gLastVerifyErr <> "" Then
            Call SetGateInlineStatus("  Gagal: " & Left$(gLastVerifyErr, 150), True)
        Else
            Call SetGateInlineStatus("  Gagal: Lisensi tidak valid atau terblokir. Periksa kembali kode Anda.", True)
        End If
        wsGate.Range("B15").Select
    End If
End Sub

Public Sub ToggleLihatPasswordGate()
    On Error Resume Next
    Dim wsGate As Worksheet, rPwd As Range, olePwd As Object, pwdMaskFmt As String
    pwdMaskFmt = "[Black]""********"";[Black]""********"";[Black]""********"";[Black]""********"""
    Set wsGate = GetOrCreateGateSheet()
    If wsGate Is Nothing Then Exit Sub
    gShowAdminPwd = Not gShowAdminPwd
    wsGate.Unprotect Password:=AHA_PROTECT_PASSWORD
    Set olePwd = GetAdminPwdBox(wsGate)
    Set rPwd = wsGate.Range("B20:E20")
    If Not olePwd Is Nothing Then
        olePwd.Object.ForeColor = RGB(15, 23, 42)
        If gShowAdminPwd Then
            olePwd.Object.PasswordChar = ""
            Call SetShapeTextStyled(wsGate.Shapes("BTN_PNL_ADM_EYE"), "Tutup", 8.8, True, False, RGB(255, 255, 255), AHA_XL_CENTER, AHA_XL_CENTER)
        Else
            olePwd.Object.PasswordChar = "*"
            Call SetShapeTextStyled(wsGate.Shapes("BTN_PNL_ADM_EYE"), "Lihat", 8.8, True, False, RGB(255, 255, 255), AHA_XL_CENTER, AHA_XL_CENTER)
        End If
        wsGate.Protect Password:=AHA_PROTECT_PASSWORD, DrawingObjects:=True, Contents:=True, Scenarios:=True, UserInterfaceOnly:=True
        wsGate.EnableSelection = AHA_XL_UNLOCKED_CELLS
        olePwd.Activate
    Else
        rPwd.Font.Color = RGB(15, 23, 42)
        If gShowAdminPwd Then
            rPwd.FormulaHidden = False
            rPwd.NumberFormat = "@"
            Application.DisplayFormulaBar = True
            Call SetShapeTextStyled(wsGate.Shapes("BTN_PNL_ADM_EYE"), "Tutup", 8.8, True, False, RGB(255, 255, 255), AHA_XL_CENTER, AHA_XL_CENTER)
        Else
            rPwd.FormulaHidden = True
            rPwd.NumberFormat = pwdMaskFmt
            Application.DisplayFormulaBar = False
            Call SetShapeTextStyled(wsGate.Shapes("BTN_PNL_ADM_EYE"), "Lihat", 8.8, True, False, RGB(255, 255, 255), AHA_XL_CENTER, AHA_XL_CENTER)
        End If
        wsGate.Protect Password:=AHA_PROTECT_PASSWORD, DrawingObjects:=True, Contents:=True, Scenarios:=True, UserInterfaceOnly:=True
        wsGate.EnableSelection = AHA_XL_UNLOCKED_CELLS
        wsGate.Range("B20").Select
    End If
End Sub

Public Sub BersihkanPanelAdmin()
    On Error Resume Next
    Dim wsGate As Worksheet, olePwd As Object
    Set wsGate = GetOrCreateGateSheet()
    If wsGate Is Nothing Then Exit Sub
    wsGate.Range("B20").Value = ""
    Set olePwd = GetAdminPwdBox(wsGate)
    If Not olePwd Is Nothing Then olePwd.Object.Text = ""
    Call SetGateAdminStatus("  Status: Kotak password dibersihkan. Ketik Password Admin lalu klik 'Masuk Mode Admin'.", False)
    If Not olePwd Is Nothing Then
        olePwd.Activate
    Else
        wsGate.Range("B20").Select
        Call MulaiKursorGate
    End If
End Sub

Public Sub AktifkanDariPanelAdmin()
    On Error Resume Next
    Dim wsGate As Worksheet, olePwd As Object, pwd As String
    Set wsGate = GetOrCreateGateSheet()
    If wsGate Is Nothing Then Exit Sub
    Set olePwd = GetAdminPwdBox(wsGate)
    If Not olePwd Is Nothing Then
        pwd = Trim$(CStr(olePwd.Object.Text))
        If pwd = "" Then pwd = Trim$(CStr(wsGate.Range("B20").Value))
    Else
        pwd = Trim$(CStr(wsGate.Range("B20").Value))
    End If
    If pwd = "" Then
        Call SetGateAdminStatus("  Gagal: Isi Password Admin terlebih dahulu di kotak putih.", True)
        If Not olePwd Is Nothing Then
            olePwd.Activate
        Else
            wsGate.Range("B20").Select
            Call MulaiKursorGate
        End If
        Exit Sub
    End If
    Call HentikanKursorGate
    Call SetGateAdminStatus("  Memverifikasi Password Admin...", False)
    DoEvents
    If Not CekPasswordAdmin(pwd) Then
        wsGate.Range("B20").Value = ""
        If Not olePwd Is Nothing Then olePwd.Object.Text = ""
        Call SetGateAdminStatus("  Gagal: Password Admin tidak sesuai. Periksa pengaturan aplikasi web.", True)
        If Not olePwd Is Nothing Then
            olePwd.Activate
        Else
            wsGate.Range("B20").Select
            Call MulaiKursorGate
        End If
        Exit Sub
    End If
    ' Bersihkan password dari sheet sebelum masuk Mode Admin agar tidak tersimpan di file
    wsGate.Range("B20").Value = ""
    If Not olePwd Is Nothing Then
        olePwd.Object.Text = ""
        olePwd.Visible = False
    End If
    gShowAdminPwd = False
    Call TerapkanAksesAdminPenuh(False)
End Sub

Public Sub KunciGerbangWorkbook()
    On Error Resume Next
    Call HentikanJamDigital
    Call HentikanKursorGate
    Application.DisplayFormulaBar = True
    Dim wsGate As Worksheet, ws As Worksheet
    ThisWorkbook.Unprotect Password:=AHA_PROTECT_PASSWORD
    Call HideUnblockSheetIfPresent
    Set wsGate = GetOrCreateGateSheet()
    If Not wsGate Is Nothing Then
        wsGate.Visible = AHA_XL_VISIBLE
        wsGate.Activate
        ActiveWindow.DisplayGridlines = False
        wsGate.DisplayPageBreaks = False
        ActiveWindow.Zoom = 82
        ActiveWindow.ScrollRow = 1
        ActiveWindow.ScrollColumn = 1
    End If
    For Each ws In ThisWorkbook.Worksheets
        If ws.Name <> AHA_GATE_SHEET Then
            ws.Visible = AHA_XL_VERY_HIDDEN
        End If
    Next ws
    gAdminEditMode = False
    gSessionAccessMode = ""
    ThisWorkbook.Protect Password:=AHA_PROTECT_PASSWORD, Structure:=True, Windows:=False
End Sub

Public Sub KunciDanTampilkanGerbang()
    Call BangunGerbangAkses
    Call KunciGerbangWorkbook
End Sub

Private Function TryShowStyledUserForm(Optional ByVal initialTab As String = "HOME") As Boolean
    ' Dinonaktifkan sepenuhnya: seluruh aktivasi & login dilakukan via panel tersembunyi di dalam sheet (tanpa pop-up)
    TryShowStyledUserForm = False
End Function

${splitGateToCompanionModule ? '' : buildSecurityProtectionVbaBlock()}

${splitGateToCompanionModule ? '' : buildHtmlGatePopupVbaBlock()}

Public Sub GerbangAksesWorkbook()
    On Error Resume Next
    Dim wsGate As Worksheet
    If AHA_DIRECT_ADMIN_MODE Then
        Call MasukModeAdminLangsung
        Exit Sub
    End If
    If gSessionAccessMode = "ADMIN" Or gSessionAccessMode = "LICENSE" Then Exit Sub

    Set wsGate = GetOrCreateGateSheet()
    If Not wsGate Is Nothing Then
        wsGate.Visible = AHA_XL_VISIBLE
        wsGate.Activate
        ActiveWindow.DisplayGridlines = False
        wsGate.DisplayPageBreaks = False
        ActiveWindow.Zoom = 82
        If gLastVerifyErr <> "" Then
            Call AturPanelGerbang("LICENSE")
            Call SetGateInlineStatus(" Gagal: " & Left$(gLastVerifyErr, 150), True)
        Else
            Call AturPanelGerbang("NONE")
        End If
    End If
End Sub

Public Sub GantiLisensi()
    On Error Resume Next
    Dim wsGate As Worksheet
    Call HentikanJamDigital
    ThisWorkbook.Unprotect Password:=AHA_PROTECT_PASSWORD
    Set wsGate = GetOrCreateGateSheet()
    If wsGate Is Nothing Then Exit Sub
    wsGate.Visible = AHA_XL_VISIBLE
    If wsGate.Shapes.Count < 4 Or Trim$(CStr(wsGate.Range("B13").Value)) = "" Then
        Call BangunGerbangAkses
        Set wsGate = GetOrCreateGateSheet()
        ThisWorkbook.Unprotect Password:=AHA_PROTECT_PASSWORD
    End If
    gAdminEditMode = False
    wsGate.Unprotect Password:=AHA_PROTECT_PASSWORD
    wsGate.Visible = AHA_XL_VISIBLE
    wsGate.Range("B15:E15").Value = ""
    wsGate.Activate
    Call AturPanelGerbang("LICENSE")
    Call SetGateInlineStatus(" Status: Ketik atau tempel Kode Lisensi Anda di kotak putih lalu klik 'Aktifkan & Buka Workbook'.", False)
    ThisWorkbook.Protect Password:=AHA_PROTECT_PASSWORD, Structure:=True, Windows:=False
End Sub

Public Sub ProsesAktivasiLisensi()
    Call GantiLisensi
End Sub

Public Sub KembaliKeDashboard()
    On Error Resume Next
    If gSessionAccessMode = "" Then
        MsgBox "Workbook masih terkunci. Silakan masukkan Kode Lisensi atau Login Admin.", vbExclamation, "AHA MATH LAB"
        Exit Sub
    End If
    Dim ws As Worksheet
    Set ws = ThisWorkbook.Worksheets(AHA_DASHBOARD_SHEET)
    If Not ws Is Nothing Then
        ws.Visible = AHA_XL_VISIBLE
        ws.Activate
        ActiveWindow.DisplayGridlines = False
        ws.Range("A1").Select
        ActiveWindow.ScrollRow = 1
        ActiveWindow.ScrollColumn = 1
        Call MulaiJamDigital
    End If
End Sub

Public Sub BukaSheetSubJudul(ByVal targetTabName As String)
    On Error Resume Next
    If gSessionAccessMode = "" Then
        MsgBox "Akses ditolak. Masukkan Kode Lisensi atau Login Admin terlebih dahulu.", vbExclamation, "AHA MATH LAB"
        Exit Sub
    End If
    Dim ws As Worksheet
    Set ws = ThisWorkbook.Worksheets(Trim$(targetTabName))
    If Not ws Is Nothing Then
        ws.Visible = AHA_XL_VISIBLE
        ws.Activate
        ActiveWindow.DisplayGridlines = False
        ws.Range("A1").Select
        ActiveWindow.ScrollRow = 1
        ActiveWindow.ScrollColumn = 1
    Else
        MsgBox "Sheet '" & targetTabName & "' tidak ditemukan.", vbExclamation, "AHA MATH LAB"
    End If
End Sub

Public Sub BukaSheetDariTombol()
    On Error Resume Next
    Dim callerName As String, wsDash As Worksheet, shp As Shape, targetTab As String
    callerName = CStr(Application.Caller)
    Set wsDash = ThisWorkbook.Worksheets(AHA_DASHBOARD_SHEET)
    If Not wsDash Is Nothing And callerName <> "" Then
        Set shp = wsDash.Shapes(callerName)
        If Not shp Is Nothing Then
            targetTab = Trim$(shp.AlternativeText)
            If targetTab <> "" Then
                Call BukaSheetSubJudul(targetTab)
                Exit Sub
            End If
        End If
    End If
    MsgBox "Navigasi sheet gagal dipetakan.", vbExclamation, "AHA MATH LAB"
End Sub

${dynamicSubNavMacros}

Public Sub JalankanVerifikasiLisensi()
    Call GantiLisensi
End Sub

Public Sub RefreshDashboardWithProtection()
    Call BangunDashboardInteraktif
    If Not gAdminEditMode And gSessionAccessMode = "LICENSE" Then
        Call TerapkanModePenggunaLisensi
    End If
End Sub

Public Sub PilihSemuaLab()
    Call RefreshDashboardWithProtection
End Sub

Public Sub FokusPanelSubJudul()
    On Error Resume Next
    Dim wsDash As Worksheet
    Set wsDash = ThisWorkbook.Worksheets(AHA_DASHBOARD_SHEET)
    If Not wsDash Is Nothing Then
        wsDash.Activate
        wsDash.Range("B1").Select
    End If
End Sub

Private Function FormatTanggalIndo(ByVal d As Date) As String
    Dim hariArr As Variant, blnArr As Variant
    hariArr = Array("Minggu", "Senin", "Selasa", "Rabu", "Kamis", "Jumat", "Sabtu")
    blnArr = Array("Jan", "Feb", "Mar", "Apr", "Mei", "Jun", "Jul", "Agu", "Sep", "Okt", "Nov", "Des")
    FormatTanggalIndo = hariArr(Weekday(d, vbSunday) - 1) & ", " & Format$(Day(d), "00") & " " & blnArr(Month(d) - 1) & " " & Year(d)
End Function

Public Sub UpdateJamDigital()
    On Error Resume Next
    Dim wsDash As Worksheet, shpClock As Shape, shpDate As Shape
    If Not gClockRunning Then Exit Sub
    Set wsDash = ThisWorkbook.Worksheets(AHA_DASHBOARD_SHEET)
    If wsDash Is Nothing Then
        gClockRunning = False
        Exit Sub
    End If
    If wsDash.Visible <> AHA_XL_VISIBLE Then
        gClockRunning = False
        Exit Sub
    End If
    Set shpDate = wsDash.Shapes("TXT_FOOTER_DATE")
    If Not shpDate Is Nothing Then
        shpDate.TextFrame2.TextRange.Text = FormatTanggalIndo(Now)
    End If
    Set shpClock = wsDash.Shapes("TXT_FOOTER_CLOCK")
    If Not shpClock Is Nothing Then
        shpClock.TextFrame2.TextRange.Text = Format$(Now, "hh:nn:ss")
    End If
    gClockNextTime = Now + TimeValue("00:00:01")
    Application.OnTime EarliestTime:=gClockNextTime, Procedure:="UpdateJamDigital", Schedule:=True
End Sub

Public Sub MulaiJamDigital()
    On Error Resume Next
    Call HentikanJamDigital
    gClockRunning = True
    Call UpdateJamDigital
End Sub

Public Sub HentikanJamDigital()
    On Error Resume Next
    gClockRunning = False
    If gClockNextTime > 0 Then
        Application.OnTime EarliestTime:=gClockNextTime, Procedure:="UpdateJamDigital", Schedule:=False
        gClockNextTime = 0
    End If
End Sub

Public Sub InfoPenggunaLisensi()
    Dim clientVal As String, licKeyVal As String, expVal As String, statusVal As String, modeLabel As String, devVal As String
    Call GetSessionDisplayInfo(clientVal, licKeyVal, expVal, statusVal, modeLabel, devVal)
    MsgBox "INFORMASI & STATUS LISENSI" & vbCrLf & vbCrLf & _
           "Modul       : " & AHA_MOD_TITLE & " (" & AHA_MODULE_CODE & ")" & vbCrLf & _
           "Pengguna    : " & clientVal & vbCrLf & _
           "Lisensi     : " & licKeyVal & vbCrLf & _
           "Masa Aktif  : " & expVal & vbCrLf & _
           "Perangkat   : " & devVal & vbCrLf & _
           "Mode Akses  : " & modeLabel & vbCrLf & _
           "Status      : " & statusVal & vbCrLf & _
           "Versi       : " & AHA_APP_VERSION, vbInformation, "AHA MATH LAB - Status Lisensi"
End Sub

Public Sub InfoModeAktif()
    Dim clientVal As String, licKeyVal As String, expVal As String, statusVal As String, modeLabel As String, devVal As String
    Dim editState As String, sheetState As String
    Call GetSessionDisplayInfo(clientVal, licKeyVal, expVal, statusVal, modeLabel, devVal)
    If gAdminEditMode Or gSessionAccessMode = "ADMIN" Then
        editState = "Terbuka Penuh (Bebas ubah rumus, desain & sheet)"
        sheetState = "Seluruh sheet & Dashboard tidak terproteksi"
    ElseIf gSessionAccessMode = "LICENSE" Then
        editState = "Terbatas (Hanya area input yang dibuka Admin)"
        sheetState = "Rumus & struktur workbook terlindungi"
    Else
        editState = "Terkunci (Menunggu aktivasi lisensi/admin)"
        sheetState = "Hanya halaman gerbang akses"
    End If
    MsgBox "STATUS MODE AKTIF WORKBOOK" & vbCrLf & vbCrLf & _
           "Mode Digunakan : " & modeLabel & vbCrLf & _
           "Modul          : " & AHA_MOD_TITLE & " (" & AHA_MODULE_CODE & ")" & vbCrLf & _
           "Pengguna       : " & clientVal & vbCrLf & _
           "Hak Edit       : " & editState & vbCrLf & _
           "Proteksi Sheet : " & sheetState & vbCrLf & _
           "Status Lisensi : " & statusVal & " (" & licKeyVal & ")" & vbCrLf & _
           "Versi          : " & AHA_APP_VERSION, vbInformation, "AHA MATH LAB - Status Mode"
End Sub

Private Sub DrawSharedHeroBanner(ByVal ws As Worksheet, ByVal clientVal As String, ByVal licKeyVal As String, ByVal expVal As String, ByVal statusVal As String, ByVal devVal As String, ByVal showBackBtn As Boolean, ByVal themeIdx As Long)
    On Error Resume Next
    Dim shp As Shape, userLine As String, goldAccent As Long
    Dim heroRgb As Long, topBarRgb As Long, infoRgb As Long
    Dim borderRgb As Long, sketchRgb As Long, gridRgb As Long
    heroRgb = GetThemeColor(themeIdx, 0)
    topBarRgb = GetThemeColor(themeIdx, 1)
    infoRgb = GetThemeColor(themeIdx, 2)
    borderRgb = GetThemeColor(themeIdx, 4)
    sketchRgb = GetThemeColor(themeIdx, 6)
    gridRgb = GetThemeColor(themeIdx, 7)
    goldAccent = RGB(245, 176, 45)

    ' --- TOP ACCENT BAR ---
    Call AddVisualShape(ws, AHA_MSO_RECT, "BAR_TOP_SKY", 24, 8, 912, 28, True, topBarRgb, False, 0, 0, 0, "")
    If showBackBtn Then
        Call AddDashboardActionButton(ws, "BTN_BACK_DASH", 744, 11, 180, 22, "<- Kembali ke Dashboard", "KembaliKeDashboard", AHA_DASHBOARD_SHEET, heroRgb)
    End If

    ' --- HERO BLUEPRINT BANNER ---
    Call AddVisualShape(ws, AHA_MSO_RECT, "CARD_HERO_BG", 24, 36, 912, 152, True, heroRgb, False, 0, 0, 0, "")
    Call AddLineSeg(ws, "BP_GRID_H1", 24, 74, 936, 74, gridRgb, 0.75, "")
    Call AddLineSeg(ws, "BP_GRID_H2", 24, 112, 936, 112, gridRgb, 0.75, "")
    Call AddLineSeg(ws, "BP_GRID_H3", 24, 150, 936, 150, gridRgb, 0.75, "")
    Call AddLineSeg(ws, "BP_GRID_V1", 136, 36, 136, 188, gridRgb, 0.75, "")
    Call AddLineSeg(ws, "BP_GRID_V2", 340, 36, 340, 188, gridRgb, 0.75, "")
    Call AddLineSeg(ws, "BP_GRID_V3", 620, 36, 620, 188, gridRgb, 0.75, "")
    Call AddLineSeg(ws, "BP_GRID_V4", 824, 36, 824, 188, gridRgb, 0.75, "")

    ' Dekorasi Blueprint Kiri
    Call AddVisualShape(ws, AHA_MSO_TRIANGLE, "BP_TRI_L", 44, 102, 34, 42, False, 0, True, sketchRgb, 1.3, 0, "")
    Call AddLineSeg(ws, "BP_AX_Y", 122, 48, 122, 144, sketchRgb, 1.3, "")
    Call AddLineSeg(ws, "BP_AX_X", 68, 124, 168, 124, sketchRgb, 1.3, "")
    Call AddLineSeg(ws, "BP_CURV_1", 84, 138, 122, 82, topBarRgb, 1.8, "")
    Call AddLineSeg(ws, "BP_CURV_2", 122, 82, 156, 60, topBarRgb, 1.8, "")
    Call AddVisualShape(ws, AHA_MSO_OVAL, "BP_CIR_L", 174, 58, 56, 56, False, 0, True, sketchRgb, 1.3, 0, "")
    Set shp = AddVisualPanel(ws, "TXT_BP_PI", 124, 126, 26, 22, False, 0, False, 0, 0)
    Call SetShapeTextStyled(shp, ChrW(&H3C0), 12, False, True, sketchRgb, AHA_XL_CENTER, AHA_XL_CENTER)

    ' Dekorasi Blueprint Kanan
    Set shp = AddVisualPanel(ws, "TXT_BP_SIGMA", 718, 44, 34, 26, False, 0, False, 0, 0)
    Call SetShapeTextStyled(shp, ChrW(&H2211), 14, True, False, sketchRgb, AHA_XL_CENTER, AHA_XL_CENTER)
    Set shp = AddVisualPanel(ws, "TXT_BP_SQRT", 760, 46, 46, 24, False, 0, False, 0, 0)
    Call SetShapeTextStyled(shp, ChrW(&H221A) & "x", 12.5, False, True, sketchRgb, AHA_XL_CENTER, AHA_XL_CENTER)
    Call AddLineSeg(ws, "BP_R_V", 832, 42, 832, 146, sketchRgb, 1.3, "")
    Call AddLineSeg(ws, "BP_R_H", 782, 102, 892, 102, sketchRgb, 1.3, "")
    Call AddLineSeg(ws, "BP_R_D", 798, 102, 832, 54, topBarRgb, 1.8, "")
    Call AddVisualShape(ws, AHA_MSO_OVAL, "BP_ARC_R", 710, 114, 58, 38, False, 0, True, sketchRgb, 1.3, 0, "")

    ' Kotak Putih Tengah untuk Logo Resmi AHA MathLab (Rasio Persegi Rapi)
    Call AddVisualShape(ws, AHA_MSO_ROUND_RECT, "CARD_HERO_LOGO_BG", 450, 42, 60, 60, True, RGB(255, 255, 255), True, borderRgb, 1.2, 0.14, "")
    Call EnsureLogoOnSheet(ws, 453, 45, 54, 54)

    ' Judul Tengah Banner
    Set shp = AddVisualPanel(ws, "TXT_HERO_BRAND", 270, 104, 420, 38, False, 0, False, 0, 0)
    Call SetShapeTextStyled(shp, "AHA MATH LAB", 26, True, False, RGB(255, 255, 255), AHA_XL_CENTER, AHA_XL_CENTER)
    On Error Resume Next
    shp.TextFrame2.TextRange.Characters(1, 8).Font.Fill.ForeColor.RGB = goldAccent
    shp.TextFrame2.TextRange.Characters(9, 4).Font.Fill.ForeColor.RGB = RGB(255, 255, 255)

    Set shp = AddVisualPanel(ws, "TXT_HERO_SLOGAN", 270, 140, 420, 22, False, 0, False, 0, 0)
    Call SetShapeTextStyled(shp, AHA_SLOGAN, 12.5, True, False, RGB(255, 255, 255), AHA_XL_CENTER, AHA_XL_CENTER)

    Set shp = AddVisualPanel(ws, "TXT_HERO_SUB", 250, 162, 460, 20, False, 0, False, 0, 0)
    Call SetShapeTextStyled(shp, "Media Pembelajaran Matematika Interaktif", 9.5, False, False, RGB(226, 232, 240), AHA_XL_CENTER, AHA_XL_CENTER)

    ' Strip Info Pengguna & Lisensi
    userLine = "Pengguna: " & clientVal & "   |   Lisensi: " & licKeyVal & "   |   Masa Aktif: " & expVal & "   |   Status: " & statusVal & "   |   Perangkat: " & devVal
    Set shp = AddVisualShape(ws, AHA_MSO_ROUND_RECT, "BTN_HERO_USERBAR", 24, 194, 912, 26, True, infoRgb, True, borderRgb, 1.1, 0.35, "InfoPenggunaLisensi")
    Call SetShapeTextStyled(shp, userLine, 7.8, True, False, RGB(255, 255, 255), AHA_XL_CENTER, AHA_XL_CENTER)
End Sub

${splitGateToCompanionModule ? '' : buildSubCardArtworkVbaBlock()}

Private Sub BangunHeaderSubJudul(ByVal wsSub As Worksheet, ByVal subLabel As String, ByVal modName As String, ByVal clientVal As String, ByVal licKeyVal As String, ByVal expVal As String, ByVal statusVal As String, ByVal devVal As String, ByVal themeIdx As Long)
    On Error Resume Next
    Dim shp As Shape, pageTitle As String
    Dim heroRgb As Long, canvasRgb As Long, borderRgb As Long, accentRgb As Long
    If wsSub Is Nothing Then Exit Sub

    heroRgb = GetThemeColor(themeIdx, 0)
    canvasRgb = GetThemeColor(themeIdx, 3)
    borderRgb = GetThemeColor(themeIdx, 4)
    accentRgb = GetThemeColor(themeIdx, 5)

    wsSub.Unprotect Password:=AHA_PROTECT_PASSWORD
    wsSub.Tab.Color = accentRgb

    ' Jika file berasal dari Template/Upload kustom pengguna:
    ' Tampilkan banner hero, judul, bar header biru & bingkai luar persis seperti desain standar,
    ' namun JANGAN pernah menutup sel pengguna dengan kotak putih atau menimpa warna/rumus/grafik di baris 22+.
    If AHA_IS_CUSTOM_TEMPLATE Then
        Dim hasShiftMarker As Boolean, nmMarker As Name, needShift As Boolean
        Dim chkShp As Shape, lastDataRow As Long, lastDataCol As Long, frmRng As Range
        hasShiftMarker = False
        On Error Resume Next
        Set nmMarker = wsSub.Names("AHA_HDR_SHIFTED")
        If Not nmMarker Is Nothing Then hasShiftMarker = True
        Err.Clear

        If Not hasShiftMarker Then
            needShift = False
            If Application.WorksheetFunction.CountA(wsSub.Range("A1:Z21")) > 0 Then
                needShift = True
            Else
                For Each chkShp In wsSub.Shapes
                    If chkShp.Top < 316 And Left$(chkShp.Name, 4) <> "BAR_" And Left$(chkShp.Name, 5) <> "CARD_" And _
                       Left$(chkShp.Name, 4) <> "HDR_" And Left$(chkShp.Name, 4) <> "TXT_" And _
                       Left$(chkShp.Name, 3) <> "BP_" And chkShp.Name <> "BTN_BACK_DASH" Then
                        needShift = True
                        Exit For
                    End If
                Next chkShp
            End If
            If needShift Then
                wsSub.Rows("1:21").Insert Shift:=-4121
            End If
            wsSub.Names.Add Name:="AHA_HDR_SHIFTED", RefersTo:="=1", Visible:=False
            Err.Clear
        End If

        ' Hapus kotak putih penutup lama bila pernah ada pada file sebelumnya
        wsSub.Shapes("CARD_SUB_CONTAINER").Delete
        Err.Clear

        ' Rapikan area header baris 1..21 saja (baris 22+ berisi data & rumus asli pengguna tetap 100% utuh)
        wsSub.Rows("1:21").RowHeight = 15
        wsSub.Range("A1:Z21").Interior.Color = canvasRgb

        ' Bar header biru/aksen di atas area konten (persis seperti tampilan standar)
        Set shp = AddVisualShape(wsSub, AHA_MSO_ROUND_RECT, "HDR_SUB_CONTAINER", 24, 272, 912, 36, True, heroRgb, False, 0, 0, 0.04, "")
        If Not shp Is Nothing Then
            Call SetShapeTextStyled(shp, "   " & UCase$(IIf(subLabel <> "", subLabel, AHA_MOD_TITLE)), 9.5, True, False, RGB(255, 255, 255), AHA_XL_LEFT, AHA_XL_CENTER)
        End If

        ' Hero banner lengkap + logo + info lisensi + tombol <- Kembali ke Dashboard
        Call DrawSharedHeroBanner(wsSub, clientVal, licKeyVal, expVal, statusVal, devVal, True, themeIdx)

        ' Judul besar Sub Judul terpusat
        pageTitle = UCase$(IIf(modName <> "", modName & " - " & subLabel, subLabel))
        Set shp = AddVisualPanel(wsSub, "TXT_PAGE_TITLE", 24, 228, 912, 36, False, 0, False, 0, 0)
        Call SetShapeTextStyled(shp, pageTitle, 19, True, False, heroRgb, AHA_XL_CENTER, AHA_XL_CENTER)

        ' Bingkai garis luar pada area konten pengguna (baris 22+) tanpa shape penutup di atas sel
        lastDataRow = 50
        lastDataCol = 11
        If wsSub.UsedRange.Row + wsSub.UsedRange.Rows.Count - 1 > lastDataRow Then
            lastDataRow = wsSub.UsedRange.Row + wsSub.UsedRange.Rows.Count - 1
        End If
        If wsSub.UsedRange.Column + wsSub.UsedRange.Columns.Count - 1 > lastDataCol Then
            lastDataCol = wsSub.UsedRange.Column + wsSub.UsedRange.Columns.Count - 1
        End If
        Set frmRng = wsSub.Range(wsSub.Cells(22, 1), wsSub.Cells(lastDataRow, lastDataCol))
        frmRng.BorderAround LineStyle:=1, Weight:=2, Color:=borderRgb
        Err.Clear
        Exit Sub
    End If

    Call ClearManagedShapes(wsSub)

    wsSub.Range("A1:Z80").Interior.Color = canvasRgb

    ' Bingkai putih besar bersih (di belakang konten pengguna)
    Set shp = AddVisualShape(wsSub, AHA_MSO_ROUND_RECT, "CARD_SUB_CONTAINER", 24, 272, 912, 420, True, RGB(255, 255, 255), True, borderRgb, 1.6, 0.03, "")
    shp.ZOrder AHA_MSO_SEND_BACK
    Set shp = AddVisualShape(wsSub, AHA_MSO_ROUND_RECT, "HDR_SUB_CONTAINER", 24, 272, 912, 36, True, heroRgb, False, 0, 0, 0.04, "")

    ' Header banner dengan warna unik tiap sheet + tombol kembali di kanan atas bar aksen
    Call DrawSharedHeroBanner(wsSub, clientVal, licKeyVal, expVal, statusVal, devVal, True, themeIdx)

    ' Judul besar Sub Judul terpusat
    pageTitle = UCase$(IIf(modName <> "", modName & " - " & subLabel, subLabel))
    Set shp = AddVisualPanel(wsSub, "TXT_PAGE_TITLE", 24, 228, 912, 36, False, 0, False, 0, 0)
    Call SetShapeTextStyled(shp, pageTitle, 19, True, False, heroRgb, AHA_XL_CENTER, AHA_XL_CENTER)
End Sub

Public Sub BangunDashboardInteraktif()
    On Error Resume Next
    Dim wsDash As Worksheet, wsSub As Worksheet
    Dim spec As String, items() As String, parts() As String
    Dim i As Long, idxMatch As Long, totalCount As Long
    Dim tabName As String, subLabel As String, modName As String, macroTarget As String
    Dim matchedTabs() As String, matchedLabels() As String, matchedMods() As String, matchedMacros() As String
    Dim clientVal As String, licKeyVal As String, expVal As String, statusVal As String, modeLabel As String, devVal As String
    Dim shp As Shape, pageTitle As String, artKey As String
    Dim numRows As Long, colsPerRow As Long, cardW As Double, cardH As Double, gapX As Double, gapY As Double
    Dim rowCountItems As Long, startX As Double, cardX As Double, cardY As Double
    Dim r As Long, c As Long, drawerTop As Double, drawerH As Double
    Dim actTop As Double, actBtnW As Double, actGap As Double, footerTop As Double
    Dim heroRgb As Long, canvasRgb As Long, borderRgb As Long
    Dim cardTop As Long, cardAcc As Long

    On Error Resume Next
    ThisWorkbook.Unprotect Password:=AHA_PROTECT_PASSWORD
    Set wsDash = ThisWorkbook.Worksheets(AHA_DASHBOARD_SHEET)
    Err.Clear
    If wsDash Is Nothing Then
        Set wsDash = ThisWorkbook.Worksheets.Add(Before:=ThisWorkbook.Worksheets(1))
        wsDash.Name = AHA_DASHBOARD_SHEET
    End If
    If wsDash Is Nothing Then Exit Sub

    heroRgb = GetThemeColor(0, 0)
    canvasRgb = GetThemeColor(0, 3)
    borderRgb = GetThemeColor(0, 4)
    Call GetSessionDisplayInfo(clientVal, licKeyVal, expVal, statusVal, modeLabel, devVal)

    spec = GetSubTabsSpec()
    items = Split(spec, ";;")
    totalCount = 0
    ReDim matchedTabs(1 To 1)
    ReDim matchedLabels(1 To 1)
    ReDim matchedMods(1 To 1)
    ReDim matchedMacros(1 To 1)

    For i = LBound(items) To UBound(items)
        parts = Split(items(i), "|")
        If UBound(parts) >= 1 Then
            totalCount = totalCount + 1
            ReDim Preserve matchedTabs(1 To totalCount)
            ReDim Preserve matchedLabels(1 To totalCount)
            ReDim Preserve matchedMods(1 To totalCount)
            ReDim Preserve matchedMacros(1 To totalCount)
            matchedTabs(totalCount) = Trim$(parts(0))
            matchedLabels(totalCount) = Trim$(parts(1))
            matchedMods(totalCount) = IIf(UBound(parts) >= 2 And Trim$(parts(2)) <> "", Trim$(parts(2)), AHA_MOD_TITLE)
            If totalCount <= ${resolvedTabs.length} Then
                matchedMacros(totalCount) = "BukaSub" & totalCount
            Else
                matchedMacros(totalCount) = "BukaSheetDariTombol"
            End If
        End If
    Next i

    ThisWorkbook.Unprotect Password:=AHA_PROTECT_PASSWORD
    wsDash.Unprotect Password:=AHA_PROTECT_PASSWORD
    wsDash.Visible = AHA_XL_VISIBLE
    Err.Clear
    wsDash.Tab.Color = heroRgb
    Err.Clear
    wsDash.Activate
    ActiveWindow.DisplayGridlines = False
    wsDash.DisplayPageBreaks = False
    ActiveWindow.Zoom = 88
    wsDash.Range("A1:Z90").ClearContents
    wsDash.Range("A1:Z90").Interior.Color = canvasRgb
    wsDash.Range("A1:Z90").Font.Color = canvasRgb
    Call ClearManagedShapes(wsDash)

    ' --- 1. HERO BANNER HIJAU WEBSITE + INFO STRIP ---
    Call DrawSharedHeroBanner(wsDash, clientVal, licKeyVal, expVal, statusVal, devVal, False, 0)

    ' --- 2. JUDUL UTAMA MODUL ---
    pageTitle = UCase$(AHA_MOD_HIERARCHY)
    Set shp = AddVisualPanel(wsDash, "TXT_PAGE_TITLE", 24, 228, 912, 36, False, 0, False, 0, 0)
    Call SetShapeTextStyled(shp, pageTitle, 20, True, False, heroRgb, AHA_XL_CENTER, AHA_XL_CENTER)

    ' --- 3. WADAH KARTU SUB JUDUL (4 KOLOM PER BARIS) ---
    drawerTop = 272
    colsPerRow = 4
    cardW = 206
    cardH = 176
    gapX = 18
    gapY = 20

    If totalCount > 0 Then
        numRows = Int((totalCount + colsPerRow - 1) / colsPerRow)
    Else
        numRows = 1
    End If
    drawerH = 38 + 20 + (numRows * cardH) + ((numRows - 1) * gapY) + 20

    Call AddVisualShape(wsDash, AHA_MSO_ROUND_RECT, "CARD_MOD_DRAWER", 24, drawerTop, 912, drawerH, True, RGB(255, 255, 255), True, borderRgb, 1.4, 0.03, "")
    Call AddVisualShape(wsDash, AHA_MSO_ROUND_RECT, "HDR_MOD_DRAWER", 24, drawerTop, 912, 38, True, RGB(3, 56, 42), False, 0, 0, 0.03, "")
    Set shp = AddVisualPanel(wsDash, "TXT_DRAWER_HDR", 38, drawerTop + 5, 884, 28, False, 0, False, 0, 0)
    Call SetShapeTextStyled(shp, "Modul Induk: " & AHA_MOD_TITLE & "   |   Kategori: " & AHA_MOD_CATEGORY & "   |   Klik Sub Judul untuk membuka sheet:", 9.5, True, False, RGB(255, 255, 255), AHA_XL_LEFT, AHA_XL_CENTER)

    For idxMatch = 1 To totalCount
        r = Int((idxMatch - 1) / colsPerRow)
        c = (idxMatch - 1) Mod colsPerRow

        rowCountItems = totalCount - (r * colsPerRow)
        If rowCountItems > colsPerRow Then rowCountItems = colsPerRow
        startX = 24 + ((912 - ((rowCountItems * cardW) + ((rowCountItems - 1) * gapX))) / 2)

        cardX = startX + (c * (cardW + gapX))
        cardY = drawerTop + 38 + 20 + (r * (cardH + gapY))
        tabName = matchedTabs(idxMatch)
        subLabel = matchedLabels(idxMatch)
        modName = matchedMods(idxMatch)
        macroTarget = matchedMacros(idxMatch)
        artKey = DetectSubCardArtKey(subLabel, modName)

        ' Ambil warna unik tiap sheet Sub Judul agar kartu & sheet selaras
        cardTop = GetThemeColor(idxMatch, 1)
        cardAcc = GetThemeColor(idxMatch, 5)

        ' Aksen sudut diagonal di belakang kartu
        Set shp = AddVisualShape(wsDash, AHA_MSO_ROUND_RECT, "ACC_SUB_TL_" & idxMatch, cardX - 6, cardY - 6, 92, 46, True, cardTop, False, 0, 0, 0.2, macroTarget)
        shp.AlternativeText = tabName
        Set shp = AddVisualShape(wsDash, AHA_MSO_ROUND_RECT, "ACC_SUB_BR_" & idxMatch, cardX + cardW - 86, cardY + cardH - 40, 92, 46, True, cardTop, False, 0, 0, 0.2, macroTarget)
        shp.AlternativeText = tabName

        ' Kartu putih utama Sub Judul
        Set shp = AddVisualShape(wsDash, AHA_MSO_ROUND_RECT, "SUB_CARD_" & idxMatch, cardX, cardY, cardW, cardH, True, RGB(255, 255, 255), True, cardAcc, IIf(idxMatch = 1, 2.2, 1.6), 0.09, macroTarget)
        shp.AlternativeText = tabName

        ' Ilustrasi vektor sesuai nama Sub Judul
        Call DrawSubJudulCardArtwork(wsDash, artKey, cardAcc, cardX, cardY, macroTarget, tabName, idxMatch)

        ' Judul Sub Judul
        Set shp = AddVisualShape(wsDash, AHA_MSO_RECT, "SUB_LBL_" & idxMatch, cardX + 8, cardY + 102, cardW - 16, 34, False, 0, False, 0, 0, 0, macroTarget)
        shp.AlternativeText = tabName
        Call SetShapeTextStyled(shp, subLabel, 9.5, True, False, RGB(15, 23, 42), AHA_XL_CENTER, AHA_XL_CENTER)

        ' Tombol Buka Sheet -> sesuai warna sheet tujuan
        Call AddDashboardActionButton(wsDash, "BTN_OPEN_SUB_" & idxMatch, cardX + 18, cardY + 140, cardW - 36, 26, "Buka Sheet ->", macroTarget, tabName, cardAcc)

        ' Bangun header & bingkai kosong dengan warna unik pada setiap sheet Sub Judul
        Set wsSub = ThisWorkbook.Worksheets(tabName)
        If Not wsSub Is Nothing Then
            Call BangunHeaderSubJudul(wsSub, subLabel, modName, clientVal, licKeyVal, expVal, statusVal, devVal, idxMatch)
        End If
    Next idxMatch

    ' --- 4. BAR TOMBOL AKSI UTAMA (Admin: Mode User & Kunci | Pengguna Lisensi: Ganti Lisensi & Kunci) ---
    actTop = drawerTop + drawerH + 16
    actGap = 16
    actBtnW = 448
    If gAdminEditMode Or gSessionAccessMode = "ADMIN" Then
        Call AddDashboardActionButton(wsDash, "BTN_ACT_USER", 24, actTop, actBtnW, 30, "Mode User", "KunciSheetModeUser", "", RGB(6, 78, 59))
        Call AddDashboardActionButton(wsDash, "BTN_ACT_LOCK", 24 + (actBtnW + actGap), actTop, actBtnW, 30, "Kunci", "KunciDanTampilkanGerbang", "", RGB(185, 28, 28))
    Else
        Call AddDashboardActionButton(wsDash, "BTN_ACT_VERIFY", 24, actTop, actBtnW, 30, "Ganti Lisensi", "GantiLisensi", "", RGB(5, 150, 105))
        Call AddDashboardActionButton(wsDash, "BTN_ACT_LOCK", 24 + (actBtnW + actGap), actTop, actBtnW, 30, "Kunci", "KunciDanTampilkanGerbang", "", RGB(185, 28, 28))
    End If

    ' --- 5. FOOTER TANGGAL | BADGE MODE | JAM DIGITAL ---
    footerTop = actTop + 42
    Call AddVisualShape(wsDash, AHA_MSO_ROUND_RECT, "CARD_FOOTER_BAR", 24, footerTop, 912, 30, True, RGB(209, 250, 229), True, borderRgb, 1.2, 0.25, "")

    Set shp = AddVisualPanel(wsDash, "TXT_FOOTER_DATE", 40, footerTop + 3, 250, 24, False, 0, False, 0, 0)
    Call SetShapeTextStyled(shp, FormatTanggalIndo(Now), 9, True, False, heroRgb, AHA_XL_LEFT, AHA_XL_CENTER)

    Set shp = AddVisualShape(wsDash, AHA_MSO_ROUND_RECT, "BADGE_FOOTER_MODE", 365, footerTop + 4, 230, 22, True, IIf(gAdminEditMode Or gSessionAccessMode = "ADMIN", RGB(245, 176, 45), IIf(gSessionAccessMode = "LICENSE", RGB(5, 150, 105), RGB(100, 116, 139))), False, 0, 0, 0.35, IIf(gAdminEditMode Or gSessionAccessMode = "ADMIN", "InfoModeAktif", IIf(gSessionAccessMode = "LICENSE", "InfoPenggunaLisensi", "BukaModeEditAdmin")))
    Call SetShapeTextStyled(shp, modeLabel, 8.5, True, False, IIf(gAdminEditMode Or gSessionAccessMode = "ADMIN", RGB(15, 23, 42), RGB(255, 255, 255)), AHA_XL_CENTER, AHA_XL_CENTER)

    Set shp = AddVisualPanel(wsDash, "TXT_FOOTER_CLOCK", 670, footerTop + 3, 250, 24, False, 0, False, 0, 0)
    Call SetShapeTextStyled(shp, Format$(Now, "hh:nn:ss"), 9.5, True, False, heroRgb, AHA_XL_RIGHT, AHA_XL_CENTER)

    wsDash.Activate
    wsDash.Range("A1").Select
    ActiveWindow.ScrollRow = 1
    ActiveWindow.ScrollColumn = 1
    If gSessionAccessMode = "ADMIN" Or gSessionAccessMode = "LICENSE" Then
        Call MulaiJamDigital
    End If
End Sub

Public Function VerifikasiLisensiKey(ByVal candidateKey As String, Optional ByVal showSuccess As Boolean = True, Optional ByVal showFailure As Boolean = True) As Boolean
    Dim wsCtrl As Worksheet, wsDash As Worksheet, wsGate As Worksheet, ws As Worksheet
    Dim licKey As String, devId As String, devName As String
    Dim http As Object, reqUrl As String, respText As String, st As String
    Dim clientVal As String, expVal As String

    gLastVerifyErr = ""
    gLastVerifyStatus = ""
    licKey = UCase$(Trim$(candidateKey))
    If licKey = "" Then
        gLastVerifyErr = "Kode Lisensi belum diisi."
        gLastVerifyStatus = "INVALID"
        VerifikasiLisensiKey = False
        Exit Function
    End If

    Dim prefErr As String
    If Not ValidateLicensePrefixMatch(licKey, prefErr) Then
        gLastVerifyErr = prefErr
        gLastVerifyStatus = "PREFIX_MISMATCH"
        If showFailure Then
            MsgBox gLastVerifyErr, vbExclamation, "AHA MATH LAB - Prefix Tidak Cocok"
        End If
        VerifikasiLisensiKey = False
        Exit Function
    End If

    If Trim$(AHA_GAS_URL) = "" Then
        gLastVerifyErr = "URL server Apps Script belum dikonfigurasi pada modul VBA ini. Gunakan Login Admin jika ingin mengedit."
        gLastVerifyStatus = "NET_ERR"
        If showFailure Then
            MsgBox gLastVerifyErr, vbExclamation, "AHA MATH LAB"
        End If
        VerifikasiLisensiKey = False
        Exit Function
    End If

    Set wsCtrl = GetControlSheet()
    devId = GetDeviceId()
    devName = Environ$("COMPUTERNAME")
    Dim keyPrefixPart As String
    keyPrefixPart = Trim$(Split(licKey, "-")(0))
    reqUrl = AHA_GAS_URL & "?action=verify&key=" & licKey & _
             "&dev_id=" & devId & "&dev_name=" & devName & "&lab=" & AHA_LAB_ID & _
             "&module_code=" & AHA_MODULE_CODE & "&prefix=" & keyPrefixPart

    On Error GoTo ErrNet
    Set http = CreateObject("MSXML2.ServerXMLHTTP.6.0")
    http.Open "GET", reqUrl, False
    http.setTimeouts 8000, 8000, 12000, 12000
    http.Send
    respText = http.responseText
    st = UCase$(JsonGetField(respText, "status"))
    gLastVerifyStatus = st

    If st = "VALID" Then
        clientVal = JsonGetField(respText, "nama_klien")
        expVal = JsonGetField(respText, "expired_date")

        On Error Resume Next
        ThisWorkbook.Unprotect Password:=AHA_PROTECT_PASSWORD
        Set wsDash = ThisWorkbook.Worksheets(AHA_DASHBOARD_SHEET)
        If Not wsDash Is Nothing Then wsDash.Visible = AHA_XL_VISIBLE

        If Not wsCtrl Is Nothing Then
            wsCtrl.Unprotect Password:=AHA_PROTECT_PASSWORD
            wsCtrl.Range("B5").Value = licKey
            If clientVal <> "" Then wsCtrl.Range("B6").Value = clientVal
            wsCtrl.Range("B7").Value = expVal
            wsCtrl.Range("B8").Value = devId
            wsCtrl.Range("B9").Value = "VALID"
            wsCtrl.Range("B10").Value = Format$(Now, "yyyy-mm-dd hh:nn:ss")
            wsCtrl.Range("A13").Value = "OFFLINE_GRACE_DAYS": wsCtrl.Range("B13").Value = CStr(AHA_OFFLINE_GRACE_DAYS)
            wsCtrl.Range("A14").Value = "ANTI_TAMPER_HASH": wsCtrl.Range("B14").Value = ComputeTamperSignature(licKey, devId, expVal)
            wsCtrl.Protect Password:=AHA_PROTECT_PASSWORD
            wsCtrl.Visible = AHA_XL_VERY_HIDDEN
        End If
        Err.Clear
        On Error GoTo ErrNet

        gAdminEditMode = False
        gSessionAccessMode = "LICENSE"

        Dim spec As String, items() As String, parts() As String, i As Long
        spec = GetSubTabsSpec()
        items = Split(spec, ";;")
        For i = LBound(items) To UBound(items)
            parts = Split(items(i), "|")
            If UBound(parts) >= 0 Then
                On Error Resume Next
                Set ws = ThisWorkbook.Worksheets(Trim$(parts(0)))
                If Not ws Is Nothing Then ws.Visible = AHA_XL_VISIBLE
                On Error GoTo ErrNet
            End If
        Next i

        Call BangunDashboardInteraktif

        On Error Resume Next
        Set wsGate = ThisWorkbook.Worksheets(AHA_GATE_SHEET)
        If Not wsGate Is Nothing Then wsGate.Visible = AHA_XL_VERY_HIDDEN
        Application.DisplayFormulaBar = True
        On Error GoTo ErrNet

        Call TerapkanModePenggunaLisensi

        If showSuccess Then
            MsgBox "Lisensi VALID untuk " & AHA_MOD_TITLE & vbCrLf & _
                   "Klien      : " & IIf(clientVal <> "", clientVal, "-") & vbCrLf & _
                   "Masa Aktif : " & IIf(expVal <> "", expVal, "Selamanya") & vbCrLf & _
                   "Mode Akses : Pengguna Lisensi (Proteksi Rumus + Anti-Salin Aktif)", vbInformation, "AHA MATH LAB"
        End If
        VerifikasiLisensiKey = True
        Exit Function
    Else
        On Error Resume Next
        ThisWorkbook.Unprotect Password:=AHA_PROTECT_PASSWORD
        Set wsGate = ThisWorkbook.Worksheets(AHA_GATE_SHEET)
        If Not wsGate Is Nothing Then wsGate.Visible = AHA_XL_VISIBLE
        If Not wsCtrl Is Nothing Then
            wsCtrl.Unprotect Password:=AHA_PROTECT_PASSWORD
            wsCtrl.Range("B9").Value = IIf(st <> "", st, "REVOKED")
            wsCtrl.Range("B14").Value = ""
            wsCtrl.Protect Password:=AHA_PROTECT_PASSWORD
            wsCtrl.Visible = AHA_XL_VERY_HIDDEN
        End If
        ThisWorkbook.Protect Password:=AHA_PROTECT_PASSWORD, Structure:=True, Windows:=False
        Err.Clear
        On Error GoTo ErrNet
        gLastVerifyErr = "Verifikasi lisensi gagal (" & st & "): " & JsonGetField(respText, "message")
        If showFailure Then
            MsgBox gLastVerifyErr & vbCrLf & _
                   "Workbook tetap terkunci. Hubungi admin atau gunakan Login Admin.", vbCritical, "AHA MATH LAB"
        End If
        VerifikasiLisensiKey = False
        Exit Function
    End If

ErrNet:
    gLastVerifyStatus = "NET_ERR"
    gLastVerifyErr = "Tidak dapat menghubungi server lisensi. Periksa koneksi internet Anda. (" & Err.Description & ")"
    If showFailure Then
        MsgBox "Tidak dapat menghubungi server lisensi. Periksa koneksi internet Anda." & vbCrLf & Err.Description, vbCritical, "AHA MATH LAB"
    End If
    VerifikasiLisensiKey = False
End Function

Public Function VerifikasiLisensiSheet(Optional ByVal showSuccess As Boolean = True) As Boolean
    Dim wsCtrl As Worksheet, licKey As String
    Set wsCtrl = GetControlSheet()
    licKey = Trim$(CStr(wsCtrl.Range("B5").Value))
    If licKey = "" Then
        If showSuccess Then Call ProsesAktivasiLisensi
        VerifikasiLisensiSheet = (gSessionAccessMode = "LICENSE")
        Exit Function
    End If
    VerifikasiLisensiSheet = VerifikasiLisensiKey(licKey, showSuccess)
End Function

Private Function GetGasUrl() As String
    Dim wsCtrl As Worksheet, u As String
    On Error Resume Next
    Set wsCtrl = GetControlSheet()
    If Not wsCtrl Is Nothing Then u = Trim$(CStr(wsCtrl.Range("B11").Value))
    If u = "" Then u = Trim$(AHA_GAS_URL)
    GetGasUrl = u
End Function

Public Function CekPasswordAdmin(ByVal pwd As String, Optional ByVal uname As String = "") As Boolean
    Dim p As String, u As String, gasUrl As String, http As Object, body As String, res As String
    p = Trim$(pwd)
    If p = "" Then Exit Function
    If p = AHA_PROTECT_PASSWORD Then
        CekPasswordAdmin = True
        Exit Function
    End If
    u = Trim$(uname)
    If u = "" Then u = "superadmin"
    gasUrl = GetGasUrl()
    If gasUrl <> "" And Left$(LCase$(gasUrl), 4) = "http" Then
        On Error Resume Next
        Set http = CreateObject("MSXML2.ServerXMLHTTP.6.0")
        If Not http Is Nothing Then
            http.Open "POST", gasUrl, False
            http.setRequestHeader "Content-Type", "application/json"
            body = "{""action"":""login"",""username"":""" & Replace(u, """", "") & """,""password"":""" & Replace(p, """", "") & """}"
            http.Send body
            res = LCase$(CStr(http.responseText))
            If InStr(res, """success"":true") > 0 Then
                CekPasswordAdmin = True
                Exit Function
            End If
        End If
    End If
    CekPasswordAdmin = False
End Function

Public Sub TerapkanAksesAdminPenuh(ByVal showMsg As Boolean)
    Dim spec As String, items() As String, parts() As String, i As Long
    Dim ws As Worksheet, wsDash As Worksheet, wsGate As Worksheet

    gAdminEditMode = True
    gSessionAccessMode = "ADMIN"

    On Error Resume Next
    Application.DisplayFormulaBar = True
    ThisWorkbook.Unprotect Password:=AHA_PROTECT_PASSWORD
    Call HideUnblockSheetIfPresent

    Set wsDash = ThisWorkbook.Worksheets(AHA_DASHBOARD_SHEET)
    If Not wsDash Is Nothing Then
        wsDash.Visible = AHA_XL_VISIBLE
        wsDash.Unprotect Password:=AHA_PROTECT_PASSWORD
        wsDash.EnableSelection = AHA_XL_NO_RESTRICTIONS
    End If

    spec = GetSubTabsSpec()
    items = Split(spec, ";;")
    For i = LBound(items) To UBound(items)
        parts = Split(items(i), "|")
        If UBound(parts) >= 0 Then
            Set ws = ThisWorkbook.Worksheets(Trim$(parts(0)))
            If Not ws Is Nothing Then
                ws.Visible = AHA_XL_VISIBLE
                ws.Unprotect Password:=AHA_PROTECT_PASSWORD
                ws.EnableSelection = AHA_XL_NO_RESTRICTIONS
            End If
        End If
    Next i

    Call BangunDashboardInteraktif

    Set wsGate = ThisWorkbook.Worksheets(AHA_GATE_SHEET)
    If Not wsGate Is Nothing Then wsGate.Visible = AHA_XL_VERY_HIDDEN

    If showMsg Then
        MsgBox "Mode Edit Admin AKTIF." & vbCrLf & _
               "Anda bebas mengubah Dashboard, rumus, desain, dan seluruh sheet Sub Judul.", vbInformation, "AHA MATH LAB"
    End If
End Sub

Public Sub MasukModeAdminLangsung()
    Call TerapkanAksesAdminPenuh(False)
End Sub

Public Sub BukaModeEditAdmin()
    On Error Resume Next
    Dim wsGate As Worksheet
    Call HentikanJamDigital
    ThisWorkbook.Unprotect Password:=AHA_PROTECT_PASSWORD
    Set wsGate = GetOrCreateGateSheet()
    If wsGate Is Nothing Then Exit Sub
    wsGate.Visible = AHA_XL_VISIBLE
    If wsGate.Shapes.Count < 4 Or Trim$(CStr(wsGate.Range("B18").Value)) = "" Then
        Call BangunGerbangAkses
        Set wsGate = GetOrCreateGateSheet()
        ThisWorkbook.Unprotect Password:=AHA_PROTECT_PASSWORD
    End If
    wsGate.Visible = AHA_XL_VISIBLE
    wsGate.Activate
    Call TampilkanPanelAdmin
    ThisWorkbook.Protect Password:=AHA_PROTECT_PASSWORD, Structure:=True, Windows:=False
End Sub

Public Sub TerapkanModePenggunaLisensi()
    Dim spec As String, items() As String, parts() As String, i As Long
    Dim ws As Worksheet, wsDash As Worksheet, wsGate As Worksheet
    On Error Resume Next
    gAdminEditMode = False
    gSessionAccessMode = "LICENSE"

    ThisWorkbook.Unprotect Password:=AHA_PROTECT_PASSWORD
    Call HideUnblockSheetIfPresent

    Set wsDash = ThisWorkbook.Worksheets(AHA_DASHBOARD_SHEET)
    If Not wsDash Is Nothing Then
        wsDash.Visible = AHA_XL_VISIBLE
        wsDash.Protect Password:=AHA_PROTECT_PASSWORD, DrawingObjects:=True, Contents:=True, Scenarios:=True, UserInterfaceOnly:=True, AllowFormattingCells:=False
        wsDash.EnableSelection = AHA_XL_UNLOCKED_CELLS
    End If

    spec = GetSubTabsSpec()
    items = Split(spec, ";;")
    For i = LBound(items) To UBound(items)
        parts = Split(items(i), "|")
        If UBound(parts) >= 0 Then
            Set ws = ThisWorkbook.Worksheets(Trim$(parts(0)))
            If Not ws Is Nothing Then
                ws.Visible = AHA_XL_VISIBLE
                Call TerapkanProteksiRumusSheet(ws)
            End If
        End If
    Next i

    Set wsGate = ThisWorkbook.Worksheets(AHA_GATE_SHEET)
    If Not wsGate Is Nothing Then wsGate.Visible = AHA_XL_VERY_HIDDEN

    ThisWorkbook.Protect Password:=AHA_PROTECT_PASSWORD, Structure:=True, Windows:=False
End Sub

Public Sub KunciSheetModeUser()
    Call TerapkanModePenggunaLisensi
    Call BangunDashboardInteraktif
    Call TerapkanModePenggunaLisensi
    MsgBox "Mode Pengguna Lisensi aktif. Pengguna hanya dapat mengakses Dashboard dan area input yang dibuka Admin; struktur & rumus terlindungi.", vbInformation, "AHA MATH LAB"
End Sub

Public Sub InfoSheetKanonik()
    Dim wsCtrl As Worksheet, licVal As String
    On Error Resume Next
    Set wsCtrl = GetControlSheet()
    licVal = Trim$(CStr(wsCtrl.Range("B5").Value))
    MsgBox "Modul   : " & AHA_MOD_TITLE & vbCrLf & _
           "Lisensi : " & IIf(licVal <> "", licVal, "-") & vbCrLf & _
           "Mode    : " & IIf(gAdminEditMode, "Admin (Akses Penuh)", "Pengguna Lisensi (Terbatas)") & vbCrLf & _
           "Versi   : " & AHA_APP_VERSION & " (AHA MATH LAB - " & AHA_SLOGAN & ")", vbInformation, "Info Modul"
End Sub
`;
  return compactVbaLines(rawVba, 7);
}

function buildInteractiveGateUserFormCode(
  moduleTitle: string,
  defaultLicenseKey: string
): string {
  const safeModTitle = escapeVbaString(moduleTitle || 'Modul Interaktif');
  const safeSlogan = escapeVbaString(OFFICIAL_SLOGAN);
  const safeLic = escapeVbaString((defaultLicenseKey || '').trim().toUpperCase());
  return `Option Explicit
Private mIsLarge As Boolean
Private mMode As String
Private mSavedLic As String
Private mInitialized As Boolean
Private mLblHdrBg As MSForms.Label
Private mImgLogo As MSForms.Image
Private mLblLogoBadge As MSForms.Label
Private mLblBrand As MSForms.Label
Private mLblSlogan As MSForms.Label
Private WithEvents mBtnTabLic As MSForms.CommandButton
Private WithEvents mBtnTabAdm As MSForms.CommandButton
Private mLblCardBg As MSForms.Label
Private mLblModeBadge As MSForms.Label
Private mLblPrompt As MSForms.Label
Private mTxtInput As MSForms.TextBox
Private WithEvents mChkShowPwd As MSForms.CheckBox
Private mLblStatus As MSForms.Label
Private WithEvents mBtnSubmit As MSForms.CommandButton
Private WithEvents mBtnClose As MSForms.CommandButton
Private WithEvents mBtnResize As MSForms.CommandButton
Private mLblHint As MSForms.Label

Private Sub ApplyFormScale(ByVal z As Long)
    On Error Resume Next
    Dim chromeW As Double, chromeH As Double
    chromeW = Me.Width - Me.InsideWidth
    chromeH = Me.Height - Me.InsideHeight
    If chromeW < 10 Then chromeW = 16
    If chromeH < 24 Then chromeH = 34
    Me.Zoom = z
    Me.Width = Int(460 * (z / 100#)) + chromeW
    Me.Height = Int(368 * (z / 100#)) + chromeH
    If Not mLblHdrBg Is Nothing Then mLblHdrBg.Width = 540
End Sub

Private Sub BuildInteractiveControls()
    On Error Resume Next
    If mInitialized Then Exit Sub
    mInitialized = True
    Me.Caption = "AHA MATH LAB - Gerbang Akses Interaktif"
    Me.BackColor = &HF4FBF6
    Me.StartUpPosition = 1

    Set mLblHdrBg = Me.Controls.Add("Forms.Label.1", "lblHdrBg")
    mLblHdrBg.Left = 0: mLblHdrBg.Top = 0: mLblHdrBg.Width = 540: mLblHdrBg.Height = 84
    mLblHdrBg.BackColor = &H3B4E06: mLblHdrBg.Caption = ""

    Set mImgLogo = Me.Controls.Add("Forms.Image.1", "imgLogo")
    mImgLogo.Left = 20: mImgLogo.Top = 14: mImgLogo.Width = 56: mImgLogo.Height = 56
    mImgLogo.BackColor = &HFFFFFF: mImgLogo.PictureSizeMode = 3

    Set mLblLogoBadge = Me.Controls.Add("Forms.Label.1", "lblLogoBadge")
    mLblLogoBadge.Left = 20: mLblLogoBadge.Top = 28: mLblLogoBadge.Width = 56: mLblLogoBadge.Height = 28
    mLblLogoBadge.BackStyle = 0: mLblLogoBadge.Caption = "AHA"
    mLblLogoBadge.ForeColor = &H3B4E06: mLblLogoBadge.TextAlign = 2
    mLblLogoBadge.Font.Name = "Segoe UI": mLblLogoBadge.Font.Size = 13: mLblLogoBadge.Font.Bold = True

    Set mLblBrand = Me.Controls.Add("Forms.Label.1", "lblBrand")
    mLblBrand.Left = 88: mLblBrand.Top = 14: mLblBrand.Width = 340: mLblBrand.Height = 26
    mLblBrand.BackStyle = 0: mLblBrand.Caption = "AHA MATH LAB"
    mLblBrand.ForeColor = &H2DB0F5: mLblBrand.Font.Name = "Segoe UI": mLblBrand.Font.Size = 16: mLblBrand.Font.Bold = True

    Set mLblSlogan = Me.Controls.Add("Forms.Label.1", "lblSlogan")
    mLblSlogan.Left = 88: mLblSlogan.Top = 42: mLblSlogan.Width = 346: mLblSlogan.Height = 32: mLblSlogan.WordWrap = True
    mLblSlogan.BackStyle = 0: mLblSlogan.Caption = "${safeSlogan}  -  ${safeModTitle}"
    mLblSlogan.ForeColor = &HFFFFFF: mLblSlogan.Font.Name = "Segoe UI": mLblSlogan.Font.Size = 8.5

    Set mBtnTabLic = Me.Controls.Add("Forms.CommandButton.1", "btnTabLic")
    mBtnTabLic.Left = 24: mBtnTabLic.Top = 98: mBtnTabLic.Width = 202: mBtnTabLic.Height = 32
    mBtnTabLic.Caption = "Aktivasi Lisensi": mBtnTabLic.BackColor = &H699605: mBtnTabLic.ForeColor = &HFFFFFF
    mBtnTabLic.Font.Name = "Segoe UI": mBtnTabLic.Font.Size = 9.5: mBtnTabLic.Font.Bold = True

    Set mBtnTabAdm = Me.Controls.Add("Forms.CommandButton.1", "btnTabAdm")
    mBtnTabAdm.Left = 234: mBtnTabAdm.Top = 98: mBtnTabAdm.Width = 202: mBtnTabAdm.Height = 32
    mBtnTabAdm.Caption = "Login Admin": mBtnTabAdm.BackColor = &HE2EFE7: mBtnTabAdm.ForeColor = &H3B4E06
    mBtnTabAdm.Font.Name = "Segoe UI": mBtnTabAdm.Font.Size = 9.5: mBtnTabAdm.Font.Bold = True

    Set mLblCardBg = Me.Controls.Add("Forms.Label.1", "lblCardBg")
    mLblCardBg.Left = 24: mLblCardBg.Top = 138: mLblCardBg.Width = 412: mLblCardBg.Height = 132
    mLblCardBg.BackColor = &HFFFFFF: mLblCardBg.BorderStyle = 1: mLblCardBg.BorderColor = &H94D3B5: mLblCardBg.Caption = ""

    Set mLblModeBadge = Me.Controls.Add("Forms.Label.1", "lblModeBadge")
    mLblModeBadge.Left = 38: mLblModeBadge.Top = 148: mLblModeBadge.Width = 384: mLblModeBadge.Height = 18
    mLblModeBadge.BackStyle = 0: mLblModeBadge.Caption = "MODE PENGGUNA LISENSI"
    mLblModeBadge.ForeColor = &H699605: mLblModeBadge.Font.Name = "Segoe UI": mLblModeBadge.Font.Size = 8: mLblModeBadge.Font.Bold = True

    Set mLblPrompt = Me.Controls.Add("Forms.Label.1", "lblPrompt")
    mLblPrompt.Left = 38: mLblPrompt.Top = 166: mLblPrompt.Width = 384: mLblPrompt.Height = 28: mLblPrompt.WordWrap = True
    mLblPrompt.BackStyle = 0
    mLblPrompt.Caption = "Masukkan Kode Lisensi resmi Anda untuk membuka Dashboard dan sheet Sub Judul:"
    mLblPrompt.ForeColor = &H334155: mLblPrompt.Font.Name = "Segoe UI": mLblPrompt.Font.Size = 8.5

    Set mTxtInput = Me.Controls.Add("Forms.TextBox.1", "txtInput")
    mTxtInput.Left = 38: mTxtInput.Top = 198: mTxtInput.Width = 384: mTxtInput.Height = 28
    mTxtInput.Font.Name = "Segoe UI": mTxtInput.Font.Size = 10.5
    mTxtInput.SpecialEffect = 2
    mTxtInput.Text = "${safeLic}"

    Set mChkShowPwd = Me.Controls.Add("Forms.CheckBox.1", "chkShowPwd")
    mChkShowPwd.Left = 38: mChkShowPwd.Top = 232: mChkShowPwd.Width = 190: mChkShowPwd.Height = 18
    mChkShowPwd.BackStyle = 0: mChkShowPwd.Caption = "Tampilkan password"
    mChkShowPwd.ForeColor = &H334155: mChkShowPwd.Font.Name = "Segoe UI": mChkShowPwd.Font.Size = 8.5
    mChkShowPwd.Visible = False

    Set mLblStatus = Me.Controls.Add("Forms.Label.1", "lblStatus")
    mLblStatus.Left = 38: mLblStatus.Top = 234: mLblStatus.Width = 384: mLblStatus.Height = 28: mLblStatus.WordWrap = True
    mLblStatus.BackStyle = 0: mLblStatus.Caption = "Siap diverifikasi."
    mLblStatus.ForeColor = &H699605: mLblStatus.Font.Name = "Segoe UI": mLblStatus.Font.Size = 8.5: mLblStatus.Font.Bold = True

    Set mBtnSubmit = Me.Controls.Add("Forms.CommandButton.1", "btnSubmit")
    mBtnSubmit.Left = 24: mBtnSubmit.Top = 282: mBtnSubmit.Width = 264: mBtnSubmit.Height = 36
    mBtnSubmit.Caption = "Aktifkan & Buka Workbook": mBtnSubmit.BackColor = &H699605: mBtnSubmit.ForeColor = &HFFFFFF
    mBtnSubmit.Font.Name = "Segoe UI": mBtnSubmit.Font.Size = 10: mBtnSubmit.Font.Bold = True: mBtnSubmit.Default = True

    Set mBtnClose = Me.Controls.Add("Forms.CommandButton.1", "btnClose")
    mBtnClose.Left = 298: mBtnClose.Top = 282: mBtnClose.Width = 138: mBtnClose.Height = 36
    mBtnClose.Caption = "Batal": mBtnClose.BackColor = &HF0E8E2: mBtnClose.ForeColor = &H554133
    mBtnClose.Font.Name = "Segoe UI": mBtnClose.Font.Size = 9.5: mBtnClose.Font.Bold = True: mBtnClose.Cancel = True

    Set mBtnResize = Me.Controls.Add("Forms.CommandButton.1", "btnResize")
    mBtnResize.Left = 24: mBtnResize.Top = 328: mBtnResize.Width = 186: mBtnResize.Height = 26
    mBtnResize.Caption = "Perbesar Tampilan (+)": mBtnResize.BackColor = &HE5F7E6: mBtnResize.ForeColor = &H3B4E06
    mBtnResize.Font.Name = "Segoe UI": mBtnResize.Font.Size = 8.5: mBtnResize.Font.Bold = True

    Set mLblHint = Me.Controls.Add("Forms.Label.1", "lblHint")
    mLblHint.Left = 220: mLblHint.Top = 330: mLblHint.Width = 216: mLblHint.Height = 26: mLblHint.WordWrap = True
    mLblHint.BackStyle = 0
    mLblHint.Caption = "Password Admin Excel diatur dari menu Pengaturan (atau login aplikasi web)."
    mLblHint.ForeColor = &H69725C: mLblHint.Font.Name = "Segoe UI": mLblHint.Font.Size = 7.5
End Sub

Private Sub SwitchMode(ByVal targetMode As String)
    On Error Resume Next
    If mMode = "LICENSE" Then mSavedLic = mTxtInput.Text
    mMode = targetMode
    If mMode = "ADMIN" Then
        mBtnTabAdm.BackColor = &H3B4E06: mBtnTabAdm.ForeColor = &H2DB0F5
        mBtnTabLic.BackColor = &HE2EFE7: mBtnTabLic.ForeColor = &H3B4E06
        mLblCardBg.BorderColor = &H2DB0F5
        mLblModeBadge.Caption = "MODE ADMINISTRATOR (AKSES PENUH)"
        mLblModeBadge.ForeColor = RGB(180, 83, 9)
        mLblPrompt.Caption = "Masukkan Password Admin Excel untuk membuka & mengedit seluruh sheet:"
        mTxtInput.Text = ""
        mChkShowPwd.Value = False
        mChkShowPwd.Visible = True
        mTxtInput.PasswordChar = "*"
        mLblStatus.Top = 250: mLblStatus.Height = 18
        mLblStatus.ForeColor = RGB(180, 83, 9)
        mLblStatus.Caption = "Siap login Admin."
        mBtnSubmit.Caption = "Masuk Mode Admin"
        mBtnSubmit.BackColor = &H3B4E06: mBtnSubmit.ForeColor = &H2DB0F5
    Else
        mBtnTabLic.BackColor = &H699605: mBtnTabLic.ForeColor = &HFFFFFF
        mBtnTabAdm.BackColor = &HE2EFE7: mBtnTabAdm.ForeColor = &H3B4E06
        mLblCardBg.BorderColor = &H94D3B5
        mLblModeBadge.Caption = "MODE PENGGUNA LISENSI"
        mLblModeBadge.ForeColor = RGB(5, 150, 105)
        mLblPrompt.Caption = "Masukkan Kode Lisensi resmi Anda untuk membuka Dashboard dan sheet Sub Judul:"
        mTxtInput.PasswordChar = ""
        mTxtInput.Text = mSavedLic
        mChkShowPwd.Visible = False
        mLblStatus.Top = 234: mLblStatus.Height = 28
        mLblStatus.ForeColor = RGB(5, 150, 105)
        mLblStatus.Caption = "Siap diverifikasi."
        mBtnSubmit.Caption = "Aktifkan & Buka Workbook"
        mBtnSubmit.BackColor = &H699605: mBtnSubmit.ForeColor = &HFFFFFF
    End If
    mTxtInput.SetFocus
End Sub

Private Sub UserForm_Initialize()
    On Error Resume Next
    Dim lp As String
    mIsLarge = False
    Call BuildInteractiveControls
    mSavedLic = mTxtInput.Text
    mMode = "LICENSE"
    Call ApplyFormScale(100)
    lp = Environ$("TEMP") & "\\aha_mathlab_logo.jpg"
    If Dir$(lp) <> "" Then
        mImgLogo.Picture = LoadPicture(lp)
        mLblLogoBadge.Visible = False
    End If
    If UCase$(gGateInitialTab) = "ADMIN" Then
        Call SwitchMode("ADMIN")
    Else
        Call SwitchMode("LICENSE")
    End If
End Sub

Private Sub mBtnTabLic_Click()
    Call SwitchMode("LICENSE")
End Sub

Private Sub mBtnTabAdm_Click()
    Call SwitchMode("ADMIN")
End Sub

Private Sub mChkShowPwd_Click()
    If mChkShowPwd.Value Then mTxtInput.PasswordChar = "" Else mTxtInput.PasswordChar = "*"
End Sub

Private Sub mBtnResize_Click()
    mIsLarge = Not mIsLarge
    If mIsLarge Then
        Call ApplyFormScale(125)
        mBtnResize.Caption = "Ukuran Normal (-)"
    Else
        Call ApplyFormScale(100)
        mBtnResize.Caption = "Perbesar Tampilan (+)"
    End If
    Me.Repaint
End Sub

Private Sub mBtnSubmit_Click()
    Dim v As String
    v = Trim$(mTxtInput.Text)
    If mMode = "ADMIN" Then
        If v = "" Then
            mLblStatus.ForeColor = RGB(185, 28, 28)
            mLblStatus.Caption = "Isi password Admin terlebih dahulu."
            Exit Sub
        End If
        mLblStatus.ForeColor = RGB(180, 83, 9)
        mLblStatus.Caption = "Memverifikasi password Admin..."
        DoEvents
        If CekPasswordAdmin(v) Then
            Unload Me
            Call TerapkanAksesAdminPenuh(True)
        Else
            mLblStatus.ForeColor = RGB(185, 28, 28)
            mLblStatus.Caption = "Password Admin tidak sesuai."
            mTxtInput.Text = ""
            mTxtInput.SetFocus
        End If
    Else
        If v = "" Then
            mLblStatus.ForeColor = RGB(185, 28, 28)
            mLblStatus.Caption = "Isi Kode Lisensi terlebih dahulu."
            Exit Sub
        End If
        mLblStatus.ForeColor = RGB(5, 150, 105)
        mLblStatus.Caption = "Memverifikasi lisensi..."
        DoEvents
        If VerifikasiLisensiKey(v, True) Then
            Unload Me
        Else
            mLblStatus.ForeColor = RGB(185, 28, 28)
            mLblStatus.Caption = "Lisensi tidak valid. Coba lagi atau tab Login Admin."
        End If
    End If
End Sub

Private Sub mBtnClose_Click()
    Unload Me
End Sub`;
}

function buildGateWorksheet(
  parentModules: CatalogSheetEntry[],
  licenseMeta?: LicenseWorkbookMeta
): XLSX.WorkSheet {
  const modTitle = parentModules[0]?.moduleName || 'AHA MATH LAB';
  const licStatus = licenseMeta?.adminDirectMode
    ? 'MODE ADMIN LANGSUNG'
    : licenseMeta?.licenseKey
    ? `Kode Lisensi: ${licenseMeta.licenseKey}`
    : 'Menunggu Aktivasi Lisensi / Login Admin';

  // Tampilan awal Gerbang_Akses yang bersih & rapi tanpa dinding teks anti-blokir
  const wsGate = XLSX.utils.aoa_to_sheet([
    ['', '', '', '', ''],
    ['', '', `AHA MATH LAB  —  ${modTitle.toUpperCase()}`, '', ''],
    ['', '', `${OFFICIAL_SLOGAN}  |  ${licStatus}  |  Versi ${APP_VERSION}`, '', ''],
    ['', '', '', '', ''],
    ['', '', 'Pilih "Masukkan Kode Lisensi" atau "Login Admin (Password)" pada kartu Gerbang Akses.', '', ''],
    ['', '', 'Panel input akan muncul langsung di dalam sheet tanpa jendela pop-up.', '', ''],
  ]);
  wsGate['!cols'] = [{ wch: 4 }, { wch: 8 }, { wch: 96 }, { wch: 16 }, { wch: 16 }];
  wsGate['!rows'] = [
    { hpt: 14 },
    { hpt: 30 },
    { hpt: 20 },
    { hpt: 12 },
    { hpt: 22 },
    { hpt: 20 },
  ];
  wsGate['!merges'] = Array.from({ length: 6 }, (_, r) => ({
    s: { r, c: 2 },
    e: { r, c: 4 },
  }));
  return wsGate;
}

function buildDashboardWorksheet(
  _parentModules: CatalogSheetEntry[],
  _mappedSubSheets: { entry: CatalogSheetEntry; tabName: string }[],
  _licenseMeta?: LicenseWorkbookMeta
): XLSX.WorkSheet {
  // Sel Dashboard sengaja dikosongkan agar tidak ada teks bocor di pojok kiri atas; data disimpan di AHA_LIC_CTRL
  return XLSX.utils.aoa_to_sheet([]);
}

function buildMainWorksheetForEntry(
  _entry: CatalogSheetEntry,
  _tabName: string,
  _licenseMeta?: LicenseWorkbookMeta
): XLSX.WorkSheet {
  // Sheet Sub Judul sengaja dikosongkan total agar admin/pengguna bebas merancang isi sendiri.
  return XLSX.utils.aoa_to_sheet([]);
}

function buildWorkbookWithInteractiveDashboard(
  parentModules: CatalogSheetEntry[],
  contentEntries: CatalogSheetEntry[],
  gasUrl: string,
  licenseMeta?: LicenseWorkbookMeta
): {
  wb: XLSX.WorkBook;
  mappedSubSheets: { entry: CatalogSheetEntry; tabName: string }[];
} {
  const wb = XLSX.utils.book_new();
  const safeParents = parentModules.length > 0 ? parentModules : [CATALOG_SHEET_ENTRIES[0]];
  const safeContent = contentEntries.length > 0 ? contentEntries : safeParents;
  const mappedSubSheets = assignUniqueTabNames(safeContent);

  const sheetMetaList: { name: string; Hidden: 0 | 1 | 2 }[] = [];

  const isDirectAdmin = Boolean(licenseMeta?.adminDirectMode);

  // 1. Sheet Pertama: Gerbang_Akses (Tersembunyi jika Direct Admin Mode)
  const wsGate = buildGateWorksheet(safeParents, licenseMeta);
  XLSX.utils.book_append_sheet(wb, wsGate, GATE_TAB_NAME);
  sheetMetaList.push({ name: GATE_TAB_NAME, Hidden: isDirectAdmin ? 2 : 0 });

  // 2. Sheet Dashboard Interaktif (Langsung terlihat pada Direct Admin Mode)
  const wsDash = buildDashboardWorksheet(safeParents, mappedSubSheets, licenseMeta);
  XLSX.utils.book_append_sheet(wb, wsDash, DASHBOARD_TAB_NAME);
  sheetMetaList.push({ name: DASHBOARD_TAB_NAME, Hidden: isDirectAdmin ? 0 : 2 });

  // 3. Sheet-sheet Sub Judul kosong (Langsung terlihat pada Direct Admin Mode)
  for (const { entry, tabName } of mappedSubSheets) {
    const ws = buildMainWorksheetForEntry(entry, tabName, licenseMeta);
    XLSX.utils.book_append_sheet(wb, ws, tabName);
    sheetMetaList.push({ name: tabName, Hidden: isDirectAdmin ? 0 : 2 });
  }

  // 4. Sheet Kontrol VeryHidden
  const licKey = (licenseMeta?.licenseKey || '').trim().toUpperCase();
  const clientName = (licenseMeta?.clientName || '').trim();
  const expiredDate = (licenseMeta?.expiredDate || '').trim();
  const primary = safeParents[0];
  const subTabsSpec = mappedSubSheets
    .map(
      ({ entry, tabName }) =>
        `${tabName}|${entry.subTopicLabel || entry.moduleName}|${entry.moduleName}|${entry.groupName}|${entry.categoryName}`
    )
    .join(';;');

  const ctrlRows = [
    ['Parameter', 'Nilai'],
    ['CANONICAL_NAME', primary.canonicalName],
    ['MODULE_CODE', safeParents.map((e) => e.moduleCode).filter((v, i, a) => a.indexOf(v) === i).join(',')],
    ['LAB_ID', safeParents.map((e) => e.primaryLabId).filter((v, i, a) => a.indexOf(v) === i).join(',')],
    ['LICENSE_KEY', licKey],
    ['CLIENT_NAME', clientName],
    ['EXPIRED_DATE', expiredDate],
    ['DEVICE_ID', ''],
    ['LAST_STATUS', licKey ? 'READY_TO_VERIFY' : 'UNVERIFIED'],
    ['LAST_CHECK', ''],
    ['GAS_URL', (gasUrl || '').trim()],
    ['SUB_TABS', subTabsSpec],
    ['OFFLINE_GRACE_DAYS', '1'],
    ['ANTI_TAMPER_HASH', ''],
    ['APP_VERSION', APP_VERSION],
    ['PREFIX_CODE', safeParents.map((e) => e.prefixCode || e.moduleCode).filter((v, i, a) => a.indexOf(v) === i).join(',')],
  ];
  const wsCtrl = XLSX.utils.aoa_to_sheet(ctrlRows);
  wsCtrl['!cols'] = [{ wch: 22 }, { wch: 64 }];
  XLSX.utils.book_append_sheet(wb, wsCtrl, CONTROL_TAB_NAME);
  sheetMetaList.push({ name: CONTROL_TAB_NAME, Hidden: 2 });

  wb.Workbook = { Sheets: sheetMetaList };
  return { wb, mappedSubSheets };
}

const CATALOG_WORKBOOK_OPEN_VBA = `Option Explicit

Private Sub Workbook_Open()
    On Error GoTo ErrOpen
    If AHA_DIRECT_ADMIN_MODE Then
        Call MasukModeAdminLangsung
    Else
        Call TryAutoVerifyOrGate
    End If
    Exit Sub
ErrOpen:
    MsgBox "Gagal membuka AHA MATH LAB (" & Err.Number & "): " & Err.Description, vbExclamation, "AHA MATH LAB"
End Sub

Private Sub Workbook_BeforeSave(ByVal SaveAsUI As Boolean, Cancel As Boolean)
    On Error Resume Next
    Call HandleWorkbookBeforeSave(SaveAsUI, Cancel)
End Sub

Private Sub Workbook_SheetBeforeRightClick(ByVal Sh As Object, ByVal Target As Range, Cancel As Boolean)
    On Error Resume Next
    Call HandleSheetRightClick(Sh, Target, Cancel)
End Sub

Private Sub Workbook_SheetSelectionChange(ByVal Sh As Object, ByVal Target As Range)
    On Error Resume Next
    Call HandleSheetSelectionGuard(Sh, Target)
End Sub

Private Sub Workbook_SheetDeactivate(ByVal Sh As Object)
    On Error Resume Next
    If Not AHA_DIRECT_ADMIN_MODE And Not gAdminEditMode Then
        Application.CutCopyMode = False
    End If
End Sub

Private Sub Workbook_BeforeClose(Cancel As Boolean)
    On Error Resume Next
    Call HentikanJamDigital
    Call HentikanKursorGate
    Application.DisplayFormulaBar = True
    If Not AHA_DIRECT_ADMIN_MODE And Not gAdminEditMode Then
        Application.CutCopyMode = False
        Call KunciGerbangWorkbook
    End If
End Sub`;

/**
 * Unduh file Excel Macro-Enabled (.xlsm) untuk Modul Induk.
 */
export async function downloadCatalogSheetXlsx(
  entry: CatalogSheetEntry,
  gasUrl: string,
  licenseMeta?: LicenseWorkbookMeta,
  includedSubEntries?: CatalogSheetEntry[],
  customWorkbookOverride?: { buffer: ArrayBuffer; selectedSheets?: string[] } | null
): Promise<void> {
  const contentEntries =
    includedSubEntries && includedSubEntries.length > 0 ? includedSubEntries : [entry];
  const savedCustom =
    customWorkbookOverride !== undefined
      ? customWorkbookOverride
      : await getCustomModuleWorkbook(entry.id);

  const keyTag = licenseMeta?.adminDirectMode
    ? '_MODE_ADMIN'
    : licenseMeta?.licenseKey
    ? `_${licenseMeta.licenseKey.replace(/[^A-Z0-9-]+/gi, '')}`
    : '';

  if (savedCustom && savedCustom.buffer && isZipOoxmlBytes(savedCustom.buffer)) {
    // Mode lossless OOXML: suntikkan VBA + UserForm 2-tab LANGSUNG ke byte .xlsx/.xlsm asli pengguna
    // sehingga 100% isi sel, rumus, warna, font, border, grafik, shape & gambar tetap utuh!
    const rawCopy = savedCustom.buffer.slice(0);
    const parsedWb = XLSX.read(rawCopy, { type: 'array' });
    const { mappedSubSheets } = resolveCustomMappedSubSheets(
      entry,
      parsedWb,
      savedCustom.selectedSheets,
      contentEntries
    );
    const applied = getAppliedVba(entry.id);
    const baseModuleCode =
      applied && applied.xlsmVbaCode
        ? patchAppliedVbaConstants(applied.xlsmVbaCode, {
            gasUrl: (gasUrl || '').trim(),
            licenseKey: (licenseMeta?.licenseKey || '').trim().toUpperCase(),
            clientName: (licenseMeta?.clientName || '').trim(),
            expiredDate: (licenseMeta?.expiredDate || '').trim(),
            adminPassword: (licenseMeta?.adminPassword || '').trim() || DEFAULT_EXCEL_ADMIN_PASSWORD,
            adminDirectMode: Boolean(licenseMeta?.adminDirectMode),
            isCustomTemplate: true,
            appVersion: APP_VERSION,
          })
        : buildCatalogSheetVbaScript(
            entry,
            gasUrl,
            licenseMeta,
            mappedSubSheets.map(({ entry: sub, tabName }) => ({
              label: sub.subTopicLabel || sub.moduleName,
              tabName,
              moduleName: sub.moduleName,
              groupName: sub.groupName,
              categoryName: sub.categoryName,
            })),
            undefined,
            true,
            true
          );
    const gateModuleCode = buildCatalogSheetVbaGateModule();
    const xlsmBytes = await convertXlsxBytesToXlsmWithVba(new Uint8Array(rawCopy), {
      projectName: 'AHA_MATH_LAB',
      moduleName: 'Mod_AHA_Sheet',
      moduleCode: baseModuleCode,
      extraModules: [{ name: 'Mod_AHA_Gate', code: gateModuleCode }],
      workbookCode: CATALOG_WORKBOOK_OPEN_VBA,
      unblockSheet: licenseMeta?.adminDirectMode
        ? undefined
        : {
            sheetName: UNBLOCK_TAB_NAME,
            moduleTitle: entry.moduleName,
            appVersion: APP_VERSION,
          },
    });
    triggerUint8ArrayDownload(xlsmBytes, `${entry.canonicalName}${keyTag}.xlsm`);
    return;
  }

  const hasLegacyCustom = Boolean(savedCustom && savedCustom.buffer);
  const { wb, mappedSubSheets } =
    savedCustom && savedCustom.buffer
      ? buildWorkbookFromCustomUpload(
          entry,
          savedCustom.buffer.slice(0),
          savedCustom.selectedSheets,
          contentEntries,
          gasUrl,
          licenseMeta
        )
      : buildWorkbookWithInteractiveDashboard(
          [entry],
          contentEntries,
          gasUrl,
          licenseMeta
        );
  const applied = getAppliedVba(entry.id);
  const moduleCode =
    applied && applied.xlsmVbaCode
      ? patchAppliedVbaConstants(applied.xlsmVbaCode, {
          gasUrl: (gasUrl || '').trim(),
          licenseKey: (licenseMeta?.licenseKey || '').trim().toUpperCase(),
          clientName: (licenseMeta?.clientName || '').trim(),
          expiredDate: (licenseMeta?.expiredDate || '').trim(),
          adminPassword: (licenseMeta?.adminPassword || '').trim() || DEFAULT_EXCEL_ADMIN_PASSWORD,
          adminDirectMode: Boolean(licenseMeta?.adminDirectMode),
          isCustomTemplate: hasLegacyCustom,
          appVersion: APP_VERSION,
        })
      : buildCatalogSheetVbaScript(
          entry,
          gasUrl,
          licenseMeta,
          mappedSubSheets.map(({ entry: sub, tabName }) => ({
            label: sub.subTopicLabel || sub.moduleName,
            tabName,
            moduleName: sub.moduleName,
            groupName: sub.groupName,
            categoryName: sub.categoryName,
          })),
          undefined,
          hasLegacyCustom,
          true
        );
  const gateModuleCode = buildCatalogSheetVbaGateModule();
  const logoPngBytes = hasLegacyCustom ? undefined : await fetchAhaLogoPngBytes();
  const xlsmBytes = await convertWorkbookToXlsmBytes(wb, {
    projectName: 'AHA_MATH_LAB',
    moduleName: 'Mod_AHA_Sheet',
    moduleCode,
    extraModules: [{ name: 'Mod_AHA_Gate', code: gateModuleCode }],
    workbookCode: CATALOG_WORKBOOK_OPEN_VBA,
    logoPngBytes,
    unblockSheet: licenseMeta?.adminDirectMode
      ? undefined
      : {
          sheetName: UNBLOCK_TAB_NAME,
          moduleTitle: entry.moduleName,
          appVersion: APP_VERSION,
        },
  });
  triggerUint8ArrayDownload(xlsmBytes, `${entry.canonicalName}${keyTag}.xlsm`);
}

export const downloadCatalogSheetXlsm = downloadCatalogSheetXlsx;

export async function downloadCombinedLicenseWorkbookXlsx(
  entries: CatalogSheetEntry[],
  gasUrl: string,
  licenseMeta?: LicenseWorkbookMeta
): Promise<void> {
  if (entries.length === 0) return;
  const parentModules = entries.filter((e) => e.level === 'module');
  const subEntries = entries.filter((e) => e.level === 'subtopic');
  const safeParents = parentModules.length > 0 ? parentModules : [entries[0]];
  const contentEntries =
    subEntries.length > 0
      ? [
          ...subEntries,
          ...parentModules.filter(
            (m) => !subEntries.some((s) => s.moduleCode === m.moduleCode)
          ),
        ]
      : safeParents;

  const { wb, mappedSubSheets } = buildWorkbookWithInteractiveDashboard(
    safeParents,
    contentEntries,
    gasUrl,
    licenseMeta
  );
  const keyTag = (licenseMeta?.licenseKey || 'PAKET').replace(/[^A-Z0-9-]+/gi, '');
  const singleApplied = safeParents.length === 1 ? getAppliedVba(safeParents[0].id) : null;
  const moduleCode =
    singleApplied && singleApplied.xlsmVbaCode
      ? patchAppliedVbaConstants(singleApplied.xlsmVbaCode, {
          gasUrl: (gasUrl || '').trim(),
          licenseKey: (licenseMeta?.licenseKey || '').trim().toUpperCase(),
          clientName: (licenseMeta?.clientName || '').trim(),
          expiredDate: (licenseMeta?.expiredDate || '').trim(),
          adminPassword: (licenseMeta?.adminPassword || '').trim() || DEFAULT_EXCEL_ADMIN_PASSWORD,
          adminDirectMode: Boolean(licenseMeta?.adminDirectMode),
          isCustomTemplate: false,
          appVersion: APP_VERSION,
        })
      : buildCatalogSheetVbaScript(
          safeParents[0],
          gasUrl,
          licenseMeta,
          mappedSubSheets.map(({ entry: sub, tabName }) => ({
            label: sub.subTopicLabel || sub.moduleName,
            tabName,
            moduleName: sub.moduleName,
            groupName: sub.groupName,
            categoryName: sub.categoryName,
          })),
          safeParents.length > 1
            ? {
                moduleTitle: `Paket Multi-Modul (${safeParents.map((m) => m.moduleName).join(', ')})`,
                hierarchyText: safeParents.map((m) => m.moduleName).join(' - '),
                categoryLabel: 'Bundel Multi-Lab',
              }
            : undefined,
          false,
          true,
          safeParents.map((p) => p.moduleCode)
        );
  const gateModuleCode = buildCatalogSheetVbaGateModule();
  const logoPngBytes = await fetchAhaLogoPngBytes();
  const xlsmBytes = await convertWorkbookToXlsmBytes(wb, {
    projectName: 'AHA_MATH_LAB',
    moduleName: 'Mod_AHA_Sheet',
    moduleCode,
    extraModules: [{ name: 'Mod_AHA_Gate', code: gateModuleCode }],
    workbookCode: CATALOG_WORKBOOK_OPEN_VBA,
    logoPngBytes,
    unblockSheet: licenseMeta?.adminDirectMode
      ? undefined
      : {
          sheetName: UNBLOCK_TAB_NAME,
          moduleTitle: safeParents.map((m) => m.moduleName).join(', '),
          appVersion: APP_VERSION,
        },
  });
  triggerUint8ArrayDownload(xlsmBytes, `AHA_MATH_LAB_BUNDEL_${keyTag}.xlsm`);
}

export const downloadCombinedLicenseWorkbookXlsm = downloadCombinedLicenseWorkbookXlsx;

export function downloadCatalogSheetBas(
  entry: CatalogSheetEntry,
  gasUrl: string,
  licenseMeta?: LicenseWorkbookMeta,
  includedSubEntries?: CatalogSheetEntry[],
  customSheetNames?: string[]
): AppliedVbaRecord {
  const sourceEntries =
    customSheetNames && customSheetNames.length > 0
      ? customSheetNames.map((name) => {
          const existing = (includedSubEntries || []).find(
            (s) =>
              s.excelTabName.toLowerCase() === name.toLowerCase() ||
              (s.subTopicLabel || '').toLowerCase() === name.toLowerCase()
          );
          return (
            existing || {
              ...entry,
              id: `${entry.id}__custom_${name}`,
              level: 'subtopic' as const,
              subTopicLabel: name,
              excelTabName: name.replace(/[\\/?*[\]:]/g, ' ').trim().slice(0, 31) || 'Sheet',
            }
          );
        })
      : includedSubEntries;

  const contentTabs =
    sourceEntries && sourceEntries.length > 0
      ? assignUniqueTabNames(sourceEntries).map(({ entry: sub, tabName }) => ({
          label: sub.subTopicLabel || sub.moduleName,
          tabName,
          moduleName: sub.moduleName,
          groupName: sub.groupName,
          categoryName: sub.categoryName,
        }))
      : undefined;

  const code = buildCatalogSheetVbaScript(entry, gasUrl, licenseMeta, contentTabs, undefined, false, false);
  const xlsmCode = buildCatalogSheetVbaScript(entry, gasUrl, licenseMeta, contentTabs, undefined, false, true);
  const expectedPrefixes = buildExpectedPrefixesCsv([entry.moduleCode]);
  const subTabsSpec = (contentTabs || [
    {
      label: entry.subTopicLabel || entry.moduleName,
      tabName: entry.excelTabName,
      moduleName: entry.moduleName,
      groupName: entry.groupName,
      categoryName: entry.categoryName,
    },
  ])
    .map(
      (t) =>
        `${t.tabName}|${t.label}|${t.moduleName || entry.moduleName}|${t.groupName || entry.groupName}|${t.categoryName || entry.categoryName}`
    )
    .join(';;');

  const record: AppliedVbaRecord = {
    moduleId: entry.id,
    moduleCode: entry.moduleCode,
    canonicalName: entry.canonicalName,
    moduleTitle: entry.moduleName,
    subTabCount: contentTabs ? contentTabs.length : 1,
    subTabsSpec,
    expectedPrefixes,
    vbaCode: code,
    xlsmVbaCode: xlsmCode,
    appliedAt: new Date().toLocaleString('id-ID'),
    appVersion: APP_VERSION,
  };
  saveAppliedVba(record);
  downloadBlob(code, `${entry.canonicalName}.bas`, 'text/plain;charset=utf-8');
  return record;
}

function buildVbsScriptForWorkbook(
  primary: CatalogSheetEntry,
  mappedTabs: { entry: CatalogSheetEntry; tabName: string }[],
  gasUrl: string,
  licenseMeta: LicenseWorkbookMeta | undefined,
  outputBaseName: string,
  overrideSummary?: {
    moduleTitle?: string;
    hierarchyText?: string;
    categoryLabel?: string;
    summaryText?: string;
  },
  allParentModules?: CatalogSheetEntry[]
): string {
  const isSingle = !allParentModules || allParentModules.length <= 1;
  const applied = isSingle ? getAppliedVba(primary.id) : null;
  const vbaCode =
    applied && applied.vbaCode
      ? patchAppliedVbaConstants(applied.vbaCode, {
          gasUrl: (gasUrl || '').trim(),
          licenseKey: (licenseMeta?.licenseKey || '').trim().toUpperCase(),
          clientName: (licenseMeta?.clientName || '').trim(),
          expiredDate: (licenseMeta?.expiredDate || '').trim(),
          adminPassword: (licenseMeta?.adminPassword || '').trim() || DEFAULT_EXCEL_ADMIN_PASSWORD,
          adminDirectMode: Boolean(licenseMeta?.adminDirectMode),
          isCustomTemplate: false,
          appVersion: APP_VERSION,
        })
      : buildCatalogSheetVbaScript(
          primary,
          gasUrl,
          licenseMeta,
          mappedTabs.map(({ entry: sub, tabName }) => ({
            label: sub.subTopicLabel || sub.moduleName,
            tabName,
            moduleName: sub.moduleName,
            groupName: sub.groupName,
            categoryName: sub.categoryName,
          })),
          overrideSummary,
          false,
          false,
          allParentModules ? allParentModules.map((p) => p.moduleCode) : undefined
        );
  const vbaLines = vbaCode.split(/\r?\n/);
  const vbaBatches: string[] = [];
  for (let i = 0; i < vbaLines.length; i += 40) {
    const chunk = vbaLines.slice(i, i + 40);
    vbaBatches.push(
      'p = ""\r\n' +
        chunk.map((line) => `p = p & "${escapeVbsString(line)}" & vbCrLf`).join('\r\n') +
        '\r\nvba = vba & p'
    );
  }
  const vbaConcat = vbaBatches.join('\r\n');
  const safeAdminPwdVbs = escapeVbsString(
    (licenseMeta?.adminPassword || '').trim() || DEFAULT_EXCEL_ADMIN_PASSWORD
  );
  const safeLicKey = escapeVbsString((licenseMeta?.licenseKey || '').trim().toUpperCase());
  const safeClient = escapeVbsString((licenseMeta?.clientName || '').trim());
  const safeExp = escapeVbsString((licenseMeta?.expiredDate || '').trim());
  const subTabsSpec = escapeVbsString(
    mappedTabs
      .map(
        ({ entry: sub, tabName }) =>
          `${tabName}|${sub.subTopicLabel || sub.moduleName}|${sub.moduleName}|${sub.groupName}|${sub.categoryName}`
      )
      .join(';;')
  );
  const moduleCodesCsv = escapeVbsString(
    (allParentModules && allParentModules.length > 0 ? allParentModules : [primary])
      .map((m) => m.moduleCode)
      .filter((v, i, a) => a.indexOf(v) === i)
      .join(',')
  );
  const labIdsCsv = escapeVbsString(
    (allParentModules && allParentModules.length > 0 ? allParentModules : [primary])
      .map((m) => m.primaryLabId)
      .filter((v, i, a) => a.indexOf(v) === i)
      .join(',')
  );

  const subSheetCreators = mappedTabs
    .map(({ tabName }) => {
      const safeSubTab = escapeVbsString(tabName);
      return `Set wsSub = wb.Worksheets.Add(, wb.Worksheets(wb.Worksheets.Count))
wsSub.Name = "${safeSubTab}"`;
    })
    .join('\r\n');

  const safeModuleTitle = escapeVbsString(overrideSummary?.moduleTitle || primary.moduleName);

  // Pecah Base64 Logo JPEG menjadi baris VBScript agar kompatibel dengan LoadPicture (UserForm) & AddPicture (.XLSM)
  const logoChunks: string[] = [];
  for (let i = 0; i < AHA_LOGO_EXCEL_JPG_BASE64.length; i += 100) {
    logoChunks.push(`logoB64 = logoB64 & "${AHA_LOGO_EXCEL_JPG_BASE64.slice(i, i + 100)}"`);
  }
  const logoB64Concat = logoChunks.join('\r\n');

  return `'==============================================================================
' Generator Otomatis Workbook .XLSM - AHA MATH LAB (${APP_VERSION})
' Target File : ${outputBaseName}.xlsm
' Keamanan    : Terkunci via ${GATE_TAB_NAME} (Popup UserForm + Kode Lisensi / Admin)
' Dashboard   : ${DASHBOARD_TAB_NAME} (Tema Hijau Website) -> ${mappedTabs.length} Sheet Sub Judul Warna Berbeda
'==============================================================================
Option Explicit

Dim xlApp, wb, wsGate, wsDash, wsSub, wsCtrl, fso, outPath, vba, p, comp, wbCode, wbComp, vbc, wbRunPrefix, saveErr
Dim logoB64, logoPath, xmlDoc, xmlNode, adoStream, logoPic, frmComp, frmCode, ctl
Set fso = CreateObject("Scripting.FileSystemObject")
outPath = fso.GetParentFolderName(WScript.ScriptFullName) & "\\${escapeVbsString(outputBaseName)}.xlsm"
logoPath = fso.GetSpecialFolder(2) & "\\aha_mathlab_logo.jpg"

' Tulis logo resmi AHA MathLab (JPEG 180x180) ke folder TEMP agar selalu tampil offline di Sheet & UserForm
logoB64 = ""
${logoB64Concat}
On Error Resume Next
Set xmlDoc = CreateObject("MSXML2.DOMDocument")
Set xmlNode = xmlDoc.createElement("b64")
xmlNode.DataType = "bin.base64"
xmlNode.Text = logoB64
Set adoStream = CreateObject("ADODB.Stream")
adoStream.Type = 1
adoStream.Open
adoStream.Write xmlNode.nodeTypedValue
adoStream.SaveToFile logoPath, 2
adoStream.Close
On Error GoTo 0

On Error Resume Next
Set xlApp = CreateObject("Excel.Application")
If Err.Number <> 0 Then
    MsgBox "Microsoft Excel tidak ditemukan di komputer ini.", 16, "AHA MATH LAB"
    WScript.Quit 1
End If
On Error GoTo 0

xlApp.Visible = False
xlApp.DisplayAlerts = False
On Error Resume Next
xlApp.AutomationSecurity = 1 ' msoAutomationSecurityLow (agar macro builder dapat berjalan)
On Error GoTo 0

Set wb = xlApp.Workbooks.Add
Set wsGate = wb.Worksheets(1)
wsGate.Name = "${GATE_TAB_NAME}"
wsGate.Range("C6").Value = "AHA MATH LAB - Jika muncul 'Macro has been blocked', tutup Excel -> Klik kanan file -> Properties -> centang Unblock -> OK -> buka ulang & klik Enable Content."

' Sematkan logo permanen ke Gerbang_Akses (LinkToFile=False, SaveWithDocument=True)
On Error Resume Next
If fso.FileExists(logoPath) Then
    Set logoPic = wsGate.Shapes.AddPicture(logoPath, False, True, 453, 45, 54, 54)
    logoPic.Name = "AHA_MATH_LAB_Logo"
End If
On Error GoTo 0

Set wsDash = wb.Worksheets.Add(, wb.Worksheets(wb.Worksheets.Count))
wsDash.Name = "${DASHBOARD_TAB_NAME}"

${subSheetCreators}

Set wsCtrl = wb.Worksheets.Add(, wb.Worksheets(wb.Worksheets.Count))
wsCtrl.Name = "${CONTROL_TAB_NAME}"
wsCtrl.Range("A1").Value = "Parameter": wsCtrl.Range("B1").Value = "Nilai"
wsCtrl.Range("A2").Value = "CANONICAL_NAME": wsCtrl.Range("B2").Value = "${escapeVbsString(primary.canonicalName)}"
wsCtrl.Range("A3").Value = "MODULE_CODE": wsCtrl.Range("B3").Value = "${moduleCodesCsv}"
wsCtrl.Range("A4").Value = "LAB_ID": wsCtrl.Range("B4").Value = "${labIdsCsv}"
wsCtrl.Range("A5").Value = "LICENSE_KEY": wsCtrl.Range("B5").Value = "${safeLicKey}"
wsCtrl.Range("A6").Value = "CLIENT_NAME": wsCtrl.Range("B6").Value = "${safeClient}"
wsCtrl.Range("A7").Value = "EXPIRED_DATE": wsCtrl.Range("B7").Value = "${safeExp}"
wsCtrl.Range("A8").Value = "DEVICE_ID": wsCtrl.Range("B8").Value = ""
wsCtrl.Range("A9").Value = "LAST_STATUS": wsCtrl.Range("B9").Value = "${safeLicKey ? 'READY_TO_VERIFY' : 'UNVERIFIED'}"
wsCtrl.Range("A10").Value = "LAST_CHECK": wsCtrl.Range("B10").Value = ""
wsCtrl.Range("A11").Value = "GAS_URL": wsCtrl.Range("B11").Value = "${escapeVbsString((gasUrl || '').trim())}"
wsCtrl.Range("A12").Value = "SUB_TABS": wsCtrl.Range("B12").Value = "${subTabsSpec}"
wsCtrl.Range("A13").Value = "OFFLINE_GRACE_DAYS": wsCtrl.Range("B13").Value = "1"
wsCtrl.Range("A14").Value = "ANTI_TAMPER_HASH": wsCtrl.Range("B14").Value = ""
wsCtrl.Range("A15").Value = "APP_VERSION": wsCtrl.Range("B15").Value = "${APP_VERSION}"
wsCtrl.Range("A16").Value = "PREFIX_CODE": wsCtrl.Range("B16").Value = "${escapeVbsString((allParentModules && allParentModules.length > 0 ? allParentModules : [primary]).map((m) => m.prefixCode || m.moduleCode).filter((v, i, a) => a.indexOf(v) === i).join(','))}"
wsCtrl.Protect "${safeAdminPwdVbs}"
wsCtrl.Visible = 2 ' xlSheetVeryHidden

vba = ""
${vbaConcat}

On Error Resume Next
Set comp = wb.VBProject.VBComponents.Add(1)
If Err.Number <> 0 Then
    MsgBox "Aktifkan 'Trust access to the VBA project object model' di Excel Trust Center lalu jalankan ulang.", 48, "AHA MATH LAB"
    wb.SaveAs outPath, 52
    wb.Close False
    xlApp.Quit
    WScript.Quit 1
End If
comp.Name = "Mod_AHA_Sheet"
comp.CodeModule.AddFromString vba
If Err.Number <> 0 Then
    MsgBox "Gagal menulis modul VBA Mod_AHA_Sheet (" & Err.Number & "): " & Err.Description, 16, "AHA MATH LAB"
    wb.Close False
    xlApp.Quit
    WScript.Quit 1
End If
Err.Clear

' Bangun Pop-up UserForm Interaktif Multi-Tab (frmGerbangAkses) untuk Aktivasi Lisensi & Login Admin
Err.Clear
Set frmComp = wb.VBProject.VBComponents.Add(3)
If Err.Number = 0 And Not frmComp Is Nothing Then
    frmComp.Name = "frmGerbangAkses"
    frmComp.Properties("Caption") = "AHA MATH LAB - Gerbang Akses Interaktif"
    frmComp.Properties("Width") = 476
    frmComp.Properties("Height") = 414
    frmComp.Properties("StartUpPosition") = 1
    frmComp.Properties("BackColor") = &HF4FBF6

    ' Header Hijau Emerald
    Set ctl = frmComp.Designer.Controls.Add("Forms.Label.1", "lblHdrBg")
    ctl.Left = 0: ctl.Top = 0: ctl.Width = 540: ctl.Height = 84
    ctl.BackColor = &H3B4E06: ctl.Caption = ""

    Set ctl = frmComp.Designer.Controls.Add("Forms.Image.1", "imgLogo")
    ctl.Left = 20: ctl.Top = 14: ctl.Width = 56: ctl.Height = 56
    ctl.BackColor = &HFFFFFF: ctl.PictureSizeMode = 3

    Set ctl = frmComp.Designer.Controls.Add("Forms.Label.1", "lblBrand")
    ctl.Left = 88: ctl.Top = 14: ctl.Width = 340: ctl.Height = 26
    ctl.BackStyle = 0: ctl.Caption = "AHA MATH LAB"
    ctl.ForeColor = &H2DB0F5: ctl.Font.Name = "Segoe UI": ctl.Font.Size = 16: ctl.Font.Bold = True

    Set ctl = frmComp.Designer.Controls.Add("Forms.Label.1", "lblSlogan")
    ctl.Left = 88: ctl.Top = 42: ctl.Width = 346: ctl.Height = 32: ctl.WordWrap = True
    ctl.BackStyle = 0: ctl.Caption = "${escapeVbsString(OFFICIAL_SLOGAN)}  -  ${safeModuleTitle}"
    ctl.ForeColor = &HFFFFFF: ctl.Font.Name = "Segoe UI": ctl.Font.Size = 8.5

    ' Tab Switcher Interaktif: Aktivasi Lisensi | Login Admin
    Set ctl = frmComp.Designer.Controls.Add("Forms.CommandButton.1", "btnTabLic")
    ctl.Left = 24: ctl.Top = 98: ctl.Width = 202: ctl.Height = 32
    ctl.Caption = "Aktivasi Lisensi": ctl.BackColor = &H699605: ctl.ForeColor = &HFFFFFF
    ctl.Font.Name = "Segoe UI": ctl.Font.Size = 9.5: ctl.Font.Bold = True

    Set ctl = frmComp.Designer.Controls.Add("Forms.CommandButton.1", "btnTabAdm")
    ctl.Left = 234: ctl.Top = 98: ctl.Width = 202: ctl.Height = 32
    ctl.Caption = "Login Admin": ctl.BackColor = &HE2EFE7: ctl.ForeColor = &H3B4E06
    ctl.Font.Name = "Segoe UI": ctl.Font.Size = 9.5: ctl.Font.Bold = True

    ' Kartu Input Dinamis
    Set ctl = frmComp.Designer.Controls.Add("Forms.Label.1", "lblCardBg")
    ctl.Left = 24: ctl.Top = 138: ctl.Width = 412: ctl.Height = 132
    ctl.BackColor = &HFFFFFF: ctl.BorderStyle = 1: ctl.BorderColor = &H94D3B5: ctl.Caption = ""

    Set ctl = frmComp.Designer.Controls.Add("Forms.Label.1", "lblModeBadge")
    ctl.Left = 38: ctl.Top = 148: ctl.Width = 384: ctl.Height = 18
    ctl.BackStyle = 0: ctl.Caption = "MODE PENGGUNA LISENSI"
    ctl.ForeColor = &H699605: ctl.Font.Name = "Segoe UI": ctl.Font.Size = 8: ctl.Font.Bold = True

    Set ctl = frmComp.Designer.Controls.Add("Forms.Label.1", "lblPrompt")
    ctl.Left = 38: ctl.Top = 166: ctl.Width = 384: ctl.Height = 28: ctl.WordWrap = True
    ctl.BackStyle = 0
    ctl.Caption = "Masukkan Kode Lisensi resmi Anda untuk membuka Dashboard dan sheet Sub Judul:"
    ctl.ForeColor = &H334155: ctl.Font.Name = "Segoe UI": ctl.Font.Size = 8.5

    Set ctl = frmComp.Designer.Controls.Add("Forms.TextBox.1", "txtInput")
    ctl.Left = 38: ctl.Top = 198: ctl.Width = 384: ctl.Height = 28
    ctl.Font.Name = "Segoe UI": ctl.Font.Size = 10.5
    ctl.SpecialEffect = 2
    ctl.Text = "${safeLicKey}"

    Set ctl = frmComp.Designer.Controls.Add("Forms.CheckBox.1", "chkShowPwd")
    ctl.Left = 38: ctl.Top = 232: ctl.Width = 190: ctl.Height = 18
    ctl.BackStyle = 0: ctl.Caption = "Tampilkan password"
    ctl.ForeColor = &H334155: ctl.Font.Name = "Segoe UI": ctl.Font.Size = 8.5
    ctl.Visible = False

    Set ctl = frmComp.Designer.Controls.Add("Forms.Label.1", "lblStatus")
    ctl.Left = 38: ctl.Top = 234: ctl.Width = 384: ctl.Height = 28: ctl.WordWrap = True
    ctl.BackStyle = 0: ctl.Caption = "Siap diverifikasi."
    ctl.ForeColor = &H699605: ctl.Font.Name = "Segoe UI": ctl.Font.Size = 8.5: ctl.Font.Bold = True

    ' Tombol Aksi Utama
    Set ctl = frmComp.Designer.Controls.Add("Forms.CommandButton.1", "btnSubmit")
    ctl.Left = 24: ctl.Top = 282: ctl.Width = 264: ctl.Height = 36
    ctl.Caption = "Aktifkan & Buka Workbook": ctl.BackColor = &H699605: ctl.ForeColor = &HFFFFFF
    ctl.Font.Name = "Segoe UI": ctl.Font.Size = 10: ctl.Font.Bold = True: ctl.Default = True

    Set ctl = frmComp.Designer.Controls.Add("Forms.CommandButton.1", "btnClose")
    ctl.Left = 298: ctl.Top = 282: ctl.Width = 138: ctl.Height = 36
    ctl.Caption = "Batal": ctl.BackColor = &HF0E8E2: ctl.ForeColor = &H554133
    ctl.Font.Name = "Segoe UI": ctl.Font.Size = 9.5: ctl.Font.Bold = True: ctl.Cancel = True

    Set ctl = frmComp.Designer.Controls.Add("Forms.CommandButton.1", "btnResize")
    ctl.Left = 24: ctl.Top = 328: ctl.Width = 186: ctl.Height = 26
    ctl.Caption = "Perbesar Tampilan (+)": ctl.BackColor = &HE5F7E6: ctl.ForeColor = &H3B4E06
    ctl.Font.Name = "Segoe UI": ctl.Font.Size = 8.5: ctl.Font.Bold = True

    Set ctl = frmComp.Designer.Controls.Add("Forms.Label.1", "lblHint")
    ctl.Left = 220: ctl.Top = 330: ctl.Width = 216: ctl.Height = 26: ctl.WordWrap = True
    ctl.BackStyle = 0
    ctl.Caption = "Password Admin Excel diatur dari menu Pengaturan (atau login aplikasi web)."
    ctl.ForeColor = &H69725C: ctl.Font.Name = "Segoe UI": ctl.Font.Size = 7.5

    frmCode = ""
    frmCode = frmCode & "Option Explicit" & vbCrLf
    frmCode = frmCode & "Private mIsLarge As Boolean" & vbCrLf
    frmCode = frmCode & "Private mMode As String" & vbCrLf
    frmCode = frmCode & "Private mSavedLic As String" & vbCrLf & vbCrLf
    frmCode = frmCode & "Private Sub ApplyFormScale(ByVal z As Long)" & vbCrLf
    frmCode = frmCode & "    On Error Resume Next" & vbCrLf
    frmCode = frmCode & "    Dim chromeW As Double, chromeH As Double" & vbCrLf
    frmCode = frmCode & "    chromeW = Me.Width - Me.InsideWidth" & vbCrLf
    frmCode = frmCode & "    chromeH = Me.Height - Me.InsideHeight" & vbCrLf
    frmCode = frmCode & "    If chromeW < 10 Then chromeW = 16" & vbCrLf
    frmCode = frmCode & "    If chromeH < 24 Then chromeH = 34" & vbCrLf
    frmCode = frmCode & "    Me.Zoom = z" & vbCrLf
    frmCode = frmCode & "    Me.Width = Int(460 * (z / 100#)) + chromeW" & vbCrLf
    frmCode = frmCode & "    Me.Height = Int(368 * (z / 100#)) + chromeH" & vbCrLf
    frmCode = frmCode & "    Me.lblHdrBg.Width = 540" & vbCrLf
    frmCode = frmCode & "End Sub" & vbCrLf & vbCrLf
    frmCode = frmCode & "Private Sub SwitchMode(ByVal targetMode As String)" & vbCrLf
    frmCode = frmCode & "    On Error Resume Next" & vbCrLf
    frmCode = frmCode & "    If mMode = ""LICENSE"" Then mSavedLic = Me.txtInput.Text" & vbCrLf
    frmCode = frmCode & "    mMode = targetMode" & vbCrLf
    frmCode = frmCode & "    If mMode = ""ADMIN"" Then" & vbCrLf
    frmCode = frmCode & "        Me.btnTabAdm.BackColor = &H3B4E06: Me.btnTabAdm.ForeColor = &H2DB0F5" & vbCrLf
    frmCode = frmCode & "        Me.btnTabLic.BackColor = &HE2EFE7: Me.btnTabLic.ForeColor = &H3B4E06" & vbCrLf
    frmCode = frmCode & "        Me.lblCardBg.BorderColor = &H2DB0F5" & vbCrLf
    frmCode = frmCode & "        Me.lblModeBadge.Caption = ""MODE ADMINISTRATOR (AKSES PENUH)""" & vbCrLf
    frmCode = frmCode & "        Me.lblModeBadge.ForeColor = RGB(180, 83, 9)" & vbCrLf
    frmCode = frmCode & "        Me.lblPrompt.Caption = ""Masukkan Password Admin Excel untuk membuka & mengedit seluruh sheet:""" & vbCrLf
    frmCode = frmCode & "        Me.txtInput.Text = """"" & vbCrLf
    frmCode = frmCode & "        Me.chkShowPwd.Value = False" & vbCrLf
    frmCode = frmCode & "        Me.chkShowPwd.Visible = True" & vbCrLf
    frmCode = frmCode & "        Me.txtInput.PasswordChar = ""*""" & vbCrLf
    frmCode = frmCode & "        Me.lblStatus.Top = 250: Me.lblStatus.Height = 18" & vbCrLf
    frmCode = frmCode & "        Me.lblStatus.ForeColor = RGB(180, 83, 9)" & vbCrLf
    frmCode = frmCode & "        Me.lblStatus.Caption = ""Siap login Admin.""" & vbCrLf
    frmCode = frmCode & "        Me.btnSubmit.Caption = ""Masuk Mode Admin""" & vbCrLf
    frmCode = frmCode & "        Me.btnSubmit.BackColor = &H3B4E06: Me.btnSubmit.ForeColor = &H2DB0F5" & vbCrLf
    frmCode = frmCode & "    Else" & vbCrLf
    frmCode = frmCode & "        Me.btnTabLic.BackColor = &H699605: Me.btnTabLic.ForeColor = &HFFFFFF" & vbCrLf
    frmCode = frmCode & "        Me.btnTabAdm.BackColor = &HE2EFE7: Me.btnTabAdm.ForeColor = &H3B4E06" & vbCrLf
    frmCode = frmCode & "        Me.lblCardBg.BorderColor = &H94D3B5" & vbCrLf
    frmCode = frmCode & "        Me.lblModeBadge.Caption = ""MODE PENGGUNA LISENSI""" & vbCrLf
    frmCode = frmCode & "        Me.lblModeBadge.ForeColor = RGB(5, 150, 105)" & vbCrLf
    frmCode = frmCode & "        Me.lblPrompt.Caption = ""Masukkan Kode Lisensi resmi Anda untuk membuka Dashboard dan sheet Sub Judul:""" & vbCrLf
    frmCode = frmCode & "        Me.txtInput.PasswordChar = """"" & vbCrLf
    frmCode = frmCode & "        Me.txtInput.Text = mSavedLic" & vbCrLf
    frmCode = frmCode & "        Me.chkShowPwd.Visible = False" & vbCrLf
    frmCode = frmCode & "        Me.lblStatus.Top = 234: Me.lblStatus.Height = 28" & vbCrLf
    frmCode = frmCode & "        Me.lblStatus.ForeColor = RGB(5, 150, 105)" & vbCrLf
    frmCode = frmCode & "        Me.lblStatus.Caption = ""Siap diverifikasi.""" & vbCrLf
    frmCode = frmCode & "        Me.btnSubmit.Caption = ""Aktifkan & Buka Workbook""" & vbCrLf
    frmCode = frmCode & "        Me.btnSubmit.BackColor = &H699605: Me.btnSubmit.ForeColor = &HFFFFFF" & vbCrLf
    frmCode = frmCode & "    End If" & vbCrLf
    frmCode = frmCode & "    Me.txtInput.SetFocus" & vbCrLf
    frmCode = frmCode & "End Sub" & vbCrLf & vbCrLf
    frmCode = frmCode & "Private Sub UserForm_Initialize()" & vbCrLf
    frmCode = frmCode & "    On Error Resume Next" & vbCrLf
    frmCode = frmCode & "    Dim lp As String" & vbCrLf
    frmCode = frmCode & "    Me.Caption = ""AHA MATH LAB - Gerbang Akses Interaktif""" & vbCrLf
    frmCode = frmCode & "    mIsLarge = False" & vbCrLf
    frmCode = frmCode & "    mSavedLic = Me.txtInput.Text" & vbCrLf
    frmCode = frmCode & "    mMode = ""LICENSE""" & vbCrLf
    frmCode = frmCode & "    Call ApplyFormScale(100)" & vbCrLf
    frmCode = frmCode & "    lp = Environ$(""TEMP"") & ""\\aha_mathlab_logo.jpg""" & vbCrLf
    frmCode = frmCode & "    If Dir$(lp) <> """" Then Me.imgLogo.Picture = LoadPicture(lp)" & vbCrLf
    frmCode = frmCode & "    If UCase$(gGateInitialTab) = ""ADMIN"" Then" & vbCrLf
    frmCode = frmCode & "        Call SwitchMode(""ADMIN"")" & vbCrLf
    frmCode = frmCode & "    Else" & vbCrLf
    frmCode = frmCode & "        Call SwitchMode(""LICENSE"")" & vbCrLf
    frmCode = frmCode & "    End If" & vbCrLf
    frmCode = frmCode & "End Sub" & vbCrLf & vbCrLf
    frmCode = frmCode & "Private Sub btnTabLic_Click()" & vbCrLf
    frmCode = frmCode & "    Call SwitchMode(""LICENSE"")" & vbCrLf
    frmCode = frmCode & "End Sub" & vbCrLf & vbCrLf
    frmCode = frmCode & "Private Sub btnTabAdm_Click()" & vbCrLf
    frmCode = frmCode & "    Call SwitchMode(""ADMIN"")" & vbCrLf
    frmCode = frmCode & "End Sub" & vbCrLf & vbCrLf
    frmCode = frmCode & "Private Sub chkShowPwd_Click()" & vbCrLf
    frmCode = frmCode & "    If Me.chkShowPwd.Value Then Me.txtInput.PasswordChar = """" Else Me.txtInput.PasswordChar = ""*""" & vbCrLf
    frmCode = frmCode & "End Sub" & vbCrLf & vbCrLf
    frmCode = frmCode & "Private Sub btnResize_Click()" & vbCrLf
    frmCode = frmCode & "    mIsLarge = Not mIsLarge" & vbCrLf
    frmCode = frmCode & "    If mIsLarge Then" & vbCrLf
    frmCode = frmCode & "        Call ApplyFormScale(125)" & vbCrLf
    frmCode = frmCode & "        Me.btnResize.Caption = ""Ukuran Normal (-)""" & vbCrLf
    frmCode = frmCode & "    Else" & vbCrLf
    frmCode = frmCode & "        Call ApplyFormScale(100)" & vbCrLf
    frmCode = frmCode & "        Me.btnResize.Caption = ""Perbesar Tampilan (+)""" & vbCrLf
    frmCode = frmCode & "    End If" & vbCrLf
    frmCode = frmCode & "    Me.Repaint" & vbCrLf
    frmCode = frmCode & "End Sub" & vbCrLf & vbCrLf
    frmCode = frmCode & "Private Sub btnSubmit_Click()" & vbCrLf
    frmCode = frmCode & "    Dim v As String" & vbCrLf
    frmCode = frmCode & "    v = Trim$(Me.txtInput.Text)" & vbCrLf
    frmCode = frmCode & "    If mMode = ""ADMIN"" Then" & vbCrLf
    frmCode = frmCode & "        If v = """" Then" & vbCrLf
    frmCode = frmCode & "            Me.lblStatus.ForeColor = RGB(185, 28, 28)" & vbCrLf
    frmCode = frmCode & "            Me.lblStatus.Caption = ""Isi password Admin terlebih dahulu.""" & vbCrLf
    frmCode = frmCode & "            Exit Sub" & vbCrLf
    frmCode = frmCode & "        End If" & vbCrLf
    frmCode = frmCode & "        Me.lblStatus.ForeColor = RGB(180, 83, 9)" & vbCrLf
    frmCode = frmCode & "        Me.lblStatus.Caption = ""Memverifikasi password Admin...""" & vbCrLf
    frmCode = frmCode & "        DoEvents" & vbCrLf
    frmCode = frmCode & "        If CekPasswordAdmin(v) Then" & vbCrLf
    frmCode = frmCode & "            Unload Me" & vbCrLf
    frmCode = frmCode & "            Call TerapkanAksesAdminPenuh(True)" & vbCrLf
    frmCode = frmCode & "        Else" & vbCrLf
    frmCode = frmCode & "            Me.lblStatus.ForeColor = RGB(185, 28, 28)" & vbCrLf
    frmCode = frmCode & "            Me.lblStatus.Caption = ""Password Admin tidak sesuai.""" & vbCrLf
    frmCode = frmCode & "            Me.txtInput.Text = """"" & vbCrLf
    frmCode = frmCode & "            Me.txtInput.SetFocus" & vbCrLf
    frmCode = frmCode & "        End If" & vbCrLf
    frmCode = frmCode & "    Else" & vbCrLf
    frmCode = frmCode & "        If v = """" Then" & vbCrLf
    frmCode = frmCode & "            Me.lblStatus.ForeColor = RGB(185, 28, 28)" & vbCrLf
    frmCode = frmCode & "            Me.lblStatus.Caption = ""Isi Kode Lisensi terlebih dahulu.""" & vbCrLf
    frmCode = frmCode & "            Exit Sub" & vbCrLf
    frmCode = frmCode & "        End If" & vbCrLf
    frmCode = frmCode & "        Me.lblStatus.ForeColor = RGB(5, 150, 105)" & vbCrLf
    frmCode = frmCode & "        Me.lblStatus.Caption = ""Memverifikasi lisensi...""" & vbCrLf
    frmCode = frmCode & "        DoEvents" & vbCrLf
    frmCode = frmCode & "        If VerifikasiLisensiKey(v, True) Then" & vbCrLf
    frmCode = frmCode & "            Unload Me" & vbCrLf
    frmCode = frmCode & "        Else" & vbCrLf
    frmCode = frmCode & "            Me.lblStatus.ForeColor = RGB(185, 28, 28)" & vbCrLf
    frmCode = frmCode & "            Me.lblStatus.Caption = ""Lisensi tidak valid. Coba lagi atau tab Login Admin.""" & vbCrLf
    frmCode = frmCode & "        End If" & vbCrLf
    frmCode = frmCode & "    End If" & vbCrLf
    frmCode = frmCode & "End Sub" & vbCrLf & vbCrLf
    frmCode = frmCode & "Private Sub btnClose_Click()" & vbCrLf
    frmCode = frmCode & "    Unload Me" & vbCrLf
    frmCode = frmCode & "End Sub"
    frmComp.CodeModule.AddFromString frmCode
End If
Err.Clear

wbCode = ""
wbCode = wbCode & "Option Explicit" & vbCrLf & vbCrLf
wbCode = wbCode & "Private Sub Workbook_Open()" & vbCrLf
wbCode = wbCode & "    On Error GoTo ErrOpen" & vbCrLf
wbCode = wbCode & "    If AHA_DIRECT_ADMIN_MODE Then" & vbCrLf
wbCode = wbCode & "        Call MasukModeAdminLangsung" & vbCrLf
wbCode = wbCode & "    Else" & vbCrLf
wbCode = wbCode & "        Call TryAutoVerifyOrGate" & vbCrLf
wbCode = wbCode & "    End If" & vbCrLf
wbCode = wbCode & "    Exit Sub" & vbCrLf
wbCode = wbCode & "ErrOpen:" & vbCrLf
wbCode = wbCode & "    MsgBox ""Gagal membuka AHA MATH LAB ("" & Err.Number & ""): "" & Err.Description, vbExclamation, ""AHA MATH LAB""" & vbCrLf
wbCode = wbCode & "End Sub" & vbCrLf & vbCrLf
wbCode = wbCode & "Private Sub Workbook_BeforeSave(ByVal SaveAsUI As Boolean, Cancel As Boolean)" & vbCrLf
wbCode = wbCode & "    On Error Resume Next" & vbCrLf
wbCode = wbCode & "    Call HandleWorkbookBeforeSave(SaveAsUI, Cancel)" & vbCrLf
wbCode = wbCode & "End Sub" & vbCrLf & vbCrLf
wbCode = wbCode & "Private Sub Workbook_SheetBeforeRightClick(ByVal Sh As Object, ByVal Target As Range, Cancel As Boolean)" & vbCrLf
wbCode = wbCode & "    On Error Resume Next" & vbCrLf
wbCode = wbCode & "    Call HandleSheetRightClick(Sh, Target, Cancel)" & vbCrLf
wbCode = wbCode & "End Sub" & vbCrLf & vbCrLf
wbCode = wbCode & "Private Sub Workbook_SheetSelectionChange(ByVal Sh As Object, ByVal Target As Range)" & vbCrLf
wbCode = wbCode & "    On Error Resume Next" & vbCrLf
wbCode = wbCode & "    Call HandleSheetSelectionGuard(Sh, Target)" & vbCrLf
wbCode = wbCode & "End Sub" & vbCrLf & vbCrLf
wbCode = wbCode & "Private Sub Workbook_SheetDeactivate(ByVal Sh As Object)" & vbCrLf
wbCode = wbCode & "    On Error Resume Next" & vbCrLf
wbCode = wbCode & "    If Not AHA_DIRECT_ADMIN_MODE And Not gAdminEditMode Then Application.CutCopyMode = False" & vbCrLf
wbCode = wbCode & "End Sub" & vbCrLf & vbCrLf
wbCode = wbCode & "Private Sub Workbook_BeforeClose(Cancel As Boolean)" & vbCrLf
wbCode = wbCode & "    On Error Resume Next" & vbCrLf
wbCode = wbCode & "    Call HentikanJamDigital" & vbCrLf
wbCode = wbCode & "    If Not AHA_DIRECT_ADMIN_MODE And Not gAdminEditMode Then" & vbCrLf
wbCode = wbCode & "        Application.CutCopyMode = False" & vbCrLf
wbCode = wbCode & "        Call KunciGerbangWorkbook" & vbCrLf
wbCode = wbCode & "    End If" & vbCrLf
wbCode = wbCode & "End Sub"

Set wbComp = Nothing
If wb.CodeName <> "" Then Set wbComp = wb.VBProject.VBComponents(wb.CodeName)
Err.Clear
If wbComp Is Nothing Then Set wbComp = wb.VBProject.VBComponents("ThisWorkbook")
Err.Clear
If wbComp Is Nothing Then
    For Each vbc In wb.VBProject.VBComponents
        If vbc.Type = 100 Then
            If LCase(vbc.Name) = "thisworkbook" Or InStr(1, LCase(vbc.Name), "workbook", 1) > 0 Then
                Set wbComp = vbc
                Exit For
            End If
        End If
    Next
End If
If Not wbComp Is Nothing Then
    wbComp.CodeModule.AddFromString wbCode
End If
If Err.Number <> 0 Then
    MsgBox "Gagal menulis kode ThisWorkbook (" & Err.Number & "): " & Err.Description, 16, "AHA MATH LAB"
    wb.Close False
    xlApp.Quit
    WScript.Quit 1
End If
Err.Clear

wbRunPrefix = "'" & Replace(wb.Name, "'", "''") & "'!"
${licenseMeta?.adminDirectMode ? `xlApp.Run wbRunPrefix & "MasukModeAdminLangsung"
If Err.Number <> 0 Then
    Err.Clear
    xlApp.Run "MasukModeAdminLangsung"
End If
If Err.Number <> 0 Then
    MsgBox "Gagal menjalankan MasukModeAdminLangsung (" & Err.Number & "): " & Err.Description, 16, "AHA MATH LAB"
    wb.Close False
    xlApp.Quit
    WScript.Quit 1
End If` : `xlApp.Run wbRunPrefix & "BangunGerbangAkses"
If Err.Number <> 0 Then
    Err.Clear
    xlApp.Run "BangunGerbangAkses"
End If
If Err.Number <> 0 Then
    MsgBox "Gagal menjalankan BangunGerbangAkses (" & Err.Number & "): " & Err.Description & vbCrLf & "Pastikan pengaturan Excel mengizinkan makro saat generator berjalan.", 16, "AHA MATH LAB"
    wb.Close False
    xlApp.Quit
    WScript.Quit 1
End If
Err.Clear

xlApp.Run wbRunPrefix & "BangunDashboardInteraktif"
If Err.Number <> 0 Then
    Err.Clear
    xlApp.Run "BangunDashboardInteraktif"
End If
If Err.Number <> 0 Then
    MsgBox "Gagal menjalankan BangunDashboardInteraktif (" & Err.Number & "): " & Err.Description, 16, "AHA MATH LAB"
    wb.Close False
    xlApp.Quit
    WScript.Quit 1
End If
Err.Clear

xlApp.Run wbRunPrefix & "KunciGerbangWorkbook"
If Err.Number <> 0 Then
    Err.Clear
    xlApp.Run "KunciGerbangWorkbook"
End If
If Err.Number <> 0 Then
    MsgBox "Gagal menjalankan KunciGerbangWorkbook (" & Err.Number & "): " & Err.Description, 16, "AHA MATH LAB"
    wb.Close False
    xlApp.Quit
    WScript.Quit 1
End If`}

Err.Clear
If fso.FileExists(outPath) Then fso.DeleteFile outPath, True
Err.Clear
wb.SaveAs outPath, 52 ' xlOpenXMLWorkbookMacroEnabled (.xlsm)
If Err.Number <> 0 Then
    saveErr = Err.Description
    On Error GoTo 0
    wb.Close False
    xlApp.Quit
    MsgBox "Gagal menyimpan file .XLSM (pastikan file target tidak sedang terbuka di Excel):" & vbCrLf & outPath & vbCrLf & vbCrLf & saveErr, 16, "AHA MATH LAB"
    WScript.Quit 1
End If
On Error GoTo 0
wb.Close False
xlApp.Quit

' Hapus otomatis Mark-of-the-Web (Zone.Identifier) untuk file hasil & file .xlsm di folder yang sama
On Error Resume Next
fso.DeleteFile outPath & ":Zone.Identifier"
Dim fld, fl
Set fld = fso.GetFolder(fso.GetParentFolderName(outPath))
For Each fl In fld.Files
    If LCase(fso.GetExtensionName(fl.Name)) = "xlsm" Then
        fso.DeleteFile fl.Path & ":Zone.Identifier"
    End If
Next
On Error GoTo 0

MsgBox "Berhasil membuat workbook .XLSM (blokir makro otomatis dibersihkan):" & vbCrLf & outPath & vbCrLf & vbCrLf & "Saat dibuka di Excel, klik 'Enable Content' bila muncul bar kuning.", 64, "AHA MATH LAB"
`;
}

/**
 * Unduh skrip Windows VBScript (.vbs) yang otomatis membangun file .xlsm siap pakai
 * lengkap dengan Gerbang Akses (Lisensi/Admin), Dashboard kartu terkelompok, & Sub Judul kosong.
 */
export function downloadCatalogSheetVbsBuilder(
  entry: CatalogSheetEntry,
  gasUrl: string,
  licenseMeta?: LicenseWorkbookMeta,
  includedSubEntries?: CatalogSheetEntry[],
  customSheetNames?: string[]
): void {
  const contentEntries =
    customSheetNames && customSheetNames.length > 0
      ? customSheetNames.map((name) => {
          const existing = (includedSubEntries || []).find(
            (s) =>
              s.excelTabName.toLowerCase() === name.toLowerCase() ||
              (s.subTopicLabel || '').toLowerCase() === name.toLowerCase()
          );
          return (
            existing || {
              ...entry,
              id: `${entry.id}__custom_${name}`,
              level: 'subtopic' as const,
              subTopicLabel: name,
              excelTabName: name.replace(/[\\/?*[\]:]/g, ' ').trim().slice(0, 31) || 'Sheet',
            }
          );
        })
      : includedSubEntries && includedSubEntries.length > 0
      ? includedSubEntries
      : [entry];
  const mappedTabs = assignUniqueTabNames(contentEntries);
  const vbs = buildVbsScriptForWorkbook(
    entry,
    mappedTabs,
    gasUrl,
    licenseMeta,
    entry.canonicalName
  );
  downloadBlob(vbs, `Generator_${entry.canonicalName}.vbs`, 'text/plain;charset=utf-8');
}

export function downloadCombinedLicenseWorkbookVbsBuilder(
  entries: CatalogSheetEntry[],
  gasUrl: string,
  licenseMeta?: LicenseWorkbookMeta
): void {
  if (entries.length === 0) return;
  const parentModules = entries.filter((e) => e.level === 'module');
  const subEntries = entries.filter((e) => e.level === 'subtopic');
  const safeParents = parentModules.length > 0 ? parentModules : [entries[0]];
  const contentEntries =
    subEntries.length > 0
      ? [
          ...subEntries,
          ...parentModules.filter(
            (m) => !subEntries.some((s) => s.moduleCode === m.moduleCode)
          ),
        ]
      : safeParents;
  const mappedTabs = assignUniqueTabNames(contentEntries);
  const keyTag = (licenseMeta?.licenseKey || 'PAKET').replace(/[^A-Z0-9-]+/gi, '');
  const overrideSummary =
    safeParents.length > 1
      ? {
          moduleTitle: `Paket Multi-Modul (${safeParents.map((m) => m.moduleName).join(', ')})`,
          hierarchyText: safeParents.map((m) => m.moduleName).join(' - '),
          categoryLabel: 'Bundel Multi-Lab',
        }
      : undefined;

  const vbs = buildVbsScriptForWorkbook(
    safeParents[0],
    mappedTabs,
    gasUrl,
    licenseMeta,
    `AHA_MATH_LAB_BUNDEL_${keyTag}`,
    overrideSummary,
    safeParents
  );
  downloadBlob(vbs, `Generator_AHA_MATH_LAB_BUNDEL_${keyTag}.vbs`, 'text/plain;charset=utf-8');
}

export function getActiveEntriesForLicense(
  kodeModulStr: string | undefined,
  allowedLabs: string[] | undefined,
  groups: CatalogGroupNode[] = MODULE_CATALOG_GROUPS,
  prefixConfigOverride?: CatalogPrefixConfig
): { moduleEntries: CatalogSheetEntry[]; allEntries: CatalogSheetEntry[] } {
  const prefixConfig = getEffectivePrefixConfig(prefixConfigOverride);
  const all = buildCatalogSheetEntries(groups, prefixConfig);

  // Normalisasi kode/prefix (mendukung kode modul AHA111, prefix kustom AHAGTX, atau full key PREFIX-XXXX-XXXX)
  const rawTokens = String(kodeModulStr || '')
    .split(/[,;\s]+/)
    .map((c) => {
      const upper = c.trim().toUpperCase();
      if (!upper) return '';
      const dashIdx = upper.indexOf('-');
      return dashIdx > 0 ? upper.slice(0, dashIdx).trim() : upper;
    })
    .filter(Boolean);
  const tokenSet = new Set(rawTokens);
  const labSet = new Set((allowedLabs || []).map((l) => String(l).trim().toUpperCase()));

  const matchedModuleCodes = new Set<string>();
  const matchedSpecificSubIds = new Set<string>();
  const modPrefMap = prefixConfig.modulePrefixes || {};

  if (tokenSet.size > 0) {
    // 1. Cocokkan Modul Induk (by moduleCode, prefixCode, atau explicit modulePrefixes)
    all.forEach((e) => {
      if (e.level !== 'module') return;
      const modPref = String(modPrefMap[e.moduleCode] || '').trim().toUpperCase();
      const entryPref = String(e.prefixCode || '').trim().toUpperCase();
      if (
        tokenSet.has(e.moduleCode.toUpperCase()) ||
        (entryPref && tokenSet.has(entryPref)) ||
        (modPref && tokenSet.has(modPref))
      ) {
        matchedModuleCodes.add(e.moduleCode);
      }
    });

    // 2. Cocokkan Sub-Sub Modul spesifik (by prefixCode) bila belum cocok lewat modul induk
    all.forEach((e) => {
      if (e.level !== 'subtopic') return;
      const entryPref = String(e.prefixCode || '').trim().toUpperCase();
      if (entryPref && tokenSet.has(entryPref)) {
        if (!matchedModuleCodes.has(e.moduleCode)) {
          matchedSpecificSubIds.add(e.id);
        }
      }
    });
  }

  // Bangun daftar final: jika modul induk cocok -> sertakan modul induk + seluruh sub-sub modulnya.
  // Jika hanya sub-sub modul spesifik yang cocok -> sertakan modul induknya + sub-sub modul tersebut.
  let matched: CatalogSheetEntry[] = [];
  if (matchedModuleCodes.size > 0 || matchedSpecificSubIds.size > 0) {
    const subParentCodes = new Set(
      all.filter((e) => matchedSpecificSubIds.has(e.id)).map((e) => e.moduleCode)
    );
    matched = all.filter(
      (e) =>
        matchedModuleCodes.has(e.moduleCode) ||
        matchedSpecificSubIds.has(e.id) ||
        (e.level === 'module' && subParentCodes.has(e.moduleCode))
    );
  }

  // Fallback jika kode_modul kosong/tidak cocok: cek allowed_labs
  if (matched.length === 0 && labSet.size > 0) {
    const labParents = new Set(
      all
        .filter((e) => e.level === 'module' && e.status === 'available' && labSet.has(e.primaryLabId))
        .map((e) => e.moduleCode)
    );
    matched = all.filter((e) => labParents.has(e.moduleCode));
  }

  if (matched.length === 0) {
    const fallbackMods = all.filter((e) => e.level === 'module' && e.status === 'available').slice(0, 2);
    const fallbackCodes = new Set(fallbackMods.map((m) => m.moduleCode));
    matched = all.filter((e) => fallbackCodes.has(e.moduleCode));
  }

  const moduleEntries = matched.filter((e) => e.level === 'module');
  return {
    moduleEntries: moduleEntries.length > 0 ? moduleEntries : matched.slice(0, 1),
    allEntries: matched,
  };
}

function uint8ToBase64(bytes: Uint8Array): string {
  let binary = '';
  const chunkSize = 0x8000;
  for (let i = 0; i < bytes.length; i += chunkSize) {
    const slice = bytes.subarray(i, i + chunkSize);
    binary += String.fromCharCode.apply(null, Array.from(slice));
  }
  return btoa(binary);
}

/**
 * Bangun lampiran Excel Macro-Enabled (.xlsm) yang SUDAH tertanam Gerbang Akses,
 * Dashboard kartu terkelompok, logo, info pengguna/lisensi, sheet-sheet sub judul kosong, dan VBA.
 */
export async function buildPersonalizedOrderExcelAttachments(
  kodeModulStr: string | undefined,
  allowedLabs: string[] | undefined,
  groups: CatalogGroupNode[],
  gasUrl: string,
  licenseMeta: LicenseWorkbookMeta
): Promise<{ filename: string; mimeType: string; base64: string }[]> {
  const { moduleEntries, allEntries } = getActiveEntriesForLicense(kodeModulStr, allowedLabs, groups);
  const attachments: { filename: string; mimeType: string; base64: string }[] = [];
  const safeKey = 'LISENSI';
  const buyerMeta: LicenseWorkbookMeta = {
    ...licenseMeta,
    licenseKey: '',
    clientName: '',
    expiredDate: '',
    adminDirectMode: false,
  };
  const logoPngBytes = await fetchAhaLogoPngBytes();

  for (const modEntry of moduleEntries.slice(0, 4)) {
    const subEntries = allEntries.filter(
      (e) => e.moduleCode === modEntry.moduleCode && e.level === 'subtopic'
    );
    const contentEntries = subEntries.length > 0 ? subEntries : [modEntry];
    const savedCustom = await getCustomModuleWorkbook(modEntry.id);
    let xlsmBytes: Uint8Array;
    if (savedCustom && savedCustom.buffer && isZipOoxmlBytes(savedCustom.buffer)) {
      const rawCopy = savedCustom.buffer.slice(0);
      const parsedWb = XLSX.read(rawCopy, { type: 'array' });
      const { mappedSubSheets } = resolveCustomMappedSubSheets(
        modEntry,
        parsedWb,
        savedCustom.selectedSheets,
        contentEntries
      );
      const applied = getAppliedVba(modEntry.id);
      const vbaCode =
        applied && applied.xlsmVbaCode
          ? patchAppliedVbaConstants(applied.xlsmVbaCode, {
              gasUrl: (gasUrl || '').trim(),
              licenseKey: '',
              clientName: '',
              expiredDate: '',
              adminPassword: (buyerMeta.adminPassword || '').trim() || DEFAULT_EXCEL_ADMIN_PASSWORD,
              adminDirectMode: false,
              isCustomTemplate: true,
              appVersion: APP_VERSION,
            })
          : buildCatalogSheetVbaScript(
              modEntry,
              gasUrl,
              buyerMeta,
              mappedSubSheets.map(({ entry: sub, tabName }) => ({
                label: sub.subTopicLabel || sub.moduleName,
                tabName,
                moduleName: sub.moduleName,
                groupName: sub.groupName,
                categoryName: sub.categoryName,
              })),
              undefined,
              true,
              true
            );
      xlsmBytes = await convertXlsxBytesToXlsmWithVba(new Uint8Array(rawCopy), {
        projectName: 'AHA_MATH_LAB',
        moduleName: 'Mod_AHA_Sheet',
        moduleCode: vbaCode,
        extraModules: [{ name: 'Mod_AHA_Gate', code: buildCatalogSheetVbaGateModule() }],
        workbookCode: CATALOG_WORKBOOK_OPEN_VBA,
        unblockSheet: {
          sheetName: UNBLOCK_TAB_NAME,
          moduleTitle: modEntry.moduleName,
          appVersion: APP_VERSION,
        },
      });
    } else {
      const hasLegacyCustom = Boolean(savedCustom && savedCustom.buffer);
      const { wb, mappedSubSheets } =
        savedCustom && savedCustom.buffer
          ? buildWorkbookFromCustomUpload(
              modEntry,
              savedCustom.buffer.slice(0),
              savedCustom.selectedSheets,
              contentEntries,
              gasUrl,
              buyerMeta
            )
          : buildWorkbookWithInteractiveDashboard(
              [modEntry],
              contentEntries,
              gasUrl,
              buyerMeta
            );
      const applied = getAppliedVba(modEntry.id);
      const vbaCode =
        applied && applied.xlsmVbaCode
          ? patchAppliedVbaConstants(applied.xlsmVbaCode, {
              gasUrl: (gasUrl || '').trim(),
              licenseKey: '',
              clientName: '',
              expiredDate: '',
              adminPassword: (buyerMeta.adminPassword || '').trim() || DEFAULT_EXCEL_ADMIN_PASSWORD,
              adminDirectMode: false,
              isCustomTemplate: hasLegacyCustom,
              appVersion: APP_VERSION,
            })
          : buildCatalogSheetVbaScript(
              modEntry,
              gasUrl,
              buyerMeta,
              mappedSubSheets.map(({ entry: sub, tabName }) => ({
                label: sub.subTopicLabel || sub.moduleName,
                tabName,
                moduleName: sub.moduleName,
                groupName: sub.groupName,
                categoryName: sub.categoryName,
              })),
              undefined,
              hasLegacyCustom,
              true
            );
      xlsmBytes = await convertWorkbookToXlsmBytes(wb, {
        projectName: 'AHA_MATH_LAB',
        moduleName: 'Mod_AHA_Sheet',
        moduleCode: vbaCode,
        extraModules: [{ name: 'Mod_AHA_Gate', code: buildCatalogSheetVbaGateModule() }],
        workbookCode: CATALOG_WORKBOOK_OPEN_VBA,
        logoPngBytes: hasLegacyCustom ? undefined : logoPngBytes,
        unblockSheet: {
          sheetName: UNBLOCK_TAB_NAME,
          moduleTitle: modEntry.moduleName,
          appVersion: APP_VERSION,
        },
      });
    }
    attachments.push({
      filename: `${modEntry.canonicalName}_${safeKey}.xlsm`,
      mimeType: 'application/vnd.ms-excel.sheet.macroEnabled.12',
      base64: uint8ToBase64(xlsmBytes),
    });
  }

  return attachments;
}
