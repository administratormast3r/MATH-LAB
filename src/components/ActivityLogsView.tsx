import React, { useEffect, useMemo, useState } from 'react';
import { AlertTriangle, CheckCircle2, FileDown, RefreshCw, ShieldAlert, Trash2 } from 'lucide-react';
import { formatDateTimeIndo } from '../services/dateFormat';
import { exportActivityLogsReportPdf } from '../services/pdfExport';
import type { ActivityLog } from '../types/license';
import { PaginationBar } from './PaginationBar';

interface ActivityLogsViewProps {
  logs: ActivityLog[];
  loading: boolean;
  canExportPdf?: boolean;
  canClearLogs?: boolean;
  onRefresh: () => void;
  onClearAllLogs: () => Promise<void>;
  onDeleteLog: (log: ActivityLog) => Promise<void>;
}

const PAGE_SIZE = 10;

export const ActivityLogsView: React.FC<ActivityLogsViewProps> = ({
  logs,
  loading,
  canExportPdf = true,
  canClearLogs = true,
  onRefresh,
  onClearAllLogs,
  onDeleteLog,
}) => {
  const [filterHasil, setFilterHasil] = useState<'ALL' | 'VALID' | 'REJECTED'>('ALL');
  const [page, setPage] = useState(1);
  const [confirmClearAll, setConfirmClearAll] = useState(false);
  const [clearing, setClearing] = useState(false);
  const [deletingIdx, setDeletingIdx] = useState<string | null>(null);

  const filteredLogs = useMemo(() => {
    if (filterHasil === 'ALL') return logs;
    if (filterHasil === 'VALID') return logs.filter((l) => l.hasil === 'VALID');
    return logs.filter((l) => l.hasil !== 'VALID');
  }, [logs, filterHasil]);

  const totalPages = Math.max(1, Math.ceil(filteredLogs.length / PAGE_SIZE));
  useEffect(() => {
    setPage(1);
  }, [filterHasil]);

  useEffect(() => {
    if (page > totalPages) setPage(totalPages);
  }, [page, totalPages]);

  const paginatedLogs = filteredLogs.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  const renderBadge = (hasil: string) => {
    const code = hasil.toUpperCase();
    if (code === 'VALID') {
      return (
        <span className="inline-flex items-center gap-1.5 rounded-md border border-emerald-200 bg-emerald-50 px-2.5 py-1 font-mono text-xs font-semibold text-emerald-800 dark:border-emerald-900/60 dark:bg-emerald-950/60 dark:text-emerald-300">
          <CheckCircle2 className="h-3.5 w-3.5" />
          VALID
        </span>
      );
    }
    if (code === 'LIMIT_REACHED' || code === 'EXPIRED') {
      return (
        <span className="inline-flex items-center gap-1.5 rounded-md border border-amber-200 bg-amber-50 px-2.5 py-1 font-mono text-xs font-semibold text-amber-900 dark:border-amber-900/60 dark:bg-amber-950/60 dark:text-amber-300">
          <AlertTriangle className="h-3.5 w-3.5" />
          {code}
        </span>
      );
    }
    return (
      <span className="inline-flex items-center gap-1.5 rounded-md border border-red-200 bg-red-50 px-2.5 py-1 font-mono text-xs font-semibold text-red-800 dark:border-red-900/60 dark:bg-red-950/60 dark:text-red-300">
        <ShieldAlert className="h-3.5 w-3.5" />
        {code || 'DITOLAK'}
      </span>
    );
  };

  return (
    <section className="rounded-xl border border-sky-200 bg-white/95 backdrop-blur-md transition-colors duration-200 dark:border-sky-800/80 dark:bg-[#081F31]/95">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-sky-200 bg-sky-50/60 p-4 sm:px-6 dark:border-sky-800/80 dark:bg-[#0B2942]/80">
        <div>
          <h2 className="text-base font-bold text-sky-950 dark:text-white">
            Riwayat Log Aktivitas
          </h2>
          <p className="text-xs text-sky-800/80 dark:text-sky-200/80">
            Catatan setiap permintaan verifikasi perangkat &amp; kode lisensi (dibatasi 10 baris per halaman)
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-1 rounded-lg bg-sky-100/80 p-1 dark:bg-[#061826]">
            <button
              type="button"
              onClick={() => setFilterHasil('ALL')}
              className={`min-h-[36px] rounded-md px-3 py-1 text-xs font-semibold transition-colors whitespace-nowrap ${
                filterHasil === 'ALL'
                  ? 'bg-sky-700 text-white shadow-xs dark:bg-sky-600'
                  : 'text-sky-900 hover:text-sky-950 dark:text-sky-200/80 dark:hover:text-white'
              }`}
            >
              Semua
            </button>
            <button
              type="button"
              onClick={() => setFilterHasil('VALID')}
              className={`min-h-[36px] rounded-md px-3 py-1 text-xs font-semibold transition-colors whitespace-nowrap ${
                filterHasil === 'VALID'
                  ? 'bg-sky-700 text-white shadow-xs dark:bg-sky-600'
                  : 'text-sky-900 hover:text-sky-950 dark:text-sky-200/80 dark:hover:text-white'
              }`}
            >
              Valid
            </button>
            <button
              type="button"
              onClick={() => setFilterHasil('REJECTED')}
              className={`min-h-[36px] rounded-md px-3 py-1 text-xs font-semibold transition-colors whitespace-nowrap ${
                filterHasil === 'REJECTED'
                  ? 'bg-sky-700 text-white shadow-xs dark:bg-sky-600'
                  : 'text-sky-900 hover:text-sky-950 dark:text-sky-200/80 dark:hover:text-white'
              }`}
            >
              Ditolak
            </button>
          </div>

          {canExportPdf && (
            <button
              type="button"
              disabled={filteredLogs.length === 0}
              onClick={() => exportActivityLogsReportPdf(filteredLogs)}
              className="inline-flex min-h-[42px] items-center gap-1.5 rounded-lg border border-sky-300 bg-sky-50 px-3.5 py-2 text-xs font-semibold text-sky-900 transition-colors hover:bg-sky-100 disabled:opacity-50 dark:border-sky-700 dark:bg-sky-900/40 dark:text-sky-100 whitespace-nowrap"
            >
              <FileDown className="h-3.5 w-3.5" />
              <span>Ekspor PDF</span>
            </button>
          )}

          <button
            type="button"
            onClick={onRefresh}
            disabled={loading}
            className="inline-flex min-h-[42px] items-center gap-1.5 rounded-lg border border-sky-300 bg-white px-3.5 py-2 text-xs font-semibold text-sky-900 hover:bg-sky-50 disabled:opacity-60 dark:border-sky-800 dark:bg-[#0D304D] dark:text-sky-100 whitespace-nowrap"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
            <span>Refresh</span>
          </button>

          {canClearLogs && logs.length > 0 && (
            !confirmClearAll ? (
              <button
                type="button"
                onClick={() => setConfirmClearAll(true)}
                className="inline-flex min-h-[42px] items-center gap-1.5 rounded-lg border border-red-200 bg-red-50 px-3.5 py-2 text-xs font-semibold text-red-700 hover:bg-red-100 dark:border-red-900/60 dark:bg-red-950/50 dark:text-red-300 whitespace-nowrap"
              >
                <Trash2 className="h-3.5 w-3.5" />
                <span>Hapus Semua Log</span>
              </button>
            ) : (
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  disabled={clearing}
                  onClick={async () => {
                    setClearing(true);
                    try {
                      await onClearAllLogs();
                      setConfirmClearAll(false);
                    } finally {
                      setClearing(false);
                    }
                  }}
                  className="min-h-[42px] rounded-lg bg-red-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-red-700 disabled:opacity-60 whitespace-nowrap"
                >
                  {clearing ? 'Menghapus...' : 'Konfirmasi Hapus'}
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmClearAll(false)}
                  className="min-h-[42px] rounded-lg border border-slate-300 px-3 py-2 text-xs font-semibold text-slate-600 dark:border-slate-700 dark:text-slate-300 whitespace-nowrap"
                >
                  Batal
                </button>
              </div>
            )
          )}
        </div>
      </div>

      {filteredLogs.length === 0 ? (
        <div className="p-10 text-center text-sm text-slate-500 dark:text-slate-400">
          Belum ada riwayat aktivitas verifikasi yang cocok dengan filter ini.
        </div>
      ) : (
        <>
          <div className="hidden overflow-x-auto md:block">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-sky-200 bg-sky-100/70 text-xs font-semibold text-sky-950 transition-colors duration-200 dark:border-sky-800/80 dark:bg-[#061826]/90 dark:text-sky-100">
                <tr>
                  <th className="px-6 py-3">Waktu</th>
                  <th className="px-6 py-3">Kode Lisensi</th>
                  <th className="px-6 py-3">Device ID</th>
                  <th className="px-6 py-3">Nama Perangkat</th>
                  <th className="px-6 py-3 text-right">Hasil</th>
                  {canClearLogs && <th className="px-6 py-3 text-right">Hapus</th>}
                </tr>
              </thead>
              <tbody className="divide-y divide-sky-100 transition-colors duration-200 dark:divide-sky-900/60">
                {paginatedLogs.map((log, i) => {
                  const rowKey = `${log.waktu}-${log.license_key}-${log.device_id}-${i}`;
                  return (
                    <tr
                      key={rowKey}
                      className="transition-colors duration-200 hover:bg-sky-50/70 dark:hover:bg-sky-900/30"
                    >
                      <td className="whitespace-nowrap px-6 py-3 font-mono text-xs text-slate-600 tabular-nums dark:text-slate-300">
                        {formatDateTimeIndo(log.waktu)}
                      </td>
                      <td className="whitespace-nowrap px-6 py-3 font-mono text-xs font-semibold text-slate-900 dark:text-slate-100">
                        {log.license_key}
                      </td>
                      <td className="whitespace-nowrap px-6 py-3 font-mono text-xs text-slate-600 dark:text-slate-300">
                        {log.device_id}
                      </td>
                      <td className="px-6 py-3 text-xs font-medium text-slate-800 dark:text-slate-200">
                        {log.device_name || '-'}
                      </td>
                      <td className="whitespace-nowrap px-6 py-3 text-right">
                        {renderBadge(log.hasil)}
                      </td>
                      {canClearLogs && (
                        <td className="whitespace-nowrap px-6 py-3 text-right">
                          <button
                            type="button"
                            disabled={deletingIdx === rowKey}
                            onClick={async () => {
                              setDeletingIdx(rowKey);
                              try {
                                await onDeleteLog(log);
                              } finally {
                                setDeletingIdx(null);
                              }
                            }}
                            aria-label={`Hapus log ${log.license_key}`}
                            className="inline-flex h-9 w-9 items-center justify-center rounded-lg text-slate-400 hover:bg-red-50 hover:text-red-700 disabled:opacity-40 dark:hover:bg-red-950/40 dark:hover:text-red-400"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </td>
                      )}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          <div className="divide-y divide-slate-200 md:hidden dark:divide-slate-800">
            {paginatedLogs.map((log, i) => {
              const rowKey = `${log.waktu}-${log.license_key}-${log.device_id}-${i}`;
              return (
                <div key={rowKey} className="space-y-2 p-4">
                  <div className="flex items-center justify-between gap-2">
                    <code className="font-mono text-xs font-bold text-slate-900 dark:text-white">
                      {log.license_key}
                    </code>
                    <div className="flex items-center gap-2">
                      {renderBadge(log.hasil)}
                      {canClearLogs && (
                        <button
                          type="button"
                          disabled={deletingIdx === rowKey}
                          onClick={async () => {
                            setDeletingIdx(rowKey);
                            try {
                              await onDeleteLog(log);
                            } finally {
                              setDeletingIdx(null);
                            }
                          }}
                          aria-label={`Hapus log ${log.license_key}`}
                          className="inline-flex h-9 w-9 items-center justify-center rounded-lg text-red-600 hover:bg-red-50 dark:text-red-400"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      )}
                    </div>
                  </div>
                  <div className="text-xs text-slate-700 dark:text-slate-300">
                    {log.device_name || 'Perangkat'} ·{' '}
                    <span className="font-mono text-[11px] text-slate-500 dark:text-slate-400">
                      {log.device_id}
                    </span>
                  </div>
                  <div className="font-mono text-[11px] text-slate-500 tabular-nums dark:text-slate-400">
                    {formatDateTimeIndo(log.waktu)}
                  </div>
                </div>
              );
            })}
          </div>

          <PaginationBar
            currentPage={page}
            totalItems={filteredLogs.length}
            pageSize={PAGE_SIZE}
            onPageChange={setPage}
          />
        </>
      )}
    </section>
  );
};
