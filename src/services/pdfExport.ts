import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import { APP_VERSION, VERSION_HISTORY } from '../data/versionHistory';
import {
  formatOrderDurationLabel,
  type ActivityLog,
  type LicenseItem,
  type PurchaseOrder,
  type RolePermissionsMap,
} from '../types/license';
import {
  DEFAULT_GAS_URL,
  DEFAULT_ROLE_PERMISSIONS,
  DEFAULT_SPREADSHEET_URL,
  formatNowTimestamp,
  formatTodayDate,
} from './licenseApi';
import {
  formatSellableModulesFullSummary,
  formatSellableModulesShortSummary,
} from '../components/LabAccessMatrix';

function formatLabsShortSummary(item: LicenseItem): string {
  return formatSellableModulesShortSummary(item);
}

function formatLabsFullSummary(item: LicenseItem): string {
  return formatSellableModulesFullSummary(item);
}

function addDocumentHeader(
  doc: jsPDF,
  title: string,
  subtitle: string
): number {
  const pageWidth = doc.internal.pageSize.getWidth();
  doc.setFillColor(6, 78, 59); // Dark Green #064E3B
  doc.rect(0, 0, pageWidth, 26, 'F');

  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(14);
  doc.text('AHA MATH LAB — Where Math Comes Alive', 14, 11);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  doc.setTextColor(167, 243, 208); // Emerald-200
  doc.text(title, 14, 18);

  doc.setTextColor(203, 213, 225);
  doc.setFontSize(8);
  doc.text(`Dicetak: ${formatNowTimestamp()}`, pageWidth - 14, 11, { align: 'right' });
  doc.text(subtitle, pageWidth - 14, 18, { align: 'right' });

  doc.setTextColor(15, 23, 42);
  return 34;
}

function drawPdfScreenshotCard(
  doc: jsPDF,
  x: number,
  y: number,
  w: number,
  h: number,
  variant: 'login' | 'dashboard' | 'bulk' | 'users' | 'database' | 'lab',
  label: string,
  caption: string
): void {
  // Frame luar kartu tangkapan layar
  doc.setFillColor(248, 250, 252);
  doc.setDrawColor(203, 213, 225);
  doc.roundedRect(x, y, w, h, 2, 2, 'FD');

  // Header window kecil
  doc.setFillColor(6, 78, 59);
  doc.rect(x, y, w, 7, 'F');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(7);
  doc.setTextColor(255, 255, 255);
  doc.text(label, x + 3, y + 4.8);

  const bx = x + 3;
  const by = y + 9.5;
  const bw = w - 6;

  if (variant === 'login') {
    doc.setFillColor(3, 26, 18);
    doc.roundedRect(bx, by, bw * 0.42, 24, 1, 1, 'F');
    doc.setTextColor(110, 231, 183);
    doc.setFontSize(6.5);
    doc.text('AHA MATH LAB', bx + 2, by + 6);
    doc.setTextColor(226, 232, 240);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(5.5);
    doc.text('Status: Terhubung Sheets', bx + 2, by + 12);
    doc.text('Sync Otomatis: 1 Menit', bx + 2, by + 16);

    doc.setFillColor(255, 255, 255);
    doc.setDrawColor(203, 213, 225);
    doc.roundedRect(bx + bw * 0.45, by, bw * 0.55, 24, 1, 1, 'FD');
    doc.setTextColor(15, 23, 42);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(6);
    doc.text('Masuk Dashboard', bx + bw * 0.45 + 2, by + 5);
    doc.setFillColor(241, 245, 249);
    doc.rect(bx + bw * 0.45 + 2, by + 7, bw * 0.55 - 4, 4, 'F');
    doc.rect(bx + bw * 0.45 + 2, by + 12.5, bw * 0.55 - 4, 4, 'F');
    doc.setFillColor(6, 78, 59);
    doc.rect(bx + bw * 0.45 + 2, by + 18, bw * 0.34, 4.5, 'F');
    doc.setTextColor(255, 255, 255);
    doc.setFontSize(5);
    doc.text('Login', bx + bw * 0.45 + 6, by + 21);
  } else if (variant === 'dashboard') {
    // 4 KPI mini cards
    const kpiW = (bw - 4.5) / 4;
    ['Total: 48', 'Aktif: 42', '2/2: 19', 'Sync: 60s'].forEach((t, i) => {
      doc.setFillColor(255, 255, 255);
      doc.setDrawColor(226, 232, 240);
      doc.rect(bx + i * (kpiW + 1.5), by, kpiW, 6.5, 'FD');
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(5.5);
      doc.setTextColor(15, 23, 42);
      doc.text(t, bx + i * (kpiW + 1.5) + 1.5, by + 4.3);
    });
    // Chart bar + Table
    doc.setFillColor(255, 255, 255);
    doc.rect(bx, by + 8, bw * 0.4, 16, 'FD');
    [4, 7, 6, 10, 8, 12].forEach((barH, idx) => {
      doc.setFillColor(6, 95, 70);
      doc.rect(bx + 2.5 + idx * 4.5, by + 22 - barH, 3, barH, 'F');
    });
    doc.setFillColor(255, 255, 255);
    doc.rect(bx + bw * 0.43, by + 8, bw * 0.57, 16, 'FD');
    doc.setFont('courier', 'bold');
    doc.setFontSize(5.5);
    doc.setTextColor(15, 23, 42);
    doc.text('AHA111-9F2K-88Q1  [Aktif 2/2]', bx + bw * 0.43 + 2, by + 13);
    doc.text('AHA116-4M7P-21X9  [Aktif 1/2]', bx + bw * 0.43 + 2, by + 18);
    doc.text('AHA111-7C1D-33R4  [Aktif 0/2]', bx + bw * 0.43 + 2, by + 22.5);
  } else if (variant === 'bulk') {
    doc.setFillColor(236, 253, 245);
    doc.rect(bx, by, bw, 5, 'F');
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(6);
    doc.setTextColor(6, 78, 59);
    doc.text('Bulk Generator (1-50)  |  Import CSV / Excel (.xlsx)', bx + 2, by + 3.5);
    doc.setFillColor(255, 255, 255);
    doc.setDrawColor(203, 213, 225);
    doc.rect(bx, by + 6.5, bw, 17.5, 'FD');
    doc.setFont('courier', 'normal');
    doc.setFontSize(5.5);
    doc.setTextColor(30, 41, 59);
    doc.text('01 | AHA111-7K2M-90P1 | SMA Negeri 1    | Siap', bx + 2, by + 11);
    doc.text('02 | AHA116-8B4Q-12Z7 | SMK Matematika  | Siap', bx + 2, by + 15.5);
    doc.text('03 | AHA111-3N9W-55T2 | Bimbel Cerdas   | Siap', bx + 2, by + 20);
  } else if (variant === 'users') {
    doc.setFillColor(255, 255, 255);
    doc.setDrawColor(203, 213, 225);
    doc.rect(bx, by, bw * 0.48, 24, 'FD');
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(6);
    doc.setTextColor(15, 23, 42);
    doc.text('Akun Pengguna', bx + 2, by + 5);
    doc.setFont('courier', 'normal');
    doc.setFontSize(5.5);
    doc.text('superadmin [Login][Reset]', bx + 2, by + 11);
    doc.text('admin      [Login][Reset]', bx + 2, by + 17);

    doc.setFillColor(255, 255, 255);
    doc.rect(bx + bw * 0.51, by, bw * 0.49, 24, 'FD');
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(6);
    doc.text('Matriks Hak Akses Role', bx + bw * 0.51 + 2, by + 5);
    doc.setFont('courier', 'normal');
    doc.setFontSize(5.2);
    doc.text('Pembelian/Bukti: [v] | [v]', bx + bw * 0.51 + 2, by + 11);
    doc.text('Database & GS  : [v] | [ ]', bx + bw * 0.51 + 2, by + 16);
    doc.text('Bulk Import    : [v] | [v]', bx + bw * 0.51 + 2, by + 21);
  } else if (variant === 'database') {
    doc.setFillColor(236, 253, 245);
    doc.setDrawColor(167, 243, 208);
    doc.rect(bx, by, bw, 5.5, 'FD');
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(5.2);
    doc.setTextColor(6, 95, 70);
    doc.text('9 Tab: Lisensi, Pembelian(25), Log, Admin, Pengaturan, Ref, Prefix, Bayar, Chat', bx + 1.5, by + 3.8);

    doc.setFillColor(15, 23, 42);
    doc.rect(bx, by + 7, bw, 17, 'F');
    doc.setFont('courier', 'bold');
    doc.setFontSize(5.5);
    doc.setTextColor(110, 231, 183);
    doc.text(`Code.gs (${APP_VERSION}) · Offline 7 Hari, Promo & Security`, bx + 2, by + 12);
    doc.setTextColor(226, 232, 240);
    doc.setFont('courier', 'normal');
    doc.text('Tab Lisensi(16) + Pembelian(30) + Reminder Otomatis', bx + 2, by + 16.5);
    doc.text('Template_Kosong_Database_AHA_MATH_LAB_v2.11.xlsx', bx + 2, by + 20.5);
  } else {
    const labs = [
      'Template.xlsx',
      'Upload Excel',
      'Lossless OOXML',
      'Mod_AHA_Sheet',
      'Mod_AHA_Gate',
      'HTML5 Gate 2Tab',
      'Logo Resmi',
      'Baris 22+ Utuh',
      'Hapus Default',
    ];
    const cw = (bw - 3) / 3;
    labs.forEach((name, idx) => {
      const col = idx % 3;
      const row = Math.floor(idx / 3);
      doc.setFillColor(idx < 3 ? 236 : 255, idx < 3 ? 253 : 255, idx < 3 ? 245 : 255);
      doc.setDrawColor(idx < 3 ? 6 : 203, idx < 3 ? 78 : 213, idx < 3 ? 59 : 225);
      doc.rect(bx + col * (cw + 1.5), by + row * 6, cw, 5, 'FD');
      doc.setFont('courier', 'bold');
      doc.setFontSize(4.6);
      doc.setTextColor(15, 23, 42);
      doc.text(name, bx + col * (cw + 1.5) + 1.2, by + row * 6 + 3.5);
    });
    doc.setFillColor(6, 78, 59);
    doc.rect(bx, by + 19, bw * 0.48, 5, 'F');
    doc.setFillColor(180, 83, 9);
    doc.rect(bx + bw * 0.52, by + 19, bw * 0.48, 5, 'F');
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(5);
    doc.setTextColor(255, 255, 255);
    doc.text('Download Excel (.xlsm)', bx + 2, by + 22.3);
    doc.text('Mode Edit Admin (.xlsm)', bx + bw * 0.52 + 2, by + 22.3);
  }

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(6.5);
  doc.setTextColor(71, 85, 105);
  const capLines = doc.splitTextToSize(caption, bw);
  doc.text(capLines, bx, y + 36.5);
}

export function exportLicensesReportPdf(
  licenses: LicenseItem[],
  label = 'Laporan Daftar Lisensi'
): void {
  const doc = new jsPDF({ orientation: 'landscape', unit: 'mm', format: 'a4' });
  const startY = addDocumentHeader(
    doc,
    label,
    `Total Data: ${licenses.length} Lisensi`
  );

  const aktifCount = licenses.filter((l) => l.status === 'Aktif').length;
  const fullCount = licenses.filter((l) => Boolean(l.slot_1_id && l.slot_2_id)).length;

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9);
  doc.text(
    `Ringkasan: Total ${licenses.length} Lisensi  |  Aktif: ${aktifCount}  |  Penuh (2/2): ${fullCount}  |  Nonaktif: ${
      licenses.length - aktifCount
    }`,
    14,
    startY
  );

  const rows = licenses.map((l, idx) => {
    const slotCount = (l.slot_1_id ? 1 : 0) + (l.slot_2_id ? 1 : 0);
    return [
      String(idx + 1),
      l.license_key,
      l.nama_klien,
      l.status,
      formatLabsShortSummary(l),
      l.expired_date || 'Selamanya',
      `${slotCount}/2`,
      l.slot_1_id ? `${l.slot_1_id}\n${l.slot_1_info}` : '-',
      l.slot_2_id ? `${l.slot_2_id}\n${l.slot_2_info}` : '-',
      l.last_seen || '-',
    ];
  });

  autoTable(doc, {
    startY: startY + 5,
    head: [
      [
        'No',
        'Kode Lisensi',
        'Nama Klien',
        'Status',
        'Modul LAB Aktif',
        'Berlaku s/d',
        'Slot',
        'Perangkat Slot 1',
        'Perangkat Slot 2',
        'Terakhir Aktif',
      ],
    ],
    body: rows,
    styles: {
      fontSize: 7.2,
      cellPadding: 2.2,
      overflow: 'linebreak',
      textColor: [30, 41, 59],
    },
    headStyles: {
      fillColor: [6, 78, 59],
      textColor: [255, 255, 255],
      fontStyle: 'bold',
    },
    alternateRowStyles: {
      fillColor: [248, 250, 252],
    },
    columnStyles: {
      0: { cellWidth: 9, halign: 'center' },
      1: { cellWidth: 30, fontStyle: 'bold' },
      3: { cellWidth: 16 },
      4: { cellWidth: 34 },
      5: { cellWidth: 20 },
      6: { cellWidth: 12, halign: 'center' },
    },
  });

  doc.save(`Laporan_Lisensi_AHA_MATH_LAB_${formatTodayDate()}.pdf`);
}

export function exportActivityLogsReportPdf(logs: ActivityLog[]): void {
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  const startY = addDocumentHeader(
    doc,
    'Laporan Riwayat Log Aktivitas Verifikasi',
    `Total Log: ${logs.length} Catatan`
  );

  const validCount = logs.filter((l) => l.hasil === 'VALID').length;
  const rejectedCount = logs.length - validCount;

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9);
  doc.text(
    `Ringkasan Log: Total ${logs.length}  |  VALID: ${validCount}  |  Ditolak / Lainnya: ${rejectedCount}`,
    14,
    startY
  );

  const rows = logs.map((log, idx) => [
    String(idx + 1),
    log.waktu,
    log.license_key,
    log.device_id,
    log.device_name || '-',
    log.hasil,
  ]);

  autoTable(doc, {
    startY: startY + 5,
    head: [['No', 'Waktu', 'Kode Lisensi', 'Device ID', 'Nama Perangkat', 'Hasil']],
    body: rows,
    styles: {
      fontSize: 8,
      cellPadding: 2.5,
      overflow: 'linebreak',
      textColor: [30, 41, 59],
    },
    headStyles: {
      fillColor: [15, 23, 42],
      textColor: [255, 255, 255],
      fontStyle: 'bold',
    },
    alternateRowStyles: {
      fillColor: [248, 250, 252],
    },
    columnStyles: {
      0: { cellWidth: 10, halign: 'center' },
      1: { cellWidth: 34 },
      2: { cellWidth: 32, fontStyle: 'bold' },
      5: { cellWidth: 28, fontStyle: 'bold' },
    },
  });

  doc.save(`Laporan_Log_Aktivitas_AHA_MATH_LAB_${formatTodayDate()}.pdf`);
}

function drawLicenseCardPage(doc: jsPDF, item: LicenseItem): void {
  const pageWidth = doc.internal.pageSize.getWidth();
  const margin = 16;
  const contentWidth = pageWidth - margin * 2;

  const yAfterHeader = addDocumentHeader(
    doc,
    'Sertifikat & Kartu Aktivasi Lisensi Perangkat',
    'Maksimal 2 Perangkat Aktif'
  );

  let y = yAfterHeader + 4;

  doc.setFillColor(236, 253, 245);
  doc.setDrawColor(110, 231, 183);
  doc.roundedRect(margin, y, contentWidth, 30, 3, 3, 'FD');

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9);
  doc.setTextColor(6, 78, 59);
  doc.text('KODE LISENSI RESMI AHA MATH LAB', pageWidth / 2, y + 9, { align: 'center' });

  doc.setFont('courier', 'bold');
  doc.setFontSize(22);
  doc.setTextColor(15, 23, 42);
  doc.text(item.license_key, pageWidth / 2, y + 21, { align: 'center' });

  y += 38;

  const usedSlots = (item.slot_1_id ? 1 : 0) + (item.slot_2_id ? 1 : 0);
  autoTable(doc, {
    startY: y,
    margin: { left: margin, right: margin },
    theme: 'grid',
    head: [['Informasi Lisensi', 'Detail']],
    body: [
      ['Nama Klien / Pengguna', item.nama_klien],
      ['Status Lisensi', item.status],
      ['Modul LAB Aktif', formatLabsFullSummary(item)],
      ['Masa Berlaku', item.expired_date ? `Berlaku hingga ${item.expired_date}` : 'Selamanya (Tanpa Batas Waktu)'],
      ['Kapasitas Perangkat', `${usedSlots} dari 2 Slot Perangkat Terpakai`],
      ['Perangkat Slot 1', item.slot_1_id ? `${item.slot_1_id} (${item.slot_1_info || '-'})` : 'Belum Terdaftar (Kosong)'],
      ['Perangkat Slot 2', item.slot_2_id ? `${item.slot_2_id} (${item.slot_2_info || '-'})` : 'Belum Terdaftar (Kosong)'],
      ['Aktivitas Terakhir', item.last_seen || 'Belum pernah digunakan'],
    ],
    styles: {
      fontSize: 9.5,
      cellPadding: 3.5,
      textColor: [30, 41, 59],
    },
    headStyles: {
      fillColor: [15, 23, 42],
      textColor: [255, 255, 255],
      fontStyle: 'bold',
    },
    columnStyles: {
      0: { cellWidth: 55, fontStyle: 'bold', fillColor: [248, 250, 252] },
    },
  });

  const finalY = (doc as unknown as { lastAutoTable?: { finalY?: number } }).lastAutoTable?.finalY || y + 80;
  const noteY = finalY + 12;

  doc.setDrawColor(226, 232, 240);
  doc.setFillColor(248, 250, 252);
  doc.roundedRect(margin, noteY, contentWidth, 34, 2, 2, 'FD');

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9.5);
  doc.setTextColor(15, 23, 42);
  doc.text('Petunjuk Aktivasi Perangkat Klien:', margin + 5, noteY + 8);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  doc.setTextColor(71, 85, 105);
  doc.text(
    '1. Buka workbook Excel AHA MATH LAB (GEO_LAB / MATRIX_LAB / CALCULUS_LAB / dll.) di PC Anda.',
    margin + 5,
    noteY + 15
  );
  doc.text(
    '2. Masukkan Kode Lisensi di atas saat diminta aktivasi. Hardware ID akan otomatis terikat ke Slot 1 atau Slot 2.',
    margin + 5,
    noteY + 21
  );
  doc.text(
    '3. Jika ingin memindahkan lisensi ke perangkat baru saat kuota 2/2 penuh, hubungi Admin untuk Reset Slot.',
    margin + 5,
    noteY + 27
  );
}

export function printSingleLicensePdf(item: LicenseItem): void {
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  drawLicenseCardPage(doc, item);
  doc.save(`Lisensi_${item.license_key}_AHA_MATH_LAB.pdf`);
}

export function printBulkLicensesPdf(items: LicenseItem[]): void {
  if (items.length === 0) return;
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  items.forEach((item, index) => {
    if (index > 0) {
      doc.addPage();
    }
    drawLicenseCardPage(doc, item);
  });
  doc.save(`Bulk_Print_${items.length}_Lisensi_AHA_MATH_LAB_${formatTodayDate()}.pdf`);
}

export function exportOrderReceiptPdf(
  order: PurchaseOrder,
  paymentInfo?: {
    id: string;
    nomorTujuan?: string;
    atasNama?: string;
    instruksi?: string;
  }
): void {
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  const margin = 16;
  const pageWidth = doc.internal.pageSize.getWidth();
  const contentWidth = pageWidth - margin * 2;

  let y = addDocumentHeader(
    doc,
    'Bukti Hasil Pemesanan Resmi (Order Receipt)',
    `Order ID: ${order.order_id}`
  );

  doc.setFillColor(236, 253, 245);
  doc.setDrawColor(110, 231, 183);
  doc.roundedRect(margin, y, contentWidth, 24, 3, 3, 'FD');

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.5);
  doc.setTextColor(6, 78, 59);
  doc.text('KODE / ID PEMESANAN RESMI AHA MATH LAB', pageWidth / 2, y + 7.5, { align: 'center' });

  doc.setFont('courier', 'bold');
  doc.setFontSize(17);
  doc.setTextColor(15, 23, 42);
  doc.text(order.order_id, pageWidth / 2, y + 17.5, { align: 'center' });

  y += 30;

  const rupiah = new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    maximumFractionDigits: 0,
  }).format(Number(order.total_harga) || 0);

  autoTable(doc, {
    startY: y,
    margin: { left: margin, right: margin },
    theme: 'grid',
    head: [['Rincian Pemesanan', 'Keterangan']],
    body: [
      ['ID Pemesanan', order.order_id],
      [
        'Jenis Pesanan',
        order.order_type === 'renewal'
          ? `Perpanjangan Lisensi (${order.target_license_key || '-'})`
          : order.order_type === 'add_slot'
          ? `Tambah Slot Perangkat (${order.target_license_key || '-'})`
          : 'Pembelian Lisensi Baru',
      ],
      ['Status Pesanan', order.status],
      ['Waktu Dibuat', order.waktu_dibuat || formatNowTimestamp()],
      ['Nama Pembeli', order.nama_pembeli],
      ['Asal Sekolah / Instansi', order.instansi || '-'],
      ['Email Penerima Lisensi', order.email_pembeli],
      ['No. WhatsApp', order.no_whatsapp || '-'],
      ['Modul yang Dipesan', order.nama_modul || order.paket_nama],
      [
        'Durasi / Tambahan Slot',
        `${formatOrderDurationLabel(order.durasi_hari)}${
          order.extra_slots && order.extra_slots > 0
            ? ` · +${order.extra_slots} Slot Perangkat`
            : ''
        }`,
      ],
      ...(order.discount_amount && order.discount_amount > 0
        ? [
            [
              order.promo_code ? `Diskon Promo (${order.promo_code})` : 'Diskon Paket Bundel',
              `-${new Intl.NumberFormat('id-ID', {
                style: 'currency',
                currency: 'IDR',
                maximumFractionDigits: 0,
              }).format(order.discount_amount)}`,
            ],
          ]
        : []),
      ['Total Tagihan', rupiah],
      [
        'Metode & Rekening Tujuan',
        `${paymentInfo?.id || order.metode_pembayaran || 'Transfer Bank BCA'}${
          paymentInfo?.nomorTujuan ? ` · ${paymentInfo.nomorTujuan}` : ''
        }${paymentInfo?.atasNama ? ` a/n ${paymentInfo.atasNama}` : ''}`,
      ],
      ['Catatan Pembeli', order.catatan_pembeli || '-'],
    ],
    styles: { fontSize: 9, cellPadding: 3, textColor: [30, 41, 59] },
    headStyles: { fillColor: [6, 78, 59], textColor: [255, 255, 255], fontStyle: 'bold' },
    columnStyles: {
      0: { cellWidth: 54, fontStyle: 'bold', fillColor: [248, 250, 252] },
    },
  });

  const finalY =
    (doc as unknown as { lastAutoTable?: { finalY?: number } }).lastAutoTable?.finalY || y + 90;

  doc.setDrawColor(203, 213, 225);
  doc.setFillColor(248, 250, 252);
  doc.roundedRect(margin, finalY + 8, contentWidth, 30, 2, 2, 'FD');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9);
  doc.setTextColor(15, 23, 42);
  doc.text('Informasi Penting:', margin + 5, finalY + 15);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8);
  doc.setTextColor(71, 85, 105);
  doc.text(
    '1. Bukti pemesanan ini telah tercatat pada sistem dan dikirim ke email pembeli.',
    margin + 5,
    finalY + 21
  );
  doc.text(
    '2. Setelah transfer sesuai nominal di atas, silakan unggah bukti bayar pada halaman Cek Status / Konfirmasi.',
    margin + 5,
    finalY + 26.5
  );
  doc.text(
    '3. Setelah pembayaran valid dikonfirmasi Admin, kode lisensi & file Excel VBA dikirim ke email Anda.',
    margin + 5,
    finalY + 32
  );

  doc.save(`Bukti_Pemesanan_${order.order_id}_AHA_MATH_LAB.pdf`);
}

export function exportRoleGuideAndDocsPdf(
  rolePermissions: RolePermissionsMap = DEFAULT_ROLE_PERMISSIONS,
  spreadsheetUrl = DEFAULT_SPREADSHEET_URL,
  gasUrl = DEFAULT_GAS_URL
): void {
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  let y = addDocumentHeader(
    doc,
    `Buku Panduan, Tangkapan Layar & Dokumentasi (${APP_VERSION})`,
    'AHA MATH LAB Official Guide'
  );

  const margin = 14;
  const pageWidth = doc.internal.pageSize.getWidth();
  const maxWidth = pageWidth - margin * 2;

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.setTextColor(15, 23, 42);
  doc.text('1. Tentang Aplikasi AHA MATH LAB', margin, y);
  y += 5;

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  doc.setTextColor(51, 65, 85);
  const introLines = doc.splitTextToSize(
    `AHA MATH LAB — Where Math Comes Alive (${APP_VERSION}) adalah media pembelajaran matematika interaktif sekaligus sistem manajemen lisensi terpusat berbasis Google Sheets & Google Apps Script. Katalog terbaru terdiri dari 4 grup utama (GEO LAB, MATRIX LAB, STAT LAB, dan QUIZ LAB) dengan modul tersedia Transformasi Fungsi dan Rotasi Fungsi seharga Rp 100.000/modul/tahun. Prefix kode lisensi bersifat rahasia khusus Admin dan dapat dikustomisasi bebas. Pembayaran resmi hanya melalui BANK BCA : 7640 7979 11 a/n Dominiscus Ponco Wibowo, dan email resmi pengelola adalah admin@aha-mathlab.com.`,
    maxWidth
  );
  doc.text(introLines, margin, y);
  y += introLines.length * 4.5 + 4;

  autoTable(doc, {
    startY: y,
    margin: { left: margin, right: margin },
    head: [['Komponen Sistem', 'Konfigurasi & Keterangan']],
    body: [
      ['Versi Aplikasi & Code.gs', `${APP_VERSION} (AHA MATH LAB — Where Math Comes Alive)`],
      ['Pembuat & Pengembang', 'Dominicus Ponco Wibowo, S.Pd & Antonius Seno Pratomo, S.Kom'],
      ['Harga & Durasi', 'Rp 100.000 / modul / tahun (opsi durasi tahun dapat diatur admin)'],
      ['Metode Pembayaran', 'Bank BCA 7640 7979 11 a/n Dominiscus Ponco Wibowo (aktif default) + opsi Mandiri, BRI, BNI, QRIS, DANA, GoPay, OVO & kustom'],
      ['Email Resmi Admin', 'admin@aha-mathlab.com & poncow@aha-mathlab.com (pemberitahuan pesanan + lampiran bukti bayar)'],
      ['Format Kode Order', 'ORD.AHA-<YYYYMMDD><8_HURUF_ACAK> disertai bukti pemesanan PDF & email'],
      ['Halaman Info Footer', 'Tentang, Profil, Kontak, Privasi, & Ketentuan (semua dapat diedit admin)'],
      ['Kebijakan Prefix Lisensi', 'Rahasia khusus Admin & dapat dikustomisasi bebas per modul (tidak tampil di publik)'],
      ['Pengiriman Modul', 'Konfirmasi Pesanan (validasi bayar) + Terbitkan Lisensi (email kode + lampiran Excel VBA)'],
      ['Skema Database 9 Tab', 'Lisensi (16), Pembelian (30), Log_Aktivitas, Admin, Pengaturan, Referensi_Kode_Modul (9), Prefix_Lisensi, Metode_Pembayaran, Chat_Pesan (12)'],
      ['Keamanan Excel VBA', 'Toleransi offline 7 hari + anti-tamper hash, sembunyi rumus, kunci & relock saat Save, cegah salin/pindah sheet'],
      ['Spreadsheet URL', spreadsheetUrl || DEFAULT_SPREADSHEET_URL],
      ['Web App Apps Script (/exec)', gasUrl || DEFAULT_GAS_URL],
    ],
    styles: { fontSize: 7.6, cellPadding: 2.0, textColor: [30, 41, 59], overflow: 'linebreak' },
    headStyles: { fillColor: [6, 78, 59], textColor: [255, 255, 255], fontStyle: 'bold' },
    columnStyles: { 0: { cellWidth: 46, fontStyle: 'bold', fillColor: [248, 250, 252] } },
  });

  y = ((doc as unknown as { lastAutoTable?: { finalY?: number } }).lastAutoTable?.finalY || y + 50) + 6;

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.setTextColor(15, 23, 42);
  doc.text('2. Matriks Pengaturan Hak Akses Setiap Role', margin, y);
  y += 4;

  const sa = rolePermissions['Super Admin'];
  const ad = rolePermissions.Admin;
  const yn = (b: boolean) => (b ? 'Diizinkan' : 'Dibatasi');

  autoTable(doc, {
    startY: y,
    margin: { left: margin, right: margin },
    head: [['Menu / Fitur Operasi', 'Super Admin', 'Admin']],
    body: [
      ['Menu Lisensi, Siklus Tahunan, & Unduh Excel VBA', yn(sa.tabs.licenses), yn(ad.tabs.licenses)],
      ['Menu Pesanan (Konfirmasi Pesanan & Terbitkan Lisensi)', yn(sa.tabs.orders), yn(ad.tabs.orders)],
      ['Menu Manajemen Pengguna & Hak Akses', yn(sa.tabs.users), yn(ad.tabs.users)],
      ['Menu Pengaturan (Tampilan & Toko, Modul & Sub-Sub, DB)', yn(sa.tabs.appearance), yn(ad.tabs.appearance)],
      ['Menu Modul Lab (Katalog 4 Lab + Upload Excel Kustom)', yn(sa.tabs.scripts), yn(ad.tabs.scripts)],
      ['Menu Riwayat Log Aktivitas', yn(sa.tabs.logs), yn(ad.tabs.logs)],
      [`Menu Database 9 Tab & Code.gs ${APP_VERSION}`, yn(sa.tabs.database), yn(ad.tabs.database)],
      ['Menu Buku Panduan, Tentang Aplikasi & Tangkapan Layar', yn(sa.tabs.guide), yn(ad.tabs.guide)],
      ['Tambah / Bulk Generator & Import 50 Lisensi', yn(sa.actions.can_add_license), yn(ad.actions.can_add_license)],
      ['Edit Data, Modul LAB Aktif & Siklus Tahunan', yn(sa.actions.can_edit_license), yn(ad.actions.can_edit_license)],
      ['Blokir / Aktifkan Status & Toggle Per-Lab', yn(sa.actions.can_toggle_status), yn(ad.actions.can_toggle_status)],
      ['Reset Slot Perangkat (1/2/Semua)', yn(sa.actions.can_reset_slot), yn(ad.actions.can_reset_slot)],
      ['Hapus Lisensi', yn(sa.actions.can_delete_license), yn(ad.actions.can_delete_license)],
      ['Aksi Massal (Bulk CRUD & Bulk Print)', yn(sa.actions.can_bulk_action), yn(ad.actions.can_bulk_action)],
      ['Konfirmasi Pesanan & Terbitkan Lisensi + Excel VBA', yn(sa.actions.can_confirm_order), yn(ad.actions.can_confirm_order)],
      ['Kelola Modul & Sub-Sub Topik', yn(sa.actions.can_manage_catalog), yn(ad.actions.can_manage_catalog)],
      ['Kelola Metode Pembayaran & Tampil', yn(sa.actions.can_manage_payments), yn(ad.actions.can_manage_payments)],
      ['Kelola Tentang, Profil, Kontak, Privasi & Ketentuan', yn(sa.actions.can_manage_info_pages), yn(ad.actions.can_manage_info_pages)],
      ['Kelola Prefix Lisensi Kustom (Rahasia Admin)', yn(sa.actions.can_manage_prefixes), yn(ad.actions.can_manage_prefixes)],
      ['Download Sheet Satuan & VBA Modul (.xlsx/.bas/.vbs)', yn(sa.actions.can_download_sheets), yn(ad.actions.can_download_sheets)],
      ['Ekspor & Cetak Dokumen PDF', yn(sa.actions.can_export_pdf), yn(ad.actions.can_export_pdf)],
      ['Hapus Log Aktivitas', yn(sa.actions.can_clear_logs), yn(ad.actions.can_clear_logs)],
    ],
    styles: { fontSize: 7.4, cellPadding: 1.9, textColor: [30, 41, 59] },
    headStyles: { fillColor: [6, 78, 59], textColor: [255, 255, 255], fontStyle: 'bold' },
    columnStyles: {
      1: { cellWidth: 32, halign: 'center', fontStyle: 'bold' },
      2: { cellWidth: 32, halign: 'center', fontStyle: 'bold' },
    },
  });

  // Halaman 2: Tangkapan Layar Antarmuka Aplikasi
  doc.addPage();
  let yImg = addDocumentHeader(
    doc,
    `Tangkapan Layar Antarmuka Aplikasi (${APP_VERSION})`,
    'AHA MATH LAB Visual Guide'
  );
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.setTextColor(15, 23, 42);
  doc.text('3. Tangkapan Layar Antarmuka AHA MATH LAB', margin, yImg);
  yImg += 5;

  const cardW = (maxWidth - 6) / 2;
  const cardH = 46;
  const shots: {
    v: 'login' | 'dashboard' | 'bulk' | 'users' | 'database' | 'lab';
    title: string;
    cap: string;
  }[] = [
    {
      v: 'login',
      title: 'Gambar 1: Checkout ORD.AHA- & Bukti Pemesanan',
      cap: 'Order ID format ORD.AHA-<TGL><8_HURUF>, email bukti hasil pemesanan & lampiran bukti bayar ke dua email admin.',
    },
    {
      v: 'dashboard',
      title: 'Gambar 2: Produk & Lisensi + Unduh Excel VBA',
      cap: 'Field Nama Klien & Asal Sekolah/Instansi terpisah, siklus tahunan custom, & tombol Excel VBA per lab aktif.',
    },
    {
      v: 'bulk',
      title: 'Gambar 3: Pesanan (Konfirmasi & Terbitkan Lisensi)',
      cap: 'Dua tahap aksi admin: Konfirmasi Pesanan (validasi bayar) & Terbitkan Lisensi sekaligus kirim lampiran Excel VBA.',
    },
    {
      v: 'users',
      title: 'Gambar 4: Menu Pengaturan Ringkas (3 Item)',
      cap: 'Tampilan & Toko, Modul & Prefix (AHA alfanumerik), dan Database + ikon status Google Sheets di header.',
    },
    {
      v: 'database',
      title: `Gambar 5: Database 9 Tab & Code.gs ${APP_VERSION}`,
      cap: `Lisensi (16 kol), Pembelian (30 kol), pengingat masa aktif H-14, & Template_Kosong_Database_..._v2.11.xlsx.`,
    },
    {
      v: 'lab',
      title: 'Gambar 6: Keamanan Excel VBA, Promo & Perpanjangan',
      cap: 'Offline grace 7 hari, sembunyikan rumus & relock saat Save, cegah salin/pindah sheet, plus promo bundel & +slot.',
    },
  ];

  shots.forEach((s, idx) => {
    const col = idx % 2;
    const row = Math.floor(idx / 2);
    const cx = margin + col * (cardW + 6);
    const cy = yImg + row * (cardH + 5);
    drawPdfScreenshotCard(doc, cx, cy, cardW, cardH, s.v, s.title, s.cap);
  });

  // Halaman 3: Panduan Operasional & Riwayat Versi
  doc.addPage();
  let y2 = addDocumentHeader(
    doc,
    `Panduan Operasional & Riwayat Versi (${APP_VERSION})`,
    'AHA MATH LAB README & Changelog'
  );

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.setTextColor(15, 23, 42);
  doc.text(`4. Panduan Operasional Terbaru ${APP_VERSION}`, margin, y2);
  y2 += 5;

  const steps = [
    '• Keamanan Excel VBA & Anti-Pembajakan (v2.11.0): Lisensi mendukung toleransi offline 7 hari dengan tanda tangan anti-tamper & deteksi mundur jam sistem. Semua rumus otomatis disembunyikan (FormulaHidden = True), sel rumus dikunci & relock saat Save, serta workbook dilindungi Structure:=True terhadap salin/pindah sheet maupun klik kanan.',
    '• Perpanjang Masa Aktif, Tambah Slot Perangkat & Promo Bundel: Pembeli dapat memperpanjang lisensi atau membeli kuota perangkat ekstra (+1..+5 slot) secara mandiri pada menu Perpanjang / +Perangkat, menikmati diskon bundel otomatis (>=2 modul), serta memakai kode promo.',
    '• Riwayat Perangkat Aktif & Pengingat H-14 (WhatsApp + Email): Admin dapat memeriksa seluruh perangkat terikat per lisensi (Slot 1, Slot 2, dan Slot Ekstra) beserta riwayat aktivitasnya, mengirim pengingat lewat WhatsApp/Email, atau menjalankan pengingat otomatis H-14.',
    '• Navigasi Dasbor Ringkas: Menu jarang dipakai (Pengguna, Modul Lab, Database, Buku Panduan) dikelompokkan rapi ke submenu Pengaturan Lanjutan agar operasional harian lebih cepat.',
    `• Update Google Apps Script (Code.gs ${APP_VERSION}) & Spreadsheet 9 Tab (v2.11): Salin Code.gs ${APP_VERSION} dari Pengaturan Lanjutan -> Database, jalankan setupDatabase, lalu Deploy > New Version agar 9 tab (Lisensi 16 kol, Pembelian 30 kol, & trigger H-14) aktif penuh.`,
  ];

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  doc.setTextColor(51, 65, 85);
  steps.forEach((st) => {
    const wrapped = doc.splitTextToSize(st, maxWidth);
    doc.text(wrapped, margin, y2);
    y2 += wrapped.length * 4.2 + 2;
  });

  y2 += 3;
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.setTextColor(15, 23, 42);
  doc.text('5. Riwayat Versi Aplikasi (Changelog)', margin, y2);
  y2 += 4;

  autoTable(doc, {
    startY: y2,
    margin: { left: margin, right: margin },
    head: [['Versi', 'Tanggal', 'Ringkasan Pembaruan']],
    body: VERSION_HISTORY.map((v) => [
      v.version,
      v.date,
      `${v.title}\n• ${v.changes.join('\n• ')}`,
    ]),
    styles: { fontSize: 7.5, cellPadding: 2.5, overflow: 'linebreak', textColor: [30, 41, 59] },
    headStyles: { fillColor: [29, 78, 216], textColor: [255, 255, 255], fontStyle: 'bold' },
    columnStyles: {
      0: { cellWidth: 18, fontStyle: 'bold' },
      1: { cellWidth: 24 },
    },
  });

  doc.save(`Buku_Panduan_Dokumentasi_AHA_MATH_LAB_${APP_VERSION}.pdf`);
}
