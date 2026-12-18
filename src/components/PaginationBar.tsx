import React from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';

interface PaginationBarProps {
  currentPage: number;
  totalItems: number;
  pageSize?: number;
  onPageChange: (page: number) => void;
}

export const PaginationBar: React.FC<PaginationBarProps> = ({
  currentPage,
  totalItems,
  pageSize = 10,
  onPageChange,
}) => {
  const totalPages = Math.max(1, Math.ceil(totalItems / pageSize));
  const safePage = Math.min(Math.max(1, currentPage), totalPages);
  const startIdx = totalItems === 0 ? 0 : (safePage - 1) * pageSize + 1;
  const endIdx = Math.min(totalItems, safePage * pageSize);

  return (
    <div className="flex flex-wrap items-center justify-between gap-3 border-t border-emerald-200/80 px-4 py-3 text-xs text-slate-600 transition-colors duration-200 sm:px-6 dark:border-emerald-800/80 dark:text-slate-300">
      <span className="font-mono tabular-nums">
        Menampilkan <strong>{startIdx}–{endIdx}</strong> dari <strong>{totalItems}</strong> data (maks. {pageSize}/halaman)
      </span>

      <div className="flex items-center gap-2">
        <button
          type="button"
          disabled={safePage <= 1}
          onClick={() => onPageChange(safePage - 1)}
          className="inline-flex min-h-[40px] items-center gap-1 rounded-lg border border-emerald-200 bg-white px-3 py-1.5 font-semibold text-emerald-900 hover:bg-emerald-50 disabled:opacity-45 dark:border-emerald-800 dark:bg-[#092C1F] dark:text-emerald-100 dark:hover:bg-emerald-900 whitespace-nowrap"
        >
          <ChevronLeft className="h-4 w-4" />
          <span>Sebelumnya</span>
        </button>

        <span className="px-2 font-mono font-semibold text-slate-800 tabular-nums dark:text-slate-200">
          {safePage} / {totalPages}
        </span>

        <button
          type="button"
          disabled={safePage >= totalPages}
          onClick={() => onPageChange(safePage + 1)}
          className="inline-flex min-h-[40px] items-center gap-1 rounded-lg border border-emerald-200 bg-white px-3 py-1.5 font-semibold text-emerald-900 hover:bg-emerald-50 disabled:opacity-45 dark:border-emerald-800 dark:bg-[#092C1F] dark:text-emerald-100 dark:hover:bg-emerald-900 whitespace-nowrap"
        >
          <span>Berikutnya</span>
          <ChevronRight className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
};
