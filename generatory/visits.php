<?php
declare(strict_types=1);

header('Content-Type: application/json; charset=utf-8');
header('Cache-Control: private, no-store');
ini_set('display_errors', '0');
$method = $_SERVER['REQUEST_METHOD'];
if ($method !== 'GET' && $method !== 'POST') {
    header('Allow: GET, POST');
    http_response_code(405);
    exit('{}');
}
if ($method === 'POST' && ($_SERVER['HTTP_X_GENERATORY_VISIT'] ?? '') !== '1') {
    http_response_code(403);
    exit('{}');
}

try {
    $root = realpath($_SERVER['DOCUMENT_ROOT']);
    if (!$root || dirname($root) === $root) {
        throw new RuntimeException();
    }
    $dir = dirname($root) . '/fabryka-generatory-data';
    if (!is_dir($dir) && !@mkdir($dir, 0700) && !is_dir($dir)) {
        throw new RuntimeException();
    }
    if (realpath($dir) !== $dir) {
        throw new RuntimeException();
    }
    $db = new PDO('sqlite:' . $dir . '/visits.sqlite');
    $db->setAttribute(PDO::ATTR_ERRMODE, PDO::ERRMODE_EXCEPTION);
    $db->exec('PRAGMA busy_timeout = 5000');
    $db->exec('CREATE TABLE IF NOT EXISTS visits (id INTEGER PRIMARY KEY, total INTEGER NOT NULL)');
    if ($method === 'POST' && ($_COOKIE['fabryka_generatory_visit'] ?? '') !== '1') {
        $db->exec('INSERT INTO visits (id, total) VALUES (1, 1)
                   ON CONFLICT(id) DO UPDATE SET total = visits.total + 1');
        setcookie('fabryka_generatory_visit', '1', [
            'expires' => time() + 1800, 'path' => '/generatory/',
            'secure' => true, 'httponly' => true, 'samesite' => 'Lax'
        ]);
    }
    echo json_encode(['visits' => (int)$db->query('SELECT total FROM visits WHERE id = 1')->fetchColumn()]);
} catch (Throwable $error) {
    http_response_code(503);
    echo '{}';
}
