<?php
declare(strict_types=1);
/*
 * Server der Einladung: nimmt Antworten an und versorgt die Gästeverwaltung.
 * Braucht PHP 8.1+ mit pdo_sqlite. Die Datenbank legt sich beim ersten Aufruf selbst an.
 */
ini_set('display_errors', '0');
header('Content-Type: application/json; charset=utf-8');
header('Cache-Control: no-store');
header('X-Content-Type-Options: nosniff');

function raus(array $daten, int $code = 200): never {
    http_response_code($code);
    echo json_encode($daten, JSON_UNESCAPED_UNICODE | JSON_INVALID_UTF8_SUBSTITUTE);
    exit;
}
function fehler(string $text, int $code = 400): never { raus(['fehler' => $text], $code); }
set_exception_handler(function (Throwable $e) {
    error_log((string)$e);
    raus(['fehler' => 'Serverfehler. Details stehen im Fehlerprotokoll des Webspace.'], 500);
});

$E = require __DIR__ . '/einstellungen.php';
if (!extension_loaded('pdo_sqlite')) fehler('Auf diesem Server fehlt die PHP-Erweiterung pdo_sqlite.', 500);

$ip = $_SERVER['REMOTE_ADDR'] ?? '';
if ($E['schluessel'] !== '') {
    if (strlen($E['schluessel']) < 24) fehler('Der Schlüssel in einstellungen.php ist zu kurz (mindestens 24 Zeichen).', 500);
    if (!hash_equals($E['schluessel'], $_SERVER['HTTP_X_EINLADUNG_SCHLUESSEL'] ?? '')) fehler('Kein Zugriff', 403);
    $ip = $_SERVER['HTTP_X_EINLADUNG_IP'] ?? $ip; // echte Besucher-IP, sonst teilen sich alle die Bremse
}

/* Zufälliger Dateiname: schützt auch dort, wo .htaccess nicht gilt */
function db(): PDO {
    static $db;
    if ($db) return $db;
    $datei = glob(__DIR__ . '/daten/gaeste-*.sqlite')[0] ?? null;
    if (!$datei) {
        $sperre = fopen(__DIR__ . '/api.php', 'r');
        flock($sperre, LOCK_EX);
        clearstatcache();
        $datei = glob(__DIR__ . '/daten/gaeste-*.sqlite')[0] ?? __DIR__ . '/daten/gaeste-' . bin2hex(random_bytes(12)) . '.sqlite';
        touch($datei);
        flock($sperre, LOCK_UN);
    }
    $db = new PDO('sqlite:' . $datei, null, null, [PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION, PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC]);
    $db->exec('PRAGMA busy_timeout=5000');
    $db->exec("CREATE TABLE IF NOT EXISTS gaeste(
        id INTEGER PRIMARY KEY, token TEXT NOT NULL UNIQUE, name TEXT NOT NULL, max INTEGER NOT NULL DEFAULT 2,
        telefon TEXT NOT NULL DEFAULT '', notiz TEXT NOT NULL DEFAULT '', eingeladen INTEGER NOT NULL DEFAULT 1,
        verschickt TEXT NOT NULL DEFAULT '', status TEXT NOT NULL DEFAULT 'offen', personen INTEGER NOT NULL DEFAULT 0,
        menue TEXT NOT NULL DEFAULT '[]', essen TEXT NOT NULL DEFAULT '', song TEXT NOT NULL DEFAULT '',
        nachricht TEXT NOT NULL DEFAULT '', geantwortet TEXT NOT NULL DEFAULT '');
        CREATE TABLE IF NOT EXISTS werte(k TEXT PRIMARY KEY, v TEXT NOT NULL);
        CREATE TABLE IF NOT EXISTS versuche(art TEXT, wer TEXT, zeit INTEGER)");
    return $db;
}
function frage(string $sql, array $p = []): PDOStatement { $s = db()->prepare($sql); $s->execute($p); return $s; }
function wert(string $k): string { return (string)(frage('SELECT v FROM werte WHERE k=?', [$k])->fetchColumn() ?: ''); }
function setze(string $k, string $v): void { frage('INSERT INTO werte VALUES(?,?) ON CONFLICT(k) DO UPDATE SET v=excluded.v', [$k, $v]); }

/* Bremse gegen Passwortraten und Formularspam. IP nur als Hash, höchstens eine Stunde lang. */
function bremse(string $art, int $max): void {
    global $ip;
    if (!wert('salz')) setze('salz', bin2hex(random_bytes(16)));
    $wer = hash_hmac('sha256', $ip, wert('salz'));
    frage('DELETE FROM versuche WHERE zeit<?', [time() - 3600]);
    if (frage('SELECT COUNT(*) FROM versuche WHERE art=? AND wer=?', [$art, $wer])->fetchColumn() >= $max)
        fehler('Zu viele Versuche. Bitte in einer Stunde noch einmal probieren.', 429);
    frage('INSERT INTO versuche VALUES(?,?,?)', [$art, $wer, time()]);
}

$post = $_SERVER['REQUEST_METHOD'] === 'POST';
$ein = [];
if ($post) {
    // JSON erzwingen: ein fremdes HTML-Formular kann diesen Typ nicht senden (CSRF)
    if (!str_starts_with($_SERVER['CONTENT_TYPE'] ?? '', 'application/json')) fehler('JSON erwartet', 415);
    $roh = file_get_contents('php://input', false, null, 0, 300001);
    if (strlen($roh) > 300000) fehler('Zu viele Daten', 413);
    $ein = json_decode($roh, true);
    if (!is_array($ein)) fehler('Ungültige Daten');
}
function text(string $k, int $max): string {
    global $ein;
    $v = $ein[$k] ?? '';
    return is_scalar($v) ? mb_substr(trim((string)$v), 0, $max) : '';
}
function zahl(string $k, int $min, int $max): int {
    global $ein;
    $v = $ein[$k] ?? $min;
    return max($min, min($max, is_numeric($v) ? (int)$v : $min));
}
function neuerToken(): string { return bin2hex(random_bytes(8)); }
/** @return array Werte der Antwort in fester Reihenfolge */
function antwort(int $max): array {
    global $ein;
    $status = $ein['antwort'] ?? '';
    if (!in_array($status, ['Zusage', 'Absage'], true)) fehler('Bitte zu- oder absagen.');
    if ($status === 'Absage') return [$status, 0, '[]', '', '', text('nachricht', 1000)];
    $n = zahl('personen', 1, $max);
    $m = array_map(fn($x) => is_string($x) ? mb_substr(trim($x), 0, 60) : '', array_slice(array_values((array)($ein['menue'] ?? [])), 0, $n));
    return [$status, $n, json_encode($m, JSON_UNESCAPED_UNICODE | JSON_INVALID_UTF8_SUBSTITUTE), text('essen', 300), text('song', 200), text('nachricht', 1000)];
}
const SETZE_ANTWORT = 'status=?, personen=?, menue=?, essen=?, song=?, nachricht=?, geantwortet=?';

$a = $_GET['a'] ?? '';

/* ---------- Für Gäste ---------- */
if ($a === '') {
    if (!$post) {
        $token = $_GET['e'] ?? '';
        $g = is_string($token) ? frage('SELECT name,max,eingeladen,status,personen,menue,essen,song,nachricht FROM gaeste WHERE token=?', [$token])->fetch() : null;
        if (!$g) fehler('Einladung nicht gefunden', 404);
        $g['menue'] = json_decode($g['menue']);
        raus($g);
    }
    $token = text('token', 40);
    $g = $token ? frage('SELECT * FROM gaeste WHERE token=?', [$token])->fetch() : null;
    bremse('antwort', 40);
    if ($g) {
        $w = antwort((int)$g['max']);
        $name = $g['eingeladen'] ? $g['name'] : (text('name', 120) ?: $g['name']);
        frage('UPDATE gaeste SET name=?, ' . SETZE_ANTWORT . ' WHERE id=?', [$name, ...$w, gmdate('c'), $g['id']]);
        raus(['ok' => true, 'token' => $token]);
    }
    if (!$E['offen']) fehler('Bitte antwortet über euren persönlichen Einladungslink.', 403);
    $name = text('name', 120);
    if ($name === '') fehler('Bitte gebt euren Namen an.');
    $w = antwort((int)$E['max_personen']);
    $token = neuerToken();
    frage('INSERT INTO gaeste(token,name,max,eingeladen,status,personen,menue,essen,song,nachricht,geantwortet) VALUES(?,?,?,0,?,?,?,?,?,?,?)', [$token, $name, (int)$E['max_personen'], ...$w, gmdate('c')]);
    raus(['ok' => true, 'token' => $token]);
}

/* ---------- Für das Paar ---------- */
$https = ($_SERVER['HTTPS'] ?? '') === 'on' || ($_SERVER['HTTP_X_FORWARDED_PROTO'] ?? '') === 'https';
session_name('hochzeit' . substr(md5(__DIR__), 0, 8)); // mehrere Paare auf einer Domain bleiben getrennt
session_set_cookie_params(['httponly' => true, 'samesite' => 'Strict', 'secure' => $https, 'path' => '/']);
ini_set('session.use_strict_mode', '1');
session_start();

$start = (string)$E['startpasswort'];
// Ein neu eingetragenes Startpasswort hebt das eigene Passwort auf
$startGilt = mb_strlen($start) >= 10 && !(wert('start') && password_verify($start, wert('start')));

if ($a === 'login' && $post) {
    bremse('login', 10);
    $p = is_string($ein['passwort'] ?? null) ? $ein['passwort'] : '';
    $ok = $startGilt ? hash_equals($start, $p) : (wert('passwort') !== '' && password_verify($p, wert('passwort')));
    if (!$startGilt && wert('passwort') === '') fehler('Noch kein Startpasswort gesetzt. Tragt es in einstellungen.php ein (mindestens 10 Zeichen).', 403);
    if (!$ok) fehler('Das Passwort stimmt nicht.', 401);
    session_regenerate_id(true);
    $_SESSION['rein'] = $startGilt ? 'start' : wert('passwort');
    raus(['ok' => true, 'neu' => $startGilt]);
}
if ($a === 'logout' && $post) { $_SESSION = []; session_destroy(); raus(['ok' => true]); }

$rein = $_SESSION['rein'] ?? '';
$gueltig = $rein !== '' && ($startGilt ? $rein === 'start' : hash_equals(wert('passwort'), $rein));
if (!$gueltig) fehler('Bitte anmelden.', 401);

if ($a === 'passwort' && $post) {
    $p = is_string($ein['passwort'] ?? null) ? $ein['passwort'] : '';
    if (mb_strlen($p) < 10 || strlen($p) > 72) fehler('Das Passwort braucht 10 bis 72 Zeichen.');
    if ($startGilt && hash_equals($start, $p)) fehler('Bitte wählt ein anderes als das Startpasswort.');
    $h = password_hash($p, PASSWORD_BCRYPT);
    db()->beginTransaction();
    setze('passwort', $h);
    if ($startGilt) setze('start', password_hash($start, PASSWORD_BCRYPT));
    db()->commit();
    session_regenerate_id(true);
    $_SESSION['rein'] = $h;
    raus(['ok' => true]);
}
if ($startGilt) fehler('Bitte zuerst ein eigenes Passwort wählen.', 409);

if ($a === 'liste') {
    $l = frage('SELECT * FROM gaeste ORDER BY name COLLATE NOCASE')->fetchAll();
    foreach ($l as &$g) $g['menue'] = json_decode($g['menue']);
    raus(['gaeste' => $l]);
}
if ($a === 'speichern' && $post) {
    $name = text('name', 120);
    if ($name === '') fehler('Der Name fehlt.');
    $max = zahl('max', 1, 20);
    $id = zahl('id', 0, PHP_INT_MAX);
    if (!$id) {
        frage('INSERT INTO gaeste(token,name,max) VALUES(?,?,?)', [neuerToken(), $name, $max]);
        $id = (int)db()->lastInsertId();
    }
    $w = ($ein['antwort'] ?? '') === 'offen' ? ['offen', 0, '[]', '', '', ''] : antwort($max);
    $alt = frage('SELECT * FROM gaeste WHERE id=?', [$id])->fetch() ?: fehler('Eintrag nicht gefunden', 404);
    $zeit = $w[0] === 'offen' ? '' : ($alt['geantwortet'] ?: gmdate('c'));
    frage('UPDATE gaeste SET name=?, max=?, telefon=?, notiz=?, ' . SETZE_ANTWORT . ' WHERE id=?', [$name, $max, text('telefon', 40), text('notiz', 500), ...$w, $zeit, $id]);
    raus(['ok' => true, 'id' => $id]);
}
if ($a === 'import' && $post) {
    $n = 0;
    db()->beginTransaction();
    foreach (array_slice((array)($ein['gaeste'] ?? []), 0, 500) as $g) {
        if (!is_array($g)) continue;
        $name = mb_substr(trim((string)(is_scalar($g['name'] ?? '') ? $g['name'] ?? '' : '')), 0, 120);
        if ($name === '') continue;
        $tel = mb_substr(trim((string)(is_scalar($g['telefon'] ?? '') ? $g['telefon'] ?? '' : '')), 0, 40);
        frage('INSERT INTO gaeste(token,name,max,telefon) VALUES(?,?,?,?)', [neuerToken(), $name, max(1, min(20, (int)($g['max'] ?? 2))), $tel]);
        $n++;
    }
    db()->commit();
    raus(['ok' => true, 'anzahl' => $n]);
}
if ($a === 'verschickt' && $post) {
    frage('UPDATE gaeste SET verschickt=? WHERE id=?', [!empty($ein['ja']) ? gmdate('c') : '', zahl('id', 0, PHP_INT_MAX)]);
    raus(['ok' => true]);
}
if ($a === 'loeschen' && $post) {
    frage('DELETE FROM gaeste WHERE id=?', [zahl('id', 0, PHP_INT_MAX)]);
    raus(['ok' => true]);
}
if ($a === 'csv') {
    header('Content-Type: text/csv; charset=utf-8');
    header('Content-Disposition: attachment; filename="gaesteliste.csv"');
    // Führendes =+-@ entschärfen, sonst führt Excel fremde Eingaben als Formel aus
    $z = fn($v) => preg_match('/^[=+\-@\t\r]/', (string)$v) ? "'" . $v : (string)$v;
    $f = fopen('php://output', 'w');
    fwrite($f, "\xEF\xBB\xBF");
    fputcsv($f, ['Name', 'Status', 'Personen', 'Plätze', 'Menüs', 'Essen und Allergien', 'Lied', 'Nachricht', 'Telefon', 'Notiz', 'Verschickt', 'Geantwortet'], ';', '"', '');
    foreach (frage('SELECT * FROM gaeste ORDER BY name COLLATE NOCASE') as $g)
        fputcsv($f, array_map($z, [$g['name'], $g['status'], $g['personen'], $g['max'], implode(', ', array_filter(json_decode($g['menue']))), $g['essen'], $g['song'], $g['nachricht'], $g['telefon'], $g['notiz'], substr($g['verschickt'], 0, 10), substr($g['geantwortet'], 0, 10)]), ';', '"', '');
    exit;
}
fehler('Unbekannte Aktion', 404);
