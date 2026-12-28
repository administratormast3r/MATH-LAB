import { buildPersonalizedOrderExcelAttachments } from '../data/catalogSheetGenerator';
import { getSavedGasUrl, getSavedSession, postToGas } from './licenseApi';
import { DEFAULT_EXCEL_ADMIN_PASSWORD, type SiteConfig } from './siteConfig';

export interface UploadableModuleFile {
  filename: string;
  mimeType: string;
  base64: string;
}

export interface DriveFolderResponse {
  success: boolean;
  folderId?: string;
  folderName?: string;
  folderUrl?: string;
  message?: string;
}

export interface DriveUploadFileResponse {
  success: boolean;
  folderId?: string;
  folderUrl?: string;
  fileId?: string;
  filename?: string;
  fileUrl?: string;
  directDownloadUrl?: string;
  message?: string;
}

export interface HostingerUploadResponse {
  success: boolean;
  filename?: string;
  url?: string;
  baseUrl?: string;
  message?: string;
}

export interface AutoUploadBundleResult {
  driveFolderUrl: string;
  driveFiles: { filename: string; fileUrl: string; directDownloadUrl: string }[];
  hostingerBaseUrl: string;
  hostingerFiles: { filename: string; url: string }[];
  errors: string[];
  generatedCount: number;
}

const DEFAULT_DRIVE_FOLDER_NAME = 'AHA_MATH_LAB_Modul_Excel';

export function extractGoogleDriveFolderId(urlOrId: string): string {
  const raw = String(urlOrId || '').trim();
  if (!raw) return '';

  const folderPathMatch = raw.match(/\/folders\/([A-Za-z0-9_-]{15,})/i);
  if (folderPathMatch && folderPathMatch[1]) {
    return folderPathMatch[1];
  }

  const queryIdMatch = raw.match(/[?&]id=([A-Za-z0-9_-]{15,})/i);
  if (queryIdMatch && queryIdMatch[1]) {
    return queryIdMatch[1];
  }

  if (/^[A-Za-z0-9_-]{20,}$/.test(raw) && !raw.includes('http')) {
    return raw;
  }

  return '';
}

export function isGoogleDriveFolderUrl(url: string): boolean {
  const raw = String(url || '').trim();
  if (!raw) return false;
  return /drive\.google\.com\/drive\/(?:u\/\d+\/)?folders\//i.test(raw);
}

export function isGoogleDriveFileUrl(url: string): boolean {
  const raw = String(url || '').trim();
  if (!raw || !/^https?:\/\//i.test(raw) || isGoogleDriveFolderUrl(raw)) return false;
  return (
    /drive\.google\.com\/file\/d\/[A-Za-z0-9_-]{10,}/i.test(raw) ||
    /drive\.google\.com\/uc\?.*id=[A-Za-z0-9_-]{10,}/i.test(raw) ||
    /drive\.google\.com\/open\?.*id=[A-Za-z0-9_-]{10,}/i.test(raw)
  );
}

export function isDirectServerFileUrl(url: string): boolean {
  const raw = String(url || '').trim();
  if (!raw || !/^https?:\/\//i.test(raw)) return false;
  if (isGoogleDriveFolderUrl(raw)) return false;
  try {
    const parsed = new URL(raw);
    const path = parsed.pathname || '';
    if (!path || path.endsWith('/')) return false;
    return /\.(xlsm|xlsx|zip)$/i.test(path);
  } catch {
    return false;
  }
}

export function parseFileUrlsText(rawText: string): string[] {
  return String(rawText || '')
    .split(/[\r\n]+/)
    .map((line) => line.trim())
    .filter((line) => /^https?:\/\//i.test(line));
}

export function generateHostingerUploadSecret(): string {
  const bytes = new Uint8Array(24);
  if (typeof crypto !== 'undefined' && crypto.getRandomValues) {
    crypto.getRandomValues(bytes);
  } else {
    for (let i = 0; i < bytes.length; i += 1) {
      bytes[i] = Math.floor(Math.random() * 256);
    }
  }
  return Array.from(bytes)
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

function normalizeHttpUrl(raw: string): string {
  const trimmed = String(raw || '').trim();
  if (!trimmed) return '';
  if (/^https?:\/\//i.test(trimmed)) return trimmed;
  return `https://${trimmed}`;
}

export function inferHostingerBaseUrlFromEndpoint(endpointUrl: string): string {
  const normalized = normalizeHttpUrl(endpointUrl);
  if (!normalized) return '';
  try {
    const parsed = new URL(normalized);
    const parts = parsed.pathname.split('/');
    parts.pop();
    const dirPath = parts.join('/').replace(/\/+$/, '');
    return `${parsed.origin}${dirPath ? `${dirPath}/` : '/'}`;
  } catch {
    return '';
  }
}

export function buildHostingerPhpUploaderScript(secretToken: string): string {
  const safeToken = String(secretToken || '').replace(/['\\\r\n]/g, '');
  return `<?php
/**
 * AHA MATH LAB — Endpoint Upload Otomatis Modul Excel (.xlsm) untuk Hostinger
 *
 * Cara Pasang (Sekali Saja):
 * 1. Buka Hostinger hPanel > File Manager > public_html/modul/
 * 2. Unggah file ini sebagai: aha-upload.php
 * 3. URL endpoint Anda adalah: https://domainanda.com/modul/aha-upload.php
 * 4. Pastikan folder tersebut memiliki izin tulis (CHMOD 755 atau 775).
 * 5. Kembali ke Dashboard Admin > Modul & Prefix > tab Prefix Lisensi (Admin),
 *    tempel URL endpoint di atas, lalu klik "Buat Link Otomatis & Upload".
 */

header('Content-Type: application/json; charset=utf-8');
header('X-Content-Type-Options: nosniff');
header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Methods: POST, OPTIONS');
header('Access-Control-Allow-Headers: Content-Type, X-Upload-Token, Authorization');

if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    http_response_code(204);
    exit;
}

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    http_response_code(405);
    echo json_encode(['success' => false, 'message' => 'Metode tidak diizinkan. Gunakan POST.']);
    exit;
}

$SECRET_TOKEN = '${safeToken}';
if (strlen($SECRET_TOKEN) < 16) {
    http_response_code(500);
    echo json_encode(['success' => false, 'message' => 'Token uploader belum dikonfigurasi dengan benar.']);
    exit;
}

$rawBody = file_get_contents('php://input');
$jsonData = json_decode($rawBody ?: '', true);
if (!is_array($jsonData)) {
    $jsonData = [];
}

$providedToken = '';
if (!empty($_SERVER['HTTP_X_UPLOAD_TOKEN'])) {
    $providedToken = trim((string) $_SERVER['HTTP_X_UPLOAD_TOKEN']);
} elseif (!empty($jsonData['token'])) {
    $providedToken = trim((string) $jsonData['token']);
} elseif (!empty($_POST['token'])) {
    $providedToken = trim((string) $_POST['token']);
}

if (!$providedToken || !hash_equals($SECRET_TOKEN, $providedToken)) {
    http_response_code(403);
    echo json_encode(['success' => false, 'message' => 'Token autentikasi Hostinger tidak valid.']);
    exit;
}

$scheme = (!empty($_SERVER['HTTPS']) && $_SERVER['HTTPS'] !== 'off') ? 'https' : 'http';
$host = isset($_SERVER['HTTP_HOST']) ? $_SERVER['HTTP_HOST'] : 'localhost';
$scriptDir = rtrim(str_replace('\\\\', '/', dirname($_SERVER['SCRIPT_NAME'])), '/');
$baseUrl = $scheme . '://' . $host . ($scriptDir !== '' ? $scriptDir . '/' : '/');

$action = isset($jsonData['action']) ? trim((string) $jsonData['action']) : 'upload';
if ($action === 'ping') {
    echo json_encode([
        'success' => true,
        'baseUrl' => $baseUrl,
        'message' => 'Koneksi Hostinger Uploader aktif.'
    ]);
    exit;
}

$allowedExtensions = ['xlsm', 'xlsx', 'zip'];
$maxBytes = 25 * 1024 * 1024; // 25 MB

$rawFilename = isset($jsonData['filename']) ? (string) $jsonData['filename'] : (isset($_POST['filename']) ? (string) $_POST['filename'] : '');
$baseName = basename(str_replace('\\\\', '/', $rawFilename));
$safeFilename = preg_replace('/[^A-Za-z0-9._-]+/', '_', $baseName);
$safeFilename = preg_replace('/\\.{2,}/', '.', $safeFilename);
$ext = strtolower(pathinfo($safeFilename, PATHINFO_EXTENSION));

if (!$safeFilename || strpos($safeFilename, '..') !== false || !in_array($ext, $allowedExtensions, true)) {
    http_response_code(400);
    echo json_encode(['success' => false, 'message' => 'Nama atau ekstensi file tidak diizinkan. Hanya .xlsm, .xlsx, atau .zip.']);
    exit;
}

$binaryData = null;
if (!empty($jsonData['base64'])) {
    $b64 = preg_replace('/^data:[^;]+;base64,/', '', trim((string) $jsonData['base64']));
    $decoded = base64_decode($b64, true);
    if ($decoded === false) {
        http_response_code(400);
        echo json_encode(['success' => false, 'message' => 'Data base64 tidak valid.']);
        exit;
    }
    $binaryData = $decoded;
} elseif (isset($_FILES['file']) && is_uploaded_file($_FILES['file']['tmp_name'])) {
    $binaryData = file_get_contents($_FILES['file']['tmp_name']);
}

if ($binaryData === null || strlen($binaryData) === 0) {
    http_response_code(400);
    echo json_encode(['success' => false, 'message' => 'File kosong atau gagal dibaca.']);
    exit;
}

if (strlen($binaryData) > $maxBytes) {
    http_response_code(413);
    echo json_encode(['success' => false, 'message' => 'Ukuran file melebihi batas 25 MB.']);
    exit;
}

$targetDir = __DIR__;
if (!is_dir($targetDir) || !is_writable($targetDir)) {
    http_response_code(500);
    echo json_encode(['success' => false, 'message' => 'Folder tujuan di Hostinger tidak memiliki izin tulis.']);
    exit;
}

// Cegah daftar isi folder (directory listing) agar pembeli tidak bisa melihat file lain
if (!file_exists($targetDir . DIRECTORY_SEPARATOR . 'index.html') && !file_exists($targetDir . DIRECTORY_SEPARATOR . 'index.php')) {
    @file_put_contents($targetDir . DIRECTORY_SEPARATOR . 'index.html', '<!doctype html><meta charset="utf-8"><title>403 Forbidden</title>');
}

$targetPath = $targetDir . DIRECTORY_SEPARATOR . $safeFilename;
$written = @file_put_contents($targetPath, $binaryData);
if ($written === false) {
    http_response_code(500);
    echo json_encode(['success' => false, 'message' => 'Gagal menyimpan file ke server Hostinger.']);
    exit;
}

echo json_encode([
    'success' => true,
    'filename' => $safeFilename,
    'url' => $baseUrl . rawurlencode($safeFilename),
    'baseUrl' => $baseUrl,
    'bytes' => $written,
    'message' => 'Berhasil mengunggah ' . $safeFilename . ' ke Hostinger.'
]);
`;
}

export function downloadHostingerPhpUploader(secretToken: string): void {
  const php = buildHostingerPhpUploaderScript(secretToken);
  const blob = new Blob([php], { type: 'application/x-php;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = 'aha-upload.php';
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export async function ensureGoogleDriveModuleFolder(
  gasUrl: string,
  actorUsername: string,
  folderName = DEFAULT_DRIVE_FOLDER_NAME,
  folderId = ''
): Promise<DriveFolderResponse> {
  return postToGas<DriveFolderResponse>(gasUrl, {
    action: 'ensure_drive_module_folder',
    actor_username: actorUsername,
    folder_name: folderName,
    folder_id: folderId,
  });
}

export async function uploadFileToGoogleDrive(
  gasUrl: string,
  actorUsername: string,
  file: UploadableModuleFile,
  folderId?: string,
  folderName = DEFAULT_DRIVE_FOLDER_NAME
): Promise<DriveUploadFileResponse> {
  return postToGas<DriveUploadFileResponse>(gasUrl, {
    action: 'upload_module_to_drive',
    actor_username: actorUsername,
    filename: file.filename,
    mimeType: file.mimeType,
    base64: file.base64,
    folder_id: folderId || '',
    folder_name: folderName,
  });
}

export async function pingHostingerUploader(
  endpointUrl: string,
  secretToken: string
): Promise<HostingerUploadResponse> {
  const target = normalizeHttpUrl(endpointUrl);
  if (!target) {
    return { success: false, message: 'URL Endpoint Upload Hostinger belum diisi.' };
  }
  if (!secretToken || secretToken.trim().length < 16) {
    return { success: false, message: 'Token rahasia Hostinger belum tersedia.' };
  }
  try {
    const res = await fetch(target, {
      method: 'POST',
      mode: 'cors',
      headers: {
        'Content-Type': 'text/plain;charset=utf-8',
      },
      body: JSON.stringify({
        action: 'ping',
        token: secretToken.trim(),
      }),
    });
    const text = await res.text();
    let data: HostingerUploadResponse = { success: false };
    try {
      data = JSON.parse(text) as HostingerUploadResponse;
    } catch {
      return {
        success: false,
        message: `Respon server Hostinger bukan JSON valid (HTTP ${res.status}). Pastikan file aha-upload.php sudah terpasang di URL tersebut.`,
      };
    }
    return data;
  } catch (err) {
    return {
      success: false,
      message: `Gagal terhubung ke Hostinger (${err instanceof Error ? err.message : String(err)}). Pastikan URL HTTPS aktif dan aha-upload.php sudah diunggah.`,
    };
  }
}

export async function uploadFileToHostinger(
  endpointUrl: string,
  secretToken: string,
  file: UploadableModuleFile
): Promise<HostingerUploadResponse> {
  const target = normalizeHttpUrl(endpointUrl);
  if (!target) {
    return { success: false, message: 'URL Endpoint Upload Hostinger belum diisi.' };
  }
  if (!/^https:\/\//i.test(target) && !/^http:\/\/(localhost|127\.0\.0\.1)/i.test(target)) {
    return { success: false, message: 'URL Endpoint Hostinger harus menggunakan HTTPS demi keamanan token.' };
  }
  if (!secretToken || secretToken.trim().length < 16) {
    return { success: false, message: 'Token rahasia Hostinger belum tersedia.' };
  }
  try {
    const res = await fetch(target, {
      method: 'POST',
      mode: 'cors',
      headers: {
        'Content-Type': 'text/plain;charset=utf-8',
      },
      body: JSON.stringify({
        action: 'upload',
        token: secretToken.trim(),
        filename: file.filename,
        mimeType: file.mimeType,
        base64: file.base64,
      }),
    });
    const text = await res.text();
    let data: HostingerUploadResponse = { success: false };
    try {
      data = JSON.parse(text) as HostingerUploadResponse;
    } catch {
      return {
        success: false,
        message: `Server Hostinger mengembalikan respon non-JSON (HTTP ${res.status}). Periksa lokasi file aha-upload.php.`,
      };
    }
    return data;
  } catch (err) {
    return {
      success: false,
      message: `Upload ke Hostinger gagal (${err instanceof Error ? err.message : String(err)}).`,
    };
  }
}

export async function generateAndAutoUploadCatalogModules(params: {
  siteConfig: SiteConfig;
  targets: { drive: boolean; hostinger: boolean };
  onProgress?: (statusText: string) => void;
}): Promise<AutoUploadBundleResult> {
  const { siteConfig, targets, onProgress } = params;
  const gasUrl = getSavedGasUrl();
  const session = getSavedSession();
  const actorUsername = session?.username || '';
  const errors: string[] = [];
  const driveFiles: AutoUploadBundleResult['driveFiles'] = [];
  const hostingerFiles: AutoUploadBundleResult['hostingerFiles'] = [];
  let driveFolderUrl = '';
  let hostingerBaseUrl = '';

  onProgress?.('Membuat file Excel VBA (.xlsm) terbaru dari katalog aktif...');
  const generatedFiles = await buildPersonalizedOrderExcelAttachments(
    undefined,
    undefined,
    siteConfig.catalogGroups,
    gasUrl || '',
    {
      licenseKey: 'MASTER',
      clientName: '',
      expiredDate: '',
      adminPassword: siteConfig.excelAdminPassword || DEFAULT_EXCEL_ADMIN_PASSWORD,
      adminDirectMode: false,
    }
  );

  if (generatedFiles.length === 0) {
    errors.push('Tidak ada modul katalog aktif untuk dibuat menjadi file .xlsm.');
    return {
      driveFolderUrl,
      driveFiles,
      hostingerBaseUrl,
      hostingerFiles,
      errors,
      generatedCount: 0,
    };
  }

  // 1. Upload ke Google Drive Admin melalui Code.gs
  if (targets.drive) {
    if (!gasUrl || !/^https:\/\//i.test(gasUrl)) {
      errors.push('Google Drive: URL Google Apps Script (Code.gs) belum terhubung di menu Database.');
    } else {
      try {
        const configuredFolderId = extractGoogleDriveFolderId(siteConfig.defaultModuleFileBaseUrl);
        onProgress?.(
          configuredFolderId
            ? `Menggunakan folder Google Drive (${configuredFolderId.slice(0, 8)}...)...`
            : 'Menyiapkan folder Google Drive Admin...'
        );
        const folderRes = await ensureGoogleDriveModuleFolder(
          gasUrl,
          actorUsername,
          DEFAULT_DRIVE_FOLDER_NAME,
          configuredFolderId
        );
        if (!folderRes.success || !folderRes.folderUrl) {
          errors.push(`Google Drive: ${folderRes.message || 'Gagal menyiapkan folder Drive.'}`);
        } else {
          driveFolderUrl = folderRes.folderUrl;
          const folderId = folderRes.folderId || configuredFolderId;
          for (let i = 0; i < generatedFiles.length; i += 1) {
            const f = generatedFiles[i];
            onProgress?.(`Mengunggah ke Google Drive (${i + 1}/${generatedFiles.length}): ${f.filename}...`);
            const upRes = await uploadFileToGoogleDrive(gasUrl, actorUsername, f, folderId);
            if (upRes.success && (upRes.directDownloadUrl || upRes.fileUrl)) {
              driveFiles.push({
                filename: upRes.filename || f.filename,
                fileUrl: upRes.fileUrl || upRes.directDownloadUrl || '',
                directDownloadUrl: upRes.directDownloadUrl || upRes.fileUrl || '',
              });
            } else {
              errors.push(`Google Drive (${f.filename}): ${upRes.message || 'Gagal upload.'}`);
            }
          }
        }
      } catch (err) {
        errors.push(`Google Drive: ${err instanceof Error ? err.message : String(err)}`);
      }
    }
  }

  // 2. Upload ke Hostinger melalui aha-upload.php
  if (targets.hostinger) {
    const endpoint = String(siteConfig.hostingerUploadEndpointUrl || '').trim();
    const secret = String(siteConfig.hostingerUploadSecret || '').trim();
    if (!endpoint) {
      errors.push(
        'Hostinger: URL endpoint aha-upload.php belum diisi. Unduh skrip aha-upload.php di bawah, unggah ke public_html/modul/, lalu tempel URL-nya.'
      );
    } else if (!secret) {
      errors.push('Hostinger: Token rahasia belum dibuat. Klik Unduh aha-upload.php terlebih dahulu.');
    } else {
      for (let i = 0; i < generatedFiles.length; i += 1) {
        const f = generatedFiles[i];
        onProgress?.(`Mengunggah ke Hostinger (${i + 1}/${generatedFiles.length}): ${f.filename}...`);
        const hRes = await uploadFileToHostinger(endpoint, secret, f);
        if (hRes.success && hRes.url) {
          if (hRes.baseUrl && !hostingerBaseUrl) {
            hostingerBaseUrl = hRes.baseUrl;
          }
          hostingerFiles.push({
            filename: hRes.filename || f.filename,
            url: hRes.url,
          });
        } else {
          errors.push(`Hostinger (${f.filename}): ${hRes.message || 'Gagal upload.'}`);
        }
      }
      if (!hostingerBaseUrl && hostingerFiles.length > 0) {
        hostingerBaseUrl = inferHostingerBaseUrlFromEndpoint(endpoint);
      }
    }
  }

  return {
    driveFolderUrl,
    driveFiles,
    hostingerBaseUrl,
    hostingerFiles,
    errors,
    generatedCount: generatedFiles.length,
  };
}
