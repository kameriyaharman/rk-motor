<?php
// CLI: creates the tables on first start (Docker / Railway). Safe to run on every boot.
declare(strict_types=1);
require __DIR__ . '/../lib/core.php';
for ($i = 0; $i < 30; $i++) {
    try { db(); break; } catch (Throwable $e) { fwrite(STDERR, "waiting for database… {$e->getMessage()}\n"); sleep(2); }
}
if (val("SHOW TABLES LIKE 'users'")) { echo "database ready\n"; exit(0); }
$sql = preg_replace('/^\s*--.*$/m', '', file_get_contents(__DIR__ . '/schema.sql'));
foreach (array_filter(array_map('trim', explode(";\n", $sql))) as $stmt) db()->exec($stmt);
echo "schema imported\n";
