/*
 * Gästeliste direkt auf Vercel mit einer Postgres-Datenbank (z. B. Neon). Die Tabellen legen sich selbst an.
 * Umgebungsvariablen: DATABASE_URL (setzt Vercel beim Verbinden der Datenbank), STARTPASSWORT,
 * für E-Mails zusätzlich SMTP_URL, ABSENDER und auf Wunsch ANTWORT_AN, außerdem NUR_PERSOENLICH=1.
 */
import pg from "pg";
import { createHash, createHmac, randomBytes, scryptSync, timingSafeEqual } from "node:crypto";

const env = process.env, MAX_ALLGEMEIN = 6, COOKIE = "hochzeit", WOCHE = 7 * 864e5;
const KANAELE = ["WhatsApp", "SMS", "E-Mail", "Karte", "Persönlich"];
class Fehler extends Error { constructor(text, code = 400) { super(text); this.code = code; } }
const fehler = (text, code) => { throw new Fehler(text, code); };

/* ---------- Datenbank ---------- */
let pool, bereit;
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
  CREATE TABLE IF NOT EXISTS sitzungen(id TEXT PRIMARY KEY, rein TEXT NOT NULL, bis BIGINT NOT NULL)`;
const inEinem = async f => {
  const c = await pool.connect();
  try { await c.query("BEGIN"); const r = await f((s, p) => c.query(s, p)); await c.query("COMMIT"); return r; }
  catch (e) { await c.query("ROLLBACK").catch(() => {}); throw e; } finally { c.release(); }
};
const verbinde = () => {
  pool ??= new pg.Pool({ connectionString: env.DATABASE_URL || env.POSTGRES_URL, max: 3, idleTimeoutMillis: 5000, connectionTimeoutMillis: 9000 }).on("error", e => console.error("Datenbank:", e.message));
  // Sperre: zwei gleichzeitige erste Aufrufe legen die Tabellen nicht doppelt an
  bereit ??= inEinem(async q => { await q("SELECT pg_advisory_xact_lock(714201)"); await q(TABELLEN); }).catch(e => { bereit = null; throw e; });
  return bereit;
};
const frage = async (sql, p = []) => (await pool.query(sql, p)).rows;
const eins = async (sql, p) => (await frage(sql, p))[0];
const wert = async k => (await eins("SELECT v FROM werte WHERE k=$1", [k]))?.v || "";
const SETZE = "INSERT INTO werte VALUES($1,$2) ON CONFLICT(k) DO UPDATE SET v=excluded.v";

/* ---------- Hilfen ---------- */
const jetzt = () => new Date().toISOString();
const sauber = (v, max) => ["string", "number"].includes(typeof v) ? [...String(v).replaceAll("\0", "").trim()].slice(0, max).join("") : "";
const ganz = (v, min, max) => { const n = Math.trunc(Number(v)); return v === null || v === "" || !Number.isFinite(n) ? min : Math.max(min, Math.min(max, n)); };
const mailadresse = v => /^[A-Za-z0-9_%+-]+(\.[A-Za-z0-9_%+-]+)*@([A-Za-z0-9-]+\.)+[A-Za-z]{2,}$/.test(v || "") ? v : "";
const neuerToken = () => randomBytes(8).toString("hex");
const hash = s => createHash("sha256").update(s).digest("hex");
const gleich = (a, b) => timingSafeEqual(Buffer.from(hash(a)), Buffer.from(hash(b)));
const verstecke = p => { const salz = randomBytes(16).toString("hex"); return `${salz}:${scryptSync(p, salz, 32).toString("hex")}`; };
const passt = (p, h) => { const [salz, x] = h.split(":"); return !!x && gleich(scryptSync(p, salz, 32).toString("hex"), x); };
const json = (daten, status = 200, cookie) => { const r = Response.json(daten, { status, headers: { "Cache-Control": "no-store" } }); if (cookie) r.headers.append("Set-Cookie", cookie); return r; };

/* Bremse gegen Passwortraten und Formularspam. IP nur als Hash, höchstens eine Stunde lang. */
const bremse = async (art, wieviele, ip) => {
  await frage("INSERT INTO werte VALUES('salz',$1) ON CONFLICT DO NOTHING", [randomBytes(16).toString("hex")]);
  const wer = createHmac("sha256", await wert("salz")).update(ip).digest("hex"), t = Math.floor(Date.now() / 1000);
  await frage("DELETE FROM versuche WHERE zeit<$1", [t - 3600]);
  await frage("INSERT INTO versuche VALUES($1,$2,$3)", [art, wer, t]);
  if ((await eins("SELECT COUNT(*)::int AS n FROM versuche WHERE art=$1 AND wer=$2", [art, wer])).n > wieviele) fehler("Zu viele Versuche. Bitte in einer Stunde noch einmal probieren.", 429);
};
/* Erste Einladung hält Weg und Datum fest, jede weitere gilt als Erinnerung */
const eingeladen = (ids, kanal) => {
  if (!KANAELE.includes(kanal)) fehler("Unbekannter Weg");
  return frage(`UPDATE gaeste SET erinnert=CASE WHEN verschickt='' THEN '' ELSE $1 END, kanal=CASE WHEN verschickt='' THEN $2 ELSE kanal END,
    verschickt=CASE WHEN verschickt='' THEN $1 ELSE verschickt END WHERE id=ANY($3::int[])`, [jetzt(), kanal, ids]);
};
/* Werte der Antwort in fester Reihenfolge */
const antwort = (ein, max) => {
  if (!["Zusage", "Absage"].includes(ein.antwort)) fehler("Bitte zu- oder absagen.");
  if (ein.antwort === "Absage") return ["Absage", 0, "[]", "", "", sauber(ein.nachricht, 1000)];
  const n = ganz(ein.personen, 1, max);
  return ["Zusage", n, JSON.stringify((Array.isArray(ein.menue) ? ein.menue : []).slice(0, n).map(x => typeof x === "string" ? sauber(x, 60) : "")), sauber(ein.essen, 300), sauber(ein.song, 200), sauber(ein.nachricht, 1000)];
};

/* ---------- Anmeldung ---------- */
const sitzungsId = anfrage => (anfrage.headers.get("cookie") || "").match(/(?:^|;\s*)hochzeit=([0-9a-f]{64})/)?.[1] || "";
const angemeldet = async anfrage => { const id = sitzungsId(anfrage); return id ? (await eins("SELECT rein FROM sitzungen WHERE id=$1 AND bis>$2", [hash(id), Date.now()]))?.rein || "" : ""; };
const keks = (anfrage, id) => `${COOKIE}=${id}; Path=/; HttpOnly; SameSite=Strict; Max-Age=${id ? WOCHE / 1000 : 0}${(anfrage.headers.get("x-forwarded-proto") || "").startsWith("https") ? "; Secure" : ""}`;
const neueSitzung = async (anfrage, rein) => {
  const id = randomBytes(32).toString("hex");
  await frage("DELETE FROM sitzungen WHERE id=$1 OR bis<$2", [hash(sitzungsId(anfrage)), Date.now()]);
  await frage("INSERT INTO sitzungen VALUES($1,$2,$3)", [hash(id), rein, Date.now() + WOCHE]);
  return keks(anfrage, id);
};

/* ---------- E-Mail ---------- */
const absender = () => env.SMTP_URL ? mailadresse(env.ABSENDER) : "";
const sendeMail = async (g, ein) => {
  if (!absender()) fehler("Der E-Mail-Versand ist noch nicht eingerichtet: SMTP_URL und ABSENDER in Vercel eintragen.");
  if (!mailadresse(g.email)) fehler("Bei diesem Gast fehlt die E-Mail-Adresse.");
  const basis = sauber(ein.basis, 300);
  if (!/^https?:\/\/[^\s"<>]+$/.test(basis)) fehler("Die Adresse der Einladung stimmt nicht.");
  const h = s => s.replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`), zeile = s => s.replace(/[\x00-\x1f\x7f]+/g, " ");
  const paar = zeile(sauber(ein.paar, 120)), text = sauber(ein.text, 2000), link = `${basis}?e=${g.token}`;
  const { createTransport } = await import("nodemailer");
  try {
    await createTransport({ url: env.SMTP_URL, connectionTimeout: 8000, greetingTimeout: 8000, socketTimeout: 12000 }).sendMail({
      from: { name: paar, address: absender() }, replyTo: mailadresse(env.ANTWORT_AN) || absender(), to: g.email, subject: zeile(sauber(ein.betreff, 150)),
      text: `Hallo ${g.name},\n\n${text}\n\n${link}\n\n${paar}\n`,
      html: `<!DOCTYPE html><html lang="de"><meta charset="utf-8"><body style="margin:0;background:#cdd0b1;padding:28px 12px"><table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr><td align="center"><table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:520px;background:#f8f8f3;border:1px solid #b99b52;border-radius:10px"><tr><td align="center" style="padding:44px 28px;font:17px/1.6 Georgia,serif;color:#262b14"><p style="margin:0 0 22px;font:italic 38px/1.2 Georgia,serif;color:#3c3e1f">${h(paar)}</p><p style="margin:0 0 14px">Hallo ${h(g.name)},</p><p style="margin:0 0 28px">${h(text).replace(/\n/g, "<br>")}</p><a href="${h(link)}" style="display:inline-block;background:#676c31;color:#ffffff;text-decoration:none;font:bold 16px Arial,sans-serif;padding:15px 28px;border-radius:30px">Einladung öffnen</a><p style="margin:28px 0 0;font:13px/1.5 Arial,sans-serif;color:#5a5c42">Falls der Knopf nicht geht:<br><a href="${h(link)}" style="color:#56631f;word-break:break-all">${h(link)}</a></p></td></tr></table></td></tr></table></body></html>`,
    });
  } catch (e) { console.error("E-Mail:", e.message); fehler("Der Mailserver hat die E-Mail nicht angenommen.", 502); }
};

/* ---------- Anfragen ---------- */
const sortiert = l => l.sort((a, b) => a.name.localeCompare(b.name, "de", { sensitivity: "base" }));
const SETZE_ANTWORT = n => ["status", "personen", "menue", "essen", "song", "nachricht", "geantwortet"].map((s, i) => `${s}=$${n + i}`).join(",");

async function bearbeite(anfrage, ip) {
  const url = new URL(anfrage.url, "http://x"), a = url.searchParams.get("a") || "", post = anfrage.method === "POST";
  let ein = {};
  if (post) {
    // JSON erzwingen: ein fremdes HTML-Formular kann diesen Typ nicht senden (CSRF)
    if (!(anfrage.headers.get("content-type") || "").startsWith("application/json")) fehler("JSON erwartet", 415);
    const roh = await anfrage.text();
    if (roh.length > 300000) fehler("Zu viele Daten", 413);
    try { ein = JSON.parse(roh); } catch { ein = null; }
    if (!ein || typeof ein !== "object") fehler("Ungültige Daten");
  }
  await verbinde();

  /* Für Gäste */
  if (!a && !post) {
    const g = await eins("SELECT name,max,eingeladen,status,personen,menue,essen,song,nachricht FROM gaeste WHERE token=$1", [sauber(url.searchParams.get("e"), 40)]);
    if (!g) fehler("Einladung nicht gefunden", 404);
    return json({ ...g, menue: JSON.parse(g.menue) });
  }
  if (!a) {
    await bremse("antwort", 40, ip);
    let token = sauber(ein.token, 40);
    const g = token && await eins("SELECT * FROM gaeste WHERE token=$1", [token]);
    if (g) {
      const w = antwort(ein, g.max);
      await frage(`UPDATE gaeste SET name=$1, ${SETZE_ANTWORT(2)} WHERE id=$9`, [g.eingeladen ? g.name : sauber(ein.name, 120) || g.name, ...w, jetzt(), g.id]);
      return json({ ok: true, token });
    }
    if (env.NUR_PERSOENLICH === "1") fehler("Bitte antwortet über euren persönlichen Einladungslink.", 403);
    const name = sauber(ein.name, 120) || fehler("Bitte gebt euren Namen an."), w = antwort(ein, MAX_ALLGEMEIN);
    token = neuerToken();
    await frage("INSERT INTO gaeste(token,name,max,eingeladen,status,personen,menue,essen,song,nachricht,geantwortet) VALUES($1,$2,$3,0,$4,$5,$6,$7,$8,$9,$10)", [token, name, MAX_ALLGEMEIN, ...w, jetzt()]);
    return json({ ok: true, token });
  }
  /* Meldet die Seite selbst: beim Laden und beim Öffnen des Umschlags. Vorschau-Abrufe von WhatsApp führen kein
     JavaScript aus und zählen deshalb nicht. Gespeichert werden nur Zeitpunkte, keine IP und kein Gerät. */
  if (a === "gesehen" && post) {
    if (!await angemeldet(anfrage)) await frage(`UPDATE gaeste SET angesehen=CASE WHEN angesehen='' THEN $1 ELSE angesehen END,
      geoeffnet=CASE WHEN geoeffnet='' AND $2 THEN $1 ELSE geoeffnet END, zuletzt=$1, aufrufe=aufrufe+CASE WHEN zuletzt<$3 THEN 1 ELSE 0 END WHERE token=$4`,
      [jetzt(), !!ein.auf, new Date(Date.now() - 18e5).toISOString(), sauber(ein.token, 40)]); // Neuladen binnen 30 Minuten ist kein neuer Besuch
    return json({ ok: true });
  }

  /* Für das Paar */
  const start = env.STARTPASSWORT || "", altStart = await wert("start"), eigenes = await wert("passwort");
  // Ein neu eingetragenes Startpasswort hebt das eigene Passwort auf
  const startGilt = [...start].length >= 10 && !(altStart && passt(start, altStart));
  if (a === "login" && post) {
    await bremse("login", 10, ip);
    if (!startGilt && !eigenes) fehler("Noch kein Startpasswort gesetzt. Tragt es in Vercel als STARTPASSWORT ein (mindestens 10 Zeichen) und stoßt den Deploy neu an.", 403);
    const p = typeof ein.passwort === "string" ? ein.passwort.slice(0, 200) : "";
    if (!(startGilt ? gleich(start, p) : passt(p, eigenes))) fehler("Das Passwort stimmt nicht.", 401);
    return json({ ok: true, neu: startGilt }, 200, await neueSitzung(anfrage, startGilt ? "start" : hash(eigenes)));
  }
  if (a === "logout" && post) { await frage("DELETE FROM sitzungen WHERE id=$1", [hash(sitzungsId(anfrage))]); return json({ ok: true }, 200, keks(anfrage, "")); }
  const rein = await angemeldet(anfrage);
  if (!rein || rein !== (startGilt ? "start" : hash(eigenes))) fehler("Bitte anmelden.", 401);
  if (a === "passwort" && post) {
    const p = typeof ein.passwort === "string" ? ein.passwort : "";
    if ([...p].length < 10 || p.length > 200) fehler("Das Passwort braucht mindestens 10 Zeichen.");
    if (startGilt && gleich(start, p)) fehler("Bitte wählt ein anderes als das Startpasswort.");
    const h = verstecke(p);
    await inEinem(async q => { await q(SETZE, ["passwort", h]); if (startGilt) await q(SETZE, ["start", verstecke(start)]); });
    return json({ ok: true }, 200, await neueSitzung(anfrage, hash(h)));
  }
  if (startGilt) fehler("Bitte zuerst ein eigenes Passwort wählen.", 409);

  if (a === "liste") return json({ gaeste: sortiert(await frage("SELECT * FROM gaeste")).map(g => ({ ...g, menue: JSON.parse(g.menue) })), mail: !!absender() });
  const id = ganz(ein.id, 0, 2147483647);
  if (a === "speichern" && post) {
    const name = sauber(ein.name, 120) || fehler("Der Name fehlt."), max = ganz(ein.max, 1, 20), email = sauber(ein.email, 200), kanal = sauber(ein.kanal, 20);
    if (email && !mailadresse(email)) fehler("Die E-Mail-Adresse stimmt nicht.");
    if (kanal && !KANAELE.includes(kanal)) fehler("Unbekannter Weg");
    const w = ein.antwort === "offen" ? ["offen", 0, "[]", "", "", ""] : antwort(ein, max);
    const alt = id ? await eins("SELECT * FROM gaeste WHERE id=$1", [id]) || fehler("Eintrag nicht gefunden", 404)
      : await eins("INSERT INTO gaeste(token,name) VALUES($1,$2) RETURNING *", [neuerToken(), name]);
    await frage(`UPDATE gaeste SET name=$1,max=$2,telefon=$3,email=$4,notiz=$5,kanal=$6,verschickt=$7,erinnert=$8, ${SETZE_ANTWORT(9)} WHERE id=$16`,
      [name, max, sauber(ein.telefon, 40), email, sauber(ein.notiz, 500), kanal, kanal ? alt.verschickt || jetzt() : "", kanal ? alt.erinnert : "", ...w, w[0] === "offen" ? "" : alt.geantwortet || jetzt(), alt.id]);
    return json({ ok: true, id: alt.id });
  }
  if (a === "import" && post) {
    const l = (Array.isArray(ein.gaeste) ? ein.gaeste : []).slice(0, 500).map(g => [neuerToken(), sauber(g?.name, 120), ganz(g?.max ?? 2, 1, 20), sauber(g?.telefon, 40), mailadresse(sauber(g?.email, 200))]).filter(g => g[1]);
    await inEinem(async q => { for (const g of l) await q("INSERT INTO gaeste(token,name,max,telefon,email) VALUES($1,$2,$3,$4,$5)", g); });
    return json({ ok: true, anzahl: l.length });
  }
  if (a === "verschickt" && post) { await eingeladen((Array.isArray(ein.ids) ? ein.ids : []).slice(0, 1000).map(i => ganz(i, 0, 2147483647)), sauber(ein.kanal, 20)); return json({ ok: true }); }
  if (a === "zurueck" && post) { // doch nicht gesendet: Einladung oder letzte Erinnerung zurücknehmen
    if (ein.neu) await frage("UPDATE gaeste SET verschickt='', kanal='', erinnert='' WHERE id=$1", [id]);
    else await frage("UPDATE gaeste SET erinnert=$1 WHERE id=$2", [/^\d{4}-\d\d-\d\dT[\d:.+Z-]{5,20}$/.test(ein.erinnert) ? ein.erinnert : "", id]);
    return json({ ok: true });
  }
  if (a === "mail" && post) {
    const g = await eins("SELECT * FROM gaeste WHERE id=$1", [id]) || fehler("Eintrag nicht gefunden", 404);
    await bremse("mail", 500, ip); await sendeMail(g, ein); await eingeladen([g.id], "E-Mail");
    return json({ ok: true });
  }
  if (a === "loeschen" && post) { await frage("DELETE FROM gaeste WHERE id=$1", [id]); return json({ ok: true }); }
  if (a === "csv") {
    // Führendes =+-@ entschärfen, sonst führt Excel fremde Eingaben als Formel aus
    const z = v => { v = String(v); if (/^[=+\-@\t\r]/.test(v)) v = `'${v}`; return /[;"\n\r]/.test(v) ? `"${v.replaceAll('"', '""')}"` : v; }, t = s => s.slice(0, 10);
    const zeilen = [["Name", "Status", "Personen", "Plätze", "Menüs", "Essen und Allergien", "Lied", "Nachricht", "Telefon", "E-Mail", "Notiz", "Eingeladen", "Weg", "Link geöffnet", "Umschlag geöffnet", "Besuche", "Letzter Besuch", "Geantwortet"],
      ...sortiert(await frage("SELECT * FROM gaeste")).map(g => [g.name, g.status, g.personen, g.max, JSON.parse(g.menue).filter(Boolean).join(", "), g.essen, g.song, g.nachricht, g.telefon, g.email, g.notiz, t(g.verschickt), g.kanal, t(g.angesehen), t(g.geoeffnet), g.aufrufe, t(g.zuletzt), t(g.geantwortet)])];
    return new Response("\ufeff" + zeilen.map(r => r.map(z).join(";")).join("\r\n") + "\r\n", { headers: { "Content-Type": "text/csv; charset=utf-8", "Content-Disposition": 'attachment; filename="gaesteliste.csv"', "Cache-Control": "no-store" } });
  }
  fehler("Unbekannte Aktion", 404);
}
export async function gaesteliste(anfrage, ip) {
  try { return await bearbeite(anfrage, ip); }
  catch (e) {
    if (e instanceof Fehler) return json({ fehler: e.message }, e.code);
    console.error(e); return json({ fehler: "Der Server ist gerade nicht erreichbar. Bitte versucht es gleich noch einmal." }, 500);
  }
}
