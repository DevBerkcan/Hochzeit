// Läuft bei jedem Deploy auf Vercel: legt nur die öffentlichen Dateien nach dist/ und trägt Namen und volle Bildadresse für die Vorschau in WhatsApp & Co. ein.
import { cpSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
const window = {};
new Function("window", readFileSync("config.js", "utf8"))(window);
const C = window.EINLADUNG, a = C.person1.vorname, b = C.person2.vorname;
const h = s => s.replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;");
const adresse = (C.adresse || (process.env.VERCEL_PROJECT_PRODUCTION_URL ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}` : "")).replace(/\/*$/, "/");
const datum = new Date(C.beginn).toLocaleDateString("de-DE", { day: "numeric", month: "long", year: "numeric", timeZone: "Europe/Berlin" });
let s = readFileSync("index.html", "utf8");
const setze = (muster, neu) => { if (!muster.test(s)) throw new Error(`In index.html fehlt ${muster}`); s = s.replace(muster, () => neu); };
setze(/<title>.*?<\/title>/, `<title>${h(`Hochzeit ${a} und ${b}`)}</title>`);
setze(/<meta property="og:title"[^>]*>/, `<meta property="og:title" content="${h(`${a} & ${b} heiraten`)}">`);
setze(/<meta property="og:description"[^>]*>/, `<meta property="og:description" content="${h(`${datum}. Ihr seid eingeladen, öffnet den Umschlag.`)}">`);
if (adresse !== "/") setze(/<meta property="og:image"[^>]*>/, `<meta property="og:image" content="${h(adresse)}vorschau.jpg">`);
mkdirSync("dist", { recursive: true });
for (const d of ["404.html", "app.js", "szenen.js", "config.js", "style.css", "symbol.svg", "symbol.png", "vorschau.jpg", "fonts", "fotos", "musik", "rechtliches", "verwaltung"]) cpSync(d, `dist/${d}`, { recursive: true });
writeFileSync("dist/index.html", s);
console.log("Vorschau eingetragen:", adresse);
