{
const C = window.EINLADUNG, $ = id => document.getElementById(id);
const esc = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const p1 = C.person1.vorname, p2 = C.person2.vorname, MENUE = C.rsvp.menue || [];
document.querySelectorAll(".paar").forEach(e => e.textContent = `${p1} & ${p2}`);
const basis = new URL("../", location.href).href;
let G = [], filter = "alle", offenId = 0, neuesPw = false;

let api = async (a, daten) => {
  const r = await fetch(`../api.php?a=${a}`, daten ? { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(daten) } : {});
  const j = await r.json().catch(() => ({ fehler: "Der Server antwortet nicht richtig. Läuft auf dem Webspace PHP 8.1 oder neuer?" }));
  if (!r.ok || j.fehler) throw Object.assign(new Error(j.fehler || "Unbekannter Fehler"), { code: r.status, demo: j.demo });
  return j;
};
const toast = t => { const e = $("toast"); e.textContent = t; e.classList.add("an"); clearTimeout(toast.t); toast.t = setTimeout(() => e.classList.remove("an"), 3500); };

/* Ohne verbundenen Webspace: erfundene Gäste zeigen */
const demo = () => { const s = document.createElement("script"); s.src = "demo.js"; s.onload = () => { api = window.API; $("demo").hidden = false; $("csv").hidden = $("logout").hidden = true; laden(); }; document.body.append(s); };

/* Anmeldung */
const tor = neu => {
  neuesPw = neu; $("app").hidden = true; $("tor").hidden = false;
  document.querySelectorAll("dialog[open]").forEach(d => d.close());
  $("torText").textContent = neu ? "Wählt jetzt euer eigenes Passwort mit mindestens 10 Zeichen." : "Meldet euch an, um eure Gästeliste zu sehen.";
  $("pwL").textContent = neu ? "Neues Passwort" : "Passwort";
  $("pw").autocomplete = neu ? "new-password" : "current-password"; $("pw").value = ""; $("pw").focus();
};
const laden = async () => {
  try { G = (await api("liste")).gaeste; $("tor").hidden = true; $("app").hidden = false; zeichne(); }
  catch (e) { if (e.demo) return demo(); if (e.code === 401 || e.code === 409) tor(e.code === 409); else { if ($("app").hidden) tor(false); $("torErr").textContent = e.message; toast(e.message); } }
};
$("login").onsubmit = async e => {
  e.preventDefault(); $("torErr").textContent = "";
  try {
    const r = await api(neuesPw ? "passwort" : "login", { passwort: $("pw").value });
    if (r.neu) tor(true); else { await laden(); $("pw").value = ""; }
  } catch (x) { $("torErr").textContent = x.message; }
};
$("logout").onclick = async () => {
  try { await api("logout", {}); G = []; tor(false); } catch (x) { toast(x.message); }
};

/* Links */
const link = g => `${basis}?e=${g.token}`;
const tel = t => { const s = t.replace(/[^\d+]/g, ""); return s.startsWith("+") ? s.slice(1) : s.startsWith("00") ? s.slice(2) : s.startsWith("0") ? "49" + s.slice(1) : s; };
const frist = new Date(C.rsvp.bis + "T12:00:00Z").toLocaleDateString("de-DE", { day: "numeric", month: "long" });
const wa = g => `https://wa.me/${tel(g.telefon)}?text=` + encodeURIComponent(g.verschickt
  ? `Hallo ${g.name}, wir planen gerade unsere Feier und freuen uns über eure Antwort bis zum ${frist}: ${link(g)}\n\n${p1} & ${p2}`
  : `Hallo ${g.name}, wir heiraten! Hier ist eure persönliche Einladung: ${link(g)}\n\n${p1} & ${p2}`);

/* Anzeige */
const S = [["Zusage", "Zusagen"], ["Absage", "Absagen"], ["offen", "Offen"]];
const summe = (l, f) => l.reduce((n, g) => n + +f(g), 0);
const info = g => g.status === "Zusage" ? `${g.personen} von ${g.max} Plätzen` : g.status === "Absage" ? "" :
  `${g.max} ${+g.max === 1 ? "Platz" : "Plätze"}, ${g.verschickt ? "eingeladen am " + new Date(g.verschickt).toLocaleDateString("de-DE", { day: "numeric", month: "numeric" }) : "noch nicht eingeladen"}`;
const zeile = g => {
  const m = (g.menue || []).filter(Boolean);
  const det = [m.length && esc(m.join(", ")), g.essen && esc(g.essen), g.song && `Lied: ${esc(g.song)}`, g.nachricht && `<q>${esc(g.nachricht)}</q>`, g.notiz && `Notiz: ${esc(g.notiz)}`].filter(Boolean);
  return `<li data-id="${+g.id}"><div><h3>${esc(g.name)}</h3><span class="tag ${esc(g.status)}">${g.status === "offen" ? "Offen" : esc(g.status)}</span><span class="klein">${info(g)}${+g.eingeladen ? "" : " (allgemeiner Link)"}</span></div>
<div class="det">${det.join("<br>")}</div>
<div class="akt">${g.status === "offen" ? `<a data-w target="_blank" rel="noopener" href="${esc(wa(g))}">${g.verschickt ? "Erinnern" : "Per WhatsApp einladen"}</a>` : ""}<button type="button" data-k>Link kopieren</button><button type="button" data-e>Bearbeiten</button></div></li>`;
};
const zeichne = () => {
  const von = s => G.filter(g => g.status === s), ja = von("Zusage"), kommen = summe(ja, g => g.personen);
  $("zahlen").innerHTML = [[kommen, kommen === 1 ? "Person kommt" : "Personen kommen"], [ja.length, "Zusagen"], [von("Absage").length, "Absagen"], [von("offen").length, `offen, bis zu ${summe(von("offen"), g => g.max)} Personen`]].map(([n, t]) => `<div><b>${n}</b>${t}</div>`).join("");
  $("balken").innerHTML = S.map(([s]) => `<i class="${s}" style="width:${G.length ? von(s).length / G.length * 100 : 0}%"></i>`).join("");
  $("balken").setAttribute("aria-label", S.map(([s, t]) => `${t}: ${von(s).length}`).join(", "));
  $("filter").innerHTML = [["alle", "Alle"], ...S].map(([s, t]) => `<button type="button" data-f="${s}" aria-pressed="${s === filter}">${t} ${s === "alle" ? G.length : von(s).length}</button>`).join("");
  const q = $("suche").value.trim().toLocaleLowerCase("de");
  const l = G.filter(g => (filter === "alle" || g.status === filter) && (g.name + " " + g.notiz).toLocaleLowerCase("de").includes(q));
  $("gaeste").innerHTML = l.map(zeile).join("") || (G.length ? `<li class="leer">Kein Gast passt zu dieser Auswahl.</li>` : `<li class="leer"><h2>Eure Liste ist noch leer</h2><p>Fügt eure Gästeliste ein oder legt den ersten Gast an. Jeder Eintrag bekommt einen persönlichen Link zur Einladung.</p></li>`);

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
  } else if (e.target.closest("[data-w]") && !g.verschickt) {
    try { await api("verschickt", { id: g.id, ja: true }); setTimeout(laden, 500); } catch (x) { toast(x.message); }
  }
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
  offenId = g ? +g.id : 0; g ??= { name: "", max: 2, telefon: "", notiz: "", status: "offen", personen: 0, menue: [], essen: "", song: "", nachricht: "" };
  $("dlgT").textContent = offenId ? "Gast bearbeiten" : "Gast anlegen";
  for (const [i, k] of [["eName", "name"], ["eMax", "max"], ["eTel", "telefon"], ["eNotiz", "notiz"], ["eStatus", "status"], ["eEssen", "essen"], ["eSong", "song"], ["eGruss", "nachricht"]]) $(i).value = g[k];
  $("ePers").value = +g.personen || g.max; $("eZusage").hidden = g.status !== "Zusage"; $("eErr").textContent = "";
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
    await api("speichern", { id: offenId, name: v("eName"), max: +v("eMax"), telefon: v("eTel"), notiz: v("eNotiz"), antwort: v("eStatus"), personen: +v("ePers"), menue: [...document.querySelectorAll("#eMenue select")].map(s => s.value), essen: v("eEssen"), song: v("eSong"), nachricht: v("eGruss") });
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
  const gaeste = $("impText").value.split("\n").map(z => z.split(/[;\t]/).map(s => s.trim())).filter(z => z[0]).map(([name, max, telefon]) => ({ name, max: parseInt(max) || 2, telefon: telefon || "" }));
  if (!gaeste.length) { $("impErr").textContent = "Bitte fügt mindestens einen Namen ein."; return; }
  if (gaeste.length > 500) { $("impErr").textContent = "Bitte höchstens 500 Einträge auf einmal einfügen."; return; }
  try { const r = await api("import", { gaeste }); $("imp").close(); await laden(); toast(`${r.anzahl} ${r.anzahl === 1 ? "Eintrag" : "Einträge"} angelegt`); } catch (x) { $("impErr").textContent = x.message; }
};
laden();
}
