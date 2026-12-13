/* Zsuzsi – zwei Lernstände zusammenführen, ohne dass etwas verloren geht.
   Läuft im Browser (window.ZMERGE) und auf dem Server (api/sync.js). */
(function(){
"use strict";
function isObj(x){ return x && typeof x === "object" && !Array.isArray(x); }
function num(x){ return typeof x === "number" && isFinite(x) ? x : 0; }
function str(x){ return typeof x === "string" ? x : ""; }
function addDays(key, n){ const p = key.split("-").map(Number); const d = new Date(Date.UTC(p[0], p[1]-1, p[2])); d.setUTCDate(d.getUTCDate() + n);
  return d.getUTCFullYear()+"-"+String(d.getUTCMonth()+1).padStart(2,"0")+"-"+String(d.getUTCDate()).padStart(2,"0"); }

/* leer = noch nie eingestuft und noch nichts gelernt (frisches Geraet) */
function leer(s){
  if(!isObj(s)) return true;
  const placed = s.profile && s.profile.placed;
  const gelernt = s.srs && Object.keys(s.srs).length;
  const antworten = s.stats && s.stats.answers;
  return !placed && !gelernt && !antworten;
}
/* Datensaetze je Schluessel: Zahlen -> Maximum, true gewinnt, sonst der neuere Stand */
function tief(a, b, bNeuer){
  if(a === undefined) return b;
  if(b === undefined) return a;
  if(typeof a === "number" && typeof b === "number") return Math.max(a, b);
  if(typeof a === "boolean" || typeof b === "boolean") return !!a || !!b;
  if(isObj(a) && isObj(b)){
    const o = {};
    new Set(Object.keys(a).concat(Object.keys(b))).forEach(k=>{ o[k] = tief(a[k], b[k], bNeuer); });
    return o;
  }
  if(typeof a === "string" && typeof b === "string"){
    if(/^\d{4}-\d\d-\d\d/.test(a) && /^\d{4}-\d\d-\d\d/.test(b)) return a > b ? a : b;   /* Datum: spaeter */
    return bNeuer ? (b || a) : (a || b);
  }
  return bNeuer ? (b == null ? a : b) : (a == null ? b : a);
}
function jeSchluessel(a, b, wahl){
  a = isObj(a) ? a : {}; b = isObj(b) ? b : {};
  const o = {};
  new Set(Object.keys(a).concat(Object.keys(b))).forEach(k=>{
    if(a[k] === undefined) o[k] = b[k];
    else if(b[k] === undefined) o[k] = a[k];
    else o[k] = wahl(a[k], b[k], k);
  });
  return o;
}
/* Vokabelkarte: die zuletzt geuebte gewinnt */
function karte(a, b){
  if(!isObj(a)) return b;
  if(!isObj(b)) return a;
  const la = str(a.last), lb = str(b.last);
  if(la !== lb) return la > lb ? a : b;
  if(num(a.seen) !== num(b.seen)) return num(a.seen) > num(b.seen) ? a : b;
  return num(a.reps) >= num(b.reps) ? a : b;
}
function vereinigen(a, b){
  const out = (Array.isArray(a) ? a : []).slice();
  (Array.isArray(b) ? b : []).forEach(x=>{ if(out.indexOf(x) < 0) out.push(x); });
  return out;
}
function serie(days){
  const tage = Object.keys(days).filter(k=>days[k] > 0).sort();
  let best = 0, cur = 0, prev = "";
  tage.forEach(k=>{ cur = (prev && addDays(prev, 1) === k) ? cur + 1 : 1; best = Math.max(best, cur); prev = k; });
  return { last: prev, current: cur, best };
}

function merge(a, b){
  if(!isObj(a)) return b;
  if(!isObj(b)) return a;
  if(leer(a) && !leer(b)) return b;
  if(leer(b) && !leer(a)) return a;
  const bNeuer = num(b._t) >= num(a._t);
  const neu = bNeuer ? b : a, alt = bNeuer ? a : b;
  const o = Object.assign({}, alt, neu);

  o.v = Math.max(num(a.v), num(b.v)) || 1;
  o._t = Math.max(num(a._t), num(b._t));
  o.created = [str(a.created), str(b.created)].filter(Boolean).sort()[0] || neu.created;

  /* Einstellungen, Profil, Zsuzsis Sachen: jeweils der zuletzt wirklich geaenderte Stand
     (eigener Zeitstempel je Abschnitt; aeltere Staende ohne ihn: der zuletzt benutzte) */
  const ts = (s, k)=>num(isObj(s._ts) ? s._ts[k] : 0) || num(s._t);
  const neuer = (k)=>ts(b, k) >= ts(a, k) ? [b, a] : [a, b];
  o._ts = jeSchluessel(a._ts, b._ts, (x, y)=>Math.max(num(x), num(y)));

  /* Profil: eingestuft bleibt eingestuft, Startdatum ist das frueheste */
  const [pNeu, pAlt] = neuer("profile").map(s=>isObj(s.profile) ? s.profile : {});
  o.profile = Object.assign({}, pAlt, pNeu);
  const pa = isObj(a.profile) ? a.profile : {}, pb = isObj(b.profile) ? b.profile : {};
  o.profile.placed = !!(pa.placed || pb.placed);
  if(!o.profile.placement) o.profile.placement = pa.placement || pb.placement || null;
  if(!pNeu.placed && pAlt.placed){
    /* der neuere Stand war noch nicht eingestuft: Einstufung vom anderen nehmen */
    ["level","placement","startDate","examDate","dailyMin","goals","name"].forEach(k=>{
      if(pAlt[k] !== undefined) o.profile[k] = pAlt[k];
    });
  }
  const starts = [str(pa.startDate), str(pb.startDate)].filter(Boolean).sort();
  if(starts.length) o.profile.startDate = starts[0];
  o.profile.placementSeen = vereinigen(pa.placementSeen, pb.placementSeen).slice(-54);
  const [sNeu, sAlt] = neuer("settings");
  o.settings = Object.assign({}, isObj(sAlt.settings) ? sAlt.settings : {}, isObj(sNeu.settings) ? sNeu.settings : {});

  /* Geloeschte eigene Woerter merken, damit sie nicht wieder auftauchen */
  o.geloescht = jeSchluessel(a.geloescht, b.geloescht, (x, y)=>Math.max(num(x), num(y)));
  const weg = o.geloescht;

  o.srs = jeSchluessel(a.srs, b.srs, karte);
  Object.keys(weg).forEach(id=>{ delete o.srs[id]; });

  o.skills = jeSchluessel(a.skills, b.skills, (x, y)=> !isObj(x) ? y : !isObj(y) ? x : num(x.xp) >= num(y.xp) ? x : y);
  o.grammar = jeSchluessel(a.grammar, b.grammar, (x, y)=>{
    if(!isObj(x)) return y;
    if(!isObj(y)) return x;
    if(num(x.attempts) !== num(y.attempts)) return num(x.attempts) > num(y.attempts) ? x : y;
    return num(x.mastery) >= num(y.mastery) ? x : y;
  });
  ["texts","listening","roleplays"].forEach(k=>{ o[k] = jeSchluessel(a[k], b[k], (x, y)=>tief(x, y, bNeuer)); });
  o.writing = tief(a.writing || {}, b.writing || {}, bNeuer);

  const eigene = {};
  (Array.isArray(alt.own) ? alt.own : []).concat(Array.isArray(neu.own) ? neu.own : []).forEach(w=>{ if(w && w.id) eigene[w.id] = w; });
  o.own = Object.keys(eigene).filter(id=>!weg[id]).map(id=>eigene[id]);

  const sa = a.streak || {}, sb = b.streak || {};
  const days = jeSchluessel(sa.days, sb.days, (x, y)=>Math.max(num(x), num(y)));
  const s = serie(days);
  o.streak = { current: s.current, best: Math.max(num(sa.best), num(sb.best), s.best), last: s.last, days };   /* Reihenfolge wie im Speicher */

  const za = isObj(a.zsuzsi) ? a.zsuzsi : {}, zb = isObj(b.zsuzsi) ? b.zsuzsi : {};
  /* am Tag selbst gefuettert schlaegt nachgeholt ("sorte@datum") */
  const fed = jeSchluessel(za.fed, zb.fed, (x, y)=>{
    const xn = str(x).indexOf("@") >= 0, yn = str(y).indexOf("@") >= 0;
    if(xn !== yn) return xn ? y : x;
    return bNeuer ? y : x;
  });
  /* Extras: hoechstens drei am Tag, auch wenn zwei Geraete getrennt gefuettert haben */
  const bonus = jeSchluessel(za.bonus, zb.bonus, (x, y)=>Object.assign({}, isObj(x) ? x : {}, isObj(y) ? y : {}));
  Object.keys(bonus).forEach(k=>{
    const ids = Object.keys(bonus[k] || {});
    if(ids.length > 3){
      const reihe = ["fleissig","komplett","super","jubilaeum"];
      ids.sort((p, q)=>(reihe.indexOf(p) + 99) % 99 - (reihe.indexOf(q) + 99) % 99);
      bonus[k] = {}; ids.slice(0, 3).forEach(id=>{ bonus[k][id] = true; });
    }
  });
  /* Vorratsdose: ein Tag, der auf dem anderen Geraet doch gefuettert wurde, gibt die Dose zurueck */
  const dose = jeSchluessel(za.dose, zb.dose, ()=>true);
  Object.keys(dose).forEach(k=>{ if(fed[k]) delete dose[k]; });
  const [tNeu, tAlt] = neuer("traegt").map(s=>isObj(s.zsuzsi) ? s.zsuzsi : {});
  const zahl = Object.keys(fed).length + Object.keys(bonus).reduce((n, k)=>n + Object.keys(bonus[k] || {}).length, 0);
  o.zsuzsi = Object.assign({}, bNeuer ? za : zb, bNeuer ? zb : za, {
               fed, bonus, dose, given: Math.max(zahl, num(za.given), num(zb.given)),
               gemeldet: [str(za.gemeldet), str(zb.gemeldet)].sort().pop(),
               traegt: str(tNeu.traegt) || str(tAlt.traegt),
               regeln: Math.max(num(za.regeln), num(zb.regeln)) });

  const ta = a.stats || {}, tb = b.stats || {};
  o.stats = {};
  new Set(Object.keys(ta).concat(Object.keys(tb))).forEach(k=>{ o.stats[k] = Math.max(num(ta[k]), num(tb[k])); });

  o.seenTips = vereinigen(a.seenTips, b.seenTips);

  /* Tagesplan: der juengere Tag; am selben Tag zaehlt jeder erledigte Block */
  const pla = a.plan, plb = b.plan;
  if(pla && plb){
    if(pla.date !== plb.date) o.plan = str(pla.date) > str(plb.date) ? pla : plb;
    else{
      const basis = bNeuer ? plb : pla, anders = bNeuer ? pla : plb;
      const bb = Array.isArray(basis.blocks) ? basis.blocks : [], ab = Array.isArray(anders.blocks) ? anders.blocks : [];
      const blocks = bb.map(bl=>{
        const gl = ab.find(x=>x && bl && x.k === bl.k && x.done);
        return gl && !bl.done ? Object.assign({}, bl, { done:true }) : bl;
      });
      /* erledigte Bloecke, die es im anderen Plan nicht gibt, bleiben erhalten */
      ab.forEach(x=>{ if(x && x.done && !blocks.some(y=>y && y.k === x.k)) blocks.push(x); });
      o.plan = Object.assign({}, basis, { blocks });
    }
  }else o.plan = pla || plb || null;
  return o;
}

const api = { merge, leer };
if(typeof window !== "undefined") window.ZMERGE = api;
if(typeof module !== "undefined" && module.exports) module.exports = api;
})();
