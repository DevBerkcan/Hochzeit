<?php
// Nur auf dem Server lesbar. Vor dem Hochladen das Startpasswort setzen.
return [
    // Mindestens 10 Zeichen. Damit meldet sich das Paar zum ersten Mal an und wählt dann
    // ein eigenes Passwort. Passwort vergessen? Hier ein neues Startpasswort eintragen.
    'startpasswort' => '',

    // true: Auch Gäste ohne persönlichen Link dürfen antworten (erscheinen als "Allgemeiner Link").
    'offen' => true,

    // Höchstzahl Personen pro Antwort über den allgemeinen Link
    'max_personen' => 6,
];
