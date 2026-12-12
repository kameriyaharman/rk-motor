<?php
declare(strict_types=1);

// Dropdown lists used everywhere in the ERP.
route('GET', 'meta', function () {
    require_login();
    return [
        'accounts' => rows('SELECT id, name, type FROM accounts WHERE active = 1 ORDER BY sort_order, id'),
        'finance_partners' => rows('SELECT id, name FROM finance_partners WHERE active = 1 ORDER BY id'),
        'options' => OPTIONS,
        'business' => ['business_name' => setting('business_name', 'BK Motors'), 'address' => setting('address', ''), 'phone' => setting('phone', '')],
        'emi' => ['rate' => (float) setting('emi_rate', 14), 'processing' => (float) setting('emi_processing', 6), 'insurance' => (float) setting('emi_insurance', 1200)],
    ];
});

const OPTIONS = [
    'vehicle_type' => ['Bike', 'Scooty', 'Car'],
    'stock_status' => ['Available', 'Ready to sell', 'In repair', 'Unserviceable', 'Booked', 'Sold'],
    'purchase_status' => ['Ready to sell', 'In repair', 'Unserviceable'],
    'source_from' => ['Broker', 'Owner', 'Exchange', 'User', 'Other'],
    'yes_no' => ['Yes', 'No'],
    'noc' => ['Yes', 'No', 'Terminated', 'Just foreclosed', 'Collect from source', 'Need to withdraw'],
    'fuel' => ['Petrol', 'Electric'],
    'lead_purpose' => ['Random inquiry', 'Interested in our product', 'Looking for other product', 'Re-purchase', 'Sell / Exchange', 'Finance enquiry', 'Test ride', 'Service enquiry', 'Other'],
    'lead_source' => ['Walk-in', 'Website', 'Social ad', 'Reference', 'Others'],
    'purchase_mode' => ['Cash', 'Finance', 'Not sure'],
    'lead_status' => ['New', 'In process', 'Need follow-up', 'Visit showroom', 'Negotiation', 'Booked', 'Sold', 'Lost', 'Not interested', 'Purchased from other dealership'],
    'repair_status' => ['Paid', 'Due', 'Hold'],
    'disbursement_status' => ['Pending', 'Completed'],
    'nt_job' => ['TO/CASH', 'TO/HPT/CASH', 'TO/HPT/HPA', 'TO/HPA'],
    // Make (brand) dropdown in Purchase — two-wheelers for Bike/Scooty, car makers for Car. Model is typed.
    'make_2w' => ['Hero', 'Honda', 'Bajaj', 'TVS', 'Yamaha', 'Suzuki', 'Royal Enfield', 'KTM', 'Jawa', 'Yezdi', 'BSA', 'Kawasaki', 'Harley-Davidson',
        'Triumph', 'Benelli', 'Husqvarna', 'Aprilia', 'Vespa', 'Piaggio', 'Mahindra', 'BMW Motorrad', 'Ducati', 'CFMoto', 'Keeway', 'Moto Morini', 'Hyosung',
        'Ather', 'Ola Electric', 'Okinawa', 'Ampere', 'Hero Electric', 'Revolt', 'Simple Energy', 'Ultraviolette', 'Bounce', 'Pure EV', 'Kinetic Green',
        'Kinetic', 'LML', 'Yo Electric', 'Tork', 'Matter', 'Oben', 'River', 'Quantum', 'Joy e-bike', 'Other'],
    'make_car' => ['Maruti Suzuki', 'Hyundai', 'Tata', 'Mahindra', 'Honda', 'Toyota', 'Kia', 'Renault', 'Nissan', 'Ford', 'Volkswagen', 'Skoda', 'MG',
        'Chevrolet', 'Fiat', 'Datsun', 'Jeep', 'Citroen', 'BYD', 'Mercedes-Benz', 'BMW', 'Audi', 'Volvo', 'Other'],
    'nt_status' => ['Payment due', 'Processing', 'Submitted', 'Challan', 'Completed', 'Pending'],
    'nt_payment_status' => ['TO payment due', 'Pending', 'Completed'],
    'insurance_type' => ['Comprehensive', 'Third party', 'Zero dep'],
    'insurance_status' => ['Pending', 'Completed'],
    'insurance_payment_status' => ['Paid', 'Due'],
    // "Staff salary" is paid from the Staff & Salary tab (posts to accounts + profit automatically).
    // "Dividend" is an owner withdrawal: it reduces cash/bank but is NOT counted as a business expense in profit.
    'expense_type' => ['Rent', 'Electric bill', 'Dividend', 'Pantry', 'Showroom maintenance', 'Vehicle maintenance', 'Official & stationery', 'Gift', 'Fuel', 'NOC', 'Challan', 'Other'],
    'attendance' => ['P', 'A', 'WO', 'HD'],
    'salary_status' => ['Pending', 'Paid', 'Hold'],
    'gallery_category' => ['Handovers', 'Showroom', 'Videos'],
];

route('GET', 'settings', function () {
    require_admin();
    $s = [];
    foreach (rows('SELECT k, v FROM settings') as $r) $s[$r['k']] = $r['v'];
    return [
        'settings' => $s,
        'accounts' => rows('SELECT * FROM accounts ORDER BY sort_order, id'),
        'finance_partners' => rows('SELECT * FROM finance_partners ORDER BY id'),
        'partners' => array_map(fn($p) => $p + ['logo_url' => upload_url($p['logo'])], rows('SELECT * FROM partners ORDER BY kind, sort_order, id')),
    ];
});

route('PUT', 'settings', function () {
    require_admin();
    $allowed = ['business_name', 'tagline', 'phone', 'whatsapp', 'email', 'address', 'timings', 'map_embed', 'stat_delivered', 'stat_rc_days', 'offer_title', 'offer_text', 'emi_rate', 'emi_processing', 'emi_insurance', 'invoice_next', 'whatsapp_link', 'facebook', 'youtube', 'map_link'];
    foreach (body() as $k => $v) {
        if (!in_array($k, $allowed, true)) continue;
        if ($k === 'invoice_next') {
            $v = strtoupper(trim((string) $v));
            if (!preg_match('#^SI/\d{2}/\d{1,5}$#', $v)) fail('Next invoice number must look like SI/26/001');
        }
        q('INSERT INTO settings (k, v) VALUES (?, ?) ON DUPLICATE KEY UPDATE v = VALUES(v)', [$k, (string) $v]);
    }
    return ['ok' => true];
});

// Accounts (cash + banks)
route('POST', 'accounts', function () {
    require_admin();
    $b = body();
    return ['id' => insert('accounts', [
        'name' => req($b, 'name', 'Account name'),
        'type' => one_of($b['type'] ?? 'bank', ['cash', 'bank'], 'Type', false),
        'opening_balance' => num($b['opening_balance'] ?? 0),
        'sort_order' => (int) ($b['sort_order'] ?? 10),
    ])];
});
route('PUT', 'accounts/{id}', function ($a) {
    require_admin();
    $b = body();
    $d = [];
    if (isset($b['name'])) $d['name'] = req($b, 'name');
    if (isset($b['opening_balance'])) $d['opening_balance'] = num($b['opening_balance']);
    if (isset($b['active'])) $d['active'] = $b['active'] ? 1 : 0;
    if (isset($b['sort_order'])) $d['sort_order'] = (int) $b['sort_order'];
    update('accounts', (int) $a['id'], $d);
    return ['ok' => true];
});

// Finance partners (selling modes)
route('POST', 'finance-partners', function () {
    require_admin();
    return ['id' => insert('finance_partners', ['name' => req(body(), 'name', 'Name')])];
});
route('PUT', 'finance-partners/{id}', function ($a) {
    require_admin();
    $b = body();
    $d = [];
    if (isset($b['name'])) $d['name'] = req($b, 'name');
    if (isset($b['active'])) $d['active'] = $b['active'] ? 1 : 0;
    update('finance_partners', (int) $a['id'], $d);
    return ['ok' => true];
});

// Website logos: finance / insurance partners and brands (multipart with "logo")
route('GET', 'partners', function () {
    require_web();
    return array_map(fn($p) => $p + ['logo_url' => upload_url($p['logo'])], rows('SELECT * FROM partners ORDER BY kind, sort_order, id'));
});
route('POST', 'partners', function () {
    require_web();
    $b = body();
    $logo = save_uploads('logo', 'partners', 1)[0] ?? null;
    return ['id' => insert('partners', [
        'kind' => one_of($b['kind'] ?? null, ['finance', 'insurance', 'brand'], 'Kind', false),
        'name' => req($b, 'name', 'Name'), 'logo' => $logo, 'sort_order' => (int) ($b['sort_order'] ?? 0),
    ])];
});
route('POST', 'partners/{id}', function ($a) { // multipart update (PHP can't read files on PUT)
    require_web();
    $b = body();
    $d = [];
    if (isset($b['name'])) $d['name'] = req($b, 'name');
    if (isset($b['sort_order'])) $d['sort_order'] = (int) $b['sort_order'];
    if ($logo = save_uploads('logo', 'partners', 1)[0] ?? null) $d['logo'] = $logo;
    update('partners', (int) $a['id'], $d);
    return ['ok' => true];
});
route('DELETE', 'partners/{id}', function ($a) { require_web(); q('DELETE FROM partners WHERE id = ?', [(int) $a['id']]); });

// Gallery
route('GET', 'gallery', function () {
    require_web();
    return array_map(fn($g) => $g + ['url' => upload_url($g['path'])], rows('SELECT * FROM gallery ORDER BY sort_order, id DESC'));
});
route('POST', 'gallery', function () {
    require_web();
    $b = body();
    $cat = one_of($b['category'] ?? 'Handovers', OPTIONS['gallery_category'], 'Category', false);
    $ids = [];
    if ($cat === 'Videos') {
        $ids[] = insert('gallery', ['category' => $cat, 'video_url' => req($b, 'video_url', 'Video link'), 'caption' => str_or_null($b['caption'] ?? null)]);
    } else {
        $paths = save_uploads('photos', 'gallery', 20);
        if (!$paths) fail('Choose at least one photo');
        foreach ($paths as $p) $ids[] = insert('gallery', ['category' => $cat, 'path' => $p, 'caption' => str_or_null($b['caption'] ?? null)]);
    }
    return ['ids' => $ids];
});
route('DELETE', 'gallery/{id}', function ($a) {
    require_web();
    $p = val('SELECT path FROM gallery WHERE id = ?', [(int) $a['id']]);
    q('DELETE FROM gallery WHERE id = ?', [(int) $a['id']]);
    if ($p && is_file(__DIR__ . '/../' . $p)) @unlink(__DIR__ . '/../' . $p);
});

// Fresh start: removes every entry (purchase, stock, sales, repairs, services, expenses, ledger, leads, attendance, salary).
// Settings, cash/bank accounts, finance partners, staff, users and website content are kept.
route('POST', 'reset-data', function () {
    $me = require_admin();
    $b = body();
    if (($b['confirm'] ?? '') !== 'DELETE') fail('Type DELETE to confirm');
    $hash = val('SELECT password_hash FROM users WHERE id = ?', [$me['id']]);
    if (!password_verify((string) ($b['password'] ?? ''), (string) $hash)) fail('Admin password is wrong');
    reset_entry_data();
    return ['ok' => true];
});

// A staff member's own note on a stock / sale / name-transfer row (see apply_my_notes).
route('PUT', 'my-notes/{entity}/{id}', function ($a) {
    $u = require_staff();
    $entity = in_array($a['entity'], ['vehicle', 'sale', 'name_transfer'], true) ? $a['entity'] : fail('Unknown note type');
    $note = str_or_null(body()['note'] ?? null);
    if ($note === null) q('DELETE FROM user_notes WHERE user_id = ? AND entity = ? AND entity_id = ?', [$u['id'], $entity, (int) $a['id']]);
    else q('INSERT INTO user_notes (user_id, entity, entity_id, note) VALUES (?, ?, ?, ?) ON DUPLICATE KEY UPDATE note = VALUES(note)', [$u['id'], $entity, (int) $a['id'], $note]);
    return ['ok' => true, 'note' => $note];
});

