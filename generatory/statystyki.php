<?php
declare(strict_types=1);
ini_set('display_errors','0');
header('Cache-Control: no-store, private');
header('X-Robots-Tag: noindex, nofollow');
header("Content-Security-Policy: default-src 'none'; style-src 'unsafe-inline'; frame-ancestors 'none'; base-uri 'none'; form-action 'none'");
header('Referrer-Policy: no-referrer');
header('X-Content-Type-Options: nosniff');
$key = $_POST['key'] ?? '';
if (!is_string($key) || !hash_equals('589a60040981e663cdfd1d050012a664a5e3ee9c40bcf6d1d61d2c1561266a0c',hash('sha256',$key))) {
    http_response_code(403);
    exit('Brak dostępu do raportu.');
}
require_once __DIR__.'/metrics.php';
date_default_timezone_set('Europe/Warsaw');
$days = (int)($_POST['days'] ?? 7);
if (!in_array($days,[7,28,90],true)) $days=7;
$end = new DateTimeImmutable(isset($_POST['closed'])?'yesterday':'today');
$start = $end->modify('-'.($days-1).' days');
$since = $start->modify("-$days days");
try {
    $db=metricsDatabase();
    $db->beginTransaction();
    $first=new DateTimeImmutable($db->query('SELECT started FROM measurement WHERE id=1')->fetchColumn(),new DateTimeZone('UTC'));
    $first=$first->setTimezone(new DateTimeZone('Europe/Warsaw'));
    $total=(int)$db->query('SELECT total FROM visits WHERE id=1')->fetchColumn();
    $query=$db->prepare('SELECT day,kind,item,total FROM daily WHERE day BETWEEN ? AND ? ORDER BY day');
    $query->execute([$since->format('Y-m-d'),$end->format('Y-m-d')]);
    $rows=$query->fetchAll(PDO::FETCH_ASSOC);
    $db->commit();
} catch (Throwable $err) {
    http_response_code(503);
    exit('Nie udało się odczytać danych.');
}
if (isset($_POST['json'])) {
    header('Content-Type: application/json');
    exit(json_encode(['started'=>$first->format(DATE_ATOM),'total'=>$total,'from'=>$start->format('Y-m-d'),
                      'through'=>$end->format('Y-m-d'),'includingPreviousPeriod'=>$rows]));
}
function esc($v): string {return htmlspecialchars((string)$v,ENT_QUOTES,'UTF-8');}
function addTo(array &$a,string $k,int $n): void {$a[$k]=($a[$k]??0)+$n;}
$names=['/generatory/'=>'Katalog','/generatory/druk-3d/'=>'Druk 3D','unknown'=>'Starsza wersja strony'];
foreach(json_decode(file_get_contents(__DIR__.'/indeks.json'),true) as $card) $names[$card['path']]=$card['title'];
$label=['visit'=>'Odwiedziny','view'=>'Odsłony','export'=>'Eksporty plików','sponsor'=>'Do sponsora'];
$sourceLabels=['direct'=>'Bez wskazanego źródła','google'=>'Google','social'=>'Media społecznościowe','search'=>'Inne wyszukiwarki','other'=>'Pozostałe witryny','internal'=>'Fajna Fabryka','unknown'=>'Brak danych'];
$now=$prev=$daily=$pages=$sources=$formats=[];
foreach($rows as $row){
    $kind=$row['kind'];
    $item=$row['item'];
    $n=(int)$row['total'];
    $group=isset($label[$kind])?$kind:'export';
    if ($row['day']<$start->format('Y-m-d')) {
        addTo($prev,$group,$n);
        continue;
    }
    addTo($now,$group,$n);
    $daily[$row['day']]=$daily[$row['day']]??[];
    addTo($daily[$row['day']],$group,$n);
    if ($group==='visit') {
        addTo($sources,$sourceLabels[$item]??'Inne',$n);
    } else {
        $pages[$item]=$pages[$item]??[];
        addTo($pages[$item],$group,$n);
        if ($group==='export') addTo($formats,strtoupper($kind),$n);
    }
}
uasort($pages,static function($a,$b){
    return [($b['export']??0),($b['view']??0)]<=>[($a['export']??0),($a['view']??0)];
});
$complete=isset($_POST['closed']) && $since>$first;
function bars($items){
    if (!$items) {echo '<p>Brak zdarzeń.</p>';return;}
    arsort($items);
    foreach($items as $name=>$value){
        echo '<div class="bar"><span>'.esc($name).'</span><meter min="0" max="'.max($items).'" value="'.$value.'"></meter><b>'.$value.'</b></div>';
    }
}
?>
<!doctype html><html lang="pl"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Zainteresowanie generatorami • Fajna Fabryka</title>
<style>
*{box-sizing:border-box}body{margin:0;background:#f7f1e7;color:#332c22;font:16px/1.5 system-ui;border-top:6px solid #aa7908}
main{width:min(1080px,94%);margin:32px auto}h1{font-size:clamp(26px,4vw,40px);margin:6px 0}h2{font-size:20px;margin:0 0 12px}
small,p{color:#655b50}section{padding:20px;background:white;border-radius:16px;border:1px solid #e6decc;overflow:auto;margin:8px 0}
.grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,205px),1fr));gap:12px}
strong{font-size:32px;color:#156553;display:block}table{width:100%;border-collapse:collapse;font-variant-numeric:tabular-nums}
td,th{padding:10px 6px;text-align:right;border-bottom:1px solid #eee6d9}td:first-child,th:first-child{text-align:left}
th{font-size:14px;color:#655b50}.bar{display:grid;grid-template-columns:1.6fr 1fr auto;align-items:center;gap:12px;margin:8px 0}
meter{width:100%;accent-color:#196453}summary{cursor:pointer;font-weight:bold}header{color:#886300;font-weight:bold}
@media(max-width:600px){.grid{grid-template-columns:1fr 1fr;gap:6px}section{padding:12px}.split{display:block}table{font-size:13px}}
</style>
<main><header>FAJNA FABRYKA · RAPORT PRYWATNY</header>
<h1>Zainteresowanie generatorami</h1>
<?= $start->format('d.m.Y') ?> – <?= $end->format('d.m.Y') ?> · czas polski<?=isset($_POST['closed'])?'':' · dziś do '.date('H:i')?>
<p>Pomiar szczegółowy od <?= $first->format('d.m.Y H:i') ?>. Licznik od początku działania portalu ma <?= $total ?> odwiedzin.</p>
<div class="grid">
<?php foreach($label as $kind=>$title): ?>
<section><?=$title?><strong><?=$now[$kind]??0?></strong>
<?php if($complete): ?><small>Poprzednie <?=$days?> dni · <?=$prev[$kind]??0?></small><?php endif?></section>
<?php endforeach ?></div>
<?php if(!$complete): ?><p>Porównanie pojawi się po zebraniu dwóch pełnych okresów przy wyborze zakończonych dni.</p><?php endif?>
<section><h2>Strony według liczby eksportów</h2>
<?php if(!$pages): ?><p>Nie odnotowano jeszcze aktywności w tym okresie.</p><?php else: ?>
<table><tr><th>Projekt lub strona</th><th>Odsłony</th><th>Eksporty</th><th>Do sponsora</th></tr>
<?php foreach($pages as $item=>$counts): ?>
<tr><td><?=esc($names[$item]??str_replace('category/','Kategoria · ',$item))?></td>
<td><?=$counts['view']??0?></td><td><?=$counts['export']??0?></td><td><?=$counts['sponsor']??0?></td></tr>
<?php endforeach ?></table><?php endif ?></section>
<div class="grid split"><section><h2>Źródła odwiedzin</h2><?php bars($sources)?></section>
<section><h2>Formaty plików</h2><?php bars($formats)?></section></div>
<section><h2>Dzień po dniu</h2><table><tr><th>Dzień</th><?php foreach($label as $title): ?><th><?=$title?></th><?php endforeach ?></tr>
<?php for($day=$end;$day>=$start;$day=$day->modify('-1 day')):
  $date=$day->format('Y-m-d');
  $missing=$date<$first->format('Y-m-d'); ?>
<tr><td><?=$day->format('d.m.Y')?></td>
<?php foreach($label as $kind=>$title): ?><td><?=$missing?'—':($daily[$date][$kind]??0)?></td><?php endforeach ?></tr>
<?php endfor ?></table></section>
<p>Kreska oznacza okres przed pomiarem. Odwiedziny są liczone z 30-minutową blokadą powtórzeń w przeglądarce. Odsłona to załadowanie strony. Eksport oznacza rozpoczęcie pobierania pliku, także podglądu PNG. Jedna osoba może pobrać kilka plików. Kliknięcia prowadzące do sponsora nie potwierdzają zakupu. Źródło zależy od informacji udostępnionej przez przeglądarkę.</p></main></html>
