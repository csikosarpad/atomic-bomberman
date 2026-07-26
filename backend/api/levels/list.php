<?php

declare(strict_types=1);

require __DIR__ . '/../_bootstrap.php';
require __DIR__ . '/../_repository.php';

$connection = dbConnection($config);
$levelsTable = tableName($config, 'levels');

try {
    $result = $connection->query('SELECT level_key, name, path, payload_json, version, updated_at, created_at FROM ' . $levelsTable . ' ORDER BY updated_at DESC, id DESC');
    $items = [];

    while ($row = $result->fetch_assoc()) {
        $row['payload_json'] = decodeJsonPayload($row['payload_json']);
        $row['version'] = (int) $row['version'];
        $items[] = $row;
    }

    jsonResponse([
        'ok' => true,
        'items' => $items,
        'message' => 'Level list loaded.',
    ]);
} catch (Throwable $error) {
    jsonResponse([
        'ok' => false,
        'error' => 'Could not load levels',
    ], 500);
}
