/* Zsuzsi – Garderobe und Hundesalon
   Zsuzsi in ganzer Größe: Fell, Frisur, Strähnchen, Kleidung, Pfoten, Begleiter und Orte.
   Alles mit französischem Namen; der Satz unter der Bühne beschreibt, was sie gerade trägt. */
(function(){
"use strict";
const NC = window.NC, UI = window.UI, Z = window.ZART;
const { el, esc, S, futter } = NC;
const { btn, sheet, closeSheet } = UI;

const TABS = [
  { k:"salon",   name:"✂️ Salon",       plaetze:["frisur","farbe","fell"] },
  { k:"kopf",    name:"🎩 Kopf",        plaetze:["kopf"] },
  { k:"gesicht", name:"🕶️ Ohr & Augen", plaetze:["ohr","augen"] },
  { k:"hals",    name:"🧣 Hals",        plaetze:["hals"] },
  { k:"koerper", name:"👕 Kleidung",    plaetze:["koerper"] },
  { k:"pfoten",  name:"👟 Pfoten",      plaetze:["pfoten"] },
  { k:"ding",    name:"🎈 Dabei",       plaetze:["ding"] },
  { k:"kulisse", name:"🗼 Orte",        plaetze:["kulisse"] },
  { k:"lieblinge", name:"⭐ Lieblinge", plaetze:[] }
];
const PLATZ_NAME = { fell:"Fellfarbe", frisur:"Frisur", farbe:"Strähnchen", kopf:"Kopf", ohr:"Am Ohr", augen:"Augen",
  hals:"Hals", koerper:"Kleidung", pfoten:"Pfoten", ding:"Dabei", kulisse:"Orte" };
const SALON_TEXT = { frisur:"Schnipp, schnapp …", fell:"Ein bisschen Zauber-Shampoo …", farbe:"Pinsel und Farbe …" };
const ZURUF = ["Ouaf !", "J'adore !", "Merci !", "Encore !", "C'est trop chou !", "Je suis belle ?", "Câlin !", "Youpi !"];

/* ---------- "neu"-Schild (nur auf diesem Gerät) ---------- */
const GKEY = "zsuzsi.sachenGesehen";
function gesehen(){
  try{ const g = JSON.parse(localStorage.getItem(GKEY) || "null"); if(Array.isArray(g)) return g; }catch(e){}
  return ["schleife","beret","tuch","brille","kranz","krone"];
}
function merken(ids){
  try{ const g = gesehen(); ids.forEach(id=>{ if(g.indexOf(id) < 0) g.push(id); }); localStorage.setItem(GKEY, JSON.stringify(g)); }catch(e){}
}
function neuZahl(){ const g = gesehen(); return futter.sachenFrei().filter(x=>g.indexOf(x.id) < 0).length; }
function neuIn(tab){ const g = gesehen(); return futter.sachenFrei().filter(x=>tab.plaetze.indexOf(x.platz) >= 0 && g.indexOf(x.id) < 0).length; }

function sprechen(t){ try{ if(NC.speech && NC.speech.available() && S.settings.autoSpeak !== false) NC.speech.say(t); }catch(e){} }
function speichern(){ NC.saveNow(); try{ window.FUTTER && window.FUTTER.auffrischen && window.FUTTER.auffrischen(); }catch(e){} }

/* ---------- Bühne ---------- */
function buehneZeichnen(box, mood){
  const ort = futter.aufPlatz("kulisse");
  box.innerHTML = Z.ganz(mood || "happy", 240, futter.outfit(), { ort });
}
function herzen(box, n, zeichen){
  for(let i = 0; i < (n || 6); i++){
    const h = el("span", { class:"herz", text:(zeichen || ["💛","🧡","❤️","💛"])[i % (zeichen || [1,2,3,4]).length] });
    h.style.left = (14 + Math.random() * 72) + "%"; h.style.top = (30 + Math.random() * 30) + "%"; h.style.animationDelay = (i * 0.08) + "s";
    box.appendChild(h);
    setTimeout(()=>h.remove(), 1800);
  }
}
/* Salon-Szene: Schere, Schaum oder Pinsel, dann die neue Zsuzsi */
function salonSzene(box, platz, fertig){
  const werkzeug = platz === "fell" ? "🫧" : platz === "farbe" ? "🖌️" : "✂️";
  const fellFarbe = (Z.FELL[futter.aufPlatz("fell")] || Z.FELL.blenheim).fur;
  const lage = el("div", { class:"salon-lage" });
  lage.appendChild(el("span", { class:"salon-werkzeug", text:werkzeug }));
  for(let i = 0; i < 9; i++){
    const t = el("i", { class: platz === "fell" ? "schaum" : "flocke" });
    t.style.left = (22 + Math.random() * 56) + "%";
    t.style.top = (8 + Math.random() * 30) + "%";
    t.style.animationDelay = (0.15 + i * 0.09) + "s";
    if(platz !== "fell") t.style.background = platz === "farbe" ? "#f29bb8" : fellFarbe;
    lage.appendChild(t);
  }
  lage.appendChild(el("p", { class:"salon-text", text:SALON_TEXT[platz] || "" }));
  box.appendChild(lage);
  try{ navigator.vibrate && navigator.vibrate([12, 60, 12, 60, 12]); }catch(e){}
  setTimeout(()=>{ lage.remove(); fertig(); box.classList.add("hopst"); herzen(box, 6, ["✨","💛","✨","🩷"]); setTimeout(()=>box.classList.remove("hopst"), 700); }, 1350);
}

/* ---------- Foto ---------- */
function foto(){
  const svg = Z.ganz("happy", 600, futter.outfit(), { ort: futter.aufPlatz("kulisse") });
  const img = new Image();
  img.onload = ()=>{
    const cv = document.createElement("canvas"); cv.width = 600; cv.height = 810;
    const g = cv.getContext("2d");
    g.fillStyle = "#fbf7f2"; g.fillRect(0, 0, 600, 810);
    g.drawImage(img, 0, 0, 600, 750);
    g.fillStyle = "#43302a"; g.font = "600 24px Georgia, serif"; g.textAlign = "center";
    g.fillText("Zsuzsi · " + NC.deDate(NC.today()), 300, 790);
    cv.toBlob((blob)=>{
      if(!blob) return;
      const name = "zsuzsi-" + NC.today() + ".png";
      try{
        const file = new File([blob], name, { type:"image/png" });
        if(navigator.canShare && navigator.canShare({ files:[file] })){ navigator.share({ files:[file], title:"Zsuzsi" }).catch(()=>{}); return; }
      }catch(e){}
      const a = el("a", { href: URL.createObjectURL(blob), download: name });
      document.body.appendChild(a); a.click(); a.remove();
    }, "image/png");
  };
  img.src = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(svg);
}

/* ---------- Vorschau-Bild einer Sache ---------- */
function vorschau(x, frei){
  const liste = futter.mitSache(x.id, futter.outfit(), true);
  const d = el("div", { class:"gb-bild" });
  if(x.platz === "kulisse") d.innerHTML = Z.ganz("happy", 66, liste, { ort:x.id });
  else if(["koerper","pfoten","ding"].indexOf(x.platz) >= 0) d.innerHTML = Z.ganz("happy", 58, liste, { ohneOrt:true });
  else d.innerHTML = Z.kopf("happy", 56, liste);
  if(!frei) d.style.filter = "grayscale(1) opacity(.42)";
  return d;
}

/* ---------- Garderobe ---------- */
function garderobeSheet(startTab){
  let tab = TABS.find(t=>t.k === startTab) || TABS[0];
  const wrap = el("div", { class:"stack gb", style:"gap:12px" });

  const buehne = el("div", { class:"gb-buehne", role:"button", tabindex:"0", "aria-label":"Zsuzsi kraulen" });
  const blase = el("span", { class:"gb-blase" });
  const satzBox = el("div", { class:"gb-satz" });
  const zahlen = el("p", { class:"tiny muted center" });
  const leiste = el("div", { class:"gb-tabs", role:"tablist" });
  const inhalt = el("div", { class:"stack", style:"gap:12px" });
  let beschaeftigt = false;

  function satz(){
    const t = NC.zsuzsiSatz(futter.outfit());
    satzBox.innerHTML = "";
    const fr = el("p", { class:"fr", text:t.fr });
    satzBox.appendChild(el("div", { class:"row", style:"align-items:flex-start; gap:8px" }, [ el("div", { style:"flex:1" }, [ fr, el("p", { class:"tiny muted", style:"margin-top:3px", text:t.de }) ]), UI.speakBtn(t.fr) ]));
  }
  function kopfzeile(){
    const frei = futter.sachenFrei().length, alle = NC.SACHEN.filter(x=>!x.standard).length;
    const nx = futter.naechsteSache();
    zahlen.textContent = frei + " von " + alle + " Sachen freigeschaltet"
      + (nx ? " · als Nächstes: " + nx.name + " in " + (nx.ab - futter.gesamt()) + " " + NC.plural(nx.ab - futter.gesamt(), "Leckerli", "Leckerli") : "");
  }
  function alles(){ buehneZeichnen(buehne); buehne.appendChild(blase); satz(); kopfzeile(); tabsZeichnen(); inhaltZeichnen(); }

  buehne.addEventListener("click", ()=>{
    if(beschaeftigt) return;
    buehneZeichnen(buehne, "party"); buehne.appendChild(blase);
    blase.textContent = ZURUF[Math.floor(Math.random() * ZURUF.length)];
    blase.classList.remove("an"); void blase.offsetWidth; blase.classList.add("an");
    buehne.classList.add("hopst"); herzen(buehne, 5);
    try{ navigator.vibrate && navigator.vibrate(18); }catch(e){}
    setTimeout(()=>{ buehne.classList.remove("hopst"); if(!beschaeftigt){ buehneZeichnen(buehne); buehne.appendChild(blase); } }, 1300);
  });
  buehne.addEventListener("keydown", (e)=>{ if(e.key === "Enter") buehne.click(); });

  function tabsZeichnen(){
    leiste.innerHTML = "";
    TABS.forEach(t=>{
      const n = neuIn(t);
      const b = el("button", { type:"button", class:"chip gb-tab" + (t === tab ? " an" : ""), role:"tab", "aria-selected": t === tab ? "true" : "false",
        onclick:()=>{ tab = t; tabsZeichnen(); inhaltZeichnen(); } }, [ t.name ]);
      if(n) b.appendChild(el("i", { class:"gb-punkt", text:String(n) }));
      leiste.appendChild(b);
    });
  }

  function waehlen(x){
    if(beschaeftigt) return;
    const vorher = futter.outfit().join("+");
    const istAn = futter.outfit().indexOf(x.id) >= 0 || (x.standard && futter.aufPlatz(x.platz) === x.id);
    const salon = ["fell","frisur","farbe"].indexOf(x.platz) >= 0;
    futter.anziehen(x.id);
    if(futter.outfit().join("+") === vorher){ inhaltZeichnen(); return; }
    if(!istAn && x.fr) sprechen(x.fr);
    speichern();
    if(salon && !istAn){
      beschaeftigt = true;
      salonSzene(buehne, x.platz, ()=>{ beschaeftigt = false; buehneZeichnen(buehne, "party"); buehne.appendChild(blase); setTimeout(()=>{ if(!beschaeftigt){ buehneZeichnen(buehne); buehne.appendChild(blase); } }, 1200); });
    }else{
      buehneZeichnen(buehne, istAn ? "calm" : "happy"); buehne.appendChild(blase);
      if(!istAn){ buehne.classList.add("hopst"); setTimeout(()=>buehne.classList.remove("hopst"), 600); }
    }
    satz(); inhaltZeichnen();
  }

  function karte(x){
    const frei = x.standard || NC.sacheFrei(x);
    const an = x.standard ? futter.aufPlatz(x.platz) === x.id : futter.outfit().indexOf(x.id) >= 0;
    const neu = frei && !x.standard && gesehen().indexOf(x.id) < 0;
    const b = el("button", { type:"button", class:"sache" + (frei ? "" : " zu"), "aria-pressed": an ? "true" : "false",
      disabled: frei ? null : true, onclick:()=>waehlen(x) });
    b.appendChild(vorschau(x, frei));
    if(neu) b.appendChild(el("i", { class:"sache-neu", text:"neu" }));
    b.appendChild(el("b", { text:x.name }));
    b.appendChild(el("em", { text:x.fr }));
    b.appendChild(el("span", { text: !frei ? NC.sacheWeg(x) : an ? (x.standard ? "so ist sie gerade" : "trägt sie · antippen zum Ablegen") : "antippen" }));
    return b;
  }

  function lieblinge(){
    const z = futter.z();
    if(!Array.isArray(z.lieblinge)) z.lieblinge = ["", "", ""];
    const box = el("div", { class:"stack", style:"gap:10px" });
    box.appendChild(el("p", { class:"small muted", text:"Drei Plätze für Lieblings-Looks. Speichere, was sie gerade trägt, und zieh es später mit einem Tipp wieder an." }));
    const reihe = el("div", { class:"gb-lieblinge" });
    [0,1,2].forEach(i=>{
      const w = z.lieblinge[i] || "";
      const liste = NC.outfit(w);
      const k = el("div", { class:"gb-liebling" });
      const bild = el("div", { class:"gb-bild" });
      bild.innerHTML = w ? Z.ganz("happy", 92, liste, { ort: futter.aufPlatz("kulisse", liste) }) : '<div class="gb-leer">Platz ' + (i + 1) + '<br>noch leer</div>';
      k.appendChild(bild);
      if(w) k.appendChild(btn("Anziehen", { cls:"btn sm primary block", onclick:()=>{
        const frei = futter.sachenFrei().map(x=>x.id);
        futter.setzen(liste.filter(id=>frei.indexOf(id) >= 0)); speichern(); alles();
        buehne.classList.add("hopst"); herzen(buehne, 5, ["⭐","💛","✨"]); setTimeout(()=>buehne.classList.remove("hopst"), 700);
      } }));
      k.appendChild(btn(w ? "Überschreiben" : "Hier speichern", { cls:"btn sm ghost block", onclick:()=>{
        z.lieblinge = z.lieblinge.slice(); z.lieblinge[i] = futter.outfit().join("+") || "ohne"; speichern(); inhaltZeichnen();
      } }));
      reihe.appendChild(k);
    });
    box.appendChild(reihe);
    return box;
  }

  function inhaltZeichnen(){
    inhalt.innerHTML = "";
    if(tab.k === "lieblinge"){ inhalt.appendChild(lieblinge()); return; }
    if(tab.k === "salon") inhalt.appendChild(el("p", { class:"small muted", text:"Willkommen im Salon de toilettage! Frisur, Strähnchen und Fellfarbe kannst du mit allem anderen kombinieren." }));
    tab.plaetze.forEach(p=>{
      const sachen = NC.SACHEN.filter(x=>x.platz === p);
      const teil = el("div", { class:"stack", style:"gap:8px" });
      if(tab.plaetze.length > 1) teil.appendChild(el("h4", { text:PLATZ_NAME[p] }));
      const gitter = el("div", { class:"sachen" });
      if(p === "farbe"){
        const ohne = { id:"", name:"Ohne Strähnchen", fr:"sans couleur", platz:"farbe", standard:true };
        const keine = !futter.outfit().some(id=>(NC.sacheById(id) || {}).platz === "farbe");
        const b = el("button", { type:"button", class:"sache", "aria-pressed": keine ? "true" : "false", onclick:()=>{
          const aktiv = futter.outfit().find(id=>(NC.sacheById(id) || {}).platz === "farbe");
          if(aktiv){ futter.anziehen(aktiv); speichern(); buehneZeichnen(buehne); buehne.appendChild(blase); satz(); inhaltZeichnen(); }
        } });
        const d = el("div", { class:"gb-bild" }); d.innerHTML = Z.kopf("happy", 56, futter.outfit().filter(id=>(NC.sacheById(id) || {}).platz !== "farbe"));
        b.appendChild(d); b.appendChild(el("b", { text:ohne.name })); b.appendChild(el("em", { text:ohne.fr }));
        b.appendChild(el("span", { text: keine ? "so ist sie gerade" : "antippen" }));
        gitter.appendChild(b);
      }
      if(["kopf","ohr","augen","hals","koerper","pfoten","ding"].indexOf(p) >= 0){
        const aktiv = futter.outfit().find(id=>(NC.sacheById(id) || {}).platz === p);
        const b = el("button", { type:"button", class:"sache", "aria-pressed": aktiv ? "false" : "true", onclick:()=>{ if(aktiv) waehlen(NC.sacheById(aktiv)); } });
        const d = el("div", { class:"gb-bild" });
        const ohneListe = futter.outfit().filter(id=>id !== aktiv);
        d.innerHTML = ["koerper","pfoten","ding"].indexOf(p) >= 0 ? Z.ganz("happy", 58, ohneListe, { ohneOrt:true }) : Z.kopf("happy", 56, ohneListe);
        b.appendChild(d); b.appendChild(el("b", { text:"Nichts" })); b.appendChild(el("em", { text:"rien" }));
        b.appendChild(el("span", { text: aktiv ? "ablegen" : "so ist sie gerade" }));
        gitter.appendChild(b);
      }
      sachen.forEach(x=>gitter.appendChild(karte(x)));
      teil.appendChild(gitter);
      inhalt.appendChild(teil);
      merken(sachen.filter(x=>!x.standard && NC.sacheFrei(x)).map(x=>x.id));
    });
    tabsZeichnen();
  }

  const knoepfe = el("div", { class:"row gb-knoepfe" }, [
    btn("🎲 Überrasch mich", { cls:"btn sm", onclick:()=>{
      if(beschaeftigt) return;
      const frei = futter.sachenFrei();
      const neu = [];
      ["fell","frisur","farbe","kopf","ohr","augen","hals","koerper","pfoten","ding","kulisse"].forEach(p=>{
        const auswahl = frei.filter(x=>x.platz === p);
        const leerChance = ["fell","frisur","kulisse"].indexOf(p) >= 0 ? .35 : .45;
        if(auswahl.length && Math.random() > leerChance) neu.push(auswahl[Math.floor(Math.random() * auswahl.length)].id);
      });
      futter.setzen(neu.sort((a, b)=>NC.PLAETZE.indexOf(NC.sacheById(a).platz) - NC.PLAETZE.indexOf(NC.sacheById(b).platz)));
      speichern(); alles();
      buehne.classList.add("hopst"); herzen(buehne, 6, ["🎲","✨","💛"]); setTimeout(()=>buehne.classList.remove("hopst"), 700);
    } }),
    btn("📸 Foto", { cls:"btn sm", onclick:foto }),
    btn("Ausziehen", { cls:"btn sm ghost", onclick:()=>{ futter.ausziehen(); speichern(); alles(); } })
  ]);

  wrap.appendChild(buehne);
  wrap.appendChild(satzBox);
  wrap.appendChild(knoepfe);
  wrap.appendChild(zahlen);
  wrap.appendChild(leiste);
  wrap.appendChild(inhalt);
  alles();
  sheet("Zsuzsis Garderobe", [ wrap ], { noFocus:true });
}

/* kleine Karte für Zsuzsis Ecke */
function teaser(){
  const k = el("button", { type:"button", class:"gb-teaser", onclick:()=>garderobeSheet() });
  const b = el("div", { class:"gb-teaser-bild" });
  b.innerHTML = Z.ganz("happy", 86, futter.outfit(), { ort: futter.aufPlatz("kulisse") });
  k.appendChild(b);
  const n = neuZahl();
  const frei = futter.sachenFrei().length, alle = NC.SACHEN.filter(x=>!x.standard).length;
  k.appendChild(el("div", { style:"flex:1; min-width:0; text-align:left" }, [
    el("b", { text:"Zsuzsis Garderobe & Salon" }),
    el("p", { class:"tiny muted", style:"margin-top:3px", text:"Frisuren, Fellfarben, Kleider, Schuhe, Begleiter und Orte – " + frei + " von " + alle + " freigeschaltet." }),
    n ? el("span", { class:"chip s", style:"margin-top:6px", text:"🎁 " + n + " neu" }) : null
  ]));
  k.appendChild(el("span", { class:"gb-pfeil", text:"›" }));
  return k;
}

window.GARDEROBE = { garderobeSheet, teaser, neuZahl, foto };
})();
