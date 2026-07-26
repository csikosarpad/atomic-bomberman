<?php

declare(strict_types=1);

require __DIR__ . '/../_bootstrap.php';
require __DIR__ . '/../_repository.php';

$levelKey = $_GET['id'] ?? '';
if ($levelKey === '') {
    jsonResponse([
        'ok' => false,
        'error' => 'Missing id parameter',
    ], 422);
}

$connection = dbConnection($config);

try {
    $item = fetchLevelByKey($connection, (string) $levelKey);

    if ($item === null) {
        jsonResponse([
            'ok' => false,
            'error' => 'Level not found',
        ], 404);
    }

    jsonResponse([
        'ok' => true,
        'item' => $item,
        'message' => 'Level loaded.',
    ]);
} catch (Throwable $error) {
    jsonResponse([
        'ok' => false,
        'error' => 'Could not load level',
    ], 500);
}
