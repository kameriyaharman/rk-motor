<?php
declare(strict_types=1);

require __DIR__ . '/lib/core.php';
require __DIR__ . '/lib/auth.php';
require __DIR__ . '/lib/ledger.php';

$ROUTES = [];
function route(string $method, string $pattern, callable $fn): void {
    global $ROUTES;
    $re = '#^' . preg_replace('#\{(\w+)\}#', '(?P<$1>[^/]+)', trim($pattern, '/')) . '$#';
    $ROUTES[] = [$method, $re, $fn];
}

try {
    date_default_timezone_set(cfg('timezone') ?: 'Asia/Kolkata');

    // CORS
    $origin = $_SERVER['HTTP_ORIGIN'] ?? '';
    if ($origin && in_array($origin, cfg('cors_origins') ?: [], true)) {
        header("Access-Control-Allow-Origin: $origin");
        header('Vary: Origin');
        header('Access-Control-Allow-Headers: Content-Type, Authorization, X-Auth-Token');
        header('Access-Control-Allow-Methods: GET, POST, PUT, DELETE, OPTIONS');
    }
    if (($_SERVER['REQUEST_METHOD'] ?? 'GET') === 'OPTIONS') { http_response_code(204); exit; }

    foreach (glob(__DIR__ . '/modules/*.php') as $m) require $m;

    // Path relative to this folder: /api/vehicles/3 → vehicles/3
    $uri = parse_url($_SERVER['REQUEST_URI'] ?? '/', PHP_URL_PATH) ?: '/';
    $script = $_SERVER['SCRIPT_NAME'] ?? '';
    $base = str_ends_with($script, '/index.php') ? rtrim(str_replace('\\', '/', dirname($script)), '/') : '';
    if ($base !== '' && str_starts_with($uri, $base)) $uri = substr($uri, strlen($base));
    $path = trim(preg_replace('#^/?index\.php#', '', $uri), '/');
    if (isset($_GET['r'])) $path = trim((string) $_GET['r'], '/'); // works even without mod_rewrite

    $method = $_SERVER['REQUEST_METHOD'] ?? 'GET';
    if ($method === 'POST' && isset($_GET['_method'])) $method = strtoupper((string) $_GET['_method']);

    foreach ($ROUTES as [$m, $re, $fn]) {
        if ($m === $method && preg_match($re, $path, $mm)) {
            $params = array_filter($mm, 'is_string', ARRAY_FILTER_USE_KEY);
            $isWrite = $method !== 'GET';
            if ($isWrite) db()->beginTransaction();
            $res = $fn($params);
            if ($isWrite && db()->inTransaction()) db()->commit();
            json_out($res ?? ['ok' => true]);
        }
    }
    fail('Not found', 404);
} catch (HttpError $e) {
    if (db_started() && db()->inTransaction()) db()->rollBack();
    // Log refused requests (not the body) so problems users hit can be traced in the server logs.
    if (($e->getCode() ?: 400) !== 401) error_log('[BKM] ' . ($_SERVER['REQUEST_METHOD'] ?? '') . ' ' . ($_SERVER['REQUEST_URI'] ?? '') . ' → ' . ($e->getCode() ?: 400) . ' ' . $e->getMessage());
    json_out(['error' => $e->getMessage()], $e->getCode() ?: 400);
} catch (Throwable $e) {
    if (db_started() && db()->inTransaction()) db()->rollBack();
    error_log((string) $e);
    $msg = $e instanceof PDOException && str_contains($e->getMessage(), 'Duplicate entry') ? 'This entry already exists' : 'Server error';
    json_out(['error' => $msg], $msg === 'Server error' ? 500 : 409);
}

function db_started(): bool { try { return cfg() !== null && db() instanceof PDO; } catch (Throwable $e) { return false; } }
