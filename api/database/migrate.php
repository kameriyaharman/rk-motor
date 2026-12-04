<?php
// CLI: creates the tables on first start (Docker / Railway). Safe to run on every boot.
declare(strict_types=1);
require __DIR__ . '/../lib/core.php';
for ($i = 0; $i < 30; $i++) {
    try { db(); break; } catch (Throwable $e) { fwrite(STDERR, "waiting for database… {$e->getMessage()}\n"); sleep(2); }
}
if (!val("SHOW TABLES LIKE 'users'")) {
    $sql = preg_replace('/^\s*--.*$/m', '', file_get_contents(__DIR__ . '/schema.sql'));
    foreach (array_filter(array_map('trim', explode(";\n", $sql))) as $stmt) db()->exec($stmt);
    echo "schema imported\n";
}
// Upgrades for databases created by older versions
try { db()->exec("ALTER TABLE users MODIFY role ENUM('admin','staff','website') NOT NULL DEFAULT 'staff'"); } catch (Throwable $e) { fwrite(STDERR, $e->getMessage() . "\n"); }

// BK Motors EMI method (processing % + flat body insurance + flat yearly interest)
q("INSERT IGNORE INTO settings (k, v) VALUES ('emi_processing', '6'), ('emi_insurance', '1800')");
q("UPDATE settings SET v = '14' WHERE k = 'emi_rate' AND v = '18'");

// Optional first admin from env (BKM_ADMIN_USER / BKM_ADMIN_PASSWORD) — used only while no user exists.
$u = getenv('BKM_ADMIN_USER'); $pw = getenv('BKM_ADMIN_PASSWORD');
if ($u && $pw && strlen($pw) >= 8 && (int) val('SELECT COUNT(*) FROM users') === 0) {
    insert('users', ['username' => $u, 'name' => getenv('BKM_ADMIN_NAME') ?: 'Admin', 'role' => 'admin', 'password_hash' => password_hash($pw, PASSWORD_DEFAULT)]);
    echo "admin user created\n";
}
echo "database ready\n";
