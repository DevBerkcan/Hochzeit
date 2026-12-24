# Digitale Hochzeitseinladung mit Gästeverwaltung

Einladung mit Umschlag, Countdown, Ablauf und Antwortformular, dazu eine geschützte Verwaltung für das Paar unter `/verwaltung/`.

Alles läuft auf Vercel. Die Gästedaten liegen in einer Postgres-Datenbank, die ihr in Vercel mit wenigen Klicks anlegt. Ein eigener Server ist nicht nötig.
Solange keine Datenbank verbunden ist, zeigt die Verwaltung erfundene Gäste, und Antworten werden nicht gespeichert.

## Einrichten
1. Auf vercel.com „Add New → Project“ wählen, dieses Repo importieren und auf „Deploy“ klicken. Ab dann geht jeder Push auf `main` automatisch online.
2. Im Projekt unter „Storage“ eine Datenbank „Neon (Postgres)“ anlegen, als Region Frankfurt wählen und mit dem Projekt verbinden. Vercel setzt `DATABASE_URL` dabei selbst.
3. Unter „Settings → Environment Variables“ `BETREIBER_PASSWORT` anlegen (mindestens 12 Zeichen, nie ins Repo schreiben). Es gilt für `/verwaltung/`, `/studio/` und `/betreiber/`, einmal anmelden reicht.
4. „Deployments → Redeploy“ auslösen und anmelden.

Wer nur die eigene Einladung ohne Verkauf betreibt, kann stattdessen `STARTPASSWORT` (mindestens 10 Zeichen) setzen und beim ersten Anmelden ein eigenes Passwort wählen.

Freiwillige Variablen:
- `NUR_PERSOENLICH=1`: Antworten nur über persönliche Links.
- `SMTP_URL`, `ABSENDER`, `ANTWORT_AN`: E-Mail-Versand, siehe unten.

### Statt der Datenbank: eigener Webspace mit PHP
Den Inhalt von `server/` auf einen Webspace mit PHP 8.1+, `pdo_sqlite` und SSL laden, dort in `einstellungen.php` `startpasswort` und `schluessel` (mindestens 24 zufällige Zeichen) eintragen. In Vercel `BACKEND_URL` und `BACKEND_SCHLUESSEL` setzen und `DATABASE_URL` weglassen. In `rechtliches/index.html` den Anbieter anpassen.

## Verkaufen: jedes Paar baut seine Einladung selbst
| Adresse | Für wen |
|---|---|
| `/betreiber/` | Ihr: Paare anlegen, Zahlung vermerken, sperren, löschen, Preis und Zahlungslink |
| `/start/` | leitet auf die Verkaufsseite https://gentle-weddings.vercel.app/ um (eigenes Repo `landingpage_hochzeit`). Ziel steht in `vercel.json` |
| `/e/beispiel/` | Muster mit erfundenem Paar |
| `/e/<paar>/` | Einladung eines Kunden, `/studio/` zum Gestalten, `/verwaltung/` für Gäste |
| `/`, `/studio/`, `/verwaltung/` | Eure eigene Einladung |

1. In Vercel `BETREIBER_PASSWORT` anlegen (mindestens 12 Zeichen) und neu deployen.
2. `/betreiber/` öffnen, „Paar anlegen“, Zugangslink schicken. Er gilt 30 Tage und einmal.
3. Das Paar gestaltet im Studio. Alles wird als Entwurf gespeichert. Online geht es erst nach „erhalten“ im Betreiber-Bereich und „Veröffentlichen“ im Studio.

Der Preis lässt sich pro Paar festlegen, beim Anlegen oder später über „Preis“. Leer gilt der Standardpreis. Bei einem anderen Preis erscheint der allgemeine Zahlungslink nicht, dafür kann das Paar einen eigenen bekommen.

**Anzahlung:** optional pro Paar. Anzahlung und Rest werden getrennt vermerkt, freigeschaltet wird erst nach dem Rest.

**Laufzeit:** online bis 3 Monate nach der Feier, bei Verschiebung höchstens 12 Monate länger, Löschung spätestens 30 Tage danach. Der Betreiber-Bereich erinnert 14 Tage vor dem Ende und ab dem Ende, gelöscht wird immer von Hand. Eure eigene Einladung ist ausgenommen.

Betreiber-Passwort vergessen: `BETREIBER_PASSWORT` in Vercel auf einen neuen Wert ändern und neu deployen, dann gilt auch die Wartezeit nach Fehlversuchen nicht mehr.

Passwort eines Paares vergessen: neuen Zugangslink erstellen. Fotos liegen verkleinert in der Datenbank, rund 0,2 bis 0,5 MB pro Bild.
Der Webspace mit PHP kann nur eine einzelne Einladung ohne Studio.

**Technik:** `api/seite.mjs` liefert die Seiten aus, `api/gaeste.mjs` alle Daten. `lib/basis.mjs` Datenbank, Mandanten und Sitzungen, `lib/gaesteliste.mjs` Gäste, `lib/studio.mjs` Studio und Betreiber, `lib/konfig.mjs` Prüfung der Inhalte, `lib/farben.mjs` Farbwelten. Jede Abfrage auf Gäste und Bilder ist an die Nummer des Kunden gebunden. Nach einer neuen Farbwelt fehlt noch ihr Bild in `vorschaubilder/`.

## Einladen und sehen, wer geöffnet hat
In der Verwaltung hat jeder Gast „Einladen“ mit WhatsApp, SMS, E-Mail, gedruckter Karte oder „Persönlich eingeladen“. „Karten drucken“ und „E-Mails senden“ erledigen viele Gäste auf einmal.
- **Geöffnet:** Die Verwaltung zeigt, wann der persönliche Link geladen und wann der Umschlag geöffnet wurde. Es zählt der Link, nicht die Person: Wird er weitergeleitet, zählt das ebenfalls. Eure eigenen Aufrufe zählen nicht, solange ihr angemeldet seid. Ob nur die E-Mail geöffnet wurde, wird bewusst nicht gemessen.
- **Der Reihe nach:** Der Knopf über der Liste geht alle noch nicht eingeladenen Gäste durch. In den Filtern „Offen“ und „Nicht geöffnet“ erinnert er stattdessen. „Doch nicht gesendet“ nimmt den letzten Eintrag zurück.
- **Karten:** A6, vier pro A4-Blatt oder einzeln. Vorher in `config.js` bei `adresse` die endgültige Adresse eintragen, denn gedruckte QR-Codes lassen sich nicht mehr ändern. Beim Drucken „Ränder: keine“ und 100 % wählen.
- **E-Mails:** Ein Postfach auf der eigenen Domain anlegen und in Vercel eintragen: `SMTP_URL` als `smtps://NUTZER:PASSWORT@SERVER:465` (Sonderzeichen in Nutzer und Passwort URL-kodiert, `@` ist `%40`) und `ABSENDER` als Adresse des Postfachs. SPF und DKIM aktivieren, sonst landen E-Mails leicht im Spam. Zuerst an euch selbst testen. Leer = E-Mails öffnen sich im eigenen Mailprogramm.

## Neues Paar einrichten
1. Repo kopieren, `config.js` ausfüllen und `beispiel: false` setzen.
2. `vorschau.jpg` austauschen (1200 × 630 Pixel). Neue Dateien und Ordner im Hauptverzeichnis müssen in `bauen.mjs` in die Liste. Das Vorschaubild erscheint, wenn der Link in WhatsApp geteilt wird. Titel und Text dazu trägt `bauen.mjs` bei jedem Deploy aus `config.js` ein.
3. Eigenes Vercel-Projekt mit eigener Datenbank anlegen, damit die Gästedaten getrennt bleiben.

## Musik, Fotos, Geschichte
- Die Musik startet beim Öffnen des Umschlags. Enthalten ist Pachelbels Kanon in D (gemeinfrei) in eigenem Arrangement, erzeugt mit der Klangbibliothek FluidR3 (MIT-Lizenz). Eigene Datei: MP3 nach `musik/` legen und in `config.js` eintragen. Für bekannte Songs braucht ihr eine Lizenz (GEMA und Rechteinhaber).
- Fotos und Geschichte erscheinen, sobald `fotos` und `geschichte` in `config.js` gefüllt sind.

## Betrieb
- Persönlicher Link: `?e=…`, wird in der Verwaltung erzeugt. Der allgemeine Link ohne `e` funktioniert, solange `NUR_PERSOENLICH` nicht gesetzt ist.
- Passwort vergessen: `BETREIBER_PASSWORT` (ohne Verkauf `STARTPASSWORT`) in Vercel auf einen neuen Wert ändern und neu deployen.
- Sicherung: in der Verwaltung „Als Excel-Liste laden“.
- Nach der Hochzeit die Datenbank in Vercel löschen, dann sind alle Gästedaten weg.
- Vor dem Start in `config.js` unter `kontakt` eure Angaben eintragen. Sie erscheinen unter `/rechtliches/`. Der Text dort ist eine Vorlage und keine Rechtsberatung.
- Nach der Antwortfrist und nach der Hochzeit wechseln die Texte von selbst. Den Dank danach könnt ihr in `config.js` unter `danke` schreiben.

Alles auf einem Webspace ohne Vercel geht auch: den Inhalt von `server/` neben `index.html` legen und `schluessel` leer lassen.

**Kalender:** `termin.ics` neben jeder Einladung liefert den Termin im iCal-Format für iPhone, Mac und Outlook. Apple-Geräte sehen diesen Knopf zuerst, alle anderen Google Kalender.

**Eigene Hochzeit ohne Datum:** Bis im Studio zum ersten Mal veröffentlicht wird, zeigt `/` nur die Namen und „Datum folgt“.

**Muster zum Vorzeigen:** `/e/emilia-und-jakob/` (Werbung, Datum wandert mit) und `/e/beispiel/`. Beide speichern nichts und verlinken auf die Verkaufsseite.
