<?php
declare(strict_types=1);

/*
 * Sales. Formulas:
 *   Total receivable  = vehicle price + name transfer + insurance + others − discount
 *   Financed amount   = total receivable − down payment          (finance sale only)
 *   Payable upfront   = down payment (finance) | total receivable (cash)
 *   Payment due       = payable upfront − (cash + UPI + A/C received + later collections)
 *   Vehicle sell profit = vehicle price + others − discount − total purchase costing
 *     (name transfer & insurance are NOT counted here — their profit is billing − agent payment in their own tabs,
 *      otherwise the same rupees would be counted twice in monthly profit)
 */

const COSTING_SQL = "(v.vehicle_price + v.brokerage + v.transport + v.other_expenses +
    (SELECT COALESCE(SUM(r.expenses),0) FROM repairs r WHERE r.vehicle_id = v.id AND r.status = 'Paid'))";
const RECEIVABLE_SQL = '(s.vehicle_price + s.nt_amount + s.insurance_amount + s.others - s.discount)';
const SALE_DUE_SQL = "(CASE WHEN s.finance_partner_id IS NULL THEN " . RECEIVABLE_SQL . " ELSE s.down_payment END
    - s.recv_cash - s.recv_upi - s.recv_account - COALESCE((SELECT SUM(sp.amount) FROM sale_payments sp WHERE sp.sale_id = s.id),0))";
const SALE_PROFIT_SQL = '(s.vehicle_price + s.others - s.discount - ' . COSTING_SQL . ')';

const SALE_SELECT = "SELECT s.*, v.stock_code, v.vehicle_type, v.make_model, v.colour, v.reg_number, v.reg_year, v.reg_date,
    v.engine_no, v.chassis_no, v.owner_sl, v.km_run, fp.name AS finance_partner,
    " . COSTING_SQL . " AS total_costing,
    COALESCE((SELECT SUM(sp.amount) FROM sale_payments sp WHERE sp.sale_id = s.id),0) AS collected_later";

function sale_calc(array $s): array {
    $s['total_receivable'] = round((float) $s['vehicle_price'] + (float) $s['nt_amount'] + (float) $s['insurance_amount'] + (float) $s['others'] - (float) $s['discount'], 2);
    $s['is_finance'] = $s['finance_partner_id'] !== null;
    $s['selling_mode'] = $s['is_finance'] ? $s['finance_partner'] . ' Finance' : 'Cash';
    $s['financed_amount'] = $s['is_finance'] ? round($s['total_receivable'] - (float) $s['down_payment'], 2) : 0.0;
    $upfront = $s['is_finance'] ? (float) $s['down_payment'] : $s['total_receivable'];
    $s['total_received'] = round((float) $s['recv_cash'] + (float) $s['recv_upi'] + (float) $s['recv_account'] + (float) $s['collected_later'], 2);
    $s['payment_due'] = round($upfront - $s['total_received'], 2);
    $s['total_costing'] = round((float) $s['total_costing'], 2);
    $s['profit'] = round((float) $s['vehicle_price'] + (float) $s['others'] - (float) $s['discount'] - $s['total_costing'], 2);
    $s['handover'] = $s['handover'] ? (json_decode($s['handover'], true) ?: []) : [];
    return $s;
}

function sale_by_id(int $id): array {
    $s = row(SALE_SELECT . ' FROM sales s JOIN vehicles v ON v.id = s.vehicle_id LEFT JOIN finance_partners fp ON fp.id = s.finance_partner_id WHERE s.id = ?', [$id]);
    if (!$s) fail('Sale not found', 404);
    return sale_calc($s);
}

function sale_fields(array $b, bool $creating): array {
    $d = [];
    $map = [
        'sale_date' => fn($x) => (($d = date_or_null($x) ?? today()) > today()) ? fail('Sale date cannot be in the future') : $d,
        'customer_name' => fn($x) => str_or_null($x) ?? fail('Sold to (customer name) is required'),
        'address' => 'str_or_null',
        'phone' => fn($x) => phone10($x),
        'vehicle_price' => fn($x) => num($x) > 0 ? num($x) : fail('Vehicle price is required'),
        'nt_amount' => 'num', 'insurance_amount' => 'num', 'others' => 'num', 'discount' => 'num',
        'odo_at_sale' => 'int_or_null',
        'finance_partner_id' => function ($x) {
            if ($x === null || $x === '' || $x === 'cash' || $x === 'Cash') return null;
            if (!val('SELECT id FROM finance_partners WHERE id = ?', [(int) $x])) fail('Selling mode not found');
            return (int) $x;
        },
        'down_payment' => 'num', 'emi' => 'num_or_null', 'tenure' => 'int_or_null',
        'recv_cash' => 'num', 'recv_upi' => 'num', 'recv_account' => 'num',
        'upi_account_id' => fn($x) => require_account($x, 'UPI account'),
        'account_id' => fn($x) => require_account($x),
        'next_payment_date' => 'date_or_null',
        'loan_agreement_no' => 'str_or_null',
        'handover' => fn($x) => is_array($x) ? json_encode(array_intersect_key($x, array_flip(['rc', 'insurance', 'tax', 'puc', 'key', 'invoice']))) : null,
        'lead_id' => 'int_or_null',
        'invoice_no' => fn($x) => ($x = str_or_null($x)) ? strtoupper($x) : null,
        'note' => 'str_or_null',
    ];
    foreach ($map as $k => $fn) {
        if (array_key_exists($k, $b)) $d[$k] = $fn($b[$k]);
        elseif ($creating && in_array($k, ['sale_date', 'customer_name', 'phone', 'vehicle_price'], true)) $d[$k] = $fn(null);
    }
    if (array_key_exists('invoice_no', $d) && $d['invoice_no'] === null) unset($d['invoice_no']);
    return $d;
}

function sale_validate(array $s): void {
    if ($s['is_finance']) {
        if ($s['down_payment'] <= 0) fail('Enter the down payment for a finance sale');
        if ($s['financed_amount'] <= 0) fail('Down payment cannot be more than the total receivable amount');
    }
    if ($s['payment_due'] < 0) fail('Received amount is ₹' . abs($s['payment_due']) . ' more than what is payable now. Check the amounts.');
    if ((float) $s['recv_upi'] > 0 && !$s['upi_account_id']) fail('Choose which bank the UPI money went to');
    if ((float) $s['recv_account'] > 0 && !$s['account_id']) fail('Choose the account for the A/C amount');
}

/** Creates / updates / removes the linked Finance, Name Transfer and Insurance rows. */
function sale_sync_children(array $s): void {
    $id = (int) $s['id'];
    // Finance
    $fin = row('SELECT * FROM finances WHERE sale_id = ?', [$id]);
    if ($s['is_finance']) {
        $d = ['entry_date' => $s['sale_date'], 'finance_partner_id' => $s['finance_partner_id'], 'financed_amount' => $s['financed_amount']];
        if ($fin) update('finances', (int) $fin['id'], $d); else insert('finances', $d + ['sale_id' => $id]);
    } elseif ($fin) {
        if ($fin['status'] === 'Completed') fail('Finance for this sale is already disbursed — cannot change it to a cash sale');
        q('DELETE FROM finances WHERE id = ?', [$fin['id']]);
    }
    // Name transfer & insurance: billing amount comes from the sale
    foreach ([['name_transfers', 'nt_amount', 'nt'], ['insurances', 'insurance_amount', 'insurance']] as [$table, $field, $src]) {
        $r = row("SELECT * FROM $table WHERE sale_id = ?", [$id]);
        $amt = (float) $s[$field];
        if ($amt > 0) {
            $d = ['entry_date' => $s['sale_date'], 'billing_amount' => $amt];
            if ($r) update($table, (int) $r['id'], $d); else insert($table, $d + ['sale_id' => $id]);
        } elseif ($r) {
            if ((float) $r['agent_payment'] > 0) fail(ucfirst(str_replace('_', ' ', $table)) . ' for this sale already has an agent payment — remove it there first');
            ledger_clear($src, (int) $r['id']);
            q("DELETE FROM $table WHERE id = ?", [$r['id']]);
        }
    }
}

function sale_sync_ledger(array $s): void {
    $purpose = $s['is_finance'] ? 'Down payment' : 'Vehicle sale';
    ledger_sync('sale', (int) $s['id'], $s['stock_code'], [
        [$s['sale_date'], 'in', (float) $s['recv_cash'], cash_account_id(), $purpose . ' (cash)'],
        [$s['sale_date'], 'in', (float) $s['recv_upi'], $s['upi_account_id'], $purpose . ' (UPI)'],
        [$s['sale_date'], 'in', (float) $s['recv_account'], $s['account_id'], $purpose],
    ]);
}

const SALE_HIDDEN = ['profit', 'total_costing'];

/** Next retail invoice number for the sale date's year: SI/26/001, SI/26/002 … (restarts every year). */
function next_invoice_no(string $saleDate): string {
    $prefix = 'SI/' . substr($saleDate, 2, 2) . '/';
    $max = (int) val("SELECT COALESCE(MAX(CAST(SUBSTRING(invoice_no, ?) AS UNSIGNED)),0) FROM sales WHERE invoice_no LIKE ?", [strlen($prefix) + 1, $prefix . '%']);
    // Settings → "Next invoice number" (e.g. SI/26/001) can move the series forward for that year.
    $start = 1;
    if (preg_match('#^(.+/)(\d+)$#', strtoupper((string) setting('invoice_next', '')), $m) && $m[1] === $prefix) $start = (int) $m[2];
    return $prefix . str_pad((string) max($start, $max + 1), 3, '0', STR_PAD_LEFT);
}

route('GET', 'sales', function () {
    require_staff();
    $p = [];
    $w = 'FROM sales s JOIN vehicles v ON v.id = s.vehicle_id LEFT JOIN finance_partners fp ON fp.id = s.finance_partner_id WHERE 1';
    $w .= date_range('s.sale_date', $p);
    $w .= eq_filter('vehicle_type', 'v.vehicle_type', $p);
    $mode = qs('selling_mode');
    if ($mode === 'Cash') $w .= ' AND s.finance_partner_id IS NULL';
    elseif ($mode !== null && $mode !== 'All') { $w .= ' AND s.finance_partner_id = ?'; $p[] = (int) $mode; }
    $ps = qs('payment_status');
    if ($ps === 'Due') $w .= ' AND ' . SALE_DUE_SQL . ' > 0';
    elseif ($ps === 'Clear') $w .= ' AND ' . SALE_DUE_SQL . ' <= 0';
    $w .= search_filter(['v.stock_code', 's.customer_name', 's.phone', 'v.reg_number', 'v.make_model', 's.invoice_no'], $p);
    $res = paged(SALE_SELECT, $w, $p, 's.sale_date DESC, s.id DESC');
    $res['rows'] = apply_my_notes('sale', array_map(fn($r) => strip_for_staff(sale_calc($r), SALE_HIDDEN), $res['rows']));
    [$f, $t] = month_bounds();
    $res['summary'] = row('SELECT COUNT(*) month_total, SUM(finance_partner_id IS NULL) month_cash, SUM(finance_partner_id IS NOT NULL) month_finance FROM sales WHERE sale_date BETWEEN ? AND ?', [$f, $t]);
    $res['summary']['to_collect'] = (float) val('SELECT COALESCE(SUM(d),0) FROM (SELECT ' . SALE_DUE_SQL . ' d FROM sales s) x WHERE d > 0');
    return $res;
});

route('GET', 'sales/{id}', function ($a) {
    require_staff();
    $s = strip_for_staff(sale_by_id((int) $a['id']), SALE_HIDDEN);
    $s['payments'] = rows('SELECT sp.*, a.name account_name FROM sale_payments sp JOIN accounts a ON a.id = sp.account_id WHERE sp.sale_id = ? ORDER BY sp.pay_date', [$s['id']]);
    return $s;
});

// Data for printing the Retail Invoice + Delivery Note
route('GET', 'sales/{id}/print', function ($a) {
    require_staff();
    $s = strip_for_staff(sale_by_id((int) $a['id']), SALE_HIDDEN);
    $biz = [];
    foreach (rows("SELECT k, v FROM settings WHERE k IN ('business_name','tagline','phone','email','address')") as $r) $biz[$r['k']] = $r['v'];
    return ['sale' => $s, 'business' => $biz];
});

route('POST', 'sales', function () {
    require_staff();
    $b = body();
    $v = vehicle_by_code((string) ($b['stock_code'] ?? ''));
    if ($v['sale_id']) fail("{$v['stock_code']} is already sold");
    $d = sale_fields($b, true);
    $d['vehicle_id'] = $v['id'];
    if (!isset($d['invoice_no'])) $d['invoice_no'] = next_invoice_no($d['sale_date'] ?? date('Y-m-d'));
    if (val('SELECT id FROM sales WHERE invoice_no = ?', [$d['invoice_no']])) fail("Invoice number {$d['invoice_no']} is already used");
    $id = insert('sales', $d);
    if (preg_match('#^(.+/)(\d+)$#', $d['invoice_no'], $m)) {
        q("INSERT INTO settings (k, v) VALUES ('invoice_next', ?) ON DUPLICATE KEY UPDATE v = VALUES(v)", [$m[1] . str_pad((string) ((int) $m[2] + 1), 3, '0', STR_PAD_LEFT)]);
    }
    $s = sale_by_id($id);
    sale_validate($s);
    update('vehicles', $v['id'], ['status' => 'Sold']);
    if (!empty($d['lead_id'])) q("UPDATE leads SET status = 'Sold', vehicle_id = ? WHERE id = ?", [$v['id'], $d['lead_id']]);
    sale_sync_children($s);
    sale_sync_ledger($s);
    return strip_for_staff($s, SALE_HIDDEN);
});

route('PUT', 'sales/{id}', function ($a) {
    require_admin();
    $id = (int) $a['id'];
    sale_by_id($id);
    $b = body();
    unset($b['stock_code']); // vehicle can't be swapped — delete and re-enter the sale instead
    update('sales', $id, sale_fields($b, false));
    $s = sale_by_id($id);
    sale_validate($s);
    sale_sync_children($s);
    sale_sync_ledger($s);
    return $s;
});

route('DELETE', 'sales/{id}', function ($a) {
    require_admin();
    $s = sale_by_id((int) $a['id']);
    if (val("SELECT id FROM finances WHERE sale_id = ? AND status = 'Completed'", [$s['id']])) fail('Finance is already disbursed for this sale — it cannot be deleted');
    foreach ([['finances', 'finance'], ['name_transfers', 'nt'], ['insurances', 'insurance']] as [$t, $src]) {
        foreach (rows("SELECT id FROM $t WHERE sale_id = ?", [$s['id']]) as $r) ledger_clear($src, (int) $r['id']);
        q("DELETE FROM $t WHERE sale_id = ?", [$s['id']]);
    }
    foreach (rows('SELECT id FROM sale_payments WHERE sale_id = ?', [$s['id']]) as $r) ledger_clear('sale_payment', (int) $r['id']);
    q('DELETE FROM sale_payments WHERE sale_id = ?', [$s['id']]);
    ledger_clear('sale', $s['id']);
    q('DELETE FROM sales WHERE id = ?', [$s['id']]);
    update('vehicles', (int) $s['vehicle_id'], ['status' => 'Ready to sell']);
});

// Balance collected later
route('POST', 'sales/{id}/payments', function ($a) {
    require_staff();
    $s = sale_by_id((int) $a['id']);
    $b = body();
    $amt = num($b['amount'] ?? 0);
    if ($amt <= 0) fail('Enter the amount received');
    if ($amt > $s['payment_due']) fail('Only ₹' . $s['payment_due'] . ' is due on this sale');
    $pid = insert('sale_payments', [
        'sale_id' => $s['id'], 'pay_date' => date_or_null($b['pay_date'] ?? null) ?? today(), 'amount' => $amt,
        'account_id' => require_account($b['account_id'] ?? null) ?? fail('Choose cash or bank'),
        'note' => str_or_null($b['note'] ?? null),
    ]);
    $p = row('SELECT * FROM sale_payments WHERE id = ?', [$pid]);
    ledger_sync('sale_payment', $pid, $s['stock_code'], [[$p['pay_date'], 'in', (float) $p['amount'], $p['account_id'], 'Balance payment · ' . $s['customer_name']]]);
    if (array_key_exists('next_payment_date', $b)) update('sales', $s['id'], ['next_payment_date' => date_or_null($b['next_payment_date'])]);
    return sale_by_id($s['id']);
});

route('DELETE', 'sales/{id}/payments/{pid}', function ($a) {
    require_admin();
    ledger_clear('sale_payment', (int) $a['pid']);
    q('DELETE FROM sale_payments WHERE id = ? AND sale_id = ?', [(int) $a['pid'], (int) $a['id']]);
});
