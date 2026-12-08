/* Zsuzsi – vorab aufgenommene Sprachausgabe
   Jeder französische Satz der App wurde mit einer neuronalen Stimme (Kokoro) als MP3
   aufgenommen. Hier steht, wie aus einem Text der Dateiname wird, und der Abspieler.
   Derselbe Code erzeugt beim Bauen die Dateinamen – deshalb passen sie garantiert. */
(function(){
"use strict";
const ORDNER = "audio/v1/";

/* Fuer die Aufnahme: Anfuehrungszeichen raus, Apostrophe vereinheitlichen, Leerraum glaetten */
function sprechText(s){
  return String(s == null ? "" : s)
    .replace(/[‘’ʼ´`]/g, "'")
    .replace(/[«»“”"]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}
/* Fuer den Schluessel zusaetzlich klein schreiben: gleiche Aussprache, gleiche Datei */
function norm(s){ return sprechText(s).toLowerCase(); }

/* In Saetze teilen: nach . ! ? … wenn danach Leerraum oder Ende folgt */
function saetze(s){
  const t = sprechText(s);
  const out = [];
  let cur = "";
  for(let i = 0; i < t.length; i++){
    cur += t[i];
    if(".!?…".indexOf(t[i]) >= 0 && (i + 1 >= t.length || t[i+1] === " ")){
      if(cur.trim()) out.push(cur.trim());
      cur = "";
    }
  }
  if(cur.trim()) out.push(cur.trim());
  return out;
}

/* cyrb53: kurzer, stabiler 53-Bit-Hash */
function hash(str){
  let h1 = 0xdeadbeef, h2 = 0x41c6ce57;
  for(let i = 0; i < str.length; i++){
    const ch = str.charCodeAt(i);
    h1 = Math.imul(h1 ^ ch, 2654435761);
    h2 = Math.imul(h2 ^ ch, 1597334677);
  }
  h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909);
  h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909);
  return (4294967296 * (2097151 & h2) + (h1 >>> 0)).toString(36);
}
/* Maennliche Rollen haben eigene Aufnahmen: "m|" vor dem Text */
function schluessel(satz, stimme){ return hash((stimme === "m" ? "m|" : "") + norm(satz)); }

let INDEX = null;
function index(){
  if(INDEX) return INDEX;
  const roh = (typeof window !== "undefined" && window.AUDIO_INDEX) || "";
  INDEX = new Set(roh ? roh.split(" ") : []);
  return INDEX;
}
/* Liste der Dateien fuer einen Text, oder null, wenn auch nur ein Satz fehlt.
   Fuer eine maennliche Rolle zuerst die Maennerstimme, sonst die Standardstimme. */
function dateien(text, stimme){
  const s = saetze(text);
  if(!s.length) return null;
  const idx = index();
  const out = [];
  for(const x of s){
    let k = stimme === "m" ? schluessel(x, "m") : null;
    if(!k || !idx.has(k)) k = schluessel(x);
    if(!idx.has(k)) return null;
    out.push(ORDNER + k + ".mp3");
  }
  return out;
}

/* Wer spricht mit Maennerstimme? (gleiche Regeln beim Aufnehmen und beim Abspielen) */
const MANN_SPRECHER = /^(le |un |l'employé|monsieur|thomas|paul|hugo|antoine)/i;
function sprecherMann(sp){ return MANN_SPRECHER.test(String(sp || "")); }
function rolleFrau(rolle){ return /^\S*(in|dame)\b/i.test(String(rolle || "")); }

/* ---------- Abspieler ----------
   Dateien werden per fetch geholt und als Blob abgespielt: so kann der
   Service Worker sie zwischenspeichern (offline) und Safari braucht keine Range-Anfragen. */
let el = null, token = 0, laeuft = false;
const blobs = new Map();
function audioEl(){
  if(!el){
    el = new Audio();
    el.preload = "auto";
    try{ el.preservesPitch = true; el.mozPreservesPitch = true; el.webkitPreservesPitch = true; }catch(e){}
  }
  return el;
}
function holen(url){
  if(blobs.has(url)) return blobs.get(url);
  const p = fetch(url).then(r=>{ if(!r.ok) throw new Error("HTTP " + r.status); return r.blob(); })
                      .then(b=>URL.createObjectURL(b));
  p.catch(()=>blobs.delete(url));
  blobs.set(url, p);
  if(blobs.size > 40){ /* aelteste wieder freigeben */
    const [k, v] = blobs.entries().next().value; blobs.delete(k);
    v.then(u=>URL.revokeObjectURL(u)).catch(()=>{});
  }
  return p;
}
/* iOS gibt Ton erst nach einer Beruehrung frei: einmal kurz Stille abspielen */
let entsperrt = false;
function entsperren(){
  if(entsperrt || typeof Audio === "undefined") return;
  entsperrt = true;
  try{
    const n = 240, buf = new ArrayBuffer(44 + n * 2), d = new DataView(buf);
    const w = (o, t)=>{ for(let i = 0; i < t.length; i++) d.setUint8(o + i, t.charCodeAt(i)); };
    w(0, "RIFF"); d.setUint32(4, 36 + n * 2, true); w(8, "WAVEfmt "); d.setUint32(16, 16, true);
    d.setUint16(20, 1, true); d.setUint16(22, 1, true); d.setUint32(24, 24000, true); d.setUint32(28, 48000, true);
    d.setUint16(32, 2, true); d.setUint16(34, 16, true); w(36, "data"); d.setUint32(40, n * 2, true);
    const a = audioEl();
    if(laeuft) return;
    a.src = URL.createObjectURL(new Blob([buf], { type:"audio/wav" }));
    const p = a.play(); if(p && p.catch) p.catch(()=>{ entsperrt = false; });
  }catch(e){ entsperrt = false; }
}
/* Spielt die Dateien nacheinander. Loest mit true auf, wenn alles lief (oder abgebrochen wurde),
   mit false, wenn schon die erste Datei nicht ging (dann uebernimmt die Geraetestimme). */
function spiele(liste, rate, onStart){
  const mein = ++token;
  const a = audioEl();
  return new Promise(res=>{
    let i = 0, gestartet = false, fertig = false;
    const ende = (ok)=>{ if(fertig) return; fertig = true; if(mein === token) laeuft = false; res(ok); };
    const fehler = ()=>{ if(mein === token) ende(gestartet); else ende(true); };
    const weiter = ()=>{
      if(mein !== token){ ende(true); return; }
      if(i >= liste.length){ ende(true); return; }
      const url = liste[i++];
      if(i < liste.length) holen(liste[i]).catch(()=>{});
      holen(url).then(src=>{
        if(mein !== token){ ende(true); return; }
        a.onended = ()=>{ if(mein === token) setTimeout(weiter, 160); else ende(true); };
        a.onerror = fehler;
        a.src = src;
        a.defaultPlaybackRate = rate; a.playbackRate = rate;
        laeuft = true;
        const p = a.play();
        const ok = ()=>{ a.playbackRate = rate; if(!gestartet){ gestartet = true; onStart && onStart(); } };
        if(p && p.then) p.then(ok).catch(fehler); else ok();
      }).catch(fehler);
    };
    weiter();
  });
}
function stopp(){
  token++; laeuft = false;
  if(el){ try{ el.pause(); el.onended = null; el.onerror = null; }catch(e){} }
}

const api = { ORDNER, sprechText, norm, saetze, hash, schluessel, dateien, spiele, stopp, entsperren,
              sprecherMann, rolleFrau,
              get anzahl(){ return index().size; } };
if(typeof window !== "undefined") window.ZA = api;
if(typeof module !== "undefined") module.exports = api;
})();
