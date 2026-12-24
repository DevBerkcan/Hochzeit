/* Studio: Formular links, echte Einladung als Vorschau rechts. Speichert von selbst als Entwurf, online geht erst „Veröffentlichen“. */
{
const $ = id => document.getElementById(id), esc = s => String(s ?? "").replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
let K, S = {}, uhr, laeuft = null, offen = "namen", geaendert = 0, gesichert = 0;
const api = async (a, daten) => {
  const r = await fetch(`../api.php?a=${a}`, daten ? { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(daten) } : {});
  const j = await r.json().catch(() => ({ fehler: r.status === 413 ? "Das Bild ist zu groß." : "Der Server antwortet nicht richtig. Bitte gleich noch einmal." }));
  if (r.status === 401 || r.status === 409 || j.demo) { location.href = "../verwaltung/#studio"; throw new Error("Bitte anmelden."); }
  if (!r.ok || j.fehler) throw new Error(j.fehler || "Unbekannter Fehler");
  return j;
};
const toast = t => { const e = $("toast"); e.textContent = t; e.classList.add("an"); clearTimeout(toast.t); toast.t = setTimeout(() => e.classList.remove("an"), 4500); };

/* ---------- Felder ---------- */
const lies = p => p.split(".").reduce((o, k) => o?.[k], K);
const setze = (p, v) => { const t = p.split("."), k = t.pop(); t.reduce((o, x) => o[x], K)[k] = v; };
const id = p => "f-" + p.replaceAll(".", "-");
const feld = (p, name, mehr = "") => `<div><label for="${id(p)}">${name}</label><input id="${id(p)}" data-p="${p}" value="${esc(lies(p))}" ${mehr}></div>`;
const lang = (p, name, n = 3, max = 700) => `<div><label for="${id(p)}">${name}</label><textarea id="${id(p)}" data-p="${p}" rows="${n}" maxlength="${max}">${esc(lies(p))}</textarea></div>`;
const wahl = (p, name, l) => `<div><label for="${id(p)}">${name}</label><select id="${id(p)}" data-p="${p}">${l.map(([v, t]) => `<option value="${v}"${v === lies(p) ? " selected" : ""}>${t}</option>`).join("")}</select></div>`;
const haken = (p, name) => `<label class="haken"><input type="checkbox" data-p="${p}"${lies(p) ? " checked" : ""}> ${name}</label>`;
const toene = (p, name, l) => `<p class="frage" id="${id(p)}">${name}</p><div class="wahl ton" role="radiogroup" aria-labelledby="${id(p)}">${l.map(([f, t]) => `<label title="${t}"><input type="radio" name="${p}" data-p="${p}" value="${f}" aria-label="${t}"${f === lies(p) ? " checked" : ""}><span style="background:${f}"></span></label>`).join("")}</div>`;
const HAUT = [["#f6d3bd", "Sehr hell"], ["#e9b795", "Hell"], ["#d39a72", "Mittel"], ["#a86f4b", "Braun"], ["#7a4a30", "Dunkelbraun"], ["#54301f", "Sehr dunkel"]];
const HAAR = [["#1d1512", "Schwarz"], ["#3a2018", "Dunkelbraun"], ["#6b4226", "Braun"], ["#a8692f", "Kupfer"], ["#d9b36c", "Blond"], ["#a9a49b", "Grau"]];
const KULISSE = [["cafe", "Café"], ["meer", "Strand und Meer"], ["umzug", "Umzug"], ["berg", "Berge mit Antrag"], ["fest", "Traubogen"]];
const TAG = [["glaeser", "Gläser"], ["ringe", "Ringe"], ["torte", "Torte"], ["teller", "Teller"], ["tanz", "Discokugel"]];
const INFO = [["herz", "Herz"], ["kleidung", "Kleidung"], ["anreise", "Auto"], ["bett", "Bett"], ["geschenk", "Geschenk"], ["kinder", "Ballons"], ["kamera", "Kamera"]];
const werk = (l, i, n) => `<div class="werk"><button type="button" data-tu="hoch" data-l="${l}" data-i="${i}" aria-label="Nach oben"${i ? "" : " disabled"}>↑</button><button type="button" data-tu="runter" data-l="${l}" data-i="${i}" aria-label="Nach unten"${i < n - 1 ? "" : " disabled"}>↓</button><button type="button" data-tu="weg" data-l="${l}" data-i="${i}">Entfernen</button></div>`;
const liste = (l, f, knopf, max) => K[l].map((_, i) => `<div class="reihe">${f(`${l}.${i}`)}${werk(l, i, K[l].length)}</div>`).join("") + (K[l].length < max ? `<button class="btn line plus" type="button" data-tu="neu" data-l="${l}">${knopf}</button>` : "");
const person = (p, n) => `<fieldset><legend>Person ${n}</legend><div class="paarweise">${feld(p + ".vorname", "Vorname", 'maxlength="30"')}${feld(p + ".nachname", "Nachname", 'maxlength="40"')}
  ${wahl(p + ".figur.kleidung", "Kleidung der Figur", [["anzug", "Anzug"], ["kleid", "Kleid"]])}${wahl(p + ".figur.frisur", "Frisur", [["kurz", "Kurz"], ["lang", "Lang"], ["dutt", "Dutt"], ["locken", "Locken"], ["kopftuch", "Kopftuch"], ["glatze", "Glatze"]])}</div>
  ${toene(p + ".figur.haut", "Hautton", HAUT)}${toene(p + ".figur.haar", "Haarfarbe", HAAR)}${haken(p + ".figur.bart", "Bart")}${haken(p + ".figur.brille", "Brille")}</fieldset>`;

/* Schlüssel, Titel, Stelle in der Vorschau, Inhalt */
const TEILE = [
  ["namen", "Ihr zwei", "header", () => `<p>So heißt ihr auf der Einladung, und so sehen eure kleinen Figuren aus.</p>${person("person1", 1)}${person("person2", 2)}`],
  ["farbe", "Farbwelt", "header", () => `<div class="wahl" role="radiogroup" aria-label="Farbwelt">${S.farben.map(f => `<label><input type="radio" name="farbe" data-p="farbe" value="${f.id}"${K.farbe === f.id ? " checked" : ""}><span><b style="display:flex">${f.farben.map(c => `<i style="background:${c}"></i>`).join("")}</b>${f.name}</span></label>`).join("")}</div>`],
  ["wann", "Datum und Ort", ".termin", () => `<div class="paarweise">${feld("beginn", "Beginn", 'type="datetime-local"')}${feld("ende", "Ende ungefähr", 'type="datetime-local"')}</div>${feld("ort.name", "Name des Ortes", 'maxlength="80" placeholder="Gut Rosenhain"')}${feld("ort.adresse", "Adresse", 'maxlength="160" placeholder="Straße, PLZ und Ort"')}${lang("ort.hinweis", "Parken und Anfahrt", 2, 400)}`],
  ["text", "Begrüßung", "#gruesse", () => lang("text", "Euer Einladungstext", 6)],
  ["geschichte", "Eure Geschichte", "#geschichte", () => `<p>Jede Station wird zu einer Szene, durch die eure Figuren laufen. Drei bis fünf sind ideal. Ohne Stationen entfällt der Bereich.</p>${liste("geschichte", p => `<div class="paarweise">${feld(p + ".0", "Jahr oder Datum", 'maxlength="20"')}${wahl(p + ".3", "Szene", KULISSE)}</div>${feld(p + ".1", "Titel", 'maxlength="60"')}${lang(p + ".2", "Was ist passiert?", 2, 220)}`, "Station hinzufügen", 7)}`],
  ["fotos", "Fotos", "#fotos", () => `<p>Bis zu 16 Bilder. Sie werden automatisch verkleinert. Hochformat passt am besten.</p><div class="fotos">${K.fotos.map((f, i) => `<div class="reihe"><img src="../${esc(f[0])}" alt="">${feld(`fotos.${i}.1`, "Was ist zu sehen?", 'maxlength="160"')}${werk("fotos", i, K.fotos.length)}</div>`).join("")}</div>${K.fotos.length < 16 ? `<input type="file" id="datei" accept="image/*" multiple hidden><button class="btn line plus" type="button" id="hoch">Fotos auswählen</button>` : ""}`],
  ["ablauf", "Tagesablauf", "#ablauf", () => liste("ablauf", p => `<div class="paarweise">${feld(p + ".0", "Uhrzeit", 'maxlength="20" placeholder="14:00"')}${wahl(p + ".3", "Bild", TAG)}</div>${feld(p + ".1", "Was passiert", 'maxlength="60"')}${feld(p + ".2", "Kurzer Zusatz", 'maxlength="160"')}`, "Programmpunkt hinzufügen", 12)],
  ["infos", "Gut zu wissen", "#infos", () => liste("infos", p => `<div class="paarweise">${feld(p + ".0", "Überschrift", 'maxlength="60" placeholder="Übernachten"')}${wahl(p + ".3", "Bild", INFO)}</div>${lang(p + ".1", "Text", 3, 500)}${lies(p + ".3") === "kleidung" ? `<p class="frage">Farben als Orientierung</p><div class="farbig">${lies(p + ".2").map((_, n) => `<input type="color" data-p="${p}.2.${n}" value="${lies(`${p}.2.${n}`)}" aria-label="Farbe ${n + 1}">`).join("")}<span class="werk" style="margin:0"><button type="button" data-tu="farbe" data-l="${p}.2"${lies(p + ".2").length < 6 ? "" : " disabled"}>Farbe dazu</button>${lies(p + ".2").length ? `<button type="button" data-tu="farbeweg" data-l="${p}.2">Letzte weg</button>` : ""}</span></div>` : ""}`, "Hinweis hinzufügen", 10)],
  ["antwort", "Antworten der Gäste", "#antwort", () => `<div class="paarweise">${feld("rsvp.bis", "Antwort bis", 'type="date"')}${feld("rsvp.maxPersonen", "Höchstens Personen beim allgemeinen Link", 'type="number" min="1" max="20" inputmode="numeric"')}</div><div><label for="menueT">Menüs zur Auswahl, eines pro Zeile</label><textarea id="menueT" rows="5">${esc(K.rsvp.menue.join("\n"))}</textarea></div><p class="klein2">Ohne Menüs entfällt die Auswahl. Für persönliche Links legt ihr die Plätze bei den Gästen fest.</p>`],
  ["mehr", "Musik und Impressum", "footer", () => `${haken("musik", "Klaviermusik beim Öffnen des Umschlags (Pachelbel, Kanon in D)")}${lang("danke", "Text nach der Hochzeit", 3)}<fieldset><legend>Kontakt</legend><p class="klein2">Steht öffentlich unter „Impressum und Datenschutz“, damit Gäste wissen, wer ihre Angaben bekommt.</p><div class="paarweise">${feld("kontakt.name", "Name", 'maxlength="120" autocomplete="name"')}${feld("kontakt.email", "E-Mail", 'type="email" maxlength="200" autocomplete="email"')}${feld("kontakt.strasse", "Straße und Hausnummer", 'maxlength="120" autocomplete="street-address"')}${feld("kontakt.ort", "PLZ und Ort", 'maxlength="120"')}</div></fieldset>`],
];
const NEU = { geschichte: () => ["", "", "", KULISSE[K.geschichte.length % 5][0]], ablauf: () => ["", "", "", "glaeser"], infos: () => ["", "", [], "herz"] };
const male = () => $("teile").innerHTML = TEILE.map(([k, t, , f]) => `<details data-k="${k}"${k === offen ? " open" : ""}><summary>${t}</summary><div class="inh">${f()}</div></details>`).join("");
const maleTeil = k => { $("teile").querySelector(`[data-k=${k}] .inh`).innerHTML = TEILE.find(t => t[0] === k)[3](); };

/* ---------- Lage: fehlt noch etwas, bezahlt, online ---------- */
const lage = () => {
  const stand = S.online ? S.geaendert ? "Änderungen sind noch nicht veröffentlicht" : "Online, alles aktuell" : "Entwurf, noch nicht online";
  $("stand").textContent = geaendert !== gesichert ? "Wird gespeichert" : `Gespeichert. ${stand}.`;
  $("paar").textContent = `${K.person1.vorname || "Name"} & ${K.person2.vorname || "Name"}`;
  $("los").textContent = S.online && (S.bezahlt || S.eigene) ? "Änderungen veröffentlichen" : "Veröffentlichen";
  $("los").disabled = !S.bezahlt || S.fehlt.length > 0 || (S.online && !S.geaendert) || geaendert !== gesichert;
  const adresse = new URL("../", location.href).href, teile = [];
  if (S.fehlt.length) teile.push(`<div class="karteL"><h2>${S.eigene || S.bezahlt ? "Bis zum Veröffentlichen fehlt noch" : "Das fehlt noch"}</h2><ul>${S.fehlt.map(f => `<li>${esc(f)}</li>`).join("")}</ul></div>`);
  if (!S.bezahlt) teile.push(`<div class="karteL"><h2>${!S.anzahlung ? `Freischalten für einmalig ${S.preis} €` : S.anzahlungDa ? `Noch ${S.offen} € bis zur Freischaltung` : `Anzahlung von ${S.anzahlung} €`}</h2>${S.anzahlung ? `<p>Gesamtpreis ${S.preis} €. ${S.anzahlungDa ? `Eure Anzahlung von ${S.anzahlung} € ist da, ${S.offen} € sind noch offen.` : `Nach der Anzahlung bleiben ${S.preis - S.anzahlung} € bis zur Freischaltung.`}</p>` : ""}<p>Gestalten und Gäste eintragen könnt ihr sofort. Nach der Freischaltung geht eure Einladung online und ihr könnt sie verschicken.</p>${S.zahlungslink
    ? `<p class="tasten"><a class="btn" target="_blank" rel="noopener" href="${esc(S.zahlungslink + (/^https:\/\/buy\.stripe\.com\//.test(S.zahlungslink) ? (S.zahlungslink.includes("?") ? "&" : "?") + "client_reference_id=" + S.slug : ""))}">Jetzt bezahlen</a></p><p class="klein2">Gebt bei der Zahlung „${esc(S.slug)}“ an. ${S.anzahlung && !S.anzahlungDa ? "Wir vermerken eure Anzahlung nach Zahlungseingang." : "Wir schalten euch nach Zahlungseingang frei."}</p>`
    : `<p class="klein2">Meldet euch dafür bei ${esc(S.anbieter.name || "eurem Anbieter")}${S.anbieter.email ? `: <a href="mailto:${esc(S.anbieter.email)}">${esc(S.anbieter.email)}</a>` : ""}.</p>`}</div>`);
  else if (S.online && !S.eigene) teile.push(`<div class="karteL"><h2>Eure Einladung ist online</h2><p><code>${esc(adresse)}</code></p><p class="tasten"><a class="btn" href="../verwaltung/">Gäste einladen</a><button class="btn line" type="button" id="aus">Offline nehmen</button></p></div>`);
  const h = teile.join(""); if (lage.h !== h) $("lage").innerHTML = lage.h = h;
};

/* ---------- Speichern und Vorschau ---------- */
const bild = $("bild"); let ort = 0;
const schau = ziel => {
  const w = bild.contentWindow; let y = 0; try { y = w.scrollY; } catch {}
  const n = ++ort; bild.onload = () => { if (n !== ort) return; ziel ? zeig(ziel, "instant") : bild.contentWindow.scrollTo({ top: y, behavior: "instant" }); };
  if (bild.src) w.location.reload(); else bild.src = "../?vorschau=1";
};
const zeig = (s, art = "smooth") => { try { const e = bild.contentDocument.querySelector(s); (e?.closest("section:not([hidden])") || e)?.scrollIntoView({ behavior: art, block: "start" }); } catch {} };
const sichern = async () => {
  clearTimeout(uhr);
  if (laeuft) { await laeuft; return sichern(); }
  if (geaendert === gesichert) return true;
  const n = geaendert; let gut = false;
  await (laeuft = api("entwurf", { konfig: K }).then(r => { gesichert = n; S.fehlt = r.fehlt; S.geaendert = true; gut = true; lage(); schau(); }, x => { toast(x.message); $("stand").textContent = "Nicht gespeichert. Neuer Versuch gleich."; uhr = setTimeout(sichern, 5000); }));
  laeuft = null; return gut;
};
const merke = (warte = 900) => { geaendert++; lage(); clearTimeout(uhr); uhr = setTimeout(sichern, warte); };
addEventListener("beforeunload", e => { if (geaendert !== gesichert) e.preventDefault(); });

$("teile").addEventListener("input", e => {
  const f = e.target;
  if (f.id === "menueT") { K.rsvp.menue = f.value.split("\n").map(s => s.trim()).filter(Boolean); return merke(); }
  const p = f.dataset.p; if (!p) return;
  setze(p, f.type === "checkbox" ? f.checked : f.value); merke(["radio", "checkbox", "select-one"].includes(f.type) ? 150 : 900);
  if (/^infos\.\d+\.3$/.test(p)) { maleTeil("infos"); $(id(p)).focus(); }
});
$("teile").addEventListener("toggle", e => { if (!e.target.open || e.target.dataset.k === offen) return; offen = e.target.dataset.k; document.querySelectorAll("details[open]").forEach(d => { if (d !== e.target) d.open = false; }); e.target.scrollIntoView({ block: "nearest" }); zeig(TEILE.find(t => t[0] === offen)[2]); }, true);
$("teile").addEventListener("click", e => {
  const b = e.target.closest("[data-tu]"); if (e.target.id === "hoch") return $("datei").click(); if (!b) return;
  const { tu, l } = b.dataset, i = +b.dataset.i, a = lies(l);
  if (tu === "neu") a.push(NEU[l]()); else if (tu === "weg") a.splice(i, 1); else if (tu === "farbe") a.push("#cdd0b1"); else if (tu === "farbeweg") a.pop();
  else { const j = i + (tu === "hoch" ? -1 : 1); [a[i], a[j]] = [a[j], a[i]]; }
  maleTeil(l.split(".")[0]); if (tu === "neu") $(id(`${l}.${a.length - 1}.0`))?.focus();
  if (tu !== "neu") merke(200);
});

/* Fotos im Browser verkleinern. Dabei fallen auch Aufnahmeort und Kameradaten weg. */
const klein = async datei => {
  const b = await createImageBitmap(datei, { imageOrientation: "from-image" }), k = Math.min(1, 1400 / Math.max(b.width, b.height)), c = document.createElement("canvas");
  c.width = Math.round(b.width * k); c.height = Math.round(b.height * k); const x = c.getContext("2d"); x.fillStyle = "#fff"; x.fillRect(0, 0, c.width, c.height); x.drawImage(b, 0, 0, c.width, c.height);
  return c.toDataURL("image/jpeg", .8).split(",")[1];
};
$("teile").addEventListener("change", async e => {
  if (e.target.id !== "datei") return;
  const l = [...e.target.files].slice(0, 16 - K.fotos.length); let n = 0; $("hoch").disabled = true;
  for (const d of l) { $("hoch").textContent = `Foto ${++n} von ${l.length} wird geladen`; try { K.fotos.push([(await api("bild", { daten: await klein(d) })).url, ""]); merke(1500); } catch (x) { toast(`${d.name}: ${x.name === "InvalidStateError" ? "Dieses Format kann euer Browser nicht lesen." : x.message}`); } }
  maleTeil("fotos"); merke(100);
});

/* ---------- Veröffentlichen ---------- */
$("los").onclick = async () => {
  $("los").disabled = true;
  try { if (await sichern()) { await api("veroeffentlichen", {}); const erst = !S.online; S = await api("konfig"); toast(erst ? "Eure Einladung ist online" : "Änderungen sind online"); } } catch (x) { toast(x.message); }
  lage();
};
$("lage").onclick = async e => { if (e.target.id !== "aus" || !confirm("Einladung offline nehmen? Gäste sehen sie dann nicht mehr, Antworten bleiben gespeichert.")) return; try { await api("offline", {}); S = await api("konfig"); lage(); } catch (x) { toast(x.message); } };
const ansicht = b => { document.body.classList.toggle("zeig", b); $("rBild").setAttribute("aria-pressed", b); $("rForm").setAttribute("aria-pressed", !b); if (b) zeig(TEILE.find(t => t[0] === offen)[2], "instant"); };
$("rBild").onclick = () => ansicht(true); $("rForm").onclick = () => ansicht(false);

api("konfig").then(s => {
  S = s; K = s.konfig; K.beginn = K.beginn.slice(0, 16); K.ende = K.ende.slice(0, 16);
  K.infos = K.infos.map(([t, d, ...m]) => [t, d, m.find(Array.isArray) || [], m.find(x => typeof x === "string") || "herz"]);
  male(); lage(); schau();
}).catch(x => $("stand").textContent = x.message);
}
