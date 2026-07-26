<?php

declare(strict_types=1);

require __DIR__ . '/../_bootstrap.php';
require __DIR__ . '/../_repository.php';

enforcePayloadLimit($config);

$body = readJsonBody();
if (!isset($body['level_key'], $body['name'], $body['payload_json'])) {
    jsonResponse([
        'ok' => false,
        'error' => 'Missing required fields: level_key, name, payload_json',
    ], 422);
}

$levelKey = trim((string) $body['level_key']);
$name = trim((string) $body['name']);
$path = isset($body['path']) && $body['path'] !== '' ? trim((string) $body['path']) : null;
$payloadJson = normalizePayloadJson($body['payload_json']);

if ($levelKey === '' || $name === '' || $payloadJson === 'null') {
    jsonResponse([
        'ok' => false,
        'error' => 'Invalid level payload',
    ], 422);
}

$connection = dbConnection($config);
$levelsTable = tableName($config, 'levels');

try {
    $existing = fetchLevelByKey($connection, $levelKey);
    $version = $existing ? ($existing['version'] + 1) : 1;

    if ($existing) {
        $statement = $connection->prepare('UPDATE ' . $levelsTable . ' SET name = ?, path = ?, payload_json = ?, version = ? WHERE level_key = ?');
        $statement->bind_param('sssis', $name, $path, $payloadJson, $version, $levelKey);
        $statement->execute();
    } else {
        $statement = $connection->prepare('INSERT INTO ' . $levelsTable . ' (level_key, name, path, payload_json, version) VALUES (?, ?, ?, ?, ?)');
        $statement->bind_param('ssssi', $levelKey, $name, $path, $payloadJson, $version);
        $statement->execute();
    }

    $saved = fetchLevelByKey($connection, $levelKey);

    jsonResponse([
        'ok' => true,
        'message' => $existing ? 'Level updated.' : 'Level created.',
        'item' => $saved,
    ]);
} catch (Throwable $error) {
    jsonResponse([
        'ok' => false,
        'error' => 'Could not save level',
    ], 500);
}
