<?php
declare(strict_types=1);
require_once __DIR__ . '/common.php';

if (isset($_GET['ping']) && $_GET['ping'] === '1') {
    ensureStorageProtected();
    sendJson([
        'ok' => true,
        'backend' => 'php-cpanel',
        'writable' => is_writable(STORAGE_DIR),
    ]);
}

$store = withStoreLock(function (array $store) {
    return $store;
});

$user = getAuthenticatedUserFromStore($store);
if (!$user) {
    sendJson(['ok' => false, 'message' => 'Sesi login tidak ditemukan atau telah berakhir.'], 401);
}

$currentVersion = (int)($store['version'] ?? 0);
$sinceVersion = isset($_GET['sinceVersion']) ? (int)$_GET['sinceVersion'] : -1;

if ($sinceVersion >= 0 && $sinceVersion === $currentVersion) {
    sendJson([
        'ok' => true,
        'unchanged' => true,
        'version' => $currentVersion,
        'updatedAt' => (string)($store['updatedAt'] ?? ''),
        'user' => $user,
    ]);
}

sendJson([
    'ok' => true,
    'unchanged' => false,
    'version' => $currentVersion,
    'updatedAt' => (string)($store['updatedAt'] ?? ''),
    'user' => $user,
    'logo' => $store['logo'] ?? null,
    'state' => sanitizeStateForSession($store['state'], $user),
]);
