// Erfundene Gäste für die Vorschau, solange kein Webspace verbunden ist
{
const g = (id, name, max, status, personen = 0, menue = [], essen = "", song = "", nachricht = "", notiz = "", verschickt = "2026-12-20T10:00:00Z", kanal = verschickt && "WhatsApp", angesehen = "", geoeffnet = "", aufrufe = 0, email = "", telefon = "") =>
  ({ id, token: "beispiel" + id, name, max, status, personen, menue, essen, song, nachricht, notiz, verschickt, kanal, angesehen, geoeffnet, aufrufe, email, telefon, erinnert: "", zuletzt: geoeffnet || angesehen, eingeladen: 1 });
const T = n => `2026-12-${n}T10:00:00Z`;
let l = [
  g(1, "Familie Yılmaz", 4, "Zusage", 4, ["Fleisch", "Fleisch", "Vegetarisch", "Kindermenü"], "1 × Nussallergie", "Şımarık", "Wir freuen uns riesig auf euch!", "", T(20), "WhatsApp", T(20), T(20), 3),
  g(2, "Lena und Tom", 2, "Zusage", 2, ["Vegan", "Fisch"], "", "Dancing Queen", "", "", T(20), "E-Mail", T(21), T(21), 2, "lena@beispiel.de"),
  g(3, "Familie Hoffmann", 5, "Zusage", 3, ["Fleisch", "Fisch", "Fleisch"], "", "", "Die Großen haben leider Prüfungen.", "", T(18), "Karte", T(22), T(22), 1),
  g(4, "Onkel Murat", 1, "Zusage", 1, ["Fleisch"], "", "", "", "Braucht einen Platz nah am Eingang", T(19), "Persönlich"),
  g(5, "Sarah und Deniz", 2, "Absage", 0, [], "", "", "Wir sind im Urlaub und stoßen aus der Ferne an.", "", T(20), "SMS", T(20), T(20), 1),
  g(6, "Jonas Becker", 2, "offen", 0, [], "", "", "", "", T(20), "E-Mail", T(21), "", 1, "jonas@beispiel.de"),
  g(7, "Familie Demir", 6, "offen", 0, [], "", "", "", "Kommen aus Ankara, brauchen Hotel", T(18), "Karte"),
  g(8, "Mia und Paul", 2, "offen", 0, [], "", "", "", "", "", "", "", "", 0, "mia@beispiel.de"),
];
window.API = async (a, d) => {
  if (a === "liste") return { mail: true, gaeste: l.map(x => ({ ...x })).sort((x, y) => x.name.localeCompare(y.name, "de")) };
  if (a === "loeschen") l = l.filter(x => x.id !== d.id);
  const ein = (id, k) => { const x = l.find(y => y.id === id), t = new Date().toISOString(); if (x.verschickt) x.erinnert = t; else { x.verschickt = t; x.kanal = k; } };
  if (a === "verschickt") d.ids.forEach(i => ein(i, d.kanal));
  if (a === "zurueck") Object.assign(l.find(x => x.id === d.id), d.neu ? { verschickt: "", kanal: "", erinnert: "" } : { erinnert: d.erinnert });
  if (a === "mail") ein(d.id, "E-Mail");
  const neu = () => { const x = g(Date.now() + l.length, "", 2, "offen", 0, [], "", "", "", "", ""); l.push(x); return x; };
  if (a === "speichern") {
    const x = l.find(y => y.id === d.id) || neu(), ja = d.antwort === "Zusage";
    Object.assign(x, { name: d.name, max: Math.max(1, d.max || 1), telefon: d.telefon, email: d.email, kanal: d.kanal, verschickt: d.kanal ? x.verschickt || new Date().toISOString() : "", erinnert: d.kanal ? x.erinnert : "", notiz: d.notiz, status: d.antwort, personen: ja ? Math.max(1, d.personen || 1) : 0, menue: ja ? d.menue : [], essen: ja ? d.essen : "", song: ja ? d.song : "", nachricht: d.antwort === "offen" ? "" : d.nachricht });
  }
  if (a === "import") d.gaeste.forEach(x => Object.assign(neu(), x));
  return { ok: true, anzahl: d.gaeste?.length };
};
}
