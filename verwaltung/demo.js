// Erfundene Gäste für die Vorschau, solange kein Webspace verbunden ist
{
const g = (id, name, max, status, personen = 0, menue = [], essen = "", song = "", nachricht = "", notiz = "", verschickt = "2026-12-20T10:00:00Z") =>
  ({ id, token: "beispiel" + id, name, max, status, personen, menue, essen, song, nachricht, notiz, verschickt, telefon: "", eingeladen: 1 });
let l = [
  g(1, "Familie Yılmaz", 4, "Zusage", 4, ["Fleisch", "Fleisch", "Vegetarisch", "Kindermenü"], "1 × Nussallergie", "Şımarık", "Wir freuen uns riesig auf euch!"),
  g(2, "Lena und Tom", 2, "Zusage", 2, ["Vegan", "Fisch"], "", "Dancing Queen"),
  g(3, "Familie Hoffmann", 5, "Zusage", 3, ["Fleisch", "Fisch", "Fleisch"], "", "", "Die Großen haben leider Prüfungen."),
  g(4, "Onkel Murat", 1, "Zusage", 1, ["Fleisch"], "", "", "", "Braucht einen Platz nah am Eingang"),
  g(5, "Sarah und Deniz", 2, "Absage", 0, [], "", "", "Wir sind im Urlaub und stoßen aus der Ferne an."),
  g(6, "Jonas Becker", 2, "offen"),
  g(7, "Familie Demir", 6, "offen", 0, [], "", "", "", "Kommen aus Ankara, brauchen Hotel"),
  g(8, "Mia und Paul", 2, "offen", 0, [], "", "", "", "", ""),
];
window.API = async (a, d) => {
  if (a === "liste") return { gaeste: l.map(x => ({ ...x })).sort((x, y) => x.name.localeCompare(y.name, "de")) };
  if (a === "loeschen") l = l.filter(x => x.id !== d.id);
  if (a === "verschickt") l.find(x => x.id === d.id).verschickt = new Date().toISOString();
  const neu = () => { const x = g(Date.now() + l.length, "", 2, "offen", 0, [], "", "", "", "", ""); l.push(x); return x; };
  if (a === "speichern") {
    const x = l.find(y => y.id === d.id) || neu(), ja = d.antwort === "Zusage";
    Object.assign(x, { name: d.name, max: Math.max(1, d.max || 1), telefon: d.telefon, notiz: d.notiz, status: d.antwort, personen: ja ? Math.max(1, d.personen || 1) : 0, menue: ja ? d.menue : [], essen: ja ? d.essen : "", song: ja ? d.song : "", nachricht: d.antwort === "offen" ? "" : d.nachricht });
  }
  if (a === "import") d.gaeste.forEach(x => Object.assign(neu(), x));
  return { ok: true, anzahl: d.gaeste?.length };
};
}
