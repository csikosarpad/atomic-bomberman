<?php

declare(strict_types=1);

require_once __DIR__ . '/_bootstrap.php';

function tableName(array $config, string $name): string
{
    $prefix = (string) ($config['db']['table_prefix'] ?? 'atbomb_');
    return $prefix . $name;
}

function decodeJsonPayload(mixed $value): mixed
{
    if (is_string($value)) {
        $decoded = json_decode($value, true);
        return json_last_error() === JSON_ERROR_NONE ? $decoded : $value;
    }

    return $value;
}

function normalizePayloadJson(mixed $payloadJson): string
{
    if (is_string($payloadJson)) {
        $decoded = json_decode($payloadJson, true);
        if (json_last_error() === JSON_ERROR_NONE) {
            $encoded = json_encode($decoded, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
            if ($encoded === false) {
                throw new RuntimeException('Could not encode JSON payload');
            }

            return $encoded;
        }
    }

    $encoded = json_encode($payloadJson, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
    if ($encoded === false) {
        throw new RuntimeException('Could not encode JSON payload');
    }

    return $encoded;
}

function enforcePayloadLimit(array $config): void
{
    $limit = (int) ($config['api']['max_payload_bytes'] ?? 262144);
    $rawLength = strlen(rawRequestBody());

    if ($rawLength > $limit) {
        jsonResponse([
            'ok' => false,
            'error' => 'Payload too large',
        ], 413);
    }
}

function auditLog(mysqli $connection, string $endpoint, string $method, int $statusCode, ?string $message = null): void
{
    global $config;

    $statement = $connection->prepare('INSERT INTO ' . tableName($config, 'api_audit_log') . ' (endpoint, method, status_code, message, ip_address) VALUES (?, ?, ?, ?, ?)');
    $ipAddress = $_SERVER['REMOTE_ADDR'] ?? null;
    $statement->bind_param('ssiss', $endpoint, $method, $statusCode, $message, $ipAddress);
    $statement->execute();
}

function fetchLevelByKey(mysqli $connection, string $levelKey): ?array
{
    global $config;

    $statement = $connection->prepare('SELECT level_key, name, path, payload_json, version, updated_at, created_at FROM ' . tableName($config, 'levels') . ' WHERE level_key = ? LIMIT 1');
    $statement->bind_param('s', $levelKey);
    $statement->execute();
    $result = $statement->get_result();
    $row = $result->fetch_assoc();

    if (!$row) {
        return null;
    }

    $row['payload_json'] = decodeJsonPayload($row['payload_json']);
    $row['version'] = (int) $row['version'];

    return $row;
}

function fetchSettingsByKey(mysqli $connection, string $settingsKey): ?array
{
    global $config;

    $statement = $connection->prepare('SELECT settings_key, payload_json, version, updated_at, created_at FROM ' . tableName($config, 'settings') . ' WHERE settings_key = ? LIMIT 1');
    $statement->bind_param('s', $settingsKey);
    $statement->execute();
    $result = $statement->get_result();
    $row = $result->fetch_assoc();

    if (!$row) {
        return null;
    }

    $row['payload_json'] = decodeJsonPayload($row['payload_json']);
    $row['version'] = (int) $row['version'];

    return $row;
}
