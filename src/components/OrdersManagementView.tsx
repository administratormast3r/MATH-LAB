import React, { useMemo, useState } from 'react';
import {
  AlertCircle,
  Check,
  CheckCircle2,
  Clock,
  Copy,
  KeyRound,
  Loader2,
  RefreshCw,
  Search,
  ShoppingBag,
  Trash2,
  Wallet,
  XCircle,
} from 'lucide-react';
import {
  formatOrderDurationLabel,
  type OrderStatus,
  type PurchaseOrder,
} from '../types/license';

interface OrdersManagementViewProps {
  orders: PurchaseOrder[];
  loading: boolean;
  canConfirmOrder: boolean;
  onRefresh: () => Promise<void>;
  onConfirmOrder: (order: PurchaseOrder, catatanAdmin: string) => Promise<void>;
  onRejectOrder: (order: PurchaseOrder, catatanAdmin: string) => Promise<void>;
  onDeleteOrder: (orderId: string) => Promise<void>;
}

function formatRupiah(amount: number): string {
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    maximumFractionDigits: 0,
  }).format(amount);
}

export const OrdersManagementView: React.FC<OrdersManagementViewProps> = ({
  orders,
  loading,
  canConfirmOrder,
  onRefresh,
  onConfirmOrder,
  onRejectOrder,
  onDeleteOrder,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | OrderStatus>('all');
  const [busyOrderId, setBusyOrderId] = useState<string | null>(null);
  const [actionOrder, setActionOrder] = useState<{
    order: PurchaseOrder;
    type: 'confirm' | 'reject';
  } | null>(null);
  const [adminNote, setAdminNote] = useState('');
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  const counts = useMemo(() => {
    return {
      all: orders.length,
      waitingConfirm: orders.filter((o) => o.status === 'Menunggu Konfirmasi Admin').length,
      waitingPay: orders.filter((o) => o.status === 'Menunggu Pembayaran').length,
      confirmed: orders.filter((o) => o.status === 'Dikonfirmasi').length,
      rejected: orders.filter((o) => o.status === 'Ditolak').length,
    };
  }, [orders]);

  const filteredOrders = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return orders.filter((ord) => {
      if (statusFilter !== 'all' && ord.status !== statusFilter) return false;
      if (!q) return true;
      return (
        ord.order_id.toLowerCase().includes(q) ||
        ord.nama_pembeli.toLowerCase().includes(q) ||
        ord.email_pembeli.toLowerCase().includes(q) ||
        ord.no_whatsapp.toLowerCase().includes(q) ||
        ord.referensi_pembayaran.toLowerCase().includes(q) ||
        ord.license_key.toLowerCase().includes(q)
      );
    });
  }, [orders, searchQuery, statusFilter]);

  const handleCopyKey = async (key: string) => {
    await navigator.clipboard.writeText(key);
    setCopiedKey(key);
    setTimeout(() => setCopiedKey(null), 1600);
  };

  const handleExecuteAction = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!actionOrder) return;
    setBusyOrderId(actionOrder.order.order_id);
    try {
      if (actionOrder.type === 'confirm') {
        await onConfirmOrder(actionOrder.order, adminNote.trim());
      } else {
        await onRejectOrder(actionOrder.order, adminNote.trim());
      }
      setActionOrder(null);
      setAdminNote('');
    } finally {
      setBusyOrderId(null);
    }
  };

  const renderStatus = (status: OrderStatus) => {
    if (status === 'Dikonfirmasi') {
      return (
        <span className="inline-flex items-center gap-1.5 text-xs font-bold text-emerald-700 dark:text-emerald-300">
          <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
          <span>Dikonfirmasi</span>
        </span>
      );
    }
    if (status === 'Menunggu Konfirmasi Admin') {
      return (
        <span className="inline-flex items-center gap-1.5 text-xs font-bold text-amber-700 dark:text-amber-300">
          <Clock className="h-3.5 w-3.5 shrink-0" />
          <span>Menunggu Konfirmasi Admin</span>
        </span>
      );
    }
    if (status === 'Ditolak') {
      return (
        <span className="inline-flex items-center gap-1.5 text-xs font-bold text-rose-700 dark:text-rose-300">
          <AlertCircle className="h-3.5 w-3.5 shrink-0" />
          <span>Ditolak</span>
        </span>
      );
    }
    return (
      <span className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-600 dark:text-slate-300">
        <Wallet className="h-3.5 w-3.5 shrink-0" />
        <span>Menunggu Pembayaran</span>
      </span>
    );
  };

  return (
    <section className="space-y-4">
      <div className="rounded-xl border border-slate-200 bg-white/95 p-5 backdrop-blur-md dark:border-emerald-900/60 dark:bg-[#062117]/95">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 pb-4 dark:border-emerald-900/60">
          <div className="flex items-start gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-900 text-white dark:bg-emerald-700">
              <ShoppingBag className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-slate-900 dark:text-white">
                Konfirmasi Pembelian &amp; Pembayaran Pengguna
              </h2>
              <p className="text-xs text-slate-500 dark:text-emerald-200/75">
                Verifikasi pembayaran masuk dari pengguna dan terbitkan kode lisensi aktif secara otomatis ke database.
              </p>
            </div>
          </div>

          <button
            type="button"
            disabled={loading}
            onClick={() => void onRefresh()}
            className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-60 dark:border-emerald-800 dark:bg-emerald-950 dark:text-emerald-100"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
            <span>Refresh Pesanan</span>
          </button>
        </div>

        <div className="mt-4 flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Cari Order ID, nama pembeli, email, WhatsApp, referensi bayar, atau kode lisensi..."
              className="min-h-[44px] w-full rounded-lg border border-slate-300 bg-white py-2 pl-10 pr-4 text-sm text-slate-900 placeholder:text-slate-400 focus:border-emerald-700 focus:outline-none focus:ring-2 focus:ring-emerald-700/20 dark:border-emerald-800 dark:bg-emerald-950 dark:text-white"
            />
          </div>

          <div className="flex flex-wrap items-center gap-1 rounded-lg bg-slate-100 p-1 dark:bg-emerald-950/90">
            {(
              [
                { id: 'all', label: `Semua (${counts.all})` },
                {
                  id: 'Menunggu Konfirmasi Admin',
                  label: `Perlu Konfirmasi (${counts.waitingConfirm})`,
                },
                { id: 'Menunggu Pembayaran', label: `Belum Bayar (${counts.waitingPay})` },
                { id: 'Dikonfirmasi', label: `Dikonfirmasi (${counts.confirmed})` },
                { id: 'Ditolak', label: `Ditolak (${counts.rejected})` },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setStatusFilter(tab.id)}
                className={`min-h-[36px] rounded-md px-3 py-1 text-xs font-semibold transition-colors whitespace-nowrap ${
                  statusFilter === tab.id
                    ? 'bg-emerald-900 text-white shadow-xs dark:bg-emerald-700'
                    : 'text-slate-600 hover:text-slate-900 dark:text-emerald-200/80 dark:hover:text-white'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {filteredOrders.length === 0 ? (
        <div className="rounded-xl border border-slate-200 bg-white/95 p-10 text-center text-sm text-slate-600 backdrop-blur-md dark:border-emerald-900/60 dark:bg-[#062117]/95 dark:text-emerald-200/80">
          Belum ada pesanan pembelian yang sesuai dengan filter.
        </div>
      ) : (
        <div className="space-y-3">
          {filteredOrders.map((ord) => {
            const isBusy = busyOrderId === ord.order_id;
            const needsAdminAction =
              ord.status === 'Menunggu Konfirmasi Admin' || ord.status === 'Menunggu Pembayaran';

            return (
              <article
                key={ord.order_id}
                className="rounded-xl border border-slate-200 bg-white/95 p-5 backdrop-blur-md transition-colors dark:border-emerald-900/60 dark:bg-[#062117]/95"
              >
                <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-200 pb-4 dark:border-emerald-900/50">
                  <div>
                    <div className="flex flex-wrap items-center gap-2 text-xs">
                      <span className="font-mono font-bold text-slate-900 dark:text-white">
                        {ord.order_id}
                      </span>
                      <span aria-hidden="true">·</span>
                      {renderStatus(ord.status)}
                      <span aria-hidden="true">·</span>
                      <span className="font-mono text-slate-500 tabular-nums dark:text-emerald-200/70">
                        Dibuat {ord.waktu_dibuat}
                      </span>
                    </div>
                    <h3 className="mt-1.5 text-base font-bold text-slate-900 dark:text-white">
                      {ord.nama_pembeli}
                      {ord.instansi ? ` (${ord.instansi})` : ''}
                    </h3>
                    <p className="mt-0.5 text-xs text-slate-600 dark:text-emerald-100/80">
                      {ord.email_pembeli} · WA: <span className="font-mono">{ord.no_whatsapp}</span>
                    </p>
                  </div>

                  <div className="text-right">
                    <p className="text-xs font-semibold text-slate-500 dark:text-emerald-200/70">
                      {ord.paket_nama} ({formatOrderDurationLabel(ord.durasi_hari)})
                    </p>
                    <p className="mt-0.5 font-mono text-lg font-bold tabular-nums text-emerald-900 dark:text-emerald-300">
                      {formatRupiah(ord.total_harga)}
                    </p>
                    <p className="text-[11px] font-medium text-slate-500 dark:text-emerald-200/70">
                      {ord.metode_pembayaran}
                    </p>
                  </div>
                </div>

                <div className="mt-4 grid gap-4 text-xs sm:grid-cols-3">
                  <div>
                    <p className="font-semibold text-slate-500 dark:text-emerald-200/70">
                      Modul LAB ({ord.allowed_labs.length})
                    </p>
                    <p className="mt-1 font-mono text-[11px] leading-relaxed text-slate-800 dark:text-emerald-100">
                      {ord.allowed_labs.join(', ') || 'Semua'}
                    </p>
                  </div>

                  <div>
                    <p className="font-semibold text-slate-500 dark:text-emerald-200/70">
                      Detail Pembayaran Pengguna
                    </p>
                    {ord.nama_pengirim || ord.referensi_pembayaran ? (
                      <div className="mt-1 space-y-0.5 text-slate-800 dark:text-emerald-100">
                        <p>
                          Pengirim: <strong>{ord.nama_pengirim || '-'}</strong>
                        </p>
                        <p className="font-mono">
                          Ref: <strong>{ord.referensi_pembayaran || '-'}</strong>
                        </p>
                        {ord.waktu_bayar && (
                          <p className="font-mono text-[11px] text-slate-500 tabular-nums dark:text-emerald-200/70">
                            Dikirim: {ord.waktu_bayar}
                          </p>
                        )}
                      </div>
                    ) : (
                      <p className="mt-1 text-slate-400 dark:text-emerald-300/50">
                        Belum mengirim bukti pembayaran
                      </p>
                    )}
                  </div>

                  <div>
                    <p className="font-semibold text-slate-500 dark:text-emerald-200/70">
                      Status Lisensi &amp; Verifikasi Admin
                    </p>
                    {ord.license_key ? (
                      <div className="mt-1 flex items-center gap-2">
                        <KeyRound className="h-3.5 w-3.5 text-emerald-700 dark:text-emerald-300" />
                        <code className="font-mono font-bold text-emerald-900 dark:text-emerald-200">
                          {ord.license_key}
                        </code>
                        <button
                          type="button"
                          onClick={() => void handleCopyKey(ord.license_key)}
                          className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-800 hover:underline dark:text-emerald-300"
                        >
                          {copiedKey === ord.license_key ? (
                            <Check className="h-3 w-3" />
                          ) : (
                            <Copy className="h-3 w-3" />
                          )}
                          <span>{copiedKey === ord.license_key ? 'Disalin' : 'Salin'}</span>
                        </button>
                      </div>
                    ) : (
                      <p className="mt-1 text-slate-600 dark:text-emerald-100/75">
                        {ord.dikonfirmasi_oleh
                          ? `${ord.dikonfirmasi_oleh} · ${ord.waktu_konfirmasi}`
                          : 'Menunggu tindakan Admin'}
                      </p>
                    )}
                    {ord.catatan_admin && (
                      <p className="mt-1 text-[11px] text-slate-600 dark:text-emerald-200/80">
                        Catatan: {ord.catatan_admin}
                      </p>
                    )}
                  </div>
                </div>

                {ord.catatan_pembeli && (
                  <p className="mt-3 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-700 dark:border-emerald-900/50 dark:bg-emerald-950/60 dark:text-emerald-100">
                    <strong>Catatan Pembeli:</strong> {ord.catatan_pembeli}
                  </p>
                )}

                <div className="mt-4 flex flex-wrap items-center justify-end gap-2 border-t border-slate-100 pt-3 dark:border-emerald-900/40">
                  {canConfirmOrder && needsAdminAction && (
                    <>
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => {
                          setActionOrder({ order: ord, type: 'confirm' });
                          setAdminNote('Pembayaran terverifikasi, lisensi diaktifkan.');
                        }}
                        className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg bg-emerald-900 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-800 disabled:opacity-50 dark:bg-emerald-700 dark:hover:bg-emerald-600"
                      >
                        <CheckCircle2 className="h-4 w-4" />
                        <span>Konfirmasi &amp; Terbitkan Lisensi</span>
                      </button>

                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => {
                          setActionOrder({ order: ord, type: 'reject' });
                          setAdminNote('');
                        }}
                        className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border border-rose-300 bg-rose-50 px-3.5 py-2 text-xs font-semibold text-rose-800 hover:bg-rose-100 disabled:opacity-50 dark:border-rose-900/60 dark:bg-rose-950/60 dark:text-rose-200"
                      >
                        <XCircle className="h-4 w-4" />
                        <span>Tolak</span>
                      </button>
                    </>
                  )}

                  {confirmDeleteId !== ord.order_id ? (
                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => setConfirmDeleteId(ord.order_id)}
                      aria-label={`Hapus pesanan ${ord.order_id}`}
                      className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100 dark:border-emerald-900 dark:text-emerald-200 dark:hover:bg-emerald-950"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      <span>Hapus</span>
                    </button>
                  ) : (
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={async () => {
                          setBusyOrderId(ord.order_id);
                          try {
                            await onDeleteOrder(ord.order_id);
                            setConfirmDeleteId(null);
                          } finally {
                            setBusyOrderId(null);
                          }
                        }}
                        className="min-h-[40px] rounded-lg bg-red-600 px-3 py-2 text-xs font-semibold text-white hover:bg-red-700"
                      >
                        Konfirmasi Hapus
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(null)}
                        className="min-h-[40px] rounded-lg border border-slate-300 px-3 py-2 text-xs font-semibold text-slate-600 dark:border-emerald-800 dark:text-emerald-200"
                      >
                        Batal
                      </button>
                    </div>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}

      {actionOrder && (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-slate-950/75 p-0 backdrop-blur-sm sm:items-center sm:p-4">
          <div className="w-full max-w-md rounded-t-2xl border border-slate-200 bg-white p-6 shadow-2xl sm:rounded-2xl dark:border-emerald-800 dark:bg-[#062117] dark:text-white">
            <h3 className="text-base font-bold text-slate-900 dark:text-white">
              {actionOrder.type === 'confirm'
                ? 'Konfirmasi Pembayaran & Terbitkan Lisensi'
                : 'Tolak Pesanan Pembelian'}
            </h3>
            <p className="mt-1 text-xs text-slate-600 dark:text-emerald-200/80">
              Pesanan <strong className="font-mono">{actionOrder.order.order_id}</strong> atas nama{' '}
              <strong>{actionOrder.order.nama_pembeli}</strong> ({formatRupiah(actionOrder.order.total_harga)}).
            </p>

            <form onSubmit={handleExecuteAction} className="mt-4 space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-emerald-100">
                  {actionOrder.type === 'confirm'
                    ? 'Catatan Konfirmasi Admin (Opsional)'
                    : 'Alasan Penolakan (Wajib Diisi)'}
                </label>
                <textarea
                  rows={3}
                  required={actionOrder.type === 'reject'}
                  value={adminNote}
                  onChange={(e) => setAdminNote(e.target.value)}
                  placeholder={
                    actionOrder.type === 'confirm'
                      ? 'Pembayaran valid, lisensi otomatis diterbitkan...'
                      : 'Jelaskan alasan penolakan (mis. nominal transfer tidak sesuai)...'
                  }
                  className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white p-3 text-sm text-slate-900 focus:border-emerald-700 focus:outline-none dark:border-emerald-800 dark:bg-emerald-950 dark:text-white"
                />
              </div>

              <div className="flex gap-3">
                <button
                  type="button"
                  onClick={() => setActionOrder(null)}
                  className="min-h-[44px] flex-1 rounded-lg border border-slate-300 text-sm font-semibold text-slate-700 hover:bg-slate-50 dark:border-emerald-800 dark:text-emerald-100 dark:hover:bg-emerald-900/50"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={busyOrderId !== null}
                  className={`inline-flex min-h-[44px] flex-1 items-center justify-center gap-2 rounded-lg text-sm font-semibold text-white disabled:opacity-60 ${
                    actionOrder.type === 'confirm'
                      ? 'bg-emerald-900 hover:bg-emerald-800 dark:bg-emerald-700'
                      : 'bg-rose-700 hover:bg-rose-800'
                  }`}
                >
                  {busyOrderId !== null && <Loader2 className="h-4 w-4 animate-spin" />}
                  <span>
                    {actionOrder.type === 'confirm'
                      ? 'Konfirmasi & Aktifkan'
                      : 'Tolak Pesanan'}
                  </span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </section>
  );
};
