<?php
declare(strict_types=1);

function metricsDatabase(): PDO {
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
    $db->exec('CREATE TABLE IF NOT EXISTS daily (
        day TEXT NOT NULL, kind TEXT NOT NULL, item TEXT NOT NULL, total INTEGER NOT NULL,
        PRIMARY KEY(day,kind,item)) WITHOUT ROWID');
    $db->exec('CREATE TABLE IF NOT EXISTS measurement (id INTEGER PRIMARY KEY, started TEXT NOT NULL)');
    $db->exec("INSERT OR IGNORE INTO measurement VALUES(1,datetime('now'))");
    return $db;
}

function allowedPage(string $item): bool {
    if (preg_match('~^category/([a-z0-9-]+)$~D',$item,$match)) {
        return strpos(file_get_contents(__DIR__.'/index.html'),'data-filter="'.$match[1].'"') !== false;
    }
    return preg_match('~^/generatory/(?:[a-z0-9-]+/)*$~D',$item) &&
        strpos(file_get_contents(__DIR__.'/sitemap.xml'),'<loc>https://fajnafabryka.pl'.$item.'</loc>') !== false;
}

function recordEvent(PDO $db,string $kind,string $item,string $source,bool $newVisit): void {
    $day = new DateTimeImmutable('today',new DateTimeZone('Europe/Warsaw'));
    $db->beginTransaction();
    $add = $db->prepare('INSERT INTO daily(day,kind,item,total) VALUES(?,?,?,1)
                        ON CONFLICT(day,kind,item) DO UPDATE SET total=total+1');
    $date = $day->format('Y-m-d');
    if ($newVisit) {
        $db->exec('INSERT INTO visits (id,total) VALUES (1,1)
                   ON CONFLICT(id) DO UPDATE SET total=total+1');
        $add->execute([$date,'visit',$source]);
        $db->prepare('DELETE FROM daily WHERE day < ?')->execute([$day->modify('-179 days')->format('Y-m-d')]);
    }
    $add->execute([$date,$kind,$item]);
    $db->commit();
}
