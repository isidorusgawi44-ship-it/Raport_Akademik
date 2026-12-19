<?php
declare(strict_types=1);
require_once __DIR__ . '/common.php';

if (strtoupper((string)($_SERVER['REQUEST_METHOD'] ?? 'GET')) !== 'POST') {
    sendJson(['ok' => false, 'message' => 'Metode permintaan tidak didukung.'], 405);
}

verifySameOriginPost();
$body = readJsonBody();
$type = (string)($body['type'] ?? '');

$result = withStoreLock(function (array $store) use ($type, $body) {
    $user = getAuthenticatedUserFromStore($store);
    if (!$user) {
        sendJson(['ok' => false, 'message' => 'Sesi berakhir. Silakan login kembali.'], 401);
    }

    $isAdmin = ($user['role'] === 'admin');
    $guruKelas = $isAdmin ? '' : (string)($user['kelas'] ?? '');
    $state = $store['state'];

    if ($type === 'seed_if_empty') {
        if ((int)$store['version'] > 0) {
            return [
                '__save' => false,
                'response' => [
                    'ok' => true,
                    'seeded' => false,
                    'version' => (int)$store['version'],
                ],
            ];
        }
        if (!$isAdmin) {
            sendJson(['ok' => false, 'message' => 'Hanya Administrator yang dapat melakukan inisialisasi awal.'], 403);
        }
        $incomingState = $body['state'] ?? null;
        if (!is_array($incomingState)) {
            sendJson(['ok' => false, 'message' => 'Payload state awal tidak valid.'], 400);
        }
        $store['state'] = $incomingState;
        if (isset($body['logo']) && is_string($body['logo']) && preg_match('/^data:image\/(png|jpeg|jpg|webp);base64,/i', $body['logo'])) {
            if (strlen($body['logo']) <= 3000000) {
                $store['logo'] = $body['logo'];
            }
        }
        $store['version'] = 1;
        $store['updatedAt'] = gmdate('c');
        return [
            '__save' => true,
            'store' => $store,
            'response' => [
                'ok' => true,
                'seeded' => true,
                'version' => 1,
                'updatedAt' => $store['updatedAt'],
            ],
        ];
    }

    if ($type === 'logo') {
        $logo = $body['logo'] ?? null;
        if ($logo !== null) {
            if (!is_string($logo) || !preg_match('/^data:image\/(png|jpeg|jpg|webp);base64,/i', $logo)) {
                sendJson(['ok' => false, 'message' => 'Format gambar logo tidak didukung.'], 400);
            }
            if (strlen($logo) > 3000000) {
                sendJson(['ok' => false, 'message' => 'Ukuran berkas logo terlalu besar (maks 2 MB).'], 400);
            }
        }
        $store['logo'] = $logo;
        $store['version'] = ((int)$store['version']) + 1;
        $store['updatedAt'] = gmdate('c');
        return [
            '__save' => true,
            'store' => $store,
            'response' => [
                'ok' => true,
                'version' => $store['version'],
                'updatedAt' => $store['updatedAt'],
            ],
        ];
    }

    if ($type !== 'patch') {
        sendJson(['ok' => false, 'message' => 'Tipe penyimpanan tidak dikenali.'], 400);
    }

    $patch = $body['patch'] ?? null;
    if (!is_array($patch)) {
        sendJson(['ok' => false, 'message' => 'Data pembaruan (patch) tidak valid.'], 400);
    }

    $changed = false;

    // 1. Identitas per kelas
    if (isset($patch['identitiesByClass']) && is_array($patch['identitiesByClass'])) {
        if (!is_array($state['identitiesByClass'])) {
            $state['identitiesByClass'] = [];
        }
        foreach ($patch['identitiesByClass'] as $kelas => $idObj) {
            if (!in_array($kelas, APP_CLASSES, true) || !is_array($idObj)) {
                continue;
            }
            if (!$isAdmin && $kelas !== $guruKelas) {
                continue;
            }
            $idObj['kelas'] = $kelas;
            $idObj['fase'] = getFaseForClass($kelas);
            $state['identitiesByClass'][$kelas] = $idObj;
            $changed = true;
        }
    }
    if (isset($patch['deletedIdentityClasses']) && is_array($patch['deletedIdentityClasses'])) {
        foreach ($patch['deletedIdentityClasses'] as $kelas) {
            if (!in_array($kelas, APP_CLASSES, true)) {
                continue;
            }
            if (!$isAdmin && $kelas !== $guruKelas) {
                continue;
            }
            if (isset($state['identitiesByClass'][$kelas])) {
                unset($state['identitiesByClass'][$kelas]);
                $changed = true;
            }
        }
    }

    // 2. Ringkasan kelas
    if (isset($patch['classes']) && is_array($patch['classes'])) {
        $byName = [];
        foreach ($state['classes'] as $c) {
            if (isset($c['nama'])) {
                $byName[$c['nama']] = $c;
            }
        }
        foreach ($patch['classes'] as $kelas => $clsObj) {
            if (!in_array($kelas, APP_CLASSES, true) || !is_array($clsObj)) {
                continue;
            }
            if (!$isAdmin && $kelas !== $guruKelas) {
                continue;
            }
            $byName[$kelas] = [
                'nama' => $kelas,
                'fase' => getFaseForClass($kelas),
                'wali' => (string)($clsObj['wali'] ?? ($byName[$kelas]['wali'] ?? 'Belum diatur')),
                'status' => (string)($clsObj['status'] ?? ($byName[$kelas]['status'] ?? 'Belum Diisi')),
            ];
            $changed = true;
        }
        $rebuiltClasses = [];
        foreach (APP_CLASSES as $kelas) {
            $rebuiltClasses[] = $byName[$kelas] ?? [
                'nama' => $kelas,
                'fase' => getFaseForClass($kelas),
                'wali' => 'Belum diatur',
                'status' => 'Belum Diisi',
            ];
        }
        $state['classes'] = $rebuiltClasses;
    }

    // 3. Siswa per kelas (mencegah antar kelas saling menimpa)
    if (isset($patch['studentsByClass']) && is_array($patch['studentsByClass'])) {
        $existingStudents = is_array($state['students'] ?? null) ? $state['students'] : [];
        foreach ($patch['studentsByClass'] as $kelas => $classStudents) {
            if (!in_array($kelas, APP_CLASSES, true) || !is_array($classStudents)) {
                continue;
            }
            if (!$isAdmin && $kelas !== $guruKelas) {
                continue;
            }
            $existingStudents = array_values(array_filter($existingStudents, function ($s) use ($kelas) {
                return !is_array($s) || (($s['diKelas'] ?? '') !== $kelas);
            }));
            foreach ($classStudents as $s) {
                if (!is_array($s) || empty($s['id'])) {
                    continue;
                }
                $s['diKelas'] = $kelas;
                $existingStudents[] = $s;
            }
            $changed = true;
        }
        $state['students'] = $existingStudents;
    }

    // Peta siswa -> kelas untuk validasi kepemilikan data pendukung oleh Guru
    $studentClassMap = [];
    foreach ($state['students'] as $s) {
        if (is_array($s) && !empty($s['id']) && !empty($s['diKelas'])) {
            $studentClassMap[(string)$s['id']] = (string)$s['diKelas'];
        }
    }

    // 4. KKTP (pertahankan nilai tingkat X / XI / XII yang bukan milik pengirim agar antar tingkat tidak saling hapus)
    if (isset($patch['kktpRows']) && is_array($patch['kktpRows'])) {
        $sourceKelas = (string)($patch['kktpSourceKelas'] ?? ($isAdmin ? ($state['kktpActiveKelas'] ?? 'XB') : $guruKelas));
        if (!in_array($sourceKelas, APP_CLASSES, true)) {
            $sourceKelas = $isAdmin ? 'XB' : $guruKelas;
        }
        $sourceLvl = getTingkatForClass($sourceKelas);
        $prevRows = is_array($state['kktpRows'] ?? null) ? $state['kktpRows'] : [];
        $prevByMapel = [];
        foreach ($prevRows as $pr) {
            if (is_array($pr) && isset($pr['mapel'])) {
                $key = strtolower(trim((string)$pr['mapel']));
                if ($key !== '' && $key !== '-') {
                    $prevByMapel[$key] = $pr;
                }
            }
        }
        $lockedReligions = ['Agama Islam', 'Agama Katolik', 'Agama Kristen'];
        $mergedRows = [];
        foreach (array_slice($patch['kktpRows'], 0, 25) as $idx => $row) {
            if (!is_array($row)) {
                continue;
            }
            $isRel = $idx < 3;
            $mapel = $isRel ? $lockedReligions[$idx] : (string)($row['mapel'] ?? '');
            $mapelKey = strtolower(trim($mapel));
            $prevRow = ($mapelKey !== '' && isset($prevByMapel[$mapelKey])) ? $prevByMapel[$mapelKey] : ($prevRows[$idx] ?? []);
            $newRow = [
                'mapel' => $mapel,
                'x' => $sourceLvl === 'x' ? (string)($row['x'] ?? '') : (string)($prevRow['x'] ?? ($row['x'] ?? '')),
                'xi' => $sourceLvl === 'xi' ? (string)($row['xi'] ?? '') : (string)($prevRow['xi'] ?? ($row['xi'] ?? '')),
                'xii' => $sourceLvl === 'xii' ? (string)($row['xii'] ?? '') : (string)($prevRow['xii'] ?? ($row['xii'] ?? '')),
                'lockedReligion' => $isRel,
            ];
            $mergedRows[] = $newRow;
        }
        if (count($mergedRows) > 0) {
            $state['kktpRows'] = $mergedRows;
            if ($isAdmin && isset($patch['kktpActiveKelas']) && in_array($patch['kktpActiveKelas'], APP_CLASSES, true)) {
                $state['kktpActiveKelas'] = $patch['kktpActiveKelas'];
            }
            $changed = true;
        }
    }

    // 5. Nilai & CP per mapel & kelas (key: KELAS__NamaMapel)
    if (isset($patch['mapelScores']) && is_array($patch['mapelScores'])) {
        if (!is_array($state['mapelScores'])) {
            $state['mapelScores'] = [];
        }
        foreach ($patch['mapelScores'] as $bucketKey => $bucketVal) {
            if (!is_string($bucketKey) || strpos($bucketKey, '__') === false || !is_array($bucketVal)) {
                continue;
            }
            $parts = explode('__', $bucketKey, 2);
            $kelas = $parts[0] ?? '';
            if (!in_array($kelas, APP_CLASSES, true)) {
                continue;
            }
            if (!$isAdmin && $kelas !== $guruKelas) {
                continue;
            }
            $state['mapelScores'][$bucketKey] = $bucketVal;
            $changed = true;
        }
    }

    // 6. Data Pendukung Rapor per studentId (absensi, ekskul, kokurikuler, catatanWali, keputusan)
    $studentMapFields = ['absensiData', 'ekskulData', 'kokurikulerData', 'catatanWaliData', 'keputusanData'];
    foreach ($studentMapFields as $field) {
        if (!isset($patch[$field]) || !is_array($patch[$field])) {
            continue;
        }
        if (!is_array($state[$field])) {
            $state[$field] = [];
        }
        foreach ($patch[$field] as $studentId => $val) {
            $sid = (string)$studentId;
            if ($sid === '') {
                continue;
            }
            if (!$isAdmin) {
                $ownerClass = $studentClassMap[$sid] ?? '';
                // Izinkan juga kunci kosong per kelas hanya jika berawalan kelas guru, selain itu wajib milik kelas guru
                if ($ownerClass !== $guruKelas) {
                    continue;
                }
            }
            if ($val === '__DELETE__') {
                unset($state[$field][$sid]);
            } else {
                $state[$field][$sid] = $val;
            }
            $changed = true;
        }
    }

    // 7. Manajemen Pengguna (khusus Admin)
    if (isset($patch['users']) && is_array($patch['users']) && $isAdmin) {
        $incomingByKelas = [];
        $usedUsernames = ['admin' => true];
        $validUsers = true;
        foreach ($patch['users'] as $u) {
            if (!is_array($u) || !isset($u['kelas']) || !in_array($u['kelas'], APP_CLASSES, true)) {
                continue;
            }
            $uname = trim((string)($u['username'] ?? ''));
            $upass = trim((string)($u['password'] ?? ''));
            $unameLower = strtolower($uname);
            if ($uname === '' || $upass === '' || isset($usedUsernames[$unameLower])) {
                $validUsers = false;
                break;
            }
            $usedUsernames[$unameLower] = true;
            $incomingByKelas[$u['kelas']] = $u;
        }
        if ($validUsers && count($incomingByKelas) > 0) {
            $nextUsers = [];
            foreach (createDefaultUsers() as $idx => $defU) {
                $kelas = $defU['kelas'];
                $in = $incomingByKelas[$kelas] ?? null;
                $nextUsers[] = is_array($in) ? [
                    'id' => (string)($in['id'] ?? $defU['id']),
                    'kelas' => $kelas,
                    'nama' => (string)($in['nama'] ?? $defU['nama']),
                    'nip' => isset($in['nip']) ? (string)$in['nip'] : '-',
                    'statusPeg' => (isset($in['statusPeg']) && $in['statusPeg'] === 'PPPK') ? 'PPPK' : 'PNS',
                    'username' => trim((string)$in['username']),
                    'password' => trim((string)$in['password']),
                    'role' => 'guru',
                    'aktif' => !isset($in['aktif']) || $in['aktif'] !== false,
                ] : $defU;
            }
            $state['users'] = $nextUsers;
            $changed = true;
        }
    }

    if (!$changed) {
        return [
            '__save' => false,
            'response' => [
                'ok' => true,
                'version' => (int)$store['version'],
                'updatedAt' => (string)($store['updatedAt'] ?? ''),
                'changed' => false,
            ],
        ];
    }

    $store['state'] = $state;
    $store['version'] = ((int)$store['version']) + 1;
    $store['updatedAt'] = gmdate('c');

    return [
        '__save' => true,
        'store' => $store,
        'response' => [
            'ok' => true,
            'version' => $store['version'],
            'updatedAt' => $store['updatedAt'],
            'changed' => true,
        ],
    ];
});

sendJson($result);
