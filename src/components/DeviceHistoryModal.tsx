import React, { useMemo, useState } from 'react';
import {
  Activity,
  Calendar,
  CheckCircle2,
  Clock,
  Laptop,
  Mail,
  MessageCircle,
  RotateCcw,
  ShieldAlert,
  X,
} from 'lucide-react';
import {
  buildWhatsAppReminderUrl,
  getLicenseDaysRemaining,
  getLicenseMaxSlots,
  getLicenseUsedSlotsCount,
} from '../services/licenseApi';
import { formatDateIndo, formatDateTimeIndo } from '../services/dateFormat';
import { useSiteConfig } from '../services/siteConfig';
import type { ActivityLog, LicenseItem } from '../types/license';

interface DeviceHistoryModalProps {
  item: LicenseItem | null;
  logs: ActivityLog[];
  busyKey: string | null;
  canResetSlot?: boolean;
  siteWhatsappFallback?: string;
  onClose: () => void;
  onResetSlot: (key: string, slot: string) => Promise<void>;
  onSendReminderEmail?: (item: LicenseItem) => Promise<void>;
}

function getLogStatusStyle(status: string): string {
  const s = String(status || '').toUpperCase();
  if (s.includes('VALID') && !s.includes('INVALID')) {
    return 'bg-emerald-100 text-emerald-900 dark:bg-emerald-900/60 dark:text-emerald-200';
  }
  if (s.includes('LIMIT')) {
    return 'bg-amber-100 text-amber-900 dark:bg-amber-900/60 dark:text-amber-200';
  }
  return 'bg-red-100 text-red-900 dark:bg-red-900/60 dark:text-red-200';
}

export const DeviceHistoryModal: React.FC<DeviceHistoryModalProps> = ({
  item,
  logs,
  busyKey,
  canResetSlot = true,
  siteWhatsappFallback,
  onClose,
  onResetSlot,
  onSendReminderEmail,
}) => {
  const siteConfig = useSiteConfig();
  const reminderDaysWindow = Math.max(1, Number(siteConfig.expiryReminder?.daysBefore || 14) || 14);
  const [sendingEmail, setSendingEmail] = useState(false);

  const relatedLogs = useMemo(() => {
    if (!item) return [];
    const targetKey = item.license_key.trim().toUpperCase();
    return logs
      .filter((l) => String(l.license_key || '').trim().toUpperCase() === targetKey)
      .slice()
      .sort((a, b) => String(b.waktu || '').localeCompare(String(a.waktu || '')));
  }, [item, logs]);

  if (!item) return null;

  const isBusy = busyKey === item.license_key;
  const maxSlots = getLicenseMaxSlots(item);
  const usedSlots = getLicenseUsedSlotsCount(item);
  const daysRemaining = getLicenseDaysRemaining(item.expired_date);
  const waUrl = buildWhatsAppReminderUrl(
    item,
    siteWhatsappFallback,
    siteConfig.expiryReminder?.waTemplate,
    siteConfig.expiryReminder?.portalUrl
  );

  const slotEntries: {
    slotNumber: number;
    deviceId: string;
    deviceInfo: string;
    lastSeen?: string;
  }[] = [
    {
      slotNumber: 1,
      deviceId: item.slot_1_id || '',
      deviceInfo: item.slot_1_info || '',
    },
    {
      slotNumber: 2,
      deviceId: item.slot_2_id || '',
      deviceInfo: item.slot_2_info || '',
    },
  ];

  const extraCount = Math.max(0, maxSlots - 2, item.extra_slots?.length || 0);
  for (let i = 0; i < extraCount; i++) {
    const extra = item.extra_slots?.[i];
    slotEntries.push({
      slotNumber: i + 3,
      deviceId: extra?.id || '',
      deviceInfo: extra?.info || '',
      lastSeen: extra?.last_seen,
    });
  }

  const quotaPct = maxSlots > 0 ? Math.min(100, Math.round((usedSlots / maxSlots) * 100)) : 0;

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-[#031A12]/75 p-0 backdrop-blur-sm transition-opacity duration-200 sm:items-center sm:p-4">
      <div className="flex max-h-[92vh] w-full max-w-2xl flex-col rounded-t-2xl border border-slate-200 bg-white shadow-2xl sm:rounded-2xl dark:border-emerald-800 dark:bg-[#062117] dark:text-emerald-50">
        <div className="flex items-start justify-between gap-4 border-b border-slate-200 px-6 py-4 dark:border-emerald-800">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-base font-bold text-slate-900 dark:text-white">
                Detail Perangkat &amp; Riwayat Aktivasi
              </h2>
              {daysRemaining !== null && daysRemaining <= reminderDaysWindow && (
                <span
                  className={`rounded-md px-2 py-0.5 text-[11px] font-bold ${
                    daysRemaining < 0
                      ? 'bg-red-100 text-red-800 dark:bg-red-900/60 dark:text-red-200'
                      : 'bg-amber-100 text-amber-800 dark:bg-amber-900/60 dark:text-amber-200'
                  }`}
                >
                  {daysRemaining < 0
                    ? `Expired ${Math.abs(daysRemaining)} hari`
                    : daysRemaining === 0
                      ? 'Berakhir Hari Ini'
                      : `Sisa ${daysRemaining} Hari`}
                </span>
              )}
            </div>
            <p className="mt-1 truncate text-xs text-slate-600 dark:text-emerald-200/80">
              <strong className="text-slate-900 dark:text-white">{item.nama_klien}</strong> ·{' '}
              <code className="font-mono font-bold text-emerald-800 dark:text-emerald-300">
                {item.license_key}
              </code>
            </p>
            {(item.email_klien || item.no_whatsapp || item.last_reminder_at) && (
              <p className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-0.5 text-[11px] text-slate-500 dark:text-emerald-200/70">
                {item.email_klien && <span>Email: {item.email_klien}</span>}
                {item.no_whatsapp && <span>WA: {item.no_whatsapp}</span>}
                {item.last_reminder_at && (
                  <span className="text-emerald-700 dark:text-emerald-300">
                    Pengingat terakhir: {formatDateTimeIndo(item.last_reminder_at)}
                  </span>
                )}
              </p>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup modal riwayat perangkat"
            className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-lg text-slate-500 transition-colors hover:bg-slate-100 dark:text-emerald-200/70 dark:hover:bg-emerald-900/60 dark:hover:text-white"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="flex-1 space-y-5 overflow-y-auto p-6">
          {/* Bar Ringkasan Kuota + Pengingat Cepat */}
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-emerald-200/80 bg-[#F2F7F4] p-4 dark:border-emerald-800 dark:bg-[#031A12]">
            <div className="min-w-[200px] flex-1">
              <div className="flex items-center justify-between text-xs font-semibold text-slate-700 dark:text-emerald-100">
                <span>Kuota Perangkat Aktif</span>
                <span className="font-mono font-bold tabular-nums">
                  {usedSlots}/{maxSlots} Perangkat
                </span>
              </div>
              <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-emerald-950">
                <div
                  className={`h-full rounded-full transition-all duration-300 ${
                    usedSlots >= maxSlots ? 'bg-amber-500' : 'bg-[#064E3B] dark:bg-emerald-400'
                  }`}
                  style={{ width: `${quotaPct}%` }}
                />
              </div>
              <p className="mt-1.5 flex items-center gap-1.5 text-[11px] text-slate-500 dark:text-emerald-200/70">
                <Calendar className="h-3 w-3" />
                <span>Masa Berlaku: {item.expired_date ? formatDateIndo(item.expired_date) : 'Selamanya'}</span>
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {waUrl && (
                <a
                  href={waUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-emerald-300 bg-white px-3 py-1.5 text-xs font-semibold text-emerald-900 transition-colors hover:bg-emerald-50 dark:border-emerald-700 dark:bg-[#062117] dark:text-emerald-200 dark:hover:bg-emerald-900/60"
                >
                  <MessageCircle className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
                  <span>Ingatkan WA</span>
                </a>
              )}

              {onSendReminderEmail && (
                <button
                  type="button"
                  disabled={sendingEmail}
                  onClick={async () => {
                    setSendingEmail(true);
                    try {
                      await onSendReminderEmail(item);
                    } finally {
                      setSendingEmail(false);
                    }
                  }}
                  className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg bg-[#064E3B] px-3 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-[#065F46] disabled:opacity-50"
                >
                  <Mail className="h-3.5 w-3.5" />
                  <span>{sendingEmail ? 'Mengirim...' : 'Kirim Email Pengingat'}</span>
                </button>
              )}
            </div>
          </div>

          {/* Daftar Slot Perangkat */}
          <div>
            <div className="mb-2.5 flex items-center justify-between gap-2">
              <h3 className="text-xs font-bold uppercase tracking-wide text-slate-700 dark:text-emerald-200">
                Daftar Slot Terikat ({maxSlots} Slot)
              </h3>
              {usedSlots > 0 && canResetSlot && (
                <button
                  type="button"
                  disabled={isBusy}
                  onClick={() => onResetSlot(item.license_key, 'all')}
                  className="inline-flex min-h-[32px] items-center gap-1 rounded-md border border-red-200 bg-red-50 px-2.5 py-1 text-[11px] font-semibold text-red-700 hover:bg-red-100 disabled:opacity-50 dark:border-red-900/60 dark:bg-red-950/50 dark:text-red-300"
                >
                  <RotateCcw className="h-3 w-3" />
                  <span>Reset Semua Slot</span>
                </button>
              )}
            </div>

            <div className="divide-y divide-slate-200 rounded-xl border border-slate-200 dark:divide-emerald-800/70 dark:border-emerald-800">
              {slotEntries.map((slot) => {
                const isOccupied = Boolean(slot.deviceId);
                return (
                  <div
                    key={slot.slotNumber}
                    className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 text-xs"
                  >
                    <div className="flex min-w-0 flex-1 items-start gap-3">
                      <Laptop
                        className={`mt-0.5 h-4 w-4 shrink-0 ${
                          isOccupied
                            ? 'text-emerald-700 dark:text-emerald-400'
                            : 'text-slate-300 dark:text-emerald-900'
                        }`}
                      />
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <span className="font-bold text-slate-800 dark:text-white">
                            Slot {slot.slotNumber}
                          </span>
                          <span
                            className={`rounded px-1.5 py-0.5 text-[10px] font-semibold ${
                              isOccupied
                                ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-900/60 dark:text-emerald-300'
                                : 'bg-slate-100 text-slate-500 dark:bg-emerald-950 dark:text-emerald-300/60'
                            }`}
                          >
                            {isOccupied ? 'Terpakai' : 'Kosong'}
                          </span>
                        </div>
                        {isOccupied ? (
                          <>
                            <p className="mt-0.5 break-all font-mono text-[11px] font-semibold text-slate-900 dark:text-emerald-100">
                              {slot.deviceId}
                            </p>
                            <p className="text-[11px] text-slate-500 dark:text-emerald-200/70">
                              {slot.deviceInfo || 'Info perangkat tidak tersedia'}
                              {slot.lastSeen ? ` · Terlihat ${formatDateTimeIndo(slot.lastSeen)}` : ''}
                            </p>
                          </>
                        ) : (
                          <p className="mt-0.5 text-[11px] text-slate-400 dark:text-emerald-200/45">
                            Siap dipakai untuk aktivasi perangkat ke-{slot.slotNumber}
                          </p>
                        )}
                      </div>
                    </div>

                    {isOccupied && canResetSlot && (
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => onResetSlot(item.license_key, String(slot.slotNumber))}
                        className="inline-flex min-h-[34px] items-center gap-1 rounded-md border border-slate-200 bg-white px-2.5 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-100 disabled:opacity-50 dark:border-emerald-800 dark:bg-[#092C1F] dark:text-emerald-100 dark:hover:bg-emerald-900"
                      >
                        <RotateCcw className="h-3 w-3" />
                        <span>Reset {slot.slotNumber}</span>
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          {/* Linimasa Log Aktivasi Perangkat */}
          <div>
            <div className="mb-2.5 flex items-center justify-between gap-2">
              <h3 className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide text-slate-700 dark:text-emerald-200">
                <Activity className="h-3.5 w-3.5" />
                <span>Riwayat Verifikasi &amp; Akses ({relatedLogs.length})</span>
              </h3>
            </div>

            {relatedLogs.length === 0 ? (
              <div className="rounded-xl border border-dashed border-slate-200 p-6 text-center text-xs text-slate-500 dark:border-emerald-800 dark:text-emerald-200/60">
                Belum ada catatan log aktivasi untuk kunci lisensi ini.
              </div>
            ) : (
              <div className="max-h-64 divide-y divide-slate-200 overflow-y-auto rounded-xl border border-slate-200 dark:divide-emerald-800/70 dark:border-emerald-800">
                {relatedLogs.slice(0, 50).map((log, idx) => {
                  const statusUpper = String(log.hasil || '').toUpperCase();
                  const isOk = statusUpper.includes('VALID') && !statusUpper.includes('INVALID');
                  return (
                    <div
                      key={`${log.waktu}-${log.device_id}-${idx}`}
                      className="flex items-start justify-between gap-3 px-4 py-2.5 text-xs"
                    >
                      <div className="flex min-w-0 items-start gap-2.5">
                        {isOk ? (
                          <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-600 dark:text-emerald-400" />
                        ) : (
                          <ShieldAlert className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-600 dark:text-amber-400" />
                        )}
                        <div className="min-w-0">
                          <p className="truncate font-mono text-[11px] font-semibold text-slate-800 dark:text-white">
                            {log.device_id || 'Unknown ID'}
                          </p>
                          <p className="truncate text-[11px] text-slate-500 dark:text-emerald-200/70">
                            {log.device_name || '-'}
                          </p>
                          <p className="mt-0.5 inline-flex items-center gap-1 font-mono text-[10px] text-slate-400 dark:text-emerald-200/50">
                            <Clock className="h-3 w-3" />
                            <span>{log.waktu ? formatDateTimeIndo(log.waktu) : '-'}</span>
                          </p>
                        </div>
                      </div>
                      <span
                        className={`shrink-0 rounded px-2 py-0.5 font-mono text-[10px] font-bold ${getLogStatusStyle(
                          log.hasil
                        )}`}
                      >
                        {log.hasil}
                      </span>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>

        <div className="border-t border-slate-200 px-6 py-3.5 dark:border-emerald-800">
          <button
            type="button"
            onClick={onClose}
            className="min-h-[42px] w-full rounded-lg bg-[#064E3B] px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#065F46]"
          >
            Tutup Detail Perangkat
          </button>
        </div>
      </div>
    </div>
  );
};
