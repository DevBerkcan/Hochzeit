<?php
// Nur auf dem Server lesbar. Vor dem Hochladen das Startpasswort setzen.
return [
    // Mindestens 10 Zeichen. Damit meldet sich das Paar zum ersten Mal an und wählt dann
    // ein eigenes Passwort. Passwort vergessen? Hier ein neues Startpasswort eintragen.
    'startpasswort' => '',

    // Gemeinsamer Schlüssel mit Vercel (BACKEND_SCHLUESSEL), mindestens 24 zufällige Zeichen.
    // Ist er gesetzt, nimmt der Server nur noch Anfragen von eurer Vercel-Seite an.
    // Leer lassen, wenn Einladung und api.php zusammen auf demselben Webspace liegen.
    'schluessel' => '',

    // true: Auch Gäste ohne persönlichen Link dürfen antworten (erscheinen als "Allgemeiner Link").
    'offen' => true,

    // Höchstzahl Personen pro Antwort über den allgemeinen Link
    'max_personen' => 6,

    // E-Mail-Versand: ein Postfach, das ihr bei netcup auf eurer eigenen Domain angelegt habt,
    // z. B. 'einladung@eure-domain.de'. Leer = E-Mails öffnen sich im eigenen Mailprogramm.
    'absender' => '',

    // Wohin Antworten auf die E-Mails gehen. Leer = an den Absender.
    'antwort_an' => '',
];
