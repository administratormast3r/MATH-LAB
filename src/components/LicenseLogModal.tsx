import React, { useMemo, useState } from 'react';
import {
  Activity,
  CheckCircle2,
  Clock,
  History,
  Laptop,
  Loader2,
  ScrollText,
  Search,
  ShieldAlert,
  Trash2,
  X,
} from 'lucide-react';
import type {
  ActivityLog,
  LicenseItem,
  LicenseUsageHistoryEntry,
} from '../types/license';
import { formatDateIndo, formatDateTimeIndo } from '../services/dateFormat';
import { computeLicenseUsageRow } from './LicenseUsageHistoryView';

interface LicenseLogModalProps {
  item: LicenseItem | null;
  logs: ActivityLog[];
  usageHistory: LicenseUsageHistoryEntry[];
  canClearLogs?: boolean;
  onClose: () => void;
  onDeleteUsageEntry?: (entry: LicenseUsageHistoryEntry) => Promise<void>;
  onDeleteUsageByKey?: (licenseKey: string) => Promise<void>;
  onDeleteActivityLog?: (log: ActivityLog) => Promise<void>;
}

type ModalLogTab = 'usage' | 'activity';

function getStatusBadgeClass(status: string): string {
  const s = String(status || '').toUpperCase();
  if (s.includes('SUDAH') || (s.includes('VALID') && !s.includes('INVALID'))) {
    return 'border-emerald-200 bg-emerald-50 text-emerald-800 dark:border-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300';
  }
  if (s.includes('PREFIX') || s.includes('DITOLAK') || s.includes('DIBLOKIR') || s.includes('TIDAK VALID')) {
    return 'border-rose-200 bg-rose-50 text-rose-800 dark:border-rose-900/70 dark:bg-rose-950/50 dark:text-rose-300';
  }
  return 'border-amber-200 bg-amber-50 text-amber-900 dark:border-amber-800/70 dark:bg-amber-950/50 dark:text-amber-300';
}

export const LicenseLogModal: React.FC<LicenseLogModalProps> = ({
  item,
  logs,
  usageHistory,
  canClearLogs = false,
  onClose,
  onDeleteUsageEntry,
  onDeleteUsageByKey,
  onDeleteActivityLog,
}) => {
  const [activeTab, setActiveTab] = useState<ModalLogTab>('usage');
  const [searchTerm, setSearchTerm] = useState('');
  const [confirmClearKey, setConfirmClearKey] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);

  const computed = useMemo(() => {
    if (!item) return null;
    return computeLicenseUsageRow(item, logs, usageHistory, false);
  }, [item, logs, usageHistory]);

  const filteredUsage = useMemo(() => {
    if (!computed) return [];
    const q = searchTerm.trim().toLowerCase();
    return computed.historyEvents.filter((u) => {
      if (!q) return true;
      return (
        String(u.device_id || '').toLowerCase().includes(q) ||
        String(u.device_name || '').toLowerCase().includes(q) ||
        String(u.status_penggunaan || '').toLowerCase().includes(q) ||
        String(u.keterangan || '').toLowerCase().includes(q) ||
        String(u.waktu || '').toLowerCase().includes(q)
      );
    });
  }, [computed, searchTerm]);

  const filteredActivity = useMemo(() => {
    if (!computed) return [];
    const q = searchTerm.trim().toLowerCase();
    return computed.matchedLogs.filter((l) => {
      if (!q) return true;
      return (
        String(l.device_id || '').toLowerCase().includes(q) ||
        String(l.device_name || '').toLowerCase().includes(q) ||
        String(l.hasil || '').toLowerCase().includes(q) ||
        String(l.waktu || '').toLowerCase().includes(q)
      );
    });
  }, [computed, searchTerm]);

  if (!item || !computed) return null;

  // Samakan persis dengan tampilan halaman Log Lisensi:
  // bila historyEvents (Histori_Penggunaan) kosong, tampilkan matchedLogs (Log_Aktivitas) sebagai fallback!
  const usageDisplayCount =
    computed.historyEvents.length > 0
      ? computed.historyEvents.length
      : computed.matchedLogs.length;
  const usingFallbackLogs =
    computed.historyEvents.length === 0 && computed.matchedLogs.length > 0;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="license-log-modal-title"
      onClick={onClose}
      className="fixed inset-0 z-50 flex items-end justify-center bg-[#031A12]/75 p-0 backdrop-blur-sm transition-opacity duration-200 sm:items-center sm:p-4"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="flex max-h-[92vh] w-full max-w-3xl flex-col overflow-hidden rounded-t-2xl border border-emerald-200 bg-white shadow-2xl sm:rounded-2xl dark:border-emerald-800 dark:bg-[#062117] dark:text-emerald-50"
      >
        {/* Header Popup — identik dengan ringkasan pada halaman Log Lisensi */}
        <div className="flex items-start justify-between gap-4 border-b border-slate-200 px-6 py-4 dark:border-emerald-800">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <ScrollText className="h-5 w-5 shrink-0 text-[#064E3B] dark:text-emerald-300" />
              <h2
                id="license-log-modal-title"
                className="text-base font-bold text-slate-900 dark:text-white"
              >
                Log Khusus Lisensi
              </h2>
              <span
                className={`inline-flex items-center gap-1 rounded-md border px-2 py-0.5 text-[11px] font-bold ${
                  computed.isUsed
                    ? 'border-emerald-200 bg-emerald-50 text-emerald-800 dark:border-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300'
                    : 'border-amber-200 bg-amber-50 text-amber-900 dark:border-amber-800/70 dark:bg-amber-950/50 dark:text-amber-300'
                }`}
              >
                {computed.isUsed ? <CheckCircle2 className="h-3 w-3" /> : <Clock className="h-3 w-3" />}
                <span>{computed.statusLabel}</span>
              </span>
            </div>
            <p className="mt-1 text-xs font-medium text-slate-700 dark:text-emerald-100">
              {item.nama_klien} · Kode:{' '}
              <code className="font-mono font-extrabold text-emerald-800 dark:text-emerald-300">
                {item.license_key}
              </code>{' '}
              · Modul: <span className="font-mono font-bold">{computed.moduleCodeDisplay}</span> · Slot:{' '}
              <span className="font-mono font-semibold tabular-nums">
                {computed.usedSlots}/{computed.maxSlots}
              </span>
            </p>
            <p className="mt-0.5 text-[11px] text-slate-500 dark:text-emerald-200/70">
              Terakhir dipakai: <span className="font-mono">{computed.lastUsedAt ? formatDateTimeIndo(computed.lastUsedAt) : 'Belum pernah diakses'}</span>
              {computed.lastUsedAt && computed.lastDeviceInfo ? ` · ${computed.lastDeviceInfo}` : ''} · Exp:{' '}
              <span className="font-mono">{item.expired_date ? formatDateIndo(item.expired_date) : 'Selamanya'}</span>
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup popup log lisensi"
            className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-lg text-slate-500 transition-colors hover:bg-slate-100 dark:text-emerald-200/70 dark:hover:bg-emerald-900/60 dark:hover:text-white"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Bar Tab & Pencarian */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 bg-slate-50/75 px-6 py-3 dark:border-emerald-800/80 dark:bg-[#031A12]">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setActiveTab('usage')}
              className={`inline-flex min-h-[36px] items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
                activeTab === 'usage'
                  ? 'bg-[#064E3B] text-white'
                  : 'border border-slate-200 bg-white text-slate-700 hover:bg-emerald-50 dark:border-emerald-800 dark:bg-[#092C1F] dark:text-emerald-100'
              }`}
            >
              <History className="h-3.5 w-3.5" />
              <span>Log Lisensi ({usageDisplayCount})</span>
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('activity')}
              className={`inline-flex min-h-[36px] items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
                activeTab === 'activity'
                  ? 'bg-[#064E3B] text-white'
                  : 'border border-slate-200 bg-white text-slate-700 hover:bg-emerald-50 dark:border-emerald-800 dark:bg-[#092C1F] dark:text-emerald-100'
              }`}
            >
              <Activity className="h-3.5 w-3.5" />
              <span>Log Aktivitas ({computed.matchedLogs.length})</span>
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="relative">
              <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
              <input
                type="search"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Cari perangkat / status..."
                className="h-9 w-48 rounded-lg border border-slate-300 bg-white pl-8 pr-2.5 text-xs text-slate-900 caret-emerald-700 placeholder:text-slate-400 focus:border-emerald-700 focus:bg-white focus:text-slate-900 focus:outline-none dark:border-emerald-800 dark:bg-[#062117] dark:text-white dark:caret-emerald-300 dark:placeholder:text-emerald-200/40 dark:focus:bg-[#062117] dark:focus:text-white"
              />
            </div>

            {activeTab === 'usage' &&
              canClearLogs &&
              onDeleteUsageByKey &&
              computed.historyEvents.length > 0 &&
              (!confirmClearKey ? (
                <button
                  type="button"
                  onClick={() => setConfirmClearKey(true)}
                  className="inline-flex h-9 items-center gap-1 rounded-lg border border-rose-200 bg-rose-50 px-2.5 text-xs font-semibold text-rose-800 hover:bg-rose-100 dark:border-rose-900/60 dark:bg-rose-950/50 dark:text-rose-200"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  <span>Hapus Semua Histori</span>
                </button>
              ) : (
                <div className="inline-flex items-center gap-1">
                  <button
                    type="button"
                    disabled={busyId === 'clear-key'}
                    onClick={async () => {
                      setBusyId('clear-key');
                      try {
                        await onDeleteUsageByKey(item.license_key);
                        setConfirmClearKey(false);
                      } finally {
                        setBusyId(null);
                      }
                    }}
                    className="h-9 rounded-lg bg-rose-700 px-2.5 text-xs font-semibold text-white hover:bg-rose-800 disabled:opacity-50"
                  >
                    {busyId === 'clear-key' ? 'Menghapus...' : `Ya, Hapus (${computed.historyEvents.length})`}
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmClearKey(false)}
                    className="h-9 rounded-lg border border-slate-300 px-2.5 text-xs font-semibold text-slate-600 hover:bg-slate-100 dark:border-emerald-800 dark:text-emerald-200"
                  >
                    Batal
                  </button>
                </div>
              ))}
          </div>
        </div>

        {/* Isi Daftar Log — identik dengan isi per kode di halaman Log Lisensi */}
        <div className="flex-1 overflow-y-auto p-6">
          {activeTab === 'usage' ? (
            computed.historyEvents.length > 0 ? (
              filteredUsage.length === 0 ? (
                <div className="rounded-xl border border-dashed border-slate-300 px-4 py-10 text-center dark:border-emerald-800">
                  <p className="text-xs text-slate-500 dark:text-emerald-200/65">
                    Tidak ada catatan Log Lisensi yang cocok dengan kata kunci pencarian.
                  </p>
                </div>
              ) : (
                <div className="space-y-2.5">
                  {filteredUsage.map((entry, idx) => {
                    const rowKey = `${entry.license_key}|${entry.waktu}|${entry.device_id}|${idx}`;
                    const ok =
                      String(entry.status_penggunaan || '').toUpperCase().includes('SUDAH') ||
                      String(entry.status_penggunaan || '').toUpperCase().includes('VALID');
                    return (
                      <div
                        key={rowKey}
                        className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white p-3.5 text-xs dark:border-emerald-800/80 dark:bg-[#031A12]"
                      >
                        <div className="flex min-w-0 flex-1 items-start gap-2.5">
                          {ok ? (
                            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
                          ) : (
                            <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-amber-600 dark:text-amber-400" />
                          )}
                          <div className="min-w-0 space-y-0.5">
                            <div className="flex flex-wrap items-center gap-2">
                              <span
                                className={`inline-flex items-center rounded border px-2 py-0.5 text-[10px] font-bold ${getStatusBadgeClass(
                                  entry.status_penggunaan
                                )}`}
                              >
                                {entry.status_penggunaan || '-'}
                              </span>
                              <span className="font-mono text-[11px] font-semibold text-slate-700 dark:text-emerald-200">
                                {entry.slot_digunakan || '-'}
                              </span>
                              <span className="font-mono text-[11px] text-slate-500 dark:text-emerald-200/60">
                                {entry.waktu ? formatDateTimeIndo(entry.waktu) : '-'}
                              </span>
                            </div>
                            <p className="text-[11px] text-slate-700 dark:text-emerald-100">
                              Perangkat: <strong>{entry.device_name || '-'}</strong>{' '}
                              <span className="font-mono text-slate-500 dark:text-emerald-200/70">
                                ({entry.device_id || '-'})
                              </span>
                              {entry.keterangan ? ` · ${entry.keterangan}` : ''}
                            </p>
                          </div>
                        </div>

                        {canClearLogs && onDeleteUsageEntry && (
                          <button
                            type="button"
                            disabled={busyId === rowKey}
                            onClick={async () => {
                              setBusyId(rowKey);
                              try {
                                await onDeleteUsageEntry(entry);
                              } finally {
                                setBusyId(null);
                              }
                            }}
                            title="Hapus baris log lisensi ini"
                            className="inline-flex min-h-[32px] shrink-0 items-center gap-1 rounded-md border border-rose-200 bg-rose-50 px-2.5 text-[11px] font-semibold text-rose-800 hover:bg-rose-100 disabled:opacity-50 dark:border-rose-900/70 dark:bg-rose-950/50 dark:text-rose-200"
                          >
                            {busyId === rowKey ? (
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
              )
            ) : usingFallbackLogs ? (
              <div className="space-y-2.5">
                {filteredActivity.length === 0 ? (
                  <p className="py-6 text-center text-xs text-slate-500 dark:text-emerald-200/65">
                    Tidak ada catatan log yang cocok dengan kata kunci pencarian.
                  </p>
                ) : (
                  filteredActivity.map((log, idx) => {
                    const rowKey = `fb-${log.license_key}|${log.waktu}|${log.device_id}|${idx}`;
                    const statusUpper = String(log.hasil || '').toUpperCase();
                    const isOk = statusUpper.includes('VALID') && !statusUpper.includes('INVALID');
                    return (
                      <div
                        key={rowKey}
                        className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white p-3.5 text-xs dark:border-emerald-800/80 dark:bg-[#031A12]"
                      >
                        <div className="flex min-w-0 flex-1 items-start gap-2.5">
                          {isOk ? (
                            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
                          ) : (
                            <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-amber-600 dark:text-amber-400" />
                          )}
                          <div className="min-w-0 space-y-0.5">
                            <div className="flex flex-wrap items-center gap-2">
                              <span
                                className={`inline-flex items-center rounded border px-2 py-0.5 text-[10px] font-bold ${getStatusBadgeClass(
                                  isOk ? 'SUDAH DIGUNAKAN' : log.hasil
                                )}`}
                              >
                                {log.hasil}
                              </span>
                              <span className="font-mono text-[11px] text-slate-500 dark:text-emerald-200/60">
                                {log.waktu ? formatDateTimeIndo(log.waktu) : '-'}
                              </span>
                            </div>
                            <p className="text-[11px] text-slate-700 dark:text-emerald-100">
                              Perangkat: <strong>{log.device_name || '-'}</strong>{' '}
                              <span className="font-mono text-slate-500 dark:text-emerald-200/70">
                                ({log.device_id || '-'})
                              </span>
                            </p>
                          </div>
                        </div>

                        {canClearLogs && onDeleteActivityLog && (
                          <button
                            type="button"
                            disabled={busyId === rowKey}
                            onClick={async () => {
                              setBusyId(rowKey);
                              try {
                                await onDeleteActivityLog(log);
                              } finally {
                                setBusyId(null);
                              }
                            }}
                            title="Hapus baris log ini"
                            className="inline-flex min-h-[32px] shrink-0 items-center gap-1 rounded-md border border-rose-200 bg-rose-50 px-2.5 text-[11px] font-semibold text-rose-800 hover:bg-rose-100 disabled:opacity-50 dark:border-rose-900/70 dark:bg-rose-950/50 dark:text-rose-200"
                          >
                            {busyId === rowKey ? (
                              <Loader2 className="h-3 w-3 animate-spin" />
                            ) : (
                              <Trash2 className="h-3 w-3" />
                            )}
                            <span>Hapus</span>
                          </button>
                        )}
                      </div>
                    );
                  })
                )}
              </div>
            ) : (
              <div className="rounded-xl border border-dashed border-slate-300 px-4 py-10 text-center dark:border-emerald-800">
                <History className="mx-auto h-8 w-8 text-slate-300 dark:text-emerald-800" />
                <p className="mt-2 text-xs font-semibold text-slate-700 dark:text-emerald-100">
                  Belum pernah digunakan — belum ada rekaman aktivasi untuk kode lisensi ini.
                </p>
              </div>
            )
          ) : filteredActivity.length === 0 ? (
            <div className="rounded-xl border border-dashed border-slate-300 px-4 py-10 text-center dark:border-emerald-800">
              <Activity className="mx-auto h-8 w-8 text-slate-300 dark:text-emerald-800" />
              <p className="mt-2 text-xs font-semibold text-slate-700 dark:text-emerald-100">
                Belum ada catatan Log Aktivitas untuk kode {item.license_key}
              </p>
            </div>
          ) : (
            <div className="space-y-2.5">
              {filteredActivity.map((log, idx) => {
                const rowKey = `act-${log.license_key}|${log.waktu}|${log.device_id}|${idx}`;
                const statusUpper = String(log.hasil || '').toUpperCase();
                const isOk = statusUpper.includes('VALID') && !statusUpper.includes('INVALID');
                return (
                  <div
                    key={rowKey}
                    className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white p-3.5 text-xs dark:border-emerald-800/80 dark:bg-[#031A12]"
                  >
                    <div className="flex min-w-0 flex-1 items-start gap-2.5">
                      {isOk ? (
                        <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
                      ) : (
                        <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-amber-600 dark:text-amber-400" />
                      )}
                      <div className="min-w-0 space-y-0.5">
                        <div className="flex flex-wrap items-center gap-2">
                          <span
                            className={`inline-flex items-center rounded border px-2 py-0.5 text-[10px] font-bold ${getStatusBadgeClass(
                              log.hasil
                            )}`}
                          >
                            {log.hasil}
                          </span>
                          <span className="font-mono text-[11px] text-slate-500 dark:text-emerald-200/60">
                            {log.waktu ? formatDateTimeIndo(log.waktu) : '-'}
                          </span>
                        </div>
                        <p className="flex flex-wrap items-center gap-1.5 text-[11px] text-slate-800 dark:text-emerald-50">
                          <Laptop className="h-3.5 w-3.5 shrink-0 text-slate-400" />
                          <span className="font-mono font-semibold">
                            {log.device_id || 'Unknown ID'}
                          </span>
                          {log.device_name && (
                            <span className="text-slate-500 dark:text-emerald-200/70">
                              ({log.device_name})
                            </span>
                          )}
                        </p>
                      </div>
                    </div>

                    {canClearLogs && onDeleteActivityLog && (
                      <button
                        type="button"
                        disabled={busyId === rowKey}
                        onClick={async () => {
                          setBusyId(rowKey);
                          try {
                            await onDeleteActivityLog(log);
                          } finally {
                            setBusyId(null);
                          }
                        }}
                        title="Hapus baris log aktivitas ini"
                        className="inline-flex min-h-[32px] shrink-0 items-center gap-1 rounded-md border border-rose-200 bg-rose-50 px-2.5 text-[11px] font-semibold text-rose-800 hover:bg-rose-100 disabled:opacity-50 dark:border-rose-900/70 dark:bg-rose-950/50 dark:text-rose-200"
                      >
                        {busyId === rowKey ? (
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
          )}
        </div>

        {/* Footer */}
        <div className="border-t border-slate-200 px-6 py-3.5 dark:border-emerald-800">
          <button
            type="button"
            onClick={onClose}
            className="min-h-[42px] w-full rounded-lg bg-[#064E3B] px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#065F46]"
          >
            Tutup Log Lisensi
          </button>
        </div>
      </div>
    </div>
  );
};
