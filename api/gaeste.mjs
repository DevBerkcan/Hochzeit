/*
 * Läuft auf Vercel und reicht /api.php an den Webspace (netcup) weiter.
 * Umgebungsvariablen in Vercel:
 *   BACKEND_URL        https-Adresse des Ordners mit api.php, z. B. https://gaeste.example.de
 *   BACKEND_SCHLUESSEL derselbe Wert wie 'schluessel' in einstellungen.php
 * Solange BACKEND_URL fehlt, zeigt die Seite Beispieldaten.
 */
const json = (daten, status) => Response.json(daten, { status, headers: { "Cache-Control": "no-store" } });

async function weiter(anfrage) {
  const { BACKEND_URL, BACKEND_SCHLUESSEL } = process.env;
  if (!BACKEND_URL) return json({ demo: true, fehler: "Diese Einladung ist eine Vorschau." }, 503);
  if (!BACKEND_SCHLUESSEL) return json({ fehler: "BACKEND_SCHLUESSEL fehlt in Vercel." }, 500);

  const kopf = { "X-Einladung-Schluessel": BACKEND_SCHLUESSEL };
  for (const k of ["content-type", "cookie"]) { const v = anfrage.headers.get(k); if (v) kopf[k] = v; }
  // Vercel setzt diesen Wert selbst, Besucher können ihn nicht fälschen
  kopf["X-Einladung-IP"] = (anfrage.headers.get("x-vercel-forwarded-for") || anfrage.headers.get("x-forwarded-for") || "").split(",")[0].trim();

  try {
    const antwort = await fetch(BACKEND_URL.replace(/\/+$/, "") + "/api.php" + new URL(anfrage.url, "http://x").search, {
      method: anfrage.method, headers: kopf, redirect: "manual", signal: AbortSignal.timeout(9000),
      body: anfrage.method === "POST" ? await anfrage.text() : undefined,
    });
    if (antwort.status >= 300 && antwort.status < 400) throw new Error(`Umleitung nach ${antwort.headers.get("location")}, BACKEND_URL prüfen`);
    const zurueck = new Headers({ "Cache-Control": "no-store" });
    for (const k of ["content-type", "content-disposition"]) { const v = antwort.headers.get(k); if (v) zurueck.set(k, v); }
    for (const c of antwort.headers.getSetCookie()) zurueck.append("Set-Cookie", c);
    return new Response(await antwort.arrayBuffer(), { status: antwort.status, headers: zurueck });
  } catch (e) {
    console.error("Backend nicht erreichbar:", e.message);
    return json({ fehler: "Der Server ist gerade nicht erreichbar. Bitte versucht es gleich noch einmal." }, 502);
  }
}
export const GET = weiter, POST = weiter;
