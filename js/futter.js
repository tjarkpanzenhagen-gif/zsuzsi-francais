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

/* Satz, den Zsuzsi gerade sagt */
function spruch(){
  const l = futter.heute();
  const nx = futter.naechstes();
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
  }else if(!futter.heuteGefuettert() || minutenBisExtra()){
    const w = el("div", { style:"margin-top:12px" });
    w.appendChild(bar(futter.fortschritt()));
    w.appendChild(el("p", { class:"tiny muted", style:"margin-top:5px",
      text: futter.heuteGefuettert()
        ? NC.minutesToday() + " Minuten heute · bis zum nächsten Extra-Leckerli"
        : NC.minutesToday() + " von " + futter.ziel() + " Minuten · oder die ganze Einheit von heute" }));
    c.appendChild(w);
  }
  const r = futter.reihe(), vr = futter.vorrat();
  c.appendChild(el("p", { class:"tiny muted", style:"margin-top:10px",
    text: (r ? "🔥 " + r + " " + NC.plural(r, "Tag", "Tage") + " in Folge" : "Noch keine Reihe")
          + " · 🦴 " + futter.gesamt() + " Leckerli"
          + (vr ? " · 🥫 " + vr + " im Vorrat" : "")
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
  text.innerHTML = (nx.art === "extra" ? "<strong>Extra-Leckerli!</strong> " + esc(nx.grund.charAt(0).toUpperCase() + nx.grund.slice(1)) + ".<br>" : "")
    + "Tipp auf das Leckerli, " + n() + "!";
  const happen = el("button", { class:"happen", type:"button", "aria-label": nx.name + " geben", text: nx.e });
  buehne.appendChild(happen);
  knopf.appendChild(el("p", { class:"tiny muted center", text: nx.name }));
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
      let html = "<strong>Mmmh, " + (g ? g.name : "lecker") + "!</strong> Merci, " + n() + " 💛<br>"
        + "<span class='small muted'>" + r + " " + NC.plural(r, "Tag", "Tage") + " in Folge gefüttert"
        + (g && g.art === "haupt" && r > 1 && r === futter.beste() ? " – neuer Rekord!" : "")
        + " · " + futter.gesamt() + " Leckerli insgesamt</span>";
      if(g && g.neueSache) html += "<div class='neu-sache'>🎁 Neu freigeschaltet: <strong>" + esc(g.neueSache.name) + "</strong>! Zsuzsi trägt sie gleich.</div>";
      text.innerHTML = html;
      knopf.innerHTML = "";
      const noch = futter.naechstes();
      if(noch) knopf.appendChild(btn(noch.e + "  Noch ein Extra geben", { cls:"btn primary block", onclick:()=>fuetternSheet() }));
      knopf.appendChild(btn(noch ? "Später" : "Gern geschehen", { cls:"btn block" + (noch ? " ghost" : " primary"), onclick:()=>{ closeSheet(); auffrischen(); } }));
      auffrischen();
    }, 650);
  });
  sheet(nx.art === "extra" ? "Extra für Zsuzsi" : "Leckerli für Zsuzsi", [ buehne, text, knopf ], { noFocus:true });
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
    if(nx) kopf.appendChild(el("div", { style:"margin-top:10px" }, [ btn(nx.e + "  " + (nx.art === "extra" ? "Extra geben" : "Leckerli geben"), { cls:"btn primary block", onclick:()=>fuetternSheet() }) ]));
    inhalt.appendChild(kopf);

    const r = futter.reihe(), vr = futter.vorrat();
    inhalt.appendChild(el("div", { class:"grid2 ecke-zahlen" }, [
      zahl("🔥 " + r, NC.plural(r, "Tag", "Tage") + " in Folge"),
      zahl("🏆 " + futter.beste(), "Rekord"),
      zahl("🦴 " + futter.gesamt(), "Leckerli insgesamt"),
      zahl("🥫 " + vr + " / 2", "Vorratsdose")
    ]));

    /* Heute */
    const ex = futter.extras();
    const heute = el("div", { class:"stack", style:"gap:6px" });
    heute.appendChild(el("h4", { text:"Heute" }));
    const l = futter.heute();
    heute.appendChild(zeile(l.e, l.name, "Tagesziel: " + futter.ziel() + " Minuten oder die ganze Einheit",
      futter.heuteGefuettert() ? "gegeben" : (futter.verdient() ? "bereit" : NC.minutesToday() + "/" + futter.ziel() + " Min")));
    NC.EXTRAS.forEach(x=>{
      const gegeben = !!ex.heute[x.id];
      const bereit = !gegeben && ex.offen.some(o=>o.id === x.id);
      const zuViel = !gegeben && ex.gegeben >= 3;
      heute.appendChild(zeile(x.e, x.name + " (Extra)", x.grund.charAt(0).toUpperCase() + x.grund.slice(1),
        gegeben ? "gegeben" : bereit ? "bereit" : zuViel ? "morgen wieder" : "noch nicht", true));
    });
    heute.appendChild(el("p", { class:"tiny muted", text:"Höchstens drei Extras am Tag – Zsuzsi soll ja nicht kugelrund werden." }));
    inhalt.appendChild(heute);

    /* Sachen */
    const sachen = el("div", { class:"stack", style:"gap:8px" });
    sachen.appendChild(el("h4", { text:"Zsuzsis Sachen" }));
    const frei = futter.sachenFrei().map(x=>x.id);
    const traegt = futter.z().traegt || "";
    const gitter = el("div", { class:"sachen" });
    const optionen = [{ id:"ohne", name:"Ohne alles", ab:0 }].concat(NC.SACHEN);
    optionen.forEach(x=>{
      const offen = x.id === "ohne" || frei.indexOf(x.id) >= 0;
      const an = (traegt || "ohne") === x.id || (!traegt && x.id === "ohne");
      const b = el("button", { type:"button", class:"sache" + (offen ? "" : " zu"), "aria-pressed": an ? "true" : "false",
        disabled: offen ? null : true, onclick:()=>{ futter.z().traegt = x.id === "ohne" ? "ohne" : x.id; NC.saveNow(); zeichnen(); auffrischen(); } });
      const bildBox = el("div"); bildBox.innerHTML = mascotSVG("happy", 52, x.id === "ohne" ? "ohne" : x.id);
      if(!offen) bildBox.style.filter = "grayscale(1) opacity(.45)";
      b.appendChild(bildBox);
      b.appendChild(el("b", { text: x.name }));
      b.appendChild(el("span", { text: offen ? (an ? "trägt sie gerade" : "antippen zum Anziehen") : "ab " + x.ab + " Leckerli (noch " + (x.ab - futter.gesamt()) + ")" }));
      gitter.appendChild(b);
    });
    sachen.appendChild(gitter);
    inhalt.appendChild(sachen);

    /* Erklaerung */
    const wie = el("details", { class:"small" });
    wie.appendChild(el("summary", { class:"muted", style:"cursor:pointer", text:"So funktioniert's" }));
    const ul = el("ul", { style:"margin:8px 0 0 18px; display:grid; gap:5px" });
    [ "Schaffst du dein Tagesziel (" + futter.ziel() + " Minuten oder die ganze Einheit), verdienst du ein Leckerli. Geben musst du es Zsuzsi selbst – einfach antippen.",
      "Jeder Tag mit Leckerli verlängert deine Reihe 🔥.",
      "Mehr gemacht? Extra-Leckerli gibt es fürs doppelte und dreifache Tagesziel, für die komplette Einheit und für jede volle Woche am Stück.",
      "Alle 7 Tage am Stück wandert ein Leckerli in die Vorratsdose 🥫 (höchstens 2). Schaffst du mal einen Tag nicht, bedient sich Zsuzsi daraus – und deine Reihe bleibt.",
      "Mit allen Leckerli zusammen schaltest du Sachen für Zsuzsi frei: Schleife, Baskenmütze, Halstuch und mehr." ]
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
    text: (tage > 1 ? "Die letzten " + tage + " Tage" : "Gestern") + " hat es nicht geklappt – Zsuzsi hat sich aus der Vorratsdose bedient. Deine Reihe bleibt, " + NC.vorname() + "!" }));
  t.appendChild(btn("", { cls:"btn sm ghost", icon:"x", aria:"Schließen", onclick:()=>t.remove() }));
  document.body.appendChild(t);
  setTimeout(()=>{ if(t.isConnected) t.remove(); }, 12000);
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

window.FUTTER = { napfKarte, fuetternSheet, eckeSheet, meldung, kopfPille, spruch, doseHinweis };
})();
