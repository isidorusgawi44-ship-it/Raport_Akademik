<?php
declare(strict_types=1);

define('APP_CLASSES', ['XA', 'XB', 'XC', 'XIA', 'XIB', 'XIC', 'XIIA', 'XIIB', 'XIIC']);
define('STORAGE_DIR', dirname(__DIR__) . DIRECTORY_SEPARATOR . 'storage');
define('DATA_FILE', STORAGE_DIR . DIRECTORY_SEPARATOR . 'rapor_data.json');
define('LOCK_FILE', STORAGE_DIR . DIRECTORY_SEPARATOR . 'rapor.lock');

function isHttpsRequest(): bool
{
    if (!empty($_SERVER['HTTPS']) && strtolower((string)$_SERVER['HTTPS']) !== 'off') {
        return true;
    }
    if (!empty($_SERVER['HTTP_X_FORWARDED_PROTO']) && strtolower((string)$_SERVER['HTTP_X_FORWARDED_PROTO']) === 'https') {
        return true;
    }
    if (!empty($_SERVER['SERVER_PORT']) && (int)$_SERVER['SERVER_PORT'] === 443) {
        return true;
    }
    return false;
}

function getAppCookiePath(): string
{
    $scriptName = str_replace('\\', '/', (string)($_SERVER['SCRIPT_NAME'] ?? '/api/index.php'));
    $apiDir = str_replace('\\', '/', dirname($scriptName));
    $baseDir = str_replace('\\', '/', dirname($apiDir));
    if ($baseDir === '' || $baseDir === '.' || $baseDir === '/') {
        return '/';
    }
    return '/' . trim($baseDir, '/') . '/';
}

function startAppSession(): void
{
    if (session_status() === PHP_SESSION_ACTIVE) {
        return;
    }
    session_name('SKO_RAPOR_SID');
    $cookieParams = [
        'lifetime' => 60 * 60 * 24 * 7,
        'path' => getAppCookiePath(),
        'secure' => isHttpsRequest(),
        'httponly' => true,
        'samesite' => 'Lax',
    ];
    if (PHP_VERSION_ID >= 70300) {
        session_set_cookie_params($cookieParams);
    } else {
        session_set_cookie_params(
            $cookieParams['lifetime'],
            $cookieParams['path'] . '; samesite=Lax',
            '',
            $cookieParams['secure'],
            $cookieParams['httponly']
        );
    }
    @session_start();
}

function sendJson(array $payload, int $status = 200): void
{
    if (!headers_sent()) {
        http_response_code($status);
        header('Content-Type: application/json; charset=UTF-8');
        header('Cache-Control: no-store, no-cache, must-revalidate, max-age=0');
        header('Pragma: no-cache');
        header('X-Content-Type-Options: nosniff');
    }
    echo json_encode($payload, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
    exit;
}

function readJsonBody(): array
{
    $raw = file_get_contents('php://input');
    if ($raw === false || trim($raw) === '') {
        return [];
    }
    $decoded = json_decode($raw, true);
    return is_array($decoded) ? $decoded : [];
}

function verifySameOriginPost(): void
{
    if (strtoupper((string)($_SERVER['REQUEST_METHOD'] ?? 'GET')) !== 'POST') {
        return;
    }
    $host = strtolower((string)($_SERVER['HTTP_X_FORWARDED_HOST'] ?? $_SERVER['HTTP_HOST'] ?? ''));
    if ($host !== '' && strpos($host, ',') !== false) {
        $host = trim(explode(',', $host)[0]);
    }
    $origin = (string)($_SERVER['HTTP_ORIGIN'] ?? '');
    if ($origin !== '' && $host !== '') {
        $originHost = strtolower((string)parse_url($origin, PHP_URL_HOST));
        $originPort = parse_url($origin, PHP_URL_PORT);
        $originAuthority = $originPort ? ($originHost . ':' . $originPort) : $originHost;
        $hostNoPort = explode(':', $host)[0];
        if ($originAuthority !== $host && $originHost !== $hostNoPort) {
            sendJson(['ok' => false, 'message' => 'Origin permintaan tidak valid.'], 403);
        }
    }
}

function ensureStorageProtected(): void
{
    if (!is_dir(STORAGE_DIR)) {
        @mkdir(STORAGE_DIR, 0755, true);
    }
    $htaccessPath = STORAGE_DIR . DIRECTORY_SEPARATOR . '.htaccess';
    if (!file_exists($htaccessPath)) {
        $rules = "Options -Indexes\n"
            . "<IfModule mod_authz_core.c>\n    Require all denied\n</IfModule>\n"
            . "<IfModule !mod_authz_core.c>\n    Order allow,deny\n    Deny from all\n</IfModule>\n";
        @file_put_contents($htaccessPath, $rules);
    }
    $indexHtmlPath = STORAGE_DIR . DIRECTORY_SEPARATOR . 'index.html';
    if (!file_exists($indexHtmlPath)) {
        @file_put_contents($indexHtmlPath, '<!doctype html><title>Forbidden</title>');
    }
}

function getFaseForClass(string $kelas): string
{
    return in_array($kelas, ['XA', 'XB', 'XC'], true) ? 'E' : 'F';
}

function getTingkatForClass(string $kelas): string
{
    if (in_array($kelas, ['XA', 'XB', 'XC'], true)) {
        return 'x';
    }
    if (in_array($kelas, ['XIA', 'XIB', 'XIC'], true)) {
        return 'xi';
    }
    return 'xii';
}

function createDefaultUsers(): array
{
    $users = [];
    foreach (APP_CLASSES as $idx => $kelas) {
        $users[] = [
            'id' => 'usr_' . ($idx + 1),
            'kelas' => $kelas,
            'nama' => 'Wali Kelas ' . $kelas,
            'nip' => '-',
            'statusPeg' => 'PNS',
            'username' => 'wali' . strtolower($kelas),
            'password' => 'guru123',
            'role' => 'guru',
            'aktif' => true,
        ];
    }
    return $users;
}

function createDefaultClasses(): array
{
    $classes = [];
    foreach (APP_CLASSES as $kelas) {
        $classes[] = [
            'nama' => $kelas,
            'fase' => getFaseForClass($kelas),
            'wali' => 'Belum diatur',
            'status' => 'Belum Diisi',
        ];
    }
    return $classes;
}

function createDefaultKktpRows(): array
{
    $religions = ['Agama Islam', 'Agama Katolik', 'Agama Kristen'];
    $others = [
        'Pendidikan Pancasila',
        'Bahasa Indonesia',
        'Bahasa Inggris',
        'Matematika',
        'Fisika',
        'Kimia',
        'Biologi',
        'Sosiologi',
        'Ekonomi',
        'Sejarah',
        'Geografi',
        'PJOK',
        'Informatika',
        'Seni Musik',
        'Prakarya',
        'Koding dan Kecerdasan Artifisial (KKA)',
        '-',
    ];
    $rows = [];
    foreach ($religions as $m) {
        $rows[] = ['mapel' => $m, 'x' => '79', 'xi' => '', 'xii' => '', 'lockedReligion' => true];
    }
    foreach ($others as $m) {
        $rows[] = ['mapel' => $m, 'x' => ($m === '-' ? '' : '79'), 'xi' => '', 'xii' => '', 'lockedReligion' => false];
    }
    return $rows;
}

function createDefaultIdentity(): array
{
    return [
        'namaSekolah' => 'SMAN Keberbakatan Olahraga Flobamorata Kupang',
        'npsn' => '69446086',
        'nis' => '-',
        'alamat' => 'Jln. W. J. Lalamentik, Kompleks Stadion Oepoi',
        'kelurahan' => 'Oebobo',
        'kecamatan' => 'Oebufu',
        'kotaKab' => 'Kota Kupang',
        'provinsi' => 'Nusa Tenggara Timur (NTT)',
        'website' => 'www.skoflobamorata.sch.id',
        'email' => 'smanko.flobamorata@gmail.com',
        'kepalaSekolah' => 'Hironimus Pati, S.Pd.,M.M.',
        'nipKepsek' => '19840208 201001 1 014',
        'namaWaliKelas' => '',
        'nipWaliKelas' => '',
        'statusPegWali' => 'PNS',
        'kelas' => 'XB',
        'fase' => 'E',
        'semester' => 'I/Ganjil',
        'tahunPelajaran' => '2025/2026',
        'tempatPenilaian' => 'Kupang',
        'tanggal' => '14',
        'bulan' => 'Desember',
        'tahun' => '2026',
    ];
}

function createDefaultSampleStudents(): array
{
    return [
        [
            'id' => 'stu_sample_1',
            'nama' => 'Ahmad Rifai Ratuloly',
            'nis' => '2025001',
            'nisn' => '0104829101',
            'jk' => 'Laki_Laki',
            'agama' => 'Islam',
            'cabor' => 'Sepak Takraw',
            'tempatLahir' => 'Waiwerang',
            'tanggalLahir' => '12',
            'bulanLahir' => 'Juni',
            'tahunLahir' => '2010',
            'statusKeluarga' => 'Anak Kandung',
            'anakKe' => 'Satu',
            'alamat' => 'Waiwerang kota , RT 001 RW 001 Kecamatan Adonara Timur Kabupaten Flores Timur',
            'telepon' => '081237766587',
            'sekolahAsal' => 'SMP Negeri 21 Mataram',
            'diKelas' => 'XB',
            'tglDiterima' => '07',
            'blnDiterima' => 'Juli',
            'thnDiterima' => '2025',
            'namaAyah' => 'Mohammad Ikhsan Ratuloly',
            'namaIbu' => 'Syarifah Kasmin',
            'alamatOrtu' => 'Waiwerang kota , RT 001 RW 001 Kecamatan Adonara Timur Kabupaten Flores Timur',
            'telpOrtu' => '081337988369',
            'kerjaAyah' => 'Wiraswasta',
            'kerjaIbu' => 'Guru',
            'waliNama' => '-',
            'waliAlamat' => '-',
            'waliTelp' => '-',
            'waliKerja' => '-',
        ],
        [
            'id' => 'stu_sample_2',
            'nama' => 'Yohanes Baptista Nggadas',
            'nis' => '2025002',
            'nisn' => '0109283741',
            'jk' => 'Laki_Laki',
            'agama' => 'Khatolik',
            'cabor' => 'Sepak Bola',
            'tempatLahir' => 'Maumere',
            'tanggalLahir' => '18',
            'bulanLahir' => 'Februari',
            'tahunLahir' => '2010',
            'statusKeluarga' => 'Anak Kandung',
            'anakKe' => 'Satu',
            'alamat' => 'Jl. Akasia RT 15 RW 004 Nangameting Kecamatan Alok Timur Sikka',
            'telepon' => '082144556677',
            'sekolahAsal' => 'SMPK Frater Maumere',
            'diKelas' => 'XB',
            'tglDiterima' => '07',
            'blnDiterima' => 'Juli',
            'thnDiterima' => '2025',
            'namaAyah' => 'Petrus Nggadas',
            'namaIbu' => 'Maria Goreti',
            'alamatOrtu' => 'Jl. Akasia RT 15 RW 004 Nangameting Kecamatan Alok Timur Sikka',
            'telpOrtu' => '081234567890',
            'kerjaAyah' => 'Petani',
            'kerjaIbu' => 'Ibu Rumah Tangga',
            'waliNama' => '-',
            'waliAlamat' => '-',
            'waliTelp' => '-',
            'waliKerja' => '-',
        ],
    ];
}

function createDefaultStore(): array
{
    return [
        'version' => 0,
        'updatedAt' => gmdate('c'),
        'logo' => null,
        'state' => [
            'identity' => createDefaultIdentity(),
            'identitiesByClass' => new stdClass(),
            'classes' => createDefaultClasses(),
            'students' => createDefaultSampleStudents(),
            'kktpActiveKelas' => 'XB',
            'kktpRows' => createDefaultKktpRows(),
            'mapelScores' => new stdClass(),
            'absensiData' => new stdClass(),
            'ekskulData' => new stdClass(),
            'kokurikulerData' => new stdClass(),
            'catatanWaliData' => new stdClass(),
            'keputusanData' => new stdClass(),
            'users' => createDefaultUsers(),
            'totalMapel' => 19,
            'kesiapanPersen' => 0,
        ],
    ];
}

function normalizeStoreStructure(array $raw): array
{
    $defaults = createDefaultStore();
    $state = isset($raw['state']) && is_array($raw['state']) ? $raw['state'] : [];
    $usersByKelas = [];
    if (isset($state['users']) && is_array($state['users'])) {
        foreach ($state['users'] as $u) {
            if (is_array($u) && isset($u['kelas']) && in_array($u['kelas'], APP_CLASSES, true)) {
                $usersByKelas[$u['kelas']] = $u;
            }
        }
    }
    $normalizedUsers = [];
    foreach (createDefaultUsers() as $defU) {
        $kelas = $defU['kelas'];
        $ex = $usersByKelas[$kelas] ?? null;
        if (is_array($ex)) {
            $normalizedUsers[] = [
                'id' => (string)($ex['id'] ?? $defU['id']),
                'kelas' => $kelas,
                'nama' => (string)($ex['nama'] ?? $defU['nama']),
                'nip' => isset($ex['nip']) ? (string)$ex['nip'] : $defU['nip'],
                'statusPeg' => (isset($ex['statusPeg']) && $ex['statusPeg'] === 'PPPK') ? 'PPPK' : 'PNS',
                'username' => trim((string)($ex['username'] ?? $defU['username'])),
                'password' => (isset($ex['password']) && $ex['password'] !== '') ? (string)$ex['password'] : $defU['password'],
                'role' => 'guru',
                'aktif' => !isset($ex['aktif']) || $ex['aktif'] !== false,
            ];
        } else {
            $normalizedUsers[] = $defU;
        }
    }

    $classesByName = [];
    if (isset($state['classes']) && is_array($state['classes'])) {
        foreach ($state['classes'] as $c) {
            if (is_array($c) && isset($c['nama'])) {
                $classesByName[$c['nama']] = $c;
            }
        }
    }
    $normalizedClasses = [];
    foreach (APP_CLASSES as $kelas) {
        $ex = $classesByName[$kelas] ?? [];
        $normalizedClasses[] = [
            'nama' => $kelas,
            'fase' => getFaseForClass($kelas),
            'wali' => isset($ex['wali']) && $ex['wali'] !== '' ? (string)$ex['wali'] : 'Belum diatur',
            'status' => isset($ex['status']) && $ex['status'] !== '' ? (string)$ex['status'] : 'Belum Diisi',
        ];
    }

    $mergedState = [
        'identity' => array_merge(createDefaultIdentity(), is_array($state['identity'] ?? null) ? $state['identity'] : []),
        'identitiesByClass' => is_array($state['identitiesByClass'] ?? null) ? $state['identitiesByClass'] : [],
        'classes' => $normalizedClasses,
        'students' => is_array($state['students'] ?? null) ? array_values($state['students']) : createDefaultSampleStudents(),
        'kktpActiveKelas' => (isset($state['kktpActiveKelas']) && in_array($state['kktpActiveKelas'], APP_CLASSES, true)) ? $state['kktpActiveKelas'] : 'XB',
        'kktpRows' => (isset($state['kktpRows']) && is_array($state['kktpRows']) && count($state['kktpRows']) > 0) ? array_values($state['kktpRows']) : createDefaultKktpRows(),
        'mapelScores' => is_array($state['mapelScores'] ?? null) ? $state['mapelScores'] : [],
        'absensiData' => is_array($state['absensiData'] ?? null) ? $state['absensiData'] : [],
        'ekskulData' => is_array($state['ekskulData'] ?? null) ? $state['ekskulData'] : [],
        'kokurikulerData' => is_array($state['kokurikulerData'] ?? null) ? $state['kokurikulerData'] : [],
        'catatanWaliData' => is_array($state['catatanWaliData'] ?? null) ? $state['catatanWaliData'] : [],
        'keputusanData' => is_array($state['keputusanData'] ?? null) ? $state['keputusanData'] : [],
        'users' => $normalizedUsers,
        'totalMapel' => isset($state['totalMapel']) ? (int)$state['totalMapel'] : 19,
        'kesiapanPersen' => isset($state['kesiapanPersen']) ? (int)$state['kesiapanPersen'] : 0,
    ];

    return [
        'version' => isset($raw['version']) ? (int)$raw['version'] : $defaults['version'],
        'updatedAt' => isset($raw['updatedAt']) ? (string)$raw['updatedAt'] : $defaults['updatedAt'],
        'logo' => (isset($raw['logo']) && is_string($raw['logo'])) ? $raw['logo'] : null,
        'state' => $mergedState,
    ];
}

function readStoreFileUnlocked(): array
{
    ensureStorageProtected();
    if (!file_exists(DATA_FILE)) {
        return createDefaultStore();
    }
    $content = @file_get_contents(DATA_FILE);
    if ($content === false || trim($content) === '') {
        return createDefaultStore();
    }
    $decoded = json_decode($content, true);
    if (!is_array($decoded)) {
        return createDefaultStore();
    }
    return normalizeStoreStructure($decoded);
}

function withStoreLock(callable $fn)
{
    ensureStorageProtected();
    $lockHandle = @fopen(LOCK_FILE, 'c+');
    if ($lockHandle === false) {
        sendJson(['ok' => false, 'message' => 'Folder storage tidak dapat ditulis. Atur permission folder storage ke 755/775.'], 500);
    }
    if (!@flock($lockHandle, LOCK_EX)) {
        @fclose($lockHandle);
        sendJson(['ok' => false, 'message' => 'Gagal mengunci berkas penyimpanan server.'], 500);
    }
    try {
        $store = readStoreFileUnlocked();
        $result = $fn($store);
        if (is_array($result) && isset($result['__save']) && $result['__save'] === true) {
            $nextStore = normalizeStoreStructure($result['store']);
            $encoded = json_encode($nextStore, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
            if ($encoded === false) {
                throw new RuntimeException('Gagal mengkodekan data JSON.');
            }
            $tmpFile = DATA_FILE . '.tmp.' . getmypid();
            if (@file_put_contents($tmpFile, $encoded, LOCK_EX) === false) {
                throw new RuntimeException('Gagal menulis berkas penyimpanan sementara.');
            }
            if (!@rename($tmpFile, DATA_FILE)) {
                @unlink($tmpFile);
                if (@file_put_contents(DATA_FILE, $encoded, LOCK_EX) === false) {
                    throw new RuntimeException('Gagal memperbarui berkas rapor_data.json.');
                }
            }
            return $result['response'] ?? $nextStore;
        }
        return $result;
    } finally {
        @flock($lockHandle, LOCK_UN);
        @fclose($lockHandle);
    }
}

function getAuthenticatedUserFromStore(array $store): ?array
{
    startAppSession();
    $sess = $_SESSION['sko_user'] ?? null;
    if (!is_array($sess) || empty($sess['role'])) {
        return null;
    }
    if ($sess['role'] === 'admin') {
        return [
            'username' => 'admin',
            'role' => 'admin',
            'name' => 'Administrator SKO',
            'loginAt' => (string)($sess['loginAt'] ?? gmdate('c')),
        ];
    }
    if ($sess['role'] === 'guru' && !empty($sess['kelas'])) {
        $users = $store['state']['users'] ?? [];
        foreach ($users as $u) {
            if (($u['kelas'] ?? '') === $sess['kelas']) {
                if (isset($u['aktif']) && $u['aktif'] === false) {
                    return null;
                }
                return [
                    'username' => (string)$u['username'],
                    'role' => 'guru',
                    'kelas' => (string)$u['kelas'],
                    'name' => (string)$u['nama'],
                    'nip' => (string)($u['nip'] ?? '-'),
                    'loginAt' => (string)($sess['loginAt'] ?? gmdate('c')),
                ];
            }
        }
    }
    return null;
}

function sanitizeStateForSession(array $state, array $user): array
{
    $assocKeys = ['identitiesByClass', 'mapelScores', 'absensiData', 'ekskulData', 'kokurikulerData', 'catatanWaliData', 'keputusanData'];
    foreach ($assocKeys as $k) {
        if (!isset($state[$k]) || !is_array($state[$k]) || count($state[$k]) === 0) {
            $state[$k] = new stdClass();
        }
    }
    if (($user['role'] ?? '') !== 'admin' && isset($state['users']) && is_array($state['users'])) {
        $masked = [];
        foreach ($state['users'] as $u) {
            $copy = $u;
            $copy['password'] = '';
            $masked[] = $copy;
        }
        $state['users'] = $masked;
    }
    return $state;
}
