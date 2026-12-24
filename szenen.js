/* Die kleinen Figuren und die Bilderreise. Zeichnet mit den Blumen aus app.js. */
{
const C = window.EINLADUNG, $ = id => document.getElementById(id), q = s => document.querySelector(s);
const { rose, zweig, schleier, baum, esc, ROSA, ROT, CREME, WEIN } = window.MALE;
const ruhig = matchMedia("(prefers-reduced-motion:reduce)").matches;

/* ---------- Figuren: Füße bei 0/0, Blick nach rechts. Aussehen je Person aus config.figur ---------- */
const dunkler = (f, k) => "#" + [1, 3, 5].map(i => Math.round(parseInt(f.slice(i, i + 2), 16) * k).toString(16).padStart(2, "0")).join("");
const figur = (person, art, frisur, zweite) => {
const F = { kleidung: art, frisur, haut: "#e9b795", haar: "#3a2018", ...person.figur }, HAUT = F.haut, HAAR = F.haar, TUCH = zweite ? "#f1efdf" : "#cdd0b1";
const an = (x, y, k, inhalt) => `<g transform="translate(${x} ${y})"><g class="${k}">${inhalt}</g></g>`;
const bein = (f, schuh) => `<path fill="${f}" d="M-7-2H7L6 70H-6Z"/><path fill="${schuh}" d="M-7 67H6Q17 69 17 78H-7Z"/>`;
const arm = (f, mehr = "") => `<path fill="none" stroke="${f}" stroke-width="11" stroke-linecap="round" d="M0 0Q3 20 1 38"/><circle cx="1" cy="46" r="6" fill="${HAUT}"/>${mehr}`;
const gesicht = `<path fill="${HAUT === "#e9b795" ? "#d9a07e" : dunkler(HAUT, .86)}" d="M-5-164H6V-146H-5Z"/><circle cy="-176" r="19" fill="${HAUT}"/><circle cx="3" cy="-176" r="2" fill="#2a1510"/><circle cx="12" cy="-176" r="2" fill="#2a1510"/><path fill="none" stroke="#a8543f" stroke-width="2" stroke-linecap="round" d="M3-168Q8-163 13-168"/><circle cx="-2" cy="-169" r="3.5" fill="#e58f83" opacity=".55"/>`;
const kurz = `<path fill="${HAAR}" d="M-20-172C-27-206 20-210 21-182 12-190 2-191-7-188-14-186-14-178-15-170Z"/><circle cx="-15" cy="-173" r="4.5" fill="${HAUT}"/>`;
const haarLang = `<path fill="${HAAR}" d="M-20-180C-24-210 22-212 21-182L14-184C18-150 8-128-8-124-26-124-30-140-24-158Z"/>`;
const pony = `<path fill="${HAAR}" d="M-20-172C-26-206 22-210 21-180 12-192 0-192-6-184-10-178-12-172-14-162Z"/>`;
const mehr = (F.bart ? `<path fill="${HAAR}" d="M-15-174C-13-166-8-172-2-171 4-176 14-175 18-171 19-160 12-153 3-153-7-153-14-160-15-174Z"/><path fill="none" stroke="#c98a76" stroke-width="2.5" stroke-linecap="round" d="M5-166Q9-163 13-166"/>` : "") +
  (F.brille ? `<g fill="none" stroke="#2a1510" stroke-width="1.6"><circle cx="2" cy="-176" r="5.5"/><circle cx="14" cy="-176" r="5.5"/><path d="M-4-177-15-179"/></g>` : "");
const locken = [[-16, -170], [-20, -180], [-17, -191], [-8, -198], [3, -199], [13, -195], [19, -187]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="8.5" fill="${HAAR}"/>`).join("");
const tuch = `<path fill="${TUCH}" d="M20-184C18-205-16-206-22-184-26-166-22-150-20-140-8-134 10-134 18-141 14-150 6-154-4-158-15-166-14-186 0-189 9-191 16-189 20-184Z"/><path fill="none" stroke="#aeb18e" stroke-width="1.5" d="M-18-150Q-4-142 12-146"/>`;
// Haare hinter und vor dem Gesicht
const hinten = { lang: haarLang, dutt: `<circle cx="-15" cy="-199" r="10" fill="${HAAR}"/>` }[F.frisur] || "";
const kopf = gesicht + mehr + ({ kurz, lang: pony, dutt: pony, locken, kopftuch: tuch }[F.frisur] || `<circle cx="-15" cy="-173" r="4.5" fill="${HAUT}"/>`);
const jacke = (f, hemd, extra) => `<path fill="${f}" d="M-20-144Q0-155 20-144L17-72H-17Z"/><path fill="${hemd}" d="M-6-150H12L6-108Z"/>${extra}`;
const mannSteht = (f, hose, hemd, extra = "") => an(-7, -78, "bein a", bein(hose, "#2a1510")) + an(7, -78, "bein b", bein(hose, "#2a1510")) +
  `<g class="koerper">${an(-16, -137, "arm a", arm(f))}${hinten}${jacke(f, hemd, extra)}${kopf}${an(16, -137, "arm b", arm(f))}</g>`;
const mannKniet = (f, hose, hemd) => `<path fill="none" stroke="${hose}" stroke-width="15" stroke-linecap="round" stroke-linejoin="round" d="M4-34H30V-8M-5-34-9-8H-36"/><path fill="#2a1510" d="M23-8H38Q48-6 48 0H23ZM-46-14-36-14V0H-46Z"/><g transform="translate(0 46)">${hinten}${jacke(f, hemd, "")}${kopf}<path fill="none" stroke="${f}" stroke-width="11" stroke-linecap="round" d="M14-136Q30-116 48-132"/><circle cx="54" cy="-136" r="6" fill="${HAUT}"/><path fill="#595e24" d="M46-154H66V-143H46Z"/><circle cx="56" cy="-160" r="6" fill="none" stroke="#f3bf3c" stroke-width="3"/><path fill="#fff" d="M52-170H60L56-164Z"/></g>`;
const FLIEGE = `<path fill="#3c3e1f" d="M3-146-6-151V-141ZM3-146 12-151V-141Z"/><circle cx="-11" cy="-128" r="4.5" fill="#7a7f41"/>`;
const frauAlltag = (f, d) => an(-6, -70, "bein a", `<g transform="scale(.8 .9)">${bein(HAUT, d)}</g>`) + an(6, -70, "bein b", `<g transform="scale(.8 .9)">${bein(HAUT, d)}</g>`) +
  `<g class="koerper">${hinten}${an(-11, -136, "arm a", arm(HAUT))}<path fill="${f}" d="M-12-144Q0-152 13-144L13-112 29-48Q0-40-29-48L-13-112Z"/><path fill="${d}" d="M-13-114H13V-107H-13Z"/>${kopf}${an(12, -136, "arm b", arm(HAUT))}</g>`;
const strauss = `<g transform="translate(4 44) scale(.42)">${zweig(0, 0, 150, .7, 4)}${zweig(0, 0, 30, .7, 4)}${rose(-18, 6, .7, CREME)}${rose(18, 6, .7, ROSA)}${rose(0, -10, .8, ROT)}</g>`;
const braut = an(-6, -70, "bein a", bein("#fff", "#f8f8f3")) + an(6, -70, "bein b", bein("#fff", "#f8f8f3")) +
  `<g class="koerper"><path fill="#fff" opacity=".8" stroke="#cdcfba" d="M-2-198C-36-190-50-100-74-6Q-34 2-8-24Z"/>${hinten}${an(-11, -136, "arm a", arm(HAUT))}<path fill="#fffdfb" stroke="#cfd1bf" stroke-width="1.5" d="M-12-144Q0-138 13-144L12-112C24-70 36-34 42-3Q0 6-44-3C-38-34-26-70-12-112Z"/><path fill="#e2e3d5" d="M12-112C24-70 36-34 42-3L20 1C18-40 10-80 4-112Z"/><path fill="none" stroke="#bfc1a8" stroke-width="2.5" stroke-dasharray="0 6" stroke-linecap="round" d="M-41-12Q0-4 40-12"/><path fill="#b99b52" d="M-12-114H12V-110H-12Z"/>${kopf}<circle cx="-13" cy="-192" r="5" fill="#aaaf79"/><circle cx="-5" cy="-198" r="5.5" fill="#fdfbf1"/><circle cx="4" cy="-199" r="5" fill="#767b41"/>${an(12, -136, "arm b", arm(HAUT, strauss))}</g>`;
const anzug = F.kleidung === "anzug", [jackett, hose] = zweite ? ["#7a6a55", "#4a4238"] : ["#4f7a8a", "#34465a"];
return {
  HAUT, HAAR, anzug, kniet: mannKniet(anzug ? jackett : "#767b41", anzug ? hose : "#464929", "#f8f8f3"),
  alltag: anzug ? mannSteht(jackett, hose, "#f8f8f3") : frauAlltag(zweite ? "#767b41" : "#a1a669", "#464929"),
  fest: anzug ? mannSteht(zweite ? "#4b4e2e" : "#303122", zweite ? "#4b4e2e" : "#303122", "#f8f8f3", FLIEGE) : braut,
};
};
/* Wer einen Anzug trägt, steht links und stellt auf dem Berg die Frage. Bei gleicher Kleidung gilt die Reihenfolge der Namen. */
let L = figur(C.person1, "anzug", "kurz", false), R = figur(C.person2, "kleid", "lang", true);
if (!L.anzug && R.anzug) { L = figur(C.person2, "anzug", "kurz", false); R = figur(C.person1, "kleid", "lang", true); }
const braeutigam = L.fest, braut = R.fest;
const herz = (x, y, k = 1, d = 0) => `<g transform="translate(${x} ${y}) scale(${k})"><path class="herz los" style="animation-delay:${d}s" fill="#767b41" d="M0 12C-22-3-13-19 0-8 13-19 22-3 0 12Z"/></g>`;
const falter = (x, y, f) => `<g transform="translate(${x} ${y})"><g class="falter"><g class="fluegel"><path fill="${f}" d="M0 0C-16-18-24-6-14 2-22 12-8 16 0 2 8 16 22 12 14 2 24-6 16-18 0 0Z"/></g><path stroke="#3c3e1f" stroke-width="2" d="M0-5V8"/></g></g>`;

/* ---------- Startseite: beide laufen aufeinander zu ---------- */
$("paar").innerHTML = falter(-170, -150, "#f8f8f3") + falter(60, -190, "#f3bf3c") +
  `<g id="er">${braeutigam}</g><g id="sie"><g transform="scale(-1 1)">${braut}</g></g>${herz(0, -205, 1.1)}${herz(-14, -196, .7, 1.8)}${herz(16, -200, .8, 3.3)}`;
const er = $("er"), sie = $("sie"), herzen = $("paar").querySelectorAll(".herz");
const stelle = (l, r) => { er.setAttribute("transform", `translate(${-l} 0)`); sie.setAttribute("transform", `translate(${r} 0)`); };
const treffen = () => {
  if (ruhig || window.VORSCHAU === 1) return stelle(31, 36);
  const weit = Math.min(innerWidth, 1500) / $("paar").clientWidth * 200 + 90, dauer = 6200; let t0;
  er.classList.add("geht"); sie.classList.add("geht");
  const lauf = t => {
    t0 ??= t; const p = Math.min(1, (t - t0) / dauer), e = 1 - (1 - p) ** 1.7;
    stelle(31 + (weit - 31) * (1 - e), 36 + (weit - 36) * (1 - e));
    if (p < 1) requestAnimationFrame(lauf);
    else { er.classList.remove("geht"); sie.classList.remove("geht"); herzen.forEach(h => h.classList.add("los")); }
  };
  requestAnimationFrame(lauf);
};
if (!ruhig) { stelle(3000, 3000); herzen.forEach(h => h.classList.remove("los")); }
new MutationObserver((_, o) => { if (document.body.classList.contains("da")) { o.disconnect(); setTimeout(treffen, ruhig ? 0 : 1500); } }).observe(document.body, { attributes: true, attributeFilter: ["class"] });
if (window.VORSCHAU === 1) treffen(); // im Studio stehen beide sofort da

window.MALE.paar = `<g class="huepf"><g transform="translate(-31 0)">${braeutigam}</g></g><g class="huepf"><g transform="translate(36 0) scale(-1 1)">${braut}</g></g>${herz(0, -212)}${herz(-40, -200, .7, 1.5)}${herz(42, -200, .8, 3)}`; // nach einer Zusage

/* ---------- Schluss: der erste Tanz ---------- */
$("tanz").innerHTML = `<g class="dreh"><g transform="translate(-27 0)">${braeutigam}</g><g transform="translate(31 0) scale(-1 1)">${braut}</g></g>${herz(0, -205)}${herz(20, -198, .7, 2.5)}`;

/* ---------- Hochzeitsauto vor dem Gutshaus ---------- */
const rad = x => `<g transform="translate(${x} 384)"><circle r="12" fill="#262b14"/><g class="rad"><circle r="6.5" fill="#f8f8f3"/><path stroke="#b99b52" stroke-width="2" d="M-6 0H6M0-6V6"/></g></g>`;
q("#haus .auto").innerHTML = `<path fill="none" stroke="#8a6a5a" d="M18 374Q0 390-26 388M18 374Q4 384-12 392"/><path fill="#b9b3ae" d="M-34 382H-24V393H-34ZM-18 386H-8V396H-18Z"/><path fill="#f8f8f3" d="M20 380Q14 350 38 348L62 346Q72 320 98 320H128Q146 322 156 347L186 352Q200 356 198 380Z"/><path fill="#d3d4c1" d="M16 368H199L198 380H20Z"/><path fill="#cfe3e8" d="M72 346Q78 328 98 328H106V346ZM112 328H128Q140 330 147 346H112Z"/><circle cx="96" cy="338" r="6" fill="${L.HAUT}"/><path fill="${L.HAAR}" d="M89 338Q90 329 98 330 104 332 102 337 96 332 92 344Z"/><circle cx="126" cy="338" r="6" fill="${R.HAUT}"/><path fill="${R.HAAR}" d="M119 337Q119 329 127 330 133 332 132 336 126 332 119 337Z"/><circle cx="194" cy="362" r="4" fill="#ffe08a"/>${rose(168, 350, .28, ROT)}${rose(178, 352, .22, CREME)}<path fill="#f8f8f3" stroke="#aeb18e" d="M22 352H56V366H22Z" transform="rotate(-2 39 359)"/><path fill="#676c31" d="M39 364C29 357 33 351 39 355 45 351 49 357 39 364Z"/>${rad(52)}${rad(164)}`;

/* ---------- Kulissen: je 900 breit, Boden bei 520, wichtig ist die Mitte ---------- */
const boden = (f, d) => `<path fill="${f}" d="M-1 520Q225 ${d} 450 518T901 520V601H-1Z"/>`;
const wiese = boden("#98b074", 500) + `<path fill="#859e5f" d="M-1 566Q225 552 450 564T901 566V601H-1Z"/>`;
const busch = (x, k = 1) => `<g transform="translate(${x} 522) scale(${k})"><path fill="#6e844e" d="M-46 0C-60-34-26-52-14-40-6-66 34-60 32-36 58-40 58-6 44 0Z"/><circle cx="-18" cy="-22" r="4" fill="#c5c8a3"/><circle cx="10" cy="-34" r="4" fill="#c5c8a3"/><circle cx="28" cy="-14" r="4" fill="#f8f8f3"/></g>`;
const baeume = (l, r) => `<g transform="translate(${l} 146)">${baum(0, .8, "#7d935e", "#93ac6f")}</g><g transform="translate(${r} 146)">${baum(0, .66, "#89a166", "#a0b77d")}</g>`;
const bogenKette = (x1, x2, y, n) => { let s = `<path fill="none" stroke="#3c3e1f" stroke-width="2" d="M${x1} ${y}Q${(x1 + x2) / 2} ${y + 90} ${x2} ${y}"/>`; for (let i = 0; i <= n; i++) { const t = i / n; s += `<circle class="licht" cx="${x1 + (x2 - x1) * t}" cy="${y + 180 * t * (1 - t) + 7}" r="6.5" fill="#ffd97a"/>`; } return s; };
const KULISSE = {
  cafe: baeume(70, 830) + wiese + `<path fill="#f8f8f3" d="M265 210H635V520H265Z"/><path fill="#dbdccf" d="M585 210H635V520H585Z"/><path fill="#464929" d="M250 192H650V214H250Z"/><path fill="#464929" d="M385 140H515V192H385Z"/><text x="450" y="178" text-anchor="middle" font-family="Pinyon,cursive" font-size="42" fill="#fdfbf1">Café</text>
<path fill="#ffe7b0" d="M290 300H440V440H290Z"/><path fill="none" stroke="#464929" stroke-width="7" d="M290 300H440V440H290ZM365 300V440"/><path fill="#3c3e1f" d="M480 300H565V520H480Z"/><path fill="#ffe7b0" d="M492 314H553V430H492Z"/><circle cx="492" cy="450" r="4" fill="#f3bf3c"/>
${Array.from({ length: 10 }, (_, i) => `<path fill="${i % 2 ? "#f8f8f3" : "#767b41"}" d="M${258 + i * 38.4} 236H${296.4 + i * 38.4}V276a19.2 14 0 0 1-38.4 0Z"/>`).join("")}
<g transform="translate(652 520)"><path stroke="#3c3e1f" stroke-width="6" stroke-linecap="round" d="M0 0V-64M-22 0H22"/><path fill="#3c3e1f" d="M-46-72H46V-64H-46Z"/><path fill="#f8f8f3" d="M-28-92H-4Q-4-72-16-72T-28-92ZM8-92H32Q32-72 20-72T8-92Z"/><path class="dampf" fill="none" stroke="#f8f8f3" stroke-width="3.5" stroke-linecap="round" d="M-16-98Q-22-108-15-116M20-98Q14-108 21-116"/></g>${busch(236, .8)}`,
  meer: wiese + `<circle cx="450" cy="372" r="92" fill="#ffe3a6"/><path fill="#8fc0c4" d="M20 530C60 440 110 392 210 390Q450 384 690 390C790 392 840 440 880 530Z"/><path fill="#b5d9d8" d="M96 440Q270 430 450 440T804 440L812 452Q640 442 450 452T88 452Z"/><path fill="#fff3cf" opacity=".85" d="M385 402H515V408H385ZM405 420H495V425H405ZM420 460H480V464H420Z"/>
<g transform="translate(612 402)"><g class="boot"><path fill="#f8f8f3" d="M0-116V-14H-54Q-14-46 0-116Z"/><path fill="#aaaf79" d="M7-96V-14H40Q24-42 7-96Z"/><path fill="#464929" d="M-62-8H54L38 16H-44Z"/></g></g>
<path fill="#f8dcb8" d="M4 601C14 536 50 500 150 494Q300 482 450 500T750 494C850 500 886 536 896 601Z"/><path fill="#f1cc9f" d="M60 601Q120 552 270 556T640 556Q790 552 840 601Z"/>
<g transform="translate(288 536)"><path stroke="#f8f8f3" stroke-width="7" d="M0 0V-168"/><path fill="#767b41" d="M-92-140Q0-236 92-140Z"/><path fill="#f8f8f3" d="M-52-140Q-34-186 0-188-10-170-14-140ZM52-140Q34-186 0-188 10-170 14-140Z"/></g>
<path fill="#aaaf79" d="M196 548H262L282 566H210Z"/><path fill="#f8f8f3" d="M212 548H226L244 566H229Z"/><circle cx="690" cy="556" r="17" fill="#f8f8f3"/><path fill="#767b41" d="M690 539A17 17 0 0 1 705 564L690 556ZM676 566A17 17 0 0 0 690 573V556Z"/>`,
  umzug: baeume(90, 860) + wiese + `<path fill="#cdd0b1" d="M322 60H578V520H322Z"/><path fill="#b6b996" d="M532 60H578V520H532Z"/><path fill="#464929" d="M304 64 344 14H556L596 64Z"/>
${[96, 200, 304].map((y, r) => [350, 428, 506].map((x, i) => `<path fill="${r === 0 && i === 1 ? "#ffd97a" : r === 0 || i === 2 ? "#ffe7b0" : "#cfe3e8"}" stroke="#f8f8f3" stroke-width="6" d="M${x} ${y}h44v62h-44Z"/><path stroke="#f8f8f3" stroke-width="4" d="M${x + 22} ${y}v62"/><path fill="#4b4e2e" d="M${x - 5} ${y + 66}h54v7h-54Z"/>`).join("")).join("")}<path fill="#767b41" d="M450 142C428 126 438 112 450 122 462 112 472 126 450 142Z"/>
<path fill="#3c3e1f" d="M416 410H484V520H416Z"/><path fill="#ffe7b0" d="M426 420H474V452H426Z"/>
<g transform="translate(252 524)"><path fill="#d9a066" d="M-44-58H22V0H-44Z"/><path fill="#c48a50" d="M-20-58H-4V0H-20Z"/><path fill="#e3b47f" d="M-30-104H18V-58H-30Z"/><path fill="#c48a50" d="M-12-104H0V-58H-12Z"/><path fill="#d9a066" d="M30-42H80V0H30Z"/><path fill="#c48a50" d="M50-42H60V0H50Z"/><path fill="#767b41" d="M-8-74C-18-82-13-88-7-83-2-88 4-82-8-74Z"/></g>
<g transform="translate(652 524)"><path fill="#767b41" d="M-24-40H24L17 0H-17Z"/><path fill="none" stroke="#5a6d3e" stroke-width="5" d="M0-40V-88"/><path fill="#6e844e" d="M0-60C-44-64-46-104-34-114-14-108-2-88 0-60ZM0-74C42-78 44-116 34-126 12-120 0-104 0-74ZM0-88C-14-112-6-140 4-146 16-130 14-108 0-88Z"/></g>`,
  berg: `<path fill="#a6a98c" d="M60 520 260 180 400 380 560 120 860 520Z"/><path fill="#f8f8f3" d="M260 180 306 246 274 236 256 262 238 240 214 258ZM560 120 628 214 588 196 562 230 534 200 498 220Z"/><path fill="#7d8064" d="M560 120 860 520H640L588 330Z"/><path fill="#7d8064" d="M260 180 400 380 420 520H330L286 340Z"/>
<g transform="translate(276 120)"><g class="ballon"><path fill="#767b41" d="M0-74C50-74 68-32 58 4 50 32 22 46 14 60H-14C-22 46-50 32-58 4-68-32-50-74 0-74Z"/><path fill="#f8f8f3" d="M0-74C22-54 28-24 25 4 22 32 11 46 9 60H-9C-11 46-22 32-25 4-28-24-22-54 0-74Z"/><path stroke="#3c3e1f" stroke-width="2" d="M-13 60-9 80M13 60 9 80"/><path fill="#9d7f35" d="M-13 78H13L10 98H-10Z"/></g></g>${wiese}
${[[180, 1], [120, 1.3], [250, .75], [700, 1.2], [770, .85], [640, .7]].map(([x, k]) => `<g transform="translate(${x} 526) scale(${k})"><path fill="#6a5236" d="M-6-20H6V0H-6Z"/><path fill="#5a6d3e" d="M0-150 34-90H20L44-52H26L54-14H-54L-26-52H-44L-20-90H-34Z"/><path fill="#6e844e" d="M0-150-34-90H-20L-44-52H-26L-54-14H-14Z"/></g>`).join("")}
<path stroke="#6a5236" stroke-width="7" d="M566 520V430"/><path fill="#e3b47f" d="M536 432H606L620 446 606 460H536Z"/><path fill="#767b41" d="M570 456C556 446 562 437 570 443 578 437 584 446 570 456Z"/>`,
  fest: baeume(60, 850) + wiese + `<path stroke="#6a5236" stroke-width="8" stroke-linecap="round" d="M150 524V250M750 524V250"/>${bogenKette(150, 450, 250, 9)}${bogenKette(450, 750, 250, 9)}
<path fill="none" stroke="#f8f8f3" stroke-width="16" d="M330 522V310A120 120 0 0 1 570 310V522"/><path fill="none" stroke="#d3d4c1" stroke-width="4" d="M338 522V310A112 112 0 0 1 562 310V522"/>
${[[330, 430, 100, .8], [330, 380, -80, .8], [570, 430, 80, .8], [570, 380, -100, .8], [372, 212, 150, .8], [528, 212, 30, .8], [420, 190, -170, .7], [480, 190, -10, .7]].map(z => zweig(...z, 6)).join("")}
${[[330, 420, .75, ROT], [334, 368, .85, CREME], [330, 318, .8, ROSA], [346, 262, .95, WEIN], [386, 212, 1, ROSA], [450, 188, 1.2, ROT], [514, 212, 1, CREME], [554, 262, .95, ROSA], [570, 318, .8, ROT], [566, 368, .85, WEIN], [570, 420, .75, CREME]].map(([x, y, k, f], i) => rose(x, y, k, f, i * 23)).join("")}
${[205, 262, 638, 695].map(x => `<path fill="none" stroke="#f8f8f3" stroke-width="6" stroke-linecap="round" d="M${x - 15} 540V462M${x + 17} 540V502M${x - 15} 502H${x + 17}V540"/><circle cx="${x - 15}" cy="462" r="7" fill="#aaaf79"/>`).join("")}<path fill="#d5d7bd" d="M405 524H495L540 601H360Z"/>`,
};

/* ---------- Bilderreise ---------- */
const G = C.geschichte || [], sek = $("geschichte"), buehne = q(".buehne");
if (G.length) {
  sek.hidden = false;
  q(".erzaehl ol").innerHTML = G.map(([j, t, d]) => `<li><b>${esc(j)}</b><h3>${esc(t)}</h3><p>${esc(d)}</p></li>`).join("");
  if (ruhig) sek.classList.add("ruhig");
  else {
    sek.style.height = `${G.length * 95 + 20}svh`;
    q(".punkte").innerHTML = "<i></i>".repeat(G.length);
    // eine Kulisse vorher und nachher, damit breite Bildschirme gefüllt sind
    const leer = baeume(300, 640) + wiese + busch(460) + busch(180, .7);
    q(".welt").innerHTML = [leer, ...G.map(g => KULISSE[g[3]] || KULISSE.cafe), leer].map(k => `<svg viewBox="0 0 900 600">${k}</svg>`).join("");
    q(".ferne").innerHTML = Array.from({ length: Math.ceil(G.length / 2) + 3 }, () => `<svg viewBox="0 0 900 600"><path fill="#cfd1bb" d="M-1 430Q120 300 260 390T520 350 740 400 901 430V601H-1Z"/><path fill="#c1c3a9" d="M-1 480Q160 400 330 460T660 440 901 480V601H-1Z"/><g fill="#f8f8f3" opacity=".8"><path d="M150 150C120 150 122 122 150 126 158 100 200 104 204 128 232 124 232 150 208 150Z"/><path d="M620 90C598 90 600 70 620 73 626 54 658 57 661 75 682 72 682 90 664 90Z"/></g></svg>`).join("");
    const wir = q(".wir");
    wir.innerHTML = `<g class="mann"><g class="steht"><g class="alltag">${L.alltag}</g><g class="fest">${braeutigam}</g></g><g class="kniet">${L.kniet}</g></g><g class="frau"><g class="dreh2"><g class="alltag">${R.alltag}</g><g class="fest">${braut}</g></g></g>${herz(6, -212, 1)}${herz(24, -204, .7, 2)}`;
    const mann = wir.querySelector(".mann"), frau = wir.querySelector(".frau"), dreh = wir.querySelector(".dreh2"), hz = wir.querySelectorAll(".herz");
    const li = [...document.querySelectorAll(".erzaehl li")], pk = [...document.querySelectorAll(".punkte i")];
    const weich = t => { t = Math.max(0, Math.min(1, t)); return t * t * (3 - 2 * t); };
    let ist = -1, laeuft = false, nr = -1;
    const ziel = () => {
      const r = sek.getBoundingClientRect(), p = Math.max(0, Math.min(1, -r.top / (r.height - innerHeight))) * G.length;
      // Der erste Abschnitt gehört dem Kennenlernen, danach wird zwischen den Kulissen gelaufen
      if (p < 1) return p - 1;
      const i = Math.min(G.length - 1, Math.floor(p)); return i - 1 + weich((p - i) / .62);
    };
    const male = () => {
      const z = ziel(), d = z - ist; ist = Math.abs(d) < .0008 ? z : ist + d * .11;
      const H = q(".welt").clientHeight, w = H * 1.5, x = Math.max(0, ist);
      q(".welt").style.transform = `translate3d(${innerWidth / 2 - (x + 1.5) * w}px,0,0)`;
      q(".ferne").style.transform = `translate3d(${innerWidth / 2 - (x * .4 + 1.5) * w}px,0,0)`;
      const n = Math.max(0, Math.min(G.length - 1, Math.round(x))), art = G[n][3], nah = Math.abs(x - n) < .16;
      if (n !== nr) { nr = n; li.forEach((e, i) => e.classList.toggle("an", i === n)); pk.forEach((e, i) => e.classList.toggle("an", i === n)); buehne.dataset.szene = art; }
      buehne.classList.toggle("halt", nah);
      const bewegt = Math.abs(z - ist) > .004, antrag = art === "berg" && nah, fest = art === "fest";
      const treff = weich((ist + 1) / .75); // 0 = noch allein, 1 = beisammen
      const mx = -34 - (1 - treff) * 175 - (antrag ? 22 : 0), fx = (fest ? 42 : 34) + (1 - treff) * 62 + (antrag ? 22 : 0);
      mann.setAttribute("transform", `translate(${mx} 0)`); frau.setAttribute("transform", `translate(${fx} 0)`);
      dreh.setAttribute("transform", (treff < 1 && ist < 0) || antrag || (fest && nah) ? "scale(-1 1)" : "scale(1 1)");
      mann.classList.toggle("geht", bewegt && treff < 1 || bewegt && !nah); frau.classList.toggle("geht", bewegt && ist > 0 && !nah);
      hz.forEach(h => h.style.visibility = treff >= .98 && nah ? "visible" : "hidden");
      const r = sek.getBoundingClientRect();
      if (ist !== z || (r.top < innerHeight && r.bottom > 0 && bewegt)) requestAnimationFrame(male); else laeuft = false;
    };
    const start = () => { if (!laeuft) { laeuft = true; requestAnimationFrame(male); } };
    addEventListener("scroll", start, { passive: true }); addEventListener("resize", start); start();
  }
}
}
