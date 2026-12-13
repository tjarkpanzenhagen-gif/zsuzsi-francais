/* Zsuzsi – Service Worker: Offline-Betrieb und Erinnerungen */
const VERSION = "zsuzsi-v9";
const CFG = "zsuzsi-cfg";
const CFG_KEY = "./__reminder";

const ASSETS = [
  "./", "./index.html", "./manifest.webmanifest", "./css/app.css",
  "./icons/icon-192.png?v=2", "./icons/icon-512.png?v=2", "./icons/icon-maskable-512.png?v=2",
  "./icons/apple-touch-icon.png?v=2", "./icons/icon-32.png?v=2",
  "./data/vocab1.js", "./data/vocab2.js", "./data/vocab3.js", "./data/vocab4.js", "./data/vocab5.js", "./data/vocab6.js",
  "./data/verbs1.js", "./data/verbs2.js",
  "./data/grammar1.js", "./data/grammar2.js", "./data/grammar3.js",
  "./data/texts.js", "./data/listening.js", "./data/listening2.js", "./data/roleplays.js", "./data/roleplays2.js",
  "./data/phrases.js", "./data/placement.js",
  "./js/merge.js", "./js/core.js", "./js/zsuzsi-art.js", "./js/ui.js", "./js/futter.js", "./js/garderobe.js", "./js/sync.js", "./js/views1.js", "./js/views2.js", "./js/dev.js", "./js/app.js"
];

self.addEventListener("install", e => {
  e.waitUntil((async () => {
    const c = await caches.open(VERSION);
    /* einzeln, damit eine fehlende Datei nicht die ganze Installation kippt */
    await Promise.all(ASSETS.map(u => c.add(new Request(u, { cache: "reload" })).catch(() => {})));
    await self.skipWaiting();
  })());
});

self.addEventListener("activate", e => {
  e.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter(k => k !== VERSION && k !== CFG).map(k => caches.delete(k)));
    if (self.registration.navigationPreload) await self.registration.navigationPreload.enable();
    await self.clients.claim();
  })());
});

self.addEventListener("fetch", e => {
  const req = e.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;   /* Google Fonts o.ä. nicht anfassen */
  if (url.pathname.indexOf("/api/") === 0) return;    /* Abgleich immer live */

  if (req.mode === "navigate") {
    e.respondWith((async () => {
      try {
        const pre = await e.preloadResponse;
        const net = pre || await fetch(req);
        if (net && net.ok) {
          const c = await caches.open(VERSION);
          c.put("./index.html", net.clone());
        }
        return net;
      } catch (err) {
        return (await caches.match("./index.html")) || (await caches.match("./")) || Response.error();
      }
    })());
    return;
  }

  /* Netz zuerst, damit Verbesserungen sofort ankommen; ohne Netz (oder wenn es
     zu lange dauert) kommt die gespeicherte Fassung – so laeuft die App offline. */
  e.respondWith((async () => {
    try {
      const net = await Promise.race([
        fetch(req),
        new Promise((_, rej) => setTimeout(() => rej(new Error("langsam")), 4000))
      ]);
      if (net && net.ok && net.type === "basic") {
        const c = await caches.open(VERSION);
        c.put(req, net.clone());
      }
      return net;
    } catch (err) {
      const hit = await caches.match(req, { ignoreSearch: true });
      return hit || Response.error();
    }
  })());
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
  else if (d.type === "skipWaiting") self.skipWaiting();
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
