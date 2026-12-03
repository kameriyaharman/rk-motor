<?php
declare(strict_types=1);

function bearer_token(): ?string {
    $h = $_SERVER['HTTP_AUTHORIZATION'] ?? $_SERVER['REDIRECT_HTTP_AUTHORIZATION'] ?? '';
    if (preg_match('/Bearer\s+(\S+)/i', $h, $m)) return $m[1];
    return $_SERVER['HTTP_X_AUTH_TOKEN'] ?? null; // fallback for hosts that strip Authorization
}

function current_user(): ?array {
    static $u = false;
    if ($u !== false) return $u;
    $t = bearer_token();
    $u = $t ? row('SELECT u.id, u.username, u.name, u.role, u.staff_id FROM sessions s JOIN users u ON u.id = s.user_id
                   WHERE s.token = ? AND s.expires_at > NOW() AND u.active = 1', [hash('sha256', $t)]) : null;
    return $u;
}

function require_login(): array { $u = current_user(); if (!$u) fail('Please log in', 401); return $u; }
function require_admin(): array { $u = require_login(); if ($u['role'] !== 'admin') fail('Admin only', 403); return $u; }

function login(string $username, string $password): array {
    $u = row('SELECT * FROM users WHERE username = ? AND active = 1', [$username]);
    // Staff can also log in with their staff ID (BKM/STF/107).
    if (!$u) {
        $u = row('SELECT u.* FROM users u JOIN staff s ON s.id = u.staff_id WHERE s.staff_code = ? AND u.active = 1', [$username]);
    }
    if (!$u || !password_verify($password, $u['password_hash'])) fail('Wrong user ID or password', 401);
    $token = bin2hex(random_bytes(32));
    q('INSERT INTO sessions (token, user_id, expires_at) VALUES (?, ?, DATE_ADD(NOW(), INTERVAL ? DAY))',
      [hash('sha256', $token), $u['id'], (int) (cfg('session_days') ?: 30)]);
    q('DELETE FROM sessions WHERE expires_at < NOW()');
    return ['token' => $token, 'user' => ['id' => $u['id'], 'name' => $u['name'], 'role' => $u['role'], 'staff_id' => $u['staff_id'], 'username' => $u['username']]];
}
