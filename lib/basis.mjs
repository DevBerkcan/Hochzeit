/* Gemeinsame Grundlage: Datenbank, Mandanten, Sitzungen, Passwörter. Die Tabellen legen sich selbst an. */
import pg from "pg";
import { createHash, createHmac, randomBytes, scryptSync, timingSafeEqual } from "node:crypto";

export const env = process.env, hatDatenbank = () => !!(env.DATABASE_URL || env.POSTGRES_URL), WOCHE = 7 * 864e5;
export class Fehler extends Error { constructor(text, code = 400) { super(text); this.code = code; } }
export const fehler = (text, code) => { throw new Fehler(text, code); };

/* ---------- Datenbank ---------- */
let pool, bereit;
const STAND = "4"; // hochzählen, wenn sich TABELLEN ändert
const TABELLEN = `
  CREATE TABLE IF NOT EXISTS gaeste(
    id SERIAL PRIMARY KEY, token TEXT NOT NULL UNIQUE, name TEXT NOT NULL, max INTEGER NOT NULL DEFAULT 2,
    telefon TEXT NOT NULL DEFAULT '', email TEXT NOT NULL DEFAULT '', notiz TEXT NOT NULL DEFAULT '', eingeladen INTEGER NOT NULL DEFAULT 1,
    verschickt TEXT NOT NULL DEFAULT '', kanal TEXT NOT NULL DEFAULT '', erinnert TEXT NOT NULL DEFAULT '',
    angesehen TEXT NOT NULL DEFAULT '', geoeffnet TEXT NOT NULL DEFAULT '', zuletzt TEXT NOT NULL DEFAULT '', aufrufe INTEGER NOT NULL DEFAULT 0,
    status TEXT NOT NULL DEFAULT 'offen', personen INTEGER NOT NULL DEFAULT 0, menue TEXT NOT NULL DEFAULT '[]', essen TEXT NOT NULL DEFAULT '',
    song TEXT NOT NULL DEFAULT '', nachricht TEXT NOT NULL DEFAULT '', geantwortet TEXT NOT NULL DEFAULT '');
  CREATE TABLE IF NOT EXISTS werte(k TEXT PRIMARY KEY, v TEXT NOT NULL);
  CREATE TABLE IF NOT EXISTS versuche(art TEXT, wer TEXT, zeit BIGINT);
  CREATE TABLE IF NOT EXISTS sitzungen(id TEXT PRIMARY KEY, rein TEXT NOT NULL, bis BIGINT NOT NULL);
  CREATE TABLE IF NOT EXISTS kunden(
    id SERIAL PRIMARY KEY, slug TEXT NOT NULL UNIQUE, email TEXT NOT NULL DEFAULT '', notiz TEXT NOT NULL DEFAULT '',
    konfig TEXT NOT NULL DEFAULT '', entwurf TEXT NOT NULL DEFAULT '', passwort TEXT NOT NULL DEFAULT '', start TEXT NOT NULL DEFAULT '', startbis BIGINT NOT NULL DEFAULT 0,
    bezahlt TEXT NOT NULL DEFAULT '', betrag INTEGER NOT NULL DEFAULT 0, online TEXT NOT NULL DEFAULT '', gesperrt INTEGER NOT NULL DEFAULT 0, angelegt TEXT NOT NULL DEFAULT '');
  INSERT INTO kunden(id,slug,bezahlt,online) VALUES(0,'','eigene','eigene') ON CONFLICT DO NOTHING;
  CREATE TABLE IF NOT EXISTS bilder(id TEXT PRIMARY KEY, kunde INTEGER NOT NULL, typ TEXT NOT NULL, daten BYTEA NOT NULL);
  ALTER TABLE gaeste ADD COLUMN IF NOT EXISTS kunde INTEGER NOT NULL DEFAULT 0;
  ALTER TABLE sitzungen ADD COLUMN IF NOT EXISTS kunde INTEGER NOT NULL DEFAULT 0;
  ALTER TABLE kunden ADD COLUMN IF NOT EXISTS preis INTEGER NOT NULL DEFAULT 0;
  ALTER TABLE kunden ADD COLUMN IF NOT EXISTS zahlungslink TEXT NOT NULL DEFAULT '';
  ALTER TABLE kunden ADD COLUMN IF NOT EXISTS anzahlung INTEGER NOT NULL DEFAULT 0;
  ALTER TABLE kunden ADD COLUMN IF NOT EXISTS anzahlungslink TEXT NOT NULL DEFAULT '';
  ALTER TABLE kunden ADD COLUMN IF NOT EXISTS anzahlungda TEXT NOT NULL DEFAULT '';
  ALTER TABLE kunden ADD COLUMN IF NOT EXISTS feier1 TEXT NOT NULL DEFAULT '';
  ALTER TABLE kunden ADD COLUMN IF NOT EXISTS endmail TEXT NOT NULL DEFAULT '';
  CREATE INDEX IF NOT EXISTS gaeste_kunde ON gaeste(kunde);
  CREATE INDEX IF NOT EXISTS bilder_kunde ON bilder(kunde)`;
export const inEinem = async f => {
  const c = await pool.connect();
  try { await c.query("BEGIN"); const r = await f((s, p) => c.query(s, p)); await c.query("COMMIT"); return r; }
  catch (e) { await c.query("ROLLBACK").catch(() => {}); throw e; } finally { c.release(); }
};
export const verbinde = () => {
  pool ??= new pg.Pool({ connectionString: env.DATABASE_URL || env.POSTGRES_URL, max: 3, idleTimeoutMillis: 5000, connectionTimeoutMillis: 9000 }).on("error", e => console.error("Datenbank:", e.message));
  bereit ??= (async () => {
    if (await wert("stand").catch(() => "") === STAND) return;
    // Sperre: zwei gleichzeitige erste Aufrufe legen die Tabellen nicht doppelt an
    await inEinem(async q => { await q("SELECT pg_advisory_xact_lock(714201)"); await q(TABELLEN); await q(SETZE, ["stand", STAND]); });
  })().catch(e => { bereit = null; throw e; });
  return bereit;
};
export const frage = async (sql, p = []) => (await pool.query(sql, p)).rows;
export const eins = async (sql, p) => (await frage(sql, p))[0];
export const wert = async k => (await eins("SELECT v FROM werte WHERE k=$1", [k]))?.v || "";
export const SETZE = "INSERT INTO werte VALUES($1,$2) ON CONFLICT(k) DO UPDATE SET v=excluded.v";

/* ---------- Hilfen ---------- */
export const jetzt = () => new Date().toISOString();
export const sauber = (v, max) => ["string", "number"].includes(typeof v) ? [...String(v).replaceAll("\0", "").trim()].slice(0, max).join("") : "";
export const ganz = (v, min, max) => { const n = Math.trunc(Number(v)); return v === null || v === "" || !Number.isFinite(n) ? min : Math.max(min, Math.min(max, n)); };
export const mailadresse = v => /^[A-Za-z0-9_%+-]+(\.[A-Za-z0-9_%+-]+)*@([A-Za-z0-9-]+\.)+[A-Za-z]{2,}$/.test(v || "") ? v : "";
export const zufall = n => randomBytes(n).toString("hex");
export const hash = s => createHash("sha256").update(s).digest("hex");
export const gleich = (a, b) => timingSafeEqual(Buffer.from(hash(a)), Buffer.from(hash(b)));
export const verstecke = p => { const salz = zufall(16); return `${salz}:${scryptSync(p, salz, 32).toString("hex")}`; };
export const passt = (p, h) => { const [salz, x] = h.split(":"); return !!x && gleich(scryptSync(p, salz, 32).toString("hex"), x); };
export const json = (daten, status = 200, cookie) => { const r = Response.json(daten, { status, headers: { "Cache-Control": "no-store" } }); if (cookie) r.headers.append("Set-Cookie", cookie); return r; };
export const host = anfrage => { const h = anfrage.headers.get("x-forwarded-host") || anfrage.headers.get("host") || ""; return /^[A-Za-z0-9.:-]+$/.test(h) ? `${(anfrage.headers.get("x-forwarded-proto") || "").startsWith("https") ? "https" : "http"}://${h}` : ""; };

/* Bremse gegen Passwortraten und Formularspam. IP nur als Hash, höchstens eine Stunde lang. */
export const bremse = async (art, wieviele, ip) => {
  await frage("INSERT INTO werte VALUES('salz',$1) ON CONFLICT DO NOTHING", [zufall(16)]);
  const wer = createHmac("sha256", await wert("salz")).update(ip).digest("hex"), t = Math.floor(Date.now() / 1000);
  await frage("DELETE FROM versuche WHERE zeit<$1", [t - 3600]);
  await frage("INSERT INTO versuche VALUES($1,$2,$3)", [art, wer, t]);
  if ((await eins("SELECT COUNT(*)::int AS n FROM versuche WHERE art=$1 AND wer=$2", [art, wer])).n > wieviele) fehler("Zu viele Versuche. Bitte in einer Stunde noch einmal probieren.", 429);
};

/* ---------- Mandanten ---------- */
/* Die Adresse /e/<slug>/ bestimmt den Mandanten, ohne sie ist es die eigene Einladung (Nummer 0). */
export const slugAus = url => /^\/e\/([^/]+)\//.exec(url.pathname)?.[1] ?? url.searchParams.get("k") ?? "";
export const holeKunde = slug => slug === "" || /^[a-z0-9-]{3,40}$/.test(slug) ? eins("SELECT * FROM kunden WHERE slug=$1", [slug]) : undefined;
export const sichtbar = k => k.id === 0 || !!(k.bezahlt && k.online && !k.gesperrt);
export const BETREIBER = { id: -1, slug: "" };

/* ---------- Sitzungen: jede gilt nur für einen Mandanten ---------- */
const keksName = k => k.id < 0 ? "betreiber" : k.id ? "einladung" : "hochzeit";
const sitzungsId = (anfrage, k) => (anfrage.headers.get("cookie") || "").match(new RegExp(`(?:^|;\\s*)${keksName(k)}=([0-9a-f]{64})`))?.[1] || "";
const keks = (anfrage, k, id) => `${keksName(k)}=${id}; Path=${k.id > 0 ? `/e/${k.slug}/` : "/"}; HttpOnly; SameSite=Strict; Max-Age=${id ? WOCHE / 1000 : 0}${(anfrage.headers.get("x-forwarded-proto") || "").startsWith("https") ? "; Secure" : ""}`;
export const sitzung = async (anfrage, k) => { const id = sitzungsId(anfrage, k); return id ? (await eins("SELECT rein FROM sitzungen WHERE id=$1 AND kunde=$2 AND bis>$3", [hash(id), k.id, Date.now()]))?.rein || "" : ""; };
export const neueSitzung = async (anfrage, k, rein) => {
  const id = zufall(32);
  await frage("DELETE FROM sitzungen WHERE id=$1 OR bis<$2", [hash(sitzungsId(anfrage, k)), Date.now()]);
  await frage("INSERT INTO sitzungen(id,rein,bis,kunde) VALUES($1,$2,$3,$4)", [hash(id), rein, Date.now() + WOCHE, k.id]);
  return keks(anfrage, k, id);
};
export const abmelden = async (anfrage, k) => { await frage("DELETE FROM sitzungen WHERE id=$1", [hash(sitzungsId(anfrage, k))]); return keks(anfrage, k, ""); };

/* Startpasswort oder Zugangslink gelten einmal, danach zählt das selbst gewählte Passwort. Ein neuer Start hebt das alte Passwort auf. */
/* Ein Passwort für alles: Ist BETREIBER_PASSWORT gesetzt, öffnet es auch die eigene Einladung, und beide teilen sich eine Anmeldung. */
export const betreiberPasswort = () => [...env.BETREIBER_PASSWORT || ""].length >= 12 ? env.BETREIBER_PASSWORT : "";
export const zugang = async k => {
  if (k.id) {
    const startGilt = !!k.start && +k.startbis > Date.now();
    return { startGilt, eigenes: k.start ? "" : k.passwort, stimmtStart: p => gleich(hash(p), k.start), setze: h => frage("UPDATE kunden SET passwort=$1, start='' WHERE id=$2", [h, k.id]), rein: startGilt ? "start" + k.start : k.start ? "" : hash(k.passwort) };
  }
  const eines = betreiberPasswort(); if (eines) return { eines, startGilt: false, eigenes: "ja", stimmt: p => gleich(eines, p), rein: hash(eines), wer: BETREIBER };
  const start = env.STARTPASSWORT || "", alt = await wert("start"), eigenes = await wert("passwort"), startGilt = [...start].length >= 10 && !(alt && passt(start, alt));
  return { startGilt, eigenes, stimmtStart: p => gleich(start, p), rein: startGilt ? "start" : hash(eigenes),
    setze: h => inEinem(async q => { await q(SETZE, ["passwort", h]); if (startGilt) await q(SETZE, ["start", verstecke(start)]); }) };
};
/* true nur mit eigenem Passwort, nicht mit Startzugang */
export const angemeldet = async (anfrage, k) => { if (k.gesperrt) return false; const z = await zugang(k), s = await sitzung(anfrage, z.wer || k); if (!s) return false; return !z.startGilt && !!z.eigenes && s === z.rein; };
