// ============================================================================
// AHA GEO LAB — Modul VBA Excel, Workbook .xls, dan Generator .xlsm (.vbs)
// Mencakup 5 modul Transformasi Geometri:
//   1. TRANSFORMASI TITIK (1_Transformasi_Titik)
//   2. TRANSLASI FUNGSI (2_Translasi_Fungsi)
//   3. REFLEKSI FUNGSI (3_Refleksi_Fungsi) — 5 Sub-Modul: x=h, y=k, (0,0), x=y, x=-y
//   4. DILATASI FUNGSI (4_Dilatasi_Fungsi)
//   5. ROTASI FUNGSI (5_Rotasi_Fungsi) — 5 Sub-Modul: sudut theta, 90 deg, 180 deg, 270 deg, -90 deg
// ============================================================================

const FALLBACK_GAS_URL =
  'https://script.google.com/macros/s/AKfycbyGuu98I4hx1a7DGMiAd5F8tRYpBZqk7uS5iNppepHD8gIlEa3g8xyvXeCswNr65HMpCQ/exec';

export function buildGeoLabVbaScript(gasWebAppUrl: string): string {
  const safeUrl = gasWebAppUrl.trim() || FALLBACK_GAS_URL;

  return `' ============================================================================
' AHA GEO LAB — Modul Lisensi & Navigasi Transformasi Geometri VBA (Excel)
' @version 1.9.0
'
' Modul & Sub-Modul Terintegrasi:
'   1. 1_Transformasi_Titik  (Translasi, Refleksi, Dilatasi, Rotasi Titik)
'   2. 2_Translasi_Fungsi    (Pergeseran Kurva & Fungsi oleh T(a, b))
'   3. 3_Refleksi_Fungsi     (5 Sub-Modul: x=h, y=k, (0,0), x=y, x=-y)
'   4. 4_Dilatasi_Fungsi     (Perkalian Skala k berpusat O(0,0) & P(p,q))
'   5. 5_Rotasi_Fungsi       (5 Sub-Modul: sudut theta, 90, 180, 270, -90 deg)
'
' Keamanan:
'   - Sheet AHA_GEO_LAB disembunyikan (VeryHidden) & diproteksi penuh
'   - Validasi per-Lab (&lab=GEO_LAB) agar sesuai pengaturan hak akses lisensi
'   - Mode Edit Admin: login dengan Username & Password akun pengguna aplikasi
'     untuk membuka/mengedit semua sheet serta menu Dashboard, lalu kunci lagi
'
' Cara Pasang Manual:
'   1. Buka Excel > Tekan Alt + F11 (VBA Editor)
'   2. Klik Insert > Module (atau File > Import File .bas), tempel kode ini
'   3. Panggil CekLisensiAHAGeoLab() di Workbook_Open() pada ThisWorkbook
' ============================================================================
Option Explicit

Private Const WEB_APP_URL As String = "${safeUrl}"
Private Const APP_VERSION As String = "v1.9.0"
Private Const REG_APP As String = "AHAGeoLab"
Private Const REG_SECTION As String = "License"
Private Const REG_KEY As String = "LicenseKey"

Private Const SHEET_LICENSE As String = "AHA_GEO_LAB"
Private Const SHEET_DASHBOARD As String = "Dashboard"
Private Const SHEET_PROTECT_PASS As String = "AHAGEOLAB2026"

Private Const XL_VISIBLE As Long = -1
Private Const XL_VERY_HIDDEN As Long = 2

' Jalankan prosedur ini saat Workbook dibuka (Workbook_Open)
Public Sub CekLisensiAHAGeoLab()
    Dim savedKey As String
    Dim inputKey As String
    Dim devId As String
    Dim devName As String
    Dim responseJson As String
    Dim statusVal As String
    Dim msgVal As String
    Dim clientName As String
    Dim expDate As String

    ' Pastikan sheet AHA_GEO_LAB selalu tersembunyi (VeryHidden) & terproteksi
    ProtectAndHideLicenseSheet

    savedKey = Trim(GetSetting(REG_APP, REG_SECTION, REG_KEY, ""))

    If savedKey = "" Then
        inputKey = Trim(UCase(InputBox( _
            "Selamat datang di AHA GEO LAB (" & APP_VERSION & ")." & vbCrLf & vbCrLf & _
            "Masukkan Kode Lisensi Anda (Format: AHA-XXXX-XXXX)" & vbCrLf & _
            "atau ketik ADMIN untuk masuk Mode Edit Admin:", _
            "Aktivasi Lisensi AHA GEO LAB")))
        If inputKey = "ADMIN" Then
            BukaModeEditAdmin
            Exit Sub
        End If
        If inputKey = "" Then
            LockFeatureSheets
            UpdateSheetStatus "-", "DIBATALKAN OLEH PENGGUNA", "-", "-", "-", False
            MsgBox "Aktivasi dibatalkan. Aplikasi AHA GEO LAB akan ditutup.", vbExclamation, "AHA GEO LAB"
            ThisWorkbook.Close SaveChanges:=False
            Exit Sub
        End If
        savedKey = inputKey
    End If

    devId = GetHardwareID()
    devName = Environ("COMPUTERNAME")
    If devName = "" Then devName = "PC-AHA-GEO-LAB"

    responseJson = SendVerifyRequest(savedKey, devId, devName)
    If responseJson = "" Then
        LockFeatureSheets
        UpdateSheetStatus savedKey, "KONEKSI GAGAL KE SERVER", devId & " (" & devName & ")", "-", "-", False
        MsgBox "Tidak dapat terhubung ke server lisensi AHA GEO LAB." & vbCrLf & _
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
            MsgBox "Lisensi AHA GEO LAB aktif!" & vbCrLf & _
                   "Klien: " & IIf(clientName <> "", clientName, "-") & vbCrLf & _
                   "Status: " & msgVal & vbCrLf & _
                   "Perangkat: " & devName, vbInformation, "AHA GEO LAB"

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
            MsgBox "Lisensi Tidak Berlaku (" & statusVal & "):" & vbCrLf & msgVal, vbCritical, "AHA GEO LAB"
            ThisWorkbook.Close SaveChanges:=False

        Case Else
            LockFeatureSheets
            UpdateSheetStatus savedKey, "RESPON TIDAK DIKENALI", devId & " (" & devName & ")", "-", "-", False
            MsgBox "Respon server tidak dikenali:" & vbCrLf & responseJson, vbExclamation, "AHA GEO LAB"
            ThisWorkbook.Close SaveChanges:=False
    End Select
End Sub

' Mengunci & menyembunyikan sheet AHA_GEO_LAB secara permanen (VeryHidden + Read-Only)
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

' Membuka semua sheet fitur GEO LAB saat lisensi valid (AHA_GEO_LAB tetap tersembunyi)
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

' Menyembunyikan sheet fitur GEO LAB saat lisensi tidak valid (Dashboard tetap tampil sebagai pengunci)
Private Sub LockFeatureSheets()
    On Error Resume Next
    Dim ws As Worksheet
    Dim wsDash As Worksheet

    ThisWorkbook.Unprotect SHEET_PROTECT_PASS
    Set wsDash = ThisWorkbook.Sheets(SHEET_DASHBOARD)
    If Not wsDash Is Nothing Then
        wsDash.Visible = XL_VISIBLE
        wsDash.Activate
    End If

    For Each ws In ThisWorkbook.Worksheets
        If ws.Name <> SHEET_DASHBOARD And ws.Name <> SHEET_LICENSE And ws.Name <> "VBA_Script" Then
            ws.Visible = XL_VERY_HIDDEN
        End If
    Next ws
    ProtectAndHideLicenseSheet
End Sub

' Memperbarui data di sheet tersembunyi AHA_GEO_LAB & ringkasannya di Dashboard
Private Sub UpdateSheetStatus(ByVal licKey As String, ByVal statusText As String, ByVal deviceInfo As String, ByVal clientName As String, ByVal expDate As String, ByVal isValid As Boolean)
    On Error Resume Next
    Dim wsLic As Worksheet
    Dim wsDash As Worksheet
    Dim nowStr As String

    nowStr = Format(Now, "yyyy-mm-dd hh:nn:ss")
    ThisWorkbook.Unprotect SHEET_PROTECT_PASS

    Set wsLic = ThisWorkbook.Sheets(SHEET_LICENSE)
    If Not wsLic Is Nothing Then
        wsLic.Unprotect SHEET_PROTECT_PASS
        wsLic.Range("C5").Value = licKey
        wsLic.Range("C6").Value = statusText
        wsLic.Range("C7").Value = deviceInfo
        wsLic.Range("C8").Value = nowStr
        wsLic.Range("C9").Value = IIf(clientName <> "", clientName, "-")
        wsLic.Range("C10").Value = IIf(expDate <> "", expDate, "Selamanya")

        If isValid Then
            wsLic.Range("C6").Interior.Color = RGB(236, 253, 245)
            wsLic.Range("C6").Font.Color = RGB(6, 95, 70)
            wsLic.Range("C6").Font.Bold = True
        Else
            wsLic.Range("C6").Interior.Color = RGB(254, 242, 242)
            wsLic.Range("C6").Font.Color = RGB(153, 27, 27)
            wsLic.Range("C6").Font.Bold = True
        End If

        wsLic.Cells.Locked = True
        wsLic.Visible = XL_VERY_HIDDEN
        wsLic.Protect SHEET_PROTECT_PASS, True, True, True, True
    End If

    Set wsDash = ThisWorkbook.Sheets(SHEET_DASHBOARD)
    If Not wsDash Is Nothing Then
        wsDash.Unprotect SHEET_PROTECT_PASS
        wsDash.Range("C13").Value = IIf(clientName <> "", clientName, "-")
        wsDash.Range("C14").Value = IIf(isValid, "AKTIF", "TERKUNCI")
        wsDash.Range("C15").Value = IIf(expDate <> "", expDate, "Selamanya")
        wsDash.Range("C16").Value = IIf(deviceInfo <> "", Left(deviceInfo, 24), "-")
        wsDash.Range("I2").Value = IIf(isValid, "LISENSI AKTIF | " & licKey, "LISENSI BELUM AKTIF")

        If isValid Then
            wsDash.Range("C14").Interior.Color = RGB(236, 253, 245)
            wsDash.Range("C14").Font.Color = RGB(6, 95, 70)
            wsDash.Range("I2:L3").Interior.Color = RGB(6, 95, 70)
            wsDash.Range("I2").Font.Color = RGB(255, 255, 255)
        Else
            wsDash.Range("C14").Interior.Color = RGB(254, 242, 242)
            wsDash.Range("C14").Font.Color = RGB(153, 27, 27)
            wsDash.Range("I2:L3").Interior.Color = RGB(153, 27, 27)
            wsDash.Range("I2").Font.Color = RGB(255, 255, 255)
        End If
        wsDash.Protect SHEET_PROTECT_PASS, True, True, True, True
    End If

    ThisWorkbook.Protect SHEET_PROTECT_PASS, True, False
End Sub

' ===================== MODE EDIT ADMIN (BUKA & EDIT SHEET / MENU) =====================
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
            If MsgBox("Mode Edit Admin sudah aktif. Apakah Anda ingin membuka panel Kelola Menu & Sheet?", vbYesNo + vbQuestion, "Mode Edit Admin") = vbYes Then
                KelolaMenuDashboardAdmin
            End If
            Exit Sub
        End If
    End If

    userInput = Trim(InputBox( _
        "MODE EDIT ADMIN AHA GEO LAB (" & APP_VERSION & ")" & vbCrLf & vbCrLf & _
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
        MsgBox "Tidak dapat terhubung ke server akun pengguna AHA MATH LAB." & vbCrLf & _
               "Pastikan koneksi internet aktif untuk memverifikasi Username dan Password akun pengguna Anda.", _
               vbExclamation, "Koneksi Server Offline"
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
        wsDash.Range("I2").Value = "MODE ADMIN: " & UCase(adminLabel)
        wsDash.Range("I2:L3").Interior.Color = RGB(79, 70, 229)
        wsDash.Range("I2").Font.Color = RGB(255, 255, 255)
        wsDash.Activate
    End If

    MsgBox "Mode Edit Admin aktif (" & adminLabel & ")!" & vbCrLf & vbCrLf & _
           "1. Seluruh sheet (termasuk AHA_GEO_LAB & 5 sheet modul Geometri) telah dibuka." & vbCrLf & _
           "2. Anda bebas mengedit isi sel, rumus, label tombol menu, maupun menambah sheet." & vbCrLf & _
           "3. Klik 'Edit Menu / Tambah Sheet' atau 'Kunci Mode Pengguna' bila selesai.", _
           vbInformation, "Mode Admin Aktif"
End Sub

Public Sub KelolaMenuDashboardAdmin()
    Dim wsDash As Worksheet
    Dim choice As String

    Set wsDash = ThisWorkbook.Sheets(SHEET_DASHBOARD)
    If Not wsDash Is Nothing Then
        If wsDash.ProtectContents Then
            BukaModeEditAdmin
            If wsDash.ProtectContents Then Exit Sub
        End If
    End If

    choice = Trim(InputBox( _
        "KELOLA MENU & SHEET ADMIN (AHA GEO LAB)" & vbCrLf & vbCrLf & _
        "1 = Tambah Sheet Modul Baru + Tombol Menu di Dashboard" & vbCrLf & _
        "2 = Ubah Label / Nama Tombol Menu di Dashboard" & vbCrLf & _
        "3 = Ubah Nama Sheet yang Ada" & vbCrLf & _
        "4 = Tampilkan & Buka Proteksi Semua Sheet" & vbCrLf & _
        "5 = Kunci Kembali ke Mode Pengguna" & vbCrLf & vbCrLf & _
        "Masukkan angka pilihan (1 - 5):", _
        "Panel Kelola Menu & Sheet"))

    Select Case choice
        Case "1"
            TambahSheetDanMenuBaru
        Case "2"
            EditLabelMenuDashboard
        Case "3"
            UbahNamaSheetAdmin
        Case "4"
            ActivateAdminEditMode "Admin"
        Case "5"
            KunciKembaliModeUser
    End Select
End Sub

Private Sub TambahSheetDanMenuBaru()
    On Error GoTo ErrCreate
    Dim sheetName As String
    Dim menuLabel As String
    Dim newWs As Worksheet
    Dim wsDash As Worksheet
    Dim targetRow As Long
    Dim targetRange As Range
    Dim shp As Shape
    Dim backBtn As Shape

    sheetName = Trim(InputBox("Masukkan nama Sheet baru (maks. 31 karakter, contoh: 6_Komposisi):", "Tambah Sheet Baru"))
    If sheetName = "" Then Exit Sub
    sheetName = Left(Replace(Replace(Replace(Replace(Replace(Replace(Replace(sheetName, "/", "_"), "\\", "_"), "?", ""), "*", ""), "[", "("), "]", ")"), ":", "-"), 31)

    On Error Resume Next
    Set newWs = ThisWorkbook.Sheets(sheetName)
    On Error GoTo ErrCreate
    If Not newWs Is Nothing Then
        MsgBox "Sheet dengan nama '" & sheetName & "' sudah ada.", vbExclamation, "Duplikat Sheet"
        Exit Sub
    End If

    menuLabel = Trim(InputBox("Masukkan label tombol menu di Dashboard:", "Label Menu Dashboard", sheetName))
    If menuLabel = "" Then menuLabel = sheetName

    ThisWorkbook.Unprotect SHEET_PROTECT_PASS
    Set newWs = ThisWorkbook.Worksheets.Add(, ThisWorkbook.Sheets(ThisWorkbook.Sheets.Count))
    newWs.Name = sheetName
    newWs.Tab.Color = RGB(13, 148, 136)
    newWs.Columns("A").ColumnWidth = 3
    newWs.Columns("B").ColumnWidth = 24
    newWs.Columns("C").ColumnWidth = 22
    newWs.Columns("D").ColumnWidth = 22
    newWs.Columns("E").ColumnWidth = 22
    newWs.Columns("F").ColumnWidth = 22
    newWs.Columns("G").ColumnWidth = 22
    newWs.Rows(2).RowHeight = 28
    newWs.Range("B2:F2").Merge
    newWs.Range("B2").Value = UCase(menuLabel)
    newWs.Range("B2:F2").Interior.Color = RGB(15, 23, 42)
    newWs.Range("B2").Font.Name = "Segoe UI"
    newWs.Range("B2").Font.Size = 12
    newWs.Range("B2").Font.Bold = True
    newWs.Range("B2").Font.Color = RGB(255, 255, 255)

    Set backBtn = newWs.Shapes.AddShape(5, newWs.Range("G2").Left + 3, newWs.Range("G2").Top + 2, newWs.Range("G2").Width - 6, newWs.Range("G2").Height - 4)
    backBtn.Fill.Visible = -1
    backBtn.Fill.Solid
    backBtn.Fill.ForeColor.RGB = RGB(15, 118, 110)
    backBtn.Line.Visible = 0
    backBtn.TextFrame.Characters.Text = "<- Kembali ke Dashboard"
    backBtn.TextFrame.Characters.Font.Name = "Segoe UI"
    backBtn.TextFrame.Characters.Font.Size = 9.5
    backBtn.TextFrame.Characters.Font.Bold = True
    backBtn.TextFrame.Characters.Font.Color = RGB(255, 255, 255)
    backBtn.TextFrame.HorizontalAlignment = -4108
    backBtn.TextFrame.VerticalAlignment = -4108
    backBtn.OnAction = "KembaliKeDashboard"

    Set wsDash = ThisWorkbook.Sheets(SHEET_DASHBOARD)
    If Not wsDash Is Nothing Then
        targetRow = 24
        Do While Trim(CStr(wsDash.Cells(targetRow, 2).Value)) <> "" And targetRow < 60
            targetRow = targetRow + 1
        Loop
        wsDash.Rows(targetRow).RowHeight = 25
        wsDash.Cells(targetRow, 2).Value = "Menu: " & sheetName
        wsDash.Cells(targetRow, 2).Font.Color = RGB(241, 245, 249)
        Set targetRange = wsDash.Range(wsDash.Cells(targetRow, 2), wsDash.Cells(targetRow, 3))

        Set shp = wsDash.Shapes.AddShape(5, targetRange.Left + 3, targetRange.Top + 2, targetRange.Width - 6, targetRange.Height - 4)
        shp.Fill.Visible = -1
        shp.Fill.Solid
        shp.Fill.ForeColor.RGB = RGB(15, 118, 110)
        shp.Line.Visible = 0
        shp.TextFrame.Characters.Text = menuLabel
        shp.TextFrame.Characters.Font.Name = "Segoe UI"
        shp.TextFrame.Characters.Font.Size = 9.5
        shp.TextFrame.Characters.Font.Bold = True
        shp.TextFrame.Characters.Font.Color = RGB(255, 255, 255)
        shp.TextFrame.HorizontalAlignment = -4108
        shp.TextFrame.VerticalAlignment = -4108
        shp.OnAction = "'BukaSheetDinamis """ & Replace(sheetName, """", """""") & """'"
    End If

    newWs.Activate
    MsgBox "Sheet '" & sheetName & "' dan tombol menu '" & menuLabel & "' di Dashboard berhasil dibuat!", vbInformation, "Berhasil"
    Exit Sub
ErrCreate:
    MsgBox "Gagal membuat sheet baru: " & Err.Description, vbCritical, "AHA GEO LAB"
End Sub

Private Sub EditLabelMenuDashboard()
    On Error GoTo ErrEditMenu
    Dim wsDash As Worksheet
    Dim shp As Shape
    Dim btnNames() As String
    Dim btnCount As Long
    Dim listTxt As String
    Dim pickStr As String
    Dim pickIdx As Long
    Dim newText As String

    Set wsDash = ThisWorkbook.Sheets(SHEET_DASHBOARD)
    If wsDash Is Nothing Then Exit Sub

    btnCount = 0
    listTxt = ""
    For Each shp In wsDash.Shapes
        If shp.OnAction <> "" Then
            btnCount = btnCount + 1
            ReDim Preserve btnNames(1 To btnCount)
            btnNames(btnCount) = shp.Name
            listTxt = listTxt & btnCount & ". " & shp.TextFrame.Characters.Text & vbCrLf
        End If
    Next shp

    If btnCount = 0 Then
        MsgBox "Tidak ada tombol menu pada sheet Dashboard.", vbInformation, "Info"
        Exit Sub
    End If

    pickStr = Trim(InputBox("Pilih nomor tombol menu yang ingin diubah teksnya:" & vbCrLf & vbCrLf & listTxt, "Edit Label Tombol Menu"))
    If pickStr = "" Or Not IsNumeric(pickStr) Then Exit Sub
    pickIdx = CLng(pickStr)
    If pickIdx < 1 Or pickIdx > btnCount Then Exit Sub

    Set shp = wsDash.Shapes(btnNames(pickIdx))
    newText = Trim(InputBox("Masukkan teks label baru:", "Ubah Teks Menu", shp.TextFrame.Characters.Text))
    If newText = "" Then Exit Sub

    shp.TextFrame.Characters.Text = newText
    MsgBox "Label menu berhasil diubah menjadi '" & newText & "'.", vbInformation, "Menu Diperbarui"
    Exit Sub
ErrEditMenu:
    MsgBox "Gagal mengubah label menu: " & Err.Description, vbCritical, "AHA GEO LAB"
End Sub

Private Sub UbahNamaSheetAdmin()
    On Error GoTo ErrRename
    Dim i As Long
    Dim listTxt As String
    Dim pickStr As String
    Dim pickIdx As Long
    Dim oldName As String
    Dim newName As String

    listTxt = ""
    For i = 1 To ThisWorkbook.Worksheets.Count
        listTxt = listTxt & i & ". " & ThisWorkbook.Worksheets(i).Name & vbCrLf
    Next i

    pickStr = Trim(InputBox("Pilih nomor sheet yang ingin diubah namanya:" & vbCrLf & vbCrLf & listTxt, "Ubah Nama Sheet"))
    If pickStr = "" Or Not IsNumeric(pickStr) Then Exit Sub
    pickIdx = CLng(pickStr)
    If pickIdx < 1 Or pickIdx > ThisWorkbook.Worksheets.Count Then Exit Sub

    oldName = ThisWorkbook.Worksheets(pickIdx).Name
    If oldName = SHEET_DASHBOARD Or oldName = SHEET_LICENSE Then
        If MsgBox("Sheet '" & oldName & "' dipakai oleh macro sistem. Tetap ubah namanya?", vbYesNo + vbExclamation, "Konfirmasi") <> vbYes Then
            Exit Sub
        End If
    End If

    newName = Trim(InputBox("Masukkan nama baru untuk sheet '" & oldName & "':", "Nama Sheet Baru", oldName))
    If newName = "" Or newName = oldName Then Exit Sub

    ThisWorkbook.Unprotect SHEET_PROTECT_PASS
    ThisWorkbook.Worksheets(pickIdx).Name = Left(newName, 31)
    MsgBox "Nama sheet diubah menjadi '" & ThisWorkbook.Worksheets(pickIdx).Name & "'.", vbInformation, "Berhasil"
    Exit Sub
ErrRename:
    MsgBox "Gagal mengubah nama sheet: " & Err.Description, vbCritical, "AHA GEO LAB"
End Sub

Public Sub KunciKembaliModeUser()
    On Error Resume Next
    Dim wsDash As Worksheet
    Dim savedKey As String

    ThisWorkbook.Unprotect SHEET_PROTECT_PASS
    ProtectAndHideLicenseSheet

    Set wsDash = ThisWorkbook.Sheets(SHEET_DASHBOARD)
    If Not wsDash Is Nothing Then
        savedKey = Trim(GetSetting(REG_APP, REG_SECTION, REG_KEY, ""))
        If savedKey <> "" Then
            wsDash.Range("I2").Value = "LISENSI AKTIF | " & savedKey
            wsDash.Range("I2:L3").Interior.Color = RGB(6, 95, 70)
        Else
            wsDash.Range("I2").Value = "LISENSI BELUM AKTIF"
            wsDash.Range("I2:L3").Interior.Color = RGB(30, 41, 59)
        End If
        wsDash.Range("I2").Font.Color = RGB(255, 255, 255)
        wsDash.Protect SHEET_PROTECT_PASS, True, True, True, True
        wsDash.Activate
    End If

    ThisWorkbook.Protect SHEET_PROTECT_PASS, True, False
    MsgBox "Mode Pengguna diaktifkan kembali. Sheet AHA_GEO_LAB disembunyikan (VeryHidden) dan tata letak Dashboard dikunci.", _
           vbInformation, "Mode Pengguna Aktif"
End Sub

Public Sub BukaSheetDinamis(ByVal targetSheet As String)
    BukaSheetModul targetSheet
End Sub

' ===================== NAVIGASI 5 MODUL GEO LAB =====================
Public Sub KembaliKeDashboard()
    On Error Resume Next
    ThisWorkbook.Sheets(SHEET_DASHBOARD).Activate
    ThisWorkbook.Sheets(SHEET_DASHBOARD).Range("E5").Select
End Sub

Public Sub BukaGeoTransformasiTitik()
    BukaSheetModul "1_Transformasi_Titik"
End Sub

Public Sub BukaGeoTranslasiFungsi()
    BukaSheetModul "2_Translasi_Fungsi"
End Sub

Public Sub BukaGeoRefleksiFungsi()
    BukaSheetModul "3_Refleksi_Fungsi"
End Sub

Public Sub BukaGeoDilatasiFungsi()
    BukaSheetModul "4_Dilatasi_Fungsi"
End Sub

Public Sub BukaGeoRotasiFungsi()
    BukaSheetModul "5_Rotasi_Fungsi"
End Sub

Private Sub BukaSheetModul(ByVal sheetName As String)
    On Error GoTo ErrOpen
    Dim ws As Worksheet
    Set ws = ThisWorkbook.Sheets(sheetName)
    If ws.Visible <> XL_VISIBLE Then
        MsgBox "Modul ini terkunci. Aktifkan lisensi AHA GEO LAB atau masuk Mode Edit Admin terlebih dahulu.", vbExclamation, "Akses Terkunci"
        Exit Sub
    End If
    ws.Activate
    ws.Range("B5").Select
    Exit Sub
ErrOpen:
    MsgBox "Sheet modul '" & sheetName & "' tidak ditemukan.", vbExclamation, "AHA GEO LAB"
End Sub

' Mengambil Hardware ID unik perangkat Windows (UUID Motherboard / Fallback Nama PC)
Public Function GetHardwareID() As String
    On Error GoTo FallbackHW
    Dim objWMI As Object
    Dim colItems As Object
    Dim objItem As Object
    Dim uuid As String

    Set objWMI = GetObject("winmgmts:{impersonationLevel=impersonate}!\\\\.\\root\\cimv2")
    Set colItems = objWMI.ExecQuery("Select UUID from Win32_ComputerSystemProduct")

    For Each objItem In colItems
        uuid = Trim(CStr(objItem.UUID))
        If uuid <> "" And uuid <> "FFFFFFFF-FFFF-FFFF-FFFF-FFFFFFFFFFFF" Then
            GetHardwareID = "WIN-" & Left(Replace(uuid, "-", ""), 12)
            Exit Function
        End If
    Next objItem

FallbackHW:
    GetHardwareID = "PC-" & UCase(Environ("COMPUTERNAME")) & "-" & UCase(Environ("USERNAME"))
End Function

' Helper HTTP GET dengan fallback ServerXMLHTTP -> XMLHTTP
Private Function HttpGetText(ByVal reqUrl As String) As String
    Dim http As Object

    On Error Resume Next
    Set http = CreateObject("MSXML2.ServerXMLHTTP.6.0")
    If Not http Is Nothing Then
        http.setTimeouts 5000, 5000, 10000, 10000
        http.Open "GET", reqUrl, False
        http.setRequestHeader "Accept", "application/json"
        http.send
        If Err.Number = 0 And http.Status = 200 Then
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
        If Err.Number = 0 And http.Status = 200 Then
            HttpGetText = http.responseText
            Exit Function
        End If
    End If
    On Error GoTo 0

    HttpGetText = ""
End Function

Private Function SendVerifyRequest(ByVal licKey As String, ByVal devId As String, ByVal devName As String) As String
    Dim reqUrl As String
    reqUrl = WEB_APP_URL & _
             "?action=verify" & _
             "&key=" & UrlEncode(licKey) & _
             "&dev_id=" & UrlEncode(devId) & _
             "&dev_name=" & UrlEncode(devName) & _
             "&lab=GEO_LAB"
    SendVerifyRequest = HttpGetText(reqUrl)
End Function

Private Function SendAdminLoginRequest(ByVal adminUser As String, ByVal adminPass As String) As String
    Dim reqUrl As String
    reqUrl = WEB_APP_URL & _
             "?action=login" & _
             "&username=" & UrlEncode(adminUser) & _
             "&password=" & UrlEncode(adminPass)
    SendAdminLoginRequest = HttpGetText(reqUrl)
End Function

Private Function IsJsonSuccessTrue(ByVal jsonText As String) As Boolean
    Dim compact As String
    compact = Replace(Replace(Replace(jsonText, " ", ""), vbCr, ""), vbLf, "")
    IsJsonSuccessTrue = (InStr(1, compact, """success"":true", vbTextCompare) > 0)
End Function

Private Function ExtractJsonValue(ByVal jsonText As String, ByVal fieldName As String) As String
    Dim pattern As String
    Dim posStart As Long
    Dim posQuote1 As Long
    Dim posQuote2 As Long

    pattern = """" & fieldName & """"
    posStart = InStr(1, jsonText, pattern, vbTextCompare)
    If posStart = 0 Then Exit Function

    posStart = InStr(posStart + Len(pattern), jsonText, ":")
    If posStart = 0 Then Exit Function

    posQuote1 = InStr(posStart, jsonText, """")
    If posQuote1 = 0 Then Exit Function

    posQuote2 = InStr(posQuote1 + 1, jsonText, """")
    If posQuote2 = 0 Then Exit Function

    ExtractJsonValue = Mid(jsonText, posQuote1 + 1, posQuote2 - posQuote1 - 1)
End Function

Private Function UrlEncode(ByVal txt As String) As String
    Dim i As Long
    Dim ch As String
    Dim code As Long
    Dim outStr As String

    For i = 1 To Len(txt)
        ch = Mid(txt, i, 1)
        code = AscW(ch)
        If (code >= 48 And code <= 57) Or (code >= 65 And code <= 90) Or (code >= 97 And code <= 122) Or ch = "-" Or ch = "_" Or ch = "." Then
            outStr = outStr & ch
        ElseIf ch = " " Then
            outStr = outStr & "%20"
        Else
            outStr = outStr & "%" & Right("0" & Hex(code And &HFF), 2)
        End If
    Next i
    UrlEncode = outStr
End Function

Public Sub ResetLisensiLokalVBA()
    DeleteSettingSafe
    UpdateSheetStatus "(Direset)", "CACHE LOKAL DIHAPUS", "-", "-", "-", False
    MsgBox "Cache kode lisensi lokal AHA GEO LAB berhasil dihapus.", vbInformation, "Reset Selesai"
End Sub

Private Sub DeleteSettingSafe()
    On Error Resume Next
    DeleteSetting REG_APP, REG_SECTION, REG_KEY
End Sub
`;
}

/**
 * Menghasilkan file Excel (.xls) untuk AHA GEO LAB (v1.7.0):
 * - Sheet utama: Dashboard aplikasi modern berisi 5 modul Transformasi Geometri
 * - 5 Sheet rumus interaktif:
 *     1_Transformasi_Titik
 *     2_Translasi_Fungsi
 *     3_Refleksi_Fungsi (5 Sub-Modul: x=h, y=k, (0,0), x=y, x=-y)
 *     4_Dilatasi_Fungsi
 *     5_Rotasi_Fungsi (5 Sub-Modul: sudut θ, 90°, 180°, 270°, -90°)
 * - Sheet AHA_GEO_LAB: VeryHidden & Protected
 * - Sheet VBA_Script: kode VBA siap tempel
 */
export function downloadGeoLabExcelStarterWithVba(gasWebAppUrl: string): void {
  const safeUrl = gasWebAppUrl.trim() || FALLBACK_GAS_URL;
  const vbaLines = buildGeoLabVbaScript(safeUrl).split(/\r?\n/);

  const esc = (s: string) =>
    s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

  const dashboardRows = `
   <Row ss:Height="10"><Cell ss:MergeAcross="11" ss:StyleID="AppBg"><Data ss:Type="String"></Data></Cell></Row>
   <Row ss:Height="28">
    <Cell ss:StyleID="AppBg"><Data ss:Type="String"></Data></Cell>
    <Cell ss:MergeAcross="6" ss:StyleID="TopBarTitle"><Data ss:Type="String">AHA GEO LAB — Transformasi Geometri Interaktif (v1.7.0)</Data></Cell>
    <Cell ss:MergeAcross="3" ss:StyleID="TopBarBadgePending" ss:Formula="=IF(AHA_GEO_LAB!C6=&quot;BELUM DIVERIFIKASI&quot;,&quot;STATUS: BELUM AKTIF&quot;,&quot;STATUS: &quot;&amp;AHA_GEO_LAB!C6)"><Data ss:Type="String">STATUS: BELUM AKTIF</Data></Cell>
   </Row>
   <Row ss:Height="20">
    <Cell ss:StyleID="AppBg"><Data ss:Type="String"></Data></Cell>
    <Cell ss:MergeAcross="6" ss:StyleID="TopBarSub"><Data ss:Type="String">Workspace Terpadu 5 Modul Geometri Transformasi · Proteksi Lisensi Google Sheets &amp; Hardware ID</Data></Cell>
    <Cell ss:MergeAcross="3" ss:StyleID="TopBarBadgeSub"><Data ss:Type="String">Sheet AHA_GEO_LAB Tersembunyi &amp; Terproteksi</Data></Cell>
   </Row>
   <Row ss:Height="12"><Cell ss:MergeAcross="11" ss:StyleID="AppBg"><Data ss:Type="String"></Data></Cell></Row>

   <Row ss:Height="24">
    <Cell ss:StyleID="AppBg"><Data ss:Type="String"></Data></Cell>
    <Cell ss:MergeAcross="1" ss:StyleID="SideHeader"><Data ss:Type="String">MENU NAVIGASI</Data></Cell>
    <Cell ss:StyleID="AppBg"><Data ss:Type="String"></Data></Cell>
    <Cell ss:MergeAcross="7" ss:StyleID="WelcomeTitle"><Data ss:Type="String">Selamat Datang di Workspace Aplikasi AHA GEO LAB</Data></Cell>
   </Row>
   <Row ss:Height="22">
    <Cell ss:StyleID="AppBg"><Data ss:Type="String"></Data></Cell>
    <Cell ss:MergeAcross="1" ss:StyleID="SideNav" ss:HRef="#'1_Transformasi_Titik'!A1"><Data ss:Type="String">1. Transformasi Titik</Data></Cell>
    <Cell ss:StyleID="AppBg"><Data ss:Type="String"></Data></Cell>
    <Cell ss:MergeAcross="7" ss:StyleID="WelcomeSub"><Data ss:Type="String">Pilih salah satu dari 5 modul Transformasi Geometri (Titik, Translasi Fungsi, Refleksi 5 Sub-Modul, Dilatasi, &amp; Rotasi 5 Sub-Modul).</Data></Cell>
   </Row>
   <Row ss:Height="22">
    <Cell ss:StyleID="AppBg"><Data ss:Type="String"></Data></Cell>
    <Cell ss:MergeAcross="1" ss:StyleID="SideNav" ss:HRef="#'2_Translasi_Fungsi'!A1"><Data ss:Type="String">2. Translasi Fungsi</Data></Cell>
    <Cell ss:StyleID="AppBg"><Data ss:Type="String"></Data></Cell>
    <Cell ss:MergeAcross="7" ss:StyleID="AppBg"><Data ss:Type="String"></Data></Cell>
   </Row>
   <Row ss:Height="22">
    <Cell ss:StyleID="AppBg"><Data ss:Type="String"></Data></Cell>
    <Cell ss:MergeAcross="1" ss:StyleID="SideNav" ss:HRef="#'3_Refleksi_Fungsi'!A1"><Data ss:Type="String">3. Refleksi Fungsi (5 Sub)</Data></Cell>
    <Cell ss:StyleID="AppBg"><Data ss:Type="String"></Data></Cell>
    <Cell ss:MergeAcross="1" ss:StyleID="KpiLabel"><Data ss:Type="String">MODUL GEO LAB</Data></Cell>
    <Cell ss:StyleID="AppBg"><Data ss:Type="String"></Data></Cell>
    <Cell ss:MergeAcross="1" ss:StyleID="KpiLabel"><Data ss:Type="String">SUB-MODUL KHUSUS</Data></Cell>
    <Cell ss:StyleID="AppBg"><Data ss:Type="String"></Data></Cell>
    <Cell ss:MergeAcross="1" ss:StyleID="KpiLabel"><Data ss:Type="String">KEAMANAN SHEET</Data></Cell>
   </Row>
   <Row ss:Height="26">
    <Cell ss:StyleID="AppBg"><Data ss:Type="String"></Data></Cell>
    <Cell ss:MergeAcross="1" ss:StyleID="SideNav" ss:HRef="#'4_Dilatasi_Fungsi'!A1"><Data ss:Type="String">4. Dilatasi Fungsi</Data></Cell>
    <Cell ss:StyleID="AppBg"><Data ss:Type="String"></Data></Cell>
    <Cell ss:MergeAcross="1" ss:StyleID="KpiValueBlue"><Data ss:Type="String">5 Modul Geometri</Data></Cell>
    <Cell ss:StyleID="AppBg"><Data ss:Type="String"></Data></Cell>
    <Cell ss:MergeAcross="1" ss:StyleID="KpiValueDark"><Data ss:Type="String">5 Refleksi · 5 Rotasi</Data></Cell>
    <Cell ss:StyleID="AppBg"><Data ss:Type="String"></Data></Cell>
    <Cell ss:MergeAcross="1" ss:StyleID="KpiValueGreen"><Data ss:Type="String">VeryHidden + Lock</Data></Cell>
   </Row>
   <Row ss:Height="22">
    <Cell ss:StyleID="AppBg"><Data ss:Type="String"></Data></Cell>
    <Cell ss:MergeAcross="1" ss:StyleID="SideNav" ss:HRef="#'5_Rotasi_Fungsi'!A1"><Data ss:Type="String">5. Rotasi Fungsi (5 Sub)</Data></Cell>
    <Cell ss:StyleID="AppBg"><Data ss:Type="String"></Data></Cell>
    <Cell ss:MergeAcross="7" ss:StyleID="AppBg"><Data ss:Type="String"></Data></Cell>
   </Row>
   <Row ss:Height="10"><Cell ss:MergeAcross="11" ss:StyleID="AppBg"><Data ss:Type="String"></Data></Cell></Row>

   <Row ss:Height="24">
    <Cell ss:StyleID="AppBg"><Data ss:Type="String"></Data></Cell>
    <Cell ss:MergeAcross="1" ss:StyleID="SideHeader"><Data ss:Type="String">INFO LISENSI AKTIF</Data></Cell>
    <Cell ss:StyleID="AppBg"><Data ss:Type="String"></Data></Cell>
    <Cell ss:MergeAcross="7" ss:StyleID="SectionBar"><Data ss:Type="String">5 MODUL UTAMA AHA GEO LAB — PELUNCUR WORKSPACE</Data></Cell>
   </Row>

   <Row ss:Height="22">
    <Cell ss:StyleID="AppBg"><Data ss:Type="String"></Data></Cell>
    <Cell ss:StyleID="SideInfoKey"><Data ss:Type="String">Klien</Data></Cell>
    <Cell ss:StyleID="SideInfoVal" ss:Formula="=AHA_GEO_LAB!C9"><Data ss:Type="String">-</Data></Cell>
    <Cell ss:StyleID="AppBg"><Data ss:Type="String"></Data></Cell>
    <Cell ss:MergeAcross="1" ss:StyleID="CardTitle"><Data ss:Type="String">1. TRANSFORMASI TITIK</Data></Cell>
    <Cell ss:StyleID="AppBg"><Data ss:Type="String"></Data></Cell>
    <Cell ss:MergeAcross="1" ss:StyleID="CardTitle"><Data ss:Type="String">2. TRANSLASI FUNGSI</Data></Cell>
    <Cell ss:StyleID="AppBg"><Data ss:Type="String"></Data></Cell>
    <Cell ss:MergeAcross="1" ss:StyleID="CardTitle"><Data ss:Type="String">3. REFLEKSI FUNGSI</Data></Cell>
   </Row>
   <Row ss:Height="24">
    <Cell ss:StyleID="AppBg"><Data ss:Type="String"></Data></Cell>
    <Cell ss:StyleID="SideInfoKey"><Data ss:Type="String">Status</Data></Cell>
    <Cell ss:StyleID="SideInfoStatus" ss:Formula="=AHA_GEO_LAB!C6"><Data ss:Type="String">BELUM DIVERIFIKASI</Data></Cell>
    <Cell ss:StyleID="AppBg"><Data ss:Type="String"></Data></Cell>
    <Cell ss:MergeAcross="1" ss:StyleID="CardDesc"><Data ss:Type="String">Bayangan titik P(x,y) untuk Translasi, Refleksi, Dilatasi &amp; Rotasi</Data></Cell>
    <Cell ss:StyleID="AppBg"><Data ss:Type="String"></Data></Cell>
    <Cell ss:MergeAcross="1" ss:StyleID="CardDesc"><Data ss:Type="String">Pergeseran kurva y = ax² + bx + c oleh vektor T(p, q)</Data></Cell>
    <Cell ss:StyleID="AppBg"><Data ss:Type="String"></Data></Cell>
    <Cell ss:MergeAcross="1" ss:StyleID="CardDesc"><Data ss:Type="String">5 Sub-Modul: x=h, y=k, (0,0), x=y, dan x=-y</Data></Cell>
   </Row>
   <Row ss:Height="24">
    <Cell ss:StyleID="AppBg"><Data ss:Type="String"></Data></Cell>
    <Cell ss:StyleID="SideInfoKey"><Data ss:Type="String">Berlaku</Data></Cell>
    <Cell ss:StyleID="SideInfoVal" ss:Formula="=AHA_GEO_LAB!C10"><Data ss:Type="String">-</Data></Cell>
    <Cell ss:StyleID="AppBg"><Data ss:Type="String"></Data></Cell>
    <Cell ss:MergeAcross="1" ss:StyleID="CardBtn" ss:HRef="#'1_Transformasi_Titik'!A1"><Data ss:Type="String">Buka Transformasi Titik →</Data></Cell>
    <Cell ss:StyleID="AppBg"><Data ss:Type="String"></Data></Cell>
    <Cell ss:MergeAcross="1" ss:StyleID="CardBtn" ss:HRef="#'2_Translasi_Fungsi'!A1"><Data ss:Type="String">Buka Translasi Fungsi →</Data></Cell>
    <Cell ss:StyleID="AppBg"><Data ss:Type="String"></Data></Cell>
    <Cell ss:MergeAcross="1" ss:StyleID="CardBtn" ss:HRef="#'3_Refleksi_Fungsi'!A1"><Data ss:Type="String">Buka Refleksi (5 Sub) →</Data></Cell>
   </Row>

   <Row ss:Height="22">
    <Cell ss:StyleID="AppBg"><Data ss:Type="String"></Data></Cell>
    <Cell ss:StyleID="SideInfoKey"><Data ss:Type="String">Perangkat</Data></Cell>
    <Cell ss:StyleID="SideInfoVal" ss:Formula="=AHA_GEO_LAB!C7"><Data ss:Type="String">-</Data></Cell>
    <Cell ss:StyleID="AppBg"><Data ss:Type="String"></Data></Cell>
    <Cell ss:MergeAcross="7" ss:StyleID="AppBg"><Data ss:Type="String"></Data></Cell>
   </Row>

   <Row ss:Height="22">
    <Cell ss:StyleID="AppBg"><Data ss:Type="String"></Data></Cell>
    <Cell ss:MergeAcross="1" ss:StyleID="SideNote"><Data ss:Type="String">Tab AHA_GEO_LAB disembunyikan &amp; dikunci.</Data></Cell>
    <Cell ss:StyleID="AppBg"><Data ss:Type="String"></Data></Cell>
    <Cell ss:MergeAcross="1" ss:StyleID="CardTitle"><Data ss:Type="String">4. DILATASI FUNGSI</Data></Cell>
    <Cell ss:StyleID="AppBg"><Data ss:Type="String"></Data></Cell>
    <Cell ss:MergeAcross="1" ss:StyleID="CardTitle"><Data ss:Type="String">5. ROTASI FUNGSI</Data></Cell>
    <Cell ss:StyleID="AppBg"><Data ss:Type="String"></Data></Cell>
    <Cell ss:MergeAcross="1" ss:StyleID="CardTitleDark"><Data ss:Type="String">Proteksi Lisensi VBA</Data></Cell>
   </Row>
   <Row ss:Height="24">
    <Cell ss:StyleID="AppBg"><Data ss:Type="String"></Data></Cell>
    <Cell ss:MergeAcross="1" ss:StyleID="SideNote"><Data ss:Type="String">Gunakan Generator .XLSM untuk tombol macro 1-klik.</Data></Cell>
    <Cell ss:StyleID="AppBg"><Data ss:Type="String"></Data></Cell>
    <Cell ss:MergeAcross="1" ss:StyleID="CardDesc"><Data ss:Type="String">Perbesaran skala k pada pusat O(0,0) &amp; P(p,q)</Data></Cell>
    <Cell ss:StyleID="AppBg"><Data ss:Type="String"></Data></Cell>
    <Cell ss:MergeAcross="1" ss:StyleID="CardDesc"><Data ss:Type="String">5 Sub-Modul: Sudut θ, 90°, 180°, 270°, dan -90°</Data></Cell>
    <Cell ss:StyleID="AppBg"><Data ss:Type="String"></Data></Cell>
    <Cell ss:MergeAcross="1" ss:StyleID="CardDesc"><Data ss:Type="String">Sheet AHA_GEO_LAB tersembunyi &amp; Read-Only</Data></Cell>
   </Row>
   <Row ss:Height="24">
    <Cell ss:StyleID="AppBg"><Data ss:Type="String"></Data></Cell>
    <Cell ss:MergeAcross="1" ss:StyleID="AppBg"><Data ss:Type="String"></Data></Cell>
    <Cell ss:StyleID="AppBg"><Data ss:Type="String"></Data></Cell>
    <Cell ss:MergeAcross="1" ss:StyleID="CardBtn" ss:HRef="#'4_Dilatasi_Fungsi'!A1"><Data ss:Type="String">Buka Dilatasi Fungsi →</Data></Cell>
    <Cell ss:StyleID="AppBg"><Data ss:Type="String"></Data></Cell>
    <Cell ss:MergeAcross="1" ss:StyleID="CardBtn" ss:HRef="#'5_Rotasi_Fungsi'!A1"><Data ss:Type="String">Buka Rotasi (5 Sub) →</Data></Cell>
    <Cell ss:StyleID="AppBg"><Data ss:Type="String"></Data></Cell>
    <Cell ss:MergeAcross="1" ss:StyleID="CardBtnDark" ss:HRef="#'VBA_Script'!A1"><Data ss:Type="String">Lihat Script VBA →</Data></Cell>
   </Row>
   <Row ss:Height="10"><Cell ss:MergeAcross="11" ss:StyleID="AppBg"><Data ss:Type="String"></Data></Cell></Row>
   <Row ss:Height="24">
    <Cell ss:StyleID="AppBg"><Data ss:Type="String"></Data></Cell>
    <Cell ss:MergeAcross="1" ss:StyleID="SideHeader"><Data ss:Type="String">KONTROL ADMIN (.XLSM)</Data></Cell>
    <Cell ss:StyleID="AppBg"><Data ss:Type="String"></Data></Cell>
    <Cell ss:MergeAcross="7" ss:StyleID="WelcomeSub"><Data ss:Type="String">Di file .XLSM (via Generator VBA), Admin dapat login memakai Username &amp; Password akun pengguna aplikasi untuk membuka &amp; mengedit seluruh sheet dan menu.</Data></Cell>
   </Row>`;

  // 1. TRANSFORMASI TITIK
  const module1Rows = `
   <Row ss:Height="10"><Cell ss:MergeAcross="6" ss:StyleID="AppBg"><Data ss:Type="String"></Data></Cell></Row>
   <Row ss:Height="28">
    <Cell ss:StyleID="AppBg"><Data ss:Type="String"></Data></Cell>
    <Cell ss:MergeAcross="4" ss:StyleID="TopBarTitle"><Data ss:Type="String">MODUL 1 — TRANSFORMASI TITIK P(x, y)</Data></Cell>
    <Cell ss:StyleID="BackBtn" ss:HRef="#Dashboard!A1"><Data ss:Type="String">← Dashboard</Data></Cell>
   </Row>
   <Row ss:Height="10"><Cell ss:MergeAcross="6" ss:StyleID="AppBg"><Data ss:Type="String"></Data></Cell></Row>
   <Row ss:Height="24">
    <Cell ss:StyleID="AppBg"><Data ss:Type="String"></Data></Cell>
    <Cell ss:StyleID="TableHeader"><Data ss:Type="String">Parameter Input</Data></Cell>
    <Cell ss:StyleID="TableHeader"><Data ss:Type="String">Nilai</Data></Cell>
    <Cell ss:StyleID="TableHeader"><Data ss:Type="String">Keterangan</Data></Cell>
    <Cell ss:StyleID="TableHeader"><Data ss:Type="String">Parameter Tambahan</Data></Cell>
    <Cell ss:StyleID="TableHeader"><Data ss:Type="String">Nilai</Data></Cell>
    <Cell ss:StyleID="TableHeader"><Data ss:Type="String">Keterangan</Data></Cell>
   </Row>
   <Row ss:Height="22">
    <Cell ss:StyleID="AppBg"><Data ss:Type="String"></Data></Cell>
    <Cell ss:StyleID="LabelCell"><Data ss:Type="String">Absis Titik Awal (x)</Data></Cell>
    <Cell ss:StyleID="MonoValue"><Data ss:Type="Number">3</Data></Cell>
    <Cell ss:StyleID="DescCell"><Data ss:Type="String">Koordinat x titik P(x, y)</Data></Cell>
    <Cell ss:StyleID="LabelCell"><Data ss:Type="String">Garis Cermin x = h</Data></Cell>
    <Cell ss:StyleID="MonoValue"><Data ss:Type="Number">2</Data></Cell>
    <Cell ss:StyleID="DescCell"><Data ss:Type="String">Nilai h untuk refleksi x = h</Data></Cell>
   </Row>
   <Row ss:Height="22">
    <Cell ss:StyleID="AppBg"><Data ss:Type="String"></Data></Cell>
    <Cell ss:StyleID="LabelCellAlt"><Data ss:Type="String">Ordinat Titik Awal (y)</Data></Cell>
    <Cell ss:StyleID="MonoValueAlt"><Data ss:Type="Number">5</Data></Cell>
    <Cell ss:StyleID="DescCellAlt"><Data ss:Type="String">Koordinat y titik P(x, y)</Data></Cell>
    <Cell ss:StyleID="LabelCellAlt"><Data ss:Type="String">Garis Cermin y = k</Data></Cell>
    <Cell ss:StyleID="MonoValueAlt"><Data ss:Type="Number">-1</Data></Cell>
    <Cell ss:StyleID="DescCellAlt"><Data ss:Type="String">Nilai k untuk refleksi y = k</Data></Cell>
   </Row>
   <Row ss:Height="22">
    <Cell ss:StyleID="AppBg"><Data ss:Type="String"></Data></Cell>
    <Cell ss:StyleID="LabelCell"><Data ss:Type="String">Geser Horizontal T(a)</Data></Cell>
    <Cell ss:StyleID="MonoValue"><Data ss:Type="Number">4</Data></Cell>
    <Cell ss:StyleID="DescCell"><Data ss:Type="String">Komponen translasi a</Data></Cell>
    <Cell ss:StyleID="LabelCell"><Data ss:Type="String">Skala Dilatasi (k)</Data></Cell>
    <Cell ss:StyleID="MonoValue"><Data ss:Type="Number">2</Data></Cell>
    <Cell ss:StyleID="DescCell"><Data ss:Type="String">Faktor skala dilatasi</Data></Cell>
   </Row>
   <Row ss:Height="22">
    <Cell ss:StyleID="AppBg"><Data ss:Type="String"></Data></Cell>
    <Cell ss:StyleID="LabelCellAlt"><Data ss:Type="String">Geser Vertikal T(b)</Data></Cell>
    <Cell ss:StyleID="MonoValueAlt"><Data ss:Type="Number">-2</Data></Cell>
    <Cell ss:StyleID="DescCellAlt"><Data ss:Type="String">Komponen translasi b</Data></Cell>
    <Cell ss:StyleID="LabelCellAlt"><Data ss:Type="String">Sudut Rotasi θ (deg)</Data></Cell>
    <Cell ss:StyleID="MonoValueAlt"><Data ss:Type="Number">60</Data></Cell>
    <Cell ss:StyleID="DescCellAlt"><Data ss:Type="String">Sudut putar berlawanan arah jarum jam</Data></Cell>
   </Row>
   <Row ss:Height="10"><Cell ss:MergeAcross="6" ss:StyleID="AppBg"><Data ss:Type="String"></Data></Cell></Row>
   <Row ss:Height="24">
    <Cell ss:StyleID="AppBg"><Data ss:Type="String"></Data></Cell>
    <Cell ss:StyleID="TableHeader"><Data ss:Type="String">Jenis Transformasi Titik</Data></Cell>
    <Cell ss:StyleID="TableHeader"><Data ss:Type="String">x' (Bayangan)</Data></Cell>
    <Cell ss:StyleID="TableHeader"><Data ss:Type="String">y' (Bayangan)</Data></Cell>
    <Cell ss:StyleID="TableHeader"><Data ss:Type="String">Koordinat P'(x', y')</Data></Cell>
    <Cell ss:MergeAcross="1" ss:StyleID="TableHeader"><Data ss:Type="String">Rumus Matematis</Data></Cell>
   </Row>
   <Row ss:Height="22">
    <Cell ss:StyleID="AppBg"><Data ss:Type="String"></Data></Cell>
    <Cell ss:StyleID="LabelCell"><Data ss:Type="String">Translasi T(a, b)</Data></Cell>
    <Cell ss:StyleID="MonoValue" ss:Formula="=C5+C7"><Data ss:Type="Number">7</Data></Cell>
    <Cell ss:StyleID="MonoValue" ss:Formula="=C6+C8"><Data ss:Type="Number">3</Data></Cell>
    <Cell ss:StyleID="MonoValue" ss:Formula="=&quot;(&quot;&amp;ROUND(C11,2)&amp;&quot;, &quot;&amp;ROUND(D11,2)&amp;&quot;)&quot;"><Data ss:Type="String">(7, 3)</Data></Cell>
    <Cell ss:MergeAcross="1" ss:StyleID="DescCell"><Data ss:Type="String">(x + a, y + b)</Data></Cell>
   </Row>
   <Row ss:Height="22">
    <Cell ss:StyleID="AppBg"><Data ss:Type="String"></Data></Cell>
    <Cell ss:StyleID="LabelCellAlt"><Data ss:Type="String">Refleksi thd Sumbu-X (y = 0)</Data></Cell>
    <Cell ss:StyleID="MonoValueAlt" ss:Formula="=C5"><Data ss:Type="Number">3</Data></Cell>
    <Cell ss:StyleID="MonoValueAlt" ss:Formula="=-C6"><Data ss:Type="Number">-5</Data></Cell>
    <Cell ss:StyleID="MonoValueAlt" ss:Formula="=&quot;(&quot;&amp;ROUND(C12,2)&amp;&quot;, &quot;&amp;ROUND(D12,2)&amp;&quot;)&quot;"><Data ss:Type="String">(3, -5)</Data></Cell>
    <Cell ss:MergeAcross="1" ss:StyleID="DescCellAlt"><Data ss:Type="String">(x, -y)</Data></Cell>
   </Row>
   <Row ss:Height="22">
    <Cell ss:StyleID="AppBg"><Data ss:Type="String"></Data></Cell>
    <Cell ss:StyleID="LabelCell"><Data ss:Type="String">Refleksi thd Sumbu-Y (x = 0)</Data></Cell>
    <Cell ss:StyleID="MonoValue" ss:Formula="=-C5"><Data ss:Type="Number">-3</Data></Cell>
    <Cell ss:StyleID="MonoValue" ss:Formula="=C6"><Data ss:Type="Number">5</Data></Cell>
    <Cell ss:StyleID="MonoValue" ss:Formula="=&quot;(&quot;&amp;ROUND(C13,2)&amp;&quot;, &quot;&amp;ROUND(D13,2)&amp;&quot;)&quot;"><Data ss:Type="String">(-3, 5)</Data></Cell>
    <Cell ss:MergeAcross="1" ss:StyleID="DescCell"><Data ss:Type="String">(-x, y)</Data></Cell>
   </Row>
   <Row ss:Height="22">
    <Cell ss:StyleID="AppBg"><Data ss:Type="String"></Data></Cell>
    <Cell ss:StyleID="LabelCellAlt"><Data ss:Type="String">Refleksi thd Garis x = h</Data></Cell>
    <Cell ss:StyleID="MonoValueAlt" ss:Formula="=2*F5-C5"><Data ss:Type="Number">1</Data></Cell>
    <Cell ss:StyleID="MonoValueAlt" ss:Formula="=C6"><Data ss:Type="Number">5</Data></Cell>
    <Cell ss:StyleID="MonoValueAlt" ss:Formula="=&quot;(&quot;&amp;ROUND(C14,2)&amp;&quot;, &quot;&amp;ROUND(D14,2)&amp;&quot;)&quot;"><Data ss:Type="String">(1, 5)</Data></Cell>
    <Cell ss:MergeAcross="1" ss:StyleID="DescCellAlt"><Data ss:Type="String">(2h - x, y)</Data></Cell>
   </Row>
   <Row ss:Height="22">
    <Cell ss:StyleID="AppBg"><Data ss:Type="String"></Data></Cell>
    <Cell ss:StyleID="LabelCell"><Data ss:Type="String">Refleksi thd Garis y = k</Data></Cell>
    <Cell ss:StyleID="MonoValue" ss:Formula="=C5"><Data ss:Type="Number">3</Data></Cell>
    <Cell ss:StyleID="MonoValue" ss:Formula="=2*F6-C6"><Data ss:Type="Number">-7</Data></Cell>
    <Cell ss:StyleID="MonoValue" ss:Formula="=&quot;(&quot;&amp;ROUND(C15,2)&amp;&quot;, &quot;&amp;ROUND(D15,2)&amp;&quot;)&quot;"><Data ss:Type="String">(3, -7)</Data></Cell>
    <Cell ss:MergeAcross="1" ss:StyleID="DescCell"><Data ss:Type="String">(x, 2k - y)</Data></Cell>
   </Row>
   <Row ss:Height="22">
    <Cell ss:StyleID="AppBg"><Data ss:Type="String"></Data></Cell>
    <Cell ss:StyleID="LabelCellAlt"><Data ss:Type="String">Refleksi thd Titik Pusat (0, 0)</Data></Cell>
    <Cell ss:StyleID="MonoValueAlt" ss:Formula="=-C5"><Data ss:Type="Number">-3</Data></Cell>
    <Cell ss:StyleID="MonoValueAlt" ss:Formula="=-C6"><Data ss:Type="Number">-5</Data></Cell>
    <Cell ss:StyleID="MonoValueAlt" ss:Formula="=&quot;(&quot;&amp;ROUND(C16,2)&amp;&quot;, &quot;&amp;ROUND(D16,2)&amp;&quot;)&quot;"><Data ss:Type="String">(-3, -5)</Data></Cell>
    <Cell ss:MergeAcross="1" ss:StyleID="DescCellAlt"><Data ss:Type="String">(-x, -y)</Data></Cell>
   </Row>
   <Row ss:Height="22">
    <Cell ss:StyleID="AppBg"><Data ss:Type="String"></Data></Cell>
    <Cell ss:StyleID="LabelCell"><Data ss:Type="String">Refleksi thd Garis x = y</Data></Cell>
    <Cell ss:StyleID="MonoValue" ss:Formula="=C6"><Data ss:Type="Number">5</Data></Cell>
    <Cell ss:StyleID="MonoValue" ss:Formula="=C5"><Data ss:Type="Number">3</Data></Cell>
    <Cell ss:StyleID="MonoValue" ss:Formula="=&quot;(&quot;&amp;ROUND(C17,2)&amp;&quot;, &quot;&amp;ROUND(D17,2)&amp;&quot;)&quot;"><Data ss:Type="String">(5, 3)</Data></Cell>
    <Cell ss:MergeAcross="1" ss:StyleID="DescCell"><Data ss:Type="String">(y, x)</Data></Cell>
   </Row>
   <Row ss:Height="22">
    <Cell ss:StyleID="AppBg"><Data ss:Type="String"></Data></Cell>
    <Cell ss:StyleID="LabelCellAlt"><Data ss:Type="String">Refleksi thd Garis x = -y</Data></Cell>
    <Cell ss:StyleID="MonoValueAlt" ss:Formula="=-C6"><Data ss:Type="Number">-5</Data></Cell>
    <Cell ss:StyleID="MonoValueAlt" ss:Formula="=-C5"><Data ss:Type="Number">-3</Data></Cell>
    <Cell ss:StyleID="MonoValueAlt" ss:Formula="=&quot;(&quot;&amp;ROUND(C18,2)&amp;&quot;, &quot;&amp;ROUND(D18,2)&amp;&quot;)&quot;"><Data ss:Type="String">(-5, -3)</Data></Cell>
    <Cell ss:MergeAcross="1" ss:StyleID="DescCellAlt"><Data ss:Type="String">(-y, -x)</Data></Cell>
   </Row>
   <Row ss:Height="22">
    <Cell ss:StyleID="AppBg"><Data ss:Type="String"></Data></Cell>
    <Cell ss:StyleID="LabelCell"><Data ss:Type="String">Dilatasi Pusat O(0, 0), Skala k</Data></Cell>
    <Cell ss:StyleID="MonoValue" ss:Formula="=F7*C5"><Data ss:Type="Number">6</Data></Cell>
    <Cell ss:StyleID="MonoValue" ss:Formula="=F7*C6"><Data ss:Type="Number">10</Data></Cell>
    <Cell ss:StyleID="MonoValue" ss:Formula="=&quot;(&quot;&amp;ROUND(C19,2)&amp;&quot;, &quot;&amp;ROUND(D19,2)&amp;&quot;)&quot;"><Data ss:Type="String">(6, 10)</Data></Cell>
    <Cell ss:MergeAcross="1" ss:StyleID="DescCell"><Data ss:Type="String">(kx, ky)</Data></Cell>
   </Row>
   <Row ss:Height="22">
    <Cell ss:StyleID="AppBg"><Data ss:Type="String"></Data></Cell>
    <Cell ss:StyleID="LabelCellAlt"><Data ss:Type="String">Rotasi Pusat O(0, 0), Sudut θ</Data></Cell>
    <Cell ss:StyleID="MonoValueAlt" ss:Formula="=ROUND(C5*COS(RADIANS(F8))-C6*SIN(RADIANS(F8)),3)"><Data ss:Type="Number">-2.83</Data></Cell>
    <Cell ss:StyleID="MonoValueAlt" ss:Formula="=ROUND(C5*SIN(RADIANS(F8))+C6*COS(RADIANS(F8)),3)"><Data ss:Type="Number">5.098</Data></Cell>
    <Cell ss:StyleID="MonoValueAlt" ss:Formula="=&quot;(&quot;&amp;ROUND(C20,2)&amp;&quot;, &quot;&amp;ROUND(D20,2)&amp;&quot;)&quot;"><Data ss:Type="String">(-2.83, 5.1)</Data></Cell>
    <Cell ss:MergeAcross="1" ss:StyleID="DescCellAlt"><Data ss:Type="String">(x cos θ - y sin θ, x sin θ + y cos θ)</Data></Cell>
   </Row>`;

  // 2. TRANSLASI FUNGSI
  const module2Rows = `
   <Row ss:Height="10"><Cell ss:MergeAcross="5" ss:StyleID="AppBg"><Data ss:Type="String"></Data></Cell></Row>
   <Row ss:Height="28">
    <Cell ss:StyleID="AppBg"><Data ss:Type="String"></Data></Cell>
    <Cell ss:MergeAcross="3" ss:StyleID="TopBarTitle"><Data ss:Type="String">MODUL 2 — TRANSLASI FUNGSI y = ax² + bx + c oleh T(p, q)</Data></Cell>
    <Cell ss:StyleID="BackBtn" ss:HRef="#Dashboard!A1"><Data ss:Type="String">← Dashboard</Data></Cell>
   </Row>
   <Row ss:Height="10"><Cell ss:MergeAcross="5" ss:StyleID="AppBg"><Data ss:Type="String"></Data></Cell></Row>
   <Row ss:Height="24">
    <Cell ss:StyleID="AppBg"><Data ss:Type="String"></Data></Cell>
    <Cell ss:StyleID="TableHeader"><Data ss:Type="String">Parameter Fungsi &amp; Translasi</Data></Cell>
    <Cell ss:StyleID="TableHeader"><Data ss:Type="String">Nilai Input / Hasil</Data></Cell>
    <Cell ss:MergeAcross="2" ss:StyleID="TableHeader"><Data ss:Type="String">Rumus &amp; Keterangan</Data></Cell>
   </Row>
   <Row ss:Height="22">
    <Cell ss:StyleID="AppBg"><Data ss:Type="String"></Data></Cell>
    <Cell ss:StyleID="LabelCell"><Data ss:Type="String">Koefisien a (x²)</Data></Cell>
    <Cell ss:StyleID="MonoValue"><Data ss:Type="Number">1</Data></Cell>
    <Cell ss:MergeAcross="2" ss:StyleID="DescCell"><Data ss:Type="String">Koefisien kuadrat awal (a)</Data></Cell>
   </Row>
   <Row ss:Height="22">
    <Cell ss:StyleID="AppBg"><Data ss:Type="String"></Data></Cell>
    <Cell ss:StyleID="LabelCellAlt"><Data ss:Type="String">Koefisien b (x)</Data></Cell>
    <Cell ss:StyleID="MonoValueAlt"><Data ss:Type="Number">-4</Data></Cell>
    <Cell ss:MergeAcross="2" ss:StyleID="DescCellAlt"><Data ss:Type="String">Koefisien linear awal (b)</Data></Cell>
   </Row>
   <Row ss:Height="22">
    <Cell ss:StyleID="AppBg"><Data ss:Type="String"></Data></Cell>
    <Cell ss:StyleID="LabelCell"><Data ss:Type="String">Konstanta c</Data></Cell>
    <Cell ss:StyleID="MonoValue"><Data ss:Type="Number">3</Data></Cell>
    <Cell ss:MergeAcross="2" ss:StyleID="DescCell"><Data ss:Type="String">Konstanta awal (c)</Data></Cell>
   </Row>
   <Row ss:Height="22">
    <Cell ss:StyleID="AppBg"><Data ss:Type="String"></Data></Cell>
    <Cell ss:StyleID="LabelCellAlt"><Data ss:Type="String">Vektor Translasi p (Horizontal)</Data></Cell>
    <Cell ss:StyleID="MonoValueAlt"><Data ss:Type="Number">2</Data></Cell>
    <Cell ss:MergeAcross="2" ss:StyleID="DescCellAlt"><Data ss:Type="String">x' = x + p (substitusi x = x' - p)</Data></Cell>
   </Row>
   <Row ss:Height="22">
    <Cell ss:StyleID="AppBg"><Data ss:Type="String"></Data></Cell>
    <Cell ss:StyleID="LabelCell"><Data ss:Type="String">Vektor Translasi q (Vertikal)</Data></Cell>
    <Cell ss:StyleID="MonoValue"><Data ss:Type="Number">5</Data></Cell>
    <Cell ss:MergeAcross="2" ss:StyleID="DescCell"><Data ss:Type="String">y' = y + q (substitusi y = y' - q)</Data></Cell>
   </Row>
   <Row ss:Height="22">
    <Cell ss:StyleID="AppBg"><Data ss:Type="String"></Data></Cell>
    <Cell ss:StyleID="LabelCellAlt"><Data ss:Type="String">Koefisien Baru a'</Data></Cell>
    <Cell ss:StyleID="MonoValueAlt" ss:Formula="=C5"><Data ss:Type="Number">1</Data></Cell>
    <Cell ss:MergeAcross="2" ss:StyleID="DescCellAlt"><Data ss:Type="String">a' = a (bentuk kurva tetap)</Data></Cell>
   </Row>
   <Row ss:Height="22">
    <Cell ss:StyleID="AppBg"><Data ss:Type="String"></Data></Cell>
    <Cell ss:StyleID="LabelCell"><Data ss:Type="String">Koefisien Baru b'</Data></Cell>
    <Cell ss:StyleID="MonoValue" ss:Formula="=C6-2*C5*C8"><Data ss:Type="Number">-8</Data></Cell>
    <Cell ss:MergeAcross="2" ss:StyleID="DescCell"><Data ss:Type="String">b' = b - 2ap</Data></Cell>
   </Row>
   <Row ss:Height="22">
    <Cell ss:StyleID="AppBg"><Data ss:Type="String"></Data></Cell>
    <Cell ss:StyleID="LabelCellAlt"><Data ss:Type="String">Konstanta Baru c'</Data></Cell>
    <Cell ss:StyleID="MonoValueAlt" ss:Formula="=C5*C8^2-C6*C8+C7+C9"><Data ss:Type="Number">20</Data></Cell>
    <Cell ss:MergeAcross="2" ss:StyleID="DescCellAlt"><Data ss:Type="String">c' = ap² - bp + c + q</Data></Cell>
   </Row>
   <Row ss:Height="24">
    <Cell ss:StyleID="AppBg"><Data ss:Type="String"></Data></Cell>
    <Cell ss:StyleID="LabelCell"><Data ss:Type="String">Persamaan Bayangan Kurva</Data></Cell>
    <Cell ss:MergeAcross="3" ss:StyleID="MonoValue" ss:Formula="=&quot;y' = &quot;&amp;C10&amp;&quot;x² + (&quot;&amp;C11&amp;&quot;)x + (&quot;&amp;C12&amp;&quot;)&quot;"><Data ss:Type="String">y' = 1x² + (-8)x + (20)</Data></Cell>
   </Row>
   <Row ss:Height="10"><Cell ss:MergeAcross="5" ss:StyleID="AppBg"><Data ss:Type="String"></Data></Cell></Row>
   <Row ss:Height="24">
    <Cell ss:StyleID="AppBg"><Data ss:Type="String"></Data></Cell>
    <Cell ss:StyleID="TableHeader"><Data ss:Type="String">Sampel x Awal</Data></Cell>
    <Cell ss:StyleID="TableHeader"><Data ss:Type="String">y = ax² + bx + c</Data></Cell>
    <Cell ss:StyleID="TableHeader"><Data ss:Type="String">x' = x + p</Data></Cell>
    <Cell ss:StyleID="TableHeader"><Data ss:Type="String">y' = y + q</Data></Cell>
    <Cell ss:StyleID="TableHeader"><Data ss:Type="String">Cek Kurva Baru</Data></Cell>
   </Row>
   ${[-1, 0, 1, 2, 3]
     .map((xVal, idx) => {
       const rowNum = 16 + idx;
       return `
   <Row ss:Height="22">
    <Cell ss:StyleID="AppBg"><Data ss:Type="String"></Data></Cell>
    <Cell ss:StyleID="MonoValue"><Data ss:Type="Number">${xVal}</Data></Cell>
    <Cell ss:StyleID="MonoValue" ss:Formula="=$C$5*B${rowNum}^2+$C$6*B${rowNum}+$C$7"><Data ss:Type="Number">0</Data></Cell>
    <Cell ss:StyleID="MonoValueAlt" ss:Formula="=B${rowNum}+$C$8"><Data ss:Type="Number">0</Data></Cell>
    <Cell ss:StyleID="MonoValueAlt" ss:Formula="=C${rowNum}+$C$9"><Data ss:Type="Number">0</Data></Cell>
    <Cell ss:StyleID="MonoValue" ss:Formula="=$C$10*D${rowNum}^2+$C$11*D${rowNum}+$C$12"><Data ss:Type="Number">0</Data></Cell>
   </Row>`;
     })
     .join('')}`;

  // 3. REFLEKSI FUNGSI (5 Sub-Modul: x=h, y=k, (0,0), x=y, x=-y)
  const module3Rows = `
   <Row ss:Height="10"><Cell ss:MergeAcross="6" ss:StyleID="AppBg"><Data ss:Type="String"></Data></Cell></Row>
   <Row ss:Height="28">
    <Cell ss:StyleID="AppBg"><Data ss:Type="String"></Data></Cell>
    <Cell ss:MergeAcross="4" ss:StyleID="TopBarTitle"><Data ss:Type="String">MODUL 3 — REFLEKSI FUNGSI (5 SUB-MODUL PENCERMINAN)</Data></Cell>
    <Cell ss:StyleID="BackBtn" ss:HRef="#Dashboard!A1"><Data ss:Type="String">← Dashboard</Data></Cell>
   </Row>
   <Row ss:Height="10"><Cell ss:MergeAcross="6" ss:StyleID="AppBg"><Data ss:Type="String"></Data></Cell></Row>
   <Row ss:Height="24">
    <Cell ss:StyleID="AppBg"><Data ss:Type="String"></Data></Cell>
    <Cell ss:StyleID="TableHeader"><Data ss:Type="String">Input Parameter Kurva / Titik</Data></Cell>
    <Cell ss:StyleID="TableHeader"><Data ss:Type="String">Nilai</Data></Cell>
    <Cell ss:StyleID="TableHeader"><Data ss:Type="String">Parameter Cermin</Data></Cell>
    <Cell ss:StyleID="TableHeader"><Data ss:Type="String">Nilai</Data></Cell>
    <Cell ss:MergeAcross="1" ss:StyleID="TableHeader"><Data ss:Type="String">Fungsi Contoh: y = ax² + bx + c</Data></Cell>
   </Row>
   <Row ss:Height="22">
    <Cell ss:StyleID="AppBg"><Data ss:Type="String"></Data></Cell>
    <Cell ss:StyleID="LabelCell"><Data ss:Type="String">Koefisien a (x²)</Data></Cell>
    <Cell ss:StyleID="MonoValue"><Data ss:Type="Number">1</Data></Cell>
    <Cell ss:StyleID="LabelCell"><Data ss:Type="String">Garis Refleksi x = h</Data></Cell>
    <Cell ss:StyleID="MonoValue"><Data ss:Type="Number">3</Data></Cell>
    <Cell ss:MergeAcross="1" ss:StyleID="DescCell"><Data ss:Type="String">Dipakai pada Sub-Modul 3.1 (x = h)</Data></Cell>
   </Row>
   <Row ss:Height="22">
    <Cell ss:StyleID="AppBg"><Data ss:Type="String"></Data></Cell>
    <Cell ss:StyleID="LabelCellAlt"><Data ss:Type="String">Koefisien b (x)</Data></Cell>
    <Cell ss:StyleID="MonoValueAlt"><Data ss:Type="Number">-2</Data></Cell>
    <Cell ss:StyleID="LabelCellAlt"><Data ss:Type="String">Garis Refleksi y = k</Data></Cell>
    <Cell ss:StyleID="MonoValueAlt"><Data ss:Type="Number">4</Data></Cell>
    <Cell ss:MergeAcross="1" ss:StyleID="DescCellAlt"><Data ss:Type="String">Dipakai pada Sub-Modul 3.2 (y = k)</Data></Cell>
   </Row>
   <Row ss:Height="22">
    <Cell ss:StyleID="AppBg"><Data ss:Type="String"></Data></Cell>
    <Cell ss:StyleID="LabelCell"><Data ss:Type="String">Konstanta c</Data></Cell>
    <Cell ss:StyleID="MonoValue"><Data ss:Type="Number">5</Data></Cell>
    <Cell ss:StyleID="LabelCell"><Data ss:Type="String">Titik Uji P(x, y) — x</Data></Cell>
    <Cell ss:StyleID="MonoValue"><Data ss:Type="Number">2</Data></Cell>
    <Cell ss:MergeAcross="1" ss:StyleID="MonoValue" ss:Formula="=&quot;y = &quot;&amp;C5&amp;&quot;x² + (&quot;&amp;C6&amp;&quot;)x + (&quot;&amp;C7&amp;&quot;)&quot;"><Data ss:Type="String">Kurva Awal</Data></Cell>
   </Row>
   <Row ss:Height="22">
    <Cell ss:StyleID="AppBg"><Data ss:Type="String"></Data></Cell>
    <Cell ss:StyleID="LabelCellAlt"><Data ss:Type="String">Gradien Garis Linear (m)</Data></Cell>
    <Cell ss:StyleID="MonoValueAlt"><Data ss:Type="Number">2</Data></Cell>
    <Cell ss:StyleID="LabelCellAlt"><Data ss:Type="String">Titik Uji P(x, y) — y</Data></Cell>
    <Cell ss:StyleID="MonoValueAlt" ss:Formula="=C5*E7^2+C6*E7+C7"><Data ss:Type="Number">5</Data></Cell>
    <Cell ss:MergeAcross="1" ss:StyleID="DescCellAlt"><Data ss:Type="String">Otomatis y = ax² + bx + c pada titik x</Data></Cell>
   </Row>
   <Row ss:Height="10"><Cell ss:MergeAcross="6" ss:StyleID="AppBg"><Data ss:Type="String"></Data></Cell></Row>
   <Row ss:Height="24">
    <Cell ss:StyleID="AppBg"><Data ss:Type="String"></Data></Cell>
    <Cell ss:StyleID="TableHeader"><Data ss:Type="String">5 Sub-Modul Refleksi Fungsi</Data></Cell>
    <Cell ss:StyleID="TableHeader"><Data ss:Type="String">Transformasi Titik</Data></Cell>
    <Cell ss:StyleID="TableHeader"><Data ss:Type="String">Bayangan P'(x', y')</Data></Cell>
    <Cell ss:MergeAcross="2" ss:StyleID="TableHeader"><Data ss:Type="String">Persamaan Fungsi Bayangan</Data></Cell>
   </Row>
   <Row ss:Height="24">
    <Cell ss:StyleID="AppBg"><Data ss:Type="String"></Data></Cell>
    <Cell ss:StyleID="LabelCell"><Data ss:Type="String">3.1 Refleksi thd Garis x = h</Data></Cell>
    <Cell ss:StyleID="DescCell"><Data ss:Type="String">(2h - x, y)</Data></Cell>
    <Cell ss:StyleID="MonoValue" ss:Formula="=&quot;(&quot;&amp;(2*E5-E7)&amp;&quot;, &quot;&amp;E8&amp;&quot;)&quot;"><Data ss:Type="String">(4, 5)</Data></Cell>
    <Cell ss:MergeAcross="2" ss:StyleID="MonoValue" ss:Formula="=&quot;y' = &quot;&amp;C5&amp;&quot;x² + (&quot;&amp;(-4*C5*E5-C6)&amp;&quot;)x + (&quot;&amp;(4*C5*E5^2+2*C6*E5+C7)&amp;&quot;)&quot;"><Data ss:Type="String">y' = ...</Data></Cell>
   </Row>
   <Row ss:Height="24">
    <Cell ss:StyleID="AppBg"><Data ss:Type="String"></Data></Cell>
    <Cell ss:StyleID="LabelCellAlt"><Data ss:Type="String">3.2 Refleksi thd Garis y = k</Data></Cell>
    <Cell ss:StyleID="DescCellAlt"><Data ss:Type="String">(x, 2k - y)</Data></Cell>
    <Cell ss:StyleID="MonoValueAlt" ss:Formula="=&quot;(&quot;&amp;E7&amp;&quot;, &quot;&amp;(2*E6-E8)&amp;&quot;)&quot;"><Data ss:Type="String">(2, 3)</Data></Cell>
    <Cell ss:MergeAcross="2" ss:StyleID="MonoValueAlt" ss:Formula="=&quot;y' = &quot;&amp;(-C5)&amp;&quot;x² + (&quot;&amp;(-C6)&amp;&quot;)x + (&quot;&amp;(2*E6-C7)&amp;&quot;)&quot;"><Data ss:Type="String">y' = ...</Data></Cell>
   </Row>
   <Row ss:Height="24">
    <Cell ss:StyleID="AppBg"><Data ss:Type="String"></Data></Cell>
    <Cell ss:StyleID="LabelCell"><Data ss:Type="String">3.3 Refleksi thd Titik Pusat (0, 0)</Data></Cell>
    <Cell ss:StyleID="DescCell"><Data ss:Type="String">(-x, -y)</Data></Cell>
    <Cell ss:StyleID="MonoValue" ss:Formula="=&quot;(&quot;&amp;(-E7)&amp;&quot;, &quot;&amp;(-E8)&amp;&quot;)&quot;"><Data ss:Type="String">(-2, -5)</Data></Cell>
    <Cell ss:MergeAcross="2" ss:StyleID="MonoValue" ss:Formula="=&quot;y' = &quot;&amp;(-C5)&amp;&quot;x² + (&quot;&amp;C6&amp;&quot;)x + (&quot;&amp;(-C7)&amp;&quot;)&quot;"><Data ss:Type="String">y' = ...</Data></Cell>
   </Row>
   <Row ss:Height="24">
    <Cell ss:StyleID="AppBg"><Data ss:Type="String"></Data></Cell>
    <Cell ss:StyleID="LabelCellAlt"><Data ss:Type="String">3.4 Refleksi thd Garis x = y</Data></Cell>
    <Cell ss:StyleID="DescCellAlt"><Data ss:Type="String">(y, x)</Data></Cell>
    <Cell ss:StyleID="MonoValueAlt" ss:Formula="=&quot;(&quot;&amp;E8&amp;&quot;, &quot;&amp;E7&amp;&quot;)&quot;"><Data ss:Type="String">(5, 2)</Data></Cell>
    <Cell ss:MergeAcross="2" ss:StyleID="MonoValueAlt" ss:Formula="=&quot;Kurva: x = &quot;&amp;C5&amp;&quot;y² + (&quot;&amp;C6&amp;&quot;)y + (&quot;&amp;C7&amp;&quot;) | Garis: y' = &quot;&amp;ROUND(1/C8,3)&amp;&quot;x + (&quot;&amp;ROUND(-C7/C8,3)&amp;&quot;)&quot;"><Data ss:Type="String">x = f(y)</Data></Cell>
   </Row>
   <Row ss:Height="24">
    <Cell ss:StyleID="AppBg"><Data ss:Type="String"></Data></Cell>
    <Cell ss:StyleID="LabelCell"><Data ss:Type="String">3.5 Refleksi thd Garis x = -y</Data></Cell>
    <Cell ss:StyleID="DescCell"><Data ss:Type="String">(-y, -x)</Data></Cell>
    <Cell ss:StyleID="MonoValue" ss:Formula="=&quot;(&quot;&amp;(-E8)&amp;&quot;, &quot;&amp;(-E7)&amp;&quot;)&quot;"><Data ss:Type="String">(-5, -2)</Data></Cell>
    <Cell ss:MergeAcross="2" ss:StyleID="MonoValue" ss:Formula="=&quot;Kurva: -x = &quot;&amp;C5&amp;&quot;y² - (&quot;&amp;C6&amp;&quot;)y + (&quot;&amp;C7&amp;&quot;) | Garis: y' = &quot;&amp;ROUND(1/C8,3)&amp;&quot;x + (&quot;&amp;ROUND(C7/C8,3)&amp;&quot;)&quot;"><Data ss:Type="String">-x = f(-y)</Data></Cell>
   </Row>`;

  // 4. DILATASI FUNGSI
  const module4Rows = `
   <Row ss:Height="10"><Cell ss:MergeAcross="5" ss:StyleID="AppBg"><Data ss:Type="String"></Data></Cell></Row>
   <Row ss:Height="28">
    <Cell ss:StyleID="AppBg"><Data ss:Type="String"></Data></Cell>
    <Cell ss:MergeAcross="3" ss:StyleID="TopBarTitle"><Data ss:Type="String">MODUL 4 — DILATASI FUNGSI [O(0,0), k] &amp; [P(p,q), k]</Data></Cell>
    <Cell ss:StyleID="BackBtn" ss:HRef="#Dashboard!A1"><Data ss:Type="String">← Dashboard</Data></Cell>
   </Row>
   <Row ss:Height="10"><Cell ss:MergeAcross="5" ss:StyleID="AppBg"><Data ss:Type="String"></Data></Cell></Row>
   <Row ss:Height="24">
    <Cell ss:StyleID="AppBg"><Data ss:Type="String"></Data></Cell>
    <Cell ss:StyleID="TableHeader"><Data ss:Type="String">Parameter Dilatasi &amp; Kurva</Data></Cell>
    <Cell ss:StyleID="TableHeader"><Data ss:Type="String">Nilai Input / Hasil</Data></Cell>
    <Cell ss:MergeAcross="2" ss:StyleID="TableHeader"><Data ss:Type="String">Rumus &amp; Keterangan</Data></Cell>
   </Row>
   <Row ss:Height="22">
    <Cell ss:StyleID="AppBg"><Data ss:Type="String"></Data></Cell>
    <Cell ss:StyleID="LabelCell"><Data ss:Type="String">Koefisien a (x²)</Data></Cell>
    <Cell ss:StyleID="MonoValue"><Data ss:Type="Number">2</Data></Cell>
    <Cell ss:MergeAcross="2" ss:StyleID="DescCell"><Data ss:Type="String">Fungsi awal: y = ax² + bx + c</Data></Cell>
   </Row>
   <Row ss:Height="22">
    <Cell ss:StyleID="AppBg"><Data ss:Type="String"></Data></Cell>
    <Cell ss:StyleID="LabelCellAlt"><Data ss:Type="String">Koefisien b (x)</Data></Cell>
    <Cell ss:StyleID="MonoValueAlt"><Data ss:Type="Number">4</Data></Cell>
    <Cell ss:MergeAcross="2" ss:StyleID="DescCellAlt"><Data ss:Type="String">Koefisien b</Data></Cell>
   </Row>
   <Row ss:Height="22">
    <Cell ss:StyleID="AppBg"><Data ss:Type="String"></Data></Cell>
    <Cell ss:StyleID="LabelCell"><Data ss:Type="String">Konstanta c</Data></Cell>
    <Cell ss:StyleID="MonoValue"><Data ss:Type="Number">-6</Data></Cell>
    <Cell ss:MergeAcross="2" ss:StyleID="DescCell"><Data ss:Type="String">Konstanta c</Data></Cell>
   </Row>
   <Row ss:Height="22">
    <Cell ss:StyleID="AppBg"><Data ss:Type="String"></Data></Cell>
    <Cell ss:StyleID="LabelCellAlt"><Data ss:Type="String">Faktor Skala Dilatasi (k)</Data></Cell>
    <Cell ss:StyleID="MonoValueAlt"><Data ss:Type="Number">2</Data></Cell>
    <Cell ss:MergeAcross="2" ss:StyleID="DescCellAlt"><Data ss:Type="String">Tidak boleh 0 (k ≠ 0)</Data></Cell>
   </Row>
   <Row ss:Height="22">
    <Cell ss:StyleID="AppBg"><Data ss:Type="String"></Data></Cell>
    <Cell ss:StyleID="LabelCell"><Data ss:Type="String">Pusat Dilatasi p (absis)</Data></Cell>
    <Cell ss:StyleID="MonoValue"><Data ss:Type="Number">1</Data></Cell>
    <Cell ss:MergeAcross="2" ss:StyleID="DescCell"><Data ss:Type="String">Untuk dilatasi berpusat P(p, q)</Data></Cell>
   </Row>
   <Row ss:Height="22">
    <Cell ss:StyleID="AppBg"><Data ss:Type="String"></Data></Cell>
    <Cell ss:StyleID="LabelCellAlt"><Data ss:Type="String">Pusat Dilatasi q (ordinat)</Data></Cell>
    <Cell ss:StyleID="MonoValueAlt"><Data ss:Type="Number">3</Data></Cell>
    <Cell ss:MergeAcross="2" ss:StyleID="DescCellAlt"><Data ss:Type="String">x' = p + k(x - p), y' = q + k(y - q)</Data></Cell>
   </Row>
   <Row ss:Height="24">
    <Cell ss:StyleID="AppBg"><Data ss:Type="String"></Data></Cell>
    <Cell ss:StyleID="LabelCell"><Data ss:Type="String">Bayangan Fungsi [O(0,0), k]</Data></Cell>
    <Cell ss:MergeAcross="3" ss:StyleID="MonoValue" ss:Formula="=&quot;y' = &quot;&amp;ROUND(C5/C8,3)&amp;&quot;x² + (&quot;&amp;C6&amp;&quot;)x + (&quot;&amp;(C8*C7)&amp;&quot;)&quot;"><Data ss:Type="String">y' = (a/k)x² + bx + kc</Data></Cell>
   </Row>
   <Row ss:Height="10"><Cell ss:MergeAcross="5" ss:StyleID="AppBg"><Data ss:Type="String"></Data></Cell></Row>
   <Row ss:Height="24">
    <Cell ss:StyleID="AppBg"><Data ss:Type="String"></Data></Cell>
    <Cell ss:StyleID="TableHeader"><Data ss:Type="String">Sampel x</Data></Cell>
    <Cell ss:StyleID="TableHeader"><Data ss:Type="String">y Awal</Data></Cell>
    <Cell ss:StyleID="TableHeader"><Data ss:Type="String">Bayangan [O, k]</Data></Cell>
    <Cell ss:MergeAcross="1" ss:StyleID="TableHeader"><Data ss:Type="String">Bayangan Pusat P(p, q), Skala k</Data></Cell>
   </Row>
   ${[-1, 0, 1, 2]
     .map((xVal, idx) => {
       const rowNum = 14 + idx;
       return `
   <Row ss:Height="22">
    <Cell ss:StyleID="AppBg"><Data ss:Type="String"></Data></Cell>
    <Cell ss:StyleID="MonoValue"><Data ss:Type="Number">${xVal}</Data></Cell>
    <Cell ss:StyleID="MonoValue" ss:Formula="=$C$5*B${rowNum}^2+$C$6*B${rowNum}+$C$7"><Data ss:Type="Number">0</Data></Cell>
    <Cell ss:StyleID="MonoValueAlt" ss:Formula="=&quot;(&quot;&amp;($C$8*B${rowNum})&amp;&quot;, &quot;&amp;($C$8*C${rowNum})&amp;&quot;)&quot;"><Data ss:Type="String">(0, 0)</Data></Cell>
    <Cell ss:MergeAcross="1" ss:StyleID="MonoValue" ss:Formula="=&quot;(&quot;&amp;($C$9+$C$8*(B${rowNum}-$C$9))&amp;&quot;, &quot;&amp;($C$10+$C$8*(C${rowNum}-$C$10))&amp;&quot;)&quot;"><Data ss:Type="String">(0, 0)</Data></Cell>
   </Row>`;
     })
     .join('')}`;

  // 5. ROTASI FUNGSI (5 Sub-Modul: Sudut θ, 90°, 180°, 270°, -90°)
  const module5Rows = `
   <Row ss:Height="10"><Cell ss:MergeAcross="6" ss:StyleID="AppBg"><Data ss:Type="String"></Data></Cell></Row>
   <Row ss:Height="28">
    <Cell ss:StyleID="AppBg"><Data ss:Type="String"></Data></Cell>
    <Cell ss:MergeAcross="4" ss:StyleID="TopBarTitle"><Data ss:Type="String">MODUL 5 — ROTASI FUNGSI (5 SUB-MODUL SUDUT PUTAR)</Data></Cell>
    <Cell ss:StyleID="BackBtn" ss:HRef="#Dashboard!A1"><Data ss:Type="String">← Dashboard</Data></Cell>
   </Row>
   <Row ss:Height="10"><Cell ss:MergeAcross="6" ss:StyleID="AppBg"><Data ss:Type="String"></Data></Cell></Row>
   <Row ss:Height="24">
    <Cell ss:StyleID="AppBg"><Data ss:Type="String"></Data></Cell>
    <Cell ss:StyleID="TableHeader"><Data ss:Type="String">Input Parameter Fungsi / Titik</Data></Cell>
    <Cell ss:StyleID="TableHeader"><Data ss:Type="String">Nilai</Data></Cell>
    <Cell ss:StyleID="TableHeader"><Data ss:Type="String">Parameter Pusat &amp; θ</Data></Cell>
    <Cell ss:StyleID="TableHeader"><Data ss:Type="String">Nilai</Data></Cell>
    <Cell ss:MergeAcross="1" ss:StyleID="TableHeader"><Data ss:Type="String">Keterangan</Data></Cell>
   </Row>
   <Row ss:Height="22">
    <Cell ss:StyleID="AppBg"><Data ss:Type="String"></Data></Cell>
    <Cell ss:StyleID="LabelCell"><Data ss:Type="String">Gradien Garis m (y = mx + c)</Data></Cell>
    <Cell ss:StyleID="MonoValue"><Data ss:Type="Number">2</Data></Cell>
    <Cell ss:StyleID="LabelCell"><Data ss:Type="String">Sudut Rotasi Bebas θ (deg)</Data></Cell>
    <Cell ss:StyleID="MonoValue"><Data ss:Type="Number">45</Data></Cell>
    <Cell ss:MergeAcross="1" ss:StyleID="DescCell"><Data ss:Type="String">Untuk Sub-Modul 5.1 (Rotasi Sudut θ)</Data></Cell>
   </Row>
   <Row ss:Height="22">
    <Cell ss:StyleID="AppBg"><Data ss:Type="String"></Data></Cell>
    <Cell ss:StyleID="LabelCellAlt"><Data ss:Type="String">Konstanta c (y = mx + c)</Data></Cell>
    <Cell ss:StyleID="MonoValueAlt"><Data ss:Type="Number">3</Data></Cell>
    <Cell ss:StyleID="LabelCellAlt"><Data ss:Type="String">Pusat Rotasi p (absis)</Data></Cell>
    <Cell ss:StyleID="MonoValueAlt"><Data ss:Type="Number">0</Data></Cell>
    <Cell ss:MergeAcross="1" ss:StyleID="DescCellAlt"><Data ss:Type="String">Default 0 untuk pusat O(0, 0)</Data></Cell>
   </Row>
   <Row ss:Height="22">
    <Cell ss:StyleID="AppBg"><Data ss:Type="String"></Data></Cell>
    <Cell ss:StyleID="LabelCell"><Data ss:Type="String">Koordinat Uji x</Data></Cell>
    <Cell ss:StyleID="MonoValue"><Data ss:Type="Number">4</Data></Cell>
    <Cell ss:StyleID="LabelCell"><Data ss:Type="String">Pusat Rotasi q (ordinat)</Data></Cell>
    <Cell ss:StyleID="MonoValue"><Data ss:Type="Number">0</Data></Cell>
    <Cell ss:MergeAcross="1" ss:StyleID="DescCell"><Data ss:Type="String">Default 0 untuk pusat O(0, 0)</Data></Cell>
   </Row>
   <Row ss:Height="22">
    <Cell ss:StyleID="AppBg"><Data ss:Type="String"></Data></Cell>
    <Cell ss:StyleID="LabelCellAlt"><Data ss:Type="String">Koordinat Uji y</Data></Cell>
    <Cell ss:StyleID="MonoValueAlt" ss:Formula="=C5*C7+C6"><Data ss:Type="Number">11</Data></Cell>
    <Cell ss:StyleID="LabelCellAlt"><Data ss:Type="String">Persamaan Awal</Data></Cell>
    <Cell ss:MergeAcross="2" ss:StyleID="MonoValueAlt" ss:Formula="=&quot;y = &quot;&amp;C5&amp;&quot;x + (&quot;&amp;C6&amp;&quot;)&quot;"><Data ss:Type="String">y = 2x + 3</Data></Cell>
   </Row>
   <Row ss:Height="10"><Cell ss:MergeAcross="6" ss:StyleID="AppBg"><Data ss:Type="String"></Data></Cell></Row>
   <Row ss:Height="24">
    <Cell ss:StyleID="AppBg"><Data ss:Type="String"></Data></Cell>
    <Cell ss:StyleID="TableHeader"><Data ss:Type="String">5 Sub-Modul Rotasi Fungsi</Data></Cell>
    <Cell ss:StyleID="TableHeader"><Data ss:Type="String">Matriks / Aturan Titik</Data></Cell>
    <Cell ss:StyleID="TableHeader"><Data ss:Type="String">Bayangan P'(x', y')</Data></Cell>
    <Cell ss:MergeAcross="2" ss:StyleID="TableHeader"><Data ss:Type="String">Persamaan Bayangan Garis / Kurva</Data></Cell>
   </Row>
   <Row ss:Height="24">
    <Cell ss:StyleID="AppBg"><Data ss:Type="String"></Data></Cell>
    <Cell ss:StyleID="LabelCell"><Data ss:Type="String">5.1 Rotasi dengan Sudut θ</Data></Cell>
    <Cell ss:StyleID="DescCell"><Data ss:Type="String">[cos θ, -sin θ; sin θ, cos θ]</Data></Cell>
    <Cell ss:StyleID="MonoValue" ss:Formula="=&quot;(&quot;&amp;ROUND(E6+(C7-E6)*COS(RADIANS(E5))-(C8-E7)*SIN(RADIANS(E5)),2)&amp;&quot;, &quot;&amp;ROUND(E7+(C7-E6)*SIN(RADIANS(E5))+(C8-E7)*COS(RADIANS(E5)),2)&amp;&quot;)&quot;"><Data ss:Type="String">(x', y')</Data></Cell>
    <Cell ss:MergeAcross="2" ss:StyleID="MonoValue" ss:Formula="=&quot;(&quot;&amp;ROUND(SIN(RADIANS(E5))+C5*COS(RADIANS(E5)),3)&amp;&quot;)x + (&quot;&amp;ROUND(C5*SIN(RADIANS(E5))-COS(RADIANS(E5)),3)&amp;&quot;)y + &quot;&amp;C6&amp;&quot; = 0&quot;"><Data ss:Type="String">Persamaan umum θ</Data></Cell>
   </Row>
   <Row ss:Height="24">
    <Cell ss:StyleID="AppBg"><Data ss:Type="String"></Data></Cell>
    <Cell ss:StyleID="LabelCellAlt"><Data ss:Type="String">5.2 Rotasi 90° (CCW)</Data></Cell>
    <Cell ss:StyleID="DescCellAlt"><Data ss:Type="String">(-y, x) pada pusat O(0,0)</Data></Cell>
    <Cell ss:StyleID="MonoValueAlt" ss:Formula="=&quot;(&quot;&amp;(E6-(C8-E7))&amp;&quot;, &quot;&amp;(E7+(C7-E6))&amp;&quot;)&quot;"><Data ss:Type="String">(-11, 4)</Data></Cell>
    <Cell ss:MergeAcross="2" ss:StyleID="MonoValueAlt" ss:Formula="=&quot;y' = &quot;&amp;ROUND(-1/C5,3)&amp;&quot;x + (&quot;&amp;ROUND(-C6/C5,3)&amp;&quot;)&quot;"><Data ss:Type="String">y' = -x/m - c/m</Data></Cell>
   </Row>
   <Row ss:Height="24">
    <Cell ss:StyleID="AppBg"><Data ss:Type="String"></Data></Cell>
    <Cell ss:StyleID="LabelCell"><Data ss:Type="String">5.3 Rotasi 180°</Data></Cell>
    <Cell ss:StyleID="DescCell"><Data ss:Type="String">(-x, -y) pada pusat O(0,0)</Data></Cell>
    <Cell ss:StyleID="MonoValue" ss:Formula="=&quot;(&quot;&amp;(2*E6-C7)&amp;&quot;, &quot;&amp;(2*E7-C8)&amp;&quot;)&quot;"><Data ss:Type="String">(-4, -11)</Data></Cell>
    <Cell ss:MergeAcross="2" ss:StyleID="MonoValue" ss:Formula="=&quot;y' = &quot;&amp;C5&amp;&quot;x + (&quot;&amp;(-C6)&amp;&quot;)&quot;"><Data ss:Type="String">y' = mx - c</Data></Cell>
   </Row>
   <Row ss:Height="24">
    <Cell ss:StyleID="AppBg"><Data ss:Type="String"></Data></Cell>
    <Cell ss:StyleID="LabelCellAlt"><Data ss:Type="String">5.4 Rotasi 270° (CCW)</Data></Cell>
    <Cell ss:StyleID="DescCellAlt"><Data ss:Type="String">(y, -x) pada pusat O(0,0)</Data></Cell>
    <Cell ss:StyleID="MonoValueAlt" ss:Formula="=&quot;(&quot;&amp;(E6+(C8-E7))&amp;&quot;, &quot;&amp;(E7-(C7-E6))&amp;&quot;)&quot;"><Data ss:Type="String">(11, -4)</Data></Cell>
    <Cell ss:MergeAcross="2" ss:StyleID="MonoValueAlt" ss:Formula="=&quot;y' = &quot;&amp;ROUND(-1/C5,3)&amp;&quot;x + (&quot;&amp;ROUND(C6/C5,3)&amp;&quot;)&quot;"><Data ss:Type="String">y' = -x/m + c/m</Data></Cell>
   </Row>
   <Row ss:Height="24">
    <Cell ss:StyleID="AppBg"><Data ss:Type="String"></Data></Cell>
    <Cell ss:StyleID="LabelCell"><Data ss:Type="String">5.5 Rotasi -90° (CW)</Data></Cell>
    <Cell ss:StyleID="DescCell"><Data ss:Type="String">(y, -x) searah jarum jam</Data></Cell>
    <Cell ss:StyleID="MonoValue" ss:Formula="=&quot;(&quot;&amp;(E6+(C8-E7))&amp;&quot;, &quot;&amp;(E7-(C7-E6))&amp;&quot;)&quot;"><Data ss:Type="String">(11, -4)</Data></Cell>
    <Cell ss:MergeAcross="2" ss:StyleID="MonoValue" ss:Formula="=&quot;y' = &quot;&amp;ROUND(-1/C5,3)&amp;&quot;x + (&quot;&amp;ROUND(C6/C5,3)&amp;&quot;) [Ekuivalen 270°]&quot;"><Data ss:Type="String">y' = -x/m + c/m</Data></Cell>
   </Row>`;

  const licenseSheetRows = `
   <Row ss:Height="30">
    <Cell ss:MergeAcross="3" ss:StyleID="TopBarTitle"><Data ss:Type="String">AHA GEO LAB — LEMBAR KONTROL LISENSI INTERNAL (v1.7.0)</Data></Cell>
   </Row>
   <Row ss:Height="20">
    <Cell ss:MergeAcross="3" ss:StyleID="SubBar"><Data ss:Type="String">Sheet ini disembunyikan (VeryHidden) &amp; terproteksi penuh agar tidak dapat diakses atau diedit pengguna</Data></Cell>
   </Row>
   <Row ss:Height="10"><Cell ss:MergeAcross="3"><Data ss:Type="String"></Data></Cell></Row>
   <Row ss:Height="24">
    <Cell ss:StyleID="TableHeader"><Data ss:Type="String">Parameter Lisensi</Data></Cell>
    <Cell ss:StyleID="TableHeader"><Data ss:Type="String">Deskripsi</Data></Cell>
    <Cell ss:StyleID="TableHeader"><Data ss:Type="String">Nilai / Status Live (VBA)</Data></Cell>
    <Cell ss:StyleID="TableHeader"><Data ss:Type="String">Keterangan</Data></Cell>
   </Row>
   <Row ss:Height="22">
    <Cell ss:StyleID="LabelCell"><Data ss:Type="String">Kode Lisensi</Data></Cell>
    <Cell ss:StyleID="DescCell"><Data ss:Type="String">Kode aktif perangkat ini</Data></Cell>
    <Cell ss:StyleID="MonoValue"><Data ss:Type="String">Menunggu Aktivasi...</Data></Cell>
    <Cell ss:StyleID="DescCell"><Data ss:Type="String">Sel C5 otomatis diisi oleh VBA</Data></Cell>
   </Row>
   <Row ss:Height="22">
    <Cell ss:StyleID="LabelCell"><Data ss:Type="String">Status Aktivasi</Data></Cell>
    <Cell ss:StyleID="DescCell"><Data ss:Type="String">Hasil validasi server</Data></Cell>
    <Cell ss:StyleID="StatusPending"><Data ss:Type="String">BELUM DIVERIFIKASI</Data></Cell>
    <Cell ss:StyleID="DescCell"><Data ss:Type="String">Sel C6 berubah hijau bila VALID</Data></Cell>
   </Row>
   <Row ss:Height="22">
    <Cell ss:StyleID="LabelCell"><Data ss:Type="String">Perangkat &amp; HWID</Data></Cell>
    <Cell ss:StyleID="DescCell"><Data ss:Type="String">ID perangkat terikat (Slot 1/2)</Data></Cell>
    <Cell ss:StyleID="ValueCell"><Data ss:Type="String">-</Data></Cell>
    <Cell ss:StyleID="DescCell"><Data ss:Type="String">Sel C7 otomatis diisi oleh VBA</Data></Cell>
   </Row>
   <Row ss:Height="22">
    <Cell ss:StyleID="LabelCell"><Data ss:Type="String">Terakhir Verifikasi</Data></Cell>
    <Cell ss:StyleID="DescCell"><Data ss:Type="String">Waktu cek lisensi terakhir</Data></Cell>
    <Cell ss:StyleID="ValueCell"><Data ss:Type="String">-</Data></Cell>
    <Cell ss:StyleID="DescCell"><Data ss:Type="String">Sel C8 otomatis diisi oleh VBA</Data></Cell>
   </Row>
   <Row ss:Height="22">
    <Cell ss:StyleID="LabelCell"><Data ss:Type="String">Nama Klien</Data></Cell>
    <Cell ss:StyleID="DescCell"><Data ss:Type="String">Pemilik lisensi terdaftar</Data></Cell>
    <Cell ss:StyleID="ValueCell"><Data ss:Type="String">-</Data></Cell>
    <Cell ss:StyleID="DescCell"><Data ss:Type="String">Sel C9 otomatis diisi oleh VBA</Data></Cell>
   </Row>
   <Row ss:Height="22">
    <Cell ss:StyleID="LabelCell"><Data ss:Type="String">Masa Berlaku</Data></Cell>
    <Cell ss:StyleID="DescCell"><Data ss:Type="String">Batas tanggal kedaluwarsa</Data></Cell>
    <Cell ss:StyleID="ValueCell"><Data ss:Type="String">-</Data></Cell>
    <Cell ss:StyleID="DescCell"><Data ss:Type="String">Sel C10 otomatis diisi oleh VBA</Data></Cell>
   </Row>
   <Row ss:Height="22">
    <Cell ss:StyleID="LabelCell"><Data ss:Type="String">Endpoint Server</Data></Cell>
    <Cell ss:StyleID="DescCell"><Data ss:Type="String">URL Web App Apps Script</Data></Cell>
    <Cell ss:MergeAcross="1" ss:StyleID="MonoSmall"><Data ss:Type="String">${esc(safeUrl)}</Data></Cell>
   </Row>`;

  const vbaScriptRows = vbaLines
    .map(
      (line) =>
        `<Row ss:Height="16"><Cell ss:StyleID="CodeLine"><Data ss:Type="String">${esc(line)}</Data></Cell></Row>`
    )
    .join('\n');

  const xml = `<?xml version="1.0"?>
<?mso-application progid="Excel.Sheet"?>
<Workbook xmlns="urn:schemas-microsoft-com:office:spreadsheet"
 xmlns:o="urn:schemas-microsoft-com:office:office"
 xmlns:x="urn:schemas-microsoft-com:office:excel"
 xmlns:ss="urn:schemas-microsoft-com:office:spreadsheet">
 <Styles>
  <Style ss:ID="Default" ss:Name="Normal">
   <Alignment ss:Vertical="Center"/>
   <Font ss:FontName="Segoe UI" ss:Size="10" ss:Color="#0F172A"/>
  </Style>
  <Style ss:ID="AppBg"><Interior ss:Color="#F1F5F9" ss:Pattern="Solid"/></Style>
  <Style ss:ID="TopBarTitle">
   <Alignment ss:Vertical="Center" ss:Indent="1"/>
   <Font ss:FontName="Segoe UI" ss:Size="12.5" ss:Bold="1" ss:Color="#FFFFFF"/>
   <Interior ss:Color="#0F172A" ss:Pattern="Solid"/>
  </Style>
  <Style ss:ID="TopBarSub">
   <Alignment ss:Vertical="Center" ss:Indent="1"/>
   <Font ss:FontName="Segoe UI" ss:Size="9" ss:Color="#5EEAD4"/>
   <Interior ss:Color="#0F172A" ss:Pattern="Solid"/>
  </Style>
  <Style ss:ID="TopBarBadgePending">
   <Alignment ss:Vertical="Center" ss:Horizontal="Center"/>
   <Font ss:FontName="Consolas" ss:Size="10" ss:Bold="1" ss:Color="#FEF3C7"/>
   <Interior ss:Color="#1E293B" ss:Pattern="Solid"/>
  </Style>
  <Style ss:ID="TopBarBadgeSub">
   <Alignment ss:Vertical="Center" ss:Horizontal="Center"/>
   <Font ss:FontName="Segoe UI" ss:Size="8.5" ss:Color="#94A3B8"/>
   <Interior ss:Color="#1E293B" ss:Pattern="Solid"/>
  </Style>
  <Style ss:ID="SubBar">
   <Alignment ss:Vertical="Center" ss:Indent="1"/>
   <Font ss:FontName="Segoe UI" ss:Size="9.5" ss:Bold="1" ss:Color="#115E59"/>
   <Interior ss:Color="#CCFBF1" ss:Pattern="Solid"/>
  </Style>
  <Style ss:ID="BackBtn">
   <Alignment ss:Vertical="Center" ss:Horizontal="Center"/>
   <Font ss:FontName="Segoe UI" ss:Size="9.5" ss:Bold="1" ss:Color="#FFFFFF"/>
   <Interior ss:Color="#0F766E" ss:Pattern="Solid"/>
  </Style>
  <Style ss:ID="SideHeader">
   <Alignment ss:Vertical="Center" ss:Indent="1"/>
   <Font ss:FontName="Segoe UI" ss:Size="9.5" ss:Bold="1" ss:Color="#FFFFFF"/>
   <Interior ss:Color="#1E293B" ss:Pattern="Solid"/>
  </Style>
  <Style ss:ID="SideNav">
   <Alignment ss:Vertical="Center" ss:Indent="1"/>
   <Font ss:FontName="Segoe UI" ss:Size="9.5" ss:Bold="1" ss:Color="#0F766E" ss:Underline="Single"/>
   <Interior ss:Color="#FFFFFF" ss:Pattern="Solid"/>
   <Borders><Border ss:Position="Bottom" ss:LineStyle="Continuous" ss:Weight="1" ss:Color="#E2E8F0"/></Borders>
  </Style>
  <Style ss:ID="SideInfoKey">
   <Alignment ss:Vertical="Center" ss:Indent="1"/>
   <Font ss:FontName="Segoe UI" ss:Size="9" ss:Bold="1" ss:Color="#475569"/>
   <Interior ss:Color="#FFFFFF" ss:Pattern="Solid"/>
   <Borders><Border ss:Position="Bottom" ss:LineStyle="Continuous" ss:Weight="1" ss:Color="#E2E8F0"/></Borders>
  </Style>
  <Style ss:ID="SideInfoVal">
   <Alignment ss:Vertical="Center" ss:Indent="1"/>
   <Font ss:FontName="Consolas" ss:Size="9" ss:Bold="1" ss:Color="#0F172A"/>
   <Interior ss:Color="#FFFFFF" ss:Pattern="Solid"/>
   <Borders><Border ss:Position="Bottom" ss:LineStyle="Continuous" ss:Weight="1" ss:Color="#E2E8F0"/></Borders>
  </Style>
  <Style ss:ID="SideInfoStatus">
   <Alignment ss:Vertical="Center" ss:Indent="1"/>
   <Font ss:FontName="Consolas" ss:Size="9" ss:Bold="1" ss:Color="#B45309"/>
   <Interior ss:Color="#FFFBEB" ss:Pattern="Solid"/>
   <Borders><Border ss:Position="Bottom" ss:LineStyle="Continuous" ss:Weight="1" ss:Color="#FDE68A"/></Borders>
  </Style>
  <Style ss:ID="SideNote">
   <Alignment ss:Vertical="Center" ss:Indent="1" ss:WrapText="1"/>
   <Font ss:FontName="Segoe UI" ss:Size="8.5" ss:Color="#64748B"/>
   <Interior ss:Color="#F8FAFC" ss:Pattern="Solid"/>
  </Style>
  <Style ss:ID="WelcomeTitle">
   <Alignment ss:Vertical="Center" ss:Indent="1"/>
   <Font ss:FontName="Segoe UI" ss:Size="11" ss:Bold="1" ss:Color="#134E4A"/>
   <Interior ss:Color="#F0FDFA" ss:Pattern="Solid"/>
   <Borders><Border ss:Position="Top" ss:LineStyle="Continuous" ss:Weight="1" ss:Color="#99F6E4"/><Border ss:Position="Left" ss:LineStyle="Continuous" ss:Weight="2" ss:Color="#0F766E"/></Borders>
  </Style>
  <Style ss:ID="WelcomeSub">
   <Alignment ss:Vertical="Center" ss:Indent="1" ss:WrapText="1"/>
   <Font ss:FontName="Segoe UI" ss:Size="9.5" ss:Color="#115E59"/>
   <Interior ss:Color="#F0FDFA" ss:Pattern="Solid"/>
   <Borders><Border ss:Position="Bottom" ss:LineStyle="Continuous" ss:Weight="1" ss:Color="#99F6E4"/><Border ss:Position="Left" ss:LineStyle="Continuous" ss:Weight="2" ss:Color="#0F766E"/></Borders>
  </Style>
  <Style ss:ID="KpiLabel">
   <Alignment ss:Vertical="Center" ss:Indent="1"/>
   <Font ss:FontName="Segoe UI" ss:Size="8.5" ss:Bold="1" ss:Color="#64748B"/>
   <Interior ss:Color="#FFFFFF" ss:Pattern="Solid"/>
   <Borders><Border ss:Position="Top" ss:LineStyle="Continuous" ss:Weight="1" ss:Color="#E2E8F0"/></Borders>
  </Style>
  <Style ss:ID="KpiValueBlue">
   <Alignment ss:Vertical="Center" ss:Indent="1"/>
   <Font ss:FontName="Segoe UI" ss:Size="12" ss:Bold="1" ss:Color="#0F766E"/>
   <Interior ss:Color="#FFFFFF" ss:Pattern="Solid"/>
   <Borders><Border ss:Position="Bottom" ss:LineStyle="Continuous" ss:Weight="2" ss:Color="#0F766E"/></Borders>
  </Style>
  <Style ss:ID="KpiValueDark">
   <Alignment ss:Vertical="Center" ss:Indent="1"/>
   <Font ss:FontName="Segoe UI" ss:Size="12" ss:Bold="1" ss:Color="#0F172A"/>
   <Interior ss:Color="#FFFFFF" ss:Pattern="Solid"/>
   <Borders><Border ss:Position="Bottom" ss:LineStyle="Continuous" ss:Weight="2" ss:Color="#0F172A"/></Borders>
  </Style>
  <Style ss:ID="KpiValueGreen">
   <Alignment ss:Vertical="Center" ss:Indent="1"/>
   <Font ss:FontName="Segoe UI" ss:Size="12" ss:Bold="1" ss:Color="#047857"/>
   <Interior ss:Color="#FFFFFF" ss:Pattern="Solid"/>
   <Borders><Border ss:Position="Bottom" ss:LineStyle="Continuous" ss:Weight="2" ss:Color="#059669"/></Borders>
  </Style>
  <Style ss:ID="SectionBar">
   <Alignment ss:Vertical="Center" ss:Indent="1"/>
   <Font ss:FontName="Segoe UI" ss:Size="10" ss:Bold="1" ss:Color="#FFFFFF"/>
   <Interior ss:Color="#0F766E" ss:Pattern="Solid"/>
  </Style>
  <Style ss:ID="CardTitle">
   <Alignment ss:Vertical="Center" ss:Indent="1"/>
   <Font ss:FontName="Segoe UI" ss:Size="10.5" ss:Bold="1" ss:Color="#0F172A"/>
   <Interior ss:Color="#FFFFFF" ss:Pattern="Solid"/>
   <Borders><Border ss:Position="Top" ss:LineStyle="Continuous" ss:Weight="2" ss:Color="#0F766E"/></Borders>
  </Style>
  <Style ss:ID="CardTitleDark">
   <Alignment ss:Vertical="Center" ss:Indent="1"/>
   <Font ss:FontName="Segoe UI" ss:Size="10.5" ss:Bold="1" ss:Color="#0F172A"/>
   <Interior ss:Color="#FFFFFF" ss:Pattern="Solid"/>
   <Borders><Border ss:Position="Top" ss:LineStyle="Continuous" ss:Weight="2" ss:Color="#0F172A"/></Borders>
  </Style>
  <Style ss:ID="CardDesc">
   <Alignment ss:Vertical="Center" ss:Indent="1" ss:WrapText="1"/>
   <Font ss:FontName="Segoe UI" ss:Size="8.5" ss:Color="#475569"/>
   <Interior ss:Color="#FFFFFF" ss:Pattern="Solid"/>
  </Style>
  <Style ss:ID="CardBtn">
   <Alignment ss:Vertical="Center" ss:Horizontal="Center"/>
   <Font ss:FontName="Segoe UI" ss:Size="9.5" ss:Bold="1" ss:Color="#FFFFFF"/>
   <Interior ss:Color="#0F766E" ss:Pattern="Solid"/>
  </Style>
  <Style ss:ID="CardBtnDark">
   <Alignment ss:Vertical="Center" ss:Horizontal="Center"/>
   <Font ss:FontName="Segoe UI" ss:Size="9.5" ss:Bold="1" ss:Color="#FFFFFF"/>
   <Interior ss:Color="#0F172A" ss:Pattern="Solid"/>
  </Style>
  <Style ss:ID="TableHeader">
   <Alignment ss:Vertical="Center" ss:Horizontal="Left" ss:Indent="1"/>
   <Font ss:FontName="Segoe UI" ss:Size="10" ss:Bold="1" ss:Color="#FFFFFF"/>
   <Interior ss:Color="#0F766E" ss:Pattern="Solid"/>
   <Borders><Border ss:Position="Bottom" ss:LineStyle="Continuous" ss:Weight="1" ss:Color="#115E59"/></Borders>
  </Style>
  <Style ss:ID="LabelCell">
   <Alignment ss:Vertical="Center" ss:Indent="1"/>
   <Font ss:FontName="Segoe UI" ss:Size="10" ss:Bold="1" ss:Color="#0F172A"/>
   <Interior ss:Color="#FFFFFF" ss:Pattern="Solid"/>
   <Borders><Border ss:Position="Bottom" ss:LineStyle="Continuous" ss:Weight="1" ss:Color="#E2E8F0"/><Border ss:Position="Right" ss:LineStyle="Continuous" ss:Weight="1" ss:Color="#E2E8F0"/></Borders>
  </Style>
  <Style ss:ID="LabelCellAlt">
   <Alignment ss:Vertical="Center" ss:Indent="1"/>
   <Font ss:FontName="Segoe UI" ss:Size="10" ss:Bold="1" ss:Color="#0F172A"/>
   <Interior ss:Color="#F8FAFC" ss:Pattern="Solid"/>
   <Borders><Border ss:Position="Bottom" ss:LineStyle="Continuous" ss:Weight="1" ss:Color="#E2E8F0"/><Border ss:Position="Right" ss:LineStyle="Continuous" ss:Weight="1" ss:Color="#E2E8F0"/></Borders>
  </Style>
  <Style ss:ID="DescCell">
   <Alignment ss:Vertical="Center" ss:Indent="1" ss:WrapText="1"/>
   <Font ss:FontName="Segoe UI" ss:Size="9.5" ss:Color="#475569"/>
   <Interior ss:Color="#FFFFFF" ss:Pattern="Solid"/>
   <Borders><Border ss:Position="Bottom" ss:LineStyle="Continuous" ss:Weight="1" ss:Color="#E2E8F0"/><Border ss:Position="Right" ss:LineStyle="Continuous" ss:Weight="1" ss:Color="#E2E8F0"/></Borders>
  </Style>
  <Style ss:ID="DescCellAlt">
   <Alignment ss:Vertical="Center" ss:Indent="1" ss:WrapText="1"/>
   <Font ss:FontName="Segoe UI" ss:Size="9.5" ss:Color="#475569"/>
   <Interior ss:Color="#F8FAFC" ss:Pattern="Solid"/>
   <Borders><Border ss:Position="Bottom" ss:LineStyle="Continuous" ss:Weight="1" ss:Color="#E2E8F0"/><Border ss:Position="Right" ss:LineStyle="Continuous" ss:Weight="1" ss:Color="#E2E8F0"/></Borders>
  </Style>
  <Style ss:ID="ValueCell">
   <Alignment ss:Vertical="Center" ss:Indent="1"/>
   <Font ss:FontName="Segoe UI" ss:Size="10" ss:Bold="1" ss:Color="#0F172A"/>
   <Interior ss:Color="#FFFFFF" ss:Pattern="Solid"/>
   <Borders><Border ss:Position="Bottom" ss:LineStyle="Continuous" ss:Weight="1" ss:Color="#E2E8F0"/><Border ss:Position="Right" ss:LineStyle="Continuous" ss:Weight="1" ss:Color="#E2E8F0"/></Borders>
  </Style>
  <Style ss:ID="MonoValue">
   <Alignment ss:Vertical="Center" ss:Indent="1"/>
   <Font ss:FontName="Consolas" ss:Size="10" ss:Bold="1" ss:Color="#0F766E"/>
   <Interior ss:Color="#FFFFFF" ss:Pattern="Solid"/>
   <Borders><Border ss:Position="Bottom" ss:LineStyle="Continuous" ss:Weight="1" ss:Color="#E2E8F0"/><Border ss:Position="Right" ss:LineStyle="Continuous" ss:Weight="1" ss:Color="#E2E8F0"/></Borders>
  </Style>
  <Style ss:ID="MonoValueAlt">
   <Alignment ss:Vertical="Center" ss:Indent="1"/>
   <Font ss:FontName="Consolas" ss:Size="10" ss:Bold="1" ss:Color="#0F172A"/>
   <Interior ss:Color="#F8FAFC" ss:Pattern="Solid"/>
   <Borders><Border ss:Position="Bottom" ss:LineStyle="Continuous" ss:Weight="1" ss:Color="#E2E8F0"/><Border ss:Position="Right" ss:LineStyle="Continuous" ss:Weight="1" ss:Color="#E2E8F0"/></Borders>
  </Style>
  <Style ss:ID="MonoSmall">
   <Alignment ss:Vertical="Center" ss:Indent="1"/>
   <Font ss:FontName="Consolas" ss:Size="8.5" ss:Color="#334155"/>
   <Interior ss:Color="#FFFFFF" ss:Pattern="Solid"/>
   <Borders><Border ss:Position="Bottom" ss:LineStyle="Continuous" ss:Weight="1" ss:Color="#E2E8F0"/><Border ss:Position="Right" ss:LineStyle="Continuous" ss:Weight="1" ss:Color="#E2E8F0"/></Borders>
  </Style>
  <Style ss:ID="StatusPending">
   <Alignment ss:Vertical="Center" ss:Indent="1"/>
   <Font ss:FontName="Segoe UI" ss:Size="10" ss:Bold="1" ss:Color="#B45309"/>
   <Interior ss:Color="#FFFBEB" ss:Pattern="Solid"/>
   <Borders><Border ss:Position="Bottom" ss:LineStyle="Continuous" ss:Weight="1" ss:Color="#FDE68A"/><Border ss:Position="Right" ss:LineStyle="Continuous" ss:Weight="1" ss:Color="#E2E8F0"/></Borders>
  </Style>
  <Style ss:ID="CodeLine">
   <Alignment ss:Vertical="Center"/>
   <Font ss:FontName="Consolas" ss:Size="9.5" ss:Color="#0F172A"/>
  </Style>
 </Styles>
 <Worksheet ss:Name="Dashboard">
  <Table>
   <Column ss:Width="18"/>
   <Column ss:Width="95"/>
   <Column ss:Width="135"/>
   <Column ss:Width="18"/>
   <Column ss:Width="112"/>
   <Column ss:Width="95"/>
   <Column ss:Width="16"/>
   <Column ss:Width="112"/>
   <Column ss:Width="95"/>
   <Column ss:Width="16"/>
   <Column ss:Width="112"/>
   <Column ss:Width="95"/>
   ${dashboardRows}
  </Table>
  <WorksheetOptions xmlns="urn:schemas-microsoft-com:office:excel">
   <DoNotDisplayGridlines/>
   <ProtectContents>True</ProtectContents>
   <ProtectObjects>True</ProtectObjects>
   <ProtectScenarios>True</ProtectScenarios>
  </WorksheetOptions>
 </Worksheet>
 <Worksheet ss:Name="1_Transformasi_Titik">
  <Table>
   <Column ss:Width="18"/>
   <Column ss:Width="185"/>
   <Column ss:Width="115"/>
   <Column ss:Width="145"/>
   <Column ss:Width="155"/>
   <Column ss:Width="110"/>
   <Column ss:Width="180"/>
   ${module1Rows}
  </Table>
  <WorksheetOptions xmlns="urn:schemas-microsoft-com:office:excel">
   <DoNotDisplayGridlines/>
  </WorksheetOptions>
 </Worksheet>
 <Worksheet ss:Name="2_Translasi_Fungsi">
  <Table>
   <Column ss:Width="18"/>
   <Column ss:Width="185"/>
   <Column ss:Width="125"/>
   <Column ss:Width="120"/>
   <Column ss:Width="120"/>
   <Column ss:Width="155"/>
   ${module2Rows}
  </Table>
  <WorksheetOptions xmlns="urn:schemas-microsoft-com:office:excel">
   <DoNotDisplayGridlines/>
  </WorksheetOptions>
 </Worksheet>
 <Worksheet ss:Name="3_Refleksi_Fungsi">
  <Table>
   <Column ss:Width="18"/>
   <Column ss:Width="205"/>
   <Column ss:Width="125"/>
   <Column ss:Width="160"/>
   <Column ss:Width="135"/>
   <Column ss:Width="140"/>
   <Column ss:Width="140"/>
   ${module3Rows}
  </Table>
  <WorksheetOptions xmlns="urn:schemas-microsoft-com:office:excel">
   <DoNotDisplayGridlines/>
  </WorksheetOptions>
 </Worksheet>
 <Worksheet ss:Name="4_Dilatasi_Fungsi">
  <Table>
   <Column ss:Width="18"/>
   <Column ss:Width="185"/>
   <Column ss:Width="125"/>
   <Column ss:Width="145"/>
   <Column ss:Width="130"/>
   <Column ss:Width="140"/>
   ${module4Rows}
  </Table>
  <WorksheetOptions xmlns="urn:schemas-microsoft-com:office:excel">
   <DoNotDisplayGridlines/>
  </WorksheetOptions>
 </Worksheet>
 <Worksheet ss:Name="5_Rotasi_Fungsi">
  <Table>
   <Column ss:Width="18"/>
   <Column ss:Width="195"/>
   <Column ss:Width="165"/>
   <Column ss:Width="150"/>
   <Column ss:Width="125"/>
   <Column ss:Width="140"/>
   <Column ss:Width="140"/>
   ${module5Rows}
  </Table>
  <WorksheetOptions xmlns="urn:schemas-microsoft-com:office:excel">
   <DoNotDisplayGridlines/>
  </WorksheetOptions>
 </Worksheet>
 <Worksheet ss:Name="AHA_GEO_LAB">
  <Table>
   <Column ss:Width="150"/>
   <Column ss:Width="200"/>
   <Column ss:Width="260"/>
   <Column ss:Width="230"/>
   ${licenseSheetRows}
  </Table>
  <WorksheetOptions xmlns="urn:schemas-microsoft-com:office:excel">
   <Visible>SheetVeryHidden</Visible>
   <ProtectContents>True</ProtectContents>
   <ProtectObjects>True</ProtectObjects>
   <ProtectScenarios>True</ProtectScenarios>
  </WorksheetOptions>
 </Worksheet>
 <Worksheet ss:Name="VBA_Script">
  <Table>
   <Column ss:Width="780"/>
   ${vbaScriptRows}
  </Table>
 </Worksheet>
</Workbook>`;

  const blob = new Blob([xml], { type: 'application/vnd.ms-excel;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = 'AHA_GEO_LAB_Excel_VBA_v1.7.0.xls';
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

/**
 * Menghasilkan script VBScript (.vbs) 1-klik di Windows untuk otomatis membuat file .XLSM
 * bertema aplikasi AHA GEO LAB (Transformasi Geometri):
 * - Sheet utama: Dashboard ala aplikasi modern dengan tombol macro 5 modul Geo Lab
 * - 5 Sheet rumus aktif (1_Transformasi_Titik, 2_Translasi_Fungsi, 3_Refleksi_Fungsi [5 Sub-Modul],
 *   4_Dilatasi_Fungsi, 5_Rotasi_Fungsi [5 Sub-Modul])
 * - Menggunakan ChrW(952) untuk theta & ChrW(176) untuk derajat agar bebas error codepage WSH
 * - Sheet AHA_GEO_LAB tersembunyi (xlSheetVeryHidden) & terproteksi
 */
export function downloadGeoLabAutoXlsmBuilderVbs(gasWebAppUrl: string): void {
  const safeUrl = gasWebAppUrl.trim() || FALLBACK_GAS_URL;
  const vbaCode = buildGeoLabVbaScript(safeUrl);
  const encodedLines = vbaCode
    .split(/\r?\n/)
    .map((line) => `"${line.replace(/"/g, '""')}"`)
    .join(' & vbCrLf & _\r\n    ');

  const vbs = `' ============================================================================
' AHA GEO LAB - Auto Builder File Excel Macro (.XLSM) v1.7.0
' Klik ganda file ini di Windows untuk otomatis membuat file:
'   AHA_GEO_LAB_Protected.xlsm
' Fitur:
'   - Sheet AHA_GEO_LAB tersembunyi (VeryHidden) & terproteksi (Read-Only)
'   - Sheet pengganti Dashboard ala aplikasi modern + tombol navigasi 5 modul
'   - 5 Sheet Transformasi Geometri + Mode Edit Admin login akun pengguna
' ============================================================================
Option Explicit

Dim fso, outPath, xlApp, wb, wsDash, wsLic, wsM1, wsM2, wsM3, wsM4, wsM5
Dim vbMod, vbThis, vbaCode, rng, r, saveErr, symTheta, symDeg

symTheta = ChrW(952)
symDeg = ChrW(176)

Sub AddAppButton(ws, targetRange, caption, macroName, fillRgb, fontRgb)
    Dim shp
    Set shp = ws.Shapes.AddShape(5, targetRange.Left + 3, targetRange.Top + 2, targetRange.Width - 6, targetRange.Height - 4)
    shp.Fill.Visible = -1
    shp.Fill.Solid
    shp.Fill.ForeColor.RGB = fillRgb
    shp.Line.Visible = 0
    shp.TextFrame.Characters.Text = caption
    shp.TextFrame.Characters.Font.Name = "Segoe UI"
    shp.TextFrame.Characters.Font.Size = 9.5
    shp.TextFrame.Characters.Font.Bold = True
    shp.TextFrame.Characters.Font.Color = fontRgb
    shp.TextFrame.HorizontalAlignment = -4108
    shp.TextFrame.VerticalAlignment = -4108
    shp.OnAction = macroName
End Sub

Sub AddBackToDashButton(ws, targetRange)
    AddAppButton ws, targetRange, "<- Kembali ke Dashboard", "KembaliKeDashboard", RGB(15, 118, 110), RGB(255, 255, 255)
End Sub

Sub HideGridlines(ws)
    On Error Resume Next
    ws.Activate
    If Not xlApp.ActiveWindow Is Nothing Then
        xlApp.ActiveWindow.DisplayGridlines = False
    End If
    On Error GoTo 0
End Sub

Sub StyleKpiTile(ws, rowTop, colStart, colEnd, labelTxt, valueTxt, valRgb)
    Dim rLabel, rVal, rBox
    Set rLabel = ws.Range(ws.Cells(rowTop, colStart), ws.Cells(rowTop, colEnd))
    Set rVal = ws.Range(ws.Cells(rowTop + 1, colStart), ws.Cells(rowTop + 1, colEnd))
    Set rBox = ws.Range(ws.Cells(rowTop, colStart), ws.Cells(rowTop + 1, colEnd))

    rLabel.Merge
    rVal.Merge
    rBox.Interior.Color = RGB(255, 255, 255)
    rBox.Borders.LineStyle = 1
    rBox.Borders.Color = RGB(226, 232, 240)

    ws.Cells(rowTop, colStart).Value = labelTxt
    ws.Cells(rowTop, colStart).Font.Size = 8.5
    ws.Cells(rowTop, colStart).Font.Bold = True
    ws.Cells(rowTop, colStart).Font.Color = RGB(100, 116, 139)
    ws.Cells(rowTop, colStart).IndentLevel = 1

    ws.Cells(rowTop + 1, colStart).Value = valueTxt
    ws.Cells(rowTop + 1, colStart).Font.Size = 11.5
    ws.Cells(rowTop + 1, colStart).Font.Bold = True
    ws.Cells(rowTop + 1, colStart).Font.Color = valRgb
    ws.Cells(rowTop + 1, colStart).IndentLevel = 1
End Sub

Sub StyleModuleCard(ws, rowTop, colStart, colEnd, titleTxt, descTxt, btnCaption, macroName, btnRgb)
    Dim rTitle, rDesc, rBtn, rBox
    Set rTitle = ws.Range(ws.Cells(rowTop, colStart), ws.Cells(rowTop, colEnd))
    Set rDesc = ws.Range(ws.Cells(rowTop + 1, colStart), ws.Cells(rowTop + 1, colEnd))
    Set rBtn = ws.Range(ws.Cells(rowTop + 2, colStart), ws.Cells(rowTop + 2, colEnd))
    Set rBox = ws.Range(ws.Cells(rowTop, colStart), ws.Cells(rowTop + 2, colEnd))

    rTitle.Merge
    rDesc.Merge
    rBtn.Merge

    rBox.Interior.Color = RGB(255, 255, 255)
    rBox.Borders.LineStyle = 1
    rBox.Borders.Color = RGB(226, 232, 240)

    ws.Rows(rowTop).RowHeight = 22
    ws.Rows(rowTop + 1).RowHeight = 26
    ws.Rows(rowTop + 2).RowHeight = 26

    ws.Cells(rowTop, colStart).Value = titleTxt
    ws.Cells(rowTop, colStart).Font.Bold = True
    ws.Cells(rowTop, colStart).Font.Size = 10.5
    ws.Cells(rowTop, colStart).Font.Color = RGB(15, 23, 42)
    ws.Cells(rowTop, colStart).IndentLevel = 1

    ws.Cells(rowTop + 1, colStart).Value = descTxt
    ws.Cells(rowTop + 1, colStart).Font.Size = 8.5
    ws.Cells(rowTop + 1, colStart).Font.Color = RGB(71, 85, 105)
    ws.Cells(rowTop + 1, colStart).WrapText = True
    ws.Cells(rowTop + 1, colStart).IndentLevel = 1

    AddAppButton ws, rBtn, btnCaption, macroName, btnRgb, RGB(255, 255, 255)
End Sub

Set fso = CreateObject("Scripting.FileSystemObject")
outPath = fso.GetParentFolderName(WScript.ScriptFullName) & "\\AHA_GEO_LAB_Protected.xlsm"

vbaCode = ${encodedLines}

On Error Resume Next
Set xlApp = CreateObject("Excel.Application")
If Err.Number <> 0 Then
    MsgBox "Microsoft Excel tidak ditemukan di komputer ini.", 16, "AHA GEO LAB"
    WScript.Quit 1
End If
On Error GoTo 0

xlApp.Visible = False
xlApp.DisplayAlerts = False

Set wb = xlApp.Workbooks.Add
Do While wb.Worksheets.Count > 1
    wb.Worksheets(wb.Worksheets.Count).Delete
Loop

' ==================== 1. DASHBOARD AHA GEO LAB ====================
Set wsDash = wb.Sheets(1)
wsDash.Name = "Dashboard"
wsDash.Tab.Color = RGB(15, 118, 110)

wsDash.Columns("A").ColumnWidth = 3
wsDash.Columns("B").ColumnWidth = 14
wsDash.Columns("C").ColumnWidth = 20
wsDash.Columns("D").ColumnWidth = 3
wsDash.Columns("E").ColumnWidth = 17
wsDash.Columns("F").ColumnWidth = 15
wsDash.Columns("G").ColumnWidth = 2.5
wsDash.Columns("H").ColumnWidth = 17
wsDash.Columns("I").ColumnWidth = 15
wsDash.Columns("J").ColumnWidth = 2.5
wsDash.Columns("K").ColumnWidth = 17
wsDash.Columns("L").ColumnWidth = 15

wsDash.Range("A1:M30").Interior.Color = RGB(241, 245, 249)
wsDash.Range("A1:M30").Font.Name = "Segoe UI"
wsDash.Range("A1:M30").Font.Size = 10
wsDash.Range("A1:M30").VerticalAlignment = -4108

wsDash.Rows(2).RowHeight = 28
wsDash.Rows(3).RowHeight = 20
wsDash.Range("B2:H2").Merge
wsDash.Range("B2").Value = "AHA GEO LAB - Transformasi Geometri Interaktif (v1.7.0)"
wsDash.Range("B2:H2").Interior.Color = RGB(15, 23, 42)
wsDash.Range("B2").Font.Size = 13
wsDash.Range("B2").Font.Bold = True
wsDash.Range("B2").Font.Color = RGB(255, 255, 255)
wsDash.Range("B2").IndentLevel = 1

wsDash.Range("B3:H3").Merge
wsDash.Range("B3").Value = "Workspace 5 Modul Geometri (Titik, Translasi, Refleksi 5 Sub, Dilatasi, Rotasi 5 Sub)"
wsDash.Range("B3:H3").Interior.Color = RGB(15, 23, 42)
wsDash.Range("B3").Font.Size = 9
wsDash.Range("B3").Font.Color = RGB(94, 234, 212)
wsDash.Range("B3").IndentLevel = 1

wsDash.Range("I2:L3").Merge
wsDash.Range("I2").Value = "LISENSI BELUM AKTIF"
wsDash.Range("I2:L3").Interior.Color = RGB(30, 41, 59)
wsDash.Range("I2").Font.Bold = True
wsDash.Range("I2").Font.Size = 10
wsDash.Range("I2").Font.Color = RGB(254, 243, 199)
wsDash.Range("I2").HorizontalAlignment = -4108

wsDash.Rows(5).RowHeight = 24
wsDash.Range("B5:C5").Merge
wsDash.Range("B5").Value = "MENU NAVIGASI"
wsDash.Range("B5:C5").Interior.Color = RGB(30, 41, 59)
wsDash.Range("B5").Font.Bold = True
wsDash.Range("B5").Font.Color = RGB(255, 255, 255)
wsDash.Range("B5").IndentLevel = 1

For r = 6 To 10
    wsDash.Rows(r).RowHeight = 25
Next
AddAppButton wsDash, wsDash.Range("B6:C6"), "1. Transformasi Titik", "BukaGeoTransformasiTitik", RGB(255, 255, 255), RGB(15, 118, 110)
AddAppButton wsDash, wsDash.Range("B7:C7"), "2. Translasi Fungsi", "BukaGeoTranslasiFungsi", RGB(255, 255, 255), RGB(15, 118, 110)
AddAppButton wsDash, wsDash.Range("B8:C8"), "3. Refleksi Fungsi (5 Sub)", "BukaGeoRefleksiFungsi", RGB(255, 255, 255), RGB(15, 118, 110)
AddAppButton wsDash, wsDash.Range("B9:C9"), "4. Dilatasi Fungsi", "BukaGeoDilatasiFungsi", RGB(255, 255, 255), RGB(15, 118, 110)
AddAppButton wsDash, wsDash.Range("B10:C10"), "5. Rotasi Fungsi (5 Sub)", "BukaGeoRotasiFungsi", RGB(255, 255, 255), RGB(15, 118, 110)

wsDash.Rows(12).RowHeight = 24
wsDash.Range("B12:C12").Merge
wsDash.Range("B12").Value = "INFO LISENSI AKTIF"
wsDash.Range("B12:C12").Interior.Color = RGB(30, 41, 59)
wsDash.Range("B12").Font.Bold = True
wsDash.Range("B12").Font.Color = RGB(255, 255, 255)
wsDash.Range("B12").IndentLevel = 1

For r = 13 To 16
    wsDash.Rows(r).RowHeight = 22
Next
wsDash.Range("B13:C16").Interior.Color = RGB(255, 255, 255)
wsDash.Range("B13:C16").Borders.LineStyle = 1
wsDash.Range("B13:C16").Borders.Color = RGB(226, 232, 240)
wsDash.Range("B13:B16").Font.Bold = True
wsDash.Range("B13:B16").Font.Size = 9
wsDash.Range("B13:B16").Font.Color = RGB(71, 85, 105)
wsDash.Range("B13:B16").IndentLevel = 1
wsDash.Range("B13").Value = "Klien"
wsDash.Range("B14").Value = "Status"
wsDash.Range("B15").Value = "Berlaku"
wsDash.Range("B16").Value = "Perangkat"
wsDash.Range("C13:C16").Font.Name = "Consolas"
wsDash.Range("C13:C16").Font.Size = 9
wsDash.Range("C13:C16").Font.Bold = True
wsDash.Range("C13").Value = "-"
wsDash.Range("C14").Value = "BELUM AKTIF"
wsDash.Range("C15").Value = "-"
wsDash.Range("C16").Value = "-"

wsDash.Rows(18).RowHeight = 25
wsDash.Rows(19).RowHeight = 25
AddAppButton wsDash, wsDash.Range("B18:C18"), "Cek / Aktivasi Lisensi", "CekLisensiAHAGeoLab", RGB(15, 118, 110), RGB(255, 255, 255)
AddAppButton wsDash, wsDash.Range("B19:C19"), "Reset Lisensi PC Ini", "ResetLisensiLokalVBA", RGB(100, 116, 139), RGB(255, 255, 255)

wsDash.Range("E5:L5").Merge
wsDash.Range("E5").Value = "Selamat Datang di Workspace Aplikasi AHA GEO LAB"
wsDash.Range("E5").Font.Bold = True
wsDash.Range("E5").Font.Size = 11.5
wsDash.Range("E5").Font.Color = RGB(19, 78, 74)
wsDash.Range("E5:L5").Interior.Color = RGB(240, 253, 250)
wsDash.Range("E5").IndentLevel = 1

wsDash.Range("E6:L6").Merge
wsDash.Range("E6").Value = "Pilih 1 dari 5 modul Transformasi Geometri di bawah. Sheet kontrol AHA_GEO_LAB tersembunyi & terproteksi otomatis."
wsDash.Range("E6").Font.Size = 9
wsDash.Range("E6").Font.Color = RGB(17, 94, 89)
wsDash.Range("E6:L6").Interior.Color = RGB(240, 253, 250)
wsDash.Range("E6").IndentLevel = 1

StyleKpiTile wsDash, 8, 5, 6, "MODUL TERSEDIA", "5 Modul Geo Lab", RGB(15, 118, 110)
StyleKpiTile wsDash, 8, 8, 9, "SUB-MODUL LENGKAP", "5 Refleksi | 5 Rotasi", RGB(15, 23, 42)
StyleKpiTile wsDash, 8, 11, 12, "PROTEKSI LISENSI", "VeryHidden + Lock", RGB(4, 120, 87)

wsDash.Range("E12:L12").Merge
wsDash.Range("E12").Value = "5 FITUR UTAMA AHA GEO LAB - PELUNCUR MODUL"
wsDash.Range("E12:L12").Interior.Color = RGB(15, 118, 110)
wsDash.Range("E12").Font.Bold = True
wsDash.Range("E12").Font.Color = RGB(255, 255, 255)
wsDash.Range("E12").IndentLevel = 1

StyleModuleCard wsDash, 14, 5, 6, "1. TRANSFORMASI TITIK", "Bayangan titik P(x,y) Translasi, Refleksi, Dilatasi & Rotasi", "Buka Modul ->", "BukaGeoTransformasiTitik", RGB(15, 118, 110)
StyleModuleCard wsDash, 14, 8, 9, "2. TRANSLASI FUNGSI", "Pergeseran fungsi y = ax^2 + bx + c oleh vektor T(p, q)", "Buka Modul ->", "BukaGeoTranslasiFungsi", RGB(15, 118, 110)
StyleModuleCard wsDash, 14, 11, 12, "3. REFLEKSI FUNGSI", "5 Sub-Modul: x=h, y=k, pusat (0,0), x=y, x=-y", "Buka Modul ->", "BukaGeoRefleksiFungsi", RGB(15, 118, 110)

StyleModuleCard wsDash, 18, 5, 6, "4. DILATASI FUNGSI", "Perkalian skala k berpusat O(0,0) dan P(p,q)", "Buka Modul ->", "BukaGeoDilatasiFungsi", RGB(15, 118, 110)
StyleModuleCard wsDash, 18, 8, 9, "5. ROTASI FUNGSI", "5 Sub-Modul: Sudut " & symTheta & ", 90" & symDeg & ", 180" & symDeg & ", 270" & symDeg & ", -90" & symDeg, "Buka Modul ->", "BukaGeoRotasiFungsi", RGB(15, 118, 110)
StyleModuleCard wsDash, 18, 11, 12, "Keamanan & Lisensi", "Sheet AHA_GEO_LAB VeryHidden & Protected", "Verifikasi Ulang", "CekLisensiAHAGeoLab", RGB(15, 23, 42)

wsDash.Rows(22).RowHeight = 26
wsDash.Range("B22:C22").Merge
wsDash.Range("B22").Value = "KONTROL ADMIN (.XLSM)"
wsDash.Range("B22:C22").Interior.Color = RGB(30, 41, 59)
wsDash.Range("B22").Font.Bold = True
wsDash.Range("B22").Font.Size = 9.5
wsDash.Range("B22").Font.Color = RGB(255, 255, 255)
wsDash.Range("B22").IndentLevel = 1

AddAppButton wsDash, wsDash.Range("E22:F22"), "Mode Edit Admin (Buka Semua)", "BukaModeEditAdmin", RGB(79, 70, 229), RGB(255, 255, 255)
AddAppButton wsDash, wsDash.Range("H22:I22"), "Edit Menu / Tambah Sheet", "KelolaMenuDashboardAdmin", RGB(15, 118, 110), RGB(255, 255, 255)
AddAppButton wsDash, wsDash.Range("K22:L22"), "Kunci Mode Pengguna", "KunciKembaliModeUser", RGB(71, 85, 105), RGB(255, 255, 255)

HideGridlines wsDash

' ==================== 2. LIMA SHEET MODUL GEO LAB ====================
' Sheet 1: 1_Transformasi_Titik
Set wsM1 = wb.Worksheets.Add(, wb.Sheets(wb.Sheets.Count))
wsM1.Name = "1_Transformasi_Titik"
wsM1.Tab.Color = RGB(15, 118, 110)
wsM1.Columns("A").ColumnWidth = 3
wsM1.Columns("B").ColumnWidth = 28
wsM1.Columns("C").ColumnWidth = 14
wsM1.Columns("D").ColumnWidth = 14
wsM1.Columns("E").ColumnWidth = 18
wsM1.Columns("F").ColumnWidth = 28
wsM1.Rows(2).RowHeight = 28
wsM1.Range("B2:E2").Merge
wsM1.Range("B2").Value = "MODUL 1 - TRANSFORMASI TITIK P(x, y)"
wsM1.Range("B2:E2").Interior.Color = RGB(15, 23, 42)
wsM1.Range("B2").Font.Bold = True
wsM1.Range("B2").Font.Size = 12
wsM1.Range("B2").Font.Color = RGB(255, 255, 255)
AddBackToDashButton wsM1, wsM1.Range("F2")

wsM1.Rows(4).RowHeight = 24
wsM1.Range("B4:F4").Value = Array("Parameter Input", "Nilai", "Parameter Tambahan", "Nilai", "Keterangan")
wsM1.Range("B4:F4").Interior.Color = RGB(15, 118, 110)
wsM1.Range("B4:F4").Font.Bold = True
wsM1.Range("B4:F4").Font.Color = RGB(255, 255, 255)
wsM1.Range("B5:F5").Value = Array("Absis Titik Awal (x)", 3, "Garis Cermin x = h", 2, "Input koordinat x & h")
wsM1.Range("B6:F6").Value = Array("Ordinat Titik Awal (y)", 5, "Garis Cermin y = k", -1, "Input koordinat y & k")
wsM1.Range("B7:F7").Value = Array("Translasi Horizontal (a)", 4, "Skala Dilatasi (k)", 2, "Input geser a & skala k")
wsM1.Range("B8:F8").Value = Array("Translasi Vertikal (b)", -2, "Sudut Rotasi " & symTheta & " (deg)", 60, "Input geser b & sudut " & symTheta)

wsM1.Rows(10).RowHeight = 24
wsM1.Range("B10:F10").Value = Array("Jenis Transformasi Titik", "x'", "y'", "Koordinat P'", "Rumus Matematis")
wsM1.Range("B10:F10").Interior.Color = RGB(15, 118, 110)
wsM1.Range("B10:F10").Font.Bold = True
wsM1.Range("B10:F10").Font.Color = RGB(255, 255, 255)

wsM1.Range("B11").Value = "Translasi T(a, b)"
wsM1.Range("C11").Formula = "=C5+C7"
wsM1.Range("D11").Formula = "=C6+C8"
wsM1.Range("E11").Formula = "=""("" & ROUND(C11,2) & "", "" & ROUND(D11,2) & "")"""
wsM1.Range("F11").Value = "(x + a, y + b)"

wsM1.Range("B12").Value = "Refleksi thd Garis x = h"
wsM1.Range("C12").Formula = "=2*E5-C5"
wsM1.Range("D12").Formula = "=C6"
wsM1.Range("E12").Formula = "=""("" & ROUND(C12,2) & "", "" & ROUND(D12,2) & "")"""
wsM1.Range("F12").Value = "(2h - x, y)"

wsM1.Range("B13").Value = "Refleksi thd Garis y = k"
wsM1.Range("C13").Formula = "=C5"
wsM1.Range("D13").Formula = "=2*E6-C6"
wsM1.Range("E13").Formula = "=""("" & ROUND(C13,2) & "", "" & ROUND(D13,2) & "")"""
wsM1.Range("F13").Value = "(x, 2k - y)"

wsM1.Range("B14").Value = "Refleksi thd Titik Pusat (0, 0)"
wsM1.Range("C14").Formula = "=-C5"
wsM1.Range("D14").Formula = "=-C6"
wsM1.Range("E14").Formula = "=""("" & ROUND(C14,2) & "", "" & ROUND(D14,2) & "")"""
wsM1.Range("F14").Value = "(-x, -y)"

wsM1.Range("B15").Value = "Refleksi thd Garis x = y"
wsM1.Range("C15").Formula = "=C6"
wsM1.Range("D15").Formula = "=C5"
wsM1.Range("E15").Formula = "=""("" & ROUND(C15,2) & "", "" & ROUND(D15,2) & "")"""
wsM1.Range("F15").Value = "(y, x)"

wsM1.Range("B16").Value = "Refleksi thd Garis x = -y"
wsM1.Range("C16").Formula = "=-C6"
wsM1.Range("D16").Formula = "=-C5"
wsM1.Range("E16").Formula = "=""("" & ROUND(C16,2) & "", "" & ROUND(D16,2) & "")"""
wsM1.Range("F16").Value = "(-y, -x)"

wsM1.Range("B17").Value = "Dilatasi Pusat O(0, 0), Skala k"
wsM1.Range("C17").Formula = "=E7*C5"
wsM1.Range("D17").Formula = "=E7*C6"
wsM1.Range("E17").Formula = "=""("" & ROUND(C17,2) & "", "" & ROUND(D17,2) & "")"""
wsM1.Range("F17").Value = "(kx, ky)"

wsM1.Range("B18").Value = "Rotasi Pusat O(0, 0), Sudut " & symTheta
wsM1.Range("C18").Formula = "=ROUND(C5*COS(RADIANS(E8))-C6*SIN(RADIANS(E8)),3)"
wsM1.Range("D18").Formula = "=ROUND(C5*SIN(RADIANS(E8))+C6*COS(RADIANS(E8)),3)"
wsM1.Range("E18").Formula = "=""("" & ROUND(C18,2) & "", "" & ROUND(D18,2) & "")"""
wsM1.Range("F18").Value = "(x cos " & symTheta & " - y sin " & symTheta & ", x sin " & symTheta & " + y cos " & symTheta & ")"

wsM1.Range("B5:F8").Borders.LineStyle = 1
wsM1.Range("B5:F8").Borders.Color = RGB(226, 232, 240)
wsM1.Range("B11:F18").Borders.LineStyle = 1
wsM1.Range("B11:F18").Borders.Color = RGB(226, 232, 240)
HideGridlines wsM1

' Sheet 2: 2_Translasi_Fungsi
Set wsM2 = wb.Worksheets.Add(, wb.Sheets(wb.Sheets.Count))
wsM2.Name = "2_Translasi_Fungsi"
wsM2.Tab.Color = RGB(15, 118, 110)
wsM2.Columns("A").ColumnWidth = 3
wsM2.Columns("B").ColumnWidth = 28
wsM2.Columns("C").ColumnWidth = 18
wsM2.Columns("D").ColumnWidth = 18
wsM2.Columns("E").ColumnWidth = 24
wsM2.Rows(2).RowHeight = 28
wsM2.Range("B2:D2").Merge
wsM2.Range("B2").Value = "MODUL 2 - TRANSLASI FUNGSI y = ax^2 + bx + c oleh T(p, q)"
wsM2.Range("B2:D2").Interior.Color = RGB(15, 23, 42)
wsM2.Range("B2").Font.Bold = True
wsM2.Range("B2").Font.Size = 11.5
wsM2.Range("B2").Font.Color = RGB(255, 255, 255)
AddBackToDashButton wsM2, wsM2.Range("E2")

wsM2.Rows(4).RowHeight = 24
wsM2.Range("B4:E4").Value = Array("Parameter Fungsi & Vektor", "Nilai Input / Hasil", "Rumus", "Keterangan")
wsM2.Range("B4:E4").Interior.Color = RGB(15, 118, 110)
wsM2.Range("B4:E4").Font.Bold = True
wsM2.Range("B4:E4").Font.Color = RGB(255, 255, 255)
wsM2.Range("B5:E5").Value = Array("Koefisien a (x^2)", 1, "a", "Koefisien kuadrat")
wsM2.Range("B6:E6").Value = Array("Koefisien b (x)", -4, "b", "Koefisien linear")
wsM2.Range("B7:E7").Value = Array("Konstanta c", 3, "c", "Konstanta bebas")
wsM2.Range("B8:E8").Value = Array("Vektor Translasi p (Horizontal)", 2, "x' = x + p", "Geser kanan (+p)")
wsM2.Range("B9:E9").Value = Array("Vektor Translasi q (Vertikal)", 5, "y' = y + q", "Geser atas (+q)")
wsM2.Range("B10").Value = "Koefisien Baru a'"
wsM2.Range("C10").Formula = "=C5"
wsM2.Range("D10").Value = "a' = a"
wsM2.Range("B11").Value = "Koefisien Baru b'"
wsM2.Range("C11").Formula = "=C6-2*C5*C8"
wsM2.Range("D11").Value = "b' = b - 2ap"
wsM2.Range("B12").Value = "Konstanta Baru c'"
wsM2.Range("C12").Formula = "=C5*C8^2-C6*C8+C7+C9"
wsM2.Range("D12").Value = "c' = ap^2 - bp + c + q"
wsM2.Range("B13").Value = "Persamaan Bayangan"
wsM2.Range("C13:E13").Merge
wsM2.Range("C13").Formula = "=""y' = "" & C10 & ""x^2 + ("" & C11 & "")x + ("" & C12 & "")"""
wsM2.Range("B5:E13").Borders.LineStyle = 1
wsM2.Range("B5:E13").Borders.Color = RGB(226, 232, 240)
wsM2.Range("C5:C13").Font.Bold = True
HideGridlines wsM2

' Sheet 3: 3_Refleksi_Fungsi (5 Sub-Modul: x=h, y=k, (0,0), x=y, x=-y)
Set wsM3 = wb.Worksheets.Add(, wb.Sheets(wb.Sheets.Count))
wsM3.Name = "3_Refleksi_Fungsi"
wsM3.Tab.Color = RGB(15, 118, 110)
wsM3.Columns("A").ColumnWidth = 3
wsM3.Columns("B").ColumnWidth = 28
wsM3.Columns("C").ColumnWidth = 16
wsM3.Columns("D").ColumnWidth = 20
wsM3.Columns("E").ColumnWidth = 36
wsM3.Columns("F").ColumnWidth = 22
wsM3.Rows(2).RowHeight = 28
wsM3.Range("B2:E2").Merge
wsM3.Range("B2").Value = "MODUL 3 - REFLEKSI FUNGSI (5 SUB-MODUL PENCERMINAN)"
wsM3.Range("B2:E2").Interior.Color = RGB(15, 23, 42)
wsM3.Range("B2").Font.Bold = True
wsM3.Range("B2").Font.Size = 11.5
wsM3.Range("B2").Font.Color = RGB(255, 255, 255)
AddBackToDashButton wsM3, wsM3.Range("F2")

wsM3.Rows(4).RowHeight = 24
wsM3.Range("B4:F4").Value = Array("Parameter Fungsi", "Nilai", "Parameter Cermin", "Nilai", "Catatan")
wsM3.Range("B4:F4").Interior.Color = RGB(15, 118, 110)
wsM3.Range("B4:F4").Font.Bold = True
wsM3.Range("B4:F4").Font.Color = RGB(255, 255, 255)
wsM3.Range("B5:F5").Value = Array("Koefisien a (x^2)", 1, "Garis Cermin x = h", 3, "Sub-Modul 3.1")
wsM3.Range("B6:F6").Value = Array("Koefisien b (x)", -2, "Garis Cermin y = k", 4, "Sub-Modul 3.2")
wsM3.Range("B7:F7").Value = Array("Konstanta c", 5, "Titik Uji x", 2, "Titik sampel kurva")
wsM3.Range("B8:D8").Value = Array("Gradien Garis (m)", 2, "Titik Uji y")
wsM3.Range("E8").Formula = "=C5*E7^2+C6*E7+C7"
wsM3.Range("F8").Value = "Otomatis dari ax^2 + bx + c"

wsM3.Rows(10).RowHeight = 24
wsM3.Range("B10:F10").Value = Array("5 Sub-Modul Refleksi Fungsi", "Aturan Titik", "Bayangan P'(x',y')", "Persamaan Fungsi Bayangan", "Keterangan")
wsM3.Range("B10:F10").Interior.Color = RGB(15, 118, 110)
wsM3.Range("B10:F10").Font.Bold = True
wsM3.Range("B10:F10").Font.Color = RGB(255, 255, 255)

wsM3.Range("B11:C11").Value = Array("3.1 Refleksi thd Garis x = h", "(2h - x, y)")
wsM3.Range("D11").Formula = "=""("" & (2*E5-E7) & "", "" & E8 & "")"""
wsM3.Range("E11").Formula = "=""y' = "" & C5 & ""x^2 + ("" & (-4*C5*E5-C6) & "")x + ("" & (4*C5*E5^2+2*C6*E5+C7) & "")"""
wsM3.Range("F11").Value = "Cermin vertikal x = h"

wsM3.Range("B12:C12").Value = Array("3.2 Refleksi thd Garis y = k", "(x, 2k - y)")
wsM3.Range("D12").Formula = "=""("" & E7 & "", "" & (2*E6-E8) & "")"""
wsM3.Range("E12").Formula = "=""y' = "" & (-C5) & ""x^2 + ("" & (-C6) & "")x + ("" & (2*E6-C7) & "")"""
wsM3.Range("F12").Value = "Cermin horizontal y = k"

wsM3.Range("B13:C13").Value = Array("3.3 Refleksi thd Titik Pusat (0,0)", "(-x, -y)")
wsM3.Range("D13").Formula = "=""("" & (-E7) & "", "" & (-E8) & "")"""
wsM3.Range("E13").Formula = "=""y' = "" & (-C5) & ""x^2 + ("" & C6 & "")x + ("" & (-C7) & "")"""
wsM3.Range("F13").Value = "Simetri titik asal (0,0)"

wsM3.Range("B14:C14").Value = Array("3.4 Refleksi thd Garis x = y", "(y, x)")
wsM3.Range("D14").Formula = "=""("" & E8 & "", "" & E7 & "")"""
wsM3.Range("E14").Formula = "=""Kurva: x = "" & C5 & ""y^2 + ("" & C6 & "")y + ("" & C7 & "")"""
wsM3.Range("F14").Value = "Tukar variabel x <-> y"

wsM3.Range("B15:C15").Value = Array("3.5 Refleksi thd Garis x = -y", "(-y, -x)")
wsM3.Range("D15").Formula = "=""("" & (-E8) & "", "" & (-E7) & "")"""
wsM3.Range("E15").Formula = "=""Kurva: -x = "" & C5 & ""y^2 - ("" & C6 & "")y + ("" & C7 & "")"""
wsM3.Range("F15").Value = "Tukar x -> -y, y -> -x"

wsM3.Range("B5:F8").Borders.LineStyle = 1
wsM3.Range("B5:F8").Borders.Color = RGB(226, 232, 240)
wsM3.Range("B11:F15").Borders.LineStyle = 1
wsM3.Range("B11:F15").Borders.Color = RGB(226, 232, 240)
HideGridlines wsM3

' Sheet 4: 4_Dilatasi_Fungsi
Set wsM4 = wb.Worksheets.Add(, wb.Sheets(wb.Sheets.Count))
wsM4.Name = "4_Dilatasi_Fungsi"
wsM4.Tab.Color = RGB(15, 118, 110)
wsM4.Columns("A").ColumnWidth = 3
wsM4.Columns("B").ColumnWidth = 28
wsM4.Columns("C").ColumnWidth = 18
wsM4.Columns("D").ColumnWidth = 24
wsM4.Columns("E").ColumnWidth = 24
wsM4.Rows(2).RowHeight = 28
wsM4.Range("B2:D2").Merge
wsM4.Range("B2").Value = "MODUL 4 - DILATASI FUNGSI [O(0,0), k] & [P(p,q), k]"
wsM4.Range("B2:D2").Interior.Color = RGB(15, 23, 42)
wsM4.Range("B2").Font.Bold = True
wsM4.Range("B2").Font.Size = 11.5
wsM4.Range("B2").Font.Color = RGB(255, 255, 255)
AddBackToDashButton wsM4, wsM4.Range("E2")

wsM4.Rows(4).RowHeight = 24
wsM4.Range("B4:E4").Value = Array("Parameter Dilatasi & Kurva", "Nilai", "Keterangan", "Catatan")
wsM4.Range("B4:E4").Interior.Color = RGB(15, 118, 110)
wsM4.Range("B4:E4").Font.Bold = True
wsM4.Range("B4:E4").Font.Color = RGB(255, 255, 255)
wsM4.Range("B5:E5").Value = Array("Koefisien a (x^2)", 2, "Kurva awal ax^2 + bx + c", "Ubah nilai C5")
wsM4.Range("B6:E6").Value = Array("Koefisien b (x)", 4, "Koefisien b", "Ubah nilai C6")
wsM4.Range("B7:E7").Value = Array("Konstanta c", -6, "Konstanta c", "Ubah nilai C7")
wsM4.Range("B8:E8").Value = Array("Faktor Skala Dilatasi (k)", 2, "Skala perbesaran (k <> 0)", "Ubah nilai C8")
wsM4.Range("B9:E9").Value = Array("Pusat Dilatasi p", 1, "Absis pusat P(p, q)", "Ubah nilai C9")
wsM4.Range("B10:E10").Value = Array("Pusat Dilatasi q", 3, "Ordinat pusat P(p, q)", "Ubah nilai C10")
wsM4.Range("B11").Value = "Fungsi Bayangan [O(0,0), k]"
wsM4.Range("C11:E11").Merge
wsM4.Range("C11").Formula = "=""y' = "" & ROUND(C5/C8,3) & ""x^2 + ("" & C6 & "")x + ("" & (C8*C7) & "")"""
wsM4.Range("B5:E11").Borders.LineStyle = 1
wsM4.Range("B5:E11").Borders.Color = RGB(226, 232, 240)
wsM4.Range("C5:C11").Font.Bold = True
HideGridlines wsM4

' Sheet 5: 5_Rotasi_Fungsi (5 Sub-Modul: Sudut theta, 90, 180, 270, -90)
Set wsM5 = wb.Worksheets.Add(, wb.Sheets(wb.Sheets.Count))
wsM5.Name = "5_Rotasi_Fungsi"
wsM5.Tab.Color = RGB(15, 118, 110)
wsM5.Columns("A").ColumnWidth = 3
wsM5.Columns("B").ColumnWidth = 28
wsM5.Columns("C").ColumnWidth = 22
wsM5.Columns("D").ColumnWidth = 18
wsM5.Columns("E").ColumnWidth = 32
wsM5.Columns("F").ColumnWidth = 22
wsM5.Rows(2).RowHeight = 28
wsM5.Range("B2:E2").Merge
wsM5.Range("B2").Value = "MODUL 5 - ROTASI FUNGSI (5 SUB-MODUL SUDUT PUTAR)"
wsM5.Range("B2:E2").Interior.Color = RGB(15, 23, 42)
wsM5.Range("B2").Font.Bold = True
wsM5.Range("B2").Font.Size = 11.5
wsM5.Range("B2").Font.Color = RGB(255, 255, 255)
AddBackToDashButton wsM5, wsM5.Range("F2")

wsM5.Rows(4).RowHeight = 24
wsM5.Range("B4:F4").Value = Array("Parameter Fungsi Garis", "Nilai", "Parameter Rotasi", "Nilai", "Keterangan")
wsM5.Range("B4:F4").Interior.Color = RGB(15, 118, 110)
wsM5.Range("B4:F4").Font.Bold = True
wsM5.Range("B4:F4").Font.Color = RGB(255, 255, 255)
wsM5.Range("B5:F5").Value = Array("Gradien Garis m (y=mx+c)", 2, "Sudut Bebas " & symTheta & " (deg)", 45, "Sub-Modul 5.1")
wsM5.Range("B6:F6").Value = Array("Konstanta c (y=mx+c)", 3, "Pusat Rotasi p", 0, "Default O(0,0)")
wsM5.Range("B7:F7").Value = Array("Koordinat Uji x", 4, "Pusat Rotasi q", 0, "Default O(0,0)")
wsM5.Range("B8").Value = "Koordinat Uji y"
wsM5.Range("C8").Formula = "=C5*C7+C6"
wsM5.Range("D8").Value = "Persamaan Awal"
wsM5.Range("E8:F8").Merge
wsM5.Range("E8").Formula = "=""y = "" & C5 & ""x + ("" & C6 & "")"""

wsM5.Rows(10).RowHeight = 24
wsM5.Range("B10:F10").Value = Array("5 Sub-Modul Rotasi Fungsi", "Aturan Titik", "Bayangan P'(x',y')", "Persamaan Bayangan", "Catatan")
wsM5.Range("B10:F10").Interior.Color = RGB(15, 118, 110)
wsM5.Range("B10:F10").Font.Bold = True
wsM5.Range("B10:F10").Font.Color = RGB(255, 255, 255)

wsM5.Range("B11:C11").Value = Array("5.1 Rotasi dengan Sudut " & symTheta, "[cos " & symTheta & " -sin " & symTheta & "; sin " & symTheta & " cos " & symTheta & "]")
wsM5.Range("D11").Formula = "=""("" & ROUND(E6+(C7-E6)*COS(RADIANS(E5))-(C8-E7)*SIN(RADIANS(E5)),2) & "", "" & ROUND(E7+(C7-E6)*SIN(RADIANS(E5))+(C8-E7)*COS(RADIANS(E5)),2) & "")"""
wsM5.Range("E11").Formula = "=""("" & ROUND(SIN(RADIANS(E5))+C5*COS(RADIANS(E5)),3) & "")x + ("" & ROUND(C5*SIN(RADIANS(E5))-COS(RADIANS(E5)),3) & "")y + "" & C6 & "" = 0"""
wsM5.Range("F11").Value = "Rotasi sudut umum " & symTheta

wsM5.Range("B12:C12").Value = Array("5.2 Rotasi 90" & symDeg, "(-y, x) CCW")
wsM5.Range("D12").Formula = "=""("" & (E6-(C8-E7)) & "", "" & (E7+(C7-E6)) & "")"""
wsM5.Range("E12").Formula = "=""y' = "" & ROUND(-1/C5,3) & ""x + ("" & ROUND(-C6/C5,3) & "")"""
wsM5.Range("F12").Value = "Berlawanan jarum jam"

wsM5.Range("B13:C13").Value = Array("5.3 Rotasi 180" & symDeg, "(-x, -y)")
wsM5.Range("D13").Formula = "=""("" & (2*E6-C7) & "", "" & (2*E7-C8) & "")"""
wsM5.Range("E13").Formula = "=""y' = "" & C5 & ""x + ("" & (-C6) & "")"""
wsM5.Range("F13").Value = "Setengah putaran"

wsM5.Range("B14:C14").Value = Array("5.4 Rotasi 270" & symDeg, "(y, -x) CCW")
wsM5.Range("D14").Formula = "=""("" & (E6+(C8-E7)) & "", "" & (E7-(C7-E6)) & "")"""
wsM5.Range("E14").Formula = "=""y' = "" & ROUND(-1/C5,3) & ""x + ("" & ROUND(C6/C5,3) & "")"""
wsM5.Range("F14").Value = "Tiga perempat putaran"

wsM5.Range("B15:C15").Value = Array("5.5 Rotasi -90" & symDeg, "(y, -x) CW")
wsM5.Range("D15").Formula = "=""("" & (E6+(C8-E7)) & "", "" & (E7-(C7-E6)) & "")"""
wsM5.Range("E15").Formula = "=""y' = "" & ROUND(-1/C5,3) & ""x + ("" & ROUND(C6/C5,3) & "")"""
wsM5.Range("F15").Value = "Searah jarum jam (ekuiv 270" & symDeg & ")"

wsM5.Range("B5:F8").Borders.LineStyle = 1
wsM5.Range("B5:F8").Borders.Color = RGB(226, 232, 240)
wsM5.Range("B11:F15").Borders.LineStyle = 1
wsM5.Range("B11:F15").Borders.Color = RGB(226, 232, 240)
HideGridlines wsM5

' ==================== 3. SHEET TERSEMBUNYI & TERPROTEKSI: AHA_GEO_LAB ====================
Set wsLic = wb.Worksheets.Add(, wb.Sheets(wb.Sheets.Count))
wsLic.Name = "AHA_GEO_LAB"

wsLic.Columns("A").ColumnWidth = 22
wsLic.Columns("B").ColumnWidth = 28
wsLic.Columns("C").ColumnWidth = 38
wsLic.Columns("D").ColumnWidth = 34

wsLic.Rows(1).RowHeight = 30
wsLic.Range("A1:D1").Merge
wsLic.Range("A1").Value = "AHA GEO LAB - LEMBAR KONTROL LISENSI INTERNAL (v1.7.0)"
wsLic.Range("A1:D1").Interior.Color = RGB(15, 23, 42)
wsLic.Range("A1").Font.Name = "Segoe UI"
wsLic.Range("A1").Font.Size = 13
wsLic.Range("A1").Font.Bold = True
wsLic.Range("A1").Font.Color = RGB(255, 255, 255)
wsLic.Range("A1").VerticalAlignment = -4108

wsLic.Rows(2).RowHeight = 20
wsLic.Range("A2:D2").Merge
wsLic.Range("A2").Value = "Sheet ini disembunyikan (VeryHidden) & diproteksi agar tidak dapat diedit pengguna"
wsLic.Range("A2:D2").Interior.Color = RGB(240, 253, 250)
wsLic.Range("A2").Font.Name = "Segoe UI"
wsLic.Range("A2").Font.Size = 9.5
wsLic.Range("A2").Font.Bold = True
wsLic.Range("A2").Font.Color = RGB(19, 78, 74)
wsLic.Range("A2").VerticalAlignment = -4108

wsLic.Rows(4).RowHeight = 24
wsLic.Range("A4:D4").Value = Array("Parameter Lisensi", "Deskripsi", "Nilai / Status Live (VBA)", "Keterangan")
wsLic.Range("A4:D4").Interior.Color = RGB(15, 118, 110)
wsLic.Range("A4:D4").Font.Name = "Segoe UI"
wsLic.Range("A4:D4").Font.Bold = True
wsLic.Range("A4:D4").Font.Color = RGB(255, 255, 255)
wsLic.Range("A4:D4").VerticalAlignment = -4108

wsLic.Range("A5:D5").Value = Array("Kode Lisensi", "Kode aktif perangkat ini", "Menunggu Aktivasi...", "Sel C5 otomatis diisi oleh VBA")
wsLic.Range("A6:D6").Value = Array("Status Aktivasi", "Hasil validasi server", "BELUM DIVERIFIKASI", "Sel C6 berubah hijau bila VALID")
wsLic.Range("A7:D7").Value = Array("Perangkat & HWID", "ID perangkat terikat (Slot 1/2)", "-", "Sel C7 otomatis diisi oleh VBA")
wsLic.Range("A8:D8").Value = Array("Terakhir Verifikasi", "Waktu cek lisensi terakhir", "-", "Sel C8 otomatis diisi oleh VBA")
wsLic.Range("A9:D9").Value = Array("Nama Klien", "Pemilik lisensi terdaftar", "-", "Sel C9 otomatis diisi oleh VBA")
wsLic.Range("A10:D10").Value = Array("Masa Berlaku", "Batas tanggal kedaluwarsa", "-", "Sel C10 otomatis diisi oleh VBA")
wsLic.Range("A11:C11").Value = Array("Endpoint Server", "URL Web App Apps Script", "${safeUrl}")
wsLic.Range("C11:D11").Merge

For r = 5 To 11
    wsLic.Rows(r).RowHeight = 22
Next
Set rng = wsLic.Range("A5:D11")
rng.Font.Name = "Segoe UI"
rng.Font.Size = 10
rng.VerticalAlignment = -4108
rng.Borders.LineStyle = 1
rng.Borders.Color = RGB(226, 232, 240)
wsLic.Range("A5:A11").Font.Bold = True
wsLic.Range("C5:C10").Font.Name = "Consolas"
wsLic.Range("C5:C10").Font.Bold = True
wsLic.Range("C6").Interior.Color = RGB(255, 251, 235)
wsLic.Range("C6").Font.Color = RGB(180, 83, 9)

wsLic.Cells.Locked = True
wsLic.Protect "AHAGEOLAB2026", True, True, True, True
wsLic.Visible = 2 ' xlSheetVeryHidden

wsDash.Protect "AHAGEOLAB2026", True, True, True, True
wb.Protect "AHAGEOLAB2026", True, False
wsDash.Activate

On Error Resume Next
Set vbMod = wb.VBProject.VBComponents.Add(1)
If Err.Number <> 0 Then
    wb.Close False
    xlApp.Quit
    MsgBox "Aktifkan opsi di Excel: File > Options > Trust Center > Trust Center Settings > Macro Settings > centang 'Trust access to the VBA project object model', lalu jalankan ulang file ini.", 48, "Izin VBA Project Diperlukan"
    WScript.Quit 1
End If
On Error GoTo 0

vbMod.Name = "AHA_Geo_Lab_License"
vbMod.CodeModule.AddFromString vbaCode

Set vbThis = wb.VBProject.VBComponents("ThisWorkbook")
vbThis.CodeModule.AddFromString "Private Sub Workbook_Open()" & vbCrLf & "    CekLisensiAHAGeoLab" & vbCrLf & "End Sub"

On Error Resume Next
wb.SaveAs outPath, 52
If Err.Number <> 0 Then
    saveErr = Err.Description
    On Error GoTo 0
    wb.Close False
    xlApp.Quit
    MsgBox "Gagal menyimpan file .xlsm (pastikan file AHA_GEO_LAB_Protected.xlsm tidak sedang terbuka di Excel):" & vbCrLf & saveErr, 16, "AHA GEO LAB"
    WScript.Quit 1
End If
On Error GoTo 0

wb.Close False
xlApp.Quit

MsgBox "Berhasil! File Excel bermacro AHA GEO LAB - AHA MATH LAB (5 Modul Transformasi Geometri + sheet AHA_GEO_LAB tersembunyi/terproteksi) telah dibuat di:" & vbCrLf & outPath, 64, "AHA MATH LAB · GEO LAB v1.9.0"
`;

  const blob = new Blob([vbs], { type: 'text/vbscript;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = 'Buat_File_Excel_VBA_AHA_GEO_LAB.vbs';
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}
