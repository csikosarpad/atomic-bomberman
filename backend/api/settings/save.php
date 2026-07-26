<?php

declare(strict_types=1);

require __DIR__ . '/../_bootstrap.php';
require __DIR__ . '/../_repository.php';

enforcePayloadLimit($config);

$body = readJsonBody();
if (!isset($body['settings_key'], $body['payload_json'])) {
    jsonResponse([
        'ok' => false,
        'error' => 'Missing required fields: settings_key, payload_json',
    ], 422);
}

$settingsKey = trim((string) $body['settings_key']);
$payloadJson = normalizePayloadJson($body['payload_json']);

if ($settingsKey === '' || $payloadJson === 'null') {
    jsonResponse([
        'ok' => false,
        'error' => 'Invalid settings payload',
    ], 422);
}

$connection = dbConnection($config);
$settingsTable = tableName($config, 'settings');

try {
    $existing = fetchSettingsByKey($connection, $settingsKey);
    $version = $existing ? ($existing['version'] + 1) : 1;

    if ($existing) {
        $statement = $connection->prepare('UPDATE ' . $settingsTable . ' SET payload_json = ?, version = ? WHERE settings_key = ?');
        $statement->bind_param('sis', $payloadJson, $version, $settingsKey);
        $statement->execute();
    } else {
        $statement = $connection->prepare('INSERT INTO ' . $settingsTable . ' (settings_key, payload_json, version) VALUES (?, ?, ?)');
        $statement->bind_param('ssi', $settingsKey, $payloadJson, $version);
        $statement->execute();
    }

    $saved = fetchSettingsByKey($connection, $settingsKey);

    jsonResponse([
        'ok' => true,
        'message' => $existing ? 'Settings updated.' : 'Settings created.',
        'item' => $saved,
    ]);
} catch (Throwable $error) {
    jsonResponse([
        'ok' => false,
        'error' => 'Could not save settings',
    ], 500);
}
