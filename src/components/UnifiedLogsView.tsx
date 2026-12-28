import React, { useEffect, useState } from 'react';
import { Activity, History, LayoutList } from 'lucide-react';
import type {
  ActivityLog,
  LicenseItem,
  LicenseUsageHistoryEntry,
} from '../types/license';
import { ActivityLogsView } from './ActivityLogsView';
import { LicenseUsageHistoryView } from './LicenseUsageHistoryView';

export type UnifiedLogsTab = 'both' | 'usage' | 'activity';

interface UnifiedLogsViewProps {
  licenses: LicenseItem[];
  logs: ActivityLog[];
  usageHistory?: LicenseUsageHistoryEntry[];
  loading: boolean;
  canViewUsage: boolean;
  canViewActivity: boolean;
  canExportPdf?: boolean;
  canClearLogs?: boolean;
  initialTab?: UnifiedLogsTab;
  onRefresh: () => void;
  onClearAllLogs: () => Promise<void>;
  onDeleteLog: (log: ActivityLog) => Promise<void>;
  onDeleteHistoryEntry?: (entry: LicenseUsageHistoryEntry) => Promise<void>;
  onDeleteHistoryByKey?: (licenseKey: string) => Promise<void>;
  onClearAllHistory?: () => Promise<void>;
}

export const UnifiedLogsView: React.FC<UnifiedLogsViewProps> = ({
  licenses,
  logs,
  usageHistory = [],
  loading,
  canViewUsage,
  canViewActivity,
  canExportPdf = true,
  canClearLogs = true,
  initialTab = 'both',
  onRefresh,
  onClearAllLogs,
  onDeleteLog,
  onDeleteHistoryEntry,
  onDeleteHistoryByKey,
  onClearAllHistory,
}) => {
  const resolveDefaultTab = (): UnifiedLogsTab => {
    if (canViewUsage && canViewActivity) {
      if (initialTab === 'usage' || initialTab === 'activity') return initialTab;
      return 'both';
    }
    if (canViewUsage) return 'usage';
    return 'activity';
  };

  const [tab, setTab] = useState<UnifiedLogsTab>(resolveDefaultTab);

  useEffect(() => {
    setTab(resolveDefaultTab());
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialTab, canViewUsage, canViewActivity]);

  const activeTab: UnifiedLogsTab =
    tab === 'both' && canViewUsage && canViewActivity
      ? 'both'
      : tab === 'usage' && canViewUsage
        ? 'usage'
        : tab === 'activity' && canViewActivity
          ? 'activity'
          : canViewUsage && canViewActivity
            ? 'both'
            : canViewUsage
              ? 'usage'
              : 'activity';

  const showUsageTable = (activeTab === 'both' || activeTab === 'usage') && canViewUsage;
  const showActivityTable = (activeTab === 'both' || activeTab === 'activity') && canViewActivity;

  return (
    <div className="space-y-6">
      {/* Bar Kontrol: 2 Tabel Terpisah / Fokus Per Tabel */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white/95 p-3 backdrop-blur-md dark:border-slate-700/80 dark:bg-[#062117]/95">
        <div
          role="tablist"
          aria-label="Filter Tabel Log Lisensi & Log Aktivitas"
          className="inline-flex flex-wrap items-center gap-1.5 rounded-lg bg-slate-100 p-1 dark:bg-[#031A12]"
        >
          {canViewUsage && canViewActivity && (
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'both'}
              onClick={() => setTab('both')}
              className={`inline-flex min-h-[38px] items-center gap-2 rounded-md px-3.5 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap ${
                activeTab === 'both'
                  ? 'bg-slate-900 text-white shadow-sm dark:bg-white dark:text-slate-900'
                  : 'text-slate-700 hover:bg-white hover:text-slate-900 dark:text-slate-200/85 dark:hover:bg-white/10 dark:hover:text-white'
              }`}
            >
              <LayoutList className="h-3.5 w-3.5 shrink-0" />
              <span>Tampilkan 2 Tabel Terpisah</span>
            </button>
          )}

          {canViewUsage && (
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'usage'}
              onClick={() => setTab('usage')}
              className={`inline-flex min-h-[38px] items-center gap-2 rounded-md px-3.5 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap ${
                activeTab === 'usage'
                  ? 'bg-emerald-800 text-white shadow-sm dark:bg-emerald-600'
                  : 'text-emerald-900 hover:bg-emerald-50 dark:text-emerald-200 dark:hover:bg-emerald-900/50 dark:hover:text-white'
              }`}
            >
              <History className="h-3.5 w-3.5 shrink-0" />
              <span>Tabel Log Lisensi</span>
              <span
                className={`rounded px-1.5 py-0.5 font-mono text-[10px] font-bold tabular-nums ${
                  activeTab === 'usage'
                    ? 'bg-white/20 text-white'
                    : 'bg-emerald-100 text-emerald-800 dark:bg-emerald-900/70 dark:text-emerald-200'
                }`}
              >
                {licenses.length}
              </span>
            </button>
          )}

          {canViewActivity && (
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'activity'}
              onClick={() => setTab('activity')}
              className={`inline-flex min-h-[38px] items-center gap-2 rounded-md px-3.5 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap ${
                activeTab === 'activity'
                  ? 'bg-sky-700 text-white shadow-sm dark:bg-sky-600'
                  : 'text-sky-900 hover:bg-sky-50 dark:text-sky-200 dark:hover:bg-sky-900/50 dark:hover:text-white'
              }`}
            >
              <Activity className="h-3.5 w-3.5 shrink-0" />
              <span>Tabel Log Aktivitas</span>
              <span
                className={`rounded px-1.5 py-0.5 font-mono text-[10px] font-bold tabular-nums ${
                  activeTab === 'activity'
                    ? 'bg-white/20 text-white'
                    : 'bg-sky-100 text-sky-800 dark:bg-sky-900/70 dark:text-sky-200'
                }`}
              >
                {logs.length}
              </span>
            </button>
          )}
        </div>

        <p className="px-1 text-[11px] text-slate-600 dark:text-slate-300">
          <strong>Log Lisensi</strong> (hijau, per kode lisensi) dipisahkan jelas dari{' '}
          <strong>Log Aktivitas</strong> (biru, percobaan verifikasi perangkat).
        </p>
      </div>

      {/* TABEL 1: LOG LISENSI (Tema Hijau Emerald) */}
      {showUsageTable && (
        <div className="space-y-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-emerald-200 border-l-4 border-l-emerald-600 bg-emerald-50/90 px-4 py-2.5 dark:border-emerald-700/80 dark:border-l-emerald-400 dark:bg-[#062E22]">
            <div className="flex items-center gap-2 text-xs font-bold text-emerald-950 dark:text-emerald-100">
              <History className="h-4 w-4 text-emerald-700 dark:text-emerald-300" />
              <span>TABEL 1 — LOG LISENSI (Rekap Penggunaan per Kode Lisensi)</span>
            </div>
            <span className="font-mono text-[11px] font-semibold text-emerald-800 dark:text-emerald-300">
              Tab Sheets: Histori_Penggunaan
            </span>
          </div>
          <LicenseUsageHistoryView
            licenses={licenses}
            logs={logs}
            usageHistory={usageHistory}
            loading={loading}
            canExportPdf={canExportPdf}
            canDelete={canClearLogs}
            onRefresh={onRefresh}
            onDeleteHistoryEntry={onDeleteHistoryEntry}
            onDeleteHistoryByKey={onDeleteHistoryByKey}
            onDeleteLog={onDeleteLog}
            onClearAllHistory={onClearAllHistory}
          />
        </div>
      )}

      {/* TABEL 2: LOG AKTIVITAS (Tema Biru Langit / Sky) */}
      {showActivityTable && (
        <div className="space-y-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-sky-200 border-l-4 border-l-sky-600 bg-sky-50/90 px-4 py-2.5 dark:border-sky-700/80 dark:border-l-sky-400 dark:bg-[#0B253A]">
            <div className="flex items-center gap-2 text-xs font-bold text-sky-950 dark:text-sky-100">
              <Activity className="h-4 w-4 text-sky-700 dark:text-sky-300" />
              <span>TABEL 2 — LOG AKTIVITAS (Kronologis Verifikasi &amp; Akses Perangkat)</span>
            </div>
            <span className="font-mono text-[11px] font-semibold text-sky-800 dark:text-sky-300">
              Tab Sheets: Log_Aktivitas
            </span>
          </div>
          <ActivityLogsView
            logs={logs}
            loading={loading}
            canExportPdf={canExportPdf}
            canClearLogs={canClearLogs}
            onRefresh={onRefresh}
            onClearAllLogs={onClearAllLogs}
            onDeleteLog={onDeleteLog}
          />
        </div>
      )}
    </div>
  );
};
