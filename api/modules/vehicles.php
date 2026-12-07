<?php
declare(strict_types=1);

// Purchase tab + Stock / Inventory tab (same vehicle row).

const VEHICLE_SELECT = "SELECT v.*, a.name AS account_name,
    (SELECT COALESCE(SUM(r.expenses),0) FROM repairs r WHERE r.vehicle_id = v.id AND r.status = 'Paid') AS repair_cost,
    (SELECT COALESCE(SUM(pp.amount),0) FROM purchase_payments pp WHERE pp.vehicle_id = v.id AND pp.kind = 'due') AS paid_later,
    (SELECT COALESCE(SUM(pp.amount),0) FROM purchase_payments pp WHERE pp.vehicle_id = v.id AND pp.kind = 'challan') AS challan_paid,
    (SELECT s.id FROM sales s WHERE s.vehicle_id = v.id) AS sale_id";

/** Adds computed costing columns. Total purchase costing = price + brokerage + transport + repair (paid) + other. Challan excluded. */
function vehicle_calc(array $v): array {
    $base = (float) $v['vehicle_price'] + (float) $v['brokerage'] + (float) $v['transport'] + (float) $v['other_expenses'];
    $v['repair_cost'] = (float) $v['repair_cost'];
    $v['total_costing'] = round($base + $v['repair_cost'], 2);
    // Repairs are paid in the Repair tab, so purchase due only covers the purchase itself.
    $v['paid_later'] = (float) $v['paid_later'];
    $v['challan_paid'] = (float) $v['challan_paid'];
    $v['purchase_due'] = round($base - (float) $v['paid_cash'] - (float) $v['paid_account'] - $v['paid_later'], 2);
    $v['challan_due'] = round((float) $v['unpaid_challan'] - $v['challan_paid'], 2);
    $v['photos'] = $v['photos'] ? (json_decode($v['photos'], true) ?: []) : [];
    $v['photo_urls'] = array_map('upload_url', $v['photos']);
    return $v;
}

function vehicle_by_id(int $id): array {
    $v = row(VEHICLE_SELECT . ' FROM vehicles v LEFT JOIN accounts a ON a.id = v.account_id WHERE v.id = ?', [$id]);
    if (!$v) fail('Vehicle not found', 404);
    return vehicle_calc($v);
}

function vehicle_by_code(string $code): array {
    $id = val('SELECT id FROM vehicles WHERE stock_code = ?', [strtoupper(trim($code))]);
    if (!$id) fail("Stock ID $code not found", 404);
    return vehicle_by_id((int) $id);
}

function vehicle_sync_ledger(int $id): void {
    $v = row('SELECT * FROM vehicles WHERE id = ?', [$id]);
    ledger_sync('purchase', $id, $v['stock_code'], [
        [$v['purchase_date'], 'out', (float) $v['paid_cash'], cash_account_id(), 'Vehicle purchase'],
        [$v['purchase_date'], 'out', (float) $v['paid_account'], $v['account_id'], 'Vehicle purchase'],
    ]);
}

/** Field rules for purchase + stock forms. Only keys present in $b are touched (partial update). */
function vehicle_fields(array $b, bool $creating): array {
    $o = OPTIONS;
    $d = [];
    $map = [
        'purchase_date' => fn($x) => (($d = date_or_null($x)) ?? fail('Purchase date is required')) > date('Y-m-d') ? fail('Purchase date cannot be in the future') : $d,
        'vehicle_type' => fn($x) => one_of($x, $o['vehicle_type'], 'Vehicle type', false),
        'brand' => 'str_or_null',
        'model' => 'str_or_null',
        'make_model' => fn($x) => str_or_null($x) ?? fail('Make & model is required'),
        'colour' => 'str_or_null',
        'reg_number' => fn($x) => ($x = str_or_null($x)) ? strtoupper(preg_replace('/\s+/', '', $x)) : null,
        'reg_year' => 'int_or_null', 'reg_date' => 'date_or_null',
        'engine_no' => 'str_or_null', 'chassis_no' => 'str_or_null',
        'owner_sl' => 'int_or_null', 'km_run' => 'int_or_null',
        'fuel' => fn($x) => one_of($x ?: 'Petrol', $o['fuel'], 'Fuel', false),
        'source_from' => fn($x) => one_of($x, $o['source_from'], 'Source from'),
        'seller_name' => 'str_or_null',
        'seller_phone' => fn($x) => phone10($x, false),
        'vehicle_price' => 'num', 'unpaid_challan' => 'num', 'brokerage' => 'num', 'transport' => 'num', 'other_expenses' => 'num',
        'paid_cash' => 'num', 'paid_account' => 'num',
        'account_id' => fn($x) => require_account($x),
        'doc_owner' => fn($x) => one_of($x ?: 'No', $o['yes_no'], 'Owner document', false),
        'doc_rc' => fn($x) => one_of($x ?: 'No', $o['yes_no'], 'RC', false),
        'doc_tax' => fn($x) => one_of($x ?: 'No', $o['yes_no'], 'Tax / token', false),
        'insurance_validity' => 'date_or_null',
        'noc' => fn($x) => one_of($x, $o['noc'], 'NOC'),
        'tag_price' => 'num_or_null', 'min_price' => 'num_or_null', 'finance_down' => 'num_or_null',
        'status' => fn($x) => one_of($x, array_diff($o['stock_status'], ['Sold']), 'Status', false),
        'show_on_website' => fn($x) => $x ? 1 : 0,
        'description' => 'str_or_null', 'note' => 'str_or_null',
    ];
    foreach ($map as $k => $fn) {
        if (array_key_exists($k, $b)) $d[$k] = $fn($b[$k]);
        elseif ($creating && in_array($k, ['purchase_date', 'vehicle_type'], true)) $d[$k] = $fn(null);
    }
    // Purchase form sends Make (dropdown) + Model (typed); "Make & model" is built from them for every list, print and the website.
    if (array_key_exists('model', $b)) {
        if (empty($d['brand'])) fail('Choose the make (brand)');
        if (empty($d['model'])) fail('Model is required');
        $d['make_model'] = $d['brand'] === 'Other' ? $d['model'] : $d['brand'] . ' ' . $d['model'];
    }
    if (isset($d['brand']) === false && isset($d['make_model']) && !array_key_exists('brand', $b)) {
        $d['brand'] = guess_brand($d['make_model']);
    }
    if ($creating && empty($d['make_model'])) fail('Make & model is required');
    if (($d['paid_account'] ?? 0) > 0 && empty($d['account_id']) && !array_key_exists('account_id', $b)) fail('Choose the account the payment was made from');
    return $d;
}

function guess_brand(string $model): ?string {
    foreach (['Royal Enfield', 'KTM', 'Honda', 'Yamaha', 'Hero', 'Bajaj', 'TVS', 'Suzuki', 'Ather', 'Ola', 'Vespa', 'Jawa', 'Kawasaki', 'Maruti', 'Hyundai', 'Tata', 'Mahindra'] as $b) {
        if (stripos($model, $b) === 0) return $b;
    }
    return null;
}

const VEHICLE_HIDDEN = ['vehicle_price', 'brokerage', 'transport', 'other_expenses', 'repair_cost', 'total_costing', 'paid_cash', 'paid_account',
    'account_id', 'account_name', 'purchase_due', 'seller_name', 'seller_phone', 'unpaid_challan', 'challan_paid', 'challan_due', 'paid_later'];

route('GET', 'vehicles', function () {
    require_staff();
    if (!is_admin() && qs('view') !== 'stock') fail('Admin only', 403);
    $p = [];
    $w = 'FROM vehicles v LEFT JOIN accounts a ON a.id = v.account_id WHERE 1';
    $w .= date_range('v.purchase_date', $p);
    $w .= eq_filter('vehicle_type', 'v.vehicle_type', $p);
    $w .= eq_filter('status', 'v.status', $p);
    $PAID_LATER = "(SELECT COALESCE(SUM(pp.amount),0) FROM purchase_payments pp WHERE pp.vehicle_id = v.id AND pp.kind = 'due')";
    $CH_PAID = "(SELECT COALESCE(SUM(pp.amount),0) FROM purchase_payments pp WHERE pp.vehicle_id = v.id AND pp.kind = 'challan')";
    $DUE = "(v.vehicle_price + v.brokerage + v.transport + v.other_expenses - v.paid_cash - v.paid_account - $PAID_LATER)";
    $fp = qs('payment');
    if ($fp === 'Due') $w .= " AND $DUE > 0"; elseif ($fp === 'Paid') $w .= " AND $DUE <= 0";
    $fc = qs('challan');
    if ($fc === 'Unpaid challan') $w .= " AND v.unpaid_challan - $CH_PAID > 0"; elseif ($fc === 'No challan due') $w .= " AND v.unpaid_challan - $CH_PAID <= 0";
    $w .= search_filter(['v.stock_code', 'v.make_model', 'v.reg_number', 'v.seller_name', 'v.colour'], $p);
    $res = paged(VEHICLE_SELECT, $w, $p, 'v.purchase_date DESC, v.id DESC');
    $res['rows'] = apply_my_notes('vehicle', array_map(fn($r) => strip_for_staff(vehicle_calc($r), VEHICLE_HIDDEN), $res['rows']));

    // Summary boxes
    if (qs('view') === 'stock') {
        $res['summary'] = row("SELECT COUNT(*) total,
            SUM(vehicle_type = 'Bike') bikes, SUM(vehicle_type = 'Scooty') scooty, SUM(vehicle_type = 'Car') cars,
            SUM(status = 'Ready to sell') ready FROM vehicles WHERE status <> 'Sold'");
    } else {
        $pp = [];
        $dw = date_range('purchase_date', $pp) ?: (function () use (&$pp) { [$f, $t] = month_bounds(); $pp = [$f, $t]; return ' AND purchase_date BETWEEN ? AND ?'; })();
        $res['summary'] = row("SELECT COUNT(*) purchased,
            COALESCE(SUM(vehicle_price + brokerage + transport + other_expenses),0) total_expense,
            COALESCE(SUM(paid_cash),0) cash_expense, COALESCE(SUM(paid_account),0) account_expense,
            0 due FROM vehicles WHERE 1 $dw", $pp);
        // Later due payments (Pay button) count in the cash / A/C boxes of the vehicle's purchase dates too.
        $later = rows("SELECT a.type, COALESCE(SUM(pp.amount),0) amt FROM purchase_payments pp JOIN accounts a ON a.id = pp.account_id
            JOIN vehicles v ON v.id = pp.vehicle_id WHERE pp.kind = 'due' " . str_replace('purchase_date', 'v.purchase_date', $dw) . " GROUP BY a.type", $pp);
        foreach ($later as $l) $res['summary'][$l['type'] === 'cash' ? 'cash_expense' : 'account_expense'] += (float) $l['amt'];
        $res['summary']['cash_expense'] = (float) $res['summary']['cash_expense'];
        $res['summary']['account_expense'] = (float) $res['summary']['account_expense'];
        $res['summary']['due_all'] = (float) val("SELECT COALESCE(SUM(GREATEST($DUE, 0)),0) FROM vehicles v");
        $res['summary']['unpaid_challan'] = (float) val("SELECT COALESCE(SUM(GREATEST(v.unpaid_challan - $CH_PAID, 0)),0) FROM vehicles v");
    }
    return $res;
});

// Stock ID auto-fill used by every "new entry" window.
route('GET', 'vehicles/lookup', function () {
    require_staff();
    $v = vehicle_by_code((string) qs('code', ''));
    if ($v['sale_id']) {
        $v['sale'] = row('SELECT * FROM sales WHERE id = ?', [$v['sale_id']]);
    }
    return strip_for_staff($v, VEHICLE_HIDDEN);
});

// Stock ID suggestions while typing in any "new entry" window (unsold first).
route('GET', 'vehicles/suggest', function () {
    require_staff();
    $q = '%' . trim((string) qs('q', '')) . '%';
    return rows("SELECT stock_code, make_model, reg_number, status FROM vehicles
        WHERE stock_code LIKE ? OR reg_number LIKE ? OR make_model LIKE ?
        ORDER BY status = 'Sold', purchase_date DESC, id DESC LIMIT 15", [$q, $q, $q]);
});

route('GET', 'vehicles/{id}', function ($a) { require_staff(); return strip_for_staff(vehicle_by_id((int) $a['id']), VEHICLE_HIDDEN); });

route('POST', 'vehicles', function () {
    require_admin();
    $d = vehicle_fields(body(), true);
    $d['stock_code'] = next_code('vehicles', 'stock_code', 'BKM', $d['purchase_date']);
    $d['status'] = $d['status'] ?? 'In repair';
    $id = insert('vehicles', $d);
    vehicle_sync_ledger($id);
    return vehicle_by_id($id);
});

route('PUT', 'vehicles/{id}', function ($a) {
    require_admin();
    $id = (int) $a['id'];
    $cur = vehicle_by_id($id);
    $b = body();
    $d = vehicle_fields($b, false);
    if ($cur['sale_id'] && isset($d['status'])) unset($d['status']); // sold stays sold until the sale is deleted
    update('vehicles', $id, $d);
    vehicle_sync_ledger($id);
    return vehicle_by_id($id);
});

route('DELETE', 'vehicles/{id}', function ($a) {
    require_admin();
    $id = (int) $a['id'];
    if (val('SELECT id FROM sales WHERE vehicle_id = ?', [$id])) fail('This vehicle has a sale. Delete the sale first.');
    if (val('SELECT id FROM repairs WHERE vehicle_id = ?', [$id])) fail('This vehicle has repair entries. Delete them first.');
    ledger_clear('purchase', $id);
    foreach (rows('SELECT id FROM purchase_payments WHERE vehicle_id = ?', [$id]) as $r) ledger_clear('purchase_payment', (int) $r['id']);
    q('DELETE FROM purchase_payments WHERE vehicle_id = ?', [$id]);
    q('DELETE FROM vehicles WHERE id = ?', [$id]);
});

// Later payments on a purchase: balance to the seller (kind=due) or the vehicle's unpaid challan (kind=challan).
route('GET', 'vehicles/{id}/payments', function ($a) {
    require_admin();
    $v = vehicle_by_id((int) $a['id']);
    $v['payments'] = rows("SELECT pp.*, COALESCE(a.name, 'Waived off (no payment)') account_name, pp.account_id IS NULL waived FROM purchase_payments pp LEFT JOIN accounts a ON a.id = pp.account_id WHERE pp.vehicle_id = ? ORDER BY pp.pay_date, pp.id", [$v['id']]);
    return $v;
});

route('POST', 'vehicles/{id}/payments', function ($a) {
    require_admin();
    $v = vehicle_by_id((int) $a['id']);
    $b = body();
    $kind = ($b['kind'] ?? 'due') === 'challan' ? 'challan' : 'due';
    $amt = (float) ($b['amount'] ?? 0);
    if ($amt <= 0) fail('Enter the amount');
    $left = $kind === 'due' ? $v['purchase_due'] : $v['challan_due'];
    if ($amt > $left + 0.001) fail($kind === 'due' ? "Only ₹$left is due to the seller" : "Only ₹$left challan is unpaid");
    // Challan can be waived off / revoked (seller or customer paid it, or the vehicle went with the challan): no cash or bank moves.
    $waive = $kind === 'challan' && (($b['account_id'] ?? '') === 'waive' || !empty($b['waive']));
    $acc = $waive ? null : (require_account($b['account_id'] ?? null) ?? fail('Choose cash or the bank it was paid from'));
    $date = date_or_null($b['pay_date'] ?? null) ?? date('Y-m-d');
    $pid = insert('purchase_payments', ['vehicle_id' => $v['id'], 'kind' => $kind, 'pay_date' => $date, 'amount' => $amt, 'account_id' => $acc, 'note' => str_or_null($b['note'] ?? null)]);
    if (!$waive) ledger_sync('purchase_payment', $pid, $v['stock_code'], [[$date, 'out', $amt, $acc, $kind === 'due' ? 'Purchase due paid · ' . ($v['seller_name'] ?: 'seller') : 'Challan paid']]);
    return vehicle_by_id($v['id']);
});

route('DELETE', 'vehicles/{id}/payments/{pid}', function ($a) {
    require_admin();
    ledger_clear('purchase_payment', (int) $a['pid']);
    q('DELETE FROM purchase_payments WHERE id = ? AND vehicle_id = ?', [(int) $a['pid'], (int) $a['id']]);
    return ['ok' => true];
});

// Photos for the website (multipart field "photos[]") — admin, website admin and staff can upload.
function require_photo_access(): array {
    $u = require_login();
    if (!in_array($u['role'], ['admin', 'website', 'staff'], true)) fail('Not allowed', 403);
    return $u;
}

route('POST', 'vehicles/{id}/photos', function ($a) {
    require_photo_access();
    $v = vehicle_by_id((int) $a['id']);
    $new = save_uploads('photos', 'vehicles', 12);
    if (!$new) fail('Choose at least one photo');
    $all = array_slice(array_merge($v['photos'], $new), 0, 15);
    update('vehicles', $v['id'], ['photos' => json_encode($all)]);
    return strip_for_staff(vehicle_by_id($v['id']), VEHICLE_HIDDEN);
});

route('PUT', 'vehicles/{id}/photos', function ($a) { // reorder / remove: {photos: [...paths]}
    require_photo_access();
    $v = vehicle_by_id((int) $a['id']);
    $keep = array_values(array_intersect((array) (body()['photos'] ?? []), $v['photos']));
    foreach (array_diff($v['photos'], $keep) as $gone) {
        $f = __DIR__ . '/../' . $gone;
        if (str_starts_with($gone, 'uploads/vehicles/') && is_file($f)) @unlink($f);
    }
    update('vehicles', $v['id'], ['photos' => json_encode($keep)]);
    return strip_for_staff(vehicle_by_id($v['id']), VEHICLE_HIDDEN);
});
