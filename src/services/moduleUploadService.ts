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
  secretLocation?: string;
  secretSource?: string;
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

export function sanitizeHostingerPublicUrl(rawUrl: string): string {
  const normalized = normalizeHttpUrl(rawUrl);
  if (!normalized) return '';
  try {
    const parsed = new URL(normalized);
    parsed.pathname = parsed.pathname.replace(/^\/(?:__nodejs_public|public_html)(?=\/|$)/i, '') || '/';
    return parsed.toString();
  } catch {
    return normalized.replace(/^(https?:\/\/[^/]+)\/(?:__nodejs_public|public_html)(?=\/|$)/i, '$1');
  }
}

export function inferHostingerBaseUrlFromEndpoint(endpointUrl: string): string {
  const normalized = sanitizeHostingerPublicUrl(endpointUrl);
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

const HOSTINGER_TOKEN_REGEX = /^[A-Za-z0-9_.\-~+=\/]{16,128}$/;

export function isValidHostingerToken(token: string): boolean {
  return HOSTINGER_TOKEN_REGEX.test(String(token || '').trim());
}

export function buildHostingerSecretPhpContent(secretToken: string): string {
  const clean = String(secretToken || '').trim();
  if (!isValidHostingerToken(clean)) {
    throw new Error(
      'Token tidak valid. Gunakan 16-128 karakter huruf, angka, atau simbol aman (_ . - ~ + = /).'
    );
  }
  return `<?php
// AHA MATH LAB — Token Rahasia Uploader Server Resmi
// Simpan file ini satu level di atas public_html/ (disarankan) atau di public_html/modul/ (dilindungi .htaccess).
return '${clean}';
`;
}

export function downloadHostingerSecretPhp(secretToken: string): void {
  const php = buildHostingerSecretPhpContent(secretToken);
  const blob = new Blob([php], { type: 'application/x-php;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = 'aha-secret.php';
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export function extractTokenFromSecretPhp(rawText: string): string {
  const text = String(rawText || '').trim();
  if (!text) return '';
  if (isValidHostingerToken(text)) return text;
  const phpReturnMatch = text.match(/return\s+(['"])([A-Za-z0-9_.\-~+=\/]{16,128})\1\s*;/);
  if (phpReturnMatch && phpReturnMatch[2] && isValidHostingerToken(phpReturnMatch[2])) {
    return phpReturnMatch[2];
  }
  return '';
}

export function buildHostingerPhpUploaderScript(secretToken: string): string {
  const clean = String(secretToken || '').trim();
  const safeToken = isValidHostingerToken(clean) ? clean : clean.replace(/[^A-Za-z0-9_.\-~+=\/]/g, '');
  return `<?php
/**
 * AHA MATH LAB — Endpoint Upload Otomatis Modul Excel (.xlsm) untuk Server Resmi
 *
 * Cara Pasang (Sekali Saja):
 * 1. Buka File Manager server > public_html/modul/
 * 2. Unggah file ini sebagai: aha-upload.php
 * 3. URL endpoint Anda adalah: https://domainanda.com/modul/aha-upload.php
 * 4. Pastikan folder tersebut memiliki izin tulis (CHMOD 755 atau 775).
 * 5. Kembali ke Dashboard Admin > Pengaturan Lanjutan > Metode & Link Pengiriman,
 *    tempel URL endpoint di atas, lalu klik "Uji Koneksi" atau "Buat Link Otomatis & Upload".
 *
 * Prioritas Token Rahasia:
 * 1) Environment variable AHA_UPLOAD_SECRET
 * 2) File aha-secret.php (satu level di atas public_html/, di public_html/, atau di folder modul/)
 * 3) Token bawaan di bawah ini (fallback saat pemasangan pertama)
 */

header('Content-Type: application/json; charset=utf-8');
header('X-Content-Type-Options: nosniff');
header('Vary: Origin');

function resolveAllowedOrigin(): string {
    $origin = isset($_SERVER['HTTP_ORIGIN']) ? trim((string) $_SERVER['HTTP_ORIGIN']) : '';
    if ($origin === '') {
        return '';
    }
    $parsed = parse_url($origin);
    if (!is_array($parsed) || empty($parsed['scheme']) || empty($parsed['host'])) {
        return '';
    }
    $scheme = strtolower($parsed['scheme']);
    $host = strtolower($parsed['host']);
    if ($scheme !== 'https' && $scheme !== 'http') {
        return '';
    }
    $serverHost = isset($_SERVER['HTTP_HOST']) ? strtolower(preg_replace('/:\\d+$/', '', (string) $_SERVER['HTTP_HOST'])) : '';
    if ($serverHost !== '' && $host === $serverHost) {
        return $origin;
    }
    if ($host === 'aha-mathlab.com' || $host === 'www.aha-mathlab.com') {
        return $origin;
    }
    if ($scheme === 'https' && substr($host, -8) === '.run.app') {
        return $origin;
    }
    if ($host === 'localhost' || $host === '127.0.0.1') {
        return $origin;
    }
    return '';
}

$allowedOrigin = resolveAllowedOrigin();
if ($allowedOrigin !== '') {
    header('Access-Control-Allow-Origin: ' . $allowedOrigin);
    header('Access-Control-Allow-Methods: POST, OPTIONS');
    header('Access-Control-Allow-Headers: Content-Type, X-Upload-Token, Authorization');
}

if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    http_response_code(204);
    exit;
}

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    http_response_code(405);
    echo json_encode(['success' => false, 'message' => 'Metode tidak diizinkan. Gunakan POST.']);
    exit;
}

function isValidAhaToken(string $token): bool {
    return (bool) preg_match('/^[A-Za-z0-9_.\\-~+=\\/]{16,128}$/', $token);
}

$EMBEDDED_TOKEN = '${safeToken}';

function loadAhaUploadSecret(string $fallbackToken): array {
    $envSecret = getenv('AHA_UPLOAD_SECRET');
    if (is_string($envSecret) && isValidAhaToken(trim($envSecret))) {
        return ['token' => trim($envSecret), 'source' => 'env'];
    }

    $candidateFiles = [
        ['path' => dirname(__DIR__, 2) . DIRECTORY_SEPARATOR . 'aha-secret.php', 'source' => 'parent'],
        ['path' => dirname(__DIR__) . DIRECTORY_SEPARATOR . 'aha-secret.php', 'source' => 'public_html'],
        ['path' => __DIR__ . DIRECTORY_SEPARATOR . 'aha-secret.php', 'source' => 'modul'],
        ['path' => dirname(__DIR__, 2) . DIRECTORY_SEPARATOR . '.aha-secret', 'source' => 'parent'],
        ['path' => __DIR__ . DIRECTORY_SEPARATOR . '.aha-secret', 'source' => 'modul'],
    ];

    foreach ($candidateFiles as $entry) {
        $file = $entry['path'];
        if (!is_file($file) || !is_readable($file)) {
            continue;
        }
        if (strtolower(pathinfo($file, PATHINFO_EXTENSION)) === 'php') {
            $loaded = include $file;
            if (is_string($loaded) && isValidAhaToken(trim($loaded))) {
                return ['token' => trim($loaded), 'source' => $entry['source']];
            }
        } else {
            $raw = file_get_contents($file);
            if (is_string($raw) && isValidAhaToken(trim($raw))) {
                return ['token' => trim($raw), 'source' => $entry['source']];
            }
        }
    }

    if (isValidAhaToken($fallbackToken)) {
        return ['token' => $fallbackToken, 'source' => 'embedded'];
    }

    return ['token' => '', 'source' => 'none'];
}

$secretMeta = loadAhaUploadSecret($EMBEDDED_TOKEN);
$SECRET_TOKEN = $secretMeta['token'];
if (!isValidAhaToken($SECRET_TOKEN)) {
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
    echo json_encode(['success' => false, 'message' => 'Token autentikasi Server Resmi tidak valid.']);
    exit;
}

$scheme = (!empty($_SERVER['HTTPS']) && $_SERVER['HTTPS'] !== 'off') ? 'https' : 'http';
$host = isset($_SERVER['HTTP_HOST']) ? $_SERVER['HTTP_HOST'] : 'localhost';
$scriptDir = rtrim(str_replace('\\\\', '/', dirname($_SERVER['SCRIPT_NAME'])), '/');
$scriptDir = preg_replace('#^/(__nodejs_public|public_html)(?=/|$)#i', '', $scriptDir);
$baseUrl = $scheme . '://' . $host . ($scriptDir !== '' ? $scriptDir . '/' : '/');

function isAllowedAhaModulFilename(string $filename): bool {
    $safe = basename(str_replace('\\\\', '/', $filename));
    if ($safe === '' || $safe !== $filename || strpos($safe, '..') !== false) {
        return false;
    }
    $ext = strtolower(pathinfo($safe, PATHINFO_EXTENSION));
    return in_array($ext, ['xlsm', 'xlsx', 'zip'], true);
}

function ensureAhaModulGuards(string $dir): void {
    if (!is_dir($dir)) {
        return;
    }
    $indexHtml = $dir . DIRECTORY_SEPARATOR . 'index.html';
    $indexPhp = $dir . DIRECTORY_SEPARATOR . 'index.php';
    if (!file_exists($indexHtml) && !file_exists($indexPhp)) {
        @file_put_contents($indexHtml, '<!doctype html><meta charset="utf-8"><title>403 Forbidden</title>');
    }
    $htaccessPath = $dir . DIRECTORY_SEPARATOR . '.htaccess';
    if (!file_exists($htaccessPath)) {
        $htContent = "Options -Indexes\\n\\n<IfModule mod_authz_core.c>\\n  <FilesMatch \\"^(aha-secret\\\\.php|\\\\.aha-secret|\\\\.htaccess)$\\">\\n    Require all denied\\n  </FilesMatch>\\n</IfModule>\\n<IfModule !mod_authz_core.c>\\n  <FilesMatch \\"^(aha-secret\\\\.php|\\\\.aha-secret|\\\\.htaccess)$\\">\\n    Order allow,deny\\n    Deny from all\\n  </FilesMatch>\\n</IfModule>\\n";
        @file_put_contents($htaccessPath, $htContent);
    }
}

function resolveAhaStorageDirs(): array {
    $publicDir = __DIR__;
    $envDir = getenv('AHA_MODULES_DIR');
    if (is_string($envDir) && trim($envDir) !== '') {
        $persistentDir = rtrim(trim($envDir), "/\\\\");
        return ['public' => $publicDir, 'persistent' => $persistentDir, 'hasSeparatePersistent' => (realpath($persistentDir) !== realpath($publicDir))];
    }
    $publicHtmlDir = dirname($publicDir, 1);
    $domainRoot = dirname($publicDir, 2);
    if (strtolower(basename($publicHtmlDir)) === 'public_html' && is_dir($domainRoot)) {
        $persistentDir = $domainRoot . DIRECTORY_SEPARATOR . 'modul';
        return ['public' => $publicDir, 'persistent' => $persistentDir, 'hasSeparatePersistent' => true];
    }
    return ['public' => $publicDir, 'persistent' => $publicDir, 'hasSeparatePersistent' => false];
}

function syncAhaModuleDirs(string $persistentDir, string $publicDir, bool $hasSeparatePersistent): array {
    $backedUp = 0;
    $restored = 0;
    if (!is_dir($publicDir)) {
        @mkdir($publicDir, 0755, true);
    }
    ensureAhaModulGuards($publicDir);

    if (!$hasSeparatePersistent) {
        return ['persistentReady' => is_dir($publicDir) && is_writable($publicDir), 'publicReady' => is_dir($publicDir) && is_writable($publicDir), 'backedUp' => 0, 'restored' => 0];
    }

    if (!is_dir($persistentDir)) {
        @mkdir($persistentDir, 0755, true);
    }
    $persistentReady = is_dir($persistentDir) && is_writable($persistentDir);
    $publicReady = is_dir($publicDir) && is_writable($publicDir);
    if (!$persistentReady) {
        return ['persistentReady' => false, 'publicReady' => $publicReady, 'backedUp' => 0, 'restored' => 0];
    }

    if ($publicReady) {
        $pubItems = @scandir($publicDir);
        if (is_array($pubItems)) {
            foreach ($pubItems as $item) {
                if (!isAllowedAhaModulFilename($item)) {
                    continue;
                }
                $src = $publicDir . DIRECTORY_SEPARATOR . $item;
                $dst = $persistentDir . DIRECTORY_SEPARATOR . $item;
                if (!is_file($src)) {
                    continue;
                }
                if (!is_file($dst) || @filemtime($src) > @filemtime($dst)) {
                    if (@copy($src, $dst)) {
                        $backedUp++;
                    }
                }
            }
        }
    }

    $perItems = @scandir($persistentDir);
    if (is_array($perItems)) {
        foreach ($perItems as $item) {
            if (!isAllowedAhaModulFilename($item)) {
                continue;
            }
            $src = $persistentDir . DIRECTORY_SEPARATOR . $item;
            $dst = $publicDir . DIRECTORY_SEPARATOR . $item;
            if (!is_file($src)) {
                continue;
            }
            if (!is_file($dst) || @filemtime($src) > @filemtime($dst)) {
                if (@copy($src, $dst)) {
                    $restored++;
                }
            }
        }
    }

    return ['persistentReady' => true, 'publicReady' => is_dir($publicDir) && is_writable($publicDir), 'backedUp' => $backedUp, 'restored' => $restored];
}

$storageDirs = resolveAhaStorageDirs();
$action = isset($jsonData['action']) ? trim((string) $jsonData['action']) : 'upload';
if ($action === 'ping' || $action === 'sync') {
    $syncStats = syncAhaModuleDirs($storageDirs['persistent'], $storageDirs['public'], $storageDirs['hasSeparatePersistent']);
    echo json_encode([
        'success' => true,
        'baseUrl' => $baseUrl,
        'secretSource' => $secretMeta['source'],
        'persistentStorage' => $storageDirs['hasSeparatePersistent'] && $syncStats['persistentReady'],
        'restoredCount' => $syncStats['restored'],
        'backedUpCount' => $syncStats['backedUp'],
        'message' => $storageDirs['hasSeparatePersistent'] && $syncStats['persistentReady']
            ? 'Koneksi Uploader Server Resmi aktif (penyimpanan permanen di luar public_html siap, public_html/modul otomatis tersinkron' . ($syncStats['restored'] > 0 ? ', ' . $syncStats['restored'] . ' file dipulihkan' : '') . ').'
            : 'Koneksi Uploader Server Resmi aktif.'
    ]);
    exit;
}

if ($action === 'save_secret') {
    $newToken = isset($jsonData['new_token']) ? trim((string) $jsonData['new_token']) : '';
    if (!isValidAhaToken($newToken)) {
        http_response_code(400);
        echo json_encode([
            'success' => false,
            'message' => 'Format token baru tidak valid. Gunakan 16-128 karakter huruf, angka, atau simbol aman (_ . - ~ + = /).'
        ]);
        exit;
    }

    $phpContent = "<?php\\n// AHA MATH LAB — Token Rahasia Uploader Server Resmi\\nreturn " . var_export($newToken, true) . ";\\n";

    $publicHtmlDir = dirname(__DIR__, 1);
    $twoUpDir = dirname(__DIR__, 2);
    $preferParent = (strtolower(basename($publicHtmlDir)) === 'public_html') && is_dir($twoUpDir) && is_writable($twoUpDir);

    if ($preferParent) {
        $targetFile = $twoUpDir . DIRECTORY_SEPARATOR . 'aha-secret.php';
        $locationLabel = 'parent';
    } else {
        $targetFile = __DIR__ . DIRECTORY_SEPARATOR . 'aha-secret.php';
        $locationLabel = 'modul';
        ensureAhaModulGuards(__DIR__);
    }

    $written = @file_put_contents($targetFile, $phpContent, LOCK_EX);
    if ($written === false) {
        http_response_code(500);
        echo json_encode([
            'success' => false,
            'message' => 'Server menolak penulisan aha-secret.php. Periksa izin tulis folder atau unggah aha-secret.php secara manual melalui File Manager server.'
        ]);
        exit;
    }
    @chmod($targetFile, 0600);

    echo json_encode([
        'success' => true,
        'secretLocation' => $locationLabel,
        'message' => $locationLabel === 'parent'
            ? 'aha-secret.php berhasil disimpan di luar public_html (satu level di atas public_html).'
            : 'aha-secret.php berhasil disimpan di folder modul dan dilindungi .htaccess.'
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

$syncStats = syncAhaModuleDirs($storageDirs['persistent'], $storageDirs['public'], $storageDirs['hasSeparatePersistent']);
$targetDir = $storageDirs['public'];
$persistentDir = $storageDirs['persistent'];

$writtenPublic = false;
$writtenPersistent = false;
$bytesWritten = 0;

if ($storageDirs['hasSeparatePersistent'] && is_dir($persistentDir) && is_writable($persistentDir)) {
    $persistentPath = $persistentDir . DIRECTORY_SEPARATOR . $safeFilename;
    $wPer = @file_put_contents($persistentPath, $binaryData, LOCK_EX);
    if ($wPer !== false) {
        $writtenPersistent = true;
        $bytesWritten = $wPer;
    }
}

if (!is_dir($targetDir)) {
    @mkdir($targetDir, 0755, true);
}
if (is_dir($targetDir) && is_writable($targetDir)) {
    ensureAhaModulGuards($targetDir);
    $targetPath = $targetDir . DIRECTORY_SEPARATOR . $safeFilename;
    $wPub = @file_put_contents($targetPath, $binaryData, LOCK_EX);
    if ($wPub !== false) {
        $writtenPublic = true;
        $bytesWritten = $wPub;
    }
}

if (!$writtenPublic && !$writtenPersistent) {
    http_response_code(500);
    echo json_encode(['success' => false, 'message' => 'Folder tujuan di server tidak memiliki izin tulis. Periksa izin folder (CHMOD 755 atau 775).']);
    exit;
}

echo json_encode([
    'success' => true,
    'filename' => $safeFilename,
    'url' => $baseUrl . rawurlencode($safeFilename),
    'baseUrl' => $baseUrl,
    'bytes' => $bytesWritten,
    'persistentBackup' => $writtenPersistent,
    'publicMirrored' => $writtenPublic,
    'restoredCount' => $syncStats['restored'],
    'message' => $writtenPersistent
        ? 'Berhasil mengunggah ' . $safeFilename . ' ke penyimpanan permanen (tahan deploy ulang) & disinkronkan ke public_html/modul.'
        : 'Berhasil mengunggah ' . $safeFilename . ' ke Server Resmi.'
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

export async function uploadHostingerSecretToServer(
  endpointUrl: string,
  currentActiveToken: string,
  newSecretToken: string
): Promise<HostingerUploadResponse> {
  const target = normalizeHttpUrl(endpointUrl);
  if (!target) {
    return { success: false, message: 'URL Endpoint Upload Server Resmi belum diisi.' };
  }
  if (!/^https:\/\//i.test(target) && !/^http:\/\/(localhost|127\.0\.0\.1)/i.test(target)) {
    return {
      success: false,
      message: 'URL Endpoint Server Resmi harus menggunakan HTTPS demi keamanan token.',
    };
  }
  const activeToken = String(currentActiveToken || '').trim();
  const nextToken = String(newSecretToken || '').trim();
  if (!isValidHostingerToken(activeToken)) {
    return {
      success: false,
      message:
        'Token aktif di server (minimal 16 karakter) diperlukan untuk otorisasi sebelum memperbarui aha-secret.php.',
    };
  }
  if (!isValidHostingerToken(nextToken)) {
    return {
      success: false,
      message:
        'Token baru tidak valid. Gunakan 16-128 karakter huruf, angka, atau simbol aman (_ . - ~ + = /).',
    };
  }
  try {
    const res = await fetch(target, {
      method: 'POST',
      mode: 'cors',
      headers: {
        'Content-Type': 'text/plain;charset=utf-8',
      },
      body: JSON.stringify({
        action: 'save_secret',
        token: activeToken,
        new_token: nextToken,
      }),
    });
    const text = await res.text();
    let data: HostingerUploadResponse = { success: false };
    try {
      data = JSON.parse(text) as HostingerUploadResponse;
    } catch {
      return {
        success: false,
        message: `Respon Server Resmi bukan JSON valid (HTTP ${res.status}). Pastikan aha-upload.php versi terbaru sudah terpasang di URL tersebut.`,
      };
    }
    return data;
  } catch (err) {
    return {
      success: false,
      message: `Gagal mengunggah aha-secret.php ke server (${err instanceof Error ? err.message : String(err)}).`,
    };
  }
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
    return { success: false, message: 'URL Endpoint Upload Server Resmi belum diisi.' };
  }
  if (!secretToken || secretToken.trim().length < 16) {
    return { success: false, message: 'Token rahasia Server Resmi belum tersedia.' };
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
        message: `Respon Server Resmi bukan JSON valid (HTTP ${res.status}). Pastikan endpoint upload sudah aktif di URL tersebut.`,
      };
    }
    if (data.baseUrl) data.baseUrl = sanitizeHostingerPublicUrl(data.baseUrl);
    if (data.url) data.url = sanitizeHostingerPublicUrl(data.url);
    return data;
  } catch (err) {
    return {
      success: false,
      message: `Gagal terhubung ke Server Resmi (${err instanceof Error ? err.message : String(err)}). Pastikan URL HTTPS aktif dan endpoint upload sudah siap.`,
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
    return { success: false, message: 'URL Endpoint Upload Server Resmi belum diisi.' };
  }
  if (!/^https:\/\//i.test(target) && !/^http:\/\/(localhost|127\.0\.0\.1)/i.test(target)) {
    return { success: false, message: 'URL Endpoint Server Resmi harus menggunakan HTTPS demi keamanan token.' };
  }
  if (!secretToken || secretToken.trim().length < 16) {
    return { success: false, message: 'Token rahasia Server Resmi belum tersedia.' };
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
        message: `Server Resmi mengembalikan respon non-JSON (HTTP ${res.status}). Periksa lokasi endpoint upload.`,
      };
    }
    if (data.baseUrl) data.baseUrl = sanitizeHostingerPublicUrl(data.baseUrl);
    if (data.url) data.url = sanitizeHostingerPublicUrl(data.url);
    return data;
  } catch (err) {
    return {
      success: false,
      message: `Upload ke Server Resmi gagal (${err instanceof Error ? err.message : String(err)}).`,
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
      licenseKey: '',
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

  // 2. Upload ke Server Resmi melalui endpoint upload
  if (targets.hostinger) {
    const endpoint = String(siteConfig.hostingerUploadEndpointUrl || '').trim();
    const secret = String(siteConfig.hostingerUploadSecret || '').trim();
    if (!endpoint) {
      errors.push(
        'Server Resmi: URL endpoint upload belum diisi. Atur endpoint upload di bawah (atau unggah aha-upload.php ke public_html/modul/).'
      );
    } else if (!secret) {
      errors.push('Server Resmi: Token rahasia belum dibuat. Buat atau isi Token Rahasia terlebih dahulu.');
    } else {
      for (let i = 0; i < generatedFiles.length; i += 1) {
        const f = generatedFiles[i];
        onProgress?.(`Mengunggah ke Server Resmi (${i + 1}/${generatedFiles.length}): ${f.filename}...`);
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
          errors.push(`Server Resmi (${f.filename}): ${hRes.message || 'Gagal upload.'}`);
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
