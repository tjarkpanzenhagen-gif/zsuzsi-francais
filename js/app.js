/* Zsuzsi – Einstufung, Navigation, Start */
(function(){
"use strict";
const NC = window.NC, UI = window.UI;
const { el, esc, S } = NC;
const { card, btn, chip, lvlChip, bar, ring, banner, mascot, icon, Runner, sheet, closeSheet } = UI;

/* ---------- Daten zusammenstellen ---------- */
function buildData(){
  /* Die Wortschatzdateien überschneiden sich bei häufigen Wörtern: Dubletten herausnehmen */
  const raw = [].concat(window.VOCAB1||[], window.VOCAB2||[], window.VOCAB3||[], window.VOCAB4||[], window.VOCAB5||[], window.VOCAB6||[]);
  const seen = {}, vocab = [];
  raw.forEach(v=>{
    /* Akzente gehoeren zum Wort: sale (schmutzig) und sale (salzig) sind zwei Eintraege */
    const key = v.fr.toLowerCase() + "|" + v.pos;
    if(seen[key]) return;
    seen[key] = true; vocab.push(v);
  });
  const index = {}; vocab.forEach(v=>index[v.id]=v);
  const grammar = [].concat(window.GRAMMAR1||[], window.GRAMMAR2||[], window.GRAMMAR3||[])
    .sort((a,b)=> Number(a.id.slice(1)) - Number(b.id.slice(1)));
  const verbs = [].concat(window.VERBS1||[], window.VERBS2||[]);
  window.DATA = {
    vocab, vocabIndex:index, grammar, verbs,
    texts: window.TEXTS||[], listening: [].concat(window.LISTENING||[], window.LISTENING2||[]),
    roleplays: [].concat(window.ROLEPLAYS||[], window.ROLEPLAYS2||[]), phrases: window.PHRASES||[],
    placement: window.PLACEMENT||[],
    writing: [
      { id:"w01", title:"Du stellst dich vor", lvl:"A2", from:"Freie Aufgabe",
        prompt:"Stell dich auf Französisch vor: Name, Herkunft, was du studieren willst und warum Französisch.",
        hints:["Benutze je m'appelle, je viens de, je voudrais étudier.","Mindestens sechs Sätze."] },
      { id:"w02", title:"Ein Tag in deinem Leben", lvl:"A2", from:"Freie Aufgabe",
        prompt:"Beschreibe einen ganz normalen Tag von morgens bis abends.",
        hints:["Reflexive Verben: je me lève, je me couche.","Zeitangaben: d'abord, ensuite, puis, enfin."] },
      { id:"w03", title:"Dein letztes Wochenende", lvl:"A2", from:"Freie Aufgabe",
        prompt:"Erzähle, was du letztes Wochenende gemacht hast.",
        hints:["Passé composé, und denk an être bei aller, sortir, rester.","Mindestens acht Sätze."] },
      { id:"w04", title:"Eine E-Mail an die Universität", lvl:"B1", from:"Freie Aufgabe",
        prompt:"Schreib eine förmliche E-Mail, in der du dich nach dem Französischstudium erkundigst: Zulassung, Sprachniveau, Fristen.",
        hints:["Madame, Monsieur, ... und am Ende Je vous prie d'agréer mes salutations distinguées.","Siezen, keine Umgangssprache."] },
      { id:"w05", title:"Warum Lehramt?", lvl:"B1", from:"Freie Aufgabe",
        prompt:"Begründe auf Französisch, warum du Lehrerin werden möchtest. Nenne drei Gründe.",
        hints:["Gliedere mit d'abord, ensuite, enfin.","Benutze parce que, car und c'est pourquoi."] },
      { id:"w06", title:"Handy im Unterricht", lvl:"B1", from:"Freie Aufgabe",
        prompt:"Stellungnahme: Sollten Handys im Unterricht verboten sein? Nenne Argumente dafür und dagegen und beziehe am Ende Stellung.",
        hints:["Pro und Kontra trennen: d'un côté ... de l'autre côté ...","Schluss mit à mon avis oder en conclusion."] },
      { id:"w07", title:"Ein Buch vorstellen", lvl:"B1", from:"Freie Aufgabe",
        prompt:"Stell ein Buch vor, das dir wichtig ist: Inhalt in drei Sätzen, dann deine Meinung.",
        hints:["Inhaltsangaben stehen im Präsens.","Il s'agit de ... / L'auteur raconte ..."] },
      { id:"w08", title:"Mehrsprachigkeit", lvl:"B2", from:"Freie Aufgabe",
        prompt:"Erörtere: Welche Rolle sollte die Muttersprache im Fremdsprachenunterricht spielen?",
        hints:["Benutze Konnektoren wie en revanche, par conséquent, dans la mesure où.","Drei Absätze: These, Gegenthese, eigene Position."] },
      { id:"w09", title:"Textanalyse üben", lvl:"B2", from:"Freie Aufgabe",
        prompt:"Beschreibe in einem Absatz, wie man auf Französisch eine Textanalyse aufbaut, und benutze dabei die Fachbegriffe.",
        hints:["introduction, développement, conclusion","le narrateur, le champ lexical, la visée du texte"] },
      { id:"w10", title:"Brief an dich selbst", lvl:"B1", from:"Freie Aufgabe",
        prompt:"Schreib dir selbst einen Brief, den du am ersten Tag an der Uni liest. Was willst du dir mitgeben?",
        hints:["Futur simple: tu seras, tu auras, tu pourras.","Mindestens zehn Sätze."] }
    ]
  };
}

/* ---------- Einstufungstest ---------- */
function placementSet(){
  const P = window.DATA.placement;
  const seen = S.profile.placementSeen || [];
  const byLvl = { A1:[], A2:[], B1:[], B2:[] };
  P.forEach(p => byLvl[p.lvl] && byLvl[p.lvl].push(p));
  /* Beim Wiederholen zuerst Aufgaben, die noch nicht drankamen */
  function pick(list, n){
    const frisch = list.filter(p => seen.indexOf(p.id) < 0);
    let take = NC.sample(frisch, Math.min(n, frisch.length));
    if(take.length < n){
      const rest = list.filter(p => take.indexOf(p) < 0);
      take = take.concat(NC.sample(rest, Math.min(n - take.length, rest.length)));
    }
    return take;
  }
  return [].concat(pick(byLvl.A1, 4), pick(byLvl.A2, 7), pick(byLvl.B1, 7), pick(byLvl.B2, 4));
}
function runPlacement(host, done){
  const set = placementSet();
  const score = { A1:[0,0], A2:[0,0], B1:[0,0], B2:[0,0] };
  const bySkill = {};
  const items = set.map(p=>({
    type: p.type === "choice" ? "choice" : "translate",
    q: p.q, options: p.options, a: p.a, why: p.why,
    placeholder: p.skill === "Schreiben" ? "Satz auf Französisch" : "Antwort",
    onAnswer: (ok)=>{
      score[p.lvl][1]++; if(ok) score[p.lvl][0]++;
      if(!bySkill[p.skill]) bySkill[p.skill] = [0,0];
      bySkill[p.skill][1]++; if(ok) bySkill[p.skill][0]++;
    }
  }));
  const wrap = el("div",{class:"wrap"});
  wrap.appendChild(el("div",{},[ el("h2",{text:"Einstufung"}),
    el("p",{class:"tiny muted",text:set.length+" Aufgaben · nicht raten – lieber „Weiß ich nicht“ tippen"}) ]));
  const hr = el("div"); wrap.appendChild(hr);
  host.appendChild(wrap);
  Runner(hr, items, { onDone:()=>{
    const pct = l => score[l][1] ? score[l][0]/score[l][1] : 0;
    const raw = pct("A1")+pct("A2")+pct("B1")+pct("B2");
    const levelValue = NC.clamp(1 + raw*0.85, 1, 4.2);
    const skills = {};
    Object.keys(bySkill).forEach(k => skills[k] = bySkill[k][1] ? bySkill[k][0]/bySkill[k][1] : 0);
    S.profile.placement = { date:NC.today(), levelValue, byLevel:{A1:pct("A1"),A2:pct("A2"),B1:pct("B1"),B2:pct("B2")}, bySkill:skills };
    S.profile.placed = true;
    S.profile.level = NC.levelLabel(levelValue);
    /* Startwerte für die Kompetenzen, damit der erste Plan nicht blind ist */
    const map = { Grammatik:"Grammatik", Wortschatz:"Wortschatz", Konjugation:"Grammatik",
                  Schreiben:"Schreiben", Leseverstehen:"Lesen" };
    Object.keys(skills).forEach(k=>{
      const target = map[k]; if(!target) return;
      if(!S.skills[target]) S.skills[target] = { hits:[], xp:0 };
      const n = 6, good = Math.round(skills[k]*n);
      for(let i=0;i<n;i++) S.skills[target].hits.push(i < good ? 1 : 0);
    });
    ["Hören","Sprechen"].forEach(k=>{ if(!S.skills[k]) S.skills[k] = { hits:[0,0,1], xp:0 }; });
    /* Aufgaben merken, damit eine Wiederholung andere Fragen stellt */
    const alt = S.profile.placementSeen || [];
    S.profile.placementSeen = alt.concat(set.map(p => p.id)).slice(-54);
    NC.buildPlan(true);
    NC.saveNow();
    done(levelValue, skills);
  }});
}

/* ---------- Begrüßung / erster Start ---------- */
function onboarding(host, nav){
  let stepN = 0;
  function draw(){
    host.innerHTML = "";
    const wrap = el("div",{class:"wrap"});
    host.appendChild(wrap);

    if(stepN === 0){
      const m = el("div"); m.innerHTML = UI.mascotSVG("happy", 110);
      wrap.appendChild(el("div",{class:"center stack",style:"gap:14px; padding-top:18px"},[
        el("div",{class:"center"},[ m.firstChild ]),
        el("h1",{text:"Bonjour "+NC.vorname()+", ich bin Zsuzsi"}),
        el("p",{class:"muted",style:"max-width:46ch; margin:0 auto",
          text:"Ich bin nur für dich da, "+NC.vorname()+": Ich bringe dich von deinem jetzigen Französisch bis dahin, wo du zum Start deines Lehramtsstudiums stehen willst. Hören, Sprechen, Lesen, Schreiben, Grammatik und Wortschatz – ich merke mir, was noch wackelt. Und ab und zu hätte ich gern ein Leckerli."}),
        el("div",{class:"grid3",style:"margin-top:8px"},[
          mini(String(window.DATA.vocab.length), "Vokabeln"),
          mini(String(window.DATA.grammar.length), "Grammatikthemen"),
          mini(String(window.DATA.texts.length + window.DATA.listening.length), "Texte & Dialoge")
        ]),
        btn("Los geht's",{cls:"btn primary block",icon:"arrow",onclick:()=>{ stepN=1; draw(); }}),
        btn("Ich lerne schon auf einem anderen Gerät",{cls:"btn ghost block",onclick:()=>window.SYNC.verbindenSheet("", ()=>{
          if(S.profile.placed){ NC.buildPlan(); nav("start"); } else draw();
        })})
      ]));
      return;
    }
    if(stepN === 1){
      const name = el("input",{type:"text",placeholder:"Dein Name",value:S.profile.name||"Klara"});
      const mins = el("select",{},[10,15,20,30,45,60].map(m=>el("option",{value:String(m),text:m+" Minuten am Tag"})));
      mins.value = String(S.profile.dailyMin||30);
      const start = el("input",{type:"text",placeholder:"z.B. Oktober 2027",value:S.profile.examDate||""});
      const goals = ["Sicher sprechen","Grammatik festigen","Großer Wortschatz","Texte verstehen","Richtig schreiben","Prüfung bestehen"];
      const chosen = new Set(S.profile.goals||[]);
      const gbox = el("div",{class:"row tight"});
      goals.forEach(g=>{
        const b = btn(g,{cls:"btn sm"+(chosen.has(g)?" primary":""),onclick:()=>{
          if(chosen.has(g)) chosen.delete(g); else chosen.add(g);
          b.className = "btn sm"+(chosen.has(g)?" primary":"");
        }});
        gbox.appendChild(b);
      });
      wrap.appendChild(el("h1",{text:"Erst ein paar Eckdaten"}));
      wrap.appendChild(card([ el("div",{class:"stack",style:"gap:13px"},[
        el("label",{class:"field"},[ document.createTextNode("Wie soll ich dich nennen?"), name ]),
        el("label",{class:"field"},[ document.createTextNode("Wie viel Zeit hast du täglich?"), mins ]),
        el("label",{class:"field"},[ document.createTextNode("Wann beginnt dein Studium?"), start ]),
        el("div",{class:"field"},[ document.createTextNode("Was ist dir am wichtigsten? Tippe an, was passt – mehrere sind möglich."), gbox ])
      ])]));
      wrap.appendChild(btn("Weiter zur Einstufung",{cls:"btn primary block",icon:"arrow",onclick:()=>{
        S.profile.name = name.value.trim() || "Klara";
        S.profile.dailyMin = Number(mins.value);
        S.profile.examDate = start.value.trim();
        S.profile.goals = Array.from(chosen);
        NC.saveNow();
        stepN = 2; draw();
      }}));
      return;
    }
    if(stepN === 2){
      wrap.appendChild(el("h1",{text:"Wo stehst du gerade?"}));
      wrap.appendChild(mascot(NC.anrede("Jetzt kommen rund zwanzig Aufgaben, {name}, vom Einfachen zum Schweren – etwa zehn Minuten.")+" Wenn du etwas nicht weißt, tippe auf <strong>„Weiß ich nicht“</strong> statt zu raten. Ich baue deinen Plan aus dem Ergebnis, und es ist völlig in Ordnung, wenn hinten nichts mehr geht.", "calm", 56));
      wrap.appendChild(btn("Einstufung starten",{cls:"btn primary block",icon:"play",onclick:()=>{ stepN=3; draw(); }}));
      wrap.appendChild(btn("Überspringen – ich starte bei A2",{cls:"btn ghost block",onclick:()=>{
        S.profile.placement = { date:NC.today(), levelValue:2.1, byLevel:{}, bySkill:{} };
        S.profile.placed = true; S.profile.level = "A2";
        NC.buildPlan(true); NC.saveNow(); nav("start");
      }}));
      return;
    }
    if(stepN === 3){
      runPlacement(host, (lv, skills)=>{ stepN = 4; window.__pl = { lv, skills }; draw(); });
      return;
    }
    const { lv, skills } = window.__pl || { lv:2, skills:{} };
    const lab = NC.levelLabel(lv);
    const sorted = Object.keys(skills).sort((a,b)=>skills[a]-skills[b]);
    const plan = NC.buildPlan(true);
    wrap.appendChild(el("h1",{text:"Dein Ergebnis"}));
    wrap.appendChild(card([
      el("div",{class:"row"},[
        el("div",{},[ el("p",{class:"tiny muted",text:"DU STARTEST BEI"}), el("h2",{style:"font-size:2.4rem",text:lab}) ]),
        el("div",{class:"spacer"}), ring(NC.clamp((lv-1)/3.4,0,1), 80, lab)
      ]),
      el("p",{class:"small muted",style:"margin-top:10px",
        text:"Bis zum Studienbeginn soll daraus ein sicheres B1 mit B2-Anteilen werden. Das ist in deiner Zeit zu schaffen, wenn du dranbleibst."})
    ], "pop"));
    if(sorted.length) wrap.appendChild(mascot(
      "Am wackeligsten war <strong>"+esc(sorted[0])+"</strong>"+(sorted[1]?" und <strong>"+esc(sorted[1])+"</strong>":"")
      +". Genau da setze ich an, "+esc(NC.vorname())+". Deinen Tagesplan baue ich jeden Morgen neu – du musst nie überlegen, was dran ist.", "think", 56));
    const lst = el("div",{class:"stack",style:"gap:7px"});
    plan.blocks.forEach(b=>{
      const d = NC.BLOCK_DEFS[b.k];
      const r = el("div",{class:"listrow"});
      const i = el("span",{style:"color:var(--accent)"}); i.innerHTML = icon(d.icon,19);
      r.appendChild(i.firstChild);
      r.appendChild(el("div",{class:"meta"},[ el("b",{text:d.label}), el("span",{text:b.min+" Minuten"}) ]));
      lst.appendChild(r);
    });
    wrap.appendChild(card([ el("h3",{text:"Deine erste Einheit"}),
      el("p",{class:"small muted",style:"margin-top:3px",text:S.profile.dailyMin+" Minuten, auf dein Ergebnis zugeschnitten"}),
      el("div",{style:"margin-top:11px"},[lst]) ]));
    wrap.appendChild(btn("Anfangen",{cls:"btn primary block",icon:"play",onclick:()=>nav("start")}));
  }
  draw();
}
function mini(k,l){ return el("div",{class:"tile center"},[ el("span",{class:"k",text:k}), el("span",{class:"l",text:l}) ]); }

/* ---------- Navigation ---------- */
const NAV = [
  { k:"start",         label:"Start",       icon:"home",     tab:true },
  { k:"vokabeln",      label:"Vokabeln",    icon:"book",     tab:true },
  { k:"grammatik",     label:"Grammatik",   icon:"grid",     tab:true },
  { k:"ueben",         label:"Üben",        icon:"target",   tab:true },
  { k:"konjugation",   label:"Konjugation", icon:"swap",     unter:"ueben" },
  { k:"hoeren",        label:"Hören",       icon:"ear",      unter:"ueben" },
  { k:"lesen",         label:"Lesen",       icon:"text",     unter:"ueben" },
  { k:"sprechen",      label:"Sprechen",    icon:"chat",     unter:"ueben" },
  { k:"schreiben",     label:"Schreiben",   icon:"pen",      unter:"ueben" },
  { k:"eigene",        label:"Eigene Wörter", icon:"plus",   unter:"ueben" },
  { k:"tipps",         label:"Tipps & Fallen", icon:"bulb",  unter:"ueben" },
  { k:"fortschritt",   label:"Fortschritt", icon:"chart",    tab:true },
  { k:"einstellungen", label:"Einstellungen", icon:"settings" },
  { k:"dev",           label:"Entwickler", icon:"settings" }      /* versteckt: nur ueber #dev */
];
let current = "start";

function render(view, arg, blockKey){
  const main = document.getElementById("main");
  UI.closeSheet();
  NC.speech.stop();
  main.innerHTML = "";
  current = view;
  const unter = (NAV.find(n=>n.k===view) || {}).unter;
  document.querySelectorAll("[data-nav]").forEach(b=>{
    if(b.dataset.nav === view || b.dataset.nav === unter) b.setAttribute("aria-current","page"); else b.removeAttribute("aria-current");
  });
  document.body.classList.toggle("onboarding", view === "einstufung");
  if(view === "einstufung"){ onboarding(main, nav); window.scrollTo(0,0); updateHeader(); return; }
  const fn = window.VIEWS[view] || window.VIEWS.start;
  try{ fn(main, nav, arg, blockKey); }
  catch(e){
    main.appendChild(el("div",{class:"wrap"},[ card([
      el("h2",{text:"Da ist etwas schiefgegangen"}),
      el("p",{class:"small muted",style:"margin-top:6px",text:"Diese Ansicht konnte nicht geladen werden. Dein Fortschritt ist gespeichert."}),
      el("p",{class:"tiny muted",style:"margin-top:6px",text:String(e && e.message || e)}),
      el("div",{class:"row",style:"margin-top:11px"},[ btn("Zurück zum Start",{cls:"btn primary",onclick:()=>nav("start")}) ])
    ])]));
  }
  window.scrollTo(0,0);
  updateHeader();
}
function nav(view, arg, blockKey){
  if(!S.profile.placed && view !== "einstufung" && view !== "dev"){ render("einstufung"); return; }
  const known = NAV.some(n=>n.k===view) || view==="einstufung";
  const v = known ? view : "start";
  if(!arg && location.hash.slice(1) !== v){ try{ location.hash = v; }catch(e){} }
  render(v, arg, blockKey);
}
function updateHeader(){
  const st = document.getElementById("streakPill");
  if(st){
    window.FUTTER.kopfPille(st);
    st.style.display = S.profile.placed ? "" : "none";
  }
}

/* Kleines DEV-Schild oben, solange der Entwicklermodus an ist */
function devPill(){
  if(!window.DEV || !window.DEV.an() || document.getElementById("devPill")) return;
  const top = document.getElementById("topbar");
  const p = el("button",{type:"button",id:"devPill",class:"pill",text:"DEV",title:"Entwicklermodus",
    style:"font-weight:800; letter-spacing:.06em; cursor:pointer; border:1px solid var(--line)",onclick:()=>nav("dev")});
  const sb = top.querySelector(".iconbtn");
  top.insertBefore(p, sb);
}

/* ---------- Start ---------- */
function boot(){
  NC.load();
  buildData();
  window.applyTheme && window.applyTheme();

  /* Kopfzeile */
  const top = document.getElementById("topbar");
  const brand = el("div",{class:"brand"});
  const ms = el("div"); ms.innerHTML = UI.mascotSVG("calm", 30);
  brand.appendChild(ms.firstChild);
  brand.appendChild(el("span",{text:"Zsuzsi"}));
  brand.style.cursor = "pointer";
  /* 7x schnell auf das Logo tippen oeffnet den Entwicklermodus (auch in der installierten App ohne Adresszeile) */
  let tipps = [];
  brand.addEventListener("click",()=>{
    const jetzt = Date.now();
    tipps = tipps.filter(t=>jetzt - t < 2500); tipps.push(jetzt);
    if(tipps.length >= 7){ tipps = []; if(window.DEV) window.DEV.setDev(true); devPill(); nav("dev"); return; }
    if(S.profile.placed) nav("start");
  });
  top.appendChild(brand);
  top.appendChild(el("div",{class:"sp"}));
  const pill = el("button",{type:"button",class:"pill napfpille",id:"streakPill",style:"display:none","aria-label":"Zsuzsis Napf",
    onclick:()=>NC.futter.bereit() ? window.FUTTER.fuetternSheet() : window.FUTTER.eckeSheet()});
  top.appendChild(pill);
  const sb = el("button",{class:"iconbtn",type:"button","aria-label":"Einstellungen",onclick:()=>nav("einstellungen")});
  sb.innerHTML = UI.icon("settings",20);
  top.appendChild(sb);

  /* Seitennavigation */
  const side = document.getElementById("sidenav");
  const groups = [["Täglich",["start","vokabeln","grammatik","konjugation"]],
                  ["Fertigkeiten",["hoeren","lesen","sprechen","schreiben"]],
                  ["Mehr",["eigene","tipps","fortschritt","einstellungen"]]];
  groups.forEach(([title, keys])=>{
    side.appendChild(el("div",{class:"navgroup",text:title}));
    keys.forEach(k=>{
      const n = NAV.find(x=>x.k===k);
      const b = el("button",{type:"button",dataset:{nav:k},onclick:()=>nav(k)});
      const i = el("span"); i.innerHTML = UI.icon(n.icon,18);
      b.appendChild(i.firstChild); b.appendChild(el("span",{text:n.label}));
      side.appendChild(b);
    });
  });

  /* Tableiste */
  const tabs = document.getElementById("tabbar");
  NAV.filter(n=>n.tab).forEach(n=>{
    const b = el("button",{type:"button",dataset:{nav:n.k},"aria-label":n.label,onclick:()=>nav(n.k)});
    const i = el("span"); i.innerHTML = UI.icon(n.icon,21);
    b.appendChild(i.firstChild); b.appendChild(el("span",{text:n.label}));
    tabs.appendChild(b);
  });

  window.addEventListener("zsuzsi-gefuettert", ()=>{
    updateHeader();
    if(current === "start" && !document.querySelector(".sheet") && !document.querySelector("#main input:focus, #main textarea:focus")){
      const y = window.scrollY; render("start"); window.scrollTo(0, y);
    }
  });
  window.addEventListener("zsuzsi-abgeglichen", ()=>{
    updateHeader();
    window.applyTheme && window.applyTheme();
    if(document.querySelector(".sheet")) return;          /* mitten im Dialog nichts umbauen */
    if(!S.profile.placed) return;
    if(current === "einstufung"){ NC.buildPlan(); nav("start"); return; }
    if(current === "start" || current === "fortschritt"){ const y = window.scrollY; render(current); window.scrollTo(0, y); }
  });
  window.addEventListener("hashchange", ()=>{
    const h = location.hash.slice(1);
    if(h === "dev"){ if(current !== "dev") render("dev"); devPill(); return; }
    if(!S.profile.placed){ if(current !== "einstufung") render("einstufung"); return; }
    if(h && h !== current && NAV.some(n=>n.k===h)) render(h);
  });

  if(!NC.storageOK){
    document.getElementById("main").appendChild(el("div",{class:"wrap"},[
      banner("Dein Browser lässt kein Speichern zu (oft im privaten Modus). Du kannst alles üben, aber dein Fortschritt geht beim Schließen verloren.", "warn", "info")
    ]));
  }

  if(location.hash.slice(1) === "dev"){
    render("dev");
  }else if(!S.profile.placed){
    document.body.classList.add("onboarding");
    render("einstufung");
  }else{
    NC.buildPlan();
    const h = location.hash.slice(1);
    render(NAV.some(n=>n.k===h) ? h : "start");
    NC.remind.schedule();
  }

  NC.activity.start();
  devPill();
  window.SYNC.start();
  /* verpasste Tage aus der Vorratsdose ueberbruecken – erst nach dem Abgleich, denn vielleicht
     wurde Zsuzsi gestern auf dem anderen Geraet gefuettert */
  function doseNachsehen(){
    if(!S.profile.placed) return;
    const frueher = NC.futter.regelnNachziehen();   /* einmalig: neue Regeln der Vorratsdose */
    const tage = NC.futter.dosePruefen();
    if(frueher || tage){ updateHeader(); if(current === "start" && !document.querySelector(".sheet")) render("start"); }
    if(frueher) setTimeout(()=>window.FUTTER.regelnHinweis(frueher, tage), 900);
    else if(tage) setTimeout(()=>window.FUTTER.doseHinweis(tage), 900);
  }
  window.SYNC.nachErstem(doseNachsehen);
  /* App bleibt auf dem Handy oft tagelang offen: beim Zurueckkommen an einem neuen Tag alles auffrischen */
  let tagGesehen = NC.today();
  document.addEventListener("visibilitychange", ()=>{
    if(document.visibilityState !== "visible" || NC.today() === tagGesehen) return;
    tagGesehen = NC.today();
    const sw = navigator.serviceWorker && navigator.serviceWorker.controller;
    if(sw) sw.postMessage({ type:"auffrischen" });
    if(!S.profile.placed) return;
    NC.buildPlan();
    setTimeout(doseNachsehen, 2500);   /* kurz auf den Abgleich warten */
    updateHeader();
    if(current === "start" && !document.querySelector(".sheet")) render("start");
  });
  /* neue Fassung liegt bereit: anbieten, nicht mitten in der Übung neu laden */
  window.addEventListener("zsuzsi:neu", ()=>{
    if(document.getElementById("neuToast")) return;
    const t = el("div",{class:"toast",id:"neuToast",role:"status"},[
      el("span",{class:"small",style:"flex:1",text:"Zsuzsi hat etwas Neues gelernt."}),
      btn("Neu laden",{cls:"btn sm primary",onclick:()=>location.reload()}),
      btn("",{cls:"btn sm ghost",icon:"x",aria:"Später",onclick:()=>t.remove()})
    ]);
    window.UI.toast(t);
  });
  /* Link von einem anderen Geraet: #verbinden=<code> */
  const vh = location.hash.match(/^#verbinden=(.+)$/);
  if(vh){
    const code = decodeURIComponent(vh[1]);
    try{ history.replaceState(null, "", location.pathname + location.search); }catch(e){}
    if(window.SYNC.code !== window.SYNC.normCode(code))
      window.SYNC.verbindenSheet(code, ()=>{ if(S.profile.placed){ NC.buildPlan(); nav("start"); } });
  }

  /* Zusatzfunktionen nachladen und die Ansicht auffrischen, wenn sie da sind */
  Promise.all([ NC.speech.init(), NC.dict.init(), NC.ai.init() ]).then(()=>{
    if(document.querySelector(".sheet")) return;
    if((S.profile.placed && current === "sprechen") || current === "dev") render(current);
  });
  setTimeout(()=>{ if(S.profile.placed && current === "start") updateHeader(); }, 300);
}

if(document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot);
else boot();
})();
