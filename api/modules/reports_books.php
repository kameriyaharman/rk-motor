<?php
declare(strict_types=1);

/*
 * Book-keeping reports (Profit & Report tab): Sale report, Purchase report, Vehicle-wise (bill-wise) profit,
 * Day book, Cash flow, Profit & Loss, Balance sheet, Party statement.  All admin only.
 */

function rep_range(): array {
    $from = date_or_null(qs('from')) ?? date('Y-m-01');
    $to = date_or_null(qs('to')) ?? date('Y-m-d');
    if ($from > $to) fail('From date is after To date');
    return [$from, $to];
}

/** Purchase costing of one vehicle counting only paid repairs done up to $asOn. */
function rep_costing_sql(string $asOn = '9999-12-31'): string {
    return "(v.vehicle_price + v.brokerage + v.transport + v.other_expenses +
        (SELECT COALESCE(SUM(r.expenses),0) FROM repairs r WHERE r.vehicle_id = v.id AND r.status = 'Paid' AND r.repair_date <= '$asOn'))";
}

route('GET', 'reports/sales', function () {
    require_admin();
    [$f, $t] = rep_range();
    $rows = rows(SALE_SELECT . ' FROM sales s JOIN vehicles v ON v.id = s.vehicle_id LEFT JOIN finance_partners fp ON fp.id = s.finance_partner_id
        WHERE s.sale_date BETWEEN ? AND ? ORDER BY s.sale_date, s.id', [$f, $t]);
    $rows = array_map('sale_calc', $rows);
    $out = array_map(fn($s) => [
        'invoice_no' => $s['invoice_no'], 'sale_date' => $s['sale_date'], 'stock_code' => $s['stock_code'], 'vehicle' => $s['make_model'], 'reg_number' => $s['reg_number'],
        'customer' => $s['customer_name'], 'phone' => $s['phone'], 'mode' => $s['selling_mode'], 'receivable' => $s['total_receivable'],
        'received' => $s['total_received'], 'financed' => $s['financed_amount'], 'due' => $s['payment_due'], 'profit' => $s['profit'],
    ], $rows);
    return ['rows' => $out, 'totals' => rep_totals($out, ['receivable', 'received', 'financed', 'due', 'profit'])];
});

route('GET', 'reports/purchases', function () {
    require_admin();
    [$f, $t] = rep_range();
    $rows = array_map('vehicle_calc', rows(VEHICLE_SELECT . ' FROM vehicles v LEFT JOIN accounts a ON a.id = v.account_id WHERE v.purchase_date BETWEEN ? AND ? ORDER BY v.purchase_date, v.id', [$f, $t]));
    $out = array_map(fn($v) => [
        'stock_code' => $v['stock_code'], 'purchase_date' => $v['purchase_date'], 'vehicle' => $v['make_model'], 'reg_number' => $v['reg_number'],
        'seller' => $v['seller_name'], 'phone' => $v['seller_phone'], 'price' => (float) $v['vehicle_price'], 'costing' => $v['total_costing'],
        'paid' => (float) $v['paid_cash'] + (float) $v['paid_account'] + $v['paid_later'], 'due' => $v['purchase_due'], 'challan_due' => $v['challan_due'], 'status' => $v['status'],
    ], $rows);
    return ['rows' => $out, 'totals' => rep_totals($out, ['price', 'costing', 'paid', 'due', 'challan_due'])];
});

// Bill-wise / vehicle-wise profit: every sold vehicle with all four profit heads.
route('GET', 'reports/vehicle-profit', function () {
    require_admin();
    [$f, $t] = rep_range();
    $rows = rows("SELECT s.id, s.invoice_no, s.sale_date, v.stock_code, v.make_model, v.reg_number, v.purchase_date, s.customer_name,
        " . COSTING_SQL . " costing, (s.vehicle_price + s.others - s.discount) sale_value,
        COALESCE((SELECT SUM(CASE WHEN x.status = 'Completed' THEN x.disbursement_amount - x.financed_amount ELSE 0 END) FROM finances x WHERE x.sale_id = s.id),0) fin,
        COALESCE((SELECT SUM(x.billing_amount - x.agent_payment) FROM name_transfers x WHERE x.sale_id = s.id),0) nt,
        COALESCE((SELECT SUM(x.billing_amount - x.agent_payment) FROM insurances x WHERE x.sale_id = s.id),0) ins
        FROM sales s JOIN vehicles v ON v.id = s.vehicle_id WHERE s.sale_date BETWEEN ? AND ? ORDER BY s.sale_date, s.id", [$f, $t]);
    $out = array_map(function ($r) {
        $sp = round((float) $r['sale_value'] - (float) $r['costing']);
        return [
            'invoice_no' => $r['invoice_no'], 'sale_date' => $r['sale_date'], 'stock_code' => $r['stock_code'], 'vehicle' => $r['make_model'], 'reg_number' => $r['reg_number'],
            'customer' => $r['customer_name'], 'days_in_stock' => (int) ((strtotime($r['sale_date']) - strtotime($r['purchase_date'])) / 86400),
            'costing' => round((float) $r['costing']), 'sale_value' => round((float) $r['sale_value']), 'sale_profit' => $sp,
            'finance_profit' => round((float) $r['fin']), 'nt_profit' => round((float) $r['nt']), 'insurance_profit' => round((float) $r['ins']),
            'total_profit' => $sp + round((float) $r['fin']) + round((float) $r['nt']) + round((float) $r['ins']),
        ];
    }, $rows);
    return ['rows' => $out, 'totals' => rep_totals($out, ['costing', 'sale_value', 'sale_profit', 'finance_profit', 'nt_profit', 'insurance_profit', 'total_profit'])];
});

function rep_totals(array $rows, array $keys): array {
    $t = [];
    foreach ($keys as $k) $t[$k] = round(array_sum(array_map(fn($r) => (float) ($r[$k] ?? 0), $rows)), 2);
    $t['count'] = count($rows);
    return $t;
}

/** Balance of every account at the end of $date (opening balance + ledger up to that day). */
function rep_balances(string $date): array {
    return rows("SELECT a.id, a.name, a.type, a.opening_balance +
        COALESCE((SELECT SUM(CASE WHEN l.direction = 'in' THEN l.amount ELSE -l.amount END) FROM ledger l WHERE l.account_id = a.id AND l.entry_date <= ?), 0) AS balance
        FROM accounts a WHERE a.active = 1 OR EXISTS (SELECT 1 FROM ledger l WHERE l.account_id = a.id) ORDER BY a.sort_order, a.id", [$date]);
}

route('GET', 'reports/daybook', function () {
    require_admin();
    [$f, $t] = rep_range();
    $rows = rows('SELECT l.entry_date, l.direction, l.amount, l.source, l.ref, l.purpose, a.name account FROM ledger l JOIN accounts a ON a.id = l.account_id
        WHERE l.entry_date BETWEEN ? AND ? ORDER BY l.entry_date, l.id', [$f, $t]);
    $in = 0; $out = 0;
    foreach ($rows as &$r) { $r['amount'] = (float) $r['amount']; if ($r['direction'] === 'in') $in += $r['amount']; else $out += $r['amount']; }
    $open = array_sum(array_column(rep_balances(date('Y-m-d', strtotime("$f -1 day"))), 'balance'));
    return ['rows' => $rows, 'totals' => ['in' => $in, 'out' => $out, 'opening' => round((float) $open, 2), 'closing' => round((float) $open + $in - $out, 2), 'count' => count($rows)]];
});

route('GET', 'reports/cashflow', function () {
    require_admin();
    [$f, $t] = rep_range();
    $open = rep_balances(date('Y-m-d', strtotime("$f -1 day")));
    $close = array_column(rep_balances($t), 'balance', 'id');
    $mv = [];
    foreach (rows("SELECT account_id, SUM(CASE WHEN direction = 'in' THEN amount ELSE 0 END) i, SUM(CASE WHEN direction = 'out' THEN amount ELSE 0 END) o
        FROM ledger WHERE entry_date BETWEEN ? AND ? GROUP BY account_id", [$f, $t]) as $r) $mv[$r['account_id']] = $r;
    $accounts = array_map(fn($a) => ['name' => $a['name'], 'type' => $a['type'], 'opening' => round((float) $a['balance'], 2),
        'in' => round((float) ($mv[$a['id']]['i'] ?? 0), 2), 'out' => round((float) ($mv[$a['id']]['o'] ?? 0), 2), 'closing' => round((float) ($close[$a['id']] ?? 0), 2)], $open);
    // Money in / out grouped by where it came from
    $by = rows("SELECT source, direction, ROUND(SUM(amount),2) amount FROM ledger WHERE entry_date BETWEEN ? AND ? GROUP BY source, direction ORDER BY direction, amount DESC", [$f, $t]);
    return ['accounts' => $accounts, 'by_source' => $by, 'totals' => rep_totals($accounts, ['opening', 'in', 'out', 'closing'])];
});

route('GET', 'reports/pnl', function () {
    require_admin();
    [$f, $t] = rep_range();
    $p = profit_for($f, $t);
    $sale = row('SELECT COALESCE(SUM(s.vehicle_price + s.others - s.discount),0) value, COALESCE(SUM(' . COSTING_SQL . '),0) cost
        FROM sales s JOIN vehicles v ON v.id = s.vehicle_id WHERE s.sale_date BETWEEN ? AND ?', [$f, $t]);
    $exp = rows("SELECT CASE WHEN expense_type = 'Other' THEN COALESCE(other_type, 'Other') ELSE expense_type END head, ROUND(SUM(amount)) amount
        FROM expenses WHERE expense_type <> 'Dividend' AND expense_date BETWEEN ? AND ? GROUP BY head ORDER BY amount DESC", [$f, $t]);
    $div = (float) val("SELECT COALESCE(SUM(amount),0) FROM expenses WHERE expense_type = 'Dividend' AND expense_date BETWEEN ? AND ?", [$f, $t]);
    return [
        'income' => [
            ['head' => 'Vehicle sales (price + others − discount)', 'amount' => round((float) $sale['value'])],
            ['head' => 'Less: purchase costing of vehicles sold', 'amount' => -round((float) $sale['cost'])],
            ['head' => 'Vehicle sale profit', 'amount' => $p['sale_profit'], 'bold' => true],
            ['head' => 'Finance profit (disbursed files)', 'amount' => $p['finance_profit']],
            ['head' => 'Name transfer profit', 'amount' => $p['nt_profit']],
            ['head' => 'Insurance profit', 'amount' => $p['insurance_profit']],
        ],
        'gross' => $p['sale_profit'] + $p['finance_profit'] + $p['nt_profit'] + $p['insurance_profit'],
        'expenses' => array_merge($exp, [['head' => 'Staff salaries', 'amount' => $p['salaries']]]),
        'total_expenses' => $p['expenses'] + $p['salaries'],
        'net_profit' => $p['net_profit'],
        'dividend' => round($div),
    ];
});

route('GET', 'reports/balance-sheet', function () {
    require_admin();
    $on = date_or_null(qs('as_on')) ?? date('Y-m-d');
    $C = rep_costing_sql($on);
    $bal = rep_balances($on);
    $cash = array_values(array_filter($bal, fn($a) => $a['type'] === 'cash'));
    $bank = array_values(array_filter($bal, fn($a) => $a['type'] === 'bank'));
    $stock = row("SELECT COUNT(*) n, COALESCE(SUM($C),0) v FROM vehicles v WHERE v.purchase_date <= ?
        AND NOT EXISTS (SELECT 1 FROM sales s WHERE s.vehicle_id = v.id AND s.sale_date <= ?)", [$on, $on]);
    $custDue = (float) val("SELECT COALESCE(SUM(GREATEST(d,0)),0) FROM (SELECT (CASE WHEN s.finance_partner_id IS NULL THEN " . RECEIVABLE_SQL . " ELSE s.down_payment END
        - s.recv_cash - s.recv_upi - s.recv_account - COALESCE((SELECT SUM(sp.amount) FROM sale_payments sp WHERE sp.sale_id = s.id AND sp.pay_date <= ?),0)) d
        FROM sales s WHERE s.sale_date <= ?) x", [$on, $on]);
    $finDue = (float) val("SELECT COALESCE(SUM(x.financed_amount),0) FROM finances x LEFT JOIN sales s ON s.id = x.sale_id
        WHERE COALESCE(s.sale_date, x.entry_date) <= ? AND (x.status <> 'Completed' OR x.disbursement_date > ?)", [$on, $on]);
    $sellerDue = (float) val("SELECT COALESCE(SUM(GREATEST(v.vehicle_price + v.brokerage + v.transport + v.other_expenses - v.paid_cash - v.paid_account
        - COALESCE((SELECT SUM(pp.amount) FROM purchase_payments pp WHERE pp.vehicle_id = v.id AND pp.kind = 'due' AND pp.pay_date <= ?),0), 0)),0)
        FROM vehicles v WHERE v.purchase_date <= ?", [$on, $on]);
    $repairDue = (float) val('SELECT COALESCE(SUM(GREATEST(expenses - paid_cash - paid_bank, 0)),0) FROM repairs WHERE repair_date <= ?', [$on]);
    $challan = (float) val("SELECT COALESCE(SUM(GREATEST(v.unpaid_challan - COALESCE((SELECT SUM(pp.amount) FROM purchase_payments pp WHERE pp.vehicle_id = v.id AND pp.kind = 'challan' AND pp.pay_date <= ?),0), 0)),0)
        FROM vehicles v WHERE v.purchase_date <= ?", [$on, $on]);
    $opening = (float) val('SELECT COALESCE(SUM(opening_balance),0) FROM accounts');
    $capitalIn = (float) val("SELECT COALESCE(SUM(CASE WHEN direction = 'in' THEN amount ELSE -amount END),0) FROM ledger WHERE source = 'manual' AND transfer_group IS NULL AND entry_date <= ?", [$on]);
    $drawings = (float) val("SELECT COALESCE(SUM(amount),0) FROM expenses WHERE expense_type = 'Dividend' AND expense_date <= ?", [$on]);
    $first = val('SELECT LEAST(COALESCE((SELECT MIN(purchase_date) FROM vehicles), ?), COALESCE((SELECT MIN(entry_date) FROM ledger), ?))', [$on, $on]);
    $profit = (float) profit_for((string) $first, $on)['net_profit'];

    $r2 = fn($x) => round((float) $x, 2);
    $assets = [
        ['group' => 'Cash accounts', 'items' => array_map(fn($a) => ['head' => $a['name'], 'amount' => $r2($a['balance'])], $cash)],
        ['group' => 'Bank accounts', 'items' => array_map(fn($a) => ['head' => $a['name'], 'amount' => $r2($a['balance'])], $bank)],
        ['group' => 'Current assets', 'items' => [
            ['head' => "Stock in hand ({$stock['n']} vehicles at purchase costing)", 'amount' => $r2($stock['v'])],
            ['head' => 'Sundry debtors — customer payment due', 'amount' => $r2($custDue)],
            ['head' => 'Finance disbursement receivable (pending)', 'amount' => $r2($finDue)],
        ]],
    ];
    $liab = [
        ['group' => 'Current liabilities', 'items' => [
            ['head' => 'Sundry creditors — due to sellers (purchase)', 'amount' => $r2($sellerDue)],
            ['head' => 'Repair bills due to garages', 'amount' => $r2($repairDue)],
            ['head' => 'Unpaid challans on vehicles', 'amount' => $r2($challan)],
        ]],
    ];
    $sum = fn($groups) => array_sum(array_map(fn($g) => array_sum(array_column($g['items'], 'amount')), $groups));
    $totalAssets = $sum($assets);
    $outside = $sum($liab);
    $equity = $totalAssets - $outside;           // what the business owns after paying everyone
    $diff = $equity - ($opening + $capitalIn - $drawings + $profit);
    array_unshift($liab, ['group' => 'Capital & reserves', 'items' => [
        ['head' => 'Opening capital (opening balances of cash & banks)', 'amount' => $r2($opening)],
        ['head' => 'Capital added / withdrawn (manual cash-balance entries)', 'amount' => $r2($capitalIn)],
        ['head' => 'Less: dividend / owner withdrawals', 'amount' => -$r2($drawings)],
        ['head' => 'Net profit till date', 'amount' => $r2($profit)],
        ['head' => 'Difference / adjustments (pending agent payments, NT & insurance billing etc.)', 'amount' => $r2($diff)],
    ]]);
    return ['as_on' => $on, 'assets' => $assets, 'liabilities' => $liab, 'total_assets' => $r2($totalAssets), 'total_liabilities' => $r2($sum($liab))];
});

// Everything with one customer / seller (search by name or phone).
route('GET', 'reports/party', function () {
    require_admin();
    $q = trim((string) qs('q', ''));
    if (mb_strlen($q) < 3) return ['sales' => [], 'purchases' => [], 'payments' => []];
    $like = "%$q%";
    $sales = array_map('sale_calc', rows(SALE_SELECT . ' FROM sales s JOIN vehicles v ON v.id = s.vehicle_id LEFT JOIN finance_partners fp ON fp.id = s.finance_partner_id
        WHERE s.customer_name LIKE ? OR s.phone LIKE ? ORDER BY s.sale_date', [$like, $like]));
    $purch = array_map('vehicle_calc', rows(VEHICLE_SELECT . ' FROM vehicles v LEFT JOIN accounts a ON a.id = v.account_id WHERE v.seller_name LIKE ? OR v.seller_phone LIKE ? ORDER BY v.purchase_date', [$like, $like]));
    $ids = array_column($sales, 'id');
    $pay = $ids ? rows('SELECT sp.pay_date, sp.amount, a.name account, v.stock_code FROM sale_payments sp JOIN accounts a ON a.id = sp.account_id JOIN sales s ON s.id = sp.sale_id JOIN vehicles v ON v.id = s.vehicle_id
        WHERE sp.sale_id IN (' . implode(',', array_map('intval', $ids)) . ') ORDER BY sp.pay_date') : [];
    return [
        'sales' => array_map(fn($s) => ['invoice_no' => $s['invoice_no'], 'date' => $s['sale_date'], 'stock_code' => $s['stock_code'], 'vehicle' => $s['make_model'], 'name' => $s['customer_name'], 'phone' => $s['phone'],
            'amount' => $s['total_receivable'], 'received' => $s['total_received'], 'due' => $s['payment_due']], $sales),
        'purchases' => array_map(fn($v) => ['date' => $v['purchase_date'], 'stock_code' => $v['stock_code'], 'vehicle' => $v['make_model'], 'name' => $v['seller_name'], 'phone' => $v['seller_phone'],
            'amount' => (float) $v['vehicle_price'] + (float) $v['brokerage'] + (float) $v['transport'] + (float) $v['other_expenses'], 'paid' => (float) $v['paid_cash'] + (float) $v['paid_account'] + $v['paid_later'], 'due' => $v['purchase_due']], $purch),
        'payments' => $pay,
    ];
});

// All parties: every customer and seller (grouped by phone, else name) with their totals and what is still due.
route('GET', 'reports/parties', function () {
    require_admin();
    [$f, $t] = rep_range();
    $sales = array_map('sale_calc', rows(SALE_SELECT . ' FROM sales s JOIN vehicles v ON v.id = s.vehicle_id LEFT JOIN finance_partners fp ON fp.id = s.finance_partner_id WHERE s.sale_date BETWEEN ? AND ?', [$f, $t]));
    $purch = array_map('vehicle_calc', rows(VEHICLE_SELECT . ' FROM vehicles v LEFT JOIN accounts a ON a.id = v.account_id WHERE v.purchase_date BETWEEN ? AND ?', [$f, $t]));
    $P = [];
    $key = fn($name, $phone) => trim((string) $phone) !== '' ? 'p' . preg_replace('/\D/', '', (string) $phone) : 'n' . mb_strtolower(trim((string) $name));
    $blank = fn($name, $phone) => ['name' => $name ?: '—', 'phone' => $phone ?: '', 'bought' => 0, 'sale_amount' => 0, 'receivable_due' => 0, 'profit' => 0, 'sold_to_us' => 0, 'purchase_amount' => 0, 'payable_due' => 0];
    foreach ($sales as $s) {
        $k = $key($s['customer_name'], $s['phone']); $P[$k] ??= $blank($s['customer_name'], $s['phone']);
        $P[$k]['bought']++; $P[$k]['sale_amount'] += $s['total_receivable']; $P[$k]['receivable_due'] += max(0, $s['payment_due']); $P[$k]['profit'] += $s['profit'];
    }
    foreach ($purch as $v) {
        $k = $key($v['seller_name'], $v['seller_phone']); $P[$k] ??= $blank($v['seller_name'], $v['seller_phone']);
        $P[$k]['sold_to_us']++; $P[$k]['purchase_amount'] += (float) $v['vehicle_price']; $P[$k]['payable_due'] += max(0, $v['purchase_due']);
    }
    $rows = array_values($P);
    usort($rows, fn($a, $b) => strcasecmp($a['name'], $b['name']));
    return ['rows' => $rows, 'totals' => rep_totals($rows, ['bought', 'sale_amount', 'receivable_due', 'profit', 'sold_to_us', 'purchase_amount', 'payable_due'])];
});
