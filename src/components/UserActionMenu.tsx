import React, { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  ChevronDown,
  KeyRound,
  LogIn,
  Pencil,
  Shield,
  Trash2,
  UserCheck,
} from 'lucide-react';
import type { AppUser, UserRole } from '../types/license';

export interface UserActionMenuProps {
  user: AppUser;
  isSelf: boolean;
  isBusy: boolean;
  canManageUsers: boolean;
  canResetPassword?: boolean;
  onLoginAsUser: (user: AppUser) => void;
  onResetPassword: (user: AppUser) => void;
  onEditUser: (user: AppUser) => void;
  onUpdateRole: (username: string, role: UserRole) => Promise<void>;
  onDeleteUser: (username: string) => Promise<void>;
}

const MENU_WIDTH = 236;
const VIEWPORT_PADDING = 8;

export const UserActionMenu: React.FC<UserActionMenuProps> = ({
  user,
  isSelf,
  isBusy,
  canManageUsers,
  canResetPassword = canManageUsers,
  onLoginAsUser,
  onResetPassword,
  onEditUser,
  onUpdateRole,
  onDeleteUser,
}) => {
  const [open, setOpen] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [coords, setCoords] = useState<{
    top: number;
    left: number;
    maxHeight: number;
  }>({
    top: 0,
    left: 0,
    maxHeight: 380,
  });

  const buttonRef = useRef<HTMLButtonElement | null>(null);
  const menuRef = useRef<HTMLDivElement | null>(null);

  const updatePosition = useCallback(() => {
    const btn = buttonRef.current;
    if (!btn) return;
    const rect = btn.getBoundingClientRect();
    const vh = window.innerHeight;
    const vw = window.innerWidth;

    const measuredHeight = menuRef.current?.scrollHeight || 290;
    const spaceBelow = vh - rect.bottom - VIEWPORT_PADDING - 6;
    const spaceAbove = rect.top - VIEWPORT_PADDING - 6;

    const openUpward = spaceBelow < Math.min(measuredHeight, 240) && spaceAbove > spaceBelow;
    const availableSpace = Math.max(160, openUpward ? spaceAbove : spaceBelow);
    const maxHeight = Math.min(400, availableSpace);
    const effectiveHeight = Math.min(measuredHeight, maxHeight);

    let top = openUpward ? rect.top - effectiveHeight - 6 : rect.bottom + 6;
    top = Math.max(VIEWPORT_PADDING, Math.min(top, vh - effectiveHeight - VIEWPORT_PADDING));

    let left = rect.right - MENU_WIDTH;
    if (left < VIEWPORT_PADDING) left = Math.max(VIEWPORT_PADDING, rect.left);
    if (left + MENU_WIDTH > vw - VIEWPORT_PADDING) {
      left = Math.max(VIEWPORT_PADDING, vw - MENU_WIDTH - VIEWPORT_PADDING);
    }

    setCoords({ top, left, maxHeight });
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

    document.addEventListener('mousedown', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);
    window.addEventListener('scroll', handleScrollOrResize, true);
    window.addEventListener('resize', handleScrollOrResize);
    return () => {
      document.removeEventListener('mousedown', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('scroll', handleScrollOrResize, true);
      window.removeEventListener('resize', handleScrollOrResize);
    };
  }, [open, updatePosition]);

  const itemClass =
    'flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-left text-xs font-medium text-slate-700 transition-colors hover:bg-emerald-50 hover:text-emerald-900 disabled:cursor-not-allowed disabled:opacity-45 dark:text-emerald-100 dark:hover:bg-emerald-900/60 dark:hover:text-white';

  return (
    <>
      <button
        ref={buttonRef}
        type="button"
        disabled={isBusy}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label={`Menu aksi pengguna ${user.username}`}
        onClick={() => {
          setConfirmDelete(false);
          setOpen((prev) => !prev);
        }}
        className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg border border-emerald-700/30 bg-emerald-50 px-3 py-1.5 text-xs font-semibold text-emerald-900 transition-colors hover:bg-emerald-100 disabled:opacity-50 dark:border-emerald-700 dark:bg-emerald-900/50 dark:text-emerald-100 dark:hover:bg-emerald-800/70"
      >
        <span>Aksi</span>
        <ChevronDown
          className={`h-3.5 w-3.5 transition-transform ${open ? 'rotate-180' : ''}`}
        />
      </button>

      {open &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            ref={menuRef}
            role="menu"
            style={{
              position: 'fixed',
              top: coords.top,
              left: coords.left,
              width: MENU_WIDTH,
              maxHeight: coords.maxHeight,
              zIndex: 9999,
            }}
            className="overflow-y-auto overscroll-contain rounded-xl border border-slate-200 bg-white p-1.5 shadow-2xl ring-1 ring-black/5 dark:border-emerald-800 dark:bg-[#062117] dark:text-white"
          >
            <div className="mb-1 border-b border-slate-100 px-3 py-1.5 dark:border-emerald-900/70">
              <p className="truncate font-mono text-[11px] font-bold text-slate-900 dark:text-white">
                {user.username}
              </p>
              <p className="text-[10px] text-slate-500 dark:text-emerald-300/80">
                Role: {user.role} {isSelf ? '· Akun Aktif' : ''}
              </p>
            </div>

            <button
              type="button"
              role="menuitem"
              disabled={isSelf || isBusy}
              onClick={() => {
                setOpen(false);
                onLoginAsUser(user);
              }}
              className={itemClass}
            >
              <LogIn className="h-3.5 w-3.5 shrink-0 text-emerald-700 dark:text-emerald-300" />
              <span>{isSelf ? 'Sedang Aktif Login' : 'Login Sebagai Pengguna'}</span>
            </button>

            <button
              type="button"
              role="menuitem"
              disabled={!canResetPassword || isBusy}
              onClick={() => {
                setOpen(false);
                onResetPassword(user);
              }}
              className={itemClass}
            >
              <KeyRound className="h-3.5 w-3.5 shrink-0 text-amber-600 dark:text-amber-300" />
              <span>Reset Password</span>
            </button>

            <button
              type="button"
              role="menuitem"
              disabled={!canManageUsers || isBusy}
              onClick={() => {
                setOpen(false);
                onEditUser(user);
              }}
              className={itemClass}
            >
              <Pencil className="h-3.5 w-3.5 shrink-0 text-slate-600 dark:text-emerald-200" />
              <span>Edit Data Pengguna</span>
            </button>

            {canManageUsers && !isSelf && (
              <div className="my-1 border-t border-slate-100 pt-1.5 dark:border-emerald-900/70">
                <p className="px-3 pb-1 text-[10px] font-semibold uppercase tracking-wider text-slate-400 dark:text-emerald-300/70">
                  Ubah Role Cepat
                </p>
                <div className="grid grid-cols-2 gap-1 px-1.5 pb-1">
                  {(['Admin', 'Super Admin'] as UserRole[]).map((r) => {
                    const active = user.role === r;
                    return (
                      <button
                        key={r}
                        type="button"
                        disabled={active || isBusy}
                        onClick={async () => {
                          setOpen(false);
                          await onUpdateRole(user.username, r);
                        }}
                        className={`inline-flex items-center justify-center gap-1 rounded-md px-2 py-1.5 text-[10px] font-semibold transition-colors ${
                          active
                            ? 'bg-emerald-900 text-white dark:bg-emerald-700'
                            : 'border border-slate-200 bg-slate-50 text-slate-700 hover:bg-emerald-50 dark:border-emerald-800 dark:bg-[#092C1F] dark:text-emerald-100'
                        }`}
                      >
                        {r === 'Super Admin' ? (
                          <Shield className="h-3 w-3 shrink-0" />
                        ) : (
                          <UserCheck className="h-3 w-3 shrink-0" />
                        )}
                        <span className="truncate">{r === 'Super Admin' ? 'Super' : 'Admin'}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {!isSelf && canManageUsers && (
              <div className="mt-1 border-t border-slate-100 pt-1 dark:border-emerald-900/70">
                {!confirmDelete ? (
                  <button
                    type="button"
                    role="menuitem"
                    disabled={isBusy}
                    onClick={() => setConfirmDelete(true)}
                    className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-left text-xs font-semibold text-rose-700 transition-colors hover:bg-rose-50 disabled:opacity-50 dark:text-rose-300 dark:hover:bg-rose-950/60"
                  >
                    <Trash2 className="h-3.5 w-3.5 shrink-0" />
                    <span>Hapus Pengguna</span>
                  </button>
                ) : (
                  <div className="space-y-1.5 rounded-lg bg-rose-50 p-2 dark:bg-rose-950/60">
                    <p className="text-[11px] font-semibold text-rose-800 dark:text-rose-200">
                      Yakin hapus akun ini?
                    </p>
                    <div className="flex gap-1.5">
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={async () => {
                          setOpen(false);
                          setConfirmDelete(false);
                          await onDeleteUser(user.username);
                        }}
                        className="flex-1 rounded-md bg-rose-600 px-2 py-1.5 text-[11px] font-semibold text-white hover:bg-rose-700"
                      >
                        Ya, Hapus
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmDelete(false)}
                        className="flex-1 rounded-md border border-slate-300 bg-white px-2 py-1.5 text-[11px] font-semibold text-slate-700 hover:bg-slate-50 dark:border-emerald-800 dark:bg-[#062117] dark:text-emerald-100"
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
    </>
  );
};
