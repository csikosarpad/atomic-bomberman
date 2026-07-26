<?php

declare(strict_types=1);

require __DIR__ . '/../_bootstrap.php';
require __DIR__ . '/../_repository.php';

$settingsKey = $_GET['id'] ?? '';
if ($settingsKey === '') {
    jsonResponse([
        'ok' => false,
        'error' => 'Missing id parameter',
    ], 422);
}

$connection = dbConnection($config);

try {
    $item = fetchSettingsByKey($connection, (string) $settingsKey);

    if ($item === null) {
        jsonResponse([
            'ok' => false,
            'error' => 'Settings not found',
        ], 404);
    }

    jsonResponse([
        'ok' => true,
        'item' => $item,
        'message' => 'Settings loaded.',
    ]);
} catch (Throwable $error) {
    jsonResponse([
        'ok' => false,
        'error' => 'Could not load settings',
    ], 500);
}
