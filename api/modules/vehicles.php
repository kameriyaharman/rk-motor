<?php
declare(strict_types=1);

// Purchase tab + Stock / Inventory tab (same vehicle row).

const VEHICLE_SELECT = "SELECT v.*, a.name AS account_name,
    (SELECT COALESCE(SUM(r.expenses),0) FROM repairs r WHERE r.vehicle_id = v.id AND r.status = 'Paid') AS repair_cost,
    (SELECT s.id FROM sales s WHERE s.vehicle_id = v.id) AS sale_id";

/** Adds computed costing columns. Total purchase costing = price + brokerage + transport + repair (paid) + other. Challan excluded. */
function vehicle_calc(array $v): array {
    $base = (float) $v['vehicle_price'] + (float) $v['brokerage'] + (float) $v['transport'] + (float) $v['other_expenses'];
    $v['repair_cost'] = (float) $v['repair_cost'];
    $v['total_costing'] = round($base + $v['repair_cost'], 2);
    // Repairs are paid in the Repair tab, so purchase due only covers the purchase itself.
    $v['purchase_due'] = round($base - (float) $v['paid_cash'] - (float) $v['paid_account'], 2);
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
        'purchase_date' => fn($x) => date_or_null($x) ?? fail('Purchase date is required'),
        'vehicle_type' => fn($x) => one_of($x, $o['vehicle_type'], 'Vehicle type', false),
        'brand' => 'str_or_null',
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
        elseif ($creating && in_array($k, ['purchase_date', 'vehicle_type', 'make_model'], true)) $d[$k] = $fn(null);
    }
    if (isset($d['brand']) === false && isset($d['make_model']) && !array_key_exists('brand', $b)) {
        $d['brand'] = guess_brand($d['make_model']);
    }
    if (($d['paid_account'] ?? 0) > 0 && empty($d['account_id']) && !array_key_exists('account_id', $b)) fail('Choose the account the payment was made from');
    return $d;
}

function guess_brand(string $model): ?string {
    foreach (['Royal Enfield', 'KTM', 'Honda', 'Yamaha', 'Hero', 'Bajaj', 'TVS', 'Suzuki', 'Ather', 'Ola', 'Vespa', 'Jawa', 'Kawasaki', 'Maruti', 'Hyundai', 'Tata', 'Mahindra'] as $b) {
        if (stripos($model, $b) === 0) return $b;
    }
    return null;
}

route('GET', 'vehicles', function () {
    require_admin();
    $p = [];
    $w = 'FROM vehicles v LEFT JOIN accounts a ON a.id = v.account_id WHERE 1';
    $w .= date_range('v.purchase_date', $p);
    $w .= eq_filter('vehicle_type', 'v.vehicle_type', $p);
    $w .= eq_filter('status', 'v.status', $p);
    $w .= search_filter(['v.stock_code', 'v.make_model', 'v.reg_number', 'v.seller_name', 'v.colour'], $p);
    $res = paged(VEHICLE_SELECT, $w, $p, 'v.purchase_date DESC, v.id DESC');
    $res['rows'] = array_map('vehicle_calc', $res['rows']);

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
            COALESCE(SUM(GREATEST(vehicle_price + brokerage + transport + other_expenses - paid_cash - paid_account, 0)),0) due
            FROM vehicles WHERE 1 $dw", $pp);
        $res['summary']['due_all'] = (float) val('SELECT COALESCE(SUM(GREATEST(vehicle_price + brokerage + transport + other_expenses - paid_cash - paid_account, 0)),0) FROM vehicles');
        $res['summary']['unpaid_challan'] = (float) val('SELECT COALESCE(SUM(unpaid_challan),0) FROM vehicles');
    }
    return $res;
});

// Stock ID auto-fill used by every "new entry" window.
route('GET', 'vehicles/lookup', function () {
    require_admin();
    $v = vehicle_by_code((string) qs('code', ''));
    if ($v['sale_id']) {
        $v['sale'] = row('SELECT * FROM sales WHERE id = ?', [$v['sale_id']]);
    }
    return $v;
});

route('GET', 'vehicles/{id}', function ($a) { require_admin(); return vehicle_by_id((int) $a['id']); });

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
    q('DELETE FROM vehicles WHERE id = ?', [$id]);
});

// Photos for the website (multipart field "photos[]")
route('POST', 'vehicles/{id}/photos', function ($a) {
    require_admin();
    $v = vehicle_by_id((int) $a['id']);
    $new = save_uploads('photos', 'vehicles', 12);
    if (!$new) fail('Choose at least one photo');
    $all = array_slice(array_merge($v['photos'], $new), 0, 15);
    update('vehicles', $v['id'], ['photos' => json_encode($all)]);
    return vehicle_by_id($v['id']);
});

route('PUT', 'vehicles/{id}/photos', function ($a) { // reorder / remove: {photos: [...paths]}
    require_admin();
    $v = vehicle_by_id((int) $a['id']);
    $keep = array_values(array_intersect((array) (body()['photos'] ?? []), $v['photos']));
    foreach (array_diff($v['photos'], $keep) as $gone) {
        $f = __DIR__ . '/../' . $gone;
        if (str_starts_with($gone, 'uploads/vehicles/') && is_file($f)) @unlink($f);
    }
    update('vehicles', $v['id'], ['photos' => json_encode($keep)]);
    return vehicle_by_id($v['id']);
});
