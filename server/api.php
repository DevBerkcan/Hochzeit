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
    if ((int)$db->query('PRAGMA user_version')->fetchColumn() < 1) {
        $db->exec('BEGIN IMMEDIATE');
        if ((int)$db->query('PRAGMA user_version')->fetchColumn() < 1) { // ein anderer Aufruf kann schneller gewesen sein
            foreach (['email', 'kanal', 'erinnert', 'angesehen', 'geoeffnet', 'zuletzt'] as $s) $db->exec("ALTER TABLE gaeste ADD COLUMN $s TEXT NOT NULL DEFAULT ''");
            $db->exec("ALTER TABLE gaeste ADD COLUMN aufrufe INTEGER NOT NULL DEFAULT 0");
            $db->exec("UPDATE gaeste SET kanal='WhatsApp' WHERE verschickt<>''");
            $db->exec('PRAGMA user_version=1');
        }
        $db->exec('COMMIT');
    }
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
const KANAELE = ['WhatsApp', 'SMS', 'E-Mail', 'Karte', 'Persönlich'];
function mailadresse(string $v): string { return preg_match('/^[A-Za-z0-9._%+\-]+@[A-Za-z0-9.\-]+\.[A-Za-z]{2,}$/', $v) && filter_var($v, FILTER_VALIDATE_EMAIL) ? $v : ''; }
/* Erste Einladung hält Weg und Datum fest, jede weitere gilt als Erinnerung */
function eingeladen(int $id, string $kanal): void {
    if (!in_array($kanal, KANAELE, true)) fehler('Unbekannter Weg');
    frage("UPDATE gaeste SET erinnert=CASE WHEN verschickt='' THEN '' ELSE ?1 END, kanal=CASE WHEN verschickt='' THEN ?2 ELSE kanal END, verschickt=CASE WHEN verschickt='' THEN ?1 ELSE verschickt END WHERE id=?3", [gmdate('c'), $kanal, $id]);
}
function sitzung(): void {
    $https = ($_SERVER['HTTPS'] ?? '') === 'on' || ($_SERVER['HTTP_X_FORWARDED_PROTO'] ?? '') === 'https';
    session_name('hochzeit' . substr(md5(__DIR__), 0, 8)); // mehrere Paare auf einer Domain bleiben getrennt
    session_set_cookie_params(['httponly' => true, 'samesite' => 'Strict', 'secure' => $https, 'path' => '/']);
    ini_set('session.use_strict_mode', '1');
    session_start();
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

/* Meldet die Seite selbst: beim Laden und beim Öffnen des Umschlags. Vorschau-Abrufe von WhatsApp führen kein
   JavaScript aus und zählen deshalb nicht. Gespeichert werden nur Zeitpunkte, keine IP und kein Gerät. */
if ($a === 'gesehen' && $post) {
    $g = frage('SELECT id,zuletzt FROM gaeste WHERE token=?', [text('token', 40)])->fetch();
    if (isset($_COOKIE['hochzeit' . substr(md5(__DIR__), 0, 8)])) { sitzung(); if (!empty($_SESSION['rein'])) $g = null; } // das Paar selbst
    if ($g) {
        $jetzt = gmdate('c');
        $neu = $g['zuletzt'] === '' || time() - strtotime($g['zuletzt']) > 1800 ? 1 : 0; // Neuladen ist kein neuer Besuch
        frage("UPDATE gaeste SET angesehen=CASE WHEN angesehen='' THEN ?1 ELSE angesehen END, geoeffnet=CASE WHEN geoeffnet='' AND CAST(?2 AS INTEGER)=1 THEN ?1 ELSE geoeffnet END, zuletzt=?1, aufrufe=aufrufe+?3 WHERE id=?4", [$jetzt, empty($ein['auf']) ? 0 : 1, $neu, $g['id']]);
    }
    raus(['ok' => true]);
}

/* ---------- Für das Paar ---------- */
sitzung();
$absender = mailadresse((string)($E['absender'] ?? ''));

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
    raus(['gaeste' => $l, 'mail' => $absender !== '']);
}
if ($a === 'speichern' && $post) {
    $name = text('name', 120);
    if ($name === '') fehler('Der Name fehlt.');
    $max = zahl('max', 1, 20);
    $id = zahl('id', 0, PHP_INT_MAX);
    $email = text('email', 200);
    if ($email !== '' && !mailadresse($email)) fehler('Die E-Mail-Adresse stimmt nicht.');
    $kanal = text('kanal', 20);
    if ($kanal !== '' && !in_array($kanal, KANAELE, true)) fehler('Unbekannter Weg');
    if (!$id) {
        frage('INSERT INTO gaeste(token,name,max) VALUES(?,?,?)', [neuerToken(), $name, $max]);
        $id = (int)db()->lastInsertId();
    }
    $w = ($ein['antwort'] ?? '') === 'offen' ? ['offen', 0, '[]', '', '', ''] : antwort($max);
    $alt = frage('SELECT * FROM gaeste WHERE id=?', [$id])->fetch() ?: fehler('Eintrag nicht gefunden', 404);
    $zeit = $w[0] === 'offen' ? '' : ($alt['geantwortet'] ?: gmdate('c'));
    frage('UPDATE gaeste SET name=?, max=?, telefon=?, email=?, notiz=?, kanal=?, verschickt=?, erinnert=?, ' . SETZE_ANTWORT . ' WHERE id=?', [$name, $max, text('telefon', 40), $email, text('notiz', 500), $kanal, $kanal === '' ? '' : ($alt['verschickt'] ?: gmdate('c')), $kanal === '' ? '' : $alt['erinnert'], ...$w, $zeit, $id]);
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
        frage('INSERT INTO gaeste(token,name,max,telefon,email) VALUES(?,?,?,?,?)', [neuerToken(), $name, max(1, min(20, (int)($g['max'] ?? 2))), $tel, mailadresse(trim((string)(is_scalar($g['email'] ?? '') ? $g['email'] ?? '' : '')))]);
        $n++;
    }
    db()->commit();
    raus(['ok' => true, 'anzahl' => $n]);
}
if ($a === 'verschickt' && $post) {
    foreach (array_slice((array)($ein['ids'] ?? []), 0, 1000) as $id) if (is_numeric($id)) eingeladen((int)$id, text('kanal', 20));
    raus(['ok' => true]);
}
if ($a === 'zurueck' && $post) { // doch nicht gesendet: Einladung oder letzte Erinnerung zurücknehmen
    $id = zahl('id', 0, PHP_INT_MAX);
    if (!empty($ein['neu'])) frage("UPDATE gaeste SET verschickt='', kanal='', erinnert='' WHERE id=?", [$id]);
    else frage('UPDATE gaeste SET erinnert=? WHERE id=?', [preg_match('/^\d{4}-\d\d-\d\dT[\d:.+Z-]{5,20}$/', text('erinnert', 40)) ? text('erinnert', 40) : '', $id]);
    raus(['ok' => true]);
}
if ($a === 'mail' && $post) {
    if ($absender === '') fehler('Der E-Mail-Versand ist noch nicht eingerichtet: absender in einstellungen.php eintragen.');
    $g = frage('SELECT * FROM gaeste WHERE id=?', [zahl('id', 0, PHP_INT_MAX)])->fetch() ?: fehler('Eintrag nicht gefunden', 404);
    if (!mailadresse($g['email'])) fehler('Bei diesem Gast fehlt die E-Mail-Adresse.');
    $basis = text('basis', 300);
    if (!preg_match('~^https?://[^\s"<>]+$~', $basis)) fehler('Die Adresse der Einladung stimmt nicht.');
    bremse('mail', 500);
    $zeile = fn(string $s) => trim(preg_replace('/[\x00-\x1f\x7f]+/', ' ', $s)); // keine zusätzlichen Kopfzeilen
    $h = fn(string $s) => htmlspecialchars($s, ENT_QUOTES);
    $paar = $zeile(text('paar', 120)); $text = text('text', 2000); $link = $basis . '?e=' . $g['token'];
    $antwortAn = mailadresse((string)($E['antwort_an'] ?? '')) ?: $absender;
    $html = '<!DOCTYPE html><html lang="de"><meta charset="utf-8"><body style="margin:0;background:#cdd0b1;padding:28px 12px"><table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr><td align="center"><table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:520px;background:#f8f8f3;border:1px solid #b99b52;border-radius:10px"><tr><td align="center" style="padding:44px 28px;font:17px/1.6 Georgia,serif;color:#262b14">'
        . '<p style="margin:0 0 22px;font:italic 38px/1.2 Georgia,serif;color:#3c3e1f">' . $h($paar) . '</p><p style="margin:0 0 14px">Hallo ' . $h($g['name']) . ',</p><p style="margin:0 0 28px">' . nl2br($h($text)) . '</p>'
        . '<a href="' . $h($link) . '" style="display:inline-block;background:#676c31;color:#ffffff;text-decoration:none;font:bold 16px Arial,sans-serif;padding:15px 28px;border-radius:30px">Einladung öffnen</a>'
        . '<p style="margin:28px 0 0;font:13px/1.5 Arial,sans-serif;color:#5a5c42">Falls der Knopf nicht geht:<br><a href="' . $h($link) . '" style="color:#595e24;word-break:break-all">' . $h($link) . '</a></p></td></tr></table></td></tr></table></body></html>';
    $grenze = bin2hex(random_bytes(12)); $b64 = fn(string $s) => chunk_split(base64_encode($s), 76, "\r\n");
    $teil = fn(string $typ, string $s) => "--$grenze\r\nContent-Type: $typ; charset=utf-8\r\nContent-Transfer-Encoding: base64\r\n\r\n" . $b64($s);
    $kopf = ['From' => mb_encode_mimeheader($paar, 'UTF-8', 'B') . " <$absender>", 'Reply-To' => $antwortAn, 'MIME-Version' => '1.0', 'Content-Type' => "multipart/alternative; boundary=\"$grenze\""];
    $ok = mail($g['email'], mb_encode_mimeheader($zeile(text('betreff', 150)), 'UTF-8', 'B'), $teil('text/plain', "Hallo {$g['name']},\n\n$text\n\n$link\n\n$paar\n") . $teil('text/html', $html) . "--$grenze--\r\n", $kopf, "-f$absender");
    if (!$ok) fehler('Der Webspace hat die E-Mail nicht angenommen.', 502);
    eingeladen((int)$g['id'], 'E-Mail');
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
    fputcsv($f, ['Name', 'Status', 'Personen', 'Plätze', 'Menüs', 'Essen und Allergien', 'Lied', 'Nachricht', 'Telefon', 'E-Mail', 'Notiz', 'Eingeladen', 'Weg', 'Link geöffnet', 'Umschlag geöffnet', 'Besuche', 'Letzter Besuch', 'Geantwortet'], ';', '"', '');
    foreach (frage('SELECT * FROM gaeste ORDER BY name COLLATE NOCASE') as $g)
        fputcsv($f, array_map($z, [$g['name'], $g['status'], $g['personen'], $g['max'], implode(', ', array_filter(json_decode($g['menue']))), $g['essen'], $g['song'], $g['nachricht'], $g['telefon'], $g['email'], $g['notiz'], substr($g['verschickt'], 0, 10), $g['kanal'], substr($g['angesehen'], 0, 10), substr($g['geoeffnet'], 0, 10), $g['aufrufe'], substr($g['zuletzt'], 0, 10), substr($g['geantwortet'], 0, 10)]), ';', '"', '');
    exit;
}
fehler('Unbekannte Aktion', 404);
