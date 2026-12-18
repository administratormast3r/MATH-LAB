import React, { useMemo, useState } from 'react';
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { BarChart3 } from 'lucide-react';
import type { ActivityLog, LicenseItem } from '../types/license';

interface ActivationTrendChartProps {
  licenses: LicenseItem[];
  logs: ActivityLog[];
  theme: 'light' | 'dark';
}

interface MonthlyPoint {
  monthKey: string;
  label: string;
  valid: number;
  rejected: number;
  total: number;
}

const MONTH_NAMES = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];

function extractYearMonth(raw: string): string | null {
  const match = String(raw || '').match(/(\d{4})-(\d{2})/);
  return match ? `${match[1]}-${match[2]}` : null;
}

export const ActivationTrendChart: React.FC<ActivationTrendChartProps> = ({
  licenses,
  logs,
  theme,
}) => {
  const [rangeMonths, setRangeMonths] = useState<6 | 12>(6);
  const isDark = theme === 'dark';

  const chartData = useMemo<MonthlyPoint[]>(() => {
    const now = new Date();
    const buckets = new Map<string, MonthlyPoint>();

    for (let i = rangeMonths - 1; i >= 0; i -= 1) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
      const y = d.getFullYear();
      const m = d.getMonth();
      const key = `${y}-${String(m + 1).padStart(2, '0')}`;
      const label = `${MONTH_NAMES[m]} ${String(y).slice(2)}`;
      buckets.set(key, { monthKey: key, label, valid: 0, rejected: 0, total: 0 });
    }

    // Hitung log aktivasi per bulan
    logs.forEach((log) => {
      const ym = extractYearMonth(log.waktu);
      if (!ym) return;
      const point = buckets.get(ym);
      if (!point) return;
      if (String(log.hasil).toUpperCase() === 'VALID') {
        point.valid += 1;
      } else {
        point.rejected += 1;
      }
      point.total += 1;
    });

    // Jika tidak ada log pada bulan tertentu, sinkronkan jejak aktivasi dari slot perangkat lisensi
    if (logs.length === 0) {
      licenses.forEach((lic) => {
        [lic.slot_1_info, lic.slot_2_info].forEach((info) => {
          const ym = extractYearMonth(info);
          if (!ym) return;
          const point = buckets.get(ym);
          if (point) {
            point.valid += 1;
            point.total += 1;
          }
        });
      });
    }

    return Array.from(buckets.values());
  }, [logs, licenses, rangeMonths]);

  const totals = useMemo(() => {
    return chartData.reduce(
      (acc, pt) => ({
        valid: acc.valid + pt.valid,
        rejected: acc.rejected + pt.rejected,
        total: acc.total + pt.total,
      }),
      { valid: 0, rejected: 0, total: 0 }
    );
  }, [chartData]);

  const gridColor = isDark ? '#064e3b' : '#d1fae5';
  const axisTextColor = isDark ? '#6ee7b7' : '#475569';
  const validStroke = isDark ? '#34d399' : '#065f46';
  const rejectedStroke = isDark ? '#fb7185' : '#e11d48';

  return (
    <section className="rounded-xl border border-emerald-200/90 bg-white/95 p-4 backdrop-blur-md transition-colors duration-200 sm:p-5 dark:border-emerald-800/80 dark:bg-[#062117]/95">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-emerald-100 pb-3.5 dark:border-emerald-900/70">
        <div className="flex items-start gap-2.5">
          <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-emerald-50 text-emerald-800 dark:bg-emerald-900/50 dark:text-emerald-300">
            <BarChart3 className="h-4 w-4" />
          </div>
          <div>
            <h2 className="text-sm font-bold text-slate-900 sm:text-base dark:text-white">
              Tren Aktivasi Lisensi per Bulan
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Visualisasi verifikasi valid dan penolakan perangkat ({rangeMonths} bulan terakhir)
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-4 text-xs">
            <span className="inline-flex items-center gap-1.5 font-semibold text-emerald-700 dark:text-emerald-400">
              <span className="h-2.5 w-2.5 rounded-xs bg-emerald-600 dark:bg-emerald-400" />
              Valid ({totals.valid})
            </span>
            <span className="inline-flex items-center gap-1.5 font-semibold text-rose-700 dark:text-rose-400">
              <span className="h-2.5 w-2.5 rounded-xs bg-rose-600 dark:bg-rose-400" />
              Ditolak ({totals.rejected})
            </span>
          </div>

          <div className="flex items-center gap-1 rounded-lg bg-emerald-50 p-1 transition-colors duration-200 dark:bg-[#031A12]">
            {([6, 12] as const).map((months) => (
              <button
                key={months}
                type="button"
                onClick={() => setRangeMonths(months)}
                className={`min-h-[32px] rounded-md px-2.5 py-1 text-xs font-semibold transition-colors whitespace-nowrap ${
                  rangeMonths === months
                    ? 'bg-white text-emerald-950 shadow-xs dark:bg-[#0B3526] dark:text-emerald-100'
                    : 'text-slate-600 hover:text-emerald-900 dark:text-emerald-200/75 dark:hover:text-white'
                }`}
              >
                {months} Bulan
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="mt-4 h-64 w-full min-w-0">
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={chartData} margin={{ top: 10, right: 12, left: -16, bottom: 0 }}>
            <defs>
              <linearGradient id="ahaValidFill" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor={validStroke} stopOpacity={isDark ? 0.35 : 0.25} />
                <stop offset="95%" stopColor={validStroke} stopOpacity={0.02} />
              </linearGradient>
              <linearGradient id="ahaRejectedFill" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor={rejectedStroke} stopOpacity={isDark ? 0.32 : 0.22} />
                <stop offset="95%" stopColor={rejectedStroke} stopOpacity={0.02} />
              </linearGradient>
            </defs>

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
            />
            <Tooltip
              content={({ active, payload, label }) => {
                if (!active || !payload || payload.length === 0) return null;
                const row = payload[0]?.payload as MonthlyPoint | undefined;
                if (!row) return null;
                return (
                  <div className="rounded-lg border border-emerald-200 bg-white px-3.5 py-2.5 text-xs shadow-lg dark:border-emerald-800 dark:bg-[#062117]">
                    <p className="font-bold text-slate-900 dark:text-white">{label}</p>
                    <div className="mt-1.5 space-y-1 font-mono tabular-nums">
                      <p className="text-emerald-700 dark:text-emerald-400">
                        Aktivasi Valid: <strong>{row.valid}</strong>
                      </p>
                      <p className="text-rose-700 dark:text-rose-400">
                        Ditolak / Limit: <strong>{row.rejected}</strong>
                      </p>
                      <p className="border-t border-slate-200 pt-1 text-slate-600 dark:border-slate-800 dark:text-slate-300">
                        Total Aktivitas: <strong>{row.total}</strong>
                      </p>
                    </div>
                  </div>
                );
              }}
            />
            <Area
              type="monotone"
              dataKey="valid"
              name="Aktivasi Valid"
              stroke={validStroke}
              strokeWidth={2.2}
              fillOpacity={1}
              fill="url(#ahaValidFill)"
              activeDot={{ r: 5 }}
            />
            <Area
              type="monotone"
              dataKey="rejected"
              name="Ditolak"
              stroke={rejectedStroke}
              strokeWidth={2}
              fillOpacity={1}
              fill="url(#ahaRejectedFill)"
              activeDot={{ r: 4 }}
            />
          </AreaChart>
        </ResponsiveContainer>
      </div>
    </section>
  );
};
