<?php
declare(strict_types=1);

/*
 * Monthly profit = vehicle sale profit + finance profit + insurance profit + name transfer profit
 *                  − expenses (Dividend excluded: it's an owner withdrawal) − salaries paid
 */

function profit_for(string $from, string $to, ?string $vehicleType = null, ?string $mode = null): array {
    $p = [$from, $to];
    $sf = '';
    if ($vehicleType && $vehicleType !== 'All') { $sf .= ' AND v.vehicle_type = ?'; $p[] = $vehicleType; }
    if ($mode === 'Cash') $sf .= ' AND s.finance_partner_id IS NULL';
    elseif ($mode && $mode !== 'All') { $sf .= ' AND s.finance_partner_id = ?'; $p[] = (int) $mode; }

    $sale = row('SELECT COUNT(*) sold, SUM(s.finance_partner_id IS NOT NULL) financed, COALESCE(SUM(' . RECEIVABLE_SQL . '),0) revenue,
        COALESCE(SUM(' . SALE_PROFIT_SQL . '),0) sale_profit
        FROM sales s JOIN vehicles v ON v.id = s.vehicle_id WHERE s.sale_date BETWEEN ? AND ?' . $sf, $p);

    $svc = function (string $table, string $expr) use ($from, $to, $sf, $p) {
        // Outside rows have no vehicle/sale; include them only when no vehicle/mode filter is applied.
        $outside = $sf === '' ? ' OR (x.sale_id IS NULL AND x.entry_date BETWEEN ? AND ?)' : '';
        $params = $sf === '' ? [$from, $to, $from, $to] : $p;
        return (float) val("SELECT COALESCE(SUM($expr),0) FROM $table x LEFT JOIN sales s ON s.id = x.sale_id LEFT JOIN vehicles v ON v.id = s.vehicle_id
            WHERE ((x.sale_id IS NOT NULL AND s.sale_date BETWEEN ? AND ? $sf) $outside)", $params);
    };
    $fin = $svc('finances', "CASE WHEN x.status = 'Completed' THEN x.disbursement_amount - x.financed_amount ELSE 0 END");
    $ins = $svc('insurances', 'x.billing_amount - x.agent_payment');
    $nt = $svc('name_transfers', 'x.billing_amount - x.agent_payment');
    $exp = (float) val("SELECT COALESCE(SUM(amount),0) FROM expenses WHERE expense_type <> 'Dividend' AND expense_date BETWEEN ? AND ?", [$from, $to]);
    $sal = (float) val("SELECT COALESCE(SUM(paid_amount),0) FROM salaries WHERE payment_status = 'Paid' AND payment_date BETWEEN ? AND ?", [$from, $to]);
    $pp = [$from, $to];
    $pf = '';
    if ($vehicleType && $vehicleType !== 'All') { $pf = ' AND vehicle_type = ?'; $pp[] = $vehicleType; }
    $purchase = (float) val("SELECT COALESCE(SUM(vehicle_price + brokerage + transport + other_expenses),0) FROM vehicles WHERE purchase_date BETWEEN ? AND ? $pf", $pp);

    $r = [
        'sold' => (int) $sale['sold'], 'financed' => (int) $sale['financed'], 'purchase' => round($purchase), 'revenue' => round((float) $sale['revenue']),
        'sale_profit' => round((float) $sale['sale_profit']), 'finance_profit' => round($fin), 'insurance_profit' => round($ins), 'nt_profit' => round($nt),
        'expenses' => round($exp), 'salaries' => round($sal),
    ];
    $r['net_profit'] = $r['sale_profit'] + $r['finance_profit'] + $r['insurance_profit'] + $r['nt_profit'] - $r['expenses'] - $r['salaries'];
    return $r;
}

route('GET', 'dashboard', function () {
    require_admin();
    [$f, $t] = month_bounds();
    $m = profit_for($f, $t);
    $stock = row('SELECT COUNT(*) cnt, COALESCE(SUM(' . COSTING_SQL . "),0) value FROM vehicles v WHERE v.status <> 'Sold'");
    $bal = account_balances();
    $cash = array_sum(array_map(fn($a) => $a['type'] === 'cash' ? (float) $a['balance'] : 0, $bal));
    $bank = array_sum(array_map(fn($a) => $a['type'] === 'bank' ? (float) $a['balance'] : 0, $bal));
    $graph = [];
    for ($i = 5; $i >= 0; $i--) {
        $mon = date('Y-m', strtotime(date('Y-m-01') . " -$i month"));
        [$a, $b] = month_bounds($mon);
        $graph[] = ['month' => $mon, 'label' => date('M', strtotime("$mon-01")), 'profit' => profit_for($a, $b)['net_profit']];
    }
    $dues = rows('SELECT s.id, s.customer_name, s.next_payment_date, v.stock_code, ' . SALE_DUE_SQL . ' AS due
        FROM sales s JOIN vehicles v ON v.id = s.vehicle_id HAVING due > 0 ORDER BY s.next_payment_date IS NULL, s.next_payment_date LIMIT 6');
    return [
        'boxes' => [
            'stock_count' => (int) $stock['cnt'],
            'stock_value' => round((float) $stock['value']),
            'avg_stock_value' => $stock['cnt'] ? round((float) $stock['value'] / (int) $stock['cnt']) : 0,
            'month_profit' => $m['net_profit'],
            'usable_fund' => round($cash + $bank),
            'cash' => round($cash),
            'bank' => round($bank),
            'bank_count' => count(array_filter($bal, fn($a) => $a['type'] === 'bank')),
            'avg_profit_per_vehicle' => $m['sold'] ? round($m['sale_profit'] / $m['sold']) : 0,
            'sold_this_month' => $m['sold'],
            'new_leads' => (int) val("SELECT COUNT(*) FROM leads WHERE status = 'New' AND lead_date BETWEEN ? AND ?", [$f, $t]),
            'nt_pending' => (int) val("SELECT COUNT(*) FROM name_transfers WHERE to_status <> 'Completed'"),
            'to_collect' => round((float) val('SELECT COALESCE(SUM(d),0) FROM (SELECT ' . SALE_DUE_SQL . ' d FROM sales s) x WHERE d > 0')),
            'pending_disbursement' => round((float) val("SELECT COALESCE(SUM(financed_amount),0) FROM finances WHERE status = 'Pending'")),
        ],
        'month' => $m,
        'graph' => $graph,
        'dues' => $dues,
        'pending_disbursements' => rows("SELECT x.id, x.financed_amount, fp.name AS partner, COALESCE(v.stock_code, 'Outside') stock_code, COALESCE(s.customer_name, x.o_customer) customer
            FROM finances x LEFT JOIN finance_partners fp ON fp.id = x.finance_partner_id LEFT JOIN sales s ON s.id = x.sale_id LEFT JOIN vehicles v ON v.id = s.vehicle_id
            WHERE x.status = 'Pending' ORDER BY x.entry_date LIMIT 6"),
        'nt_pending' => rows("SELECT x.id, x.to_status, COALESCE(v.stock_code, 'Outside') stock_code, COALESCE(s.customer_name, x.o_customer) customer
            FROM name_transfers x LEFT JOIN sales s ON s.id = x.sale_id LEFT JOIN vehicles v ON v.id = s.vehicle_id
            WHERE x.to_status <> 'Completed' ORDER BY x.entry_date LIMIT 6"),
    ];
});

route('GET', 'report', function () {
    require_admin();
    $from = date_or_null(qs('from')) ?? date('Y-m-01', strtotime('-5 month'));
    $to = date_or_null(qs('to')) ?? date('Y-m-t');
    $vt = qs('vehicle_type');
    $mode = qs('selling_mode');
    $months = [];
    for ($m = substr($from, 0, 7); $m <= substr($to, 0, 7); $m = date('Y-m', strtotime("$m-01 +1 month"))) {
        [$a, $b] = month_bounds($m);
        $months[] = ['month' => $m, 'label' => date('M Y', strtotime("$m-01"))] + profit_for(max($a, $from), min($b, $to), $vt, $mode);
        if (count($months) > 36) break;
    }
    // Totals are summed from the same monthly rows, so boxes and table always agree.
    $tot = [];
    foreach (['sold', 'financed', 'purchase', 'revenue', 'sale_profit', 'finance_profit', 'insurance_profit', 'nt_profit', 'expenses', 'salaries', 'net_profit'] as $k) {
        $tot[$k] = array_sum(array_column($months, $k));
    }
    $p = [$from, $to];
    $sf = '';
    if ($vt && $vt !== 'All') { $sf .= ' AND v.vehicle_type = ?'; $p[] = $vt; }
    return [
        'from' => $from, 'to' => $to, 'months' => $months, 'totals' => $tot,
        'top_models' => rows("SELECT v.make_model, COUNT(*) sold FROM sales s JOIN vehicles v ON v.id = s.vehicle_id WHERE s.sale_date BETWEEN ? AND ? $sf GROUP BY v.make_model ORDER BY sold DESC LIMIT 5", $p),
        'by_mode' => rows("SELECT COALESCE(CONCAT(fp.name, ' Finance'), 'Cash') mode, COUNT(*) sold, ROUND(SUM(" . SALE_PROFIT_SQL . ")) profit
            FROM sales s JOIN vehicles v ON v.id = s.vehicle_id LEFT JOIN finance_partners fp ON fp.id = s.finance_partner_id
            WHERE s.sale_date BETWEEN ? AND ? $sf GROUP BY mode ORDER BY profit DESC", $p),
        'days_in_stock' => rows("SELECT v.vehicle_type, ROUND(AVG(DATEDIFF(s.sale_date, v.purchase_date))) avg_days FROM sales s JOIN vehicles v ON v.id = s.vehicle_id
            WHERE s.sale_date BETWEEN ? AND ? $sf GROUP BY v.vehicle_type", $p),
        'over_60_days' => (int) val("SELECT COUNT(*) FROM vehicles WHERE status <> 'Sold' AND DATEDIFF(CURDATE(), purchase_date) > 60"),
    ];
});
