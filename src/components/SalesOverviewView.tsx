import React, { useMemo, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { SafeResponsiveChart } from './SafeResponsiveChart';
import {
  AlertCircle,
  ArrowRight,
  Banknote,
  BarChart3,
  CheckCircle2,
  Clock,
  CreditCard,
  FileDown,
  KeyRound,
  Layers,
  Package,
  PieChart as PieChartIcon,
  Plus,
  ShoppingBag,
  Tag,
  TrendingUp,
  Wallet,
  XCircle,
} from 'lucide-react';
import {
  PURCHASE_PACKAGES,
  formatOrderDurationLabel,
  type ActivityLog,
  type LicenseItem,
  type OrderStatus,
  type PurchaseOrder,
} from '../types/license';
import {
  getLicenseDaysRemaining,
  getLicenseMaxSlots,
  getLicenseUsedSlotsCount,
} from '../services/licenseApi';
import { ActivationTrendChart } from './ActivationTrendChart';
import { getAccentPalette, type SiteConfig } from '../services/siteConfig';

interface SalesOverviewViewProps {
  orders: PurchaseOrder[];
  licenses: LicenseItem[];
  logs: ActivityLog[];
  theme: 'light' | 'dark';
  loading: boolean;
  canViewOrders: boolean;
  canViewLicenses: boolean;
  canAddLicense: boolean;
  canExportPdf: boolean;
  onOpenOrders: () => void;
  onOpenLicenses: () => void;
  onAddLicense: () => void;
  onOpenBulk: () => void;
  onExportPdf: () => void;
  siteConfig?: SiteConfig;
}

const MONTH_NAMES = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];

function formatRupiah(amount: number): string {
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    maximumFractionDigits: 0,
  }).format(amount);
}

function formatCompactRupiah(amount: number): string {
  if (amount >= 1_000_000) {
    const val = amount / 1_000_000;
    return `Rp ${val % 1 === 0 ? val.toFixed(0) : val.toFixed(1)} jt`;
  }
  if (amount >= 1_000) {
    return `Rp ${Math.round(amount / 1_000)} rb`;
  }
  return `Rp ${amount}`;
}

function extractYearMonth(raw: string): string | null {
  const match = String(raw || '').match(/(\d{4})-(\d{2})/);
  return match ? `${match[1]}-${match[2]}` : null;
}

interface SalesChartPoint {
  monthKey: string;
  label: string;
  revenue: number;
  pendingRevenue: number;
  orderCount: number;
  confirmedCount: number;
  pendingCount: number;
  rejectedCount: number;
}

interface StatusSlice {
  name: string;
  value: number;
  color: string;
}

export const SalesOverviewView: React.FC<SalesOverviewViewProps> = ({
  orders,
  licenses,
  logs,
  theme,
  loading,
  canViewOrders,
  canViewLicenses,
  canAddLicense,
  canExportPdf,
  onOpenOrders,
  onOpenLicenses,
  onAddLicense,
  onOpenBulk,
  onExportPdf,
  siteConfig,
}) => {
  const [chartMetric, setChartMetric] = useState<'revenue' | 'orders'>('revenue');
  const [rangeMonths, setRangeMonths] = useState<6 | 12>(6);
  const isDark = theme === 'dark';

  const showChart = siteConfig ? siteConfig.dashboardShowChart : true;
  const showPackageStats = siteConfig ? siteConfig.dashboardShowPackageStats : true;
  const showQuickActions = siteConfig ? siteConfig.dashboardShowQuickActions : true;
  const showRecentOrders = siteConfig ? siteConfig.dashboardShowRecentOrders : true;
  const showActivationTrend = siteConfig ? siteConfig.dashboardShowActivationTrend : true;
  const accent = siteConfig ? getAccentPalette(siteConfig.accentTheme) : null;
  const activePackages =
    siteConfig && siteConfig.packages.length > 0 ? siteConfig.packages : PURCHASE_PACKAGES;
  const reminderDays = Math.max(1, Number(siteConfig?.expiryReminder?.daysBefore || 14) || 14);

  const summary = useMemo(() => {
    const confirmedOrders = orders.filter((o) => o.status === 'Dikonfirmasi');
    const validPaymentOrders = orders.filter((o) => o.status === 'Pembayaran Valid');
    const waitingConfirmOnlyOrders = orders.filter(
      (o) => o.status === 'Menunggu Konfirmasi Admin'
    );
    const waitingConfirmOrders = [...waitingConfirmOnlyOrders, ...validPaymentOrders];
    const waitingPayOrders = orders.filter((o) => o.status === 'Menunggu Pembayaran');
    const rejectedOrders = orders.filter((o) => o.status === 'Ditolak');

    const totalRevenue = confirmedOrders.reduce((acc, o) => acc + (Number(o.total_harga) || 0), 0);
    const pendingRevenue = waitingConfirmOrders.reduce(
      (acc, o) => acc + (Number(o.total_harga) || 0),
      0
    );
    const totalDiscounts = confirmedOrders.reduce(
      (acc, o) => acc + (Number(o.discount_amount) || 0),
      0
    );
    const averageOrderValue =
      confirmedOrders.length > 0 ? Math.round(totalRevenue / confirmedOrders.length) : 0;

    const activeLicenses = licenses.filter((l) => l.status === 'Aktif').length;
    const expiringSoonCount = licenses.filter((l) => {
      if (l.status !== 'Aktif') return false;
      const days = getLicenseDaysRemaining(l.expired_date);
      return days !== null && days <= reminderDays;
    }).length;
    const totalSlots = licenses.reduce((acc, l) => acc + getLicenseMaxSlots(l), 0);
    const usedSlots = licenses.reduce((acc, l) => acc + getLicenseUsedSlotsCount(l), 0);

    const conversionRate =
      orders.length > 0 ? Math.round((confirmedOrders.length / orders.length) * 100) : 0;
    const rejectionRate =
      orders.length > 0 ? Math.round((rejectedOrders.length / orders.length) * 100) : 0;

    const newOrdersCount = orders.filter((o) => !o.order_type || o.order_type === 'new').length;
    const renewalOrdersCount = orders.filter((o) => o.order_type === 'renewal').length;
    const addSlotOrdersCount = orders.filter((o) => o.order_type === 'add_slot').length;

    return {
      totalRevenue,
      pendingRevenue,
      totalDiscounts,
      averageOrderValue,
      totalOrders: orders.length,
      confirmedCount: confirmedOrders.length,
      validPaymentCount: validPaymentOrders.length,
      waitingConfirmOnlyCount: waitingConfirmOnlyOrders.length,
      waitingConfirmCount: waitingConfirmOrders.length,
      waitingPayCount: waitingPayOrders.length,
      rejectedCount: rejectedOrders.length,
      activeLicenses,
      expiringSoonCount,
      totalLicenses: licenses.length,
      usedSlots,
      totalSlots,
      conversionRate,
      rejectionRate,
      newOrdersCount,
      renewalOrdersCount,
      addSlotOrdersCount,
    };
  }, [orders, licenses, reminderDays]);

  const chartData = useMemo<SalesChartPoint[]>(() => {
    const now = new Date();
    const buckets = new Map<string, SalesChartPoint>();

    for (let i = rangeMonths - 1; i >= 0; i -= 1) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
      const y = d.getFullYear();
      const m = d.getMonth();
      const key = `${y}-${String(m + 1).padStart(2, '0')}`;
      const label = `${MONTH_NAMES[m]} ${String(y).slice(2)}`;
      buckets.set(key, {
        monthKey: key,
        label,
        revenue: 0,
        pendingRevenue: 0,
        orderCount: 0,
        confirmedCount: 0,
        pendingCount: 0,
        rejectedCount: 0,
      });
    }

    orders.forEach((order) => {
      const rawDate = order.waktu_konfirmasi || order.waktu_bayar || order.waktu_dibuat;
      const ym = extractYearMonth(rawDate);
      if (!ym) return;
      const point = buckets.get(ym);
      if (!point) return;
      point.orderCount += 1;
      const amt = Number(order.total_harga) || 0;
      if (order.status === 'Dikonfirmasi') {
        point.confirmedCount += 1;
        point.revenue += amt;
      } else if (order.status === 'Ditolak') {
        point.rejectedCount += 1;
      } else {
        point.pendingCount += 1;
        if (
          order.status === 'Menunggu Konfirmasi Admin' ||
          order.status === 'Pembayaran Valid'
        ) {
          point.pendingRevenue += amt;
        }
      }
    });

    return Array.from(buckets.values());
  }, [orders, rangeMonths]);

  const hasChartData = useMemo(
    () =>
      chartData.some(
        (d) => d.revenue > 0 || d.pendingRevenue > 0 || d.orderCount > 0
      ),
    [chartData]
  );

  const statusDistribution = useMemo<StatusSlice[]>(() => {
    const items: StatusSlice[] = [
      { name: 'Dikonfirmasi', value: summary.confirmedCount, color: isDark ? '#34d399' : '#059669' },
      { name: 'Pembayaran Valid', value: summary.validPaymentCount, color: isDark ? '#2dd4bf' : '#0d9488' },
      { name: 'Perlu Konfirmasi', value: summary.waitingConfirmOnlyCount, color: isDark ? '#fbbf24' : '#d97706' },
      { name: 'Belum Bayar', value: summary.waitingPayCount, color: isDark ? '#64748b' : '#94a3b8' },
      { name: 'Ditolak', value: summary.rejectedCount, color: isDark ? '#fb7185' : '#e11d48' },
    ];
    return items.filter((item) => item.value > 0);
  }, [summary, isDark]);

  const paymentMethodStats = useMemo(() => {
    const map = new Map<string, { method: string; count: number; confirmed: number; revenue: number }>();
    orders.forEach((o) => {
      const key = String(o.metode_pembayaran || 'Lainnya').trim() || 'Lainnya';
      const existing = map.get(key) || { method: key, count: 0, confirmed: 0, revenue: 0 };
      existing.count += 1;
      if (o.status === 'Dikonfirmasi') {
        existing.confirmed += 1;
        existing.revenue += Number(o.total_harga) || 0;
      }
      map.set(key, existing);
    });
    const list = Array.from(map.values()).sort((a, b) => b.revenue - a.revenue || b.count - a.count);
    const maxCount = Math.max(1, ...list.map((i) => i.count));
    return list.slice(0, 6).map((item) => ({
      ...item,
      percent: Math.round((item.count / maxCount) * 100),
    }));
  }, [orders]);

  const topModulesBreakdown = useMemo(() => {
    const map = new Map<string, { key: string; name: string; count: number; confirmed: number; revenue: number }>();
    orders.forEach((o) => {
      const label = String(o.nama_modul || o.paket_nama || o.kode_modul || 'Modul').trim();
      const key = label.toLowerCase();
      const existing = map.get(key) || { key, name: label, count: 0, confirmed: 0, revenue: 0 };
      existing.count += 1;
      if (o.status === 'Dikonfirmasi') {
        existing.confirmed += 1;
        existing.revenue += Number(o.total_harga) || 0;
      }
      map.set(key, existing);
    });
    const list = Array.from(map.values()).sort((a, b) => b.revenue - a.revenue || b.count - a.count);
    const maxCount = Math.max(1, ...list.map((i) => i.count));
    const maxRev = Math.max(1, ...list.map((i) => i.revenue));
    return list.slice(0, 5).map((item) => ({
      ...item,
      percent: summary.totalRevenue > 0 ? Math.round((item.revenue / maxRev) * 100) : Math.round((item.count / maxCount) * 100),
    }));
  }, [orders, summary.totalRevenue]);

  const packageBreakdown = useMemo(() => {
    const rows = activePackages.map((pkg) => {
      const pkgOrders = orders.filter((o) => o.paket_id === pkg.id);
      const confirmed = pkgOrders.filter((o) => o.status === 'Dikonfirmasi');
      const revenue = confirmed.reduce((acc, o) => acc + (Number(o.total_harga) || 0), 0);
      return {
        id: pkg.id,
        nama: pkg.nama,
        totalOrders: pkgOrders.length,
        confirmedOrders: confirmed.length,
        revenue,
      };
    });
    const maxRevenue = Math.max(1, ...rows.map((r) => r.revenue));
    const maxOrders = Math.max(1, ...rows.map((r) => r.totalOrders));
    return rows.map((row) => ({
      ...row,
      percent:
        summary.totalRevenue > 0
          ? Math.round((row.revenue / maxRevenue) * 100)
          : Math.round((row.totalOrders / maxOrders) * 100),
    }));
  }, [orders, summary.totalRevenue, activePackages]);

  const recentOrders = useMemo(() => {
    return [...orders]
      .sort((a, b) => {
        const ta = a.waktu_dibuat || '';
        const tb = b.waktu_dibuat || '';
        return tb.localeCompare(ta);
      })
      .slice(0, 6);
  }, [orders]);

  const renderStatusText = (status: OrderStatus) => {
    if (status === 'Dikonfirmasi') {
      return (
        <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-700 dark:text-emerald-300">
          <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
          <span>Selesai</span>
        </span>
      );
    }
    if (status === 'Pembayaran Valid') {
      return (
        <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-teal-700 dark:text-teal-300">
          <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
          <span>Pembayaran Valid</span>
        </span>
      );
    }
    if (status === 'Menunggu Konfirmasi Admin') {
      return (
        <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-amber-700 dark:text-amber-300">
          <Clock className="h-3.5 w-3.5 shrink-0" />
          <span>Perlu Konfirmasi</span>
        </span>
      );
    }
    if (status === 'Ditolak') {
      return (
        <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-rose-700 dark:text-rose-300">
          <AlertCircle className="h-3.5 w-3.5 shrink-0" />
          <span>Ditolak</span>
        </span>
      );
    }
    return (
      <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 dark:text-slate-300">
        <Wallet className="h-3.5 w-3.5 shrink-0" />
        <span>Belum Bayar</span>
      </span>
    );
  };

  const gridColor = isDark ? '#0b3a29' : '#e2e8f0';
  const axisTextColor = isDark ? '#94d3b8' : '#64748b';
  const confirmedFill = isDark ? '#34d399' : accent?.primary || '#065f46';
  const pendingFill = isDark ? '#fbbf24' : '#d97706';
  const rejectedFill = isDark ? '#fb7185' : '#e11d48';

  return (
    <div className="space-y-6">
      {/* Banner Ringkas Penjualan & Aksi Utama */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h2 className="text-xl font-bold tracking-tight text-slate-900 sm:text-2xl dark:text-white">
            Ringkasan Penjualan
          </h2>
          <p className="mt-1 text-xs text-slate-600 sm:text-sm dark:text-emerald-100/75">
            Pantau pendapatan, status pesanan, distribusi pembayaran, modul terlaris, dan utilisasi lisensi dalam satu layar.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {canViewOrders && summary.waitingConfirmCount > 0 && (
            <button
              type="button"
              onClick={onOpenOrders}
              className="inline-flex min-h-[40px] items-center gap-2 rounded-lg border border-amber-300 bg-amber-50 px-3.5 py-2 text-xs font-semibold text-amber-900 transition-colors hover:bg-amber-100 dark:border-amber-700/80 dark:bg-amber-950/60 dark:text-amber-200 dark:hover:bg-amber-900/50"
            >
              <Clock className="h-4 w-4 shrink-0" />
              <span>{summary.waitingConfirmCount} pesanan menunggu konfirmasi</span>
            </button>
          )}
          {canAddLicense && (
            <button
              type="button"
              onClick={onAddLicense}
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg bg-[#064E3B] px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#065F46]"
            >
              <Plus className="h-4 w-4" />
              <span>Tambah Lisensi</span>
            </button>
          )}
        </div>
      </div>

      {/* 4 Kartu KPI Utama */}
      <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <div className="rounded-xl border border-slate-200/90 bg-white p-5 dark:border-emerald-900/70 dark:bg-[#062117]">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <p className="text-xs font-medium text-slate-500 dark:text-emerald-200/70">
                Total Pendapatan
              </p>
              <p className="mt-2 truncate font-mono text-2xl font-bold tabular-nums text-slate-900 dark:text-white">
                {formatRupiah(summary.totalRevenue)}
              </p>
            </div>
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-emerald-50 text-emerald-800 dark:bg-emerald-900/60 dark:text-emerald-300">
              <Banknote className="h-5 w-5" />
            </div>
          </div>
          <p className="mt-3 text-xs text-slate-500 dark:text-emerald-100/65">
            {summary.pendingRevenue > 0 ? (
              <>
                Tertunda:{' '}
                <span className="font-mono font-semibold tabular-nums text-amber-700 dark:text-amber-300">
                  {formatRupiah(summary.pendingRevenue)}
                </span>
              </>
            ) : (
              'Dari pesanan berstatus dikonfirmasi'
            )}
          </p>
        </div>

        <button
          type="button"
          onClick={canViewOrders ? onOpenOrders : undefined}
          className="rounded-xl border border-slate-200/90 bg-white p-5 text-left transition-colors hover:border-emerald-700/40 dark:border-emerald-900/70 dark:bg-[#062117] dark:hover:border-emerald-600/70"
        >
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <p className="text-xs font-medium text-slate-500 dark:text-emerald-200/70">
                Total Pesanan
              </p>
              <p className="mt-2 font-mono text-2xl font-bold tabular-nums text-slate-900 dark:text-white">
                {summary.totalOrders}
              </p>
            </div>
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-emerald-50 text-emerald-800 dark:bg-emerald-900/60 dark:text-emerald-300">
              <ShoppingBag className="h-5 w-5" />
            </div>
          </div>
          <p className="mt-3 font-mono text-xs tabular-nums text-slate-500 dark:text-emerald-100/65">
            {summary.confirmedCount} selesai · {summary.waitingPayCount} belum bayar · {summary.rejectedCount} ditolak
          </p>
        </button>

        <button
          type="button"
          onClick={canViewOrders ? onOpenOrders : undefined}
          className={`rounded-xl border p-5 text-left transition-colors ${
            summary.waitingConfirmCount > 0
              ? 'border-amber-300/90 bg-amber-50/40 hover:border-amber-400 dark:border-amber-800/70 dark:bg-amber-950/25'
              : 'border-slate-200/90 bg-white hover:border-emerald-700/40 dark:border-emerald-900/70 dark:bg-[#062117] dark:hover:border-emerald-600/70'
          }`}
        >
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <p className="text-xs font-medium text-slate-500 dark:text-emerald-200/70">
                Perlu Konfirmasi
              </p>
              <p
                className={`mt-2 font-mono text-2xl font-bold tabular-nums ${
                  summary.waitingConfirmCount > 0
                    ? 'text-amber-700 dark:text-amber-300'
                    : 'text-slate-900 dark:text-white'
                }`}
              >
                {summary.waitingConfirmCount}
              </p>
            </div>
            <div
              className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-lg ${
                summary.waitingConfirmCount > 0
                  ? 'bg-amber-100 text-amber-800 dark:bg-amber-900/60 dark:text-amber-300'
                  : 'bg-slate-100 text-slate-600 dark:bg-emerald-900/60 dark:text-emerald-300'
              }`}
            >
              <Clock className="h-5 w-5" />
            </div>
          </div>
          <p className="mt-3 font-mono text-xs tabular-nums text-slate-500 dark:text-emerald-100/65">
            Sukses: {summary.conversionRate}% · Ditolak: {summary.rejectionRate}%
          </p>
        </button>

        <button
          type="button"
          onClick={canViewLicenses ? onOpenLicenses : undefined}
          className="rounded-xl border border-slate-200/90 bg-white p-5 text-left transition-colors hover:border-emerald-700/40 dark:border-emerald-900/70 dark:bg-[#062117] dark:hover:border-emerald-600/70"
        >
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <p className="text-xs font-medium text-slate-500 dark:text-emerald-200/70">
                Lisensi Aktif
              </p>
              <p className="mt-2 font-mono text-2xl font-bold tabular-nums text-emerald-800 dark:text-emerald-300">
                {summary.activeLicenses}
                <span className="text-sm font-semibold text-slate-400 dark:text-emerald-200/50">
                  {' '}
                  / {summary.totalLicenses}
                </span>
              </p>
            </div>
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-emerald-50 text-emerald-800 dark:bg-emerald-900/60 dark:text-emerald-300">
              <KeyRound className="h-5 w-5" />
            </div>
          </div>
          <p className="mt-3 font-mono text-xs tabular-nums text-slate-500 dark:text-emerald-100/65">
            {summary.usedSlots} / {summary.totalSlots} slot terisi
            {summary.expiringSoonCount > 0 ? ` · ${summary.expiringSoonCount} segera expired` : ''}
          </p>
        </button>
      </section>

      {/* Strip Metrik Tambahan */}
      <section className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <div className="rounded-xl border border-slate-200/90 bg-white px-4 py-3 dark:border-emerald-900/70 dark:bg-[#062117]">
          <div className="flex items-center gap-1.5 text-[11px] font-medium text-slate-500 dark:text-emerald-200/65">
            <BarChart3 className="h-3.5 w-3.5 text-emerald-700 dark:text-emerald-400" />
            <span>Rata-rata Transaksi (AOV)</span>
          </div>
          <p className="mt-1 font-mono text-base font-bold tabular-nums text-slate-900 dark:text-white">
            {formatRupiah(summary.averageOrderValue)}
          </p>
        </div>
        <div className="rounded-xl border border-slate-200/90 bg-white px-4 py-3 dark:border-emerald-900/70 dark:bg-[#062117]">
          <div className="flex items-center gap-1.5 text-[11px] font-medium text-slate-500 dark:text-emerald-200/65">
            <Tag className="h-3.5 w-3.5 text-emerald-700 dark:text-emerald-400" />
            <span>Total Diskon &amp; Promo</span>
          </div>
          <p className="mt-1 font-mono text-base font-bold tabular-nums text-emerald-800 dark:text-emerald-300">
            {formatRupiah(summary.totalDiscounts)}
          </p>
        </div>
        <div className="rounded-xl border border-slate-200/90 bg-white px-4 py-3 dark:border-emerald-900/70 dark:bg-[#062117]">
          <div className="flex items-center gap-1.5 text-[11px] font-medium text-slate-500 dark:text-emerald-200/65">
            <CheckCircle2 className="h-3.5 w-3.5 text-teal-600 dark:text-teal-400" />
            <span>Pembayaran Valid</span>
          </div>
          <p className="mt-1 font-mono text-base font-bold tabular-nums text-teal-700 dark:text-teal-300">
            {summary.validPaymentCount} <span className="text-xs font-medium text-slate-500">siap terbit</span>
          </p>
        </div>
        <div className="rounded-xl border border-slate-200/90 bg-white px-4 py-3 dark:border-emerald-900/70 dark:bg-[#062117]">
          <div className="flex items-center gap-1.5 text-[11px] font-medium text-slate-500 dark:text-emerald-200/65">
            <XCircle className="h-3.5 w-3.5 text-rose-600 dark:text-rose-400" />
            <span>Pesanan Ditolak</span>
          </div>
          <p className="mt-1 font-mono text-base font-bold tabular-nums text-rose-700 dark:text-rose-300">
            {summary.rejectedCount} <span className="text-xs font-medium text-slate-500">({summary.rejectionRate}%)</span>
          </p>
        </div>
      </section>

      {/* Grafik Penjualan + Ringkasan Paket & Aksi Cepat */}
      {(showChart || showPackageStats || showQuickActions) && (
        <section className="grid grid-cols-1 gap-6 xl:grid-cols-12">
          {/* Kiri (8 kolom): Grafik Pendapatan / Status Pesanan Bulanan */}
          {showChart && (
            <div
              className={`rounded-xl border border-slate-200/90 bg-white p-5 dark:border-emerald-900/70 dark:bg-[#062117] ${
                showPackageStats || showQuickActions ? 'xl:col-span-8' : 'xl:col-span-12'
              }`}
            >
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4 dark:border-emerald-900/60">
                <div className="flex items-center gap-2.5">
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-emerald-50 text-emerald-800 dark:bg-emerald-900/60 dark:text-emerald-300">
                    <TrendingUp className="h-4 w-4" />
                  </div>
                  <div>
                    <h3 className="text-sm font-bold text-slate-900 sm:text-base dark:text-white">
                      {chartMetric === 'revenue'
                        ? 'Grafik Pendapatan & Potensi Tertunda'
                        : 'Grafik Pesanan Masuk per Status'}
                    </h3>
                    <p className="text-xs text-slate-500 dark:text-emerald-200/65">
                      Data transaksi aktual {rangeMonths} bulan terakhir
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <div className="flex items-center gap-1 rounded-lg bg-slate-100 p-1 dark:bg-[#031A12]">
                    <button
                      type="button"
                      onClick={() => setChartMetric('revenue')}
                      className={`min-h-[30px] rounded-md px-2.5 py-1 text-xs font-semibold transition-colors ${
                        chartMetric === 'revenue'
                          ? 'bg-white text-emerald-950 shadow-xs dark:bg-[#0B3526] dark:text-white'
                          : 'text-slate-600 hover:text-slate-900 dark:text-emerald-200/70'
                      }`}
                    >
                      Pendapatan
                    </button>
                    <button
                      type="button"
                      onClick={() => setChartMetric('orders')}
                      className={`min-h-[30px] rounded-md px-2.5 py-1 text-xs font-semibold transition-colors ${
                        chartMetric === 'orders'
                          ? 'bg-white text-emerald-950 shadow-xs dark:bg-[#0B3526] dark:text-white'
                          : 'text-slate-600 hover:text-slate-900 dark:text-emerald-200/70'
                      }`}
                    >
                      Pesanan
                    </button>
                  </div>

                  <div className="flex items-center gap-1 rounded-lg bg-slate-100 p-1 dark:bg-[#031A12]">
                    {([6, 12] as const).map((m) => (
                      <button
                        key={m}
                        type="button"
                        onClick={() => setRangeMonths(m)}
                        className={`min-h-[30px] rounded-md px-2.5 py-1 text-xs font-semibold transition-colors ${
                          rangeMonths === m
                            ? 'bg-white text-emerald-950 shadow-xs dark:bg-[#0B3526] dark:text-white'
                            : 'text-slate-600 hover:text-slate-900 dark:text-emerald-200/70'
                        }`}
                      >
                        {m}B
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              {/* Legend */}
              <div className="mt-3 flex flex-wrap items-center gap-4 text-[11px] font-medium text-slate-600 dark:text-emerald-200/75">
                {chartMetric === 'revenue' ? (
                  <>
                    <span className="inline-flex items-center gap-1.5">
                      <span className="h-2.5 w-2.5 rounded-sm" style={{ backgroundColor: confirmedFill }} />
                      Pendapatan Terkonfirmasi
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <span className="h-2.5 w-2.5 rounded-sm" style={{ backgroundColor: pendingFill }} />
                      Menunggu Konfirmasi
                    </span>
                  </>
                ) : (
                  <>
                    <span className="inline-flex items-center gap-1.5">
                      <span className="h-2.5 w-2.5 rounded-sm" style={{ backgroundColor: confirmedFill }} />
                      Selesai
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <span className="h-2.5 w-2.5 rounded-sm" style={{ backgroundColor: pendingFill }} />
                      Proses / Belum Bayar
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <span className="h-2.5 w-2.5 rounded-sm" style={{ backgroundColor: rejectedFill }} />
                      Ditolak
                    </span>
                  </>
                )}
              </div>

              {hasChartData ? (
                <SafeResponsiveChart className="mt-3 h-72" height={288}>
                  <BarChart data={chartData} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke={gridColor} vertical={false} />
                    <XAxis
                      dataKey="label"
                      stroke={axisTextColor}
                      tick={{ fill: axisTextColor, fontSize: 11 }}
                      tickLine={false}
                      axisLine={{ stroke: gridColor }}
                    />
                    <YAxis
                      allowDecimals={false}
                      stroke={axisTextColor}
                      tick={{ fill: axisTextColor, fontSize: 11 }}
                      tickLine={false}
                      axisLine={false}
                      width={chartMetric === 'revenue' ? 68 : 34}
                      tickFormatter={(v) =>
                        chartMetric === 'revenue' ? formatCompactRupiah(Number(v)) : String(v)
                      }
                    />
                    <Tooltip
                      cursor={{
                        fill: isDark ? 'rgba(52, 211, 153, 0.08)' : 'rgba(6, 78, 59, 0.06)',
                      }}
                      content={({ active, payload, label }) => {
                        if (!active || !payload || payload.length === 0) return null;
                        const pt = payload[0]?.payload as SalesChartPoint | undefined;
                        if (!pt) return null;
                        return (
                          <div className="rounded-lg border border-slate-200 bg-white px-3.5 py-2.5 text-xs shadow-lg dark:border-emerald-800 dark:bg-[#031A12]">
                            <p className="font-bold text-slate-900 dark:text-white">{label}</p>
                            <div className="mt-1.5 space-y-1 font-mono tabular-nums">
                              <p className="text-emerald-800 dark:text-emerald-300">
                                Terkonfirmasi: <strong>{formatRupiah(pt.revenue)}</strong>
                              </p>
                              {pt.pendingRevenue > 0 && (
                                <p className="text-amber-700 dark:text-amber-300">
                                  Tertunda: <strong>{formatRupiah(pt.pendingRevenue)}</strong>
                                </p>
                              )}
                              <p className="text-slate-700 dark:text-emerald-100">
                                Total Pesanan: <strong>{pt.orderCount}</strong>
                              </p>
                              <p className="text-slate-500 dark:text-emerald-200/70">
                                Selesai: <strong>{pt.confirmedCount}</strong> · Proses:{' '}
                                <strong>{pt.pendingCount}</strong> · Ditolak:{' '}
                                <strong>{pt.rejectedCount}</strong>
                              </p>
                            </div>
                          </div>
                        );
                      }}
                    />
                    {chartMetric === 'revenue' ? (
                      <>
                        <Bar
                          dataKey="revenue"
                          fill={confirmedFill}
                          radius={[5, 5, 0, 0]}
                          maxBarSize={36}
                        />
                        <Bar
                          dataKey="pendingRevenue"
                          fill={pendingFill}
                          radius={[5, 5, 0, 0]}
                          maxBarSize={36}
                        />
                      </>
                    ) : (
                      <>
                        <Bar
                          dataKey="confirmedCount"
                          stackId="orders"
                          fill={confirmedFill}
                          radius={[0, 0, 0, 0]}
                          maxBarSize={42}
                        />
                        <Bar
                          dataKey="pendingCount"
                          stackId="orders"
                          fill={pendingFill}
                          radius={[0, 0, 0, 0]}
                          maxBarSize={42}
                        />
                        <Bar
                          dataKey="rejectedCount"
                          stackId="orders"
                          fill={rejectedFill}
                          radius={[5, 5, 0, 0]}
                          maxBarSize={42}
                        />
                      </>
                    )}
                  </BarChart>
                </SafeResponsiveChart>
              ) : (
                <div className="mt-5 flex h-72 flex-col items-center justify-center rounded-lg border border-dashed border-slate-200 bg-slate-50/70 px-6 text-center dark:border-emerald-900/70 dark:bg-[#031A12]/50">
                  <ShoppingBag className="h-8 w-8 text-slate-400 dark:text-emerald-500/60" />
                  <p className="mt-3 text-sm font-semibold text-slate-800 dark:text-white">
                    {loading ? 'Memuat data transaksi...' : 'Belum ada transaksi pada periode ini'}
                  </p>
                  <p className="mt-1 max-w-sm text-xs text-slate-500 dark:text-emerald-200/65">
                    Grafik pendapatan dan jumlah pesanan akan otomatis terisi setelah pembeli melakukan pemesanan paket lisensi.
                  </p>
                </div>
              )}
            </div>
          )}

          {/* Kanan (4 kolom): Performa Paket & Aksi Cepat */}
          {(showPackageStats || showQuickActions) && (
            <div
              className={`flex flex-col gap-6 ${
                showChart ? 'xl:col-span-4' : 'xl:col-span-12 md:grid md:grid-cols-2'
              }`}
            >
              {showPackageStats && (
                <div className="rounded-xl border border-slate-200/90 bg-white p-5 dark:border-emerald-900/70 dark:bg-[#062117]">
                  <div className="flex items-center gap-2.5 border-b border-slate-100 pb-3.5 dark:border-emerald-900/60">
                    <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-emerald-50 text-emerald-800 dark:bg-emerald-900/60 dark:text-emerald-300">
                      <Package className="h-4 w-4" />
                    </div>
                    <div>
                      <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                        Modul &amp; Paket Terlaris
                      </h3>
                      <p className="text-[11px] text-slate-500 dark:text-emerald-200/65">
                        Berdasarkan nilai pendapatan &amp; jumlah pesanan
                      </p>
                    </div>
                  </div>

                  <div className="mt-4 space-y-3.5">
                    {(topModulesBreakdown.length > 0 ? topModulesBreakdown : packageBreakdown.map((p) => ({
                      key: p.id,
                      name: p.nama,
                      count: p.totalOrders,
                      confirmed: p.confirmedOrders,
                      revenue: p.revenue,
                      percent: p.percent,
                    }))).map((item) => (
                      <div key={item.key}>
                        <div className="flex items-baseline justify-between gap-2 text-xs">
                          <span className="truncate font-semibold text-slate-800 dark:text-emerald-50">
                            {item.name}
                          </span>
                          <span className="shrink-0 font-mono font-bold tabular-nums text-emerald-800 dark:text-emerald-300">
                            {formatCompactRupiah(item.revenue)}
                          </span>
                        </div>
                        <div className="mt-1.5 h-2 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-[#031A12]">
                          <div
                            className="h-full rounded-full bg-[#064E3B] transition-all duration-300 dark:bg-emerald-400"
                            style={{ width: `${item.count > 0 ? Math.max(4, item.percent) : 0}%` }}
                          />
                        </div>
                        <p className="mt-1 font-mono text-[11px] tabular-nums text-slate-500 dark:text-emerald-200/60">
                          {item.count} pesanan · {item.confirmed} selesai
                        </p>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {showQuickActions && (
                <div className="rounded-xl border border-slate-200/90 bg-white p-5 dark:border-emerald-900/70 dark:bg-[#062117]">
                  <h3 className="text-sm font-bold text-slate-900 dark:text-white">Aksi Cepat</h3>
                  <div className="mt-3 grid grid-cols-2 gap-2.5">
                    {canAddLicense && (
                      <button
                        type="button"
                        onClick={onAddLicense}
                        className="flex items-center gap-2 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2.5 text-left text-xs font-semibold text-slate-800 transition-colors hover:border-emerald-700/40 hover:bg-emerald-50 dark:border-emerald-900/80 dark:bg-[#031A12] dark:text-emerald-100 dark:hover:border-emerald-600"
                      >
                        <Plus className="h-4 w-4 shrink-0 text-emerald-800 dark:text-emerald-400" />
                        <span className="truncate">Lisensi Baru</span>
                      </button>
                    )}
                    {canAddLicense && (
                      <button
                        type="button"
                        onClick={onOpenBulk}
                        className="flex items-center gap-2 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2.5 text-left text-xs font-semibold text-slate-800 transition-colors hover:border-emerald-700/40 hover:bg-emerald-50 dark:border-emerald-900/80 dark:bg-[#031A12] dark:text-emerald-100 dark:hover:border-emerald-600"
                      >
                        <Layers className="h-4 w-4 shrink-0 text-emerald-800 dark:text-emerald-400" />
                        <span className="truncate">Buat Massal</span>
                      </button>
                    )}
                    {canExportPdf && (
                      <button
                        type="button"
                        disabled={licenses.length === 0}
                        onClick={onExportPdf}
                        className="flex items-center gap-2 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2.5 text-left text-xs font-semibold text-slate-800 transition-colors hover:border-emerald-700/40 hover:bg-emerald-50 disabled:opacity-50 dark:border-emerald-900/80 dark:bg-[#031A12] dark:text-emerald-100 dark:hover:border-emerald-600"
                      >
                        <FileDown className="h-4 w-4 shrink-0 text-emerald-800 dark:text-emerald-400" />
                        <span className="truncate">Ekspor PDF</span>
                      </button>
                    )}
                  </div>
                </div>
              )}
            </div>
          )}
        </section>
      )}

      {/* Grafik Tambahan: Distribusi Status Pesanan + Metode Pembayaran & Tipe Order */}
      {showChart && (
        <section className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          {/* Distribusi Status Pesanan (Donut Chart) */}
          <div className="rounded-xl border border-slate-200/90 bg-white p-5 dark:border-emerald-900/70 dark:bg-[#062117]">
            <div className="flex items-center gap-2.5 border-b border-slate-100 pb-3.5 dark:border-emerald-900/60">
              <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-emerald-50 text-emerald-800 dark:bg-emerald-900/60 dark:text-emerald-300">
                <PieChartIcon className="h-4 w-4" />
              </div>
              <div>
                <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                  Distribusi Status Pesanan
                </h3>
                <p className="text-[11px] text-slate-500 dark:text-emerald-200/65">
                  Komposisi seluruh {summary.totalOrders} pesanan masuk
                </p>
              </div>
            </div>

            {statusDistribution.length > 0 ? (
              <div className="mt-4 grid grid-cols-1 items-center gap-4 sm:grid-cols-2">
                <SafeResponsiveChart className="h-52" height={208}>
                  <PieChart>
                    <Pie
                      data={statusDistribution}
                      dataKey="value"
                      nameKey="name"
                      cx="50%"
                      cy="50%"
                      innerRadius={52}
                      outerRadius={78}
                      paddingAngle={2}
                    >
                      {statusDistribution.map((entry) => (
                        <Cell key={entry.name} fill={entry.color} />
                      ))}
                    </Pie>
                    <Tooltip
                      content={({ active, payload }) => {
                        if (!active || !payload || payload.length === 0) return null;
                        const item = payload[0]?.payload as StatusSlice | undefined;
                        if (!item) return null;
                        const pct =
                          summary.totalOrders > 0
                            ? Math.round((item.value / summary.totalOrders) * 100)
                            : 0;
                        return (
                          <div className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs shadow-lg dark:border-emerald-800 dark:bg-[#031A12]">
                            <p className="font-bold text-slate-900 dark:text-white">{item.name}</p>
                            <p className="mt-0.5 font-mono tabular-nums text-slate-600 dark:text-emerald-200">
                              {item.value} pesanan ({pct}%)
                            </p>
                          </div>
                        );
                      }}
                    />
                  </PieChart>
                </SafeResponsiveChart>

                <ul className="space-y-2.5 text-xs">
                  {statusDistribution.map((item) => {
                    const pct =
                      summary.totalOrders > 0
                        ? Math.round((item.value / summary.totalOrders) * 100)
                        : 0;
                    return (
                      <li key={item.name} className="flex items-center justify-between gap-2">
                        <span className="flex items-center gap-2 text-slate-700 dark:text-emerald-100">
                          <span
                            className="h-2.5 w-2.5 shrink-0 rounded-full"
                            style={{ backgroundColor: item.color }}
                          />
                          <span>{item.name}</span>
                        </span>
                        <span className="font-mono font-semibold tabular-nums text-slate-900 dark:text-white">
                          {item.value}{' '}
                          <span className="text-[11px] font-normal text-slate-500 dark:text-emerald-200/60">
                            ({pct}%)
                          </span>
                        </span>
                      </li>
                    );
                  })}
                </ul>
              </div>
            ) : (
              <div className="mt-4 flex h-52 items-center justify-center rounded-lg border border-dashed border-slate-200 text-xs text-slate-500 dark:border-emerald-900/70 dark:text-emerald-200/65">
                Belum ada data status pesanan untuk ditampilkan.
              </div>
            )}
          </div>

          {/* Metode Pembayaran & Tipe Transaksi */}
          <div className="rounded-xl border border-slate-200/90 bg-white p-5 dark:border-emerald-900/70 dark:bg-[#062117]">
            <div className="flex items-center gap-2.5 border-b border-slate-100 pb-3.5 dark:border-emerald-900/60">
              <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-emerald-50 text-emerald-800 dark:bg-emerald-900/60 dark:text-emerald-300">
                <CreditCard className="h-4 w-4" />
              </div>
              <div>
                <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                  Metode Pembayaran &amp; Tipe Transaksi
                </h3>
                <p className="text-[11px] text-slate-500 dark:text-emerald-200/65">
                  Channel bayar pilihan pembeli &amp; komposisi jenis order
                </p>
              </div>
            </div>

            <div className="mt-4 space-y-3">
              {paymentMethodStats.length > 0 ? (
                paymentMethodStats.map((pm) => (
                  <div key={pm.method}>
                    <div className="flex items-baseline justify-between gap-2 text-xs">
                      <span className="truncate font-semibold text-slate-800 dark:text-emerald-50">
                        {pm.method}
                      </span>
                      <span className="shrink-0 font-mono text-[11px] font-bold tabular-nums text-emerald-800 dark:text-emerald-300">
                        {pm.count} order · {formatCompactRupiah(pm.revenue)}
                      </span>
                    </div>
                    <div className="mt-1 h-2 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-[#031A12]">
                      <div
                        className="h-full rounded-full bg-teal-600 transition-all duration-300 dark:bg-teal-400"
                        style={{ width: `${Math.max(4, pm.percent)}%` }}
                      />
                    </div>
                  </div>
                ))
              ) : (
                <div className="flex h-28 items-center justify-center rounded-lg border border-dashed border-slate-200 text-xs text-slate-500 dark:border-emerald-900/70 dark:text-emerald-200/65">
                  Belum ada data metode pembayaran.
                </div>
              )}
            </div>

            <div className="mt-5 grid grid-cols-3 gap-2 border-t border-slate-100 pt-4 text-center dark:border-emerald-900/60">
              <div className="rounded-lg bg-slate-50 px-2 py-2.5 dark:bg-[#031A12]">
                <p className="text-[11px] text-slate-500 dark:text-emerald-200/65">Order Baru</p>
                <p className="mt-0.5 font-mono text-base font-bold tabular-nums text-slate-900 dark:text-white">
                  {summary.newOrdersCount}
                </p>
              </div>
              <div className="rounded-lg bg-slate-50 px-2 py-2.5 dark:bg-[#031A12]">
                <p className="text-[11px] text-slate-500 dark:text-emerald-200/65">Perpanjangan</p>
                <p className="mt-0.5 font-mono text-base font-bold tabular-nums text-emerald-800 dark:text-emerald-300">
                  {summary.renewalOrdersCount}
                </p>
              </div>
              <div className="rounded-lg bg-slate-50 px-2 py-2.5 dark:bg-[#031A12]">
                <p className="text-[11px] text-slate-500 dark:text-emerald-200/65">+Slot Perangkat</p>
                <p className="mt-0.5 font-mono text-base font-bold tabular-nums text-teal-700 dark:text-teal-300">
                  {summary.addSlotOrdersCount}
                </p>
              </div>
            </div>
          </div>
        </section>
      )}

      {/* Tabel Pesanan Terbaru */}
      {showRecentOrders && (
        <section className="rounded-xl border border-slate-200/90 bg-white dark:border-emerald-900/70 dark:bg-[#062117]">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 px-5 py-4 dark:border-emerald-900/60">
            <div>
              <h3 className="text-sm font-bold text-slate-900 sm:text-base dark:text-white">
                Pesanan Terbaru
              </h3>
              <p className="text-xs text-slate-500 dark:text-emerald-200/65">
                {orders.length > 0
                  ? `Menampilkan ${recentOrders.length} dari ${orders.length} total pesanan masuk`
                  : 'Daftar transaksi pembeli akan tampil di sini'}
              </p>
            </div>
            {canViewOrders && (
              <button
                type="button"
                onClick={onOpenOrders}
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-800 hover:underline dark:text-emerald-300"
              >
                <span>Kelola semua pesanan</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            )}
          </div>

          {recentOrders.length === 0 ? (
            <div className="px-5 py-10 text-center">
              <p className="text-sm font-semibold text-slate-700 dark:text-emerald-100">
                Belum ada pesanan masuk saat ini.
              </p>
              <p className="mt-1 text-xs text-slate-500 dark:text-emerald-200/65">
                Saat pelanggan membuat pesanan dari halaman depan, detail transaksi dan konfirmasi pembayaran akan langsung muncul di tabel ini.
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[760px] text-left text-xs">
                <thead>
                  <tr className="border-b border-slate-100 bg-slate-50/70 text-[11px] font-semibold uppercase tracking-wide text-slate-500 dark:border-emerald-900/60 dark:bg-[#031A12]/60 dark:text-emerald-200/70">
                    <th className="px-5 py-3">Order ID</th>
                    <th className="px-4 py-3">Pembeli</th>
                    <th className="px-4 py-3">Paket &amp; Durasi</th>
                    <th className="px-4 py-3">Total</th>
                    <th className="px-4 py-3">Pembayaran</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-5 py-3 text-right">Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-emerald-900/50">
                  {recentOrders.map((order) => (
                    <tr
                      key={order.order_id}
                      className="transition-colors hover:bg-emerald-50/40 dark:hover:bg-emerald-900/20"
                    >
                      <td className="px-5 py-3.5 font-mono font-semibold text-slate-900 dark:text-white">
                        {order.order_id}
                        <div className="mt-0.5 text-[11px] font-normal text-slate-500 dark:text-emerald-200/60">
                          {order.waktu_dibuat ? order.waktu_dibuat.slice(0, 16) : '-'}
                        </div>
                      </td>
                      <td className="px-4 py-3.5">
                        <div className="font-semibold text-slate-900 dark:text-white">
                          {order.nama_pembeli}
                        </div>
                        <div className="text-[11px] text-slate-500 dark:text-emerald-200/60">
                          {order.instansi || order.email_pembeli}
                        </div>
                      </td>
                      <td className="px-4 py-3.5">
                        <div className="font-medium text-slate-800 dark:text-emerald-50">
                          {order.nama_modul || order.paket_nama}
                        </div>
                        <div className="text-[11px] text-slate-500 dark:text-emerald-200/60">
                          {formatOrderDurationLabel(order.durasi_hari)} · {order.allowed_labs.length} modul
                        </div>
                      </td>
                      <td className="px-4 py-3.5 font-mono font-bold tabular-nums text-slate-900 dark:text-white">
                        {formatRupiah(Number(order.total_harga) || 0)}
                      </td>
                      <td className="px-4 py-3.5 text-slate-600 dark:text-emerald-100/80">
                        {order.metode_pembayaran}
                      </td>
                      <td className="px-4 py-3.5">
                        {renderStatusText(order.status)}
                        {order.status === 'Ditolak' && order.catatan_admin && (
                          <div className="mt-0.5 max-w-[180px] truncate text-[10px] text-rose-600 dark:text-rose-300" title={order.catatan_admin}>
                            {order.catatan_admin}
                          </div>
                        )}
                      </td>
                      <td className="px-5 py-3.5 text-right">
                        {canViewOrders && (
                          <button
                            type="button"
                            onClick={onOpenOrders}
                            className="font-semibold text-emerald-800 hover:underline dark:text-emerald-300"
                          >
                            {order.status === 'Menunggu Konfirmasi Admin' ? 'Konfirmasi' : 'Detail'}
                          </button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      )}

      {/* Tren Aktivasi Lisensi */}
      {canViewLicenses && showActivationTrend && (
        <ActivationTrendChart licenses={licenses} logs={logs} theme={theme} />
      )}
    </div>
  );
};
