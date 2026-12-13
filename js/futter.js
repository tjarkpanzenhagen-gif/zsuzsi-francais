/* Zsuzsi – Füttern statt Serie
   Tagesziel geschafft -> ein Leckerli. Wer mehr macht, darf Extra-Leckerli geben.
   Mit allen Leckerli zusammen schaltet Klara Sachen für Zsuzsi frei.
   Die Vorratsdose rettet die Reihe, wenn mal ein Tag ausfällt. */
(function(){
"use strict";
const NC = window.NC, UI = window.UI;
const { el, esc, S, futter } = NC;
const { card, btn, bar, mascotSVG, sheet, closeSheet } = UI;

function bild(mood, size, cls, sache){
  const d = el("div", { class:"napf-bild" + (cls ? " " + cls : "") });
  d.innerHTML = mascotSVG(mood, size, sache);
  return d;
}
const n = ()=>esc(NC.vorname());
function minutenText(m){ return m + " " + NC.plural(m, "Minute", "Minuten"); }

/* "gestern", "vorgestern" oder "gestern und vorgestern" */
function tageText(tage){
  const name = k=>{ const d = NC.daysBetween(k, NC.today()); return d === 1 ? "gestern" : d === 2 ? "vorgestern" : "am " + NC.deDate(k); };
  return tage.slice().reverse().map(name).join(" und ");
}
/* Satz, den Zsuzsi gerade sagt */
function spruch(){
  const l = futter.heute();
  const nx = futter.naechstes();
  const offen = futter.nachholbar();
  if(nx && nx.art === "nach")
    return "Jetzt kannst du " + tageText([nx.tag]) + " nachholen, " + n() + "! Gib mir <strong>" + nx.e + " " + nx.name + "</strong> – dann " + (offen.length > 1 ? "fehlt nur noch ein Tag" : "ist deine Reihe gerettet") + ".";
  if(futter.heuteGefuettert() && offen.length && !nx){
    const rest = Math.max(1, futter.nachholZiel() - NC.minutesToday());
    return "Merci, " + n() + "! Mir hat " + tageText(offen) + " gefehlt. Lernst du noch " + minutenText(rest) + ", holst du " + (offen.length > 1 ? "einen Tag" : "ihn") + " nach – dann sind es wieder <strong>🔥 " + futter.reiheGerettet() + " Tage</strong>.";
  }
  if(futter.heuteGefuettert()){
    if(nx) return "Wuff! Du warst heute richtig fleißig, " + n() + ". Dafür gibt's ein Extra: <strong>" + nx.e + " " + nx.name + "</strong>!";
    const g = NC.leckerliById(futter.z().fed[NC.today()]);
    const zahl = futter.heuteAnzahl();
    const mehr = minutenBisExtra();
    return "Mmmh, " + g.name + (zahl > 1 ? " und " + (zahl - 1) + " Extra" : "") + "! Ich bin satt und glücklich. Merci, " + n() + " 💛"
      + (mehr ? "<br><span class='small muted'>Noch " + minutenText(mehr) + ", dann gibt's ein Extra-Leckerli.</span>" : "");
  }
  if(nx) return "Du hast es geschafft, " + n() + "! Heute gibt es <strong>" + l.e + " " + l.name + "</strong> – gibst du es mir?";
  const d = futter.seitLetztem();
  const rest = Math.max(1, futter.ziel() - NC.minutesToday());
  if(offen.length){
    const extra = offen.length * futter.halbziel();
    return "Da bist du ja, " + n() + "! " + tageText(offen).charAt(0).toUpperCase() + tageText(offen).slice(1) + " gab's kein Leckerli – aber deine Reihe ist noch zu retten: "
      + "erst dein Tagesziel (noch " + minutenText(rest) + "), dann " + (offen.length > 1 ? "je verpasstem Tag " : "") + futter.halbziel() + " Minuten mehr zum Nachholen"
      + (offen.length > 1 ? " (" + extra + " Minuten)" : "") + ".";
  }
  if(d !== null && d >= 3) return "Ich vermisse dich, " + n() + "! Schon " + d + " Tage ohne Leckerli … Noch " + minutenText(rest) + ", dann bekomme ich wieder eins.";
  if(d === 2) return "Mein Bauch grummelt, " + n() + ". Gestern gab's kein Leckerli – heute vielleicht? Noch " + minutenText(rest) + ".";
  return "Heute wartet <strong>" + l.e + " " + l.name + "</strong> auf mich. Schaffst du dein Tagesziel, darfst du es mir geben – noch " + minutenText(rest) + ".";
}
/* Minuten bis zum naechsten Extra (oder 0, wenn keins mehr drin ist) */
function minutenBisExtra(){
  const ex = futter.extras();
  if(ex.gegeben >= 3) return 0;
  const m = NC.minutesToday(), z = futter.ziel();
  if(!ex.heute.fleissig && m < 2 * z) return 2 * z - m;
  if(!ex.heute.super && m < 3 * z) return 3 * z - m;
  return 0;
}

/* Karte auf der Startseite */
function napfKarte(){
  const laune = futter.laune();
  const nx = futter.naechstes();
  const c = card([], "napf" + (nx ? " bereit" : ""));
  c.setAttribute("role", "button"); c.tabIndex = 0;
  c.addEventListener("click", (e)=>{ if(e.target.closest("button")) return; eckeSheet(); });
  c.addEventListener("keydown", (e)=>{ if(e.key === "Enter") eckeSheet(); });
  const kopf = el("div", { class:"row", style:"align-items:center; gap:14px" });
  kopf.appendChild(bild(laune.mood, 74));
  const txt = el("div", { style:"flex:1; min-width:0" });
  txt.appendChild(el("p", { class:"tiny muted", text:"ZSUZSIS NAPF · " + laune.text.toUpperCase() }));
  const p = el("p", { class:"small", style:"margin-top:4px" }); p.innerHTML = spruch();
  txt.appendChild(p);
  kopf.appendChild(txt);
  c.appendChild(kopf);
  if(nx){
    c.appendChild(el("div", { class:"row", style:"margin-top:12px" }, [
      btn(nx.e + "  " + (nx.art === "extra" ? "Extra-Leckerli geben" : "Leckerli geben"), { cls:"btn primary block", onclick:()=>fuetternSheet() })
    ]));
  }else if(!futter.heuteGefuettert() || futter.nachholbar().length || minutenBisExtra()){
    const w = el("div", { style:"margin-top:12px" });
    w.appendChild(bar(futter.fortschritt()));
    w.appendChild(el("p", { class:"tiny muted", style:"margin-top:5px",
      text: !futter.heuteGefuettert()
        ? NC.minutesToday() + " von " + futter.ziel() + " Minuten · oder die ganze Einheit von heute"
        : futter.nachholbar().length
        ? NC.minutesToday() + " von " + futter.nachholZiel() + " Minuten · bis zum Nachholen"
        : NC.minutesToday() + " Minuten heute · bis zum nächsten Extra-Leckerli" }));
    c.appendChild(w);
  }
  const r = futter.reihe(), vr = futter.vorrat(), rg = futter.reiheGerettet();
  c.appendChild(el("p", { class:"tiny muted", style:"margin-top:10px",
    text: (rg > r ? "⏳ " + rg + " Tage zu retten" : r ? "🔥 " + r + " " + NC.plural(r, "Tag", "Tage") + " in Folge" : "Noch keine Reihe")
          + " · 🦴 " + futter.gesamt() + " Leckerli"
          + (vr ? " · 🥫 " + vr + " im Vorrat" : "")
          + (neueSachen() ? " · 🎁 " + neueSachen() + " " + NC.plural(neueSachen(), "neue Sache", "neue Sachen") : "")
          + " · Antippen für Zsuzsis Ecke" }));
  return c;
}

/* Das eigentliche Füttern (Haupt- oder Extra-Leckerli) */
function fuetternSheet(){
  const nx = futter.naechstes();
  const buehne = el("div", { class:"futter-buehne" });
  const hund = bild(nx ? "party" : futter.laune().mood, 132, "gross");
  buehne.appendChild(hund);
  const text = el("p", { class:"center", style:"margin-top:8px" });
  const knopf = el("div", { class:"stack", style:"gap:8px; margin-top:14px" });

  if(!nx){
    text.innerHTML = spruch();
    knopf.appendChild(btn("Weiterlernen", { cls:"btn primary block", icon:"arrow", onclick:()=>{ closeSheet(); location.hash = "start"; } }));
    knopf.appendChild(btn("Zsuzsis Ecke", { cls:"btn ghost block", onclick:()=>eckeSheet() }));
    sheet("Zsuzsis Napf", [ buehne, text, knopf ], { noFocus:true });
    return;
  }
  text.innerHTML = (nx.art === "extra" ? "<strong>Extra-Leckerli!</strong> " + esc(nx.grund.charAt(0).toUpperCase() + nx.grund.slice(1)) + ".<br>"
      : nx.art === "nach" ? "<strong>Nachholen!</strong> Das Leckerli von " + esc(tageText([nx.tag])) + " (" + esc(NC.deDate(nx.tag)) + ").<br>" : "")
    + "Tipp auf das Leckerli, " + n() + "!";
  const happen = el("button", { class:"happen", type:"button", "aria-label": nx.name + " geben", text: nx.e });
  buehne.appendChild(happen);
  knopf.appendChild(el("p", { class:"tiny muted center", text: nx.name + (nx.fr ? " · " + nx.fr : "") }));
  happen.addEventListener("click", ()=>{
    if(happen.disabled) return;
    happen.disabled = true;
    happen.classList.add("fliegt");
    try{ navigator.vibrate && navigator.vibrate([20, 40, 20]); }catch(e){}
    setTimeout(()=>{
      const g = futter.geben();
      happen.remove();
      hund.innerHTML = mascotSVG("party", 132);
      hund.classList.add("hopst");
      for(let i = 0; i < 6; i++){
        const h = el("span", { class:"herz", text:["💛","🧡","💛","❤️","💛","🧡"][i] });
        h.style.left = (18 + i * 12) + "%"; h.style.animationDelay = (i * 0.09) + "s";
        buehne.appendChild(h);
      }
      const r = futter.reihe();
      let html = "<strong>Miam ! " + (g ? g.name : "Lecker") + "!</strong> Merci, " + n() + " 💛<br>"
        + "<span class='small muted'>" + r + " " + NC.plural(r, "Tag", "Tage") + " in Folge gefüttert"
        + (g && g.art !== "extra" && r > 1 && r === futter.beste() ? " – neuer Rekord!" : "")
        + " · " + futter.gesamt() + " Leckerli insgesamt</span>";
      if(g && g.gerettet) html += "<div class='neu-sache'>🔥 Reihe gerettet: wieder <strong>" + g.gerettet + " Tage</strong> am Stück!</div>";
      else if(g && g.art === "nach" && futter.nachholbar().length) html += "<div class='neu-sache'>⏳ Noch ein Tag zum Nachholen – " + futter.halbziel() + " Minuten mehr.</div>";
      if(g && g.neueSache) html += "<div class='neu-sache'>🎁 Neu freigeschaltet: <strong>" + esc(g.neueSache.name) + "</strong> <span class='muted'>(" + esc(g.neueSache.fr) + ")</span>! Zsuzsi trägt sie gleich.</div>";
      text.innerHTML = html;
      knopf.innerHTML = "";
      const noch = futter.naechstes();
      if(noch) knopf.appendChild(btn(noch.e + "  Noch ein Extra geben", { cls:"btn primary block", onclick:()=>fuetternSheet() }));
      knopf.appendChild(btn(noch ? "Später" : "Gern geschehen", { cls:"btn block" + (noch ? " ghost" : " primary"), onclick:()=>{ closeSheet(); auffrischen(); } }));
      auffrischen();
    }, 650);
  });
  sheet(nx.art === "extra" ? "Extra für Zsuzsi" : nx.art === "nach" ? "Nachholen für Zsuzsi" : "Leckerli für Zsuzsi", [ buehne, text, knopf ], { noFocus:true });
}

/* Zsuzsis Ecke: alles rund um Zsuzsi auf einen Blick */
function eckeSheet(){
  const inhalt = el("div", { class:"stack", style:"gap:14px" });
  function zeichnen(){
    inhalt.innerHTML = "";
    const laune = futter.laune();
    const kopf = el("div", { class:"center" });
    kopf.appendChild(bild(laune.mood, 120, "gross"));
    const p = el("p", { class:"small", style:"margin-top:6px" }); p.innerHTML = spruch();
    kopf.appendChild(p);
    const nx = futter.naechstes();
    if(nx) kopf.appendChild(el("div", { style:"margin-top:10px" }, [ btn(nx.e + "  " + (nx.art === "extra" ? "Extra geben" : nx.art === "nach" ? "Nachholen" : "Leckerli geben"), { cls:"btn primary block", onclick:()=>fuetternSheet() }) ]));
    inhalt.appendChild(kopf);

    const r = futter.reihe(), vr = futter.vorrat();
    inhalt.appendChild(el("div", { class:"grid2 ecke-zahlen" }, [
      zahl("🔥 " + r, NC.plural(r, "Tag", "Tage") + " in Folge"),
      zahl("🏆 " + futter.beste(), "Rekord"),
      zahl("🦴 " + futter.gesamt(), "Leckerli insgesamt"),
      zahl("🥫 " + vr + " / " + NC.DOSE_MAX, vr >= NC.DOSE_MAX ? "Vorratsdose (voll)"
        : "Vorrat · nächstes in " + futter.bisDose() + " " + NC.plural(futter.bisDose(), "Tag", "Tagen"))
    ]));

    /* Heute */
    const ex = futter.extras();
    const heute = el("div", { class:"stack", style:"gap:6px" });
    heute.appendChild(el("h4", { text:"Heute" }));
    const l = futter.heute();
    heute.appendChild(zeile(l.e, l.name, "Tagesziel: " + futter.ziel() + " Minuten oder die ganze Einheit",
      futter.heuteGefuettert() ? "gegeben" : (futter.verdient() ? "bereit" : NC.minutesToday() + "/" + futter.ziel() + " Min")));
    /* Nachholen: gestern oder vorgestern verpasst */
    const z = futter.z();
    const heuteNach = Object.keys(z.fed).filter(k=>NC.nachgeholtAm(z.fed[k]) === NC.today()).sort();
    const offen = futter.nachholbar();
    const nx2 = futter.naechstes();
    heuteNach.concat(offen).forEach((k, i)=>{
      const fertig = heuteNach.indexOf(k) >= 0;
      const bereit = !fertig && nx2 && nx2.art === "nach" && nx2.tag === k;
      const minuten = futter.ziel() + (i + 1) * futter.halbziel();
      heute.appendChild(zeile(fertig ? NC.leckerliById(z.fed[k]).e : bereit ? nx2.e : "⏳",
        "Nachholen: " + tageText([k]).replace(/^am /, ""),
        "Tagesziel plus " + (i + 1) * futter.halbziel() + " Minuten (" + minuten + " Min insgesamt)",
        fertig ? "gegeben" : bereit ? "bereit" : (futter.heuteGefuettert() ? NC.minutesToday() + "/" + minuten + " Min" : "nach dem Tagesziel")));
    });
    NC.EXTRAS.forEach(x=>{
      const gegeben = !!ex.heute[x.id];
      const bereit = !gegeben && ex.offen.some(o=>o.id === x.id);
      const zuViel = !gegeben && ex.gegeben >= 3;
      heute.appendChild(zeile(x.e, x.name + " (Extra)", x.grund.charAt(0).toUpperCase() + x.grund.slice(1),
        gegeben ? "gegeben" : bereit ? "bereit" : zuViel ? "morgen wieder" : "noch nicht", true));
    });
    heute.appendChild(el("p", { class:"tiny muted", text:"Höchstens drei Extras am Tag – Zsuzsi soll ja nicht kugelrund werden." }));
    inhalt.appendChild(heute);

    /* Sachen: je Platz eine, kombinierbar */
    const sachen = el("div", { class:"stack", style:"gap:8px" });
    const frei = futter.sachenFrei().map(x=>x.id);
    const an = futter.outfit();
    sachen.appendChild(el("div", { class:"row", style:"align-items:baseline" }, [
      el("h4", { text:"Zsuzsis Sachen" }), el("div", { class:"spacer" }),
      el("span", { class:"tiny muted", text: frei.length + " von " + NC.SACHEN.length + " freigeschaltet" }) ]));
    sachen.appendChild(el("p", { class:"tiny muted", text:"Antippen zum An- und Ausziehen. Kopf, Ohr, Augen und Hals lassen sich kombinieren." }));
    const gesehen = gesehenLesen();
    const gitter = el("div", { class:"sachen" });
    const ohne = el("button", { type:"button", class:"sache", "aria-pressed": an.length ? "false" : "true",
      onclick:()=>{ futter.ausziehen(); NC.saveNow(); zeichnen(); auffrischen(); } });
    const ohneBild = el("div"); ohneBild.innerHTML = mascotSVG("happy", 52, "ohne");
    ohne.appendChild(ohneBild);
    ohne.appendChild(el("b", { text:"Ohne alles" }));
    ohne.appendChild(el("span", { text: an.length ? "alles ausziehen" : "so ist sie gerade" }));
    gitter.appendChild(ohne);
    const PLATZ = { kopf:"Kopf", ohr:"Ohr", augen:"Augen", hals:"Hals" };
    NC.SACHEN.forEach(x=>{
      const offen = frei.indexOf(x.id) >= 0;
      const traegt = an.indexOf(x.id) >= 0;
      const neu = offen && gesehen.indexOf(x.id) < 0;
      const b = el("button", { type:"button", class:"sache" + (offen ? "" : " zu"), "aria-pressed": traegt ? "true" : "false",
        disabled: offen ? null : true, onclick:()=>{ futter.anziehen(x.id); NC.saveNow(); zeichnen(); auffrischen(); } });
      const bildBox = el("div"); bildBox.innerHTML = mascotSVG("happy", 52, x.id);
      if(!offen) bildBox.style.filter = "grayscale(1) opacity(.45)";
      b.appendChild(bildBox);
      if(neu) b.appendChild(el("i", { class:"sache-neu", text:"neu" }));
      b.appendChild(el("b", { text: x.name }));
      b.appendChild(el("em", { text: offen ? x.fr : PLATZ[x.platz] }));
      b.appendChild(el("span", { text: offen ? (traegt ? "trägt sie gerade" : PLATZ[x.platz] + " · antippen") : "ab " + x.ab + " Leckerli (noch " + (x.ab - futter.gesamt()) + ")" }));
      gitter.appendChild(b);
    });
    gesehenMerken(frei);
    sachen.appendChild(gitter);
    inhalt.appendChild(sachen);

    /* Erklaerung */
    const wie = el("details", { class:"small" });
    wie.appendChild(el("summary", { class:"muted", style:"cursor:pointer", text:"So funktioniert's" }));
    const ul = el("ul", { style:"margin:8px 0 0 18px; display:grid; gap:5px" });
    [ "Schaffst du dein Tagesziel (" + futter.ziel() + " Minuten oder die ganze Einheit), verdienst du ein Leckerli. Geben musst du es Zsuzsi selbst – einfach antippen.",
      "Jeder Tag mit Leckerli verlängert deine Reihe 🔥.",
      "Mal einen oder zwei Tage verpasst? Am Tag danach (oder dem Tag darauf) kannst du sie nachholen: erst dein Tagesziel, dann je verpasstem Tag " + futter.halbziel() + " Minuten mehr. So bleibt deine Reihe ganz.",
      "Mehr gemacht? Extra-Leckerli gibt es fürs doppelte und dreifache Tagesziel, für die komplette Einheit und für jede volle Woche am Stück.",
      "Am 3. und am 7. Tag am Stück wandert ein Leckerli in die Vorratsdose 🥫, danach jede volle Woche eins (höchstens " + NC.DOSE_MAX + "). Schaffst du mal einen Tag nicht, bedient sich Zsuzsi daraus – ganz von allein.",
      "Mit allen Leckerli zusammen schaltest du Sachen für Zsuzsi frei – " + NC.SACHEN.length + " Stück, von der Schleife bis zum Doktorhut. Jede hat ihren französischen Namen dabei." ]
      .forEach(t=>ul.appendChild(el("li", { text:t })));
    wie.appendChild(ul);
    inhalt.appendChild(wie);
  }
  function zahl(k, l){ return el("div", { class:"tile center" }, [ el("span", { class:"k", text:k }), el("span", { class:"l", text:l }) ]); }
  function zeile(e, name, info, status, extra){
    const fertig = status === "gegeben", bereit = status === "bereit";
    return el("div", { class:"ecke-zeile" + (fertig ? " fertig" : "") + (bereit ? " bereit" : "") }, [
      el("span", { class:"ecke-e", text:e }),
      el("div", { style:"flex:1; min-width:0" }, [ el("b", { class:"small", text:name }), el("p", { class:"tiny muted", text:info }) ]),
      el("span", { class:"chip" + (fertig ? " a" : bereit ? " s" : ""), text: fertig ? "✓ gegeben" : status })
    ]);
  }
  zeichnen();
  sheet("Zsuzsis Ecke", [ inhalt ], { noFocus:true });
}

/* welche Sachen Klara in der Ecke schon gesehen hat (nur auf diesem Geraet, fuer das "neu"-Schild) */
const GKEY = "zsuzsi.sachenGesehen";
function gesehenLesen(){
  try{ const g = JSON.parse(localStorage.getItem(GKEY) || "null"); if(Array.isArray(g)) return g; }catch(e){}
  /* beim ersten Mal: was es vorher schon gab, gilt als gesehen */
  return ["schleife","beret","tuch","brille","kranz","krone"];
}
function gesehenMerken(ids){
  try{ const g = gesehenLesen(); ids.forEach(id=>{ if(g.indexOf(id) < 0) g.push(id); }); localStorage.setItem(GKEY, JSON.stringify(g)); }catch(e){}
}
function neueSachen(){ const g = gesehenLesen(); return futter.sachenFrei().filter(x=>g.indexOf(x.id) < 0).length; }

/* Startseite, Kopfzeile und offene Karten nachziehen */
function auffrischen(){
  document.querySelectorAll(".card.napf").forEach(k=>k.replaceWith(napfKarte()));
  window.dispatchEvent(new Event("zsuzsi-gefuettert"));
}

/* kleine Meldung unten, sobald ein Leckerli verdient ist */
function meldung(l){
  auffrischen();
  const alt = document.getElementById("futterToast"); if(alt) alt.remove();
  const t = el("div", { class:"toast", id:"futterToast", role:"status" });
  t.appendChild(el("span", { class:"toast-e", text: l.e }));
  t.appendChild(el("span", { class:"small", style:"flex:1",
    text: l.art === "extra"
      ? "Extra-Leckerli verdient, " + NC.vorname() + "! " + l.grund.charAt(0).toUpperCase() + l.grund.slice(1) + "."
      : l.art === "nach"
      ? "Geschafft, " + NC.vorname() + "! Jetzt kannst du " + tageText([l.tag]) + " nachholen."
      : "Tagesziel geschafft, " + NC.vorname() + "! Zsuzsi wartet auf ihr Leckerli." }));
  t.appendChild(btn("Füttern", { cls:"btn sm primary", onclick:()=>{ t.remove(); fuetternSheet(); } }));
  t.appendChild(btn("", { cls:"btn sm ghost", icon:"x", aria:"Später", onclick:()=>t.remove() }));
  document.body.appendChild(t);
  setTimeout(()=>{ if(t.isConnected) t.classList.add("weg"); }, 14000);
  setTimeout(()=>{ if(t.isConnected) t.remove(); }, 14600);
}
futter.onBereit = meldung;

/* Hinweis, wenn die Vorratsdose die Reihe gerettet hat */
function doseHinweis(tage){
  const t = el("div", { class:"toast", id:"doseToast", role:"status" });
  t.appendChild(el("span", { class:"toast-e", text:"🥫" }));
  t.appendChild(el("span", { class:"small", style:"flex:1",
    text: futter.nachholbar().length
      ? "Zsuzsi hat sich für " + tage + " " + NC.plural(tage, "Tag", "Tage") + " aus der Vorratsdose bedient. Den Rest kannst du heute nachholen, " + NC.vorname() + "!"
      : (tage > 1 ? "Die letzten " + tage + " Tage" : "Gestern") + " hat es nicht geklappt – Zsuzsi hat sich aus der Vorratsdose bedient. Deine Reihe bleibt, " + NC.vorname() + "!" }));
  t.appendChild(btn("", { cls:"btn sm ghost", icon:"x", aria:"Schließen", onclick:()=>t.remove() }));
  document.body.appendChild(t);
  setTimeout(()=>{ if(t.isConnected) t.remove(); }, 12000);
}

/* einmalig: die neuen Regeln der Vorratsdose haben eine alte Luecke geschlossen */
function regelnHinweis(tage, jetzt){
  const t = el("div", { class:"toast", id:"regelnToast", role:"status" });
  t.appendChild(el("span", { class:"toast-e", text:"🥫" }));
  t.appendChild(el("span", { class:"small", style:"flex:1",
    text: "Zsuzsis Vorratsdose füllt sich jetzt schon ab dem 3. Tag – und hat nachträglich " + tage + " " + NC.plural(tage, "verpassten Tag", "verpasste Tage")
      + (jetzt ? " und " + (jetzt > 1 ? "die letzten " + jetzt + " Tage" : "gestern") : "") + " überbrückt. Deine Reihe: 🔥 " + futter.reiheGerettet() + "." }));
  t.appendChild(btn("", { cls:"btn sm ghost", icon:"x", aria:"Schließen", onclick:()=>t.remove() }));
  document.body.appendChild(t);
  setTimeout(()=>{ if(t.isConnected) t.remove(); }, 14000);
}

/* Anzeige oben rechts */
function kopfPille(pill){
  const r = futter.reihe();
  const nx = futter.naechstes();
  pill.className = "pill napfpille" + (nx ? " bereit" : "") + (futter.heuteGefuettert() ? " satt" : "");
  pill.innerHTML = "";
  pill.appendChild(el("span", { text: nx ? nx.e : "🔥", "aria-hidden":"true" }));
  pill.appendChild(el("span", { text: nx ? "Füttern!" : String(r) }));
  pill.title = nx ? "Zsuzsi wartet auf ein Leckerli" : "Zsuzsi " + futter.laune().text + " · " + r + " " + NC.plural(r, "Tag", "Tage") + " in Folge gefüttert";
}

window.FUTTER = { napfKarte, fuetternSheet, eckeSheet, meldung, kopfPille, spruch, doseHinweis, regelnHinweis, neueSachen };
})();
