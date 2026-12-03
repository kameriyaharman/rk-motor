<?php
declare(strict_types=1);

/*
 * Salary (per month):
 *   Daily pay          = monthly salary ÷ working days (26)
 *   Attendance payment = daily pay × full days present (P)
 *   Half day payment   = daily pay × 50% × half days (HD)
 *   Final amount       = attendance pay + half-day pay + incentive + previous due − deduction − advance
 * All rupee amounts are rounded to whole rupees.
 */

function next_staff_code(): string {
    $max = (int) val("SELECT MAX(CAST(SUBSTRING_INDEX(staff_code, '/', -1) AS UNSIGNED)) FROM staff");
    return 'BKM/STF/' . max(101, $max + 1);
}

function staff_fields(array $b, bool $creating): array {
    $map = [
        'name' => fn($x) => str_or_null($x) ?? fail('Name is required'),
        'address' => 'str_or_null', 'phone' => fn($x) => phone10($x, false),
        'joining_date' => 'date_or_null', 'designation' => 'str_or_null',
        'monthly_salary' => 'num',
        'working_days' => fn($x) => max(1, min(31, (int) ($x ?: 26))),
        'notice_period' => 'str_or_null',
        'active' => fn($x) => $x ? 1 : 0,
    ];
    $d = [];
    foreach ($map as $k => $fn) {
        if (array_key_exists($k, $b)) $d[$k] = $fn($b[$k]);
        elseif ($creating && $k === 'name') $d[$k] = $fn(null);
    }
    return $d;
}

route('GET', 'staff', function () {
    require_admin();
    return rows('SELECT s.*, u.id AS user_id, u.username FROM staff s LEFT JOIN users u ON u.staff_id = s.id ORDER BY s.active DESC, s.staff_code');
});

route('POST', 'staff', function () {
    require_admin();
    $b = body();
    $d = staff_fields($b, true);
    $d['staff_code'] = next_staff_code();
    $id = insert('staff', $d);
    if (!empty($b['password'])) {
        if (strlen((string) $b['password']) < 6) fail('Login password must be at least 6 characters');
        insert('users', ['username' => strtolower(str_replace('/', '', $d['staff_code'])), 'name' => $d['name'], 'role' => 'staff',
            'staff_id' => $id, 'password_hash' => password_hash((string) $b['password'], PASSWORD_DEFAULT)]);
    }
    return row('SELECT * FROM staff WHERE id = ?', [$id]);
});

route('PUT', 'staff/{id}', function ($a) {
    require_admin();
    $id = (int) $a['id'];
    $b = body();
    update('staff', $id, staff_fields($b, false));
    if (!empty($b['password'])) {
        if (strlen((string) $b['password']) < 6) fail('Login password must be at least 6 characters');
        $s = row('SELECT * FROM staff WHERE id = ?', [$id]);
        $uid = val('SELECT id FROM users WHERE staff_id = ?', [$id]);
        $hash = password_hash((string) $b['password'], PASSWORD_DEFAULT);
        if ($uid) { update('users', (int) $uid, ['password_hash' => $hash]); q('DELETE FROM sessions WHERE user_id = ?', [$uid]); }
        else insert('users', ['username' => strtolower(str_replace('/', '', $s['staff_code'])), 'name' => $s['name'], 'role' => 'staff', 'staff_id' => $id, 'password_hash' => $hash]);
    }
    if (isset($b['active']) && !$b['active']) q('UPDATE users SET active = 0 WHERE staff_id = ?', [$id]);
    return row('SELECT * FROM staff WHERE id = ?', [$id]);
});

// ---------- Attendance ----------
function attendance_summary(int $staffId, string $from, string $to): array {
    $r = row("SELECT SUM(status='P') P, SUM(status='A') A, SUM(status='WO') WO, SUM(status='HD') HD FROM attendance WHERE staff_id = ? AND att_date BETWEEN ? AND ?", [$staffId, $from, $to]);
    return array_map('intval', $r);
}

route('GET', 'attendance', function () {
    $u = require_login();
    $staffId = $u['role'] === 'admin' ? (int) qs('staff_id', 0) : (int) $u['staff_id'];
    if (!$staffId) fail('Choose a staff member');
    $from = date_or_null(qs('from')) ?? month_bounds()[0];
    $to = date_or_null(qs('to')) ?? month_bounds()[1];
    return [
        'staff' => row('SELECT id, staff_code, name, designation FROM staff WHERE id = ?', [$staffId]) ?? fail('Staff not found', 404),
        'rows' => rows('SELECT * FROM attendance WHERE staff_id = ? AND att_date BETWEEN ? AND ? ORDER BY att_date', [$staffId, $from, $to]),
        'summary' => attendance_summary($staffId, $from, $to),
        'today' => row('SELECT * FROM attendance WHERE staff_id = ? AND att_date = ?', [$staffId, today()]),
    ];
});

// Staff (mobile): only today, only own attendance.
route('POST', 'attendance/mark', function () {
    $u = require_login();
    if (!$u['staff_id']) fail('This login is not linked to a staff member');
    $b = body();
    $action = one_of($b['action'] ?? null, ['in', 'out'], 'Action', false);
    $half = !empty($b['half_day']);
    $now = date('H:i:s');
    $cur = row('SELECT * FROM attendance WHERE staff_id = ? AND att_date = ?', [$u['staff_id'], today()]);
    if ($action === 'in') {
        if ($cur) fail('Joining time is already marked for today');
        insert('attendance', ['staff_id' => $u['staff_id'], 'att_date' => today(), 'status' => $half ? 'HD' : 'P', 'in_time' => $now]);
    } else {
        if (!$cur || !$cur['in_time']) fail('Mark joining time first');
        if ($cur['out_time']) fail('Leaving time is already marked for today');
        update('attendance', (int) $cur['id'], ['out_time' => $now] + ($half ? ['status' => 'HD'] : []));
    }
    return row('SELECT * FROM attendance WHERE staff_id = ? AND att_date = ?', [$u['staff_id'], today()]);
});

// Admin: set / change any day.
route('PUT', 'attendance', function () {
    require_admin();
    $b = body();
    $staffId = (int) ($b['staff_id'] ?? 0);
    if (!val('SELECT id FROM staff WHERE id = ?', [$staffId])) fail('Staff not found');
    $date = date_or_null($b['att_date'] ?? null) ?? fail('Date is required');
    $status = str_or_null($b['status'] ?? null);
    if ($status === null) { q('DELETE FROM attendance WHERE staff_id = ? AND att_date = ?', [$staffId, $date]); return ['ok' => true]; }
    $status = one_of($status, OPTIONS['attendance'], 'Status', false);
    $t = fn($x) => ($x = str_or_null($x)) ? (preg_match('/^\d{1,2}:\d{2}(:\d{2})?$/', $x) ? $x : fail('Time must be HH:MM')) : null;
    q('INSERT INTO attendance (staff_id, att_date, status, in_time, out_time, marked_by_admin) VALUES (?, ?, ?, ?, ?, 1)
       ON DUPLICATE KEY UPDATE status = VALUES(status), in_time = VALUES(in_time), out_time = VALUES(out_time), marked_by_admin = 1',
      [$staffId, $date, $status, $t($b['in_time'] ?? null), $t($b['out_time'] ?? null)]);
    return ['ok' => true];
});

// ---------- Salary ----------
function salary_row(array $s, string $month): array {
    [$f, $t] = month_bounds($month);
    $att = attendance_summary((int) $s['id'], $f, $t);
    $sal = row('SELECT * FROM salaries WHERE staff_id = ? AND month = ?', [$s['id'], $month]) ?? [
        'id' => null, 'incentive' => 0, 'previous_due' => 0, 'deduction' => 0, 'advance' => 0,
        'payment_status' => 'Pending', 'payment_date' => null, 'paid_amount' => 0, 'account_id' => null, 'note' => null];
    $daily = (float) $s['monthly_salary'] / max(1, (int) $s['working_days']);
    $attPay = round($daily * $att['P']);
    $hdPay = round($daily * 0.5 * $att['HD']);
    $final = $attPay + $hdPay + (float) $sal['incentive'] + (float) $sal['previous_due'] - (float) $sal['deduction'] - (float) $sal['advance'];
    return [
        'staff_id' => (int) $s['id'], 'staff_code' => $s['staff_code'], 'name' => $s['name'], 'designation' => $s['designation'],
        'joining_date' => $s['joining_date'], 'monthly_salary' => (float) $s['monthly_salary'], 'working_days' => (int) $s['working_days'],
        'days_present' => $att['P'], 'half_days' => $att['HD'], 'absent' => $att['A'], 'week_off' => $att['WO'],
        'daily_pay' => round($daily, 2), 'attendance_pay' => $attPay, 'half_day_pay' => $hdPay,
        'final_amount' => round($final), 'dues' => $sal['payment_status'] === 'Paid' ? round($final - (float) $sal['paid_amount']) : round($final),
        'month' => $month,
    ] + array_intersect_key($sal, array_flip(['incentive', 'previous_due', 'deduction', 'advance', 'payment_status', 'payment_date', 'paid_amount', 'account_id', 'note']))
      + ['salary_id' => $sal['id']];
}

route('GET', 'salaries', function () {
    require_admin();
    $month = qs('month') ?: date('Y-m');
    if (!preg_match('/^\d{4}-\d{2}$/', $month)) fail('Month must be YYYY-MM');
    $p = [];
    $w = search_filter(['staff_code', 'name', 'designation'], $p);
    $list = rows("SELECT * FROM staff WHERE active = 1 $w ORDER BY staff_code", $p);
    return ['rows' => array_map(fn($s) => salary_row($s, $month), $list), 'month' => $month];
});

route('PUT', 'salaries/{staff_id}/{month}', function ($a) {
    require_admin();
    $s = row('SELECT * FROM staff WHERE id = ?', [(int) $a['staff_id']]) ?? fail('Staff not found', 404);
    $month = $a['month'];
    if (!preg_match('/^\d{4}-\d{2}$/', $month)) fail('Month must be YYYY-MM');
    $b = body();
    $d = [];
    foreach (['incentive', 'previous_due', 'deduction', 'advance', 'paid_amount'] as $k) if (array_key_exists($k, $b)) $d[$k] = num($b[$k]);
    if (array_key_exists('payment_status', $b)) $d['payment_status'] = one_of($b['payment_status'], OPTIONS['salary_status'], 'Payment status', false);
    if (array_key_exists('payment_date', $b)) $d['payment_date'] = date_or_null($b['payment_date']);
    if (array_key_exists('account_id', $b)) $d['account_id'] = require_account($b['account_id']);
    if (array_key_exists('note', $b)) $d['note'] = str_or_null($b['note']);
    $sid = val('SELECT id FROM salaries WHERE staff_id = ? AND month = ?', [$s['id'], $month]);
    if ($sid) update('salaries', (int) $sid, $d); else $sid = insert('salaries', $d + ['staff_id' => $s['id'], 'month' => $month]);
    $r = salary_row($s, $month);
    if ($r['payment_status'] === 'Paid') {
        if (!$r['account_id']) fail('Choose cash / bank the salary was paid from');
        $paid = (float) $r['paid_amount'] > 0 ? (float) $r['paid_amount'] : (float) $r['final_amount'];
        $date = $r['payment_date'] ?: today();
        update('salaries', (int) $sid, ['paid_amount' => $paid, 'payment_date' => $date]);
        ledger_sync('salary', (int) $sid, $s['staff_code'], [[$date, 'out', $paid, $r['account_id'], 'Salary ' . $month . ' · ' . $s['name']]]);
    } else {
        update('salaries', (int) $sid, ['paid_amount' => 0]);
        ledger_clear('salary', (int) $sid);
    }
    return salary_row($s, $month);
});
