/* Zsuzsi – Textkorrektur: eigene Prüfung ohne Internet, dazu Grammatik über LanguageTool */
(function(){
"use strict";
const NC = window.NC;

/* ---------- Offline-Textpruefung ----------
   Lernt ihr Woerterbuch aus allen franzoesischen Saetzen der App und findet
   sicher: fehlende oder falsche Akzente, kleine Satzanfaenge, gross
   geschriebene Wochentage und Monate, fehlende Apostrophe (je ai -> j'ai),
   nicht verschmolzene Artikel (à le -> au) und fehlende Satzzeichen.
   Grammatik und Wortwahl beurteilt sie bewusst nicht. */
let LEX = null;
/* Vergleichsschluessel: ohne Akzente, Ligaturen aufgeloest (sœur = soeur) */
function schluessel(w){ return NC.deacc(String(w).replace(/œ/g,"oe").replace(/æ/g,"ae")); }
function lexikon(){
  if(LEX) return LEX;
  const D = window.DATA;
  const saetze = [];
  const add = (x)=>{ if(typeof x === "string") saetze.push(x); else if(Array.isArray(x)) x.forEach(add); };
  (D.vocab||[]).forEach(v=>{ add(v.fr); add(v.w); add(v.pl); add(v.fem); add(v.ex); });
  (D.verbs||[]).forEach(v=>{ add(v.inf); add(v.pp); add(v.ger);
    ["present","imparfait","futur","cond","subj","passeSimple","imperatif"].forEach(k=>add(v[k])); });
  (D.grammar||[]).forEach(g=>{ (g.examples||[]).forEach(e=>add(e.fr)); (g.exercises||[]).forEach(e=>add(e.a)); });
  (D.texts||[]).forEach(t=>add(t.body));
  (D.listening||[]).forEach(d=>(d.lines||[]).forEach(l=>add(l.fr)));
  (D.roleplays||[]).forEach(r=>(r.steps||[]).forEach(s=>{ [].concat(s.partner || []).forEach(p=>add(p.fr)); add(s.suggestions); }));
  (D.phrases||[]).forEach(p=>add(p.right));
  const formen = new Set();
  const ohne = {};
  const nomen = new Set();
  saetze.forEach(s=>{
    String(s).toLowerCase().replace(/[’]/g,"'").split(/[^a-zàâäçéèêëîïôöùûüÿœæ]+/).forEach(w=>{
      if(!w) return;
      formen.add(w);
      const d = schluessel(w);
      (ohne[d] = ohne[d] || new Set()).add(w);
    });
  });
  const ENDUNGEN = ["e","es","ent","ons","ez","é","ée","és","ées","ais","ait","aient","ions","iez","ant",
                    "erai","eras","era","erons","erez","eront","erais","erait","erions","eriez","eraient"];
  const akz = (w)=>{ let n = 0; const d = NC.deacc(w); for(let i=0;i<w.length;i++) if(w[i] !== d[i]) n++; return n; };
  /* Erzeugte Form nur aufnehmen, wenn sie keine bekannte, staerker akzentuierte
     Schreibung verdeckt (achete neben achète bleibt draussen, mangé kommt rein). */
  const neu = (w)=>{
    if(formen.has(w)) return;
    const d = schluessel(w);
    const da = ohne[d];
    if(da && Array.from(da).some(x=>x !== w && akz(x) >= akz(w))) return;
    formen.add(w); (ohne[d] = ohne[d] || new Set()).add(w);
  };
  Array.from(formen).forEach(w=>{
    if(w.length > 3 && /er$/.test(w)){
      let st = w.slice(0, -2);
      ENDUNGEN.forEach(e=>{
        /* manger -> mangeons, commencer -> commençons */
        let stamm = st;
        if(/^[oa]/.test(e) && /g$/.test(st)) stamm = st + "e";
        if(/^[oa]/.test(e) && /c$/.test(st)) stamm = st.slice(0,-1) + "ç";
        neu(stamm + e);
      });
    }
    if(/é$/.test(w)){ neu(w+"e"); neu(w+"s"); neu(w+"es"); }
  });
  /* Was in den Beispielsaetzen nach un/une/des/du/au steht, ist ein Nomen oder Adjektiv */
  saetze.forEach(s=>{
    const re2 = /\b(?:un|une|des|du|au|aux)\s+([a-zàâäçéèêëîïôöùûüÿœæ]+)/gi;
    let mm;
    while((mm = re2.exec(String(s)))) nomen.add(mm[1].toLowerCase());
  });
  (D.vocab||[]).forEach(v=>{ if(v.pos === "nom"){ const w = String(v.w||"").toLowerCase(); if(w && w.indexOf(" ") < 0) nomen.add(w); if(v.pl) nomen.add(String(v.pl).toLowerCase()); } });
  LEX = { formen, ohne, nomen };
  return LEX;
}

const TAGE = ["lundi","mardi","mercredi","jeudi","vendredi","samedi","dimanche",
  "janvier","février","mars","avril","mai","juin","juillet","août","septembre","octobre","novembre","décembre"];
const STUMM_H = ["habit","homme","heure","hiver","hôtel","hotel","histoire","hôpital","hopital","huile","herbe","hier",
  "honnête","honnete","horrible","humeur","humain","hésit","hesit","heureu","hommage","horaire","hôte","humour","hygiène","hypoth","hébert","héberg"];
const KEIN_ELISION = ["onze","onzième","oui","ouate","yaourt","yoga","yéyé","uhlan"];
const ELIDIERT = { je:"j'", me:"m'", te:"t'", se:"s'", le:"l'", la:"l'", ne:"n'", de:"d'", que:"qu'" };

function pruefeText(roh){
  const L = lexikon();
  const text = String(roh).replace(/[’]/g, "'");
  const funde = [];
  const re = /[A-Za-zÀ-ÖØ-öø-ÿœŒæÆ]+/g;
  const toks = [];
  let m;
  while((m = re.exec(text))) toks.push({ w:m[0], i:m.index, e:m.index + m[0].length });
  const istVokal = (w)=>/^[aeiouyàâäéèêëîïôöûùü]/i.test(w);
  const stummH = (w)=>{ const l = w.toLowerCase(); return /^h/.test(l) && STUMM_H.some(p=>l.indexOf(p) === 0); };
  const davor = (t)=>text.slice(0, t.i).replace(/\s+$/, "");

  toks.forEach((t, k)=>{
    const low = t.w.toLowerCase();
    const vorher = davor(t);
    const satzAnfang = vorher === "" || /[.!?…]$/.test(vorher);

    /* 1) Satzanfang gross */
    if(satzAnfang && t.w[0] === t.w[0].toLowerCase() && t.w[0] !== t.w[0].toUpperCase()){
      funde.push({ i:t.i, e:t.e, art:"Großschreibung", falsch:t.w, richtig:t.w[0].toUpperCase()+t.w.slice(1),
                   warum:"Jeder Satz beginnt mit einem Großbuchstaben." });
      return;
    }
    /* 2) Wochentage und Monate klein */
    if(!satzAnfang && t.w[0] !== t.w[0].toLowerCase() && TAGE.indexOf(low) >= 0){
      funde.push({ i:t.i, e:t.e, art:"Kleinschreibung", falsch:t.w, richtig:low,
                   warum:"Wochentage und Monate schreibt man im Französischen klein." });
      return;
    }
    /* 3) Akzente: unbekannte Form, aber mit Akzenten ein bekanntes Wort */
    if(low.length >= 2 && !L.formen.has(low)){
      const key = schluessel(low);
      let kand = L.ohne[key] ? Array.from(L.ohne[key]) : [];
      /* Einzahl/Mehrzahl: crêpes bekannt, crepe geschrieben -> crêpe */
      if(!kand.length && L.ohne[key+"s"]) kand = Array.from(L.ohne[key+"s"]).filter(x=>/s$/.test(x)).map(x=>x.slice(0,-1));
      if(!kand.length && /s$/.test(key) && L.ohne[key.slice(0,-1)]) kand = Array.from(L.ohne[key.slice(0,-1)]).map(x=>x+"s");
      kand = new Set(kand);
      if(kand && kand.size){
        /* Hat sie selbst Akzente gesetzt, melden wir nur, wenn das Woerterbuch eine
           mindestens ebenso akzentuierte Schreibung kennt. Sonst kennt es das Wort
           schlicht nicht (z. B. ein seltenes Partizip) – dann lieber schweigen. */
        const akzN = (w)=>{ const d = NC.deacc(w); let n = 0; for(let q=0;q<w.length;q++) if(w[q] !== d[q]) n++; return n; };
        const eigene = akzN(low);
        const lig = (w)=>(w.match(/[œæ]/g)||[]).length;
        let vorschlag = Array.from(kand).filter(x=>x !== low && (akzN(x) + lig(x)) >= eigene && (akzN(x) + lig(x)) > 0);
        /* Nach avoir/être steht das Partizip: nous avons achete -> acheté */
        const vor = toks[k-1] ? toks[k-1].w.toLowerCase() : "";
        if(vorschlag.length > 1 && /^(ai|as|a|avons|avez|ont|suis|es|est|sommes|êtes|etes|sont|été|ete|avait|avais|étais|était|etait)$/.test(vor)){
          const pz = vorschlag.filter(x=>/é(e|s|es)?$/.test(x));
          if(pz.length === 1) vorschlag = pz;
        }
        vorschlag = vorschlag.slice(0, 3);
        if(vorschlag.length){
          const gross = t.w[0] !== t.w[0].toLowerCase();
          vorschlag = vorschlag.map(x=>gross ? x[0].toUpperCase()+x.slice(1) : x);
          const hatteAkzent = NC.deacc(low) !== low;
          const nurLigatur = vorschlag.every(x=>/[œæ]/.test(x) && x.replace(/œ/g,"oe").replace(/æ/g,"ae") === low);
          if(nurLigatur){
            funde.push({ i:t.i, e:t.e, art:"Schreibweise", falsch:t.w, richtig:vorschlag.join(" oder "),
                         warum:"o und e werden hier zu œ verbunden. Du findest œ in der Zeichenleiste unter dem Textfeld." });
            return;
          }
          funde.push({ i:t.i, e:t.e, art: hatteAkzent ? "Akzent falsch" : "Akzent fehlt", falsch:t.w,
                       richtig: vorschlag.join(" oder "),
                       warum: hatteAkzent ? "Der Akzent sitzt falsch oder zeigt in die falsche Richtung."
                                          : "Ohne Akzent ist das ein Rechtschreibfehler – in der Prüfung zählt er voll." });
        }
      }
    }
    /* 4) Apostroph-Pflicht */
    const n = toks[k+1];
    if(n && /^\s+$/.test(text.slice(t.e, n.i))){
      const nl = n.w.toLowerCase();
      const zeichenDavor = text[t.i-1] || " ";
      if(zeichenDavor !== "-" && zeichenDavor !== "'"){
        if(ELIDIERT[low] && (istVokal(nl) || stummH(nl)) && KEIN_ELISION.indexOf(nl) < 0
           && !(low === "la" && nl === "une")){
          const richtig = (t.w[0] !== low[0] ? ELIDIERT[low][0].toUpperCase()+ELIDIERT[low].slice(1) : ELIDIERT[low]) + n.w;
          funde.push({ i:t.i, e:n.e, art:"Apostroph", falsch:t.w+" "+n.w, richtig,
                       warum:"Vor Vokal oder stummem h fällt das e bzw. a weg und wird zum Apostroph." });
        }else if(low === "ce" && /^(est|était|etait)$/.test(nl)){
          funde.push({ i:t.i, e:n.e, art:"Apostroph", falsch:t.w+" "+n.w, richtig:(t.w[0]==="C"?"C'":"c'")+n.w,
                       warum:"ce + est wird immer zu c'est." });
        }else if(low === "si" && /^ils?$/.test(nl)){
          funde.push({ i:t.i, e:n.e, art:"Apostroph", falsch:t.w+" "+n.w, richtig:(t.w[0]==="S"?"S'":"s'")+n.w,
                       warum:"si + il wird zu s'il (aber: si elle bleibt)." });
        }
        /* 5) à le / de le vor einem Nomen */
        const nn = toks[k+2];
        if((low === "à" || low === "de") && (nl === "le" || nl === "les") && nn && L.nomen.has(nn.w.toLowerCase())
           && /^\s+$/.test(text.slice(n.e, nn.i))){
          const ziel = low === "de" ? (nl === "le" ? "du" : "des") : (nl === "le" ? "au" : "aux");
          funde.push({ i:t.i, e:n.e, art:"Verschmelzung", falsch:t.w+" "+n.w, richtig:ziel,
                       warum:low+" + "+nl+" verschmilzt immer zu "+ziel+"." });
        }
      }
    }
  });

  /* 6) Satzzeichen am Ende der letzten echten Satzzeile
        (Gruss und Unterschrift unter einem Brief brauchen keinen Punkt) */
  const zeilen = text.replace(/\s+$/, "").split("\n");
  for(let z = zeilen.length - 1; z >= 0; z--){
    const zl = zeilen[z].trim();
    if(!zl) continue;
    const wz = zl.split(/\s+/).length;
    if(wz < 3 || /,$/.test(zl) || (wz <= 4 && zl.indexOf(",") >= 0)) continue;   /* Gruss, Unterschrift */
    if(!/[.!?…»"]$/.test(zl)){
      const bis = text.split("\n").slice(0, z).join("\n").length + (z ? 1 : 0) + zeilen[z].replace(/\s+$/, "").length;
      funde.push({ i:bis, e:bis, art:"Satzzeichen", falsch:"…"+zl.slice(-14), richtig:"…"+zl.slice(-14)+".",
                   warum:"Dieser Satz braucht am Ende noch einen Punkt." , zeile:z });
    }
    break;
  }
  /* doppelte Meldungen an derselben Stelle zusammenfassen */
  const gesehen = {};
  return funde.filter(f=>{ const key = f.i+":"+f.art; if(gesehen[key]) return false; gesehen[key] = 1; return true; })
              .sort((a,b)=>a.i-b.i);
}

/* ---------- Grammatik: LanguageTool ----------
   Kostenloser, offener Dienst (languagetool.org), ohne Anmeldung. Er findet auch
   Grammatik, Angleichung und Verwechslungen. Ohne Internet bleibt die eigene Pruefung. */
const LT_ART = {
  misspelling:"Rechtschreibung", grammar:"Grammatik", typographical:"Zeichensetzung",
  duplication:"Doppeltes Wort", inconsistency:"Uneinheitlich", style:"Stil", whitespace:"Leerzeichen"
};
const LT_WARUM = {
  "Rechtschreibung":"So schreibt man das Wort nicht.",
  "Grammatik":"Hier passt die Grammatik nicht – meist Angleichung, Zeitform oder Wortstellung.",
  "Angleichung":"Artikel, Adjektiv, Partizip und Verb müssen in Geschlecht und Zahl zusammenpassen.",
  "Verwechslung":"Diese Wörter klingen gleich, werden aber anders geschrieben (z. B. a/à, ou/où, ces/ses).",
  "Zeichensetzung":"Hier stimmt ein Satzzeichen oder Apostroph nicht.",
  "Groß-/Kleinschreibung":"Hier stimmt die Groß- oder Kleinschreibung nicht.",
  "Doppeltes Wort":"Dieses Wort steht doppelt da.",
  "Uneinheitlich":"Das ist im Text unterschiedlich geschrieben.",
  "Stil":"Kein Fehler, aber so klingt es natürlicher."
};
function ltArt(m){
  const id = String((m.rule && m.rule.id) || ""), kat = String((m.rule && m.rule.category && m.rule.category.id) || "");
  if(/ACCORD|AGREEMENT|GENRE|PLURIEL|SINGULIER|^D_N$/i.test(id + " " + kat)) return "Angleichung";
  if(kat === "CONFUSED_WORDS" || /HOMOPHON|CONFUSION/i.test(id + kat)) return "Verwechslung";
  if(kat === "CASING") return "Groß-/Kleinschreibung";
  if(kat === "PUNCTUATION") return "Zeichensetzung";
  return LT_ART[(m.rule && m.rule.issueType) || ""] || (kat === "TYPOS" ? "Rechtschreibung" : "Grammatik");
}
async function grammatik(text){
  const ctrl = typeof AbortController !== "undefined" ? new AbortController() : null;
  const t = setTimeout(()=>ctrl && ctrl.abort(), 12000);
  try{
    const body = new URLSearchParams({ text, language:"fr", motherTongue:"de" });
    const r = await fetch("https://api.languagetool.org/v2/check", { method:"POST", body, signal: ctrl ? ctrl.signal : undefined,
      headers:{ "Content-Type":"application/x-www-form-urlencoded", "Accept":"application/json" } });
    if(!r.ok) throw new Error("HTTP " + r.status);
    const j = await r.json();
    const out = [];
    (j.matches || []).forEach(m=>{
      const typ = (m.rule && m.rule.issueType) || "";
      const id = String((m.rule && m.rule.id) || "");
      const kat = String((m.rule && m.rule.category && m.rule.category.id) || "");
      /* Leerzeichen vor : ; ! ? (franzoesische Typografie) lenkt nur ab */
      if(typ === "whitespace" || /WHITESPACE|ESPACE|SPACE/i.test(id) || (kat === "TYPOGRAPHY" && /espace/i.test(m.message || ""))) return;
      const falsch = text.slice(m.offset, m.offset + m.length);
      /* Namen mitten im Satz nicht als Tippfehler melden */
      const vorher = text.slice(0, m.offset).replace(/\s+$/, "");
      if(typ === "misspelling" && /^[A-ZÀ-Ý]/.test(falsch) && vorher && !/[.!?…:]$/.test(vorher)) return;
      /* der Vorschlag, der am naechsten an ihrem Text bleibt, zuerst (les fleur -> les fleurs, nicht la fleur) */
      const vorschlaege = (m.replacements || []).slice(0, 5).map((x, i)=>({ v:x.value, i, d:NC.lev(x.value, falsch) }))
        .filter(x=>x.v !== falsch).sort((a, b)=>a.d - b.d || a.i - b.i).map(x=>x.v).slice(0, 3);
      const art = ltArt(m);
      out.push({ i:m.offset, e:m.offset + m.length, art, falsch, richtig: vorschlaege.join(" oder "),
                 erster: vorschlaege[0], warum: LT_WARUM[art] || "", hinweis: m.message || "",
                 anwenden: !!vorschlaege.length && art !== "Stil", quelle:"lt" });
    });
    return out;
  }finally{ clearTimeout(t); }
}
/* Eigene Funde + Grammatik zusammenfuehren und daraus die korrigierte Fassung bauen */
function eigeneFunde(txt){
  return pruefeText(txt).map(f=>Object.assign({}, f, {
    erster: f.art === "Satzzeichen" ? "." : f.richtig.split(" oder ")[0],
    anwenden:true, quelle:"eigen", einfuegen: f.art === "Satzzeichen" }));
}
function anwenden(txt, funde){
  let neu = "", pos = 0, n = 0;
  funde.forEach(f=>{
    if(!f.anwenden || f.i < pos || f.erster == null) return;
    neu += txt.slice(pos, f.i) + (f.einfuegen ? txt.slice(f.i, f.e) + f.erster : f.erster);
    pos = f.e; n++;
  });
  return { text: neu + txt.slice(pos), n };
}
/* Wortweiser Vergleich: was ist in der neuen Fassung anders? */
function wortDiff(alt, neu){
  const A = alt.split(/(\s+)/), B = neu.split(/(\s+)/);
  const m = A.length, n = B.length;
  const L = Array.from({ length:m + 1 }, ()=>new Array(n + 1).fill(0));
  for(let i = m - 1; i >= 0; i--) for(let j = n - 1; j >= 0; j--)
    L[i][j] = A[i] === B[j] ? L[i+1][j+1] + 1 : Math.max(L[i+1][j], L[i][j+1]);
  const teile = []; let i = 0, j = 0;
  while(j < n){
    if(i < m && A[i] === B[j]){ teile.push({ t:B[j] }); i++; j++; }
    else if(i < m && L[i+1][j] >= L[i][j+1]) i++;
    else{ teile.push({ t:B[j], neu: /\S/.test(B[j]) }); j++; }
  }
  return teile;
}
function gesamtKorrektur(txt, lt){
  const eigene = eigeneFunde(txt);
  const alle = eigene.slice();
  (lt || []).forEach(m=>{
    const ueberlappt = alle.some(f=> f.einfuegen ? (m.i <= f.i && f.i <= m.e && m.e === f.i)
                                                 : (m.i < f.e && f.i < m.e));
    if(!ueberlappt) alle.push(m);
  });
  alle.sort((a,b)=>a.i - b.i || a.e - b.e);
  /* erst alles anwenden, dann die eigene Pruefung so lange wiederholen, bis nichts mehr kommt
     (z. B. "je ai" -> "Je ai" -> "J'ai") */
  let text = anwenden(txt, alle).text;
  for(let runde = 0; runde < 3; runde++){
    const weitere = eigeneFunde(text);
    if(!weitere.length) break;
    const r = anwenden(text, weitere);
    if(!r.n || r.text === text) break;
    weitere.forEach(f=>{ if(!alle.some(x=>x.falsch === f.falsch && x.art === f.art)) alle.push(Object.assign({}, f, { folge:true })); });
    text = r.text;
  }
  return { funde: alle, korrigiert: text, teile: wortDiff(txt, text) };
}

window.KORREKTUR = { schluessel, pruefe:pruefeText, grammatik, gesamt:gesamtKorrektur };
})();
