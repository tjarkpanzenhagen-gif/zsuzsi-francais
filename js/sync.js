/* Zsuzsi – derselbe Lernstand auf iPhone, iPad und Computer.
   Jedes Gerät mit demselben Code teilt einen Stand in der Cloud (Vercel Blob, kostenlos).
   Nichts wird überschrieben: Beide Stände werden zusammengeführt (js/merge.js). */
(function(){
"use strict";
const NC = window.NC;
const S = NC.S;
const SKEY = "zsuzsi.sync";
const API = "/api/sync";
const PAUSE = 90 * 1000;          /* höchstens alle 90 s hochladen, solange gelernt wird */

const WOERTER = ["soleil","lune","chat","chien","pomme","fleur","plage","nuage","etoile","jardin","maison","livre",
  "bateau","citron","fraise","olive","biscuit","crepe","velo","piano","violon","tulipe","renard","lapin",
  "hibou","abeille","papillon","cerise","orange","prune","vanille","caramel","sucre","miel","fromage","baguette",
  "croissant","chateau","riviere","foret","montagne","village","musique","danse","etoile","lavande","rose","jasmin",
  "nuit","matin","midi","hiver","printemps","soupe","automne","neige","pluie","vent","mer","ile","pont","tour"];

let st = lesen();
let laeuft = false, wartet = false, timer = null, letzterLauf = 0, letzterInhalt = "";
let status = { text: st.code ? "verbunden" : "aus", ok: !!st.code, zeit: st.zeit || 0, fehlt: false };
const hoerer = new Set();

function lesen(){ try{ return JSON.parse(localStorage.getItem(SKEY) || "{}") || {}; }catch(e){ return {}; } }
function schreiben(){ try{ localStorage.setItem(SKEY, JSON.stringify(st)); }catch(e){} }
function melden(text, ok, extra){
  status = Object.assign({ text, ok, zeit: st.zeit || 0, fehlt:false }, extra || {});
  hoerer.forEach(f=>{ try{ f(status); }catch(e){} });
}
function normCode(c){ return String(c || "").toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, ""); }
function neuerCode(){
  const r = new Uint32Array(4);
  (window.crypto || {}).getRandomValues ? crypto.getRandomValues(r) : r.forEach((_, i)=>r[i] = Math.random() * 4e9);
  const w = (i)=>WOERTER[r[i] % WOERTER.length];
  return w(0) + "-" + w(1) + "-" + w(2) + "-" + String(100 + r[3] % 900);
}
async function kennung(code){
  const daten = new TextEncoder().encode("zsuzsi:" + normCode(code));
  const h = await crypto.subtle.digest("SHA-256", daten);
  return Array.from(new Uint8Array(h)).map(b=>b.toString(16).padStart(2, "0")).join("");
}

/* Ergebnis vom Server mit dem aktuellen Stand zusammenführen (es kann inzwischen weitergelernt worden sein) */
function uebernehmen(fern){
  if(!fern || typeof fern !== "object") return false;
  const vorher = JSON.stringify(S);
  const zusammen = window.ZMERGE.merge(JSON.parse(vorher), fern);
  const nachher = JSON.stringify(zusammen);
  if(nachher === vorher) return false;
  NC.fill(S, JSON.parse(nachher));
  NC.saveStill();
  letzterInhalt = nachher;
  try{ window.dispatchEvent(new CustomEvent("zsuzsi-abgeglichen")); }catch(e){}
  return true;
}

async function abgleichen(grund){
  if(!st.code || !window.fetch || !window.crypto || !crypto.subtle) return;
  if(laeuft){ wartet = true; return; }
  laeuft = true; wartet = false;
  try{
    const inhalt = JSON.stringify(S);
    melden("gleicht ab …", true);
    const id = st.id || (st.id = await kennung(st.code));
    const r = await fetch(API, { method:"POST", headers:{ "Content-Type":"application/json" },
      body: JSON.stringify({ id, state: JSON.parse(inhalt) }), keepalive: inhalt.length < 60000 && grund === "weg" });
    if(r.status === 503){ melden("Cloud-Speicher ist noch nicht eingerichtet", false, { fehlt:true }); return; }
    if(!r.ok) throw new Error("HTTP " + r.status);
    const j = await r.json();
    letzterInhalt = inhalt;
    uebernehmen(j.state);
    st.zeit = Date.now(); schreiben();
    letzterLauf = Date.now();
    melden("gesichert", true);
  }catch(e){
    melden(navigator.onLine === false ? "offline – wird nachgeholt" : "gerade nicht erreichbar – wird nachgeholt", false);
  }finally{
    laeuft = false;
    if(wartet) planen(5000);
  }
}
function planen(ms){
  if(timer) return;
  timer = setTimeout(()=>{ timer = null; abgleichen("geplant"); }, ms);
}
/* nach jedem Speichern: gebündelt hochladen */
function geaendert(){
  if(!st.code && !st.aus && S.profile.placed){ einschalten(); return; }
  if(!st.code || laeuft) { if(laeuft) wartet = true; return; }
  if(JSON.stringify(S) === letzterInhalt) return;
  const seit = Date.now() - letzterLauf;
  planen(Math.max(8000, PAUSE - seit));
}

/* neuen Code anlegen (erstes Gerät) */
let einschaltend = null;
async function einschalten(){
  if(st.code) return st.code;
  if(einschaltend) return einschaltend;
  einschaltend = (async ()=>{
  st = { code: neuerCode(), zeit: 0 };
  st.id = await kennung(st.code);
  schreiben();
  await abgleichen("start");
  return st.code;
  })();
  try{ return await einschaltend; }finally{ einschaltend = null; }
}
/* mit vorhandenem Code verbinden (weiteres Gerät) */
async function verbinden(code){
  const c = normCode(code);
  if(c.split("-").length < 3) return { ok:false, grund:"Der Code besteht aus drei Wörtern und einer Zahl, z. B. soleil-chat-pomme-123." };
  const id = await kennung(c);
  let r;
  try{ r = await fetch(API + "?id=" + id, { cache:"no-store" }); }
  catch(e){ return { ok:false, grund:"Keine Verbindung zum Internet." }; }
  if(r.status === 503) return { ok:false, grund:"Der Cloud-Speicher ist noch nicht eingerichtet." };
  if(r.status === 404) return { ok:false, grund:"Zu diesem Code gibt es keinen Lernstand. Tippfehler?" };
  if(!r.ok) return { ok:false, grund:"Der Abgleich klappt gerade nicht. Versuch es gleich noch einmal." };
  const j = await r.json();
  st = { code: c, id, zeit: 0 }; schreiben();
  uebernehmen(j.state);
  await abgleichen("verbinden");
  return { ok:true };
}
function trennen(){ st = { aus:true }; schreiben(); melden("aus", false); }

function start(){
  /* Browser bitten, den Speicher nicht von selbst zu leeren (Safari löscht sonst nach Wochen ohne Besuch) */
  try{ navigator.storage && navigator.storage.persist && navigator.storage.persist(); }catch(e){}
  /* eingestuft und noch kein Code: automatisch sichern, damit nie etwas verloren geht */
  if(!st.code && !st.aus && S.profile.placed) einschalten();
  else if(st.code) setTimeout(()=>abgleichen("start"), 800);
  document.addEventListener("visibilitychange", ()=>{
    if(!st.code) return;
    if(document.visibilityState === "hidden"){ if(timer){ clearTimeout(timer); timer = null; } if(JSON.stringify(S) !== letzterInhalt) abgleichen("weg"); }
    else if(Date.now() - letzterLauf > 20000) abgleichen("zurueck");
  });
  window.addEventListener("online", ()=>{ if(st.code) abgleichen("online"); });
  window.addEventListener("pagehide", ()=>{ if(st.code && JSON.stringify(S) !== letzterInhalt) abgleichen("weg"); });
}

/* Dialog: dieses Gerät mit einem vorhandenen Code verbinden */
function verbindenSheet(vorgabe, fertig){
  const UI = window.UI, el = NC.el;
  const feld = el("input", { type:"text", value: vorgabe || "", placeholder:"z. B. soleil-chat-pomme-123",
    autocapitalize:"off", autocomplete:"off", spellcheck:"false", "aria-label":"Code" });
  const info = el("p", { class:"small muted" });
  const knopf = UI.btn("Verbinden", { cls:"btn primary block", icon:"check", onclick: async ()=>{
    knopf.disabled = true; info.textContent = "Ich hole deinen Lernstand …";
    const r = await verbinden(feld.value);
    knopf.disabled = false;
    if(!r.ok){ info.textContent = r.grund; return; }
    UI.closeSheet();
    fertig && fertig();
  }});
  UI.sheet("Mit deinem Lernstand verbinden", [
    el("p", { class:"small", text:"Gib den Code ein, der auf deinem anderen Gerät unter Einstellungen → „Auf all deinen Geräten“ steht. Danach ist hier alles genauso wie dort – und bleibt es." }),
    el("div", { style:"margin-top:12px" }, [ feld ]),
    el("div", { style:"margin-top:12px" }, [ knopf ]),
    el("div", { style:"margin-top:8px" }, [ info ])
  ]);
}

window.SYNC = {
  verbindenSheet,
  start, geaendert, einschalten, verbinden, trennen, jetzt: ()=>abgleichen("knopf"),
  get code(){ return st.code || ""; },
  get status(){ return status; },
  link(){ return location.origin + location.pathname + "#verbinden=" + encodeURIComponent(st.code || ""); },
  hoeren(f){ hoerer.add(f); return ()=>hoerer.delete(f); },
  normCode
};
})();
