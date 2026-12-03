<?php
declare(strict_types=1);

function lead_fields(array $b, bool $creating): array {
    $o = OPTIONS;
    $map = [
        'lead_date' => fn($x) => date_or_null($x) ?? today(),
        'name' => fn($x) => str_or_null($x) ?? fail('Name is required'),
        'address' => 'str_or_null',
        'phone' => fn($x) => phone10($x),
        'purpose' => fn($x) => one_of($x, $o['lead_purpose'], 'Purpose of visit'),
        'source' => fn($x) => one_of($x ?: 'Walk-in', $o['lead_source'], 'Source', false),
        'preferred_model' => 'str_or_null',
        'budget' => 'num_or_null',
        'purchase_mode' => fn($x) => one_of($x, $o['purchase_mode'], 'Purchase mode'),
        'status' => fn($x) => one_of($x ?: 'New', $o['lead_status'], 'Status', false),
        'vehicle_id' => 'int_or_null',
        'note' => 'str_or_null',
    ];
    $d = [];
    foreach ($map as $k => $fn) {
        if (array_key_exists($k, $b)) $d[$k] = $fn($b[$k]);
        elseif ($creating && in_array($k, ['lead_date', 'name', 'phone', 'source', 'status'], true)) $d[$k] = $fn(null);
    }
    return $d;
}

function lead_out(array $l): array {
    $l['extra'] = $l['extra'] ? (json_decode($l['extra'], true) ?: []) : [];
    if (!empty($l['extra']['photos'])) $l['extra']['photo_urls'] = array_map('upload_url', $l['extra']['photos']);
    return $l;
}

route('GET', 'leads', function () {
    require_admin();
    $p = [];
    $w = 'FROM leads l LEFT JOIN vehicles v ON v.id = l.vehicle_id WHERE 1';
    $w .= date_range('l.lead_date', $p);
    $w .= eq_filter('source', 'l.source', $p);
    $w .= eq_filter('status', 'l.status', $p);
    $w .= search_filter(['l.name', 'l.phone', 'l.lead_code', 'l.preferred_model', 'l.address'], $p);
    $res = paged('SELECT l.*, v.stock_code', $w, $p, 'l.lead_date DESC, l.id DESC');
    $res['rows'] = array_map('lead_out', $res['rows']);
    [$f, $t] = month_bounds();
    $res['summary'] = row("SELECT COUNT(*) month_total, SUM(status = 'New') month_new FROM leads WHERE lead_date BETWEEN ? AND ?", [$f, $t]);
    $res['summary']['in_process'] = (int) val("SELECT COUNT(*) FROM leads WHERE status IN ('In process','Need follow-up','Visit showroom','Negotiation')");
    return $res;
});

route('POST', 'leads', function () {
    require_admin();
    $d = lead_fields(body(), true);
    $d['lead_code'] = next_code('leads', 'lead_code', 'LED', $d['lead_date']);
    $id = insert('leads', $d);
    return lead_out(row('SELECT * FROM leads WHERE id = ?', [$id]));
});

route('PUT', 'leads/{id}', function ($a) {
    require_admin();
    update('leads', (int) $a['id'], lead_fields(body(), false));
    return lead_out(row('SELECT * FROM leads WHERE id = ?', [(int) $a['id']]) ?? fail('Lead not found', 404));
});

route('DELETE', 'leads/{id}', function ($a) { require_admin(); q('DELETE FROM leads WHERE id = ?', [(int) $a['id']]); });
