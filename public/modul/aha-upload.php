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

$action = isset($jsonData['action']) ? trim((string) $jsonData['action']) : 'upload';

if ($action === 'ping') {
    echo json_encode([
        'success' => true,
        'baseUrl' => $baseUrl,
        'secretSource' => $secretMeta['source'],
        'message' => 'Koneksi Uploader Server Resmi aktif.'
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
        $htaccessPath = __DIR__ . DIRECTORY_SEPARATOR . '.htaccess';
        if (!file_exists($htaccessPath)) {
            $htContent = "Options -Indexes\n\n<IfModule mod_authz_core.c>\n  <FilesMatch \"^(aha-secret\\.php|\\.aha-secret|\\.htaccess)$\">\n    Require all denied\n  </FilesMatch>\n</IfModule>\n<IfModule !mod_authz_core.c>\n  <FilesMatch \"^(aha-secret\\.php|\\.aha-secret|\\.htaccess)$\">\n    Order allow,deny\n    Deny from all\n  </FilesMatch>\n</IfModule>\n";
            @file_put_contents($htaccessPath, $htContent);
        }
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

$targetDir = __DIR__;
if (!is_dir($targetDir) || !is_writable($targetDir)) {
    http_response_code(500);
    echo json_encode(['success' => false, 'message' => 'Folder tujuan di server tidak memiliki izin tulis.']);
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
    echo json_encode(['success' => false, 'message' => 'Gagal menyimpan file ke server.']);
    exit;
}

echo json_encode([
    'success' => true,
    'filename' => $safeFilename,
    'url' => $baseUrl . rawurlencode($safeFilename),
    'baseUrl' => $baseUrl,
    'bytes' => $written,
    'message' => 'Berhasil mengunggah ' . $safeFilename . ' ke Server Resmi.'
]);
