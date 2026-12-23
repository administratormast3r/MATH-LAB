import React, { useMemo, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { SafeResponsiveChart } from './SafeResponsiveChart';
import {
  AlertCircle,
  ArrowRight,
  Banknote,
  CheckCircle2,
  Clock,
  FileDown,
  KeyRound,
  Layers,
  Package,
  Play,
  Plus,
  ShoppingBag,
  TrendingUp,
  Wallet,
} from 'lucide-react';
import {
  PURCHASE_PACKAGES,
  formatOrderDurationLabel,
  type ActivityLog,
  type LicenseItem,
  type OrderStatus,
  type PurchaseOrder,
} from '../types/license';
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
  canTestApi: boolean;
  onOpenOrders: () => void;
  onOpenLicenses: () => void;
  onAddLicense: () => void;
  onOpenBulk: () => void;
  onOpenVerify: () => void;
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
  orderCount: number;
  confirmedCount: number;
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
  canTestApi,
  onOpenOrders,
  onOpenLicenses,
  onAddLicense,
  onOpenBulk,
  onOpenVerify,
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

  const summary = useMemo(() => {
    const confirmedOrders = orders.filter((o) => o.status === 'Dikonfirmasi');
    const waitingConfirmOrders = orders.filter(
      (o) => o.status === 'Menunggu Konfirmasi Admin' || o.status === 'Pembayaran Valid'
    );
    const waitingPayOrders = orders.filter((o) => o.status === 'Menunggu Pembayaran');

    const totalRevenue = confirmedOrders.reduce((acc, o) => acc + (Number(o.total_harga) || 0), 0);
    const pendingRevenue = waitingConfirmOrders.reduce(
      (acc, o) => acc + (Number(o.total_harga) || 0),
      0
    );

    const activeLicenses = licenses.filter((l) => l.status === 'Aktif').length;
    const totalSlots = licenses.length * 2;
    const usedSlots = licenses.reduce(
      (acc, l) => acc + (l.slot_1_id ? 1 : 0) + (l.slot_2_id ? 1 : 0),
      0
    );

    const conversionRate =
      orders.length > 0 ? Math.round((confirmedOrders.length / orders.length) * 100) : 0;

    return {
      totalRevenue,
      pendingRevenue,
      totalOrders: orders.length,
      confirmedCount: confirmedOrders.length,
      waitingConfirmCount: waitingConfirmOrders.length,
      waitingPayCount: waitingPayOrders.length,
      activeLicenses,
      totalLicenses: licenses.length,
      usedSlots,
      totalSlots,
      conversionRate,
    };
  }, [orders, licenses]);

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
        orderCount: 0,
        confirmedCount: 0,
      });
    }

    orders.forEach((order) => {
      const rawDate = order.waktu_konfirmasi || order.waktu_bayar || order.waktu_dibuat;
      const ym = extractYearMonth(rawDate);
      if (!ym) return;
      const point = buckets.get(ym);
      if (!point) return;
      point.orderCount += 1;
      if (order.status === 'Dikonfirmasi') {
        point.confirmedCount += 1;
        point.revenue += Number(order.total_harga) || 0;
      }
    });

    return Array.from(buckets.values());
  }, [orders, rangeMonths]);

  const hasChartData = useMemo(
    () => chartData.some((d) => d.revenue > 0 || d.orderCount > 0),
    [chartData]
  );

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
  const barFill = isDark ? '#34d399' : accent?.primary || '#065f46';

  return (
    <div className="space-y-6">
      {/* Banner Ringkas Penjualan & Aksi Utama */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h2 className="text-xl font-bold tracking-tight text-slate-900 sm:text-2xl dark:text-white">
            Ringkasan Penjualan
          </h2>
          <p className="mt-1 text-xs text-slate-600 sm:text-sm dark:text-emerald-100/75">
            Pantau pendapatan terkonfirmasi, pesanan masuk, performa paket, dan lisensi aktif dalam satu layar.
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

      {/* 4 Kartu KPI Utama (Model Seller Dashboard) */}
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
            {summary.confirmedCount} selesai · {summary.waitingPayCount} belum bayar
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
            Rasio sukses: {summary.conversionRate}% pesanan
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
            {summary.usedSlots} / {summary.totalSlots} slot perangkat terisi
          </p>
        </button>
      </section>

      {/* Grafik Penjualan + Ringkasan Paket Terlaris */}
      {(showChart || showPackageStats || showQuickActions) && (
      <section className="grid grid-cols-1 gap-6 xl:grid-cols-12">
        {/* Kiri (8 kolom): Grafik Pendapatan / Pesanan */}
        {showChart && (
        <div className={`rounded-xl border border-slate-200/90 bg-white p-5 dark:border-emerald-900/70 dark:bg-[#062117] ${showPackageStats || showQuickActions ? 'xl:col-span-8' : 'xl:col-span-12'}`}>
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4 dark:border-emerald-900/60">
            <div className="flex items-center gap-2.5">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-emerald-50 text-emerald-800 dark:bg-emerald-900/60 dark:text-emerald-300">
                <TrendingUp className="h-4 w-4" />
              </div>
              <div>
                <h3 className="text-sm font-bold text-slate-900 sm:text-base dark:text-white">
                  {chartMetric === 'revenue' ? 'Grafik Pendapatan Bulanan' : 'Grafik Pesanan Masuk'}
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

          {hasChartData ? (
            <SafeResponsiveChart className="mt-5 h-72" height={288}>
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
                    cursor={{ fill: isDark ? 'rgba(52, 211, 153, 0.08)' : 'rgba(6, 78, 59, 0.06)' }}
                    content={({ active, payload, label }) => {
                      if (!active || !payload || payload.length === 0) return null;
                      const pt = payload[0]?.payload as SalesChartPoint | undefined;
                      if (!pt) return null;
                      return (
                        <div className="rounded-lg border border-slate-200 bg-white px-3.5 py-2.5 text-xs shadow-lg dark:border-emerald-800 dark:bg-[#031A12]">
                          <p className="font-bold text-slate-900 dark:text-white">{label}</p>
                          <div className="mt-1.5 space-y-1 font-mono tabular-nums">
                            <p className="text-emerald-800 dark:text-emerald-300">
                              Pendapatan: <strong>{formatRupiah(pt.revenue)}</strong>
                            </p>
                            <p className="text-slate-700 dark:text-emerald-100">
                              Pesanan Masuk: <strong>{pt.orderCount}</strong>
                            </p>
                            <p className="text-slate-500 dark:text-emerald-200/70">
                              Dikonfirmasi: <strong>{pt.confirmedCount}</strong>
                            </p>
                          </div>
                        </div>
                      );
                    }}
                  />
                  <Bar
                    dataKey={chartMetric === 'revenue' ? 'revenue' : 'orderCount'}
                    fill={barFill}
                    radius={[6, 6, 0, 0]}
                    maxBarSize={44}
                  />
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
        <div className={`flex flex-col gap-6 ${showChart ? 'xl:col-span-4' : 'xl:col-span-12 md:grid md:grid-cols-2'}`}>
          {showPackageStats && (
          <div className="rounded-xl border border-slate-200/90 bg-white p-5 dark:border-emerald-900/70 dark:bg-[#062117]">
            <div className="flex items-center gap-2.5 border-b border-slate-100 pb-3.5 dark:border-emerald-900/60">
              <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-emerald-50 text-emerald-800 dark:bg-emerald-900/60 dark:text-emerald-300">
                <Package className="h-4 w-4" />
              </div>
              <div>
                <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                  Performa Paket Produk
                </h3>
                <p className="text-[11px] text-slate-500 dark:text-emerald-200/65">
                  Distribusi pesanan per paket tahunan
                </p>
              </div>
            </div>

            <div className="mt-4 space-y-4">
              {packageBreakdown.map((item) => (
                <div key={item.id}>
                  <div className="flex items-baseline justify-between gap-2 text-xs">
                    <span className="truncate font-semibold text-slate-800 dark:text-emerald-50">
                      {item.nama}
                    </span>
                    <span className="shrink-0 font-mono font-bold tabular-nums text-emerald-800 dark:text-emerald-300">
                      {formatCompactRupiah(item.revenue)}
                    </span>
                  </div>
                  <div className="mt-1.5 h-2 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-[#031A12]">
                    <div
                      className="h-full rounded-full bg-[#064E3B] transition-all duration-300 dark:bg-emerald-400"
                      style={{ width: `${item.totalOrders > 0 ? Math.max(4, item.percent) : 0}%` }}
                    />
                  </div>
                  <p className="mt-1 font-mono text-[11px] tabular-nums text-slate-500 dark:text-emerald-200/60">
                    {item.totalOrders} pesanan · {item.confirmedOrders} selesai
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
              {canTestApi && (
                <button
                  type="button"
                  onClick={onOpenVerify}
                  className="flex items-center gap-2 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2.5 text-left text-xs font-semibold text-slate-800 transition-colors hover:border-emerald-700/40 hover:bg-emerald-50 dark:border-emerald-900/80 dark:bg-[#031A12] dark:text-emerald-100 dark:hover:border-emerald-600"
                >
                  <Play className="h-4 w-4 shrink-0 text-emerald-800 dark:text-emerald-400" />
                  <span className="truncate">Test API</span>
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

      {/* Tabel Pesanan Terbaru (Standar E-Commerce / Seller Center) */}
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
                  <th className="px-4 py-3">Paket & Durasi</th>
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
                        {order.paket_nama}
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
                    <td className="px-4 py-3.5">{renderStatusText(order.status)}</td>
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
