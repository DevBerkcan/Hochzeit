{
const C = window.EINLADUNG, $ = id => document.getElementById(id);
const esc = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const p1 = C.person1.vorname, p2 = C.person2.vorname, MENUE = C.rsvp.menue || [];
document.querySelectorAll(".paar").forEach(e => e.textContent = `${p1} & ${p2}`);
const basis = new URL(C.adresse ? C.adresse.replace(/\/*$/, "/") : "../", location.href).href;
let G = [], mailGeht = false, istDemo = false, filter = "alle", offenId = 0, neuesPw = false;

let api = async (a, daten) => {
  const r = await fetch(`../api.php?a=${a}`, daten ? { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(daten), keepalive: a === "verschickt" } : {});
  const j = await r.json().catch(() => ({ fehler: "Der Server antwortet nicht richtig. Bitte ladet die Seite neu." }));
  if (!r.ok || j.fehler) throw Object.assign(new Error(j.fehler || "Unbekannter Fehler"), { code: r.status, demo: j.demo });
  return j;
};
const toast = t => { const e = $("toast"); e.textContent = t; e.classList.add("an"); clearTimeout(toast.t); toast.t = setTimeout(() => e.classList.remove("an"), 3500); };

if (C.farbe && C.farbe !== "olive") { document.querySelector("link[rel=stylesheet]").href = `../farben/${C.farbe}/verwaltung.css`; $("symbol").href = `../farben/${C.farbe}/symbol.svg`; }

/* Ohne verbundenen Webspace: erfundene Gäste zeigen */
const demo = () => { const s = document.createElement("script"); s.src = "demo.js"; s.onload = () => { api = window.API; istDemo = true; $("demo").hidden = false; $("csv").hidden = $("logout").hidden = true; laden(); }; document.body.append(s); };

/* Anmeldung */
const tor = neu => {
  neuesPw = neu; $("app").hidden = true; $("tor").hidden = false;
  document.querySelectorAll("dialog[open]").forEach(d => d.close());
  $("torText").textContent = neu ? "Wählt jetzt euer eigenes Passwort mit mindestens 10 Zeichen." : "Meldet euch an, um eure Gästeliste zu sehen.";
  $("pwL").textContent = neu ? "Neues Passwort" : "Passwort";
  $("pw").autocomplete = neu ? "new-password" : "current-password"; $("pw").value = ""; $("pw").focus();
};
const laden = async () => {
  try { const l = await api("liste"); G = l.gaeste; mailGeht = l.mail; $("tor").hidden = true; if (C.knapp) return location.reload(); $("app").hidden = false; $("offline").hidden = l.online !== false; $("zumStudio").hidden = l.online === undefined; zeichne(); }
  catch (e) { if (e.demo) return demo(); if (e.code === 401 || e.code === 409) tor(e.code === 409); else { if ($("app").hidden) tor(false); $("torErr").textContent = e.message; toast(e.message); } }
};
$("login").onsubmit = async e => {
  e.preventDefault(); $("torErr").textContent = "";
  try {
    const r = await api(neuesPw ? "passwort" : "login", { passwort: $("pw").value });
    if (r.neu) tor(true); else if (neuesPw && zugang) location.href = "../studio/"; else if (zurueck) location.href = "../studio/"; else { await laden(); $("pw").value = ""; }
  } catch (x) { $("torErr").textContent = x.message; }
};
$("logout").onclick = async () => {
  try { await api("logout", {}); G = []; tor(false); } catch (x) { toast(x.message); }
};

/* Links */
const link = g => `${basis}?e=${g.token}`;
const tel = t => { const s = t.replace(/[^\d+]/g, ""); return s.startsWith("+") ? s.slice(1) : s.startsWith("00") ? s.slice(2) : s.startsWith("0") ? "49" + s.slice(1) : s; };
const frist = !C.rsvp.bis ? "" : new Date(C.rsvp.bis + "T12:00:00Z").toLocaleDateString("de-DE", { day: "numeric", month: "long" }), bisZum = frist && ` bis zum ${frist}`; // leer, solange das Datum offen ist
const text = g => (g.verschickt
  ? `Hallo ${g.name}, wir planen gerade unsere Feier und freuen uns über eure Antwort${bisZum}: ${link(g)}`
  : `Hallo ${g.name}, wir heiraten! Hier ist eure persönliche Einladung: ${link(g)}`) + `\n\n${p1} & ${p2}`;
const wa = g => `https://wa.me/${tel(g.telefon)}?text=${encodeURIComponent(text(g))}`;
const sms = g => `sms:${g.telefon ? "+" + tel(g.telefon) : ""}?&body=${encodeURIComponent(text(g))}`;
const betreff = alt => alt ? `Kommt ihr? Die Hochzeit von ${p1} & ${p2}` : `${p1} & ${p2} heiraten`;
const mailText = alt => alt ? `wir planen gerade unsere Feier und freuen uns über eure Antwort${bisZum}.` : `wir heiraten, und ihr sollt dabei sein! Eure persönliche Einladung wartet in einem kleinen Umschlag auf euch. Antwortet uns dort bitte${bisZum}.`;
const mailto = g => `mailto:${encodeURIComponent(g.email).replace("%40", "@")}?subject=${encodeURIComponent(betreff(g.verschickt))}&body=${encodeURIComponent(text(g).replace(/\n/g, "\r\n"))}`;
const sende = (g, t) => api("mail", { id: g.id, basis, paar: `${p1} & ${p2}`, betreff: betreff(g.verschickt), text: t });

/* Anzeige */
const S = [["Zusage", "Zusagen"], ["Absage", "Absagen"], ["offen", "Offen"]];
const summe = (l, f) => l.reduce((n, g) => n + +f(g), 0);
const info = g => g.status === "Zusage" ? `${g.personen} von ${g.max} Plätzen` : g.status === "Absage" ? "" :
  `${g.max} ${+g.max === 1 ? "Platz" : "Plätze"}`;
/* Wie weit ist die Einladung gekommen? */
const tag = d => new Date(d).toLocaleDateString("de-DE", { day: "numeric", month: "numeric", timeZone: "Europe/Berlin" });
const WEG = { WhatsApp: "per WhatsApp", SMS: "per SMS", "E-Mail": "per E-Mail", Karte: "mit Karte", "Persönlich": "persönlich" };
const spur = g => {
  const s = [];
  if (g.verschickt) s.push(`Eingeladen am ${tag(g.verschickt)} ${WEG[g.kanal] || ""}`.trim() + (g.erinnert ? `, erinnert am ${tag(g.erinnert)}` : ""));
  else if (+g.eingeladen) s.push("Noch nicht eingeladen");
  if (g.geoeffnet) s.push(`<b>Umschlag geöffnet am ${tag(g.geoeffnet)}</b>`);
  else if (g.angesehen) s.push(`<b>Link geöffnet am ${tag(g.angesehen)}</b>, Umschlag noch zu`);
  else if (g.verschickt && g.status === "offen") s.push("Noch nicht geöffnet");
  if (+g.aufrufe) s.push(`${+g.aufrufe} ${+g.aufrufe === 1 ? "Besuch" : "Besuche"}${+g.aufrufe > 1 ? `, zuletzt am ${tag(g.zuletzt)}` : ""}`);
  return s.join("<br>");
};
const FILTER = { alle: () => true, Zusage: g => g.status === "Zusage", Absage: g => g.status === "Absage", offen: g => g.status === "offen",
  neu: g => +g.eingeladen && !g.verschickt && g.status === "offen", zu: g => g.verschickt && !g.angesehen && g.status === "offen" };
const zeile = g => {
  const m = (g.menue || []).filter(Boolean);
  const det = [m.length && esc(m.join(", ")), g.essen && esc(g.essen), g.song && `Lied: ${esc(g.song)}`, g.nachricht && `<q>${esc(g.nachricht)}</q>`, g.notiz && `Notiz: ${esc(g.notiz)}`].filter(Boolean);
  return `<li data-id="${+g.id}"><div><h3>${esc(g.name)}</h3><span class="tag ${esc(g.status)}">${g.status === "offen" ? "Offen" : esc(g.status)}</span><span class="klein">${info(g)}${+g.eingeladen ? "" : " (allgemeiner Link)"}</span><p class="spur">${spur(g)}</p></div>
<div class="det">${det.join("<br>")}</div>
<div class="akt">${g.status === "offen" ? `<button type="button" class="voll" data-w>${g.verschickt ? "Erinnern" : "Einladen"}</button>` : ""}<button type="button" data-k>Link kopieren</button><button type="button" data-e>Bearbeiten</button></div></li>`;
};
const zeichne = () => {
  const von = s => G.filter(g => g.status === s), ja = von("Zusage"), kommen = summe(ja, g => g.personen);
  $("zahlen").innerHTML = [[kommen, kommen === 1 ? "Person kommt" : "Personen kommen"], [ja.length, "Zusagen"], [von("Absage").length, "Absagen"], [von("offen").length, `offen, bis zu ${summe(von("offen"), g => g.max)} Personen`], [G.filter(g => g.angesehen).length, "haben die Einladung geöffnet"]].map(([n, t]) => `<div><b>${n}</b>${t}</div>`).join("");
  $("balken").innerHTML = S.map(([s]) => `<i class="${s}" style="width:${G.length ? von(s).length / G.length * 100 : 0}%"></i>`).join("");
  $("balken").setAttribute("aria-label", S.map(([s, t]) => `${t}: ${von(s).length}`).join(", "));
  $("filter").innerHTML = [["alle", "Alle"], ...S, ["neu", "Nicht eingeladen"], ["zu", "Nicht geöffnet"]].map(([s, t]) => `<button type="button" data-f="${s}" aria-pressed="${s === filter}">${t} ${G.filter(FILTER[s]).length}</button>`).join("");
  const q = $("suche").value.trim().toLocaleLowerCase("de");
  const l = G.filter(g => FILTER[filter](g) && (g.name + " " + g.notiz).toLocaleLowerCase("de").includes(q));
  $("gaeste").innerHTML = l.map(zeile).join("") || (G.length ? `<li class="leer">Kein Gast passt zu dieser Auswahl.</li>` : `<li class="leer"><h2>Eure Liste ist noch leer</h2><p>Fügt eure Gästeliste ein oder legt den ersten Gast an. Jeder Eintrag bekommt einen persönlichen Link zur Einladung.</p></li>`);

  const n = reihe().length;
  $("serie").hidden = n < 2; $("serie").textContent = `${n} Gäste der Reihe nach ${erinnern() ? "erinnern" : "einladen"}`;
  const z = {};
  ja.forEach(g => { for (let i = 0; i < g.personen; i++) { const k = g.menue?.[i] || "Ohne Angabe"; z[k] = (z[k] || 0) + 1; } });
  const ml = Object.entries(z).sort((a, b) => (a[0] === "Ohne Angabe") - (b[0] === "Ohne Angabe") || b[1] - a[1]), top = Math.max(1, ...ml.map(x => x[1]));
  const al = ja.filter(g => g.essen), so = ja.filter(g => g.song);
  $("kueche").hidden = !ja.length;
  $("kueche").innerHTML = `<div><h2>Für das Catering</h2><ul>${ml.map(([k, n]) => `<li class="mb"><span>${esc(k)}</span><i style="width:${n / top * 100}%"></i><b>${n}</b></li>`).join("")}</ul></div>` +
    (al.length ? `<div><h2>Allergien und Wünsche</h2><ul>${al.map(g => `<li><strong>${esc(g.name)}:</strong> ${esc(g.essen)}</li>`).join("")}</ul></div>` : "") +
    (so.length ? `<div><h2>Liedwünsche</h2><ul>${so.map(g => `<li>${esc(g.song)}</li>`).join("")}</ul></div>` : "");
};
$("suche").oninput = zeichne;
$("filter").onclick = e => { const b = e.target.closest("button"); if (b) { filter = b.dataset.f; zeichne(); $("filter").querySelector(`[data-f="${filter}"]`).focus(); } };
$("gaeste").onclick = async e => {
  const li = e.target.closest("[data-id]"); if (!li) return;
  const g = G.find(x => +x.id === +li.dataset.id);
  if (e.target.closest("[data-e]")) oeffne(g);
  else if (e.target.closest("[data-k]")) {
    try { await navigator.clipboard.writeText(link(g)); toast(`Link für ${g.name} kopiert`); } catch { toast(link(g)); }
  } else if (e.target.closest("[data-w]")) einladen(g);
};

/* Einen Gast einladen: WhatsApp, SMS, E-Mail, Karte oder persönlich. Im Serienmodus folgt danach der nächste. */
let wer = null, serie = null, beschaeftigt = false;
const erinnern = () => filter === "zu" || filter === "offen";
const reihe = () => G.filter(erinnern() ? g => g.verschickt && FILTER[filter](g) : FILTER.neu);
const einladen = g => {
  wer = g; $("einErr").textContent = "";
  $("einT").textContent = `${g.name} ${g.verschickt ? "erinnern" : "einladen"}`; $("einSpur").innerHTML = spur(g);
  const w = (tag, k, t, d) => `<${tag} data-weg="${k}"><strong>${t}</strong><span>${esc(d)}</span></${tag.split(" ")[0]}>`;
  $("wege").innerHTML = w(`a target="_blank" rel="noopener" href="${esc(wa(g))}"`, "WhatsApp", "WhatsApp", g.telefon ? `Nachricht an ${g.telefon}` : "Kontakt in WhatsApp auswählen") +
    w(`a href="${esc(sms(g))}"`, "SMS", "SMS", g.telefon ? `Nachricht an ${g.telefon}` : "Nummer im Handy auswählen") +
    (!g.email ? serie ? "" : w('button type="button"', "adresse", "E-Mail", "Adresse fehlt noch, jetzt eintragen") : mailGeht ? w('button type="button"', "senden", "E-Mail jetzt senden", `Geht direkt an ${g.email}`) : w(`a href="${esc(mailto(g))}"`, "E-Mail", "E-Mail", `Öffnet euer Mailprogramm für ${g.email}`)) +
    (serie ? "" : w('button type="button"', "druck", "Karte drucken", "Mit Namen und eigenem QR-Code")) +
    w('button type="button"', "Persönlich", g.verschickt ? "Persönlich erinnert" : "Persönlich eingeladen", "Am Telefon oder beim Treffen, nur eintragen");
  $("einStand").hidden = $("einWeiter").hidden = !serie; $("einZu").textContent = serie ? "Beenden" : "Schließen";
  if (serie) $("einStand").textContent = `${serie.nr + 1} von ${serie.ids.length}`;
  const v = serie?.vorher; $("einZuletzt").hidden = !v;
  if (v) $("einZuletzt").firstElementChild.textContent = `${v.name} ist als ${v.verschickt ? "erinnert" : "eingeladen"} eingetragen.`;
  if (!$("ein").open) $("ein").showModal();
  $("ein").scrollTop = 0;
};
const naechster = () => {
  while (++serie.nr < serie.ids.length) { const g = G.find(x => +x.id === serie.ids[serie.nr]); if (g && g.status === "offen") return einladen(g); }
  const { fertig, vorher } = serie;
  if (vorher) { // letzter Gast: Rückgängig bleibt noch möglich
    serie.nr = serie.ids.length; $("einT").textContent = "Alle durch"; $("einSpur").textContent = `${fertig} ${fertig === 1 ? "Gast" : "Gäste"} in dieser Runde eingetragen.`;
    $("wege").innerHTML = $("einErr").textContent = ""; $("einStand").hidden = $("einWeiter").hidden = true; $("einZu").textContent = "Fertig"; $("einZuletzt").hidden = false;
    $("einZuletzt").firstElementChild.textContent = `${vorher.name} ist als ${vorher.verschickt ? "erinnert" : "eingeladen"} eingetragen.`;
  } else $("ein").close();
};
$("serie").onclick = () => { serie = { ids: reihe().map(g => +g.id), nr: -1, fertig: 0, vorher: null }; naechster(); };
$("einWeiter").onclick = () => { if (!beschaeftigt) { serie.vorher = null; naechster(); } };
$("ein").onclose = () => serie = null;
$("einZurueck").onclick = async () => {
  if (beschaeftigt) return; beschaeftigt = true;
  const v = serie.vorher;
  try { await api("zurueck", { id: v.id, neu: !v.verschickt, erinnert: v.erinnert }); await laden(); if (serie) { serie.vorher = null; serie.fertig--; serie.nr = serie.ids.indexOf(+v.id) - 1; naechster(); } }
  catch (x) { $("einErr").textContent = x.message; }
  beschaeftigt = false;
};
$("wege").onclick = async e => {
  const b = e.target.closest("[data-weg]"); if (!b) return;
  if (beschaeftigt) { e.preventDefault(); return; }
  const k = b.dataset.weg, g = wer;
  if (k === "adresse") { $("ein").close(); oeffne(g); $("eMail").focus(); return; }
  if (k === "druck") { $("ein").close(); kartenAuf(g); return; }
  beschaeftigt = true;
  try {
    if (k === "senden") { await sende(g, mailText(g.verschickt)); toast(istDemo ? "Vorschau: Es wurde nichts gesendet" : `E-Mail an ${g.email} übergeben`); }
    else await api("verschickt", { ids: [g.id], kanal: k });
    await laden();
    if (serie) { serie.vorher = k === "senden" ? null : g; serie.fertig++; naechster(); } else $("ein").close();
  } catch (x) { $("einErr").textContent = x.message; }
  beschaeftigt = false;
};

/* Karten mit QR-Code */
const auswahl = (sel, l) => { sel.innerHTML = l.map(([k, t, g]) => `<option value="${k}">${t} (${g.length})</option>`).join(""); };
let kGruppen = {};
const qr = t => { const q = qrcode(0, "M"); q.addData(t); q.make(); const n = q.getModuleCount(); let d = ""; for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) if (q.isDark(y, x)) d += `M${x} ${y}h1v1h-1z`; return `<svg class="qr" viewBox="-4 -4 ${n + 8} ${n + 8}" shape-rendering="crispEdges"><path fill="#f8f8f3" d="M-4-4h${n + 8}v${n + 8}h-${n + 8}z"/><path fill="#262b14" d="${d}"/></svg>`; };
const feier = new Date(C.beginn), Z = { timeZone: "Europe/Berlin" };
const karte = g => `<div class="karte"><img src="${C.farbe && C.farbe !== "olive" ? `../farben/${C.farbe}/` : ""}karte.svg" alt=""><div class="inhalt"><p class="fuer${g.name.length > 26 ? " lang" : ""}">Für ${esc(g.name)}</p><p>Wir heiraten</p><p class="namen">${esc(p1)}<i>&amp;</i>${esc(p2)}</p><p>${!C.beginn ? "Datum folgt" : `${feier.toLocaleDateString("de-DE", { ...Z, weekday: "long", day: "numeric", month: "long", year: "numeric" })}<br>${feier.toLocaleTimeString("de-DE", { ...Z, hour: "2-digit", minute: "2-digit" })} Uhr, ${esc(C.ort.name)}`}</p>${qr(link(g))}<p class="scan">Mit der Handykamera scannen und${bisZum} antworten</p><p class="url">${esc(link(g).replace(/^https?:\/\//, ""))}</p>${istDemo ? '<p class="muster">Muster</p>' : ""}</div></div>`;
const kWahl = () => kGruppen[$("karWer").value] || [];
const kZeige = () => { const l = kWahl(); $("karBild").innerHTML = l.length ? karte(l[0]) : "<p>Hier gibt es gerade keine Gäste.</p>"; $("karDruck").disabled = !l.length; $("karDruck").textContent = l.length === 1 ? "Karte drucken" : `${l.length} Karten drucken`; };
const kartenAuf = g => {
  const da = G.filter(x => +x.eingeladen);
  const l = [...(g ? [["einer", esc(g.name), [g]]] : []), ["neu", "Noch nicht eingeladen", da.filter(FILTER.neu)], ["offen", "Alle ohne Antwort", da.filter(FILTER.offen)], ["alle", "Alle Gäste", da]];
  kGruppen = Object.fromEntries(l.map(([k, , x]) => [k, x])); auswahl($("karWer"), l);
  if (!g && !kGruppen.neu.length) $("karWer").value = "alle";
  $("karZiel").textContent = `Ziel der QR-Codes: ${basis} (muss vor dem Druck endgültig sein)`;
  $("karMerk").checked = false; $("karErr").textContent = ""; kZeige(); $("karten").showModal();
};
$("kartenAuf").onclick = () => kartenAuf();
$("karWer").onchange = kZeige;
$("karF").onsubmit = async e => {
  e.preventDefault(); const l = kWahl(), a6 = $("karWie").value === "a6", n = a6 ? 1 : 4;
  let s = ""; for (let i = 0; i < l.length; i += n) s += `<div class="blatt ${a6 ? "a6" : "a4"}">${l.slice(i, i + n).map(karte).join("")}</div>`;
  $("druck").innerHTML = `<style>@page{size:${a6 ? "105mm 148mm" : "A4 portrait"};margin:0}</style>${s}`;
  await Promise.all([document.fonts.ready, ...[...$("druck").querySelectorAll("img")].map(i => i.decode().catch(() => {}))]);
  print();
  if ($("karMerk").checked) try { await api("verschickt", { ids: l.map(g => g.id), kanal: "Karte" }); $("karten").close(); await laden(); } catch (x) { $("karErr").textContent = x.message; }
};

/* E-Mails an mehrere */
let mGruppen = {};
const mZeige = () => { const k = $("maiWer").value, l = mGruppen[k]; $("maiText").value = mailText(k === "alt"); $("maiLos").disabled = !mailGeht || !l.length; $("maiLos").textContent = l.length === 1 ? "1 E-Mail senden" : `${l.length} E-Mails senden`; };
$("mailsAuf").onclick = () => {
  const mit = G.filter(g => g.email && +g.eingeladen), l = [["neu", "Noch nicht eingeladen", mit.filter(FILTER.neu)], ["alt", "Erinnerung an alle ohne Antwort", mit.filter(g => g.verschickt && g.status === "offen")]];
  mGruppen = Object.fromEntries(l.map(([k, , x]) => [k, x])); auswahl($("maiWer"), l);
  const ohne = G.filter(g => FILTER.neu(g) && !g.email).length;
  $("maiInfo").textContent = !mailGeht ? "Der automatische Versand ist noch nicht eingerichtet. Dafür braucht ihr ein eigenes Postfach, siehe README. Einzelne E-Mails gehen schon jetzt über „Einladen“ mit eurem Mailprogramm." : `Jeder Gast bekommt eine eigene E-Mail mit persönlichem Link.${ohne ? ` ${ohne} ${ohne === 1 ? "Gast ist" : "Gäste sind"} noch nicht eingeladen und ohne E-Mail-Adresse.` : ""}`;
  $("maiErr").textContent = ""; mZeige(); $("mails").showModal();
};
$("maiWer").onchange = mZeige;
$("maiF").onsubmit = async e => {
  e.preventDefault(); const l = mGruppen[$("maiWer").value], t = $("maiText").value.trim(), schief = []; let n = 0, grund = "";
  if (!t) { $("maiErr").textContent = "Bitte schreibt eine kurze Nachricht."; return; }
  $("maiLos").disabled = true; $("maiErr").textContent = "";
  for (const g of l) {
    $("maiLos").textContent = `Sende ${++n} von ${l.length}`;
    try { await sende(g, t); } catch (x) { schief.push(g.name); grund = x.message; if (x.code === 401 || x.code === 429) { schief.push(...l.slice(n).map(y => y.name)); break; } }
  }
  await laden();
  if (schief.length) { $("maiErr").textContent = `Nicht gesendet an ${schief.join(", ")}. ${grund}`; $("maiLos").textContent = "Senden"; }
  else { $("mails").close(); toast(istDemo ? "Vorschau: Es wurde nichts gesendet" : `${n} ${n === 1 ? "E-Mail" : "E-Mails"} übergeben`); }
};

/* Bearbeiten */
const menueFelder = (alt = [...document.querySelectorAll("#eMenue select")].map(s => s.value)) => {
  const n = Math.max(1, Math.min(20, +$("ePers").value || 1));
  $("eMenue").innerHTML = !MENUE.length ? "" : Array.from({ length: n }, (_, i) => {
    const o = alt[i] && !MENUE.includes(alt[i]) ? [...MENUE, alt[i]] : MENUE;
    return `<label for="em${i}">Person ${i + 1}<select id="em${i}"><option value="">Keine Angabe</option>${o.map(m => `<option${m === alt[i] ? " selected" : ""}>${esc(m)}</option>`).join("")}</select></label>`;
  }).join("");
};
const oeffne = g => {
  offenId = g ? +g.id : 0; g ??= { name: "", max: 5, telefon: "", email: "", kanal: "", notiz: "", status: "offen", personen: 0, menue: [], essen: "", song: "", nachricht: "" };
  $("dlgT").textContent = offenId ? "Gast bearbeiten" : "Gast anlegen";
  for (const [i, k] of [["eName", "name"], ["eMax", "max"], ["eTel", "telefon"], ["eMail", "email"], ["eKanal", "kanal"], ["eNotiz", "notiz"], ["eStatus", "status"], ["eEssen", "essen"], ["eSong", "song"], ["eGruss", "nachricht"]]) $(i).value = g[k];
  $("ePers").value = +g.personen || Math.min(2, g.max); $("eZusage").hidden = g.status !== "Zusage"; $("eErr").textContent = "";
  $("eWeg").hidden = !offenId; $("eWeg").textContent = "Löschen"; menueFelder(g.menue || []); $("dlg").showModal();
};
$("neu").onclick = () => oeffne();
$("eStatus").onchange = () => $("eZusage").hidden = $("eStatus").value !== "Zusage";
$("ePers").oninput = () => menueFelder();
document.querySelectorAll("[data-zu]").forEach(b => b.onclick = () => b.closest("dialog").close());
$("edit").onsubmit = async e => {
  e.preventDefault(); $("eErr").textContent = "";
  const v = i => $(i).value.trim();
  if (!v("eName")) { $("eErr").textContent = "Bitte tragt einen Namen ein."; $("eName").focus(); return; }
  if (v("eStatus") === "Zusage" && +v("ePers") > +v("eMax")) { $("eErr").textContent = "Es kommen mehr Personen, als Plätze vergeben sind. Erhöht zuerst die Plätze."; return; }
  try {
    await api("speichern", { id: offenId, name: v("eName"), max: +v("eMax"), telefon: v("eTel"), email: v("eMail"), kanal: v("eKanal"), notiz: v("eNotiz"), antwort: v("eStatus"), personen: +v("ePers"), menue: [...document.querySelectorAll("#eMenue select")].map(s => s.value), essen: v("eEssen"), song: v("eSong"), nachricht: v("eGruss") });
    $("dlg").close(); await laden(); toast("Gespeichert");
  } catch (x) { $("eErr").textContent = x.message; }
};
$("eWeg").onclick = async () => {
  if ($("eWeg").textContent === "Löschen") { $("eWeg").textContent = "Wirklich löschen?"; return; }
  try { await api("loeschen", { id: offenId }); $("dlg").close(); await laden(); toast("Gelöscht"); } catch (x) { $("eErr").textContent = x.message; }
};

/* Liste einfügen */
$("liste").onclick = () => { $("impText").value = ""; $("impErr").textContent = ""; $("imp").showModal(); };
$("impF").onsubmit = async e => {
  e.preventDefault();
  const gaeste = $("impText").value.split("\n").map(z => z.split(/[;\t]/).map(s => s.trim())).filter(z => z[0]).map(z => { const email = z.find(x => x.includes("@")) || "", [name, max, telefon] = z.filter(x => x !== email || !x); return { name, max: parseInt(max) || 5, telefon: telefon || "", email }; }).filter(x => x.name);
  if (!gaeste.length) { $("impErr").textContent = "Bitte fügt mindestens einen Namen ein."; return; }
  if (gaeste.length > 500) { $("impErr").textContent = "Bitte höchstens 500 Einträge auf einmal einfügen."; return; }
  try { const r = await api("import", { gaeste }); $("imp").close(); await laden(); toast(`${r.anzahl} ${r.anzahl === 1 ? "Eintrag" : "Einträge"} angelegt`); } catch (x) { $("impErr").textContent = x.message; }
};
/* Zugangslink vom Anbieter: #zugang=… meldet einmalig an, danach wählt das Paar sein Passwort */
const zugang = /^#zugang=([0-9a-f]{32})$/.exec(location.hash)?.[1], zurueck = location.hash === "#studio";
if (zugang) {
  history.replaceState(null, "", location.pathname);
  api("login", { passwort: zugang }).then(() => tor(true), x => { tor(false); $("torErr").textContent = x.code === 401 ? "Dieser Zugangslink wurde schon benutzt. Meldet euch mit eurem Passwort an oder lasst euch einen neuen schicken." : x.message; });
} else laden();
}
