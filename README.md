# Digitale Hochzeitseinladung mit Gästeverwaltung

Einladung mit Umschlag, Countdown, Ablauf und Antwortformular, dazu eine geschützte Verwaltung für das Paar unter `/verwaltung/`.

Die Seite läuft auf Vercel. Die Gästedaten liegen auf einem Webspace mit PHP (netcup). Beides verbindet `api/gaeste.mjs`.
Solange der Webspace nicht verbunden ist, zeigt die Verwaltung erfundene Gäste, und Antworten werden nicht gespeichert.

## 1. Vercel
1. Auf vercel.com „Add New → Project“ wählen, dieses Repo importieren und ohne Änderungen auf „Deploy“ klicken.
2. Ab dann geht jeder Push auf `main` automatisch online.

## 2. netcup
Benötigt PHP 8.1 oder neuer mit `pdo_sqlite` und ein SSL-Zertifikat. Eine Datenbank muss nicht angelegt werden.
1. Eine Subdomain nur für die Gästedaten anlegen, z. B. `gaeste.eure-domain.de`, und SSL aktivieren.
2. Den **Inhalt** von `server/` hineinladen: `api.php`, `einstellungen.php` und den Ordner `daten/`. `daten/` muss für PHP beschreibbar sein.
3. Nur dort auf dem Server in `einstellungen.php` eintragen, nie ins Repo:
   - `startpasswort`: mindestens 10 Zeichen
   - `schluessel`: mindestens 24 zufällige Zeichen, z. B. aus `openssl rand -hex 24`

## 3. Verbinden
1. In Vercel unter „Settings → Environment Variables“ anlegen:
   - `BACKEND_URL`: `https://gaeste.eure-domain.de`
   - `BACKEND_SCHLUESSEL`: derselbe Wert wie `schluessel`
2. „Deployments → Redeploy“ auslösen.
3. `/verwaltung/` öffnen, mit dem Startpasswort anmelden und ein eigenes Passwort wählen.

## Einladen und sehen, wer geöffnet hat
In der Verwaltung hat jeder Gast „Einladen“ mit WhatsApp, SMS, E-Mail, gedruckter Karte oder „Persönlich eingeladen“. „Karten drucken“ und „E-Mails senden“ erledigen viele Gäste auf einmal.
- **Geöffnet:** Die Verwaltung zeigt, wann der persönliche Link geladen und wann der Umschlag geöffnet wurde. Es zählt der Link, nicht die Person: Wird er weitergeleitet, zählt das ebenfalls. Eure eigenen Aufrufe zählen nicht, solange ihr angemeldet seid. Ob nur die E-Mail geöffnet wurde, wird bewusst nicht gemessen.
- **Karten:** A6, vier pro A4-Blatt oder einzeln. Vorher in `config.js` bei `adresse` die endgültige Adresse eintragen, denn gedruckte QR-Codes lassen sich nicht mehr ändern. Beim Drucken „Ränder: keine“ und 100 % wählen.
- **E-Mails:** Bei netcup ein Postfach auf der eigenen Domain anlegen und in `einstellungen.php` als `absender` eintragen. SPF und DKIM für die Domain aktivieren, sonst landen E-Mails leicht im Spam. Zuerst an euch selbst testen. Leer = E-Mails öffnen sich im eigenen Mailprogramm.

## Neues Paar einrichten
1. Repo kopieren, `config.js` ausfüllen und `beispiel: false` setzen.
2. `vorschau.jpg` austauschen (1200 × 630 Pixel). Neue Dateien und Ordner im Hauptverzeichnis müssen in `bauen.mjs` in die Liste. Das Vorschaubild erscheint, wenn der Link in WhatsApp geteilt wird. Titel und Text dazu trägt `bauen.mjs` bei jedem Deploy aus `config.js` ein.
3. Eigene Subdomain oder eigenen Ordner bei netcup verwenden, damit die Gästedaten getrennt bleiben.

## Musik, Fotos, Geschichte
- Die Musik startet beim Öffnen des Umschlags. Enthalten ist Pachelbels Kanon in D (gemeinfrei) in eigenem Arrangement, erzeugt mit der Klangbibliothek FluidR3 (MIT-Lizenz). Eigene Datei: MP3 nach `musik/` legen und in `config.js` eintragen. Für bekannte Songs braucht ihr eine Lizenz (GEMA und Rechteinhaber).
- Fotos und Geschichte erscheinen, sobald `fotos` und `geschichte` in `config.js` gefüllt sind.

## Betrieb
- Persönlicher Link: `?e=…`, wird in der Verwaltung erzeugt. Der allgemeine Link ohne `e` funktioniert, solange `offen` auf `true` steht.
- Passwort vergessen: neues Startpasswort in `einstellungen.php` eintragen.
- Sicherung: `daten/gaeste-….sqlite` herunterladen. Bei Updates diesen Ordner und `einstellungen.php` nicht überschreiben.
- Nach der Hochzeit den Ordner löschen, dann sind alle Gästedaten weg.
- Vor dem Start in `config.js` unter `kontakt` eure Angaben eintragen. Sie erscheinen unter `/rechtliches/`. Der Text dort ist eine Vorlage und keine Rechtsberatung.
- Nach der Antwortfrist und nach der Hochzeit wechseln die Texte von selbst. Den Dank danach könnt ihr in `config.js` unter `danke` schreiben.

Alles auf einem Webspace ohne Vercel geht auch: den Inhalt von `server/` neben `index.html` legen und `schluessel` leer lassen.
