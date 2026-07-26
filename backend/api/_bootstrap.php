<?php

declare(strict_types=1);

header('Content-Type: application/json; charset=utf-8');

function resolveConfigPath(): ?string
{
    $candidates = [];

    $envPath = getenv('ATBOMB_CONFIG_PATH');
    if (is_string($envPath) && trim($envPath) !== '') {
        $candidates[] = trim($envPath);
    }

    $apiDir = realpath(__DIR__);
    if (is_string($apiDir) && $apiDir !== '' && strpos($apiDir, '/public_html/') !== false) {
        $privateApiDir = str_replace('/public_html/', '/private_html/', $apiDir);
        $candidates[] = $privateApiDir . '/../config.php';
    }

    // Fallback only: public config path should be less preferred than private_html.
    $candidates[] = __DIR__ . '/../config.php';

    foreach ($candidates as $path) {
        if (is_string($path) && $path !== '' && file_exists($path)) {
            return $path;
        }
    }

    return null;
}

$configPath = resolveConfigPath();
if ($configPath === null) {
    http_response_code(500);
    echo json_encode([
        'ok' => false,
        'error' => 'Missing config.php. Create config from config.example.php and set DB credentials.',
    ], JSON_UNESCAPED_UNICODE);
    exit;
}

$config = require $configPath;

function isAllowedOrigin(array $config, string $origin): bool
{
    $allowedOrigins = $config['api']['allowed_origins'] ?? [];
    if (!is_array($allowedOrigins)) {
        return false;
    }

    return in_array($origin, $allowedOrigins, true);
}

function sendCorsHeaders(array $config): void
{
    $origin = $_SERVER['HTTP_ORIGIN'] ?? '';
    if ($origin === '' || !isAllowedOrigin($config, $origin)) {
        return;
    }

    $allowedHeaders = $config['api']['allowed_headers'] ?? ['Content-Type', 'Authorization', 'X-Requested-With'];
    $allowedMethods = $config['api']['allowed_methods'] ?? ['GET', 'POST', 'DELETE', 'OPTIONS'];
    $allowCredentials = (bool) ($config['api']['allow_credentials'] ?? true);

    header('Access-Control-Allow-Origin: ' . $origin);
    header('Vary: Origin');
    header('Access-Control-Allow-Methods: ' . implode(', ', $allowedMethods));
    header('Access-Control-Allow-Headers: ' . implode(', ', $allowedHeaders));

    if ($allowCredentials) {
        header('Access-Control-Allow-Credentials: true');
    }
}

sendCorsHeaders($config);

if (($_SERVER['REQUEST_METHOD'] ?? '') === 'OPTIONS') {
    http_response_code(204);
    exit;
}

function jsonResponse(array $payload, int $statusCode = 200): void
{
    http_response_code($statusCode);
    echo json_encode($payload, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
    exit;
}

function rawRequestBody(): string
{
    static $cachedBody = null;

    if ($cachedBody !== null) {
        return $cachedBody;
    }

    $rawBody = file_get_contents('php://input');
    $cachedBody = $rawBody === false ? '' : $rawBody;

    return $cachedBody;
}

function readJsonBody(): array
{
    $raw = rawRequestBody();
    if ($raw === '') {
        return [];
    }

    $decoded = json_decode($raw, true);
    return is_array($decoded) ? $decoded : [];
}

function dbConnection(array $config): mysqli
{
    $db = $config['db'];
    mysqli_report(MYSQLI_REPORT_ERROR | MYSQLI_REPORT_STRICT);
    $connection = new mysqli($db['host'], $db['user'], $db['pass'], $db['name'], (int) $db['port']);
    $connection->set_charset($db['charset'] ?? 'utf8mb4');
    return $connection;
}
