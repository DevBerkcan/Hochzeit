// Läuft bei jedem Deploy auf Vercel: legt nur die öffentlichen Dateien nach dist/ und erzeugt die Farbwelten.
// Startseite und config.js fehlen hier absichtlich, sie kommen für jedes Paar aus api/seite.mjs.
import { cpSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { FARBEN, faerbe } from "./lib/farben.mjs";
mkdirSync("dist", { recursive: true });
for (const d of ["404.html", "app.js", "szenen.js", "style.css", "symbol.svg", "symbol.png", "vorschau.jpg", "fonts", "fotos", "musik", "rechtliches", "verwaltung", "studio", "betreiber", "start"]) cpSync(d, `dist/${d}`, { recursive: true });
for (const f of Object.keys(FARBEN)) {
  mkdirSync(`dist/farben/${f}`, { recursive: true });
  for (const d of ["style.css", "app.js", "szenen.js", "symbol.svg", "verwaltung/verwaltung.css", "verwaltung/karte.svg"])
    writeFileSync(`dist/farben/${f}/${d.split("/").pop()}`, faerbe(readFileSync(d, "utf8"), f).replace(/url\((\.\.\/)?fonts\//g, "url(../../fonts/"));
  cpSync(`vorschaubilder/${f}.jpg`, `dist/farben/${f}/vorschau.jpg`);
}
console.log(`Gebaut: ${Object.keys(FARBEN).length} Farbwelten`);
