import React, { useEffect, useMemo, useState } from 'react';
import {
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Clock,
  Eye,
  FileDown,
  History,
  KeyRound,
  Laptop,
  Loader2,
  RefreshCw,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import { getLicenseMaxSlots, getLicenseUsedSlotsCount } from '../services/licenseApi';
import { formatDateIndo, formatDateTimeIndo } from '../services/dateFormat';
import { exportLicenseUsageHistoryPdf } from '../services/pdfExport';
import type {
  ActivityLog,
  LicenseItem,
  LicenseUsageHistoryEntry,
} from '../types/license';
import { PaginationBar } from './PaginationBar';

interface LicenseUsageHistoryViewProps {
  licenses: LicenseItem[];
  logs: ActivityLog[];
  usageHistory?: LicenseUsageHistoryEntry[];
  loading: boolean;
  canExportPdf?: boolean;
  canDelete?: boolean;
  onRefresh: () => void;
  onDeleteHistoryEntry?: (entry: LicenseUsageHistoryEntry) => Promise<void>;
  onDeleteHistoryByKey?: (licenseKey: string) => Promise<void>;
  onDeleteLog?: (log: ActivityLog) => Promise<void>;
  onClearAllHistory?: () => Promise<void>;
}

export interface ComputedLicenseUsageRow {
  license: LicenseItem;
  isOrphaned?: boolean;
  isUsed: boolean;
  statusLabel: 'Sudah Digunakan' | 'Belum Digunakan';
  usedSlots: number;
  maxSlots: number;
  validActivationsCount: number;
  totalAttemptsCount: number;
  lastUsedAt: string;
  lastDeviceInfo: string;
  moduleCodeDisplay: string;
  historyEvents: LicenseUsageHistoryEntry[];
  matchedLogs: ActivityLog[];
}

const PAGE_SIZE = 10;

export function computeLicenseUsageRow(
  lic: LicenseItem,
  logs: ActivityLog[],
  usageHistory: LicenseUsageHistoryEntry[],
  isOrphaned = false
): ComputedLicenseUsageRow {
  const kUp = lic.license_key.trim().toUpperCase();
  const matchedLogs = logs
    .filter((l) => String(l.license_key || '').trim().toUpperCase() === kUp)
    .slice()
    .sort((a, b) => String(b.waktu || '').localeCompare(String(a.waktu || '')));
  const historyEvents = usageHistory
    .filter((h) => String(h.license_key || '').trim().toUpperCase() === kUp)
    .slice()
    .sort((a, b) => String(b.waktu || '').localeCompare(String(a.waktu || '')));

  const usedSlots = getLicenseUsedSlotsCount(lic);
  const maxSlots = getLicenseMaxSlots(lic);

  const validLogs = matchedLogs.filter((l) =>
    String(l.hasil || '').toUpperCase().startsWith('VALID')
  );
  const validHistoryEvents = historyEvents.filter((h) =>
    String(h.status_penggunaan || '').toUpperCase().includes('SUDAH')
  );

  const isUsed =
    usedSlots > 0 ||
    Boolean(lic.last_seen && lic.last_seen.trim()) ||
    validLogs.length > 0 ||
    validHistoryEvents.length > 0;

  const latestValidLog = validLogs[0] || matchedLogs[0];
  const latestHist = validHistoryEvents[0] || historyEvents[0];

  const lastUsedAt =
    lic.last_seen || latestHist?.waktu || latestValidLog?.waktu || '';
  const lastDeviceInfo =
    latestHist?.device_name ||
    latestValidLog?.device_name ||
    lic.slot_1_info ||
    lic.slot_2_info ||
    (lic.extra_slots && lic.extra_slots[0]?.info) ||
    (isUsed ? 'Perangkat Terdaftar' : 'Belum Pernah Aktivasi');

  const moduleCodeDisplay =
    lic.kode_modul ||
    latestHist?.kode_modul ||
    (lic.license_key.includes('-') ? lic.license_key.split('-')[0] : '-');

  return {
    license: lic,
    isOrphaned,
    isUsed,
    statusLabel: isUsed ? 'Sudah Digunakan' : 'Belum Digunakan',
    usedSlots,
    maxSlots,
    validActivationsCount: Math.max(validLogs.length, validHistoryEvents.length, usedSlots),
    totalAttemptsCount: Math.max(historyEvents.length, matchedLogs.length),
    lastUsedAt,
    lastDeviceInfo,
    moduleCodeDisplay,
    historyEvents,
    matchedLogs,
  };
}

export const LicenseUsageHistoryView: React.FC<LicenseUsageHistoryViewProps> = ({
  licenses,
  logs,
  usageHistory = [],
  loading,
  canExportPdf = true,
  canDelete = true,
  onRefresh,
  onDeleteHistoryEntry,
  onDeleteHistoryByKey,
  onDeleteLog,
  onClearAllHistory,
}) => {
  const [statusFilter, setStatusFilter] = useState<'ALL' | 'USED' | 'UNUSED'>('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  const [page, setPage] = useState(1);
  const [selectedRow, setSelectedRow] = useState<ComputedLicenseUsageRow | null>(null);
  const [collapsedKeys, setCollapsedKeys] = useState<Record<string, boolean>>({});
  const [confirmClearAll, setConfirmClearAll] = useState(false);
  const [clearingAll, setClearingAll] = useState(false);
  const [confirmDeleteKey, setConfirmDeleteKey] = useState<string | null>(null);
  const [deletingKey, setDeletingKey] = useState<string | null>(null);
  const [deletingEntryId, setDeletingEntryId] = useState<string | null>(null);

  const computedRows = useMemo<ComputedLicenseUsageRow[]>(() => {
    const knownKeys = new Set<string>();
    const rows = licenses.map((lic) => {
      knownKeys.add(lic.license_key.trim().toUpperCase());
      return computeLicenseUsageRow(lic, logs, usageHistory, false);
    });

    // Sertakan pula histori untuk kode lisensi yang mungkin sudah dihapus dari daftar lisensi aktif
    const orphanMap = new Map<string, LicenseUsageHistoryEntry[]>();
    usageHistory.forEach((entry) => {
      const kUp = String(entry.license_key || '').trim().toUpperCase();
      if (!kUp || knownKeys.has(kUp)) return;
      const list = orphanMap.get(kUp) || [];
      list.push(entry);
      orphanMap.set(kUp, list);
    });

    orphanMap.forEach((events, kUp) => {
      if (events.length === 0) return;
      const sorted = events
        .slice()
        .sort((a, b) => String(b.waktu || '').localeCompare(String(a.waktu || '')));
      const latest = sorted[0];
      rows.push(
        computeLicenseUsageRow(
          {
            license_key: kUp,
            nama_klien: latest.nama_klien || 'Lisensi Dihapus',
            status: 'Nonaktif',
            expired_date: '',
            slot_1_id: '',
            slot_1_info: '',
            slot_2_id: '',
            slot_2_info: '',
            last_seen: latest.waktu || '',
            kode_modul: latest.kode_modul || '',
            max_slots: 2,
          },
          logs,
          usageHistory,
          true
        )
      );
    });

    return rows;
  }, [licenses, logs, usageHistory]);

  const stats = useMemo(() => {
    const total = computedRows.length;
    const used = computedRows.filter((r) => r.isUsed).length;
    const unused = total - used;
    const totalEvents = usageHistory.length;
    return { total, used, unused, totalEvents };
  }, [computedRows, usageHistory.length]);

  const filteredRows = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return computedRows.filter((row) => {
      if (statusFilter === 'USED' && !row.isUsed) return false;
      if (statusFilter === 'UNUSED' && row.isUsed) return false;
      if (!q) return true;
      return (
        row.license.license_key.toLowerCase().includes(q) ||
        row.license.nama_klien.toLowerCase().includes(q) ||
        row.moduleCodeDisplay.toLowerCase().includes(q) ||
        row.lastDeviceInfo.toLowerCase().includes(q) ||
        row.historyEvents.some(
          (ev) =>
            (ev.device_name || '').toLowerCase().includes(q) ||
            (ev.device_id || '').toLowerCase().includes(q) ||
            (ev.keterangan || '').toLowerCase().includes(q)
        )
      );
    });
  }, [computedRows, statusFilter, searchQuery]);

  const totalPages = Math.max(1, Math.ceil(filteredRows.length / PAGE_SIZE));

  useEffect(() => {
    setPage(1);
  }, [statusFilter, searchQuery]);

  useEffect(() => {
    if (page > totalPages) setPage(totalPages);
  }, [page, totalPages]);

  const paginatedRows = filteredRows.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  // Sinkronkan modal detail bila data berubah setelah hapus histori
  useEffect(() => {
    if (!selectedRow) return;
    const refreshed = computedRows.find(
      (r) => r.license.license_key.toUpperCase() === selectedRow.license.license_key.toUpperCase()
    );
    setSelectedRow(refreshed || null);
  }, [computedRows, selectedRow]);

  const toggleExpand = (licenseKey: string) => {
    setCollapsedKeys((prev) => ({
      ...prev,
      [licenseKey]: !prev[licenseKey],
    }));
  };

  const handleClearAll = async () => {
    if (!onClearAllHistory) return;
    setClearingAll(true);
    try {
      await onClearAllHistory();
      setConfirmClearAll(false);
    } finally {
      setClearingAll(false);
    }
  };

  const handleDeleteForKey = async (licenseKey: string) => {
    if (!onDeleteHistoryByKey) return;
    setDeletingKey(licenseKey);
    try {
      await onDeleteHistoryByKey(licenseKey);
      setConfirmDeleteKey(null);
    } finally {
      setDeletingKey(null);
    }
  };

  const handleDeleteEntry = async (entry: LicenseUsageHistoryEntry, idx: number) => {
    if (!onDeleteHistoryEntry) return;
    const entryToken = `${entry.license_key}|${entry.waktu}|${entry.device_id}|${idx}`;
    setDeletingEntryId(entryToken);
    try {
      await onDeleteHistoryEntry(entry);
    } finally {
      setDeletingEntryId(null);
    }
  };

  const handleDeleteActivityLog = async (log: ActivityLog, idx: number) => {
    if (!onDeleteLog) return;
    const entryToken = `log|${log.license_key}|${log.waktu}|${log.device_id}|${idx}`;
    setDeletingEntryId(entryToken);
    try {
      await onDeleteLog(log);
    } finally {
      setDeletingEntryId(null);
    }
  };

  const statusBadgeClass = (statusText: string) => {
    const up = statusText.toUpperCase();
    if (up.includes('SUDAH')) {
      return 'border-emerald-200 bg-emerald-50 text-emerald-800 dark:border-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300';
    }
    if (up.includes('PREFIX') || up.includes('DITOLAK') || up.includes('DIBLOKIR') || up.includes('TIDAK VALID')) {
      return 'border-rose-200 bg-rose-50 text-rose-800 dark:border-rose-900/70 dark:bg-rose-950/50 dark:text-rose-300';
    }
    return 'border-amber-200 bg-amber-50 text-amber-900 dark:border-amber-800/70 dark:bg-amber-950/50 dark:text-amber-300';
  };

  return (
    <div className="space-y-5">
      {/* Ringkasan Statistik Log Lisensi */}
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-xl border border-slate-200 bg-white/95 p-4 backdrop-blur-md dark:border-emerald-800/80 dark:bg-[#062117]/95">
          <p className="text-[11px] font-semibold text-slate-500 dark:text-emerald-200/70">
            Total Kode Lisensi
          </p>
          <p className="mt-1 font-mono text-2xl font-extrabold tabular-nums text-slate-900 dark:text-white">
            {stats.total}
          </p>
        </div>
        <div className="rounded-xl border border-emerald-200 bg-emerald-50/75 p-4 dark:border-emerald-800 dark:bg-[#072B1E]">
          <p className="text-[11px] font-semibold text-emerald-800 dark:text-emerald-300">
            Sudah Digunakan
          </p>
          <p className="mt-1 font-mono text-2xl font-extrabold tabular-nums text-emerald-900 dark:text-white">
            {stats.used}
          </p>
        </div>
        <div className="rounded-xl border border-amber-200 bg-amber-50/75 p-4 dark:border-amber-800/70 dark:bg-amber-950/30">
          <p className="text-[11px] font-semibold text-amber-900 dark:text-amber-300">
            Belum Digunakan
          </p>
          <p className="mt-1 font-mono text-2xl font-extrabold tabular-nums text-amber-950 dark:text-amber-100">
            {stats.unused}
          </p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white/95 p-4 backdrop-blur-md dark:border-emerald-800/80 dark:bg-[#062117]/95">
          <p className="text-[11px] font-semibold text-slate-500 dark:text-emerald-200/70">
            Total Rekaman Histori
          </p>
          <p className="mt-1 font-mono text-2xl font-extrabold tabular-nums text-slate-900 dark:text-white">
            {stats.totalEvents}
          </p>
        </div>
      </div>

      {/* Daftar Log Lisensi Per Kode Lisensi */}
      <section className="rounded-xl border border-emerald-200 bg-white/95 backdrop-blur-md dark:border-emerald-800/80 dark:bg-[#062117]/95">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-emerald-200 bg-emerald-50/60 p-4 sm:px-6 dark:border-emerald-800/80 dark:bg-[#073022]/80">
          <div>
            <div className="flex items-center gap-2">
              <History className="h-4 w-4 text-emerald-700 dark:text-emerald-400" />
              <h2 className="text-base font-bold text-emerald-950 dark:text-white">
                Log Lisensi — Histori Per Kode Lisensi
              </h2>
            </div>
            <p className="mt-0.5 text-xs text-emerald-800/80 dark:text-emerald-200/80">
              Histori dikelompokkan per kode lisensi untuk memantau status{' '}
              <strong>Sudah Digunakan</strong> vs <strong>Belum Digunakan</strong> serta menghapus histori lama (sinkron dengan tab <code>Histori_Penggunaan</code>).
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Cari lisensi, klien, modul..."
                className="min-h-[40px] w-52 rounded-lg border border-slate-300 bg-white pl-8 pr-3 text-xs text-slate-900 caret-emerald-700 placeholder:text-slate-400 focus:border-emerald-700 focus:bg-white focus:text-slate-900 focus:outline-none dark:border-emerald-800 dark:bg-[#031A12] dark:text-white dark:caret-emerald-300 dark:focus:bg-[#041F15] dark:focus:text-white"
              />
            </div>

            <div className="flex items-center gap-1 rounded-lg bg-slate-100 p-1 dark:bg-[#031A12]">
              <button
                type="button"
                onClick={() => setStatusFilter('ALL')}
                className={`min-h-[34px] rounded-md px-3 text-xs font-semibold transition-colors whitespace-nowrap ${
                  statusFilter === 'ALL'
                    ? 'bg-white text-emerald-950 shadow-xs dark:bg-[#0B3526] dark:text-white'
                    : 'text-slate-600 hover:text-slate-900 dark:text-emerald-200/70'
                }`}
              >
                Semua ({stats.total})
              </button>
              <button
                type="button"
                onClick={() => setStatusFilter('USED')}
                className={`min-h-[34px] rounded-md px-3 text-xs font-semibold transition-colors whitespace-nowrap ${
                  statusFilter === 'USED'
                    ? 'bg-white text-emerald-950 shadow-xs dark:bg-[#0B3526] dark:text-white'
                    : 'text-slate-600 hover:text-slate-900 dark:text-emerald-200/70'
                }`}
              >
                Sudah Digunakan ({stats.used})
              </button>
              <button
                type="button"
                onClick={() => setStatusFilter('UNUSED')}
                className={`min-h-[34px] rounded-md px-3 text-xs font-semibold transition-colors whitespace-nowrap ${
                  statusFilter === 'UNUSED'
                    ? 'bg-white text-emerald-950 shadow-xs dark:bg-[#0B3526] dark:text-white'
                    : 'text-slate-600 hover:text-slate-900 dark:text-emerald-200/70'
                }`}
              >
                Belum Digunakan ({stats.unused})
              </button>
            </div>

            {canExportPdf && (
              <button
                type="button"
                disabled={filteredRows.length === 0}
                onClick={() => exportLicenseUsageHistoryPdf(filteredRows)}
                className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border border-emerald-300 bg-emerald-50 px-3.5 text-xs font-semibold text-emerald-900 hover:bg-emerald-100 disabled:opacity-50 dark:border-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-200 whitespace-nowrap"
              >
                <FileDown className="h-3.5 w-3.5" />
                <span>Ekspor PDF</span>
              </button>
            )}

            {canDelete && onClearAllHistory && usageHistory.length > 0 && (
              confirmClearAll ? (
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    disabled={clearingAll}
                    onClick={handleClearAll}
                    className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg bg-rose-700 px-3 text-xs font-semibold text-white hover:bg-rose-800 disabled:opacity-60 whitespace-nowrap"
                  >
                    {clearingAll ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Trash2 className="h-3.5 w-3.5" />}
                    <span>Konfirmasi Hapus Semua</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmClearAll(false)}
                    className="min-h-[40px] rounded-lg border border-slate-300 bg-white px-2.5 text-xs font-semibold text-slate-600 hover:bg-slate-50 dark:border-emerald-800 dark:bg-[#092C1F] dark:text-emerald-200"
                  >
                    Batal
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => setConfirmClearAll(true)}
                  className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border border-rose-300 bg-rose-50 px-3 text-xs font-semibold text-rose-800 hover:bg-rose-100 dark:border-rose-900/70 dark:bg-rose-950/50 dark:text-rose-200 whitespace-nowrap"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  <span>Hapus Semua Histori</span>
                </button>
              )
            )}

            <button
              type="button"
              onClick={onRefresh}
              disabled={loading}
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-60 dark:border-emerald-800 dark:bg-[#092C1F] dark:text-emerald-100 whitespace-nowrap"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
              <span>Refresh</span>
            </button>
          </div>
        </div>

        {filteredRows.length === 0 ? (
          <div className="p-10 text-center text-sm text-slate-500 dark:text-emerald-200/60">
            Tidak ada kode lisensi yang sesuai dengan filter atau pencarian saat ini.
          </div>
        ) : (
          <>
            <div className="divide-y divide-slate-200 dark:divide-emerald-800/70">
              {paginatedRows.map((row) => {
                const kKey = row.license.license_key;
                const isCollapsed = Boolean(collapsedKeys[kKey]);
                const hasAnyEvents = row.historyEvents.length > 0 || row.matchedLogs.length > 0;
                const isConfirmingKey = confirmDeleteKey === kKey;
                const isDeletingThisKey = deletingKey === kKey;

                return (
                  <div key={kKey} className="p-4 sm:px-6 sm:py-5">
                    {/* Header Grup Per Kode Lisensi */}
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div className="min-w-0 space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <KeyRound className="h-4 w-4 shrink-0 text-emerald-700 dark:text-emerald-400" />
                          <code className="font-mono text-sm font-extrabold text-slate-900 dark:text-white">
                            {kKey}
                          </code>
                          {row.isUsed ? (
                            <span className="inline-flex items-center gap-1 rounded-md border border-emerald-200 bg-emerald-50 px-2 py-0.5 text-[11px] font-semibold text-emerald-800 dark:border-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300">
                              <CheckCircle2 className="h-3 w-3" />
                              <span>Sudah Digunakan</span>
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 rounded-md border border-amber-200 bg-amber-50 px-2 py-0.5 text-[11px] font-semibold text-amber-900 dark:border-amber-800/70 dark:bg-amber-950/50 dark:text-amber-300">
                              <Clock className="h-3 w-3" />
                              <span>Belum Digunakan</span>
                            </span>
                          )}
                          {row.isOrphaned && (
                            <span className="rounded-md border border-slate-300 bg-slate-100 px-2 py-0.5 text-[10px] font-semibold text-slate-700 dark:border-emerald-800 dark:bg-emerald-950 dark:text-emerald-200">
                              Lisensi Sudah Dihapus
                            </span>
                          )}
                        </div>

                        <p className="text-xs font-medium text-slate-700 dark:text-emerald-100">
                          {row.license.nama_klien} · Modul:{' '}
                          <span className="font-mono font-bold">{row.moduleCodeDisplay}</span> · Slot:{' '}
                          <span className="font-mono font-semibold tabular-nums">
                            {row.usedSlots}/{row.maxSlots}
                          </span>
                          {!row.isOrphaned && (
                            <>
                              {' '}
                              · Status Lisensi: <strong>{row.license.status}</strong> · Exp:{' '}
                              <span className="font-mono">{row.license.expired_date ? formatDateIndo(row.license.expired_date) : 'Selamanya'}</span>
                            </>
                          )}
                        </p>

                        <p className="text-[11px] text-slate-500 dark:text-emerald-200/70">
                          Terakhir dipakai: <span className="font-mono">{row.lastUsedAt ? formatDateTimeIndo(row.lastUsedAt) : 'Belum pernah diakses'}</span>
                          {row.lastUsedAt && row.lastDeviceInfo ? ` · ${row.lastDeviceInfo}` : ''}
                        </p>
                      </div>

                      <div className="flex flex-wrap items-center gap-2">
                        {!row.isOrphaned && (
                          <button
                            type="button"
                            onClick={() => setSelectedRow(row)}
                            className="inline-flex min-h-[34px] items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-2.5 text-xs font-semibold text-slate-700 hover:bg-emerald-50 hover:text-emerald-900 dark:border-emerald-800 dark:bg-[#092C1F] dark:text-emerald-100"
                          >
                            <Eye className="h-3.5 w-3.5" />
                            <span>Detail Slot</span>
                          </button>
                        )}

                        {canDelete && onDeleteHistoryByKey && row.historyEvents.length > 0 && (
                          isConfirmingKey ? (
                            <div className="flex items-center gap-1">
                              <button
                                type="button"
                                disabled={isDeletingThisKey}
                                onClick={() => handleDeleteForKey(kKey)}
                                className="inline-flex min-h-[34px] items-center gap-1 rounded-lg bg-rose-700 px-2.5 text-xs font-semibold text-white hover:bg-rose-800 disabled:opacity-60"
                              >
                                {isDeletingThisKey ? (
                                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                                ) : (
                                  <Trash2 className="h-3.5 w-3.5" />
                                )}
                                <span>Hapus ({row.historyEvents.length})?</span>
                              </button>
                              <button
                                type="button"
                                onClick={() => setConfirmDeleteKey(null)}
                                className="min-h-[34px] rounded-lg border border-slate-300 bg-white px-2 text-xs font-semibold text-slate-600 dark:border-emerald-800 dark:bg-[#092C1F] dark:text-emerald-200"
                              >
                                Batal
                              </button>
                            </div>
                          ) : (
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteKey(kKey)}
                              className="inline-flex min-h-[34px] items-center gap-1.5 rounded-lg border border-rose-200 bg-rose-50 px-2.5 text-xs font-semibold text-rose-800 hover:bg-rose-100 dark:border-rose-900/70 dark:bg-rose-950/40 dark:text-rose-200"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                              <span>Hapus Histori</span>
                            </button>
                          )
                        )}

                        <button
                          type="button"
                          onClick={() => toggleExpand(kKey)}
                          className="inline-flex min-h-[34px] items-center gap-1 rounded-lg border border-slate-200 bg-slate-50 px-2.5 text-xs font-semibold text-slate-700 hover:bg-slate-100 dark:border-emerald-800/80 dark:bg-[#031A12] dark:text-emerald-200"
                        >
                          {isCollapsed ? (
                            <>
                              <ChevronDown className="h-3.5 w-3.5" />
                              <span>Tampilkan Log ({row.historyEvents.length || row.matchedLogs.length})</span>
                            </>
                          ) : (
                            <>
                              <ChevronUp className="h-3.5 w-3.5" />
                              <span>Sembunyikan ({row.historyEvents.length || row.matchedLogs.length})</span>
                            </>
                          )}
                        </button>
                      </div>
                    </div>

                    {/* Daftar Histori Penggunaan Khusus Kode Lisensi Ini */}
                    {!isCollapsed && (
                      <div className="mt-3 rounded-xl border border-slate-200/90 bg-slate-50/75 p-3 dark:border-emerald-800/70 dark:bg-[#031A12]/70">
                        {row.historyEvents.length > 0 ? (
                          <div className="space-y-2">
                            {row.historyEvents.map((ev, idx) => {
                              const entryToken = `${ev.license_key}|${ev.waktu}|${ev.device_id}|${idx}`;
                              const busyEntry = deletingEntryId === entryToken;
                              return (
                                <div
                                  key={entryToken}
                                  className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs dark:border-emerald-800/80 dark:bg-[#062117]"
                                >
                                  <div className="min-w-0 flex-1 space-y-0.5">
                                    <div className="flex flex-wrap items-center gap-2">
                                      <span
                                        className={`inline-flex items-center rounded border px-2 py-0.5 text-[10px] font-bold ${statusBadgeClass(
                                          ev.status_penggunaan
                                        )}`}
                                      >
                                        {ev.status_penggunaan}
                                      </span>
                                      <span className="font-mono text-[11px] font-semibold text-slate-700 dark:text-emerald-200">
                                        {ev.slot_digunakan || '-'}
                                      </span>
                                      <span className="font-mono text-[11px] text-slate-500 dark:text-emerald-200/60">
                                        {formatDateTimeIndo(ev.waktu)}
                                      </span>
                                    </div>
                                    <p className="text-[11px] text-slate-700 dark:text-emerald-100">
                                      Perangkat: <strong>{ev.device_name || '-'}</strong>{' '}
                                      <span className="font-mono text-slate-500 dark:text-emerald-200/70">
                                        ({ev.device_id || '-'})
                                      </span>
                                      {ev.keterangan ? ` · ${ev.keterangan}` : ''}
                                    </p>
                                  </div>

                                  {canDelete && onDeleteHistoryEntry && (
                                    <button
                                      type="button"
                                      disabled={busyEntry}
                                      onClick={() => handleDeleteEntry(ev, idx)}
                                      title="Hapus baris histori ini"
                                      className="inline-flex min-h-[30px] items-center gap-1 rounded-md border border-rose-200 bg-rose-50 px-2.5 text-[11px] font-semibold text-rose-800 hover:bg-rose-100 disabled:opacity-60 dark:border-rose-900/70 dark:bg-rose-950/50 dark:text-rose-200"
                                    >
                                      {busyEntry ? (
                                        <Loader2 className="h-3 w-3 animate-spin" />
                                      ) : (
                                        <Trash2 className="h-3 w-3" />
                                      )}
                                      <span>Hapus</span>
                                    </button>
                                  )}
                                </div>
                              );
                            })}
                          </div>
                        ) : hasAnyEvents ? (
                          <div className="space-y-2">
                            {row.matchedLogs.map((log, i) => {
                              const entryToken = `log|${log.license_key}|${log.waktu}|${log.device_id}|${i}`;
                              const busyEntry = deletingEntryId === entryToken;
                              return (
                                <div
                                  key={entryToken}
                                  className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs dark:border-emerald-800/80 dark:bg-[#062117]"
                                >
                                  <div className="min-w-0 flex-1 space-y-0.5">
                                    <div className="flex flex-wrap items-center gap-2">
                                      <span
                                        className={`inline-flex items-center rounded border px-2 py-0.5 text-[10px] font-bold ${statusBadgeClass(
                                          String(log.hasil || '').toUpperCase().startsWith('VALID')
                                            ? 'SUDAH DIGUNAKAN'
                                            : log.hasil
                                        )}`}
                                      >
                                        {log.hasil}
                                      </span>
                                      <span className="font-mono text-[11px] text-slate-500 dark:text-emerald-200/60">
                                        {formatDateTimeIndo(log.waktu)}
                                      </span>
                                    </div>
                                    <p className="text-[11px] text-slate-700 dark:text-emerald-100">
                                      Perangkat: <strong>{log.device_name || '-'}</strong>{' '}
                                      <span className="font-mono text-slate-500 dark:text-emerald-200/70">
                                        ({log.device_id || '-'})
                                      </span>
                                    </p>
                                  </div>
                                  {canDelete && onDeleteLog && (
                                    <button
                                      type="button"
                                      disabled={busyEntry}
                                      onClick={() => handleDeleteActivityLog(log, i)}
                                      title="Hapus baris log ini"
                                      className="inline-flex min-h-[30px] items-center gap-1 rounded-md border border-rose-200 bg-rose-50 px-2.5 text-[11px] font-semibold text-rose-800 hover:bg-rose-100 disabled:opacity-60 dark:border-rose-900/70 dark:bg-rose-950/50 dark:text-rose-200"
                                    >
                                      {busyEntry ? (
                                        <Loader2 className="h-3 w-3 animate-spin" />
                                      ) : (
                                        <Trash2 className="h-3 w-3" />
                                      )}
                                      <span>Hapus</span>
                                    </button>
                                  )}
                                </div>
                              );
                            })}
                          </div>
                        ) : (
                          <p className="py-1 text-center text-[11px] text-slate-500 dark:text-emerald-200/60">
                            Belum pernah digunakan — belum ada rekaman aktivasi untuk kode lisensi ini.
                          </p>
                        )}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>

            <PaginationBar
              currentPage={page}
              totalItems={filteredRows.length}
              pageSize={PAGE_SIZE}
              onPageChange={setPage}
            />
          </>
        )}
      </section>

      {/* Modal Detail Slot & Histori Per Kode Lisensi */}
      {selectedRow && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#031A12]/70 p-4 backdrop-blur-xs"
        >
          <div className="flex max-h-[88vh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl border border-emerald-200 bg-white shadow-2xl dark:border-emerald-800 dark:bg-[#062117]">
            <div className="flex items-center justify-between gap-3 border-b border-slate-200 bg-[#064E3B] px-5 py-4 text-white dark:border-emerald-800">
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <KeyRound className="h-4 w-4 shrink-0 text-emerald-300" />
                  <h3 className="truncate font-mono text-sm font-bold">
                    {selectedRow.license.license_key}
                  </h3>
                </div>
                <p className="mt-0.5 truncate text-xs text-emerald-100">
                  {selectedRow.license.nama_klien} · Status: {selectedRow.statusLabel}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedRow(null)}
                aria-label="Tutup detail log lisensi"
                className="rounded-lg p-1.5 text-emerald-100 hover:bg-white/15"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="flex-1 space-y-5 overflow-y-auto p-5 text-xs">
              <div className="grid gap-3 sm:grid-cols-2">
                <div className="rounded-xl border border-slate-200 bg-slate-50 p-3 dark:border-emerald-800 dark:bg-[#031A12]">
                  <p className="text-[11px] font-bold text-slate-600 dark:text-emerald-300">
                    Slot 1
                  </p>
                  <p className="mt-1 font-mono text-xs font-semibold text-slate-900 dark:text-white">
                    {selectedRow.license.slot_1_id || 'Kosong (Belum Digunakan)'}
                  </p>
                  <p className="mt-0.5 text-[11px] text-slate-500 dark:text-emerald-200/70">
                    {selectedRow.license.slot_1_info || '-'}
                  </p>
                </div>
                <div className="rounded-xl border border-slate-200 bg-slate-50 p-3 dark:border-emerald-800 dark:bg-[#031A12]">
                  <p className="text-[11px] font-bold text-slate-600 dark:text-emerald-300">
                    Slot 2
                  </p>
                  <p className="mt-1 font-mono text-xs font-semibold text-slate-900 dark:text-white">
                    {selectedRow.license.slot_2_id || 'Kosong (Belum Digunakan)'}
                  </p>
                  <p className="mt-0.5 text-[11px] text-slate-500 dark:text-emerald-200/70">
                    {selectedRow.license.slot_2_info || '-'}
                  </p>
                </div>
              </div>

              {selectedRow.license.extra_slots && selectedRow.license.extra_slots.length > 0 && (
                <div>
                  <p className="mb-2 text-xs font-bold text-slate-800 dark:text-emerald-200">
                    Slot Ekstra ({selectedRow.license.extra_slots.length})
                  </p>
                  <div className="space-y-2">
                    {selectedRow.license.extra_slots.map((slot, idx) => (
                      <div
                        key={`${slot.id}-${idx}`}
                        className="flex items-center justify-between gap-2 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 dark:border-emerald-800 dark:bg-[#031A12]"
                      >
                        <div className="flex items-center gap-2">
                          <Laptop className="h-3.5 w-3.5 text-emerald-700 dark:text-emerald-400" />
                          <span className="font-mono font-bold text-slate-900 dark:text-white">
                            Slot {3 + idx}: {slot.id}
                          </span>
                        </div>
                        <span className="text-[11px] text-slate-500 dark:text-emerald-200/70">
                          {slot.info}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              <div>
                <div className="mb-2 flex items-center justify-between gap-2">
                  <h4 className="text-xs font-bold text-slate-800 dark:text-emerald-200">
                    Jejak Penggunaan &amp; Verifikasi ({selectedRow.historyEvents.length || selectedRow.matchedLogs.length})
                  </h4>
                  {canDelete && onDeleteHistoryByKey && selectedRow.historyEvents.length > 0 && (
                    <button
                      type="button"
                      disabled={deletingKey === selectedRow.license.license_key}
                      onClick={() => handleDeleteForKey(selectedRow.license.license_key)}
                      className="inline-flex items-center gap-1 rounded-md border border-rose-200 bg-rose-50 px-2.5 py-1 text-[11px] font-semibold text-rose-800 hover:bg-rose-100 dark:border-rose-900/70 dark:bg-rose-950/50 dark:text-rose-200"
                    >
                      <Trash2 className="h-3 w-3" />
                      <span>Hapus Semua Histori Lisensi Ini</span>
                    </button>
                  )}
                </div>

                {selectedRow.historyEvents.length > 0 ? (
                  <div className="space-y-2">
                    {selectedRow.historyEvents.map((ev, i) => {
                      const entryToken = `${ev.license_key}|${ev.waktu}|${ev.device_id}|${i}`;
                      const busyEntry = deletingEntryId === entryToken;
                      return (
                        <div
                          key={entryToken}
                          className="flex items-start justify-between gap-3 rounded-lg border border-slate-200 bg-white px-3 py-2.5 dark:border-emerald-800 dark:bg-[#031A12]"
                        >
                          <div className="min-w-0 flex-1">
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <span className="font-bold text-emerald-800 dark:text-emerald-300">
                                {ev.status_penggunaan} · {ev.slot_digunakan || '-'}
                              </span>
                              <span className="font-mono text-[10px] text-slate-500 dark:text-emerald-200/60">
                                {formatDateTimeIndo(ev.waktu)}
                              </span>
                            </div>
                            <p className="mt-1 text-[11px] text-slate-700 dark:text-emerald-100">
                              {ev.device_name || '-'} ({ev.device_id || '-'})
                            </p>
                            {ev.keterangan && (
                              <p className="mt-0.5 text-[11px] text-slate-500 dark:text-emerald-200/70">
                                {ev.keterangan}
                              </p>
                            )}
                          </div>
                          {canDelete && onDeleteHistoryEntry && (
                            <button
                              type="button"
                              disabled={busyEntry}
                              onClick={() => handleDeleteEntry(ev, i)}
                              className="inline-flex shrink-0 items-center gap-1 rounded-md border border-rose-200 bg-rose-50 px-2 py-1 text-[11px] font-semibold text-rose-800 hover:bg-rose-100 dark:border-rose-900/70 dark:bg-rose-950/50 dark:text-rose-200"
                            >
                              {busyEntry ? (
                                <Loader2 className="h-3 w-3 animate-spin" />
                              ) : (
                                <Trash2 className="h-3 w-3" />
                              )}
                              <span>Hapus</span>
                            </button>
                          )}
                        </div>
                      );
                    })}
                  </div>
                ) : selectedRow.matchedLogs.length > 0 ? (
                  <div className="space-y-2">
                    {selectedRow.matchedLogs.map((log, i) => {
                      const entryToken = `log|${log.license_key}|${log.waktu}|${log.device_id}|${i}`;
                      const busyEntry = deletingEntryId === entryToken;
                      return (
                        <div
                          key={entryToken}
                          className="flex items-start justify-between gap-3 rounded-lg border border-slate-200 bg-white px-3 py-2 dark:border-emerald-800 dark:bg-[#031A12]"
                        >
                          <div className="min-w-0 flex-1">
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <p className="font-semibold text-slate-800 dark:text-white">
                                {log.hasil} · {log.device_name || '-'}
                              </p>
                              <span className="font-mono text-[10px] text-slate-500 dark:text-emerald-200/60">
                                {formatDateTimeIndo(log.waktu)}
                              </span>
                            </div>
                            <p className="font-mono text-[10px] text-slate-500 dark:text-emerald-200/60">
                              {log.device_id}
                            </p>
                          </div>
                          {canDelete && onDeleteLog && (
                            <button
                              type="button"
                              disabled={busyEntry}
                              onClick={() => handleDeleteActivityLog(log, i)}
                              title="Hapus baris log ini"
                              className="inline-flex shrink-0 items-center gap-1 rounded-md border border-rose-200 bg-rose-50 px-2 py-1 text-[11px] font-semibold text-rose-800 hover:bg-rose-100 disabled:opacity-60 dark:border-rose-900/70 dark:bg-rose-950/50 dark:text-rose-200"
                            >
                              {busyEntry ? (
                                <Loader2 className="h-3 w-3 animate-spin" />
                              ) : (
                                <Trash2 className="h-3 w-3" />
                              )}
                              <span>Hapus</span>
                            </button>
                          )}
                        </div>
                      );
                    })}
                  </div>
                ) : (
                  <div className="rounded-xl border border-amber-200 bg-amber-50/70 p-4 text-center text-xs text-amber-900 dark:border-amber-800/70 dark:bg-amber-950/30 dark:text-amber-200">
                    Lisensi ini belum pernah diaktivasi di file Excel mana pun.
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
