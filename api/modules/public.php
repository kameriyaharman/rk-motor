<?php
declare(strict_types=1);

// Endpoints used by the public website. No login. Never expose costing / minimum selling price.

const PUBLIC_STATUSES = "('Ready to sell','Booked')";

function slugify(string $s): string { return trim(preg_replace('/[^a-z0-9]+/', '-', strtolower($s)), '-'); }

function public_vehicle(array $v): array {
    $photos = $v['photos'] ? (json_decode($v['photos'], true) ?: []) : [];
    $reg = (string) $v['reg_number'];
    return [
        'id' => (int) $v['id'],
        'slug' => slugify($v['make_model']) . '-' . $v['id'],
        'stock_code' => $v['stock_code'],
        'vehicle_type' => $v['vehicle_type'],
        'brand' => $v['brand'],
        'make_model' => $v['make_model'],
        'colour' => $v['colour'],
        'reg_masked' => $reg ? substr($reg, 0, 4) . ' •• ••' . substr($reg, -2) : null,
        'reg_year' => $v['reg_year'] ? (int) $v['reg_year'] : null,
        'owner_sl' => $v['owner_sl'] ? (int) $v['owner_sl'] : null,
        'km_run' => $v['km_run'] !== null ? (int) $v['km_run'] : null,
        'fuel' => $v['fuel'],
        'price' => (float) $v['tag_price'],
        'finance_down' => $v['finance_down'] !== null ? (float) $v['finance_down'] : null,
        'finance_available' => $v['finance_down'] !== null,
        'status' => $v['status'],
        'insurance_till' => $v['insurance_validity'],
        'documents' => ['rc' => $v['doc_rc'] === 'Yes', 'insurance' => (bool) $v['insurance_validity'], 'noc' => in_array($v['noc'], ['Yes', 'Just foreclosed'], true)],
        'photos' => array_map('upload_url', $photos),
        'description' => $v['description'],
    ];
}

route('GET', 'public/site', function () {
    $s = [];
    foreach (rows("SELECT k, v FROM settings WHERE k IN ('business_name','tagline','phone','whatsapp','email','address','timings','map_embed','stat_delivered','stat_rc_days','offer_title','offer_text','emi_rate','emi_processing','emi_insurance','whatsapp_link','facebook','youtube','map_link')") as $r) $s[$r['k']] = $r['v'];
    $partners = ['finance' => [], 'insurance' => [], 'brand' => []];
    foreach (rows('SELECT kind, name, logo FROM partners ORDER BY sort_order, id') as $p) $partners[$p['kind']][] = ['name' => $p['name'], 'logo' => upload_url($p['logo'])];
    return [
        'settings' => $s,
        'content' => site_content(),
        'partners' => $partners,
        'stats' => ['in_stock' => (int) val("SELECT COUNT(*) FROM vehicles WHERE show_on_website = 1 AND tag_price IS NOT NULL AND status IN " . PUBLIC_STATUSES)],
    ];
});

route('GET', 'public/vehicles', function () {
    $p = [];
    $w = "FROM vehicles WHERE show_on_website = 1 AND tag_price IS NOT NULL AND status IN " . PUBLIC_STATUSES;
    if (($t = qs('type')) && in_array($t, OPTIONS['vehicle_type'], true)) { $w .= ' AND vehicle_type = ?'; $p[] = $t; }
    if ($brands = str_or_null(qs('brand'))) {
        $list = array_slice(array_filter(array_map('trim', explode(',', $brands))), 0, 20);
        if ($list) { $w .= ' AND brand IN (' . implode(',', array_fill(0, count($list), '?')) . ')'; array_push($p, ...$list); }
    }
    if ($v = qs('min_price')) { $w .= ' AND tag_price >= ?'; $p[] = num($v); }
    if ($v = qs('max_price')) { $w .= ' AND tag_price <= ?'; $p[] = num($v); }
    if ($v = qs('year_from')) { $w .= ' AND reg_year >= ?'; $p[] = (int) $v; }
    if ($v = qs('year_to')) { $w .= ' AND reg_year <= ?'; $p[] = (int) $v; }
    if ($v = qs('km_max')) { $w .= ' AND km_run <= ?'; $p[] = (int) $v; }
    if ($v = qs('km_min')) { $w .= ' AND km_run >= ?'; $p[] = (int) $v; }
    if ($v = qs('owner')) { $w .= ' AND owner_sl = ?'; $p[] = (int) $v; }
    if (qs('payment') === 'finance') $w .= ' AND finance_down IS NOT NULL';
    if (qs('payment') === 'cash') $w .= ' AND finance_down IS NULL';
    if ($s = str_or_null(qs('search'))) { $w .= ' AND (make_model LIKE ? OR brand LIKE ? OR colour LIKE ?)'; array_push($p, "%$s%", "%$s%", "%$s%"); }
    $order = ['price_asc' => 'tag_price ASC', 'price_desc' => 'tag_price DESC', 'km' => 'km_run ASC', 'year' => 'reg_year DESC'][qs('sort', '')] ?? 'purchase_date DESC, id DESC';
    $per = min(48, max(1, (int) qs('per_page', 12)));
    $page = max(1, (int) qs('page', 1));
    $total = (int) val("SELECT COUNT(*) $w", $p);
    $list = rows("SELECT * $w ORDER BY status = 'Booked', $order LIMIT $per OFFSET " . (($page - 1) * $per), $p);
    $base = "FROM vehicles WHERE show_on_website = 1 AND tag_price IS NOT NULL AND status IN " . PUBLIC_STATUSES;
    return [
        'rows' => array_map('public_vehicle', $list), 'total' => $total, 'page' => $page, 'per_page' => $per,
        'facets' => [
            'types' => rows("SELECT vehicle_type name, COUNT(*) n $base GROUP BY vehicle_type"),
            'brands' => public_brands(rows("SELECT brand name, COUNT(*) n $base AND brand IS NOT NULL GROUP BY brand ORDER BY n DESC")),
            'price' => row("SELECT MIN(tag_price) min, MAX(tag_price) max $base"),
        ],
    ];
});

route('GET', 'public/vehicles/{slug}', function ($a) {
    if (!preg_match('/(\d+)$/', $a['slug'], $m)) fail('Not found', 404);
    $v = row("SELECT * FROM vehicles WHERE id = ? AND show_on_website = 1 AND tag_price IS NOT NULL AND status IN " . PUBLIC_STATUSES, [(int) $m[1]]);
    if (!$v) fail('This vehicle is no longer available', 404);
    $similar = rows("SELECT * FROM vehicles WHERE id <> ? AND vehicle_type = ? AND show_on_website = 1 AND tag_price IS NOT NULL AND status IN " . PUBLIC_STATUSES . "
        ORDER BY ABS(tag_price - ?) LIMIT 4", [$v['id'], $v['vehicle_type'], $v['tag_price']]);
    return ['vehicle' => public_vehicle($v), 'similar' => array_map('public_vehicle', $similar)];
});

// Every website form lands in the Leads tab (source: Website).
route('POST', 'public/enquiry', function () {
    $b = body();
    if (!empty($b['website'])) return ['ok' => true]; // honeypot: bots fill hidden fields
    $kind = one_of($b['kind'] ?? 'contact', ['buy', 'test_ride', 'sell', 'exchange', 'finance', 'service', 'contact'], 'Enquiry type', false);
    $phone = phone10($b['phone'] ?? null);
    $name = mb_substr(str_or_null($b['name'] ?? null) ?? fail('Please enter your name'), 0, 120);
    if (val('SELECT id FROM leads WHERE phone = ? AND created_at > (NOW() - INTERVAL 2 MINUTE)', [$phone])) fail('We already received your enquiry — we will call you shortly.', 429);

    $purpose = ['buy' => 'Interested in our product', 'test_ride' => 'Test ride', 'sell' => 'Sell / Exchange', 'exchange' => 'Sell / Exchange',
        'finance' => 'Finance enquiry', 'service' => 'Service enquiry', 'contact' => 'Random inquiry'][$kind];
    $mode = str_or_null($b['purchase_mode'] ?? null);
    if ($kind === 'finance') $mode = 'Finance';
    if ($mode && !in_array($mode, OPTIONS['purchase_mode'], true)) $mode = 'Not sure';

    $vehicleId = int_or_null($b['vehicle_id'] ?? null);
    $model = str_or_null($b['preferred_model'] ?? null);
    if ($vehicleId && ($v = row('SELECT stock_code, make_model FROM vehicles WHERE id = ?', [$vehicleId]))) $model = $model ?? "{$v['make_model']} ({$v['stock_code']})";
    elseif ($vehicleId) $vehicleId = null;

    $extraKeys = ['message', 'test_ride_date', 'reg_no', 'model', 'year', 'km', 'owner', 'loan_running', 'expected_price', 'sell_or_exchange', 'occupation', 'monthly_income', 'down_payment', 'service'];
    $extra = ['form' => $kind];
    foreach ($extraKeys as $k) if (($x = str_or_null($b[$k] ?? null)) !== null) $extra[$k] = mb_substr($x, 0, 500);
    if ($photos = save_uploads('photos', 'enquiries', 6)) $extra['photos'] = $photos;
    if ($kind === 'sell' || $kind === 'exchange') $model = $model ?? ($extra['model'] ?? null);

    $date = today();
    insert('leads', [
        'lead_code' => next_code('leads', 'lead_code', 'LED', $date), 'lead_date' => $date,
        'name' => $name, 'address' => mb_substr((string) str_or_null($b['address'] ?? null), 0, 200) ?: null, 'phone' => $phone,
        'purpose' => $purpose, 'source' => 'Website', 'preferred_model' => $model ? mb_substr($model, 0, 120) : null,
        'budget' => num_or_null($b['budget'] ?? ($extra['expected_price'] ?? null)), 'purchase_mode' => $mode,
        'status' => 'New', 'vehicle_id' => $vehicleId, 'extra' => json_encode($extra, JSON_UNESCAPED_UNICODE),
        'note' => isset($extra['message']) ? mb_substr($extra['message'], 0, 500) : null,
    ]);
    return ['ok' => true, 'message' => 'Thank you! Our team will call you shortly.'];
});

// RC transfer tracking — needs BOTH registration number and the buyer's phone, so nobody can look up someone else's vehicle.
route('GET', 'public/rc-track', function () {
    $reg = strtoupper(preg_replace('/[^A-Za-z0-9]/', '', (string) qs('reg', '')));
    $phone = preg_replace('/\D/', '', (string) qs('phone', ''));
    if (strlen($reg) < 6 || strlen($phone) !== 10) fail('Enter the registration number and the 10-digit phone number used at purchase');
    $r = row("SELECT x.to_status, x.entry_date FROM name_transfers x LEFT JOIN sales s ON s.id = x.sale_id LEFT JOIN vehicles v ON v.id = s.vehicle_id
        WHERE COALESCE(v.reg_number, x.o_reg_no) = ? AND COALESCE(s.phone, x.o_phone) = ? ORDER BY x.id DESC LIMIT 1", [$reg, $phone]);
    if (!$r) fail('No name transfer found for these details. Please call us.', 404);
    $step = ['Pending' => 1, 'Submitted' => 2, 'Challan' => 3, 'Completed' => 4][$r['to_status']] ?? 1;
    return ['status' => $r['to_status'], 'step' => $step, 'since' => $r['entry_date'],
        'steps' => ['Documents received', 'Submitted to RTO', 'Under process', 'Completed']];
});

route('GET', 'public/gallery', function () {
    return array_map(fn($g) => ['id' => (int) $g['id'], 'category' => $g['category'], 'url' => upload_url($g['path']), 'video_url' => $g['video_url'], 'caption' => $g['caption']],
        rows('SELECT * FROM gallery ORDER BY sort_order, id DESC LIMIT 200'));
});

/** Brand filter on the website: brands in stock first (with counts), then the popular two-wheeler makes so the list is never empty. */
function public_brands(array $inStock): array {
    $have = array_column($inStock, 'name');
    foreach (['Hero', 'Honda', 'Bajaj', 'TVS', 'Yamaha', 'Suzuki', 'Royal Enfield', 'KTM', 'Jawa', 'Ather', 'Ola Electric', 'Vespa'] as $b) {
        if (!in_array($b, $have, true)) $inStock[] = ['name' => $b, 'n' => 0];
    }
    return array_map(fn($r) => ['name' => $r['name'], 'n' => (int) $r['n']], $inStock);
}
