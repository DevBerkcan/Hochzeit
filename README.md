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

## Betrieb
- Persönlicher Link: `?e=…`, wird in der Verwaltung erzeugt. Der allgemeine Link ohne `e` funktioniert, solange `offen` auf `true` steht.
- Passwort vergessen: neues Startpasswort in `einstellungen.php` eintragen.
- Sicherung: `daten/gaeste-….sqlite` herunterladen. Bei Updates diesen Ordner und `einstellungen.php` nicht überschreiben.
- Nach der Hochzeit den Ordner löschen, dann sind alle Gästedaten weg.
- Vor dem Start Impressum und Datenschutzhinweise ergänzen.

Lokal testen: `php -S localhost:8000`
