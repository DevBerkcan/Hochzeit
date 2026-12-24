{
const C = window.EINLADUNG, $ = id => document.getElementById(id), all = s => document.querySelectorAll(s);
const esc = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const TZ = { timeZone: "Europe/Berlin" };
const start = new Date(C.beginn), ende = new Date(C.ende);
const p1 = C.person1, p2 = C.person2;

/* Texte einsetzen */
const T = {
  name1: p1.vorname, name2: p2.vorname,
  voll1: `${p1.vorname} ${p1.nachname}`, voll2: `${p2.vorname} ${p2.nachname}`,
  initialen: `${p1.vorname[0]} & ${p2.vorname[0]}`,
  datum: start.toLocaleDateString("de-DE", { weekday: "long", day: "numeric", month: "long", year: "numeric", ...TZ }),
  ortname: C.ort.name, adresse: C.ort.adresse, orthinweis: C.ort.hinweis, text: C.text,
  frist: new Date(C.rsvp.bis + "T12:00:00Z").toLocaleDateString("de-DE", { day: "numeric", month: "long", year: "numeric", ...TZ }),
};
all("[data-t]").forEach(e => e.textContent = T[e.dataset.t]);
document.title = `Hochzeit ${p1.vorname} und ${p2.vorname}`;
$("beispiel").hidden = !C.beispiel;
$("ablauf").innerHTML = C.ablauf.map(([z, t, d]) => `<li><time>${esc(z)}</time><h3>${esc(t)}</h3><p>${esc(d)}</p></li>`).join("");
$("infos").innerHTML = C.infos.map(([t, d, f]) => `<div><dt>${esc(t)}</dt><dd>${esc(d)}${f ? `<div class="farben">${f.map(c => `<i style="background:${esc(c)}"></i>`).join("")}</div>` : ""}</dd></div>`).join("");

/* Persönliche Anrede: einladung.de/?gast=Familie+Müller */
const gast = (new URLSearchParams(location.search).get("gast") || "").slice(0, 60);
$("gast").textContent = gast ? `Für ${gast}` : "Für euch";
if (gast) $("name").value = gast;

/* Tulpen */
const FARBEN = [["#a3152f", "#c9243f", "#e4485c"], ["#d9657b", "#ee8c9d", "#f9b3be"], ["#e0a21f", "#f3bf3c", "#fbd974"], ["#6b1238", "#8a2350", "#a83f6d"], ["#e8c6c4", "#f8e4e0", "#fffaf6"]];
const kopf = ([a, b, c]) => `<path fill="${a}" d="M0 0C-34-20-36-74-13-108 8-84 8-40 0 0ZM0 0C34-20 36-74 15-106-8-84-8-40 0 0Z"/>
<path fill="${b}" d="M0 0C-50-4-54-60-37-100-13-80 2-44 0 0Z"/><path fill="${a}" d="M0 0C50-4 54-60 37-100 13-80-2-44 0 0Z"/>
<path fill="${c}" d="M0 2C-33-8-33-58-2-94-6-60-6-28 0 2Z"/><path fill="${b}" d="M0 2C33-8 31-58-2-94-6-60-6-28 0 2Z"/>`;
const blatt = (h, s, a, b) => `<path fill="${a}" d="M0 0C${-34 * s}${-h * .3} ${-52 * s}${-h * .7} ${-40 * s}${-h}C${-8 * s}${-h * .75} ${14 * s}${-h * .3} 0 0Z"/><path fill="${b}" d="M0 0C${-16 * s}${-h * .35} ${-34 * s}${-h * .7} ${-40 * s}${-h}C${-8 * s}${-h * .75} ${14 * s}${-h * .3} 0 0Z"/>`.replace(/(\d)-/g, "$1 -");
const feld = () => {
  let s = 7; const r = () => (s = s * 16807 % 2147483647) / 2147483647;
  const reihe = (n, y, k, hell, stiel, bl, sway) => Array.from({ length: n }, (_, i) => {
    const x = (i + .5 + (r() - .5) * .55) * 2000 / n, h = 205 + r() * 120, d = (r() - .5) * 36, f = FARBEN[Math.floor(r() * 5)];
    return `<g transform="translate(${x.toFixed()} ${y}) scale(${k})" opacity="${hell}"><g ${sway ? `class="sway" style="animation-delay:-${(r() * 6).toFixed(1)}s"` : ""}>
<path fill="none" stroke="${stiel}" stroke-width="8" d="M0 0Q0 ${-h * .6} ${d} ${-h}"/>${blatt(h * .72, 1, ...bl)}${blatt(h * .58, -1, ...bl)}
<g transform="translate(${d} ${-h + 3}) rotate(${d * .5})">${kopf(f)}</g></g></g>`;
  }).join("");
  return `<path fill="#e6b9ae" d="M0 330Q500 250 1060 310T2000 280V480H0Z"/>` +
    reihe(43, 420, .5, .62, "#8dab84", ["#8dab84", "#a3bd98"]) +
    `<path fill="#7f9f74" d="M0 400Q660 370 1330 400T2000 390V480H0Z"/>` +
    reihe(28, 470, .82, 1, "#5d8759", ["#4f7a4f", "#6d9866"]) +
    `<path fill="#47704a" d="M0 455Q500 435 1160 455T2000 445V485H0Z"/>` +
    reihe(17, 510, 1.12, 1, "#3f6a45", ["#2f5638", "#47754c"], true);
};
all(".field").forEach(f => f.innerHTML = feld());
$("liner").innerHTML = [[130, 62, .5, 0], [215, 112, .55, 3], [280, 180, .62, 0], [345, 112, .55, 2], [430, 62, .5, 4], [280, 82, .5, 2]].map(([x, y, k, f]) => `<g transform="translate(${x} ${y}) scale(${k} ${-k}) translate(0 50)">${kopf(FARBEN[f])}</g>`).join("");

/* Gutshaus mit Lichterkette */
const baum = (x, k, a, b) => `<g transform="translate(${x} 372) scale(${k})"><path fill="#6b3a3c" d="M-9 0-5-120H5L9 0Z"/><path fill="${a}" d="M0-300C70-300 96-230 84-170 80-110 40-84 0-84S-80-110-84-170C-96-230-70-300 0-300Z"/><path fill="${b}" d="M-10-292C-72-286-88-220-78-170-60-120-30-140-22-190-16-230 20-262-10-292Z"/></g>`;
const bogen = (x, y, w, h, c) => `<path fill="${c}" d="M${x} ${y}v${-h}a${w / 2} ${w / 2} 0 0 1 ${w} 0v${h}Z"/>`;
const birnen = Array.from({ length: 25 }, (_, i) => { const t = i / 24, u = (t * 4) % 1; return [170 + t * 860, 236 + 116 * u * (1 - u)]; });
$("haus").innerHTML = `<circle cx="905" cy="82" r="46" fill="#fff3ea"/>
<path fill="#eab3b0" d="M0 300Q260 210 560 280T1200 240V400H0Z"/>${baum(120, .85, "#6f956a", "#8aad7f")}${baum(1090, .95, "#6f956a", "#8aad7f")}
<path fill="#fffafa" d="M330 180H870V372H330Z"/><path fill="#f3dcdc" d="M720 180H870V372H720Z"/>
<path fill="#8a2850" d="M306 184 366 104H834L894 184Z"/><path fill="#6a163a" d="M720 184V104H834L894 184Z"/>
<path fill="#6a163a" d="M420 74h30v44h-30ZM750 74h30v44h-30Z"/>
<path fill="#fffafa" d="M510 372V150L600 82 690 150V372Z"/><path fill="none" stroke="#8a2850" stroke-width="13" stroke-linejoin="round" d="M498 158 600 81 702 158"/>
<circle cx="600" cy="142" r="17" fill="#f7c948"/>
${[355, 430, 730, 805].map(x => bogen(x, 258, 36, 34, "#f7c948") + bogen(x, 350, 36, 44, "#f7c948")).join("")}
${[535, 635].map(x => bogen(x, 246, 30, 34, "#f7c948")).join("")}${bogen(568, 372, 64, 66, "#731a3f")}<path stroke="#a84a70" stroke-width="2" d="M600 274V372"/>
<path fill="#5d8759" d="M0 366Q600 346 1200 366V400H0Z"/><path fill="#fbdcd2" d="M574 372H626L672 400H528Z"/>
${baum(228, .62, "#47704a", "#5d8759")}${baum(985, .6, "#47704a", "#5d8759")}
<path fill="none" stroke="#3d0a20" stroke-width="2" d="M${birnen.map(p => p.map(n => n.toFixed(1)).join(" ")).join("L")}"/>${birnen.map(([x, y]) => `<circle cx="${x}" cy="${y + 7}" r="6" fill="#ffe08a" stroke="#d9971c"/>`).join("")}`;

/* Umschlag */
const cover = $("cover"), main = $("main");
document.body.classList.add("zu");
$("open").onclick = () => {
  cover.classList.add("auf"); $("open").disabled = true;
  const ruhig = matchMedia("(prefers-reduced-motion:reduce)").matches;
  setTimeout(() => { main.inert = false; document.body.classList.remove("zu"); $("musik").hidden = false; }, ruhig ? 50 : 2600);
};

/* Countdown */
const tick = () => {
  const s = Math.floor((start - Date.now()) / 1000);
  if (s <= 0) {
    $("bis").textContent = Date.now() < ende ? "Heute ist es so weit" : "Wir haben Ja gesagt";
    $("zeit").innerHTML = ""; clearInterval(uhr); return;
  }
  const t = Math.floor(s / 86400), w = (n, a, b) => `<span><strong>${n}</strong>${n === 1 ? a : b}</span>`;
  $("zeit").innerHTML = `<b>${t}<small>${t === 1 ? "Tag" : "Tage"}</small></b>` + w(Math.floor(s / 3600) % 24, "Stunde", "Stunden") + w(Math.floor(s / 60) % 60, "Minute", "Minuten") + w(s % 60, "Sekunde", "Sekunden");
};
const uhr = setInterval(tick, 1000); tick();

/* Kalender und Karte */
const utc = d => d.toISOString().replace(/[-:]|\.\d+/g, ""), titel = `Hochzeit ${p1.vorname} & ${p2.vorname}`, wo = `${C.ort.name}, ${C.ort.adresse}`;
$("gcal").href = "https://calendar.google.com/calendar/render?" + new URLSearchParams({ action: "TEMPLATE", text: titel, dates: `${utc(start)}/${utc(ende)}`, location: wo });
$("maps").href = "https://www.google.com/maps/search/?" + new URLSearchParams({ api: 1, query: wo });
all("#gcal,#maps").forEach(a => { a.target = "_blank"; a.rel = "noopener"; });
const ics = s => s.replace(/[\\;,]/g, "\\$&");
$("ics").href = URL.createObjectURL(new Blob([["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Einladung//DE", "BEGIN:VEVENT", `UID:${utc(start)}-hochzeit`, `DTSTAMP:${utc(new Date())}`, `DTSTART:${utc(start)}`, `DTEND:${utc(ende)}`, `SUMMARY:${ics(titel)}`, `LOCATION:${ics(wo)}`, "END:VEVENT", "END:VCALENDAR", ""].join("\r\n")], { type: "text/calendar" }));
$("ics").hidden = self !== top; // eingebettete Vorschauen sperren Downloads

/* Antwort */
// Schlüssel enthält den Pfad, damit mehrere Einladungen auf einer Domain getrennt bleiben
const KEY = "rsvp:" + location.pathname.replace(/index\.html$/, "");
let entwurf = false, token = new URLSearchParams(location.search).get("e") || "";
const persoenlich = !!token;
try { token ||= localStorage[KEY] || ""; } catch {}
const form = $("form"), felder = ["name", "essen", "song", "gruss"];
const waehlt = () => [...all("#menue select")].map(s => s.value);
const menue = (n, alt = waehlt()) => $("menue").innerHTML = !C.rsvp.menue?.length ? "" : Array.from({ length: n }, (_, i) =>
  `<label for="m${i}">Person ${i + 1}<select id="m${i}"><option value="">Menü wählen</option>${C.rsvp.menue.map(m => `<option${m === alt[i] ? " selected" : ""}>${esc(m)}</option>`).join("")}</select></label>`).join("");
const setP = n => { n = Math.max(1, Math.min(C.rsvp.maxPersonen, n)); $("personen").value = n; $("minus").disabled = n === 1; $("plus").disabled = n === C.rsvp.maxPersonen; menue(n); };
const zeige = () => $("details").hidden = $("nein").checked;
const merke = () => { zeige(); try { sessionStorage[KEY] = JSON.stringify({ m: waehlt(), nein: $("nein").checked, p: +$("personen").value, f: felder.map(i => $(i).value) }); } catch {} };
setP(2);
try { const d = JSON.parse(sessionStorage[KEY]); entwurf = true; $("nein").checked = d.nein; setP(d.p); menue(d.p, d.m || []); felder.forEach((i, k) => $(i).value = d.f[k] || $(i).value); } catch {}
zeige();
/* Persönlicher Link (?e=…) oder frühere Antwort: Daten vom Server holen */
if (token && C.rsvp.endpoint) fetch(`${C.rsvp.endpoint}?e=${encodeURIComponent(token)}`).then(async r => {
  if (r.status === 404) { token = ""; if (!persoenlich) try { localStorage.removeItem(KEY); } catch {} }
  if (!r.ok) return;
  const g = await r.json();
  C.rsvp.maxPersonen = +g.max;
  if (g.eingeladen) { $("gast").textContent = `Für ${g.name}`; $("name").readOnly = true; }
  $("name").value = g.name;
  if (g.status !== "offen") {
    $("status").textContent = `Ihr habt schon geantwortet: ${g.status}. Ihr könnt eure Antwort hier jederzeit ändern.`; $("status").hidden = false;
    if (!entwurf) { $("nein").checked = g.status === "Absage"; setP(+g.personen || Math.min(2, g.max)); menue(+$("personen").value, g.menue); $("essen").value = g.essen; $("song").value = g.song; $("gruss").value = g.nachricht; }
  }
  setP(+$("personen").value); zeige();
}).catch(() => {});
form.oninput = merke;
$("minus").onclick = () => { setP(+$("personen").value - 1); merke(); };
$("plus").onclick = () => { setP(+$("personen").value + 1); merke(); };

const fertig = (h, p, extra) => {
  $("done").innerHTML = `<h3>${esc(h)}</h3><p>${esc(p)}</p>${extra || ""}<button class="btn line" type="button" id="zurueck">Antwort ändern</button>`;
  form.hidden = true; $("done").hidden = false; $("done").focus();
  $("zurueck").onclick = () => { form.hidden = false; $("done").hidden = true; $("status").hidden = true; };
};
form.onsubmit = async e => {
  e.preventDefault();
  const v = i => $(i).value.trim(), ja = $("ja").checked, R = C.rsvp;
  if (!v("name")) { $("name").value = ""; $("name").reportValidity(); return; }
  const a = { antwort: ja ? "Zusage" : "Absage", name: v("name"), ...(ja && { personen: +$("personen").value, menue: waehlt(), essen: v("essen"), song: v("song") }), nachricht: v("gruss") };
  const L = { antwort: "Antwort", name: "Name", personen: "Personen", menue: "Menüs", essen: "Allergien und Wünsche", song: "Lied", nachricht: "Nachricht" };
  const text = Object.entries(a).map(([k, x]) => [k, Array.isArray(x) ? x.filter(Boolean).join(", ") : x]).filter(([, x]) => x).map(([k, x]) => `${L[k]}: ${x}`).join("\n");
  if (R.endpoint) {
    $("senden").disabled = true; $("senden").textContent = "Wird gesendet";
    try {
      const r = await fetch(R.endpoint, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ ...a, token }) });
      if (!r.ok) throw (await r.json().catch(() => ({}))).fehler;
      try { sessionStorage.removeItem(KEY); localStorage[KEY] = token = (await r.json()).token; } catch {}
      fertig(ja ? "Wir freuen uns auf euch" : "Schade, ihr werdet uns fehlen", "Eure Antwort ist angekommen.");
    } catch (x) { fertig("Das hat nicht geklappt", typeof x === "string" ? x : "Eure Antwort wurde nicht gesendet. Prüft bitte eure Verbindung und versucht es noch einmal."); }
    $("senden").disabled = false; $("senden").textContent = "Antwort senden";
  } else if (R.whatsapp || R.email) {
    const url = R.whatsapp ? `https://wa.me/${R.whatsapp}?text=${encodeURIComponent(text)}` : `mailto:${R.email}?subject=${encodeURIComponent(titel)}&body=${encodeURIComponent(text)}`;
    fertig("Fast geschafft", `Schickt uns die Antwort noch per ${R.whatsapp ? "WhatsApp" : "E-Mail"} ab.`, `<pre>${esc(text)}</pre><p class="links" style="margin-bottom:12px"><a class="btn" target="_blank" rel="noopener" href="${esc(url)}">${R.whatsapp ? "WhatsApp öffnen" : "E-Mail öffnen"}</a></p>`);
  } else fertig("Vorschau eurer Antwort", "Diese Einladung ist noch nicht mit einem Empfänger verbunden. Es wurde nichts gesendet.", `<pre>${esc(text)}</pre>`);
};

/* Musik: eigene Datei oder kleine Spieluhr */
let ctx, takt, mp3, an = false, n = 0;
const AKK = [[60, 64, 67, 72], [57, 60, 64, 69], [53, 57, 60, 65], [55, 59, 62, 67]], MUSTER = [0, 2, 3, 2, 1, 2, 3, 1];
const ton = () => {
  const t = ctx.currentTime + .03, spiel = (m, l, d) => { const o = ctx.createOscillator(), g = ctx.createGain(); o.type = "sine"; o.frequency.value = 440 * 2 ** ((m - 69) / 12); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(l, t + .01); g.gain.exponentialRampToValueAtTime(.0001, t + d); o.connect(g).connect(ctx.destination); o.start(t); o.stop(t + d); };
  const a = AKK[(n >> 3) % 4]; spiel(a[MUSTER[n % 8]] + 12, .06, 1.8); if (n % 8 === 0) spiel(a[0] - 12, .07, 3); n++;
};
$("musik").onclick = async () => {
  try {
    if (C.musik) { mp3 ??= Object.assign(new Audio(C.musik), { loop: true, volume: .5 }); an ? mp3.pause() : await mp3.play(); }
    else if (an) { clearInterval(takt); }
    else { ctx ??= new AudioContext(); await ctx.resume(); ton(); takt = setInterval(ton, 380); }
    an = !an;
  } catch { return; }
  $("musik").textContent = an ? "Musik aus" : "Musik an"; $("musik").setAttribute("aria-pressed", an);
};
}
