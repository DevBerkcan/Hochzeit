// Alles, was sich von Paar zu Paar ändert, steht in dieser Datei.
window.EINLADUNG = {
  // true zeigt den Hinweis "Beispielangaben" an. Auf false setzen, sobald alles stimmt.
  beispiel: true,

  // Endgültige Adresse der Einladung, z. B. "https://berkcan-alanur.de/". Steht in allen Links und QR-Codes.
  // Leer = die Adresse, unter der die Verwaltung gerade geöffnet ist
  adresse: "",

  person1: { vorname: "Berk-Can", nachname: "Atesoglu" },
  person2: { vorname: "Alanur", nachname: "Millihuzin" },

  // Lokale Zeit am Ort der Feier (Deutschland: +02:00 im Sommer, +01:00 im Winter)
  beginn: "2027-08-28T14:00:00+02:00",
  ende: "2027-08-29T02:00:00+02:00",

  ort: {
    name: "Gut Rosenhain",
    adresse: "Lindenallee 12, 12345 Musterstadt",
    hinweis: "Parkplätze findet ihr direkt am Gutshof. Für die Rückfahrt stehen ab 23 Uhr Taxis bereit.",
  },

  text: "Wir haben uns gefunden, und jetzt sagen wir Ja. Diesen Tag möchten wir mit den Menschen verbringen, die uns am Herzen liegen. Feiert mit uns, lacht mit uns und tanzt mit uns bis in die Nacht.",

  // Letzter Wert ist das Bild: glaeser, ringe, torte, teller oder tanz
  ablauf: [
    ["14:00", "Empfang", "Ankommen, anstoßen, umarmen", "glaeser"],
    ["15:00", "Trauung", "Im Garten unter den Linden", "ringe"],
    ["16:30", "Kaffee und Torte", "Dazu Fotos mit euch allen", "torte"],
    ["18:30", "Abendessen", "Lange Tafeln, gutes Essen", "teller"],
    ["21:00", "Party", "Erster Tanz, dann gehört die Fläche euch", "tanz"],
  ],

  // Eure Geschichte als kleine Bilderreise. Letzter Wert ist die Kulisse: cafe, meer, umzug, berg oder fest.
  // Bei "berg" kniet er mit dem Ring, bei "fest" tragen beide Hochzeitskleidung. Leer = Bereich ausgeblendet
  geschichte: [
    ["2021", "Der erste Kaffee", "Eigentlich nur eine halbe Stunde. Am Ende hat uns das Café hinausgekehrt.", "cafe"],
    ["2022", "Der erste Urlaub", "Eine Woche am Meer, zwei Sonnenbrände und die Erkenntnis: Zu zweit ist es überall schön.", "meer"],
    ["2024", "Die erste Wohnung", "Vierter Stock ohne Aufzug. Wer beim Umzug geholfen hat, weiß Bescheid.", "umzug"],
    ["2026", "Die Frage", "Ein Berg, ein Ring, zitternde Hände und ein sehr schnelles Ja.", "berg"],
    ["2027", "Und jetzt fehlt nur ihr", "Das schönste Kapitel möchten wir mit euch zusammen schreiben.", "fest"],
  ],

  // Eure Bilder, z. B. ["fotos/wir.jpg", "Beschreibung des Bildes"]. Leer = Bereich ausgeblendet
  fotos: [
    ["fotos/kaffee.svg", "Zwei Kaffeetassen, aus denen ein Herz aufsteigt"],
    ["fotos/meer.svg", "Sonnenuntergang am Meer mit zwei Liegestühlen"],
    ["fotos/berge.svg", "Heißluftballon über den Bergen"],
    ["fotos/ring.svg", "Ringschatulle unter einer Lichterkette"],
  ],

  // Letzter Wert ist das Bild: kleidung, anreise, bett, geschenk, kinder, kamera oder herz
  infos: [
    ["Dresscode", "Festlich und sommerlich. Weiß überlassen wir der Braut.", ["#39411c", "#7f8c42", "#c5cb99", "#e4cd98", "#f6eadb"], "kleidung"],
    ["Anreise", "Mit dem Auto über die B1 bis zur Lindenallee. Vom Bahnhof Musterstadt fährt um 13:15 Uhr ein Shuttle.", "anreise"],
    ["Übernachten", "Im Hotel am Markt ist bis Ende Mai ein Kontingent reserviert. Nennt bei der Buchung einfach unsere Namen.", "bett"],
    ["Geschenke", "Euer Kommen ist das schönste Geschenk. Wer uns trotzdem etwas schenken möchte: Wir sparen auf unsere Hochzeitsreise.", "geschenk"],
    ["Kinder", "Eure Kinder sind herzlich willkommen. Gebt sie bitte bei der Anmeldung mit an.", "kinder"],
    ["Fotos", "Während der Trauung bleiben die Handys in der Tasche. Danach freuen wir uns über jedes Bild.", "kamera"],
  ],

  rsvp: {
    bis: "2027-06-30",
    maxPersonen: 6,
    // Einer der drei Wege reicht. Der erste ausgefüllte gewinnt.
    endpoint: "api.php",   // Gästeverwaltung. Leer lassen, wenn der Webspace kein PHP kann
    menue: ["Fleisch", "Fisch", "Vegetarisch", "Vegan", "Kindermenü"],   // [] = keine Menüwahl
    whatsapp: "",   // Nummer international ohne + und Leerzeichen, z. B. 49170...
    email: "",
  },

  // Steht nach der Hochzeit auf der Seite. Leer = kurzer Standardtext
  danke: "",

  // Für Impressum und Datenschutz unter /rechtliches/
  kontakt: { name: "", strasse: "", ort: "", email: "" },

  // Startet beim Öffnen des Umschlags. Eigene MP3 möglich, leer = keine Musik.
  // Pachelbel, Kanon in D: gemeinfrei, eigenes Arrangement
  musik: "musik/kanon-in-d.mp3",
};
