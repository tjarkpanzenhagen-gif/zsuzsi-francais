/* Zsuzsi – Abgleich zwischen Geräten.
   GET  /api/sync?id=<sha256>          -> { state }  (404, wenn es den Code noch nicht gibt)
   POST /api/sync { id, state }        -> { state }  (zusammengeführt mit dem gespeicherten Stand)
   Gespeichert wird in einem privaten Vercel-Blob-Speicher. Die id ist ein Hash des Codes;
   ohne den Code kommt niemand an den Lernstand. */
const { get, put, BlobPreconditionFailedError } = require("@vercel/blob");
const { merge } = require("../js/merge.js");

const MAX = 3 * 1024 * 1024;

/* Zugang zum Speicher finden – auch wenn beim Verbinden ein eigener Name (Präfix) gewählt wurde */
function zugang(){
  const env = process.env;
  if(env.BLOB_READ_WRITE_TOKEN) return { token: env.BLOB_READ_WRITE_TOKEN };
  const k = Object.keys(env).find(n => /READ_WRITE_TOKEN$/.test(n) && /^vercel_blob_rw_/.test(env[n] || ""));
  if(k) return { token: env[k] };
  if(env.BLOB_STORE_ID && env.VERCEL_OIDC_TOKEN) return {};
  const id = Object.keys(env).find(n => /_STORE_ID$/.test(n) && /^store_/.test(env[n] || ""));
  if(id && env.VERCEL_OIDC_TOKEN) return { storeId: env[id] };
  return null;
}
const Z = zugang() || {};
function eingerichtet(){ return !!zugang(); }
async function lesen(pfad){
  const r = await get(pfad, Object.assign({ access: "private", useCache: false }, Z));
  if(!r || r.statusCode !== 200 || !r.stream) return null;
  const text = await new Response(r.stream).text();
  const j = JSON.parse(text);
  return { state: j.state, etag: r.blob.etag };
}
async function body(req){
  if(req.body && typeof req.body === "object") return req.body;
  if(typeof req.body === "string") return JSON.parse(req.body);
  const teile = [];
  let n = 0;
  for await (const t of req){ n += t.length; if(n > MAX) throw new Error("zu groß"); teile.push(t); }
  return JSON.parse(Buffer.concat(teile).toString("utf8") || "{}");
}

module.exports = async function handler(req, res){
  res.setHeader("Cache-Control", "no-store");
  /* Diagnose: nur Namen der Speicher-Variablen, nie Werte */
  if(req.method === "GET" && req.query && req.query.status !== undefined){
    const namen = Object.keys(process.env).filter(n => /BLOB|READ_WRITE_TOKEN|STORE_ID/.test(n)).sort();
    let test = "nicht versucht";
    if(eingerichtet()){
      try{ await lesen("sync/__test.json"); test = "ok"; }catch(e){ test = "fehler: " + String(e && e.message || e).slice(0, 160); }
    }
    return res.status(200).json({ speicher: eingerichtet(), variablen: namen, lesetest: test });
  }
  if(!eingerichtet()) return res.status(503).json({ error: "kein-speicher" });
  try{
    if(req.method === "GET"){
      const id = String((req.query && req.query.id) || "");
      if(!/^[a-f0-9]{64}$/.test(id)) return res.status(400).json({ error: "id" });
      const r = await lesen("sync/" + id + ".json");
      if(!r) return res.status(404).json({ error: "unbekannt" });
      return res.status(200).json({ state: r.state });
    }
    if(req.method !== "POST"){ res.setHeader("Allow", "GET, POST"); return res.status(405).json({ error: "methode" }); }
    const b = await body(req);
    const id = String(b.id || "");
    if(!/^[a-f0-9]{64}$/.test(id)) return res.status(400).json({ error: "id" });
    if(!b.state || typeof b.state !== "object" || Array.isArray(b.state)) return res.status(400).json({ error: "state" });
    const pfad = "sync/" + id + ".json";
    for(let versuch = 0; versuch < 4; versuch++){
      const alt = await lesen(pfad);
      const neu = alt ? merge(alt.state, b.state) : b.state;
      const text = JSON.stringify({ state: neu, t: Date.now() });
      if(text.length > MAX) return res.status(413).json({ error: "zu-gross" });
      try{
        await put(pfad, text, Object.assign({ access: "private", addRandomSuffix: false, allowOverwrite: true,
          contentType: "application/json", cacheControlMaxAge: 60, ifMatch: alt ? alt.etag : undefined }, Z));
        return res.status(200).json({ state: neu });
      }catch(e){
        if(e instanceof BlobPreconditionFailedError) continue;   /* gleichzeitig vom anderen Gerät: neu lesen */
        throw e;
      }
    }
    return res.status(409).json({ error: "konflikt" });
  }catch(e){
    console.error("sync", e && e.message);
    return res.status(500).json({ error: "fehler" });
  }
};
