{
const C = window.EINLADUNG, $ = id => document.getElementById(id), all = s => document.querySelectorAll(s);
const esc = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const TZ = { timeZone: "Europe/Berlin" };
const start = new Date(C.beginn || "2100-01-01T12:00:00Z"), ende = new Date(C.ende || "2100-01-02T00:00:00Z");
const p1 = C.person1, p2 = C.person2;

/* Bilder zum Ablauf */
const glas = (x, w) => `<g transform="translate(${x} 50) rotate(${w})"><path fill="#f8f8f3" d="M-10-34H10L8-4Q6 8 0 8T-8-4Z"/><path fill="#f3bf3c" d="M-9.3-22H9.300L8-4Q6 8 0 8T-8-4Z"/><path stroke="#f8f8f3" stroke-width="3" stroke-linecap="round" fill="none" d="M0 8V34M-10 35H10"/><circle cx="-2" cy="-12" r="1.6" fill="#fff"/><circle cx="3" cy="-6" r="1.6" fill="#fff"/></g>`;
const BILD = {
  glaeser: glas(35, 13) + glas(65, -13) + `<path stroke="#f3bf3c" stroke-width="3" stroke-linecap="round" d="M50 4V11M39 7L42 13M61 7L58 13"/>`,
  ringe: `<circle cx="37" cy="60" r="22" fill="none" stroke="#f3bf3c" stroke-width="7"/><circle cx="63" cy="60" r="22" fill="none" stroke="#fbd974" stroke-width="7"/><path fill="none" stroke="#f3bf3c" stroke-width="7" d="M53 45A22 22 0 0 1 58 67"/><path fill="#f8f8f3" d="M53 20H73L79 28 63 41 47 28Z"/><path fill="#b8bc8e" d="M53 20H63L57 28H47ZM63 41 57 28H69Z"/>`,
  torte: `<path fill="#f8f8f3" d="M36 24H64V42H36ZM27 44H73V63H27ZM18 65H82V86H18Z"/><path fill="#b8bc8e" d="M64 24V42H56V24ZM73 44V63H62V44ZM82 65V86H68V65Z"/><path fill="none" stroke="#7a7f41" stroke-width="3" d="M27 49Q33 56 39 49T50 49 62 49 73 49M18 70Q26 78 34 70T50 70 66 70 82 70"/><path fill="#7a7f41" d="M50 21C38 14 42 5 50 10 58 5 62 14 50 21Z"/><path stroke="#f3bf3c" stroke-width="4" stroke-linecap="round" d="M12 89H88"/>`,
  teller: `<circle cx="50" cy="52" r="27" fill="#f8f8f3"/><circle cx="50" cy="52" r="18" fill="none" stroke="#b8bc8e" stroke-width="2.5"/><path fill="#7a7f41" d="M50 62C36 53 41 42 50 48 59 42 64 53 50 62Z"/><path stroke="#f3bf3c" stroke-width="4" stroke-linecap="round" fill="none" d="M12 26V38Q12 45 15 45T18 38V26M15 26V80M88 80V26Q80 34 82 54H88"/>`,
  tanz: `<path stroke="#f8f8f3" stroke-width="2.5" d="M50 4V22"/><circle cx="50" cy="50" r="28" fill="#b8bc8e"/><path fill="#959a5d" d="M50 22A28 28 0 0 1 50 78 40 40 0 0 0 50 22Z"/><path fill="none" stroke="#f8f8f3" stroke-width="2" d="M24 40H76M22 51H78M26 63H74M50 22V78M50 22Q26 50 50 78M50 22Q74 50 50 78"/><path stroke="#f3bf3c" stroke-width="3" stroke-linecap="round" d="M10 22 18 28M90 22 82 28M8 74 16 70M92 74 84 70M14 48H6M86 48H94"/>`,
};

/* Kleine Bilder zu den Hinweisen */
const INFO = {
  kleidung: `<path fill="#3c3e1f" d="M12 24 24 16 30 26 36 16 48 24V84H12Z"/><path fill="#f8f8f3" d="M24 16H36L30 46Z"/><path fill="#676c31" d="M30 27 23 22V32ZM30 27 37 22V32Z"/><path fill="#a1a669" d="M64 18Q70 30 76 18L80 42 92 84H48L60 42Z"/><path fill="#676c31" d="M60 40H80V46H60Z"/>`,
  anreise: `<path fill="#676c31" d="M10 62Q10 48 26 46L36 30Q38 27 42 27H64Q68 27 71 30L80 46Q92 48 92 60V70H10Z"/><path fill="#e2e4d1" d="M35 46 42 33H53V46ZM58 33H65L72 46H58Z"/><path fill="#f3bf3c" d="M84 53H92V59H84Z"/><circle cx="30" cy="71" r="10" fill="#262b14"/><circle cx="73" cy="71" r="10" fill="#262b14"/><circle cx="30" cy="71" r="4" fill="#f8f8f3"/><circle cx="73" cy="71" r="4" fill="#f8f8f3"/>`,
  bett: `<path fill="#6a5236" d="M8 26H15V80H8ZM85 46H92V80H85Z"/><path fill="#a1a669" d="M15 52H85V70H15Z"/><path fill="#f8f8f3" stroke="#aeb18e" stroke-width="2" d="M18 40H40Q44 40 44 45V52H18Z"/><path fill="#676c31" d="M44 52Q44 44 54 44H85V60H44Z"/><path fill="#f3bf3c" d="M74 10A13 13 0 1 0 86 28 11 11 0 0 1 74 10Z"/>`,
  geschenk: `<path fill="#a1a669" d="M16 46H84V86H16Z"/><path fill="#7a7f41" d="M11 32H89V48H11Z"/><path fill="#f3bf3c" d="M44 32H56V86H44Z"/><path fill="none" stroke="#f3bf3c" stroke-width="6" d="M50 32C24 34 24 10 38 13 46 15 50 32 50 32S54 15 62 13C76 10 76 34 50 32Z"/>`,
  kinder: `<path fill="none" stroke="#6b6b52" stroke-width="2" d="M34 56Q30 74 46 90M64 46Q68 70 46 90"/><path fill="#676c31" d="M34 12C50 12 54 28 50 38 46 50 38 54 34 56 30 54 22 50 18 38 14 28 18 12 34 12Z"/><path fill="#f3bf3c" d="M66 6C80 6 84 20 80 30 77 40 70 44 65 46 60 44 54 40 51 30 48 18 54 6 66 6Z"/><path fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round" opacity=".7" d="M24 30Q24 22 30 19M57 22Q58 15 63 13"/>`,
  kamera: `<path fill="#3c3e1f" d="M10 32H30L36 22H64L70 32H90V80H10Z"/><path fill="#a1a669" d="M10 42H90V50H10Z"/><circle cx="50" cy="55" r="20" fill="#f8f8f3"/><circle cx="50" cy="55" r="14" fill="#4b4e2e"/><path fill="#e3e4d2" d="M50 63C40 56 44 49 50 53 56 49 60 56 50 63Z"/><path fill="#f3bf3c" d="M76 36H84V40H76Z"/>`,
  herz: `<path fill="#7a7f41" d="M50 84C-4 48 22 10 50 32 78 10 104 48 50 84Z"/>`,
};

/* Texte einsetzen */
const T = {
  name1: p1.vorname, name2: p2.vorname,
  voll1: `${p1.vorname} ${p1.nachname}`, voll2: `${p2.vorname} ${p2.nachname}`,
  initialen: `${p1.vorname[0]}&${p2.vorname[0]}`,
  datum: start.toLocaleDateString("de-DE", { weekday: "long", day: "numeric", month: "long", year: "numeric", ...TZ }),
  kurzdatum: start.toLocaleDateString("de-DE", { day: "numeric", month: "long", year: "numeric", ...TZ }),
  ortname: C.ort.name, adresse: C.ort.adresse, orthinweis: C.ort.hinweis, text: C.text,
  frist: new Date(C.rsvp.bis + "T12:00:00Z").toLocaleDateString("de-DE", { day: "numeric", month: "long", year: "numeric", ...TZ }),
};
if (C.offen) T.datum = T.kurzdatum = "Datum folgt";
all("[data-t]").forEach(e => e.textContent = T[e.dataset.t]);
const V = window.VORSCHAU; // 1 = Studio neben dem Formular, 2 = Entwurf mit Umschlag
document.title = `Hochzeit ${p1.vorname} und ${p2.vorname}`;
$("beispiel").hidden = !C.beispiel;
$("ablauf").innerHTML = C.ablauf.map(([z, t, d, b]) => `<li><svg viewBox="0 0 100 100" aria-hidden="true">${BILD[b] || BILD.ringe}</svg><time>${esc(z)}</time><h3>${esc(t)}</h3><p>${esc(d)}</p></li>`).join("");
$("infos").innerHTML = C.infos.map(([t, d, ...mehr]) => { const f = mehr.find(Array.isArray), b = mehr.find(x => typeof x === "string"); return `<div><svg viewBox="0 0 100 100" aria-hidden="true">${INFO[b] || INFO.herz}</svg><dt>${esc(t)}</dt><dd>${esc(d)}${f ? `<div class="farben">${f.map(c => `<i style="background:${esc(c)}"></i>`).join("")}</div>` : ""}</dd></div>`; }).join("");

/* Leere Bereiche ausblenden. Die Spitzenkante darunter nimmt dann die Farbe des Bereichs, der wirklich darüber liegt. */
const [tagB, ortB, wissenB] = [$("ablauf"), $("maps"), $("infos")].map(e => e.closest("section"));
$("maps").parentElement.hidden = !C.ort.adresse;
if (!C.ablauf.length) { tagB.hidden = true; ortB.style.setProperty("--vor", C.fotos?.length ? "#e2e3d1" : "var(--papier)"); }
else if (C.fotos?.length) tagB.style.setProperty("--vor", "#e2e3d1");
if (!C.infos.length) { wissenB.hidden = true; $("antwort").classList.remove("kante"); }

/* Solange das Datum offen ist, bleiben nur Umschlag, Namen und „Datum folgt“ */
if (C.offen) { all("main>section").forEach(e => e.hidden = true); document.querySelector(".top .btn").hidden = true; }
/* Öffentliches Muster: sagt, dass alles erfunden ist, und führt zur Verkaufsseite */
const werbung = C.muster ? `<p class="links"><a class="btn" target="_blank" rel="noopener" href="${esc(C.muster)}">Eigene Einladung gestalten</a></p>` : "";
if (werbung) document.querySelector("footer b").insertAdjacentHTML("afterend", `<div class="werbung"><p>Das ist ein Muster von Gentle Weddings. Paar, Ort und Datum sind erfunden.</p>${werbung}</div>`);

/* Nach der Antwortfrist und nach dem Fest spricht die Seite anders */
const vorbei = Date.now() > ende;
if (vorbei) {
  $("gruesse").textContent = "Danke, dass ihr dabei wart";
  document.querySelector("[data-t=text]").textContent = C.danke || "Ihr habt diesen Tag für uns unvergesslich gemacht. Wir denken jeden Tag daran zurück.";
  document.querySelector(".count .links").hidden = $("antwort").hidden = document.querySelector(".top .btn").hidden = true;
} else if (Date.now() > new Date(C.rsvp.bis + "T23:59:59+02:00")) $("bitte").textContent = `Die Antwortfrist war am ${T.frist}. Gebt uns bitte so schnell wie möglich Bescheid.`;

/* Persönliche Anrede: einladung.de/?gast=Familie+Müller */
const gast = (new URLSearchParams(location.search).get("gast") || "").slice(0, 60);
$("gast").textContent = gast ? `Für ${gast}` : "Für euch";
if (gast) $("name").value = gast;

/* Tulpen */
const FARBEN = [["#c9ab62", "#dcc27f", "#ecd9a6"], ["#e2dfc8", "#f1efdf", "#fbfaf1"], ["#676c31", "#808549", "#93966c"], ["#ddd2b0", "#ece4c9", "#f8f3e0"], ["#a6a885", "#c5cb99", "#d9ddb8"]];
const kopf = ([a, b, c]) => `<path fill="${a}" d="M0 0C-34-20-36-74-13-108 8-84 8-40 0 0ZM0 0C34-20 36-74 15-106-8-84-8-40 0 0Z"/>
<path fill="${b}" d="M0 0C-50-4-54-60-37-100-13-80 2-44 0 0Z"/><path fill="${a}" d="M0 0C50-4 54-60 37-100 13-80-2-44 0 0Z"/>
<path fill="${c}" d="M0 2C-33-8-33-58-2-94-6-60-6-28 0 2Z"/><path fill="${b}" d="M0 2C33-8 31-58-2-94-6-60-6-28 0 2Z"/>`;
const blatt = (h, s, a, b) => `<path fill="${a}" d="M0 0C${-34 * s}${-h * .3} ${-52 * s}${-h * .7} ${-40 * s}${-h}C${-8 * s}${-h * .75} ${14 * s}${-h * .3} 0 0Z"/><path fill="${b}" d="M0 0C${-16 * s}${-h * .35} ${-34 * s}${-h * .7} ${-40 * s}${-h}C${-8 * s}${-h * .75} ${14 * s}${-h * .3} 0 0Z"/>`.replace(/(\d)-/g, "$1 -");
const feld = W => {
  let s = 7; const r = () => (s = s * 16807 % 2147483647) / 2147483647;
  const reihe = (n, y, k, hell, stiel, bl) => Array.from({ length: n }, (_, i) => {
    const x = (i + .5 + (r() - .5) * .55) * W / n, h = 205 + r() * 120, d = (r() - .5) * 36, f = FARBEN[Math.floor(r() * 5)];
    return `<g transform="translate(${x.toFixed()} ${y}) scale(${k})" opacity="${hell}"><g>
<path fill="none" stroke="${stiel}" stroke-width="8" d="M0 0Q0 ${-h * .6} ${d} ${-h}"/>${blatt(h * .72, 1, ...bl)}${blatt(h * .58, -1, ...bl)}
<g transform="translate(${d} ${-h + 3}) rotate(${d * .5})">${kopf(f)}</g></g></g>`;
  }).join("");
  return `<g class="welle"><path fill="#b9bca0" d="M0 330Q${W*.25} 250 ${W*.53} 310T${W} 280V480H0Z"/>` +
    reihe(Math.round(W / 46), 420, .5, .62, "#95aa75", ["#95aa75", "#a9bc8b"]) +
    `</g><g class="welle">` + `<path fill="#879e63" d="M0 400Q${W*.33} 370 ${W*.66} 400T${W} 390V480H0Z"/>` +
    reihe(Math.round(W / 71), 470, .82, 1, "#6e844e", ["#637745", "#7d955a"]) +
    `<path fill="#5a6d3e" d="M0 455Q${W*.25} 435 ${W*.58} 455T${W} 445V485H0Z"/>` +
    `</g><g class="welle">` + reihe(Math.round(W / 118), 510, 1.12, 1, "#546737", ["#425329", "#5d713e"]) + "</g>";
};
all(".field").forEach(f => f.innerHTML = feld(+f.dataset.w));

/* Rosen, Eukalyptus, Schleierkraut */
const ROSA = ["#d6d9ae", "#e4e6c6", "#f1f2de", "#b7bc83"], ROT = ["#d3b878", "#e4cd98", "#f1e1bb", "#ae8f4c"], CREME = ["#e6dfc6", "#f3eedb", "#fdfbf1", "#c9bf9a"], WEIN = ["#616531", "#767b43", "#888c62", "#464921"];
const rose = (x, y, k, [a, b, c, d], w = 0) => {
  const ring = (n, r, l, q, f, v) => Array.from({ length: n }, (_, i) => `<ellipse cx="${r}" rx="${l}" ry="${q}" fill="${i % 2 ? f[0] : f[1]}" transform="rotate(${i * 360 / n + v})"/>`).join("");
  return `<g transform="translate(${x} ${y}) scale(${k}) rotate(${w})"><g class="bl" stroke="${d}" stroke-opacity=".32" stroke-width="1.2">${ring(8, 24, 16, 18, [a, b], 0)}${ring(7, 16, 13, 14, [b, c], 20)}${ring(5, 8.5, 9.5, 10, [c, b], 8)}<circle r="8" fill="${a}"/><path fill="none" stroke-opacity=".8" stroke-width="1.8" stroke-linecap="round" d="M-4 1A4.5 4.5 0 1 1 3 4M1-1A2 2 0 0 1 0 2"/></g></g>`;
};
const zweig = (x, y, w, k = 1, n = 7, f = ["#768a69", "#9dae8a"]) => `<g transform="translate(${x} ${y}) rotate(${w}) scale(${k})"><g class="zw"><path fill="none" stroke="#62755a" stroke-width="2.5" d="M0 0Q${n * 9}-10 ${n * 18} 0"/>${Array.from({ length: n }, (_, i) => {
  const px = 14 + i * 17, py = -4.5 * Math.sin(px / (n * 18) * Math.PI), g = 1 - i / n * .55;
  return `<g transform="translate(${px} ${py}) scale(${g})"><ellipse cx="7" cy="-13" rx="9" ry="13" fill="${f[0]}" transform="rotate(24)"/><ellipse cx="7" cy="13" rx="9" ry="13" fill="${f[1]}" transform="rotate(-24)"/></g>`;
}).join("")}<ellipse cx="${n * 18 + 5}" rx="8" ry="4" fill="${f[1]}"/></g></g>`;
const schleier = (x, y, w, k = 1) => `<g transform="translate(${x} ${y}) rotate(${w}) scale(${k})"><g class="zw"><path fill="none" stroke="#84966f" stroke-width="1.5" d="M0 0 70 0M22 0 50-22M22 0 48 20M42 0 72-14M42 0 70 15"/>${[[72, 0], [52, -23], [50, 21], [74, -15], [72, 16], [60, -9], [38, -14], [36, 12]].map(([a, b]) => `<circle cx="${a}" cy="${b}" r="5" fill="#f8f8f3" stroke="#c7c9ac"/>`).join("")}</g></g>`;

/* Blumenbogen um die Namen */
const auf = (g, r = 262) => [300 + r * Math.cos(g * Math.PI / 180), 300 + r * Math.sin(g * Math.PI / 180)].map(Math.round);
$("bogen").innerHTML = `<path fill="#aeb18e" opacity=".45" d="M52 920V312A256 256 0 0 1 564 312V920Z"/><path fill="#f8f8f3" d="M40 920V300A260 260 0 0 1 560 300V920Z"/>
<path class="gold" pathLength="1" fill="none" stroke="#b99b52" stroke-width="2.5" d="M56 920V300A244 244 0 0 1 544 300V920"/><path class="gold" pathLength="1" fill="none" stroke="#b99b52" d="M64 920V300A236 236 0 0 1 536 300V920"/>` +
  [[178, 96, 1.1], [190, 118, .9], [212, 215, .9], [232, 250, .8], [262, 285, .8], [292, 22, 1.1], [300, 40, 1], [285, 330, .8]].map(([g, w, k]) => zweig(...auf(g), w, k)).join("") +
  [[196, 150, 1], [222, 235, 1], [248, 262, 1], [274, 290, 1], [298, 5, .9]].map(([g, w, k]) => schleier(...auf(g), w, k)).join("") +
  [[183, .62, CREME], [194, .85, ROSA], [209, 1.15, ROT], [227, 1.35, CREME], [244, 1.05, WEIN], [259, 1.45, ROSA], [276, 1.1, ROT], [290, .85, CREME], [301, .6, ROSA]].map(([g, k, f], i) => rose(...auf(g, 262 + (i % 2 ? 8 : -4)), k, f, i * 25)).join("") +
  zweig(556, 590, -96, .9) + zweig(556, 660, 84, 1) + zweig(566, 640, -30, .55, 4) + schleier(552, 590, -120, .9) + schleier(556, 690, 110, .9) +
  rose(560, 575, .7, CREME) + rose(552, 632, 1.15, ROT, 20) + rose(568, 694, .85, ROSA, 40);

$("bogen").querySelectorAll(".zw").forEach((e, i) => e.style.setProperty("--i", i));
$("bogen").querySelectorAll(".bl").forEach((e, i) => e.style.setProperty("--i", i));

const ecke = zweig(150, 60, 12, 1.4, 8) + zweig(60, 150, 78, 1.4, 8) + zweig(120, 120, 45, 1.3, 7) + zweig(170, 30, -4, 1.1) + schleier(150, 110, 25, 1.4) + schleier(90, 160, 65, 1.4) +
  rose(40, 40, 2.2, ROT) + rose(125, 55, 1.6, CREME, 30) + rose(52, 135, 1.7, ROSA, 10) + rose(118, 128, 1.2, WEIN) + rose(190, 28, 1, ROSA) + rose(24, 208, 1.1, CREME, 50);
all(".ecke").forEach(e => e.innerHTML = ecke);
all(".zier").forEach(e => e.innerHTML = zweig(18, 0, 0, 1, 7) + `<g transform="scale(-1 1)">${zweig(18, 0, 0, 1, 7)}</g>` + rose(-36, 6, .6, CREME) + rose(36, 6, .6, CREME) + rose(0, 0, .95, ROT));
document.querySelector(".gruen").innerHTML = zweig(20, 4, -8, 1.1, 7) + zweig(20, 10, 14, .8, 6) + `<g transform="scale(-1 1)">${zweig(20, 4, -8, 1.1, 7) + zweig(20, 10, 14, .8, 6)}</g>` + schleier(40, 0, 2, 1) + schleier(-40, 0, 178, 1) + rose(-68, 4, .75, CREME) + rose(68, 4, .75, CREME);

/* Brautstrauß und Briefmarke */
$("strauss").innerHTML = `<g fill="none" stroke-width="7" stroke-linecap="round">${[-70, -46, -24, 0, 22, 46, 72].map((d, i) => `<path stroke="${i % 2 ? "#6e844e" : "#5a6d3e"}" d="M${220 - d * 1.5} 260Q${220 - d * .2} 390 ${220 + d} 540"/>`).join("")}</g>` +
  [[80, 170, 200], [100, 90, 225], [170, 50, 255], [270, 50, 285], [345, 95, 318], [365, 180, 345], [90, 255, 165], [350, 260, 15]].map(([x, y, w]) => zweig(x, y, w, 1.05, 6)).join("") +
  [[120, 60, 240], [220, 40, 270], [325, 65, 300], [70, 215, 180], [375, 225, 0]].map(([x, y, w]) => schleier(x, y, w, 1.1)).join("") +
  [[95, 150, 1.2, CREME], [150, 90, 1.3, ROSA], [228, 70, 1.35, ROT], [305, 95, 1.25, CREME], [350, 165, 1.2, ROSA], [110, 230, 1.25, ROT], [335, 245, 1.25, WEIN], [165, 165, 1.55, WEIN], [262, 155, 1.6, ROSA], [205, 235, 1.65, CREME], [280, 260, 1.3, ROT], [160, 290, 1.1, ROSA], [230, 305, 1.1, WEIN]].map((r, i) => rose(...r, i * 17)).join("") +
  `<path fill="#f8f8f3" d="M196 385Q220 376 246 385L250 425Q222 436 192 425Z"/><path fill="#d3d4c1" d="M196 398Q220 389 247 398V404Q220 396 195 404ZM194 414Q220 405 249 414V420Q220 411 193 420Z"/><path fill="#f8f8f3" d="M220 404C170 366 140 384 150 408 158 428 196 420 220 404ZM222 404C272 366 302 384 292 408 284 428 246 420 222 404Z"/><path fill="#d3d4c1" d="M216 408 178 520 194 512 204 524 226 410ZM226 408 262 516 248 510 238 522 218 410Z"/><ellipse cx="221" cy="405" rx="13" ry="11" fill="#f8f8f3" stroke="#bcbea3"/>`;
document.querySelector(".marke").innerHTML = `<path fill="#f8f8f3" stroke="#a9ac89" stroke-width="7" stroke-dasharray="0 9.2" stroke-linecap="round" d="M4 4H80V96H4Z"/><path fill="#cdd0b1" d="M10 10H74V90H10Z"/><g transform="translate(42 66) scale(.5)">${kopf(FARBEN[0])}</g><path stroke="#5a6d3e" stroke-width="3" d="M42 66V84"/>`;

/* Blütenregen */
const regen = (e, n) => e.innerHTML = Array.from({ length: n }, (_, i) => {
  const z = (i * 61) % 100, d = 9 + (i * 37) % 8;
  return `<i style="left:${z}%;--s:${.6 + (i * 29 % 10) / 12};--x:${(i % 2 ? 1 : -1) * (30 + i * 13 % 70)}px;animation-duration:${d}s;animation-delay:-${(i * 53) % 17}s;background:${["#f8f8f3", "#959a5d", "#e2e4d1", "#84894f"][i % 4]}"></i>`;
}).join("");
all(".regen").forEach(e => regen(e, 18));

/* Kalenderblatt */
{
  const teil = Object.fromEntries(new Intl.DateTimeFormat("en-CA", { year: "numeric", month: "2-digit", day: "2-digit", ...TZ }).formatToParts(start).map(p => [p.type, +p.value]));
  const vor = (new Date(Date.UTC(teil.year, teil.month - 1, 1)).getUTCDay() + 6) % 7, tage = new Date(Date.UTC(teil.year, teil.month, 0)).getUTCDate();
  $("blatt").innerHTML = `<h3>${start.toLocaleDateString("de-DE", { month: "long", year: "numeric", ...TZ })}</h3><div>${["Mo", "Di", "Mi", "Do", "Fr", "Sa", "So"].map(t => `<b>${t}</b>`).join("")}${"<i></i>".repeat(vor)}${Array.from({ length: tage }, (_, i) => i + 1 === teil.day ? `<strong><svg viewBox="0 0 60 56" aria-hidden="true"><path fill="#676c31" d="M30 54C-14 26 4-8 30 11 56-8 74 26 30 54Z"/></svg><span>${i + 1}</span></strong>` : `<span>${i + 1}</span>`).join("")}</div>`;
}

/* Fotos erscheinen, sobald sie in config.js stehen */
if (C.fotos?.length) { $("fotos").hidden = false; document.querySelector(".rolle").innerHTML = C.fotos.map(([u, t]) => `<img loading="lazy" src="${esc(u)}" alt="${esc(t || "")}">`).join(""); }
$("liner").innerHTML = [[130, 62, .5, 0], [215, 112, .55, 3], [280, 180, .62, 0], [345, 112, .55, 2], [430, 62, .5, 4], [280, 82, .5, 2]].map(([x, y, k, f]) => `<g transform="translate(${x} ${y}) scale(${k} ${-k}) translate(0 50)">${kopf(FARBEN[f])}</g>`).join("");

/* Gutshaus mit Lichterkette */
const baum = (x, k, a, b) => `<g transform="translate(${x} 372) scale(${k})"><path fill="#6a5236" d="M-9 0-5-120H5L9 0Z"/><path fill="${a}" d="M0-300C70-300 96-230 84-170 80-110 40-84 0-84S-80-110-84-170C-96-230-70-300 0-300Z"/><path fill="${b}" d="M-10-292C-72-286-88-220-78-170-60-120-30-140-22-190-16-230 20-262-10-292Z"/></g>`;
const bogen = (x, y, w, h, c) => `<path fill="${c}" d="M${x} ${y}v${-h}a${w / 2} ${w / 2} 0 0 1 ${w} 0v${h}Z"/>`;
const birnen = Array.from({ length: 25 }, (_, i) => { const t = i / 24, u = (t * 4) % 1; return [170 + t * 860, 236 + 116 * u * (1 - u)]; });
$("haus").innerHTML = `<circle cx="905" cy="82" r="46" fill="#fdf8e6"/>
<path fill="#b5b897" d="M0 300Q260 210 560 280T1200 240V400H0Z"/>${baum(120, .85, "#7d935e", "#93ac6f")}${baum(1090, .95, "#7d935e", "#93ac6f")}
<path fill="#f8f8f3" d="M330 180H870V372H330Z"/><path fill="#dbdccf" d="M720 180H870V372H720Z"/>
<path fill="#4b4e2e" d="M306 184 366 104H834L894 184Z"/><path fill="#36391e" d="M720 184V104H834L894 184Z"/>
<path fill="#36391e" d="M420 74h30v44h-30ZM750 74h30v44h-30Z"/>
<path fill="#f8f8f3" d="M510 372V150L600 82 690 150V372Z"/><path fill="none" stroke="#4b4e2e" stroke-width="13" stroke-linejoin="round" d="M498 158 600 81 702 158"/>
<circle cx="600" cy="142" r="17" fill="#f7c948"/>
${[355, 430, 730, 805].map(x => bogen(x, 258, 36, 34, "#f7c948") + bogen(x, 350, 36, 44, "#f7c948")).join("")}
${[535, 635].map(x => bogen(x, 246, 30, 34, "#f7c948")).join("")}${bogen(568, 372, 64, 66, "#3b3e21")}<path stroke="#686a4b" stroke-width="2" d="M600 274V372"/>
<path fill="#6e844e" d="M0 366Q600 346 1200 366V400H0Z"/><path fill="#dadcc5" d="M574 372H626L672 400H528Z"/>
${baum(228, .62, "#5a6d3e", "#6e844e")}${baum(985, .6, "#5a6d3e", "#6e844e")}
<g class="auto"></g>
<path fill="none" stroke="#262b14" stroke-width="2" d="M${birnen.map(p => p.map(n => n.toFixed(1)).join(" ")).join("L")}"/>${birnen.map(([x, y]) => `<circle cx="${x}" cy="${y + 7}" r="6" fill="#ffe08a" stroke="#d9971c"/>`).join("")}`;

window.MALE = { rose, zweig, schleier, baum, kopf, esc, ROSA, ROT, CREME, WEIN, FARBEN }; // für szenen.js

/* Umschlag */
const cover = $("cover"), main = $("main");
document.body.classList.add("zu");
$("open").onclick = () => {
  cover.classList.add("auf"); $("open").disabled = true; spiele();
  setTimeout(() => document.body.classList.add("da"), matchMedia("(prefers-reduced-motion:reduce)").matches ? 0 : 2700);
  const ruhig = matchMedia("(prefers-reduced-motion:reduce)").matches;
  setTimeout(() => { main.inert = false; document.body.classList.remove("zu"); $("musik").hidden = !C.musik; $("runter").hidden = !!C.offen; scrollTo(0, 0); }, ruhig ? 50 : 3100);
};

$("runter").onclick = () => document.querySelector("header+section").scrollIntoView({ behavior: matchMedia("(prefers-reduced-motion:reduce)").matches ? "auto" : "smooth" });
addEventListener("scroll", () => { if (scrollY > innerHeight * .25) $("runter").classList.add("weg"); }, { passive: true });

if (V === 1) { cover.hidden = true; main.inert = false; document.body.classList.remove("zu"); document.body.classList.add("da", "vorschau"); }

/* Was nicht zu sehen ist, steht still. Das schont den Akku. */
const blick = new IntersectionObserver(l => l.forEach(e => e.target.classList.toggle("aus", !e.isIntersecting)), { rootMargin: "120px" });
all("header,.story,.place,footer").forEach(e => blick.observe(e));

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
/* Auf Vercel kommt der Termin von einer echten Adresse: Das iPhone öffnet sie direkt im Kalender. Sonst bleibt es bei der Datei oben. */
if (window.VORSCHAU === 0) { $("ics").href = "termin.ics"; $("ics").removeAttribute("download"); }
$("ics").hidden = self !== top; // eingebettete Vorschauen sperren Downloads
const apple = /iPhone|iPad|iPod|Macintosh/.test(navigator.userAgent);
if (apple && !$("ics").hidden) { $("ics").textContent = "In Apple Kalender eintragen"; $("ics").className = "btn"; $("gcal").className = "btn line"; $("gcal").before($("ics"), " "); }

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
const setP = n => { n = Math.max(1, Math.min(C.rsvp.maxPersonen, n)); $("personen").value = n; $("minus").disabled = n === 1; $("plus").disabled = n === C.rsvp.maxPersonen; $("plaetze").hidden = n < C.rsvp.maxPersonen; $("plaetze").textContent = `Mehr als ${n} ${n === 1 ? "Person ist" : "Personen sind"} hier nicht vorgesehen. Meldet euch bei uns, wenn ihr mehr seid.`; menue(n); };
const zeige = () => $("details").hidden = $("nein").checked;
const merke = () => { zeige(); try { sessionStorage[KEY] = JSON.stringify({ m: waehlt(), nein: $("nein").checked, p: +$("personen").value, f: felder.map(i => $(i).value) }); } catch {} };
setP(2);
try { const d = JSON.parse(sessionStorage[KEY]); entwurf = true; $("nein").checked = d.nein; setP(d.p); menue(d.p, d.m || []); felder.forEach((i, k) => $(i).value = d.f[k] || $(i).value); } catch {}
zeige();
/* Meldet dem Paar, dass die persönliche Einladung angesehen oder der Umschlag geöffnet wurde */
const melde = auf => { if (token && C.rsvp.endpoint) fetch(`${C.rsvp.endpoint}?a=gesehen`, { method: "POST", keepalive: true, headers: { "Content-Type": "application/json" }, body: JSON.stringify({ token, auf }) }).catch(() => {}); };
$("open").addEventListener("click", () => melde(true));
/* Persönlicher Link (?e=…) oder frühere Antwort: Daten vom Server holen */
if (token && C.rsvp.endpoint) fetch(`${C.rsvp.endpoint}?e=${encodeURIComponent(token)}`).then(async r => {
  if (r.status === 404) { token = ""; if (!persoenlich) try { localStorage.removeItem(KEY); } catch {} }
  if (!r.ok) return;
  const g = await r.json();
  melde(false); $("gelesen").hidden = false;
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
const feiern = () => `<svg class="jubel" viewBox="-120 -240 240 250" aria-hidden="true">${window.MALE.paar}</svg><p class="links">${[...all("#gcal,#ics")].filter(a => !a.hidden).map(a => { const k = a.cloneNode(true); k.removeAttribute("id"); return k.outerHTML; }).join(" ")}</p>`;
const konfetti = () => { const r = Object.assign(document.createElement("div"), { className: "regen fest" }); regen(r, 34); document.body.append(r); setTimeout(() => r.remove(), 9000); };
form.onsubmit = async e => {
  e.preventDefault();
  const v = i => $(i).value.trim(), ja = $("ja").checked, R = C.rsvp;
  if (!v("name")) { $("name").value = ""; $("name").reportValidity(); return; }
  const a = { antwort: ja ? "Zusage" : "Absage", name: v("name"), ...(ja && { personen: +$("personen").value, menue: waehlt(), essen: v("essen"), song: v("song") }), nachricht: v("gruss") };
  const L = { antwort: "Antwort", name: "Name", personen: "Personen", menue: "Menüs", essen: "Allergien und Wünsche", song: "Lied", nachricht: "Nachricht" };
  const text = Object.entries(a).map(([k, x]) => [k, Array.isArray(x) ? x.filter(Boolean).join(", ") : x]).filter(([, x]) => x).map(([k, x]) => `${L[k]}: ${x}`).join("\n");
  const vorschau = () => fertig("Vorschau eurer Antwort", "Diese Einladung ist noch nicht mit einem Empfänger verbunden. Es wurde nichts gesendet.", `<pre>${esc(text)}</pre>`);
  if (R.endpoint) {
    $("senden").disabled = true; $("senden").textContent = "Wird gesendet";
    try {
      const r = await fetch(R.endpoint, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ ...a, token }) });
      if (!r.ok) { const f = await r.json().catch(() => ({})); if (f.demo) { if (werbung) { fertig(ja ? "Wir freuen uns auf euch" : "Schade, ihr werdet uns fehlen", "So sehen eure Gäste die Bestätigung. In diesem Muster wird nichts gespeichert.", (ja ? feiern() : "") + werbung); if (ja) konfetti(); } else vorschau(); throw "demo"; } throw f.fehler; }
      try { sessionStorage.removeItem(KEY); localStorage[KEY] = token = (await r.json()).token; } catch {}
      fertig(ja ? "Wir freuen uns auf euch" : "Schade, ihr werdet uns fehlen", "Eure Antwort ist angekommen.", ja ? feiern() : "");
      if (ja) konfetti();
    } catch (x) { if (x !== "demo") fertig("Das hat nicht geklappt", typeof x === "string" ? x : "Eure Antwort wurde nicht gesendet. Prüft bitte eure Verbindung und versucht es noch einmal."); }
    $("senden").disabled = false; $("senden").textContent = "Antwort senden";
  } else if (R.whatsapp || R.email) {
    const url = R.whatsapp ? `https://wa.me/${R.whatsapp}?text=${encodeURIComponent(text)}` : `mailto:${R.email}?subject=${encodeURIComponent(titel)}&body=${encodeURIComponent(text)}`;
    fertig("Fast geschafft", `Schickt uns die Antwort noch per ${R.whatsapp ? "WhatsApp" : "E-Mail"} ab.`, `<pre>${esc(text)}</pre><p class="links" style="margin-bottom:12px"><a class="btn" target="_blank" rel="noopener" href="${esc(url)}">${R.whatsapp ? "WhatsApp öffnen" : "E-Mail öffnen"}</a></p>`);
  } else vorschau();
};

/* Musik: startet mit dem Öffnen, blendet weich ein und pausiert im Hintergrund */
let lied, an = false, blende;
const lautstaerke = (ziel, danach) => {
  clearInterval(blende);
  blende = setInterval(() => {
    const v = lied.volume + Math.sign(ziel - lied.volume) * .03;
    lied.volume = Math.max(0, Math.min(1, Math.abs(ziel - v) < .03 ? ziel : v));
    if (lied.volume === ziel) { clearInterval(blende); danach?.(); }
  }, 60);
};
const zeigeMusik = () => { $("mText").textContent = an ? "Musik aus" : "Musik an"; $("musik").classList.toggle("spielt", an); };
const laden = () => { if (!lied) { lied = new Audio(C.musik); lied.preload = "auto"; lied.loop = true; lied.volume = 0; } };
if (C.musik) addEventListener("load", laden); // vorher laden, damit sie beim Öffnen sofort einsetzt
const spiele = async () => {
  if (!C.musik) return;
  laden();
  try { await lied.play(); an = true; lautstaerke(.6); } catch { an = false; }
  zeigeMusik();
};
$("mitMusik").hidden = !C.musik;
$("musik").onclick = () => { if (an) { an = false; zeigeMusik(); lautstaerke(0, () => lied.pause()); } else spiele(); };
document.addEventListener("visibilitychange", () => { if (lied && an) document.hidden ? lied.pause() : lied.play().catch(() => { an = false; zeigeMusik(); }); });
}
