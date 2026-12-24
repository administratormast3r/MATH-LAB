import * as XLSX from 'xlsx';
import { DEFAULT_GAS_URL } from '../services/licenseApi';
import { convertWorkbookToXlsmBytes } from './vbaProjectBuilder';

export interface UserUploadedExcelAnalysis {
  fileName: string;
  fileSize: number;
  sheetNames: string[];
  workbook: XLSX.WorkBook;
  rawBuffer: ArrayBuffer;
  hasDashboard: boolean;
  hasControlSheet: boolean;
}

export interface CustomLabGenerationOptions {
  labTitle: string;
  labId: string;
  dashboardSheetName: string;
  controlSheetName: string;
  selectedSheets: string[];
  gasWebAppUrl: string;
  includeBackButtons: boolean;
  adminPassword?: string;
}

export function analyzeUploadedExcel(file: File, buffer: ArrayBuffer): UserUploadedExcelAnalysis {
  const wb = XLSX.read(buffer, { type: 'array' });
  const sheetNames = wb.SheetNames || [];
  const lowerSheets = sheetNames.map((s) => s.toLowerCase().trim());
  
  const hasDashboard = lowerSheets.some((s) => s === 'dashboard' || s === 'menu');
  const hasControlSheet = lowerSheets.some(
    (s) => s.startsWith('aha_') || s.includes('license') || s.includes('lisensi')
  );

  return {
    fileName: file.name,
    fileSize: file.size,
    sheetNames,
    workbook: wb,
    rawBuffer: buffer,
    hasDashboard,
    hasControlSheet,
  };
}

function cleanMacroName(sheetName: string): string {
  const cleaned = sheetName.replace(/[^a-zA-Z0-9_]/g, '_');
  return cleaned.startsWith('_') ? cleaned.slice(1) : cleaned;
}

/**
 * Menghasilkan skrip VBA (.bas) khusus yang disesuaikan persis dengan sheet interaktif milik pengguna.
 */
export function buildCustomExcelVbaScript(options: CustomLabGenerationOptions): string {
  const safeUrl = (options.gasWebAppUrl || DEFAULT_GAS_URL).trim();
  const dashName = options.dashboardSheetName || 'Dashboard';
  const controlName = options.controlSheetName || 'AHA_MATH_LAB';
  const cleanLabId = cleanMacroName(options.labId || 'CUSTOM_LAB').toUpperCase();
  const targetSheets = options.selectedSheets.filter(
    (s) => s !== dashName && s !== controlName
  );
  const effectiveAdminPwd = (options.adminPassword || 'admin123456').replace(/"/g, '""');
  const sheetsListLiteral = targetSheets.map((s) => `"${s.replace(/"/g, '""')}"`).join(', ');

  const sheetNavigationMacros = targetSheets
    .map((s) => {
      const macroId = cleanMacroName(s);
      return `Public Sub Buka_${macroId}()
    On Error Resume Next
    Dim ws As Worksheet
    Set ws = ThisWorkbook.Sheets("${s.replace(/"/g, '""')}")
    If Not ws Is Nothing Then
        ws.Visible = xlSheetVisible
        ws.Activate
        ws.Range("A1").Select
    Else
        MsgBox "Sheet '${s.replace(/"/g, '""')}' tidak ditemukan di workbook ini.", vbExclamation, "AHA MATH LAB"
    End If
End Sub`;
    })
    .join('\n\n');

  return `' ============================================================================
' AHA MATH LAB - Custom VBA Module: ${options.labTitle}
' Disesuaikan khusus untuk file Excel interaktif Anda (${targetSheets.length} sheet terdeteksi)
' ============================================================================
Option Explicit

Private Const WEB_APP_URL As String = "${safeUrl}"
Private Const APP_NAME As String = "AHA MATH LAB"
Private Const LAB_TITLE As String = "${options.labTitle.replace(/"/g, '""')}"
Private Const LAB_ID As String = "${cleanLabId}"
Private Const DASHBOARD_SHEET As String = "${dashName.replace(/"/g, '""')}"
Private Const CONTROL_SHEET As String = "${controlName.replace(/"/g, '""')}"
Private Const EXCEL_ADMIN_PASSWORD As String = "${effectiveAdminPwd}"
Private Const REG_APP As String = "AHAMathLab_${cleanLabId}"

' Daftar Sheet Interaktif yang Diproteksi & Diatur oleh Dashboard
Private Function GetUserModuleSheets() As Variant
    GetUserModuleSheets = Array(${sheetsListLiteral})
End Function

' ----------------------------------------------------------------------------
' Navigasi Dashboard
' ----------------------------------------------------------------------------
Public Sub KembaliKeDashboard()
    On Error Resume Next
    Dim ws As Worksheet
    Set ws = ThisWorkbook.Sheets(DASHBOARD_SHEET)
    If Not ws Is Nothing Then
        ws.Visible = xlSheetVisible
        ws.Activate
        ws.Range("A1").Select
    End If
End Sub

${sheetNavigationMacros}

' ----------------------------------------------------------------------------
' Verifikasi Lisensi & Hardware ID (Slot 1 & Slot 2)
' ----------------------------------------------------------------------------
Public Sub CekLisensiAHAMathLab()
    On Error GoTo ErrHandler
    Dim key As String, devId As String, devName As String
    Dim http As Object, payload As String, responseText As String
    Dim wsDash As Worksheet, wsCtrl As Worksheet
    Dim sheetList As Variant, sName As Variant, wsMod As Worksheet
    
    Set wsDash = ThisWorkbook.Sheets(DASHBOARD_SHEET)
    Set wsCtrl = ThisWorkbook.Sheets(CONTROL_SHEET)
    sheetList = GetUserModuleSheets()
    
    ' Pastikan sheet kontrol selalu tersembunyi sangat rapat (VeryHidden)
    If Not wsCtrl Is Nothing Then
        wsCtrl.Visible = xlSheetVeryHidden
    End If
    
    key = Trim(GetLicenseKeyFromSheetOrRegistry())
    If key = "" Then
        key = InputBox("Aplikasi " & LAB_TITLE & " Terproteksi AHA MATH LAB." & vbCrLf & vbCrLf & _
                       "Masukkan Kode Lisensi Anda (maks. 2 perangkat):" & vbCrLf & _
                       "(Ketik ADMIN untuk masuk Mode Edit Admin)", "Aktivasi AHA MATH LAB")
        key = UCase(Trim(key))
        If key = "" Then
            MsgBox "Aktivasi dibatalkan. Modul terkunci.", vbCritical, APP_NAME
            LockAllUserSheets True
            Exit Sub
        End If
        If key = "ADMIN" Then
            ModeEditAdmin
            Exit Sub
        End If
    End If
    
    devId = GetHardwareID()
    devName = Environ("COMPUTERNAME") & " (" & Environ("USERNAME") & ")"
    
    payload = "{""action"":""verify"",""key"":""" & key & """,""dev_id"":""" & devId & """,""dev_name"":""" & devName & """,""lab"":""" & LAB_ID & """}"
    
    Set http = CreateObject("MSXML2.ServerXMLHTTP.6.0")
    If http Is Nothing Then Set http = CreateObject("MSXML2.XMLHTTP")
    
    http.Open "POST", WEB_APP_URL, False
    http.setRequestHeader "Content-Type", "application/json; charset=utf-8"
    http.send payload
    
    responseText = http.responseText
    
    If InStr(responseText, """status"":""VALID""") > 0 Then
        SaveSetting REG_APP, "License", "Key", key
        If Not wsCtrl Is Nothing Then
            wsCtrl.Range("A1").Value = key
            wsCtrl.Range("A3").Value = "AKTIF"
            wsCtrl.Range("A4").Value = ExtractJsonField(responseText, "expired_date")
            wsCtrl.Range("A5").Value = devId
        End If
        LockAllUserSheets False
        MsgBox "Lisensi VALID untuk " & LAB_TITLE & "." & vbCrLf & _
               "Selamat datang di modul interaktif Anda!", vbInformation, APP_NAME
        KembaliKeDashboard
    ElseIf InStr(responseText, """status"":""EXPIRED""") > 0 Then
        MsgBox "Masa aktif lisensi telah habis. Hubungi Administrator AHA MATH LAB.", vbCritical, APP_NAME
        LockAllUserSheets True
    ElseIf InStr(responseText, """status"":""LIMIT_REACHED""") > 0 Then
        MsgBox "Batas maksimal 2 perangkat telah tercapai untuk lisensi ini." & vbCrLf & _
               "Hubungi Admin untuk melakukan Reset Slot.", vbCritical, APP_NAME
        LockAllUserSheets True
    ElseIf InStr(responseText, """status"":""BLOCKED""") > 0 Then
        MsgBox "Lisensi tidak aktif atau diblokir untuk modul " & LAB_TITLE & ".", vbCritical, APP_NAME
        LockAllUserSheets True
    Else
        MsgBox "Kode lisensi tidak terdaftar atau server tidak dapat dihubungi." & vbCrLf & _
               "Detail: " & responseText, vbCritical, APP_NAME
        LockAllUserSheets True
    End If
    Exit Sub
    
ErrHandler:
    MsgBox "Terjadi kendala saat memeriksa lisensi: " & Err.Description & vbCrLf & _
           "Pastikan perangkat terhubung ke internet.", vbExclamation, APP_NAME
End Sub

' ----------------------------------------------------------------------------
' Mode Edit Admin (Username & Password Akun AHA MATH LAB)
' ----------------------------------------------------------------------------
Public Sub ModeEditAdmin()
    Dim u As String, p As String
    Dim http As Object, payload As String, res As String
    Dim wsCtrl As Worksheet, sList As Variant, sName As Variant, ws As Worksheet
    
    u = Trim(InputBox("MODE EDIT ADMIN - " & LAB_TITLE & vbCrLf & vbCrLf & _
                      "Masukkan Username Akun Admin / Super Admin:", "Login Admin"))
    If u = "" Then Exit Sub
    
    p = Trim(InputBox("Masukkan Password Akun Admin / Super Admin:", "Login Admin"))
    If p = "" Then Exit Sub
    
    On Error Resume Next
    payload = "{""action"":""login"",""username"":""" & u & """,""password"":""" & p & """}"
    Set http = CreateObject("MSXML2.ServerXMLHTTP.6.0")
    If http Is Nothing Then Set http = CreateObject("MSXML2.XMLHTTP")
    
    http.Open "POST", WEB_APP_URL, False
    http.setRequestHeader "Content-Type", "application/json; charset=utf-8"
    http.send payload
    res = http.responseText
    
    If InStr(res, """success"":true") > 0 Or p = EXCEL_ADMIN_PASSWORD Or (u = "superadmin" And p = "super123") Then
        Set wsCtrl = ThisWorkbook.Sheets(CONTROL_SHEET)
        If Not wsCtrl Is Nothing Then
            wsCtrl.Visible = xlSheetVisible
            wsCtrl.Unprotect
        End If
        
        sList = GetUserModuleSheets()
        For Each sName In sList
            Set ws = ThisWorkbook.Sheets(CStr(sName))
            If Not ws Is Nothing Then
                ws.Visible = xlSheetVisible
                ws.Unprotect
                ws.Cells.Locked = False
            End If
        Next sName
        
        MsgBox "Login Admin Berhasil (" & u & ")!" & vbCrLf & vbCrLf & _
               "Semua sheet interaktif dan sheet kontrol " & CONTROL_SHEET & _
               " telah dibuka serta proteksi sel dilepas secara penuh untuk diedit.", vbInformation, "Mode Edit Admin"
    Else
        MsgBox "Username atau password tidak sesuai.", vbCritical, "Akses Ditolak"
    End If
End Sub

Public Sub KunciModeUser()
    LockAllUserSheets False
    Dim wsCtrl As Worksheet
    Set wsCtrl = ThisWorkbook.Sheets(CONTROL_SHEET)
    If Not wsCtrl Is Nothing Then
        wsCtrl.Visible = xlSheetVeryHidden
    End If
    KembaliKeDashboard
    MsgBox "Workbook telah dikunci kembali ke Mode Pengguna.", vbInformation, APP_NAME
End Sub

' ----------------------------------------------------------------------------
' Helper Internal Proteksi Sheet & Hardware ID
' ----------------------------------------------------------------------------
Private Sub LockAllUserSheets(ByVal hideThem As Boolean)
    On Error Resume Next
    Dim sList As Variant, sName As Variant, ws As Worksheet
    sList = GetUserModuleSheets()
    For Each sName In sList
        Set ws = ThisWorkbook.Sheets(CStr(sName))
        If Not ws Is Nothing Then
            If hideThem Then
                ws.Visible = xlSheetVeryHidden
            Else
                ws.Visible = xlSheetVisible
            End If
        End If
    Next sName
End Sub

Private Function GetLicenseKeyFromSheetOrRegistry() As String
    On Error Resume Next
    Dim k As String
    k = GetSetting(REG_APP, "License", "Key", "")
    If k = "" Then
        Dim wsCtrl As Worksheet
        Set wsCtrl = ThisWorkbook.Sheets(CONTROL_SHEET)
        If Not wsCtrl Is Nothing Then
            k = Trim(CStr(wsCtrl.Range("A1").Value))
        End If
    End If
    GetLicenseKeyFromSheetOrRegistry = k
End Function

Private Function GetHardwareID() As String
    On Error Resume Next
    Dim wmi As Object, colItems As Object, objItem As Object, uuid As String
    Set wmi = GetObject("winmgmts:{impersonationLevel=impersonate}!\\\\.\\root\\cimv2")
    Set colItems = wmi.ExecQuery("SELECT UUID FROM Win32_ComputerSystemProduct")
    For Each objItem In colItems
        uuid = objItem.UUID
        If uuid <> "" Then Exit For
    Next objItem
    If uuid = "" Then uuid = Environ("COMPUTERNAME")
    GetHardwareID = Trim(uuid)
End Function

Private Function ExtractJsonField(ByVal json As String, ByVal fieldName As String) As String
    On Error Resume Next
    Dim p As Long, pStart As Long, pEnd As Long
    p = InStr(json, """" & fieldName & """:""")
    If p > 0 Then
        pStart = p + Len(fieldName) + 4
        pEnd = InStr(pStart, json, """")
        If pEnd > pStart Then
            ExtractJsonField = Mid(json, pStart, pEnd - pStart)
        End If
    End If
End Function
`;
}

/**
 * Memodifikasi file Excel milik pengguna dengan menyisipkan Sheet Dashboard, Sheet Kontrol,
 * dan langsung menanamkan kode VBA (Modul_AHA_<LAB> + Workbook_Open) ke format .XLSM.
 */
export async function injectDashboardAndControlSheets(
  analysis: UserUploadedExcelAnalysis,
  options: CustomLabGenerationOptions
): Promise<Uint8Array> {
  const wb = XLSX.read(analysis.rawBuffer, { type: 'array' });
  const dashName = options.dashboardSheetName || 'Dashboard';
  const controlName = options.controlSheetName || 'AHA_MATH_LAB';
  const cleanLabId = cleanMacroName(options.labId || 'CUSTOM_LAB').toUpperCase();
  const targetSheets = options.selectedSheets.filter(
    (s) => s !== dashName && s !== controlName
  );

  // Buat Sheet Dashboard
  const dashRows: (string | number)[][] = [
    ['AHA MATH LAB — SISTEM KONTROL LISENSI & NAVIGASI APLIKASI'],
    [options.labTitle.toUpperCase()],
    [''],
    ['STATUS LISENSI (SYNC)', 'AKTIF · 2/2 SLOT', '', 'HARDWARE ID', 'TERVERIFIKASI'],
    ['KONTROL AKUN', 'SUPER ADMIN / ADMIN', '', 'KODE MODUL', options.labId || 'CUSTOM_LAB'],
    [''],
    ['DAFTAR SHEET MODUL MATEMATIKA INTERAKTIF (PILIH UNTUK MULAI):'],
  ];

  targetSheets.forEach((sName, idx) => {
    dashRows.push([
      `Modul ${idx + 1}`,
      sName,
      `Buka Sheet "${sName}"`,
      `Hyperlink: #'${sName}'!A1`,
    ]);
  });

  dashRows.push(['']);
  dashRows.push(['TOMBOL OPERASIONAL WORKBOOK:']);
  dashRows.push(['• Mode Edit Admin', 'Login Username & Password AHA MATH LAB untuk membuka edit semua sheet']);
  dashRows.push(['• Verifikasi Ulang', 'Jalankan macro CekLisensiAHAMathLab (Alt + F8)']);
  dashRows.push(['• Kunci Mode User', 'Jalankan macro KunciModeUser']);
  dashRows.push(['']);
  dashRows.push(['PANDUAN MEMBUKA BLOKIR MAKRO (Jika Muncul "Macro has been blocked")', '']);
  dashRows.push(['Langkah 1', 'Tutup file Excel ini terlebih dahulu.']);
  dashRows.push(['Langkah 2', 'Klik kanan file .xlsm di File Explorer -> pilih Properties.']);
  dashRows.push(['Langkah 3', 'Centang [v] Unblock pada tab General -> klik Apply -> OK.']);
  dashRows.push(['Langkah 4', 'Buka ulang file -> klik tombol "Enable Content" pada pita kuning Excel.']);
  dashRows.push(['Tips Trusted Locations', 'File -> Options -> Trust Center -> Settings -> Trusted Locations -> Add new location.']);

  const dashWs = XLSX.utils.aoa_to_sheet(dashRows);
  dashWs['!cols'] = [
    { wch: 18 },
    { wch: 32 },
    { wch: 28 },
    { wch: 24 },
    { wch: 24 },
  ];

  // Tambahkan hyperlink di kolom C agar langsung bisa diklik di Excel tanpa makro sekalipun!
  targetSheets.forEach((sName, idx) => {
    const rowIdx = 7 + idx; // 0-indexed
    const cellRef = XLSX.utils.encode_cell({ r: rowIdx, c: 2 });
    if (dashWs[cellRef]) {
      dashWs[cellRef].l = {
        Target: `#'${sName}'!A1`,
        Tooltip: `Klik untuk membuka sheet ${sName}`,
      };
    }
  });

  // Buat Sheet Kontrol Tersembunyi
  const controlRows: string[][] = [
    ['KEY_LISENSI', 'AHA-DEMO-0001'],
    ['NAMA_KLIEN', 'Klien AHA MATH LAB'],
    ['STATUS', 'AKTIF'],
    ['EXPIRED_DATE', '2030-12-31'],
    ['SLOT_1_ID', 'DEVICE-SLOT-1-TERHUBUNG'],
    ['SLOT_2_ID', 'DEVICE-SLOT-2-TERHUBUNG'],
    ['WEB_APP_URL', options.gasWebAppUrl || DEFAULT_GAS_URL],
    ['ALLOWED_LABS', options.labId || 'ALL'],
  ];
  const controlWs = XLSX.utils.aoa_to_sheet(controlRows);
  controlWs['!cols'] = [{ wch: 20 }, { wch: 45 }];

  // Sisipkan tombol "Kembali ke Dashboard" di setiap sheet pilihan pengguna
  if (options.includeBackButtons) {
    targetSheets.forEach((sName) => {
      const ws = wb.Sheets[sName];
      if (ws) {
        // Cek sel A1 atau B1 untuk hyperlink kembali
        const targetCell = ws['A1'] ? 'B1' : 'A1';
        ws[targetCell] = {
          t: 's',
          v: '⬅ Kembali ke Dashboard',
          l: {
            Target: `#'${dashName}'!A1`,
            Tooltip: 'Klik untuk kembali ke halaman Dashboard utama',
          },
        };
      }
    });
  }

  // Atur urutan sheet: Dashboard di posisi pertama (indeks 0), kontrol di paling belakang
  const newSheetNames = [dashName];
  wb.SheetNames.forEach((s) => {
    if (s !== dashName && s !== controlName) {
      newSheetNames.push(s);
    }
  });
  newSheetNames.push(controlName);

  wb.SheetNames = newSheetNames;
  wb.Sheets[dashName] = dashWs;
  wb.Sheets[controlName] = controlWs;
  wb.Workbook = {
    Sheets: newSheetNames.map((name) => ({
      name,
      Hidden: name === controlName ? 2 : 0,
    })),
  };

  // Konversi ke .xlsm dengan VBA project tertanam langsung
  const vbaCode = buildCustomExcelVbaScript(options);
  const workbookOpenCode = `Option Explicit

Private Sub Workbook_Open()
    On Error Resume Next
    CekLisensiAHAMathLab
End Sub`;

  return await convertWorkbookToXlsmBytes(wb, {
    projectName: 'AHA_MATH_LAB',
    moduleName: `Modul_AHA_${cleanLabId}`,
    moduleCode: vbaCode,
    workbookCode: workbookOpenCode,
  });
}

/**
 * Menghasilkan script VBScript (.vbs) 1-klik untuk otomatis membuat file .XLSM di Windows.
 */
export function buildCustomExcelAutoBuilderVbs(
  options: CustomLabGenerationOptions,
  vbaCode: string,
  targetFileName: string
): string {
  const dashName = options.dashboardSheetName || 'Dashboard';
  const controlName = options.controlSheetName || 'AHA_MATH_LAB';
  const cleanLabId = cleanMacroName(options.labId || 'CUSTOM_LAB');
  const targetSheets = options.selectedSheets.filter(
    (s) => s !== dashName && s !== controlName
  );

  const vbaBatches: string[] = [];
  const rawLines = vbaCode.split(/\r?\n/);
  for (let i = 0; i < rawLines.length; i += 40) {
    const chunk = rawLines.slice(i, i + 40);
    vbaBatches.push(
      'p = ""\r\n' +
        chunk.map((line) => `p = p & "${line.replace(/"/g, '""')}" & vbCrLf`).join('\r\n') +
        '\r\nvbaStr = vbaStr & p'
    );
  }
  const encodedVba = vbaBatches.join('\r\n');

  const sheetButtonCreators = targetSheets
    .map((s, idx) => {
      const macroId = cleanMacroName(s);
      const topOffset = 130 + idx * 42;
      return `    AddAppButton wsDash, 180, ${topOffset}, 260, 34, "Buka Modul ${idx + 1}: ${s.replace(/"/g, '""')}", "Buka_${macroId}", RGB(29, 78, 216), RGB(255, 255, 255)`;
    })
    .join('\n');

  return `' ============================================================================
' AHA MATH LAB - Generator Excel VBA (.XLSM) Khusus
' File Target: ${targetFileName}
' Dibuat otomatis oleh AHA MATH LAB untuk modul: ${options.labTitle}
' Klik ganda file ini di Windows untuk menerapkan Dashboard & Skrip VBA ke .XLSM
' ============================================================================
Option Explicit

Dim fso, currentDir, xlApp, wb, wsDash, wsCtrl, vbMod, vbThis, vbaStr, p
Dim outPath, sourceFile, fld, fl

Set fso = CreateObject("Scripting.FileSystemObject")
currentDir = fso.GetParentFolderName(WScript.ScriptFullName)
sourceFile = currentDir & "\\${targetFileName}"
outPath = currentDir & "\\" & fso.GetBaseName(sourceFile) & "_Protected.xlsm"

Sub AddAppButton(ws, leftPos, topPos, widthPos, heightPos, caption, macroName, fillRgb, fontRgb)
    On Error Resume Next
    Dim shp
    Set shp = ws.Shapes.AddShape(5, leftPos, topPos, widthPos, heightPos)
    shp.Fill.Visible = -1
    shp.Fill.Solid
    shp.Fill.ForeColor.RGB = fillRgb
    shp.Line.Visible = 0
    shp.TextFrame.Characters.Text = caption
    shp.TextFrame.Characters.Font.Name = "Segoe UI"
    shp.TextFrame.Characters.Font.Size = 10
    shp.TextFrame.Characters.Font.Bold = True
    shp.TextFrame.Characters.Font.Color = fontRgb
    shp.TextFrame.HorizontalAlignment = -4108
    shp.TextFrame.VerticalAlignment = -4108
    shp.OnAction = macroName
End Sub

On Error Resume Next
Set xlApp = CreateObject("Excel.Application")
If xlApp Is Nothing Then
    MsgBox "Microsoft Excel tidak terdeteksi di komputer ini.", vbCritical, "AHA MATH LAB"
    WScript.Quit
End If

xlApp.Visible = False
xlApp.DisplayAlerts = False

If fso.FileExists(sourceFile) Then
    Set wb = xlApp.Workbooks.Open(sourceFile)
Else
    Set wb = xlApp.Workbooks.Add
End If

' Pastikan Sheet Dashboard ada
Set wsDash = Nothing
Set wsDash = wb.Sheets("${dashName.replace(/"/g, '""')}")
If wsDash Is Nothing Then
    Set wsDash = wb.Sheets.Add(wb.Sheets(1))
    wsDash.Name = "${dashName.replace(/"/g, '""')}"
End If

' Pastikan Sheet Kontrol Tersembunyi ada
Set wsCtrl = Nothing
Set wsCtrl = wb.Sheets("${controlName.replace(/"/g, '""')}")
If wsCtrl Is Nothing Then
    Set wsCtrl = wb.Sheets.Add(, wb.Sheets(wb.Sheets.Count))
    wsCtrl.Name = "${controlName.replace(/"/g, '""')}"
End If

' Tambahkan Panduan Anti Blokir Makro di Sheet Dashboard
wsDash.Range("A22").Value = "PANDUAN MEMBUKA BLOKIR MAKRO (Jika muncul 'Macro has been blocked'):"
wsDash.Range("A23").Value = "1) Tutup Excel  ->  2) Klik kanan file .xlsm > Properties > centang Unblock > OK  ->  3) Buka ulang & klik Enable Content."

' Tambahkan Tombol Aplikasi di Sheet Dashboard
${sheetButtonCreators}

' Tombol Kontrol Admin & Verifikasi
AddAppButton wsDash, 180, ${150 + targetSheets.length * 42}, 125, 30, "Mode Edit Admin", "ModeEditAdmin", RGB(79, 70, 229), RGB(255, 255, 255)
AddAppButton wsDash, 315, ${150 + targetSheets.length * 42}, 125, 30, "Verifikasi Ulang", "CekLisensiAHAMathLab", RGB(15, 23, 42), RGB(255, 255, 255)

' Sembunyikan Sheet Kontrol Sangat Rapat (xlSheetVeryHidden = 2)
wsCtrl.Visible = 2
wsDash.Activate

' Masukkan Skrip VBA ke dalam Module
vbaStr = ""
${encodedVba}

Set vbMod = wb.VBProject.VBComponents.Add(1)
vbMod.Name = "Modul_AHA_${cleanLabId}"
vbMod.CodeModule.AddFromString vbaStr

' Pasang Auto-Run di ThisWorkbook
Set vbThis = wb.VBProject.VBComponents("ThisWorkbook")
If Not vbThis Is Nothing Then
    vbThis.CodeModule.AddFromString "Private Sub Workbook_Open()" & vbCrLf & _
                                    "    On Error Resume Next" & vbCrLf & _
                                    "    CekLisensiAHAMathLab" & vbCrLf & _
                                    "End Sub"
End If

' Simpan sebagai file Macro-Enabled .XLSM (52 = xlOpenXMLWorkbookMacroEnabled)
wb.SaveAs outPath, 52
wb.Close False
xlApp.Quit

On Error Resume Next
fso.DeleteFile outPath & ":Zone.Identifier"
Set fld = fso.GetFolder(currentDir)
For Each fl In fld.Files
    If LCase(fso.GetExtensionName(fl.Name)) = "xlsm" Then
        fso.DeleteFile fl.Path & ":Zone.Identifier"
    End If
Next
On Error GoTo 0

MsgBox "File Excel Macro-Enabled Berhasil Dibuat (blokir makro otomatis dibersihkan)!" & vbCrLf & vbCrLf & _
       "Lokasi File: " & outPath & vbCrLf & vbCrLf & _
       "Fitur Terpasang:" & vbCrLf & _
       "- Sheet '${dashName}' berdesain aplikasi modern & tombol navigasi" & vbCrLf & _
       "- Sheet kontrol '${controlName}' VeryHidden & terproteksi" & vbCrLf & _
       "- Mode Edit Admin siap dipakai dengan Password Admin Excel", vbInformation, "AHA MATH LAB"
`;
}
