import React, { useEffect, useRef, useState } from 'react';
import {
  CheckCircle2,
  CloudUpload,
  Download,
  Eye,
  EyeOff,
  FileKey2,
  FileSpreadsheet,
  HardDrive,
  Link2,
  Loader2,
  RotateCcw,
  Save,
  Send,
  Server,
  Upload,
} from 'lucide-react';
import {
  loadSiteConfig,
  saveSiteConfig,
  syncSiteConfigToSpreadsheet,
  useSiteConfig,
  type SiteConfig,
} from '../services/siteConfig';
import {
  downloadHostingerPhpUploader,
  downloadHostingerSecretPhp,
  extractGoogleDriveFolderId,
  extractTokenFromSecretPhp,
  generateAndAutoUploadCatalogModules,
  generateHostingerUploadSecret,
  isValidHostingerToken,
  pingHostingerUploader,
  uploadHostingerSecretToServer,
  type AutoUploadBundleResult,
} from '../services/moduleUploadService';

type DeliveryModeOption = 'attach' | 'drive' | 'hostinger';

interface DeliverySettingsViewProps {
  onToast: (type: 'success' | 'error', text: string) => void;
}

export const DeliverySettingsView: React.FC<DeliverySettingsViewProps> = ({ onToast }) => {
  const liveConfig = useSiteConfig();
  const [draft, setDraft] = useState<SiteConfig>(() => loadSiteConfig());
  const [dirty, setDirty] = useState(false);
  const [saving, setSaving] = useState(false);

  const [autoUploadingTarget, setAutoUploadingTarget] = useState<'both' | 'drive' | 'hostinger' | null>(null);
  const [autoUploadProgress, setAutoUploadProgress] = useState('');
  const [autoUploadResult, setAutoUploadResult] = useState<AutoUploadBundleResult | null>(null);
  const [showHostingerToken, setShowHostingerToken] = useState(false);
  const [testingHostinger, setTestingHostinger] = useState(false);
  const [uploadingSecret, setUploadingSecret] = useState(false);
  const [previousServerToken, setPreviousServerToken] = useState<string>(() =>
    String(loadSiteConfig().hostingerUploadSecret || '').trim()
  );
  const [showOldTokenInput, setShowOldTokenInput] = useState(false);
  const secretFileInputRef = useRef<HTMLInputElement | null>(null);
  const [hostingerPingFeedback, setHostingerPingFeedback] = useState<{
    ok: boolean;
    text: string;
  } | null>(null);

  useEffect(() => {
    if (!dirty) {
      setDraft(liveConfig);
      const savedToken = String(liveConfig.hostingerUploadSecret || '').trim();
      if (savedToken) {
        setPreviousServerToken(savedToken);
      }
    }
  }, [liveConfig, dirty]);

  const selectedModes: DeliveryModeOption[] =
    Array.isArray(draft.defaultExcelDeliveryModes) && draft.defaultExcelDeliveryModes.length > 0
      ? draft.defaultExcelDeliveryModes
      : [draft.defaultExcelDeliveryMode || 'attach'];

  const updateField = <K extends keyof SiteConfig>(key: K, value: SiteConfig[K]) => {
    setDraft((prev) => ({ ...prev, [key]: value }));
    setDirty(true);
  };

  const toggleDefaultMode = (mode: DeliveryModeOption) => {
    const current = [...selectedModes];
    const exists = current.includes(mode);
    if (exists && current.length === 1) {
      onToast('error', 'Minimal 1 metode pengiriman default harus tetap aktif.');
      return;
    }
    const next: DeliveryModeOption[] = exists
      ? current.filter((m) => m !== mode)
      : [...current, mode];
    const primary: DeliveryModeOption = next.includes('attach')
      ? 'attach'
      : next.includes('drive')
      ? 'drive'
      : 'hostinger';

    setDraft((prev) => ({
      ...prev,
      defaultExcelDeliveryModes: next,
      defaultExcelDeliveryMode: primary,
    }));
    setDirty(true);
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      const nextCfg: SiteConfig = {
        ...draft,
        defaultExcelDeliveryModes: selectedModes,
        defaultExcelDeliveryMode: selectedModes[0] || 'attach',
      };
      saveSiteConfig(nextCfg);
      const syncRes = await syncSiteConfigToSpreadsheet(nextCfg);
      setDirty(false);
      if (syncRes.synced) {
        onToast('success', 'Pengaturan metode & link pengiriman berhasil disimpan dan disinkronkan ke Google Spreadsheet.');
      } else {
        onToast('error', `Tersimpan lokal, namun gagal sinkron ke Google Spreadsheet: ${syncRes.message}`);
      }
    } catch (err) {
      onToast('error', err instanceof Error ? err.message : 'Gagal menyimpan pengaturan pengiriman.');
    } finally {
      setSaving(false);
    }
  };

  const formatSecretSourceLabel = (source?: string): string => {
    switch (source) {
      case 'parent':
        return 'Sumber token: aha-secret.php di luar public_html (disarankan).';
      case 'public_html':
        return 'Sumber token: aha-secret.php di public_html.';
      case 'modul':
        return 'Sumber token: aha-secret.php di folder modul (dilindungi .htaccess).';
      case 'env':
        return 'Sumber token: environment variable AHA_UPLOAD_SECRET.';
      case 'node_secret_file':
        return 'Sumber token: penyimpanan rahasia server Node.js (.aha-data/aha-secret.json).';
      case 'embedded':
        return 'Sumber token: token bawaan di dalam aha-upload.php (bisa dipindahkan dengan tombol Upload aha-secret.php ke Server).';
      default:
        return '';
    }
  };

  const handleDownloadHostingerSecret = () => {
    const existingToken = String(draft.hostingerUploadSecret || '').trim();
    const tokenToUse = isValidHostingerToken(existingToken)
      ? existingToken
      : generateHostingerUploadSecret();
    try {
      downloadHostingerSecretPhp(tokenToUse);
      const nextCfg: SiteConfig = {
        ...draft,
        hostingerUploadSecret: tokenToUse,
      };
      setDraft(nextCfg);
      saveSiteConfig(nextCfg);
      void syncSiteConfigToSpreadsheet(nextCfg);
      setHostingerPingFeedback({
        ok: true,
        text: 'File aha-secret.php berhasil diunduh. Unggah sekali ke satu level di atas public_html/ (disarankan) atau ke public_html/modul/ melalui File Manager server.',
      });
      onToast('success', 'File aha-secret.php berhasil diunduh.');
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Gagal membuat file aha-secret.php.';
      setHostingerPingFeedback({ ok: false, text: msg });
      onToast('error', msg);
    }
  };

  const handleUploadHostingerSecretToServer = async (overrideNewToken?: string) => {
    const endpoint = String(draft.hostingerUploadEndpointUrl || '').trim();
    const candidateNewToken = String(
      overrideNewToken !== undefined ? overrideNewToken : draft.hostingerUploadSecret || ''
    ).trim();
    const newToken = isValidHostingerToken(candidateNewToken)
      ? candidateNewToken
      : generateHostingerUploadSecret();
    const authToken = String(
      previousServerToken || liveConfig.hostingerUploadSecret || candidateNewToken
    ).trim();

    if (!endpoint) {
      const msg = 'Isi URL Endpoint Upload Server Resmi (HTTPS) terlebih dahulu.';
      setHostingerPingFeedback({ ok: false, text: msg });
      onToast('error', msg);
      return;
    }
    if (!isValidHostingerToken(authToken)) {
      setShowOldTokenInput(true);
      const msg =
        'Masukkan token lama yang sedang aktif di server untuk otorisasi, atau unggah aha-secret.php sekali secara manual via File Manager server.';
      setHostingerPingFeedback({ ok: false, text: msg });
      onToast('error', msg);
      return;
    }

    setUploadingSecret(true);
    setHostingerPingFeedback(null);
    try {
      const res = await uploadHostingerSecretToServer(endpoint, authToken, newToken);
      if (res.success) {
        const nextCfg: SiteConfig = {
          ...draft,
          hostingerUploadSecret: newToken,
        };
        setDraft(nextCfg);
        setPreviousServerToken(newToken);
        setShowOldTokenInput(false);
        saveSiteConfig(nextCfg);
        const syncRes = await syncSiteConfigToSpreadsheet(nextCfg);
        setDirty(false);
        const extra = syncRes.synced
          ? ' Token juga sudah tersinkron ke Google Spreadsheet.'
          : ' Token tersimpan lokal (sinkron ke Google Spreadsheet akan dilanjutkan otomatis).';
        setHostingerPingFeedback({
          ok: true,
          text: `${res.message || 'aha-secret.php berhasil diperbarui di server.'}${extra}`,
        });
        onToast('success', 'aha-secret.php berhasil diunggah ke Server Resmi.');
      } else {
        if (/tidak valid/i.test(res.message || '')) {
          setShowOldTokenInput(true);
        }
        setHostingerPingFeedback({
          ok: false,
          text:
            res.message ||
            'Gagal mengunggah aha-secret.php ke server. Untuk pemasangan pertama kali, unggah manual sekali lewat File Manager server.',
        });
        onToast('error', res.message || 'Gagal mengunggah aha-secret.php ke server.');
      }
    } finally {
      setUploadingSecret(false);
    }
  };

  const handleSelectLocalSecretFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    if (file.size > 16 * 1024) {
      const msg = 'Ukuran file terlalu besar untuk aha-secret.php (maksimal 16 KB).';
      setHostingerPingFeedback({ ok: false, text: msg });
      onToast('error', msg);
      return;
    }
    try {
      const rawText = await file.text();
      const extracted = extractTokenFromSecretPhp(rawText);
      if (!extracted) {
        const msg =
          'Token tidak ditemukan di dalam file. Pastikan file berisi format: return \'TOKEN_MIN_16_KARAKTER\';';
        setHostingerPingFeedback({ ok: false, text: msg });
        onToast('error', msg);
        return;
      }
      setDraft((prev) => ({ ...prev, hostingerUploadSecret: extracted }));
      setDirty(true);
      if (String(draft.hostingerUploadEndpointUrl || '').trim()) {
        await handleUploadHostingerSecretToServer(extracted);
      } else {
        setHostingerPingFeedback({
          ok: true,
          text: 'Token dari file berhasil dibaca. Isi URL Endpoint Server Resmi lalu klik "Upload aha-secret.php ke Server".',
        });
        onToast('success', 'Token berhasil dibaca dari file aha-secret.php.');
      }
    } catch {
      const msg = 'Gagal membaca file aha-secret.php yang dipilih.';
      setHostingerPingFeedback({ ok: false, text: msg });
      onToast('error', msg);
    }
  };

  const handleDownloadHostingerScript = () => {
    const existingToken = String(draft.hostingerUploadSecret || '').trim();
    const tokenToUse = isValidHostingerToken(existingToken)
      ? existingToken
      : generateHostingerUploadSecret();
    const nextCfg: SiteConfig = {
      ...draft,
      hostingerUploadSecret: tokenToUse,
    };
    setDraft(nextCfg);
    saveSiteConfig(nextCfg);
    void syncSiteConfigToSpreadsheet(nextCfg);
    downloadHostingerPhpUploader(tokenToUse);
    setHostingerPingFeedback({
      ok: true,
      text: 'File aha-upload.php diunduh beserta token rahasia baru. Unggah ke File Manager server (public_html/modul/), lalu tempel URL HTTPS-nya di bawah.',
    });
    onToast('success', 'Skrip uploader aha-upload.php berhasil diunduh.');
  };

  const handleRegenerateHostingerToken = () => {
    const savedBefore = String(liveConfig.hostingerUploadSecret || '').trim();
    if (savedBefore && !previousServerToken) {
      setPreviousServerToken(savedBefore);
    }
    const newToken = generateHostingerUploadSecret();
    setDraft((prev) => ({ ...prev, hostingerUploadSecret: newToken }));
    setDirty(true);
    setShowOldTokenInput(true);
    setHostingerPingFeedback({
      ok: true,
      text: 'Token baru dibuat. Klik "Upload aha-secret.php ke Server" untuk langsung memperbarui token di server, atau klik "Unduh aha-secret.php" untuk unggah manual.',
    });
    onToast('success', 'Token rahasia Server Resmi baru dibuat.');
  };

  const handleTestHostingerConnection = async () => {
    const endpoint = String(draft.hostingerUploadEndpointUrl || '').trim();
    const token = String(draft.hostingerUploadSecret || '').trim();
    setTestingHostinger(true);
    setHostingerPingFeedback(null);
    try {
      const res = await pingHostingerUploader(endpoint, token);
      if (res.success) {
        const nextCfg: SiteConfig = {
          ...draft,
          defaultHostingerBaseUrl: res.baseUrl || draft.defaultHostingerBaseUrl,
        };
        setDraft(nextCfg);
        setPreviousServerToken(token);
        setShowOldTokenInput(false);
        saveSiteConfig(nextCfg);
        void syncSiteConfigToSpreadsheet(nextCfg);
        const sourceNote = formatSecretSourceLabel(res.secretSource);
        setHostingerPingFeedback({
          ok: true,
          text: `${res.message || 'Koneksi Server Resmi aktif.'}${res.baseUrl ? ` Link Base otomatis diisi: ${res.baseUrl}.` : ''}${sourceNote ? ` ${sourceNote}` : ''}`,
        });
        onToast('success', 'Koneksi Server Resmi berhasil & Link Base otomatis terisi.');
      } else {
        setHostingerPingFeedback({
          ok: false,
          text: res.message || 'Gagal terhubung ke endpoint Server Resmi.',
        });
        onToast('error', res.message || 'Gagal terhubung ke endpoint Server Resmi.');
      }
    } finally {
      setTestingHostinger(false);
    }
  };

  const handleAutoGenerateAndUploadLinks = async (target: 'both' | 'drive' | 'hostinger') => {
    setAutoUploadingTarget(target);
    setAutoUploadResult(null);
    setAutoUploadProgress('Memulai proses...');
    try {
      const preparedConfig: SiteConfig = {
        ...draft,
        hostingerUploadSecret:
          String(draft.hostingerUploadSecret || '').trim() || generateHostingerUploadSecret(),
      };
      const result = await generateAndAutoUploadCatalogModules({
        siteConfig: preparedConfig,
        targets: {
          drive: target === 'both' || target === 'drive',
          hostinger: target === 'both' || target === 'hostinger',
        },
        onProgress: (txt) => setAutoUploadProgress(txt),
      });
      setAutoUploadResult(result);

      const nextCfg: SiteConfig = {
        ...preparedConfig,
        defaultModuleFileBaseUrl: result.driveFolderUrl || preparedConfig.defaultModuleFileBaseUrl,
        defaultHostingerBaseUrl: result.hostingerBaseUrl || preparedConfig.defaultHostingerBaseUrl,
      };
      setDraft(nextCfg);
      if (result.driveFolderUrl || result.hostingerBaseUrl) {
        saveSiteConfig(nextCfg);
        await syncSiteConfigToSpreadsheet(nextCfg);
        setDirty(false);
      }

      if (result.errors.length === 0 && (result.driveFiles.length > 0 || result.hostingerFiles.length > 0)) {
        onToast(
          'success',
          `Berhasil upload ${result.generatedCount} file .xlsm & mengisi link otomatis.`
        );
      } else if (result.driveFiles.length > 0 || result.hostingerFiles.length > 0) {
        onToast(
          'success',
          'Sebagian upload selesai & link terisi otomatis. Periksa catatan di kotak hasil.'
        );
      } else {
        onToast('error', result.errors[0] || 'Belum ada file yang berhasil diunggah.');
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      setAutoUploadResult({
        driveFolderUrl: '',
        driveFiles: [],
        hostingerBaseUrl: '',
        hostingerFiles: [],
        errors: [msg],
        generatedCount: 0,
      });
      onToast('error', msg);
    } finally {
      setAutoUploadingTarget(null);
      setAutoUploadProgress('');
    }
  };

  const detectedFolderId = extractGoogleDriveFolderId(draft.defaultModuleFileBaseUrl || '');
  const inputClass =
    'min-h-[42px] w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-emerald-700 focus:outline-none focus:ring-2 focus:ring-emerald-700/20 dark:border-emerald-800 dark:bg-[#031A12] dark:text-white';
  const labelClass = 'block text-xs font-semibold text-slate-700 dark:text-emerald-100';

  const modeCards: {
    id: DeliveryModeOption;
    title: string;
    desc: string;
    icon: React.ReactNode;
  }[] = [
    {
      id: 'attach',
      title: 'File Excel Langsung (.xlsm)',
      desc: 'Melampirkan workbook Excel VBA langsung ke email pembeli.',
      icon: <FileSpreadsheet className="h-4 w-4" />,
    },
    {
      id: 'drive',
      title: 'Link Google Drive Admin',
      desc: 'Mengirim tautan unduhan resmi Google Drive (aman dari filter antivirus Gmail).',
      icon: <HardDrive className="h-4 w-4" />,
    },
    {
      id: 'hostinger',
      title: 'Link Server Resmi / Hosting Sendiri',
      desc: 'Mengirim tautan unduhan langsung dari hosting/domain milik Anda sendiri.',
      icon: <Server className="h-4 w-4" />,
    },
  ];

  return (
    <section className="space-y-6">
      {/* Header + Tombol Simpan */}
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-slate-200 bg-white/95 p-5 backdrop-blur-md dark:border-emerald-900/70 dark:bg-[#062117]/95">
        <div className="flex items-start gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-900 text-white dark:bg-emerald-700">
            <Send className="h-5 w-5" />
          </div>
          <div>
            <h2 className="text-base font-bold text-slate-900 dark:text-white">
              Metode Default &amp; Link Pengiriman File
            </h2>
            <p className="mt-0.5 text-xs text-slate-600 dark:text-emerald-200/75">
              Atur metode default pengiriman Excel (.xlsm) saat konfirmasi pesanan beserta link Google Drive Admin, Server Resmi, dan koneksi upload otomatis.
            </p>
          </div>
        </div>

        <button
          type="button"
          disabled={saving}
          onClick={() => void handleSave()}
          className={`inline-flex min-h-[42px] items-center gap-2 rounded-lg px-4 py-2 text-xs font-semibold text-white transition-colors disabled:opacity-60 ${
            dirty
              ? 'bg-emerald-700 shadow-sm hover:bg-emerald-600'
              : 'bg-[#064E3B] hover:bg-[#065F46]'
          }`}
        >
          {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
          <span>{dirty ? 'Simpan Perubahan' : 'Simpan Pengaturan'}</span>
        </button>
      </div>

      {/* Pilihan Metode Default (Multi-Pilih) */}
      <div className="rounded-xl border border-slate-200 bg-white/95 p-5 backdrop-blur-md dark:border-emerald-900/70 dark:bg-[#062117]/95">
        <h3 className="text-sm font-bold text-slate-900 dark:text-white">
          1. Metode Default Pengiriman (Bisa Pilih Lebih dari 1)
        </h3>
        <p className="mt-1 text-xs text-slate-500 dark:text-emerald-200/70">
          Opsi yang dicentang akan otomatis terpilih saat Anda membuka jendela <strong>Konfirmasi &amp; Terbitkan Lisensi</strong> di halaman Pesanan.
        </p>

        <div className="mt-4 grid grid-cols-1 gap-3 md:grid-cols-3">
          {modeCards.map((card) => {
            const active = selectedModes.includes(card.id);
            return (
              <label
                key={card.id}
                className={`flex cursor-pointer items-start gap-3 rounded-xl border p-4 transition-colors ${
                  active
                    ? 'border-emerald-700 bg-emerald-50/90 text-emerald-950 dark:border-emerald-500 dark:bg-emerald-950/70 dark:text-white'
                    : 'border-slate-200 bg-slate-50/60 text-slate-700 hover:bg-slate-100 dark:border-emerald-900/60 dark:bg-[#031A12]/60 dark:text-emerald-100/80'
                }`}
              >
                <input
                  type="checkbox"
                  checked={active}
                  onChange={() => toggleDefaultMode(card.id)}
                  className="mt-0.5 h-4 w-4 shrink-0 rounded accent-emerald-700"
                />
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5 text-xs font-bold">
                    <span className={active ? 'text-emerald-700 dark:text-emerald-300' : 'text-slate-500'}>
                      {card.icon}
                    </span>
                    <span>{card.title}</span>
                  </div>
                  <p className="mt-1 text-[11px] leading-relaxed opacity-80">{card.desc}</p>
                </div>
              </label>
            );
          })}
        </div>
      </div>

      {/* Link Base Google Drive & Hostinger */}
      <div className="rounded-xl border border-slate-200 bg-white/95 p-5 backdrop-blur-md dark:border-emerald-900/70 dark:bg-[#062117]/95">
        <h3 className="text-sm font-bold text-slate-900 dark:text-white">
          2. Link Base Folder Penyimpanan Modul
        </h3>
        <p className="mt-1 text-xs text-slate-500 dark:text-emerald-200/70">
          URL folder di bawah hanya menjadi <strong>lokasi penyimpanan upload admin</strong> (tidak pernah dikirim ke pembeli). Saat konfirmasi pesanan, pembeli hanya menerima <strong>link langsung file yang dibeli saja</strong>.
        </p>

        <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-2">
          <div>
            <label className={labelClass}>Link Base Folder Google Drive Admin (Penyimpanan)</label>
            <input
              type="url"
              value={draft.defaultModuleFileBaseUrl}
              onChange={(e) => updateField('defaultModuleFileBaseUrl', e.target.value)}
              placeholder="https://drive.google.com/drive/folders/1abcXYZ...?usp=drive_link"
              className={`${inputClass} mt-1.5 font-mono text-xs`}
            />
            {detectedFolderId ? (
              <p className="mt-1.5 text-[11px] font-medium text-emerald-700 dark:text-emerald-300">
                ID Folder terdeteksi:{' '}
                <code className="rounded bg-emerald-100 px-1.5 py-0.5 font-mono font-bold text-emerald-950 dark:bg-emerald-900/70 dark:text-emerald-100">
                  {detectedFolderId}
                </code>{' '}
                (Pastikan akses folder di Google Drive diatur <strong>Restricted / Terbatas</strong>; sistem hanya membuka akses link pada file yang dibeli).
              </p>
            ) : String(draft.defaultModuleFileBaseUrl || '').trim() ? (
              <p className="mt-1.5 text-[11px] text-amber-700 dark:text-amber-300">
                ID Folder belum terdeteksi. Gunakan link asli hasil salin dari Google Drive (mengandung kode ID panjang setelah <code className="font-mono">/folders/</code>).
              </p>
            ) : (
              <p className="mt-1.5 text-[11px] text-slate-500 dark:text-emerald-200/60">
                Tempel link folder Google Drive Anda. Jika kosong, sistem membuat folder privat baru otomatis saat upload.
              </p>
            )}
          </div>

          <div>
            <label className={labelClass}>Link Base Folder Server Resmi / Hosting (Penyimpanan)</label>
            <input
              type="url"
              value={draft.defaultHostingerBaseUrl || ''}
              onChange={(e) => updateField('defaultHostingerBaseUrl', e.target.value)}
              placeholder="https://domainanda.com/modul-excel/"
              className={`${inputClass} mt-1.5 font-mono text-xs`}
            />
            <p className="mt-1.5 text-[11px] text-slate-500 dark:text-emerald-200/60">
              Folder server tujuan upload. Link yang dikirim ke email pembeli selalu mengarah langsung ke file <code className="font-mono">.xlsm</code> yang dibeli (bukan folder).
            </p>
          </div>
        </div>
      </div>

      {/* Buat Link Otomatis & Upload Massal Katalog */}
      <div className="space-y-4 rounded-xl border border-emerald-200 bg-emerald-50/50 p-5 dark:border-emerald-800 dark:bg-[#062117]/95">
        <div>
          <h3 className="flex items-center gap-2 text-sm font-bold text-emerald-950 dark:text-emerald-100">
            <CloudUpload className="h-4 w-4 text-emerald-700 dark:text-emerald-400" />
            <span>3. Buat Link Otomatis &amp; Upload File Excel (.xlsm)</span>
          </h3>
          <p className="mt-1 text-xs text-slate-600 dark:text-emerald-200/75">
            Otomatis membuat file <code className="font-mono">.xlsm</code> terbaru dari katalog aktif, mengunggahnya ke Google Drive Admin dan/atau Server Resmi, lalu langsung mengisi &amp; menyimpan kedua link base di atas.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            disabled={autoUploadingTarget !== null}
            onClick={() => void handleAutoGenerateAndUploadLinks('both')}
            className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg bg-emerald-800 px-4 py-2 text-xs font-semibold text-white shadow-sm hover:bg-emerald-700 disabled:opacity-50"
          >
            {autoUploadingTarget === 'both' ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Link2 className="h-4 w-4" />
            )}
            <span>
              {autoUploadingTarget === 'both'
                ? 'Mengunggah...'
                : 'Buat Link Otomatis & Upload (Drive + Server Resmi)'}
            </span>
          </button>

          <button
            type="button"
            disabled={autoUploadingTarget !== null}
            onClick={() => void handleAutoGenerateAndUploadLinks('drive')}
            className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border border-emerald-300 bg-white px-3.5 py-2 text-xs font-semibold text-emerald-900 hover:bg-emerald-100 disabled:opacity-50 dark:border-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-200"
          >
            {autoUploadingTarget === 'drive' ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <CloudUpload className="h-3.5 w-3.5" />
            )}
            <span>Upload Google Drive Saja</span>
          </button>

          <button
            type="button"
            disabled={autoUploadingTarget !== null}
            onClick={() => void handleAutoGenerateAndUploadLinks('hostinger')}
            className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border border-emerald-300 bg-white px-3.5 py-2 text-xs font-semibold text-emerald-900 hover:bg-emerald-100 disabled:opacity-50 dark:border-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-200"
          >
            {autoUploadingTarget === 'hostinger' ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <Server className="h-3.5 w-3.5" />
            )}
            <span>Upload Server Resmi Saja</span>
          </button>
        </div>

        {autoUploadProgress && (
          <div className="flex items-center gap-2 rounded-lg border border-emerald-200 bg-white px-3 py-2 text-xs font-medium text-emerald-900 dark:border-emerald-800 dark:bg-emerald-950/50 dark:text-emerald-100">
            <Loader2 className="h-3.5 w-3.5 shrink-0 animate-spin" />
            <span>{autoUploadProgress}</span>
          </div>
        )}

        {autoUploadResult && (
          <div className="space-y-2 rounded-lg border border-slate-200 bg-white p-3.5 text-xs dark:border-emerald-800/80 dark:bg-[#041710]">
            {autoUploadResult.driveFolderUrl && (
              <div className="text-emerald-900 dark:text-emerald-200">
                <span className="font-bold">Google Drive Admin berhasil:</span>{' '}
                <a
                  href={autoUploadResult.driveFolderUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="break-all font-mono underline"
                >
                  {autoUploadResult.driveFolderUrl}
                </a>
                {autoUploadResult.driveFiles.length > 0 && (
                  <span className="ml-1 opacity-80">
                    ({autoUploadResult.driveFiles.length} file .xlsm terunggah)
                  </span>
                )}
              </div>
            )}
            {autoUploadResult.hostingerBaseUrl && (
              <div className="text-emerald-900 dark:text-emerald-200">
                <span className="font-bold">Server Resmi berhasil:</span>{' '}
                <a
                  href={autoUploadResult.hostingerBaseUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="break-all font-mono underline"
                >
                  {autoUploadResult.hostingerBaseUrl}
                </a>
                {autoUploadResult.hostingerFiles.length > 0 && (
                  <span className="ml-1 opacity-80">
                    ({autoUploadResult.hostingerFiles.length} file .xlsm terunggah)
                  </span>
                )}
              </div>
            )}
            {autoUploadResult.errors.map((errMsg, idx) => (
              <p
                key={idx}
                className="rounded border border-amber-300 bg-amber-50 px-2.5 py-1.5 text-amber-950 dark:border-amber-700/80 dark:bg-amber-950/40 dark:text-amber-200"
              >
                {errMsg}
              </p>
            ))}
          </div>
        )}

        {/* Pengaturan Koneksi Hostinger (Sekali Pasang) */}
        <div className="space-y-3 border-t border-emerald-200/80 pt-4 dark:border-emerald-800/70">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="flex items-center gap-1.5 text-xs font-bold text-slate-800 dark:text-emerald-100">
              <Server className="h-4 w-4 text-emerald-700 dark:text-emerald-400" />
              <span>Koneksi Upload Otomatis Server Resmi (Sekali Pasang)</span>
            </p>
            <div className="flex flex-wrap gap-2">
              <input
                ref={secretFileInputRef}
                type="file"
                accept=".php,.txt"
                onChange={(e) => void handleSelectLocalSecretFile(e)}
                className="hidden"
              />
              <button
                type="button"
                onClick={handleDownloadHostingerScript}
                className="inline-flex min-h-[34px] items-center gap-1.5 rounded-lg border border-emerald-300 bg-white px-3 text-xs font-semibold text-emerald-900 hover:bg-emerald-50 dark:border-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-200"
              >
                <Download className="h-3.5 w-3.5" />
                <span>Unduh aha-upload.php</span>
              </button>
              <button
                type="button"
                onClick={handleDownloadHostingerSecret}
                className="inline-flex min-h-[34px] items-center gap-1.5 rounded-lg border border-emerald-300 bg-white px-3 text-xs font-semibold text-emerald-900 hover:bg-emerald-50 dark:border-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-200"
              >
                <FileKey2 className="h-3.5 w-3.5" />
                <span>Unduh aha-secret.php</span>
              </button>
              <button
                type="button"
                disabled={uploadingSecret}
                onClick={() => void handleUploadHostingerSecretToServer()}
                className="inline-flex min-h-[34px] items-center gap-1.5 rounded-lg bg-emerald-800 px-3 text-xs font-semibold text-white hover:bg-emerald-700 disabled:opacity-50"
              >
                {uploadingSecret ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <Upload className="h-3.5 w-3.5" />
                )}
                <span>{uploadingSecret ? 'Mengunggah...' : 'Upload aha-secret.php ke Server'}</span>
              </button>
              <button
                type="button"
                disabled={uploadingSecret}
                onClick={() => secretFileInputRef.current?.click()}
                className="inline-flex min-h-[34px] items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50 dark:border-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-200"
              >
                <Upload className="h-3.5 w-3.5" />
                <span>Pilih File aha-secret.php</span>
              </button>
              <button
                type="button"
                disabled={testingHostinger}
                onClick={() => void handleTestHostingerConnection()}
                className="inline-flex min-h-[34px] items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50 dark:border-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-200"
              >
                {testingHostinger ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <CheckCircle2 className="h-3.5 w-3.5" />
                )}
                <span>Uji Koneksi</span>
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
            <div>
              <label className="block text-[11px] font-semibold text-slate-700 dark:text-emerald-200">
                URL Endpoint Upload Server Resmi (HTTPS)
              </label>
              <input
                type="url"
                value={draft.hostingerUploadEndpointUrl || ''}
                onChange={(e) => updateField('hostingerUploadEndpointUrl', e.target.value)}
                placeholder="https://aha-mathlab.com/modul/aha-upload"
                className={`${inputClass} mt-1 font-mono text-xs`}
              />
            </div>

            <div>
              <label className="block text-[11px] font-semibold text-slate-700 dark:text-emerald-200">
                Token Rahasia Server Resmi (Khusus Admin)
              </label>
              <div className="mt-1 flex items-center gap-1.5">
                <input
                  type={showHostingerToken ? 'text' : 'password'}
                  value={draft.hostingerUploadSecret || ''}
                  onChange={(e) => updateField('hostingerUploadSecret', e.target.value)}
                  placeholder="Otomatis dibuat saat unduh aha-upload.php / aha-secret.php"
                  className={`${inputClass} flex-1 font-mono text-xs`}
                />
                <button
                  type="button"
                  onClick={() => setShowHostingerToken((v) => !v)}
                  title={showHostingerToken ? 'Sembunyikan token' : 'Lihat token'}
                  className="inline-flex h-[42px] w-[42px] shrink-0 items-center justify-center rounded-lg border border-slate-300 bg-white text-slate-700 hover:bg-slate-50 dark:border-emerald-800 dark:bg-emerald-950 dark:text-emerald-200"
                >
                  {showHostingerToken ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
                <button
                  type="button"
                  onClick={handleRegenerateHostingerToken}
                  title="Buat token baru"
                  className="inline-flex h-[42px] w-[42px] shrink-0 items-center justify-center rounded-lg border border-slate-300 bg-white text-slate-700 hover:bg-slate-50 dark:border-emerald-800 dark:bg-emerald-950 dark:text-emerald-200"
                >
                  <RotateCcw className="h-4 w-4" />
                </button>
              </div>
            </div>
          </div>

          {showOldTokenInput && (
            <div className="rounded-lg border border-amber-200 bg-amber-50/70 p-3 dark:border-amber-800/70 dark:bg-amber-950/30">
              <label className="block text-[11px] font-semibold text-amber-950 dark:text-amber-200">
                Token Lama Aktif di Server (untuk otorisasi saat mengganti aha-secret.php)
              </label>
              <input
                type={showHostingerToken ? 'text' : 'password'}
                value={previousServerToken}
                onChange={(e) => setPreviousServerToken(e.target.value)}
                placeholder="Tempel token yang saat ini sedang aktif di server"
                className={`${inputClass} mt-1 font-mono text-xs`}
              />
            </div>
          )}

          {hostingerPingFeedback && (
            <p
              className={`rounded-lg border px-3 py-2 text-xs ${
                hostingerPingFeedback.ok
                  ? 'border-emerald-300 bg-emerald-50 text-emerald-900 dark:border-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-200'
                  : 'border-red-300 bg-red-50 text-red-900 dark:border-red-700 dark:bg-red-950/60 dark:text-red-200'
              }`}
            >
              {hostingerPingFeedback.text}
            </p>
          )}

          <p className="text-[11px] text-slate-500 dark:text-emerald-200/65">
            <strong>Catatan Google Drive:</strong> Pastikan <code className="font-mono">Code.gs</code> terbaru sudah disalin ke Apps Script, jalankan fungsi <code className="font-mono">authorizeDriveAccess</code> untuk menyetujui izin Google Drive, lalu klik <em>Deploy &gt; New Version</em>.{' '}
            <strong>Catatan Server Web App (Node.js):</strong> Tidak perlu file PHP. Tambahkan <code className="font-mono">AHA_UPLOAD_SECRET</code> pada pengaturan <em>Variabel environment</em> server dengan nilai sama seperti Token Rahasia di atas, lalu Redeploy dan isi URL endpoint <code className="font-mono">https://domainanda.com/modul/aha-upload</code>. (File <code className="font-mono">aha-upload.php</code> &amp; <code className="font-mono">aha-secret.php</code> hanya untuk hosting PHP/Apache klasik.)
          </p>
        </div>
      </div>
    </section>
  );
};
