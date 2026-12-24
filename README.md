# Digitale Hochzeitseinladung mit Gästeverwaltung

Einladung mit Umschlag, Countdown, Ablauf und Antwortformular, dazu eine geschützte Verwaltung für das Paar unter `/verwaltung/`.

Voraussetzung: Webspace mit HTTPS, PHP 8.1 oder neuer und `pdo_sqlite`. Eine Datenbank muss nicht angelegt werden.

## Neues Paar einrichten
1. Ordner kopieren, ohne `daten/*.sqlite`.
2. `config.js` ausfüllen (Namen, Datum, Ort, Texte, Menüs) und `beispiel: false` setzen.
3. Titel und Vorschautext oben in `index.html` anpassen.
4. In `einstellungen.php` ein Startpasswort eintragen (mindestens 10 Zeichen). Nicht ins Repo committen.
5. Alles hochladen. Der Ordner `daten/` muss für PHP beschreibbar sein.
6. `/verwaltung/` öffnen, mit dem Startpasswort anmelden und ein eigenes Passwort wählen.

## Musik, Fotos, Geschichte
- Die Musik startet beim Öffnen des Umschlags. Enthalten ist Pachelbels Kanon in D (gemeinfrei) in eigenem Arrangement, erzeugt mit der Klangbibliothek FluidR3 (MIT-Lizenz). Eigene Datei: MP3 nach `musik/` legen und in `config.js` eintragen. Für bekannte Songs braucht ihr eine Lizenz (GEMA und Rechteinhaber).
- Fotos und Geschichte erscheinen, sobald `fotos` und `geschichte` in `config.js` gefüllt sind.

## Betrieb
- Persönlicher Link: `?e=…`, wird in der Verwaltung erzeugt. Der allgemeine Link ohne `e` funktioniert, solange `offen` auf `true` steht.
- Passwort vergessen: neues Startpasswort in `einstellungen.php` eintragen.
- Sicherung: `daten/gaeste-….sqlite` herunterladen. Bei Updates diesen Ordner und `einstellungen.php` nicht überschreiben.
- Nach der Hochzeit den Ordner löschen, dann sind alle Gästedaten weg.
- Vor dem Start Impressum und Datenschutzhinweise ergänzen.

Lokal testen: `php -S localhost:8000`
