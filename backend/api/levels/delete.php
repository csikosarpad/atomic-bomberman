<?php

declare(strict_types=1);

require __DIR__ . '/../_bootstrap.php';
require __DIR__ . '/../_repository.php';

$body = readJsonBody();
$levelKey = $body['level_key'] ?? ($_GET['id'] ?? '');
if ($levelKey === '') {
    jsonResponse([
        'ok' => false,
        'error' => 'Missing level_key/id parameter',
    ], 422);
}

$connection = dbConnection($config);
$levelsTable = tableName($config, 'levels');

try {
    $statement = $connection->prepare('DELETE FROM ' . $levelsTable . ' WHERE level_key = ?');
    $statement->bind_param('s', $levelKey);
    $statement->execute();

    if ($statement->affected_rows === 0) {
        jsonResponse([
            'ok' => false,
            'error' => 'Level not found',
        ], 404);
    }

    jsonResponse([
        'ok' => true,
        'message' => 'Level deleted.',
        'id' => $levelKey,
    ]);
} catch (Throwable $error) {
    jsonResponse([
        'ok' => false,
        'error' => 'Could not delete level',
    ], 500);
}
