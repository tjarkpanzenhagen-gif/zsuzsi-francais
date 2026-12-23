/* Zsuzsi – Ansichten: Start, Vokabeln, eigene Liste, Grammatik, Konjugation */
(function(){
"use strict";
const NC = window.NC, UI = window.UI;
const { el, esc, S } = NC;
const { card, btn, chip, lvlChip, bar, ring, banner, mascot, icon, sheet, closeSheet, Runner, speakBtn } = UI;
const V = {};

/* =================== START =================== */
V.start = function(host, nav){
  const plan = NC.buildPlan();
  const wrap = el("div", { class:"wrap" });
  const due = NC.srs.dueIds(NC.allVocabIds()).length;
  const streak = NC.futter.reihe();
  const mins = NC.minutesToday();
  const prog = NC.planProgress();
  const hour = new Date().getHours();
  const greet = hour < 11 ? "Bonjour" : (hour < 18 ? "Bon après-midi" : "Bonsoir");
  const name = ", "+esc(NC.vorname());

  const nextBlock = plan.blocks.find(b => !b.done);
  const tipLines = [
    "Fünfzehn ehrliche Minuten schlagen zwei Stunden, die du dir vornimmst und nicht machst, {name}.",
    "Jede Vokabel heute ist eine weniger, die dir im Studium fehlt.",
    "Ich bin so froh, dass du da bist, {name}. Los geht's!",
    "Artikel immer mitsprechen: nicht <em>maison</em>, sondern <em>la maison</em>.",
    "Lies die Beispielsätze laut mit. Dein Mund lernt mit.",
    "Fehler sind die Stellen, an denen du gleich besser wirst.",
    "Wenn du nicht weiterkommst: Tipp holen, nicht aufgeben."
  ];
  const line = NC.anrede(prog >= 1 ? "Heute ist alles erledigt, {name}. <strong>Richtig stark.</strong> Mehr geht natürlich immer."
    : (mins > 0 ? "Du bist schon <strong>"+mins+" "+NC.plural(mins, "Minute", "Minuten")+"</strong> dabei, {name}. Weiter so!"
    : (streak >= 3 ? "Zsuzsi hat <strong>"+streak+" Tage</strong> in Folge ihr Leckerli bekommen. Lass sie nicht hungern, {name}!" : NC.pick(tipLines))));

  wrap.appendChild(el("div", {}, [
    el("p", { class:"eyebrow", text: new Date().toLocaleDateString("de-DE", { weekday:"long", day:"numeric", month:"long" }) }),
    el("h1", { style:"margin-top:5px", text: greet + name }),
    el("p", { class:"small muted", style:"margin-top:7px", html: line })
  ]));
  const napf = window.FUTTER.napfKarte();
  const leckerliWartet = NC.futter.bereit();
  if(leckerliWartet) wrap.appendChild(napf);

  /* Tagesplan */
  const planCard = card([], "pop");
  planCard.appendChild(el("div", { class:"row" }, [
    el("div", {}, [ el("h2", { text:"Deine Einheit heute" }),
                    el("p", { class:"muted small", text: plan.goalMin+" Minuten · auf dich zugeschnitten" }) ]),
    el("div", { class:"spacer" }),
    ring(prog, 46, Math.round(prog*100)+"%")
  ]));
  planCard.appendChild(el("div", { style:"margin-top:14px" }, [ nextBlock
    ? btn((prog > 0 ? "Weiter: " : "Los geht's: ")+NC.BLOCK_DEFS[nextBlock.k].label, { cls:"btn primary block", icon:"play",
        onclick:()=>{ const d=NC.BLOCK_DEFS[nextBlock.k]; nav(d.mode, d.arg, nextBlock.k); } })
    : btn("Freies Üben", { cls:"btn block", icon:"play", onclick:()=>nav("vokabeln","mix") }) ]));
  const list = el("div", { class:"timeline", style:"margin-top:16px" });
  plan.blocks.forEach(b=>{
    const def = NC.BLOCK_DEFS[b.k];
    const row = el("button", { class:"listrow", type:"button",
      dataset:{ state: b.done ? "done" : (b === nextBlock ? "next" : "open") },
      onclick:()=>nav(def.mode, def.arg, b.k) });
    const ic = el("span", { style:"color:var(--accent)" }); ic.innerHTML = icon(def.icon, 20);
    row.appendChild(ic);
    row.appendChild(el("div", { class:"meta" }, [
      el("b", { text:def.label }),
      el("span", { text: b.k==="review" ? b.min+" Min · "+b.n+" Wörter" : b.min+" Min · "+def.skill })
    ]));
    row.appendChild(b.done ? chip("erledigt","a") : (b===nextBlock ? chip("als Nächstes","s") : chip("offen")));
    if(b.done) row.style.opacity = ".62";
    list.appendChild(row);
  });
  planCard.appendChild(list);
  wrap.appendChild(planCard);
  if(!leckerliWartet) wrap.appendChild(napf);

  /* Zahlen */
  const g = NC.goalProgress();
  wrap.appendChild(el("div", { class:"grid3" }, [
    el("button", { class:"tile", type:"button", onclick:()=>nav("vokabeln","due") }, [
      el("span", { class:"k", text:String(due) }), el("span", { class:"l", text:"Wörter fällig" }) ]),
    el("button", { class:"tile", type:"button", onclick:()=>nav("fortschritt") }, [
      el("span", { class:"k", text:NC.levelLabel(NC.overallLevel()) }), el("span", { class:"l", text:"geschätztes Niveau" }) ]),
    el("button", { class:"tile", type:"button", onclick:()=>nav("fortschritt") }, [
      el("span", { class:"k", text:Math.round(g.pct*100)+"%" }), el("span", { class:"l", text:"Weg zum Ziel" }) ])
  ]));

  /* Streak */
  const days = [];
  const nachholbar = NC.futter.nachholbar();
  for(let i=6;i>=0;i--){
    const k = NC.addDays(NC.today(), -i);
    const m = S.streak.days[k] || 0;
    const fed = S.zsuzsi.fed[k] || (S.zsuzsi.dose && S.zsuzsi.dose[k] ? "dose" : "");
    const nachAm = NC.nachgeholtAm(fed);
    const offen = !fed && nachholbar.indexOf(k) >= 0;
    days.push(el("i", { class: fed ? "on" : offen ? "nach" : (m > 0 ? "half" : ""),
      title:NC.deDate(k)+": "+Math.round(m)+" Min"+(fed === "dose" ? " · aus der Vorratsdose" : nachAm ? " · nachgeholt am "+NC.deDate(nachAm) : fed ? " · "+NC.leckerliById(fed).name : offen ? " · kann heute nachgeholt werden" : "") },
      fed ? [fed === "dose" ? "🥫" : NC.leckerliById(fed).e] : offen ? ["⏳"] : null));
  }
  wrap.appendChild(card([
    el("div", { class:"row" }, [
      el("h3", { text:"Die letzten sieben Tage" }), el("div", { class:"spacer" }),
      el("span", { class:"pill flame" }, [ el("span", { text:"🔥", "aria-hidden":"true" }),
                                           document.createTextNode(streak+" "+NC.plural(streak,"Tag","Tage")) ])
    ]),
    el("div", { class:"cal", style:"margin-top:11px" }, days),
    el("p", { class:"tiny muted", style:"margin-top:9px",
              text:(nachholbar.length ? "⏳ = heute noch nachholbar, dann sind es wieder "+NC.futter.reiheGerettet()+" Tage. " : "")+"Mit Leckerli = Zsuzsi wurde gefüttert. Rekord: "+NC.futter.beste()+" "+NC.plural(NC.futter.beste(),"Tag","Tage")+" · insgesamt "+Math.round(S.stats.minutes)+" "+NC.plural(Math.round(S.stats.minutes),"Minute","Minuten")+" gelernt" })
  ], "flat"));

  host.appendChild(wrap);
};

/* =================== ÜBEN =================== */
V.ueben = function(host, nav){
  const D = window.DATA;
  const fertig = (stand, alle)=>alle.filter(x=>(stand[x.id] || {}).done).length + " von " + alle.length;
  const texte = S.writing.count || 0;
  host.appendChild(el("div", { class:"wrap" }, [
    el("div", {}, [ el("h1", { text:"Üben" }),
      el("p", { class:"small muted", style:"margin-top:7px", text:"Worauf hast du gerade Lust? Alles hier zählt für dein Tagesziel." }) ]),
    el("div", { class:"grid2" }, [
      quick("Hören", "ear", fertig(S.listening, D.listening)+" Dialogen", ()=>nav("hoeren")),
      quick("Lesen", "text", fertig(S.texts, D.texts)+" Texten", ()=>nav("lesen")),
      quick("Sprechen", "chat", fertig(S.roleplays, D.roleplays)+" Gesprächen", ()=>nav("sprechen")),
      quick("Schreiben", "pen", texte+" "+NC.plural(texte, "Text", "Texte")+" geschrieben", ()=>nav("schreiben")),
      quick("Konjugation", "swap", D.verbs.length+" Verben in allen Zeiten", ()=>nav("konjugation")),
      quick("Eigene Wörter", "plus", S.own.length+" in deiner Liste", ()=>nav("eigene")),
      quick("Tipps & Fallen", "bulb", D.phrases.length+" typische Fehler", ()=>nav("tipps"))
    ])
  ]));
};
function quick(title, ic, sub, onclick){
  const b = el("button", { class:"tile", type:"button", onclick });
  const i = el("span", { style:"color:var(--accent)" }); i.innerHTML = icon(ic, 19);
  b.appendChild(i.firstChild);
  b.appendChild(el("b", { style:"font-weight:700", text:title }));
  b.appendChild(el("span", { class:"l", text:sub }));
  return b;
}

/* =================== VOKABELN =================== */
/* "der Tag, die Tageszeit (morgens)" -> ["der tag", "die tageszeit"] */
function bedeutungen(de){ return de.toLowerCase().replace(/\(.*?\)/g, "").split(/[,;/]/).map(x=>x.trim()).filter(x=>x && x !== "dass"); }
function gleichbedeutend(v, x){ const t = bedeutungen(v.de); return bedeutungen(x.de).some(d=>t.includes(d)); }
/* v zuerst, dann andere Woerter mit derselben Bedeutung (le jour / la journée): die sind auch richtig */
function richtigeAntworten(v){
  return [ v.fr ].concat(window.DATA.vocab.filter(x=>x.pos === v.pos && x.id !== v.id && gleichbedeutend(v, x)).map(x=>x.fr));
}
function bedeutungWaehlen(v, mehr){
  const pool = window.DATA.vocab.filter(x=>x.pos === v.pos && x.id !== v.id && !gleichbedeutend(v, x));
  return Object.assign({
    type:"choice", lead:"Was heißt das?", q:v.fr,
    options:[ v.de ].concat(NC.sample(pool, 3).map(x=>x.de)), a:[ v.de ],
    skill:"Wortschatz", srsId:v.id, speak:v.fr, why: beispiel(v)
  }, mehr);
}
function beispiel(v){ return v.ex ? v.ex + (v.exDe ? " – " + v.exDe : "") : ""; }
/* neues Wort: erst raten und kennenlernen, gewertet wird erst das Schreiben danach */
function kennenlernen(v){
  return bedeutungWaehlen(v, {
    lead:"Neues Wort – rate ruhig, das zählt noch nicht", probe:true, srsId:null,
    q: v.fr + (v.pos === "nom" && v.pl ? "  (Pl. les "+v.pl+")" : ""),
    why: [ v.note, beispiel(v) ].filter(Boolean).join(" "),
    pre: ()=> el("div", { class:"row tight", style:"margin-bottom:12px" }, [
      lvlChip(v.lvl), chip(v.topic), chip(posLabel(v.pos)),
      NC.speech.available() ? speakBtn(v.fr, "Anhören") : null
    ])
  });
}
function schreiben(v){
  const nomen = v.pos === "nom";
  return {
    type:"translate", lead: nomen ? "Mit Artikel schreiben" : "Auf Französisch schreiben",
    q: v.de + (v.pos === "verbe" ? "  (Infinitiv)" : ""),
    a: richtigeAntworten(v), skill:"Wortschatz", srsId:v.id, speak:v.fr,
    hint: nomen && v.g ? "Artikel + Wort, "+(v.g === "f" ? "weiblich" : "männlich") : v.fr.slice(0, 2)+"…",
    why: [ v.note, beispiel(v) ].filter(Boolean).join(" ")
  };
}
function wiederholen(v){
  const c = NC.srs.get(v.id);
  const items = [ c.seen % 3 === 2 ? bedeutungWaehlen(v) : schreiben(v) ];
  if(v.pos === "nom" && /^(le|la) /.test(v.fr) && c.seen >= 2 && c.seen % 4 === 0){
    items.push({
      type:"choice", lead:"Welcher Artikel?", q:"___ "+v.w,
      options: ["le","la"], a:[ v.g === "f" ? "la" : "le" ], skill:"Wortschatz", speak:v.fr,
      why: "Es heißt "+v.fr+"."+(v.pl ? " Plural: les "+v.pl+"." : "")
    });
  }
  if(v.pos === "adj" && v.fem && c.seen >= 2 && c.seen % 5 === 0){
    items.push({
      type:"translate", lead:"Weibliche Form", q:"Wie lautet die weibliche Form von « "+v.fr+" » ?",
      a:[ v.fem ], skill:"Grammatik", speak:v.fem, hint:"Meist kommt ein -e dazu.",
      why: v.fr + " / " + v.fem
    });
  }
  return items;
}
/* Neue Woerter in Vierergruppen: erst alle vier kennenlernen, dann gemischt abrufen.
   So liegen zwischen Sehen und Schreiben ein paar andere Woerter. */
function uebungen(list){
  const alt = [], neu = [], out = [];
  list.forEach(v=>{ const c = NC.srs.get(v.id); (c && c.seen ? alt : neu).push(v); });
  while(alt.length || neu.length){
    alt.splice(0, 5).forEach(v=>out.push(...wiederholen(v)));
    const vier = neu.splice(0, 4);
    out.push(...vier.map(kennenlernen), ...NC.shuffle(vier).map(schreiben));
  }
  return out;
}
function posLabel(p){
  return { nom:"Nomen", verbe:"Verb", adj:"Adjektiv", adv:"Adverb", prep:"Präposition",
           conj:"Konjunktion", expr:"Wendung", pron:"Pronomen", num:"Zahlwort" }[p] || p;
}
V.vokabeln = function(host, nav, arg, blockKey){
  const D = window.DATA;
  const wrap = el("div", { class:"wrap" });
  host.appendChild(wrap);
  const all = D.vocab.concat(S.own);
  const ids = all.map(v=>v.id);

  function run(list, title, subtitle){
    if(!list.length){
      wrap.innerHTML = "";
      wrap.appendChild(el("h1", { text:title }));
      wrap.appendChild(card([ mascot(NC.anrede("Hier ist gerade nichts offen, {name}. Nimm dir neue Wörter vor oder wiederhole die schweren."), "calm", 52) ]));
      wrap.appendChild(el("div", { class:"row" }, [
        btn("Neue Wörter", { cls:"btn primary", onclick:()=>start("new") }),
        btn("Schwere Wörter", { cls:"btn", onclick:()=>start("hard") }),
        btn("Zurück", { cls:"btn ghost", onclick:()=>nav("start") })
      ]));
      return;
    }
    wrap.innerHTML = "";
    wrap.appendChild(el("div", { class:"row" }, [
      btn("", { cls:"btn sm ghost", icon:"back", aria:"Zurück", onclick:()=>nav("vokabeln") }),
      el("div", {}, [ el("h2", { text:title }), el("p", { class:"tiny muted", text:subtitle }) ])
    ]));
    const hostR = el("div"); wrap.appendChild(hostR);
    Runner(hostR, uebungen(list), { skill:"Wortschatz", wiederholen:true, onDone:()=>{ if(blockKey) NC.finishBlock(blockKey); nav(blockKey?"start":"vokabeln"); } });
  }
  function start(mode){
    const byId = {}; all.forEach(v=>byId[v.id]=v);
    /* aus dem Tagesplan: so viele, wie dort stehen */
    const block = blockKey && S.plan && S.plan.blocks.find(b=>b.k === blockKey);
    const zahl = (sonst)=>(block && block.n) || sonst;
    if(mode === "due"){
      const d = NC.srs.dueIds(ids).map(id=>byId[id]).filter(Boolean);
      d.sort((x, y)=>NC.srs.get(x.id).due < NC.srs.get(y.id).due ? -1 : 1);   /* am laengsten ueberfaellig zuerst */
      const n = Math.min(zahl(22), d.length);
      run(d.slice(0, n), "Wiederholen", d.length > n ? n+" von "+d.length+" fälligen Wörtern" : n+" fällige "+NC.plural(n, "Wort", "Wörter"));
    }else if(mode === "new"){
      const rank = NC.userRank();
      const fresh = all.filter(v => NC.srs.isNew(v.id) && NC.levelRank(v.lvl||"A2") <= rank+1);
      const neu = NC.sample(fresh, zahl(12));
      run(neu, "Neue Wörter", neu.length+" frische "+NC.plural(neu.length, "Vokabel", "Vokabeln")+" auf deinem Niveau");
    }else if(mode === "hard"){
      const hard = NC.srs.hardest(ids, 16).map(id=>byId[id]).filter(Boolean);
      run(hard, "Schwere Wörter", "die, die dir bisher am wenigsten geblieben sind");
    }else if(mode === "mix"){
      const d = NC.srs.dueIds(ids).map(id=>byId[id]).filter(Boolean).slice(0,10);
      const fresh = NC.sample(all.filter(v=>NC.srs.isNew(v.id) && NC.levelRank(v.lvl||"A2") <= NC.userRank()+1), 8);
      run(NC.shuffle(d.concat(fresh)), "Gemischt", "Wiederholung und neue Wörter");
    }else if(mode === "own"){
      run(NC.sample(S.own, Math.min(15, S.own.length)), "Eigene Wörter", "aus deiner Liste");
    }else if(typeof mode === "object" && mode.topic){
      const pool = all.filter(v => v.topic === mode.topic);
      run(NC.sample(pool, 14), mode.topic, pool.length+" Wörter in diesem Thema");
    }
  }
  if(arg && arg !== "menu"){ start(arg); return; }

  /* Menü */
  wrap.appendChild(el("h1", { text:"Vokabeln" }));
  const dueN = NC.srs.dueIds(ids).length;
  const newN = all.filter(v=>NC.srs.isNew(v.id)).length;
  const hardN = NC.srs.hardest(ids, 50).length;
  const knownN = NC.srs.known(ids, 7).length;

  wrap.appendChild(el("div", { class:"grid3" }, [
    el("div", { class:"tile" }, [ el("span",{class:"k",text:String(knownN)}), el("span",{class:"l",text:"sitzen sicher"}) ]),
    el("div", { class:"tile" }, [ el("span",{class:"k",text:String(dueN)}), el("span",{class:"l",text:"heute fällig"}) ]),
    el("div", { class:"tile" }, [ el("span",{class:"k",text:String(all.length)}), el("span",{class:"l",text:"im Vorrat"}) ])
  ]));

  wrap.appendChild(el("div", { class:"stack", style:"gap:8px" }, [
    row("Tagesstapel", dueN ? dueN+" "+NC.plural(dueN,"Wort ist","Wörter sind")+" heute dran"
                            : "Heute ist nichts fällig – tippen für neue Wörter", "repeat",
        ()=>start(dueN ? "due" : "new"), dueN>0),
    row("Neue Wörter", newN+" noch nie gesehen", "plus", ()=>start("new"), dueN===0),
    row("Schwere Wörter", hardN ? hardN+" machen dir Mühe" : "Noch keine – die sammle ich für dich, sobald du übst", "flame",
        ()=>start(hardN ? "hard" : "mix"), false),
    row("Gemischt üben", "Wiederholung plus Neues", "swap", ()=>start("mix")),
    S.own.length ? row("Eigene Liste", S.own.length+" eigene Wörter", "star", ()=>start("own")) : null
  ].filter(Boolean)));

  const topics = {};
  all.forEach(v=>{ topics[v.topic] = (topics[v.topic]||0)+1; });
  const tBox = el("div", { class:"stack" }, [ el("h3", { text:"Nach Thema" }) ]);
  const tg = el("div", { class:"row tight" });
  Object.keys(topics).sort().forEach(t=>{
    tg.appendChild(btn(t+" ("+topics[t]+")", { cls:"btn sm", onclick:()=>start({ topic:t }) }));
  });
  tBox.appendChild(tg);
  wrap.appendChild(tBox);

  wrap.appendChild(card([
    el("div", { class:"row" }, [ el("h3", { text:"Alle Wörter durchsuchen" }), el("div",{class:"spacer"}),
      btn("Wort hinzufügen", { cls:"btn sm", icon:"plus", onclick:()=>nav("eigene") }) ]),
    (function(){
      const inp = el("input", { type:"text", placeholder:"Französisch oder Deutsch suchen…", "aria-label":"Vokabel suchen" });
      const out = el("div", { class:"stack", style:"gap:6px; margin-top:11px; max-height:340px; overflow:auto" });
      function search(){
        const q = NC.deacc(inp.value).toLowerCase();
        out.innerHTML = "";
        if(q.length < 2){ out.appendChild(el("p", { class:"tiny muted", text:"Mindestens zwei Buchstaben eingeben." })); return; }
        const hits = all.filter(v => NC.deacc(v.fr).toLowerCase().includes(q) || v.de.toLowerCase().includes(q)).slice(0, 40);
        if(!hits.length){ out.appendChild(el("p", { class:"tiny muted", text:"Nichts gefunden." })); return; }
        hits.forEach(v=>{
          const r = el("button", { class:"listrow", type:"button", onclick:()=>showWord(v) });
          r.appendChild(el("div", { class:"meta" }, [ el("b", { class:"fr", text:v.fr }), el("span", { text:v.de }) ]));
          r.appendChild(lvlChip(v.lvl||"A2"));
          out.appendChild(r);
        });
      }
      inp.addEventListener("input", search);
      const box = el("div"); box.appendChild(inp); box.appendChild(out);
      return box;
    })()
  ]));
  host.appendChild(wrap);

  function row(title, sub, ic, onclick, highlight){
    const b = el("button", { class:"listrow", type:"button", onclick });
    const i = el("span", { style:"color:var(--accent)" }); i.innerHTML = icon(ic, 20);
    b.appendChild(i.firstChild);
    b.appendChild(el("div", { class:"meta" }, [ el("b",{text:title}), el("span",{text:sub}) ]));
    if(highlight) b.appendChild(chip("start","s"));
    return b;
  }
};
function showWord(v){
  const c = NC.srs.get(v.id);
  sheet(v.fr, [
    el("div", { class:"row tight" }, [ lvlChip(v.lvl||"A2"), chip(v.topic||"eigene"), chip(posLabel(v.pos||"nom")) ]),
    el("p", { style:"font-size:1.1rem", text:v.de }),
    v.pos==="nom" && v.pl ? el("p", { class:"small muted", text:"Plural: les "+v.pl }) : null,
    v.fem ? el("p", { class:"small muted", text:"weiblich: "+v.fem }) : null,
    v.note ? banner(esc(v.note), "warn", "bulb") : null,
    v.ex ? el("div", { class:"card flat" }, [ el("p", { class:"fr", text:v.ex }), el("p", { class:"small muted", text:v.exDe }) ]) : null,
    NC.speech.available() ? el("div", { class:"row tight" }, [
      speakBtn(v.fr, "Wort"),
      v.ex ? speakBtn(v.ex, "Beispiel") : null,
      UI.pronounceBtn(v.fr, "Nachsprechen")
    ].filter(Boolean)) : null,
    c ? el("p", { class:"tiny muted", text:"Nächste Wiederholung: "+NC.deDate(c.due)+" · "+c.seen+"× geübt" })
      : el("p", { class:"tiny muted", text:"Noch nicht geübt." })
  ].filter(Boolean));
}

/* =================== EIGENE LISTE =================== */
V.eigene = function(host, nav){
  const wrap = el("div", { class:"wrap" });
  function draw(){
    wrap.innerHTML = "";
    wrap.appendChild(el("h1", { text:"Eigene Wörter" }));
    wrap.appendChild(mascot(NC.anrede("Wörter, die du irgendwo aufschnappst, {name}, gehören hierher. Ich frage sie genauso ab wie alle anderen."), "happy", 52));

    const fr = el("input", { type:"text", placeholder:"la randonnée", "aria-label":"Französisch" });
    const de = el("input", { type:"text", placeholder:"die Wanderung", "aria-label":"Deutsch" });
    const ex = el("input", { type:"text", placeholder:"Beispielsatz (freiwillig)", "aria-label":"Beispielsatz" });
    const posSel = el("select", { "aria-label":"Wortart" }, [
      el("option",{value:"nom",text:"Nomen"}), el("option",{value:"verbe",text:"Verb"}),
      el("option",{value:"adj",text:"Adjektiv"}), el("option",{value:"adv",text:"Adverb"}),
      el("option",{value:"expr",text:"Wendung"})
    ]);
    const gSel = el("select", { "aria-label":"Geschlecht" }, [
      el("option",{value:"",text:"– Geschlecht –"}), el("option",{value:"m",text:"männlich (le)"}), el("option",{value:"f",text:"weiblich (la)"})
    ]);
    const msg = el("p", { class:"tiny muted" });
    function add(){
      const f = NC.unify(fr.value), d = de.value.trim();
      if(!f || !d){ msg.textContent = "Französisch und Deutsch müssen beide ausgefüllt sein."; return; }
      NC.wortAnlegen({ fr:f, de:d, pos:posSel.value, g:gSel.value, ex:ex.value.trim() });
      fr.value = de.value = ex.value = ""; msg.textContent = "Gespeichert.";
      draw();
    }
    wrap.appendChild(card([
      el("h3", { text:"Neues Wort" }),
      el("div", { class:"stack", style:"gap:9px; margin-top:10px" }, [
        el("label", { class:"field" }, [ document.createTextNode("Französisch (mit Artikel)"), fr ]),
        UI.accentBar(fr),
        el("label", { class:"field" }, [ document.createTextNode("Deutsch"), de ]),
        el("div", { class:"row" }, [ posSel, gSel ]),
        el("label", { class:"field" }, [ document.createTextNode("Beispielsatz"), ex ]),
        el("div", { class:"row" }, [ btn("Hinzufügen", { cls:"btn primary", icon:"plus", onclick:add }), msg ])
      ])
    ]));

    if(S.own.length){
      wrap.appendChild(el("div", { class:"row" }, [
        el("h3", { text:"Deine Liste ("+S.own.length+")" }), el("div",{class:"spacer"}),
        btn("Abfragen", { cls:"btn primary sm", icon:"play", onclick:()=>nav("vokabeln","own") })
      ]));
      const list = el("div", { class:"stack", style:"gap:6px" });
      S.own.slice().reverse().forEach(o=>{
        const r = el("div", { class:"listrow" });
        r.appendChild(el("div", { class:"meta" }, [ el("b",{class:"fr",text:o.fr}), el("span",{text:o.de}) ]));
        r.appendChild(btn("", { cls:"btn sm ghost danger", icon:"trash", aria:"Löschen", onclick:()=>{
          S.own = S.own.filter(x=>x.id!==o.id); delete S.srs[o.id]; S.geloescht = S.geloescht || {}; S.geloescht[o.id] = Date.now(); NC.save(); draw();
        }}));
        list.appendChild(r);
      });
      wrap.appendChild(list);
    }else{
      wrap.appendChild(el("p", { class:"muted small", text:"Noch nichts in deiner Liste." }));
    }
  }
  draw();
  host.appendChild(wrap);
};

/* =================== GRAMMATIK =================== */
V.grammatik = function(host, nav, arg, blockKey){
  const D = window.DATA;
  const wrap = el("div", { class:"wrap" });
  host.appendChild(wrap);

  function nextLesson(){
    const rank = NC.userRank();
    return D.grammar.find(g => ((S.grammar[g.id]||{}).mastery || 0) < 0.75 && NC.levelRank(g.lvl) <= rank+1)
        || D.grammar.find(g => ((S.grammar[g.id]||{}).mastery || 0) < 0.75)
        || D.grammar[0];
  }
  function openLesson(g, straightToPractice){
    wrap.innerHTML = "";
    const st = S.grammar[g.id] || { attempts:0, correct:0, mastery:0 };
    wrap.appendChild(el("div", { class:"row" }, [
      btn("", { cls:"btn sm ghost", icon:"back", aria:"Zurück", onclick:()=>V.grammatik(clear(host), nav) }),
      el("div", { style:"flex:1; min-width:0" }, [
        el("h2", { text:g.title }),
        el("div", { class:"row tight", style:"margin-top:5px" }, [ lvlChip(g.lvl), chip(g.area), chip(Math.round((st.mastery||0)*100)+"% sitzt", st.mastery>=.75?"a":null) ])
      ])
    ]));
    const body = el("div", { class:"stack" });
    wrap.appendChild(body);

    function practice(){
      body.innerHTML = "";
      const items = NC.shuffle(g.exercises).map(ex=>({
        type: ex.type === "choice" ? "choice" : "translate",
        q: ex.q, options: ex.options, a: ex.a, hint: ex.hint, why: ex.why,
        skill:"Grammatik", speak: ex.a && ex.a[0],
        placeholder: ex.type === "translate" ? "Satz auf Französisch" : "Antwort"
      }));
      Runner(body, items, { skill:"Grammatik", wiederholen:true, onDone:(res)=>{
        const s = S.grammar[g.id] || { attempts:0, correct:0, mastery:0 };
        s.attempts += res.total; s.correct += res.correct;
        s.mastery = Math.max(0, Math.min(1, (s.mastery||0)*0.55 + res.pct*0.45));
        s.last = NC.today(); s.done = true;
        S.grammar[g.id] = s; NC.save();
        if(blockKey) NC.finishBlock(blockKey);
        nav(blockKey ? "start" : "grammatik");
      }});
    }
    function theory(){
      body.innerHTML = "";
      body.appendChild(card([ el("p", { class:"small", text:g.summary }) ], "flat"));
      g.explain.forEach(p => body.appendChild(el("p", { html: esc(p).replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>") })));
      (g.tables||[]).forEach(t=>{
        const w = el("div", { class:"tablewrap" });
        const tb = el("table", { class:"tbl" });
        if(t.head){ const tr = el("tr"); t.head.forEach(hh=>tr.appendChild(el("th",{text:hh}))); tb.appendChild(el("thead",{},[tr])); }
        const tbody = el("tbody");
        (t.rows||[]).forEach(r=>{ const tr=el("tr"); r.forEach((cval,ci)=>tr.appendChild(el("td",{ class: ci>0?"fr":null, text:cval }))); tbody.appendChild(tr); });
        tb.appendChild(tbody); w.appendChild(tb);
        body.appendChild(el("div", {}, [ t.caption ? el("h4",{style:"margin-bottom:6px",text:t.caption}) : null, w ].filter(Boolean)));
      });
      if(g.examples && g.examples.length){
        const ex = el("div", { class:"stack", style:"gap:8px" }, [ el("h4", { text:"Beispiele" }) ]);
        g.examples.forEach(e=>{
          const c2 = el("div", { class:"card flat" }, [
            el("div", { class:"row" }, [ el("p", { class:"fr", style:"flex:1", text:e.fr }), NC.speech.available()? speakBtn(e.fr) : null ].filter(Boolean)),
            el("p", { class:"small muted", text:e.de }),
            e.note ? el("p", { class:"tiny", style:"color:var(--blue)", text:e.note }) : null
          ].filter(Boolean));
          ex.appendChild(c2);
        });
        body.appendChild(ex);
      }
      if(g.pitfalls && g.pitfalls.length){
        const pf = el("div", { class:"stack", style:"gap:7px" }, [ el("h4", { text:"Typische Stolpersteine" }) ]);
        g.pitfalls.forEach(p => pf.appendChild(banner(esc(p), "warn", "bulb")));
        body.appendChild(pf);
      }
      body.appendChild(el("div", { class:"row", style:"margin-top:6px" }, [
        btn("Jetzt üben ("+g.exercises.length+" Aufgaben)", { cls:"btn primary block", icon:"play", onclick:practice })
      ]));
    }
    if(straightToPractice) practice(); else theory();
  }

  if(arg === "next"){ openLesson(nextLesson(), false); return; }
  if(arg && arg.indexOf("g") === 0){
    const g = D.grammar.find(x=>x.id === arg);
    if(g){ openLesson(g, false); return; }
  }

  wrap.appendChild(el("h1", { text:"Grammatik" }));
  const nl = nextLesson();
  wrap.appendChild(card([
    el("p", { class:"tiny muted", text:"EMPFOHLEN" }),
    el("h3", { text:nl.title }),
    el("p", { class:"small muted", style:"margin-top:4px", text:nl.summary }),
    el("div", { class:"row", style:"margin-top:12px" }, [
      btn("Lektion öffnen", { cls:"btn primary", icon:"arrow", onclick:()=>openLesson(nl, false) }),
      btn("Direkt üben", { cls:"btn", onclick:()=>openLesson(nl, true) })
    ])
  ], "pop"));

  const areas = {};
  D.grammar.forEach(g=>{ (areas[g.area] = areas[g.area] || []).push(g); });
  Object.keys(areas).forEach(a=>{
    const box = el("div", { class:"stack", style:"gap:7px" }, [ el("h3", { text:a }) ]);
    areas[a].forEach(g=>{
      const m = (S.grammar[g.id]||{}).mastery || 0;
      const r = el("button", { class:"listrow", type:"button", onclick:()=>openLesson(g, false) });
      r.appendChild(ring(m, 34, ""));
      r.appendChild(el("div", { class:"meta" }, [ el("b",{text:g.title}), el("span",{text:g.summary}) ]));
      r.appendChild(lvlChip(g.lvl));
      box.appendChild(r);
    });
    wrap.appendChild(box);
  });
};
function clear(host){ host.innerHTML=""; return host; }

/* =================== KONJUGATION =================== */
const TENSES = [
  { k:"present", label:"Présent", de:"Gegenwart" },
  { k:"imparfait", label:"Imparfait", de:"Vergangenheit, Beschreibung" },
  { k:"futur", label:"Futur simple", de:"Zukunft" },
  { k:"cond", label:"Conditionnel", de:"würde-Form" },
  { k:"subj", label:"Subjonctif", de:"nach bestimmten Auslösern" },
  { k:"passeSimple", label:"Passé simple", de:"literarische Vergangenheit" }
];
const PRONS = ["je","tu","il / elle","nous","vous","ils / elles"];
const PRON_RAW = ["je","tu","il","nous","vous","ils"];
const REFLEXIV = ["me","te","se","nous","vous","se"];
function elide(p, form){
  if(/^(je|me|te|se)$/.test(p) && /^[aeiouéèêh]/i.test(form)) return p[0] + "'";
  return p + " ";
}
/* se lever -> me lève, sonst die Form selbst */
function mitReflexiv(v, forms, i){ return (/^(se |s')/.test(v.inf) ? elide(REFLEXIV[i], forms[i]) : "") + forms[i]; }
function mitPerson(v, forms, i){ const f = mitReflexiv(v, forms, i); return elide(PRON_RAW[i], f) + f; }
/* was als richtig gilt: mit und ohne Reflexivpronomen, essaie und essaye */
function verbAntworten(v, forms, i){
  const a = [ mitReflexiv(v, forms, i), forms[i] ], stamm = v.inf.slice(0, -3);   /* essayer -> essa */
  if(/ayer$/.test(v.inf) && forms[i].startsWith(stamm + "ie")) a.push(stamm + "y" + forms[i].slice(stamm.length + 1));
  return Array.from(new Set(a));
}
V.konjugation = function(host, nav, arg, blockKey){
  const D = window.DATA;
  const wrap = el("div", { class:"wrap" });
  host.appendChild(wrap);

  function drill(verbs, tenses, title){
    const items = [];
    verbs.forEach(v=>{
      tenses.forEach(t=>{
        const forms = v[t.k];
        if(!forms) return;
        const idx = NC.shuffle([0,1,2,3,4,5]).filter(i=>forms[i]).slice(0, 2);
        idx.forEach(i=>{
          items.push({
            type:"translate",
            lead: t.label + " · " + v.inf + " (" + v.de + ")",
            q: PRONS[i] + " ___",
            a: verbAntworten(v, forms, i),
            hint: forms[i].slice(0, Math.max(1, Math.ceil(forms[i].length/3))) + "…",
            why: v.inf + " im " + t.label + ": " + PRONS.map((p,k)=>forms[k] ? mitPerson(v, forms, k) : "–").join(" · "),
            skill:"Grammatik", srsId:"cj:"+v.inf+":"+t.k+":"+i, speak: mitPerson(v, forms, i),
            placeholder: /^(se |s')/.test(v.inf) ? "Reflexivpronomen + Verbform" : "nur die Verbform"
          });
        });
      });
    });
    wrap.innerHTML = "";
    wrap.appendChild(el("div", { class:"row" }, [
      btn("", { cls:"btn sm ghost", icon:"back", aria:"Zurück", onclick:()=>V.konjugation(clear(host), nav) }),
      el("h2", { text:title })
    ]));
    const hostR = el("div"); wrap.appendChild(hostR);
    Runner(hostR, NC.shuffle(items).slice(0, 16), { skill:"Grammatik", wiederholen:true, onDone:()=>{
      if(blockKey) NC.finishBlock(blockKey);
      nav(blockKey ? "start" : "konjugation");
    }});
  }
  function table(v){
    const body = el("div", { class:"stack" });
    body.appendChild(el("div", { class:"row tight" }, [
      chip(v.group), chip("Hilfsverb: "+v.aux, "b"), chip("participe passé: "+v.pp, "p"),
      v.ger ? chip("gérondif: en "+v.ger) : null
    ].filter(Boolean)));
    if(v.note) body.appendChild(banner(esc(v.note), "warn", "bulb"));
    TENSES.forEach(t=>{
      const forms = v[t.k]; if(!forms) return;
      const w = el("div", { class:"tablewrap" });
      const tb = el("table", { class:"tbl" });
      const tbody = el("tbody");
      PRONS.forEach((p,i)=>{
        if(!forms[i]) return;
        const tr = el("tr");
        tr.appendChild(el("td", { style:"width:38%; color:var(--muted)", text:p }));
        tr.appendChild(el("td", { class:"fr", text: mitReflexiv(v, forms, i) }));
        tbody.appendChild(tr);
      });
      tb.appendChild(tbody); w.appendChild(tb);
      body.appendChild(el("div", {}, [
        el("div", { class:"row" }, [ el("h4", { text:t.label }), el("span", { class:"tiny muted", text:t.de }), el("div",{class:"spacer"}),
          NC.speech.available() ? speakBtn(PRONS.map((p,k)=>forms[k]?mitPerson(v, forms, k):"").filter(Boolean).join(", ")) : null ].filter(Boolean)),
        w
      ]));
    });
    if(v.imperatif && v.imperatif.some(Boolean)){
      body.appendChild(el("div", {}, [ el("h4", { text:"Impératif" }),
        el("p", { class:"fr", text: v.imperatif.filter(Boolean).join(" · ") }) ]));
    }
    body.appendChild(btn("Dieses Verb üben", { cls:"btn primary block", icon:"play", onclick:()=>{ closeSheet(); drill([v], TENSES, v.inf+" üben"); } }));
    sheet(v.inf + " – " + v.de, [body]);
  }

  if(arg === "mix"){
    const rank = NC.userRank();
    const ts = TENSES.filter(t => t.k==="present" || t.k==="imparfait" || (rank>=2 && t.k==="futur") || (rank>=3 && (t.k==="cond"||t.k==="subj")));
    drill(NC.sample(D.verbs, 6), ts, "Konjugation gemischt");
    return;
  }

  wrap.appendChild(el("h1", { text:"Konjugation" }));
  wrap.appendChild(mascot(NC.anrede("Die Formen musst du nicht schön finden, {name} – nur können. Nimm dir ein Verb vor oder lass mich mischen."), "calm", 52));
  wrap.appendChild(el("div", { class:"row" }, [
    btn("Gemischt üben", { cls:"btn primary", icon:"play", onclick:()=>drill(NC.sample(D.verbs,6), TENSES.slice(0,4), "Konjugation gemischt") }),
    btn("Nur unregelmäßige", { cls:"btn", onclick:()=>drill(NC.sample(D.verbs.filter(v=>/unregel|3\./.test(v.group)),6), TENSES.slice(0,4), "Unregelmäßige Verben") })
  ]));

  const tbox = el("div", { class:"stack", style:"gap:8px" }, [ el("h3", { text:"Eine Zeit gezielt üben" }) ]);
  const tr = el("div", { class:"row tight" });
  TENSES.forEach(t => tr.appendChild(btn(t.label, { cls:"btn sm", onclick:()=>drill(NC.sample(D.verbs,8), [t], t.label+" üben") })));
  tbox.appendChild(tr);
  wrap.appendChild(tbox);

  const search = el("input", { type:"text", placeholder:"Verb suchen…", "aria-label":"Verb suchen" });
  const grid = el("div", { class:"row tight" });
  function draw(){
    const q = NC.deacc(search.value).toLowerCase();
    grid.innerHTML = "";
    D.verbs.filter(v => !q || NC.deacc(v.inf).toLowerCase().includes(q) || v.de.toLowerCase().includes(q))
      .slice(0, 80)
      .forEach(v => grid.appendChild(btn(v.inf, { cls:"btn sm", onclick:()=>table(v) })));
  }
  search.addEventListener("input", draw); draw();
  wrap.appendChild(card([ el("h3", { text:"Alle "+D.verbs.length+" Verben" }), search,
                          el("div", { style:"margin-top:10px" }, [grid]) ]));
};

window.VIEWS = Object.assign(window.VIEWS || {}, V);
})();
