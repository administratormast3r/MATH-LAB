import React, { useState } from 'react';
import { motion } from 'motion/react';
import {
  Ban,
  Calendar,
  Check,
  CheckCircle2,
  Copy,
  FileSpreadsheet,
  History,
  Laptop,
  Mail,
  MessageCircle,
  Pencil,
  Printer,
  RotateCcw,
  Trash2,
} from 'lucide-react';
import {
  buildWhatsAppReminderUrl,
  getLicenseDaysRemaining,
  getLicenseMaxSlots,
  getLicenseUsedSlotsCount,
} from '../services/licenseApi';
import { useSiteConfig } from '../services/siteConfig';
import type { LabId, LicenseItem, RoleActionPermissions } from '../types/license';
import { InlineLabStrip } from './LabAccessMatrix';

interface LicenseCardProps {
  item: LicenseItem;
  index: number;
  selected: boolean;
  busyKey: string | null;
  permissions?: Partial<RoleActionPermissions>;
  siteWhatsappFallback?: string;
  onToggleSelect: (key: string) => void;
  onToggleStatus: (key: string) => Promise<void>;
  onToggleLab?: (key: string, labId: LabId, enabled: boolean) => Promise<void>;
  onToggleModuleCode?: (key: string, moduleCode: string, enabled: boolean) => Promise<void>;
  onResetSlot: (key: string, slot: string) => Promise<void>;
  onDelete: (key: string) => Promise<void>;
  onEditLicense: (item: LicenseItem) => void;
  onPrintPdf: (item: LicenseItem) => void;
  onDownloadExcelVba?: (item: LicenseItem) => void;
  onViewDevices?: (item: LicenseItem) => void;
  onSendReminderEmail?: (item: LicenseItem) => Promise<void>;
}

export const LicenseCard: React.FC<LicenseCardProps> = ({
  item,
  index,
  selected,
  busyKey,
  permissions,
  onToggleSelect,
  onToggleStatus,
  onToggleLab,
  onToggleModuleCode,
  onResetSlot,
  onDelete,
  onEditLicense,
  onPrintPdf,
  onDownloadExcelVba,
  onViewDevices,
  onSendReminderEmail,
  siteWhatsappFallback,
}) => {
  const canEdit = permissions?.can_edit_license !== false;
  const canDelete = permissions?.can_delete_license !== false;
  const canResetSlot = permissions?.can_reset_slot !== false;
  const canToggleStatus = permissions?.can_toggle_status !== false;
  const canPrintPdf = permissions?.can_export_pdf !== false;
  const canBulk = permissions?.can_bulk_action !== false;
  const [copied, setCopied] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [sendingEmail, setSendingEmail] = useState(false);

  const siteConfig = useSiteConfig();
  const reminderDaysWindow = Math.max(1, Number(siteConfig.expiryReminder?.daysBefore || 14) || 14);
  const isBusy = busyKey === item.license_key;
  const maxSlots = getLicenseMaxSlots(item);
  const usedSlots = getLicenseUsedSlotsCount(item);
  const daysRemaining = getLicenseDaysRemaining(item.expired_date);
  const waReminderUrl = buildWhatsAppReminderUrl(
    item,
    siteWhatsappFallback,
    siteConfig.expiryReminder?.waTemplate,
    siteConfig.expiryReminder?.portalUrl
  );
  const isActive = item.status === 'Aktif';

  const handleCopy = async () => {
    await navigator.clipboard.writeText(item.license_key);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  return (
    <motion.article
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.18, delay: Math.min(index * 0.03, 0.2), ease: [0.16, 1, 0.3, 1] }}
      className={`group flex flex-col justify-between rounded-xl border bg-white/95 p-5 backdrop-blur-md transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md dark:bg-[#062117]/95 ${
        selected
          ? 'border-emerald-700 ring-2 ring-emerald-700/20 dark:border-emerald-500'
          : 'border-emerald-200/90 hover:border-emerald-400 dark:border-emerald-800/80 dark:hover:border-emerald-600'
      }`}
    >
      <div>
        <div className="flex items-start justify-between gap-2">
          <div className="flex min-w-0 items-start gap-2.5">
            {(canBulk || canPrintPdf) && (
              <input
                type="checkbox"
                checked={selected}
                onChange={() => onToggleSelect(item.license_key)}
                aria-label={`Pilih lisensi ${item.license_key}`}
                className="mt-1 h-4 w-4 shrink-0 cursor-pointer rounded border-emerald-300 text-emerald-800 focus:ring-emerald-600 dark:border-emerald-700 dark:bg-[#031A12]"
              />
            )}
            <div className="min-w-0">
              <h3 className="truncate text-base font-bold text-slate-900 dark:text-white">
                {item.nama_klien}
              </h3>
              <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-slate-500 dark:text-slate-400">
                <span
                  className={`inline-flex items-center gap-1 font-semibold ${
                    isActive
                      ? 'text-emerald-700 dark:text-emerald-400'
                      : 'text-red-700 dark:text-red-400'
                  }`}
                >
                  {isActive ? (
                    <CheckCircle2 className="h-3.5 w-3.5" />
                  ) : (
                    <Ban className="h-3.5 w-3.5" />
                  )}
                  {item.status}
                </span>
                <span aria-hidden="true">·</span>
                <span className="inline-flex items-center gap-1 font-mono tabular-nums text-slate-600 dark:text-slate-300">
                  <Calendar className="h-3 w-3" />
                  <span>{item.expired_date ? `Exp ${item.expired_date}` : 'Selamanya'}</span>
                </span>
                {daysRemaining !== null && daysRemaining <= reminderDaysWindow && (
                  <span
                    className={`rounded px-1.5 py-0.5 text-[10px] font-bold ${
                      daysRemaining < 0
                        ? 'bg-red-100 text-red-800 dark:bg-red-900/60 dark:text-red-200'
                        : 'bg-amber-100 text-amber-800 dark:bg-amber-900/60 dark:text-amber-200'
                    }`}
                  >
                    {daysRemaining < 0
                      ? 'Expired'
                      : daysRemaining === 0
                        ? 'Exp Hari Ini'
                        : `Exp ${daysRemaining} hr`}
                  </span>
                )}
                <span aria-hidden="true">·</span>
                <span
                  className={`font-mono font-semibold tabular-nums ${
                    usedSlots >= maxSlots
                      ? 'text-amber-700 dark:text-amber-400'
                      : 'text-slate-700 dark:text-slate-300'
                  }`}
                >
                  {usedSlots}/{maxSlots} Perangkat
                </span>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-1 shrink-0">
            {canPrintPdf && (
              <button
                type="button"
                onClick={() => onPrintPdf(item)}
                title="Print PDF Lisensi ini"
                aria-label={`Print PDF ${item.license_key}`}
                className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-emerald-200 bg-emerald-50/70 text-emerald-800 transition-colors hover:bg-emerald-100 hover:text-emerald-900 dark:border-emerald-800 dark:bg-[#092C1F] dark:text-emerald-200 dark:hover:bg-emerald-900"
              >
                <Printer className="h-3.5 w-3.5" />
              </button>
            )}
            {canEdit && (
              <button
                type="button"
                onClick={() => onEditLicense(item)}
                title="Edit Lisensi"
                aria-label={`Edit ${item.license_key}`}
                className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-emerald-200 bg-emerald-50/70 text-emerald-800 transition-colors hover:bg-emerald-100 dark:border-emerald-800 dark:bg-[#092C1F] dark:text-emerald-200 dark:hover:bg-emerald-900"
              >
                <Pencil className="h-3.5 w-3.5" />
              </button>
            )}
          </div>
        </div>

        <div className="mt-4 flex items-center justify-between gap-2 rounded-lg border border-emerald-200/80 bg-[#F2F7F4] px-3.5 py-2.5 dark:border-emerald-800/80 dark:bg-[#031A12]">
          <code className="truncate font-mono text-sm font-semibold tracking-wider text-slate-900 dark:text-emerald-50">
            {item.license_key}
          </code>
          <button
            type="button"
            onClick={handleCopy}
            className="inline-flex min-h-[36px] items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-semibold text-emerald-800 transition-colors hover:bg-emerald-100 dark:text-emerald-300 dark:hover:bg-emerald-900/60 whitespace-nowrap shrink-0"
          >
            {copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
            <span>{copied ? 'Disalin' : 'Salin'}</span>
          </button>
        </div>

        <div className="mt-4 divide-y divide-emerald-100 border-y border-emerald-100 text-xs dark:divide-emerald-900/70 dark:border-emerald-900/70">
          <div className="flex items-center justify-between gap-3 py-3">
            <div className="flex min-w-0 items-start gap-2.5">
              <Laptop
                className={`mt-0.5 h-4 w-4 shrink-0 ${
                  item.slot_1_id
                    ? 'text-emerald-700 dark:text-emerald-400'
                    : 'text-slate-300 dark:text-emerald-900'
                }`}
              />
              <div className="min-w-0">
                <p className="font-semibold text-slate-700 dark:text-slate-300">
                  Slot 1 {item.slot_1_id ? '' : '— Kosong'}
                </p>
                {item.slot_1_id ? (
                  <>
                    <p className="truncate font-mono text-[11px] text-slate-900 dark:text-slate-100">
                      {item.slot_1_id}
                    </p>
                    <p className="truncate text-[11px] text-slate-500 dark:text-slate-400">
                      {item.slot_1_info || '-'}
                    </p>
                  </>
                ) : (
                  <p className="text-[11px] text-slate-400 dark:text-slate-500">
                    Siap digunakan perangkat ke-1
                  </p>
                )}
              </div>
            </div>

            {item.slot_1_id && canResetSlot && (
              <button
                type="button"
                disabled={isBusy}
                onClick={() => onResetSlot(item.license_key, '1')}
                className="inline-flex min-h-[38px] items-center gap-1 rounded-md border border-slate-200 px-2.5 py-1 text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-100 disabled:opacity-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800 whitespace-nowrap shrink-0"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                <span>Reset 1</span>
              </button>
            )}
          </div>

          <div className="flex items-center justify-between gap-3 py-3">
            <div className="flex min-w-0 items-start gap-2.5">
              <Laptop
                className={`mt-0.5 h-4 w-4 shrink-0 ${
                  item.slot_2_id
                    ? 'text-emerald-700 dark:text-emerald-400'
                    : 'text-slate-300 dark:text-emerald-900'
                }`}
              />
              <div className="min-w-0">
                <p className="font-semibold text-slate-700 dark:text-slate-300">
                  Slot 2 {item.slot_2_id ? '' : '— Kosong'}
                </p>
                {item.slot_2_id ? (
                  <>
                    <p className="truncate font-mono text-[11px] text-slate-900 dark:text-slate-100">
                      {item.slot_2_id}
                    </p>
                    <p className="truncate text-[11px] text-slate-500 dark:text-slate-400">
                      {item.slot_2_info || '-'}
                    </p>
                  </>
                ) : (
                  <p className="text-[11px] text-slate-400 dark:text-slate-500">
                    Siap digunakan perangkat ke-2
                  </p>
                )}
              </div>
            </div>

            {item.slot_2_id && canResetSlot && (
              <button
                type="button"
                disabled={isBusy}
                onClick={() => onResetSlot(item.license_key, '2')}
                className="inline-flex min-h-[38px] items-center gap-1 rounded-md border border-emerald-200 px-2.5 py-1 text-xs font-semibold text-slate-700 transition-colors hover:bg-emerald-50 disabled:opacity-50 dark:border-emerald-800 dark:text-emerald-200 dark:hover:bg-emerald-900/50 whitespace-nowrap shrink-0"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                <span>Reset 2</span>
              </button>
            )}
          </div>

          {maxSlots > 2 && (
            <div className="flex items-center justify-between gap-2 py-2.5 text-[11px] text-slate-600 dark:text-emerald-200/80">
              <span>
                Slot Tambahan (3–{maxSlots}):{' '}
                <strong className="font-mono">
                  {item.extra_slots?.filter((s) => Boolean(s?.id)).length || 0}/{maxSlots - 2} terisi
                </strong>
              </span>
              {onViewDevices && (
                <button
                  type="button"
                  onClick={() => onViewDevices(item)}
                  className="font-semibold text-emerald-800 hover:underline dark:text-emerald-300"
                >
                  Lihat Detail
                </button>
              )}
            </div>
          )}
        </div>

        <InlineLabStrip
          licenseKey={item.license_key}
          kodeModul={item.kode_modul}
          allowedLabs={item.allowed_labs}
          canToggle={canEdit || canToggleStatus}
          busy={isBusy}
          onToggleLab={onToggleLab}
          onToggleModuleCode={onToggleModuleCode}
        />
      </div>

      <div className="mt-4 flex flex-wrap items-center justify-between gap-2">
        <span className="font-mono text-[11px] text-slate-500 tabular-nums dark:text-slate-400">
          {item.last_seen ? `Terakhir: ${item.last_seen}` : 'Belum pernah aktif'}
        </span>

        <div className="flex flex-wrap items-center gap-2">
          {onViewDevices && (
            <button
              type="button"
              onClick={() => onViewDevices(item)}
              title="Lihat riwayat perangkat aktif dan log aktivasi lisensi"
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-50 dark:border-emerald-800 dark:bg-[#092C1F] dark:text-emerald-100 dark:hover:bg-emerald-900/60 whitespace-nowrap"
            >
              <History className="h-3.5 w-3.5 text-emerald-700 dark:text-emerald-300" />
              <span>Perangkat</span>
            </button>
          )}

          {waReminderUrl && (
            <a
              href={waReminderUrl}
              target="_blank"
              rel="noopener noreferrer"
              title="Kirim pengingat perpanjangan via WhatsApp"
              className="inline-flex min-h-[40px] items-center gap-1 rounded-lg border border-emerald-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-emerald-800 transition-colors hover:bg-emerald-50 dark:border-emerald-800 dark:bg-[#092C1F] dark:text-emerald-200 dark:hover:bg-emerald-900/60 whitespace-nowrap"
            >
              <MessageCircle className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
              <span>WA</span>
            </a>
          )}

          {onSendReminderEmail && (
            <button
              type="button"
              disabled={sendingEmail || isBusy}
              onClick={async () => {
                setSendingEmail(true);
                try {
                  await onSendReminderEmail(item);
                } finally {
                  setSendingEmail(false);
                }
              }}
              title={
                item.email_klien
                  ? `Kirim email pengingat ke ${item.email_klien}`
                  : 'Isi Email Klien di menu Edit untuk kirim pengingat'
              }
              className="inline-flex min-h-[40px] items-center gap-1 rounded-lg border border-emerald-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 transition-colors hover:bg-emerald-50 disabled:opacity-50 dark:border-emerald-800 dark:bg-[#092C1F] dark:text-emerald-200 dark:hover:bg-emerald-900/60 whitespace-nowrap"
            >
              <Mail className="h-3.5 w-3.5 text-emerald-700 dark:text-emerald-300" />
              <span>{sendingEmail ? '...' : 'Email'}</span>
            </button>
          )}

          {onDownloadExcelVba && (
            <button
              type="button"
              onClick={() => onDownloadExcelVba(item)}
              title="Unduh file Excel VBA untuk setiap lab aktif pada lisensi ini"
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border border-emerald-300 bg-emerald-50 px-3 py-1.5 text-xs font-semibold text-emerald-900 transition-colors hover:bg-emerald-100 dark:border-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-200 whitespace-nowrap"
            >
              <FileSpreadsheet className="h-3.5 w-3.5" />
              <span>Excel VBA</span>
            </button>
          )}

          {usedSlots > 0 && canResetSlot && (
            <button
              type="button"
              disabled={isBusy}
              onClick={() => onResetSlot(item.license_key, 'all')}
              className="inline-flex min-h-[40px] items-center gap-1 rounded-lg border border-emerald-200 px-3 py-1.5 text-xs font-semibold text-slate-700 transition-colors hover:bg-emerald-50 disabled:opacity-50 dark:border-emerald-800 dark:text-emerald-200 dark:hover:bg-emerald-900/50 whitespace-nowrap"
            >
              Reset Semua
            </button>
          )}

          {canToggleStatus && (
            <button
              type="button"
              disabled={isBusy}
              onClick={() => onToggleStatus(item.license_key)}
              className={`inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-semibold transition-colors disabled:opacity-50 whitespace-nowrap ${
                isActive
                  ? 'border-amber-300 bg-amber-50 text-amber-900 hover:bg-amber-100 dark:border-amber-800 dark:bg-amber-950/60 dark:text-amber-200'
                  : 'border-emerald-300 bg-emerald-50 text-emerald-900 hover:bg-emerald-100 dark:border-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-200'
              }`}
            >
              {isActive ? 'Blokir' : 'Aktifkan'}
            </button>
          )}

          {canDelete && (
            !confirmDelete ? (
              <button
                type="button"
                disabled={isBusy}
                onClick={() => setConfirmDelete(true)}
                aria-label={`Hapus lisensi ${item.license_key}`}
                className="inline-flex min-h-[40px] min-w-[40px] items-center justify-center rounded-lg border border-red-200 text-red-700 transition-colors hover:bg-red-50 disabled:opacity-50 dark:border-red-900/60 dark:text-red-400 dark:hover:bg-red-950/50"
              >
                <Trash2 className="h-4 w-4" />
              </button>
            ) : (
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  disabled={isBusy}
                  onClick={async () => {
                    await onDelete(item.license_key);
                    setConfirmDelete(false);
                  }}
                  className="min-h-[40px] rounded-lg bg-red-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-red-700 whitespace-nowrap"
                >
                  Hapus
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmDelete(false)}
                  className="min-h-[40px] rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs font-semibold text-slate-600 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-300 whitespace-nowrap"
                >
                  Batal
                </button>
              </div>
            )
          )}
        </div>
      </div>
    </motion.article>
  );
};
