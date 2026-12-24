import React, { useState } from 'react';
import {
  Ban,
  Check,
  CheckCircle2,
  Copy,
  FileSpreadsheet,
  History,
  Mail,
  MessageCircle,
  Pencil,
  Printer,
  RotateCcw,
  Trash2,
} from 'lucide-react';
import { type LabId, type LicenseItem, type RoleActionPermissions } from '../types/license';
import { SELLABLE_MODULES } from '../data/productCatalog';
import {
  buildWhatsAppReminderUrl,
  getLicenseDaysRemaining,
  getLicenseMaxSlots,
  getLicenseUsedSlotsCount,
  normalizeAllowedLabs,
} from '../services/licenseApi';
import { useSiteConfig } from '../services/siteConfig';
import { parseSellableModuleCodes } from './LabAccessMatrix';

interface LicenseTableViewProps {
  items: LicenseItem[];
  selectedKeys: Set<string>;
  busyKey: string | null;
  permissions?: Partial<RoleActionPermissions>;
  siteWhatsappFallback?: string;
  onToggleSelect: (key: string) => void;
  onToggleSelectPage: (keys: string[], checked: boolean) => void;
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

export const LicenseTableView: React.FC<LicenseTableViewProps> = ({
  items,
  selectedKeys,
  busyKey,
  permissions,
  siteWhatsappFallback,
  onToggleSelect,
  onToggleSelectPage,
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
}) => {
  const canEdit = permissions?.can_edit_license !== false;
  const canDelete = permissions?.can_delete_license !== false;
  const canResetSlot = permissions?.can_reset_slot !== false;
  const canToggleStatus = permissions?.can_toggle_status !== false;
  const canPrintPdf = permissions?.can_export_pdf !== false;
  const canBulk = permissions?.can_bulk_action !== false;
  const showCheckbox = canBulk || canPrintPdf;

  const siteConfig = useSiteConfig();
  const reminderDaysWindow = Math.max(1, Number(siteConfig.expiryReminder?.daysBefore || 14) || 14);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [confirmDeleteKey, setConfirmDeleteKey] = useState<string | null>(null);
  const [sendingEmailKey, setSendingEmailKey] = useState<string | null>(null);

  const pageKeys = items.map((i) => i.license_key);
  const allSelectedOnPage = pageKeys.length > 0 && pageKeys.every((k) => selectedKeys.has(k));

  const handleCopy = async (key: string) => {
    await navigator.clipboard.writeText(key);
    setCopiedKey(key);
    setTimeout(() => setCopiedKey(null), 1800);
  };

  return (
    <div className="overflow-x-auto">
      <table className="w-full text-left text-sm">
        <thead className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-700 transition-colors duration-200 dark:border-emerald-800 dark:bg-[#031A12]/70 dark:text-emerald-100">
          <tr>
            {showCheckbox && (
              <th className="w-10 px-4 py-3">
                <input
                  type="checkbox"
                  checked={allSelectedOnPage}
                  onChange={(e) => onToggleSelectPage(pageKeys, e.target.checked)}
                  aria-label="Pilih semua baris di halaman ini"
                  className="h-4 w-4 cursor-pointer rounded border-slate-300 text-emerald-800 focus:ring-emerald-700 dark:border-emerald-700 dark:bg-[#031A12]"
                />
              </th>
            )}
            <th className="px-4 py-3">Kode Lisensi</th>
            <th className="px-4 py-3">Nama Klien</th>
            <th className="px-4 py-3">Status &amp; Berlaku</th>
            <th className="px-4 py-3">Modul LAB</th>
            <th className="px-4 py-3">Slot 1 &amp; Slot 2</th>
            <th className="px-4 py-3">Terakhir Aktif</th>
            <th className="px-4 py-3 text-right">Aksi</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-200 transition-colors duration-200 dark:divide-emerald-800/70">
          {items.map((item) => {
            const isBusy = busyKey === item.license_key;
            const isActive = item.status === 'Aktif';
            const maxSlots = getLicenseMaxSlots(item);
            const usedSlots = getLicenseUsedSlotsCount(item);
            const daysRemaining = getLicenseDaysRemaining(item.expired_date);
            const waUrl = buildWhatsAppReminderUrl(
              item,
              siteWhatsappFallback,
              siteConfig.expiryReminder?.waTemplate,
              siteConfig.expiryReminder?.portalUrl
            );
            const isSelected = selectedKeys.has(item.license_key);

            return (
              <tr
                key={item.license_key}
                className={`transition-colors duration-200 ${
                  isSelected
                    ? 'bg-emerald-50/70 dark:bg-emerald-900/40'
                    : 'hover:bg-emerald-50/50 dark:hover:bg-emerald-900/30'
                }`}
              >
                {showCheckbox && (
                  <td className="px-4 py-3.5">
                    <input
                      type="checkbox"
                      checked={isSelected}
                      onChange={() => onToggleSelect(item.license_key)}
                      aria-label={`Pilih ${item.license_key}`}
                      className="h-4 w-4 cursor-pointer rounded border-slate-300 text-emerald-800 focus:ring-emerald-700 dark:border-emerald-700 dark:bg-[#031A12]"
                    />
                  </td>
                )}

                <td className="whitespace-nowrap px-4 py-3.5">
                  <div className="flex items-center gap-2">
                    <code className="font-mono text-xs font-bold tracking-wide text-slate-900 dark:text-white">
                      {item.license_key}
                    </code>
                    <button
                      type="button"
                      onClick={() => handleCopy(item.license_key)}
                      title="Salin kode lisensi"
                      className="inline-flex h-8 w-8 items-center justify-center rounded-md text-emerald-800 hover:bg-emerald-50 dark:text-emerald-300 dark:hover:bg-emerald-900/60"
                    >
                      {copiedKey === item.license_key ? (
                        <Check className="h-3.5 w-3.5" />
                      ) : (
                        <Copy className="h-3.5 w-3.5" />
                      )}
                    </button>
                  </div>
                </td>

                <td className="px-4 py-3.5 font-medium text-slate-800 dark:text-slate-200">
                  {item.nama_klien}
                </td>

                <td className="whitespace-nowrap px-4 py-3.5 text-xs">
                  <div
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
                    <span>{item.status}</span>
                  </div>
                  <div className="mt-0.5 font-mono text-[11px] text-slate-500 tabular-nums dark:text-slate-400">
                    {item.expired_date || 'Selamanya'}
                  </div>
                  {daysRemaining !== null && daysRemaining <= reminderDaysWindow && (
                    <span
                      className={`mt-1 inline-block rounded px-1.5 py-0.5 text-[10px] font-bold ${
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
                </td>

                <td className="px-4 py-3.5">
                  {(() => {
                    const activeCodes = new Set(
                      parseSellableModuleCodes(
                        item.kode_modul,
                        item.license_key,
                        normalizeAllowedLabs(item.allowed_labs)
                      )
                    );
                    const allowSwitch = canEdit || canToggleStatus;
                    const canInteract = allowSwitch && Boolean(onToggleModuleCode || onToggleLab);
                    return (
                      <div className="flex w-44 flex-col gap-1">
                        {SELLABLE_MODULES.map((mod) => {
                          const on = activeCodes.has(mod.code);
                          const handleClick = () => {
                            if (onToggleModuleCode) {
                              void onToggleModuleCode(item.license_key, mod.code, !on);
                            } else if (onToggleLab && mod.labMapping[0]) {
                              void onToggleLab(item.license_key, mod.labMapping[0], !on);
                            }
                          };
                          return (
                            <button
                              key={mod.code}
                              type="button"
                              disabled={isBusy || !canInteract}
                              onClick={handleClick}
                              title={`${mod.legacyLabel}: ${on ? 'Aktif' : 'Nonaktif'}`}
                              className={`inline-flex items-center justify-between gap-1 rounded border px-2 py-0.5 text-left text-[10px] font-semibold transition-colors disabled:cursor-default ${
                                on
                                  ? 'border-emerald-300 bg-emerald-50 text-emerald-900 hover:bg-emerald-100 dark:border-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-200'
                                  : 'border-slate-200 bg-white text-slate-400 line-through dark:border-slate-800 dark:bg-slate-900 dark:text-slate-500'
                              }`}
                            >
                              <span className="truncate">{mod.name}</span>
                            </button>
                          );
                        })}
                      </div>
                    );
                  })()}
                </td>

                <td className="px-4 py-3.5 text-xs">
                  <div className="flex items-center gap-2">
                    <span
                      className={`font-mono font-bold tabular-nums ${
                        usedSlots >= maxSlots
                          ? 'text-amber-700 dark:text-amber-400'
                          : 'text-slate-700 dark:text-slate-300'
                      }`}
                    >
                      {usedSlots}/{maxSlots}
                    </span>
                    <div className="space-y-0.5 text-[11px] text-slate-600 dark:text-slate-400">
                      <div className="flex items-center gap-1.5">
                        <span className="font-mono">1: {item.slot_1_id || 'Kosong'}</span>
                        {item.slot_1_id && canResetSlot && (
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => onResetSlot(item.license_key, '1')}
                            title="Reset Slot 1"
                            className="text-emerald-800 hover:underline dark:text-emerald-300"
                          >
                            Reset
                          </button>
                        )}
                      </div>
                      <div className="flex items-center gap-1.5">
                        <span className="font-mono">2: {item.slot_2_id || 'Kosong'}</span>
                        {item.slot_2_id && canResetSlot && (
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => onResetSlot(item.license_key, '2')}
                            title="Reset Slot 2"
                            className="text-emerald-800 hover:underline dark:text-emerald-300"
                          >
                            Reset
                          </button>
                        )}
                      </div>
                      {maxSlots > 2 && (
                        <div className="text-[10px] font-medium text-emerald-700 dark:text-emerald-300">
                          +Slot 3–{maxSlots}: {item.extra_slots?.filter((s) => Boolean(s?.id)).length || 0}/
                          {maxSlots - 2} terisi
                        </div>
                      )}
                    </div>
                  </div>
                </td>

                <td className="whitespace-nowrap px-4 py-3.5 font-mono text-[11px] text-slate-500 tabular-nums dark:text-emerald-200/70">
                  {item.last_seen || '-'}
                </td>

                <td className="whitespace-nowrap px-4 py-3.5 text-right">
                  <div className="inline-flex items-center gap-1.5">
                    {onViewDevices && (
                      <button
                        type="button"
                        onClick={() => onViewDevices(item)}
                        title="Riwayat & Slot Perangkat"
                        aria-label={`Riwayat perangkat ${item.license_key}`}
                        className="inline-flex min-h-[36px] min-w-[36px] items-center justify-center rounded-md border border-slate-200 text-slate-700 transition-colors hover:bg-emerald-50 hover:text-emerald-800 dark:border-emerald-800 dark:text-emerald-100 dark:hover:bg-emerald-900/60"
                      >
                        <History className="h-3.5 w-3.5" />
                      </button>
                    )}

                    {waUrl && (
                      <a
                        href={waUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        title="Ingatkan Perpanjangan via WhatsApp"
                        aria-label={`WhatsApp ${item.license_key}`}
                        className="inline-flex min-h-[36px] min-w-[36px] items-center justify-center rounded-md border border-emerald-200 text-emerald-700 transition-colors hover:bg-emerald-50 dark:border-emerald-800 dark:text-emerald-300 dark:hover:bg-emerald-900/60"
                      >
                        <MessageCircle className="h-3.5 w-3.5" />
                      </a>
                    )}

                    {onSendReminderEmail && (
                      <button
                        type="button"
                        disabled={sendingEmailKey === item.license_key || isBusy}
                        onClick={async () => {
                          setSendingEmailKey(item.license_key);
                          try {
                            await onSendReminderEmail(item);
                          } finally {
                            setSendingEmailKey(null);
                          }
                        }}
                        title={
                          item.email_klien
                            ? `Kirim pengingat email ke ${item.email_klien}`
                            : 'Isi email klien di Edit Lisensi terlebih dahulu'
                        }
                        aria-label={`Kirim email pengingat ${item.license_key}`}
                        className="inline-flex min-h-[36px] min-w-[36px] items-center justify-center rounded-md border border-slate-200 text-slate-700 transition-colors hover:bg-emerald-50 hover:text-emerald-800 disabled:opacity-50 dark:border-emerald-800 dark:text-emerald-100 dark:hover:bg-emerald-900/60"
                      >
                        <Mail className="h-3.5 w-3.5" />
                      </button>
                    )}

                    {onDownloadExcelVba && (
                      <button
                        type="button"
                        onClick={() => onDownloadExcelVba(item)}
                        title="Unduh Excel VBA per Lab Aktif"
                        className="inline-flex min-h-[36px] items-center gap-1 rounded-md border border-emerald-300 bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-900 transition-colors hover:bg-emerald-100 dark:border-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-200 whitespace-nowrap"
                      >
                        <FileSpreadsheet className="h-3.5 w-3.5" />
                        <span>Excel VBA</span>
                      </button>
                    )}

                    {canPrintPdf && (
                      <button
                        type="button"
                        onClick={() => onPrintPdf(item)}
                        title="Print PDF Lisensi"
                        aria-label={`Print PDF ${item.license_key}`}
                        className="inline-flex min-h-[36px] min-w-[36px] items-center justify-center rounded-md border border-slate-200 text-slate-700 transition-colors hover:bg-emerald-50 hover:text-emerald-800 dark:border-emerald-800 dark:text-emerald-100 dark:hover:bg-emerald-900/60"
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
                        className="inline-flex min-h-[36px] min-w-[36px] items-center justify-center rounded-md border border-slate-200 text-slate-700 transition-colors hover:bg-slate-100 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
                      >
                        <Pencil className="h-3.5 w-3.5" />
                      </button>
                    )}

                    {usedSlots > 0 && canResetSlot && (
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => onResetSlot(item.license_key, 'all')}
                        title="Reset Semua Slot"
                        className="inline-flex min-h-[36px] items-center gap-1 rounded-md border border-slate-200 px-2.5 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
                      >
                        <RotateCcw className="h-3 w-3" />
                        <span>Reset</span>
                      </button>
                    )}

                    {canToggleStatus && (
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => onToggleStatus(item.license_key)}
                        className={`min-h-[36px] rounded-md border px-2.5 py-1 text-xs font-semibold ${
                          isActive
                            ? 'border-amber-300 bg-amber-50 text-amber-900 hover:bg-amber-100 dark:border-amber-800 dark:bg-amber-950/60 dark:text-amber-200'
                            : 'border-emerald-300 bg-emerald-50 text-emerald-900 hover:bg-emerald-100 dark:border-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-200'
                        }`}
                      >
                        {isActive ? 'Blokir' : 'Aktifkan'}
                      </button>
                    )}

                    {canDelete && (
                      confirmDeleteKey !== item.license_key ? (
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => setConfirmDeleteKey(item.license_key)}
                          aria-label={`Hapus ${item.license_key}`}
                          className="inline-flex min-h-[36px] min-w-[36px] items-center justify-center rounded-md border border-red-200 text-red-700 hover:bg-red-50 dark:border-red-900/60 dark:text-red-400 dark:hover:bg-red-950/40"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      ) : (
                        <div className="inline-flex items-center gap-1">
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={async () => {
                              await onDelete(item.license_key);
                              setConfirmDeleteKey(null);
                            }}
                            className="min-h-[36px] rounded-md bg-red-600 px-2.5 py-1 text-xs font-semibold text-white"
                          >
                            Hapus
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteKey(null)}
                            className="min-h-[36px] rounded-md border border-slate-300 px-2 py-1 text-xs font-semibold text-slate-600 dark:border-slate-700 dark:text-slate-300"
                          >
                            Batal
                          </button>
                        </div>
                      )
                    )}
                  </div>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
};
