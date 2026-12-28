<?php
/**
 * AHA MATH LAB — Endpoint Upload Otomatis Modul Excel (.xlsm) untuk Hostinger
 *
 * File ini disimpan di /public/modul/aha-upload.php agar SELALU ikut ter-build
 * dan tidak hilang setiap kali aplikasi di-deploy ulang ke public_html/.
 *
 * Konfigurasi Token Rahasia (Pilih salah satu agar aman & tidak tertimpa deploy):
 * 1) Buat file `aha-secret.php` SATU LEVEL DI ATAS public_html/ (disarankan), berisi:
 *      <?php return 'TOKEN_RAHASIA_MINIMAL_16_KARAKTER';
 *    atau letakkan `aha-secret.php` di folder ini (dilindungi .htaccess).
 * 2) Atau atur environment variable server: AHA_UPLOAD_SECRET
 * 3) Atau unduh versi bertoken langsung dari Dashboard Admin >
 *    Pengaturan Lanjutan > Metode & Link Pengiriman > Unduh aha-upload.php.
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

function loadAhaUploadSecret(): string {
    $envSecret = getenv('AHA_UPLOAD_SECRET');
    if (is_string($envSecret) && strlen(trim($envSecret)) >= 16) {
        return trim($envSecret);
    }

    $candidateFiles = [
        dirname(__DIR__, 2) . DIRECTORY_SEPARATOR . 'aha-secret.php',
        dirname(__DIR__) . DIRECTORY_SEPARATOR . 'aha-secret.php',
        __DIR__ . DIRECTORY_SEPARATOR . 'aha-secret.php',
        dirname(__DIR__, 2) . DIRECTORY_SEPARATOR . '.aha-secret',
        __DIR__ . DIRECTORY_SEPARATOR . '.aha-secret',
    ];

    foreach ($candidateFiles as $file) {
        if (!is_file($file) || !is_readable($file)) {
            continue;
        }
        if (strtolower(pathinfo($file, PATHINFO_EXTENSION)) === 'php') {
            $loaded = include $file;
            if (is_string($loaded) && strlen(trim($loaded)) >= 16) {
                return trim($loaded);
            }
        } else {
            $raw = file_get_contents($file);
            if (is_string($raw) && strlen(trim($raw)) >= 16) {
                return trim($raw);
            }
        }
    }

    return '';
}

$SECRET_TOKEN = loadAhaUploadSecret();
if (strlen($SECRET_TOKEN) < 16) {
    http_response_code(500);
    echo json_encode([
        'success' => false,
        'message' => 'Token uploader Hostinger belum diatur. Simpan token di aha-secret.php (satu level di atas public_html) atau unduh aha-upload.php bertoken dari menu Pengaturan Lanjutan > Metode & Link Pengiriman.'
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
    echo json_encode(['success' => false, 'message' => 'Token autentikasi Hostinger tidak valid.']);
    exit;
}

$scheme = (!empty($_SERVER['HTTPS']) && $_SERVER['HTTPS'] !== 'off') ? 'https' : 'http';
$host = isset($_SERVER['HTTP_HOST']) ? $_SERVER['HTTP_HOST'] : 'localhost';
$scriptDir = rtrim(str_replace('\\', '/', dirname($_SERVER['SCRIPT_NAME'])), '/');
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
