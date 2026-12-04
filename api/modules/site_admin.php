<?php
declare(strict_types=1);

// Website admin panel (separate from the ERP). Admins and "website" users can use it.

function require_web(): array {
    $u = require_login();
    if (!in_array($u['role'], ['admin', 'website'], true)) fail('Website admin only', 403);
    return $u;
}

const SITE_SETTING_KEYS = ['phone', 'whatsapp', 'whatsapp_link', 'email', 'address', 'timings', 'map_embed', 'map_link', 'facebook', 'youtube',
    'stat_delivered', 'stat_rc_days', 'offer_title', 'offer_text', 'emi_rate', 'emi_processing', 'emi_insurance'];

/** Saved content merged over defaults (so new sections added later still show). */
function site_content(): array {
    $default = json_decode((string) file_get_contents(__DIR__ . '/../content/default.json'), true) ?: [];
    $saved = json_decode((string) setting('site_content', '{}'), true) ?: [];
    return array_replace($default, $saved); // top-level sections replace defaults one by one
}

route('GET', 'site-admin', function () {
    require_web();
    $s = [];
    foreach (rows('SELECT k, v FROM settings WHERE k IN (' . implode(',', array_fill(0, count(SITE_SETTING_KEYS), '?')) . ')', SITE_SETTING_KEYS) as $r) $s[$r['k']] = $r['v'];
    return ['settings' => $s, 'content' => site_content(), 'default' => json_decode((string) file_get_contents(__DIR__ . '/../content/default.json'), true)];
});

route('PUT', 'site-admin', function () {
    require_web();
    $b = body();
    foreach ((array) ($b['settings'] ?? []) as $k => $v) {
        if (!in_array($k, SITE_SETTING_KEYS, true)) continue;
        q('INSERT INTO settings (k, v) VALUES (?, ?) ON DUPLICATE KEY UPDATE v = VALUES(v)', [$k, mb_substr((string) $v, 0, 2000)]);
    }
    if (isset($b['content']) && is_array($b['content'])) {
        $default = json_decode((string) file_get_contents(__DIR__ . '/../content/default.json'), true) ?: [];
        $clean = array_intersect_key($b['content'], $default); // only known sections
        $json = json_encode($clean, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
        if (strlen($json) > 400000) fail('Content is too large');
        q("INSERT INTO settings (k, v) VALUES ('site_content', ?) ON DUPLICATE KEY UPDATE v = VALUES(v)", [$json]);
    }
    return ['ok' => true, 'content' => site_content()];
});

// Upload one image for the website (multipart field "image") → returns its URL.
route('POST', 'site-admin/image', function () {
    require_web();
    $p = save_uploads('image', 'site', 1)[0] ?? fail('Choose an image');
    return ['url' => upload_url($p)];
});

// Vehicles shown on the website
route('GET', 'site-admin/vehicles', function () {
    require_web();
    $list = rows("SELECT id, stock_code, make_model, vehicle_type, reg_year, km_run, tag_price, status, show_on_website, photos, description
        FROM vehicles WHERE status <> 'Sold' ORDER BY purchase_date DESC, id DESC");
    return array_map(function ($v) {
        $v['photos'] = $v['photos'] ? (json_decode($v['photos'], true) ?: []) : [];
        $v['photo_urls'] = array_map('upload_url', $v['photos']);
        $v['live'] = in_array($v['status'], ['Ready to sell', 'Booked'], true) && $v['tag_price'] !== null && (int) $v['show_on_website'] === 1;
        return $v;
    }, $list);
});

route('PUT', 'site-admin/vehicles/{id}', function ($a) {
    require_web();
    $b = body();
    $d = [];
    if (array_key_exists('show_on_website', $b)) $d['show_on_website'] = $b['show_on_website'] ? 1 : 0;
    if (array_key_exists('description', $b)) $d['description'] = str_or_null($b['description']);
    update('vehicles', (int) $a['id'], $d);
    return ['ok' => true];
});
