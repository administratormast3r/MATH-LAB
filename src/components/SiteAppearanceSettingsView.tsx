import React, { useEffect, useState } from 'react';
import {
  CheckCircle2,
  Image as ImageIcon,
  LayoutDashboard,
  ListOrdered,
  Palette,
  Plus,
  RotateCcw,
  Save,
  Tag,
  Trash2,
  Upload,
} from 'lucide-react';
import bgDefaultImage from '../assets/images/aha_math_bg_1797102624571.jpg';
import showcaseDefaultImg from '../assets/images/aha_math_showcase_1797102625590.jpg';
import {
  ACCENT_PALETTES,
  DEFAULT_ORDER_STEPS,
  compressImageFileToDataUrl,
  getDefaultSiteConfig,
  loadSiteConfig,
  resetSiteConfig,
  saveSiteConfig,
  type AccentThemeId,
  type SiteConfig,
} from '../services/siteConfig';
import { PAYMENT_METHODS, PURCHASE_PACKAGES } from '../types/license';

interface SiteAppearanceSettingsViewProps {
  onToast: (message: string) => void;
}

type SettingsSubTab = 'dashboard' | 'media' | 'pricing' | 'ordering';

function formatRupiah(amount: number): string {
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    maximumFractionDigits: 0,
  }).format(amount);
}

function estimateKb(dataUrl: string): string {
  if (!dataUrl) return 'Default';
  const kb = Math.round((dataUrl.length * 0.75) / 1024);
  return `~${kb} KB`;
}

export const SiteAppearanceSettingsView: React.FC<SiteAppearanceSettingsViewProps> = ({
  onToast,
}) => {
  const [subTab, setSubTab] = useState<SettingsSubTab>('dashboard');
  const [draft, setDraft] = useState<SiteConfig>(() => loadSiteConfig());
  const [dirty, setDirty] = useState(false);
  const [uploadingSlot, setUploadingSlot] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(
    null
  );
  const [confirmResetAll, setConfirmResetAll] = useState(false);

  useEffect(() => {
    setDraft(loadSiteConfig());
  }, []);

  const updateField = <K extends keyof SiteConfig>(key: K, value: SiteConfig[K]) => {
    setDraft((prev) => ({ ...prev, [key]: value }));
    setDirty(true);
    setFeedback(null);
  };

  const handleSave = () => {
    const res = saveSiteConfig(draft);
    if (!res.ok) {
      setFeedback({ type: 'error', text: res.error || 'Gagal menyimpan pengaturan.' });
      return;
    }
    setDirty(false);
    setFeedback({
      type: 'success',
      text: 'Pengaturan tampilan, harga, cara pesan, dan gambar berhasil disimpan & langsung aktif.',
    });
    onToast('Pengaturan tampilan & toko berhasil disimpan.');
  };

  const handleResetAll = () => {
    const defaults = resetSiteConfig();
    setDraft(defaults);
    setDirty(false);
    setConfirmResetAll(false);
    setFeedback({
      type: 'success',
      text: 'Semua pengaturan dikembalikan ke tampilan default AHA MATH LAB.',
    });
    onToast('Pengaturan tampilan dikembalikan ke default.');
  };

  const handleUploadImage = async (
    slot: 'logoDataUrl' | 'showcaseImageUrl' | 'backgroundImageUrl' | 'catalogBannerUrl',
    file: File | undefined,
    options?: { maxDimension?: number; quality?: number; preserveAlpha?: boolean }
  ) => {
    if (!file) return;
    setUploadingSlot(slot);
    setFeedback(null);
    try {
      const dataUrl = await compressImageFileToDataUrl(file, options);
      updateField(slot, dataUrl);
      setFeedback({
        type: 'success',
        text: `Gambar "${file.name}" berhasil dimuat. Klik Simpan Perubahan untuk menerapkan.`,
      });
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err instanceof Error ? err.message : 'Gagal memproses file gambar.',
      });
    } finally {
      setUploadingSlot(null);
    }
  };

  const updatePackage = (index: number, patch: Partial<SiteConfig['packages'][number]>) => {
    setDraft((prev) => {
      const next = prev.packages.map((pkg, i) => {
        if (i !== index) return pkg;
        const merged = { ...pkg, ...patch };
        if (patch.hargaBulanan !== undefined) {
          merged.hargaTahunan = Math.max(0, Math.round(patch.hargaBulanan)) * 12;
        }
        if (patch.hargaNormalBulanan !== undefined) {
          merged.hargaNormalTahunan =
            patch.hargaNormalBulanan > 0
              ? Math.round(patch.hargaNormalBulanan) * 12
              : undefined;
        }
        return merged;
      });
      return { ...prev, packages: next };
    });
    setDirty(true);
    setFeedback(null);
  };

  const updateOrderStep = (index: number, patch: Partial<SiteConfig['orderSteps'][number]>) => {
    setDraft((prev) => ({
      ...prev,
      orderSteps: prev.orderSteps.map((st, i) => (i === index ? { ...st, ...patch } : st)),
    }));
    setDirty(true);
    setFeedback(null);
  };

  const addOrderStep = () => {
    setDraft((prev) => ({
      ...prev,
      orderSteps: [
        ...prev.orderSteps,
        {
          title: `${String(prev.orderSteps.length + 1).padStart(2, '0')}. Langkah Baru`,
          description: 'Jelaskan tahapan pemesanan di sini.',
        },
      ],
    }));
    setDirty(true);
  };

  const removeOrderStep = (index: number) => {
    if (draft.orderSteps.length <= 1) return;
    setDraft((prev) => ({
      ...prev,
      orderSteps: prev.orderSteps.filter((_, i) => i !== index),
    }));
    setDirty(true);
  };

  const updatePaymentMethod = (
    index: number,
    patch: Partial<SiteConfig['paymentMethods'][number]>
  ) => {
    setDraft((prev) => ({
      ...prev,
      paymentMethods: prev.paymentMethods.map((m, i) => (i === index ? { ...m, ...patch } : m)),
    }));
    setDirty(true);
    setFeedback(null);
  };

  const subTabs: { id: SettingsSubTab; label: string; icon: React.ReactNode }[] = [
    {
      id: 'dashboard',
      label: 'Tampilan Dashboard',
      icon: <LayoutDashboard className="h-4 w-4 shrink-0" />,
    },
    { id: 'media', label: 'Logo & Gambar', icon: <ImageIcon className="h-4 w-4 shrink-0" /> },
    { id: 'pricing', label: 'Paket & Harga', icon: <Tag className="h-4 w-4 shrink-0" /> },
    {
      id: 'ordering',
      label: 'Cara Pesan & Bayar',
      icon: <ListOrdered className="h-4 w-4 shrink-0" />,
    },
  ];

  const activeAccent = ACCENT_PALETTES[draft.accentTheme] || ACCENT_PALETTES.emerald;

  return (
    <section className="space-y-5">
      {/* Header Aksi Simpan */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200/90 bg-white p-4 sm:p-5 dark:border-emerald-900/70 dark:bg-[#062117]">
        <div>
          <h2 className="text-base font-bold text-slate-900 sm:text-lg dark:text-white">
            Pengaturan Tampilan, Harga &amp; Media
          </h2>
          <p className="mt-0.5 text-xs text-slate-500 dark:text-emerald-200/70">
            Atur elemen dashboard, upload logo &amp; gambar halaman depan, ubah paket harga, serta sesuaikan panduan cara pesan.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {!confirmResetAll ? (
            <button
              type="button"
              onClick={() => setConfirmResetAll(true)}
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-emerald-800 dark:bg-[#092C1F] dark:text-emerald-100"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span>Reset Default</span>
            </button>
          ) : (
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={handleResetAll}
                className="min-h-[40px] rounded-lg bg-red-600 px-3 py-2 text-xs font-semibold text-white hover:bg-red-700"
              >
                Ya, Reset Semua
              </button>
              <button
                type="button"
                onClick={() => setConfirmResetAll(false)}
                className="min-h-[40px] rounded-lg border border-slate-300 px-3 py-2 text-xs font-semibold text-slate-600 dark:border-emerald-800 dark:text-emerald-200"
              >
                Batal
              </button>
            </div>
          )}

          <button
            type="button"
            onClick={handleSave}
            className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg px-4 py-2 text-xs font-semibold text-white transition-opacity hover:opacity-90"
            style={{ backgroundColor: activeAccent.primary }}
          >
            <Save className="h-4 w-4" />
            <span>{dirty ? 'Simpan Perubahan*' : 'Simpan Perubahan'}</span>
          </button>
        </div>
      </div>

      {feedback && (
        <div
          role={feedback.type === 'error' ? 'alert' : 'status'}
          className={`flex items-center gap-2 rounded-xl border px-4 py-3 text-xs font-semibold ${
            feedback.type === 'success'
              ? 'border-emerald-200 bg-emerald-50 text-emerald-900 dark:border-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-200'
              : 'border-red-200 bg-red-50 text-red-900 dark:border-red-900/60 dark:bg-red-950/60 dark:text-red-200'
          }`}
        >
          <CheckCircle2 className="h-4 w-4 shrink-0" />
          <span>{feedback.text}</span>
        </div>
      )}

      {/* Sub-Tab Navigasi */}
      <div className="flex flex-wrap gap-1.5 rounded-xl border border-slate-200/90 bg-white p-1.5 dark:border-emerald-900/70 dark:bg-[#062117]">
        {subTabs.map((t) => {
          const active = subTab === t.id;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => setSubTab(t.id)}
              className={`inline-flex min-h-[40px] items-center gap-2 rounded-lg px-3.5 py-2 text-xs font-semibold transition-colors whitespace-nowrap ${
                active
                  ? 'text-white'
                  : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:text-emerald-100/80 dark:hover:bg-emerald-900/50'
              }`}
              style={active ? { backgroundColor: activeAccent.primary } : undefined}
            >
              {t.icon}
              <span>{t.label}</span>
            </button>
          );
        })}
      </div>

      {/* TAB 1: TAMPILAN DASHBOARD & BRANDING */}
      {subTab === 'dashboard' && (
        <div className="grid gap-6 lg:grid-cols-12">
          <div className="space-y-5 rounded-xl border border-slate-200/90 bg-white p-5 lg:col-span-7 dark:border-emerald-900/70 dark:bg-[#062117]">
            <h3 className="text-sm font-bold text-slate-900 dark:text-white">
              Identitas Brand &amp; Teks Halaman Utama
            </h3>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-emerald-100">
                  Nama Brand / Toko
                </label>
                <input
                  type="text"
                  value={draft.brandName}
                  onChange={(e) => updateField('brandName', e.target.value)}
                  className="mt-1.5 min-h-[42px] w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-emerald-700 focus:outline-none dark:border-emerald-800 dark:bg-[#031A12] dark:text-white"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-emerald-100">
                  Subjudul Sidebar Dashboard
                </label>
                <input
                  type="text"
                  value={draft.brandSubtitle}
                  onChange={(e) => updateField('brandSubtitle', e.target.value)}
                  className="mt-1.5 min-h-[42px] w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-emerald-700 focus:outline-none dark:border-emerald-800 dark:bg-[#031A12] dark:text-white"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-emerald-100">
                Label Baris Atas Hero
              </label>
              <input
                type="text"
                value={draft.heroEyebrow}
                onChange={(e) => updateField('heroEyebrow', e.target.value)}
                className="mt-1.5 min-h-[42px] w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900 focus:border-emerald-700 focus:outline-none dark:border-emerald-800 dark:bg-[#031A12] dark:text-white"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-emerald-100">
                Judul Utama Halaman Awal
              </label>
              <input
                type="text"
                value={draft.heroTitle}
                onChange={(e) => updateField('heroTitle', e.target.value)}
                className="mt-1.5 min-h-[42px] w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-emerald-700 focus:outline-none dark:border-emerald-800 dark:bg-[#031A12] dark:text-white"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-emerald-100">
                Deskripsi Halaman Awal
              </label>
              <textarea
                rows={3}
                value={draft.heroDescription}
                onChange={(e) => updateField('heroDescription', e.target.value)}
                className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs leading-relaxed text-slate-900 focus:border-emerald-700 focus:outline-none dark:border-emerald-800 dark:bg-[#031A12] dark:text-white"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-emerald-100">
                Teks Tombol Utama Hero
              </label>
              <input
                type="text"
                value={draft.heroCtaLabel}
                onChange={(e) => updateField('heroCtaLabel', e.target.value)}
                className="mt-1.5 min-h-[42px] w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-emerald-700 focus:outline-none dark:border-emerald-800 dark:bg-[#031A12] dark:text-white"
              />
            </div>
          </div>

          <div className="space-y-5 lg:col-span-5">
            <div className="rounded-xl border border-slate-200/90 bg-white p-5 dark:border-emerald-900/70 dark:bg-[#062117]">
              <div className="flex items-center gap-2">
                <Palette className="h-4 w-4 text-slate-700 dark:text-emerald-300" />
                <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                  Warna Tema Utama
                </h3>
              </div>
              <p className="mt-1 text-xs text-slate-500 dark:text-emerald-200/65">
                Diterapkan ke sidebar dashboard, tombol utama, dan aksen halaman depan.
              </p>

              <div className="mt-4 grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-1">
                {(Object.keys(ACCENT_PALETTES) as AccentThemeId[]).map((id) => {
                  const palette = ACCENT_PALETTES[id];
                  const selected = draft.accentTheme === id;
                  return (
                    <button
                      key={id}
                      type="button"
                      onClick={() => updateField('accentTheme', id)}
                      className={`flex items-center justify-between rounded-lg border px-3 py-2.5 text-left text-xs font-semibold transition-colors ${
                        selected
                          ? 'border-slate-900 bg-slate-50 text-slate-900 dark:border-emerald-400 dark:bg-emerald-950/60 dark:text-white'
                          : 'border-slate-200 text-slate-700 hover:bg-slate-50 dark:border-emerald-900 dark:text-emerald-100/80 dark:hover:bg-emerald-900/40'
                      }`}
                    >
                      <span className="flex items-center gap-2.5">
                        <span
                          className="h-5 w-5 rounded-md border border-black/10"
                          style={{ backgroundColor: palette.primary }}
                        />
                        <span>{palette.label}</span>
                      </span>
                      {selected && (
                        <CheckCircle2 className="h-4 w-4 text-emerald-700 dark:text-emerald-400" />
                      )}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="rounded-xl border border-slate-200/90 bg-white p-5 dark:border-emerald-900/70 dark:bg-[#062117]">
              <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                Tampilan Modul Dashboard
              </h3>
              <p className="mt-1 text-xs text-slate-500 dark:text-emerald-200/65">
                Pilih bagian mana saja yang ingin ditampilkan di halaman Ringkasan Penjualan.
              </p>

              <div className="mt-4 space-y-2.5">
                {(
                  [
                    { key: 'dashboardShowChart', label: 'Grafik Pendapatan & Pesanan' },
                    { key: 'dashboardShowPackageStats', label: 'Performa Paket Produk' },
                    { key: 'dashboardShowQuickActions', label: 'Panel Aksi Cepat' },
                    { key: 'dashboardShowRecentOrders', label: 'Tabel Pesanan Terbaru' },
                    { key: 'dashboardShowActivationTrend', label: 'Grafik Tren Aktivasi Lisensi' },
                    { key: 'dashboardShowHeaderSearch', label: 'Kolom Pencarian di Header' },
                  ] as const
                ).map((item) => (
                  <label
                    key={item.key}
                    className="flex cursor-pointer items-center justify-between gap-3 rounded-lg border border-slate-200/80 px-3 py-2.5 text-xs font-medium text-slate-800 hover:bg-slate-50 dark:border-emerald-900/70 dark:text-emerald-100 dark:hover:bg-emerald-900/30"
                  >
                    <span>{item.label}</span>
                    <input
                      type="checkbox"
                      checked={Boolean(draft[item.key])}
                      onChange={(e) => updateField(item.key, e.target.checked)}
                      className="h-4 w-4 cursor-pointer rounded border-slate-300 text-emerald-800 focus:ring-emerald-700"
                    />
                  </label>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: UPLOAD LOGO & GAMBAR */}
      {subTab === 'media' && (
        <div className="grid gap-5 md:grid-cols-2">
          {(
            [
              {
                key: 'logoDataUrl' as const,
                title: 'Logo Utama Brand',
                desc: 'Tampil di sidebar dashboard, header halaman depan, dan menu mobile. Disarankan rasio 1:1 PNG/WEBP transparan.',
                fallback: '',
                maxDimension: 320,
                preserveAlpha: true,
                previewClass: 'h-24 w-24 object-contain',
              },
              {
                key: 'showcaseImageUrl' as const,
                title: 'Gambar Showcase / Hero',
                desc: 'Gambar utama di sisi kanan halaman depan untuk memamerkan produk Anda (rasio 4:3 atau 16:9).',
                fallback: showcaseDefaultImg,
                maxDimension: 1200,
                preserveAlpha: false,
                previewClass: 'h-40 w-full object-cover',
              },
              {
                key: 'backgroundImageUrl' as const,
                title: 'Gambar Latar Belakang',
                desc: 'Tekstur latar halus yang dipakai di belakang halaman depan dan dashboard.',
                fallback: bgDefaultImage,
                maxDimension: 1280,
                preserveAlpha: false,
                previewClass: 'h-40 w-full object-cover',
              },
              {
                key: 'catalogBannerUrl' as const,
                title: 'Banner Katalog Tambahan (Opsional)',
                desc: 'Bila diisi, banner ini tampil tepat di atas daftar 9 modul di halaman depan untuk promo atau info paket.',
                fallback: '',
                maxDimension: 1280,
                preserveAlpha: false,
                previewClass: 'h-40 w-full object-cover',
              },
            ] as const
          ).map((slot) => {
            const currentUrl = draft[slot.key];
            const previewSrc = currentUrl || slot.fallback;
            const isUploading = uploadingSlot === slot.key;

            return (
              <div
                key={slot.key}
                className="flex flex-col rounded-xl border border-slate-200/90 bg-white p-5 dark:border-emerald-900/70 dark:bg-[#062117]"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                      {slot.title}
                    </h3>
                    <p className="mt-1 text-xs leading-relaxed text-slate-500 dark:text-emerald-200/65">
                      {slot.desc}
                    </p>
                  </div>
                  <span className="shrink-0 font-mono text-[11px] text-slate-500 dark:text-emerald-200/60">
                    {estimateKb(currentUrl)}
                  </span>
                </div>

                <div className="mt-4 flex h-44 items-center justify-center overflow-hidden rounded-lg border border-dashed border-slate-300 bg-slate-50 p-2 dark:border-emerald-800 dark:bg-[#031A12]">
                  {previewSrc ? (
                    <img
                      src={previewSrc}
                      alt={slot.title}
                      className={`rounded-md ${slot.previewClass}`}
                    />
                  ) : (
                    <div className="text-center text-xs text-slate-400 dark:text-emerald-200/50">
                      <ImageIcon className="mx-auto h-7 w-7 opacity-60" />
                      <p className="mt-1.5">
                        {slot.key === 'logoDataUrl'
                          ? 'Menggunakan ikon perisai default'
                          : 'Belum ada banner tambahan'}
                      </p>
                    </div>
                  )}
                </div>

                <div className="mt-4 flex flex-wrap items-center gap-2">
                  <label className="inline-flex min-h-[40px] cursor-pointer items-center gap-2 rounded-lg bg-[#064E3B] px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#065F46]">
                    <Upload className="h-3.5 w-3.5" />
                    <span>{isUploading ? 'Memproses...' : 'Upload Gambar'}</span>
                    <input
                      type="file"
                      accept="image/png,image/jpeg,image/webp,image/svg+xml"
                      className="sr-only"
                      disabled={isUploading}
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        void handleUploadImage(slot.key, file, {
                          maxDimension: slot.maxDimension,
                          preserveAlpha: slot.preserveAlpha,
                          quality: 0.8,
                        });
                        e.target.value = '';
                      }}
                    />
                  </label>

                  {currentUrl && (
                    <button
                      type="button"
                      onClick={() => updateField(slot.key, '')}
                      className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border border-slate-300 px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-emerald-800 dark:text-emerald-100"
                    >
                      <RotateCcw className="h-3.5 w-3.5" />
                      <span>Hapus / Default</span>
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* TAB 3: PAKET & HARGA */}
      {subTab === 'pricing' && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-600 dark:text-emerald-200/75">
            <p>
              Harga tahunan dihitung otomatis (nominal bulanan × 12 bulan). Perubahan langsung tampil di halaman awal dan formulir pembelian.
            </p>
            <button
              type="button"
              onClick={() => updateField('packages', PURCHASE_PACKAGES.map((p) => ({ ...p })))}
              className="font-semibold text-emerald-800 hover:underline dark:text-emerald-300"
            >
              Kembalikan harga default
            </button>
          </div>

          <div className="grid gap-5 lg:grid-cols-2">
            {draft.packages.map((pkg, idx) => {
              const savings =
                pkg.hargaNormalTahunan && pkg.hargaNormalTahunan > pkg.hargaTahunan
                  ? pkg.hargaNormalTahunan - pkg.hargaTahunan
                  : 0;
              return (
                <div
                  key={pkg.id}
                  className="space-y-3.5 rounded-xl border border-slate-200/90 bg-white p-5 dark:border-emerald-900/70 dark:bg-[#062117]"
                >
                  <div className="flex items-baseline justify-between gap-2 border-b border-slate-100 pb-2.5 dark:border-emerald-900/60">
                    <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                      {pkg.id.toUpperCase()}
                    </h3>
                    <span className="font-mono text-xs font-semibold tabular-nums text-emerald-800 dark:text-emerald-300">
                      Tahunan: {formatRupiah(pkg.hargaTahunan)}
                    </span>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 dark:text-emerald-100">
                      Nama Paket
                    </label>
                    <input
                      type="text"
                      value={pkg.nama}
                      onChange={(e) => updatePackage(idx, { nama: e.target.value })}
                      className="mt-1 min-h-[40px] w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm text-slate-900 dark:border-emerald-800 dark:bg-[#031A12] dark:text-white"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 dark:text-emerald-100">
                      Label Target Pengguna
                    </label>
                    <input
                      type="text"
                      value={pkg.audience}
                      onChange={(e) => updatePackage(idx, { audience: e.target.value })}
                      className="mt-1 min-h-[40px] w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs text-slate-900 dark:border-emerald-800 dark:bg-[#031A12] dark:text-white"
                    />
                  </div>

                  <div className="grid gap-3 sm:grid-cols-2">
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 dark:text-emerald-100">
                        Harga / Bulan (Rp)
                      </label>
                      <input
                        type="number"
                        min={0}
                        step={500}
                        value={pkg.hargaBulanan}
                        onChange={(e) =>
                          updatePackage(idx, {
                            hargaBulanan: Math.max(0, Number(e.target.value) || 0),
                          })
                        }
                        className="mt-1 min-h-[40px] w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 font-mono text-sm tabular-nums text-slate-900 dark:border-emerald-800 dark:bg-[#031A12] dark:text-white"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 dark:text-emerald-100">
                        Harga Coret / Bulan (Rp)
                      </label>
                      <input
                        type="number"
                        min={0}
                        step={500}
                        value={pkg.hargaNormalBulanan || 0}
                        onChange={(e) =>
                          updatePackage(idx, {
                            hargaNormalBulanan: Math.max(0, Number(e.target.value) || 0),
                          })
                        }
                        className="mt-1 min-h-[40px] w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 font-mono text-sm tabular-nums text-slate-900 dark:border-emerald-800 dark:bg-[#031A12] dark:text-white"
                      />
                    </div>
                  </div>

                  {savings > 0 && (
                    <p className="font-mono text-[11px] font-semibold tabular-nums text-emerald-700 dark:text-emerald-300">
                      Hemat otomatis: {formatRupiah(savings)} per tahun
                    </p>
                  )}

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 dark:text-emerald-100">
                      Deskripsi Fitur Utama
                    </label>
                    <textarea
                      rows={2}
                      value={pkg.fiturUtama}
                      onChange={(e) => updatePackage(idx, { fiturUtama: e.target.value })}
                      className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900 dark:border-emerald-800 dark:bg-[#031A12] dark:text-white"
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* TAB 4: CARA PESAN & METODE PEMBAYARAN */}
      {subTab === 'ordering' && (
        <div className="grid gap-6 lg:grid-cols-12">
          {/* Langkah Cara Pesan */}
          <div className="space-y-4 rounded-xl border border-slate-200/90 bg-white p-5 lg:col-span-6 dark:border-emerald-900/70 dark:bg-[#062117]">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3 dark:border-emerald-900/60">
              <div>
                <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                  Langkah Cara Pemesanan
                </h3>
                <p className="text-[11px] text-slate-500 dark:text-emerald-200/65">
                  Tampil di bagian Cara Pemesanan halaman awal
                </p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => updateField('orderSteps', DEFAULT_ORDER_STEPS.map((s) => ({ ...s })))}
                  className="text-[11px] font-semibold text-slate-500 hover:underline dark:text-emerald-200/70"
                >
                  Default
                </button>
                <button
                  type="button"
                  onClick={addOrderStep}
                  className="inline-flex min-h-[34px] items-center gap-1 rounded-lg bg-[#064E3B] px-3 py-1 text-xs font-semibold text-white hover:bg-[#065F46]"
                >
                  <Plus className="h-3.5 w-3.5" />
                  <span>Tambah</span>
                </button>
              </div>
            </div>

            <div className="space-y-3">
              {draft.orderSteps.map((step, idx) => (
                <div
                  key={idx}
                  className="space-y-2 rounded-lg border border-slate-200/80 bg-slate-50/70 p-3.5 dark:border-emerald-900/60 dark:bg-[#031A12]/60"
                >
                  <div className="flex items-center gap-2">
                    <input
                      type="text"
                      value={step.title}
                      onChange={(e) => updateOrderStep(idx, { title: e.target.value })}
                      className="min-h-[38px] flex-1 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-900 dark:border-emerald-800 dark:bg-[#062117] dark:text-white"
                    />
                    {draft.orderSteps.length > 1 && (
                      <button
                        type="button"
                        onClick={() => removeOrderStep(idx)}
                        aria-label="Hapus langkah"
                        className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-red-600 hover:bg-red-50 dark:text-red-400 dark:hover:bg-red-950/50"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    )}
                  </div>
                  <textarea
                    rows={2}
                    value={step.description}
                    onChange={(e) => updateOrderStep(idx, { description: e.target.value })}
                    className="w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs text-slate-700 dark:border-emerald-800 dark:bg-[#062117] dark:text-emerald-100"
                  />
                </div>
              ))}
            </div>
          </div>

          {/* Metode Pembayaran */}
          <div className="space-y-4 rounded-xl border border-slate-200/90 bg-white p-5 lg:col-span-6 dark:border-emerald-900/70 dark:bg-[#062117]">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3 dark:border-emerald-900/60">
              <div>
                <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                  Rekening &amp; Metode Pembayaran
                </h3>
                <p className="text-[11px] text-slate-500 dark:text-emerald-200/65">
                  Tampil di halaman awal &amp; saat pembeli melakukan transfer
                </p>
              </div>
              <button
                type="button"
                onClick={() =>
                  updateField('paymentMethods', PAYMENT_METHODS.map((m) => ({ ...m })))
                }
                className="text-[11px] font-semibold text-slate-500 hover:underline dark:text-emerald-200/70"
              >
                Default
              </button>
            </div>

            <div className="space-y-3">
              {draft.paymentMethods.map((method, idx) => (
                <div
                  key={method.id}
                  className="space-y-2 rounded-lg border border-slate-200/80 bg-slate-50/70 p-3.5 dark:border-emerald-900/60 dark:bg-[#031A12]/60"
                >
                  <p className="text-xs font-bold text-slate-900 dark:text-white">{method.id}</p>
                  <div className="grid gap-2 sm:grid-cols-2">
                    <input
                      type="text"
                      value={method.nomorTujuan}
                      onChange={(e) => updatePaymentMethod(idx, { nomorTujuan: e.target.value })}
                      placeholder="Nomor Rekening / E-Wallet"
                      className="min-h-[38px] w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 font-mono text-xs text-slate-900 dark:border-emerald-800 dark:bg-[#062117] dark:text-white"
                    />
                    <input
                      type="text"
                      value={method.atasNama}
                      onChange={(e) => updatePaymentMethod(idx, { atasNama: e.target.value })}
                      placeholder="Atas Nama"
                      className="min-h-[38px] w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs text-slate-900 dark:border-emerald-800 dark:bg-[#062117] dark:text-white"
                    />
                  </div>
                  <textarea
                    rows={2}
                    value={method.instruksi}
                    onChange={(e) => updatePaymentMethod(idx, { instruksi: e.target.value })}
                    placeholder="Instruksi pembayaran"
                    className="w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs text-slate-700 dark:border-emerald-800 dark:bg-[#062117] dark:text-emerald-100"
                  />
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Catatan kecil lokasi penyimpanan */}
      <p className="text-[11px] text-slate-500 dark:text-emerald-200/55">
        Pengaturan ini tersimpan otomatis di browser Anda (dengan kompresi otomatis untuk logo dan gambar) sehingga perubahan langsung terlihat di halaman depan dan dashboard. Gunakan tombol <strong>Simpan Perubahan</strong> setelah selesai mengedit, dan ingat konfigurasi ini menggunakan penyimpanan lokal perangkat ({getDefaultSiteConfig().packages.length} paket).
      </p>
    </section>
  );
};
