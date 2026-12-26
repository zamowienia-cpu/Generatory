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
    require_once __DIR__.'/metrics.php';
    $db = metricsDatabase();
    if ($method === 'POST') {
        $kind = $_POST['kind'] ?? 'view';
        $item = $_POST['item'] ?? 'unknown';
        $source = $_POST['source'] ?? 'unknown';
        $valid = ['view','sponsor','svg','stl','png','jpg','jpeg','webp','csv','zip','pdf','dxf','file'];
        if (!in_array($kind,$valid,true) || !is_string($item) || strlen($item)>160 ||
            ($item !== 'unknown' && !allowedPage($item))) {
            http_response_code(400);
            exit('{}');
        }
        if (!in_array($source,['direct','internal','google','search','social','other'],true)) $source='unknown';
        $newVisit = $kind==='view' && ($_COOKIE['fabryka_generatory_visit'] ?? '') !== '1';
        recordEvent($db,$kind,$item,$source,$newVisit);
        if (!$newVisit && $kind!=='view') {
            http_response_code(204);
            exit;
        }
        if ($newVisit) {
            setcookie('fabryka_generatory_visit', '1', [
                'expires' => time() + 1800, 'path' => '/generatory/',
                'secure' => true, 'httponly' => true, 'samesite' => 'Lax'
            ]);
        }
    }
    echo json_encode(['visits' => (int)$db->query('SELECT total FROM visits WHERE id = 1')->fetchColumn()]);
} catch (Throwable $error) {
    http_response_code(503);
    echo '{}';
}
