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
let laeuft = false, wartet = false, dringendWartet = false, timer = null, timerZeit = 0, letzterLauf = 0, letzterInhalt = "";
let fehler = 0, ohneSpeicher = false, ersterLauf = false;
const nachErstemListe = [];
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

/* Stand als Text mit sortierten Schlüsseln: gleiche Inhalte ergeben immer denselben Text */
function kanon(x){
  return JSON.stringify(x, function(k, v){
    if(v && typeof v === "object" && !Array.isArray(v)){
      const o = {}; Object.keys(v).sort().forEach(n=>{ o[n] = v[n]; }); return o;
    }
    return v;
  });
}
/* Ergebnis vom Server mit dem aktuellen Stand zusammenführen (es kann inzwischen weitergelernt worden sein) */
function uebernehmen(fern){
  if(!fern || typeof fern !== "object") return false;
  const vorher = kanon(S);
  const zusammen = window.ZMERGE.merge(JSON.parse(JSON.stringify(S)), fern);
  if(kanon(zusammen) === vorher) return false;
  NC.fill(S, zusammen);
  NC.saveStill();
  try{ window.dispatchEvent(new CustomEvent("zsuzsi-abgeglichen")); }catch(e){}
  return true;
}
/* einmal nach dem ersten Abgleich (oder sofort, wenn es keinen gibt) */
function nachErstem(f){
  if(ersterLauf || !st.code){ try{ f(); }catch(e){} return; }
  nachErstemListe.push(f);
  setTimeout(erstenAbschliessen, 6000);   /* ohne Netz nicht ewig warten */
}
function erstenAbschliessen(){
  ersterLauf = true;
  nachErstemListe.splice(0).forEach(f=>{ try{ f(); }catch(e){} });
}

async function abgleichen(grund){
  if(!st.code || !window.fetch || !window.crypto || !crypto.subtle) return;
  if(ohneSpeicher) return;
  if(laeuft){ wartet = true; return; }
  laeuft = true; wartet = false; dringendWartet = false;
  if(timer){ clearTimeout(timer); timer = null; }
  try{
    const text = JSON.stringify(S);
    const inhalt = kanon(S);
    melden("gleicht ab …", true);
    const id = st.id || (st.id = await kennung(st.code));
    const r = await fetch(API, { method:"POST", headers:{ "Content-Type":"application/json" },
      body: '{"id":"' + id + '","state":' + text + '}', keepalive: text.length < 60000 && grund === "weg" });
    if(r.status === 503){ ohneSpeicher = true; melden("Cloud-Speicher ist noch nicht eingerichtet", false, { fehlt:true }); return; }
    if(!r.ok) throw new Error("HTTP " + r.status);
    const j = await r.json();
    /* Wurde während der Anfrage weitergelernt, gilt nur das Gesendete als gesichert – der Rest geht beim nächsten Mal mit */
    const zwischendurch = kanon(S) !== inhalt;
    uebernehmen(j.state);
    letzterInhalt = zwischendurch ? inhalt : kanon(S);
    st.zeit = Date.now(); schreiben();
    letzterLauf = Date.now(); fehler = 0;
    melden("gesichert", true);
  }catch(e){
    fehler++;
    melden(navigator.onLine === false ? "offline – wird nachgeholt" : "gerade nicht erreichbar – wird nachgeholt", false);
  }finally{
    laeuft = false;
    if(!ersterLauf) erstenAbschliessen();
    if(fehler) planen(Math.min(10 * 60 * 1000, 8000 * Math.pow(2, fehler - 1)));   /* immer längere Pausen, solange es nicht klappt */
    else if(dringendWartet) planen(2500);
    else if(wartet) planen(Math.max(5000, PAUSE - (Date.now() - letzterLauf)));
  }
}
/* frueher: einen spaeter geplanten Abgleich vorziehen */
function planen(ms, frueher){
  if(timer && !(frueher && Date.now() + ms < timerZeit)) return;
  if(timer) clearTimeout(timer);
  timerZeit = Date.now() + ms;
  timer = setTimeout(()=>{ timer = null; abgleichen("geplant"); }, ms);
}
/* nach jedem Speichern: gebündelt hochladen; dringend (Leckerli, Block erledigt): gleich */
function geaendert(dringend){
  if(!st.code && !st.aus && S.profile.placed){ einschalten(); return; }
  if(!st.code || ohneSpeicher) return;
  if(laeuft){ wartet = true; if(dringend) dringendWartet = true; return; }
  if(timer && !dringend) return;               /* Abgleich steht schon an: den teuren Vergleich sparen */
  if(kanon(S) === letzterInhalt) return;
  if(fehler){ planen(Math.min(10 * 60 * 1000, 8000 * Math.pow(2, fehler - 1))); return; }
  if(dringend){ planen(2500, true); return; }
  planen(Math.max(8000, PAUSE - (Date.now() - letzterLauf)));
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
    if(document.visibilityState === "hidden"){ if(timer){ clearTimeout(timer); timer = null; } if(kanon(S) !== letzterInhalt) abgleichen("weg"); }
    else if(Date.now() - letzterLauf > 20000) abgleichen("zurueck");
  });
  window.addEventListener("online", ()=>{ if(st.code){ fehler = 0; abgleichen("online"); } });
  window.addEventListener("pagehide", ()=>{ if(st.code && kanon(S) !== letzterInhalt) abgleichen("weg"); });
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
  start, geaendert, einschalten, verbinden, trennen, nachErstem,
  jetzt: ()=>{ ohneSpeicher = false; fehler = 0; return abgleichen("knopf"); },
  get code(){ return st.code || ""; },
  get status(){ return status; },
  link(){ return location.origin + location.pathname + "#verbinden=" + encodeURIComponent(st.code || ""); },
  hoeren(f){ hoerer.add(f); return ()=>hoerer.delete(f); },
  normCode
};
})();
