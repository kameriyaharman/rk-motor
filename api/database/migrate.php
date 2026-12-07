<?php
// CLI: creates the tables on first start (Docker / Railway). Safe to run on every boot.
declare(strict_types=1);
require __DIR__ . '/../lib/core.php';
require __DIR__ . '/../lib/ledger.php';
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
q("INSERT IGNORE INTO settings (k, v) VALUES ('emi_processing', '6'), ('emi_insurance', '1200')");
// Owner asked (06-Dec-2026) for body insurance ₹1,200 — applied once; later edits in Website Admin stay.
if (!setting('emi_ins_1200_done', '')) {
    q("UPDATE settings SET v = '1200' WHERE k = 'emi_insurance'");
    q("INSERT INTO settings (k, v) VALUES ('emi_ins_1200_done', '1') ON DUPLICATE KEY UPDATE v = '1'");
}
q("UPDATE settings SET v = '14' WHERE k = 'emi_rate' AND v = '18'");

// v3: purchase due / challan payments, SI/YY/NNN invoice numbers, new name-transfer statuses
db()->exec("CREATE TABLE IF NOT EXISTS purchase_payments (id INT AUTO_INCREMENT PRIMARY KEY, vehicle_id INT NOT NULL,
  kind ENUM('due','challan') NOT NULL DEFAULT 'due', pay_date DATE NOT NULL, amount DECIMAL(12,2) NOT NULL, account_id INT NOT NULL,
  note VARCHAR(255) NULL, INDEX (vehicle_id)) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4");
if (val("SELECT DATA_TYPE FROM information_schema.COLUMNS WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'sales' AND COLUMN_NAME = 'invoice_no'") === 'int') {
    db()->exec('ALTER TABLE sales MODIFY invoice_no VARCHAR(20) NOT NULL');
    $n = [];
    foreach (rows('SELECT id, sale_date FROM sales ORDER BY sale_date, id') as $s) {
        $yy = substr($s['sale_date'], 2, 2); $n[$yy] = ($n[$yy] ?? 0) + 1;
        update('sales', (int) $s['id'], ['invoice_no' => "SI/$yy/" . str_pad((string) $n[$yy], 3, '0', STR_PAD_LEFT)]);
    }
    q("UPDATE settings SET v = ? WHERE k = 'invoice_next'", ['SI/' . date('y') . '/' . str_pad((string) (($n[date('y')] ?? 0) + 1), 3, '0', STR_PAD_LEFT)]);
    echo "invoice numbers converted to SI/YY/NNN\n";
}
q("UPDATE name_transfers SET to_status = 'Payment due' WHERE to_status = 'TO payment due'");

q("UPDATE vehicles SET source_from = 'User' WHERE source_from = 'Used'");

// v6: challan can be waived off (purchase_payments.account_id NULL)
if (val("SELECT IS_NULLABLE FROM information_schema.COLUMNS WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'purchase_payments' AND COLUMN_NAME = 'account_id'") === 'NO') {
    db()->exec('ALTER TABLE purchase_payments MODIFY account_id INT NULL');
}

// v5: staff private notes
db()->exec("CREATE TABLE IF NOT EXISTS user_notes (id INT AUTO_INCREMENT PRIMARY KEY, user_id INT NOT NULL, entity VARCHAR(20) NOT NULL,
  entity_id INT NOT NULL, note TEXT NULL, updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  UNIQUE KEY uq_note (user_id, entity, entity_id)) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4");

// v4: separate Make / Model on vehicles
if (!val("SELECT COUNT(*) FROM information_schema.COLUMNS WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'vehicles' AND COLUMN_NAME = 'model'")) {
    db()->exec('ALTER TABLE vehicles ADD COLUMN model VARCHAR(80) NULL AFTER brand');
    q("UPDATE vehicles SET model = TRIM(IF(brand IS NOT NULL AND make_model LIKE CONCAT(brand, '%'), SUBSTRING(make_model, CHAR_LENGTH(brand) + 1), make_model))");
}

// One-time "fresh start" requested by the owner: set BKM_RESET_DATA to a new value to wipe entries once.
$reset = getenv('BKM_RESET_DATA');
if ($reset && setting('last_reset_token', '') !== $reset) {
    reset_entry_data();
    q("INSERT INTO settings (k, v) VALUES ('last_reset_token', ?) ON DUPLICATE KEY UPDATE v = VALUES(v)", [$reset]);
    echo "entry data cleared (fresh start)\n";
}

// Optional first admin from env (BKM_ADMIN_USER / BKM_ADMIN_PASSWORD) — used only while no user exists.
$u = getenv('BKM_ADMIN_USER'); $pw = getenv('BKM_ADMIN_PASSWORD');
if ($u && $pw && strlen($pw) >= 8 && (int) val('SELECT COUNT(*) FROM users') === 0) {
    insert('users', ['username' => $u, 'name' => getenv('BKM_ADMIN_NAME') ?: 'Admin', 'role' => 'admin', 'password_hash' => password_hash($pw, PASSWORD_DEFAULT)]);
    echo "admin user created\n";
}
echo "database ready\n";
