/* Zsuzsi – Wörterbuch: jedes Wort in Texten und Dialogen antippen.
   Kennt Wortschatz, alle Verbformen, die Worthilfen des Textes und die Grundwörter aus data/grundwoerter.js. */
(function(){
"use strict";
const NC = window.NC;

const WORT = /(?:aujourd['’]hui|quelqu['’]un|[A-Za-zÀ-ÖØ-öø-ÿŒœ]+['’]|[A-Za-zÀ-ÖØ-öø-ÿŒœ]+(?:-[A-Za-zÀ-ÖØ-öø-ÿŒœ]+)*)/gi;
function klein(s){ return NC.unify(s).toLowerCase(); }
function woerter(s){ return (String(s).match(WORT) || []).map(klein); }

/* ---------- Formen bilden (grosszuegig: hier wird nur nachgeschlagen, nicht unterrichtet) ---------- */
function mehrzahl(w){ return /[sxz]$/.test(w) ? w : /al$/.test(w) && !/^(bal|festival|carnaval)$/.test(w) ? w.slice(0, -2) + "aux" : /(eau|eu)$/.test(w) ? w + "x" : w + "s"; }
function partizip(p){ return [p, p + "e", mehrzahl(p), p + "es"]; }
const mit = (stamm, endungen)=>endungen.split(" ").map(e=>stamm + e);
function erFormen(inf){
  const r = inf.slice(0, -2);
  const weich = /g$/.test(r) ? r + "e" : /c$/.test(r) ? r.slice(0, -1) + "ç" : r;   /* mangeons, commençons */
  const stark = [r];
  if(/y$/.test(r)) stark.push(r.slice(0, -1) + "i");                                 /* nettoie */
  if(/[eé]([^aeiouyéèê]|[bcdfgptv][rl]|gn|gu|qu)$/.test(r)) stark.push(r.replace(/[eé]([^eé]*)$/, "è$1"));   /* préfère, achète */
  if(/e[lt]$/.test(r)) stark.push(r + r.slice(-1));                                  /* appelle, jette */
  let f = mit(weich, "ons ais ait aient ant ai as a âmes âtes").concat(mit(r, "ez ions iez èrent"), partizip(r + "é"));
  stark.forEach(x=>{ f = f.concat(mit(x, "e es ent erai eras era erons erez eront erais erait erions eriez eraient")); });
  return f;
}
const UIRE = "uis uit uisons uisez uisent uisais uisait uisions uisiez uisaient uise uises uisant uirai uiras uira uirons uirez uiront uirais uirait uiraient uite uits uites";
const CLURE = "us ut uons uez uent uais uait uaient u ue ues";
const INDRE = "ins int ignons ignez ignent ignais ignait ignaient igne ignes ignant indrai indra indront indrait inte ints intes";
/* Verben ohne eigene Tabelle folgen einem Verb mit Tabelle: comprendre wie prendre, guérir wie finir */
const VORBILD = [ [/mentir$/, "sentir", "sen"], [/cueillir$/, "ouvrir", "ouvr"], [/aître$/, "connaître", "conn"], [/scrire$/, "écrire", "éc"], [/dre$/, "vendre", "ven"], [/ir$/, "finir", "fin"] ];
function verbFormen(inf, tabellen){
  if(tabellen[inf]) return tabellen[inf];
  if(/er$/.test(inf)) return erFormen(inf);
  if(/uire$/.test(inf)) return mit(inf.slice(0, -4), UIRE);
  if(/clure$/.test(inf)) return mit(inf.slice(0, -3), CLURE);
  if(/[aeo]indre$/.test(inf)) return mit(inf.slice(0, -5), INDRE);
  const basis = Object.keys(tabellen).filter(b=>b.length > 3 && inf.endsWith(b)).sort((a, b)=>b.length - a.length)[0];
  if(basis) return tabellen[basis].map(f=>inf.slice(0, -basis.length) + f);
  const v = VORBILD.find(x=>x[0].test(inf));
  if(!v) return [];
  const neu = inf.slice(0, inf.length - (v[1].length - v[2].length));
  return tabellen[v[1]].map(f=>neu + f.slice(v[2].length));
}

/* ---------- Verzeichnis: Form -> Einträge; entsteht erst beim ersten Antippen ---------- */
let formen = null, wendungen = null, tabellen = null;
function ohneSe(fr){ return klein(fr).replace(/^(se |s')/, ""); }
function eintragen(form, e){
  form = klein(form);
  const l = formen.get(form);
  if(!l) formen.set(form, [e]);
  else if(l.indexOf(e) < 0){ if(/^(être|avoir)$/.test(e.fr)) l.unshift(e); else l.push(e); }   /* suis: erst être, dann suivre */
  e.f.push(form);
}
function wortformen(v){
  const w = klein(v.w || v.fr).replace(/^(le |la |l'|les |un |une )/, "");
  if(v.pos === "verbe"){ const inf = ohneSe(v.fr); return [inf].concat(verbFormen(inf, tabellen)); }
  if(v.pos === "adj"){ const fem = v.fem || w; return [w, mehrzahl(w), klein(fem), mehrzahl(klein(fem))]; }
  if(v.pos === "nom") return [w, v.pl ? klein(v.pl) : mehrzahl(w)];
  return [klein(v.fr)];
}
function aufbauen(){
  if(formen) return;
  formen = new Map(); wendungen = new Map(); tabellen = {};
  const D = window.DATA;
  D.verbs.forEach(v=>{
    let f = partizip(v.pp).concat(v.ger || []);
    ["present","imparfait","futur","cond","subj","passeSimple","imperatif"].forEach(t=>{ f = f.concat((v[t] || []).filter(Boolean)); });
    /* s'asseoir und se lever stehen mit Pronomen in der Tabelle: nur das Verb selbst zaehlt */
    tabellen[ohneSe(v.inf)] = f.map(x=>ohneSe(x).split(/[ /]/)[0].replace(/-.*$/, "")).filter(Boolean);
  });
  const zeilen = (art)=>window.GRUNDWOERTER[art].split(/[|\n]/).map(z=>{
    const k = z.indexOf("="), [fr, fem] = z.slice(0, k).split("/");
    return { fr, fem, de:z.slice(k + 1), pos:art };
  });
  const vokabeln = new Set(D.vocab.map(v=>klein(v.fr)));
  zeilen("klein").concat(D.vocab, ["nom", "verbe", "adj"].flatMap(zeilen).filter(v=>!vokabeln.has(klein(v.fr)))).forEach(v=>{
    const e = { fr:v.fr, de:v.de, id:v.id, pos:v.pos, merkbar:v.pos !== "klein", f:[] };
    wortformen(v).forEach(f=>{
      const t = woerter(f);
      if(t.length === 1) eintragen(t[0], e);
      else if(t.length){ const l = wendungen.get(t[0]) || []; l.push({ t, e }); wendungen.set(t[0], l); }
    });
  });
  D.verbs.forEach(v=>{
    const inf = ohneSe(v.inf);
    if((formen.get(inf) || []).some(e=>e.id && ohneSe(e.fr) === inf)) return;   /* steht schon mit Vokabelkarte drin */
    const e = { fr:v.inf, de:v.de, pos:"verbe", merkbar:true, f:[] };
    [inf].concat(tabellen[inf]).forEach(f=>eintragen(f, e));
  });
}
function nachschlagen(wort){
  aufbauen();
  const w = klein(wort);
  let l = formen.get(w);
  if(!l && w.indexOf("-") > 0) l = [].concat(...w.split("-").map(t=>formen.get(t) || []));
  if(!l || !l.length){   /* Etat statt État, A statt À */
    const roh = NC.deacc(w);
    for(const [f, e] of formen) if(NC.deacc(f) === roh){ l = e; break; }
  }
  return l || [];
}
/* längste feste Wendung, die das Wort an Stelle i enthält */
function wendungBei(tokens, i){
  aufbauen();
  let best = null;
  for(let s = Math.max(0, i - 5); s <= i; s++){
    (wendungen.get(tokens[s]) || []).forEach(p=>{
      if(s + p.t.length > i && p.t.every((x, k)=>tokens[s + k] === x) && (!best || p.t.length > best.t.length)) best = p;
    });
  }
  return best && best.e;
}

/* ---------- Worthilfen des Textes im Text finden ---------- */
/* alle Formen, die zum selben Wort gehören: réfléchir -> réfléchi, réfléchissait … */
function verwandte(w){
  const s = new Set([w, mehrzahl(w), w + "e", w + "es"]);
  (formen.get(w) || []).forEach(e=>e.f.forEach(f=>s.add(f)));
  if(/(er|ir|re)$/.test(w)) verbFormen(w, tabellen).forEach(f=>s.add(f));
  return s;
}
/* gibt je Wort des Absatzes die passende Hilfe zurück: { stelle: hilfe } */
function hilfenFinden(tokens, gloss){
  aufbauen();
  const treffer = {};
  (gloss || []).slice().sort((a, b)=>b.fr.length - a.fr.length).forEach(g=>{
    const teile = woerter(g.fr);
    while(teile.length > 1 && /^(le|la|l'|les|un|une|des|du|se|s'|de|d')$/.test(teile[0])) teile.shift();
    if(!teile.length) return;
    const moeglich = teile.map(verwandte);
    let gefunden = false;
    for(let s = 0; s < tokens.length; s++){
      const stellen = []; let p = s;
      for(const m of moeglich){
        while(p < tokens.length && p <= (stellen.length ? stellen[stellen.length - 1] + 2 : s) && !m.has(tokens[p])) p++;
        if(p >= tokens.length || !m.has(tokens[p])) break;
        stellen.push(p++);
      }
      if(stellen.length === moeglich.length && stellen[0] === s){ gefunden = true; stellen.forEach(k=>{ if(!treffer[k]) treffer[k] = g; }); }
    }
    if(gefunden || teile.length === 1) return;
    /* Wendung steht umgestellt im Text: wenigstens das tragende Wort markieren */
    const kern = teile.filter(t=>!(formen.get(t) || []).some(e=>!e.merkbar)).reduce((a, b)=>b.length > a.length ? b : a, "");
    if(kern.length < 5) return;
    const f = verwandte(kern);
    tokens.forEach((t, k)=>{ if(f.has(t) && !treffer[k]) treffer[k] = g; });
  });
  return treffer;
}

/* ---------- Text zum Antippen ---------- */
function antippbar(text, gloss){
  const el = NC.el, out = document.createDocumentFragment();
  /* satzweise, damit ein gemerktes Wort seinen Satz als Beispiel mitbekommt */
  (String(text).match(/[^.!?…]+[.!?…]*[\s»"”]*/g) || [text]).forEach(satz=>{
    const s = el("span", { class:"satz" });
    const hilfen = hilfenFinden(woerter(satz), gloss);
    let ab = 0, k = 0;
    satz.replace(WORT, (w, pos)=>{
      if(pos > ab) s.appendChild(document.createTextNode(satz.slice(ab, pos)));
      const g = hilfen[k++];
      const n = el("span", g ? { class:"w gw", role:"button", tabindex:"0", text:w } : { class:"w", text:w });
      if(g) n._hilfe = g;
      s.appendChild(n); ab = pos + w.length;
      return w;
    });
    if(ab < satz.length) s.appendChild(document.createTextNode(satz.slice(ab)));
    out.appendChild(s);
  });
  return out;
}
function lauschen(kasten){
  function auf(e){
    const n = e.target.closest && e.target.closest(".w");
    if(n && String(window.getSelection && window.getSelection()).length < 2){ e.preventDefault(); zeigen(n); }
  }
  kasten.addEventListener("click", auf);
  kasten.addEventListener("keydown", e=>{ if(e.key === "Enter" || e.key === " ") auf(e); });
  return kasten;
}
function zeigen(n){
  const UI = window.UI, el = NC.el, S = NC.S;
  const satzEl = n.closest(".satz"), satz = satzEl.textContent.trim();
  const alle = Array.from(satzEl.querySelectorAll(".w"));
  const wendung = wendungBei(alle.map(x=>klein(x.textContent)), alle.indexOf(n));
  const liste = [];
  if(n._hilfe){
    const { fr, de } = n._hilfe, karte = window.DATA.vocab.find(v=>klein(v.fr) === klein(fr)) || {};
    liste.push({ fr, de, id:karte.id, merkbar:true });
  }
  if(wendung) liste.push(wendung);
  nachschlagen(n.textContent).forEach(e=>{ if(!liste.some(x=>klein(x.fr) === klein(e.fr))) liste.push(e); });

  const kinder = [];
  if(NC.speech.available()) kinder.push(UI.hearRow(n.textContent.replace(/['’]$/, "")));
  liste.slice(0, 4).forEach(e=>{
    kinder.push(el("div", { class:"card flat" }, [
      el("p", { class:"fr", style:"font-size:1.1rem", text:e.fr }),
      el("p", { text:e.de }),
      e.merkbar ? merkKnopf(e) : null
    ]));
  });
  if(!liste.length){
    const de = el("input", { type:"text", placeholder:"Bedeutung auf Deutsch", "aria-label":"Bedeutung auf Deutsch" });
    const knopf = UI.btn("Zu meinen Wörtern", { cls:"btn primary", icon:"plus", onclick:()=>{
      if(!de.value.trim()){ de.focus(); return; }
      NC.wortAnlegen({ fr:n.textContent, de:de.value.trim(), ex:satz });
      knopf.replaceWith(el("span", { class:"chip a", text:"gemerkt" }));
    }});
    const name = /^[A-ZÀ-Þ]/.test(n.textContent) && alle.indexOf(n) > 0;
    kinder.push(el("p", { class:"small muted", text: name ? "Vermutlich ein Eigenname." : "Das Wort steht nicht in meinem Wörterbuch. Schlag es nach und trag die Bedeutung ein, dann frage ich es dich ab." }));
    if(!name) kinder.push(
      de, el("div", { class:"row" }, [ knopf ]));
  }
  UI.sheet(n.textContent, kinder, { noFocus:true });

  function merkKnopf(e){
    const da = e.id ? S.srs[e.id] : S.own.some(o=>klein(o.fr) === klein(e.fr));
    const fertig = ()=>el("span", { class:"chip a", text:"liegt auf deinem Stapel" });
    if(da) return el("div", { style:"margin-top:8px" }, [ fertig() ]);
    const b = UI.btn("Auf meinen Stapel", { cls:"btn sm", icon:"plus", onclick:()=>{
      if(e.id) { NC.srs.ensure(e.id); NC.save(); } else NC.wortAnlegen({ fr:e.fr, de:e.de, pos:e.pos, ex:satz });
      b.replaceWith(fertig());
    }});
    return el("div", { style:"margin-top:8px" }, [ b ]);
  }
}

window.WOERTERBUCH = { antippbar, lauschen, nachschlagen, wendungBei, hilfenFinden, woerter };
})();
