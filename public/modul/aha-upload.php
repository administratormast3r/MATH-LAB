<?php
/**
 * AHA MATH LAB — Endpoint Upload Otomatis Modul Excel (.xlsm) untuk Server Resmi
 *
 * File ini disimpan di /public/modul/aha-upload.php agar SELALU ikut ter-build
 * dan tidak hilang setiap kali aplikasi di-deploy ulang ke public_html/.
 *
 * Konfigurasi Token Rahasia (Pilih salah satu agar aman & tidak tertimpa deploy):
 * 1) Buat/unggah file `aha-secret.php` SATU LEVEL DI ATAS public_html/ (disarankan), berisi:
 *      <?php return 'TOKEN_RAHASIA_MINIMAL_16_KARAKTER';
 *    atau letakkan `aha-secret.php` di folder ini (dilindungi .htaccess).
 * 2) Atau atur environment variable server: AHA_UPLOAD_SECRET
 * 3) Atau unduh versi bertoken langsung dari Dashboard Admin >
 *    Pengaturan Lanjutan > Metode & Link Pengiriman > Unduh aha-upload.php.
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
    $serverHost = isset($_SERVER['HTTP_HOST']) ? strtolower(preg_replace('/:\d+$/', '', (string) $_SERVER['HTTP_HOST'])) : '';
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
    return (bool) preg_match('/^[A-Za-z0-9_.\-~+=\/]{16,128}$/', $token);
}

function loadAhaUploadSecret(): array {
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

    return ['token' => '', 'source' => 'none'];
}

$secretMeta = loadAhaUploadSecret();
$SECRET_TOKEN = $secretMeta['token'];
if (!isValidAhaToken($SECRET_TOKEN)) {
    http_response_code(500);
    echo json_encode([
        'success' => false,
        'secretSource' => 'none',
        'message' => 'Token uploader Server Resmi belum diatur. Unduh aha-secret.php lalu unggah sekali ke satu level di atas public_html/ (atau gunakan aha-upload.php bertoken dari menu Pengaturan Lanjutan > Metode & Link Pengiriman).'
    ]);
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
$scriptDir = rtrim(str_replace('\\', '/', dirname($_SERVER['SCRIPT_NAME'])), '/');
$scriptDir = preg_replace('#^/(__nodejs_public|public_html)(?=/|$)#i', '', $scriptDir);
$baseUrl = $scheme . '://' . $host . ($scriptDir !== '' ? $scriptDir . '/' : '/');

function isAllowedAhaModulFilename(string $filename): bool {
    $safe = basename(str_replace('\\', '/', $filename));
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
        $htContent = "Options -Indexes\n\n<IfModule mod_authz_core.c>\n  <FilesMatch \"^(aha-secret\\.php|\\.aha-secret|\\.htaccess)$\">\n    Require all denied\n  </FilesMatch>\n</IfModule>\n<IfModule !mod_authz_core.c>\n  <FilesMatch \"^(aha-secret\\.php|\\.aha-secret|\\.htaccess)$\">\n    Order allow,deny\n    Deny from all\n  </FilesMatch>\n</IfModule>\n";
        @file_put_contents($htaccessPath, $htContent);
    }
}

function resolveAhaStorageDirs(): array {
    $publicDir = __DIR__;
    $envDir = getenv('AHA_MODULES_DIR');
    if (is_string($envDir) && trim($envDir) !== '') {
        $persistentDir = rtrim(trim($envDir), "/\\");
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

    // Cadangkan file baru dari public_html/modul ke penyimpanan permanen di luar public_html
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

    // Pulihkan file dari penyimpanan permanen kembali ke public_html/modul (jika terhapus saat deploy ulang)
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

    $phpContent = "<?php\n// AHA MATH LAB — Token Rahasia Uploader Server Resmi\nreturn " . var_export($newToken, true) . ";\n";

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
$baseName = basename(str_replace('\\', '/', $rawFilename));
$safeFilename = preg_replace('/[^A-Za-z0-9._-]+/', '_', $baseName);
$safeFilename = preg_replace('/\.{2,}/', '.', $safeFilename);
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

// 1. Simpan ke penyimpanan permanen di luar public_html terlebih dahulu (tahan deploy ulang)
if ($storageDirs['hasSeparatePersistent'] && is_dir($persistentDir) && is_writable($persistentDir)) {
    $persistentPath = $persistentDir . DIRECTORY_SEPARATOR . $safeFilename;
    $wPer = @file_put_contents($persistentPath, $binaryData, LOCK_EX);
    if ($wPer !== false) {
        $writtenPersistent = true;
        $bytesWritten = $wPer;
    }
}

// 2. Pastikan folder public_html/modul ada dan salin file ke sana agar langsung terlihat di File Manager & dapat diunduh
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
