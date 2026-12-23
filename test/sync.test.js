/* node --test – Abgleich zwischen Geräten: echte Funktion api/sync.js, echtes js/sync.js, nur der Blob-Speicher ist nachgebaut */
const test = require("node:test"), assert = require("node:assert/strict");
const fs = require("node:fs"), path = require("node:path"), vm = require("node:vm"), Module = require("node:module");
const { createHash } = require("node:crypto");
const root = path.join(__dirname, "..");
const lies = f => fs.readFileSync(path.join(root, f), "utf8");

/* ---------- Speicher wie @vercel/blob: ETag, bedingtes Schreiben, kein Überschreiben ohne Erlaubnis ---------- */
class BlobNotFoundError extends Error {}
class BlobPreconditionFailedError extends Error {}
let blobs = new Map(), nr = 0;
const pause = () => new Promise(r => setImmediate(r));
const blob = {
  BlobNotFoundError, BlobPreconditionFailedError,
  async head(p) { await pause(); if (!blobs.has(p)) throw new BlobNotFoundError(); return { etag: blobs.get(p).etag }; },
  async get(p) { await pause(); const b = blobs.get(p); return b ? { statusCode: 200, stream: new Response(b.text).body, blob: { etag: b.etag } } : null; },
  async put(p, text, o) {
    await pause();
    const da = blobs.get(p);
    if (o.ifMatch && (!da || da.etag !== o.ifMatch)) throw new BlobPreconditionFailedError();
    if (da && !o.allowOverwrite) throw new Error("This blob already exists");
    blobs.set(p, { text, etag: '"' + ++nr + '"', ttlDays: o.ttlDays });
    return { etag: '"' + nr + '"' };
  }
};
const laden = Module._load;
Module._load = function (name, ...rest) { return name === "@vercel/blob" ? blob : laden.call(this, name, ...rest); };
const api = require("../api/sync.js");
Module._load = laden;
process.env.BLOB_READ_WRITE_TOKEN = "test";

async function anfrage(url, o = {}) {
  let status = 200, inhalt;
  const res = { setHeader() {}, status(s) { status = s; return this; }, json(j) { inhalt = JSON.stringify(j); return this; } };
  await api({ method: o.method || "GET", headers: {}, query: Object.fromEntries(new URL(url, "https://x").searchParams), body: o.body && JSON.parse(o.body) }, res);
  return { status, ok: status === 200, json: async () => JSON.parse(inhalt) };
}

/* ---------- ein Gerät ---------- */
function geraet({ code, srs = {}, name = "Klara", speicher = {} } = {}) {
  if (code) speicher["zsuzsi.sync"] = JSON.stringify({ code, id: "alt", zeit: 1 });
  const g = { speicher, netz: anfrage };
  const w = { addEventListener() {}, dispatchEvent() {}, crypto, fetch: (...a) => g.netz(...a) };
  w.window = w;
  const ctx = vm.createContext({
    window: w, document: { addEventListener() {}, visibilityState: "visible" }, navigator: {}, location: { origin: "https://x", pathname: "/" },
    localStorage: { getItem: k => speicher[k] ?? null, setItem: (k, v) => { speicher[k] = v; }, removeItem: k => { delete speicher[k]; } },
    setTimeout: () => 0, clearTimeout() {}, console, URL, crypto, fetch: w.fetch, TextEncoder, TextDecoder, btoa, atob, CustomEvent: Event
  });
  ["js/merge.js", "js/core.js", "js/sync.js"].forEach(f => vm.runInContext(lies(f), ctx, { filename: f }));
  w.NC.load();
  if (!speicher["zsuzsi.v1"]) { Object.assign(w.NC.S.profile, { placed: true, name }); w.NC.S._t = 1; }
  g.S = w.NC.S; g.NC = w.NC; g.SYNC = w.SYNC;
  g.lerne = (...ids) => ids.forEach(id => { g.S.srs[id] = { e: 2.5, i: 1, due: "2026-01-02", reps: 1, lapses: 0, seen: 1, last: "2026-01-01" }; });
  g.karten = () => Object.keys(g.S.srs).sort().join(" ");
  g.lerne(...Object.keys(srs));
  return g;
}
const ALT = "soleil-chat-pomme-123";
const altePfad = "sync/" + createHash("sha256").update("zsuzsi:" + ALT).digest("hex") + ".json";
const alteId = altePfad.slice(5, -5);
/* so meldet sich ein Gerät, auf dem noch die frühere Fassung der App läuft */
const frueher = state => anfrage("/api/sync", { method: "POST", body: JSON.stringify({ id: alteId, state }) });
const stand = (...ids) => { const g = geraet(); g.lerne(...ids); return JSON.parse(JSON.stringify(g.S)); };
test.beforeEach(() => { blobs = new Map(); });

test("Neue Codes haben 80 Bit und lassen sich beliebig getrennt eintippen", () => {
  const { SYNC } = geraet(), echt = crypto.getRandomValues;
  const gruppen = new Set();
  try {
    let z = 0;
    crypto.getRandomValues = a => { a.forEach((_, i) => { a[i] = z++; }); return a; };
    while (z < 65536) SYNC.neuerCode().split("-").forEach(x => gruppen.add(x));
  } finally { delete crypto.getRandomValues; }
  assert.equal(crypto.getRandomValues, echt);
  assert.equal(gruppen.size, 65536, "jede Gruppe trägt volle 16 Bit");
  const codes = new Set(Array.from({ length: 1000 }, () => SYNC.neuerCode()));
  assert.equal(codes.size, 1000);
  codes.forEach(c => assert.match(c, /^[a-z]{5}(-[a-z]{5}){4}$/));
  const c = [...codes][0];
  [c.toUpperCase(), c.replaceAll("-", ""), " " + c.replaceAll("-", "  ") + " "].forEach(x => assert.equal(SYNC.normCode(x), c));
  assert.equal(SYNC.normCode("Soleil Chat pomme 123"), ALT);
});

test("In der Cloud liegt nichts Lesbares, und ein zweites Gerät bekommt trotzdem alles", async () => {
  const a = geraet({ name: "Klara" }); a.lerne("v1");
  const code = await a.SYNC.einschalten();
  assert.equal(a.SYNC.status.text, "gesichert");
  const [[pfad, { text }]] = [...blobs];
  assert.match(pfad, /^sync\/v2\/[a-f0-9]{64}\.json$/);
  assert.deepEqual(Object.keys(JSON.parse(text)).sort(), ["daten", "t"]);
  assert.ok(!Buffer.from(JSON.parse(text).daten, "base64").toString("latin1").includes("Klara"));
  assert.ok(!(pfad + text).includes(code));
  const b = geraet({ name: "" }); b.lerne("v2");
  assert.deepEqual({ ...await b.SYNC.verbinden(code) }, { ok: true });
  assert.equal(b.karten(), "v1 v2"); assert.equal(b.S.profile.name, "Klara");
  await a.SYNC.jetzt();
  assert.equal(a.karten(), "v1 v2");
  assert.equal((await b.SYNC.verbinden("lusab-babad-gutih-tugad-mudof")).ok, false);
  assert.equal((await b.SYNC.verbinden("quatsch")).ok, false);
  assert.equal(b.SYNC.code, code, "ein falscher Code ändert nichts");
});

test("Gleichzeitiges Sichern verliert nichts", async () => {
  const a = geraet(), code = await a.SYNC.einschalten();
  const b = geraet(), c = geraet();
  await b.SYNC.verbinden(code); await c.SYNC.verbinden(code);
  for (let i = 0; i < 5; i++) {
    a.lerne("a" + i); b.lerne("b" + i); c.lerne("c" + i);
    await Promise.all([a, b, c].map(g => g.SYNC.jetzt()));
  }
  for (const g of [a, b, c, a, b]) await g.SYNC.jetzt();
  assert.equal(Object.keys(a.S.srs).length, 15);
  assert.equal(a.karten(), b.karten()); assert.equal(b.karten(), c.karten());
});

test("Ein eingespielter alter oder leerer Stand überschreibt die Cloud nicht", async () => {
  const a = geraet(); a.lerne("v1", "v2");
  const code = await a.SYNC.einschalten();
  a.S.srs = {}; a.lerne("v0");
  await a.SYNC.jetzt();
  assert.equal(a.karten(), "v0 v1 v2");
  a.NC.reset();
  await a.SYNC.jetzt();
  const b = geraet(); await b.SYNC.verbinden(code);
  assert.equal(b.karten(), "v0 v1 v2");
});

test("Umzug: Geräte mit altem Code landen von allein beim selben neuen", async () => {
  await frueher(stand("wolke"));
  const a = geraet({ code: ALT }), b = geraet({ code: ALT });
  a.lerne("a"); b.lerne("b");
  await a.SYNC.jetzt();
  assert.notEqual(a.SYNC.code, ALT); assert.equal(a.SYNC.alterCode, ALT);
  assert.equal(a.karten(), "a wolke");
  assert.equal(JSON.parse(a.speicher["zsuzsi.sync"]).code, a.SYNC.code, "neuer Code ist gespeichert");
  await b.SYNC.jetzt(); await a.SYNC.jetzt();
  assert.equal(b.SYNC.code, a.SYNC.code);
  assert.equal(a.karten(), "a b wolke"); assert.equal(b.karten(), "a b wolke");
  const c = geraet(); await c.SYNC.verbinden(ALT);
  assert.equal(c.SYNC.code, a.SYNC.code, "auch ein alter Link führt zum neuen Code");
  assert.equal(c.karten(), "a b wolke");
});

test("Umzug: gleichzeitig, ohne Stand in der Cloud und nach Abbruch bleibt es ein Code", async () => {
  for (const vorher of [["wolke"], []]) {
    blobs = new Map();
    if (vorher.length) await frueher(stand(...vorher));
    const g = [1, 2, 3].map(n => { const x = geraet({ code: ALT }); x.lerne("g" + n); return x; });
    /* erste Antwort geht verloren: der Verweis liegt schon in der Cloud, das Gerät weiß nichts davon */
    g[0].netz = async (...a) => { await anfrage(...a); throw new Error("Netz weg"); };
    await g[0].SYNC.jetzt();
    assert.equal(g[0].SYNC.code, ALT); assert.equal(g[0].SYNC.status.ok, false);
    g[0].netz = anfrage;
    for (let i = 0; i < 3; i++) await Promise.all(g.map(x => x.SYNC.jetzt()));
    for (const x of g) await x.SYNC.jetzt();
    await g[0].SYNC.jetzt(); await g[1].SYNC.jetzt();
    assert.equal(new Set(g.map(x => x.SYNC.code)).size, 1);
    g.forEach(x => assert.equal(x.karten(), ["g1", "g2", "g3", ...vorher].join(" ")));
  }
});

test("Umzug: Gerät mit früherer App sichert weiter, und der Fortschritt kommt an", async () => {
  await frueher(stand("wolke"));
  const a = geraet({ code: ALT });
  await a.SYNC.jetzt();
  const r = await frueher(stand("spaet"));
  assert.equal(r.status, 200);
  assert.deepEqual(Object.keys((await r.json()).state.srs).sort(), ["spaet", "wolke"]);
  assert.equal(JSON.parse(blobs.get(altePfad).text).umzug, a.SYNC.code, "der Verweis bleibt erhalten");
  assert.equal(await a.SYNC.altenCodeLoeschen(), true);
  assert.equal(a.karten(), "spaet wolke", "vor dem Löschen wird noch einmal nachgelesen");
  const b = geraet(); await b.SYNC.verbinden(a.SYNC.code);
  assert.equal(b.karten(), "spaet wolke");
});

test("Alter Code gelöscht: nichts mehr lesbar, vergessenes Gerät behält alles und kann nachkommen", async () => {
  await frueher(stand("wolke"));
  assert.equal((await anfrage("/api/sync", { method: "POST", body: JSON.stringify({ id: alteId, ende: true }) })).status, 400, "ohne Umzug wird nichts gelöscht");
  const a = geraet({ code: ALT }), b = geraet({ code: ALT }), c = geraet({ code: ALT });
  await a.SYNC.jetzt(); await c.SYNC.jetzt();
  a.netz = async () => { throw new Error("offline"); };
  assert.equal(await a.SYNC.altenCodeLoeschen(), false);
  assert.equal(a.SYNC.alterCode, ALT);
  a.netz = anfrage;
  assert.equal(await a.SYNC.altenCodeLoeschen(), true);
  assert.equal(a.SYNC.alterCode, "");
  assert.equal(await c.SYNC.altenCodeLoeschen(), true, "auf einem zweiten Gerät ist es dann schon erledigt");
  assert.deepEqual(Object.keys(JSON.parse(blobs.get(altePfad).text)).sort(), ["ende", "t"]);
  assert.equal((await anfrage("/api/sync?id=" + alteId)).status, 410);
  const kopie = blobs.get(altePfad.replace("sync/", "sync/papierkorb/"));
  assert.deepEqual(Object.keys(JSON.parse(kopie.text).state.srs), ["wolke"]); assert.equal(kopie.ttlDays, 30);
  assert.equal((await frueher(stand("x"))).status, 410, "der alte Code lebt nicht wieder auf");
  b.lerne("b"); await b.SYNC.jetzt();
  assert.equal(b.SYNC.code, ALT); assert.equal(b.karten(), "b"); assert.match(b.SYNC.status.text, /gilt nicht mehr/);
  assert.equal((await b.SYNC.verbinden(ALT)).ok, false);
  await b.SYNC.verbinden(a.SYNC.code);
  assert.equal(b.karten(), "b wolke");
});

test("Die Schnittstelle weist Unsinn ab und lässt niemanden ohne passende ETag schreiben", async () => {
  const post = b => anfrage("/api/sync", { method: "POST", body: JSON.stringify(b) });
  const id = "a".repeat(64);
  for (const b of [{}, { id: "../x", daten: "QQ==" }, { id }, { id, daten: 5 }, { id, daten: "<b>" }, { id, umzug: "geheim" }, { id, state: [] }]) assert.equal((await post(b)).status, 400);
  assert.equal((await post({ id, daten: "QQ==" })).status, 200);
  for (const etag of [undefined, "", '"falsch"']) {
    const r = await post({ id, daten: "Qg==", etag });
    assert.equal(r.status, 409); assert.equal((await r.json()).daten, "QQ==");
  }
  assert.equal((await post({ id, daten: "Qg==", etag: blobs.get("sync/v2/" + id + ".json").etag })).status, 200);
});
