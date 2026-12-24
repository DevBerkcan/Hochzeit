/*
 * Gästeliste, Anmeldung und Studio direkt auf Vercel mit einer Postgres-Datenbank (z. B. Neon).
 * Umgebungsvariablen: DATABASE_URL (setzt Vercel beim Verbinden der Datenbank), STARTPASSWORT für die eigene Einladung,
 * BETREIBER_PASSWORT für /betreiber/, für E-Mails zusätzlich SMTP_URL, ABSENDER und auf Wunsch ANTWORT_AN, außerdem NUR_PERSOENLICH=1.
 */
import { musterZu } from "./konfig.mjs";
import { Fehler, abmelden, angemeldet, bremse, eins, env, fehler, frage, ganz, hash, holeKunde, host, inEinem, jetzt, json, mailadresse, neueSitzung, passt, sauber, sichtbar, sitzung, slugAus, verbinde, verstecke, zufall, zugang } from "./basis.mjs";
import { betreiber, studio } from "./studio.mjs";

const MAX_ALLGEMEIN = 5, KANAELE = ["WhatsApp", "SMS", "E-Mail", "Karte", "Persönlich"];
const neuerToken = () => zufall(8);

/* Erste Einladung hält Weg und Datum fest, jede weitere gilt als Erinnerung */
const eingeladen = (kunde, ids, kanal) => {
  if (!KANAELE.includes(kanal)) fehler("Unbekannter Weg");
  return frage(`UPDATE gaeste SET erinnert=CASE WHEN verschickt='' THEN '' ELSE $1 END, kanal=CASE WHEN verschickt='' THEN $2 ELSE kanal END,
    verschickt=CASE WHEN verschickt='' THEN $1 ELSE verschickt END WHERE id=ANY($3::int[]) AND kunde=$4`, [jetzt(), kanal, ids, kunde]);
};
/* Werte der Antwort in fester Reihenfolge */
const antwort = (ein, max) => {
  if (!["Zusage", "Absage"].includes(ein.antwort)) fehler("Bitte zu- oder absagen.");
  if (ein.antwort === "Absage") return ["Absage", 0, "[]", "", "", sauber(ein.nachricht, 1000)];
  const n = ganz(ein.personen, 1, max);
  return ["Zusage", n, JSON.stringify((Array.isArray(ein.menue) ? ein.menue : []).slice(0, n).map(x => typeof x === "string" ? sauber(x, 60) : "")), sauber(ein.essen, 300), sauber(ein.song, 200), sauber(ein.nachricht, 1000)];
};

/* ---------- E-Mail ---------- */
const absender = () => env.SMTP_URL ? mailadresse(env.ABSENDER) : "";
const sendeMail = async (g, ein, basis) => {
  if (!absender()) fehler("Der E-Mail-Versand ist noch nicht eingerichtet: SMTP_URL und ABSENDER in Vercel eintragen.");
  if (!mailadresse(g.email)) fehler("Bei diesem Gast fehlt die E-Mail-Adresse.");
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
    if (roh.length > (a === "bild" ? 2500000 : 300000)) fehler("Zu viele Daten", 413);
    try { ein = JSON.parse(roh); } catch { ein = null; }
    if (!ein || typeof ein !== "object") fehler("Ungültige Daten");
  }
  await verbinde();
  // Verkauf und Betreiber gehören zu keiner Einladung
  if (a === "angebot" || a === "registrieren" || a.startsWith("b-")) return betreiber(anfrage, a, post, ein, ip);

  const slug = slugAus(url);
  if (musterZu(slug)) return json({ demo: true, fehler: "Diese Einladung ist ein Muster." }, 503);
  const kunde = await holeKunde(slug) || fehler("Einladung nicht gefunden", 404), K = kunde.id, da = sichtbar(kunde);
  const gastDa = () => da || fehler("Diese Einladung ist gerade nicht online.", 403);

  /* Für Gäste */
  if (!a && !post) {
    gastDa();
    const g = await eins("SELECT name,max,eingeladen,status,personen,menue,essen,song,nachricht FROM gaeste WHERE token=$1 AND kunde=$2", [sauber(url.searchParams.get("e"), 40), K]);
    if (!g) fehler("Einladung nicht gefunden", 404);
    return json({ ...g, menue: JSON.parse(g.menue) });
  }
  if (!a) {
    gastDa(); await bremse("antwort", 40, ip);
    let token = sauber(ein.token, 40);
    const g = token && await eins("SELECT * FROM gaeste WHERE token=$1 AND kunde=$2", [token, K]);
    if (g) {
      const w = antwort(ein, g.max);
      await frage(`UPDATE gaeste SET name=$1, ${SETZE_ANTWORT(2)} WHERE id=$9`, [g.eingeladen ? g.name : sauber(ein.name, 120) || g.name, ...w, jetzt(), g.id]);
      return json({ ok: true, token });
    }
    if (env.NUR_PERSOENLICH === "1") fehler("Bitte antwortet über euren persönlichen Einladungslink.", 403);
    const name = sauber(ein.name, 120) || fehler("Bitte gebt euren Namen an."), max = JSON.parse(kunde.konfig || "null")?.rsvp.maxPersonen || MAX_ALLGEMEIN, w = antwort(ein, max);
    token = neuerToken();
    await frage("INSERT INTO gaeste(token,name,max,eingeladen,status,personen,menue,essen,song,nachricht,geantwortet,kunde) VALUES($1,$2,$3,0,$4,$5,$6,$7,$8,$9,$10,$11)", [token, name, max, ...w, jetzt(), K]);
    return json({ ok: true, token });
  }
  /* Meldet die Seite selbst: beim Laden und beim Öffnen des Umschlags. Vorschau-Abrufe von WhatsApp führen kein
     JavaScript aus und zählen deshalb nicht. Gespeichert werden nur Zeitpunkte, keine IP und kein Gerät. */
  if (a === "gesehen" && post) {
    if (da && !await angemeldet(anfrage, kunde)) await frage(`UPDATE gaeste SET angesehen=CASE WHEN angesehen='' THEN $1 ELSE angesehen END,
      geoeffnet=CASE WHEN geoeffnet='' AND $2 THEN $1 ELSE geoeffnet END, zuletzt=$1, aufrufe=aufrufe+CASE WHEN zuletzt<$3 THEN 1 ELSE 0 END WHERE token=$4 AND kunde=$5`,
      [jetzt(), !!ein.auf, new Date(Date.now() - 18e5).toISOString(), sauber(ein.token, 40), K]); // Neuladen binnen 30 Minuten ist kein neuer Besuch
    return json({ ok: true });
  }

  /* Für das Paar */
  if (kunde.gesperrt) fehler("Dieser Zugang ist gesperrt. Meldet euch bitte beim Anbieter eurer Einladung.", 403);
  const { eines, startGilt, eigenes, stimmtStart, stimmt, setze, rein, wer = kunde } = await zugang(kunde);
  if (a === "login" && post) {
    await (eines ? bremse(`betreiber${rein.slice(0, 8)}`, 8, ip) : bremse(`login${K}`, 10, ip));
    if (!startGilt && !eigenes) fehler(K ? "Euer Zugangslink ist abgelaufen. Lasst euch vom Anbieter einen neuen schicken." : "Noch kein Startpasswort gesetzt. Tragt es in Vercel als STARTPASSWORT ein (mindestens 10 Zeichen) und stoßt den Deploy neu an.", 403);
    const p = typeof ein.passwort === "string" ? ein.passwort.slice(0, 200) : "";
    if (!(eines ? stimmt(p) : startGilt ? stimmtStart(p) : passt(p, eigenes))) fehler("Das Passwort stimmt nicht.", 401);
    return json({ ok: true, neu: startGilt }, 200, await neueSitzung(anfrage, wer, rein));
  }
  if (a === "logout" && post) return json({ ok: true }, 200, await abmelden(anfrage, wer));
  if (await sitzung(anfrage, wer) !== rein || !rein) fehler("Bitte anmelden.", 401);
  if (a === "passwort" && post) {
    if (eines) fehler("Dieses Passwort ändert ihr in Vercel unter BETREIBER_PASSWORT.");
    const p = typeof ein.passwort === "string" ? ein.passwort : "";
    if ([...p].length < 10 || p.length > 200) fehler("Das Passwort braucht mindestens 10 Zeichen.");
    if (startGilt && stimmtStart(p)) fehler("Bitte wählt ein anderes als das Startpasswort.");
    const h = verstecke(p); await setze(h);
    return json({ ok: true }, 200, await neueSitzung(anfrage, kunde, hash(h)));
  }
  if (startGilt) fehler("Bitte zuerst ein eigenes Passwort wählen.", 409);
  const ausStudio = await studio(kunde, a, post, ein); if (ausStudio) return ausStudio;

  if (a === "liste") return json({ gaeste: sortiert(await frage("SELECT * FROM gaeste WHERE kunde=$1", [K])).map(g => ({ ...g, menue: JSON.parse(g.menue) })), mail: !!absender(), online: da });
  const id = ganz(ein.id, 0, 2147483647);
  if (a === "speichern" && post) {
    const name = sauber(ein.name, 120) || fehler("Der Name fehlt."), max = ganz(ein.max, 1, 20), email = sauber(ein.email, 200), kanal = sauber(ein.kanal, 20);
    if (email && !mailadresse(email)) fehler("Die E-Mail-Adresse stimmt nicht.");
    if (kanal && !KANAELE.includes(kanal)) fehler("Unbekannter Weg");
    const w = ein.antwort === "offen" ? ["offen", 0, "[]", "", "", ""] : antwort(ein, max);
    const alt = id ? await eins("SELECT * FROM gaeste WHERE id=$1 AND kunde=$2", [id, K]) || fehler("Eintrag nicht gefunden", 404)
      : await eins("INSERT INTO gaeste(token,name,kunde) VALUES($1,$2,$3) RETURNING *", [neuerToken(), name, K]);
    await frage(`UPDATE gaeste SET name=$1,max=$2,telefon=$3,email=$4,notiz=$5,kanal=$6,verschickt=$7,erinnert=$8, ${SETZE_ANTWORT(9)} WHERE id=$16`,
      [name, max, sauber(ein.telefon, 40), email, sauber(ein.notiz, 500), kanal, kanal ? alt.verschickt || jetzt() : "", kanal ? alt.erinnert : "", ...w, w[0] === "offen" ? "" : alt.geantwortet || jetzt(), alt.id]);
    return json({ ok: true, id: alt.id });
  }
  if (a === "import" && post) {
    const l = (Array.isArray(ein.gaeste) ? ein.gaeste : []).slice(0, 500).map(g => [neuerToken(), sauber(g?.name, 120), ganz(g?.max ?? 5, 1, 20), sauber(g?.telefon, 40), mailadresse(sauber(g?.email, 200))]).filter(g => g[1]);
    if ((await eins("SELECT COUNT(*)::int AS n FROM gaeste WHERE kunde=$1", [K])).n + l.length > 3000) fehler("Mehr als 3000 Einträge gehen nicht.");
    await inEinem(async q => { for (const g of l) await q("INSERT INTO gaeste(token,name,max,telefon,email,kunde) VALUES($1,$2,$3,$4,$5,$6)", [...g, K]); });
    return json({ ok: true, anzahl: l.length });
  }
  if (["verschickt", "mail"].includes(a) && !da) fehler("Eure Einladung ist noch nicht online. Veröffentlicht sie zuerst unter „Einladung gestalten“.", 402);
  if (a === "verschickt" && post) { await eingeladen(K, (Array.isArray(ein.ids) ? ein.ids : []).slice(0, 1000).map(i => ganz(i, 0, 2147483647)), sauber(ein.kanal, 20)); return json({ ok: true }); }
  if (a === "zurueck" && post) { // doch nicht gesendet: Einladung oder letzte Erinnerung zurücknehmen
    if (ein.neu) await frage("UPDATE gaeste SET verschickt='', kanal='', erinnert='' WHERE id=$1 AND kunde=$2", [id, K]);
    else await frage("UPDATE gaeste SET erinnert=$1 WHERE id=$2 AND kunde=$3", [/^\d{4}-\d\d-\d\dT[\d:.+Z-]{5,20}$/.test(ein.erinnert) ? ein.erinnert : "", id, K]);
    return json({ ok: true });
  }
  if (a === "mail" && post) {
    const g = await eins("SELECT * FROM gaeste WHERE id=$1 AND kunde=$2", [id, K]) || fehler("Eintrag nicht gefunden", 404);
    await bremse("mail", 500, ip); await sendeMail(g, ein, K ? `${host(anfrage)}/e/${kunde.slug}/` : sauber(ein.basis, 300)); await eingeladen(K, [g.id], "E-Mail");
    return json({ ok: true });
  }
  if (a === "loeschen" && post) { await frage("DELETE FROM gaeste WHERE id=$1 AND kunde=$2", [id, K]); return json({ ok: true }); }
  if (a === "csv") {
    // Führendes =+-@ entschärfen, sonst führt Excel fremde Eingaben als Formel aus
    const z = v => { v = String(v); if (/^[=+\-@\t\r]/.test(v)) v = `'${v}`; return /[;"\n\r]/.test(v) ? `"${v.replaceAll('"', '""')}"` : v; }, t = s => s.slice(0, 10);
    const zeilen = [["Name", "Status", "Personen", "Plätze", "Menüs", "Essen und Allergien", "Lied", "Nachricht", "Telefon", "E-Mail", "Notiz", "Eingeladen", "Weg", "Link geöffnet", "Umschlag geöffnet", "Besuche", "Letzter Besuch", "Geantwortet"],
      ...sortiert(await frage("SELECT * FROM gaeste WHERE kunde=$1", [K])).map(g => [g.name, g.status, g.personen, g.max, JSON.parse(g.menue).filter(Boolean).join(", "), g.essen, g.song, g.nachricht, g.telefon, g.email, g.notiz, t(g.verschickt), g.kanal, t(g.angesehen), t(g.geoeffnet), g.aufrufe, t(g.zuletzt), t(g.geantwortet)])];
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
