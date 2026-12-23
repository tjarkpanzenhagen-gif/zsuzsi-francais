/* Zsuzsi – Abgleich zwischen Geräten.
   Neue Codes (verschlüsselt, zusammengeführt wird auf dem Gerät):
   GET  /api/sync?v=2&id=<hex>         -> { daten, etag }  (404, wenn es den Code noch nicht gibt)
   POST /api/sync { id, daten, etag }  -> { etag }  oder 409 { daten, etag }, wenn ein anderes Gerät schneller war
   Alte Codes (soleil-chat-pomme-123, unverschlüsselt), bis alle Geräte umgezogen sind:
   GET  /api/sync?id=<sha256>          -> { state, umzug }
   POST /api/sync { id, state }        -> { state, umzug }  (hier führt der Server zusammen)
   POST /api/sync { id, umzug }        -> { state, umzug }  (neuen Code hinterlegen; der erste gewinnt)
   POST /api/sync { id, ende: true }   -> löscht Stand und Verweis; der alte Code antwortet danach mit 410.
                                          Eine Kopie bleibt 30 Tage im Speicher, per Schnittstelle nicht erreichbar
   Gespeichert wird in einem privaten Vercel-Blob-Speicher. */
const { get, put, head, BlobPreconditionFailedError, BlobNotFoundError } = require("@vercel/blob");
const { merge } = require("../js/merge.js");

const MAX = 4 * 1024 * 1024;          /* Vercel nimmt höchstens 4,5 MB an */
const VERSUCHE = 4;

/* Zugang zum Speicher finden – auch wenn beim Verbinden ein eigener Name (Präfix) gewählt wurde.
   Mit verbundenem Speicher gibt Vercel BLOB_STORE_ID; das kurzlebige OIDC-Token kommt pro Anfrage
   im Header x-vercel-oidc-token (lokal: VERCEL_OIDC_TOKEN). */
function zugang(req){
  const env = process.env;
  if(env.BLOB_READ_WRITE_TOKEN) return { token: env.BLOB_READ_WRITE_TOKEN };
  const k = Object.keys(env).find(n => /READ_WRITE_TOKEN$/.test(n) && /^vercel_blob_rw_/.test(env[n] || ""));
  if(k) return { token: env[k] };
  const idName = env.BLOB_STORE_ID ? "BLOB_STORE_ID" : Object.keys(env).find(n => /_STORE_ID$/.test(n) && /^store_/.test(env[n] || ""));
  if(!idName) return null;
  const h = req && req.headers && req.headers["x-vercel-oidc-token"];
  const oidc = (Array.isArray(h) ? h[0] : h) || env.VERCEL_OIDC_TOKEN;
  if(!oidc) return null;
  return { storeId: env[idName], oidcToken: oidc };
}
async function lesen(pfad, Z){
  /* Die ETag für das bedingte Schreiben kommt aus head() (Blob-API) und wird VOR dem Inhalt gelesen:
     ändert sich der Stand dazwischen, schlägt das Schreiben fehl und es wird neu gelesen. */
  let etag = "";
  try{ const h = await head(pfad, Z); etag = (h && h.etag) || ""; }
  catch(e){ if(e instanceof BlobNotFoundError) return null; throw e; }
  const r = await get(pfad, Object.assign({ access: "private", useCache: false }, Z));
  if(!r || r.statusCode !== 200 || !r.stream) return null;
  return { inhalt: JSON.parse(await new Response(r.stream).text()), etag: etag || r.blob.etag };
}
/* Schreibt nur, wenn sich seit dem Lesen nichts geändert hat; null: ein anderes Gerät war schneller */
async function schreiben(pfad, inhalt, alt, Z){
  try{
    return await put(pfad, JSON.stringify(Object.assign({ t: Date.now() }, inhalt)), Object.assign({ access: "private",
      addRandomSuffix: false, contentType: "application/json", cacheControlMaxAge: 60 },
      alt ? { allowOverwrite: true, ifMatch: alt.etag } : { allowOverwrite: false }, Z));
  }catch(e){
    if(e instanceof BlobPreconditionFailedError || (!alt && await lesen(pfad, Z))) return null;
    throw e;
  }
}
async function body(req){
  if(req.body && typeof req.body === "object") return req.body;
  if(typeof req.body === "string") return JSON.parse(req.body);
  const teile = [];
  let n = 0;
  for await (const t of req){ n += t.length; if(n > MAX) throw new Error("zu groß"); teile.push(t); }
  return JSON.parse(Buffer.concat(teile).toString("utf8") || "{}");
}

/* Neuer Code: Der Server kann den Inhalt nicht lesen, er achtet nur darauf, dass keiner den anderen überschreibt */
async function neuerStand(res, id, b, Z){
  if(typeof b.daten !== "string" || !/^[A-Za-z0-9+/]+=*$/.test(b.daten)) return res.status(400).json({ error: "daten" });
  if(b.daten.length > MAX) return res.status(413).json({ error: "zu-gross" });
  const pfad = "sync/v2/" + id + ".json";
  let alt = await lesen(pfad, Z);
  if(!alt || alt.etag === b.etag){
    const r = await schreiben(pfad, { daten: b.daten }, alt, Z);
    if(r) return res.status(200).json({ etag: r.etag });
    alt = await lesen(pfad, Z);
  }
  return res.status(409).json({ daten: alt.inhalt.daten, etag: alt.etag });
}
/* Alter Code: weiter zusammenführen, bis alle Geräte umgezogen sind */
async function alterStand(res, id, b, Z){
  const stand = b.state && typeof b.state === "object" && !Array.isArray(b.state);
  const umzug = typeof b.umzug === "string" && /^[a-z]{5}(-[a-z]{5}){4}$/.test(b.umzug);
  if(!stand && !umzug && b.ende !== true) return res.status(400).json({ error: "state" });
  const pfad = "sync/" + id + ".json";
  for(let versuch = 0; versuch < VERSUCHE; versuch++){
    const alt = await lesen(pfad, Z), da = alt ? alt.inhalt : {};
    let neu;
    if(b.ende === true){
      if(da.ende) return res.status(200).json({});
      if(!da.umzug) return res.status(400).json({ error: "kein-umzug" });
      /* Löschen kann jeder, der den alten Code kennt oder errät: Der Stand bleibt deshalb 30 Tage wiederherstellbar */
      if(da.state) await put("sync/papierkorb/" + id + ".json", JSON.stringify({ state: da.state }), Object.assign({ access: "private",
        addRandomSuffix: false, allowOverwrite: true, contentType: "application/json", ttlDays: 30 }, Z));
      neu = { ende: true };
    }
    else if(da.ende) return res.status(410).json({ error: "umgezogen" });
    else if(stand) neu = { state: merge(da.state, b.state), umzug: da.umzug };
    else if(da.umzug) return res.status(200).json({ state: da.state, umzug: da.umzug });
    else neu = { state: da.state, umzug: b.umzug };
    if(JSON.stringify(neu).length > MAX) return res.status(413).json({ error: "zu-gross" });
    if(await schreiben(pfad, neu, alt, Z)) return res.status(200).json({ state: neu.state, umzug: neu.umzug });
  }
  return res.status(409).json({ error: "gleichzeitig" });   /* das Gerät versucht es später noch einmal */
}

module.exports = async function handler(req, res){
  res.setHeader("Cache-Control", "no-store");
  /* Diagnose: nur Namen der Speicher-Variablen, nie Werte */
  if(req.method === "GET" && req.query && req.query.status !== undefined){
    const namen = Object.keys(process.env).filter(n => /BLOB|READ_WRITE_TOKEN|STORE_ID/.test(n)).sort();
    const Zs = zugang(req);
    let test = "nicht versucht";
    if(Zs){
      try{ await lesen("sync/__test.json", Zs); test = "ok"; }catch(e){ test = "fehler: " + String(e && e.message || e).slice(0, 160); }
    }
    return res.status(200).json({ speicher: !!Zs, art: Zs ? (Zs.token ? "token" : "oidc") : "keine", variablen: namen, lesetest: test });
  }
  const Z = zugang(req);
  if(!Z) return res.status(503).json({ error: "kein-speicher" });
  try{
    if(req.method === "GET"){
      const id = String((req.query && req.query.id) || ""), neu = !!req.query && req.query.v === "2";
      if(!/^[a-f0-9]{64}$/.test(id)) return res.status(400).json({ error: "id" });
      const r = await lesen((neu ? "sync/v2/" : "sync/") + id + ".json", Z);
      if(!r) return res.status(404).json({ error: "unbekannt" });
      if(neu) return res.status(200).json({ daten: r.inhalt.daten, etag: r.etag });
      if(r.inhalt.ende) return res.status(410).json({ error: "umgezogen" });
      return res.status(200).json({ state: r.inhalt.state, umzug: r.inhalt.umzug });
    }
    if(req.method !== "POST"){ res.setHeader("Allow", "GET, POST"); return res.status(405).json({ error: "methode" }); }
    const b = await body(req);
    const id = String(b.id || "");
    if(!/^[a-f0-9]{64}$/.test(id)) return res.status(400).json({ error: "id" });
    if(b.daten !== undefined) return await neuerStand(res, id, b, Z);
    return await alterStand(res, id, b, Z);
  }catch(e){
    console.error("sync", e && e.message);
    return res.status(500).json({ error: "fehler" });
  }
};
