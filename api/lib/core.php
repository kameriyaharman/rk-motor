<?php
declare(strict_types=1);

// ---------- config / db ----------
function env_config(): array {
    $e = fn($k, $d = null) => (getenv($k) !== false && getenv($k) !== '') ? getenv($k) : $d;
    $host = $e('MYSQLHOST', $e('DB_HOST'));
    $scheme = (($_SERVER['HTTP_X_FORWARDED_PROTO'] ?? '') === 'https' || !empty($_SERVER['HTTPS'])) ? 'https' : 'http';
    $origins = array_filter(array_map('trim', explode(',', (string) $e('CORS_ORIGINS', ''))));
    if (!empty($_SERVER['HTTP_HOST'])) $origins[] = $scheme . '://' . $_SERVER['HTTP_HOST'];
    return [
        'db_dsn' => sprintf('mysql:host=%s;port=%s;dbname=%s;charset=utf8mb4', $host, $e('MYSQLPORT', $e('DB_PORT', '3306')), $e('MYSQLDATABASE', $e('DB_NAME'))),
        'db_user' => $e('MYSQLUSER', $e('DB_USER')),
        'db_pass' => $e('MYSQLPASSWORD', $e('DB_PASS')),
        'cors_origins' => array_merge($origins, ['https://localhost', 'capacitor://localhost', 'http://localhost']),
        'base_url' => $e('BASE_URL', !empty($_SERVER['HTTP_HOST']) ? $scheme . '://' . $_SERVER['HTTP_HOST'] . '/api' : ''),
        'session_days' => (int) $e('SESSION_DAYS', 30),
        'timezone' => 'Asia/Kolkata',
    ];
}

function cfg(string $key = null) {
    static $c = null;
    if ($c === null) {
        $file = __DIR__ . '/../config.php';
        if (is_file($file)) {
            $c = require $file;
        } elseif (getenv('MYSQLHOST') || getenv('DB_HOST')) {
            $c = env_config(); // Railway / Docker: settings come from environment variables
        } else {
            fail('config.php missing — copy config.sample.php to config.php', 500);
        }
    }
    return $key === null ? $c : ($c[$key] ?? null);
}

function db(): PDO {
    static $pdo = null;
    if ($pdo === null) {
        $dsn = cfg('db_dsn') ?: sprintf('mysql:host=%s;dbname=%s;charset=utf8mb4', cfg('db_host'), cfg('db_name'));
        $pdo = new PDO($dsn, cfg('db_user'), cfg('db_pass'), [
            PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION,
            PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
            PDO::ATTR_EMULATE_PREPARES => false,
        ]);
        $pdo->exec("SET time_zone = '+05:30'");
    }
    return $pdo;
}

function q(string $sql, array $p = []): PDOStatement { $s = db()->prepare($sql); $s->execute($p); return $s; }
function rows(string $sql, array $p = []): array { return q($sql, $p)->fetchAll(); }
function row(string $sql, array $p = []): ?array { $r = q($sql, $p)->fetch(); return $r === false ? null : $r; }
function val(string $sql, array $p = []) { $r = q($sql, $p)->fetchColumn(); return $r === false ? null : $r; }

function insert(string $table, array $data): int {
    $cols = array_keys($data);
    $sql = sprintf('INSERT INTO %s (%s) VALUES (%s)', $table, implode(',', $cols), implode(',', array_map(fn($c) => ':' . $c, $cols)));
    q($sql, $data);
    return (int) db()->lastInsertId();
}

function update(string $table, int $id, array $data): void {
    if (!$data) return;
    $set = implode(',', array_map(fn($c) => "$c = :$c", array_keys($data)));
    $data['__id'] = $id;
    q("UPDATE $table SET $set WHERE id = :__id", $data);
}

// ---------- http ----------
function json_out($data, int $code = 200): void {
    http_response_code($code);
    header('Content-Type: application/json; charset=utf-8');
    echo json_encode($data, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
    exit;
}

class HttpError extends Exception {}
function fail(string $msg, int $code = 400): void { throw new HttpError($msg, $code); }

function body(): array {
    static $b = null;
    if ($b !== null) return $b;
    $ct = $_SERVER['CONTENT_TYPE'] ?? '';
    if (stripos($ct, 'application/json') !== false) {
        $b = json_decode(file_get_contents('php://input') ?: '[]', true) ?: [];
    } else {
        $b = $_POST;
    }
    return $b;
}

function qs(string $k, $default = null) { $v = $_GET[$k] ?? $default; return $v === '' ? $default : $v; }

// ---------- input cleaning ----------
function num($v): float { if ($v === null || $v === '') return 0.0; return round((float) str_replace([',', '₹', ' '], '', (string) $v), 2); }
function num_or_null($v): ?float { return ($v === null || $v === '') ? null : num($v); }
function int_or_null($v): ?int { return ($v === null || $v === '') ? null : (int) $v; }
function str_or_null($v): ?string { $v = is_string($v) ? trim($v) : $v; return ($v === null || $v === '') ? null : (string) $v; }
function date_or_null($v): ?string {
    $v = str_or_null($v);
    if ($v === null) return null;
    if (preg_match('/^(\d{2})-(\d{2})-(\d{4})$/', $v, $m)) return "$m[3]-$m[2]-$m[1]"; // dd-mm-yyyy
    if (preg_match('/^\d{4}-\d{2}-\d{2}$/', $v)) return $v;
    fail("Invalid date: $v");
}
function req(array $b, string $k, string $label = null): string {
    $v = str_or_null($b[$k] ?? null);
    if ($v === null) fail(($label ?? $k) . ' is required');
    return $v;
}
function phone10($v, bool $required = true): ?string {
    $d = preg_replace('/\D/', '', (string) $v);
    if (strlen($d) === 12 && str_starts_with($d, '91')) $d = substr($d, 2);
    if ($d === '' && !$required) return null;
    if (!preg_match('/^[6-9]\d{9}$/', $d)) fail('Phone number must be 10 digits');
    return $d;
}
function one_of($v, array $allowed, string $label, bool $nullable = true): ?string {
    $v = str_or_null($v);
    if ($v === null) { if ($nullable) return null; fail("$label is required"); }
    if (!in_array($v, $allowed, true)) fail("$label must be one of: " . implode(', ', $allowed));
    return $v;
}

// ---------- codes ----------
/** BKM/26/34 style codes, sequence restarts every year. */
function next_code(string $table, string $col, string $prefix, string $date): string {
    $yy = substr($date, 2, 2);
    $like = "$prefix/$yy/%";
    $max = (int) val("SELECT MAX(CAST(SUBSTRING_INDEX($col, '/', -1) AS UNSIGNED)) FROM $table WHERE $col LIKE ?", [$like]);
    return sprintf('%s/%s/%02d', $prefix, $yy, $max + 1);
}

// ---------- filters ----------
/** Adds From–To date filter. Returns SQL fragment (with leading AND) */
function date_range(string $col, array &$p): string {
    $sql = '';
    if ($f = date_or_null(qs('from'))) { $sql .= " AND $col >= ?"; $p[] = $f; }
    if ($t = date_or_null(qs('to')))   { $sql .= " AND $col <= ?"; $p[] = $t; }
    return $sql;
}
function eq_filter(string $param, string $col, array &$p): string {
    $v = qs($param);
    if ($v === null || $v === 'All') return '';
    $p[] = $v;
    return " AND $col = ?";
}
function search_filter(array $cols, array &$p): string {
    $s = str_or_null(qs('search'));
    if ($s === null) return '';
    $parts = [];
    foreach ($cols as $c) { $parts[] = "$c LIKE ?"; $p[] = "%$s%"; }
    return ' AND (' . implode(' OR ', $parts) . ')';
}

function today(): string { return date('Y-m-d'); }
function month_bounds(?string $month = null): array {
    $m = $month ?: date('Y-m');
    return [$m . '-01', date('Y-m-t', strtotime($m . '-01'))];
}

function setting(string $k, $default = null) { $v = val('SELECT v FROM settings WHERE k = ?', [$k]); return $v ?? $default; }

// ---------- uploads ----------
function save_uploads(string $field, string $dir, int $max = 10): array {
    if (empty($_FILES[$field])) return [];
    $f = $_FILES[$field];
    $names = is_array($f['name']) ? $f['name'] : [$f['name']];
    $tmps  = is_array($f['tmp_name']) ? $f['tmp_name'] : [$f['tmp_name']];
    $errs  = is_array($f['error']) ? $f['error'] : [$f['error']];
    $sizes = is_array($f['size']) ? $f['size'] : [$f['size']];
    $allowed = ['image/jpeg' => 'jpg', 'image/png' => 'png', 'image/webp' => 'webp'];
    $base = __DIR__ . '/../uploads/' . $dir;
    if (!is_dir($base)) mkdir($base, 0755, true);
    $out = [];
    foreach ($names as $i => $n) {
        if (count($out) >= $max) break;
        if ($errs[$i] !== UPLOAD_ERR_OK) continue;
        if ($sizes[$i] > 8 * 1024 * 1024) fail('Each photo must be under 8 MB');
        $mime = mime_content_type($tmps[$i]) ?: '';
        if (!isset($allowed[$mime])) fail('Only JPG, PNG or WEBP photos are allowed');
        $name = date('Ymd_His') . '_' . bin2hex(random_bytes(4)) . '.' . $allowed[$mime];
        if (!move_uploaded_file($tmps[$i], "$base/$name")) fail('Could not save upload', 500);
        $out[] = "uploads/$dir/$name";
    }
    return $out;
}
function upload_url(?string $path): ?string { return $path ? rtrim((string) cfg('base_url'), '/') . '/' . $path : null; }

// ---------- listing ----------
/** Runs "SELECT … FROM … WHERE …" with paging. ?export=1 returns everything (for Excel export). */
function paged(string $select, string $fromWhere, array $p, string $order): array {
    $total = (int) val("SELECT COUNT(*) $fromWhere", $p);
    $per = (int) qs('per_page', 10);
    if (!in_array($per, [10, 25, 50, 100], true)) $per = 10;
    $page = max(1, (int) qs('page', 1));
    $limit = qs('export') ? '' : sprintf(' LIMIT %d OFFSET %d', $per, ($page - 1) * $per);
    return ['rows' => rows("$select $fromWhere ORDER BY $order$limit", $p), 'total' => $total, 'page' => $page, 'per_page' => $per];
}
