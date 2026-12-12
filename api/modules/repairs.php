<?php
declare(strict_types=1);

// When a repair is Paid, its cost flows into the vehicle's "Repair" column and total purchase costing.

function repair_out(array $r): array {
    $r['due'] = round((float) $r['expenses'] - (float) $r['paid_cash'] - (float) $r['paid_bank'], 2);
    return $r;
}

function repair_sync_ledger(int $id): void {
    $r = row('SELECT r.*, v.stock_code FROM repairs r JOIN vehicles v ON v.id = r.vehicle_id WHERE r.id = ?', [$id]);
    $purpose = 'Repair' . ($r['work_type'] ? ' · ' . mb_substr($r['work_type'], 0, 60) : '');
    ledger_sync('repair', $id, $r['stock_code'], [
        [$r['repair_date'], 'out', (float) $r['paid_cash'], cash_account_id(), $purpose],
        [$r['repair_date'], 'out', (float) $r['paid_bank'], $r['account_id'], $purpose],
    ]);
}

function repair_fields(array $b, bool $creating): array {
    $d = [];
    if (array_key_exists('stock_code', $b) || $creating) {
        $d['vehicle_id'] = vehicle_by_code((string) ($b['stock_code'] ?? ''))['id'];
    }
    $map = [
        'repair_date' => fn($x) => date_or_null($x) ?? today(),
        'garage' => 'str_or_null', 'work_type' => 'str_or_null',
        'expenses' => 'num', 'paid_cash' => 'num', 'paid_bank' => 'num',
        'account_id' => fn($x) => require_account($x),
        'status' => fn($x) => one_of($x ?: 'Due', OPTIONS['repair_status'], 'Status', false),
        'note' => 'str_or_null',
    ];
    foreach ($map as $k => $fn) {
        if (array_key_exists($k, $b)) $d[$k] = $fn($b[$k]);
        elseif ($creating && in_array($k, ['repair_date', 'status'], true)) $d[$k] = $fn(null);
    }
    if (($d['paid_bank'] ?? 0) > 0 && empty($d['account_id'])) fail('Choose "Paid by" bank for the bank amount');
    return $d;
}

function repair_check(int $id): void {
    $r = repair_out(row('SELECT * FROM repairs WHERE id = ?', [$id]));
    if ($r['due'] < 0) fail('Paid amount is more than the repair expense');
    if ($r['status'] === 'Paid' && $r['due'] > 0) fail('Status is Paid but ₹' . $r['due'] . ' is still due');
}

route('GET', 'repairs', function () {
    require_admin();
    $p = [];
    $w = 'FROM repairs r JOIN vehicles v ON v.id = r.vehicle_id LEFT JOIN accounts a ON a.id = r.account_id WHERE 1';
    $w .= date_range('r.repair_date', $p);
    $w .= eq_filter('vehicle_type', 'v.vehicle_type', $p);
    $w .= eq_filter('status', 'r.status', $p);
    $pf = qs('paid_from'); // Cash | <bank account id>
    if ($pf === 'Cash') $w .= ' AND r.paid_cash > 0';
    elseif ($pf !== null && $pf !== 'All') { $w .= ' AND r.paid_bank > 0 AND r.account_id = ?'; $p[] = (int) $pf; }
    $w .= search_filter(['v.stock_code', 'v.reg_number', 'v.make_model', 'r.garage', 'r.work_type'], $p);
    $res = paged('SELECT r.*, v.stock_code, v.purchase_date, v.vehicle_type, v.make_model, v.colour, v.reg_number, a.name AS account_name', $w, $p, 'r.repair_date DESC, r.id DESC');
    $res['rows'] = array_map('repair_out', $res['rows']);
    [$f, $t] = month_bounds();
    $res['summary'] = [
        'month_expense' => (float) val('SELECT COALESCE(SUM(expenses),0) FROM repairs WHERE repair_date BETWEEN ? AND ?', [$f, $t]),
        'in_repair' => (int) val("SELECT COUNT(*) FROM vehicles WHERE status = 'In repair'"),
        'due' => (float) val('SELECT COALESCE(SUM(expenses - paid_cash - paid_bank),0) FROM repairs WHERE status <> \'Paid\''),
    ];
    return $res;
});

route('POST', 'repairs', function () {
    require_admin();
    $id = insert('repairs', repair_fields(body(), true));
    repair_check($id);
    repair_sync_ledger($id);
    return repair_out(row('SELECT * FROM repairs WHERE id = ?', [$id]));
});

route('PUT', 'repairs/{id}', function ($a) {
    require_admin();
    $id = (int) $a['id'];
    if (!val('SELECT id FROM repairs WHERE id = ?', [$id])) fail('Repair not found', 404);
    update('repairs', $id, repair_fields(body(), false));
    repair_check($id);
    repair_sync_ledger($id);
    return repair_out(row('SELECT * FROM repairs WHERE id = ?', [$id]));
});

route('DELETE', 'repairs/{id}', function ($a) {
    require_admin();
    ledger_clear('repair', (int) $a['id']);
    q('DELETE FROM repairs WHERE id = ?', [(int) $a['id']]);
});
