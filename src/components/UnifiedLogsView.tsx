import React, { useEffect, useState } from 'react';
import { Activity, History } from 'lucide-react';
import type {
  ActivityLog,
  LicenseItem,
  LicenseUsageHistoryEntry,
} from '../types/license';
import { ActivityLogsView } from './ActivityLogsView';
import { LicenseUsageHistoryView } from './LicenseUsageHistoryView';

export type UnifiedLogsTab = 'usage' | 'activity';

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
  initialTab = 'usage',
  onRefresh,
  onClearAllLogs,
  onDeleteLog,
  onDeleteHistoryEntry,
  onDeleteHistoryByKey,
  onClearAllHistory,
}) => {
  const resolveDefaultTab = (): UnifiedLogsTab => {
    if (initialTab === 'activity' && canViewActivity) return 'activity';
    if (initialTab === 'usage' && canViewUsage) return 'usage';
    if (canViewUsage) return 'usage';
    return 'activity';
  };

  const [tab, setTab] = useState<UnifiedLogsTab>(resolveDefaultTab);

  useEffect(() => {
    setTab(resolveDefaultTab());
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialTab, canViewUsage, canViewActivity]);

  const activeTab: UnifiedLogsTab =
    tab === 'usage' && canViewUsage
      ? 'usage'
      : tab === 'activity' && canViewActivity
        ? 'activity'
        : canViewUsage
          ? 'usage'
          : 'activity';

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-emerald-200/80 bg-white/95 p-3 backdrop-blur-md dark:border-emerald-800/80 dark:bg-[#062117]/95">
        <div
          role="tablist"
          aria-label="Tab Log Lisensi & Aktivitas"
          className="inline-flex flex-wrap items-center gap-1.5 rounded-lg bg-slate-100 p-1 dark:bg-[#031A12]"
        >
          {canViewUsage && (
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'usage'}
              onClick={() => setTab('usage')}
              className={`inline-flex min-h-[38px] items-center gap-2 rounded-md px-3.5 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap ${
                activeTab === 'usage'
                  ? 'bg-emerald-800 text-white shadow-sm dark:bg-emerald-600'
                  : 'text-slate-700 hover:bg-white hover:text-emerald-900 dark:text-emerald-100/80 dark:hover:bg-emerald-900/50 dark:hover:text-white'
              }`}
            >
              <History className="h-3.5 w-3.5 shrink-0" />
              <span>Log Lisensi</span>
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
                  ? 'bg-emerald-800 text-white shadow-sm dark:bg-emerald-600'
                  : 'text-slate-700 hover:bg-white hover:text-emerald-900 dark:text-emerald-100/80 dark:hover:bg-emerald-900/50 dark:hover:text-white'
              }`}
            >
              <Activity className="h-3.5 w-3.5 shrink-0" />
              <span>Log Aktivitas</span>
              <span
                className={`rounded px-1.5 py-0.5 font-mono text-[10px] font-bold tabular-nums ${
                  activeTab === 'activity'
                    ? 'bg-white/20 text-white'
                    : 'bg-emerald-100 text-emerald-800 dark:bg-emerald-900/70 dark:text-emerald-200'
                }`}
              >
                {logs.length}
              </span>
            </button>
          )}
        </div>

        <p className="px-1 text-[11px] text-slate-500 dark:text-emerald-200/70">
          {activeTab === 'usage'
            ? 'Rekap penggunaan per kode lisensi lengkap dengan status dan tombol hapus.'
            : 'Riwayat mentah verifikasi perangkat & percobaan akses masuk.'}
        </p>
      </div>

      {activeTab === 'usage' && canViewUsage && (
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
      )}

      {activeTab === 'activity' && canViewActivity && (
        <ActivityLogsView
          logs={logs}
          loading={loading}
          canExportPdf={canExportPdf}
          canClearLogs={canClearLogs}
          onRefresh={onRefresh}
          onClearAllLogs={onClearAllLogs}
          onDeleteLog={onDeleteLog}
        />
      )}
    </div>
  );
};
