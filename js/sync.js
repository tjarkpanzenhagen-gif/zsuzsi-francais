/* Zsuzsi – derselbe Lernstand auf iPhone, iPad und Computer.
   Jedes Gerät mit demselben Code teilt einen Stand in der Cloud (Vercel Blob, kostenlos).
   Nichts wird überschrieben: Beide Stände werden auf dem Gerät zusammengeführt (js/merge.js) und
   verschlüsselt abgelegt. Den Schlüssel liefert der Code; der Server sieht ihn nie.
   Alte Codes (soleil-chat-pomme-123) waren zu leicht zu erraten: Das erste Gerät hinterlegt beim alten
   Code einen neuen, die anderen übernehmen ihn beim nächsten Start. */
(function(){
"use strict";
const NC = window.NC;
const S = NC.S;
const SKEY = "zsuzsi.sync";
const API = "/api/sync";
const PAUSE = 90 * 1000;          /* höchstens alle 90 s hochladen, solange gelernt wird */

const NEUER_CODE = /^[a-z]{5}(-[a-z]{5}){4}$/, ALTER_CODE = /^[a-z]+(-[a-z]+)+-\d{3}$/;
const VERALTET = "Dieser alte Code gilt nicht mehr. Den neuen findest du auf deinem anderen Gerät unter Einstellungen.";

let st = lesen();
let laeuft = false, wartet = false, dringendWartet = false, timer = null, timerZeit = 0, letzterLauf = 0, letzterInhalt = "";
let fehler = 0, ohneSpeicher = false, ersterLauf = false;
let cloud = {};                   /* Zugang zum Code und der Stand, der dort zuletzt lag: { code, id, key, etag, inhalt } */
const nachErstemListe = [];
let status = { text: st.code ? "verbunden" : "aus", ok: !!st.code, zeit: st.zeit || 0, fehlt: false };
const hoerer = new Set();

function lesen(){ try{ return JSON.parse(localStorage.getItem(SKEY) || "{}") || {}; }catch(e){ return {}; } }
function schreiben(){ try{ localStorage.setItem(SKEY, JSON.stringify(st)); }catch(e){} }
function melden(text, ok, extra){
  status = Object.assign({ text, ok, zeit: st.zeit || 0, fehlt:false }, extra || {});
  hoerer.forEach(f=>{ try{ f(status); }catch(e){} });
}
function normCode(c){
  const n = String(c || "").toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");
  const buchstaben = n.replace(/-/g, "");
  return /^[a-z]{25}$/.test(buchstaben) ? buchstaben.match(/.{5}/g).join("-") : n;   /* neuer Code, egal wie getrennt */
}
/* 80 Bit Zufall als fünf aussprechbare Silbengruppen (je 16 Bit), nur Buchstaben: leicht zu tippen und zu diktieren */
const MIT = "bdfghjklmnprstvz", SELBST = "aiou";
function neuerCode(){
  return Array.from(crypto.getRandomValues(new Uint16Array(5)), z =>
    MIT[z >> 12] + SELBST[z >> 10 & 3] + MIT[z >> 6 & 15] + SELBST[z >> 4 & 3] + MIT[z & 15]).join("-");
}
const bytes = (text)=>new TextEncoder().encode(text);
const hex = (puffer)=>Array.from(new Uint8Array(puffer)).map(b=>b.toString(16).padStart(2, "0")).join("");
async function alteKennung(code){ return hex(await crypto.subtle.digest("SHA-256", bytes("zsuzsi:" + code))); }
/* Kennung und Schlüssel entstehen getrennt aus dem Code: Aus der Kennung lässt sich der Schlüssel nicht ableiten */
async function zugang(code){
  if(cloud.code === code) return cloud;
  const roh = await crypto.subtle.importKey("raw", bytes(code), "HKDF", false, ["deriveBits", "deriveKey"]);
  const wofuer = (info)=>({ name:"HKDF", hash:"SHA-256", salt: bytes("zsuzsi"), info: bytes(info) });
  const id = hex(await crypto.subtle.deriveBits(wofuer("kennung"), roh, 256));
  const key = await crypto.subtle.deriveKey(wofuer("schluessel"), roh, { name:"AES-GCM", length:256 }, false, ["encrypt", "decrypt"]);
  return cloud = { code, id, key, etag:"", inhalt:"" };
}
async function verschluesseln(key, text){
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const geheim = new Uint8Array(await crypto.subtle.encrypt({ name:"AES-GCM", iv }, key, bytes(text)));
  let s = String.fromCharCode.apply(null, iv);
  for(let i = 0; i < geheim.length; i += 8192) s += String.fromCharCode.apply(null, geheim.subarray(i, i + 8192));
  return btoa(s);
}
async function entschluesseln(key, daten){
  const b = Uint8Array.from(atob(daten), z=>z.charCodeAt(0));
  return new TextDecoder().decode(await crypto.subtle.decrypt({ name:"AES-GCM", iv: b.subarray(0, 12) }, key, b.subarray(12)));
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
const kopie = (x)=>JSON.parse(JSON.stringify(x));
/* Stand aus der Cloud mit dem aktuellen Stand zusammenführen (es kann inzwischen weitergelernt worden sein) */
function uebernehmen(fern){
  if(!fern || typeof fern !== "object") return false;
  const vorher = kanon(S);
  const zusammen = window.ZMERGE.merge(kopie(S), fern);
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

/* Fehler, der sich nicht durch Warten löst: Der Text steht so in den Einstellungen */
function abbruch(text, extra){ return Object.assign(new Error(text), { sagen: text, extra }); }
async function senden(inhalt, keepalive){
  const r = await fetch(API, { method:"POST", headers:{ "Content-Type":"application/json" }, body: JSON.stringify(inhalt), keepalive: !!keepalive });
  if(r.status === 503){ ohneSpeicher = true; throw abbruch("Cloud-Speicher ist noch nicht eingerichtet", { fehlt:true }); }
  if(r.status === 410) throw abbruch(VERALTET);
  if(!r.ok && r.status !== 409) throw new Error("HTTP " + r.status);
  return r;
}
/* Alten Code gegen einen neuen tauschen. Bricht es mittendrin ab, liegt der neue Code schon beim alten
   und wird beim nächsten Versuch von dort übernommen. */
async function umziehen(meins){
  const r = await senden({ id: await alteKennung(meins.code), umzug: neuerCode() });
  if(!r.ok) throw new Error("HTTP " + r.status);
  const j = await r.json();
  uebernehmen(j.state);
  meins.alt = meins.code; meins.code = j.umzug; delete meins.id;
  schreiben();
}
/* Beim alten Code nachsehen: Ein Gerät mit einer älteren Fassung der App kann dort noch gesichert haben */
async function nachlesen(meins){
  const r = await fetch(API + "?id=" + await alteKennung(meins.alt), { cache:"no-store" });
  if(r.status === 410 || r.status === 404){ delete meins.alt; schreiben(); return; }
  if(!r.ok) throw new Error("HTTP " + r.status);
  uebernehmen((await r.json()).state);
}
/* Erst wenn alle Geräte den neuen Code haben: Stand und Verweis beim alten Code löschen */
async function altenCodeLoeschen(){
  const meins = st;
  try{
    if(meins.alt) await nachlesen(meins);
    await abgleichen("knopf");
    if(kanon(S) !== letzterInhalt) return false;      /* noch nicht alles unter dem neuen Code gesichert */
    if(meins.alt){ await senden({ id: await alteKennung(meins.alt), ende:true }); delete meins.alt; schreiben(); }
    return true;
  }catch(e){ return false; }
}

async function abgleichen(grund){
  if(!st.code || !window.fetch || !window.crypto || !crypto.subtle) return;
  if(ohneSpeicher) return;
  if(laeuft){ wartet = true; return; }
  laeuft = true; wartet = false; dringendWartet = false;
  if(timer){ clearTimeout(timer); timer = null; }
  const meins = st;
  try{
    melden("gleicht ab …", true);
    if(grund === "start" && meins.alt) await nachlesen(meins).catch(()=>{});
    if(ALTER_CODE.test(meins.code)) await umziehen(meins);
    const z = await zugang(meins.code);
    for(let versuch = 1; ; versuch++){
      /* Immer mit dem letzten Stand der Cloud zusammenführen: Nach „Fortschritt einspielen“ kann hier ein älterer liegen */
      const vorher = kanon(S);
      const inhalt = JSON.stringify(z.inhalt ? window.ZMERGE.merge(kopie(S), JSON.parse(z.inhalt)) : S);
      const daten = await verschluesseln(z.key, inhalt);
      const r = await senden({ id: z.id, daten, etag: z.etag }, grund === "weg" && daten.length < 60000);
      const j = await r.json();
      if(r.status === 409){                            /* ein anderes Gerät war schneller: dessen Stand dazunehmen */
        if(versuch === 5) throw new Error("gleichzeitig");
        z.inhalt = await entschluesseln(z.key, j.daten); z.etag = j.etag;
        continue;
      }
      z.inhalt = inhalt; z.etag = j.etag;
      /* Wurde während der Anfrage weitergelernt, gilt nur das Gesendete als gesichert – der Rest geht beim nächsten Mal mit */
      const zwischendurch = kanon(S) !== vorher;
      uebernehmen(JSON.parse(inhalt));
      letzterInhalt = zwischendurch ? vorher : kanon(S);
      break;
    }
    meins.zeit = Date.now(); schreiben();
    letzterLauf = Date.now(); fehler = 0;
    melden("gesichert", true);
  }catch(e){
    if(e.sagen) melden(e.sagen, false, e.extra);
    else{
      fehler++;
      melden(navigator.onLine === false ? "offline – wird nachgeholt" : "gerade nicht erreichbar – wird nachgeholt", false);
    }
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
  if(!window.crypto || !crypto.subtle) return "";
  if(einschaltend) return einschaltend;
  einschaltend = (async ()=>{
  st = { code: neuerCode(), zeit: 0 };
  schreiben();
  await abgleichen("start");
  return st.code;
  })();
  try{ return await einschaltend; }finally{ einschaltend = null; }
}
/* mit vorhandenem Code verbinden (weiteres Gerät) */
async function verbinden(code){
  const c = normCode(code), alt = ALTER_CODE.test(c);
  if(!alt && !NEUER_CODE.test(c)) return { ok:false, grund:"Der Code besteht aus fünf Gruppen mit je fünf Buchstaben, z. B. lusab-babad-gutih-tugad-mudof." };
  if(!window.crypto || !crypto.subtle) return { ok:false, grund:"Dieser Browser kann den Lernstand nicht entschlüsseln. Öffne die Seite über https." };
  const z = alt ? null : await zugang(c);
  let r;
  try{ r = await fetch(API + "?id=" + (alt ? await alteKennung(c) : z.id + "&v=2"), { cache:"no-store" }); }
  catch(e){ return { ok:false, grund:"Keine Verbindung zum Internet." }; }
  if(r.status === 503) return { ok:false, grund:"Der Cloud-Speicher ist noch nicht eingerichtet." };
  if(r.status === 404) return { ok:false, grund:"Zu diesem Code gibt es keinen Lernstand. Tippfehler?" };
  if(r.status === 410) return { ok:false, grund:VERALTET };
  if(r.status === 429) return { ok:false, grund:"Zu viele Versuche. Warte zehn Minuten und versuch es noch einmal." };
  if(!r.ok) return { ok:false, grund:"Der Abgleich klappt gerade nicht. Versuch es gleich noch einmal." };
  const j = await r.json();
  if(!alt){ z.inhalt = await entschluesseln(z.key, j.daten); z.etag = j.etag; }
  st = { code: c, zeit: 0 }; schreiben();
  uebernehmen(alt ? j.state : JSON.parse(z.inhalt));
  await abgleichen("verbinden");                       /* alter Code: zieht dabei gleich um */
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
  const feld = el("input", { type:"text", value: vorgabe || "", placeholder:"z. B. lusab-babad-gutih-tugad-mudof",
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
  altenCodeLoeschen,
  get code(){ return st.code || ""; },
  get alterCode(){ return st.alt || ""; },
  get status(){ return status; },
  link(){ return location.origin + location.pathname + "#verbinden=" + encodeURIComponent(st.code || ""); },
  hoeren(f){ hoerer.add(f); return ()=>hoerer.delete(f); },
  normCode, neuerCode
};
})();
