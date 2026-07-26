<?php

declare(strict_types=1);

return [
    'db' => [
        'host' => 'localhost',
        'port' => 3306,
        'name' => 'replace-with-real-db-name',
        'user' => 'replace-with-real-db-user',
        'pass' => 'replace-with-real-db-password',
        'charset' => 'utf8mb4',
        'table_prefix' => 'atbomb_',
    ],
    'api' => [
        'max_payload_bytes' => 262144,
        'allowed_origins' => [
            'https://delawer.hu',
            'http://localhost:4173',
            'http://localhost:5173',
        ],
        'allowed_methods' => [
            'GET',
            'POST',
            'DELETE',
            'OPTIONS',
        ],
        'allowed_headers' => [
            'Content-Type',
            'Authorization',
            'X-Requested-With',
        ],
        'allow_credentials' => true,
    ],
    'auth' => [
        'admin_token' => 'replace-with-strong-secret',
    ],
];
