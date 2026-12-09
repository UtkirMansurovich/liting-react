<?php
/**
 * liting.uz — API rasmlarini kerakli kenglikka kichraytirib beradi (WebP, bo'lmasa JPEG/PNG).
 *
 *   /img.php?id=<hashId>&w=<kenglik>   → https://api.liting.uz/api/file/photo/<hashId> ning kichik nusxasi
 *
 * public/ dan build bilan public_html ga tushadi. Natija public_html'dan tashqarida, yonidagi
 * «liting-cache/img» papkasida saqlanadi (o'zi yaratiladi) — har rasm har kenglikda faqat bir marta qayta ishlanadi,
 * brauzer esa uni 1 yil keshlaydi (hashId bo'yicha fayl o'zgarmaydi).
 * Kenglik faqat ro'yxatdagilardan biri (src/utills/photo.js PHOTO_WIDTHS bilan bir xil), id — faqat harf/raqam:
 * boshqa manzildan rasm olib bo'lmaydi.
 * Har qanday muammoda (GD yo'q, rasm emas, juda katta, API xatosi) asl rasmga 302 yo'naltiradi — sayt buzilmaydi.
 * Telefon rasmlarining EXIF burilishi hisobga olinadi (aks holda kichik nusxa yonboshlab qolardi).
 */

declare(strict_types=1);

const ORIGIN = 'https://api.liting.uz/api/file/photo/';
const WIDTHS = [160, 320, 480, 720, 960, 1280, 1920];
const MAX_BYTES = 30 * 1024 * 1024;   // API'dagi eng katta rasm ~8 MB
const MAX_PIXELS = 40 * 1000 * 1000;   // GD xotirasi: ~5 bayt × piksel

$id = (string)($_GET['id'] ?? '');
$w = (int)($_GET['w'] ?? 0);
$original = ORIGIN . rawurlencode($id);

function toOriginal(string $url, string $reason = ''): void
{
    if ($reason !== '') error_log("img.php: $reason");
    header('Cache-Control: no-store');
    header('Location: ' . $url, true, 302);
    exit;
}

if (!preg_match('/^[A-Za-z0-9_-]{1,40}$/', $id)) {
    http_response_code(400);
    exit;
}
if (!in_array($w, WIDTHS, true)) toOriginal($original);
if (!function_exists('imagecreatefromstring')) toOriginal($original, 'GD extension is missing');

// Brauzer WebP'ni qabul qilsa — WebP (30–50% kichik), aks holda asl turdagi format
$acceptsWebp = function_exists('imagewebp') && strpos($_SERVER['HTTP_ACCEPT'] ?? '', 'image/webp') !== false;
header('Vary: Accept');

$cacheDir = dirname(__DIR__) . '/liting-cache/img';
$cacheBase = "$cacheDir/$id-$w" . ($acceptsWebp ? '.webp' : '');

function send(string $file, string $type): void
{
    $etag = '"' . md5_file($file) . '"';
    header('Cache-Control: public, max-age=31536000, immutable');
    header('ETag: ' . $etag);
    if (trim($_SERVER['HTTP_IF_NONE_MATCH'] ?? '') === $etag) {
        http_response_code(304);
        exit;
    }
    header('Content-Type: ' . $type);
    header('Content-Length: ' . filesize($file));
    readfile($file);
    exit;
}

// ---------- Keshda bor bo'lsa — darhol ----------
$cached = $acceptsWebp
    ? [[$cacheBase, 'image/webp']]
    : [["$cacheBase.jpg", 'image/jpeg'], ["$cacheBase.png", 'image/png']];
foreach ($cached as [$file, $type]) {
    if (is_file($file)) send($file, $type);
}

// ---------- Asl rasmni olish ----------
function download(string $url): string
{
    if (function_exists('curl_init')) {
        $ch = curl_init($url);
        curl_setopt_array($ch, [
            CURLOPT_RETURNTRANSFER => true,
            CURLOPT_FOLLOWLOCATION => true,
            CURLOPT_MAXREDIRS => 3,
            CURLOPT_TIMEOUT => 25,
            CURLOPT_CONNECTTIMEOUT => 8,
            CURLOPT_NOPROGRESS => false,
            CURLOPT_PROGRESSFUNCTION => function ($c, $total, $done) {
                return $done > MAX_BYTES ? 1 : 0; // juda katta — to'xtatiladi
            },
        ]);
        $body = curl_exec($ch);
        $status = (int)curl_getinfo($ch, CURLINFO_HTTP_CODE);
        curl_close($ch);
        return ($body !== false && $status === 200) ? (string)$body : '';
    }
    $body = @file_get_contents($url, false, stream_context_create(['http' => ['timeout' => 25]]), 0, MAX_BYTES + 1);
    return ($body === false || strlen($body) > MAX_BYTES) ? '' : $body;
}

$bytes = download($original);
if ($bytes === '') toOriginal($original, "download failed: $id");

$info = @getimagesizefromstring($bytes);
if (!$info || !in_array($info[2], [IMAGETYPE_JPEG, IMAGETYPE_PNG, IMAGETYPE_WEBP], true)) {
    toOriginal($original); // GIF (animatsiya), SVG va rasm bo'lmagan fayllar — o'zgarishsiz
}
[$srcW, $srcH, $kind] = $info;
if ($srcW * $srcH > MAX_PIXELS) toOriginal($original, "too many pixels: $id {$srcW}x$srcH");

@ini_set('memory_limit', '512M');
$src = @imagecreatefromstring($bytes);
if (!$src) toOriginal($original, "decode failed: $id");

// ---------- EXIF burilishi (telefon rasmlari) ----------
if ($kind === IMAGETYPE_JPEG && function_exists('exif_read_data')) {
    $tmp = tempnam(sys_get_temp_dir(), 'img');
    if ($tmp !== false) {
        file_put_contents($tmp, $bytes);
        $exif = @exif_read_data($tmp);
        @unlink($tmp);
        $angle = [3 => 180, 6 => -90, 8 => 90][(int)($exif['Orientation'] ?? 1)] ?? 0;
        if ($angle !== 0) {
            $rotated = imagerotate($src, $angle, 0);
            if ($rotated) {
                imagedestroy($src);
                $src = $rotated;
                $srcW = imagesx($src);
                $srcH = imagesy($src);
            }
        }
    }
}
unset($bytes);

// ---------- Kichraytirish (kattalashtirilmaydi) ----------
$dstW = min($w, $srcW);
$dstH = max(1, (int)round($srcH * $dstW / $srcW));
$dst = imagecreatetruecolor($dstW, $dstH);
$alpha = $kind !== IMAGETYPE_JPEG;
if ($alpha) {
    imagealphablending($dst, false);
    imagesavealpha($dst, true);
    imagefill($dst, 0, 0, imagecolorallocatealpha($dst, 0, 0, 0, 127));
}
imagecopyresampled($dst, $src, 0, 0, 0, 0, $dstW, $dstH, $srcW, $srcH);
imagedestroy($src);

// ---------- Saqlash va yuborish ----------
if (!is_dir($cacheDir) && !@mkdir($cacheDir, 0755, true) && !is_dir($cacheDir)) {
    toOriginal($original, "cannot create cache dir: $cacheDir");
}
if ($acceptsWebp) {
    [$file, $type] = [$cacheBase, 'image/webp'];
} elseif ($alpha) {
    [$file, $type] = ["$cacheBase.png", 'image/png'];
} else {
    [$file, $type] = ["$cacheBase.jpg", 'image/jpeg'];
}
$tmpFile = $file . '.' . getmypid() . '.tmp';
$ok = $type === 'image/webp' ? imagewebp($dst, $tmpFile, 78)
    : ($type === 'image/png' ? imagepng($dst, $tmpFile, 8) : imagejpeg($dst, $tmpFile, 80));
imagedestroy($dst);
if (!$ok || !@rename($tmpFile, $file)) {
    @unlink($tmpFile);
    toOriginal($original, "cannot write: $file");
}
send($file, $type);
