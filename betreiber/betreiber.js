{
const $ = id => document.getElementById(id), esc = s => String(s ?? "").replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
let D = { kunden: [] }, weg = null;
const api = async (a, daten) => {
  const r = await fetch(`../api.php?a=${a}`, daten ? { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(daten) } : {}), j = await r.json().catch(() => ({ fehler: "Der Server antwortet nicht richtig." }));
  if (!r.ok || j.fehler) throw Object.assign(new Error(j.demo ? "Verbindet zuerst eine Datenbank in Vercel." : j.fehler), { code: r.status }); return j;
};
const toast = t => { const e = $("toast"); e.textContent = t; e.classList.add("an"); clearTimeout(toast.t); toast.t = setTimeout(() => e.classList.remove("an"), 3500); };
const tag = s => new Date(s).toLocaleDateString("de-DE", { day: "2-digit", month: "2-digit", year: "numeric" });
const preis = k => k.preis || D.preis;
const minus = (tag, n) => new Date(new Date(tag) - n * 864e5).toISOString().slice(0, 10);
/* "bald" = 14 Tage vor dem Ende ans Paar schreiben, "ende" = Laufzeit vorbei, jetzt löschen. Gelöscht wird nie von selbst. */
const frist = k => !k.onlineBis ? "" : D.heute > k.onlineBis ? "ende" : k.bezahlt && k.online && k.endmail !== k.onlineBis && D.heute >= minus(k.onlineBis, 14) ? "bald" : "";
const endmail = k => {
  const v = new URL(`../e/${k.slug}/verwaltung/`, location.href).href;
  return `mailto:${encodeURIComponent(k.email || "").replace("%40", "@")}?subject=${encodeURIComponent("Eure Hochzeitseinladung geht bald offline")}&body=${encodeURIComponent(`Hallo ${k.paar},\r\n\r\neure Einladung ist noch bis zum ${tag(k.onlineBis)} online. Danach löschen wir sie mit allen Fotos, Gästen und Antworten, spätestens am ${tag(k.loeschenBis)}.\r\n\r\nWenn ihr eure Gästeliste behalten möchtet, ladet sie bitte vorher herunter: ${v}\r\nUnten auf der Seite findet ihr den Knopf „Als Excel-Liste laden“.\r\n\r\nAlles Gute für euch\r\n${D.anbieter.name}`)}`;
};
const zeichneFristen = () => {
  const l = D.kunden.filter(frist).sort((a, b) => a.loeschenBis.localeCompare(b.loeschenBis));
  $("fristen").hidden = !l.length;
  $("fristen").innerHTML = `<h2>Jetzt zu erledigen</h2><ul>${l.map(k => `<li data-id="${k.id}"><p><strong>${esc(k.paar)}</strong><br>${frist(k) === "bald" ? `Nur noch bis ${tag(k.onlineBis)} online. Erinnert das Paar, seine Gästeliste herunterzuladen.` : D.heute > k.loeschenBis ? `Löschung überfällig seit ${tag(k.loeschenBis)}.` : `Laufzeit endete am ${tag(k.onlineBis)}. Spätestens am ${tag(k.loeschenBis)} löschen.`}</p><div class="akt">${frist(k) === "bald" ? `<a href="${esc(endmail(k))}">E-Mail schreiben</a><button type="button" class="voll" data-a="erinnert">Ist erinnert</button>` : '<button type="button" class="voll" data-a="loeschen">Löschen</button>'}</div></li>`).join("")}</ul>`;
};
const laden = async () => {
  try { D = await api("b-liste"); $("tor").hidden = true; $("app").hidden = false; zeichne(); }
  catch (e) { $("app").hidden = true; $("tor").hidden = false; if (e.code !== 401) $("torErr").textContent = e.message; $("pw").focus(); }
};
const zeichne = () => {
  const b = D.kunden.filter(k => k.bezahlt), z = [[D.kunden.length, D.kunden.length === 1 ? "Paar" : "Paare"], [b.length, "bezahlt"], [D.kunden.filter(k => k.bezahlt && k.online && !k.gesperrt).length, "online"], [`${D.kunden.reduce((n, k) => n + (k.bezahlt ? k.betrag : k.anzahlungda ? k.anzahlung : 0), 0).toLocaleString("de-DE")} €`, "eingenommen"]];
  zeichneFristen();
  $("zahlen").innerHTML = z.map(([n, t]) => `<div><b>${n}</b>${t}</div>`).join("");
  const s = $("suche").value.toLowerCase(), l = D.kunden.filter(k => `${k.paar} ${k.slug} ${k.email} ${k.notiz}`.toLowerCase().includes(s));
  document.querySelectorAll(".standard").forEach(e => e.textContent = `Leer = Standardpreis von ${D.preis} €. Bei einem anderen Preis sieht das Paar den allgemeinen Zahlungslink nicht, sondern nur einen eigenen oder eure Kontaktdaten. Mit Anzahlung gilt der Zahlungslink für den Rest.`);
  $("kunden").innerHTML = l.map(k => `<li data-id="${k.id}"><div><h3>${esc(k.paar)}</h3>
    <p><span class="tag${k.gesperrt ? " Absage" : k.bezahlt ? " Zusage" : ""}">${k.gesperrt ? "Gesperrt" : k.bezahlt ? k.online ? "Online" : "Bezahlt, noch nicht online" : k.anzahlungda ? `Anzahlung da, ${preis(k) - k.anzahlung} € offen` : k.anzahlung ? "Anzahlung offen" : "Nicht bezahlt"}</span>${k.gaeste} ${k.gaeste === 1 ? "Gast" : "Gäste"}${k.feier ? `, Feier am ${tag(k.feier)}` : ""}${k.aktiv ? "" : ", noch nie angemeldet"}</p>
    <p>/e/${esc(k.slug)}/ · angelegt ${tag(k.angelegt)}${k.email ? ` · ${esc(k.email)}` : ""}${k.bytes > 1e5 ? ` · ${(k.bytes / 1048576).toFixed(1).replace(".", ",")} MB Fotos` : ""}${k.anzahlung ? ` · ${preis(k)} €, davon ${k.anzahlung} € Anzahlung` : ""}${!k.bezahlt && (k.anzahlung ? !(k.anzahlungda ? k.zahlungslink : k.anzahlungslink) : k.preis && k.preis !== D.preis && !k.zahlungslink) ? " · kein passender Zahlungslink" : ""}${k.notiz ? ` · ${esc(k.notiz)}` : ""}</p>${k.onlineBis ? `<p>Online bis ${tag(k.onlineBis)} · löschen bis ${tag(k.loeschenBis)}${k.endmail === k.onlineBis ? " · Paar ist erinnert" : ""}</p>` : ""}</div>
    <div class="akt">${k.anzahlung && !k.bezahlt ? `<button type="button" data-a="anzahlung"${k.anzahlungda ? "" : ' class="voll"'}>${k.anzahlungda ? "Anzahlung zurücknehmen" : `${k.anzahlung} € Anzahlung erhalten`}</button>` : ""}${k.anzahlung && !k.anzahlungda ? "" : `<button type="button" data-a="bezahlt"${k.bezahlt ? "" : ' class="voll"'}>${k.bezahlt ? k.anzahlung ? "Rest zurücknehmen" : "Zahlung zurücknehmen" : k.anzahlung ? `${preis(k) - k.anzahlung} € Rest erhalten` : `${preis(k)} € erhalten`}</button>`}${k.bezahlt ? "" : '<button type="button" data-a="preis">Preis</button>'}${k.bezahlt && k.online && !k.gesperrt ? `<a href="../e/${esc(k.slug)}/" target="_blank">Ansehen</a>` : ""}<button type="button" data-a="zugang">Zugangslink</button><button type="button" data-a="sperren">${k.gesperrt ? "Entsperren" : "Sperren"}</button><button type="button" data-a="loeschen">Löschen</button></div></li>`).join("") ||
    `<li class="leer"><h3>${s ? "Nichts gefunden" : "Noch keine Paare"}</h3><p>${s ? "Sucht nach einem anderen Namen." : "Legt das erste Paar an und schickt ihm seinen Zugangslink."}</p></li>`;
};
const zeigeLink = (paar, r, email) => {
  const url = new URL(`../e/${r.slug}/verwaltung/#zugang=${r.zugang}`, location.href).href, t = `Hallo ${paar}, hier ist der Zugang zu eurer digitalen Hochzeitseinladung. Öffnet den Link, wählt ein Passwort und legt los: ${url}`;
  $("linkT").textContent = `Zugang für ${paar}`; $("link").textContent = url;
  $("wa").href = `https://wa.me/?text=${encodeURIComponent(t)}`; $("mail").href = `mailto:${encodeURIComponent(email || "").replace("%40", "@")}?subject=${encodeURIComponent("Eure Hochzeitseinladung")}&body=${encodeURIComponent(t)}`;
  $("dLink").showModal();
};
$("kopie").onclick = async () => { try { await navigator.clipboard.writeText($("link").textContent); toast("Link kopiert"); } catch { toast("Bitte den Link von Hand markieren"); } };
$("login").onsubmit = async e => { e.preventDefault(); $("torErr").textContent = ""; try { await api("b-login", { passwort: $("pw").value }); $("pw").value = ""; await laden(); } catch (x) { $("torErr").textContent = x.message; } };
$("logout").onclick = async () => { await api("b-logout", {}).catch(() => {}); D = { kunden: [] }; laden(); };
$("suche").oninput = zeichne;
document.querySelectorAll("[data-zu]").forEach(b => b.onclick = () => b.closest("dialog").close());
$("neu").onclick = () => { $("fNeu").reset(); $("neuErr").textContent = ""; $("dNeu").showModal(); };
$("fNeu").onsubmit = async e => {
  e.preventDefault(); $("neuErr").textContent = "";
  try { const r = await api("b-neu", { vorname1: $("n1").value, vorname2: $("n2").value, email: $("nMail").value, slug: $("nSlug").value, notiz: $("nNotiz").value, preis: $("nPreis").value, zahlungslink: $("nLink").value, anzahlung: $("nAnz").value, anzahlungslink: $("nAnzLink").value }); $("dNeu").close(); await laden(); zeigeLink(`${$("n1").value.trim()} & ${$("n2").value.trim()}`, r, $("nMail").value.trim()); }
  catch (x) { $("neuErr").textContent = x.message; }
};
$("kunden").onclick = $("fristen").onclick = async e => {
  const a = e.target.closest("[data-a]")?.dataset.a; if (!a) return;
  const k = D.kunden.find(x => x.id === +e.target.closest("li").dataset.id);
  try {
    if (a === "bezahlt") { if (k.bezahlt && !confirm(`Zahlung von ${k.paar} zurücknehmen? Die Einladung ist dann für Gäste nicht mehr erreichbar.`)) return; await api("b-bezahlt", { id: k.id, an: !k.bezahlt }); toast(k.bezahlt ? "Zahlung zurückgenommen" : `${k.paar} ist freigeschaltet`); }
    if (a === "anzahlung") { if (k.anzahlungda && !confirm(`Anzahlung von ${k.paar} zurücknehmen?`)) return; await api("b-anzahlung", { id: k.id, an: !k.anzahlungda }); toast(k.anzahlungda ? "Anzahlung zurückgenommen" : "Anzahlung vermerkt"); }
    if (a === "erinnert") { await api("b-erinnert", { id: k.id, an: true }); toast(`${k.paar} ist als erinnert vermerkt`); }
    if (a === "preis") { weg = k; $("preisT").textContent = `Preis für ${k.paar}`; $("pPreis").value = k.preis || ""; $("pLink").value = k.zahlungslink; $("pAnz").value = k.anzahlung || ""; $("pAnzLink").value = k.anzahlungslink; $("pAnz").disabled = $("pAnzLink").disabled = !!k.anzahlungda; $("preisErr").textContent = ""; $("dPreis").showModal(); return; }
    if (a === "sperren") { if (!k.gesperrt && !confirm(`${k.paar} sperren? Einladung und Verwaltung sind dann nicht mehr erreichbar.`)) return; await api("b-sperren", { id: k.id, an: !k.gesperrt }); }
    if (a === "zugang") { if (k.aktiv && !confirm(`Neuen Zugangslink für ${k.paar} erstellen? Das bisherige Passwort gilt dann nicht mehr.`)) return; zeigeLink(k.paar, await api("b-zugang", { id: k.id }), k.email); }
    if (a === "loeschen") { weg = k; $("wegT").textContent = `${k.paar} löschen`; $("wegL").textContent = `Zur Bestätigung „${k.slug}“ eintippen`; $("wegS").value = $("wegErr").textContent = ""; $("dWeg").showModal(); return; }
    await laden();
  } catch (x) { toast(x.message); }
};
$("fPreis").onsubmit = async e => { e.preventDefault(); try { await api("b-preis", { id: weg.id, preis: $("pPreis").value, zahlungslink: $("pLink").value, anzahlung: $("pAnz").value, anzahlungslink: $("pAnzLink").value }); $("dPreis").close(); toast("Preis gespeichert"); await laden(); } catch (x) { $("preisErr").textContent = x.message; } };
$("fWeg").onsubmit = async e => { e.preventDefault(); try { await api("b-loeschen", { id: weg.id, slug: $("wegS").value.trim() }); $("dWeg").close(); toast("Gelöscht"); await laden(); } catch (x) { $("wegErr").textContent = x.message; } };
const W = { wName: "name", wStr: "strasse", wOrt: "ort", wMail: "email", wTel: "telefon" };
$("werte").onclick = () => { $("wPreis").value = D.preis; $("wLink").value = D.zahlungslink; for (const i in W) $(i).value = D.anbieter[W[i]] || ""; $("werteErr").textContent = ""; $("dWerte").showModal(); };
$("fWerte").onsubmit = async e => {
  e.preventDefault(); $("werteErr").textContent = "";
  try { await api("b-werte", { preis: $("wPreis").value, zahlungslink: $("wLink").value, anbieter: Object.fromEntries(Object.entries(W).map(([i, k]) => [k, $(i).value])) }); $("dWerte").close(); toast("Gespeichert"); await laden(); } catch (x) { $("werteErr").textContent = x.message; }
};
laden();
}
