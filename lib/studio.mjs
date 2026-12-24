/* Studio: Paare gestalten ihre Einladung selbst. Betreiber: Kunden anlegen, Zahlung vermerken, freischalten. */
import { BETREIBER, abmelden, bremse, eins, env, fehler, frage, ganz, gleich, hash, inEinem, jetzt, json, mailadresse, neueSitzung, sauber, SETZE, sichtbar, sitzung, verstecke, wert, zufall } from "./basis.mjs";
import { BASIS, fehlt, pruefe, vorlage } from "./konfig.mjs";
import { MUSTER } from "./farben.mjs";

const lies = s => s ? JSON.parse(s) : null;
export const entwurfVon = k => lies(k.entwurf) || lies(k.konfig) || (k.id ? vorlage() : { ...pruefe(BASIS), beispiel: true });
export const liveVon = k => lies(k.konfig) || (k.id ? null : BASIS);
/* Gilt, solange unter „Preis und Angaben“ kein Anbieter gespeichert ist */
const ANBIETER = { name: "Gentle Group Studios, Berk-Can Atesoglu", strasse: "Girardetstraße 17", ort: "42109 Wuppertal", email: "office@gentlegroup.de", telefon: "+49 175 4701892" };
const anbieterAus = a => a?.name || a?.email ? a : ANBIETER;
const angebot = async () => ({ preis: +(await wert("preis") || 200), zahlungslink: await wert("zahlungslink"), registrierung: await wert("registrierung") === "1", anbieter: anbieterAus(lies(await wert("anbieter"))) });
/* Preis des Paares, 0 = Standard. Der allgemeine Zahlungslink passt nur zum Standardpreis. */
const kosten = (k, o) => ({ preis: k.preis || o.preis, zahlungslink: k.zahlungslink || (!k.preis || k.preis === o.preis ? o.zahlungslink : "") });
const preisAus = ein => {
  const roh = sauber(ein.preis, 10), zahlungslink = sauber(ein.zahlungslink, 300);
  if (roh && !/^[1-9]\d{0,5}$/.test(roh)) fehler("Bitte den Preis in ganzen Euro angeben."); pruefeLink(zahlungslink);
  return [+roh || 0, zahlungslink];
};
const pruefeLink = l => { if (l && !/^https:\/\/[^\s"<>]+$/.test(l)) fehler("Der Zahlungslink muss mit https:// beginnen."); };
const BILDZEICHEN = [[/^\xff\xd8\xff/, "image/jpeg"], [/^\x89PNG\r\n\x1a\n/, "image/png"], [/^RIFF....WEBP/s, "image/webp"]];

export async function studio(k, a, post, ein) {
  if (a === "konfig") {
    const e = entwurfVon(k), o = await angebot(), { preis, zahlungslink } = kosten(k, o), { anbieter } = o;
    return json({ konfig: e, geaendert: !!k.entwurf, online: sichtbar(k), eigene: !k.id, bezahlt: !!k.bezahlt, fehlt: fehlt(e), farben: MUSTER, slug: k.slug, preis, zahlungslink, anbieter: { name: anbieter.name, email: anbieter.email } });
  }
  if (!post) return;
  if (a === "entwurf") {
    const e = pruefe(ein.konfig); await frage("UPDATE kunden SET entwurf=$1 WHERE id=$2", [JSON.stringify(e), k.id]);
    return json({ ok: true, fehlt: fehlt(e) });
  }
  if (a === "verwerfen") { if (!k.konfig && k.id) fehler("Es gibt noch keine veröffentlichte Fassung."); await frage("UPDATE kunden SET entwurf='' WHERE id=$1", [k.id]); return json({ ok: true }); }
  if (a === "veroeffentlichen") {
    if (!k.bezahlt) fehler("Eure Einladung ist noch nicht freigeschaltet.", 402);
    const e = pruefe(entwurfVon(k)), f = fehlt(e); if (f.length) fehler(`Es fehlt noch: ${f.join(", ")}.`);
    await frage("UPDATE kunden SET konfig=$1, entwurf='', online=CASE WHEN online='' THEN $2 ELSE online END WHERE id=$3", [JSON.stringify(e), jetzt(), k.id]);
    await frage("DELETE FROM bilder WHERE kunde=$1 AND NOT id=ANY($2::text[])", [k.id, e.fotos.map(x => x[0].slice(5, 29))]); // nicht mehr gezeigte Fotos wirklich löschen
    return json({ ok: true });
  }
  if (a === "offline") { if (!k.id) fehler("Die eigene Einladung bleibt online."); await frage("UPDATE kunden SET online='' WHERE id=$1", [k.id]); return json({ ok: true }); }
  if (a === "bild") {
    const b = Buffer.from(typeof ein.daten === "string" ? ein.daten : "", "base64"), typ = BILDZEICHEN.find(([z]) => z.test(b.toString("latin1", 0, 12)))?.[1];
    if (!typ) fehler("Dieses Bildformat geht nicht. Bitte JPG, PNG oder WebP."); if (b.length > 1600000) fehler("Das Bild ist zu groß.");
    if ((await eins("SELECT COUNT(*)::int AS n FROM bilder WHERE kunde=$1", [k.id])).n >= 40) fehler("Zu viele Bilder. Veröffentlicht eure Einladung, dann werden entfernte Bilder gelöscht.");
    const id = zufall(12); await frage("INSERT INTO bilder VALUES($1,$2,$3,$4)", [id, k.id, typ, b]);
    return json({ ok: true, url: `bild/${id}.jpg` });
  }
}

/* ---------- Verkauf und Betreiber ---------- */
const glatt = s => sauber(s, 60).toLowerCase().replace(/ä/g, "ae").replace(/ö/g, "oe").replace(/ü/g, "ue").replace(/ß/g, "ss").replace(/ı/g, "i").normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 34).replace(/-$/, "");
const neuerKunde = async (ein, mehr) => {
  const v1 = sauber(ein.vorname1, 30), v2 = sauber(ein.vorname2, 30), email = sauber(ein.email, 200);
  if (!v1 || !v2) fehler("Bitte beide Vornamen angeben."); if (email && !mailadresse(email)) fehler("Die E-Mail-Adresse stimmt nicht.");
  const wunsch = glatt(ein.slug || `${v1}-und-${v2}`); let basis = wunsch.length < 3 || wunsch === "beispiel" ? `paar-${wunsch}`.replace(/-$/, "") : wunsch;
  for (let i = 1; i < 60; i++) {
    const slug = i === 1 ? basis : `${basis}-${i}`;
    const k = await eins("INSERT INTO kunden(slug,email,entwurf,angelegt,passwort,start,startbis) VALUES($1,$2,$3,$4,$5,$6,$7) ON CONFLICT(slug) DO NOTHING RETURNING *",
      [slug, email, JSON.stringify(vorlage(v1, v2, email)), jetzt(), mehr.passwort || "", mehr.start || "", mehr.startbis || 0]);
    if (k) return k;
    if (ein.slug) fehler("Diese Adresse ist schon vergeben.");
  }
  fehler("Diese Adresse ist schon vergeben.");
};
const zugangslink = () => { const t = zufall(16); return { t, start: hash(t), startbis: Date.now() + 30 * 864e5 }; };

export async function betreiber(anfrage, a, post, ein, ip) {
  if (a === "angebot") { const { zahlungslink, ...o } = await angebot(); return json(o); }
  if (a === "registrieren" && post) {
    if (!(await angebot()).registrierung) fehler("Zurzeit legen wir neue Einladungen nur auf Anfrage an.", 403);
    if (!mailadresse(sauber(ein.email, 200))) fehler("Bitte gebt eure E-Mail-Adresse an.");
    if (ein.einverstanden !== true) fehler("Bitte bestätigt, dass ihr die Hinweise gelesen habt.");
    const p = typeof ein.passwort === "string" ? ein.passwort : ""; if ([...p].length < 10 || p.length > 200) fehler("Das Passwort braucht mindestens 10 Zeichen.");
    await bremse("registrieren", 5, ip);
    const h = verstecke(p), k = await neuerKunde({ ...ein, slug: "" }, { passwort: h });
    return json({ ok: true, slug: k.slug }, 200, await neueSitzung(anfrage, k, hash(h)));
  }
  const pw = env.BETREIBER_PASSWORT || "";
  if (a === "b-login" && post) {
    // Zählt je Passwort: ein neues BETREIBER_PASSWORT in Vercel hebt die Wartezeit auf
    await bremse(`betreiber${hash(pw).slice(0, 8)}`, 8, ip);
    if ([...pw].length < 12) fehler("Tragt in Vercel zuerst BETREIBER_PASSWORT ein (mindestens 12 Zeichen) und stoßt den Deploy neu an.", 403);
    if (!gleich(pw, typeof ein.passwort === "string" ? ein.passwort : "")) fehler("Das Passwort stimmt nicht.", 401);
    return json({ ok: true }, 200, await neueSitzung(anfrage, BETREIBER, hash(pw)));
  }
  if (a === "b-logout" && post) return json({ ok: true }, 200, await abmelden(anfrage, BETREIBER));
  if ([...pw].length < 12 || await sitzung(anfrage, BETREIBER) !== hash(pw)) fehler("Bitte anmelden.", 401);

  if (a === "b-liste") {
    // Bewusst nur Anzahlen: Namen und Antworten der Gäste gehören den Paaren
    const l = await frage(`SELECT k.id,k.slug,k.email,k.notiz,k.konfig,k.entwurf,k.passwort<>'' AS aktiv,k.bezahlt,k.betrag,k.preis,k.zahlungslink,k.online,k.gesperrt,k.angelegt,
      (SELECT COUNT(*)::int FROM gaeste g WHERE g.kunde=k.id) AS gaeste, (SELECT COALESCE(SUM(LENGTH(daten)),0)::int FROM bilder b WHERE b.kunde=k.id) AS bytes FROM kunden k WHERE k.id>0 ORDER BY k.id DESC`);
    return json({ kunden: l.map(({ konfig, entwurf, ...k }) => { const e = lies(entwurf) || lies(konfig); return { ...k, paar: `${e.person1.vorname} & ${e.person2.vorname}`, feier: e.beginn.slice(0, 10) }; }), ...await angebot() });
  }
  if (!post) fehler("Unbekannte Aktion", 404);
  if (a === "b-neu") { const z = zugangslink(), p = preisAus(ein), k = await neuerKunde(ein, z); await frage("UPDATE kunden SET notiz=$1, preis=$2, zahlungslink=$3 WHERE id=$4", [sauber(ein.notiz, 300), ...p, k.id]); return json({ ok: true, id: k.id, slug: k.slug, zugang: z.t }); }
  if (a === "b-werte") {
    const link = sauber(ein.zahlungslink, 300), n = ein.anbieter || {}, anbieter = { name: sauber(n.name, 120), strasse: sauber(n.strasse, 120), ort: sauber(n.ort, 120), email: sauber(n.email, 200), telefon: sauber(n.telefon, 40) };
    pruefeLink(link); if (anbieter.email && !mailadresse(anbieter.email)) fehler("Die E-Mail-Adresse stimmt nicht.");
    if (ein.registrierung && !(anbieter.name && anbieter.strasse && anbieter.ort && anbieter.email)) fehler("Für die offene Registrierung brauchen wir Name, Anschrift und E-Mail des Anbieters. Sie stehen als Impressum auf der Verkaufsseite.");
    await inEinem(async q => { for (const [k, v] of [["preis", String(ganz(ein.preis, 1, 100000))], ["zahlungslink", link], ["registrierung", ein.registrierung ? "1" : ""], ["anbieter", JSON.stringify(anbieter)]]) await q(SETZE, [k, v]); });
    return json({ ok: true });
  }
  const id = ganz(ein.id, 0, 2147483647), k = id && await eins("SELECT * FROM kunden WHERE id=$1", [id]) || fehler("Kunde nicht gefunden", 404);
  if (a === "b-bezahlt") { await frage("UPDATE kunden SET bezahlt=$1, betrag=$2 WHERE id=$3", ein.an ? [jetzt(), kosten(k, await angebot()).preis, k.id] : ["", 0, k.id]); return json({ ok: true }); }
  if (a === "b-preis") { if (k.bezahlt) fehler("Schon bezahlt. Nehmt zuerst die Zahlung zurück."); await frage("UPDATE kunden SET preis=$1, zahlungslink=$2 WHERE id=$3", [...preisAus(ein), k.id]); return json({ ok: true }); }
  if (a === "b-sperren") { await frage("UPDATE kunden SET gesperrt=$1 WHERE id=$2", [ein.an ? 1 : 0, k.id]); return json({ ok: true }); }
  if (a === "b-zugang") { const z = zugangslink(); await frage("UPDATE kunden SET start=$1, startbis=$2 WHERE id=$3", [z.start, z.startbis, k.id]); return json({ ok: true, slug: k.slug, zugang: z.t }); }
  if (a === "b-loeschen") {
    if (ein.slug !== k.slug) fehler("Zur Sicherheit bitte die Adresse des Paares genau eintippen.");
    await inEinem(async q => { for (const t of ["gaeste", "bilder", "sitzungen"]) await q(`DELETE FROM ${t} WHERE kunde=$1`, [k.id]); await q("DELETE FROM kunden WHERE id=$1", [k.id]); });
    return json({ ok: true });
  }
  fehler("Unbekannte Aktion", 404);
}
