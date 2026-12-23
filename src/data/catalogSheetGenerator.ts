import * as XLSX from 'xlsx';
import {
  MODULE_CATALOG_GROUPS,
  getCanonicalSheetName,
  getExcelSafeTabName,
  type CatalogGroupNode,
  type CatalogItemStatus,
  type CatalogLeafModule,
  type CatalogSubTopic,
} from './productCatalog';
import { convertWorkbookToXlsmBytes, triggerUint8ArrayDownload } from './vbaProjectBuilder';
import { APP_VERSION } from './versionHistory';

export interface CatalogSheetEntry {
  id: string;
  level: 'module' | 'subtopic';
  groupId: string;
  groupName: string;
  categoryId: string;
  categoryName: string;
  moduleCode: string;
  moduleName: string;
  subTopicLabel?: string;
  canonicalName: string; // e.g. AHA_GEO-LAB_FUNC_TRANSFORMASI-FUNGSI
  excelTabName: string; // guaranteed <= 31 chars for Excel worksheet tabs
  status: CatalogItemStatus;
  primaryLabId: string;
  summary: string;
}

function createEntry(
  mod: CatalogLeafModule,
  groupId: string,
  categoryId: string,
  subTopic?: CatalogSubTopic
): CatalogSheetEntry {
  const canonicalName = getCanonicalSheetName(mod, subTopic);
  const excelTabName = getExcelSafeTabName(canonicalName);
  return {
    id: subTopic ? `${mod.id}__${subTopic.id}` : mod.id,
    level: subTopic ? 'subtopic' : 'module',
    groupId,
    groupName: mod.groupName,
    categoryId,
    categoryName: mod.categoryName,
    moduleCode: mod.code,
    moduleName: mod.name,
    subTopicLabel: subTopic?.label,
    canonicalName,
    excelTabName,
    status: mod.status,
    primaryLabId: mod.labMapping[0] || 'FUNCTION_LAB',
    summary: subTopic
      ? `Sheet satuan siap diisi konten untuk ${mod.name} — ${subTopic.label}.`
      : mod.summary,
  };
}

/**
 * Bangun daftar sheet satuan (level modul & sub-sub-menu) dari struktur katalog dinamis.
 */
export function buildCatalogSheetEntries(
  groups: CatalogGroupNode[] = MODULE_CATALOG_GROUPS
): CatalogSheetEntry[] {
  const source = Array.isArray(groups) && groups.length > 0 ? groups : MODULE_CATALOG_GROUPS;
  return source.flatMap((group) =>
    (group.categories || []).flatMap((cat) =>
      (cat.modules || []).flatMap((mod) => {
        const normalizedMod: CatalogLeafModule = {
          ...mod,
          groupName: group.title || group.shortTitle || mod.groupName,
          categoryName: cat.name || mod.categoryName,
        };
        const moduleEntry = createEntry(normalizedMod, group.id, cat.id);
        const subEntries = (normalizedMod.contents || []).map((sub) =>
          createEntry(normalizedMod, group.id, cat.id, sub)
        );
        return [moduleEntry, ...subEntries];
      })
    )
  );
}

/**
 * Daftar lengkap seluruh sheet satuan dari 4 lab utama (level modul & sub-sub-menu).
 */
export const CATALOG_SHEET_ENTRIES: CatalogSheetEntry[] = buildCatalogSheetEntries(
  MODULE_CATALOG_GROUPS
);

function escapeVbaString(input: string): string {
  return String(input || '').replace(/"/g, '""').replace(/\r?\n/g, ' ');
}

function escapeVbsString(input: string): string {
  return String(input || '').replace(/"/g, '""');
}

function downloadBlob(content: string, filename: string, mime: string): void {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export interface LicenseWorkbookMeta {
  licenseKey?: string;
  clientName?: string;
  expiredDate?: string;
}

/**
 * Hasilkan skrip VBA (.bas) khusus sheet satuan kanonik agar siap dipasang
 * dan otomatis terhubung ke verifikasi lisensi AHA MATH LAB (maks. 2 perangkat).
 */
export function buildCatalogSheetVbaScript(
  entry: CatalogSheetEntry,
  gasUrl: string,
  licenseMeta?: LicenseWorkbookMeta
): string {
  const safeGas = escapeVbaString((gasUrl || '').trim());
  const safeCanonical = escapeVbaString(entry.canonicalName);
  const safeTab = escapeVbaString(entry.excelTabName);
  const safeLab = escapeVbaString(entry.primaryLabId);
  const safeKey = escapeVbaString((licenseMeta?.licenseKey || '').trim().toUpperCase());
  const safeTitle = escapeVbaString(
    entry.subTopicLabel ? `${entry.moduleName} - ${entry.subTopicLabel}` : entry.moduleName
  );
  const safePath = escapeVbaString(
    entry.subTopicLabel
      ? `${entry.groupName} > ${entry.categoryName} > ${entry.moduleName} > ${entry.subTopicLabel}`
      : `${entry.groupName} > ${entry.categoryName} > ${entry.moduleName}`
  );

  return `'==============================================================================
' AHA MATH LAB (${APP_VERSION}) - Modul VBA Sheet Satuan Terproteksi
' Nama Kanonik : ${safeCanonical}
' Nama Tab XLS : ${safeTab}
' Hierarki     : ${safePath}
' Kode Modul   : ${entry.moduleCode}
' Lisensi      : ${safeKey || '(Diisi saat aktivasi)'}
' Status       : ${entry.status === 'available' ? 'Tersedia' : 'Dalam Proses Pengembangan'}
'==============================================================================
Option Explicit

Public Const AHA_SHEET_CANONICAL As String = "${safeCanonical}"
Public Const AHA_SHEET_TAB_NAME As String = "${safeTab}"
Public Const AHA_MODULE_CODE As String = "${entry.moduleCode}"
Public Const AHA_LAB_ID As String = "${safeLab}"
Public Const AHA_CONTROL_SHEET As String = "AHA_LIC_CTRL"
Public Const AHA_GAS_URL As String = "${safeGas}"
Public Const AHA_DEFAULT_LICENSE_KEY As String = "${safeKey}"
Public Const AHA_PROTECT_PASSWORD As String = "AHA-MATH-ADMIN"

Private gAdminEditMode As Boolean

Private Function GetDeviceId() As String
    On Error Resume Next
    Dim fso As Object, drv As Object
    Set fso = CreateObject("Scripting.FileSystemObject")
    Set drv = fso.GetDrive("C:")
    GetDeviceId = "WIN-" & Hex(Abs(drv.SerialNumber)) & "-" & Environ$("COMPUTERNAME")
    If Len(GetDeviceId) < 6 Then GetDeviceId = "WIN-" & Environ$("COMPUTERNAME")
End Function

Private Function GetControlSheet() As Worksheet
    Dim ws As Worksheet
    On Error Resume Next
    Set ws = ThisWorkbook.Worksheets(AHA_CONTROL_SHEET)
    On Error GoTo 0
    If ws Is Nothing Then
        Set ws = ThisWorkbook.Worksheets.Add(After:=ThisWorkbook.Worksheets(ThisWorkbook.Worksheets.Count))
        ws.Name = AHA_CONTROL_SHEET
        ws.Range("A1:B6").Value = Array("Parameter", "Nilai")
        ws.Range("A2").Value = "CANONICAL_NAME": ws.Range("B2").Value = AHA_SHEET_CANONICAL
        ws.Range("A3").Value = "LICENSE_KEY": ws.Range("B3").Value = AHA_DEFAULT_LICENSE_KEY
        ws.Range("A4").Value = "DEVICE_ID": ws.Range("B4").Value = ""
        ws.Range("A5").Value = "LAST_STATUS": ws.Range("B5").Value = "UNVERIFIED"
        ws.Range("A6").Value = "LAST_CHECK": ws.Range("B6").Value = ""
        ws.Visible = xlSheetVeryHidden
    End If
    Set GetControlSheet = ws
End Function

Private Function JsonGetField(ByVal jsonText As String, ByVal fieldName As String) As String
    Dim pat As String, p As Long, s As Long, e As Long
    pat = """" & fieldName & """:"""
    p = InStr(1, jsonText, pat, vbTextCompare)
    If p > 0 Then
        s = p + Len(pat)
        e = InStr(s, jsonText, """")
        If e > s Then JsonGetField = Mid$(jsonText, s, e - s)
    End If
End Function

Public Function VerifikasiLisensiSheet(Optional ByVal showSuccess As Boolean = True) As Boolean
    Dim wsCtrl As Worksheet
    Dim licKey As String, devId As String, devName As String
    Dim http As Object, reqUrl As String, respText As String, st As String

    Set wsCtrl = GetControlSheet()
    licKey = Trim$(CStr(wsCtrl.Range("B3").Value))
    If licKey = "" Then licKey = AHA_DEFAULT_LICENSE_KEY
    If licKey = "" Then
        licKey = Trim$(InputBox("Masukkan Kode Lisensi AHA MATH LAB untuk modul:" & vbCrLf & "${safeTitle}", "Aktivasi " & AHA_SHEET_CANONICAL))
        If licKey = "" Then
            VerifikasiLisensiSheet = False
            Exit Function
        End If
    End If

    If Trim$(AHA_GAS_URL) = "" Then
        MsgBox "URL server Apps Script belum dikonfigurasi pada modul VBA ini.", vbExclamation, "AHA MATH LAB"
        VerifikasiLisensiSheet = False
        Exit Function
    End If

    devId = GetDeviceId()
    devName = Environ$("COMPUTERNAME")
    reqUrl = AHA_GAS_URL & "?action=verify&key=" & UCase$(licKey) & _
             "&dev_id=" & devId & "&dev_name=" & devName & "&lab=" & AHA_LAB_ID

    On Error GoTo ErrNet
    Set http = CreateObject("MSXML2.ServerXMLHTTP.6.0")
    http.Open "GET", reqUrl, False
    http.setTimeouts 8000, 8000, 12000, 12000
    http.Send
    respText = http.responseText
    st = UCase$(JsonGetField(respText, "status"))

    If st = "VALID" Then
        wsCtrl.Unprotect Password:=AHA_PROTECT_PASSWORD
        wsCtrl.Range("B3").Value = UCase$(licKey)
        wsCtrl.Range("B4").Value = devId
        wsCtrl.Range("B5").Value = "VALID"
        wsCtrl.Range("B6").Value = Format$(Now, "yyyy-mm-dd hh:nn:ss")
        wsCtrl.Protect Password:=AHA_PROTECT_PASSWORD
        wsCtrl.Visible = xlSheetVeryHidden
        Call KunciSheetModeUser
        If showSuccess Then
            MsgBox "Lisensi VALID untuk " & AHA_SHEET_CANONICAL & vbCrLf & _
                   "Klien: " & JsonGetField(respText, "nama_klien") & vbCrLf & _
                   "Masa Aktif: " & JsonGetField(respText, "expired_date"), vbInformation, "AHA MATH LAB"
        End If
        VerifikasiLisensiSheet = True
        Exit Function
    Else
        MsgBox "Verifikasi gagal (" & st & "): " & JsonGetField(respText, "message"), vbCritical, "AHA MATH LAB"
        VerifikasiLisensiSheet = False
        Exit Function
    End If

ErrNet:
    MsgBox "Tidak dapat menghubungi server lisensi. Periksa koneksi internet Anda." & vbCrLf & Err.Description, vbCritical, "AHA MATH LAB"
    VerifikasiLisensiSheet = False
End Function

Public Sub BukaModeEditAdmin()
    Dim pwd As String
    pwd = InputBox("Masukkan kata sandi Mode Edit Admin untuk mengedit isi & rumus sheet:" & vbCrLf & AHA_SHEET_CANONICAL, "Mode Edit Admin")
    If pwd <> AHA_PROTECT_PASSWORD Then
        If pwd <> "" Then MsgBox "Kata sandi admin tidak sesuai.", vbCritical, "AHA MATH LAB"
        Exit Sub
    End If

    Dim ws As Worksheet
    gAdminEditMode = True
    On Error Resume Next
    Set ws = ThisWorkbook.Worksheets(AHA_SHEET_TAB_NAME)
    If Not ws Is Nothing Then
        ws.Unprotect Password:=AHA_PROTECT_PASSWORD
        ws.Visible = xlSheetVisible
        ws.Activate
    End If
    MsgBox "Mode Edit Admin AKTIF. Anda bebas mengisi rumus, grafik, dan konten pada sheet " & AHA_SHEET_TAB_NAME & ".", vbInformation, "AHA MATH LAB"
End Sub

Public Sub KunciSheetModeUser()
    Dim ws As Worksheet
    On Error Resume Next
    gAdminEditMode = False
    Set ws = ThisWorkbook.Worksheets(AHA_SHEET_TAB_NAME)
    If Not ws Is Nothing Then
        ws.Protect Password:=AHA_PROTECT_PASSWORD, UserInterfaceOnly:=True, AllowFormattingCells:=False
    End If
End Sub

Public Sub InfoSheetKanonik()
    MsgBox "Sheet   : " & AHA_SHEET_CANONICAL & vbCrLf & _
           "Tab XLS : " & AHA_SHEET_TAB_NAME & vbCrLf & _
           "Modul   : ${safeTitle}" & vbCrLf & _
           "Lisensi : " & IIf(AHA_DEFAULT_LICENSE_KEY <> "", AHA_DEFAULT_LICENSE_KEY, "-") & vbCrLf & _
           "Versi   : ${APP_VERSION} (AHA MATH LAB - Where Math Comes Alive)", vbInformation, "Info Modul"
End Sub
`;
}

function buildMainWorksheetForEntry(
  entry: CatalogSheetEntry,
  licenseMeta?: LicenseWorkbookMeta
): XLSX.WorkSheet {
  const displayTitle = entry.subTopicLabel
    ? `${entry.moduleName} — ${entry.subTopicLabel}`
    : entry.moduleName;
  const hierarchyText = entry.subTopicLabel
    ? `${entry.groupName} → ${entry.categoryName} → ${entry.moduleName} → ${entry.subTopicLabel}`
    : `${entry.groupName} → ${entry.categoryName} → ${entry.moduleName}`;
  const licKey = (licenseMeta?.licenseKey || '').trim().toUpperCase();
  const clientName = (licenseMeta?.clientName || '').trim();
  const expiredDate = (licenseMeta?.expiredDate || '').trim();

  const sheetRows: (string | number)[][] = [
    ['AHA MATH LAB — Where Math Comes Alive', '', '', '', '', ''],
    [displayTitle, '', '', '', '', ''],
    ['Nama Kanonik Sheet', entry.canonicalName, 'Versi', APP_VERSION, 'Status', entry.status === 'available' ? 'Tersedia' : 'Dalam Proses Pengembangan'],
    ['Hierarki Katalog', hierarchyText, 'Kode Internal', entry.moduleCode, 'Tab Excel', entry.excelTabName],
    [
      'Pemegang Lisensi',
      clientName || '(Belum diisi)',
      'Kode Lisensi',
      licKey || '(Aktivasi Admin)',
      'Berlaku Hingga',
      expiredDate || (licKey ? 'Selamanya' : '-'),
    ],
    ['AREA INPUT PARAMETER (BIRU MUDA — SIAP DIISI ADMIN)', '', '', 'AREA HASIL & LANGKAH PERHITUNGAN (SIAP DIISI RUMUS)', '', ''],
    ['Parameter', 'Nilai Input', 'Satuan / Keterangan', 'Langkah / Output', 'Rumus / Hasil', 'Catatan'],
    ['Input 1', '', 'Isi variabel/koefisien', 'Hasil Utama', '', 'Masukkan rumus Excel di sini'],
    ['Input 2', '', 'Isi variabel/koefisien', 'Langkah 1', '', 'Masukkan penjabaran konsep'],
    ['Input 3', '', 'Isi variabel/koefisien', 'Langkah 2', '', 'Masukkan evaluasi akhir'],
    ['', '', '', '', '', ''],
    ['AREA VISUALISASI / GRAFIK / TABEL DATA', '', '', '', '', ''],
    ['x', 'f(x)', 'Transformasi g(x)', 'Keterangan', '', ''],
    [-2, '', '', 'Titik sampel 1', '', ''],
    [-1, '', '', 'Titik sampel 2', '', ''],
    [0, '', '', 'Titik sampel 3', '', ''],
    [1, '', '', 'Titik sampel 4', '', ''],
    [2, '', '', 'Titik sampel 5', '', ''],
    ['', '', '', '', '', ''],
    ['PANDUAN PENGGUNAAN WORKBOOK (.XLSM + VBA OTOMATIS)', '', '', '', '', ''],
    ['1. File ini sudah berformat .XLSM dan berisi skrip VBA proteksi lisensi AHA MATH LAB secara otomatis.', '', '', '', '', ''],
    ['2. Saat dibuka di Microsoft Excel, klik "Enable Content" / "Enable Macros" agar makro langsung aktif.', '', '', '', '', ''],
    ['3. Jalankan macro BukaModeEditAdmin (Alt + F8) untuk membuka kunci dan mengisi rumus/konten matematika.', '', '', '', '', ''],
    ['4. Jalankan VerifikasiLisensiSheet untuk menguji aktivasi lisensi (maks. 2 perangkat).', '', '', '', '', ''],
    ['5. Workbook_Open sudah terpasang otomatis di ThisWorkbook untuk cek lisensi saat file dibuka.', '', '', '', '', ''],
    ['Navigasi', 'Sheet ini terhubung ke Dashboard utama workbook AHA MATH LAB.', '', 'Email Resmi', 'admin@aha-mathlab.com', ''],
  ];

  const wsMain = XLSX.utils.aoa_to_sheet(sheetRows);
  wsMain['!cols'] = [
    { wch: 24 },
    { wch: 36 },
    { wch: 24 },
    { wch: 24 },
    { wch: 28 },
    { wch: 26 },
  ];
  wsMain['!merges'] = [
    { s: { r: 0, c: 0 }, e: { r: 0, c: 5 } },
    { s: { r: 1, c: 0 }, e: { r: 1, c: 5 } },
    { s: { r: 5, c: 0 }, e: { r: 5, c: 2 } },
    { s: { r: 5, c: 3 }, e: { r: 5, c: 5 } },
    { s: { r: 11, c: 0 }, e: { r: 11, c: 5 } },
    { s: { r: 19, c: 0 }, e: { r: 19, c: 5 } },
  ];
  return wsMain;
}

function buildWorkbookForEntries(
  entries: CatalogSheetEntry[],
  gasUrl: string,
  licenseMeta?: LicenseWorkbookMeta
): XLSX.WorkBook {
  const wb = XLSX.utils.book_new();
  const safeEntries = entries.length > 0 ? entries : [CATALOG_SHEET_ENTRIES[0]];
  const usedTabs = new Set<string>();
  const sheetMetaList: { name: string; Hidden: 0 | 1 | 2 }[] = [];

  for (const entry of safeEntries) {
    let tabName = entry.excelTabName;
    if (usedTabs.has(tabName)) {
      const suffix = `_${usedTabs.size + 1}`;
      tabName = `${tabName.slice(0, Math.max(1, 31 - suffix.length))}${suffix}`;
    }
    usedTabs.add(tabName);
    const ws = buildMainWorksheetForEntry(entry, licenseMeta);
    XLSX.utils.book_append_sheet(wb, ws, tabName);
    sheetMetaList.push({ name: tabName, Hidden: 0 });
  }

  const licKey = (licenseMeta?.licenseKey || '').trim().toUpperCase();
  const clientName = (licenseMeta?.clientName || '').trim();
  const expiredDate = (licenseMeta?.expiredDate || '').trim();
  const primary = safeEntries[0];

  const ctrlRows = [
    ['Parameter', 'Nilai'],
    ['CANONICAL_NAME', primary.canonicalName],
    ['EXCEL_TAB_NAME', primary.excelTabName],
    ['MODULE_CODE', safeEntries.map((e) => e.moduleCode).filter((v, i, a) => a.indexOf(v) === i).join(',')],
    ['LAB_ID', safeEntries.map((e) => e.primaryLabId).filter((v, i, a) => a.indexOf(v) === i).join(',')],
    ['LICENSE_KEY', licKey],
    ['CLIENT_NAME', clientName],
    ['EXPIRED_DATE', expiredDate],
    ['DEVICE_ID', ''],
    ['LAST_STATUS', licKey ? 'READY_TO_VERIFY' : 'UNVERIFIED'],
    ['GAS_URL', (gasUrl || '').trim()],
    ['APP_VERSION', APP_VERSION],
  ];
  const wsCtrl = XLSX.utils.aoa_to_sheet(ctrlRows);
  wsCtrl['!cols'] = [{ wch: 22 }, { wch: 56 }];
  XLSX.utils.book_append_sheet(wb, wsCtrl, 'AHA_LIC_CTRL');
  sheetMetaList.push({ name: 'AHA_LIC_CTRL', Hidden: 2 });

  wb.Workbook = { Sheets: sheetMetaList };
  return wb;
}

const CATALOG_WORKBOOK_OPEN_VBA = `Option Explicit

Private Sub Workbook_Open()
    On Error Resume Next
    Call VerifikasiLisensiSheet(False)
End Sub`;

/**
 * Unduh file Excel Macro-Enabled (.xlsm) satuan dengan nama kanonik & tab aman Excel (<= 31 karakter).
 * Sudah tertanam skrip VBA (Mod_AHA_Sheet + Workbook_Open) dan sheet kontrol VeryHidden (AHA_LIC_CTRL).
 */
export async function downloadCatalogSheetXlsx(
  entry: CatalogSheetEntry,
  gasUrl: string,
  licenseMeta?: LicenseWorkbookMeta
): Promise<void> {
  const wb = buildWorkbookForEntries([entry], gasUrl, licenseMeta);
  const keyTag = licenseMeta?.licenseKey
    ? `_${licenseMeta.licenseKey.replace(/[^A-Z0-9-]+/gi, '')}`
    : '';
  const moduleCode = buildCatalogSheetVbaScript(entry, gasUrl, licenseMeta);
  const xlsmBytes = await convertWorkbookToXlsmBytes(wb, {
    projectName: 'AHA_MATH_LAB',
    moduleName: 'Mod_AHA_Sheet',
    moduleCode,
    workbookCode: CATALOG_WORKBOOK_OPEN_VBA,
  });
  triggerUint8ArrayDownload(xlsmBytes, `${entry.canonicalName}${keyTag}.xlsm`);
}

export const downloadCatalogSheetXlsm = downloadCatalogSheetXlsx;

export async function downloadCombinedLicenseWorkbookXlsx(
  entries: CatalogSheetEntry[],
  gasUrl: string,
  licenseMeta?: LicenseWorkbookMeta
): Promise<void> {
  if (entries.length === 0) return;
  const wb = buildWorkbookForEntries(entries, gasUrl, licenseMeta);
  const keyTag = (licenseMeta?.licenseKey || 'PAKET').replace(/[^A-Z0-9-]+/gi, '');
  const moduleCode = buildCatalogSheetVbaScript(entries[0], gasUrl, licenseMeta);
  const xlsmBytes = await convertWorkbookToXlsmBytes(wb, {
    projectName: 'AHA_MATH_LAB',
    moduleName: 'Mod_AHA_Sheet',
    moduleCode,
    workbookCode: CATALOG_WORKBOOK_OPEN_VBA,
  });
  triggerUint8ArrayDownload(xlsmBytes, `AHA_MATH_LAB_BUNDEL_${keyTag}.xlsm`);
}

export const downloadCombinedLicenseWorkbookXlsm = downloadCombinedLicenseWorkbookXlsx;

export function downloadCatalogSheetBas(
  entry: CatalogSheetEntry,
  gasUrl: string,
  licenseMeta?: LicenseWorkbookMeta
): void {
  const code = buildCatalogSheetVbaScript(entry, gasUrl, licenseMeta);
  downloadBlob(code, `${entry.canonicalName}.bas`, 'text/plain;charset=utf-8');
}

/**
 * Unduh skrip Windows VBScript (.vbs) yang otomatis membangun file .xlsm siap pakai
 * dengan satu sheet satuan kanonik + kode VBA terinjeksi + sheet kontrol VeryHidden.
 */
export function downloadCatalogSheetVbsBuilder(
  entry: CatalogSheetEntry,
  gasUrl: string,
  licenseMeta?: LicenseWorkbookMeta
): void {
  const vbaCode = buildCatalogSheetVbaScript(entry, gasUrl, licenseMeta);
  const vbaLines = vbaCode.split(/\r?\n/);
  const vbaConcat = vbaLines
    .map((line) => `vba = vba & "${escapeVbsString(line)}" & vbCrLf`)
    .join('\r\n');
  const safeLicKey = escapeVbsString((licenseMeta?.licenseKey || '').trim().toUpperCase());

  const vbs = `'==============================================================================
' Generator Otomatis Workbook .XLSM — AHA MATH LAB (${APP_VERSION})
' Target File : ${entry.canonicalName}.xlsm
' Tab Excel   : ${entry.excelTabName}
'==============================================================================
Option Explicit

Dim xlApp, wb, ws, wsCtrl, fso, outPath, vba, comp, wbCode
Set fso = CreateObject("Scripting.FileSystemObject")
outPath = fso.GetParentFolderName(WScript.ScriptFullName) & "\\${escapeVbsString(entry.canonicalName)}.xlsm"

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
Set ws = wb.Worksheets(1)
ws.Name = "${escapeVbsString(entry.excelTabName)}"

ws.Range("A1:F1").Merge
ws.Range("A1").Value = "AHA MATH LAB — Where Math Comes Alive (${escapeVbsString(entry.canonicalName)})"
ws.Range("A1").Font.Bold = True
ws.Range("A1").Font.Size = 13
ws.Range("A1").Interior.Color = RGB(6, 78, 59)
ws.Range("A1").Font.Color = RGB(255, 255, 255)

ws.Range("A2").Value = "Modul:"
ws.Range("B2").Value = "${escapeVbsString(entry.subTopicLabel ? `${entry.moduleName} - ${entry.subTopicLabel}` : entry.moduleName)}"
ws.Range("A3").Value = "Tab Excel:"
ws.Range("B3").Value = "${escapeVbsString(entry.excelTabName)}"
ws.Range("A4").Value = "Kode Lisensi:"
ws.Range("B4").Value = "${safeLicKey || '-'}"
ws.Range("A5").Value = "Status:"
ws.Range("B5").Value = "${entry.status === 'available' ? 'Tersedia' : 'Dalam Proses Pengembangan'}"

ws.Range("A6:C6").Merge
ws.Range("A6").Value = "AREA INPUT (SIAP DIISI ADMIN)"
ws.Range("A6").Interior.Color = RGB(219, 234, 254)
ws.Range("A6").Font.Bold = True

ws.Range("D6:F6").Merge
ws.Range("D6").Value = "AREA HASIL & RUMUS (SIAP DIISI ADMIN)"
ws.Range("D6").Interior.Color = RGB(209, 250, 229)
ws.Range("D6").Font.Bold = True

ws.Columns("A:F").AutoFit

Set wsCtrl = wb.Worksheets.Add(, wb.Worksheets(wb.Worksheets.Count))
wsCtrl.Name = "AHA_LIC_CTRL"
wsCtrl.Range("A1").Value = "Parameter": wsCtrl.Range("B1").Value = "Nilai"
wsCtrl.Range("A2").Value = "CANONICAL_NAME": wsCtrl.Range("B2").Value = "${escapeVbsString(entry.canonicalName)}"
wsCtrl.Range("A3").Value = "LICENSE_KEY": wsCtrl.Range("B3").Value = "${safeLicKey}"
wsCtrl.Range("A4").Value = "DEVICE_ID": wsCtrl.Range("B4").Value = ""
wsCtrl.Range("A5").Value = "LAST_STATUS": wsCtrl.Range("B5").Value = "${safeLicKey ? 'READY_TO_VERIFY' : 'UNVERIFIED'}"
wsCtrl.Range("A6").Value = "GAS_URL": wsCtrl.Range("B6").Value = "${escapeVbsString((gasUrl || '').trim())}"
wsCtrl.Protect "AHA-MATH-ADMIN"
wsCtrl.Visible = 2 ' xlSheetVeryHidden

vba = ""
${vbaConcat}

On Error Resume Next
Set comp = wb.VBProject.VBComponents.Add(1)
If Err.Number <> 0 Then
    MsgBox "Aktifkan 'Trust access to the VBA project object model' di Excel Trust Center lalu jalankan ulang.", 48, "AHA MATH LAB"
    wb.SaveAs outPath, 52
    wb.Close False
    xlApp.Quit
    WScript.Quit 1
End If
comp.Name = "Mod_AHA_Sheet"
comp.CodeModule.AddFromString vba

wbCode = "Private Sub Workbook_Open()" & vbCrLf & _
         "    On Error Resume Next" & vbCrLf & _
         "    Call VerifikasiLisensiSheet(False)" & vbCrLf & _
         "End Sub"
wb.VBProject.VBComponents("ThisWorkbook").CodeModule.AddFromString wbCode
On Error GoTo 0

wb.SaveAs outPath, 52 ' xlOpenXMLWorkbookMacroEnabled (.xlsm)
wb.Close False
xlApp.Quit

MsgBox "Berhasil membuat file:" & vbCrLf & outPath, 64, "AHA MATH LAB"
`;

  downloadBlob(vbs, `Build_${entry.canonicalName}.vbs`, 'text/plain;charset=utf-8');
}

export function getActiveEntriesForLicense(
  kodeModulStr: string | undefined,
  allowedLabs: string[] | undefined,
  groups: CatalogGroupNode[] = MODULE_CATALOG_GROUPS
): { moduleEntries: CatalogSheetEntry[]; allEntries: CatalogSheetEntry[] } {
  const all = buildCatalogSheetEntries(groups);
  const rawCodes = String(kodeModulStr || '')
    .split(/[,;\s]+/)
    .map((c) => c.trim().toUpperCase())
    .filter(Boolean);
  const codeSet = new Set(rawCodes);
  const labSet = new Set((allowedLabs || []).map((l) => String(l).trim().toUpperCase()));

  let matched = all.filter((e) => codeSet.has(e.moduleCode));
  if (matched.length === 0 && labSet.size > 0) {
    matched = all.filter((e) => e.status === 'available' && labSet.has(e.primaryLabId));
  }
  if (matched.length === 0) {
    matched = all.filter((e) => e.status === 'available').slice(0, 6);
  }
  const moduleEntries = matched.filter((e) => e.level === 'module');
  return {
    moduleEntries: moduleEntries.length > 0 ? moduleEntries : matched.slice(0, 1),
    allEntries: matched,
  };
}

function uint8ToBase64(bytes: Uint8Array): string {
  let binary = '';
  const chunkSize = 0x8000;
  for (let i = 0; i < bytes.length; i += chunkSize) {
    const slice = bytes.subarray(i, i + chunkSize);
    binary += String.fromCharCode.apply(null, Array.from(slice));
  }
  return btoa(binary);
}

/**
 * Bangun lampiran Excel Macro-Enabled (.xlsm) yang SUDAH tertanam skrip VBA & kode lisensi
 * siap dikirim lewat Google Apps Script ke email pembeli saat Terbitkan Lisensi.
 */
export async function buildPersonalizedOrderExcelAttachments(
  kodeModulStr: string | undefined,
  allowedLabs: string[] | undefined,
  groups: CatalogGroupNode[],
  gasUrl: string,
  licenseMeta: LicenseWorkbookMeta
): Promise<{ filename: string; mimeType: string; base64: string }[]> {
  const { moduleEntries, allEntries } = getActiveEntriesForLicense(kodeModulStr, allowedLabs, groups);
  const attachments: { filename: string; mimeType: string; base64: string }[] = [];
  const safeKey = (licenseMeta.licenseKey || 'LISENSI').replace(/[^A-Z0-9-]+/gi, '');

  for (const modEntry of moduleEntries.slice(0, 4)) {
    const subEntries = allEntries.filter(
      (e) => e.moduleCode === modEntry.moduleCode && e.level === 'subtopic'
    );
    const workbookEntries = subEntries.length > 0 ? [modEntry, ...subEntries] : [modEntry];
    const wb = buildWorkbookForEntries(workbookEntries, gasUrl, licenseMeta);
    const vbaCode = buildCatalogSheetVbaScript(modEntry, gasUrl, licenseMeta);
    const xlsmBytes = await convertWorkbookToXlsmBytes(wb, {
      projectName: 'AHA_MATH_LAB',
      moduleName: 'Mod_AHA_Sheet',
      moduleCode: vbaCode,
      workbookCode: CATALOG_WORKBOOK_OPEN_VBA,
    });
    attachments.push({
      filename: `${modEntry.canonicalName}_${safeKey}.xlsm`,
      mimeType: 'application/vnd.ms-excel.sheet.macroEnabled.12',
      base64: uint8ToBase64(xlsmBytes),
    });
  }

  return attachments;
}


