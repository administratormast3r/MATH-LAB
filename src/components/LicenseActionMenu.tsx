import React, { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  Ban,
  CheckCircle2,
  ChevronDown,
  FileSpreadsheet,
  History,
  Loader2,
  Mail,
  MessageCircle,
  Pencil,
  Printer,
  RotateCcw,
  ScrollText,
  Trash2,
} from 'lucide-react';
import type { LicenseItem } from '../types/license';

export interface LicenseActionMenuProps {
  item: LicenseItem;
  isBusy: boolean;
  isActive: boolean;
  usedSlots: number;
  waReminderUrl?: string | null;
  canEdit: boolean;
  canDelete: boolean;
  canResetSlot: boolean;
  canToggleStatus: boolean;
  canPrintPdf: boolean;
  onViewDevices?: (item: LicenseItem) => void;
  onViewLogs?: (item: LicenseItem) => void;
  onDownloadExcelVba?: (item: LicenseItem) => void;
  onPrintPdf: (item: LicenseItem) => void;
  onSendReminderEmail?: (item: LicenseItem) => Promise<void>;
  onEditLicense: (item: LicenseItem) => void;
  onResetSlot: (key: string, slot: string) => Promise<void>;
  onToggleStatus: (key: string) => Promise<void>;
  onDelete: (key: string) => Promise<void>;
  compact?: boolean;
}

const MENU_WIDTH = 248;
const VIEWPORT_PADDING = 8;

export const LicenseActionMenu: React.FC<LicenseActionMenuProps> = ({
  item,
  isBusy,
  isActive,
  usedSlots,
  waReminderUrl,
  canEdit,
  canDelete,
  canResetSlot,
  canToggleStatus,
  canPrintPdf,
  onViewDevices,
  onViewLogs,
  onDownloadExcelVba,
  onPrintPdf,
  onSendReminderEmail,
  onEditLicense,
  onResetSlot,
  onToggleStatus,
  onDelete,
  compact = false,
}) => {
  const [open, setOpen] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [sendingEmail, setSendingEmail] = useState(false);
  const [coords, setCoords] = useState<{
    top: number;
    left: number;
    maxHeight: number;
    openUpward: boolean;
  }>({
    top: 0,
    left: 0,
    maxHeight: 420,
    openUpward: false,
  });

  const buttonRef = useRef<HTMLButtonElement | null>(null);
  const menuRef = useRef<HTMLDivElement | null>(null);

  const updatePosition = useCallback(() => {
    const btn = buttonRef.current;
    if (!btn) return;
    const rect = btn.getBoundingClientRect();
    const vh = window.innerHeight;
    const vw = window.innerWidth;

    const measuredHeight = menuRef.current?.scrollHeight || 360;
    const spaceBelow = vh - rect.bottom - VIEWPORT_PADDING - 6;
    const spaceAbove = rect.top - VIEWPORT_PADDING - 6;

    const openUpward = spaceBelow < Math.min(measuredHeight, 260) && spaceAbove > spaceBelow;
    const availableSpace = Math.max(180, openUpward ? spaceAbove : spaceBelow);
    const maxHeight = Math.min(440, availableSpace);
    const effectiveHeight = Math.min(measuredHeight, maxHeight);

    let top = openUpward
      ? rect.top - effectiveHeight - 6
      : rect.bottom + 6;
    top = Math.max(VIEWPORT_PADDING, Math.min(top, vh - effectiveHeight - VIEWPORT_PADDING));

    let left = rect.right - MENU_WIDTH;
    if (left < VIEWPORT_PADDING) {
      left = Math.max(VIEWPORT_PADDING, rect.left);
    }
    if (left + MENU_WIDTH > vw - VIEWPORT_PADDING) {
      left = Math.max(VIEWPORT_PADDING, vw - MENU_WIDTH - VIEWPORT_PADDING);
    }

    setCoords({ top, left, maxHeight, openUpward });
  }, []);

  useLayoutEffect(() => {
    if (!open) return;
    updatePosition();
    const raf = requestAnimationFrame(() => updatePosition());
    return () => cancelAnimationFrame(raf);
  }, [open, confirmDelete, updatePosition]);

  useEffect(() => {
    if (!open) return;

    const handlePointerDown = (e: MouseEvent) => {
      const target = e.target as Node;
      if (buttonRef.current?.contains(target)) return;
      if (menuRef.current?.contains(target)) return;
      setOpen(false);
      setConfirmDelete(false);
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setOpen(false);
        setConfirmDelete(false);
        buttonRef.current?.focus();
      }
    };

    const handleScrollOrResize = (e: Event) => {
      if (e.type === 'scroll' && menuRef.current?.contains(e.target as Node)) {
        return;
      }
      updatePosition();
    };

    const handleWindowScrollClose = (e: Event) => {
      if (menuRef.current?.contains(e.target as Node)) return;
      setOpen(false);
      setConfirmDelete(false);
    };

    document.addEventListener('mousedown', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);
    window.addEventListener('resize', handleScrollOrResize);
    window.addEventListener('scroll', handleWindowScrollClose, true);

    return () => {
      document.removeEventListener('mousedown', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('resize', handleScrollOrResize);
      window.removeEventListener('scroll', handleWindowScrollClose, true);
    };
  }, [open, updatePosition]);

  const closeMenu = () => {
    setOpen(false);
    setConfirmDelete(false);
  };

  const hasDetailSection = Boolean(onViewDevices || onViewLogs || onDownloadExcelVba || canPrintPdf);
  const hasReminderSection = Boolean(waReminderUrl || onSendReminderEmail);
  const hasManageSection = Boolean(canEdit || (usedSlots > 0 && canResetSlot) || canToggleStatus);

  const itemClass =
    'flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-left text-xs font-semibold text-slate-700 transition-colors hover:bg-emerald-50 hover:text-emerald-900 disabled:opacity-50 dark:text-emerald-50 dark:hover:bg-emerald-900/70 dark:hover:text-white';

  const sectionLabelClass =
    'px-2.5 pt-1.5 pb-1 text-[10px] font-bold uppercase tracking-wider text-slate-400 dark:text-emerald-300/60';

  return (
    <div className="relative inline-block">
      <button
        ref={buttonRef}
        type="button"
        disabled={isBusy}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label={`Menu aksi untuk ${item.license_key}`}
        onClick={() => {
          setOpen((prev) => {
            if (prev) setConfirmDelete(false);
            return !prev;
          });
        }}
        className={`inline-flex items-center justify-center gap-1.5 rounded-lg border font-semibold transition-colors disabled:opacity-50 whitespace-nowrap ${
          compact ? 'min-h-[36px] px-3 py-1.5 text-xs' : 'min-h-[38px] px-3.5 py-1.5 text-xs'
        } ${
          open
            ? 'border-emerald-700 bg-emerald-800 text-white shadow-sm dark:border-emerald-400 dark:bg-emerald-600'
            : 'border-emerald-300 bg-emerald-50 text-emerald-900 hover:bg-emerald-100 dark:border-emerald-700 dark:bg-[#092C1F] dark:text-emerald-100 dark:hover:bg-emerald-900/70'
        }`}
      >
        <span>Aksi</span>
        <ChevronDown
          className={`h-3.5 w-3.5 transition-transform duration-150 ${open ? 'rotate-180' : ''}`}
        />
      </button>

      {open &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            ref={menuRef}
            role="menu"
            aria-label={`Daftar aksi ${item.license_key}`}
            style={{
              position: 'fixed',
              top: coords.top,
              left: coords.left,
              width: MENU_WIDTH,
              maxHeight: coords.maxHeight,
              zIndex: 9999,
            }}
            className="overflow-y-auto rounded-xl border border-emerald-200 bg-white p-1.5 text-left shadow-2xl ring-1 ring-slate-900/5 dark:border-emerald-700/80 dark:bg-[#062117] dark:ring-white/10"
          >
            <div className="border-b border-slate-100 px-2.5 py-1.5 dark:border-emerald-800/70">
              <p className="truncate font-mono text-[11px] font-bold text-slate-900 dark:text-white">
                {item.license_key}
              </p>
              <p className="truncate text-[10px] text-slate-500 dark:text-emerald-200/70">
                {item.nama_klien}
              </p>
            </div>

            {hasDetailSection && (
              <div className="py-1">
                <p className={sectionLabelClass}>Detail &amp; File</p>
                {onViewDevices && (
                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      closeMenu();
                      onViewDevices(item);
                    }}
                    className={itemClass}
                  >
                    <History className="h-3.5 w-3.5 shrink-0 text-emerald-700 dark:text-emerald-300" />
                    <span>Riwayat Perangkat</span>
                  </button>
                )}
                {onViewLogs && (
                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      closeMenu();
                      onViewLogs(item);
                    }}
                    className={itemClass}
                  >
                    <ScrollText className="h-3.5 w-3.5 shrink-0 text-emerald-700 dark:text-emerald-300" />
                    <span>Lihat Log Lisensi</span>
                  </button>
                )}
                {onDownloadExcelVba && (
                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      closeMenu();
                      onDownloadExcelVba(item);
                    }}
                    className={itemClass}
                  >
                    <FileSpreadsheet className="h-3.5 w-3.5 shrink-0 text-emerald-700 dark:text-emerald-300" />
                    <span>Unduh Excel VBA</span>
                  </button>
                )}
                {canPrintPdf && (
                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      closeMenu();
                      onPrintPdf(item);
                    }}
                    className={itemClass}
                  >
                    <Printer className="h-3.5 w-3.5 shrink-0 text-emerald-700 dark:text-emerald-300" />
                    <span>Print PDF Lisensi</span>
                  </button>
                )}
              </div>
            )}

            {hasReminderSection && (
              <div className="border-t border-slate-100 py-1 dark:border-emerald-800/70">
                <p className={sectionLabelClass}>Pengingat</p>
                {waReminderUrl && (
                  <a
                    href={waReminderUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    role="menuitem"
                    onClick={() => closeMenu()}
                    className={itemClass}
                  >
                    <MessageCircle className="h-3.5 w-3.5 shrink-0 text-emerald-600 dark:text-emerald-400" />
                    <span>Ingatkan via WhatsApp</span>
                  </a>
                )}
                {onSendReminderEmail && (
                  <button
                    type="button"
                    role="menuitem"
                    disabled={sendingEmail || isBusy}
                    onClick={async () => {
                      setSendingEmail(true);
                      try {
                        await onSendReminderEmail(item);
                      } finally {
                        setSendingEmail(false);
                        closeMenu();
                      }
                    }}
                    className={itemClass}
                  >
                    {sendingEmail ? (
                      <Loader2 className="h-3.5 w-3.5 shrink-0 animate-spin text-emerald-700 dark:text-emerald-300" />
                    ) : (
                      <Mail className="h-3.5 w-3.5 shrink-0 text-emerald-700 dark:text-emerald-300" />
                    )}
                    <span>{sendingEmail ? 'Mengirim Email...' : 'Kirim Pengingat Email'}</span>
                  </button>
                )}
              </div>
            )}

            {hasManageSection && (
              <div className="border-t border-slate-100 py-1 dark:border-emerald-800/70">
                <p className={sectionLabelClass}>Kelola</p>
                {canEdit && (
                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      closeMenu();
                      onEditLicense(item);
                    }}
                    className={itemClass}
                  >
                    <Pencil className="h-3.5 w-3.5 shrink-0 text-slate-600 dark:text-emerald-300" />
                    <span>Edit Lisensi</span>
                  </button>
                )}
                {usedSlots > 0 && canResetSlot && (
                  <button
                    type="button"
                    role="menuitem"
                    disabled={isBusy}
                    onClick={() => {
                      closeMenu();
                      void onResetSlot(item.license_key, 'all');
                    }}
                    className={itemClass}
                  >
                    <RotateCcw className="h-3.5 w-3.5 shrink-0 text-slate-600 dark:text-emerald-300" />
                    <span>Reset Semua Slot</span>
                  </button>
                )}
                {canToggleStatus && (
                  <button
                    type="button"
                    role="menuitem"
                    disabled={isBusy}
                    onClick={() => {
                      closeMenu();
                      void onToggleStatus(item.license_key);
                    }}
                    className={`flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-left text-xs font-semibold transition-colors disabled:opacity-50 ${
                      isActive
                        ? 'text-amber-800 hover:bg-amber-50 dark:text-amber-300 dark:hover:bg-amber-950/60'
                        : 'text-emerald-800 hover:bg-emerald-50 dark:text-emerald-300 dark:hover:bg-emerald-900/60'
                    }`}
                  >
                    {isActive ? (
                      <>
                        <Ban className="h-3.5 w-3.5 shrink-0" />
                        <span>Blokir Lisensi</span>
                      </>
                    ) : (
                      <>
                        <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
                        <span>Aktifkan Lisensi</span>
                      </>
                    )}
                  </button>
                )}
              </div>
            )}

            {canDelete && (
              <div className="border-t border-slate-100 pt-1 dark:border-emerald-800/70">
                {!confirmDelete ? (
                  <button
                    type="button"
                    role="menuitem"
                    disabled={isBusy}
                    onClick={() => setConfirmDelete(true)}
                    className="flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-left text-xs font-semibold text-red-700 transition-colors hover:bg-red-50 disabled:opacity-50 dark:text-red-400 dark:hover:bg-red-950/60"
                  >
                    <Trash2 className="h-3.5 w-3.5 shrink-0" />
                    <span>Hapus Lisensi</span>
                  </button>
                ) : (
                  <div className="space-y-1.5 rounded-lg bg-red-50 p-2 dark:bg-red-950/50">
                    <p className="text-[11px] font-semibold text-red-800 dark:text-red-200">
                      Yakin hapus lisensi ini?
                    </p>
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={async () => {
                          await onDelete(item.license_key);
                          closeMenu();
                        }}
                        className="flex-1 rounded-md bg-red-600 px-2 py-1.5 text-[11px] font-semibold text-white hover:bg-red-700 disabled:opacity-50"
                      >
                        Konfirmasi Hapus
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmDelete(false)}
                        className="rounded-md border border-slate-300 bg-white px-2 py-1.5 text-[11px] font-semibold text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
                      >
                        Batal
                      </button>
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>,
          document.body
        )}
    </div>
  );
};
