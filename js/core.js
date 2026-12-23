/* Zsuzsi – Kern: Speicher, Wiederholungssystem, Antwortprüfung, Sprachausgabe, KI */
(function(){
"use strict";

/* ---------- kleine Helfer ---------- */
const $  = (s, r) => (r||document).querySelector(s);
const $$ = (s, r) => Array.from((r||document).querySelectorAll(s));
function el(tag, props, kids){
  const n = document.createElement(tag);
  if(props) for(const k in props){
    const v = props[k];
    if(v === null || v === undefined || v === false) continue;
    if(k === "class") n.className = v;
    else if(k === "text") n.textContent = v;
    else if(k === "html") n.innerHTML = v;
    else if(k.slice(0,2) === "on") n.addEventListener(k.slice(2), v);
    else if(k === "dataset") for(const d in v) n.dataset[d] = v[d];
    else n.setAttribute(k, v === true ? "" : v);
  }
  if(kids) (Array.isArray(kids)?kids:[kids]).forEach(c=>{
    if(c === null || c === undefined || c === false) return;
    n.appendChild(typeof c === "string" ? document.createTextNode(c) : c);
  });
  return n;
}
function esc(s){ return String(s===null||s===undefined?"":s).replace(/[&<>"']/g, c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c])); }
function clamp(v,a,b){ return Math.max(a, Math.min(b, v)); }
function shuffle(a){ const r=a.slice(); for(let i=r.length-1;i>0;i--){ const j=Math.floor(Math.random()*(i+1)); [r[i],r[j]]=[r[j],r[i]]; } return r; }
function sample(a,n){ return shuffle(a).slice(0,n); }
function pick(a){ return a[Math.floor(Math.random()*a.length)]; }
function today(){ return dayKey(new Date()); }
function dayKey(d){ return d.getFullYear()+"-"+String(d.getMonth()+1).padStart(2,"0")+"-"+String(d.getDate()).padStart(2,"0"); }
function addDays(key, n){ const [y,m,d]=key.split("-").map(Number); const dt=new Date(y,m-1,d); dt.setDate(dt.getDate()+n); return dayKey(dt); }
function daysBetween(a,b){ const pa=a.split("-").map(Number), pb=b.split("-").map(Number);
  return Math.round((Date.UTC(pb[0],pb[1]-1,pb[2]) - Date.UTC(pa[0],pa[1]-1,pa[2]))/86400000); }
function deDate(key){ const [y,m,d]=key.split("-"); return d+"."+m+"."+y; }
function plural(n, one, many){ return n===1?one:many; }
/* Die App ist fuer Klara gemacht: ohne eingetragenen Namen heisst sie Klara */
function vorname(){ return (S && S.profile && String(S.profile.name||"").trim()) || "Klara"; }
function anrede(str){ return String(str).replace(/\{name\}/g, esc(vorname())); }

/* ---------- Speicher ---------- */
const KEY = "zsuzsi.v1";
const ENTWUERFE = "zsuzsi.entwuerfe";   /* angefangene Schreibaufgaben, nur auf diesem Geraet */
const DEFAULTS = () => ({
  v: 1,
  created: today(),
  profile: { name:"", level:"A2", target:"B1", goals:[], dailyMin:30, reminder:"20:00",
             startDate: today(), examDate:"", placed:false, placement:null, placementSeen:[] },
  settings: { theme:"auto", strictAccents:true, autoSpeak:true, notify:false, showSuggestions:true, speechRate:0.92 },
  srs: {},
  skills: {},            /* skill -> {hits:[{d,ok}], xp} */
  grammar: {},           /* lessonId -> {attempts, correct, mastery, last, done} */
  texts: {}, listening: {}, roleplays: {}, writing: {},
  own: [],               /* eigene Vokabeln */
  streak: { current:0, best:0, last:"", days:{} },
  zsuzsi: { fed:{}, bonus:{}, dose:{}, given:0, gemeldet:"", traegt:"" },   /* Leckerli: Tag -> Sorte, Extras je Tag, Vorratsdose */
  plan: null,            /* {date, blocks:[...]} */
  seenTips: [],
  geloescht: {},         /* id -> Zeitpunkt: geloeschte eigene Woerter (fuer den Abgleich) */
  _t: 0,                 /* zuletzt geaendert (fuer den Abgleich zwischen Geraeten) */
  _ts: {},               /* wann Einstellungen, Profil, Zsuzsis Sachen wirklich geaendert wurden */
  stats: { answers:0, correct:0, minutes:0, sessions:0 }
});
const S = DEFAULTS();           /* feste Referenz: alle Module zeigen auf dasselbe Objekt */
let storageOK = true;
function fill(target, src){
  Object.keys(target).forEach(k => { delete target[k]; });
  Object.keys(src).forEach(k => { target[k] = src[k]; });
  return target;
}
function load(){
  try{
    const raw = localStorage.getItem(KEY);
    if(raw){
      const p = JSON.parse(raw);
      const merged = Object.assign(DEFAULTS(), p);
      merged.profile  = Object.assign(DEFAULTS().profile, p.profile||{});
      merged.settings = Object.assign(DEFAULTS().settings, p.settings||{});
      merged.streak   = Object.assign(DEFAULTS().streak, p.streak||{});
      merged.stats    = Object.assign(DEFAULTS().stats, p.stats||{});
      merged.writing  = Object.assign({ count:0, done:{} }, p.writing||{});
      merged.zsuzsi   = Object.assign(DEFAULTS().zsuzsi, p.zsuzsi||{});
      merged._ts      = Object.assign({}, p._ts||{});
      if(!p.zsuzsi) futterNachtragen(merged);
      fill(S, merged);
    }
  }catch(e){ storageOK = false; }
  abschnitteMerken();
}
/* Einstellungen, Profil und Zsuzsis Sachen bekommen einen eigenen Zeitstempel, der sich nur bei einer
   echten Aenderung bewegt. So kann ein Geraet, das nur benutzt wurde, keine Einstellung vom anderen zuruecksetzen. */
const ABSCHNITTE = { settings:()=>S.settings, profile:()=>S.profile, traegt:()=>(S.zsuzsi || {}).traegt || "" };
let abschnittStand = {};
function abschnitteMerken(){ Object.keys(ABSCHNITTE).forEach(k=>{ abschnittStand[k] = JSON.stringify(ABSCHNITTE[k]()); }); }
function stempeln(){
  const jetzt = Date.now();
  if(!S._ts || typeof S._ts !== "object") S._ts = {};
  Object.keys(ABSCHNITTE).forEach(k=>{
    const j = JSON.stringify(ABSCHNITTE[k]());
    if(j !== abschnittStand[k]){ S._ts[k] = jetzt; abschnittStand[k] = j; }
  });
}
let saveTimer = null;
function save(){
  if(saveTimer) clearTimeout(saveTimer);
  S._t = Date.now(); stempeln();
  saveTimer = setTimeout(()=>{ saveTimer = null; try{ localStorage.setItem(KEY, JSON.stringify(S)); }catch(e){ storageOK = false; } try{ remind.sync(); }catch(e){} nachSpeichern(); }, 180);
}
function saveNow(){ S._t = Date.now(); stempeln(); try{ localStorage.setItem(KEY, JSON.stringify(S)); }catch(e){ storageOK = false; } try{ remind.sync(); }catch(e){} nachSpeichern(); }
/* Beim Schliessen oder Wegwechseln (Handy: App-Umschalter) sofort speichern,
   damit die letzte Antwort nie verloren geht */
function sofortSpeichern(){
  if(!saveTimer) return;
  clearTimeout(saveTimer); saveTimer = null;
  try{ localStorage.setItem(KEY, JSON.stringify(S)); }catch(e){ storageOK = false; }
}
if(typeof window !== "undefined"){
  window.addEventListener("pagehide", sofortSpeichern);
  window.addEventListener("beforeunload", sofortSpeichern);
  document.addEventListener("visibilitychange", ()=>{ if(document.visibilityState === "hidden") sofortSpeichern(); });
}
/* Speichern ohne Zeitstempel (nach dem Abgleich) */
function saveStill(){ abschnitteMerken(); try{ localStorage.setItem(KEY, JSON.stringify(S)); }catch(e){ storageOK = false; } }
function nachSpeichern(){ try{ window.SYNC && window.SYNC.geaendert(); }catch(e){} }
function reset(){ try{ [KEY, "zsuzsi.sync", ENTWUERFE].forEach(k=>localStorage.removeItem(k)); }catch(e){} fill(S, DEFAULTS()); abschnitteMerken(); }

/* ---------- Textvergleich ---------- */
const MAP = {"œ":"oe","Œ":"OE","æ":"ae","Æ":"AE"};
function unify(s){
  return String(s===null||s===undefined?"":s)
    .replace(/[‘’ʼ´`]/g, "'")
    .replace(/[“”]/g, '"')
    .replace(/[œŒæÆ]/g, c=>MAP[c])
    .replace(/ | | /g, " ")
    .replace(/\s+/g, " ")
    .trim();
}
function stripPunct(s){ return unify(s).replace(/[.,;:!?«»"()\[\]]/g, "").replace(/\s+/g," ").trim(); }
function deacc(s){ return stripPunct(s).normalize("NFD").replace(/[̀-ͯ]/g, ""); }
function lev(a,b){
  const m=a.length, n=b.length;
  if(!m) return n; if(!n) return m;
  let prev = new Array(n+1), cur = new Array(n+1);
  for(let j=0;j<=n;j++) prev[j]=j;
  for(let i=1;i<=m;i++){
    cur[0]=i;
    for(let j=1;j<=n;j++){
      cur[j] = Math.min(prev[j]+1, cur[j-1]+1, prev[j-1] + (a[i-1]===b[j-1]?0:1));
    }
    const t=prev; prev=cur; cur=t;
  }
  return prev[n];
}
/* Buchstabengenauer Vergleich für die Rückmeldung */
function charDiff(user, right){
  const a=[...user], b=[...right];
  const m=a.length, n=b.length;
  const d = Array.from({length:m+1}, ()=> new Array(n+1).fill(0));
  for(let i=0;i<=m;i++) d[i][0]=i;
  for(let j=0;j<=n;j++) d[0][j]=j;
  for(let i=1;i<=m;i++) for(let j=1;j<=n;j++)
    d[i][j] = a[i-1]===b[j-1] ? d[i-1][j-1] : 1+Math.min(d[i-1][j], d[i][j-1], d[i-1][j-1]);
  let i=m, j=n, out=[];
  while(i>0 || j>0){
    if(i>0 && j>0 && a[i-1]===b[j-1]){ out.push(["=", b[j-1]]); i--; j--; }
    else if(i>0 && j>0 && d[i][j]===d[i-1][j-1]+1){ out.push(["x", b[j-1]]); i--; j--; }
    else if(j>0 && d[i][j]===d[i][j-1]+1){ out.push(["+", b[j-1]]); j--; }
    else { out.push(["-", a[i-1]]); i--; }
  }
  out.reverse();
  let html="";
  for(const [t,c] of out){
    if(t==="=") html += esc(c);
    else if(t==="-") continue;
    else html += '<mark class="d">'+esc(c)+"</mark>";
  }
  return html;
}
/* "la maison" -> ["la", "maison"]; ohne Artikel ist der erste Teil leer */
function artikelTrennen(s){ const m = s.match(/^(l'|(?:le|la|les|un|une|des) )(.+)$/); return m ? [m[1].trim(), m[2]] : ["", s]; }
/* verdict: ok | accent | case | article | near | no */
function check(userRaw, accepted, opts){
  opts = opts || {};
  const strict = opts.strict !== false;
  const user = unify(userRaw);
  const list = (Array.isArray(accepted)?accepted:[accepted]).map(unify).filter(Boolean);
  if(!list.length) return { verdict:"no", best:"", note:"" };
  if(!user) return { verdict:"no", best:list[0], note:"Keine Eingabe." };

  let best = list[0], bestScore = 1e9, bestKind = "no";
  for(const r of list){
    if(stripPunct(user) === stripPunct(r)) return { verdict:"ok", best:r, note:"" };
  }
  for(const r of list){
    const u=stripPunct(user), g=stripPunct(r);
    if(u.toLowerCase() === g.toLowerCase()){ if(bestKind!=="case"){ bestKind="case"; best=r; bestScore=0; } }
  }
  if(bestKind === "case") return { verdict: strict?"case":"ok", best, note:"Groß- und Kleinschreibung stimmt noch nicht." };
  for(const r of list){
    if(deacc(user).toLowerCase() === deacc(r).toLowerCase()){ bestKind="accent"; best=r; bestScore=0; }
  }
  if(bestKind === "accent") return { verdict: strict?"accent":"ok", best, note:"Die Buchstaben stimmen, die Akzente noch nicht." };
  for(const r of list){
    const [au, wu] = artikelTrennen(deacc(user).toLowerCase()), [ar, wr] = artikelTrennen(deacc(r).toLowerCase());
    if(ar && wu === wr && au !== ar) return { verdict:"article", best:r, note: au ? "Lern den Artikel immer mit dem Wort zusammen." : "Hier fehlt der Artikel." };
  }
  for(const r of list){
    const dist = lev(deacc(user).toLowerCase(), deacc(r).toLowerCase());
    if(dist < bestScore){ bestScore = dist; best = r; }
  }
  const len = Math.max(4, deacc(best).length);
  if(bestScore <= Math.max(1, Math.round(len*0.18))) return { verdict:"near", best, note:"Knapp daneben." };
  return { verdict:"no", best, note:"" };
}
function verdictOK(v){ return v==="ok"; }
function verdictPartial(v){ return v==="accent"||v==="case"||v==="near"; }

/* ---------- Wiederholungssystem (SM-2, vereinfacht) ---------- */
const srs = {
  get(id){ return S.srs[id] || null; },
  ensure(id){
    if(!S.srs[id]) S.srs[id] = { e:2.4, i:0, due:today(), reps:0, lapses:0, seen:0, last:"" };
    return S.srs[id];
  },
  /* g: 0 = wusste ich nicht, 3 = schwer, 4 = richtig, 5 = leicht */
  grade(id, g){
    const c = srs.ensure(id), t = today();
    const spaet = daysBetween(c.due, t);
    c.seen++; c.last = t;
    /* vor der Zeit gekonnt (Themen, Mischung) beweist nichts Neues: der Termin bleibt */
    if(g >= 3 && spaet < 0){ save(); return c; }
    if(g < 3){
      c.reps = 0; c.i = 0; c.lapses++;
      c.e = clamp(c.e - 0.22, 1.3, 2.9);
      c.due = t;
    }else{
      c.reps++;
      c.e = clamp(c.e + (0.1 - (5-g)*(0.08 + (5-g)*0.02)), 1.3, 2.9);
      if(c.reps === 1) c.i = g===5 ? 2 : 1;
      else if(c.reps === 2) c.i = g===5 ? 6 : 3;
      else c.i = Math.max(1, Math.round((c.i + spaet / 2) * c.e));   /* spaet und trotzdem gewusst zaehlt mehr */
      if(g === 3) c.i = Math.max(1, Math.round(c.i * 0.6));
      /* leicht streuen, damit zusammen gelernte Woerter nicht fuer immer am selben Tag dran sind */
      const streu = c.i < 3 ? 0 : Math.max(1, Math.round(c.i * 0.08));
      c.due = addDays(t, c.i + Math.round((Math.random() * 2 - 1) * streu));
    }
    save();
    return c;
  },
  isDue(id){ const c = S.srs[id]; return !c ? false : daysBetween(c.due, today()) >= 0; },
  isNew(id){ return !S.srs[id]; },
  dueIds(ids){ return ids.filter(id => srs.isDue(id)); },
  newIds(ids){ return ids.filter(id => srs.isNew(id)); },
  known(ids, minInterval){ return ids.filter(id => { const c=S.srs[id]; return c && c.i >= (minInterval||7); }); },
  hardest(ids, n){
    const scored = ids.map(id => S.srs[id] ? {id, c:S.srs[id]} : null).filter(Boolean)
      .filter(o => o.c.lapses > 0 || o.c.e < 2.2)
      .sort((a,b) => (b.c.lapses - a.c.lapses) || (a.c.e - b.c.e));
    return scored.slice(0, n||20).map(o => o.id);
  }
};

/* ---------- Kompetenzen ---------- */
const SKILLS = ["Wortschatz","Grammatik","Hören","Lesen","Schreiben","Sprechen"];
function logAnswer(skill, ok){
  if(!S.skills[skill]) S.skills[skill] = { hits:[], xp:0 };
  const s = S.skills[skill];
  s.hits.push(ok?1:0);
  if(s.hits.length > 120) s.hits = s.hits.slice(-120);
  s.xp += ok ? 3 : 1;
  S.stats.answers++; if(ok) S.stats.correct++;
  save();
}
function accuracy(skill){
  const s = S.skills[skill];
  if(!s || !s.hits.length) return null;
  const h = s.hits.slice(-50);
  return h.reduce((a,b)=>a+b,0) / h.length;
}
function coverage(skill){
  const D = window.DATA;
  switch(skill){
    case "Wortschatz": { const all = D.vocab.map(v=>v.id); return clamp(srs.known(all,7).length / 700, 0, 1); }
    case "Grammatik":  { const done = D.grammar.filter(g => (S.grammar[g.id]||{}).mastery >= .75).length; return clamp(done/22, 0, 1); }
    case "Hören":      { const done = Object.values(S.listening).filter(x=>x.done).length; return clamp(done/14, 0, 1); }
    case "Lesen":      { const done = Object.values(S.texts).filter(x=>x.done).length; return clamp(done/12, 0, 1); }
    case "Schreiben":  { return clamp((S.writing.count||0)/60, 0, 1); }
    case "Sprechen":   { const done = Object.values(S.roleplays).filter(x=>x.done).length; return clamp(done/10, 0, 1); }
  }
  return 0;
}
/* 0..100 – halb Treffsicherheit, halb Abdeckung */
function skillScore(skill){
  const a = accuracy(skill);
  const c = coverage(skill);
  if(a === null) return Math.round(c*100*0.5);
  return Math.round((a*0.45 + c*0.55) * 100);
}
function weakestSkills(n){
  return SKILLS.map(s => ({ s, v: skillScore(s) })).sort((a,b)=>a.v-b.v).slice(0, n||2).map(o=>o.s);
}
function overallLevel(){
  const sc = SKILLS.map(skillScore);
  const avg = sc.reduce((a,b)=>a+b,0)/sc.length;
  const pl = S.profile.placement;
  const base = pl ? pl.levelValue : 2.0;   /* A1=1, A2=2, B1=3, B2=4 */
  const v = clamp(base + avg/100 * 1.5, 1, 4.4);
  return v;
}
function levelLabel(v){
  if(v < 1.7) return "A1";
  if(v < 2.5) return "A2";
  if(v < 3.0) return "A2+";
  if(v < 3.6) return "B1";
  if(v < 4.1) return "B1+";
  return "B2";
}

/* ---------- Streak ---------- */
function touchDay(minutes){
  const t = today();
  const st = S.streak;
  st.days[t] = (st.days[t] || 0) + (minutes || 0);
  if(st.last !== t){
    if(st.last && daysBetween(st.last, t) === 1) st.current++;
    else st.current = 1;
    st.last = t;
    st.best = Math.max(st.best, st.current);
    S.stats.sessions++;
  }
  S.stats.minutes += (minutes || 0);
  save();
  if(S.zsuzsi) futter.pruefeMeldung();
}
/* ---------- Lernzeit ----------
   Zaehlt echte, aktive Zeit auf der Seite. Dadurch stimmen Serie, Lernminuten
   und die Abenderinnerung fuer jede Uebungsart, auch Sprechen und Schreiben,
   ohne dass jede einzelne Ansicht sich darum kuemmern muss. */
const activity = {
  started: false,
  lastInput: 0,
  timer: null,
  mark(){
    activity.lastInput = Date.now();
    if(!S.streak.days[today()]) touchDay(0.25);   /* Serie beginnt sofort sichtbar */
  },
  tick(){
    if(typeof document !== "undefined" && document.visibilityState !== "visible") return;
    if(Date.now() - activity.lastInput > 90000) return;   /* nur bei echter Aktivitaet */
    touchDay(0.25);
  },
  start(){
    if(activity.started || typeof document === "undefined") return;
    activity.started = true;
    ["pointerdown","keydown"].forEach(ev =>
      document.addEventListener(ev, activity.mark, { passive:true }));
    activity.timer = setInterval(activity.tick, 15000);
  },
  stop(){ if(activity.timer) clearInterval(activity.timer); activity.started = false; }
};

/* ---------- Zsuzsi fuettern (statt Flammen-Serie) ----------
   Wer das Tagesziel schafft, verdient ein Leckerli – geben muss Klara es selbst. */
const LECKERLI = [
  { id:"huhn",   name:"Hühnchen-Happen",     e:"🍗", fr:"un morceau de poulet" },
  { id:"kaese",  name:"Camembert-Würfel",    e:"🧀", fr:"un dé de camembert" },
  { id:"keks",   name:"Leberwurst-Keks",     e:"🍪", fr:"un biscuit au pâté" },
  { id:"knochen",name:"Kauknochen",          e:"🦴", fr:"un os à mâcher" },
  { id:"apfel",  name:"Apfelstückchen",      e:"🍎", fr:"un morceau de pomme" },
  { id:"lachs",  name:"Lachs-Leckerli",      e:"🐟", fr:"une friandise au saumon" },
  { id:"croiss", name:"Croissant-Eckchen",   e:"🥐", fr:"un bout de croissant" },
  { id:"moehre", name:"Möhrchen",            e:"🥕", fr:"une petite carotte" },
  { id:"baguette",name:"Baguette-Kruste",    e:"🥖", fr:"un quignon de baguette" },
  { id:"ei",     name:"Stückchen Rührei",    e:"🍳", fr:"un peu d'œufs brouillés" }
];
function leckerliFuer(tag){
  let h = 7; for(let i = 0; i < tag.length; i++) h = (h * 31 + tag.charCodeAt(i)) >>> 0;
  return LECKERLI[h % LECKERLI.length];
}
/* nachgeholte Tage stehen als "sorte@nachgeholt-am" im Napf */
function leckerliById(id){ const k = String(id || "").split("@")[0]; return LECKERLI.find(l=>l.id === k) || LECKERLI[0]; }
function nachgeholtAm(wert){ const t = String(wert || "").split("@"); return t.length > 1 ? t[1] : ""; }
/* Fruehere Lerntage zaehlen als gefuettert, damit die bisherige Reihe nicht verloren geht */
function futterNachtragen(st){
  const ziel = (st.profile && st.profile.dailyMin) || 30;
  const tage = (st.streak && st.streak.days) || {};
  Object.keys(tage).forEach(k=>{
    if(k !== today() && tage[k] >= Math.min(ziel, 15)) st.zsuzsi.fed[k] = leckerliFuer(k).id;
  });
}
/* Extra-Leckerli: wer mehr macht, darf Zsuzsi mehr geben (hoechstens drei am Tag) */
const EXTRAS = [
  { id:"fleissig",  e:"🍖", name:"Extra-Portion",  grund:"doppeltes Tagesziel",
    ok:()=>minutesToday() >= 2 * futter.ziel() },
  { id:"komplett",  e:"🥩", name:"Festtagshappen", grund:"ganze Einheit erledigt und Minutenziel geschafft",
    ok:()=>planProgress() >= 1 && minutesToday() >= futter.ziel() },
  { id:"super",     e:"🍰", name:"Hundekuchen",    grund:"dreifaches Tagesziel",
    ok:()=>minutesToday() >= 3 * futter.ziel() },
  { id:"jubilaeum", e:"🦴", name:"Riesenknochen",  grund:"eine ganze Woche am Stück gefüttert",
    ok:()=>futter.heuteGefuettert() && futter.reihe() > 0 && futter.reihe() % 7 === 0 }
];
/* Zsuzsis Sachen: die meisten mit der Gesamtzahl der Leckerli (ab), manche mit echten Lernerfolgen (bed).
   Je Platz trägt sie eine Sache; die Plätze lassen sich frei kombinieren.
   un/ein: mit unbestimmtem Artikel für den Satz „Zsuzsi porte …“ / „Zsuzsi trägt …“ (Akkusativ). */
const S_ = (id, name, fr, platz, frei, un, ein, mehr)=>Object.assign({ id, name, fr, platz, un, ein },
  typeof frei === "number" ? { ab:frei } : { bed:frei }, mehr || {});
const SACHEN = [
  /* Salon: Fell, Frisur, Strähnchen */
  S_("blenheim",  "Blenheim",          "roux et blanc",          "fell",   0,  "", "", { standard:true, adj:"roux et blanc", adjDe:"rotweiß" }),
  S_("ruby",      "Ruby",              "rubis",                  "fell",   20, "", "", { adj:"tout roux", adjDe:"ganz kastanienrot" }),
  S_("tricolore", "Tricolour",         "tricolore",              "fell",   48, "", "", { adj:"tricolore", adjDe:"dreifarbig" }),
  S_("noirfeu",   "Black & Tan",       "noir et feu",            "fell",   88, "", "", { adj:"noir et feu", adjDe:"schwarz mit hellbraunen Abzeichen" }),
  S_("natur",     "Natürlich",         "au naturel",             "frisur", 0,  "", "", { standard:true }),
  S_("locken",    "Löckchen",          "les boucles",            "frisur", 8,  "des boucles", "Löckchen"),
  S_("zoepfe",    "Zöpfchen",          "les tresses",            "frisur", 21, "des tresses", "Zöpfchen"),
  S_("dutt",      "Dutt",              "le chignon",             "frisur", 30, "un chignon", "einen Dutt"),
  S_("sommer",    "Sommerschnitt",     "la coupe d'été",         "frisur", 40, "une coupe d'été", "einen Sommerschnitt"),
  S_("pompons",   "Pudel-Pompons",     "les pompons",            "frisur", 64, "des pompons", "Pudel-Pompons"),
  S_("foehn",     "Föhnwelle",         "le brushing",            "frisur", 80, "un brushing", "eine Föhnwelle"),
  S_("irokese",   "Irokese",           "la crête",               "frisur", 118,"une crête", "einen Irokesenschnitt"),
  S_("rosa",      "Rosa Spitzen",      "les pointes roses",      "farbe",  15, "des pointes roses", "rosa Spitzen"),
  S_("blau",      "Blaue Spitzen",     "les pointes bleues",     "farbe",  34, "des pointes bleues", "blaue Spitzen"),
  S_("mint",      "Minz-Spitzen",      "les pointes vert menthe","farbe",  52, "des pointes vert menthe", "mintgrüne Spitzen"),
  S_("lila",      "Lavendel-Spitzen",  "les pointes lavande",    "farbe",  74, "des pointes lavande", "lavendelfarbene Spitzen"),
  S_("gold",      "Goldspitzen",       "les pointes dorées",     "farbe",  108,"des pointes dorées", "goldene Spitzen"),
  S_("regenbogen","Regenbogen-Spitzen","les pointes arc-en-ciel","farbe",  { k:"rekord", n:30 }, "des pointes arc-en-ciel", "Regenbogen-Spitzen"),
  /* Kopf */
  S_("beret",     "Baskenmütze",       "le béret",               "kopf",   10, "un béret", "eine Baskenmütze"),
  S_("katzenohren","Katzenohren-Haarreif","le serre-tête",       "kopf",   27, "un serre-tête à oreilles de chat", "einen Haarreif mit Katzenohren"),
  S_("sonnenhut", "Strohhut",          "le chapeau de paille",   "kopf",   58, "un chapeau de paille", "einen Strohhut"),
  S_("kranz",     "Blumenkranz",       "la couronne de fleurs",  "kopf",   70, "une couronne de fleurs", "einen Blumenkranz"),
  S_("marin",     "Matrosenmütze",     "le bonnet de marin",     "kopf",   85, "un bonnet de marin", "eine Matrosenmütze"),
  S_("krone",     "Krönchen",          "la couronne",            "kopf",   100,"une couronne", "ein Krönchen"),
  S_("toque",     "Kochmütze",         "la toque de chef",       "kopf",   125,"une toque de chef", "eine Kochmütze"),
  S_("diplom",    "Doktorhut",         "le chapeau de diplômé",  "kopf",   160,"un chapeau de diplômé", "einen Doktorhut"),
  S_("noel",      "Weihnachtsmütze",   "le bonnet de Noël",      "kopf",   { k:"dezember", n:1 }, "un bonnet de Noël", "eine Weihnachtsmütze"),
  /* Ohr */
  S_("schleife",  "Rote Schleife",     "le nœud",                "ohr",    3,  "un nœud rouge", "eine rote Schleife"),
  S_("barrette",  "Sternspange",       "la barrette",            "ohr",    13, "une barrette étoile", "eine Sternspange"),
  S_("bluemchen", "Gänseblümchen",     "la pâquerette",          "ohr",    16, "une pâquerette", "ein Gänseblümchen"),
  /* Augen */
  S_("brille",    "Sonnenbrille",      "les lunettes de soleil", "augen",  45, "des lunettes de soleil", "eine Sonnenbrille"),
  S_("lesebrille","Lesebrille",        "les lunettes de lecture","augen",  55, "des lunettes de lecture", "eine Lesebrille"),
  S_("herzbrille","Herzchenbrille",    "les lunettes cœur",      "augen",  78, "des lunettes en forme de cœur", "eine Herzchenbrille"),
  /* Hals */
  S_("halsband",  "Halsband mit Glöckchen","le collier à grelot","hals",   6,  "un collier à grelot", "ein Halsband mit Glöckchen"),
  S_("tuch",      "Bleu-blanc-rouge-Tuch","le foulard",          "hals",   25, "un foulard bleu-blanc-rouge", "ein Bleu-blanc-rouge-Tuch"),
  S_("echarpe",   "Ringelschal",       "l'écharpe",              "hals",   35, "une écharpe rayée", "einen Ringelschal"),
  S_("fliege",    "Fliege",            "le nœud papillon",       "hals",   50, "un nœud papillon", "eine Fliege"),
  S_("perlen",    "Perlenkette",       "le collier de perles",   "hals",   104,"un collier de perles", "eine Perlenkette"),
  /* Kleidung */
  S_("mariniere", "Ringelshirt",       "la marinière",           "koerper",12, "une marinière", "ein Ringelshirt"),
  S_("pulli",     "Strickpulli",       "le pull en laine",       "koerper",28, "un pull en laine", "einen Strickpulli"),
  S_("regenmantel","Regenmantel",      "l'imperméable",          "koerper",38, "un imperméable", "einen Regenmantel"),
  S_("latzhose",  "Latzhose",          "la salopette",           "koerper",46, "une salopette", "eine Latzhose"),
  S_("tutu",      "Tutu",              "le tutu",                "koerper",60, "un tutu", "ein Tutu"),
  S_("cape",      "Heldinnen-Umhang",  "la cape",                "koerper",76, "une cape de super-héroïne", "einen Heldinnen-Umhang"),
  S_("trench",    "Trenchcoat",        "le trench",              "koerper",96, "un trench", "einen Trenchcoat"),
  S_("schuerze",  "Kochschürze",       "le tablier",             "koerper",115,"un tablier", "eine Kochschürze"),
  S_("ballkleid", "Ballkleid",         "la robe de bal",         "koerper",140,"une robe de bal", "ein Ballkleid"),
  S_("noelpulli", "Weihnachtspulli",   "le pull de Noël",        "koerper",{ k:"dezember", n:5 }, "un pull de Noël", "einen Weihnachtspulli"),
  S_("toga",      "Absolventinnen-Talar","la toge",              "koerper",{ k:"woerter", n:250 }, "une toge de diplômée", "einen Absolventinnen-Talar"),
  /* Pfoten */
  S_("socken",    "Ringelsöckchen",    "les chaussettes",        "pfoten", 18, "des chaussettes rayées", "Ringelsöckchen"),
  S_("krallen",   "Nagellack",         "le vernis à ongles",     "pfoten", 24, "du vernis à ongles", "Nagellack"),
  S_("gummistiefel","Gummistiefel",    "les bottes de pluie",    "pfoten", 42, "des bottes de pluie", "Gummistiefel"),
  S_("turnschuhe","Turnschuhe",        "les baskets",            "pfoten", 68, "des baskets", "Turnschuhe"),
  S_("ballerinas","Ballerinas",        "les ballerines",         "pfoten", 92, "des ballerines", "Ballerinas"),
  /* Dabei */
  S_("ball",      "Tennisball",        "la balle de tennis",     "ding",   4,  "une balle de tennis", "einen Tennisball"),
  S_("baguette",  "Baguette",          "la baguette",            "ding",   11, "une baguette", "ein Baguette"),
  S_("teddy",     "Kuscheltier",       "la peluche",             "ding",   26, "une peluche", "ein Kuscheltier"),
  S_("blumen",    "Blumenstrauß",      "le bouquet de fleurs",   "ding",   33, "un bouquet de fleurs", "einen Blumenstrauß"),
  S_("schirm",    "Regenschirm",       "le parapluie",           "ding",   44, "un parapluie", "einen Regenschirm"),
  S_("croissant", "Croissant",         "le croissant",           "ding",   54, "un croissant", "ein Croissant"),
  S_("kissen",    "Croissant-Kissen",  "le coussin croissant",   "ding",   66, "un coussin en forme de croissant", "ein Croissant-Kissen"),
  S_("tasche",    "Handtäschchen",     "le sac à main",          "ding",   86, "un petit sac à main", "ein Handtäschchen"),
  S_("ballon",    "Luftballon",        "le ballon",              "ding",   98, "un ballon", "einen Luftballon"),
  S_("buecher",   "Bücherstapel",      "la pile de livres",      "ding",   { k:"lesen", n:3 }, "une pile de livres", "einen Bücherstapel"),
  S_("pokal",     "Pokal",             "la coupe",               "ding",   { k:"rekord", n:14 }, "une coupe", "einen Pokal"),
  /* Orte */
  S_("zuhause",   "Zuhause",           "la maison",              "kulisse",0,  "", "", { standard:true, wo:"à la maison", woDe:"zu Hause" }),
  S_("park",      "Jardin du Luxembourg","le jardin",            "kulisse",9,  "", "", { wo:"au jardin du Luxembourg", woDe:"im Jardin du Luxembourg" }),
  S_("eiffel",    "Eiffelturm",        "la tour Eiffel",         "kulisse",23, "", "", { wo:"devant la tour Eiffel", woDe:"vor dem Eiffelturm" }),
  S_("strand",    "Côte d'Azur",       "la plage",               "kulisse",41, "", "", { wo:"à la plage, sur la Côte d'Azur", woDe:"am Strand an der Côte d'Azur" }),
  S_("lavendel",  "Lavendelfeld",      "le champ de lavande",    "kulisse",62, "", "", { wo:"dans un champ de lavande en Provence", woDe:"in einem Lavendelfeld in der Provence" }),
  S_("montmartre","Café in Montmartre","le café",                "kulisse",84, "", "", { wo:"dans un café à Montmartre", woDe:"in einem Café in Montmartre" }),
  S_("kueste",    "Bretagne",          "la côte bretonne",       "kulisse",110,"", "", { wo:"sur la côte bretonne", woDe:"an der bretonischen Küste" }),
  S_("nacht",     "Paris bei Nacht",   "Paris la nuit",          "kulisse",150,"", "", { wo:"à Paris, la nuit", woDe:"nachts in Paris" }),
  S_("schnee",    "Winter in den Alpen","la montagne",           "kulisse",{ k:"winter", n:1 }, "", "", { wo:"à la montagne, dans la neige", woDe:"im Schnee in den Bergen" }),
  S_("bibliothek","Bibliothek",        "la bibliothèque",        "kulisse",{ k:"lesen", n:6 }, "", "", { wo:"à la bibliothèque", woDe:"in der Bibliothek" }),
  S_("hoersaal",  "Hörsaal",           "l'amphithéâtre",         "kulisse",{ k:"grammatik", n:8 }, "", "", { wo:"dans l'amphithéâtre de la fac", woDe:"im Hörsaal der Uni" })
];
const PLAETZE = ["fell","frisur","farbe","kopf","ohr","augen","hals","koerper","pfoten","ding","kulisse"];
const SALON = ["fell","frisur","farbe","kulisse"];   /* bleiben beim "Ausziehen" */
function sacheById(id){ return SACHEN.find(x=>x.id === id) || null; }
/* Lernerfolge, mit denen manche Sachen frei werden */
const BEDINGUNGEN = {
  rekord:    { wert:()=>futter.beste(), text:(n)=>"bei " + n + " Tagen Rekord-Reihe" },
  dezember:  { wert:()=>Object.keys(S.streak.days || {}).filter(k=>k.slice(5,7) === "12" && S.streak.days[k] > 0).length,
               text:(n)=>n > 1 ? "nach " + n + " Lerntagen im Dezember" : "an einem Lerntag im Dezember" },
  winter:    { wert:()=>Object.keys(S.streak.days || {}).filter(k=>["12","01","02"].indexOf(k.slice(5,7)) >= 0 && S.streak.days[k] > 0).length,
               text:()=>"an einem Lerntag im Winter" },
  woerter:   { wert:()=>srs.known(allVocabIds(), 7).length, text:(n)=>"wenn " + n + " Wörter sicher sitzen" },
  lesen:     { wert:()=>Object.keys(S.texts || {}).filter(k=>(S.texts[k] || {}).done).length, text:(n)=>"nach " + n + " gelesenen Texten" },
  grammatik: { wert:()=>{ try{ return window.DATA.grammar.filter(g=>((S.grammar[g.id] || {}).mastery || 0) >= .75).length; }catch(e){ return 0; } },
               text:(n)=>"nach " + n + " sicheren Grammatik-Lektionen" }
};
function sacheFrei(x, gesamt){
  if(!x) return false;
  if(x.ab !== undefined) return (gesamt === undefined ? futter.gesamt() : gesamt) >= x.ab;
  const b = BEDINGUNGEN[x.bed.k];
  try{ return !!b && b.wert() >= x.bed.n; }catch(e){ return false; }
}
/* wie es noch fehlt, als kurzer Text */
function sacheWeg(x){
  if(!x || sacheFrei(x)) return "";
  if(x.ab !== undefined) return "ab " + x.ab + " Leckerli (noch " + (x.ab - futter.gesamt()) + ")";
  const b = BEDINGUNGEN[x.bed.k];
  let jetzt = 0; try{ jetzt = b.wert(); }catch(e){}
  return b.text(x.bed.n) + (x.bed.n > 1 ? " (" + jetzt + "/" + x.bed.n + ")" : "");
}
/* "beret+brille" -> ["beret","brille"]; "ohne" = bewusst ohne alles; "" = noch nie gewaehlt */
function outfit(wert){
  const w = String(wert || "");
  if(!w || w === "ohne") return [];
  return w.split("+").filter(id=>sacheById(id));
}
/* Satz über Zsuzsis Aussehen, auf Französisch und Deutsch */
function liste3(a, und){ return a.length <= 1 ? (a[0] || "") : a.slice(0, -1).join(", ") + " " + und + " " + a[a.length - 1]; }
function zsuzsiSatz(ids){
  const x = (ids || []).map(sacheById).filter(Boolean);
  const auf = (p)=>x.filter(s=>s.platz === p);
  const fr = [], de = [];
  const tragen = x.filter(s=>["kopf","ohr","augen","hals","koerper","pfoten"].indexOf(s.platz) >= 0);
  if(tragen.length){ fr.push("Zsuzsi porte " + liste3(tragen.map(s=>s.un), "et") + "."); de.push("Zsuzsi trägt " + liste3(tragen.map(s=>s.ein), "und") + "."); }
  else{ fr.push("Zsuzsi ne porte rien."); de.push("Zsuzsi trägt nichts."); }
  const haar = auf("frisur").concat(auf("farbe"));
  if(haar.length){ fr.push("Elle a " + liste3(haar.map(s=>s.un), "et") + "."); de.push("Sie hat " + liste3(haar.map(s=>s.ein), "und") + "."); }
  const fell = auf("fell")[0] || sacheById("blenheim");
  fr.push("Son pelage est " + fell.adj + "."); de.push("Ihr Fell ist " + fell.adjDe + ".");
  const ding = auf("ding")[0];
  if(ding){ fr.push("Elle a apporté " + ding.un + "."); de.push("Sie hat " + ding.ein + " mitgebracht."); }
  const ort = auf("kulisse")[0];
  if(ort){ fr.push("Elle est " + ort.wo + "."); de.push("Sie ist " + ort.woDe + "."); }
  return { fr: fr.join(" "), de: de.join(" ") };
}
const DOSE_MAX = 3;
const futter = {
  ziel(){ return S.profile.dailyMin || 30; },
  /* jeder nachgeholte Tag braucht heute ein halbes Tagesziel mehr */
  halbziel(){ return Math.max(10, Math.round(futter.ziel() / 2)); },
  z(){ const z = S.zsuzsi; z.fed = z.fed || {}; z.bonus = z.bonus || {}; z.dose = z.dose || {}; return z; },
  verdient(){ return planProgress() >= 1 || minutesToday() >= futter.ziel(); },
  heuteGefuettert(){ return !!futter.z().fed[today()]; },
  heute(){ return leckerliFuer(today()); },
  /* Extras von heute: welche verdient, wie viele schon gegeben */
  extras(){
    const heute = futter.z().bonus[today()] || {};
    const gegeben = Object.keys(heute).length;
    const verdient = futter.heuteGefuettert() ? EXTRAS.filter(x=>heute[x.id] || x.ok()) : [];
    const offen = gegeben >= 3 ? [] : verdient.filter(x=>!heute[x.id]).slice(0, 3 - gegeben);
    return { verdient, gegeben, offen, heute };
  },
  /* ---- Nachholen ----
     Ein oder zwei verpasste Tage lassen sich am Tag danach (oder dem Tag darauf) nachholen:
     erst das normale Leckerli, dann je verpasstem Tag ein halbes Tagesziel mehr. */
  luecke(){
    const t = today();
    let ende = addDays(t, -1);
    if(futter.satt(ende)){ ende = addDays(t, -2); if(futter.satt(ende)) return []; }
    const tage = [];
    let k = ende;
    while(!futter.satt(k)){
      tage.unshift(k);
      if(tage.length > 2) return [];          /* zu lange her: da hilft nur ein Neuanfang */
      k = addDays(k, -1);
    }
    /* davor muss eine Reihe stehen, sonst gibt es nichts zu retten */
    return tage;
  },
  nachholbar(){
    const l = futter.luecke();
    if(!l.length) return [];
    const vorher = addDays(l[0], -1);
    return futter.satt(vorher) ? l : [];
  },
  nachgeholtHeute(){ const z = futter.z(); return Object.keys(z.fed).filter(k=>nachgeholtAm(z.fed[k]) === today()).length; },
  /* Minuten, die heute fuer das naechste Nachhol-Leckerli noetig sind */
  nachholZiel(){ return futter.ziel() + (futter.nachgeholtHeute() + 1) * futter.halbziel(); },
  /* wie lang die Reihe waere, wenn die Luecke geschlossen ist */
  reiheGerettet(){
    const offen = futter.nachholbar();
    if(!offen.length) return futter.reihe();
    let k = futter.satt(today()) ? today() : addDays(today(), -1);
    let n = 0;
    while(futter.satt(k) || offen.indexOf(k) >= 0){ n++; k = addDays(k, -1); }
    return n;
  },
  /* naechstes Leckerli, das Klara jetzt geben kann (oder null) */
  naechstes(){
    if(futter.verdient() && !futter.heuteGefuettert()) return Object.assign({ art:"haupt" }, futter.heute());
    if(futter.heuteGefuettert()){
      const offen = futter.nachholbar();
      if(offen.length && minutesToday() >= futter.nachholZiel()){
        const tag = offen[offen.length - 1];   /* von gestern rueckwaerts schliessen */
        return Object.assign({ art:"nach", tag }, leckerliFuer(tag));
      }
    }
    const ex = futter.extras();
    if(ex.gegeben < 3 && ex.offen.length) return Object.assign({ art:"extra" }, ex.offen[0]);
    return null;
  },
  bereit(){ return !!futter.naechstes(); },
  /* wie weit bis zum (naechsten) Leckerli: 0..1 */
  fortschritt(){
    if(!futter.heuteGefuettert()) return futter.verdient() ? 1 : Math.max(planProgress(), clamp(minutesToday() / futter.ziel(), 0, 1));
    if(futter.nachholbar().length){
      const z = futter.nachholZiel(), von = z - futter.halbziel();
      return clamp((minutesToday() - von) / (z - von), 0, 1);
    }
    const ziel = minutesToday() >= 2 * futter.ziel() ? 3 * futter.ziel() : 2 * futter.ziel();
    return clamp(minutesToday() / ziel, 0, 1);
  },
  geben(){
    const n = futter.naechstes();
    if(!n) return null;
    const z = futter.z();
    const vorher = futter.sachenFrei().map(x=>x.id);
    const reiheVorher = futter.reihe();
    if(n.art === "haupt") z.fed[today()] = n.id;
    else if(n.art === "nach"){ z.fed[n.tag] = n.id + "@" + today(); delete z.dose[n.tag]; }
    else{ z.bonus[today()] = z.bonus[today()] || {}; z.bonus[today()][n.id] = true; }
    z.given = futter.gesamt();
    const neu = futter.sachenFrei().filter(x=>vorher.indexOf(x.id) < 0 && x.ab !== undefined);
    if(neu.length){
      const s = neu[neu.length - 1];
      if(SALON.indexOf(s.platz) < 0) futter.anziehen(s.id, true);   /* Fell, Frisur und Ort sucht sie selbst aus */
      n.neueSache = s;
    }
    if(n.art === "nach" && !futter.nachholbar().length && futter.reihe() > reiheVorher) n.gerettet = futter.reihe();
    saveNow();
    try{ window.SYNC && window.SYNC.geaendert(true); }catch(e){}   /* gleich sichern, nicht erst in 90 s */
    return n;
  },
  gesamt(){ const z = futter.z(); return Object.keys(z.fed).length + Object.keys(z.bonus).reduce((a, k)=>a + Object.keys(z.bonus[k] || {}).length, 0); },
  heuteAnzahl(){ const z = futter.z(); return (z.fed[today()] ? 1 : 0) + Object.keys(z.bonus[today()] || {}).length + futter.nachgeholtHeute(); },
  sachenFrei(){ const g = futter.gesamt(); return SACHEN.filter(x=>!x.standard && sacheFrei(x, g)); },
  /* die naechste Sache, die mit Leckerli frei wird */
  naechsteSache(){ const g = futter.gesamt(); return SACHEN.filter(x=>x.ab !== undefined && g < x.ab).sort((a, b)=>a.ab - b.ab)[0] || null; },
  /* Was Zsuzsi gerade traegt (Liste von Sachen). Noch nie gewaehlt: die zuletzt freigeschaltete Leckerli-Sache. */
  outfit(){
    const w = futter.z().traegt || "";
    if(!w){
      const g = futter.gesamt();
      const f = SACHEN.filter(x=>x.ab !== undefined && !x.standard && g >= x.ab && ["kopf","ohr","augen","hals"].indexOf(x.platz) >= 0).sort((a, b)=>a.ab - b.ab);
      return f.length ? [f[f.length - 1].id] : [];
    }
    const frei = futter.sachenFrei().map(x=>x.id);
    return outfit(w).filter(id=>frei.indexOf(id) >= 0);
  },
  /* was auf einem Platz gerade gewaehlt ist (oder die Standard-Sache) */
  aufPlatz(platz, liste){
    const o = liste || futter.outfit();
    const id = o.find(x=>{ const s = sacheById(x); return s && s.platz === platz; });
    if(id) return id;
    const std = SACHEN.find(x=>x.platz === platz && x.standard);
    return std ? std.id : "";
  },
  /* eine Liste so aendern, als wuerde id an- oder ausgezogen (fuer Vorschau und Anziehen) */
  mitSache(id, liste, nurAn){
    const s = sacheById(id);
    let o = (liste || futter.outfit()).slice();
    if(!s) return o;
    if(o.indexOf(id) >= 0){ if(!nurAn) o = o.filter(x=>x !== id); }
    else{
      o = o.filter(x=>{ const y = sacheById(x); return y && y.platz !== s.platz; });
      if(!s.standard) o.push(id);
    }
    return o.sort((a, b)=>PLAETZE.indexOf(sacheById(a).platz) - PLAETZE.indexOf(sacheById(b).platz));
  },
  setzen(liste){ futter.z().traegt = liste.length ? liste.join("+") : "ohne"; },
  /* an- oder ausziehen; eine Sache auf demselben Platz wird ersetzt */
  anziehen(id, nurAn){
    const s = sacheById(id);
    if(!s || (!s.standard && !sacheFrei(s))) return;
    futter.setzen(futter.mitSache(id, null, nurAn));
  },
  /* Kleidung und Begleiter weg, Fell, Frisur und Ort bleiben */
  ausziehen(){ futter.setzen(futter.outfit().filter(id=>SALON.indexOf(sacheById(id).platz) >= 0)); },
  /* ein Tag zaehlt fuer die Reihe, wenn gefuettert, nachgeholt oder aus der Vorratsdose */
  satt(k){ const z = futter.z(); return !!(z.fed[k] || z.dose[k]); },
  reihe(){
    let k = futter.satt(today()) ? today() : addDays(today(), -1);
    let n = 0;
    while(futter.satt(k)){ n++; k = addDays(k, -1); }
    return n;
  },
  laeufe(){
    const z = futter.z();
    const tage = Object.keys(z.fed).concat(Object.keys(z.dose)).filter((k, i, a)=>a.indexOf(k) === i).sort();
    const out = []; let cur = 0, prev = "";
    tage.forEach(k=>{ if(prev && daysBetween(prev, k) === 1) cur++; else { if(cur) out.push(cur); cur = 1; } prev = k; });
    if(cur) out.push(cur);
    return out;
  },
  beste(){ return Math.max(0, ...futter.laeufe()); },
  /* Vorratsdose: am 3. und 7. Tag am Stueck je ein Notfall-Leckerli, danach jede volle Woche eins,
     hoechstens drei auf Vorrat. Tag fuer Tag durchgehen: gefuettert zaehlt mit,
     ein Dosen-Tag nimmt eins heraus, eine Luecke setzt nur die Reihe zurueck. */
  dosePlus(reihe){ return reihe === 3 || reihe % 7 === 0; },
  vorrat(){
    const z = futter.z();
    const tage = Object.keys(z.fed).concat(Object.keys(z.dose)).filter((k, i, a)=>a.indexOf(k) === i).sort();
    let dose = 0, reihe = 0, prev = "";
    tage.forEach(k=>{
      reihe = (prev && daysBetween(prev, k) === 1) ? reihe + 1 : 1;
      prev = k;
      if(z.fed[k]){ if(futter.dosePlus(reihe)) dose = Math.min(DOSE_MAX, dose + 1); }
      else dose = Math.max(0, dose - 1);
    });
    return dose;
  },
  /* wie viele gefuetterte Tage noch bis zum naechsten Notfall-Leckerli (0 = Dose voll) */
  bisDose(){
    if(futter.vorrat() >= DOSE_MAX) return 0;
    let n = futter.reihe() + 1, schritte = 1;
    while(!futter.dosePlus(n)){ n++; schritte++; }
    return schritte;
  },
  /* verpasste Tage aus der Dose ueberbruecken: eine Luecke von bis zu drei Tagen direkt vor heute.
     Reicht die Dose nicht fuer alle, nimmt sie die aeltesten – den Rest kann Klara heute nachholen. */
  dosePruefen(){
    const z = futter.z();
    const luecken = [];
    let k = addDays(today(), -1);
    while(!futter.satt(k) && luecken.length <= 3){ luecken.unshift(k); k = addDays(k, -1); }
    if(!luecken.length || luecken.length > 3 || !futter.satt(k)) return 0;
    const n = Math.min(futter.vorrat(), luecken.length);
    if(!n) return 0;
    luecken.slice(0, n).forEach(t=>{ z.dose[t] = true; });
    save();
    return n;
  },
  /* Einmalig mit den neuen Regeln durch die bisherigen Tage gehen: Luecken, die die Dose nach den
     neuen Regeln schon damals geschlossen haette, werden nachtraeglich ueberbrueckt. */
  regelnNachziehen(){
    const z = futter.z();
    if(z.regeln >= 2) return 0;
    z.regeln = 2;
    const tage = Object.keys(z.fed).concat(Object.keys(z.dose)).filter((k, i, a)=>a.indexOf(k) === i).sort();
    if(!tage.length){ save(); return 0; }
    const gestern = addDays(today(), -1);
    let k = tage[0], dose = 0, reihe = 0, neu = 0;
    while(k < today()){
      if(futter.satt(k)){
        reihe++;
        if(z.fed[k]){ if(futter.dosePlus(reihe)) dose = Math.min(DOSE_MAX, dose + 1); }
        else dose = Math.max(0, dose - 1);
        k = addDays(k, 1);
        continue;
      }
      /* Luecke: wie lang, und geht es danach weiter? */
      const luecke = [];
      let j = k;
      while(j <= gestern && !futter.satt(j) && luecke.length <= 3){ luecke.push(j); j = addDays(j, 1); }
      const innen = j <= gestern && futter.satt(j);
      if(innen && luecke.length <= 3 && dose >= luecke.length){
        luecke.forEach(t=>{ z.dose[t] = true; });
        neu += luecke.length;
        continue;   /* die Dosen-Tage werden im naechsten Durchlauf mitgezaehlt */
      }
      reihe = 0;
      k = j > k ? j : addDays(k, 1);
      while(k < today() && !futter.satt(k)) k = addDays(k, 1);
    }
    save();
    return neu;
  },
  seitLetztem(){
    const z = futter.z();
    const tage = Object.keys(z.fed).concat(Object.keys(z.dose)).sort();
    if(!tage.length) return null;
    return daysBetween(tage[tage.length - 1], today());
  },
  laune(){
    const offen = futter.nachholbar().length;
    if(futter.heuteGefuettert()){
      if(futter.bereit()) return { mood:"party", text: futter.naechstes().art === "nach" ? "freut sich aufs Nachholen" : "hätte gern noch ein Extra" };
      if(offen) return { mood:"calm", text:"hofft aufs Nachholen" };
      return { mood:"happy", text:"satt und glücklich" };
    }
    if(futter.bereit()) return { mood:"party", text:"wartet aufs Leckerli" };
    if(offen) return { mood:"think", text:"hat dich vermisst" };
    const d = futter.seitLetztem();
    if(d === null || d <= 1) return { mood:"calm", text:"freut sich aufs Leckerli" };
    if(d === 2) return { mood:"think", text:"hat Hunger" };
    return { mood:"sad", text:"vermisst dich" };
  },
  /* Bescheid geben, sobald ein neues Leckerli verdient ist (je Leckerli einmal) */
  pruefeMeldung(){
    const n = futter.naechstes();
    if(!n) return;
    const key = today() + ":" + futter.heuteAnzahl();
    if(S.zsuzsi.gemeldet === key) return;
    S.zsuzsi.gemeldet = key;
    save();
    try{ futter.onBereit && futter.onBereit(n); }catch(e){}
  },
  onBereit: null
};

function streakAlive(){
  const st = S.streak;
  if(!st.last) return false;
  const d = daysBetween(st.last, today());
  return d <= 1;
}
function currentStreak(){ return streakAlive() ? S.streak.current : 0; }
function minutesToday(){ return Math.round(S.streak.days[today()] || 0); }

/* ---------- Sprachausgabe ----------
   Vollstaendig kostenlos: zuerst die Artefakt-Stimme (falls vorhanden),
   sonst die beste franzoesische Systemstimme des Geraets.
   Enthaelt die ueblichen Gegenmittel gegen die Aussetzer von Chrome und iOS. */
const speech = {
  claudeTTS: null, ready:false, voices:[], frVoice:null, speaking:false, onstate:null,
  primed:false, seq:0, lineToken:0, timer:null, noVoiceWarned:false,

  /* Stimmen bewerten: natuerlich klingende zuerst, Roboterstimmen zuletzt */
  score(v){
    const n = (v.name||"") + " " + (v.voiceURI||"");
    const lang = (v.lang||"").replace("_","-");
    if(!/^fr/i.test(lang)) return -1000;
    let s = 0;
    if(/^fr-FR/i.test(lang)) s += 30;
    else if(/^fr-CA/i.test(lang)) s += 10;
    else s += 5;
    if(/natural|neural/i.test(n)) s += 60;
    if(/google/i.test(n)) s += 45;
    if(/premium|enhanced|siri/i.test(n)) s += 35;
    if(/thomas|amélie|amelie|audrey|aurélie|aurelie|marie|jacques|chantal|denise|henri|paul|julie|rémy|remy|vivienne/i.test(n)) s += 22;
    if(v.localService === false) s += 8;
    if(/compact|espeak|pico|festival|eloquence|flite|mbrola/i.test(n)) s -= 120;
    return s;
  },
  loadVoices(){
    if(!window.speechSynthesis) return;
    try{
      const list = window.speechSynthesis.getVoices() || [];
      if(!list.length) return;
      speech.voices = list;
      let best = null, bestS = -999;
      list.forEach(v=>{ const s = speech.score(v); if(s > bestS && s > -500){ bestS = s; best = v; } });
      /* Im Entwicklermodus fest gewaehlte Stimme hat Vorrang */
      const fest = S && S.settings && S.settings.voiceURI;
      const gewaehlt = fest ? list.find(v=>v.voiceURI === fest || v.name === fest) : null;
      speech.frVoice = gewaehlt || best;
      speech.autoVoice = best;
    }catch(e){}
  },

  /* Trialoge: jede Person bekommt eine eigene Stimme. Gibt es auf dem Geraet
     mehrere gute franzoesische Stimmen, werden sie verteilt; sonst klingt
     dieselbe Stimme etwas hoeher oder tiefer. */
  stimme(i){
    i = Math.max(0, i|0);
    const pool = speech.frVoice ? [speech.frVoice] : [];
    if(speech.frVoice && !(S && S.settings && S.settings.voiceURI)){
      speech.voices
        .filter(v => v !== speech.frVoice && /^fr-FR/i.test((v.lang||"").replace("_","-")) && speech.score(v) >= 50)
        .sort((a,b)=> speech.score(b) - speech.score(a))
        .forEach(v=>{ if(pool.length < 3 && !pool.some(p=>p.name === v.name)) pool.push(v); });
    }
    const voice = pool.length ? pool[i % pool.length] : null;
    const pitch = (pool.length > i) ? 1 : [1, 1.22, 0.82][i % 3];
    return { voice, pitch };
  },

  async init(){
    try{
      if(window.claude && window.claude.use){
        const t = await window.claude.use("tts");
        if(t){ speech.claudeTTS = t; if(t.onState) t.onState(({state})=>{ speech.speaking = state==="speaking"; speech.onstate && speech.onstate(speech.speaking); }); }
      }
    }catch(e){}
    try{
      if(window.speechSynthesis){
        speech.loadVoices();
        window.speechSynthesis.onvoiceschanged = speech.loadVoices;
        /* Chrome liefert die Liste erst verzoegert: ein paar Mal nachfragen */
        let tries = 0;
        const poll = setInterval(()=>{ speech.loadVoices(); if(++tries > 12 || speech.frVoice) clearInterval(poll); }, 250);
        /* iOS verlangt, dass die erste Ausgabe in einer echten Nutzeraktion startet */
        const prime = ()=>{
          if(speech.primed) return;
          speech.primed = true;
          try{
            const u = new SpeechSynthesisUtterance(" ");
            u.volume = 0; u.lang = "fr-FR";
            window.speechSynthesis.speak(u);
          }catch(e){}
          document.removeEventListener("pointerdown", prime, true);
          document.removeEventListener("keydown", prime, true);
        };
        document.addEventListener("pointerdown", prime, true);
        document.addEventListener("keydown", prime, true);
      }
    }catch(e){}
    speech.ready = true;
  },

  /* Buttons sollen immer da sein, solange der Browser ueberhaupt vorlesen kann */
  available(){ return !!(speech.claudeTTS || (typeof window !== "undefined" && !!window.speechSynthesis)); },
  /* true, wenn wirklich eine franzoesische Stimme installiert ist */
  frenchVoiceReady(){ return !!(speech.claudeTTS || speech.frVoice); },
  /* Nur warnen, wenn das Geraet Stimmen geladen hat und keine franzoesische dabei ist
     (Stimmen laden in Chrome verzoegert – vorher keine Fehlwarnung) */
  noFrenchVoice(){ return !speech.claudeTTS && speech.voices.length > 0 && !speech.frVoice; },

  /* Lange Texte in Sinnabschnitte schneiden: Chrome bricht lange Aeusserungen ab */
  chunks(txt){
    const t = String(txt).replace(/\s+/g," ").trim();
    const satz = [];
    let cur = "";
    for(let i=0; i<t.length; i++){
      cur += t[i];
      if(".!?\u2026:;".indexOf(t[i]) >= 0 && (i+1 >= t.length || t[i+1] === " ")){
        satz.push(cur.trim()); cur = "";
      }
    }
    if(cur.trim()) satz.push(cur.trim());
    const out = []; let b = "";
    satz.forEach(p=>{
      if((b + " " + p).trim().length > 170 && b){ out.push(b.trim()); b = p; }
      else b = (b ? b + " " : "") + p;
    });
    if(b.trim()) out.push(b.trim());
    return out.length ? out : [t];
  },

  rate(opts){
    const base = (S && S.settings && typeof S.settings.speechRate === "number") ? S.settings.speechRate : 0.92;
    const r = (opts && opts.rate) ? opts.rate : base;
    return Math.max(0.5, Math.min(1.3, r));
  },

  say(text, opts){
    opts = opts || {};
    const txt = String(text==null?"":text).replace(/\s+/g," ").trim().slice(0, 2400);
    if(!txt) return Promise.resolve();
    if(speech.claudeTTS){
      speech.stop();
      speech.speaking = true; speech.onstate && speech.onstate(true);
      return speech.claudeTTS.speak(txt, { language:"fr", rate: speech.rate(opts) })
        .then(()=>{ speech.speaking = false; speech.onstate && speech.onstate(false); })
        .catch(()=>{ speech.speaking = false; speech.onstate && speech.onstate(false); });
    }
    if(!window.speechSynthesis) return Promise.resolve();

    const mySeq = ++speech.seq;
    const wasSpeaking = speech.speaking || window.speechSynthesis.speaking || window.speechSynthesis.pending;
    speech.clearTimer();
    try{ window.speechSynthesis.cancel(); }catch(e){}

    const list = speech.chunks(txt);
    const rate = speech.rate(opts);

    return new Promise(res=>{
      let i = 0;
      const fertig = ()=>{
        if(mySeq !== speech.seq) return;
        speech.clearTimer();
        speech.speaking = false; speech.onstate && speech.onstate(false);
        res();
      };
      const nextOne = ()=>{
        if(mySeq !== speech.seq) return;
        if(i >= list.length){ fertig(); return; }
        const part = list[i++];
        let u;
        try{ u = new SpeechSynthesisUtterance(part); }catch(e){ fertig(); return; }
        const stimme = (typeof opts.stimme === "number") ? speech.stimme(opts.stimme) : { voice:speech.frVoice, pitch:1 };
        u.lang = (stimme.voice && stimme.voice.lang) || "fr-FR";
        u.rate = rate; u.pitch = stimme.pitch; u.volume = 1;
        if(stimme.voice) u.voice = stimme.voice;
        let weiter = false;
        const go = ()=>{ if(weiter) return; weiter = true; speech.clearTimer(); nextOne(); };
        u.onstart = ()=>{ if(mySeq !== speech.seq) return; if(!speech.speaking){ speech.speaking = true; speech.onstate && speech.onstate(true); } };
        u.onend = go;
        u.onerror = go;
        /* Notbremse: wenn der Browser still bleibt, trotzdem weitermachen */
        speech.timer = setTimeout(go, 2500 + part.length * 95 / rate);
        try{
          window.speechSynthesis.speak(u);
          /* Chrome bleibt gelegentlich im Pausenzustand haengen */
          if(window.speechSynthesis.paused) window.speechSynthesis.resume();
        }catch(e){ go(); }
      };
      /* Direkt nach cancel() verschluckt Chrome die naechste Ausgabe; iOS braucht
         dagegen den synchronen Aufruf in der Nutzeraktion. Daher nur warten,
         wenn wirklich etwas abgebrochen wurde. */
      if(wasSpeaking) setTimeout(nextOne, 130); else nextOne();
    });
  },

  /* Dialoge: Zeile fuer Zeile, mit kurzer Pause zwischen den Sprechern */
  async sayLines(lines){
    if(speech.claudeTTS && speech.claudeTTS.speak){
      try{
        speech.speaking = true; speech.onstate && speech.onstate(true);
        await speech.claudeTTS.speak(lines.map(l=>({ text:l.text, voice:l.voice, language:"fr" })));
        speech.speaking = false; speech.onstate && speech.onstate(false);
        return;
      }catch(e){ speech.speaking=false; speech.onstate && speech.onstate(false); }
    }
    const token = ++speech.lineToken;
    for(const l of lines){
      if(token !== speech.lineToken) return;
      const o = {};
      if(l.rate) o.rate = l.rate;
      if(typeof l.stimme === "number") o.stimme = l.stimme;
      await speech.say(l.text, o);
      if(token !== speech.lineToken) return;
      await new Promise(r=>setTimeout(r, 420));
    }
  },

  clearTimer(){ if(speech.timer){ clearTimeout(speech.timer); speech.timer = null; } },
  stop(){
    speech.seq++; speech.lineToken++;
    speech.clearTimer();
    try{ speech.claudeTTS && speech.claudeTTS.stop && speech.claudeTTS.stop(); }catch(e){}
    try{ window.speechSynthesis && window.speechSynthesis.cancel(); }catch(e){}
    speech.speaking = false; speech.onstate && speech.onstate(false);
  }
};

/* ---------- Diktat (Mikrofon) ----------
   Erst die Artefakt-Diktierfunktion, sonst die kostenlose Spracherkennung
   des Browsers (Chrome, Edge, Safari). Kostet nie etwas. */
const dict = {
  api:null, rec:null, active:false, lastError:"", kind:"", onState:null,
  async init(){
    try{ if(window.claude && window.claude.use){ dict.api = await window.claude.use("dictation"); } }catch(e){}
    if(dict.api){ dict.kind = "claude"; return; }
    const R = window.SpeechRecognition || window.webkitSpeechRecognition;
    if(R) dict.kind = "browser";
  },
  available(){ return dict.kind === "claude" || dict.kind === "browser"; },

  setActive(an){
    if(dict.active === an) return;
    dict.active = an;
    try{ dict.onState && dict.onState(an); }catch(e){}
  },

  /* Gibt false zurueck, wenn das Mikrofon nicht nutzbar ist. lastError erklaert warum. */
  async start(onPartial, onFinal, onState){
    dict.lastError = "";
    await dict.stop();
    dict.onState = onState || null;
    if(dict.api){
      try{
        dict.api.onPartial && dict.api.onPartial(({text})=>onPartial && onPartial(text));
        dict.api.onFinal   && dict.api.onFinal(({text})=>onFinal && onFinal(text));
        dict.api.onState   && dict.api.onState(({state})=>dict.setActive(state==="listening"));
        await dict.api.start();
        return true;
      }catch(e){ dict.lastError = "Das Mikrofon lässt sich hier nicht öffnen."; return false; }
    }
    const R = window.SpeechRecognition || window.webkitSpeechRecognition;
    if(!R){ dict.lastError = "Dieser Browser kann noch nicht zuhören. In Chrome oder Safari geht es."; return false; }
    return new Promise(res=>{
      let rec;
      try{ rec = new R(); }catch(e){ dict.lastError = "Das Mikrofon lässt sich nicht öffnen."; res(false); return; }
      dict.rec = rec;
      rec.lang = "fr-FR";
      /* Ein Satz pro Aufnahme: hoert nach einer Sprechpause von selbst auf.
         Dauerbetrieb liefert auf Android doppelte Ergebnisse. */
      rec.continuous = false;
      rec.interimResults = true;
      rec.maxAlternatives = 1;
      let entschieden = false;
      const fertig = (ok)=>{ if(entschieden) return; entschieden = true; res(ok); };

      rec.onstart = ()=>{ dict.setActive(true); fertig(true); };
      rec.onresult = (ev)=>{
        let zwischen = "", endgueltig = "";
        for(let i = ev.resultIndex; i < ev.results.length; i++){
          const r = ev.results[i];
          if(r.isFinal) endgueltig += r[0].transcript;
          else zwischen += r[0].transcript;
        }
        if(endgueltig.trim()) onFinal && onFinal(endgueltig.trim());
        else if(zwischen.trim()) onPartial && onPartial(zwischen.trim());
      };
      rec.onerror = (ev)=>{
        const c = ev && ev.error;
        if(c === "not-allowed" || c === "service-not-allowed")
          dict.lastError = "Das Mikrofon ist für diese Seite nicht erlaubt. Tippe in der Adresszeile auf das Schloss-Symbol und erlaube das Mikrofon.";
        else if(c === "no-speech") dict.lastError = "Ich habe nichts gehört. Sprich etwas lauter und näher am Handy.";
        else if(c === "audio-capture") dict.lastError = "Kein Mikrofon gefunden.";
        else if(c === "network") dict.lastError = "Die Spracherkennung braucht gerade Internet.";
        else if(c === "aborted") dict.lastError = "";
        else dict.lastError = "Mit dem Mikrofon hat etwas nicht geklappt. Versuch es noch einmal.";
        fertig(false);
      };
      rec.onend = ()=>{ if(dict.rec === rec) dict.rec = null; dict.setActive(false); fertig(false); };
      try{ rec.start(); }
      catch(e){ dict.lastError = "Das Mikrofon ist schon an."; fertig(false); }
      /* Wenn onstart ausbleibt, nicht endlos warten */
      setTimeout(()=>fertig(dict.active), 4000);
    });
  },
  async stop(){
    try{ if(dict.api && dict.active) await dict.api.stop(); }catch(e){}
    const rec = dict.rec;
    dict.rec = null;
    if(rec){ try{ rec.stop(); }catch(e){} }
    dict.setActive(false);
  }
};

/* ---------- KI-Gesprächspartner ---------- */
const ai = {
  fn:null, blocked:false,
  async init(){
    try{ if(window.claude && window.claude.use){ ai.fn = await window.claude.use("sample"); } }catch(e){}
  },
  available(){ return !!ai.fn && !ai.blocked; },
  async ask(messages, opts){
    if(!ai.available()) throw new Error("offline");
    try{
      const r = await ai.fn(messages, Object.assign({ modelTier:"quick", cache:false }, opts||{}));
      return (r && r.text) ? r.text : "";
    }catch(e){
      if(e && (e.code === "not_granted" || e.code === "policy_refusal")) ai.blocked = true;
      throw e;
    }
  }
};

/* ---------- Erinnerung ---------- */
const remind = {
  timer: null,
  lastSync: 0,

  supported(){ return typeof Notification !== "undefined"; },
  granted(){ return remind.supported() && Notification.permission === "granted"; },

  reg(){
    if(typeof navigator === "undefined" || !navigator.serviceWorker) return null;
    return window.__swReg || navigator.serviceWorker.controller ? (window.__swReg || null) : null;
  },

  /* Zustand in den Service Worker spiegeln, damit er auch ohne offenen Tab erinnern kann */
  async sync(force){
    const now = Date.now();
    if(!force && now - remind.lastSync < 20000) return;
    remind.lastSync = now;
    try{
      if(!navigator.serviceWorker) return;
      const reg = window.__swReg || await navigator.serviceWorker.ready;
      if(!reg || !reg.active) return;
      reg.active.postMessage({ type:"cfg", cfg:{
        notify: !!S.settings.notify,
        time: S.profile.reminder || "20:00",
        lastDone: futter.heuteGefuettert() ? today() : "",
        name: vorname(),
        bereit: futter.bereit(),
        nachholen: futter.nachholbar().length ? today() : ""
      }});
    }catch(e){}
  },

  async enable(){
    try{
      if(!remind.supported()) return "unsupported";
      let p = Notification.permission;
      if(p === "default") p = await Notification.requestPermission();
      if(p !== "granted") return "denied";
      S.settings.notify = true; saveNow();
      await remind.sync(true);
      await remind.registerPeriodic();
      remind.schedule();
      return "ok";
    }catch(e){ return "unsupported"; }
  },

  disable(){
    S.settings.notify = false; save();
    if(remind.timer) clearTimeout(remind.timer);
    remind.sync(true);
    try{
      if(navigator.serviceWorker) navigator.serviceWorker.ready.then(r=>{
        if(r.periodicSync) r.periodicSync.unregister("zsuzsi-reminder").catch(()=>{});
      });
    }catch(e){}
  },

  /* Hintergrund-Erinnerung: funktioniert in installierten Apps auf Chrome/Edge */
  async registerPeriodic(){
    try{
      if(!navigator.serviceWorker) return false;
      const reg = window.__swReg || await navigator.serviceWorker.ready;
      if(!reg || !reg.periodicSync) return false;
      if(navigator.permissions){
        const st = await navigator.permissions.query({ name:"periodic-background-sync" });
        if(st.state !== "granted") return false;
      }
      await reg.periodicSync.register("zsuzsi-reminder", { minInterval: 6 * 60 * 60 * 1000 });
      return true;
    }catch(e){ return false; }
  },

  async hasPeriodic(){
    try{
      const reg = window.__swReg || await navigator.serviceWorker.ready;
      if(!reg || !reg.periodicSync) return false;
      const tags = await reg.periodicSync.getTags();
      return tags.indexOf("zsuzsi-reminder") >= 0;
    }catch(e){ return false; }
  },

  async test(){
    if(!remind.granted()) return "denied";
    try{
      const reg = window.__swReg || (navigator.serviceWorker ? await navigator.serviceWorker.ready : null);
      if(reg && reg.active){ reg.active.postMessage({ type:"test" }); return "ok"; }
      new Notification("Zsuzsi", { body:"So meldet sich Zsuzsi bei dir.", icon:"icons/icon-192.png" });
      return "ok";
    }catch(e){ return "unsupported"; }
  },

  async fire(){
    try{
      const reg = window.__swReg || (navigator.serviceWorker ? await navigator.serviceWorker.ready : null);
      if(reg && reg.showNotification){
        await reg.showNotification("Zsuzsi", {
          body:"Deine Einheit Französisch wartet. Fünfzehn Minuten reichen schon.",
          icon:"icons/icon-192.png", badge:"icons/icon-192.png",
          tag:"zsuzsi-reminder", renotify:true, lang:"de", data:{ url:"./#start" }
        });
        return;
      }
      new Notification("Zsuzsi", { body:"Deine Einheit Französisch wartet." });
    }catch(e){}
  },

  /* Fallback, solange die App offen ist */
  schedule(){
    if(remind.timer) clearTimeout(remind.timer);
    if(!S.settings.notify) return;
    const parts = (S.profile.reminder || "20:00").split(":").map(Number);
    const now = new Date();
    const t = new Date(); t.setHours(parts[0] || 20, parts[1] || 0, 0, 0);
    if(t <= now) t.setDate(t.getDate() + 1);
    const ms = Math.min(t - now, 2147483000);
    remind.timer = setTimeout(()=>{
      if(minutesToday() < 1) remind.fire();
      remind.schedule();
    }, ms);
    remind.sync(true);
  }
};

/* ---------- Tagesplan ---------- */
const BLOCK_DEFS = {
  review:   { mode:"vokabeln", arg:"due",   label:"Wiederholen",        skill:"Wortschatz", icon:"repeat" },
  newvocab: { mode:"vokabeln", arg:"new",   label:"Neue Wörter",        skill:"Wortschatz", icon:"book" },
  hard:     { mode:"vokabeln", arg:"hard",  label:"Schwere Wörter",     skill:"Wortschatz", icon:"flame" },
  grammar:  { mode:"grammatik",arg:"next",  label:"Grammatik",          skill:"Grammatik",  icon:"grid" },
  conj:     { mode:"konjugation",arg:"mix", label:"Konjugation",        skill:"Grammatik",  icon:"swap" },
  listen:   { mode:"hoeren",   arg:"next",  label:"Hörverstehen",       skill:"Hören",      icon:"ear" },
  read:     { mode:"lesen",    arg:"next",  label:"Leseverstehen",      skill:"Lesen",      icon:"text" },
  write:    { mode:"schreiben",arg:"next",  label:"Schreibtraining",    skill:"Schreiben",  icon:"pen" },
  speak:    { mode:"sprechen", arg:"next",  label:"Sprechen",           skill:"Sprechen",   icon:"chat" },
  tip:      { mode:"tipps",    arg:"daily", label:"Zsuzsis Tipp",     skill:"Wortschatz", icon:"star" }
};
function buildPlan(force){
  const t = today();
  if(!force && S.plan && S.plan.date === t) return S.plan;
  const mins = S.profile.dailyMin || 30;
  const dueCount = srs.dueIds(allVocabIds()).length;
  const COST = { review:0, grammar:10, conj:6, listen:8, read:9, write:8, speak:9, newvocab:7, hard:5, tip:3 };
  const blocks = [];
  let left = mins;
  let vocabBlocks = 0;

  /* 1. Fälliges zuerst, aber nie mehr als 40 Prozent des Tages */
  if(dueCount > 0){
    const m = clamp(Math.ceil(dueCount * 0.22), 3, Math.round(mins * 0.4));
    blocks.push({ k:"review", min:m, n:Math.min(dueCount, Math.round(m*4.5)), done:false });
    left -= m; vocabBlocks++;
  }

  /* 2. Die schwächsten Kompetenzen zuerst, Wortschatz hier noch heraus */
  const map = { Hören:"listen", Lesen:"read", Schreiben:"write", Sprechen:"speak" };
  const weak = weakestSkills(6);
  const queue = [];
  weak.forEach(sk=>{
    if(sk === "Grammatik") queue.push(Math.random() < 0.7 ? "grammar" : "conj");
    else if(map[sk]) queue.push(map[sk]);
  });
  /* Grammatik gehört immer in die Woche: wenn sie nicht unter den Schwächsten ist, hinten anhängen */
  if(!queue.includes("grammar") && !queue.includes("conj")) queue.push("grammar");

  /* 3. Neue Wörter fest einplanen, aber nicht an den Anfang: erst etwas anderes */
  const order = queue.slice(0, 1).concat(["newvocab"], queue.slice(1));

  for(const k of order){
    if(left < 4) break;
    if((k === "newvocab" || k === "hard") && vocabBlocks >= 2) continue;
    const m = Math.min(COST[k] || 7, left);
    if(m < 4) continue;
    blocks.push({ k, min:m, n: k === "newvocab" ? Math.round(m * (dueCount > 60 ? 0.8 : 1.6)) : 1, done:false });   /* viel offen: weniger Neues */
    left -= m;
    if(k === "newvocab" || k === "hard") vocabBlocks++;
  }

  /* 4. Problemwörter nur, wenn danach noch Zeit ist */
  const hardCount = srs.hardest(allVocabIds(), 30).length;
  if(hardCount >= 8 && left >= 5 && vocabBlocks < 3){
    blocks.push({ k:"hard", min:5, n:10, done:false });
    left -= 5;
  }
  if(left >= 3) blocks.push({ k:"tip", min:3, n:3, done:false });

  S.plan = { date:t, blocks, goalMin:mins };
  save();
  return S.plan;
}
function planProgress(){
  const p = S.plan;
  if(!p) return 0;
  const tot = p.blocks.reduce((a,b)=>a+b.min, 0) || 1;
  const d = p.blocks.filter(b=>b.done).reduce((a,b)=>a+b.min, 0);
  return clamp(d/tot, 0, 1);
}
function finishBlock(k){
  const p = S.plan; if(!p) return;
  const b = p.blocks.find(x => x.k === k && !x.done);
  /* die Lernzeit selbst zaehlt schon die Aktivitaet mit – hier nichts doppelt gutschreiben */
  if(b){ b.done = true; touchDay(0); saveNow(); try{ window.SYNC && window.SYNC.geaendert(true); }catch(e){} }
}

/* ---------- Datenzugriff ---------- */
/* eigenes Wort speichern; dasselbe Wort mit derselben Bedeutung nicht zweimal */
function wortAnlegen(o){
  const fr = unify(o.fr);
  const da = S.own.find(x=>x.fr.toLowerCase() === fr.toLowerCase() && x.de.toLowerCase() === o.de.toLowerCase());
  if(da) return da;
  const artikel = ((fr.match(/^(le |la |l'|les |un |une )/i) || [""])[0]).trim().toLowerCase();
  const neu = { id:"own"+Date.now().toString(36), fr, w:fr.replace(/^(le |la |l'|les |un |une )/i, ""), de:o.de,
    pos: o.pos || (artikel ? "nom" : /^(se |s')/.test(fr) || (/(er|ir|re)$/.test(fr) && /^[a-zäöüß ]+n\b/.test(o.de)) ? "verbe" : "expr"),
    g: o.g || (/^(la|une)$/.test(artikel) ? "f" : /^(le|un)$/.test(artikel) ? "m" : null),
    pl:null, fem:null, lvl:"A2", topic:"Eigene Wörter", ex:o.ex || "", exDe:"", note:null };
  S.own.push(neu); save();
  return neu;
}
function allVocabIds(){ return window.DATA.vocab.map(v=>v.id).concat(S.own.map(o=>o.id)); }
function vocabById(id){ return window.DATA.vocabIndex[id] || S.own.find(o=>o.id===id) || null; }
function levelRank(l){ return { A1:1, A2:2, B1:3, B2:4 }[l] || 2; }
function userRank(){ return Math.ceil(overallLevel()); }

/* ---------- Zielbild ---------- */
const GOAL = {
  Wortschatz: { label:"Wörter sicher im Kopf", target:700, unit:"Wörter",
                get(){ return srs.known(allVocabIds(), 7).length; } },
  Grammatik:  { label:"Grammatikthemen gemeistert", target:22, unit:"Lektionen",
                get(){ return window.DATA.grammar.filter(g => (S.grammar[g.id]||{}).mastery >= .75).length; } },
  Hören:      { label:"Hörtexte verstanden", target:14, unit:"Dialoge",
                get(){ return Object.values(S.listening).filter(x=>x.done).length; } },
  Lesen:      { label:"Lesetexte bearbeitet", target:12, unit:"Texte",
                get(){ return Object.values(S.texts).filter(x=>x.done).length; } },
  Schreiben:  { label:"Schreibaufgaben geschrieben", target:60, unit:"Aufgaben",
                get(){ return S.writing.count || 0; } },
  Sprechen:   { label:"Gespräche geführt", target:10, unit:"Rollenspiele",
                get(){ return Object.values(S.roleplays).filter(x=>x.done).length; } }
};
function goalProgress(){
  let have=0, need=0;
  const rows = SKILLS.map(s=>{
    const g = GOAL[s]; const v = Math.min(g.get(), g.target);
    have += v/g.target; need += 1;
    return { skill:s, label:g.label, unit:g.unit, have:g.get(), target:g.target, pct: clamp(v/g.target,0,1) };
  });
  return { rows, pct: clamp(have/need, 0, 1) };
}
function etaDays(){
  const gp = goalProgress();
  const remaining = 1 - gp.pct;
  if(remaining <= 0) return 0;
  const days = Object.keys(S.streak.days).length || 1;
  const perDay = gp.pct / Math.max(days, 1);
  if(perDay <= 0.0005) return null;
  return Math.ceil(remaining / perDay);
}

window.NC = {
  $, $$, el, esc, clamp, shuffle, sample, pick, today, addDays, daysBetween, deDate, plural,
  get S(){ return S; }, load, save, saveNow, reset, get storageOK(){ return storageOK; },
  unify, stripPunct, deacc, lev, check, charDiff, verdictOK, verdictPartial,
  srs, SKILLS, logAnswer, accuracy, coverage, skillScore, weakestSkills, overallLevel, levelLabel,
  saveStill, fill, KEY, ENTWUERFE,
  vorname, anrede,
  futter, LECKERLI, leckerliById, nachgeholtAm, EXTRAS, SACHEN, PLAETZE, SALON, sacheById, sacheFrei, sacheWeg, outfit, zsuzsiSatz, DOSE_MAX,
  touchDay, currentStreak, minutesToday, streakAlive, activity,
  speech, dict, ai, remind,
  BLOCK_DEFS, buildPlan, planProgress, finishBlock,
  allVocabIds, vocabById, wortAnlegen, levelRank, userRank, GOAL, goalProgress, etaDays
};
})();
