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
const laden = async () => {
  try { D = await api("b-liste"); $("tor").hidden = true; $("app").hidden = false; zeichne(); }
  catch (e) { $("app").hidden = true; $("tor").hidden = false; if (e.code !== 401) $("torErr").textContent = e.message; $("pw").focus(); }
};
const zeichne = () => {
  const b = D.kunden.filter(k => k.bezahlt), z = [[D.kunden.length, D.kunden.length === 1 ? "Paar" : "Paare"], [b.length, "bezahlt"], [D.kunden.filter(k => k.bezahlt && k.online && !k.gesperrt).length, "online"], [`${b.reduce((n, k) => n + k.betrag, 0).toLocaleString("de-DE")} €`, "eingenommen"]];
  $("zahlen").innerHTML = z.map(([n, t]) => `<div><b>${n}</b>${t}</div>`).join("");
  const s = $("suche").value.toLowerCase(), l = D.kunden.filter(k => `${k.paar} ${k.slug} ${k.email} ${k.notiz}`.toLowerCase().includes(s));
  document.querySelectorAll(".standard").forEach(e => e.textContent = `Leer = Standardpreis von ${D.preis} €. Bei einem anderen Preis sieht das Paar den allgemeinen Zahlungslink nicht, sondern nur einen eigenen oder eure Kontaktdaten.`);
  $("kunden").innerHTML = l.map(k => `<li data-id="${k.id}"><div><h3>${esc(k.paar)}</h3>
    <p><span class="tag${k.gesperrt ? " Absage" : k.bezahlt ? " Zusage" : ""}">${k.gesperrt ? "Gesperrt" : k.bezahlt ? k.online ? "Online" : "Bezahlt, noch nicht online" : "Nicht bezahlt"}</span>${k.gaeste} ${k.gaeste === 1 ? "Gast" : "Gäste"}${k.feier ? `, Feier am ${tag(k.feier)}` : ""}${k.aktiv ? "" : ", noch nie angemeldet"}</p>
    <p>/e/${esc(k.slug)}/ · angelegt ${tag(k.angelegt)}${k.email ? ` · ${esc(k.email)}` : ""}${k.bytes > 1e5 ? ` · ${(k.bytes / 1048576).toFixed(1).replace(".", ",")} MB Fotos` : ""}${!k.bezahlt && k.preis && k.preis !== D.preis && !k.zahlungslink ? " · eigener Preis ohne Zahlungslink" : ""}${k.notiz ? ` · ${esc(k.notiz)}` : ""}</p></div>
    <div class="akt"><button type="button" data-a="bezahlt"${k.bezahlt ? "" : ' class="voll"'}>${k.bezahlt ? "Zahlung zurücknehmen" : `${preis(k)} € erhalten`}</button>${k.bezahlt ? "" : '<button type="button" data-a="preis">Preis</button>'}${k.bezahlt && k.online && !k.gesperrt ? `<a href="../e/${esc(k.slug)}/" target="_blank">Ansehen</a>` : ""}<button type="button" data-a="zugang">Zugangslink</button><button type="button" data-a="sperren">${k.gesperrt ? "Entsperren" : "Sperren"}</button><button type="button" data-a="loeschen">Löschen</button></div></li>`).join("") ||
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
  try { const r = await api("b-neu", { vorname1: $("n1").value, vorname2: $("n2").value, email: $("nMail").value, slug: $("nSlug").value, notiz: $("nNotiz").value, preis: $("nPreis").value, zahlungslink: $("nLink").value }); $("dNeu").close(); await laden(); zeigeLink(`${$("n1").value.trim()} & ${$("n2").value.trim()}`, r, $("nMail").value.trim()); }
  catch (x) { $("neuErr").textContent = x.message; }
};
$("kunden").onclick = async e => {
  const a = e.target.closest("[data-a]")?.dataset.a; if (!a) return;
  const k = D.kunden.find(x => x.id === +e.target.closest("li").dataset.id);
  try {
    if (a === "bezahlt") { if (k.bezahlt && !confirm(`Zahlung von ${k.paar} zurücknehmen? Die Einladung ist dann für Gäste nicht mehr erreichbar.`)) return; await api("b-bezahlt", { id: k.id, an: !k.bezahlt }); toast(k.bezahlt ? "Zahlung zurückgenommen" : `${k.paar} ist freigeschaltet`); }
    if (a === "preis") { weg = k; $("preisT").textContent = `Preis für ${k.paar}`; $("pPreis").value = k.preis || ""; $("pLink").value = k.zahlungslink; $("preisErr").textContent = ""; $("dPreis").showModal(); return; }
    if (a === "sperren") { if (!k.gesperrt && !confirm(`${k.paar} sperren? Einladung und Verwaltung sind dann nicht mehr erreichbar.`)) return; await api("b-sperren", { id: k.id, an: !k.gesperrt }); }
    if (a === "zugang") { if (k.aktiv && !confirm(`Neuen Zugangslink für ${k.paar} erstellen? Das bisherige Passwort gilt dann nicht mehr.`)) return; zeigeLink(k.paar, await api("b-zugang", { id: k.id }), k.email); }
    if (a === "loeschen") { weg = k; $("wegT").textContent = `${k.paar} löschen`; $("wegL").textContent = `Zur Bestätigung „${k.slug}“ eintippen`; $("wegS").value = $("wegErr").textContent = ""; $("dWeg").showModal(); return; }
    await laden();
  } catch (x) { toast(x.message); }
};
$("fPreis").onsubmit = async e => { e.preventDefault(); try { await api("b-preis", { id: weg.id, preis: $("pPreis").value, zahlungslink: $("pLink").value }); $("dPreis").close(); toast("Preis gespeichert"); await laden(); } catch (x) { $("preisErr").textContent = x.message; } };
$("fWeg").onsubmit = async e => { e.preventDefault(); try { await api("b-loeschen", { id: weg.id, slug: $("wegS").value.trim() }); $("dWeg").close(); toast("Gelöscht"); await laden(); } catch (x) { $("wegErr").textContent = x.message; } };
const W = { wName: "name", wStr: "strasse", wOrt: "ort", wMail: "email", wTel: "telefon" };
$("werte").onclick = () => { $("wPreis").value = D.preis; $("wLink").value = D.zahlungslink; $("wReg").checked = D.registrierung; for (const i in W) $(i).value = D.anbieter[W[i]] || ""; $("werteErr").textContent = ""; $("dWerte").showModal(); };
$("fWerte").onsubmit = async e => {
  e.preventDefault(); $("werteErr").textContent = "";
  try { await api("b-werte", { preis: $("wPreis").value, zahlungslink: $("wLink").value, registrierung: $("wReg").checked, anbieter: Object.fromEntries(Object.entries(W).map(([i, k]) => [k, $(i).value])) }); $("dWerte").close(); toast("Gespeichert"); await laden(); } catch (x) { $("werteErr").textContent = x.message; }
};
laden();
}
