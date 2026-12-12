<?php
// Copy this file to config.php on the server and fill in the cPanel MySQL details.
return [
    'db_host' => 'localhost',
    'db_name' => 'cpaneluser_bkmotors',
    'db_user' => 'cpaneluser_bkm',
    'db_pass' => 'change-me',

    // Origins allowed to call the API from a browser (website, ERP, APK webview).
    'cors_origins' => [
        'https://bkmotors.in',
        'https://www.bkmotors.in',
        'https://erp.bkmotors.in',
        'capacitor://localhost',   // iOS app
        'https://localhost',       // Android APK (Capacitor)
        'http://localhost',
        'http://localhost:5173',
        'http://localhost:3000',
    ],

    // Public URL of this api folder (used to build photo URLs).
    'base_url' => 'https://bkmotors.in/api',

    'session_days' => 30,
    'timezone' => 'Asia/Kolkata',
];
