<?php
declare(strict_types=1);

route('POST', 'auth/login', function () {
    $b = body();
    return login(req($b, 'username', 'User ID'), (string) ($b['password'] ?? ''));
});

route('POST', 'auth/logout', function () {
    if ($t = bearer_token()) q('DELETE FROM sessions WHERE token = ?', [hash('sha256', $t)]);
    return ['ok' => true];
});

route('GET', 'auth/me', fn() => ['user' => require_login()]);

route('POST', 'auth/password', function () {
    $u = require_login();
    $b = body();
    $cur = row('SELECT password_hash FROM users WHERE id = ?', [$u['id']]);
    if (!password_verify((string) ($b['current'] ?? ''), $cur['password_hash'])) fail('Current password is wrong');
    $new = (string) ($b['new'] ?? '');
    if (strlen($new) < 6) fail('New password must be at least 6 characters');
    q('UPDATE users SET password_hash = ? WHERE id = ?', [password_hash($new, PASSWORD_DEFAULT), $u['id']]);
    return ['ok' => true];
});

// ---- admin: user management ----
route('GET', 'users', function () {
    require_web();
    return rows('SELECT u.id, u.username, u.name, u.role, u.active, u.staff_id, s.staff_code FROM users u LEFT JOIN staff s ON s.id = u.staff_id ORDER BY u.role, u.name');
});

route('POST', 'users', function () {
    require_admin();
    $b = body();
    $pw = (string) ($b['password'] ?? '');
    if (strlen($pw) < 6) fail('Password must be at least 6 characters');
    $id = insert('users', [
        'username' => req($b, 'username', 'User ID'),
        'name' => req($b, 'name', 'Name'),
        'role' => one_of($b['role'] ?? 'staff', ['admin', 'staff', 'website'], 'Role', false),
        'staff_id' => int_or_null($b['staff_id'] ?? null),
        'password_hash' => password_hash($pw, PASSWORD_DEFAULT),
    ]);
    return ['id' => $id];
});

route('PUT', 'users/{id}', function ($a) {
    $me = require_admin();
    $b = body();
    $d = [];
    foreach (['name', 'username'] as $k) if (isset($b[$k])) $d[$k] = req($b, $k);
    if (isset($b['role'])) $d['role'] = one_of($b['role'], ['admin', 'staff', 'website'], 'Role', false);
    if (isset($b['active'])) $d['active'] = $b['active'] ? 1 : 0;
    if (!empty($b['password'])) {
        if (strlen((string) $b['password']) < 6) fail('Password must be at least 6 characters');
        $d['password_hash'] = password_hash((string) $b['password'], PASSWORD_DEFAULT);
    }
    if ((int) $a['id'] === (int) $me['id'] && (isset($d['active']) && !$d['active'] || ($d['role'] ?? 'admin') !== 'admin')) fail('You cannot disable or demote yourself');
    update('users', (int) $a['id'], $d);
    if (isset($d['password_hash']) || isset($d['active'])) q('DELETE FROM sessions WHERE user_id = ?', [(int) $a['id']]);
    return ['ok' => true];
});

// First-time setup: creates the first admin. Works only while there are no users.
route('GET', 'setup', fn() => ['needed' => (int) val('SELECT COUNT(*) FROM users') === 0]);
route('POST', 'setup', function () {
    if ((int) val('SELECT COUNT(*) FROM users') > 0) fail('Setup is already done', 403);
    $b = body();
    $pw = (string) ($b['password'] ?? '');
    if (strlen($pw) < 8) fail('Admin password must be at least 8 characters');
    insert('users', ['username' => req($b, 'username', 'User ID'), 'name' => req($b, 'name', 'Name'), 'role' => 'admin', 'password_hash' => password_hash($pw, PASSWORD_DEFAULT)]);
    return login($b['username'], $pw);
});
