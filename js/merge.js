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

  /* Profil: Einstellungen vom neueren Stand, eingestuft bleibt eingestuft */
  o.profile = Object.assign({}, alt.profile || {}, neu.profile || {});
  const pa = a.profile || {}, pb = b.profile || {};
  o.profile.placed = !!(pa.placed || pb.placed);
  if(!o.profile.placement) o.profile.placement = pa.placement || pb.placement || null;
  if(!(neu.profile || {}).placed && (alt.profile || {}).placed){
    /* der neuere Stand war noch nicht eingestuft: Einstufung vom anderen nehmen */
    ["level","placement","startDate","examDate","dailyMin","goals","name"].forEach(k=>{
      if((alt.profile || {})[k] !== undefined) o.profile[k] = alt.profile[k];
    });
  }
  o.profile.placementSeen = vereinigen(pa.placementSeen, pb.placementSeen).slice(-54);
  o.settings = Object.assign({}, alt.settings || {}, neu.settings || {});

  /* Geloeschte eigene Woerter merken, damit sie nicht wieder auftauchen */
  o.geloescht = jeSchluessel(a.geloescht, b.geloescht, (x, y)=>Math.max(num(x), num(y)));
  const weg = o.geloescht;

  o.srs = jeSchluessel(a.srs, b.srs, karte);
  Object.keys(weg).forEach(id=>{ delete o.srs[id]; });

  o.skills = jeSchluessel(a.skills, b.skills, (x, y)=> num(x.xp) >= num(y.xp) ? x : y);
  o.grammar = jeSchluessel(a.grammar, b.grammar, (x, y)=>{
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
  o.streak = { days, last: s.last, current: s.current, best: Math.max(num(sa.best), num(sb.best), s.best) };

  const za = a.zsuzsi || {}, zb = b.zsuzsi || {};
  const fed = jeSchluessel(za.fed, zb.fed, (x, y)=>bNeuer ? y : x);
  const bonus = jeSchluessel(za.bonus, zb.bonus, (x, y)=>Object.assign({}, isObj(x) ? x : {}, isObj(y) ? y : {}));
  const dose = jeSchluessel(za.dose, zb.dose, ()=>true);
  const zahl = Object.keys(fed).length + Object.keys(bonus).reduce((n, k)=>n + Object.keys(bonus[k] || {}).length, 0);
  o.zsuzsi = { fed, bonus, dose, given: Math.max(zahl, num(za.given), num(zb.given)),
               gemeldet: [str(za.gemeldet), str(zb.gemeldet)].sort().pop(),
               traegt: str(((bNeuer ? zb : za).traegt)) || str(za.traegt) || str(zb.traegt) };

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
      o.plan = Object.assign({}, basis, { blocks: (basis.blocks || []).map(bl=>{
        const gl = (anders.blocks || []).find(x=>x.k === bl.k && x.done);
        return gl && !bl.done ? Object.assign({}, bl, { done:true }) : bl;
      }) });
    }
  }else o.plan = pla || plb || null;
  return o;
}

const api = { merge, leer };
if(typeof window !== "undefined") window.ZMERGE = api;
if(typeof module !== "undefined" && module.exports) module.exports = api;
})();
