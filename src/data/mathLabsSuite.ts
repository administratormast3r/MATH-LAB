// ============================================================================
// AHA MATH LAB — Suite 8 Modul Excel VBA & Workbook Interaktif (v1.9.0)
//   1. MATRIX_LAB   (5 Sheet: Operasi Matriks, Determinan & Invers, Cramer, Transpose/Pangkat, Transformasi Matriks)
//   2. FUNCTION_LAB (5 Sheet: Evaluasi & Domain, Komposisi, Invers, Eksponen & Logaritma, Piecewise & Mutlak)
//   3. ALGEBRA_LAB  (5 Sheet: Persamaan Kuadrat, Pertidaksamaan & Mutlak, Eksponen & Akar, Barisan & Deret, Program Linear)
//   4. POLYNOM_LAB  (5 Sheet: Operasi Polinomial, Metode Horner & Sisa, Teorema Faktor, Vieta Kubik, Ekspansi Binomial)
//   5. CALCULUS_LAB (5 Sheet: Limit Fungsi, Turunan & Garis Singgung, Nilai Stasioner, Integral Tentu, Volume Putar)
//   6. TRIGONO_LAB  (5 Sheet: Sudut & Kuadran, Identitas & Sudut Rangkap, Aturan Sinus/Cosinus, Gelombang Trig, Elevasi)
//   7. VECTOR_LAB   (5 Sheet: Operasi Vektor R2/R3, Dot Product & Sudut, Proyeksi Vektor, Cross Product, Posisi & Kolinear)
//   8. STATPROB_LAB (5 Sheet: Data Tunggal, Data Kelompok, Permutasi & Kombinasi, Peluang Kejadian, Binomial & Normal)
// ============================================================================

export type ExtraLabId =
  | 'MATRIX_LAB'
  | 'FUNCTION_LAB'
  | 'ALGEBRA_LAB'
  | 'POLYNOM_LAB'
  | 'CALCULUS_LAB'
  | 'TRIGONO_LAB'
  | 'VECTOR_LAB'
  | 'STATPROB_LAB';

export type CellKind =
  | 'title'
  | 'subtitle'
  | 'section'
  | 'header'
  | 'label'
  | 'input'
  | 'output'
  | 'textout'
  | 'note';

export interface CellSpec {
  r: number;
  c: number;
  kind: CellKind;
  value?: string | number;
  formula?: string;
  formulaType?: 'Number' | 'String';
  span?: number; // horizontal merge width (MergeAcross = span - 1)
}

export interface LabModuleSpec {
  id: number;
  title: string;
  sheetName: string; // max 31 chars
  shortDesc: string;
  cells: CellSpec[];
}

export interface ExtraLabSpec {
  id: ExtraLabId;
  shortName: string;
  fullTitle: string;
  tagline: string;
  controlSheet: string;
  protectPass: string;
  regApp: string;
  procSuffix: string;
  basFilename: string;
  xlsFilename: string;
  xlsmFilename: string;
  vbsFilename: string;
  accentHex: string;
  accentRgb: [number, number, number];
  modules: LabModuleSpec[];
}

const FALLBACK_GAS_URL =
  'https://script.google.com/macros/s/AKfycbyGuu98I4hx1a7DGMiAd5F8tRYpBZqk7uS5iNppepHD8gIlEa3g8xyvXeCswNr65HMpCQ/exec';

// Helper builder agar koordinat sel selalu rapi & konsisten
function banner(title: string, subtitle: string): CellSpec[] {
  return [
    { r: 2, c: 2, kind: 'title', value: title, span: 7 },
    { r: 3, c: 2, kind: 'subtitle', value: subtitle, span: 7 },
    {
      r: 4,
      c: 2,
      kind: 'note',
      value: 'Petunjuk: Ubah nilai pada sel INPUT (biru muda) -> seluruh hasil berumus otomatis terhitung.',
      span: 7,
    },
  ];
}

function sec(r: number, text: string, span = 7): CellSpec {
  return { r, c: 2, kind: 'section', value: text, span };
}

function hdr(r: number, cols: string[], startCol = 2): CellSpec[] {
  return cols.map((text, idx) => ({ r, c: startCol + idx, kind: 'header', value: text }));
}

function inpRow(
  r: number,
  label: string,
  val: number | string,
  desc: string,
  labelSpan = 2
): CellSpec[] {
  const valCol = 2 + labelSpan;
  return [
    { r, c: 2, kind: 'label', value: label, span: labelSpan },
    { r, c: valCol, kind: 'input', value: val },
    { r, c: valCol + 1, kind: 'note', value: desc, span: Math.max(1, 9 - (valCol + 1)) },
  ];
}

function outRow(
  r: number,
  label: string,
  formula: string,
  desc: string,
  formulaType: 'Number' | 'String' = 'Number',
  labelSpan = 2
): CellSpec[] {
  const valCol = 2 + labelSpan;
  return [
    { r, c: 2, kind: 'label', value: label, span: labelSpan },
    {
      r,
      c: valCol,
      kind: formulaType === 'String' ? 'textout' : 'output',
      formula,
      formulaType,
      value: formulaType === 'String' ? '-' : 0,
    },
    { r, c: valCol + 1, kind: 'note', value: desc, span: Math.max(1, 9 - (valCol + 1)) },
  ];
}

// ============================================================================
// DEFINISI 8 LAB + 40 SHEET FORMULA INTERAKTIF
// ============================================================================
export const EXTRA_LABS: Record<ExtraLabId, ExtraLabSpec> = {
  // --------------------------------------------------------------------------
  // 1. MATRIX_LAB
  // --------------------------------------------------------------------------
  MATRIX_LAB: {
    id: 'MATRIX_LAB',
    shortName: 'MATRIX_LAB',
    fullTitle: 'MATRIX LAB — Aljabar Matriks & Sistem Linear',
    tagline: 'Operasi Matriks 2x2 & 3x3, Determinan/Invers, Metode Cramer, Transpose/Trace/Pangkat & Transformasi Matriks',
    controlSheet: 'AHA_MATRIX_LAB',
    protectPass: 'AHAMATRIX2026',
    regApp: 'AHAMatrixLab',
    procSuffix: 'MatrixLab',
    basFilename: 'AHA_MATH_LAB_MATRIX_LAB.bas',
    xlsFilename: 'AHA_MATH_LAB_MATRIX_LAB_v1.9.0.xls',
    xlsmFilename: 'AHA_MATH_LAB_MATRIX_LAB_Protected.xlsm',
    vbsFilename: 'Buat_File_Excel_VBA_MATRIX_LAB.vbs',
    accentHex: '#3730A3',
    accentRgb: [55, 48, 163],
    modules: [
      {
        id: 1,
        title: '1. OPERASI MATRIKS',
        sheetName: '1_Operasi_Matriks',
        shortDesc: 'Penjumlahan, Pengurangan, Perkalian Skalar k*A, dan Perkalian Matriks 3x3 A*B',
        cells: [
          ...banner(
            'MATRIX LAB · MODUL 1: OPERASI MATRIKS 3x3',
            'AHA MATH LAB — Penjumlahan (A+B), Pengurangan (A-B), Skalar (k*A) & Perkalian (A*B)'
          ),
          sec(6, 'INPUT MATRIKS A (B7:D9), MATRIKS B (F7:H9) & SKALAR k'),
          ...hdr(7, ['Matriks A Col 1', 'Col 2', 'Col 3']),
          ...hdr(7, ['Matriks B Col 1', 'Col 2', 'Col 3'], 6),
          { r: 8, c: 2, kind: 'input', value: 2 },
          { r: 8, c: 3, kind: 'input', value: 1 },
          { r: 8, c: 4, kind: 'input', value: 0 },
          { r: 8, c: 6, kind: 'input', value: 1 },
          { r: 8, c: 7, kind: 'input', value: 4 },
          { r: 8, c: 8, kind: 'input', value: 2 },
          { r: 9, c: 2, kind: 'input', value: 3 },
          { r: 9, c: 3, kind: 'input', value: -1 },
          { r: 9, c: 4, kind: 'input', value: 4 },
          { r: 9, c: 6, kind: 'input', value: 0 },
          { r: 9, c: 7, kind: 'input', value: 2 },
          { r: 9, c: 8, kind: 'input', value: -3 },
          { r: 10, c: 2, kind: 'input', value: 1 },
          { r: 10, c: 3, kind: 'input', value: 5 },
          { r: 10, c: 4, kind: 'input', value: 2 },
          { r: 10, c: 6, kind: 'input', value: 3 },
          { r: 10, c: 7, kind: 'input', value: 1 },
          { r: 10, c: 8, kind: 'input', value: 1 },
          ...inpRow(11, 'Skalar Pengali (k)', 3, 'Digunakan untuk menghitung matriks k*A'),

          sec(13, 'HASIL PENJUMLAHAN (A + B) [B15:D17] & PENGURANGAN (A - B) [F15:H17]'),
          ...hdr(14, ['A+B C1', 'A+B C2', 'A+B C3']),
          ...hdr(14, ['A-B C1', 'A-B C2', 'A-B C3'], 6),
          ...[0, 1, 2].flatMap((ro) =>
            [0, 1, 2].flatMap((co) => {
              const rSrc = 8 + ro;
              const aCol = String.fromCharCode(66 + co); // B, C, D
              const bCol = String.fromCharCode(70 + co); // F, G, H
              return [
                {
                  r: 15 + ro,
                  c: 2 + co,
                  kind: 'output' as const,
                  formula: `=${aCol}${rSrc}+${bCol}${rSrc}`,
                  value: 0,
                },
                {
                  r: 15 + ro,
                  c: 6 + co,
                  kind: 'output' as const,
                  formula: `=${aCol}${rSrc}-${bCol}${rSrc}`,
                  value: 0,
                },
              ];
            })
          ),

          sec(19, 'HASIL PERKALIAN SKALAR (k * A) [B21:D23] & PERKALIAN MATRIKS (A * B) [F21:H23]'),
          ...hdr(20, ['k*A C1', 'k*A C2', 'k*A C3']),
          ...hdr(20, ['A*B C1', 'A*B C2', 'A*B C3'], 6),
          ...[0, 1, 2].flatMap((ro) =>
            [0, 1, 2].flatMap((co) => {
              const rA = 8 + ro;
              const aCol = String.fromCharCode(66 + co);
              const bCol = String.fromCharCode(70 + co);
              return [
                {
                  r: 21 + ro,
                  c: 2 + co,
                  kind: 'output' as const,
                  formula: `=$D$11*${aCol}${rA}`,
                  value: 0,
                },
                {
                  r: 21 + ro,
                  c: 6 + co,
                  kind: 'output' as const,
                  formula: `=B${rA}*${bCol}8+C${rA}*${bCol}9+D${rA}*${bCol}10`,
                  value: 0,
                },
              ];
            })
          ),
        ],
      },
      {
        id: 2,
        title: '2. DETERMINAN & INVERS',
        sheetName: '2_Determinan_Invers',
        shortDesc: 'Determinan 2x2 & 3x3 (Sarrus), Adjoin, dan Matriks Invers A^-1 otomatis',
        cells: [
          ...banner(
            'MATRIX LAB · MODUL 2: DETERMINAN & INVERS MATRIKS',
            'AHA MATH LAB — Menghitung Determinan, Adjoin, dan Invers Matriks Ordo 2x2 & 3x3'
          ),
          sec(6, 'BAGIAN A: MATRIKS M ORDO 2x2 (B8:C9)'),
          ...hdr(7, ['Kolom 1', 'Kolom 2', 'Keterangan']),
          { r: 8, c: 2, kind: 'input', value: 4 },
          { r: 8, c: 3, kind: 'input', value: 7 },
          { r: 8, c: 4, kind: 'note', value: 'Baris 1 Matriks 2x2 [a, b]', span: 5 },
          { r: 9, c: 2, kind: 'input', value: 2 },
          { r: 9, c: 3, kind: 'input', value: 6 },
          { r: 9, c: 4, kind: 'note', value: 'Baris 2 Matriks 2x2 [c, d]', span: 5 },
          ...outRow(10, 'Determinan det(M) = ad - bc', '=B8*C9-C8*B9', 'Jika 0 maka matriks singular (tidak punya invers)'),
          ...outRow(11, 'Status Invers 2x2', '=IF(D10=0,"SINGULAR (Tak Punya Invers)","MEMILIKI INVERS")', 'Syarat det(M) != 0', 'String'),
          ...hdr(12, ['Invers M^-1 C1', 'Invers M^-1 C2']),
          { r: 13, c: 2, kind: 'output', formula: '=IF($D$10=0,"-",C9/$D$10)', value: 0 },
          { r: 13, c: 3, kind: 'output', formula: '=IF($D$10=0,"-",-C8/$D$10)', value: 0 },
          { r: 14, c: 2, kind: 'output', formula: '=IF($D$10=0,"-",-B9/$D$10)', value: 0 },
          { r: 14, c: 3, kind: 'output', formula: '=IF($D$10=0,"-",B8/$D$10)', value: 0 },

          sec(16, 'BAGIAN B: MATRIKS P ORDO 3x3 (B18:D20) & DETERMINAN SARRUS'),
          ...hdr(17, ['Col 1', 'Col 2', 'Col 3', 'Keterangan']),
          { r: 18, c: 2, kind: 'input', value: 2 },
          { r: 18, c: 3, kind: 'input', value: 1 },
          { r: 18, c: 4, kind: 'input', value: 1 },
          { r: 18, c: 5, kind: 'note', value: 'Baris 1 Matriks P', span: 4 },
          { r: 19, c: 2, kind: 'input', value: 1 },
          { r: 19, c: 3, kind: 'input', value: 3 },
          { r: 19, c: 4, kind: 'input', value: 2 },
          { r: 19, c: 5, kind: 'note', value: 'Baris 2 Matriks P', span: 4 },
          { r: 20, c: 2, kind: 'input', value: 1 },
          { r: 20, c: 3, kind: 'input', value: 0 },
          { r: 20, c: 4, kind: 'input', value: 2 },
          { r: 20, c: 5, kind: 'note', value: 'Baris 3 Matriks P', span: 4 },
          ...outRow(
            21,
            'Determinan det(P) (Sarrus)',
            '=B18*(C19*D20-D19*C20)-C18*(B19*D20-D19*B20)+D18*(B19*C20-C19*B20)',
            'Dihitung otomatis dengan ekspansi kofaktor/Sarrus'
          ),
          sec(23, 'INVERS MATRIKS P^-1 (B25:D27)'),
          ...hdr(24, ['P^-1 C1', 'P^-1 C2', 'P^-1 C3']),
          { r: 25, c: 2, kind: 'output', formula: '=IF($D$21=0,"-",(C19*D20-D19*C20)/$D$21)', value: 0 },
          { r: 25, c: 3, kind: 'output', formula: '=IF($D$21=0,"-",(D18*C20-C18*D20)/$D$21)', value: 0 },
          { r: 25, c: 4, kind: 'output', formula: '=IF($D$21=0,"-",(C18*D19-D18*C19)/$D$21)', value: 0 },
          { r: 26, c: 2, kind: 'output', formula: '=IF($D$21=0,"-",(D19*B20-B19*D20)/$D$21)', value: 0 },
          { r: 26, c: 3, kind: 'output', formula: '=IF($D$21=0,"-",(B18*D20-D18*B20)/$D$21)', value: 0 },
          { r: 26, c: 4, kind: 'output', formula: '=IF($D$21=0,"-",(D18*B19-B18*D19)/$D$21)', value: 0 },
          { r: 27, c: 2, kind: 'output', formula: '=IF($D$21=0,"-",(B19*C20-C19*B20)/$D$21)', value: 0 },
          { r: 27, c: 3, kind: 'output', formula: '=IF($D$21=0,"-",(C18*B20-B18*C20)/$D$21)', value: 0 },
          { r: 27, c: 4, kind: 'output', formula: '=IF($D$21=0,"-",(B18*C19-C18*B19)/$D$21)', value: 0 },
        ],
      },
      {
        id: 3,
        title: '3. SPLDV & SPLTV (CRAMER)',
        sheetName: '3_SPLDV_SPLTV_Cramer',
        shortDesc: 'Penyelesaian Sistem Persamaan Linear 2 & 3 Variabel dengan Determinan Cramer',
        cells: [
          ...banner(
            'MATRIX LAB · MODUL 3: SPLDV & SPLTV METODE CRAMER',
            'AHA MATH LAB — Menentukan nilai x, y, z via Determinan D, Dx, Dy, Dz'
          ),
          sec(6, 'SPLTV: a1*x + b1*y + c1*z = d1 (Baris 8-10)'),
          ...hdr(7, ['Koef x (a)', 'Koef y (b)', 'Koef z (c)', 'Konstanta (d)']),
          { r: 8, c: 2, kind: 'input', value: 2 },
          { r: 8, c: 3, kind: 'input', value: 1 },
          { r: 8, c: 4, kind: 'input', value: -1 },
          { r: 8, c: 5, kind: 'input', value: 8 },
          { r: 9, c: 2, kind: 'input', value: -3 },
          { r: 9, c: 3, kind: 'input', value: -1 },
          { r: 9, c: 4, kind: 'input', value: 2 },
          { r: 9, c: 5, kind: 'input', value: -11 },
          { r: 10, c: 2, kind: 'input', value: -2 },
          { r: 10, c: 3, kind: 'input', value: 1 },
          { r: 10, c: 4, kind: 'input', value: 2 },
          { r: 10, c: 5, kind: 'input', value: -3 },

          sec(12, 'HASIL DETERMINAN & SOLUSI SPLTV'),
          ...outRow(13, 'Determinan Utama (D)', '=B8*(C9*D10-D9*C10)-C8*(B9*D10-D9*B10)+D8*(B9*C10-C9*B10)', 'D != 0 menjamin solusi tunggal'),
          ...outRow(14, 'Determinan Dx', '=E8*(C9*D10-D9*C10)-C8*(E9*D10-D9*E10)+D8*(E9*C10-C9*E10)', 'Kolom x diganti konstanta d'),
          ...outRow(15, 'Determinan Dy', '=B8*(E9*D10-D9*E10)-E8*(B9*D10-D9*B10)+D8*(B9*E10-E9*B10)', 'Kolom y diganti konstanta d'),
          ...outRow(16, 'Determinan Dz', '=B8*(C9*E10-E9*C10)-C8*(B9*E10-E9*B10)+E8*(B9*C10-C9*B10)', 'Kolom z diganti konstanta d'),
          ...outRow(17, 'Nilai x = Dx / D', '=IF(D13=0,"Tak Tunggal",D14/D13)', 'Solusi variabel x'),
          ...outRow(18, 'Nilai y = Dy / D', '=IF(D13=0,"Tak Tunggal",D15/D13)', 'Solusi variabel y'),
          ...outRow(19, 'Nilai z = Dz / D', '=IF(D13=0,"Tak Tunggal",D16/D13)', 'Solusi variabel z'),
        ],
      },
      {
        id: 4,
        title: '4. TRANSPOSE, TRACE & PANGKAT',
        sheetName: '4_Transpose_Trace_Pangkat',
        shortDesc: 'Matriks Transpose A^T, Trace(A), Kuadrat Matriks A^2, dan Uji Simetri',
        cells: [
          ...banner(
            'MATRIX LAB · MODUL 4: TRANSPOSE, TRACE & PANGKAT MATRIKS',
            'AHA MATH LAB — Menghitung A^T, Trace(A), A^2, dan Uji Matriks Simetris'
          ),
          sec(6, 'INPUT MATRIKS A (3x3) [B8:D10]'),
          ...hdr(7, ['Col 1', 'Col 2', 'Col 3']),
          { r: 8, c: 2, kind: 'input', value: 3 },
          { r: 8, c: 3, kind: 'input', value: 2 },
          { r: 8, c: 4, kind: 'input', value: 1 },
          { r: 9, c: 2, kind: 'input', value: 2 },
          { r: 9, c: 3, kind: 'input', value: 5 },
          { r: 9, c: 4, kind: 'input', value: -1 },
          { r: 10, c: 2, kind: 'input', value: 1 },
          { r: 10, c: 3, kind: 'input', value: -1 },
          { r: 10, c: 4, kind: 'input', value: 4 },
          ...outRow(12, 'Trace(A) = a11 + a22 + a33', '=B8+C9+D10', 'Jumlah elemen diagonal utama'),
          ...outRow(
            13,
            'Uji Simetri (A = A^T)',
            '=IF(AND(C8=B9,D8=B10,D9=C10),"SIMETRIS (A = A^T)","TIDAK SIMETRIS")',
            'Matriks simetris bila a_ij = a_ji',
            'String'
          ),
          sec(15, 'MATRIKS TRANSPOSE A^T [B17:D19] & KUADRAT A^2 [F17:H19]'),
          ...hdr(16, ['A^T C1', 'A^T C2', 'A^T C3']),
          ...hdr(16, ['A^2 C1', 'A^2 C2', 'A^2 C3'], 6),
          ...[0, 1, 2].flatMap((ro) =>
            [0, 1, 2].flatMap((co) => {
              const rA = 8 + ro;
              const colFromRow = String.fromCharCode(66 + ro); // transpose: row ro -> col B+ro
              const rowFromCol = 8 + co;
              const bCol = String.fromCharCode(66 + co);
              return [
                {
                  r: 17 + ro,
                  c: 2 + co,
                  kind: 'output' as const,
                  formula: `=${colFromRow}${rowFromCol}`,
                  value: 0,
                },
                {
                  r: 17 + ro,
                  c: 6 + co,
                  kind: 'output' as const,
                  formula: `=B${rA}*${bCol}8+C${rA}*${bCol}9+D${rA}*${bCol}10`,
                  value: 0,
                },
              ];
            })
          ),
        ],
      },
      {
        id: 5,
        title: '5. TRANSFORMASI MATRIKS',
        sheetName: '5_Transformasi_Matriks',
        shortDesc: 'Transformasi Segitiga ABC oleh Matriks M 2x2 beserta Faktor Skala Luas |det(M)|',
        cells: [
          ...banner(
            'MATRIX LAB · MODUL 5: TRANSFORMASI GEOMETRI DENGAN MATRIKS 2x2',
            'AHA MATH LAB — Menghitung Bayangan Titik A, B, C oleh Matriks T = [a b; c d] & Perubahan Luas'
          ),
          sec(6, 'MATRIKS TRANSFORMASI T 2x2 (B8:C9) & TITIK SEGITIGA ASAL'),
          ...hdr(7, ['T Col 1', 'T Col 2', 'Keterangan']),
          { r: 8, c: 2, kind: 'input', value: 2 },
          { r: 8, c: 3, kind: 'input', value: 1 },
          { r: 8, c: 4, kind: 'note', value: 'Baris 1 Matriks T [a, b]', span: 5 },
          { r: 9, c: 2, kind: 'input', value: 0 },
          { r: 9, c: 3, kind: 'input', value: 3 },
          { r: 9, c: 4, kind: 'note', value: 'Baris 2 Matriks T [c, d]', span: 5 },
          ...hdr(11, ['Titik', 'x Asal', 'y Asal', "x' = ax+by", "y' = cx+dy"]),
          { r: 12, c: 2, kind: 'label', value: 'A' },
          { r: 12, c: 3, kind: 'input', value: 1 },
          { r: 12, c: 4, kind: 'input', value: 1 },
          { r: 12, c: 5, kind: 'output', formula: '=$B$8*C12+$C$8*D12', value: 0 },
          { r: 12, c: 6, kind: 'output', formula: '=$B$9*C12+$C$9*D12', value: 0 },
          { r: 13, c: 2, kind: 'label', value: 'B' },
          { r: 13, c: 3, kind: 'input', value: 5 },
          { r: 13, c: 4, kind: 'input', value: 1 },
          { r: 13, c: 5, kind: 'output', formula: '=$B$8*C13+$C$8*D13', value: 0 },
          { r: 13, c: 6, kind: 'output', formula: '=$B$9*C13+$C$9*D13', value: 0 },
          { r: 14, c: 2, kind: 'label', value: 'C' },
          { r: 14, c: 3, kind: 'input', value: 2 },
          { r: 14, c: 4, kind: 'input', value: 4 },
          { r: 14, c: 5, kind: 'output', formula: '=$B$8*C14+$C$8*D14', value: 0 },
          { r: 14, c: 6, kind: 'output', formula: '=$B$9*C14+$C$9*D14', value: 0 },
          ...outRow(16, 'Luas Segitiga Asal (ABC)', '=0.5*ABS(C12*(D13-D14)+C13*(D14-D12)+C14*(D12-D13))', 'Rumus determinan Shoelace'),
          ...outRow(17, 'Faktor Pengali Luas |det(T)|', '=ABS(B8*C9-C8*B9)', 'Skala perubahan luas transformasi'),
          ...outRow(18, "Luas Segitiga Bayangan (A'B'C')", '=D16*D17', "Luas bayangan = |det(T)| * Luas asal"),
        ],
      },
    ],
  },

  // --------------------------------------------------------------------------
  // 2. FUNCTION_LAB
  // --------------------------------------------------------------------------
  FUNCTION_LAB: {
    id: 'FUNCTION_LAB',
    shortName: 'FUNCTION_LAB',
    fullTitle: 'FUNCTION LAB — Relasi, Komposisi, Invers & Eksponen',
    tagline: 'Evaluasi & Domain Fungsi, Komposisi (f o g)(x), Invers f^-1(x), Eksponen/Logaritma & Fungsi Mutlak',
    controlSheet: 'AHA_FUNCTION_LAB',
    protectPass: 'AHAFUNCTION2026',
    regApp: 'AHAFunctionLab',
    procSuffix: 'FunctionLab',
    basFilename: 'AHA_MATH_LAB_FUNCTION_LAB.bas',
    xlsFilename: 'AHA_MATH_LAB_FUNCTION_LAB_v1.9.0.xls',
    xlsmFilename: 'AHA_MATH_LAB_FUNCTION_LAB_Protected.xlsm',
    vbsFilename: 'Buat_File_Excel_VBA_FUNCTION_LAB.vbs',
    accentHex: '#1D4ED8',
    accentRgb: [29, 78, 216],
    modules: [
      {
        id: 1,
        title: '1. EVALUASI & DOMAIN',
        sheetName: '1_Evaluasi_Domain_Range',
        shortDesc: 'Evaluasi Linear, Kuadrat, Rasional & Akar beserta Cek Syarat Domain',
        cells: [
          ...banner(
            'FUNCTION LAB · MODUL 1: EVALUASI, DOMAIN & ASIMTOT FUNGSI',
            'AHA MATH LAB — Evaluasi f(x) Kuadrat, Rasional (px+q)/(rx+s) & Akar sqrt(kx+m)'
          ),
          sec(6, 'PARAMETER FUNGSI KUADRAT f(x) = ax^2 + bx + c & RASIONAL g(x) = (px+q)/(rx+s)'),
          ...inpRow(7, 'Koefisien a, b, c (f(x)) -> a', 1, 'Koefisien x^2'),
          ...inpRow(8, 'Koefisien b', -4, 'Koefisien x'),
          ...inpRow(9, 'Konstanta c', 3, 'Konstanta'),
          ...inpRow(10, 'Rasional p (pembilang x)', 2, 'Pembilang: px + q'),
          ...inpRow(11, 'Rasional q (konstanta)', 5, 'Pembilang: px + q'),
          ...inpRow(12, 'Rasional r (penyebut x)', 1, 'Penyebut: rx + s'),
          ...inpRow(13, 'Rasional s (konstanta)', -3, 'Penyebut: rx + s'),
          ...inpRow(14, 'Nilai Uji x0', 4, 'Titik x untuk evaluasi'),
          ...outRow(15, 'Nilai f(x0) = a*x0^2 + b*x0 + c', '=D7*D14^2+D8*D14+D9', 'Hasil substitusi x0 pada fungsi kuadrat'),
          ...outRow(16, 'Asimtot Tegak g(x) (x != ...)', '=IF(D12=0,"Tidak Ada",-D13/D12)', 'Domain x real kecuali penyebut = 0'),
          ...outRow(17, 'Nilai g(x0) = (p*x0+q)/(r*x0+s)', '=IF(D12*D14+D13=0,"Tak Terdefinisi",(D10*D14+D11)/(D12*D14+D13))', 'Otomatis mendeteksi pembagian nol'),
        ],
      },
      {
        id: 2,
        title: '2. KOMPOSISI FUNGSI',
        sheetName: '2_Komposisi_Fungsi',
        shortDesc: 'Komposisi (f o g)(x) dan (g o f)(x) untuk f(x)=ax^2+bx+c & g(x)=mx+n',
        cells: [
          ...banner(
            'FUNCTION LAB · MODUL 2: KOMPOSISI FUNGSI (f o g)(x) & (g o f)(x)',
            'AHA MATH LAB — Menentukan Rumus Koefisien & Nilai Titik Komposisi Dua Fungsi'
          ),
          sec(6, 'INPUT f(x) = ax^2 + bx + c & g(x) = mx + n'),
          ...inpRow(7, 'f(x): a', 2, 'Koefisien x^2'),
          ...inpRow(8, 'f(x): b', -3, 'Koefisien x'),
          ...inpRow(9, 'f(x): c', 1, 'Konstanta'),
          ...inpRow(10, 'g(x): m', 3, 'Gradien g(x)'),
          ...inpRow(11, 'g(x): n', 2, 'Konstanta g(x)'),
          ...inpRow(12, 'Titik Uji x0', 1, 'Evaluasi komposisi di x0'),
          sec(14, 'HASIL KOMPOSISI (f o g)(x) = A x^2 + B x + C'),
          ...outRow(15, 'Koefisien A = a*m^2', '=D7*D10^2', 'Koefisien x^2 pada (f o g)(x)'),
          ...outRow(16, 'Koefisien B = 2*a*m*n + b*m', '=2*D7*D10*D11+D8*D10', 'Koefisien x pada (f o g)(x)'),
          ...outRow(17, 'Konstanta C = a*n^2 + b*n + c', '=D7*D11^2+D8*D11+D9', 'Konstanta pada (f o g)(x)'),
          ...outRow(18, 'Nilai (f o g)(x0)', '=D15*D12^2+D16*D12+D17', 'Sama dengan f(g(x0))'),
          ...outRow(19, 'Nilai (g o f)(x0)', '=D10*(D7*D12^2+D8*D12+D9)+D11', 'Evaluasi g(f(x0))'),
        ],
      },
      {
        id: 3,
        title: '3. FUNGSI INVERS',
        sheetName: '3_Fungsi_Invers',
        shortDesc: 'Invers Fungsi Linear & Pecahan Homografik f(x)=(ax+b)/(cx+d) + Verifikasi f(f^-1(x))',
        cells: [
          ...banner(
            'FUNCTION LAB · MODUL 3: FUNGSI INVERS f^-1(x)',
            'AHA MATH LAB — Menentukan Invers Fungsi Linear & Pecahan serta Verifikasi Identitas'
          ),
          sec(6, 'FUNGSI PECAHAN f(x) = (ax + b) / (cx + d)'),
          ...inpRow(7, 'Nilai a', 2, 'Koefisien x pembilang'),
          ...inpRow(8, 'Nilai b', 5, 'Konstanta pembilang'),
          ...inpRow(9, 'Nilai c', 3, 'Koefisien x penyebut (isi 0 untuk linear)'),
          ...inpRow(10, 'Nilai d', -4, 'Konstanta penyebut (isi 1 untuk linear)'),
          ...inpRow(11, 'Nilai Uji y0 untuk f^-1(y0)', 3, 'Nilai y yang diinverskan'),
          sec(13, 'RUMUS INVERS f^-1(x) = (-dx + b) / (cx - a)'),
          ...outRow(
            14,
            'Rumus f^-1(x)',
            '="(" & (-D10) & "x + " & D8 & ") / (" & D9 & "x - " & D7 & ")"',
            'Syarat domain invers: cx - a != 0',
            'String'
          ),
          ...outRow(15, 'Nilai x = f^-1(y0)', '=IF(D9*D11-D7=0,"Tak Terdefinisi",(-D10*D11+D8)/(D9*D11-D7))', 'Menghasilkan nilai x asal'),
          ...outRow(16, 'Verifikasi f(f^-1(y0))', '=IF(D15="Tak Terdefinisi","-",(D7*D15+D8)/(D9*D15+D10))', 'Harus kembali sama dengan y0'),
        ],
      },
      {
        id: 4,
        title: '4. EKSPONEN & LOGARITMA',
        sheetName: '4_Eksponen_Logaritma',
        shortDesc: 'Fungsi Eksponen f(x)=a*b^(kx)+c, Logaritma Basis Bebas & Pertumbuhan Majemuk',
        cells: [
          ...banner(
            'FUNCTION LAB · MODUL 4: FUNGSI EKSPONEN & LOGARITMA',
            'AHA MATH LAB — Evaluasi f(x) = a*b^(kx)+c, log_basis(y), dan Simulasi Pertumbuhan Majemuk'
          ),
          sec(6, 'FUNGSI EKSPONEN f(x) = a * b^(k*x) + c'),
          ...inpRow(7, 'Faktor Awal (a)', 2, 'Pengali depan'),
          ...inpRow(8, 'Basis (b > 0, b != 1)', 3, 'Bilangan pokok eksponen'),
          ...inpRow(9, 'Pengali Pangkat (k)', 1, 'Koefisien x pada pangkat'),
          ...inpRow(10, 'Pergeseran (c)', 0, 'Asimtot datar y = c'),
          ...inpRow(11, 'Nilai x0', 4, 'Titik evaluasi x0'),
          ...outRow(12, 'Nilai f(x0) = a*b^(k*x0)+c', '=D7*(D8^(D9*D11))+D10', 'Hasil evaluasi fungsi eksponen'),
          ...outRow(13, 'Nilai log_b(x0) (Jika x0 > 0)', '=IF(AND(D11>0,D8>0,D8<>1),LOG(D11,D8),"Syarat Numerus > 0")', 'Logaritma x0 dengan basis b'),
          sec(15, 'SIMULASI PERTUMBUHAN / PELURUHAN N(t) = N0 * (1 + r)^t'),
          ...inpRow(16, 'Nilai Awal N0', 1000, 'Populasi / modal awal'),
          ...inpRow(17, 'Laju r (mis. 0.05 = 5%)', 0.08, 'Positif = tumbuh, negatif = meluruh'),
          ...inpRow(18, 'Waktu Periode (t)', 10, 'Jumlah periode waktu'),
          ...outRow(19, 'Nilai Akhir N(t)', '=D16*((1+D17)^D18)', 'Hasil setelah t periode'),
        ],
      },
      {
        id: 5,
        title: '5. MUTLAK & PIECEWISE',
        sheetName: '5_Fungsi_Piecewise_Mutlak',
        shortDesc: 'Fungsi Nilai Mutlak |ax+b|+c, Fungsi Piecewise 3 Interval & Floor/Ceiling',
        cells: [
          ...banner(
            'FUNCTION LAB · MODUL 5: FUNGSI MUTLAK, PIECEWISE & TANGGA',
            'AHA MATH LAB — Evaluasi f(x) = p*|ax + b| + c, Fungsi Cabang & Pembulatan Tangga'
          ),
          sec(6, 'FUNGSI NILAI MUTLAK f(x) = p * |ax + b| + c'),
          ...inpRow(7, 'Pengali p', 2, 'Jika p < 0 kurva terbuka ke bawah'),
          ...inpRow(8, 'Koefisien a', 3, 'Koefisien di dalam mutlak'),
          ...inpRow(9, 'Konstanta b', -6, 'Titik balik di x = -b/a'),
          ...inpRow(10, 'Pergeseran Vertikal c', 1, 'Nilai ekstrim y = c'),
          ...inpRow(11, 'Nilai Uji x0', -1, 'Titik uji evaluasi'),
          ...outRow(12, 'Titik Puncak x_p = -b/a', '=IF(D8=0,0,-D9/D8)', 'Absis sudut kurva mutlak'),
          ...outRow(13, 'Nilai f(x0) = p*|a*x0+b|+c', '=D7*ABS(D8*D11+D9)+D10', 'Nilai fungsi mutlak di x0'),
          ...outRow(14, 'Piecewise g(x0) (3 Cabang)', '=IF(D11<0, D11^2, IF(D11<=5, 2*D11+1, 15))', 'x<0: x^2 | 0<=x<=5: 2x+1 | x>5: 15'),
          ...outRow(15, 'Floor(x0) & Ceiling(x0)', '="Floor: " & FLOOR(D11,1) & " | Ceil: " & CEILING(D11,1)', 'Fungsi tangga bilangan bulat terbesar/terkecil', 'String'),
        ],
      },
    ],
  },

  // --------------------------------------------------------------------------
  // 3. ALGEBRA_LAB
  // --------------------------------------------------------------------------
  ALGEBRA_LAB: {
    id: 'ALGEBRA_LAB',
    shortName: 'ALGEBRA_LAB',
    fullTitle: 'ALGEBRA LAB — Aljabar Kuadrat, Deret & Program Linear',
    tagline: 'Persamaan Kuadrat, Pertidaksamaan & Mutlak, Eksponen & Bentuk Akar, Barisan/Deret, Program Linear',
    controlSheet: 'AHA_ALGEBRA_LAB',
    protectPass: 'AHAALGEBRA2026',
    regApp: 'AHAAlgebraLab',
    procSuffix: 'AlgebraLab',
    basFilename: 'AHA_MATH_LAB_ALGEBRA_LAB.bas',
    xlsFilename: 'AHA_MATH_LAB_ALGEBRA_LAB_v1.9.0.xls',
    xlsmFilename: 'AHA_MATH_LAB_ALGEBRA_LAB_Protected.xlsm',
    vbsFilename: 'Buat_File_Excel_VBA_ALGEBRA_LAB.vbs',
    accentHex: '#0E7490',
    accentRgb: [14, 116, 144],
    modules: [
      {
        id: 1,
        title: '1. PERSAMAAN KUADRAT',
        sheetName: '1_Persamaan_Kuadrat_ABC',
        shortDesc: 'Akar x1 & x2, Diskriminan D, Jumlah/Hasil Kali Akar & Titik Puncak Parabola',
        cells: [
          ...banner(
            'ALGEBRA LAB · MODUL 1: PERSAMAAN KUADRAT ax^2 + bx + c = 0',
            'AHA MATH LAB — Rumus ABC, Diskriminan, Vieta & Sumbu Simetri Parabola'
          ),
          sec(6, 'INPUT KOEFISIEN ax^2 + bx + c = 0'),
          ...inpRow(7, 'Koefisien a (a != 0)', 1, 'Koefisien x^2'),
          ...inpRow(8, 'Koefisien b', -5, 'Koefisien x'),
          ...inpRow(9, 'Konstanta c', 6, 'Suku tetap'),
          sec(11, 'HASIL ANALISIS PERSAMAAN KUADRAT'),
          ...outRow(12, 'Diskriminan D = b^2 - 4ac', '=D8^2-4*D7*D9', 'Menentukan jenis akar real/imajiner'),
          ...outRow(13, 'Sifat Akar', '=IF(D12>0,"2 Akar Real Berbeda",IF(D12=0,"2 Akar Real Kembar","Akar Imajiner (D < 0)"))', 'Klasifikasi akar berdasarkan D', 'String'),
          ...outRow(14, 'Akar x1 = (-b + sqrt(D))/(2a)', '=IF(OR(D7=0,D12<0),"Tidak Real",(-D8+SQRT(D12))/(2*D7))', 'Akar pertama'),
          ...outRow(15, 'Akar x2 = (-b - sqrt(D))/(2a)', '=IF(OR(D7=0,D12<0),"Tidak Real",(-D8-SQRT(D12))/(2*D7))', 'Akar kedua'),
          ...outRow(16, 'Jumlah Akar (x1 + x2 = -b/a)', '=IF(D7=0,"-",-D8/D7)', 'Teorema Vieta penjumlahan'),
          ...outRow(17, 'Hasil Kali Akar (x1 * x2 = c/a)', '=IF(D7=0,"-",D9/D7)', 'Teorema Vieta perkalian'),
          ...outRow(18, 'Titik Puncak (xp, yp)', '="(" & ROUND(-D8/(2*D7),3) & ", " & ROUND(-D12/(4*D7),3) & ")"', 'Ekstrim parabola y = ax^2 + bx + c', 'String'),
        ],
      },
      {
        id: 2,
        title: '2. PERTIDAKSAMAAN',
        sheetName: '2_Pertidaksamaan_Mutlak',
        shortDesc: 'Interval Solusi Pertidaksamaan Kuadrat & Pertidaksamaan Nilai Mutlak |px+q| <= r',
        cells: [
          ...banner(
            'ALGEBRA LAB · MODUL 2: PERTIDAKSAMAAN KUADRAT & NILAI MUTLAK',
            'AHA MATH LAB — Menentukan Batas Interval Penyelesaian |px + q| <= r & ax^2 + bx + c >= 0'
          ),
          sec(6, 'BAGIAN A: PERTIDAKSAMAAN NILAI MUTLAK |px + q| <= r'),
          ...inpRow(7, 'Koefisien p', 2, 'Koefisien x di dalam mutlak'),
          ...inpRow(8, 'Konstanta q', -4, 'Konstanta di dalam mutlak'),
          ...inpRow(9, 'Batas Kanan r', 6, 'Jika r < 0 maka himpunan kosong'),
          ...outRow(10, 'Batas Bawah x', '=IF(OR(D9<0,D7=0),"Kosong",MIN((-D9-D8)/D7,(D9-D8)/D7))', 'Nilai minimum x yang memenuhi'),
          ...outRow(11, 'Batas Atas x', '=IF(OR(D9<0,D7=0),"Kosong",MAX((-D9-D8)/D7,(D9-D8)/D7))', 'Nilai maksimum x yang memenuhi'),
          ...outRow(12, 'Himpunan Penyelesaian', '=IF(D9<0,"Himpunan Kosong",ROUND(D10,3) & " <= x <= " & ROUND(D11,3))', 'Interval tertutup penyelesaian', 'String'),

          sec(14, 'BAGIAN B: UJI TITIK x0 PADA ax^2 + bx + c > 0'),
          ...inpRow(15, 'Nilai a, b, c (Contoh: a)', 1, 'Koefisien x^2'),
          ...inpRow(16, 'Nilai b', -2, 'Koefisien x'),
          ...inpRow(17, 'Nilai c', -8, 'Konstanta'),
          ...inpRow(18, 'Titik Uji x0', 5, 'Uji apakah x0 memenuhi > 0'),
          ...outRow(19, 'Status x0 Memenuhi > 0', '=IF(D15*D18^2+D16*D18+D17>0,"MEMENUHI (> 0)","TIDAK MEMENUHI")', 'Evaluasi langsung pada titik uji', 'String'),
        ],
      },
      {
        id: 3,
        title: '3. EKSPONEN & AKAR',
        sheetName: '3_Eksponen_Bentuk_Akar',
        shortDesc: 'Rasionalisasi Penyebut k/(a + b*sqrt(c)) & Persamaan Eksponen Linear',
        cells: [
          ...banner(
            'ALGEBRA LAB · MODUL 3: EKSPONEN & RASIONALISASI BENTUK AKAR',
            'AHA MATH LAB — Merasionalkan k / (a + b*sqrt(c)) & Solusi a^(px+q) = a^(rx+s)'
          ),
          sec(6, 'BAGIAN A: RASIONALISASI k / (a + b * sqrt(c))'),
          ...inpRow(7, 'Pembilang k', 10, 'Konstanta pembilang'),
          ...inpRow(8, 'Suku Bulat Penyebut (a)', 3, 'Bagian rasional penyebut'),
          ...inpRow(9, 'Koefisien Akar (b)', 1, 'Koefisien depan sqrt(c)'),
          ...inpRow(10, 'Bilangan Dalam Akar (c >= 0)', 5, 'Bilangan di dalam tanda akar'),
          ...outRow(11, 'Penyebut Baru (a^2 - b^2*c)', '=D8^2-(D9^2)*D10', 'Hasil kali dengan bentuk sekawan'),
          ...outRow(12, 'Nilai Desimal Ekspresi', '=IF(D8+D9*SQRT(D10)=0,"Pembagi 0",D7/(D8+D9*SQRT(D10)))', 'Nilai numerik hasil rasionalisasi'),
          sec(14, 'BAGIAN B: PERSAMAAN EKSPONEN a^(px+q) = a^(rx+s)'),
          ...inpRow(15, 'p (pangkat kiri)', 2, 'Koefisien x ruas kiri'),
          ...inpRow(16, 'q (konstanta kiri)', 3, 'Konstanta ruas kiri'),
          ...inpRow(17, 'r (pangkat kanan)', 1, 'Koefisien x ruas kanan'),
          ...inpRow(18, 's (konstanta kanan)', 7, 'Konstanta ruas kanan'),
          ...outRow(19, 'Solusi x = (s - q)/(p - r)', '=IF(D15=D17,"Tak Hingga / Kosong",(D18-D16)/(D15-D17))', 'Penyelesaian dari px + q = rx + s'),
        ],
      },
      {
        id: 4,
        title: '4. BARISAN & DERET',
        sheetName: '4_Barisan_Deret',
        shortDesc: 'Suku ke-n (Un), Jumlah Sn Aritmetika & Geometri, serta Deret Tak Hingga S_inf',
        cells: [
          ...banner(
            'ALGEBRA LAB · MODUL 4: BARISAN & DERET ARITMETIKA & GEOMETRI',
            'AHA MATH LAB — Menghitung Un, Sn, dan S_tak hingga secara Otomatis'
          ),
          sec(6, 'PARAMETER BARISAN & DERET'),
          ...inpRow(7, 'Suku Pertama (a / U1)', 4, 'Nilai awal barisan'),
          ...inpRow(8, 'Beda Aritmetika (b)', 3, 'Selisih antar suku (Un - U(n-1))'),
          ...inpRow(9, 'Rasio Geometri (r)', 0.5, 'Pembanding antar suku (Un / U(n-1))'),
          ...inpRow(10, 'Banyak Suku (n >= 1)', 10, 'Indeks suku ke-n'),
          sec(12, 'HASIL ARITMETIKA & GEOMETRI'),
          ...outRow(13, 'Un Aritmetika = a + (n-1)b', '=D7+(D10-1)*D8', 'Suku ke-n barisan aritmetika'),
          ...outRow(14, 'Sn Aritmetika = n/2*(2a+(n-1)b)', '=(D10/2)*(2*D7+(D10-1)*D8)', 'Jumlah n suku pertama aritmetika'),
          ...outRow(15, 'Un Geometri = a * r^(n-1)', '=D7*(D9^(D10-1))', 'Suku ke-n barisan geometri'),
          ...outRow(16, 'Sn Geometri', '=IF(D9=1,D7*D10,D7*(1-D9^D10)/(1-D9))', 'Jumlah n suku pertama geometri'),
          ...outRow(17, 'Deret Tak Hingga (|r| < 1)', '=IF(ABS(D9)<1,D7/(1-D9),"Divergen (|r| >= 1)")', 'Konvergen hanya jika -1 < r < 1'),
        ],
      },
      {
        id: 5,
        title: '5. PROGRAM LINEAR',
        sheetName: '5_Program_Linear_2Var',
        shortDesc: 'Titik Potong 2 Kendala Pertidaksamaan & Nilai Optimum Fungsi Objektif Z = cx + dy',
        cells: [
          ...banner(
            'ALGEBRA LAB · MODUL 5: PROGRAM LINEAR 2 VARIABEL (Z = cx + dy)',
            'AHA MATH LAB — Titik Pojok Daerah Himpunan Penyelesaian & Uji Nilai Optimum Maks/Min'
          ),
          sec(6, 'FUNGSI OBJEKTIF Z = c*x + d*y & DUA GARIS KENDALA <= '),
          ...inpRow(7, 'Koefisien Objektif c (x)', 4000, 'Bobot variabel x'),
          ...inpRow(8, 'Koefisien Objektif d (y)', 3000, 'Bobot variabel y'),
          ...inpRow(9, 'Kendala 1: a1*x + b1*y <= k1 -> a1', 2, 'Koefisien x kendala 1'),
          ...inpRow(10, 'b1', 1, 'Koefisien y kendala 1'),
          ...inpRow(11, 'k1', 100, 'Kapasitas kendala 1'),
          ...inpRow(12, 'Kendala 2: a2*x + b2*y <= k2 -> a2', 1, 'Koefisien x kendala 2'),
          ...inpRow(13, 'b2', 2, 'Koefisien y kendala 2'),
          ...inpRow(14, 'k2', 80, 'Kapasitas kendala 2'),
          sec(16, 'TITIK POJOK & NILAI FUNGSI OBJEKTIF Z'),
          ...outRow(17, 'Titik Potong x_int', '=IF((D9*D13-D10*D12)=0,0,(D11*D13-D10*D14)/(D9*D13-D10*D12))', 'Absis perpotongan dua kendala'),
          ...outRow(18, 'Titik Potong y_int', '=IF((D9*D13-D10*D12)=0,0,(D9*D14-D11*D12)/(D9*D13-D10*D12))', 'Ordinat perpotongan dua kendala'),
          ...outRow(19, 'Z di Sumbu X (min(k1/a1, k2/a2), 0)', '=D7*MIN(D11/D9,D14/D12)', 'Kandidat titik pojok (x_max, 0)'),
          ...outRow(20, 'Z di Sumbu Y (0, min(k1/b1, k2/b2))', '=D8*MIN(D11/D10,D14/D13)', 'Kandidat titik pojok (0, y_max)'),
          ...outRow(21, 'Z di Titik Potong (x_int, y_int)', '=IF(AND(D17>=0,D18>=0),D7*D17+D8*D18,0)', 'Nilai Z pada perpotongan dua garis'),
          ...outRow(22, 'Nilai Optimum Z Maksimum', '=MAX(D19,D20,D21)', 'Nilai maksimum Z di kuadran I'),
        ],
      },
    ],
  },

  // --------------------------------------------------------------------------
  // 4. POLYNOM_LAB
  // --------------------------------------------------------------------------
  POLYNOM_LAB: {
    id: 'POLYNOM_LAB',
    shortName: 'POLYNOM_LAB',
    fullTitle: 'POLYNOM LAB — Suku Banyak, Horner & Teorema Vieta',
    tagline: 'Operasi Polinomial Derajat 4, Skema Horner & Sisa, Uji Faktor Rasional, Teorema Vieta Kubik & Binomial Newton',
    controlSheet: 'AHA_POLYNOM_LAB',
    protectPass: 'AHAPOLYNOM2026',
    regApp: 'AHAPolynomLab',
    procSuffix: 'PolynomLab',
    basFilename: 'AHA_MATH_LAB_POLYNOM_LAB.bas',
    xlsFilename: 'AHA_MATH_LAB_POLYNOM_LAB_v1.9.0.xls',
    xlsmFilename: 'AHA_MATH_LAB_POLYNOM_LAB_Protected.xlsm',
    vbsFilename: 'Buat_File_Excel_VBA_POLYNOM_LAB.vbs',
    accentHex: '#6D28D9',
    accentRgb: [109, 40, 217],
    modules: [
      {
        id: 1,
        title: '1. OPERASI POLINOMIAL',
        sheetName: '1_Operasi_Polinomial',
        shortDesc: 'Penjumlahan, Pengurangan, dan Evaluasi P(x) & Q(x) berderajat hingga 4',
        cells: [
          ...banner(
            'POLYNOM LAB · MODUL 1: OPERASI SUKU BANYAK (DERAJAT 4)',
            'AHA MATH LAB — Menghitung P(x) + Q(x), P(x) - Q(x) & Nilai P(x0)'
          ),
          sec(6, 'KOEFISIEN P(x) & Q(x) DARI x^4 HINGGA x^0'),
          ...hdr(7, ['Suku', 'P(x)', 'Q(x)', 'P(x)+Q(x)', 'P(x)-Q(x)']),
          { r: 8, c: 2, kind: 'label', value: 'x^4' },
          { r: 8, c: 3, kind: 'input', value: 1 },
          { r: 8, c: 4, kind: 'input', value: 2 },
          { r: 8, c: 5, kind: 'output', formula: '=C8+D8', value: 0 },
          { r: 8, c: 6, kind: 'output', formula: '=C8-D8', value: 0 },
          { r: 9, c: 2, kind: 'label', value: 'x^3' },
          { r: 9, c: 3, kind: 'input', value: -3 },
          { r: 9, c: 4, kind: 'input', value: 1 },
          { r: 9, c: 5, kind: 'output', formula: '=C9+D9', value: 0 },
          { r: 9, c: 6, kind: 'output', formula: '=C9-D9', value: 0 },
          { r: 10, c: 2, kind: 'label', value: 'x^2' },
          { r: 10, c: 3, kind: 'input', value: 2 },
          { r: 10, c: 4, kind: 'input', value: -4 },
          { r: 10, c: 5, kind: 'output', formula: '=C10+D10', value: 0 },
          { r: 10, c: 6, kind: 'output', formula: '=C10-D10', value: 0 },
          { r: 11, c: 2, kind: 'label', value: 'x^1' },
          { r: 11, c: 3, kind: 'input', value: 5 },
          { r: 11, c: 4, kind: 'input', value: -2 },
          { r: 11, c: 5, kind: 'output', formula: '=C11+D11', value: 0 },
          { r: 11, c: 6, kind: 'output', formula: '=C11-D11', value: 0 },
          { r: 12, c: 2, kind: 'label', value: 'Konstanta x^0' },
          { r: 12, c: 3, kind: 'input', value: -6 },
          { r: 12, c: 4, kind: 'input', value: 7 },
          { r: 12, c: 5, kind: 'output', formula: '=C12+D12', value: 0 },
          { r: 12, c: 6, kind: 'output', formula: '=C12-D12', value: 0 },
          ...inpRow(14, 'Titik Uji x0', 2, 'Evaluasi nilai suku banyak di x = x0'),
          ...outRow(15, 'Nilai P(x0)', '=C8*D14^4+C9*D14^3+C10*D14^2+C11*D14+C12', 'Substitusi x0 ke P(x)'),
          ...outRow(16, 'Nilai Q(x0)', '=D8*D14^4+D9*D14^3+D10*D14^2+D11*D14+D12', 'Substitusi x0 ke Q(x)'),
        ],
      },
      {
        id: 2,
        title: '2. HORNER & TEOREMA SISA',
        sheetName: '2_Metode_Horner_Sisa',
        shortDesc: 'Skema Horner Otomatis P(x) dibagi (x - k) menghasilkan Koefisien H(x) & Sisa S',
        cells: [
          ...banner(
            'POLYNOM LAB · MODUL 2: PEMBAGIAN HORNER & TEOREMA SISA',
            'AHA MATH LAB — Skema Horner P(x) = a4 x^4 + a3 x^3 + a2 x^2 + a1 x + a0 dibagi (x - k)'
          ),
          ...inpRow(6, 'Akar Pembagi k (pada (x - k))', 2, 'Contoh: dibagi (x - 2) -> k = 2; dibagi (x + 3) -> k = -3'),
          sec(8, 'TABEL SKEMA HORNER OTOMATIS'),
          ...hdr(9, ['Langkah', 'x^4 (a4)', 'x^3 (a3)', 'x^2 (a2)', 'x^1 (a1)', 'x^0 (a0)']),
          { r: 10, c: 2, kind: 'label', value: 'Koefisien P(x)' },
          { r: 10, c: 3, kind: 'input', value: 2 },
          { r: 10, c: 4, kind: 'input', value: -3 },
          { r: 10, c: 5, kind: 'input', value: 0 },
          { r: 10, c: 6, kind: 'input', value: 4 },
          { r: 10, c: 7, kind: 'input', value: -5 },
          { r: 11, c: 2, kind: 'label', value: 'Perkalian k*hasil' },
          { r: 11, c: 3, kind: 'note', value: 0 },
          { r: 11, c: 4, kind: 'output', formula: '=$D$6*C12', value: 0 },
          { r: 11, c: 5, kind: 'output', formula: '=$D$6*D12', value: 0 },
          { r: 11, c: 6, kind: 'output', formula: '=$D$6*E12', value: 0 },
          { r: 11, c: 7, kind: 'output', formula: '=$D$6*F12', value: 0 },
          { r: 12, c: 2, kind: 'label', value: 'Hasil H(x) & Sisa' },
          { r: 12, c: 3, kind: 'output', formula: '=C10', value: 0 },
          { r: 12, c: 4, kind: 'output', formula: '=D10+D11', value: 0 },
          { r: 12, c: 5, kind: 'output', formula: '=E10+E11', value: 0 },
          { r: 12, c: 6, kind: 'output', formula: '=F10+F11', value: 0 },
          { r: 12, c: 7, kind: 'output', formula: '=G10+G11', value: 0 },
          ...outRow(14, 'Sisa Pembagian S = P(k)', '=G12', 'Jika S = 0 maka (x - k) adalah faktor'),
          ...outRow(15, 'Status Faktor', '=IF(D14=0,"(x - k) ADALAH FAKTOR","Bukan Faktor (Sisa != 0)")', 'Berdasarkan Teorema Faktor', 'String'),
        ],
      },
      {
        id: 3,
        title: '3. TEOREMA FAKTOR',
        sheetName: '3_Teorema_Faktor_Akar',
        shortDesc: 'Pemindaian Otomatis Kandidat Akar Bulat k = -5..5 untuk Suku Banyak Derajat 3',
        cells: [
          ...banner(
            'POLYNOM LAB · MODUL 3: TEOREMA FAKTOR & PEMINDAI AKAR BULAT',
            'AHA MATH LAB — Menemukan Akar Bulat P(x) = a*x^3 + b*x^2 + c*x + d pada k = -5 s.d. 5'
          ),
          sec(6, 'KOEFISIEN KUBIK P(x) = a*x^3 + b*x^2 + c*x + d'),
          ...inpRow(7, 'Koefisien a (x^3)', 1, 'Koefisien pangkat 3'),
          ...inpRow(8, 'Koefisien b (x^2)', -6, 'Koefisien pangkat 2'),
          ...inpRow(9, 'Koefisien c (x^1)', 11, 'Koefisien pangkat 1'),
          ...inpRow(10, 'Konstanta d (x^0)', -6, 'Suku tetap'),
          sec(12, 'TABEL UJI KANDIDAT AKAR k (-5 s.d. 5)'),
          ...hdr(13, ['Kandidat k', 'Nilai P(k)', 'Status Faktor']),
          ...[-5, -4, -3, -2, -1, 0, 1, 2, 3, 4, 5].flatMap((kVal, idx) => {
            const rr = 14 + idx;
            return [
              { r: rr, c: 2, kind: 'input' as const, value: kVal },
              {
                r: rr,
                c: 3,
                kind: 'output' as const,
                formula: `=$D$7*B${rr}^3+$D$8*B${rr}^2+$D$9*B${rr}+$D$10`,
                value: 0,
              },
              {
                r: rr,
                c: 4,
                kind: 'textout' as const,
                formula: `=IF(C${rr}=0,"FAKTOR (x = " & B${rr} & ")","-")`,
                formulaType: 'String' as const,
                value: '-',
              },
            ];
          }),
        ],
      },
      {
        id: 4,
        title: '4. TEOREMA VIETA',
        sheetName: '4_Teorema_Vieta_Kubik',
        shortDesc: 'Relasi Akar-Akar Persamaan Kubik x1+x2+x3, x1x2+x1x3+x2x3, x1x2x3 & Jumlah Kuadrat',
        cells: [
          ...banner(
            'POLYNOM LAB · MODUL 4: TEOREMA VIETA PERSAMAAN KUBIK',
            'AHA MATH LAB — Analisis Sifat Simetri Akar Persamaan ax^3 + bx^2 + cx + d = 0'
          ),
          sec(6, 'KOEFISIEN PERSAMAAN KUBIK ax^3 + bx^2 + cx + d = 0'),
          ...inpRow(7, 'Koefisien a (a != 0)', 2, 'Koefisien x^3'),
          ...inpRow(8, 'Koefisien b', -10, 'Koefisien x^2'),
          ...inpRow(9, 'Koefisien c', 14, 'Koefisien x'),
          ...inpRow(10, 'Konstanta d', -6, 'Suku tetap'),
          sec(12, 'HASIL TEOREMA VIETA'),
          ...outRow(13, 'x1 + x2 + x3 = -b/a', '=IF(D7=0,"-",-D8/D7)', 'Jumlah ketiga akar'),
          ...outRow(14, 'x1x2 + x1x3 + x2x3 = c/a', '=IF(D7=0,"-",D9/D7)', 'Jumlah hasil kali dua akar'),
          ...outRow(15, 'x1 * x2 * x3 = -d/a', '=IF(D7=0,"-",-D10/D7)', 'Hasil kali ketiga akar'),
          ...outRow(16, 'x1^2 + x2^2 + x3^2', '=IF(D7=0,"-",D13^2-2*D14)', '(x1+x2+x3)^2 - 2(x1x2+x1x3+x2x3)'),
          ...outRow(17, '1/x1 + 1/x2 + 1/x3', '=IF(OR(D7=0,D15=0),"Penyebut 0",D14/D15)', 'Jumlah kebalikan akar-akar'),
        ],
      },
      {
        id: 5,
        title: '5. EKSPANSI BINOMIAL',
        sheetName: '5_Identitas_Ekspansi',
        shortDesc: 'Ekspansi Binomial Newton (ax + b)^n untuk n = 1..6 beserta Koefisien Kombinasi',
        cells: [
          ...banner(
            'POLYNOM LAB · MODUL 5: EKSPANSI BINOMIAL NEWTON (ax + b)^n',
            'AHA MATH LAB — Menghitung Koefisien Suku ke-k pada Ekspansi (ax + b)^n (n = 1 s.d. 6)'
          ),
          ...inpRow(6, 'Koefisien a (pada ax)', 2, 'Koefisien suku pertama'),
          ...inpRow(7, 'Konstanta b', -1, 'Suku kedua'),
          ...inpRow(8, 'Pangkat n (1 s.d. 6)', 4, 'Ordo ekspansi binomial'),
          sec(10, 'KOEFISIEN EKSPANSI PER PANGKAT x^(n-k)'),
          ...hdr(11, ['Indeks k', 'C(n,k)', 'Koefisien Suku C(n,k)*a^(n-k)*b^k', 'Pangkat x']),
          ...[0, 1, 2, 3, 4, 5, 6].flatMap((kIdx) => {
            const rr = 12 + kIdx;
            return [
              { r: rr, c: 2, kind: 'label' as const, value: kIdx },
              {
                r: rr,
                c: 3,
                kind: 'output' as const,
                formula: `=IF(B${rr}>$D$8,0,COMBIN($D$8,B${rr}))`,
                value: 0,
              },
              {
                r: rr,
                c: 4,
                kind: 'output' as const,
                formula: `=IF(B${rr}>$D$8,0,COMBIN($D$8,B${rr})*($D$6^($D$8-B${rr}))*($D$7^B${rr}))`,
                value: 0,
              },
              {
                r: rr,
                c: 5,
                kind: 'textout' as const,
                formula: `=IF(B${rr}>$D$8,"-","x^" & ($D$8-B${rr}))`,
                formulaType: 'String' as const,
                value: '-',
              },
            ];
          }),
        ],
      },
    ],
  },

  // --------------------------------------------------------------------------
  // 5. CALCULUS_LAB
  // --------------------------------------------------------------------------
  CALCULUS_LAB: {
    id: 'CALCULUS_LAB',
    shortName: 'CALCULUS_LAB',
    fullTitle: 'CALCULUS LAB — Limit, Turunan, Integral & Volume Putar',
    tagline: 'Limit Numerik & Tak Hingga, Turunan & Garis Singgung, Nilai Stasioner, Integral Tentu & Volume Cakram',
    controlSheet: 'AHA_CALCULUS_LAB',
    protectPass: 'AHACALCULUS2026',
    regApp: 'AHACalculusLab',
    procSuffix: 'CalculusLab',
    basFilename: 'AHA_MATH_LAB_CALCULUS_LAB.bas',
    xlsFilename: 'AHA_MATH_LAB_CALCULUS_LAB_v1.9.0.xls',
    xlsmFilename: 'AHA_MATH_LAB_CALCULUS_LAB_Protected.xlsm',
    vbsFilename: 'Buat_File_Excel_VBA_CALCULUS_LAB.vbs',
    accentHex: '#B45309',
    accentRgb: [180, 83, 9],
    modules: [
      {
        id: 1,
        title: '1. LIMIT FUNGSI',
        sheetName: '1_Limit_Aljabar_TakHingga',
        shortDesc: 'Pendekatan Limit Kiri/Kanan (x->c) & Limit Tak Hingga Fungsi Rasional Kuadrat',
        cells: [
          ...banner(
            'CALCULUS LAB · MODUL 1: LIMIT FUNGSI ALJABAR & TAK HINGGA',
            'AHA MATH LAB — Evaluasi Limit x -> c (Kiri/Kanan) & Limit x -> Tak Hingga (ax^2+bx+c)/(px^2+qx+r)'
          ),
          sec(6, 'BAGIAN A: LIMIT TAK HINGGA lim(x->inf) (ax^2+bx+c)/(px^2+qx+r)'),
          ...inpRow(7, 'Pembilang a (x^2)', 6, 'Koefisien pangkat tertinggi pembilang'),
          ...inpRow(8, 'Pembilang b (x)', 4, 'Koefisien x pembilang'),
          ...inpRow(9, 'Pembilang c', -2, 'Konstanta pembilang'),
          ...inpRow(10, 'Penyebut p (x^2)', 2, 'Koefisien pangkat tertinggi penyebut'),
          ...inpRow(11, 'Penyebut q (x)', -5, 'Koefisien x penyebut'),
          ...inpRow(12, 'Penyebut r', 1, 'Konstanta penyebut'),
          ...outRow(13, 'Nilai Limit Tak Hingga', '=IF(AND(D7=0,D10=0),IF(D11=0,"Tak Hingga",D8/D11),IF(D10=0,"Tak Hingga (+/- inf)",D7/D10))', 'Jika derajat sama = a/p'),

          sec(15, 'BAGIAN B: PENDEKATAN LIMIT x -> c pada (x^2 - c^2)/(x - c)'),
          ...inpRow(16, 'Titik Limit c', 3, 'Pendekatan x -> c'),
          ...outRow(17, 'Limit Kiri (c - 0.0001)', '=((D16-0.0001)^2-D16^2)/((D16-0.0001)-D16)', 'Pendekatan dari kiri'),
          ...outRow(18, 'Limit Kanan (c + 0.0001)', '=((D16+0.0001)^2-D16^2)/((D16+0.0001)-D16)', 'Pendekatan dari kanan'),
        ],
      },
      {
        id: 2,
        title: '2. TURUNAN & SINGGUNG',
        sheetName: '2_Turunan_Polinomial',
        shortDesc: "Turunan Pertama f'(x), Kedua f''(x), Gradien & Persamaan Garis Singgung di x0",
        cells: [
          ...banner(
            'CALCULUS LAB · MODUL 2: TURUNAN POLINOMIAL & GARIS SINGGUNG',
            'AHA MATH LAB — Menghitung Turunan f(x) = ax^4+bx^3+cx^2+dx+e dan Garis Singgung di x0'
          ),
          sec(6, 'KOEFISIEN f(x) = a*x^4 + b*x^3 + c*x^2 + d*x + e'),
          ...inpRow(7, 'Koefisien a (x^4)', 0, 'Koefisien x^4'),
          ...inpRow(8, 'Koefisien b (x^3)', 1, 'Koefisien x^3'),
          ...inpRow(9, 'Koefisien c (x^2)', -3, 'Koefisien x^2'),
          ...inpRow(10, 'Koefisien d (x)', 2, 'Koefisien x'),
          ...inpRow(11, 'Konstanta e', 5, 'Suku tetap'),
          ...inpRow(12, 'Titik Singgung x0', 2, 'Absis titik singgung'),
          sec(14, 'HASIL TURUNAN & PERSAMAAN GARIS SINGGUNG'),
          ...outRow(15, 'Koordinat y0 = f(x0)', '=D7*D12^4+D8*D12^3+D9*D12^2+D10*D12+D11', 'Ordinat titik singgung'),
          ...outRow(16, "Gradien m = f'(x0)", '=4*D7*D12^3+3*D8*D12^2+2*D9*D12+D10', 'Nilai turunan pertama di x0'),
          ...outRow(17, "Turunan Kedua f''(x0)", '=12*D7*D12^2+6*D8*D12+2*D9', 'Kelengkungan kurva di x0'),
          ...outRow(18, 'Garis Singgung y = mx + k', '="y = " & ROUND(D16,3) & "x + (" & ROUND(D15-D16*D12,3) & ")"', 'Persamaan garis singgung kurva', 'String'),
          ...outRow(19, 'Gradien Garis Normal (-1/m)', '=IF(D16=0,"Tegak (Tak Terdefinisi)",-1/D16)', 'Tegak lurus garis singgung'),
        ],
      },
      {
        id: 3,
        title: '3. NILAI STASIONER',
        sheetName: '3_Nilai_Stasioner_Optimum',
        shortDesc: 'Mencari Titik Stasioner Fungsi Kubik, Uji Turunan Kedua & Jenis Ekstrim (Maks/Min)',
        cells: [
          ...banner(
            'CALCULUS LAB · MODUL 3: TITIK STASIONER & EKSTRIM FUNGSI KUBIK',
            'AHA MATH LAB — Menentukan Titik Balik Maksimum/Minimum Lokal dari f(x) = ax^3+bx^2+cx+d'
          ),
          ...inpRow(6, 'Koefisien a (x^3, a != 0)', 1, 'Koefisien kubik'),
          ...inpRow(7, 'Koefisien b (x^2)', -3, 'Koefisien kuadrat'),
          ...inpRow(8, 'Koefisien c (x)', -9, 'Koefisien linear'),
          ...inpRow(9, 'Konstanta d', 5, 'Suku tetap'),
          sec(11, "ANALISIS f'(x) = 3ax^2 + 2bx + c = 0"),
          ...outRow(12, "Diskriminan f'(x) = (2b)^2 - 12ac", '=(2*D7)^2-12*D6*D8', 'Syarat D >= 0 untuk titik stasioner real'),
          ...outRow(13, 'x Stasioner 1', '=IF(OR(D6=0,D12<0),"Tidak Real",(-2*D7+SQRT(D12))/(6*D6))', 'Kandidat ekstrim pertama'),
          ...outRow(14, 'Nilai f(x_stat1)', '=IF(D13="Tidak Real","-",D6*D13^3+D7*D13^2+D8*D13+D9)', 'Nilai stasioner pertama'),
          ...outRow(15, 'Jenis Ekstrim 1 (Uji f\'\')', '=IF(D13="Tidak Real","-",IF(6*D6*D13+2*D7>0,"MINIMUM LOKAL",IF(6*D6*D13+2*D7<0,"MAKSIMUM LOKAL","TITIK BELOK")))', 'Uji f\'\'(x)', 'String'),
          ...outRow(16, 'x Stasioner 2', '=IF(OR(D6=0,D12<0),"Tidak Real",(-2*D7-SQRT(D12))/(6*D6))', 'Kandidat ekstrim kedua'),
          ...outRow(17, 'Nilai f(x_stat2)', '=IF(D16="Tidak Real","-",D6*D16^3+D7*D16^2+D8*D16+D9)', 'Nilai stasioner kedua'),
          ...outRow(18, 'Jenis Ekstrim 2 (Uji f\'\')', '=IF(D16="Tidak Real","-",IF(6*D6*D16+2*D7>0,"MINIMUM LOKAL",IF(6*D6*D16+2*D7<0,"MAKSIMUM LOKAL","TITIK BELOK")))', 'Uji f\'\'(x)', 'String'),
        ],
      },
      {
        id: 4,
        title: '4. INTEGRAL TENTU',
        sheetName: '4_Integral_Tentu_Luas',
        shortDesc: 'Integral Tentu Eksak Int_a^b (px^3+qx^2+rx+s) dx & Pendekatan Riemann Trapesium',
        cells: [
          ...banner(
            'CALCULUS LAB · MODUL 4: INTEGRAL TENTU & PENDEKATAN RIEMANN',
            'AHA MATH LAB — Menghitung Nilai Eksak Integral Tentu & Perbandingan Aturan Trapesium'
          ),
          ...inpRow(6, 'Koefisien p (x^3)', 0, 'Suku pangkat 3'),
          ...inpRow(7, 'Koefisien q (x^2)', 3, 'Suku kuadrat'),
          ...inpRow(8, 'Koefisien r (x)', 2, 'Suku linear'),
          ...inpRow(9, 'Konstanta s', 1, 'Konstanta'),
          ...inpRow(10, 'Batas Bawah (a)', 0, 'Batas awal integrasi'),
          ...inpRow(11, 'Batas Atas (b)', 4, 'Batas akhir integrasi'),
          sec(13, 'HASIL ANTITURUNAN F(x) & INTEGRAL TENTU'),
          ...outRow(14, 'Nilai Antiturunan F(b)', '=(D6/4)*D11^4+(D7/3)*D11^3+(D8/2)*D11^2+D9*D11', 'Evaluasi di batas atas b'),
          ...outRow(15, 'Nilai Antiturunan F(a)', '=(D6/4)*D10^4+(D7/3)*D10^3+(D8/2)*D10^2+D9*D10', 'Evaluasi di batas bawah a'),
          ...outRow(16, 'Integral Tentu Eksak = F(b) - F(a)', '=D14-D15', 'Luas bertanda di bawah kurva'),
          ...outRow(17, 'Lebar Partisi dx (n=4)', '=(D11-D10)/4', 'Interval Riemann dengan 4 partisi'),
        ],
      },
      {
        id: 5,
        title: '5. VOLUME BENDA PUTAR',
        sheetName: '5_Volume_Benda_Putar',
        shortDesc: 'Volume Benda Putar sumbu-X Metode Cakram untuk Kurva Linear/Kuadrat & Kinematika',
        cells: [
          ...banner(
            'CALCULUS LAB · MODUL 5: VOLUME BENDA PUTAR (METODE CAKRAM)',
            'AHA MATH LAB — Volume Putar sumbu-X: V = pi * Int_a^b (mx + c)^2 dx'
          ),
          ...inpRow(6, 'Gradien Garis m (y = mx + c)', 1, 'Contoh: y = x -> m = 1, c = 0'),
          ...inpRow(7, 'Konstanta c', 1, 'Konstanta fungsi linear'),
          ...inpRow(8, 'Batas Bawah (a)', 0, 'Batas awal sumbu-X'),
          ...inpRow(9, 'Batas Atas (b)', 3, 'Batas akhir sumbu-X'),
          sec(11, 'HASIL INTEGRAL VOLUME CAKRAM'),
          ...outRow(12, 'Koefisien Integral (Tanpa pi)', '=(D6^2/3)*(D9^3-D8^3)+D6*D7*(D9^2-D8^2)+(D7^2)*(D9-D8)', 'Hasil Integral [m^2 x^3 / 3 + mcx^2 + c^2 x]_a^b'),
          ...outRow(13, 'Volume Eksak (dalam pi)', '=ROUND(D12,4) & " pi"', 'Bentuk eksak kelipatan pi', 'String'),
          ...outRow(14, 'Volume Numerik (Satuan Kubik)', '=PI()*D12', 'Nilai desimal dikali PI()'),
        ],
      },
    ],
  },

  // --------------------------------------------------------------------------
  // 6. TRIGONO_LAB
  // --------------------------------------------------------------------------
  TRIGONO_LAB: {
    id: 'TRIGONO_LAB',
    shortName: 'TRIGONO_LAB',
    fullTitle: 'TRIGONO LAB — Trigonometri, Segitiga & Gelombang',
    tagline: 'Sudut & Kuadran, Identitas & Sudut Rangkap, Aturan Sinus/Cosinus, Gelombang y=A sin(kx+b)+c, Sudut Elevasi',
    controlSheet: 'AHA_TRIGONO_LAB',
    protectPass: 'AHATRIGONO2026',
    regApp: 'AHATrigonoLab',
    procSuffix: 'TrigonoLab',
    basFilename: 'AHA_MATH_LAB_TRIGONO_LAB.bas',
    xlsFilename: 'AHA_MATH_LAB_TRIGONO_LAB_v1.9.0.xls',
    xlsmFilename: 'AHA_MATH_LAB_TRIGONO_LAB_Protected.xlsm',
    vbsFilename: 'Buat_File_Excel_VBA_TRIGONO_LAB.vbs',
    accentHex: '#BE123C',
    accentRgb: [190, 18, 60],
    modules: [
      {
        id: 1,
        title: '1. SUDUT & KUADRAN',
        sheetName: '1_Sudut_Istimewa_Kuadran',
        shortDesc: 'Konversi Derajat ke Radian, Posisi Kuadran & 6 Rasio Trigonometri Otomatis',
        cells: [
          ...banner(
            'TRIGONO LAB · MODUL 1: SUDUT, RADIAN, KUADRAN & 6 RASIO TRIGONOMETRI',
            'AHA MATH LAB — Menghitung sin, cos, tan, csc, sec, cot beserta Identifikasi Kuadran'
          ),
          ...inpRow(6, 'Besar Sudut (Derajat)', 60, 'Masukkan sudut bebas (mis. 30, 45, 135, 240)'),
          sec(8, 'KONVERSI, KUADRAN & NILAI RASIO TRIGONOMETRI'),
          ...outRow(9, 'Sudut dalam Radian', '=RADIANS(D6)', 'Nilai sudut dalam satuan radian'),
          ...outRow(10, 'Posisi Kuadran (0-360 deg)', '=IF(MOD(D6,360)=0,"Sumbu X+",IF(MOD(D6,360)<90,"Kuadran I",IF(MOD(D6,360)=90,"Sumbu Y+",IF(MOD(D6,360)<180,"Kuadran II",IF(MOD(D6,360)=180,"Sumbu X-",IF(MOD(D6,360)<270,"Kuadran III",IF(MOD(D6,360)=270,"Sumbu Y-","Kuadran IV")))))))', 'Letak terminal sudut', 'String'),
          ...outRow(11, 'sin(sudut)', '=ROUND(SIN(RADIANS(D6)),6)', 'Nilai sinus'),
          ...outRow(12, 'cos(sudut)', '=ROUND(COS(RADIANS(D6)),6)', 'Nilai kosinus'),
          ...outRow(13, 'tan(sudut)', '=IF(ABS(COS(RADIANS(D6)))<0.000001,"Tak Terdefinisi",ROUND(TAN(RADIANS(D6)),6))', 'Nilai tangen'),
          ...outRow(14, 'csc(sudut) = 1/sin', '=IF(ABS(SIN(RADIANS(D6)))<0.000001,"Tak Terdefinisi",ROUND(1/SIN(RADIANS(D6)),6))', 'Nilai kosekan'),
          ...outRow(15, 'sec(sudut) = 1/cos', '=IF(ABS(COS(RADIANS(D6)))<0.000001,"Tak Terdefinisi",ROUND(1/COS(RADIANS(D6)),6))', 'Nilai sekan'),
          ...outRow(16, 'cot(sudut) = cos/sin', '=IF(ABS(SIN(RADIANS(D6)))<0.000001,"Tak Terdefinisi",ROUND(COS(RADIANS(D6))/SIN(RADIANS(D6)),6))', 'Nilai kotangen'),
        ],
      },
      {
        id: 2,
        title: '2. IDENTITAS & RANGKAP',
        sheetName: '2_Identitas_Persamaan',
        shortDesc: 'Pembuktian sin^2+cos^2=1, Sudut Rangkap sin(2A)/cos(2A), serta sin(A+B) & cos(A+B)',
        cells: [
          ...banner(
            'TRIGONO LAB · MODUL 2: IDENTITAS, SUDUT RANGKAP & PENJUMLAHAN SUDUT',
            'AHA MATH LAB — Verifikasi Identitas & Rumus sin(A+-B), cos(A+-B), sin(2A), cos(2A)'
          ),
          ...inpRow(6, 'Sudut A (Derajat)', 30, 'Sudut pertama'),
          ...inpRow(7, 'Sudut B (Derajat)', 45, 'Sudut kedua'),
          sec(9, 'HASIL IDENTITAS & RUMUS SUDUT'),
          ...outRow(10, 'Identitas sin^2(A) + cos^2(A)', '=ROUND(SIN(RADIANS(D6))^2+COS(RADIANS(D6))^2,6)', 'Selalu bernilai 1'),
          ...outRow(11, 'sin(2A) = 2 sin(A) cos(A)', '=ROUND(2*SIN(RADIANS(D6))*COS(RADIANS(D6)),6)', 'Sudut rangkap sinus'),
          ...outRow(12, 'cos(2A) = cos^2(A) - sin^2(A)', '=ROUND(COS(RADIANS(D6))^2-SIN(RADIANS(D6))^2,6)', 'Sudut rangkap kosinus'),
          ...outRow(13, 'sin(A + B)', '=ROUND(SIN(RADIANS(D6))*COS(RADIANS(D7))+COS(RADIANS(D6))*SIN(RADIANS(D7)),6)', 'sinA cosB + cosA sinB'),
          ...outRow(14, 'cos(A + B)', '=ROUND(COS(RADIANS(D6))*COS(RADIANS(D7))-SIN(RADIANS(D6))*SIN(RADIANS(D7)),6)', 'cosA cosB - sinA sinB'),
          ...outRow(15, 'sin(A - B)', '=ROUND(SIN(RADIANS(D6))*COS(RADIANS(D7))-COS(RADIANS(D6))*SIN(RADIANS(D7)),6)', 'sinA cosB - cosA sinB'),
        ],
      },
      {
        id: 3,
        title: '3. ATURAN SINUS & COSINUS',
        sheetName: '3_Aturan_Sinus_Cosinus',
        shortDesc: 'Menyelesaikan Segitiga Sisi-Sudut-Sisi (a, b, sudut C) & Luas Segitiga',
        cells: [
          ...banner(
            'TRIGONO LAB · MODUL 3: ATURAN SINUS, COSINUS & LUAS SEGITIGA',
            'AHA MATH LAB — Input Sisi a, Sisi b, dan Sudut Apit C -> Hitung Sisi c, Sudut A/B & Luas'
          ),
          ...inpRow(6, 'Panjang Sisi a', 8, 'Sisi di depan sudut A'),
          ...inpRow(7, 'Panjang Sisi b', 10, 'Sisi di depan sudut B'),
          ...inpRow(8, 'Sudut Apit C (Derajat)', 60, 'Sudut di antara sisi a dan b (0 < C < 180)'),
          sec(10, 'HASIL PERHITUNGAN SEGITIGA'),
          ...outRow(11, 'Panjang Sisi c (Aturan Cosinus)', '=SQRT(D6^2+D7^2-2*D6*D7*COS(RADIANS(D8)))', 'c = sqrt(a^2 + b^2 - 2ab cos C)'),
          ...outRow(12, 'Sudut A (Derajat)', '=IF(D11=0,0,DEGREES(ACOS((D7^2+D11^2-D6^2)/(2*D7*D11))))', 'Menggunakan aturan cosinus'),
          ...outRow(13, 'Sudut B (Derajat)', '=180-D8-D12', 'Jumlah sudut segitiga = 180 deg'),
          ...outRow(14, 'Keliling Segitiga', '=D6+D7+D11', 'a + b + c'),
          ...outRow(15, 'Luas Segitiga = 0.5*a*b*sin(C)', '=0.5*D6*D7*SIN(RADIANS(D8))', 'Luas segitiga dengan dua sisi & sudut apit'),
        ],
      },
      {
        id: 4,
        title: '4. GELOMBANG TRIG',
        sheetName: '4_Grafik_Gelombang_Trig',
        shortDesc: 'Amplitudo, Periode, Maks/Min & Tabel 9 Titik Kurva y = A sin(kx + b) + c',
        cells: [
          ...banner(
            'TRIGONO LAB · MODUL 4: KARAKTERISTIK GRAFIK y = A sin(kx + b) + c',
            'AHA MATH LAB — Menghitung Amplitudo, Periode, Nilai Maksimum/Minimum & Tabel Sudut'
          ),
          ...inpRow(6, 'Amplitudo Pengali A', 3, 'Amplitudo = |A|'),
          ...inpRow(7, 'Frekuensi Sudut k', 2, 'Periode = 360 / |k| derajat'),
          ...inpRow(8, 'Pergeseran Fase b (derajat)', 30, 'Sudut geser fase'),
          ...inpRow(9, 'Pergeseran Vertikal c', 1, 'Sumbu keseimbangan y = c'),
          ...outRow(10, 'Amplitudo |A|', '=ABS(D6)', 'Simpangan maksimum dari sumbu tengah'),
          ...outRow(11, 'Periode (Derajat)', '=IF(D7=0,0,360/ABS(D7))', 'Panjang satu gelombang penuh'),
          ...outRow(12, 'Nilai Maksimum & Minimum', '="Maks: " & (D9+ABS(D6)) & " | Min: " & (D9-ABS(D6))', 'Rentang Range fungsi gelombang', 'String'),
          sec(14, 'TABEL NILAI KURVA (0 s.d. 360 DERAJAT)'),
          ...hdr(15, ['Sudut x (deg)', 'y = A sin(kx+b) + c']),
          ...[0, 45, 90, 135, 180, 225, 270, 315, 360].flatMap((deg, idx) => [
            { r: 16 + idx, c: 2, kind: 'input' as const, value: deg },
            {
              r: 16 + idx,
              c: 3,
              kind: 'output' as const,
              formula: `=ROUND($D$6*SIN(RADIANS($D$7*B${16 + idx}+$D$8))+$D$9,4)`,
              value: 0,
            },
          ]),
        ],
      },
      {
        id: 5,
        title: '5. ELEVASI & DEPRESI',
        sheetName: '5_Aplikasi_Sudut_Elevasi',
        shortDesc: 'Menghitung Tinggi Objek/Gedung dari Jarak Mendatar, Tinggi Pengamat & Sudut Elevasi',
        cells: [
          ...banner(
            'TRIGONO LAB · MODUL 5: APLIKASI SUDUT ELEVASI & DEPRESI',
            'AHA MATH LAB — Mengukur Tinggi Gedung / Menara dan Jarak Pandang dengan Trigonometri'
          ),
          ...inpRow(6, 'Jarak Datar Pengamat (meter)', 40, 'Jarak horizontal ke kaki gedung'),
          ...inpRow(7, 'Sudut Elevasi (Derajat)', 37, 'Sudut pandang ke puncak gedung (0 < theta < 90)'),
          ...inpRow(8, 'Tinggi Mata Pengamat (meter)', 1.6, 'Ketinggian alat/mata dari tanah'),
          ...outRow(9, 'Tinggi Bagian Atas = d * tan(theta)', '=D6*TAN(RADIANS(D7))', 'Tinggi dari garis mata ke puncak'),
          ...outRow(10, 'Tinggi Total Gedung (meter)', '=D9+D8', 'Tinggi atas + tinggi mata pengamat'),
          ...outRow(11, 'Jarak Miring (Garis Pandang)', '=D6/COS(RADIANS(D7))', 'Sisi miring segitiga pengamatan'),
        ],
      },
    ],
  },

  // --------------------------------------------------------------------------
  // 7. VECTOR_LAB
  // --------------------------------------------------------------------------
  VECTOR_LAB: {
    id: 'VECTOR_LAB',
    shortName: 'VECTOR_LAB',
    fullTitle: 'VECTOR LAB — Vektor R2/R3, Dot & Cross Product',
    tagline: 'Operasi Aljabar Vektor, Dot Product & Sudut, Proyeksi Ortogonal, Cross Product R3 & Vektor Posisi',
    controlSheet: 'AHA_VECTOR_LAB',
    protectPass: 'AHAVECTOR2026',
    regApp: 'AHAVectorLab',
    procSuffix: 'VectorLab',
    basFilename: 'AHA_MATH_LAB_VECTOR_LAB.bas',
    xlsFilename: 'AHA_MATH_LAB_VECTOR_LAB_v1.9.0.xls',
    xlsmFilename: 'AHA_MATH_LAB_VECTOR_LAB_Protected.xlsm',
    vbsFilename: 'Buat_File_Excel_VBA_VECTOR_LAB.vbs',
    accentHex: '#0369A1',
    accentRgb: [3, 105, 161],
    modules: [
      {
        id: 1,
        title: '1. OPERASI VEKTOR R3',
        sheetName: '1_Operasi_Vektor_R2_R3',
        shortDesc: 'Penjumlahan u+v, Pengurangan u-v, Kombinasi Linear p*u+q*v, Modulus & Vektor Satuan',
        cells: [
          ...banner(
            'VECTOR LAB · MODUL 1: OPERASI ALJABAR VEKTOR R2 / R3',
            'AHA MATH LAB — Menghitung u + v, u - v, p*u + q*v, Panjang |u|, |v| & Vektor Satuan'
          ),
          sec(6, 'INPUT KOMPONEN VEKTOR u = (u1, u2, u3) & v = (v1, v2, v3)'),
          ...hdr(7, ['Komponen', 'Vektor u', 'Vektor v', 'u + v', 'u - v', 'p*u + q*v']),
          { r: 8, c: 2, kind: 'label', value: 'i (x)' },
          { r: 8, c: 3, kind: 'input', value: 3 },
          { r: 8, c: 4, kind: 'input', value: 1 },
          { r: 8, c: 5, kind: 'output', formula: '=C8+D8', value: 0 },
          { r: 8, c: 6, kind: 'output', formula: '=C8-D8', value: 0 },
          { r: 8, c: 7, kind: 'output', formula: '=$D$11*C8+$D$12*D8', value: 0 },
          { r: 9, c: 2, kind: 'label', value: 'j (y)' },
          { r: 9, c: 3, kind: 'input', value: -4 },
          { r: 9, c: 4, kind: 'input', value: 2 },
          { r: 9, c: 5, kind: 'output', formula: '=C9+D9', value: 0 },
          { r: 9, c: 6, kind: 'output', formula: '=C9-D9', value: 0 },
          { r: 9, c: 7, kind: 'output', formula: '=$D$11*C9+$D$12*D9', value: 0 },
          { r: 10, c: 2, kind: 'label', value: 'k (z)' },
          { r: 10, c: 3, kind: 'input', value: 0 },
          { r: 10, c: 4, kind: 'input', value: 2 },
          { r: 10, c: 5, kind: 'output', formula: '=C10+D10', value: 0 },
          { r: 10, c: 6, kind: 'output', formula: '=C10-D10', value: 0 },
          { r: 10, c: 7, kind: 'output', formula: '=$D$11*C10+$D$12*D10', value: 0 },
          ...inpRow(11, 'Skalar p (untuk p*u)', 2, 'Pengali vektor u'),
          ...inpRow(12, 'Skalar q (untuk q*v)', -3, 'Pengali vektor v'),
          ...outRow(14, 'Panjang / Modulus |u|', '=SQRT(C8^2+C9^2+C10^2)', 'Norma Euklides vektor u'),
          ...outRow(15, 'Panjang / Modulus |v|', '=SQRT(D8^2+D9^2+D10^2)', 'Norma Euklides vektor v'),
          ...outRow(16, 'Vektor Satuan e_u = u/|u|', '=IF(D14=0,"Vektor Nol","(" & ROUND(C8/D14,3) & ", " & ROUND(C9/D14,3) & ", " & ROUND(C10/D14,3) & ")")', 'Vektor searah u berpanjang 1', 'String'),
        ],
      },
      {
        id: 2,
        title: '2. DOT PRODUCT & SUDUT',
        sheetName: '2_Dot_Product_Sudut',
        shortDesc: 'Perkalian Skalar u . v, Kosinus Sudut, Besar Sudut (Derajat) & Uji Tegak Lurus',
        cells: [
          ...banner(
            'VECTOR LAB · MODUL 2: DOT PRODUCT & SUDUT ANTAR VEKTOR',
            'AHA MATH LAB — Menghitung u . v, cos(theta), Besar Sudut theta & Status Ortogonalitas'
          ),
          ...hdr(6, ['Komponen', 'Vektor u', 'Vektor v']),
          { r: 7, c: 2, kind: 'label', value: 'x (i)' },
          { r: 7, c: 3, kind: 'input', value: 4 },
          { r: 7, c: 4, kind: 'input', value: -3 },
          { r: 8, c: 2, kind: 'label', value: 'y (j)' },
          { r: 8, c: 3, kind: 'input', value: 3 },
          { r: 8, c: 4, kind: 'input', value: 4 },
          { r: 9, c: 2, kind: 'label', value: 'z (k)' },
          { r: 9, c: 3, kind: 'input', value: 0 },
          { r: 9, c: 4, kind: 'input', value: 5 },
          ...outRow(11, 'Dot Product u . v', '=C7*D7+C8*D8+C9*D9', 'u1*v1 + u2*v2 + u3*v3'),
          ...outRow(12, 'Panjang |u|', '=SQRT(C7^2+C8^2+C9^2)', 'Modulus vektor u'),
          ...outRow(13, 'Panjang |v|', '=SQRT(D7^2+D8^2+D9^2)', 'Modulus vektor v'),
          ...outRow(14, 'cos(theta) = (u.v)/(|u||v|)', '=IF(D12*D13=0,0,D11/(D12*D13))', 'Nilai kosinus sudut apit'),
          ...outRow(15, 'Sudut theta (Derajat)', '=IF(D12*D13=0,"-",DEGREES(ACOS(MAX(-1,MIN(1,D14)))))', 'Besar sudut 0 s.d. 180 derajat'),
          ...outRow(16, 'Status Ketegaklurusan', '=IF(D11=0,"TEGAK LURUS (Ortogonal 90 deg)","Tidak Tegak Lurus")', 'Tegak lurus jika u . v = 0', 'String'),
        ],
      },
      {
        id: 3,
        title: '3. PROYEKSI VEKTOR',
        sheetName: '3_Proyeksi_Vektor',
        shortDesc: 'Proyeksi Skalar Ortogonal |p| & Proyeksi Vektor Ortogonal u pada v',
        cells: [
          ...banner(
            'VECTOR LAB · MODUL 3: PROYEKSI SKALAR & VEKTOR ORTOGONAL',
            'AHA MATH LAB — Proyeksi Vektor u pada Arah Vektor v'
          ),
          ...hdr(6, ['Komponen', 'Vektor u', 'Vektor v (Basis)']),
          { r: 7, c: 2, kind: 'label', value: 'i' },
          { r: 7, c: 3, kind: 'input', value: 6 },
          { r: 7, c: 4, kind: 'input', value: 2 },
          { r: 8, c: 2, kind: 'label', value: 'j' },
          { r: 8, c: 3, kind: 'input', value: 4 },
          { r: 8, c: 4, kind: 'input', value: -2 },
          { r: 9, c: 2, kind: 'label', value: 'k' },
          { r: 9, c: 3, kind: 'input', value: 2 },
          { r: 9, c: 4, kind: 'input', value: 1 },
          ...outRow(11, 'Dot Product u . v', '=C7*D7+C8*D8+C9*D9', 'Perkalian titik pembilang'),
          ...outRow(12, 'Panjang |v|', '=SQRT(D7^2+D8^2+D9^2)', 'Modulus vektor basis v'),
          ...outRow(13, 'Proyeksi Skalar = (u.v)/|v|', '=IF(D12=0,"Vektor v Nol",D11/D12)', 'Panjang bertanda bayangan proyeksi'),
          ...outRow(14, 'Skalar Pengali c = (u.v)/|v|^2', '=IF(D12=0,0,D11/(D12^2))', 'Faktor pengali vektor v'),
          ...outRow(15, 'Vektor Proyeksi p = c * v', '="(" & ROUND(D14*D7,3) & ", " & ROUND(D14*D8,3) & ", " & ROUND(D14*D9,3) & ")"', 'Komponen vektor proyeksi ortogonal', 'String'),
        ],
      },
      {
        id: 4,
        title: '4. CROSS PRODUCT R3',
        sheetName: '4_Cross_Product_Luas',
        shortDesc: 'Perkalian Silang u x v di R3, Luas Jajar Genjang |u x v| & Luas Segitiga 1/2|u x v|',
        cells: [
          ...banner(
            'VECTOR LAB · MODUL 4: CROSS PRODUCT R3 & LUAS BIDANG',
            'AHA MATH LAB — Menghitung u x v, Panjang |u x v| (Luas Jajar Genjang) & Luas Segitiga'
          ),
          ...hdr(6, ['Komponen', 'Vektor u', 'Vektor v']),
          { r: 7, c: 2, kind: 'label', value: 'i' },
          { r: 7, c: 3, kind: 'input', value: 2 },
          { r: 7, c: 4, kind: 'input', value: 1 },
          { r: 8, c: 2, kind: 'label', value: 'j' },
          { r: 8, c: 3, kind: 'input', value: -1 },
          { r: 8, c: 4, kind: 'input', value: 3 },
          { r: 9, c: 2, kind: 'label', value: 'k' },
          { r: 9, c: 3, kind: 'input', value: 4 },
          { r: 9, c: 4, kind: 'input', value: 2 },
          ...outRow(11, 'Komponen i (u2v3 - u3v2)', '=C8*D9-C9*D8', 'Komponen x hasil cross product'),
          ...outRow(12, 'Komponen j (u3v1 - u1v3)', '=C9*D7-C7*D9', 'Komponen y hasil cross product'),
          ...outRow(13, 'Komponen k (u1v2 - u2v1)', '=C7*D8-C8*D7', 'Komponen z hasil cross product'),
          ...outRow(14, 'Luas Jajar Genjang |u x v|', '=SQRT(D11^2+D12^2+D13^2)', 'Modulus vektor hasil cross product'),
          ...outRow(15, 'Luas Segitiga = 0.5 * |u x v|', '=0.5*D14', 'Setengah luas jajar genjang'),
        ],
      },
      {
        id: 5,
        title: '5. VEKTOR POSISI & KOLINEAR',
        sheetName: '5_Vektor_Posisi_Segaris',
        shortDesc: 'Titik Pembagi Ruas Garis AP:PB = m:n, Jarak AB 3D & Uji Kolinear A, B, C',
        cells: [
          ...banner(
            'VECTOR LAB · MODUL 5: VEKTOR POSISI, PEMBAGIAN RUAS & KOLINEAR',
            'AHA MATH LAB — Menentukan Titik P dengan AP:PB = m:n, Jarak AB & Cek Kolinearitas'
          ),
          ...hdr(6, ['Koordinat', 'Titik A', 'Titik B', 'Titik P = (mB+nA)/(m+n)']),
          { r: 7, c: 2, kind: 'label', value: 'x' },
          { r: 7, c: 3, kind: 'input', value: 1 },
          { r: 7, c: 4, kind: 'input', value: 7 },
          { r: 7, c: 5, kind: 'output', formula: '=($D$10*D7+$D$11*C7)/($D$10+$D$11)', value: 0 },
          { r: 8, c: 2, kind: 'label', value: 'y' },
          { r: 8, c: 3, kind: 'input', value: 2 },
          { r: 8, c: 4, kind: 'input', value: 8 },
          { r: 8, c: 5, kind: 'output', formula: '=($D$10*D8+$D$11*C8)/($D$10+$D$11)', value: 0 },
          { r: 9, c: 2, kind: 'label', value: 'z' },
          { r: 9, c: 3, kind: 'input', value: -1 },
          { r: 9, c: 4, kind: 'input', value: 5 },
          { r: 9, c: 5, kind: 'output', formula: '=($D$10*D9+$D$11*C9)/($D$10+$D$11)', value: 0 },
          ...inpRow(10, 'Rasio m (sisi AP)', 2, 'Pembagian AP : PB = m : n'),
          ...inpRow(11, 'Rasio n (sisi PB)', 1, 'Jika m = n -> titik tengah AB'),
          ...outRow(13, 'Jarak Titik A ke B |AB|', '=SQRT((D7-C7)^2+(D8-C8)^2+(D9-C9)^2)', 'Panjang ruas garis AB di R3'),
        ],
      },
    ],
  },

  // --------------------------------------------------------------------------
  // 8. STATPROB_LAB
  // --------------------------------------------------------------------------
  STATPROB_LAB: {
    id: 'STATPROB_LAB',
    shortName: 'STATPROB_LAB',
    fullTitle: 'STATPROB LAB — Statistika & Teori Peluang',
    tagline: 'Statistika Data Tunggal & Kelompok, Permutasi/Kombinasi, Peluang Kejadian, Distribusi Binomial & Normal',
    controlSheet: 'AHA_STATPROB_LAB',
    protectPass: 'AHASTATPROB2026',
    regApp: 'AHAStatprobLab',
    procSuffix: 'StatprobLab',
    basFilename: 'AHA_MATH_LAB_STATPROB_LAB.bas',
    xlsFilename: 'AHA_MATH_LAB_STATPROB_LAB_v1.9.0.xls',
    xlsmFilename: 'AHA_MATH_LAB_STATPROB_LAB_Protected.xlsm',
    vbsFilename: 'Buat_File_Excel_VBA_STATPROB_LAB.vbs',
    accentHex: '#047857',
    accentRgb: [4, 120, 87],
    modules: [
      {
        id: 1,
        title: '1. DATA TUNGGAL',
        sheetName: '1_Statistika_Data_Tunggal',
        shortDesc: 'Mean, Median, Modus, Q1-Q3, Simpangan Kuartil, Varians & Simpangan Baku (12 Data)',
        cells: [
          ...banner(
            'STATPROB LAB · MODUL 1: STATISTIKA DATA TUNGGAL',
            'AHA MATH LAB — Ukuran Pemusatan (Mean, Median, Modus) & Ukuran Penyebaran (Kuartil, Varians, StDev)'
          ),
          sec(6, 'INPUT DATA PENGAMATAN (B8:B19) & HASIL STATISTIK DESKRIPTIF'),
          ...hdr(7, ['Data #', 'Nilai xi', 'Statistik', 'Hasil Rumus']),
          ...[65, 72, 80, 75, 80, 90, 85, 70, 80, 95, 78, 82].flatMap((val, idx) => [
            { r: 8 + idx, c: 2, kind: 'label' as const, value: `Data ${idx + 1}` },
            { r: 8 + idx, c: 3, kind: 'input' as const, value: val },
          ]),
          { r: 8, c: 4, kind: 'label', value: 'Banyak Data (n)' },
          { r: 8, c: 5, kind: 'output', formula: '=COUNT(C8:C19)', value: 0 },
          { r: 9, c: 4, kind: 'label', value: 'Rata-rata (Mean)' },
          { r: 9, c: 5, kind: 'output', formula: '=AVERAGE(C8:C19)', value: 0 },
          { r: 10, c: 4, kind: 'label', value: 'Median (Q2)' },
          { r: 10, c: 5, kind: 'output', formula: '=MEDIAN(C8:C19)', value: 0 },
          { r: 11, c: 4, kind: 'label', value: 'Modus' },
          { r: 11, c: 5, kind: 'output', formula: '=IF(ISERROR(MODE(C8:C19)),"Tidak Ada",MODE(C8:C19))', value: 0 },
          { r: 12, c: 4, kind: 'label', value: 'Jangkauan (Max - Min)' },
          { r: 12, c: 5, kind: 'output', formula: '=MAX(C8:C19)-MIN(C8:C19)', value: 0 },
          { r: 13, c: 4, kind: 'label', value: 'Kuartil Bawah (Q1)' },
          { r: 13, c: 5, kind: 'output', formula: '=QUARTILE(C8:C19,1)', value: 0 },
          { r: 14, c: 4, kind: 'label', value: 'Kuartil Atas (Q3)' },
          { r: 14, c: 5, kind: 'output', formula: '=QUARTILE(C8:C19,3)', value: 0 },
          { r: 15, c: 4, kind: 'label', value: 'Simpangan Kuartil (Qd)' },
          { r: 15, c: 5, kind: 'output', formula: '=0.5*(E14-E13)', value: 0 },
          { r: 16, c: 4, kind: 'label', value: 'Varians Sampel (s^2)' },
          { r: 16, c: 5, kind: 'output', formula: '=VAR(C8:C19)', value: 0 },
          { r: 17, c: 4, kind: 'label', value: 'Simpangan Baku (s)' },
          { r: 17, c: 5, kind: 'output', formula: '=STDEV(C8:C19)', value: 0 },
        ],
      },
      {
        id: 2,
        title: '2. DATA BERKELOMPOK',
        sheetName: '2_Statistika_Data_Kelompok',
        shortDesc: 'Tabel Distribusi Frekuensi 6 Kelas Interval: xi, fi*xi, Fk, Mean, Median & Modus Kelompok',
        cells: [
          ...banner(
            'STATPROB LAB · MODUL 2: STATISTIKA DATA BERKELOMPOK (6 INTERVAL)',
            'AHA MATH LAB — Menghitung Titik Tengah xi, Frekuensi Kumulatif Fk, Mean & Lebar Kelas'
          ),
          ...hdr(6, ['Kelas', 'Batas Bawah', 'Batas Atas', 'Frekuensi (fi)', 'Titik Tengah (xi)', 'fi * xi', 'Fk']),
          ...[
            [41, 50, 4],
            [51, 60, 8],
            [61, 70, 14],
            [71, 80, 12],
            [81, 90, 7],
            [91, 100, 5],
          ].flatMap(([lo, hi, f], idx) => {
            const rr = 7 + idx;
            return [
              { r: rr, c: 2, kind: 'label' as const, value: `Kelas ${idx + 1}` },
              { r: rr, c: 3, kind: 'input' as const, value: lo },
              { r: rr, c: 4, kind: 'input' as const, value: hi },
              { r: rr, c: 5, kind: 'input' as const, value: f },
              { r: rr, c: 6, kind: 'output' as const, formula: `=(C${rr}+D${rr})/2`, value: 0 },
              { r: rr, c: 7, kind: 'output' as const, formula: `=E${rr}*F${rr}`, value: 0 },
              {
                r: rr,
                c: 8,
                kind: 'output' as const,
                formula: idx === 0 ? `=E${rr}` : `=H${rr - 1}+E${rr}`,
                value: 0,
              },
            ];
          }),
          ...outRow(14, 'Total Frekuensi (Sigma fi)', '=SUM(E7:E12)', 'Jumlah seluruh data kelompok'),
          ...outRow(15, 'Total Sigma(fi * xi)', '=SUM(G7:G12)', 'Jumlah hasil kali frekuensi & titik tengah'),
          ...outRow(16, 'Mean Data Berkelompok', '=IF(D14=0,0,D15/D14)', 'Sigma(fi * xi) / Sigma(fi)'),
          ...outRow(17, 'Panjang Interval Kelas (p)', '=D7-C7+1', 'Lebar kelas interval (data bulat)'),
        ],
      },
      {
        id: 3,
        title: '3. PERMUTASI & KOMBINASI',
        sheetName: '3_Kaidah_Pencacahan',
        shortDesc: 'Faktorial n!, Permutasi P(n,r), Kombinasi C(n,r) & Permutasi Siklis (n-1)!',
        cells: [
          ...banner(
            'STATPROB LAB · MODUL 3: KAIDAH PENCACAHAN, PERMUTASI & KOMBINASI',
            'AHA MATH LAB — Menghitung Faktorial, P(n,r), C(n,r), dan Permutasi Siklis'
          ),
          ...inpRow(6, 'Total Unsur n (0 <= n <= 20)', 8, 'Jumlah total objek tersedia'),
          ...inpRow(7, 'Banyak Dipilih r (0 <= r <= n)', 3, 'Jumlah objek yang dipilih/disusun'),
          sec(9, 'HASIL PERHITUNGAN KOMBINATORIK'),
          ...outRow(10, 'n! (Faktorial n)', '=FACT(D6)', 'Banyak susunan seluruh n unsur'),
          ...outRow(11, 'Permutasi P(n, r)', '=IF(D7>D6,"Syarat r <= n",PERMUT(D6,D7))', 'Memperhatikan urutan: n! / (n-r)!'),
          ...outRow(12, 'Kombinasi C(n, r)', '=IF(D7>D6,"Syarat r <= n",COMBIN(D6,D7))', 'Tanpa memperhatikan urutan: n! / (r!(n-r)!)'),
          ...outRow(13, 'Permutasi Siklis = (n - 1)!', '=IF(D6<1,1,FACT(D6-1))', 'Susunan melingkar n objek berbeda'),
        ],
      },
      {
        id: 4,
        title: '4. PELUANG KEJADIAN',
        sheetName: '4_Peluang_Kejadian',
        shortDesc: 'P(A), Komplemen P(A\'), Gabungan P(A U B), Peluang Bersyarat P(A|B) & Frekuensi Harapan',
        cells: [
          ...banner(
            'STATPROB LAB · MODUL 4: PELUANG KEJADIAN & FREKUENSI HARAPAN',
            'AHA MATH LAB — Menghitung P(A), P(B), P(A U B), P(A|B), dan Fh = P(A) * N'
          ),
          ...inpRow(6, 'Ruang Sampel n(S)', 36, 'Contoh: 2 dadu -> n(S) = 36'),
          ...inpRow(7, 'Kejadian A -> n(A)', 12, 'Banyak anggota himpunan kejadian A'),
          ...inpRow(8, 'Kejadian B -> n(B)', 10, 'Banyak anggota himpunan kejadian B'),
          ...inpRow(9, 'Irisan n(A irisan B)', 4, 'Anggota yang ada di A sekaligus B'),
          ...inpRow(10, 'Banyak Percobaan (N)', 180, 'Jumlah pengulangan percobaan'),
          sec(12, 'HASIL PELUANG & FREKUENSI HARAPAN'),
          ...outRow(13, 'Peluang P(A) = n(A)/n(S)', '=IF(D6=0,0,D7/D6)', 'Nilai peluang 0 s.d. 1'),
          ...outRow(14, "Peluang Komplemen P(A') = 1-P(A)", '=1-D13', 'Peluang bukan kejadian A'),
          ...outRow(15, 'Peluang Gabungan P(A U B)', '=IF(D6=0,0,(D7+D8-D9)/D6)', 'P(A) + P(B) - P(A irisan B)'),
          ...outRow(16, 'Peluang Bersyarat P(A | B)', '=IF(D8=0,"n(B)=0",D9/D8)', 'Peluang A terjadi setelah B terjadi'),
          ...outRow(17, 'Frekuensi Harapan Fh(A)', '=D13*D10', 'Harapan muncul kejadian A dalam N kali coba'),
        ],
      },
      {
        id: 5,
        title: '5. BINOMIAL & NORMAL',
        sheetName: '5_Distribusi_Binomial_Normal',
        shortDesc: 'Peluang Distribusi Binomial P(X=k) & Kumulatif serta Skor-Z Distribusi Normal Baku',
        cells: [
          ...banner(
            'STATPROB LAB · MODUL 5: DISTRIBUSI BINOMIAL & NORMAL BAKU (Z)',
            'AHA MATH LAB — Menghitung Peluang Binomial B(n, p) & Probabilitas Skor-Z Normal'
          ),
          sec(6, 'BAGIAN A: DISTRIBUSI BINOMIAL X ~ B(n, p)'),
          ...inpRow(7, 'Banyak Percobaan (n)', 10, 'Jumlah percobaan Bernoulli'),
          ...inpRow(8, 'Banyak Sukses (k)', 6, 'Target tepat k sukses (0 <= k <= n)'),
          ...inpRow(9, 'Peluang Sukses (p, 0..1)', 0.5, 'Probabilitas sukses tiap percobaan'),
          ...outRow(10, 'Peluang Tepat P(X = k)', '=BINOMDIST(D8,D7,D9,FALSE)', 'Massa peluang binomial'),
          ...outRow(11, 'Peluang Kumulatif P(X <= k)', '=BINOMDIST(D8,D7,D9,TRUE)', 'Kumulatif dari 0 hingga k'),
          ...outRow(12, 'Nilai Harapan (mu = n*p)', '=D7*D9', 'Rata-rata distribusi binomial'),

          sec(14, 'BAGIAN B: DISTRIBUSI NORMAL N(mu, sigma^2)'),
          ...inpRow(15, 'Nilai X yang diuji', 85, 'Nilai pengamatan'),
          ...inpRow(16, 'Rata-rata Populasi (mu)', 75, 'Mean distribusi normal'),
          ...inpRow(17, 'Simpangan Baku (sigma > 0)', 8, 'Standar deviasi populasi'),
          ...outRow(18, 'Skor-Z = (X - mu) / sigma', '=IF(D17<=0,0,(D15-D16)/D17)', 'Transformasi ke normal standar'),
          ...outRow(19, 'Peluang Kumulatif P(X <= X_uji)', '=NORMSDIST(D18)', 'Luas kurva normal di kiri X_uji'),
          ...outRow(20, 'Peluang P(X > X_uji)', '=1-D19', 'Luas kurva normal di kanan X_uji'),
        ],
      },
    ],
  },
};

export const EXTRA_LAB_IDS: ExtraLabId[] = [
  'MATRIX_LAB',
  'FUNCTION_LAB',
  'ALGEBRA_LAB',
  'POLYNOM_LAB',
  'CALCULUS_LAB',
  'TRIGONO_LAB',
  'VECTOR_LAB',
  'STATPROB_LAB',
];

function escapeXml(str: string | number): string {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function escapeVbsString(str: string | number): string {
  return String(str)
    .replace(/[^\x20-\x7E]/g, ' ')
    .replace(/"/g, '""');
}

// ============================================================================
// 1. GENERATOR SCRIPT VBA (.bas) UNTUK MASING-MASING LAB
// ============================================================================
export function buildExtraLabVbaScript(labId: ExtraLabId, gasWebAppUrl: string): string {
  const lab = EXTRA_LABS[labId];
  const safeUrl = gasWebAppUrl.trim() || FALLBACK_GAS_URL;
  const cekProc = `CekLisensi${lab.procSuffix}`;

  const moduleOpenSubs = lab.modules
    .map(
      (mod) => `Public Sub BukaModul${mod.id}()
    BukaSheetModul "${mod.sheetName}"
End Sub`
    )
    .join('\n\n');

  const lockList = lab.modules.map((m) => `"${m.sheetName}"`).join(', ');
  const sidebarList = lab.modules
    .map((m, i) => `    wsDash.Range("C${11 + i}").Value = "${m.title}"`)
    .join('\n');

  return `' ============================================================================
' AHA MATH LAB :: ${lab.id} — Modul Lisensi & Navigasi VBA Excel
' @version 1.9.0
'
' Modul Terintegrasi (${lab.id}):
${lab.modules.map((m) => `'   ${m.id}. ${m.sheetName} (${m.title})`).join('\n')}
'
' Keamanan:
'   - Sheet ${lab.controlSheet} disembunyikan (VeryHidden) & diproteksi penuh
'   - Validasi per-Lab (&lab=${lab.id}) sesuai hak akses Lab pada lisensi
'   - Mode Edit Admin: login dengan Username & Password akun aplikasi AHA MATH LAB
'     untuk membuka/mengedit semua sheet serta menu Dashboard, lalu kunci kembali
' ============================================================================
Option Explicit

Private Const WEB_APP_URL As String = "${safeUrl}"
Private Const APP_VERSION As String = "v1.9.0"
Private Const LAB_NAME As String = "${lab.id}"
Private Const REG_APP As String = "${lab.regApp}"
Private Const REG_SECTION As String = "License"
Private Const REG_KEY As String = "LicenseKey"

Private Const SHEET_LICENSE As String = "${lab.controlSheet}"
Private Const SHEET_DASHBOARD As String = "Dashboard"
Private Const SHEET_PROTECT_PASS As String = "${lab.protectPass}"

Private Const XL_VISIBLE As Long = -1
Private Const XL_VERY_HIDDEN As Long = 2

Public Sub ${cekProc}()
    Dim savedKey As String
    Dim inputKey As String
    Dim devId As String
    Dim devName As String
    Dim responseJson As String
    Dim statusVal As String
    Dim msgVal As String
    Dim clientName As String
    Dim expDate As String

    ProtectAndHideLicenseSheet

    savedKey = Trim(GetSetting(REG_APP, REG_SECTION, REG_KEY, ""))

    If savedKey = "" Then
        inputKey = Trim(UCase(InputBox( _
            "Selamat datang di AHA MATH LAB - " & LAB_NAME & " (" & APP_VERSION & ")." & vbCrLf & vbCrLf & _
            "Masukkan Kode Lisensi Anda (Format: AHA-XXXX-XXXX)" & vbCrLf & _
            "atau ketik ADMIN untuk masuk Mode Edit Admin:", _
            "Aktivasi Lisensi AHA MATH LAB (" & LAB_NAME & ")")))
        If inputKey = "ADMIN" Then
            BukaModeEditAdmin
            Exit Sub
        End If
        If inputKey = "" Then
            LockFeatureSheets
            UpdateSheetStatus "-", "DIBATALKAN OLEH PENGGUNA", "-", "-", "-", False
            MsgBox "Aktivasi dibatalkan. Workbook " & LAB_NAME & " akan ditutup.", vbExclamation, "AHA MATH LAB"
            ThisWorkbook.Close SaveChanges:=False
            Exit Sub
        End If
        savedKey = inputKey
    End If

    devId = GetHardwareID()
    devName = Environ("COMPUTERNAME")
    If devName = "" Then devName = "PC-AHA-MATH-LAB"

    responseJson = SendVerifyRequest(savedKey, devId, devName)
    If responseJson = "" Then
        LockFeatureSheets
        UpdateSheetStatus savedKey, "KONEKSI GAGAL KE SERVER", devId & " (" & devName & ")", "-", "-", False
        MsgBox "Tidak dapat terhubung ke server lisensi AHA MATH LAB." & vbCrLf & _
               "Periksa koneksi internet Anda lalu coba kembali.", vbCritical, "Koneksi Gagal"
        ThisWorkbook.Close SaveChanges:=False
        Exit Sub
    End If

    statusVal = ExtractJsonValue(responseJson, "status")
    msgVal = ExtractJsonValue(responseJson, "message")
    clientName = ExtractJsonValue(responseJson, "nama_klien")
    expDate = ExtractJsonValue(responseJson, "expired_date")
    If expDate = "" Then expDate = "Selamanya"

    Select Case UCase(statusVal)
        Case "VALID"
            SaveSetting REG_APP, REG_SECTION, REG_KEY, savedKey
            UnlockFeatureSheets
            UpdateSheetStatus savedKey, "TERVERIFIKASI - " & msgVal, devId & " (" & devName & ")", clientName, expDate, True
            KembaliKeDashboard
            MsgBox "Lisensi AHA MATH LAB (" & LAB_NAME & ") aktif!" & vbCrLf & _
                   "Klien: " & IIf(clientName <> "", clientName, "-") & vbCrLf & _
                   "Status: " & msgVal & vbCrLf & _
                   "Perangkat: " & devName, vbInformation, "AHA MATH LAB"

        Case "LIMIT_REACHED"
            DeleteSettingSafe
            LockFeatureSheets
            UpdateSheetStatus savedKey, "DITOLAK (" & statusVal & ") - " & msgVal, devId & " (" & devName & ")", "-", "-", False
            MsgBox "Aktivasi Ditolak (" & statusVal & "):" & vbCrLf & msgVal & vbCrLf & vbCrLf & _
                   "Hubungi Admin AHA MATH LAB untuk reset slot perangkat.", vbCritical, "Batas Perangkat Tercapai"
            ThisWorkbook.Close SaveChanges:=False

        Case "BLOCKED", "EXPIRED", "INVALID"
            DeleteSettingSafe
            LockFeatureSheets
            UpdateSheetStatus savedKey, "DITOLAK (" & statusVal & ") - " & msgVal, devId & " (" & devName & ")", "-", "-", False
            MsgBox "Lisensi Tidak Berlaku (" & statusVal & "):" & vbCrLf & msgVal, vbCritical, "AHA MATH LAB"
            ThisWorkbook.Close SaveChanges:=False

        Case Else
            LockFeatureSheets
            UpdateSheetStatus savedKey, "RESPON TIDAK DIKENALI", devId & " (" & devName & ")", "-", "-", False
            MsgBox "Respon server tidak dikenali:" & vbCrLf & responseJson, vbExclamation, "AHA MATH LAB"
            ThisWorkbook.Close SaveChanges:=False
    End Select
End Sub

Public Sub ProtectAndHideLicenseSheet()
    On Error Resume Next
    Dim wsLic As Worksheet
    Set wsLic = ThisWorkbook.Sheets(SHEET_LICENSE)
    If wsLic Is Nothing Then Exit Sub

    ThisWorkbook.Unprotect SHEET_PROTECT_PASS
    wsLic.Visible = XL_VERY_HIDDEN
    wsLic.Protect SHEET_PROTECT_PASS, True, True, True, True
    ThisWorkbook.Protect SHEET_PROTECT_PASS, True, False
End Sub

Private Sub UnlockFeatureSheets()
    On Error Resume Next
    Dim ws As Worksheet
    ThisWorkbook.Unprotect SHEET_PROTECT_PASS
    For Each ws In ThisWorkbook.Worksheets
        If ws.Name <> SHEET_LICENSE Then
            ws.Visible = XL_VISIBLE
        End If
    Next ws
    ProtectAndHideLicenseSheet
End Sub

Private Sub LockFeatureSheets()
    On Error Resume Next
    Dim sheetList As Variant
    Dim sName As Variant
    Dim ws As Worksheet

    ThisWorkbook.Unprotect SHEET_PROTECT_PASS
    sheetList = Array(${lockList})
    For Each sName In sheetList
        Set ws = Nothing
        Set ws = ThisWorkbook.Sheets(CStr(sName))
        If Not ws Is Nothing Then ws.Visible = XL_VERY_HIDDEN
    Next sName
    ProtectAndHideLicenseSheet
End Sub

Private Sub UpdateSheetStatus(ByVal keyVal As String, ByVal statusText As String, _
                              ByVal hwInfo As String, ByVal clientName As String, _
                              ByVal expDate As String, ByVal isValid As Boolean)
    On Error Resume Next
    Dim wsLic As Worksheet
    Dim wsDash As Worksheet
    Dim stColor As Long
    Dim bgColor As Long

    Set wsLic = ThisWorkbook.Sheets(SHEET_LICENSE)
    Set wsDash = ThisWorkbook.Sheets(SHEET_DASHBOARD)
    If wsLic Is Nothing Then Exit Sub

    ThisWorkbook.Unprotect SHEET_PROTECT_PASS
    wsLic.Unprotect SHEET_PROTECT_PASS
    wsLic.Visible = XL_VERY_HIDDEN

    wsLic.Range("C5").Value = keyVal
    wsLic.Range("C6").Value = statusText
    wsLic.Range("C7").Value = hwInfo
    wsLic.Range("C8").Value = Format(Now, "yyyy-mm-dd hh:nn:ss")
    wsLic.Range("C9").Value = IIf(clientName <> "", clientName, "-")
    wsLic.Range("C10").Value = IIf(expDate <> "", expDate, "-")

    If isValid Then
        stColor = RGB(22, 101, 52)
        bgColor = RGB(220, 252, 231)
    Else
        stColor = RGB(153, 27, 27)
        bgColor = RGB(254, 226, 226)
    End If

    With wsLic.Range("C5:C10")
        .Interior.Color = bgColor
        .Font.Color = stColor
        .Font.Bold = True
    End With

    If Not wsDash Is Nothing Then
        wsDash.Unprotect SHEET_PROTECT_PASS
        wsDash.Range("C25").Value = IIf(isValid, "AKTIF & TERBUKA", "TERKUNCI")
        wsDash.Range("C25").Font.Color = stColor
        wsDash.Protect SHEET_PROTECT_PASS, True, True, True, True
    End If

    wsLic.Protect SHEET_PROTECT_PASS, True, True, True, True
    ThisWorkbook.Protect SHEET_PROTECT_PASS, True, False
End Sub

Public Sub BukaModeEditAdmin()
    Dim wsDash As Worksheet
    Dim wsLic As Worksheet
    Dim userInput As String
    Dim passInput As String
    Dim respJson As String
    Dim roleVal As String
    Dim msgVal As String

    Set wsDash = ThisWorkbook.Sheets(SHEET_DASHBOARD)
    Set wsLic = ThisWorkbook.Sheets(SHEET_LICENSE)

    If Not wsDash Is Nothing Then
        If Not wsDash.ProtectContents And (wsLic Is Nothing Or wsLic.Visible = XL_VISIBLE) Then
            If MsgBox("Mode Edit Admin sudah aktif. Buka panel Kelola Menu & Sheet?", vbYesNo + vbQuestion, "Mode Edit Admin") = vbYes Then
                KelolaMenuDashboardAdmin
            End If
            Exit Sub
        End If
    End If

    userInput = Trim(InputBox( _
        "MODE EDIT ADMIN AHA MATH LAB - " & LAB_NAME & " (" & APP_VERSION & ")" & vbCrLf & vbCrLf & _
        "Masukkan Username Akun Pengguna (Admin / Super Admin):" & vbCrLf & _
        "(Gunakan Username & Password yang sama dengan akun login aplikasi AHA MATH LAB)", _
        "Login Mode Edit Sheet"))
    If userInput = "" Then Exit Sub

    passInput = Trim(InputBox( _
        "Masukkan Password untuk akun '" & userInput & "':" & vbCrLf & _
        "(Gunakan Password yang sama dengan akun pengguna di aplikasi AHA MATH LAB)", _
        "Verifikasi Password Akun Pengguna"))
    If passInput = "" Then Exit Sub

    respJson = SendAdminLoginRequest(userInput, passInput)
    If respJson = "" Then
        MsgBox "Tidak dapat terhubung ke server akun pengguna AHA MATH LAB.", vbExclamation, "Koneksi Server Offline"
        Exit Sub
    End If

    If IsJsonSuccessTrue(respJson) Then
        roleVal = ExtractJsonValue(respJson, "role")
        If roleVal = "" Then roleVal = "Admin"
        ActivateAdminEditMode userInput & " - " & roleVal
    Else
        msgVal = ExtractJsonValue(respJson, "message")
        If msgVal = "" Then msgVal = "Username atau password akun pengguna tidak sesuai."
        MsgBox "Login Mode Edit Sheet ditolak: " & msgVal, vbCritical, "Akses Ditolak"
    End If
End Sub

Private Sub ActivateAdminEditMode(ByVal adminLabel As String)
    On Error Resume Next
    Dim ws As Worksheet
    Dim wsDash As Worksheet

    ThisWorkbook.Unprotect SHEET_PROTECT_PASS
    For Each ws In ThisWorkbook.Worksheets
        ws.Visible = XL_VISIBLE
        ws.Unprotect SHEET_PROTECT_PASS
        ws.Cells.Locked = False
    Next ws

    Set wsDash = ThisWorkbook.Sheets(SHEET_DASHBOARD)
    If Not wsDash Is Nothing Then
        wsDash.Range("C25").Value = "MODE EDIT ADMIN (" & adminLabel & ")"
        wsDash.Range("C25").Font.Color = RGB(79, 70, 229)
    End If

    MsgBox "Mode Edit Admin AKTIF (" & adminLabel & ")!" & vbCrLf & _
           "Seluruh sheet dan menu kini dapat diedit." & vbCrLf & _
           "Klik 'Kunci Mode User' setelah selesai mengedit.", vbInformation, "Mode Edit Admin Aktif"
End Sub

Public Sub KelolaMenuDashboardAdmin()
    Dim wsDash As Worksheet
    Dim pilihan As String
    Set wsDash = ThisWorkbook.Sheets(SHEET_DASHBOARD)
    If wsDash Is Nothing Then Exit Sub
    If wsDash.ProtectContents Then
        BukaModeEditAdmin
        Exit Sub
    End If

    pilihan = Trim(InputBox( _
        "KELOLA MENU & SHEET ADMIN (" & LAB_NAME & ")" & vbCrLf & vbCrLf & _
        "1 = Tambah Sheet Baru" & vbCrLf & _
        "2 = Ubah Label Menu Sidebar (1-5)" & vbCrLf & _
        "3 = Ubah Nama Sheet Modul" & vbCrLf & _
        "4 = Kunci Kembali ke Mode Pengguna", _
        "Kelola Menu & Sheet Admin", "1"))

    Select Case pilihan
        Case "1": TambahSheetModulBaru
        Case "2": UbahLabelMenuSidebar
        Case "3": UbahNamaSheetModul
        Case "4": KunciModePengguna
    End Select
End Sub

Private Sub TambahSheetModulBaru()
    On Error GoTo ErrHandler
    Dim namaSheet As String
    Dim wsBaru As Worksheet
    namaSheet = Trim(InputBox("Masukkan nama sheet baru (maks. 31 karakter):", "Tambah Sheet Baru"))
    If namaSheet = "" Then Exit Sub
    namaSheet = Left(namaSheet, 31)
    Set wsBaru = ThisWorkbook.Worksheets.Add(After:=ThisWorkbook.Worksheets(ThisWorkbook.Worksheets.Count))
    wsBaru.Name = namaSheet
    wsBaru.Range("B2").Value = namaSheet & " (" & LAB_NAME & ")"
    wsBaru.Range("B2").Font.Bold = True
    wsBaru.Range("B2").Font.Size = 14
    wsBaru.Activate
    MsgBox "Sheet '" & namaSheet & "' berhasil dibuat.", vbInformation, "AHA MATH LAB"
    Exit Sub
ErrHandler:
    MsgBox "Gagal membuat sheet baru: " & Err.Description, vbCritical, "AHA MATH LAB"
End Sub

Private Sub UbahLabelMenuSidebar()
    On Error GoTo ErrHandler
    Dim wsDash As Worksheet
    Dim nomor As String
    Dim idx As Long
    Dim labelBaru As String
    Set wsDash = ThisWorkbook.Sheets(SHEET_DASHBOARD)
    If wsDash Is Nothing Then Exit Sub
    nomor = Trim(InputBox("Masukkan nomor menu yang ingin diubah (1 - 5):", "Ubah Label Menu", "1"))
    If Not IsNumeric(nomor) Then Exit Sub
    idx = CLng(nomor)
    If idx < 1 Or idx > 5 Then Exit Sub
    labelBaru = Trim(InputBox("Label baru menu " & idx & ":", "Ubah Label Menu", CStr(wsDash.Range("C" & (10 + idx)).Value)))
    If labelBaru = "" Then Exit Sub
    wsDash.Range("C" & (10 + idx)).Value = labelBaru
    MsgBox "Label menu #" & idx & " diperbarui.", vbInformation, "AHA MATH LAB"
    Exit Sub
ErrHandler:
    MsgBox "Gagal mengubah label menu: " & Err.Description, vbCritical, "AHA MATH LAB"
End Sub

Private Sub UbahNamaSheetModul()
    On Error GoTo ErrHandler
    Dim namaLama As String
    Dim namaBaru As String
    Dim wsTarget As Worksheet
    namaLama = Trim(InputBox("Masukkan nama sheet yang ingin diubah:", "Ubah Nama Sheet"))
    If namaLama = "" Then Exit Sub
    Set wsTarget = ThisWorkbook.Sheets(namaLama)
    If wsTarget Is Nothing Then Exit Sub
    namaBaru = Trim(InputBox("Masukkan nama baru untuk sheet '" & namaLama & "':", "Ubah Nama Sheet"))
    If namaBaru = "" Then Exit Sub
    wsTarget.Name = Left(namaBaru, 31)
    MsgBox "Nama sheet diubah menjadi '" & wsTarget.Name & "'.", vbInformation, "AHA MATH LAB"
    Exit Sub
ErrHandler:
    MsgBox "Gagal mengubah nama sheet: " & Err.Description, vbCritical, "AHA MATH LAB"
End Sub

Public Sub KunciModePengguna()
    On Error Resume Next
    Dim ws As Worksheet
    Dim wsDash As Worksheet
    ThisWorkbook.Unprotect SHEET_PROTECT_PASS
    For Each ws In ThisWorkbook.Worksheets
        If ws.Name <> SHEET_LICENSE And ws.Name <> SHEET_DASHBOARD Then
            ws.Visible = XL_VISIBLE
        End If
    Next ws
    Set wsDash = ThisWorkbook.Sheets(SHEET_DASHBOARD)
    If Not wsDash Is Nothing Then
        wsDash.Range("C25").Value = "AKTIF & TERBUKA"
        wsDash.Range("C25").Font.Color = RGB(22, 101, 52)
        wsDash.Protect SHEET_PROTECT_PASS, True, True, True, True
        wsDash.Activate
    End If
    ProtectAndHideLicenseSheet
    MsgBox "Mode Pengguna diaktifkan kembali. Sheet " & SHEET_LICENSE & " disembunyikan (VeryHidden) dan Dashboard dikunci.", vbInformation, "Mode Pengguna Aktif"
End Sub

${moduleOpenSubs}

Public Sub KembaliKeDashboard()
    On Error Resume Next
    Dim wsDash As Worksheet
    Set wsDash = ThisWorkbook.Sheets(SHEET_DASHBOARD)
    If Not wsDash Is Nothing Then
        wsDash.Visible = XL_VISIBLE
        wsDash.Activate
    End If
End Sub

Private Sub BukaSheetModul(ByVal sheetName As String)
    On Error Resume Next
    Dim ws As Worksheet
    Set ws = ThisWorkbook.Sheets(sheetName)
    If ws Is Nothing Then
        MsgBox "Sheet '" & sheetName & "' tidak ditemukan.", vbExclamation, "AHA MATH LAB"
        Exit Sub
    End If
    If ws.Visible = XL_VERY_HIDDEN Then
        MsgBox "Modul ini terkunci. Aktifkan lisensi AHA MATH LAB atau masuk Mode Edit Admin.", vbExclamation, "Akses Terkunci"
        Exit Sub
    End If
    ws.Activate
End Sub

Private Function GetHardwareID() As String
    On Error Resume Next
    Dim wmi As Object, items As Object, item As Object, rawCpu As String, rawBoard As String
    Set wmi = GetObject("winmgmts:\\\\.\\root\\cimv2")
    If Not wmi Is Nothing Then
        Set items = wmi.ExecQuery("SELECT ProcessorId FROM Win32_Processor")
        For Each item In items
            rawCpu = Trim(CStr(item.ProcessorId))
            Exit For
        Next item
        Set items = wmi.ExecQuery("SELECT SerialNumber FROM Win32_BaseBoard")
        For Each item In items
            rawBoard = Trim(CStr(item.SerialNumber))
            Exit For
        Next item
    End If
    If rawCpu = "" Then rawCpu = Environ("COMPUTERNAME") & "-" & Environ("USERNAME")
    GetHardwareID = UCase(Replace(Left("WIN-" & rawCpu & "-" & rawBoard, 32), " ", ""))
End Function

Private Function HttpGetText(ByVal reqUrl As String) As String
    Dim http As Object

    On Error Resume Next
    Set http = CreateObject("MSXML2.ServerXMLHTTP.6.0")
    If Not http Is Nothing Then
        http.setTimeouts 5000, 5000, 10000, 10000
        http.Open "GET", reqUrl, False
        http.setRequestHeader "Accept", "application/json"
        http.send
        If Err.Number = 0 And http.Status >= 200 And http.Status < 400 Then
            HttpGetText = http.responseText
            Exit Function
        End If
    End If
    Err.Clear

    Set http = CreateObject("MSXML2.XMLHTTP")
    If Not http Is Nothing Then
        http.Open "GET", reqUrl, False
        http.setRequestHeader "Accept", "application/json"
        http.send
        If Err.Number = 0 And http.Status >= 200 And http.Status < 400 Then
            HttpGetText = http.responseText
            Exit Function
        End If
    End If
    On Error GoTo 0
    HttpGetText = ""
End Function

Private Function SendVerifyRequest(ByVal licKey As String, ByVal devId As String, ByVal devName As String) As String
    Dim fullUrl As String
    fullUrl = WEB_APP_URL & "?action=verify" & "&key=" & UrlEncode(licKey) & "&dev_id=" & UrlEncode(devId) & "&dev_name=" & UrlEncode(devName) & "&lab=" & UrlEncode(LAB_NAME)
    SendVerifyRequest = HttpGetText(fullUrl)
End Function

Private Function SendAdminLoginRequest(ByVal username As String, ByVal password As String) As String
    Dim fullUrl As String
    fullUrl = WEB_APP_URL & "?action=login" & "&username=" & UrlEncode(username) & "&password=" & UrlEncode(password)
    SendAdminLoginRequest = HttpGetText(fullUrl)
End Function

Private Function IsJsonSuccessTrue(ByVal jsonText As String) As Boolean
    Dim clean As String
    clean = LCase(Replace(jsonText, " ", ""))
    IsJsonSuccessTrue = (InStr(clean, """success"":true") > 0)
End Function

Private Function ExtractJsonValue(ByVal jsonText As String, ByVal fieldName As String) As String
    On Error Resume Next
    Dim pattern As String, startPos As Long, endPos As Long
    pattern = """" & fieldName & """:"""
    startPos = InStr(1, jsonText, pattern, vbTextCompare)
    If startPos = 0 Then
        pattern = """" & fieldName & """: """
        startPos = InStr(1, jsonText, pattern, vbTextCompare)
    End If
    If startPos = 0 Then Exit Function
    startPos = startPos + Len(pattern)
    endPos = InStr(startPos, jsonText, """")
    If endPos > startPos Then ExtractJsonValue = Mid(jsonText, startPos, endPos - startPos)
End Function

Private Function UrlEncode(ByVal txt As String) As String
    Dim i As Long, ch As String, code As Long, res As String
    For i = 1 To Len(txt)
        ch = Mid(txt, i, 1)
        code = Asc(ch)
        Select Case code
            Case 48 To 57, 65 To 90, 97 To 122, 45, 46, 95, 126
                res = res & ch
            Case 32
                res = res & "%20"
            Case Else
                res = res & "%" & Right("0" & Hex(code), 2)
        End Select
    Next i
    UrlEncode = res
End Function

Private Sub DeleteSettingSafe()
    On Error Resume Next
    DeleteSetting REG_APP, REG_SECTION, REG_KEY
End Sub

Public Sub ResetLisensiLokal()
    DeleteSettingSafe
    MsgBox "Cache kode lisensi lokal " & LAB_NAME & " berhasil dihapus.", vbInformation, "Reset Selesai"
End Sub
`;
}

// ============================================================================
// 2. DOWNLOAD EXCEL STARTER (.xls) DENGAN SHEET LENGKAP + KONTROL TERSEMBUNYI
// ============================================================================
function renderSheetToXml(mod: LabModuleSpec): string {
  const rowsMap = new Map<number, CellSpec[]>();
  let maxRow = 20;
  for (const cell of mod.cells) {
    if (cell.r > maxRow) maxRow = cell.r;
    const arr = rowsMap.get(cell.r) || [];
    arr.push(cell);
    rowsMap.set(cell.r, arr);
  }

  const styleForKind = (kind: CellKind): string => {
    switch (kind) {
      case 'title':
        return 'TopBarTitle';
      case 'subtitle':
        return 'WelcomeSub';
      case 'section':
        return 'SectionBar';
      case 'header':
        return 'TableHeader';
      case 'label':
        return 'SideInfoLbl';
      case 'input':
        return 'InputCell';
      case 'output':
        return 'OutputCell';
      case 'textout':
        return 'TextOutCell';
      default:
        return 'SideNote';
    }
  };

  const rowXmlList: string[] = [];
  for (let r = 1; r <= maxRow; r++) {
    const cells = (rowsMap.get(r) || []).slice().sort((a, b) => a.c - b.c);
    if (cells.length === 0) {
      rowXmlList.push('<Row ss:Height="14"></Row>');
      continue;
    }
    const height = r === 2 ? 28 : r === 3 ? 20 : 21;
    const cellsXml = cells
      .map((cell) => {
        const mergeAttr = cell.span && cell.span > 1 ? ` ss:MergeAcross="${cell.span - 1}"` : '';
        const formulaAttr = cell.formula ? ` ss:Formula="${escapeXml(cell.formula)}"` : '';
        const valType = cell.formula
          ? cell.formulaType || 'Number'
          : typeof cell.value === 'number'
          ? 'Number'
          : 'String';
        const displayVal = cell.value !== undefined ? cell.value : valType === 'Number' ? 0 : '';
        return `<Cell ss:Index="${cell.c}"${mergeAttr} ss:StyleID="${styleForKind(
          cell.kind
        )}"${formulaAttr}><Data ss:Type="${valType}">${escapeXml(displayVal)}</Data></Cell>`;
      })
      .join('');
    rowXmlList.push(`<Row ss:Height="${height}">${cellsXml}</Row>`);
  }

  const colsXml = Array.from({ length: 9 }, (_, i) => {
    const w = i === 0 ? 18 : i === 1 ? 190 : i === 2 ? 120 : 120;
    return `<Column ss:Index="${i + 1}" ss:Width="${w}"/>`;
  }).join('');

  return `<Worksheet ss:Name="${escapeXml(mod.sheetName)}">
  <Table>
   ${colsXml}
   ${rowXmlList.join('\n   ')}
  </Table>
 </Worksheet>`;
}

export function downloadExtraLabExcelStarterWithVba(labId: ExtraLabId, gasWebAppUrl: string): void {
  const lab = EXTRA_LABS[labId];
  const safeUrl = gasWebAppUrl.trim() || FALLBACK_GAS_URL;
  const vbaLines = buildExtraLabVbaScript(labId, safeUrl).split('\n');

  const vbaRowsXml = vbaLines
    .map(
      (line) =>
        `<Row ss:Height="15"><Cell ss:StyleID="CodeCell"><Data ss:Type="String">${escapeXml(
          line === '' ? ' ' : line
        )}</Data></Cell></Row>`
    )
    .join('\n   ');

  const dashboardModuleRows = lab.modules
    .map(
      (mod, idx) => `<Row ss:Height="26">
    <Cell ss:Index="2" ss:MergeAcross="1" ss:StyleID="SideMenuRow"><Data ss:Type="String">${escapeXml(
      mod.title
    )}</Data></Cell>
    <Cell ss:Index="5" ss:MergeAcross="2" ss:StyleID="CardTitle"><Data ss:Type="String">${escapeXml(
      mod.title
    )}</Data></Cell>
    <Cell ss:Index="8" ss:MergeAcross="2" ss:StyleID="CardDesc"><Data ss:Type="String">${escapeXml(
      mod.shortDesc
    )}</Data></Cell>
    <Cell ss:Index="11" ss:MergeAcross="1" ss:StyleID="${
      idx % 2 === 0 ? 'CardBtnBlue' : 'CardBtnTeal'
    }"><Data ss:Type="String">Tab: ${escapeXml(mod.sheetName)}</Data></Cell>
   </Row>`
    )
    .join('\n   ');

  const moduleSheetsXml = lab.modules.map((m) => renderSheetToXml(m)).join('\n ');

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<?mso-application progid="Excel.Sheet"?>
<Workbook xmlns="urn:schemas-microsoft-com:office:spreadsheet"
 xmlns:o="urn:schemas-microsoft-com:office:office"
 xmlns:x="urn:schemas-microsoft-com:office:excel"
 xmlns:ss="urn:schemas-microsoft-com:office:spreadsheet">
 <Styles>
  <Style ss:ID="Default" ss:Name="Normal">
   <Alignment ss:Vertical="Center"/>
   <Font ss:FontName="Calibri" ss:Size="10" ss:Color="#0F172A"/>
  </Style>
  <Style ss:ID="TopBarTitle">
   <Alignment ss:Vertical="Center"/>
   <Font ss:FontName="Calibri" ss:Size="13" ss:Bold="1" ss:Color="#FFFFFF"/>
   <Interior ss:Color="#0F172A" ss:Pattern="Solid"/>
  </Style>
  <Style ss:ID="TopBarBadgePending">
   <Alignment ss:Horizontal="Center" ss:Vertical="Center"/>
   <Font ss:FontName="Consolas" ss:Size="10" ss:Bold="1" ss:Color="#92400E"/>
   <Interior ss:Color="#FEF3C7" ss:Pattern="Solid"/>
  </Style>
  <Style ss:ID="WelcomeTitle">
   <Alignment ss:Vertical="Center"/>
   <Font ss:FontName="Calibri" ss:Size="13" ss:Bold="1" ss:Color="#0F172A"/>
   <Interior ss:Color="#EFF6FF" ss:Pattern="Solid"/>
  </Style>
  <Style ss:ID="WelcomeSub">
   <Alignment ss:Vertical="Center" ss:WrapText="1"/>
   <Font ss:FontName="Calibri" ss:Size="10" ss:Color="#1E3A8A"/>
   <Interior ss:Color="#EFF6FF" ss:Pattern="Solid"/>
  </Style>
  <Style ss:ID="SectionBar">
   <Alignment ss:Vertical="Center"/>
   <Font ss:FontName="Calibri" ss:Size="10" ss:Bold="1" ss:Color="#FFFFFF"/>
   <Interior ss:Color="${lab.accentHex}" ss:Pattern="Solid"/>
  </Style>
  <Style ss:ID="SideHeader">
   <Alignment ss:Vertical="Center"/>
   <Font ss:FontName="Calibri" ss:Size="10" ss:Bold="1" ss:Color="#FFFFFF"/>
   <Interior ss:Color="#1E293B" ss:Pattern="Solid"/>
  </Style>
  <Style ss:ID="SideMenuRow">
   <Alignment ss:Vertical="Center"/>
   <Font ss:FontName="Calibri" ss:Size="10" ss:Bold="1" ss:Color="#1D4ED8"/>
   <Interior ss:Color="#FFFFFF" ss:Pattern="Solid"/>
   <Borders><Border ss:Position="Bottom" ss:LineStyle="Continuous" ss:Weight="1" ss:Color="#E2E8F0"/></Borders>
  </Style>
  <Style ss:ID="SideInfoLbl">
   <Alignment ss:Vertical="Center"/>
   <Font ss:FontName="Calibri" ss:Size="9.5" ss:Bold="1" ss:Color="#334155"/>
   <Interior ss:Color="#F8FAFC" ss:Pattern="Solid"/>
   <Borders><Border ss:Position="Bottom" ss:LineStyle="Continuous" ss:Weight="1" ss:Color="#E2E8F0"/></Borders>
  </Style>
  <Style ss:ID="SideInfoVal">
   <Alignment ss:Vertical="Center"/>
   <Font ss:FontName="Consolas" ss:Size="9.5" ss:Bold="1" ss:Color="#0F172A"/>
   <Interior ss:Color="#FFFFFF" ss:Pattern="Solid"/>
   <Borders><Border ss:Position="Bottom" ss:LineStyle="Continuous" ss:Weight="1" ss:Color="#E2E8F0"/></Borders>
  </Style>
  <Style ss:ID="SideNote">
   <Alignment ss:Vertical="Center" ss:WrapText="1"/>
   <Font ss:FontName="Calibri" ss:Size="9" ss:Color="#475569"/>
   <Interior ss:Color="#FFFFFF" ss:Pattern="Solid"/>
   <Borders><Border ss:Position="Bottom" ss:LineStyle="Continuous" ss:Weight="1" ss:Color="#E2E8F0"/></Borders>
  </Style>
  <Style ss:ID="CardTitle">
   <Alignment ss:Vertical="Center"/>
   <Font ss:FontName="Calibri" ss:Size="10" ss:Bold="1" ss:Color="#0F172A"/>
   <Interior ss:Color="#FFFFFF" ss:Pattern="Solid"/>
   <Borders><Border ss:Position="Bottom" ss:LineStyle="Continuous" ss:Weight="1" ss:Color="#CBD5E1"/></Borders>
  </Style>
  <Style ss:ID="CardDesc">
   <Alignment ss:Vertical="Center" ss:WrapText="1"/>
   <Font ss:FontName="Calibri" ss:Size="9" ss:Color="#475569"/>
   <Interior ss:Color="#FFFFFF" ss:Pattern="Solid"/>
   <Borders><Border ss:Position="Bottom" ss:LineStyle="Continuous" ss:Weight="1" ss:Color="#CBD5E1"/></Borders>
  </Style>
  <Style ss:ID="CardBtnBlue">
   <Alignment ss:Horizontal="Center" ss:Vertical="Center"/>
   <Font ss:FontName="Consolas" ss:Size="9" ss:Bold="1" ss:Color="#FFFFFF"/>
   <Interior ss:Color="#1D4ED8" ss:Pattern="Solid"/>
  </Style>
  <Style ss:ID="CardBtnTeal">
   <Alignment ss:Horizontal="Center" ss:Vertical="Center"/>
   <Font ss:FontName="Consolas" ss:Size="9" ss:Bold="1" ss:Color="#FFFFFF"/>
   <Interior ss:Color="#0F766E" ss:Pattern="Solid"/>
  </Style>
  <Style ss:ID="TableHeader">
   <Alignment ss:Horizontal="Center" ss:Vertical="Center"/>
   <Font ss:FontName="Calibri" ss:Size="9.5" ss:Bold="1" ss:Color="#FFFFFF"/>
   <Interior ss:Color="#1E293B" ss:Pattern="Solid"/>
  </Style>
  <Style ss:ID="InputCell">
   <Alignment ss:Horizontal="Right" ss:Vertical="Center"/>
   <Font ss:FontName="Consolas" ss:Size="10" ss:Bold="1" ss:Color="#1E3A8A"/>
   <Interior ss:Color="#DBEAFE" ss:Pattern="Solid"/>
   <Borders>
    <Border ss:Position="Bottom" ss:LineStyle="Continuous" ss:Weight="1" ss:Color="#93C5FD"/>
    <Border ss:Position="Right" ss:LineStyle="Continuous" ss:Weight="1" ss:Color="#93C5FD"/>
   </Borders>
  </Style>
  <Style ss:ID="OutputCell">
   <Alignment ss:Horizontal="Right" ss:Vertical="Center"/>
   <Font ss:FontName="Consolas" ss:Size="10" ss:Bold="1" ss:Color="#065F46"/>
   <Interior ss:Color="#ECFDF5" ss:Pattern="Solid"/>
   <Borders>
    <Border ss:Position="Bottom" ss:LineStyle="Continuous" ss:Weight="1" ss:Color="#A7F3D0"/>
    <Border ss:Position="Right" ss:LineStyle="Continuous" ss:Weight="1" ss:Color="#A7F3D0"/>
   </Borders>
  </Style>
  <Style ss:ID="TextOutCell">
   <Alignment ss:Horizontal="Left" ss:Vertical="Center"/>
   <Font ss:FontName="Consolas" ss:Size="9.5" ss:Bold="1" ss:Color="#065F46"/>
   <Interior ss:Color="#ECFDF5" ss:Pattern="Solid"/>
   <Borders>
    <Border ss:Position="Bottom" ss:LineStyle="Continuous" ss:Weight="1" ss:Color="#A7F3D0"/>
    <Border ss:Position="Right" ss:LineStyle="Continuous" ss:Weight="1" ss:Color="#A7F3D0"/>
   </Borders>
  </Style>
  <Style ss:ID="CodeCell">
   <Font ss:FontName="Consolas" ss:Size="9.5" ss:Color="#E2E8F0"/>
   <Interior ss:Color="#0F172A" ss:Pattern="Solid"/>
  </Style>
 </Styles>

 <Worksheet ss:Name="Dashboard">
  <Table>
   <Column ss:Index="1" ss:Width="18"/>
   <Column ss:Index="2" ss:Width="115"/>
   <Column ss:Index="3" ss:Width="115"/>
   <Column ss:Index="4" ss:Width="18"/>
   <Column ss:Index="5" ss:Width="110"/>
   <Column ss:Index="6" ss:Width="110"/>
   <Column ss:Index="7" ss:Width="90"/>
   <Column ss:Index="8" ss:Width="120"/>
   <Column ss:Index="9" ss:Width="120"/>
   <Column ss:Index="10" ss:Width="90"/>
   <Column ss:Index="11" ss:Width="90"/>
   <Column ss:Index="12" ss:Width="90"/>

   <Row ss:Height="28">
    <Cell ss:Index="2" ss:MergeAcross="6" ss:StyleID="TopBarTitle"><Data ss:Type="String">AHA MATH LAB :: ${escapeXml(lab.fullTitle)} (v1.9.0)</Data></Cell>
    <Cell ss:Index="9" ss:MergeAcross="3" ss:StyleID="TopBarBadgePending" ss:Formula="=IF(${lab.controlSheet}!C6=&quot;BELUM DIVERIFIKASI&quot;,&quot;STATUS: BELUM AKTIF&quot;,&quot;STATUS: &quot;&amp;${lab.controlSheet}!C6)"><Data ss:Type="String">STATUS: BELUM AKTIF</Data></Cell>
   </Row>
   <Row ss:Height="24">
    <Cell ss:Index="2" ss:MergeAcross="10" ss:StyleID="WelcomeTitle"><Data ss:Type="String">Selamat Datang di Workspace AHA MATH LAB — ${escapeXml(lab.id)}</Data></Cell>
   </Row>
   <Row ss:Height="20">
    <Cell ss:Index="2" ss:MergeAcross="10" ss:StyleID="WelcomeSub"><Data ss:Type="String">${escapeXml(lab.tagline)} | Sheet kontrol ${escapeXml(lab.controlSheet)} tersembunyi &amp; terproteksi.</Data></Cell>
   </Row>
   <Row ss:Height="22">
    <Cell ss:Index="2" ss:MergeAcross="1" ss:StyleID="SideHeader"><Data ss:Type="String">INFO LISENSI (${escapeXml(lab.controlSheet)})</Data></Cell>
    <Cell ss:Index="5" ss:MergeAcross="7" ss:StyleID="SectionBar"><Data ss:Type="String">5 MODUL UTAMA ${escapeXml(lab.id)} — PELUNCUR WORKSPACE</Data></Cell>
   </Row>
   ${dashboardModuleRows}
   <Row ss:Height="20">
    <Cell ss:Index="2" ss:StyleID="SideInfoLbl"><Data ss:Type="String">Kode Lisensi</Data></Cell>
    <Cell ss:Index="3" ss:StyleID="SideInfoVal" ss:Formula="=${lab.controlSheet}!C5"><Data ss:Type="String">-</Data></Cell>
    <Cell ss:Index="5" ss:MergeAcross="7" ss:StyleID="SideNote"><Data ss:Type="String">Klik tab sheet di bawah (1 s.d. 5) atau gunakan tombol interaktif pada file .xlsm.</Data></Cell>
   </Row>
   <Row ss:Height="20">
    <Cell ss:Index="2" ss:StyleID="SideInfoLbl"><Data ss:Type="String">Status Koneksi</Data></Cell>
    <Cell ss:Index="3" ss:StyleID="SideInfoVal" ss:Formula="=${lab.controlSheet}!C6"><Data ss:Type="String">BELUM DIVERIFIKASI</Data></Cell>
   </Row>
  </Table>
  <WorksheetOptions xmlns="urn:schemas-microsoft-com:office:excel">
   <ProtectObjects>True</ProtectObjects>
   <ProtectScenarios>True</ProtectScenarios>
  </WorksheetOptions>
 </Worksheet>

 ${moduleSheetsXml}

 <Worksheet ss:Name="VBA_Script_Referensi">
  <Table>
   <Column ss:Width="760"/>
   <Row ss:Height="24"><Cell ss:StyleID="TableHeader"><Data ss:Type="String">Script VBA ${escapeXml(lab.id)} - AHA MATH LAB v1.9.0 (Salin ke Module VBA Alt+F11)</Data></Cell></Row>
   ${vbaRowsXml}
  </Table>
 </Worksheet>

 <Worksheet ss:Name="${escapeXml(lab.controlSheet)}">
  <Table>
   <Column ss:Width="170"/>
   <Column ss:Width="220"/>
   <Column ss:Width="260"/>
   <Column ss:Width="220"/>
   <Row ss:Height="26"><Cell ss:MergeAcross="3" ss:StyleID="TopBarTitle"><Data ss:Type="String">AHA MATH LAB (${escapeXml(lab.id)}) — KONTROL LISENSI INTERNAL (v1.9.0)</Data></Cell></Row>
   <Row ss:Height="22">
    <Cell ss:StyleID="TableHeader"><Data ss:Type="String">Parameter Lisensi</Data></Cell>
    <Cell ss:StyleID="TableHeader"><Data ss:Type="String">Deskripsi</Data></Cell>
    <Cell ss:StyleID="TableHeader"><Data ss:Type="String">Nilai / Status Live (VBA)</Data></Cell>
    <Cell ss:StyleID="TableHeader"><Data ss:Type="String">Keterangan</Data></Cell>
   </Row>
   <Row ss:Height="20"><Cell ss:StyleID="SideInfoLbl"><Data ss:Type="String">Kode Lisensi</Data></Cell><Cell ss:StyleID="SideNote"><Data ss:Type="String">Kode aktif perangkat ini</Data></Cell><Cell ss:StyleID="SideInfoVal"><Data ss:Type="String">Menunggu Aktivasi...</Data></Cell><Cell ss:StyleID="SideNote"><Data ss:Type="String">Diisi otomatis oleh VBA</Data></Cell></Row>
   <Row ss:Height="20"><Cell ss:StyleID="SideInfoLbl"><Data ss:Type="String">Status Aktivasi</Data></Cell><Cell ss:StyleID="SideNote"><Data ss:Type="String">Hasil validasi server</Data></Cell><Cell ss:StyleID="SideInfoVal"><Data ss:Type="String">BELUM DIVERIFIKASI</Data></Cell><Cell ss:StyleID="SideNote"><Data ss:Type="String">Berubah hijau jika VALID</Data></Cell></Row>
   <Row ss:Height="20"><Cell ss:StyleID="SideInfoLbl"><Data ss:Type="String">Perangkat &amp; HWID</Data></Cell><Cell ss:StyleID="SideNote"><Data ss:Type="String">ID perangkat (Slot 1/2)</Data></Cell><Cell ss:StyleID="SideInfoVal"><Data ss:Type="String">-</Data></Cell><Cell ss:StyleID="SideNote"><Data ss:Type="String">Diisi otomatis oleh VBA</Data></Cell></Row>
   <Row ss:Height="20"><Cell ss:StyleID="SideInfoLbl"><Data ss:Type="String">Terakhir Verifikasi</Data></Cell><Cell ss:StyleID="SideNote"><Data ss:Type="String">Waktu cek lisensi</Data></Cell><Cell ss:StyleID="SideInfoVal"><Data ss:Type="String">-</Data></Cell><Cell ss:StyleID="SideNote"><Data ss:Type="String">Diisi otomatis oleh VBA</Data></Cell></Row>
   <Row ss:Height="20"><Cell ss:StyleID="SideInfoLbl"><Data ss:Type="String">Nama Klien</Data></Cell><Cell ss:StyleID="SideNote"><Data ss:Type="String">Pemilik lisensi</Data></Cell><Cell ss:StyleID="SideInfoVal"><Data ss:Type="String">-</Data></Cell><Cell ss:StyleID="SideNote"><Data ss:Type="String">Diisi otomatis oleh VBA</Data></Cell></Row>
   <Row ss:Height="20"><Cell ss:StyleID="SideInfoLbl"><Data ss:Type="String">Masa Berlaku</Data></Cell><Cell ss:StyleID="SideNote"><Data ss:Type="String">Tanggal kedaluwarsa</Data></Cell><Cell ss:StyleID="SideInfoVal"><Data ss:Type="String">-</Data></Cell><Cell ss:StyleID="SideNote"><Data ss:Type="String">Diisi otomatis oleh VBA</Data></Cell></Row>
   <Row ss:Height="20"><Cell ss:StyleID="SideInfoLbl"><Data ss:Type="String">Endpoint Server</Data></Cell><Cell ss:StyleID="SideNote"><Data ss:Type="String">URL Web App Apps Script</Data></Cell><Cell ss:MergeAcross="1" ss:StyleID="SideInfoVal"><Data ss:Type="String">${escapeXml(safeUrl)}</Data></Cell></Row>
  </Table>
  <WorksheetOptions xmlns="urn:schemas-microsoft-com:office:excel">
   <Visible>SheetVeryHidden</Visible>
   <ProtectContents>True</ProtectContents>
   <ProtectObjects>True</ProtectObjects>
   <ProtectScenarios>True</ProtectScenarios>
  </WorksheetOptions>
 </Worksheet>
</Workbook>`;

  const blob = new Blob([xml], { type: 'application/vnd.ms-excel;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = lab.xlsFilename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

// ============================================================================
// 3. DOWNLOAD GENERATOR .XLSM OTOMATIS (.vbs) UNTUK MASING-MASING LAB
// ============================================================================
function renderModuleToVbs(mod: LabModuleSpec, lab: ExtraLabSpec): string {
  const [ar, ag, ab] = lab.accentRgb;
  const lines: string[] = [];
  lines.push(`Set wsMod = wb.Worksheets.Add(, wsDash)`);
  lines.push(`wsMod.Name = "${escapeVbsString(mod.sheetName)}"`);
  lines.push(`wsMod.Activate`);
  lines.push(`xlApp.ActiveWindow.DisplayGridlines = True`);
  lines.push(`wsMod.Columns("A").ColumnWidth = 3`);
  lines.push(`wsMod.Columns("B").ColumnWidth = 28`);
  lines.push(`wsMod.Columns("C:E").ColumnWidth = 17`);
  lines.push(`wsMod.Columns("F:I").ColumnWidth = 18`);

  for (const cell of mod.cells) {
    if (cell.span && cell.span > 1) {
      lines.push(
        `wsMod.Range(wsMod.Cells(${cell.r}, ${cell.c}), wsMod.Cells(${cell.r}, ${cell.c + cell.span - 1})).Merge`
      );
    }
    if (cell.formula) {
      lines.push(`wsMod.Cells(${cell.r}, ${cell.c}).Formula = "${escapeVbsString(cell.formula)}"`);
    } else if (cell.value !== undefined) {
      if (typeof cell.value === 'number') {
        lines.push(`wsMod.Cells(${cell.r}, ${cell.c}).Value = ${cell.value}`);
      } else {
        lines.push(`wsMod.Cells(${cell.r}, ${cell.c}).Value = "${escapeVbsString(cell.value)}"`);
      }
    }

    const targetRange =
      cell.span && cell.span > 1
        ? `wsMod.Range(wsMod.Cells(${cell.r}, ${cell.c}), wsMod.Cells(${cell.r}, ${cell.c + cell.span - 1}))`
        : `wsMod.Cells(${cell.r}, ${cell.c})`;

    if (cell.kind === 'title') {
      lines.push(`With ${targetRange}`);
      lines.push(`    .Interior.Color = RGB(15, 23, 42)`);
      lines.push(`    .Font.Name = "Segoe UI": .Font.Size = 13: .Font.Bold = True: .Font.Color = RGB(255, 255, 255)`);
      lines.push(`End With`);
    } else if (cell.kind === 'subtitle') {
      lines.push(`With ${targetRange}`);
      lines.push(`    .Interior.Color = RGB(239, 246, 255)`);
      lines.push(`    .Font.Name = "Segoe UI": .Font.Size = 9.5: .Font.Color = RGB(30, 58, 138)`);
      lines.push(`End With`);
    } else if (cell.kind === 'section') {
      lines.push(`With ${targetRange}`);
      lines.push(`    .Interior.Color = RGB(${ar}, ${ag}, ${ab})`);
      lines.push(`    .Font.Name = "Segoe UI": .Font.Size = 10: .Font.Bold = True: .Font.Color = RGB(255, 255, 255)`);
      lines.push(`End With`);
    } else if (cell.kind === 'header') {
      lines.push(`With ${targetRange}`);
      lines.push(`    .Interior.Color = RGB(30, 41, 59)`);
      lines.push(`    .Font.Name = "Segoe UI": .Font.Size = 9.5: .Font.Bold = True: .Font.Color = RGB(255, 255, 255)`);
      lines.push(`End With`);
    } else if (cell.kind === 'label') {
      lines.push(`With ${targetRange}`);
      lines.push(`    .Interior.Color = RGB(248, 250, 252)`);
      lines.push(`    .Font.Name = "Segoe UI": .Font.Size = 9.5: .Font.Bold = True: .Font.Color = RGB(51, 65, 85)`);
      lines.push(`    .Borders.LineStyle = 1: .Borders.Color = RGB(226, 232, 240)`);
      lines.push(`End With`);
    } else if (cell.kind === 'input') {
      lines.push(`With ${targetRange}`);
      lines.push(`    .Interior.Color = RGB(219, 234, 254)`);
      lines.push(`    .Font.Name = "Consolas": .Font.Size = 10: .Font.Bold = True: .Font.Color = RGB(30, 58, 138)`);
      lines.push(`    .Borders.LineStyle = 1: .Borders.Color = RGB(147, 197, 253)`);
      lines.push(`End With`);
    } else if (cell.kind === 'output' || cell.kind === 'textout') {
      lines.push(`With ${targetRange}`);
      lines.push(`    .Interior.Color = RGB(236, 253, 245)`);
      lines.push(`    .Font.Name = "Consolas": .Font.Size = 10: .Font.Bold = True: .Font.Color = RGB(6, 95, 70)`);
      lines.push(`    .Borders.LineStyle = 1: .Borders.Color = RGB(167, 243, 208)`);
      lines.push(`End With`);
    } else {
      lines.push(`With ${targetRange}`);
      lines.push(`    .Font.Name = "Segoe UI": .Font.Size = 9: .Font.Color = RGB(71, 85, 105)`);
      lines.push(`End With`);
    }
  }

  lines.push(`Set btnBack = wsMod.Shapes.AddShape(5, 560, 12, 165, 24)`);
  lines.push(`btnBack.Fill.ForeColor.RGB = RGB(30, 41, 59)`);
  lines.push(`btnBack.Line.Visible = False`);
  lines.push(`btnBack.TextFrame.Characters.Text = "<- Kembali ke Dashboard"`);
  lines.push(`btnBack.TextFrame.Characters.Font.Name = "Segoe UI"`);
  lines.push(`btnBack.TextFrame.Characters.Font.Size = 9`);
  lines.push(`btnBack.TextFrame.Characters.Font.Bold = True`);
  lines.push(`btnBack.TextFrame.Characters.Font.Color = RGB(255, 255, 255)`);
  lines.push(`btnBack.OnAction = "KembaliKeDashboard"`);

  return lines.join('\n');
}

export function downloadExtraLabAutoXlsmBuilderVbs(labId: ExtraLabId, gasWebAppUrl: string): void {
  const lab = EXTRA_LABS[labId];
  const safeUrl = gasWebAppUrl.trim() || FALLBACK_GAS_URL;
  const vbaCode = buildExtraLabVbaScript(labId, safeUrl);
  const vbaVbsLines = vbaCode
    .split('\n')
    .map((line) => `vbaCode = vbaCode & "${escapeVbsString(line)}" & vbCrLf`)
    .join('\n');

  const [ar, ag, ab] = lab.accentRgb;
  const modCardsVbs = lab.modules
    .map((m, idx) => {
      const colStart = idx < 3 ? 5 + idx * 3 : 5 + (idx - 3) * 3;
      const rowTop = idx < 3 ? 13 : 19;
      return `StyleModuleCard wsDash, ${rowTop}, ${colStart}, ${colStart + 1}, "${escapeVbsString(
        m.title
      )}", "${escapeVbsString(m.shortDesc)}", "Buka Modul ->", "BukaModul${m.id}", RGB(${ar}, ${ag}, ${ab})`;
    })
    .join('\n');

  const allModulesVbs = lab.modules.map((m) => renderModuleToVbs(m, lab)).join('\n\n');

  const vbs = `' ============================================================================
' AHA MATH LAB :: ${lab.id} - Auto Builder File Excel Macro (.XLSM) v1.9.0
' Hasil: ${lab.xlsmFilename}
' ============================================================================
Option Explicit

Dim xlApp, wb, wsDash, wsLic, wsMod, vbMod, vbThis
Dim fso, outPath, vbaCode, rng, btn, btnBack, saveErr

vbaCode = ""
${vbaVbsLines}

Set fso = CreateObject("Scripting.FileSystemObject")
outPath = fso.GetParentFolderName(WScript.ScriptFullName) & "\\${lab.xlsmFilename}"

On Error Resume Next
Set xlApp = CreateObject("Excel.Application")
If Err.Number <> 0 Then
    MsgBox "Microsoft Excel tidak ditemukan di komputer ini.", 16, "AHA MATH LAB"
    WScript.Quit 1
End If
On Error GoTo 0

xlApp.Visible = False
xlApp.DisplayAlerts = False
Set wb = xlApp.Workbooks.Add
Do While wb.Worksheets.Count > 1
    wb.Worksheets(wb.Worksheets.Count).Delete
Loop

Sub StyleModuleCard(ws, rowTop, colStart, colEnd, titleTxt, descTxt, btnTxt, macroName, accentRgb)
    Dim cRng, hdrRng, shp
    Set cRng = ws.Range(ws.Cells(rowTop, colStart), ws.Cells(rowTop + 4, colEnd))
    cRng.Interior.Color = RGB(255, 255, 255)
    cRng.Borders.LineStyle = 1
    cRng.Borders.Color = RGB(203, 213, 225)
    Set hdrRng = ws.Range(ws.Cells(rowTop, colStart), ws.Cells(rowTop, colEnd))
    hdrRng.Merge
    hdrRng.Value = titleTxt
    hdrRng.Interior.Color = accentRgb
    hdrRng.Font.Name = "Segoe UI": hdrRng.Font.Size = 10: hdrRng.Font.Bold = True: hdrRng.Font.Color = RGB(255, 255, 255)
    ws.Range(ws.Cells(rowTop + 1, colStart), ws.Cells(rowTop + 2, colEnd)).Merge
    ws.Cells(rowTop + 1, colStart).Value = descTxt
    ws.Cells(rowTop + 1, colStart).WrapText = True
    ws.Cells(rowTop + 1, colStart).Font.Name = "Segoe UI": ws.Cells(rowTop + 1, colStart).Font.Size = 8.5
    Set shp = ws.Shapes.AddShape(5, ws.Cells(rowTop + 3, colStart).Left + 8, ws.Cells(rowTop + 3, colStart).Top + 4, 150, 24)
    shp.Fill.ForeColor.RGB = accentRgb
    shp.Line.Visible = False
    shp.TextFrame.Characters.Text = btnTxt
    shp.TextFrame.Characters.Font.Name = "Segoe UI": shp.TextFrame.Characters.Font.Size = 9: shp.TextFrame.Characters.Font.Bold = True: shp.TextFrame.Characters.Font.Color = RGB(255, 255, 255)
    shp.OnAction = macroName
End Sub

Set wsDash = wb.Worksheets(1)
wsDash.Name = "Dashboard"
wsDash.Activate
xlApp.ActiveWindow.DisplayGridlines = False
wsDash.Cells.Interior.Color = RGB(241, 245, 249)
wsDash.Columns("A").ColumnWidth = 2.5
wsDash.Columns("B:C").ColumnWidth = 18
wsDash.Columns("D").ColumnWidth = 3
wsDash.Columns("E:M").ColumnWidth = 13

wsDash.Range("B2:I3").Merge
wsDash.Range("B2").Value = "AHA MATH LAB :: ${escapeVbsString(lab.fullTitle)} (v1.9.0)"
wsDash.Range("B2:I3").Interior.Color = RGB(15, 23, 42)
wsDash.Range("B2").Font.Name = "Segoe UI": wsDash.Range("B2").Font.Size = 14: wsDash.Range("B2").Font.Bold = True: wsDash.Range("B2").Font.Color = RGB(255, 255, 255)

wsDash.Range("J2:M3").Merge
wsDash.Range("J2").Formula = "=IF(${lab.controlSheet}!C6=""BELUM DIVERIFIKASI"",""BELUM AKTIF"",${lab.controlSheet}!C6)"
wsDash.Range("J2:M3").Interior.Color = RGB(30, 41, 59)
wsDash.Range("J2").Font.Name = "Consolas": wsDash.Range("J2").Font.Size = 10: wsDash.Range("J2").Font.Bold = True: wsDash.Range("J2").Font.Color = RGB(253, 224, 71)
wsDash.Range("J2").HorizontalAlignment = -4108

wsDash.Range("E5:M6").Merge
wsDash.Range("E5").Value = "Selamat Datang di AHA MATH LAB - ${escapeVbsString(lab.id)}"
wsDash.Range("E5:M6").Interior.Color = RGB(255, 255, 255)
wsDash.Range("E5").Font.Name = "Segoe UI": wsDash.Range("E5").Font.Size = 13: wsDash.Range("E5").Font.Bold = True: wsDash.Range("E5").Font.Color = RGB(15, 23, 42)

wsDash.Range("E7:M8").Merge
wsDash.Range("E7").Value = "${escapeVbsString(lab.tagline)}"
wsDash.Range("E7:M8").Interior.Color = RGB(255, 255, 255)
wsDash.Range("E7").Font.Name = "Segoe UI": wsDash.Range("E7").Font.Size = 9.5: wsDash.Range("E7").Font.Color = RGB(71, 85, 105)

wsDash.Range("B10:C10").Merge
wsDash.Range("B10").Value = "MENU MODUL ${lab.id}"
wsDash.Range("B10:C10").Interior.Color = RGB(30, 41, 59)
wsDash.Range("B10").Font.Name = "Segoe UI": wsDash.Range("B10").Font.Size = 9.5: wsDash.Range("B10").Font.Bold = True: wsDash.Range("B10").Font.Color = RGB(255, 255, 255)

${lab.modules
  .map(
    (m, i) => `wsDash.Range("B${11 + i}").Value = "${m.id}."
wsDash.Range("C${11 + i}").Value = "${escapeVbsString(m.title)}"`
  )
  .join('\n')}

wsDash.Range("B23:C23").Merge
wsDash.Range("B23").Value = "INFO LISENSI"
wsDash.Range("B23:C23").Interior.Color = RGB(30, 41, 59)
wsDash.Range("B23").Font.Color = RGB(255, 255, 255): wsDash.Range("B23").Font.Bold = True
wsDash.Range("B24").Value = "Kode": wsDash.Range("C24").Formula = "=${lab.controlSheet}!C5"
wsDash.Range("B25").Value = "Status": wsDash.Range("C25").Value = "BELUM DIVERIFIKASI"

wsDash.Range("E11:M11").Merge
wsDash.Range("E11").Value = "5 MODUL UTAMA ${lab.id} - PELUNCUR WORKSPACE"
wsDash.Range("E11:M11").Interior.Color = RGB(${ar}, ${ag}, ${ab})
wsDash.Range("E11").Font.Name = "Segoe UI": wsDash.Range("E11").Font.Size = 10: wsDash.Range("E11").Font.Bold = True: wsDash.Range("E11").Font.Color = RGB(255, 255, 255)

${modCardsVbs}
StyleModuleCard wsDash, 19, 11, 12, "Keamanan Lisensi", "Sheet ${lab.controlSheet} tersembunyi & terkunci", "Verifikasi Ulang", "CekLisensi${lab.procSuffix}", RGB(15, 23, 42)

Set btn = wsDash.Shapes.AddShape(5, 340, 455, 145, 24)
btn.Fill.ForeColor.RGB = RGB(79, 70, 229): btn.Line.Visible = False
btn.TextFrame.Characters.Text = "Mode Edit Admin"
btn.TextFrame.Characters.Font.Name = "Segoe UI": btn.TextFrame.Characters.Font.Size = 9: btn.TextFrame.Characters.Font.Bold = True: btn.TextFrame.Characters.Font.Color = RGB(255, 255, 255)
btn.OnAction = "BukaModeEditAdmin"

Set btn = wsDash.Shapes.AddShape(5, 500, 455, 145, 24)
btn.Fill.ForeColor.RGB = RGB(15, 118, 110): btn.Line.Visible = False
btn.TextFrame.Characters.Text = "Kelola Menu / Sheet"
btn.TextFrame.Characters.Font.Name = "Segoe UI": btn.TextFrame.Characters.Font.Size = 9: btn.TextFrame.Characters.Font.Bold = True: btn.TextFrame.Characters.Font.Color = RGB(255, 255, 255)
btn.OnAction = "KelolaMenuDashboardAdmin"

Set btn = wsDash.Shapes.AddShape(5, 660, 455, 145, 24)
btn.Fill.ForeColor.RGB = RGB(71, 85, 105): btn.Line.Visible = False
btn.TextFrame.Characters.Text = "Kunci Mode User"
btn.TextFrame.Characters.Font.Name = "Segoe UI": btn.TextFrame.Characters.Font.Size = 9: btn.TextFrame.Characters.Font.Bold = True: btn.TextFrame.Characters.Font.Color = RGB(255, 255, 255)
btn.OnAction = "KunciModePengguna"

' ==================== 5 SHEET MODUL ${lab.id} ====================
${allModulesVbs}

' ==================== SHEET KONTROL TERSEMBUNYI ====================
Set wsLic = wb.Worksheets.Add(, wb.Worksheets(wb.Worksheets.Count))
wsLic.Name = "${lab.controlSheet}"
wsLic.Range("A1:D1").Merge
wsLic.Range("A1").Value = "AHA MATH LAB (${lab.id}) - KONTROL LISENSI INTERNAL (v1.9.0)"
wsLic.Range("A1:D1").Interior.Color = RGB(15, 23, 42)
wsLic.Range("A1").Font.Name = "Segoe UI": wsLic.Range("A1").Font.Size = 12: wsLic.Range("A1").Font.Bold = True: wsLic.Range("A1").Font.Color = RGB(255, 255, 255)
wsLic.Columns("A").ColumnWidth = 24: wsLic.Columns("B").ColumnWidth = 28: wsLic.Columns("C").ColumnWidth = 36: wsLic.Columns("D").ColumnWidth = 28
wsLic.Range("A4:D4").Value = Array("Parameter Lisensi", "Deskripsi", "Nilai / Status Live (VBA)", "Keterangan")
wsLic.Range("A4:D4").Interior.Color = RGB(${ar}, ${ag}, ${ab})
wsLic.Range("A4:D4").Font.Bold = True: wsLic.Range("A4:D4").Font.Color = RGB(255, 255, 255)
wsLic.Range("A5:D5").Value = Array("Kode Lisensi", "Kode aktif perangkat ini", "Menunggu Aktivasi...", "Otomatis oleh VBA")
wsLic.Range("A6:D6").Value = Array("Status Aktivasi", "Hasil validasi server", "BELUM DIVERIFIKASI", "Hijau bila VALID")
wsLic.Range("A7:D7").Value = Array("Perangkat & HWID", "ID perangkat (Slot 1/2)", "-", "Otomatis oleh VBA")
wsLic.Range("A8:D8").Value = Array("Terakhir Verifikasi", "Waktu cek lisensi", "-", "Otomatis oleh VBA")
wsLic.Range("A9:D9").Value = Array("Nama Klien", "Pemilik lisensi", "-", "Otomatis oleh VBA")
wsLic.Range("A10:D10").Value = Array("Masa Berlaku", "Batas tanggal kedaluwarsa", "-", "Otomatis oleh VBA")
wsLic.Range("A11:C11").Value = Array("Endpoint Server", "URL Web App Apps Script", "${safeUrl}")

wsLic.Cells.Locked = True
wsLic.Protect "${lab.protectPass}", True, True, True, True
wsLic.Visible = 2
wsDash.Protect "${lab.protectPass}", True, True, True, True
wb.Protect "${lab.protectPass}", True, False
wsDash.Activate

On Error Resume Next
Set vbMod = wb.VBProject.VBComponents.Add(1)
If Err.Number <> 0 Then
    wb.Close False
    xlApp.Quit
    MsgBox "Aktifkan opsi di Excel: File > Options > Trust Center > Trust Center Settings > Macro Settings > centang 'Trust access to the VBA project object model'.", 48, "Izin VBA Project Diperlukan"
    WScript.Quit 1
End If
On Error GoTo 0

vbMod.Name = "AHA_${lab.id}_License"
vbMod.CodeModule.AddFromString vbaCode

Set vbThis = wb.VBProject.VBComponents("ThisWorkbook")
vbThis.CodeModule.AddFromString "Private Sub Workbook_Open()" & vbCrLf & "    CekLisensi${lab.procSuffix}" & vbCrLf & "End Sub"

On Error Resume Next
wb.SaveAs outPath, 52
If Err.Number <> 0 Then
    saveErr = Err.Description
    On Error GoTo 0
    wb.Close False
    xlApp.Quit
    MsgBox "Gagal menyimpan file .xlsm:" & vbCrLf & saveErr, 16, "AHA MATH LAB"
    WScript.Quit 1
End If
On Error GoTo 0

wb.Close False
xlApp.Quit

MsgBox "Berhasil! File Excel bermacro ${lab.id} (AHA MATH LAB v1.9.0) telah dibuat di:" & vbCrLf & outPath, 64, "AHA MATH LAB (${lab.id})"
`;

  const blob = new Blob([vbs], { type: 'text/vbscript;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = lab.vbsFilename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}
