/* Inhalte einer Einladung: Grundlage, Vorlage für neue Kunden, strenge Prüfung und Aufbereitung für die Seite. */
import { readFileSync } from "node:fs";
import { FARBEN } from "./farben.mjs";

const fenster = {};
new Function("window", readFileSync(new URL("../config.js", import.meta.url), "utf8"))(fenster);
export const BASIS = fenster.EINLADUNG;

const text = (v, max) => ["string", "number"].includes(typeof v) ? [...String(v).replace(/[\0-\x08\x0b-\x1f]/g, "").trim()].slice(0, max).join("") : "";
const liste = (v, max, f) => (Array.isArray(v) ? v : []).slice(0, max).map(f).filter(Boolean);
const eins = (v, erlaubt, sonst = erlaubt[0]) => erlaubt.includes(v) ? v : sonst;
const hex = (v, sonst) => /^#[0-9a-f]{6}$/i.test(v) ? v.toLowerCase() : sonst;
const tag = v => /^\d{4}-\d\d-\d\d$/.test(v) && !isNaN(new Date(v)) ? v : "";
/* "2027-08-28T14:00" am Ort der Feier wird zu "…:00+02:00" */
const zeit = v => {
  const s = /^\d{4}-\d\d-\d\dT\d\d:\d\d/.exec(v)?.[0], roh = s && new Date(s + ":00Z"); if (!s || isNaN(roh) || s < "2000" || s > "2100") return "";
  const versatz = d => { const t = Object.fromEntries(new Intl.DateTimeFormat("en-GB", { timeZone: "Europe/Berlin", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).formatToParts(d).map(x => [x.type, x.value])); return (Date.UTC(t.year, t.month - 1, t.day, t.hour, t.minute) - d) / 36e5; };
  return `${s}:00+0${versatz(new Date(roh - versatz(roh) * 36e5))}:00`;
};
const FRISUREN = ["kurz", "lang", "dutt", "locken", "kopftuch", "glatze"];
const person = (p, art, frisur) => {
  const f = p?.figur || {};
  return { vorname: text(p?.vorname, 30), nachname: text(p?.nachname, 40), figur: { kleidung: eins(f.kleidung, ["anzug", "kleid"], art), frisur: eins(f.frisur, FRISUREN, frisur), haut: hex(f.haut, "#e9b795"), haar: hex(f.haar, "#3a2018"), bart: !!f.bart, brille: !!f.brille } };
};

/* Lässt nur bekannte Felder in bekannter Form durch. Alles andere fällt weg. */
export const pruefe = k => {
  k = k && typeof k === "object" ? k : {}; const o = k.ort || {}, r = k.rsvp || {}, c = k.kontakt || {};
  return {
    beispiel: false, adresse: "", farbe: eins(k.farbe, Object.keys(FARBEN)),
    person1: person(k.person1, "anzug", "kurz"), person2: person(k.person2, "kleid", "lang"),
    beginn: zeit(k.beginn), ende: zeit(k.ende),
    ort: { name: text(o.name, 80), adresse: text(o.adresse, 160), hinweis: text(o.hinweis, 400) }, text: text(k.text, 700),
    ablauf: liste(k.ablauf, 12, x => Array.isArray(x) && (text(x[0], 20) || text(x[1], 60)) && [text(x[0], 20), text(x[1], 60), text(x[2], 160), eins(x[3], ["glaeser", "ringe", "torte", "teller", "tanz"])]),
    geschichte: liste(k.geschichte, 7, x => Array.isArray(x) && (text(x[0], 20) || text(x[1], 60)) && [text(x[0], 20), text(x[1], 60), text(x[2], 220), eins(x[3], ["cafe", "meer", "umzug", "berg", "fest"])]),
    fotos: liste(k.fotos, 16, x => Array.isArray(x) && /^(bild\/[0-9a-f]{24}\.jpg|fotos\/[a-z]+\.svg)$/.test(x[0]) && [x[0], text(x[1], 160)]),
    infos: liste(k.infos, 10, x => { if (!Array.isArray(x) || !(text(x[0], 60) || text(x[1], 500))) return; const f = liste(x.find((y, i) => i > 1 && Array.isArray(y)), 6, y => hex(y)); return [text(x[0], 60), text(x[1], 500), ...(f.length ? [f] : []), eins(x.find((y, i) => i > 1 && typeof y === "string"), ["herz", "kleidung", "anreise", "bett", "geschenk", "kinder", "kamera"])]; }),
    rsvp: { bis: tag(r.bis), maxPersonen: Math.max(1, Math.min(20, Math.trunc(+r.maxPersonen) || 5)), endpoint: "api.php", menue: liste(r.menue, 12, x => text(x, 60)), whatsapp: "", email: "" },
    danke: text(k.danke, 700), kontakt: { name: text(c.name, 120), strasse: text(c.strasse, 120), ort: text(c.ort, 120), email: text(c.email, 200) },
    musik: k.musik ? BASIS.musik : "",
  };
};
/* Was vor dem Veröffentlichen noch fehlt */
export const fehlt = k => [
  [!k.person1.vorname || !k.person2.vorname, "beide Vornamen"], [!k.beginn, "Datum und Beginn"], [k.ende && k.ende <= k.beginn, "ein Ende nach dem Beginn"],
  [!k.ort.name || !k.ort.adresse, "Ort und Adresse"], [!k.rsvp.bis, "Antwortfrist"], [k.rsvp.bis && k.beginn && k.rsvp.bis > k.beginn.slice(0, 10), "eine Antwortfrist vor der Feier"],
  [!k.kontakt.name || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(k.kontakt.email), "Name und E-Mail für Impressum und Datenschutz"],
].filter(x => x[0]).map(x => x[1]);
/* Lücken füllen, damit auch ein halbfertiger Entwurf sauber aussieht */
export const fuerSeite = k => {
  const s = structuredClone(k); s.person1.vorname ||= "Name"; s.person2.vorname ||= "Name";
  s.beginn ||= BASIS.beginn; if (!s.ende || s.ende <= s.beginn) s.ende = new Date(+new Date(s.beginn) + 12 * 36e5).toISOString();
  s.rsvp.bis ||= new Date(new Date(s.beginn) - 42 * 864e5).toISOString().slice(0, 10); s.ort.name ||= "Ort der Feier";
  return s;
};

/* Startpunkt für neue Kunden: brauchbare Texte, aber keine erfundenen Daten */
export const vorlage = (a = "", b = "", email = "") => pruefe({
  person1: { vorname: a }, person2: { vorname: b }, text: BASIS.text, musik: true, kontakt: { email }, rsvp: { maxPersonen: 5, menue: BASIS.rsvp.menue },
  ablauf: BASIS.ablauf.map(([z, t, , bild]) => [z, t, "", bild]),
  infos: [["Dresscode", "Festlich und sommerlich. Weiß überlassen wir der Braut.", "kleidung"], ["Geschenke", "Euer Kommen ist das schönste Geschenk.", "geschenk"], ["Kinder", "Eure Kinder sind herzlich willkommen. Gebt sie bitte bei der Anmeldung mit an.", "kinder"]],
});
/* Gilt, solange unter „Preis und Angaben“ kein Anbieter gespeichert ist */
export const ANBIETER = { name: "Gentle Group Studios, Berk-Can Atesoglu", strasse: "Girardetstraße 17", ort: "42109 Wuppertal", email: "office@gentlegroup.de", telefon: "+49 175 4701892" };

/* Eigene Hochzeit, solange im Studio nichts veröffentlicht ist: nur Namen und „Datum folgt“ */
export const OFFEN = {
  offen: true, beispiel: false, adresse: BASIS.adresse, person1: BASIS.person1, person2: BASIS.person2, beginn: "", ende: "", ort: { name: "", adresse: "", hinweis: "" }, text: "",
  ablauf: [], geschichte: [], fotos: [], infos: [], rsvp: { ...BASIS.rsvp, bis: "" }, danke: "", kontakt: BASIS.kontakt, musik: BASIS.musik,
};

/* Öffentliche Muster mit erfundenen Paaren. Sie speichern nichts und verlinken auf die Verkaufsseite. */
const alsMuster = k => ({ ...pruefe({ ...k, kontakt: ANBIETER }), beispiel: true, muster: "https://gentle-weddings.vercel.app/" });
/* Vorzeigestück für Werbung. Das Datum wandert mit, damit der Countdown nie abläuft: zweiter Samstag im September, mindestens fünf Monate entfernt */
const werbung = () => {
  const heute = new Date(), jahr = heute.getUTCFullYear() + (heute.getUTCMonth() > 2 ? 1 : 0), sept = new Date(Date.UTC(jahr, 8, 1)), t = 8 + (6 - sept.getUTCDay() + 7) % 7, z = n => String(n).padStart(2, "0");
  return alsMuster({
    farbe: "champagner", musik: true, beginn: `${jahr}-09-${z(t)}T14:30`, ende: `${jahr}-09-${z(t + 1)}T03:00`,
    person1: { vorname: "Emilia", nachname: "Sommer", figur: { kleidung: "kleid", frisur: "dutt", haar: "#b98445", haut: "#f0c4a4" } },
    person2: { vorname: "Jakob", nachname: "Winter", figur: { kleidung: "anzug", frisur: "locken", haar: "#4a2c1d", haut: "#e3ab86", bart: true } },
    ort: { name: "Gut Sommerwind", adresse: "Seeweg 7, 12345 Blütental", hinweis: "Parkplätze findet ihr gleich hinter der alten Scheune. Ab Mitternacht bringt euch ein Shuttle zurück in den Ort." },
    text: "Aus einem verpassten Zug wurde ein Kaffee, aus dem Kaffee ein ganzes Leben zu zweit. Jetzt sagen wir Ja und wünschen uns die Menschen an unsere Seite, die uns bis hierher begleitet haben.",
    ablauf: [["14:30", "Ankommen", "Limonade, Sekt und viele Umarmungen", "glaeser"], ["15:30", "Trauung", "Unter der großen Linde am See", "ringe"], ["17:00", "Kaffee und Torte", "Vier Etagen, gebacken von Oma Helene", "torte"], ["19:00", "Abendessen", "Eine lange Tafel für uns alle", "teller"], ["21:30", "Tanz", "Bis die Lichterkette ausgeht", "tanz"]],
    geschichte: [[`${jahr - 6}`, "Der verpasste Zug", "Eine Stunde Wartezeit, ein freier Platz im Bahnhofscafé und zwei, die sich festredeten.", "cafe"], [`${jahr - 4}`, "Salz auf der Haut", "Der erste gemeinsame Sommer am Meer. Seitdem fahren wir jedes Jahr wieder hin.", "meer"], [`${jahr - 3}`, "Eine Tür, zwei Schlüssel", "Siebzehn Kisten Bücher, ein Sofa und kein Aufzug.", "umzug"], [`${jahr - 1}`, "Ganz oben", "Jakob war außer Atem. Emilia hat trotzdem jedes Wort verstanden.", "berg"], [`${jahr}`, "Unser schönster Tag", "Er fehlt uns noch. Und ihr dürft darin nicht fehlen.", "fest"]],
    fotos: BASIS.fotos,
    infos: [["Dresscode", "Sommerlich elegant in warmen, hellen Tönen. Weiß gehört an diesem Tag Emilia.", ["#6b5532", "#b08d57", "#d9c3a0", "#ead9d0", "#a9b18f"], "kleidung"], ["Anreise", "Vom Bahnhof Blütental fährt um 13:45 Uhr ein Shuttle zum Gut.", "anreise"], ["Übernachten", "Im Gasthof am See sind Zimmer für euch reserviert. Nennt bei der Buchung unsere Namen.", "bett"], ["Geschenke", "Ihr seid unser Geschenk. Wer mag, legt etwas in unsere Reisekasse.", "geschenk"], ["Kinder", "Kleine Gäste sind willkommen. Ab 16 Uhr wartet eine Spielecke mit Betreuung.", "kinder"], ["Fotos", "Während der Trauung fotografiert nur unsere Fotografin. Danach seid ihr dran.", "kamera"]],
    rsvp: { bis: `${jahr}-07-31`, maxPersonen: 5, menue: ["Fleisch", "Fisch", "Vegetarisch", "Vegan", "Kindermenü"] },
  });
};
const JONAS = alsMuster({ ...BASIS, farbe: "rosa", person1: { vorname: "Jonas", nachname: "Beispiel", figur: { bart: true, haar: "#6b4226" } }, person2: { vorname: "Mia", nachname: "Muster", figur: { haar: "#a8692f" } } });
export const musterZu = slug => slug === "beispiel" ? JONAS : slug === "emilia-und-jakob" ? werbung() : null;
