/* Farbwelten: alle Olivtöne werden in einen anderen Farbton übersetzt, bei gleicher Leuchtdichte.
   Dadurch bleibt jeder Textkontrast genau so lesbar wie im Original. Haut, Gold, Bäume und Himmel bleiben unverändert. */
export const FARBEN = {
  olive: ["Olivgrün"], rosa: ["Altrosa", 348, .75], beere: ["Beere", 335, 1.1], terrakotta: ["Terrakotta", 16, 1.2],
  champagner: ["Champagner", 38, .95], blau: ["Rauchblau", 212, .85], lavendel: ["Lavendel", 266, .6],
};
const linear = c => (c /= 255) <= .04045 ? c / 12.92 : ((c + .055) / 1.055) ** 2.4;
const leuchte = ([r, g, b]) => .2126 * linear(r) + .7152 * linear(g) + .0722 * linear(b);
const rgb = (h, s, l) => [0, 8, 4].map(n => { const k = (n + h / 30) % 12; return Math.round(255 * (l - s * Math.min(l, 1 - l) * Math.max(-1, Math.min(k - 3, 9 - k, 1)))); });
const wandle = (hex, h, mal) => {
  const c = [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16)), [r, g, b] = c.map(x => x / 255), max = Math.max(r, g, b), min = Math.min(r, g, b), d = max - min;
  if (!d) return hex;
  const ton = 60 * (max === r ? ((g - b) / d + 6) % 6 : max === g ? (b - r) / d + 2 : (r - g) / d + 4);
  if (ton < 56 || ton > 76) return hex;
  const l0 = (max + min) / 2, s = Math.min(.75, d / (1 - Math.abs(2 * l0 - 1)) * mal), ziel = leuchte(c);
  let u = 0, o = 1; for (let i = 0; i < 18; i++) { const m = (u + o) / 2; leuchte(rgb(h, s, m)) < ziel ? u = m : o = m; }
  return "#" + rgb(h, s, (u + o) / 2).map(x => x.toString(16).padStart(2, "0")).join("");
};
export const faerbe = (text, name) => { const [, h, mal] = FARBEN[name] || []; return h === undefined ? text : text.replace(/#[0-9a-fA-F]{6}(?![0-9a-fA-F]{3})/g, x => wandle(x.toLowerCase(), h, mal)); };
export const MUSTER = Object.entries(FARBEN).map(([id, [name]]) => ({ id, name, farben: ["#3c3e1f", "#676c31", "#cdd0b1"].map(x => faerbe(x, id)) }));
