<?php
declare(strict_types=1);

/*
 * Finance, Name Transfer and Insurance tabs.
 * Each row is either linked to a BK Motors sale (details auto from the sale by stock ID)
 * or an "Outside" vehicle typed in manually.
 *   Finance profit            = disbursement amount − financed amount (only when status = Completed)
 *   Name transfer / insurance = billing amount − agent payment
 */

const SVC = [
    'finances' => ['src' => 'finance', 'label' => 'Finance'],
    'name-transfers' => ['src' => 'nt', 'table' => 'name_transfers', 'label' => 'Name transfer'],
    'insurances' => ['src' => 'insurance', 'label' => 'Insurance'],
];
function svc_table(string $key): string { return SVC[$key]['table'] ?? $key; }

const SVC_VEHICLE_COLS = "COALESCE(v.stock_code, 'Outside') AS stock_code, COALESCE(s.sale_date, x.entry_date) AS sale_date,
    COALESCE(v.vehicle_type, x.o_vehicle_type) AS vehicle_type, COALESCE(v.make_model, x.o_model) AS model,
    COALESCE(v.reg_number, x.o_reg_no) AS reg_no, COALESCE(v.reg_year, x.o_reg_year) AS reg_year,
    COALESCE(v.owner_sl, x.o_owner_sl) AS owner_sl, COALESCE(s.customer_name, x.o_customer) AS customer,
    COALESCE(s.address, x.o_address) AS address, COALESCE(s.phone, x.o_phone) AS phone, (x.sale_id IS NULL) AS is_outside";

function svc_from(string $table): string {
    return "FROM $table x LEFT JOIN sales s ON s.id = x.sale_id LEFT JOIN vehicles v ON v.id = s.vehicle_id";
}

function svc_get(string $key, int $id): array {
    $t = svc_table($key);
    $r = row('SELECT x.*, ' . SVC_VEHICLE_COLS . ' ' . svc_from($t) . ' WHERE x.id = ?', [$id]);
    if (!$r) fail(SVC[$key]['label'] . ' entry not found', 404);
    return svc_calc($key, $r);
}

function svc_calc(string $key, array $r): array {
    $r['is_outside'] = (bool) $r['is_outside'];
    // Finance profit counts only once the bank has disbursed; a pending file has no profit/loss yet.
    $r['profit'] = $key === 'finances'
        ? ($r['status'] === 'Completed' ? round((float) $r['disbursement_amount'] - (float) $r['financed_amount'], 2) : 0)
        : round((float) $r['billing_amount'] - (float) $r['agent_payment'], 2);
    return $r;
}

/** Vehicle part of the form: either {stock_code} of a sold vehicle, or outside fields. */
function svc_vehicle_part(string $key, array $b, ?array $cur): array {
    $t = svc_table($key);
    $outside = !empty($b['outside']) || ($cur && $cur['is_outside'] && !isset($b['stock_code']));
    if (!$outside) {
        if (!isset($b['stock_code'])) return [];
        $v = vehicle_by_code((string) $b['stock_code']);
        if (!$v['sale_id']) fail("{$v['stock_code']} is not sold yet — enter the sale first, or choose Outside vehicle");
        $s = sale_by_id((int) $v['sale_id']);
        $exists = val("SELECT id FROM $t WHERE sale_id = ?", [$s['id']]);
        if ($exists && (!$cur || (int) $exists !== (int) $cur['id'])) fail(SVC[$key]['label'] . " entry for {$v['stock_code']} already exists — edit that row");
        $d = ['sale_id' => $s['id'], 'entry_date' => $s['sale_date']];
        foreach (['o_vehicle_type', 'o_model', 'o_reg_no', 'o_reg_year', 'o_owner_sl', 'o_customer', 'o_address', 'o_phone'] as $c) $d[$c] = null;
        if ($key === 'finances') {
            if (!$s['is_finance']) fail("Sale of {$v['stock_code']} is a cash sale — change the selling mode in the sale");
            $d['financed_amount'] = $s['financed_amount'];
            $d['finance_partner_id'] = $s['finance_partner_id'];
        } else {
            $amt = $key === 'insurances' ? (float) $s['insurance_amount'] : (float) $s['nt_amount'];
            if ($amt > 0) $d['billing_amount'] = $amt;
        }
        return $d;
    }
    return [
        'sale_id' => null,
        'entry_date' => date_or_null($b['entry_date'] ?? $cur['entry_date'] ?? null) ?? today(),
        'o_vehicle_type' => one_of($b['o_vehicle_type'] ?? $cur['o_vehicle_type'] ?? null, OPTIONS['vehicle_type'], 'Vehicle type'),
        'o_model' => str_or_null($b['o_model'] ?? $cur['o_model'] ?? null) ?? fail('Model is required'),
        'o_reg_no' => ($r = str_or_null($b['o_reg_no'] ?? $cur['o_reg_no'] ?? null)) ? strtoupper(preg_replace('/\s+/', '', $r)) : fail('Reg no is required'),
        'o_reg_year' => int_or_null($b['o_reg_year'] ?? $cur['o_reg_year'] ?? null),
        'o_owner_sl' => int_or_null($b['o_owner_sl'] ?? $cur['o_owner_sl'] ?? null),
        'o_customer' => str_or_null($b['o_customer'] ?? $cur['o_customer'] ?? null) ?? fail('Customer name is required'),
        'o_address' => str_or_null($b['o_address'] ?? $cur['o_address'] ?? null),
        'o_phone' => phone10($b['o_phone'] ?? $cur['o_phone'] ?? null, false),
    ];
}

function svc_fields(string $key, array $b, bool $creating, bool $linked): array {
    $o = OPTIONS;
    $acc = fn($x) => require_account($x);
    $maps = [
        'finances' => [
            'finance_partner_id' => fn($x) => ($x === null || $x === '') ? null : (val('SELECT id FROM finance_partners WHERE id = ?', [(int) $x]) ? (int) $x : fail('Finance company not found')),
            'financed_amount' => 'num', 'disbursement_amount' => 'num',
            'status' => fn($x) => one_of($x ?: 'Pending', $o['disbursement_status'], 'Disbursement status', false),
            'disbursement_date' => 'date_or_null', 'account_id' => $acc, 'note' => 'str_or_null',
        ],
        'name-transfers' => [
            'job_assigned' => 'str_or_null', 'job_to_do' => fn($x) => one_of($x, $o['nt_job'], 'Job to do'),
            'hpt_with' => 'str_or_null', 'hpa_with' => 'str_or_null',
            'to_status' => fn($x) => one_of($x ?: 'Pending', $o['nt_status'], 'TO status', false),
            'billing_amount' => 'num', 'billing_received_account_id' => $acc, 'agent_payment' => 'num',
            'payment_status' => fn($x) => one_of($x ?: 'Pending', $o['nt_payment_status'], 'Payment status', false),
            'paid_from_account_id' => $acc, 'note' => 'str_or_null',
        ],
        'insurances' => [
            'insurance_type' => fn($x) => one_of($x, $o['insurance_type'], 'Insurance type'),
            'hpa_with' => 'str_or_null', 'agent' => 'str_or_null',
            'status' => fn($x) => one_of($x ?: 'Pending', $o['insurance_status'], 'Status', false),
            'billing_amount' => 'num', 'billing_received_account_id' => $acc, 'agent_payment' => 'num',
            'paid_from_account_id' => $acc,
            'payment_status' => fn($x) => one_of($x ?: 'Due', $o['insurance_payment_status'], 'Payment status', false),
            'note' => 'str_or_null',
        ],
    ];
    $d = [];
    foreach ($maps[$key] as $k => $fn) {
        if (array_key_exists($k, $b)) $d[$k] = $fn($b[$k]);
    }
    // Linked to a sale: amounts that come from the sale can't be typed here.
    if ($linked) {
        unset($d['financed_amount'], $d['billing_received_account_id']);
        if ($key !== 'finances') unset($d['billing_amount']);
        if ($key === 'finances') unset($d['finance_partner_id']);
    }
    return $d;
}

function svc_validate_and_ledger(string $key, int $id): array {
    $r = svc_get($key, $id);
    $ref = $r['stock_code'] === 'Outside' ? $r['reg_no'] : $r['stock_code'];
    if ($key === 'finances') {
        if ($r['status'] === 'Completed') {
            if (!$r['disbursement_date']) fail('Enter the disbursement date');
            if (!$r['account_id']) fail('Choose "Disbursed to bank"');
            if ((float) $r['disbursement_amount'] <= 0) fail('Enter the disbursement amount');
        }
        ledger_sync('finance', $id, $ref, $r['status'] === 'Completed'
            ? [[$r['disbursement_date'], 'in', (float) $r['disbursement_amount'], $r['account_id'], 'Finance disbursement · ' . $r['customer']]] : []);
    } else {
        $src = SVC[$key]['src'];
        $paid = $key === 'insurances' ? $r['payment_status'] === 'Paid' : $r['payment_status'] === 'Completed';
        if ($paid && !$r['paid_from_account_id']) fail('Choose "Paid from" for the agent payment');
        $label = SVC[$key]['label'];
        $e = [];
        if ($paid) $e[] = [$r['entry_date'], 'out', (float) $r['agent_payment'], $r['paid_from_account_id'], "$label agent payment"];
        if ($r['is_outside']) $e[] = [$r['entry_date'], 'in', (float) $r['billing_amount'], $r['billing_received_account_id'], "$label billing (outside)"];
        ledger_sync($src, $id, $ref, $e);
    }
    return svc_get($key, $id);
}

foreach (array_keys(SVC) as $key) {
    route('GET', $key, function () use ($key) {
        $key === 'name-transfers' ? require_staff() : require_admin();
        $t = svc_table($key);
        $p = [];
        $w = svc_from($t) . ' WHERE 1' . date_range('COALESCE(s.sale_date, x.entry_date)', $p);
        if ($key === 'finances') {
            $w .= eq_filter('finance_partner_id', 'x.finance_partner_id', $p);
            $w .= eq_filter('account_id', 'x.account_id', $p);
            $w .= eq_filter('status', 'x.status', $p);
            $extra = ', fp.name AS finance_partner, a.name AS account_name';
            $w = str_replace(' WHERE 1', ' LEFT JOIN finance_partners fp ON fp.id = x.finance_partner_id LEFT JOIN accounts a ON a.id = x.account_id WHERE 1', $w);
        } else {
            $w .= eq_filter($key === 'name-transfers' ? 'to_status' : 'status', $key === 'name-transfers' ? 'x.to_status' : 'x.status', $p);
            $w .= eq_filter('payment_status', 'x.payment_status', $p);
            $extra = ', a.name AS paid_from_name';
            $w = str_replace(' WHERE 1', ' LEFT JOIN accounts a ON a.id = x.paid_from_account_id WHERE 1', $w);
        }
        $w .= search_filter(['v.stock_code', 's.customer_name', 'x.o_customer', 'v.reg_number', 'x.o_reg_no', 'v.make_model', 'x.o_model'], $p);
        $res = paged('SELECT x.*, ' . SVC_VEHICLE_COLS . $extra, $w, $p, 'COALESCE(s.sale_date, x.entry_date) DESC, x.id DESC');
        $res['rows'] = array_map(fn($r) => strip_for_staff(svc_calc($key, $r), ['profit']), $res['rows']);
        if ($key === 'name-transfers') $res['rows'] = apply_my_notes('name_transfer', $res['rows']);
        $res['summary'] = strip_for_staff(svc_summary($key), ['month_profit']);
        return $res;
    });

    route('GET', "$key/{id}", function ($a) use ($key) {
        $key === 'name-transfers' ? require_staff() : require_admin();
        return strip_for_staff(svc_get($key, (int) $a['id']), ['profit']);
    });

    route('POST', $key, function () use ($key) {
        require_admin();
        $b = body();
        $veh = svc_vehicle_part($key, $b, null);
        if (!$veh) fail('Enter the stock ID, or choose Outside vehicle');
        $d = $veh + svc_fields($key, $b, true, $veh['sale_id'] !== null);
        $id = insert(svc_table($key), $d);
        return svc_validate_and_ledger($key, $id);
    });

    route('PUT', "$key/{id}", function ($a) use ($key) {
        require_admin();
        $id = (int) $a['id'];
        $cur = svc_get($key, $id);
        $b = body();
        $veh = svc_vehicle_part($key, $b, $cur);
        $linked = array_key_exists('sale_id', $veh) ? $veh['sale_id'] !== null : !$cur['is_outside'];
        update(svc_table($key), $id, $veh + svc_fields($key, $b, false, $linked));
        return svc_validate_and_ledger($key, $id);
    });

    route('DELETE', "$key/{id}", function ($a) use ($key) {
        require_admin();
        $r = svc_get($key, (int) $a['id']);
        if (!$r['is_outside']) {
            $fieldMsg = ['finances' => 'change the selling mode to Cash', 'name-transfers' => 'set the name transfer amount to 0', 'insurances' => 'set the insurance amount to 0'][$key];
            fail("This entry comes from the sale of {$r['stock_code']} — to remove it, $fieldMsg in that sale");
        }
        ledger_clear(SVC[$key]['src'], (int) $a['id']);
        q('DELETE FROM ' . svc_table($key) . ' WHERE id = ?', [(int) $a['id']]);
    });
}

function svc_summary(string $key): array {
    [$f, $t] = month_bounds();
    $dt = 'COALESCE(s.sale_date, x.entry_date) BETWEEN ? AND ?';
    $from = svc_from(svc_table($key));
    if ($key === 'finances') {
        $r = row("SELECT COUNT(*) month_count, COALESCE(SUM(x.financed_amount),0) month_financed,
            COALESCE(SUM(CASE WHEN x.status = 'Completed' THEN x.disbursement_amount - x.financed_amount ELSE 0 END),0) month_profit $from WHERE $dt", [$f, $t]);
        $r['pending'] = (float) val("SELECT COALESCE(SUM(financed_amount),0) FROM finances WHERE status = 'Pending'");
        return $r;
    }
    $statusCol = $key === 'name-transfers' ? 'to_status' : 'status';
    $r = row("SELECT COUNT(*) month_count, COALESCE(SUM(x.billing_amount - x.agent_payment),0) month_profit $from WHERE $dt", [$f, $t]);
    $r['pending'] = (int) val('SELECT COUNT(*) FROM ' . svc_table($key) . " WHERE $statusCol <> 'Completed'");
    return $r;
}
