<?php

declare(strict_types=1);

require __DIR__ . '/_bootstrap.php';

jsonResponse([
    'ok' => true,
    'service' => 'atomic-bomberman-backend',
    'message' => 'Backend API is reachable.',
]);
