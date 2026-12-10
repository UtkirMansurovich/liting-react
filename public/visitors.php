<?php
/**
 * liting.uz — bosh sahifadagi «Tashriflar» paneli uchun haqiqiy raqamlar (Google Analytics 4).
 *
 * Bu fayl public/ dan build/ ga ko'chadi va build bilan birga public_html ga yuklanadi — qo'lda yaratilmaydi.
 * Unda maxfiy narsa yo'q: kalit va sozlamalar public_html'dan TASHQARIDA, yonidagi «liting-ga» papkasida turadi:
 *
 *   domains/liting.uz/
 *     public_html/          ← sayt (shu fayl ham shu yerda)
 *     liting-ga/            ← brauzerdan ochib bo'lmaydi
 *       config.php          ← property ID va boshqa sozlamalar (namuna: pastda)
 *       service-account.json← Google Cloud service account kaliti (yoki config.php dagi 'oauth', pastda)
 *       visitors-cache.json ← shu fayl o'zi yozadi (papka yozish uchun ochiq bo'lishi kerak)
 *
 * config.php namunasi:
 *   <?php return [
 *       'property'   => '123456789',          // GA4 → Admin → Property details → Property ID (faqat raqam)
 *       'key'        => __DIR__ . '/service-account.json',
 *       'since'      => '2015-08-14',         // «jami» shu kundan sanaladi (GA4 ruxsat bergan eng erta sana)
 *       'base_total' => 0,                    // «jami»ga qo'shiladigan eski hisob (GA4 ulanishidan oldingi tashriflar)
 *       'ttl'        => 3600,                 // Google'dan necha soniyada bir yangilansin
 *   ];
 *
 * Service account o'rniga GA4'ga kirish huquqi bor Google akkaunt nomidan (OAuth refresh token) — GA4 service
 * account'ni qo'shmasa («не соответствует аккаунту Google»). 'oauth' berilsa 'key' ishlatilmaydi:
 *       'oauth' => [
 *           'client_id'     => '….apps.googleusercontent.com',
 *           'client_secret' => '…',
 *           'refresh_token' => '1//…',          // OAuth Playground'dan, analytics.readonly ruxsati bilan
 *       ],
 *   OAuth ilovasi Google Cloud'da «In production» holatida bo'lishi shart: «Testing» da token 7 kunda o'chadi.
 *
 * Javob: {"total":…, "year":…, "month":…, "day":…, "updated":"2026-12-09T14:00:00+05:00"}
 * Ko'rsatkich — sessions (tashriflar, botlar GA4'da chiqarib tashlangan). Kun/oy/yil — Toshkent vaqti bilan.
 * Google javob bermasa — oxirgi saqlangan natija beriladi; u ham bo'lmasa 503 (sayt eski raqamlarni ko'rsatadi).
 * Tashqi kutubxona yo'q: JWT openssl_sign bilan imzolanadi (PHP 7.1+, openssl).
 */

declare(strict_types=1);

header('Content-Type: application/json; charset=utf-8');
header('X-Content-Type-Options: nosniff');

const GA_SCOPE = 'https://www.googleapis.com/auth/analytics.readonly';
const TOKEN_URL = 'https://oauth2.googleapis.com/token';

function respond(int $status, array $body, int $maxAge = 0): void
{
    http_response_code($status);
    header($maxAge > 0 ? "Cache-Control: public, max-age=$maxAge" : 'Cache-Control: no-store');
    echo json_encode($body, JSON_UNESCAPED_SLASHES);
    exit;
}

function fail(string $reason): void
{
    // Tafsilot faqat server jurnaliga (DirectAdmin → Error log), foydalanuvchiga emas
    error_log("visitors.php: $reason");
}

if (($_SERVER['REQUEST_METHOD'] ?? 'GET') !== 'GET') {
    respond(405, ['error' => 'method']);
}

date_default_timezone_set('Asia/Tashkent');

$privateDir = dirname(__DIR__) . '/liting-ga';
$configFile = $privateDir . '/config.php';
if (!is_file($configFile)) {
    fail("config not found: $configFile");
    respond(503, ['error' => 'not configured']);
}
$config = require $configFile;
if (!is_array($config)) {
    fail("config.php must return an array: $configFile");
    respond(503, ['error' => 'not configured']);
}
$property = preg_replace('/\D/', '', (string)($config['property'] ?? ''));
$keyFile = (string)($config['key'] ?? $privateDir . '/service-account.json');
$oauth = is_array($config['oauth'] ?? null) ? $config['oauth'] : null;
$since = (string)($config['since'] ?? '2015-08-14');
$baseTotal = (int)($config['base_total'] ?? 0);
$ttl = max(300, (int)($config['ttl'] ?? 3600));
$cacheFile = $privateDir . '/visitors-cache.json';

// ---------- Kesh: soatiga bir marta Google'ga so'rov ----------
function readCache(string $file): ?array
{
    if (!is_file($file)) return null;
    $data = json_decode((string)file_get_contents($file), true);
    return is_array($data) && isset($data['total'], $data['fetchedAt']) ? $data : null;
}

function publicData(array $data, int $baseTotal): array
{
    return [
        'total' => (int)$data['total'] + $baseTotal,
        'year' => (int)$data['year'],
        'month' => (int)$data['month'],
        'day' => (int)$data['day'],
        'updated' => date('c', (int)$data['fetchedAt']),
    ];
}

$cached = readCache($cacheFile);
$today = date('Y-m-d');
// Kun almashganda eski «bugun» ko'rsatilmasin — kesh faqat shu kunniki bo'lsa yaroqli
if ($cached && time() - (int)$cached['fetchedAt'] < $ttl && date('Y-m-d', (int)$cached['fetchedAt']) === $today) {
    respond(200, publicData($cached, $baseTotal), 300);
}

// Bir vaqtda kelgan so'rovlardan faqat bittasi Google'ga boradi, qolganlari eski keshni oladi
$lock = @fopen($cacheFile . '.lock', 'c');
if ($lock && !flock($lock, LOCK_EX | LOCK_NB)) {
    if ($cached) respond(200, publicData($cached, $baseTotal), 60);
    flock($lock, LOCK_EX); // kesh hali yo'q — birinchi so'rov tugashini kutamiz
    $cached = readCache($cacheFile);
    if ($cached) respond(200, publicData($cached, $baseTotal), 300);
}

// ---------- HTTP (curl bo'lmasa — stream) ----------
function httpPost(string $url, string $body, array $headers): array
{
    if (function_exists('curl_init')) {
        $ch = curl_init($url);
        curl_setopt_array($ch, [
            CURLOPT_POST => true,
            CURLOPT_POSTFIELDS => $body,
            CURLOPT_HTTPHEADER => $headers,
            CURLOPT_RETURNTRANSFER => true,
            CURLOPT_TIMEOUT => 15,
            CURLOPT_CONNECTTIMEOUT => 8,
        ]);
        $response = curl_exec($ch);
        $status = (int)curl_getinfo($ch, CURLINFO_HTTP_CODE);
        $error = curl_error($ch);
        curl_close($ch);
        return [$status, $response === false ? '' : (string)$response, $error];
    }
    $context = stream_context_create(['http' => [
        'method' => 'POST',
        'header' => implode("\r\n", $headers),
        'content' => $body,
        'timeout' => 15,
        'ignore_errors' => true,
    ]]);
    $response = @file_get_contents($url, false, $context);
    $status = 0;
    foreach ($http_response_header ?? [] as $line) {
        if (preg_match('#^HTTP/\S+\s+(\d{3})#', $line, $m)) $status = (int)$m[1];
    }
    return [$status, $response === false ? '' : (string)$response, $response === false ? 'stream error' : ''];
}

function base64url(string $data): string
{
    return rtrim(strtr(base64_encode($data), '+/', '-_'), '=');
}

// ---------- Service account → access token (JWT, RS256) ----------
function accessToken(string $keyFile): string
{
    $key = is_file($keyFile) ? json_decode((string)file_get_contents($keyFile), true) : null;
    if (!is_array($key) || empty($key['client_email']) || empty($key['private_key'])) {
        throw new RuntimeException("bad service account key: $keyFile");
    }
    $now = time();
    $unsigned = base64url(json_encode(['alg' => 'RS256', 'typ' => 'JWT'])) . '.' . base64url(json_encode([
        'iss' => $key['client_email'],
        'scope' => GA_SCOPE,
        'aud' => TOKEN_URL,
        'iat' => $now,
        'exp' => $now + 3600,
    ]));
    $privateKey = openssl_pkey_get_private($key['private_key']);
    if (!$privateKey || !openssl_sign($unsigned, $signature, $privateKey, OPENSSL_ALGO_SHA256)) {
        throw new RuntimeException('openssl_sign failed');
    }
    $jwt = $unsigned . '.' . base64url($signature);
    [$status, $body, $error] = httpPost(TOKEN_URL, http_build_query([
        'grant_type' => 'urn:ietf:params:oauth:grant-type:jwt-bearer',
        'assertion' => $jwt,
    ]), ['Content-Type: application/x-www-form-urlencoded']);
    $data = json_decode($body, true);
    if ($status !== 200 || empty($data['access_token'])) {
        throw new RuntimeException("token $status $error " . substr($body, 0, 300));
    }
    return (string)$data['access_token'];
}

// ---------- Google akkaunt (OAuth refresh token) → access token ----------
function oauthAccessToken(array $oauth): string
{
    foreach (['client_id', 'client_secret', 'refresh_token'] as $field) {
        if (empty($oauth[$field])) throw new RuntimeException("oauth.$field is empty");
    }
    [$status, $body, $error] = httpPost(TOKEN_URL, http_build_query([
        'grant_type' => 'refresh_token',
        'client_id' => $oauth['client_id'],
        'client_secret' => $oauth['client_secret'],
        'refresh_token' => $oauth['refresh_token'],
    ]), ['Content-Type: application/x-www-form-urlencoded']);
    $data = json_decode($body, true);
    if ($status !== 200 || empty($data['access_token'])) {
        // invalid_grant — token bekor qilingan yoki muddati o'tgan (ilova «Testing» da qolgan): yangisini oling
        throw new RuntimeException("oauth token $status $error " . substr($body, 0, 300));
    }
    return (string)$data['access_token'];
}

// ---------- GA4 Data API: bitta so'rovda 4 davr ----------
function fetchCounts(string $property, string $token, string $since): array
{
    $ranges = [
        ['name' => 'day', 'startDate' => date('Y-m-d'), 'endDate' => 'today'],
        ['name' => 'month', 'startDate' => date('Y-m-01'), 'endDate' => 'today'],
        ['name' => 'year', 'startDate' => date('Y-01-01'), 'endDate' => 'today'],
        ['name' => 'total', 'startDate' => $since, 'endDate' => 'today'],
    ];
    // GA4 bitta so'rovda 4 tagacha davr qabul qiladi; javobda har qator dateRange nomi bilan keladi
    $request = json_encode(['dateRanges' => $ranges, 'metrics' => [['name' => 'sessions']]]);
    $url = "https://analyticsdata.googleapis.com/v1beta/properties/$property:runReport";
    [$status, $body, $error] = httpPost($url, $request, [
        'Content-Type: application/json',
        "Authorization: Bearer $token",
    ]);
    $data = json_decode($body, true);
    if ($status !== 200 || !is_array($data)) {
        throw new RuntimeException("runReport $status $error " . substr($body, 0, 300));
    }
    $counts = ['day' => 0, 'month' => 0, 'year' => 0, 'total' => 0];
    foreach ($data['rows'] ?? [] as $row) {
        $name = $row['dimensionValues'][0]['value'] ?? '';
        if (array_key_exists($name, $counts)) $counts[$name] = (int)($row['metricValues'][0]['value'] ?? 0);
    }
    return $counts;
}

try {
    if ($property === '') throw new RuntimeException('property id is empty');
    $token = $oauth ? oauthAccessToken($oauth) : accessToken($keyFile);
    $counts = fetchCounts($property, $token, $since);
    $counts['fetchedAt'] = time();
    if (@file_put_contents($cacheFile, json_encode($counts), LOCK_EX) === false) {
        fail("cannot write cache: $cacheFile");
    }
    respond(200, publicData($counts, $baseTotal), 300);
} catch (Throwable $e) {
    fail($e->getMessage());
    if ($cached) respond(200, publicData($cached, $baseTotal) + ['stale' => true], 60);
    respond(503, ['error' => 'unavailable']);
}
