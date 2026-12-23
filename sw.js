/* Zsuzsi – Service Worker: Offline-Betrieb und Erinnerungen
   Die App startet immer aus dem Zwischenspeicher, auch bei schlechtem Netz. Im Hintergrund wird
   nachgesehen, ob es neue Dateien gibt; sie werden nur alle zusammen ausgetauscht. */
const VERSION = "zsuzsi-v10";
const SCHRIFT = "zsuzsi-schrift";
const CFG = "zsuzsi-cfg";
const CFG_KEY = "./__reminder";
/* beim Entwickeln auf localhost immer die Datei von der Platte (Offline testen: 127.0.0.1) */
const ENTWICKLUNG = self.location.hostname === "localhost";

const ASSETS = [
  "./", "./manifest.webmanifest", "./css/app.css",
  "./icons/icon-192.png?v=2", "./icons/icon-512.png?v=2", "./icons/icon-maskable-512.png?v=2",
  "./icons/apple-touch-icon.png?v=2", "./icons/icon-32.png?v=2",
  "./data/vocab1.js", "./data/vocab2.js", "./data/vocab3.js", "./data/vocab4.js", "./data/vocab5.js", "./data/vocab6.js",
  "./data/verbs1.js", "./data/verbs2.js",
  "./data/grammar1.js", "./data/grammar2.js", "./data/grammar3.js",
  "./data/texts.js", "./data/listening.js", "./data/listening2.js", "./data/roleplays.js", "./data/roleplays2.js",
  "./data/phrases.js", "./data/placement.js", "./data/grundwoerter.js",
  "./js/merge.js", "./js/core.js", "./js/zsuzsi-art.js", "./js/ui.js", "./js/futter.js", "./js/garderobe.js", "./js/sync.js",
  "./js/woerterbuch.js", "./js/korrektur.js", "./js/views1.js", "./js/views2.js", "./js/dev.js", "./js/app.js"
];

/* no-cache: fragt nach, laedt aber nur, was sich geaendert hat */
async function holen(u) {
  const r = await fetch(new Request(u, { cache: "no-cache" }));
  if (!r.ok) throw new Error(u + ": " + r.status);
  return r;
}
async function melden(typ) {
  (await self.clients.matchAll({ type: "window" })).forEach(c => c.postMessage({ type: typ }));
}

self.addEventListener("install", e => {
  e.waitUntil((async () => {
    /* fehlt eine Datei, bleibt die bisherige Fassung in Betrieb */
    const alle = await Promise.all(ASSETS.map(async u => [u, await holen(u)]));
    const c = await caches.open(VERSION);
    await Promise.all(alle.map(([u, r]) => c.put(u, r)));
    await self.skipWaiting();
  })());
});

self.addEventListener("activate", e => {
  e.waitUntil((async () => {
    const weg = (await caches.keys()).filter(k => ![VERSION, SCHRIFT, CFG].includes(k));
    await Promise.all(weg.map(k => caches.delete(k)));
    if (self.registration.navigationPreload) await self.registration.navigationPreload.disable();
    await self.clients.claim();
    if (weg.length) await melden("neu");
  })());
});

const marke = r => r.headers.get("etag") || r.headers.get("last-modified");
let geprueft = 0;
async function auffrischen() {
  if (Date.now() - geprueft < 10 * 60 * 1000) return;
  geprueft = Date.now();
  try {
    const c = await caches.open(VERSION);
    const neu = (await Promise.all(ASSETS.map(async u => {
      const [alt, r] = await Promise.all([c.match(u), holen(u)]);
      if (alt && marke(alt) && marke(alt) === marke(r)) return null;
      if (alt && await alt.text() === await r.clone().text()) return null;
      return [u, r];
    }))).filter(Boolean);
    if (!neu.length) return;
    await Promise.all(neu.map(([u, r]) => c.put(u, r)));
    await melden("neu");
  } catch (err) { geprueft = 0; }   /* kein Netz: beim naechsten Mal */
}

self.addEventListener("fetch", e => {
  const req = e.request;
  if (req.method !== "GET" || ENTWICKLUNG) return;
  const url = new URL(req.url);

  /* Schriften kommen von Google: einmal geladen, bleiben sie da */
  if (url.hostname === "fonts.googleapis.com" || url.hostname === "fonts.gstatic.com") {
    e.respondWith((async () => {
      const c = await caches.open(SCHRIFT);
      const da = await c.match(req);
      if (da) return da;
      const r = await fetch(req);
      if (r.ok) c.put(req, r.clone());
      return r;
    })());
    return;
  }
  if (url.origin !== self.location.origin) return;
  if (url.pathname.indexOf("/api/") === 0) return;    /* Abgleich immer live */

  if (req.mode === "navigate") {
    if (!/\/(index(\.html)?)?$/.test(url.pathname)) return;
    e.respondWith((async () => (await (await caches.open(VERSION)).match("./")) || fetch(req))());
    e.waitUntil(auffrischen());
    return;
  }
  e.respondWith((async () => (await (await caches.open(VERSION)).match(req, { ignoreSearch: true })) || fetch(req))());
});

/* ---------- Erinnerung ---------- */
async function readCfg() {
  try {
    const c = await caches.open(CFG);
    const r = await c.match(CFG_KEY);
    return r ? await r.json() : null;
  } catch (e) { return null; }
}
async function writeCfg(cfg) {
  const c = await caches.open(CFG);
  await c.put(CFG_KEY, new Response(JSON.stringify(cfg), { headers: { "Content-Type": "application/json" } }));
}
function stamp(d) {
  return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0");
}
async function maybeNotify(force) {
  const cfg = await readCfg();
  if (!cfg || (!cfg.notify && !force)) return;
  const now = new Date();
  const today = stamp(now);
  if (!force) {
    if (cfg.lastDone === today) return;          /* heute schon gefüttert */
    if (cfg.lastNotified === today) return;      /* heute schon erinnert */
    const parts = String(cfg.time || "20:00").split(":");
    const due = new Date();
    due.setHours(Number(parts[0]) || 20, Number(parts[1]) || 0, 0, 0);
    if (now < due) return;
  }
  await self.registration.showNotification("Zsuzsi", {
    body: force ? "So meldet sich Zsuzsi bei dir, " + (cfg.name || "Klara") + "."
               : (cfg.bereit ? (cfg.name || "Klara") + ", dein Leckerli für Zsuzsi ist verdient – du musst es ihr nur noch geben! 🦴"
                             : cfg.nachholen === today ? (cfg.name || "Klara") + ", Zsuzsi hat dich vermisst! 🐶 Heute kannst du den verpassten Tag noch nachholen – dann bleibt deine Reihe."
                             : (cfg.name || "Klara") + ", Zsuzsi hat Hunger! 🐶 Schaff dein Tagesziel, dann bekommt sie ihr Leckerli."),
    icon: "./icons/icon-192.png?v=2",
    badge: "./icons/icon-192.png?v=2",
    tag: "zsuzsi-reminder",
    renotify: true,
    lang: "de",
    data: { url: "./#start" }
  });
  if (!force) { cfg.lastNotified = today; await writeCfg(cfg); }
}

self.addEventListener("message", e => {
  const d = e.data || {};
  if (d.type === "cfg") e.waitUntil(writeCfg(d.cfg));
  else if (d.type === "test") e.waitUntil(maybeNotify(true));
  else if (d.type === "check") e.waitUntil(maybeNotify(false));
  else if (d.type === "auffrischen") e.waitUntil(auffrischen());
});

self.addEventListener("periodicsync", e => {
  if (e.tag === "zsuzsi-reminder") e.waitUntil(maybeNotify(false));
});

self.addEventListener("sync", e => {
  if (e.tag === "zsuzsi-reminder") e.waitUntil(maybeNotify(false));
});

self.addEventListener("notificationclick", e => {
  e.notification.close();
  const target = (e.notification.data && e.notification.data.url) || "./";
  e.waitUntil((async () => {
    const all = await self.clients.matchAll({ type: "window", includeUncontrolled: true });
    for (const c of all) {
      if (c.url.indexOf(self.location.origin) === 0) { await c.focus(); return; }
    }
    await self.clients.openWindow(target);
  })());
});
