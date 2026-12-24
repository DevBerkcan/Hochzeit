/* Liefert die Einladung jedes Paares aus: Startseite mit Namen und Vorschaubild, config.js für die Verwaltung und hochgeladene Fotos. */
import { readFileSync } from "node:fs";
import { angemeldet, eins, hatDatenbank, holeKunde, host, sichtbar, slugAus, verbinde } from "../lib/basis.mjs";
import { BASIS, fuerSeite, musterZu } from "../lib/konfig.mjs";
import { FARBEN, faerbe } from "../lib/farben.mjs";
import { entwurfVon, liveVon } from "../lib/studio.mjs";

const INDEX = readFileSync(new URL("../index.html", import.meta.url), "utf8"), WEG = readFileSync(new URL("../404.html", import.meta.url), "utf8");
const h = s => s.replace(/[&"<>]/g, c => `&#${c.charCodeAt(0)};`);
const alsJs = x => JSON.stringify(x).replace(/[<\u2028\u2029]/g, c => "\\u" + c.charCodeAt(0).toString(16).padStart(4, "0"));
const antworte = (body, typ, status = 200, cache = "private, no-store") => new Response(body, { status, headers: { "Content-Type": `${typ}; charset=utf-8`, "Cache-Control": cache } });

const html = (C, anfrage, slug, vorschau) => {
  const a = C.person1.vorname, b = C.person2.vorname, farbe = FARBEN[C.farbe]?.[1] !== undefined ? C.farbe : "";
  const datum = C.offen ? "Datum folgt" : new Date(C.beginn).toLocaleDateString("de-DE", { day: "numeric", month: "long", year: "numeric", timeZone: "Europe/Berlin" });
  const bild = `farben/${C.farbe || "olive"}/vorschau.jpg`;
  let s = faerbe(INDEX, farbe);
  const setze = (muster, neu) => { if (!muster.test(s)) throw new Error(`In index.html fehlt ${muster}`); s = s.replace(muster, () => neu); };
  setze(/<title>.*?<\/title>/, `<title>${h(`Hochzeit ${a} und ${b}`)}</title>`);
  setze(/<meta name="claude:search"[^>]*>\n/, "");
  setze(/<meta property="og:title"[^>]*>/, `<meta property="og:title" content="${h(`${a} & ${b} heiraten`)}">`);
  setze(/<meta property="og:description"[^>]*>/, `<meta property="og:description" content="${h(C.offen ? "Datum folgt. Öffnet den Umschlag." : `${datum}. Ihr seid eingeladen, öffnet den Umschlag.`)}">`);
  setze(/<meta property="og:image"[^>]*>/, `<meta property="og:image" content="${h(`${host(anfrage)}/${bild}`)}">`);
  setze(/<script src="config.js"><\/script>/, `<script>window.EINLADUNG=${alsJs(C)};window.VORSCHAU=${vorschau}</script>`);
  if (farbe) for (const d of ["style.css", "app.js", "szenen.js", "symbol.svg"]) setze(new RegExp(`(href|src)="${d.replace(".", "\\.")}"`), `${d.endsWith("js") ? "src" : "href"}="farben/${farbe}/${d}"`);
  return s;
};

/* Termin als iCalendar. Feste UID: Lädt ein Gast ihn nach einer Verschiebung neu, ersetzt er den alten. */
const termin = (C, anfrage, slug) => {
  const utc = d => new Date(d).toISOString().replace(/[-:]|\.\d+/g, ""), t = s => String(s).replace(/[\\;,]/g, "\\$&").replace(/\r?\n/g, "\\n"), ende = C.ende || +new Date(C.beginn) + 12 * 36e5, ort = host(anfrage);
  const falte = z => { let aus = "", n = 0; for (const c of z) { const b = Buffer.byteLength(c); if (n + b > 74) { aus += "\r\n "; n = 1; } aus += c; n += b; } return aus; };
  const text = ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Einladung//DE", "CALSCALE:GREGORIAN", "METHOD:PUBLISH", "BEGIN:VEVENT", `UID:hochzeit-${slug || "start"}@${ort.replace(/^.*\/\//, "") || "einladung"}`, `DTSTAMP:${utc(Date.now())}`, `SEQUENCE:${Math.floor(Date.now() / 1000)}`,
    `DTSTART:${utc(C.beginn)}`, `DTEND:${utc(ende)}`, `SUMMARY:${t(`Hochzeit ${C.person1.vorname} & ${C.person2.vorname}`)}`, `LOCATION:${t(`${C.ort.name}, ${C.ort.adresse}`)}`, ...(ort ? [`URL:${ort}${slug ? `/e/${slug}` : ""}/`] : []), "END:VEVENT", "END:VCALENDAR", ""].map(falte).join("\r\n");
  const r = antworte(text, "text/calendar"); r.headers.set("Content-Disposition", 'inline; filename="hochzeit.ics"'); return r;
};

export async function GET(anfrage) {
  const url = new URL(anfrage.url, "http://x"), teil = url.pathname.match(/\/(config\.js|termin\.ics|bild\/([0-9a-f]{24})\.jpg)$/), slug = slugAus(url);
  const config = teil?.[1] === "config.js" || url.searchParams.get("t") === "config", ics = teil?.[1] === "termin.ics" || url.searchParams.get("t") === "termin", bild = teil?.[2] || url.searchParams.get("bild");
  const vorschau = Number(url.searchParams.get("vorschau")) || 0, js = x => antworte(`window.EINLADUNG=${alsJs(x)};`, "text/javascript");
  const weg = () => config ? js({ knapp: true, person1: { vorname: "Unbekannte" }, person2: { vorname: "Adresse" }, rsvp: { bis: "2030-01-01" } }) : antworte(WEG, "text/html", 404);
  try {
    const M = !bild && musterZu(slug); if (M) return config ? js(M) : ics ? termin(fuerSeite(M), anfrage, slug) : antworte(html(fuerSeite(M), anfrage, slug, 0), "text/html");
    if (!hatDatenbank()) return slug || bild ? weg() : config ? js(BASIS) : ics ? termin(BASIS, anfrage, "") : antworte(html(BASIS, anfrage, "", 0), "text/html");
    await verbinde();
    if (bild) {
      const b = /^[0-9a-f]{24}$/.test(bild) && await eins("SELECT typ,daten FROM bilder WHERE id=$1", [bild]);
      return b ? new Response(b.daten, { headers: { "Content-Type": b.typ, "Cache-Control": "public, max-age=31536000, immutable", "Content-Security-Policy": "default-src 'none'" } }) : weg();
    }
    const k = await holeKunde(slug); if (!k) return weg();
    const da = sichtbar(k), selbst = (vorschau || !da) && await angemeldet(anfrage, k);
    if (!da && !selbst) {
      if (!config) return weg();
      const e = entwurfVon(k); // Anmeldeseite: nur Vornamen und Farbe
      return js({ farbe: e.farbe, knapp: true, person1: { vorname: e.person1.vorname }, person2: { vorname: e.person2.vorname }, rsvp: { bis: "2030-01-01" } });
    }
    const roh = selbst ? entwurfVon(k) : liveVon(k), C = roh.offen ? { ...roh } : fuerSeite(roh);
    if (ics && C.offen) return weg();
    if (selbst) { C.rsvp = { ...C.rsvp, endpoint: vorschau ? "" : C.rsvp.endpoint }; if (vorschau === 1) C.musik = ""; }
    if (!k.id) C.adresse = BASIS.adresse;
    return config ? js(C) : ics ? termin(C, anfrage, slug) : antworte(html(C, anfrage, slug, selbst ? vorschau : 0), "text/html");
  } catch (e) {
    console.error(e);
    return config ? antworte("", "text/javascript", 503) : antworte(`<!DOCTYPE html><html lang="de"><meta charset="utf-8"><meta name="viewport" content="width=device-width"><meta http-equiv="refresh" content="8"><title>Einen Moment</title><body style="font:18px/1.5 Georgia,serif;text-align:center;padding:20vh 20px;background:#cdd0b1;color:#262b14"><h1>Einen Moment bitte</h1><p>Die Einladung lädt gleich noch einmal.</p>`, "text/html", 503);
  }
}
