<?php
declare(strict_types=1);
require_once __DIR__ . '/common.php';

$method = strtoupper((string)($_SERVER['REQUEST_METHOD'] ?? 'GET'));
$action = (string)($_GET['action'] ?? '');

if ($method === 'GET' && $action === 'me') {
    $store = withStoreLock(function (array $store) {
        return $store;
    });
    $user = getAuthenticatedUserFromStore($store);
    if (!$user) {
        sendJson(['ok' => true, 'authenticated' => false, 'user' => null]);
    }
    sendJson(['ok' => true, 'authenticated' => true, 'user' => $user]);
}

if ($method !== 'POST') {
    sendJson(['ok' => false, 'message' => 'Metode permintaan tidak didukung.'], 405);
}

verifySameOriginPost();
$body = readJsonBody();
$postAction = (string)($body['action'] ?? '');

if ($postAction === 'logout') {
    startAppSession();
    $_SESSION = [];
    if (ini_get('session.use_cookies')) {
        $params = session_get_cookie_params();
        setcookie(
            session_name(),
            '',
            time() - 42000,
            $params['path'] ?? '/',
            $params['domain'] ?? '',
            (bool)($params['secure'] ?? false),
            (bool)($params['httponly'] ?? true)
        );
    }
    @session_destroy();
    sendJson(['ok' => true, 'authenticated' => false]);
}

if ($postAction === 'login') {
    $usernameRaw = trim((string)($body['username'] ?? ''));
    $usernameLower = strtolower($usernameRaw);
    $password = trim((string)($body['password'] ?? ''));
    if ($usernameLower === '' || $password === '') {
        sendJson(['ok' => false, 'message' => 'Username dan password wajib diisi.'], 400);
    }

    $store = withStoreLock(function (array $store) {
        return $store;
    });

    $storedAdmin = (isset($store['state']['adminAuth']) && is_array($store['state']['adminAuth']))
        ? $store['state']['adminAuth']
        : [];
    $adminUser = strtolower(trim((string)($storedAdmin['username'] ?? 'admin')));
    if ($adminUser === '') {
        $adminUser = 'admin';
    }
    $adminPass = (string)($storedAdmin['password'] ?? (getenv('SKO_ADMIN_PASS') ?: 'admin123'));
    $adminName = trim((string)($storedAdmin['name'] ?? 'Administrator SKO')) ?: 'Administrator SKO';
    $matchedUser = null;

    if ($usernameLower === $adminUser) {
        if (hash_equals($adminPass, $password)) {
            $matchedUser = [
                'username' => (string)($storedAdmin['username'] ?? 'admin'),
                'role' => 'admin',
                'name' => $adminName,
            ];
        }
    } else {
        $users = $store['state']['users'] ?? createDefaultUsers();
        foreach ($users as $u) {
            $uName = strtolower(trim((string)($u['username'] ?? '')));
            $uPass = (string)($u['password'] ?? '');
            if ($uName !== '' && $uName === $usernameLower && hash_equals($uPass, $password)) {
                if (isset($u['aktif']) && $u['aktif'] === false) {
                    $kelas = (string)($u['kelas'] ?? '');
                    sendJson([
                        'ok' => false,
                        'message' => "Akun Wali Kelas {$kelas} sedang dinonaktifkan oleh Admin.",
                    ], 403);
                }
                $matchedUser = [
                    'username' => (string)$u['username'],
                    'role' => 'guru',
                    'kelas' => (string)$u['kelas'],
                    'name' => (string)($u['nama'] ?? ('Wali Kelas ' . $u['kelas'])),
                    'nip' => (string)($u['nip'] ?? '-'),
                ];
                break;
            }
        }
    }

    if (!$matchedUser) {
        sendJson([
            'ok' => false,
            'message' => 'Username atau password tidak sesuai. Silakan periksa kembali atau hubungi Administrator.',
        ], 401);
    }

    startAppSession();
    @session_regenerate_id(true);
    $matchedUser['loginAt'] = gmdate('c');
    $_SESSION['sko_user'] = $matchedUser;

    sendJson([
        'ok' => true,
        'authenticated' => true,
        'user' => $matchedUser,
        'version' => (int)$store['version'],
    ]);
}

sendJson(['ok' => false, 'message' => 'Aksi tidak dikenal.'], 400);
