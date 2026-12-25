import React, { useEffect, useMemo, useState } from 'react';
import {
  Check,
  Copy,
  Eye,
  EyeOff,
  KeyRound,
  LogIn,
  Pencil,
  RotateCcw,
  Search,
  Shield,
  SlidersHorizontal,
  Sparkles,
  Trash2,
  UserCheck,
  UserPlus,
  X,
} from 'lucide-react';
import { DEFAULT_ROLE_PERMISSIONS } from '../services/licenseApi';
import type {
  AppUser,
  RoleActionPermissions,
  RolePermissionsMap,
  RoleTabPermissions,
  UserRole,
} from '../types/license';
import { PaginationBar } from './PaginationBar';

interface UsersManagementViewProps {
  users: AppUser[];
  currentUsername: string;
  rolePermissions: RolePermissionsMap;
  canManageUsers?: boolean;
  onSaveRolePermissions: (perms: RolePermissionsMap) => Promise<void>;
  onAddUser: (payload: {
    username: string;
    password: string;
    role: UserRole;
  }) => Promise<void>;
  onUpdateRole: (username: string, role: UserRole) => Promise<void>;
  onUpdateUser: (payload: {
    original_username: string;
    username: string;
    password?: string;
    role: UserRole;
  }) => Promise<void>;
  onResetPassword: (
    username: string,
    newPassword: string,
    currentRole: UserRole
  ) => Promise<void>;
  onLoginAsUser: (user: AppUser) => void;
  onGoToLogin: () => void;
  onDeleteUser: (username: string) => Promise<void>;
}

const TAB_PERMISSION_ITEMS: { key: keyof RoleTabPermissions; label: string; desc: string }[] = [
  { key: 'licenses', label: 'Menu Lisensi & Grafik', desc: 'Dashboard kode lisensi, filter Lab, riwayat perangkat & statistik bulanan' },
  { key: 'orders', label: 'Menu Pembelian & Konfirmasi', desc: 'Daftar pesanan, konfirmasi pembayaran valid, perpanjangan & penerbitan lisensi' },
  { key: 'chat', label: 'Menu Chat Pengunjung (Mas AHA)', desc: 'Inbox percakapan pengunjung dari widget Chat di beranda toko' },
  { key: 'logs', label: 'Tab Log Aktivitas (Log Lisensi & Aktivitas)', desc: 'Riwayat verifikasi perangkat & percobaan akses masuk di halaman gabungan Log Lisensi & Aktivitas' },
  { key: 'license_usage', label: 'Tab Log Lisensi (Log Lisensi & Aktivitas)', desc: 'Rekap histori penggunaan per kode lisensi (Sudah / Belum Digunakan) lengkap dengan tombol hapus' },
  { key: 'appearance', label: 'Menu Pengaturan Tampilan, Harga, Promo & Bayar', desc: 'Akses submenu Tampilan & Toko, Harga, Promo & Bundling, Metode Bayar, Pengingat WA/Email, serta Modul & Prefix' },
  { key: 'users', label: 'Menu Pengguna & Hak Akses', desc: 'CRUD akun & pengaturan matriks hak akses setiap role' },
  { key: 'scripts', label: 'Menu Modul Lab (4 Lab Sheet + VBA)', desc: 'Download Excel (.xlsm), generator .vbs, template otomatis & upload Excel kustom' },
  { key: 'database', label: 'Menu Database & Code.gs', desc: 'Link Spreadsheet 10 tab, GAS URL, Script Code.gs v1.2.0 & masa berlaku' },
  { key: 'guide', label: 'Menu Buku Panduan & Tentang Aplikasi', desc: 'Tentang aplikasi, panduan role, tangkapan layar, changelog & download PDF' },
];

const ACTION_PERMISSION_ITEMS: { key: keyof RoleActionPermissions; label: string }[] = [
  { key: 'can_add_license', label: 'Tambah Lisensi & Bulk Generator' },
  { key: 'can_edit_license', label: 'Edit Data Lisensi & Kuota Slot' },
  { key: 'can_toggle_status', label: 'Blokir / Aktifkan Status & Per-Lab' },
  { key: 'can_reset_slot', label: 'Reset Slot Perangkat (1/2/Ekstra)' },
  { key: 'can_delete_license', label: 'Hapus Lisensi' },
  { key: 'can_bulk_action', label: 'Aksi Massal (Bulk CRUD)' },
  { key: 'can_confirm_order', label: 'Konfirmasi Pembelian & Kirim .XLSM' },
  { key: 'can_reply_chat', label: 'Balas & Tandai Selesai Chat Pengunjung' },
  { key: 'can_delete_chat', label: 'Hapus Riwayat Chat Pengunjung' },
  { key: 'can_manage_branding_media', label: 'Kelola Brand, Teks Hero, Password Excel & Logo/Media' },
  { key: 'can_manage_theme_dashboard', label: 'Kelola Tema Warna & Layout Dashboard Admin' },
  { key: 'can_manage_catalog', label: 'Kelola Katalog, Modul & Sub-Sub Topik' },
  { key: 'can_manage_payments', label: 'Kelola Metode Pembayaran & Langkah Pesan' },
  { key: 'can_manage_promo_bundle', label: 'Kelola Kode Promo, Paket Bundel & Harga Slot' },
  { key: 'can_manage_info_pages', label: 'Kelola Halaman Info (Tentang, Profil, Kontak, Privasi, Ketentuan)' },
  { key: 'can_manage_chat_settings', label: 'Kelola Pengaturan Chat (Pembuka Otomatis & Nama Admin)' },
  { key: 'can_manage_reminders', label: 'Kelola & Jalankan Pengingat WA/Email Otomatis' },
  { key: 'can_manage_prefixes', label: 'Kelola Prefix Lisensi Kustom (Rahasia)' },
  { key: 'can_download_sheets', label: 'Download Sheet, Template & Excel VBA (.xlsm/.vbs)' },
  { key: 'can_manage_database', label: 'Ubah Koneksi Database, Push/Pull Sheets & Masa Berlaku' },
  { key: 'can_manage_users', label: 'Tambah, Edit, Ubah Role, Reset & Hapus Pengguna' },
  { key: 'can_export_pdf', label: 'Cetak & Ekspor Laporan / Panduan PDF' },
  { key: 'can_clear_logs', label: 'Hapus Log Aktivitas & Log Lisensi' },
];

const PAGE_SIZE = 10;

function generateTempPassword(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghjkmnpqrstuvwxyz23456789';
  return Array.from({ length: 8 }, () => chars[Math.floor(Math.random() * chars.length)]).join(
    ''
  );
}

export const UsersManagementView: React.FC<UsersManagementViewProps> = ({
  users,
  currentUsername,
  rolePermissions,
  canManageUsers = true,
  onSaveRolePermissions,
  onAddUser,
  onUpdateRole,
  onUpdateUser,
  onResetPassword,
  onLoginAsUser,
  onGoToLogin,
  onDeleteUser,
}) => {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState<UserRole>('Admin');
  const [showPass, setShowPass] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [busyUser, setBusyUser] = useState<string | null>(null);
  const [confirmDelete, setConfirmDelete] = useState<string | null>(null);
  const [error, setError] = useState('');

  const [permDraft, setPermDraft] = useState<RolePermissionsMap>(rolePermissions);
  const [savingPerms, setSavingPerms] = useState(false);
  const [permMessage, setPermMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  useEffect(() => {
    setPermDraft(rolePermissions);
  }, [rolePermissions]);

  const [searchQuery, setSearchQuery] = useState('');
  const [page, setPage] = useState(1);

  const [editingUser, setEditingUser] = useState<AppUser | null>(null);
  const [editUsername, setEditUsername] = useState('');
  const [editPassword, setEditPassword] = useState('');
  const [editRole, setEditRole] = useState<UserRole>('Admin');
  const [showEditPass, setShowEditPass] = useState(false);
  const [editSubmitting, setEditSubmitting] = useState(false);
  const [editError, setEditError] = useState('');

  const [resetUser, setResetUser] = useState<AppUser | null>(null);
  const [resetPassValue, setResetPassValue] = useState('');
  const [showResetPass, setShowResetPass] = useState(true);
  const [resetCopied, setResetCopied] = useState(false);
  const [resetSubmitting, setResetSubmitting] = useState(false);
  const [resetError, setResetError] = useState('');

  const filteredUsers = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return users;
    return users.filter(
      (u) =>
        u.username.toLowerCase().includes(q) || u.role.toLowerCase().includes(q)
    );
  }, [users, searchQuery]);

  useEffect(() => {
    setPage(1);
  }, [searchQuery]);

  const totalPages = Math.max(1, Math.ceil(filteredUsers.length / PAGE_SIZE));
  useEffect(() => {
    if (page > totalPages) setPage(totalPages);
  }, [page, totalPages]);

  const paginatedUsers = filteredUsers.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (!username.trim() || !password.trim()) {
      setError('Username dan password wajib diisi.');
      return;
    }
    setSubmitting(true);
    try {
      await onAddUser({
        username: username.trim(),
        password: password.trim(),
        role,
      });
      setUsername('');
      setPassword('');
      setRole('Admin');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal menambah pengguna.');
    } finally {
      setSubmitting(false);
    }
  };

  const openEditModal = (usr: AppUser) => {
    setEditingUser(usr);
    setEditUsername(usr.username);
    setEditPassword('');
    setEditRole(usr.role);
    setShowEditPass(false);
    setEditError('');
  };

  const handleEditSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingUser) return;
    setEditError('');
    if (!editUsername.trim()) {
      setEditError('Username wajib diisi.');
      return;
    }
    setEditSubmitting(true);
    try {
      await onUpdateUser({
        original_username: editingUser.username,
        username: editUsername.trim(),
        password: editPassword.trim() || undefined,
        role: editRole,
      });
      setEditingUser(null);
    } catch (err) {
      setEditError(err instanceof Error ? err.message : 'Gagal memperbarui pengguna.');
    } finally {
      setEditSubmitting(false);
    }
  };

  const openResetPasswordModal = (usr: AppUser) => {
    const defaultPwd = usr.role === 'Super Admin' ? 'super123' : 'admin123';
    setResetUser(usr);
    setResetPassValue(defaultPwd);
    setShowResetPass(true);
    setResetCopied(false);
    setResetError('');
  };

  const handleResetSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!resetUser) return;
    setResetError('');
    if (!resetPassValue.trim()) {
      setResetError('Password baru tidak boleh kosong.');
      return;
    }
    setResetSubmitting(true);
    try {
      await onResetPassword(resetUser.username, resetPassValue.trim(), resetUser.role);
      setResetUser(null);
    } catch (err) {
      setResetError(err instanceof Error ? err.message : 'Gagal mereset password pengguna.');
    } finally {
      setResetSubmitting(false);
    }
  };

  const handleCopyResetPassword = async () => {
    if (!resetPassValue.trim()) return;
    await navigator.clipboard.writeText(resetPassValue.trim());
    setResetCopied(true);
    setTimeout(() => setResetCopied(false), 1800);
  };

  const handleToggleTabPerm = (targetRole: UserRole, key: keyof RoleTabPermissions) => {
    if (targetRole === 'Super Admin' && (key === 'users' || key === 'database' || key === 'appearance')) {
      return;
    }
    setPermDraft((prev) => ({
      ...prev,
      [targetRole]: {
        ...prev[targetRole],
        tabs: {
          ...prev[targetRole].tabs,
          [key]: !prev[targetRole].tabs[key],
        },
      },
    }));
  };

  const SUPER_LOCKED_ACTIONS = new Set<keyof RoleActionPermissions>([
    'can_manage_prefixes',
    'can_manage_catalog',
    'can_manage_payments',
    'can_manage_info_pages',
    'can_manage_branding_media',
    'can_manage_theme_dashboard',
    'can_manage_promo_bundle',
    'can_manage_reminders',
    'can_manage_chat_settings',
    'can_manage_database',
    'can_manage_users',
  ]);

  const handleToggleActionPerm = (targetRole: UserRole, key: keyof RoleActionPermissions) => {
    if (targetRole === 'Super Admin' && SUPER_LOCKED_ACTIONS.has(key)) {
      return;
    }
    setPermDraft((prev) => ({
      ...prev,
      [targetRole]: {
        ...prev[targetRole],
        actions: {
          ...prev[targetRole].actions,
          [key]: !prev[targetRole].actions[key],
        },
      },
    }));
  };

  const handleSavePermissions = async () => {
    setSavingPerms(true);
    setPermMessage(null);
    try {
      await onSaveRolePermissions(permDraft);
      setPermMessage({
        type: 'success',
        text: 'Pengaturan hak akses setiap role berhasil disimpan & disinkronkan.',
      });
    } catch (err) {
      setPermMessage({
        type: 'error',
        text: err instanceof Error ? err.message : 'Gagal menyimpan hak akses role.',
      });
    } finally {
      setSavingPerms(false);
    }
  };

  const handleResetPermissionsDefault = async () => {
    setPermDraft(DEFAULT_ROLE_PERMISSIONS);
    setSavingPerms(true);
    setPermMessage(null);
    try {
      await onSaveRolePermissions(DEFAULT_ROLE_PERMISSIONS);
      setPermMessage({
        type: 'success',
        text: 'Hak akses role dikembalikan ke pengaturan default.',
      });
    } catch (err) {
      setPermMessage({
        type: 'error',
        text: err instanceof Error ? err.message : 'Gagal mereset hak akses role.',
      });
    } finally {
      setSavingPerms(false);
    }
  };

  return (
    <div className="space-y-6">
    {!canManageUsers && (
      <div className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs font-semibold text-amber-900 dark:border-amber-800/70 dark:bg-amber-950/50 dark:text-amber-200">
        Mode baca saja: Anda dapat melihat daftar akun dan hak akses role, namun izin ubah/hapus pengguna &amp; matriks akses sedang dinonaktifkan.
      </div>
    )}
    <div className="grid gap-6 lg:grid-cols-12">
      {/* Form Tambah Pengguna (Create — Super Admin Only) */}
      <section className="rounded-xl border border-slate-200 bg-white/95 p-6 backdrop-blur-md transition-colors duration-200 lg:col-span-4 dark:border-emerald-800/80 dark:bg-[#062117]/95">
        <div className="flex items-center gap-2.5">
          <UserPlus className="h-5 w-5 text-emerald-800 dark:text-emerald-300" />
          <h2 className="text-base font-bold text-slate-900 dark:text-white">
            Tambah Pengguna Baru
          </h2>
        </div>
        <p className="mt-1 text-xs text-slate-500 dark:text-emerald-200/70">
          Buat akun Super Admin atau Admin pengelola lisensi sesuai hak akses.
        </p>

        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
          <fieldset disabled={!canManageUsers} className="space-y-4 disabled:opacity-70">
          <div>
            <label
              htmlFor="usr-username"
              className="block text-xs font-semibold text-slate-700 dark:text-emerald-100"
            >
              Username / Email
            </label>
            <input
              id="usr-username"
              type="text"
              required
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              placeholder="contoh: operator1@sma.belajar.id"
              className="mt-1.5 min-h-[44px] w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 transition-colors duration-200 focus:border-emerald-700 focus:outline-none focus:ring-2 focus:ring-emerald-700/20 dark:border-emerald-800 dark:bg-[#031A12] dark:text-white dark:placeholder:text-emerald-200/40"
            />
          </div>

          <div>
            <label
              htmlFor="usr-password"
              className="block text-xs font-semibold text-slate-700 dark:text-emerald-100"
            >
              Password
            </label>
            <div className="relative mt-1.5">
              <input
                id="usr-password"
                type={showPass ? 'text' : 'password'}
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Minimal 6 karakter"
                className="min-h-[44px] w-full rounded-lg border border-slate-300 bg-white py-2 pl-3.5 pr-11 text-sm text-slate-900 transition-colors duration-200 focus:border-emerald-700 focus:outline-none focus:ring-2 focus:ring-emerald-700/20 dark:border-emerald-800 dark:bg-[#031A12] dark:text-white dark:placeholder:text-emerald-200/40"
              />
              <button
                type="button"
                onClick={() => setShowPass((p) => !p)}
                aria-label={showPass ? 'Sembunyikan password' : 'Tampilkan password'}
                className="absolute right-1 top-1/2 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-md text-slate-500 hover:text-slate-800 dark:text-emerald-200/70 dark:hover:text-white"
              >
                {showPass ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
          </div>

          <div>
            <label
              htmlFor="usr-role"
              className="block text-xs font-semibold text-slate-700 dark:text-emerald-100"
            >
              Role Pengguna
            </label>
            <select
              id="usr-role"
              value={role}
              onChange={(e) => setRole(e.target.value as UserRole)}
              className="mt-1.5 min-h-[44px] w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 transition-colors duration-200 focus:border-emerald-700 focus:outline-none focus:ring-2 focus:ring-emerald-700/20 dark:border-emerald-800 dark:bg-[#031A12] dark:text-white"
            >
              <option value="Admin">Admin (Kelola Kode Lisensi Saja)</option>
              <option value="Super Admin">Super Admin (Akses Penuh + Script)</option>
            </select>
          </div>

          {error && (
            <div className="rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-800 dark:border-red-900/60 dark:bg-red-950/60 dark:text-red-200">
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={submitting || !canManageUsers}
            className="min-h-[44px] w-full rounded-lg bg-[#064E3B] px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#065F46] disabled:opacity-60"
          >
            {submitting ? 'Menyimpan...' : 'Tambahkan Pengguna'}
          </button>
          </fieldset>
        </form>
      </section>

      {/* Tabel Daftar Pengguna dengan CRUD, Login & Reset Password */}
      <section className="flex flex-col justify-between rounded-xl border border-slate-200 bg-white/95 backdrop-blur-md transition-colors duration-200 lg:col-span-8 dark:border-emerald-800/80 dark:bg-[#062117]/95">
        <div>
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 p-5 dark:border-emerald-800">
            <div>
              <h2 className="text-base font-bold text-slate-900 dark:text-white">
                Daftar Pengguna Sistem (CRUD)
              </h2>
              <p className="mt-0.5 text-xs text-slate-500 dark:text-emerald-200/70">
                Tambah, cari, login cepat, reset password, edit data/role, atau hapus pengguna.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <div className="relative w-full sm:w-56">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  type="search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Cari username, email atau role..."
                  className="min-h-[40px] w-full rounded-lg border border-slate-300 bg-white py-1.5 pl-9 pr-3 text-xs text-slate-900 transition-colors duration-200 focus:border-emerald-700 focus:outline-none focus:ring-2 focus:ring-emerald-700/20 dark:border-emerald-800 dark:bg-[#031A12] dark:text-white dark:placeholder:text-emerald-200/40"
                />
              </div>

              <button
                type="button"
                onClick={onGoToLogin}
                title="Keluar dan buka halaman Login"
                className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border border-emerald-300 bg-emerald-50 px-3 py-1.5 text-xs font-semibold text-emerald-900 transition-colors hover:bg-emerald-100 dark:border-emerald-700 dark:bg-emerald-900/50 dark:text-emerald-200 dark:hover:bg-emerald-800/60 whitespace-nowrap"
              >
                <LogIn className="h-3.5 w-3.5" />
                <span>Halaman Login</span>
              </button>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-700 transition-colors duration-200 dark:border-emerald-800 dark:bg-[#031A12]/70 dark:text-emerald-100">
                <tr>
                  <th className="px-5 py-3">Username / Email</th>
                  <th className="px-5 py-3">Role Akses</th>
                  <th className="px-5 py-3 text-right">
                    Aksi (Login / Reset Password / Edit / Hapus)
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 transition-colors duration-200 dark:divide-emerald-800/70">
                {paginatedUsers.length === 0 ? (
                  <tr>
                    <td
                      colSpan={3}
                      className="px-5 py-8 text-center text-xs text-slate-500 dark:text-emerald-200/70"
                    >
                      Tidak ada pengguna yang sesuai dengan pencarian.
                    </td>
                  </tr>
                ) : (
                  paginatedUsers.map((usr) => {
                    const isSelf = usr.username === currentUsername;
                    const isSuper = usr.role === 'Super Admin';
                    const isBusy = busyUser === usr.username;

                    return (
                      <tr
                        key={usr.username}
                        className="transition-colors duration-200 hover:bg-emerald-50/50 dark:hover:bg-emerald-900/30"
                      >
                        <td className="px-5 py-3.5 font-mono text-xs font-semibold text-slate-900 dark:text-white">
                          {usr.username}
                          {isSelf && (
                            <span className="ml-2 font-sans text-[11px] font-medium text-emerald-800 dark:text-emerald-300">
                              (Aktif)
                            </span>
                          )}
                        </td>
                        <td className="px-5 py-3.5">
                          <span
                            className={`inline-flex items-center gap-1.5 text-xs font-semibold ${
                              isSuper
                                ? 'text-emerald-800 dark:text-emerald-300'
                                : 'text-slate-700 dark:text-emerald-100/80'
                            }`}
                          >
                            {isSuper ? (
                              <Shield className="h-3.5 w-3.5" />
                            ) : (
                              <UserCheck className="h-3.5 w-3.5" />
                            )}
                            {usr.role}
                          </span>
                        </td>
                        <td className="px-5 py-3.5 text-right">
                          <div className="inline-flex flex-wrap items-center justify-end gap-1.5">
                            <button
                              type="button"
                              disabled={isSelf || isBusy}
                              onClick={() => onLoginAsUser(usr)}
                              title={
                                isSelf
                                  ? 'Sedang aktif login dengan akun ini'
                                  : `Login langsung sebagai ${usr.username}`
                              }
                              aria-label={`Login sebagai ${usr.username}`}
                              className="inline-flex min-h-[38px] items-center gap-1 rounded-lg border border-emerald-300 bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-900 transition-colors hover:bg-emerald-100 disabled:cursor-not-allowed disabled:opacity-50 dark:border-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-200 dark:hover:bg-emerald-900/60"
                            >
                              <LogIn className="h-3.5 w-3.5" />
                              <span>{isSelf ? 'Aktif' : 'Login'}</span>
                            </button>

                            <button
                              type="button"
                              disabled={!canManageUsers || isBusy}
                              onClick={() => openResetPasswordModal(usr)}
                              title={`Reset password ${usr.username}`}
                              aria-label={`Reset password ${usr.username}`}
                              className="inline-flex min-h-[38px] items-center gap-1 rounded-lg border border-amber-300 bg-amber-50 px-2.5 py-1 text-xs font-semibold text-amber-900 transition-colors hover:bg-amber-100 disabled:opacity-50 dark:border-amber-800 dark:bg-amber-950/60 dark:text-amber-200 dark:hover:bg-amber-900/60"
                            >
                              <KeyRound className="h-3.5 w-3.5" />
                              <span>Reset Password</span>
                            </button>

                            <button
                              type="button"
                              disabled={!canManageUsers || isBusy}
                              onClick={() => openEditModal(usr)}
                              title={`Edit ${usr.username}`}
                              aria-label={`Edit pengguna ${usr.username}`}
                              className="inline-flex min-h-[38px] items-center gap-1 rounded-lg border border-slate-300 bg-white px-2.5 py-1 text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-100 disabled:opacity-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:hover:bg-slate-700"
                            >
                              <Pencil className="h-3.5 w-3.5" />
                              <span>Edit</span>
                            </button>

                            <select
                              aria-label={`Ubah role ${usr.username}`}
                              disabled={!canManageUsers || isSelf || isBusy}
                              value={usr.role}
                              onChange={async (e) => {
                                setBusyUser(usr.username);
                                try {
                                  await onUpdateRole(usr.username, e.target.value as UserRole);
                                } finally {
                                  setBusyUser(null);
                                }
                              }}
                              className="min-h-[38px] rounded-lg border border-slate-300 bg-white px-2.5 py-1 text-xs font-medium text-slate-700 transition-colors disabled:opacity-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                            >
                              <option value="Admin">Admin</option>
                              <option value="Super Admin">Super Admin</option>
                            </select>

                            {!isSelf &&
                              (confirmDelete === usr.username ? (
                                <div className="inline-flex items-center gap-1">
                                  <button
                                    type="button"
                                    disabled={!canManageUsers || isBusy}
                                    onClick={async () => {
                                      setBusyUser(usr.username);
                                      try {
                                        await onDeleteUser(usr.username);
                                        setConfirmDelete(null);
                                      } finally {
                                        setBusyUser(null);
                                      }
                                    }}
                                    className="min-h-[38px] rounded-lg bg-red-600 px-2.5 py-1 text-xs font-semibold text-white hover:bg-red-700 disabled:opacity-50"
                                  >
                                    Hapus
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => setConfirmDelete(null)}
                                    className="min-h-[38px] rounded-lg border border-slate-300 px-2.5 py-1 text-xs font-semibold text-slate-600 dark:border-slate-700 dark:text-slate-300"
                                  >
                                    Batal
                                  </button>
                                </div>
                              ) : (
                                <button
                                  type="button"
                                  disabled={!canManageUsers || isBusy}
                                  onClick={() => setConfirmDelete(usr.username)}
                                  aria-label={`Hapus pengguna ${usr.username}`}
                                  className="inline-flex min-h-[38px] min-w-[38px] items-center justify-center rounded-lg border border-red-200 text-red-700 transition-colors hover:bg-red-50 disabled:opacity-50 dark:border-red-900/60 dark:text-red-400 dark:hover:bg-red-950/50"
                                >
                                  <Trash2 className="h-4 w-4" />
                                </button>
                              ))}
                          </div>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>

        <PaginationBar
          currentPage={page}
          totalItems={filteredUsers.length}
          pageSize={PAGE_SIZE}
          onPageChange={setPage}
        />
      </section>

      {/* Modal Reset Password Pengguna */}
      {resetUser && (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-slate-950/75 p-0 backdrop-blur-sm transition-opacity duration-200 sm:items-center sm:p-4">
          <div className="w-full max-w-md rounded-t-2xl border border-slate-200 bg-white p-6 shadow-2xl transition-colors duration-200 sm:rounded-2xl dark:border-slate-700/90 dark:bg-slate-900 dark:text-slate-100">
            <div className="flex items-center justify-between gap-4 border-b border-slate-200 pb-4 dark:border-slate-800">
              <div>
                <h3 className="text-base font-bold text-slate-900 dark:text-white">
                  Reset Password Pengguna
                </h3>
                <p className="font-mono text-xs text-slate-500 dark:text-slate-300">
                  Akun: {resetUser.username} ({resetUser.role})
                </p>
              </div>
              <button
                type="button"
                onClick={() => setResetUser(null)}
                aria-label="Tutup modal reset password"
                className="inline-flex h-10 w-10 items-center justify-center rounded-lg text-slate-500 transition-colors hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-200"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleResetSubmit} className="mt-5 space-y-4">
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() =>
                    setResetPassValue(
                      resetUser.role === 'Super Admin' ? 'super123' : 'admin123'
                    )
                  }
                  className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg border border-slate-300 bg-slate-50 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  <span>
                    Default ({resetUser.role === 'Super Admin' ? 'super123' : 'admin123'})
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => setResetPassValue(generateTempPassword())}
                  className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg border border-emerald-300 bg-emerald-50 px-3 py-1.5 text-xs font-semibold text-emerald-900 hover:bg-emerald-100 dark:border-emerald-700 dark:bg-emerald-900/50 dark:text-emerald-200 dark:hover:bg-emerald-800/60"
                >
                  <Sparkles className="h-3.5 w-3.5" />
                  <span>Generate Password Acak</span>
                </button>
              </div>

              <div>
                <label
                  htmlFor="reset-usr-password"
                  className="block text-xs font-semibold text-slate-700 dark:text-emerald-100"
                >
                  Password Baru
                </label>
                <div className="relative mt-1.5">
                  <input
                    id="reset-usr-password"
                    type={showResetPass ? 'text' : 'password'}
                    required
                    value={resetPassValue}
                    onChange={(e) => setResetPassValue(e.target.value)}
                    placeholder="Masukkan password baru"
                    className="min-h-[44px] w-full rounded-lg border border-slate-300 bg-white py-2 pl-3.5 pr-20 font-mono text-sm text-slate-900 transition-colors duration-200 focus:border-emerald-700 focus:outline-none focus:ring-2 focus:ring-emerald-700/20 dark:border-emerald-800 dark:bg-[#031A12] dark:text-white"
                  />
                  <div className="absolute right-1 top-1/2 flex -translate-y-1/2 items-center">
                    <button
                      type="button"
                      onClick={handleCopyResetPassword}
                      aria-label="Salin password baru"
                      title="Salin password baru"
                      className="flex h-9 w-9 items-center justify-center rounded-md text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200"
                    >
                      {resetCopied ? (
                        <Check className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
                      ) : (
                        <Copy className="h-4 w-4" />
                      )}
                    </button>
                    <button
                      type="button"
                      onClick={() => setShowResetPass((p) => !p)}
                      aria-label={showResetPass ? 'Sembunyikan password' : 'Tampilkan password'}
                      className="flex h-9 w-9 items-center justify-center rounded-md text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200"
                    >
                      {showResetPass ? (
                        <EyeOff className="h-4 w-4" />
                      ) : (
                        <Eye className="h-4 w-4" />
                      )}
                    </button>
                  </div>
                </div>
              </div>

              {resetError && (
                <div className="rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-800 dark:border-red-900/60 dark:bg-red-950/60 dark:text-red-200">
                  {resetError}
                </div>
              )}

              <div className="flex gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={() => setResetUser(null)}
                  className="min-h-[44px] flex-1 rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-700 transition-colors hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:hover:bg-slate-700"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={resetSubmitting}
                  className="min-h-[44px] flex-1 rounded-lg bg-amber-600 px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-amber-700 disabled:opacity-60"
                >
                  {resetSubmitting ? 'Mereset...' : 'Simpan Password Baru'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal Edit Pengguna (Update Username / Password / Role) */}
      {editingUser && (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-slate-950/75 p-0 backdrop-blur-sm transition-opacity duration-200 sm:items-center sm:p-4">
          <div className="w-full max-w-md rounded-t-2xl border border-slate-200 bg-white p-6 shadow-2xl transition-colors duration-200 sm:rounded-2xl dark:border-slate-700/90 dark:bg-slate-900 dark:text-slate-100">
            <div className="flex items-center justify-between gap-4 border-b border-slate-200 pb-4 dark:border-slate-800">
              <div>
                <h3 className="text-base font-bold text-slate-900 dark:text-white">
                  Edit Data Pengguna
                </h3>
                <p className="font-mono text-xs text-slate-500 dark:text-slate-300">
                  Akun: {editingUser.username}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setEditingUser(null)}
                aria-label="Tutup modal edit pengguna"
                className="inline-flex h-10 w-10 items-center justify-center rounded-lg text-slate-500 transition-colors hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-200"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleEditSubmit} className="mt-5 space-y-4">
              <div>
                <label
                  htmlFor="edit-usr-name"
                  className="block text-xs font-semibold text-slate-700 dark:text-slate-200"
                >
                  Username
                </label>
                  <input
                    id="edit-usr-name"
                    type="text"
                    required
                    value={editUsername}
                    onChange={(e) => setEditUsername(e.target.value)}
                    className="mt-1.5 min-h-[44px] w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 transition-colors duration-200 focus:border-emerald-700 focus:outline-none focus:ring-2 focus:ring-emerald-700/20 dark:border-emerald-800 dark:bg-[#031A12] dark:text-white"
                  />
                </div>

                <div>
                  <label
                    htmlFor="edit-usr-password"
                    className="block text-xs font-semibold text-slate-700 dark:text-emerald-100"
                  >
                    Password Baru (Kosongkan jika tidak diubah)
                  </label>
                  <div className="relative mt-1.5">
                    <input
                      id="edit-usr-password"
                      type={showEditPass ? 'text' : 'password'}
                      value={editPassword}
                      onChange={(e) => setEditPassword(e.target.value)}
                      placeholder="Isi hanya jika ingin ganti password"
                      className="min-h-[44px] w-full rounded-lg border border-slate-300 bg-white py-2 pl-3.5 pr-11 text-sm text-slate-900 transition-colors duration-200 focus:border-emerald-700 focus:outline-none focus:ring-2 focus:ring-emerald-700/20 dark:border-emerald-800 dark:bg-[#031A12] dark:text-white dark:placeholder:text-emerald-200/40"
                    />
                    <button
                      type="button"
                      onClick={() => setShowEditPass((p) => !p)}
                      aria-label={showEditPass ? 'Sembunyikan password' : 'Tampilkan password'}
                      className="absolute right-1 top-1/2 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-md text-slate-500 hover:text-slate-800 dark:text-emerald-200/70 dark:hover:text-white"
                    >
                      {showEditPass ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                    </button>
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="edit-usr-role"
                    className="block text-xs font-semibold text-slate-700 dark:text-emerald-100"
                  >
                    Role Pengguna
                  </label>
                  <select
                    id="edit-usr-role"
                    disabled={editingUser.username === currentUsername}
                    value={editRole}
                    onChange={(e) => setEditRole(e.target.value as UserRole)}
                    className="mt-1.5 min-h-[44px] w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 transition-colors duration-200 focus:border-emerald-700 focus:outline-none focus:ring-2 focus:ring-emerald-700/20 disabled:opacity-60 dark:border-emerald-800 dark:bg-[#031A12] dark:text-white"
                  >
                    <option value="Admin">Admin (Kelola Kode Lisensi Saja)</option>
                    <option value="Super Admin">Super Admin (Akses Penuh + Script)</option>
                  </select>
                </div>

                {editError && (
                  <div className="rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-800 dark:border-red-900/60 dark:bg-red-950/60 dark:text-red-200">
                    {editError}
                  </div>
                )}

                <div className="flex gap-2.5 pt-2">
                  <button
                    type="button"
                    onClick={() => setEditingUser(null)}
                    className="min-h-[44px] flex-1 rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-700 transition-colors hover:bg-slate-50 dark:border-emerald-800 dark:bg-[#092C1F] dark:text-emerald-100 dark:hover:bg-emerald-900/60"
                  >
                    Batal
                  </button>
                  <button
                    type="submit"
                    disabled={editSubmitting}
                    className="min-h-[44px] flex-1 rounded-lg bg-[#064E3B] px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-[#065F46] disabled:opacity-60"
                  >
                    {editSubmitting ? 'Menyimpan...' : 'Simpan Perubahan'}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}
    </div>

    {/* Pengaturan Hak Akses Setiap Role (Super Admin & Admin) */}
    <section className="rounded-xl border border-slate-200 bg-white/95 p-6 backdrop-blur-md transition-colors duration-200 dark:border-emerald-800/80 dark:bg-[#062117]/95">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 pb-4 dark:border-emerald-800">
        <div>
          <div className="flex items-center gap-2">
            <SlidersHorizontal className="h-5 w-5 text-emerald-800 dark:text-emerald-300" />
            <h2 className="text-base font-bold text-slate-900 dark:text-white">
              Pengaturan Hak Akses Setiap Role (Super Admin &amp; Admin)
            </h2>
          </div>
          <p className="mt-1 text-xs text-slate-500 dark:text-emerald-200/70">
            Atur menu tab dan tindakan operasional apa saja yang boleh diakses oleh masing-masing role secara langsung.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            disabled={!canManageUsers || savingPerms}
            onClick={() => void handleResetPermissionsDefault()}
            className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-50 disabled:opacity-50 dark:border-emerald-800 dark:bg-[#092C1F] dark:text-emerald-100 dark:hover:bg-emerald-900/60"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            <span>Reset Default</span>
          </button>

          <button
            type="button"
            disabled={!canManageUsers || savingPerms}
            onClick={() => void handleSavePermissions()}
            className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg bg-[#064E3B] px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#065F46] disabled:opacity-60"
          >
            <Check className="h-4 w-4" />
            <span>{savingPerms ? 'Menyimpan...' : 'Simpan Hak Akses'}</span>
          </button>
        </div>
      </div>

      {permMessage && (
        <div
          className={`mt-4 rounded-lg border px-4 py-2.5 text-xs font-medium ${
            permMessage.type === 'success'
              ? 'border-emerald-200 bg-emerald-50 text-emerald-900 dark:border-emerald-900/60 dark:bg-emerald-950/60 dark:text-emerald-200'
              : 'border-red-200 bg-red-50 text-red-900 dark:border-red-900/60 dark:bg-red-950/60 dark:text-red-200'
          }`}
        >
          {permMessage.text}
        </div>
      )}

      <div className="mt-5 grid gap-6 lg:grid-cols-2">
        {/* Tabel Akses Menu / Tab */}
        <div className="overflow-hidden rounded-xl border border-slate-200 dark:border-slate-800">
          <div className="border-b border-slate-200 bg-slate-50 px-4 py-3 dark:border-slate-800 dark:bg-slate-800/70">
            <h3 className="text-xs font-bold text-slate-900 dark:text-white">
              Akses Menu &amp; Halaman Dashboard
            </h3>
          </div>
          <table className="w-full text-left text-xs">
            <thead className="border-b border-slate-200 bg-slate-50/60 text-slate-600 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300">
              <tr>
                <th className="px-4 py-2.5">Menu</th>
                <th className="px-3 py-2.5 text-center">Super Admin</th>
                <th className="px-3 py-2.5 text-center">Admin</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
              {TAB_PERMISSION_ITEMS.map((item) => {
                const lockedSuper =
                  item.key === 'users' || item.key === 'database' || item.key === 'appearance';
                return (
                  <tr key={item.key} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40">
                    <td className="px-4 py-2.5">
                      <p className="font-semibold text-slate-900 dark:text-white">{item.label}</p>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400">{item.desc}</p>
                    </td>
                    <td className="px-3 py-2.5 text-center">
                      <input
                        type="checkbox"
                        checked={permDraft['Super Admin'].tabs[item.key]}
                        disabled={!canManageUsers || lockedSuper}
                        onChange={() => handleToggleTabPerm('Super Admin', item.key)}
                        aria-label={`Super Admin akses ${item.label}`}
                        title={
                          lockedSuper
                            ? 'Dikunci aktif untuk Super Admin agar manajemen akses tetap tersedia'
                            : undefined
                        }
                        className="h-4 w-4 cursor-pointer rounded border-slate-300 text-emerald-800 focus:ring-emerald-700 disabled:cursor-not-allowed disabled:opacity-60 dark:border-emerald-700 dark:bg-[#031A12]"
                      />
                    </td>
                    <td className="px-3 py-2.5 text-center">
                      <input
                        type="checkbox"
                        disabled={!canManageUsers}
                        checked={permDraft.Admin.tabs[item.key]}
                        onChange={() => handleToggleTabPerm('Admin', item.key)}
                        aria-label={`Admin akses ${item.label}`}
                        className="h-4 w-4 cursor-pointer rounded border-slate-300 text-emerald-700 focus:ring-emerald-600 disabled:cursor-not-allowed disabled:opacity-60 dark:border-emerald-700 dark:bg-[#031A12]"
                      />
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        {/* Tabel Akses Tindakan Operasional */}
        <div className="overflow-hidden rounded-xl border border-slate-200 dark:border-emerald-800">
          <div className="border-b border-slate-200 bg-slate-50 px-4 py-3 dark:border-emerald-800 dark:bg-[#031A12]/70">
            <h3 className="text-xs font-bold text-slate-900 dark:text-white">
              Akses Operasi CRUD, Pengaturan, Cetak PDF &amp; Log
            </h3>
          </div>
          <table className="w-full text-left text-xs">
            <thead className="border-b border-slate-200 bg-slate-50/60 text-slate-600 dark:border-emerald-800 dark:bg-[#062117] dark:text-emerald-200">
              <tr>
                <th className="px-4 py-2.5">Tindakan / Fitur</th>
                <th className="px-3 py-2.5 text-center">Super Admin</th>
                <th className="px-3 py-2.5 text-center">Admin</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 dark:divide-emerald-800/70">
              {ACTION_PERMISSION_ITEMS.map((item) => {
                const lockedSuperAction = SUPER_LOCKED_ACTIONS.has(item.key);
                return (
                <tr key={item.key} className="hover:bg-emerald-50/50 dark:hover:bg-emerald-900/30">
                  <td className="px-4 py-2.5 font-semibold text-slate-900 dark:text-white">
                    {item.label}
                  </td>
                  <td className="px-3 py-2.5 text-center">
                    <input
                      type="checkbox"
                      checked={permDraft['Super Admin'].actions[item.key]}
                      disabled={!canManageUsers || lockedSuperAction}
                      onChange={() => handleToggleActionPerm('Super Admin', item.key)}
                      aria-label={`Super Admin izin ${item.label}`}
                      title={
                        lockedSuperAction
                          ? 'Dikunci aktif untuk Super Admin agar kontrol pengaturan sistem selalu tersedia'
                          : undefined
                      }
                      className="h-4 w-4 cursor-pointer rounded border-slate-300 text-emerald-800 focus:ring-emerald-700 disabled:cursor-not-allowed disabled:opacity-60 dark:border-emerald-700 dark:bg-[#031A12]"
                    />
                  </td>
                  <td className="px-3 py-2.5 text-center">
                    <input
                      type="checkbox"
                      disabled={!canManageUsers}
                      checked={permDraft.Admin.actions[item.key]}
                      onChange={() => handleToggleActionPerm('Admin', item.key)}
                      aria-label={`Admin izin ${item.label}`}
                      className="h-4 w-4 cursor-pointer rounded border-slate-300 text-emerald-700 focus:ring-emerald-600 disabled:cursor-not-allowed disabled:opacity-60 dark:border-slate-600 dark:bg-slate-800"
                    />
                  </td>
                </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </section>
    </div>
  );
};
