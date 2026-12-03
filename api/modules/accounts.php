<?php
declare(strict_types=1);

// ---------- Expenses ----------
function expense_fields(array $b, bool $creating): array {
    $map = [
        'expense_date' => fn($x) => date_or_null($x) ?? today(),
        'expense_type' => fn($x) => one_of($x, OPTIONS['expense_type'], 'Expense type', false),
        'other_type' => 'str_or_null',
        'amount' => fn($x) => num($x) > 0 ? num($x) : fail('Enter the amount'),
        'account_id' => fn($x) => require_account($x, 'Paid by') ?? fail('Choose "Paid by"'),
        'paid_to' => 'str_or_null', 'note' => 'str_or_null',
    ];
    $d = [];
    foreach ($map as $k => $fn) {
        if (array_key_exists($k, $b)) $d[$k] = $fn($b[$k]);
        elseif ($creating && $k !== 'other_type' && $k !== 'paid_to' && $k !== 'note') $d[$k] = $fn(null);
    }
    if (($d['expense_type'] ?? null) === 'Other' && empty($d['other_type'])) fail('Write the expense name for "Other"');
    return $d;
}

function expense_ledger(int $id): void {
    $e = row('SELECT * FROM expenses WHERE id = ?', [$id]);
    $label = $e['expense_type'] === 'Other' ? $e['other_type'] : $e['expense_type'];
    ledger_sync('expense', $id, null, [[$e['expense_date'], 'out', (float) $e['amount'], $e['account_id'], $label . ($e['paid_to'] ? ' · ' . $e['paid_to'] : '')]]);
}

route('GET', 'expenses', function () {
    require_admin();
    $p = [];
    $w = 'FROM expenses e JOIN accounts a ON a.id = e.account_id WHERE 1' . date_range('e.expense_date', $p);
    $w .= eq_filter('expense_type', 'e.expense_type', $p);
    $ca = qs('cash_account');
    if ($ca === 'Cash') $w .= " AND a.type = 'cash'"; elseif ($ca === 'Account') $w .= " AND a.type = 'bank'";
    $w .= search_filter(['e.expense_type', 'e.other_type', 'e.paid_to', 'e.note'], $p);
    $res = paged('SELECT e.*, a.name AS account_name, a.type AS account_type', $w, $p, 'e.expense_date DESC, e.id DESC');
    // Summary follows the selected date range (defaults to this month)
    $pp = [];
    $dr = date_range('e.expense_date', $pp);
    if (!$dr) { [$f, $t] = month_bounds(); $dr = ' AND e.expense_date BETWEEN ? AND ?'; $pp = [$f, $t]; }
    $res['summary'] = row("SELECT COALESCE(SUM(e.amount),0) total, COALESCE(SUM(CASE WHEN a.type = 'cash' THEN e.amount END),0) cash,
        COALESCE(SUM(CASE WHEN a.type = 'bank' THEN e.amount END),0) account FROM expenses e JOIN accounts a ON a.id = e.account_id WHERE 1 $dr", $pp);
    return $res;
});
route('POST', 'expenses', function () { require_admin(); $id = insert('expenses', expense_fields(body(), true)); expense_ledger($id); return row('SELECT * FROM expenses WHERE id = ?', [$id]); });
route('PUT', 'expenses/{id}', function ($a) { require_admin(); $id = (int) $a['id']; update('expenses', $id, expense_fields(body(), false)); expense_ledger($id); return row('SELECT * FROM expenses WHERE id = ?', [$id]); });
route('DELETE', 'expenses/{id}', function ($a) { require_admin(); ledger_clear('expense', (int) $a['id']); q('DELETE FROM expenses WHERE id = ?', [(int) $a['id']]); });

// ---------- Accounts (ledger) ----------
const SOURCE_LABEL = ['purchase' => 'Purchase', 'repair' => 'Repair', 'sale' => 'Sales', 'sale_payment' => 'Sales', 'finance' => 'Finance',
    'nt' => 'Name Transfer', 'insurance' => 'Insurance', 'expense' => 'Expenses', 'salary' => 'Staff & Salary', 'manual' => 'Manual'];

route('GET', 'ledger', function () {
    require_admin();
    $p = [];
    $w = 'FROM ledger l JOIN accounts a ON a.id = l.account_id WHERE 1' . date_range('l.entry_date', $p);
    $dir = qs('direction');
    if ($dir === 'in' || $dir === 'out') { $w .= ' AND l.direction = ?'; $p[] = $dir; }
    $w .= eq_filter('account_id', 'l.account_id', $p);
    $w .= search_filter(['l.purpose', 'l.ref', 'l.note'], $p);
    $res = paged('SELECT l.*, a.name AS account_name, a.type AS account_type', $w, $p, 'l.entry_date DESC, l.id DESC');
    foreach ($res['rows'] as &$r) $r['from_tab'] = SOURCE_LABEL[$r['source']] ?? $r['source'];
    $bal = account_balances();
    $res['summary'] = [
        'accounts' => $bal,
        'cash' => array_sum(array_map(fn($a) => $a['type'] === 'cash' ? (float) $a['balance'] : 0, $bal)),
        'bank' => array_sum(array_map(fn($a) => $a['type'] === 'bank' ? (float) $a['balance'] : 0, $bal)),
    ];
    return $res;
});

// Manual entry: type = in | out | transfer
route('POST', 'ledger', function () {
    require_admin();
    $b = body();
    $type = one_of($b['type'] ?? null, ['in', 'out', 'transfer'], 'Type', false);
    $date = date_or_null($b['entry_date'] ?? null) ?? today();
    $amt = num($b['amount'] ?? 0);
    if ($amt <= 0) fail('Enter the amount');
    $purpose = str_or_null($b['purpose'] ?? null) ?? fail('Enter the purpose');
    $note = str_or_null($b['note'] ?? null);
    $from = require_account($b['from_account_id'] ?? null, 'From');
    $to = require_account($b['to_account_id'] ?? null, 'To');
    $base = ['entry_date' => $date, 'amount' => $amt, 'source' => 'manual', 'purpose' => $purpose, 'note' => $note];
    if ($type === 'transfer') {
        if (!$from || !$to || $from === $to) fail('Choose two different accounts for a transfer');
        $g = bin2hex(random_bytes(8));
        insert('ledger', $base + ['direction' => 'out', 'account_id' => $from, 'transfer_group' => $g]);
        insert('ledger', $base + ['direction' => 'in', 'account_id' => $to, 'transfer_group' => $g]);
    } elseif ($type === 'in') {
        insert('ledger', $base + ['direction' => 'in', 'account_id' => $to ?? fail('Choose the account')]);
    } else {
        insert('ledger', $base + ['direction' => 'out', 'account_id' => $from ?? fail('Choose the account')]);
    }
    return ['ok' => true];
});

route('DELETE', 'ledger/{id}', function ($a) {
    require_admin();
    $l = row('SELECT * FROM ledger WHERE id = ?', [(int) $a['id']]) ?? fail('Entry not found', 404);
    if ($l['source'] !== 'manual') fail('This entry was created by the ' . (SOURCE_LABEL[$l['source']] ?? $l['source']) . ' tab — edit or delete it there');
    if ($l['transfer_group']) q('DELETE FROM ledger WHERE transfer_group = ?', [$l['transfer_group']]);
    else q('DELETE FROM ledger WHERE id = ?', [$l['id']]);
});
