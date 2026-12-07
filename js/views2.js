/* Zsuzsi – Ansichten: Lesen, Hören, Sprechen, Schreiben, Tipps, Fortschritt, Einstellungen */
(function(){
"use strict";
const NC = window.NC, UI = window.UI;
const { el, esc, S } = NC;
const { card, btn, chip, lvlChip, bar, ring, banner, mascot, icon, sheet, closeSheet, Runner, speakBtn } = UI;
const V = {};

function head(host, nav, back, title, sub, chips){
  const r = el("div", { class:"row" }, [
    btn("", { cls:"btn sm ghost", icon:"back", aria:"Zurück", onclick:back }),
    el("div", { style:"flex:1; min-width:0" }, [
      el("h2", { text:title }),
      sub ? el("p", { class:"tiny muted", text:sub }) : null,
      chips && chips.length ? el("div", { class:"row tight", style:"margin-top:5px" }, chips) : null
    ].filter(Boolean))
  ]);
  host.appendChild(r);
}
function qItems(questions, skill){
  return questions.map(q=>{
    if(q.type === "choice") return { type:"choice", q:q.q, options:q.options, a:q.a, why:q.why, skill };
    return { type:"self", q:q.q, a:q.a, why:q.why, skill, speak:(q.a&&q.a[0])||"" };
  });
}

/* =================== LESEN =================== */
V.lesen = function(host, nav, arg, blockKey){
  const D = window.DATA;
  const wrap = el("div", { class:"wrap" }); host.appendChild(wrap);

  function nextText(){
    const rank = NC.userRank();
    return D.texts.find(t => !(S.texts[t.id]||{}).done && NC.levelRank(t.lvl) <= rank+1)
        || D.texts.find(t => !(S.texts[t.id]||{}).done) || D.texts[0];
  }
  function open(t){
    wrap.innerHTML = "";
    head(wrap, nav, ()=>V.lesen(clear(host), nav), t.title, t.words+" Wörter", [lvlChip(t.lvl), chip(t.topic)]);
    wrap.appendChild(banner(esc(t.intro), null, "info"));

    const glossMap = {};
    (t.gloss||[]).forEach(g => glossMap[NC.deacc(g.fr).toLowerCase()] = g);
    const body = el("div", { class:"reader card" });
    t.body.forEach(par=>{
      const p = el("p");
      let rest = par;
      const terms = (t.gloss||[]).map(g=>g.fr).sort((a,b)=>b.length-a.length);
      const re = terms.length ? new RegExp("("+terms.map(x=>x.replace(/[.*+?^${}()|[\]\\]/g,"\\$&")).join("|")+")", "i") : null;
      let guard = 0;
      while(re && guard++ < 60){
        const m = re.exec(rest);
        if(!m) break;
        p.appendChild(document.createTextNode(rest.slice(0, m.index)));
        const g = glossMap[NC.deacc(m[1]).toLowerCase()];
        const sp = el("span", { class:"gw", text:m[1], role:"button", tabindex:"0" });
        const show = ()=> sheet(m[1], [ el("p", { style:"font-size:1.1rem", text: g ? g.de : "" }),
          NC.speech.available() ? el("div",{class:"row"},[ speakBtn(m[1], "Anhören") ]) : null ].filter(Boolean));
        sp.addEventListener("click", show);
        sp.addEventListener("keydown", e=>{ if(e.key==="Enter"||e.key===" "){ e.preventDefault(); show(); } });
        p.appendChild(sp);
        rest = rest.slice(m.index + m[1].length);
      }
      p.appendChild(document.createTextNode(rest));
      body.appendChild(p);
    });
    wrap.appendChild(body);
    wrap.appendChild(el("p", { class:"tiny muted", text:"Gepunktete Wörter antippen: dann siehst du die Übersetzung." }));
    if(NC.speech.available()) wrap.appendChild(el("div", { class:"row" }, [ speakBtn(t.body.join(" ").slice(0,1900), "Text vorlesen") ]));

    const gl = el("details", { class:"acc" }, [ el("summary", { text:"Vokabelhilfe ("+(t.gloss||[]).length+")" }) ]);
    const gb = el("div", { class:"body" });
    (t.gloss||[]).forEach(g => gb.appendChild(el("div", { class:"row" }, [
      el("b", { class:"fr", text:g.fr }), el("span", { class:"muted", text:"– "+g.de }) ])));
    gl.appendChild(gb); wrap.appendChild(gl);

    wrap.appendChild(btn("Aufgaben zum Text ("+t.questions.length+")", { cls:"btn primary block", icon:"play", onclick:()=>{
      wrap.innerHTML = "";
      head(wrap, nav, ()=>open(t), t.title, "Verständnisfragen");
      const hr = el("div"); wrap.appendChild(hr);
      Runner(hr, qItems(t.questions, "Lesen"), { skill:"Lesen", onDone:(res)=>{
        S.texts[t.id] = { done:true, pct:res.pct, date:NC.today() }; NC.save();
        if(blockKey) NC.finishBlock(blockKey);
        afterTask(t, res);
      }});
    }}));
  }
  function afterTask(t, res){
    wrap.innerHTML = "";
    head(wrap, nav, ()=>V.lesen(clear(host), nav), "Geschafft", t.title);
    wrap.appendChild(card([ mascot("Du hast <strong>"+res.correct+" von "+res.total+"</strong> Fragen getroffen. Jetzt noch die Schreibaufgabe, dann sitzt der Text wirklich.", res.pct>=.7?"party":"happy", 56) ]));
    wrap.appendChild(card([
      el("h3", { text:"Schreibaufgabe" }),
      el("p", { style:"margin-top:6px", text:t.task.prompt }),
      (t.task.hints||[]).length ? el("ul", { class:"small muted", style:"margin:8px 0 0 18px" },
        t.task.hints.map(hh=>el("li",{text:hh}))) : null,
      el("div", { class:"row", style:"margin-top:12px" }, [
        btn("Jetzt schreiben", { cls:"btn primary", icon:"pen", onclick:()=>nav("schreiben", "t:"+t.id) }),
        btn("Später", { cls:"btn ghost", onclick:()=>nav(blockKey?"start":"lesen") })
      ])
    ].filter(Boolean)));
  }

  if(arg === "next"){ open(nextText()); return; }
  if(arg && arg.indexOf("t") === 0){ const t = D.texts.find(x=>x.id===arg); if(t){ open(t); return; } }

  wrap.appendChild(el("h1", { text:"Lesen" }));
  const nt = nextText();
  wrap.appendChild(card([ el("p",{class:"tiny muted",text:"EMPFOHLEN"}), el("h3",{text:nt.title}),
    el("p",{class:"small muted",style:"margin-top:4px",text:nt.intro}),
    el("div",{class:"row",style:"margin-top:12px"},[ btn("Text öffnen",{cls:"btn primary",icon:"arrow",onclick:()=>open(nt)}) ]) ], "pop"));
  const lst = el("div", { class:"stack", style:"gap:7px" });
  D.texts.forEach(t=>{
    const st = S.texts[t.id];
    const r = el("button", { class:"listrow", type:"button", onclick:()=>open(t) });
    r.appendChild(ring(st ? (st.pct||1) : 0, 34, ""));
    r.appendChild(el("div",{class:"meta"},[ el("b",{text:t.title}), el("span",{text:t.topic+" · "+t.words+" Wörter"}) ]));
    r.appendChild(lvlChip(t.lvl));
    lst.appendChild(r);
  });
  wrap.appendChild(lst);
};

/* =================== HÖREN =================== */
V.hoeren = function(host, nav, arg, blockKey){
  const D = window.DATA;
  const wrap = el("div", { class:"wrap" }); host.appendChild(wrap);
  function nextD(){
    const rank = NC.userRank();
    return D.listening.find(d => !(S.listening[d.id]||{}).done && NC.levelRank(d.lvl) <= rank+1)
        || D.listening.find(d => !(S.listening[d.id]||{}).done) || D.listening[0];
  }
  function open(d){
    wrap.innerHTML = "";
    head(wrap, nav, ()=>V.hoeren(clear(host), nav), d.title, d.lines.length+" Repliken", [lvlChip(d.lvl), chip(d.topic)]);
    wrap.appendChild(banner(esc(d.intro), null, "ear"));

    if(!NC.speech.available()){
      wrap.appendChild(banner("Auf diesem Gerät kann ich den Dialog nicht vorlesen. Du kannst ihn trotzdem lesen und die Aufgaben machen – lies ihn am besten laut mit.", "warn", "info"));
    }
    const voices = ["buttery","airy","glassy","rounded"];
    const spMap = {}; (d.speakers||[]).forEach((s,i)=> spMap[s] = voices[i % voices.length]);
    const playBox = el("div", { class:"row" });
    const stateTxt = el("span", { class:"tiny muted" });
    function play(rate){
      stateTxt.textContent = "läuft…";
      NC.speech.sayLines(d.lines.map(l=>({ text:l.fr, voice: spMap[l.sp] })))
        .then(()=>{ stateTxt.textContent = "fertig"; });
    }
    if(NC.speech.available()){
      playBox.appendChild(btn("Dialog anhören", { cls:"btn primary", icon:"play", onclick:()=>play(1) }));
      playBox.appendChild(btn("Stopp", { cls:"btn sm ghost", icon:"stop", onclick:()=>{ NC.speech.stop(); stateTxt.textContent=""; } }));
      playBox.appendChild(stateTxt);
      wrap.appendChild(card([ el("p",{class:"small muted",text:"Hör erst zweimal zu, ohne den Text zu lesen."}), playBox ]));
    }

    const textBox = el("div", { class:"chat" , style:"display:none" });
    d.lines.forEach(l=>{
      const m = el("div", { class:"msg them" });
      m.appendChild(el("span", { class:"sp", text:l.sp }));
      m.appendChild(document.createTextNode(l.fr));
      m.appendChild(el("span", { class:"tr", text:l.de }));
      if(NC.speech.available()){
        const b = btn("", { cls:"btn sm ghost", icon:"volume", aria:"Diese Zeile anhören", onclick:()=>NC.speech.say(l.fr) });
        b.style.marginTop = "4px"; m.appendChild(b);
      }
      textBox.appendChild(m);
    });
    const toggle = btn("Text anzeigen", { cls:"btn", icon:"text", onclick:()=>{
      const on = textBox.style.display === "none";
      textBox.style.display = on ? "flex" : "none";
      toggle.lastChild.textContent = on ? "Text verbergen" : "Text anzeigen";
    }});
    wrap.appendChild(el("div", { class:"row" }, [ toggle ]));
    wrap.appendChild(textBox);

    wrap.appendChild(btn("Aufgaben ("+d.questions.length+")", { cls:"btn primary block", icon:"play", onclick:()=>{
      NC.speech.stop();
      wrap.innerHTML = "";
      head(wrap, nav, ()=>open(d), d.title, "Hörverstehen");
      const hr = el("div"); wrap.appendChild(hr);
      Runner(hr, qItems(d.questions, "Hören"), { skill:"Hören", onDone:(res)=>{
        S.listening[d.id] = { done:true, pct:res.pct, date:NC.today() }; NC.save();
        if(blockKey) NC.finishBlock(blockKey);
        done(d, res);
      }});
    }}));
  }
  function done(d, res){
    wrap.innerHTML = "";
    head(wrap, nav, ()=>V.hoeren(clear(host), nav), "Geschafft", d.title);
    wrap.appendChild(card([ mascot("<strong>"+res.correct+" von "+res.total+"</strong>. Hören wird mit jedem Dialog leichter, das merkst du erst nach zehn Stück.", res.pct>=.7?"party":"happy", 56) ]));
    if(d.phrases && d.phrases.length){
      wrap.appendChild(card([ el("h3",{text:"Wendungen aus dem Dialog"}),
        el("div",{class:"stack",style:"gap:7px; margin-top:9px"}, d.phrases.map(p=>el("div",{class:"row"},[
          el("b",{class:"fr",text:p.fr}), el("span",{class:"muted small",text:"– "+p.de}),
          NC.speech.available()? speakBtn(p.fr) : null ].filter(Boolean)))) ]));
    }
    wrap.appendChild(card([
      el("h3",{text:"Danach"}), el("p",{style:"margin-top:6px",text:d.after.prompt}),
      (d.after.hints||[]).length ? el("ul",{class:"small muted",style:"margin:8px 0 0 18px"}, d.after.hints.map(x=>el("li",{text:x}))) : null,
      el("div",{class:"row",style:"margin-top:12px"},[
        btn("Schreiben", { cls:"btn primary", icon:"pen", onclick:()=>nav("schreiben","l:"+d.id) }),
        btn("Fertig", { cls:"btn ghost", onclick:()=>nav(blockKey?"start":"hoeren") })
      ])
    ].filter(Boolean)));
  }
  if(arg === "next"){ open(nextD()); return; }
  if(arg && arg.indexOf("l") === 0){ const d = D.listening.find(x=>x.id===arg); if(d){ open(d); return; } }

  wrap.appendChild(el("h1", { text:"Hören" }));
  const nd = nextD();
  wrap.appendChild(card([ el("p",{class:"tiny muted",text:"EMPFOHLEN"}), el("h3",{text:nd.title}),
    el("p",{class:"small muted",style:"margin-top:4px",text:nd.intro}),
    el("div",{class:"row",style:"margin-top:12px"},[ btn("Dialog öffnen",{cls:"btn primary",icon:"arrow",onclick:()=>open(nd)}) ]) ], "pop"));
  const lst = el("div", { class:"stack", style:"gap:7px" });
  D.listening.forEach(d=>{
    const st = S.listening[d.id];
    const r = el("button", { class:"listrow", type:"button", onclick:()=>open(d) });
    r.appendChild(ring(st ? (st.pct||1) : 0, 34, ""));
    r.appendChild(el("div",{class:"meta"},[ el("b",{text:d.title}), el("span",{text:d.topic+" · "+d.lines.length+" Repliken"}) ]));
    r.appendChild(lvlChip(d.lvl));
    lst.appendChild(r);
  });
  wrap.appendChild(lst);
};

/* =================== SPRECHEN =================== */
V.sprechen = function(host, nav, arg, blockKey){
  const D = window.DATA;
  const wrap = el("div", { class:"wrap" }); host.appendChild(wrap);
  function nextR(){
    const rank = NC.userRank();
    return D.roleplays.find(r => !(S.roleplays[r.id]||{}).done && NC.levelRank(r.lvl) <= rank+1)
        || D.roleplays.find(r => !(S.roleplays[r.id]||{}).done) || D.roleplays[0];
  }

  function intro(r){
    wrap.innerHTML = "";
    head(wrap, nav, ()=>V.sprechen(clear(host), nav), r.title, null, [lvlChip(r.lvl), chip(r.topic)]);
    wrap.appendChild(card([
      el("h4",{text:"Die Situation"}), el("p",{style:"margin-top:5px",text:r.setting}),
      el("div",{class:"grid2",style:"margin-top:12px"},[
        el("div",{class:"card flat"},[ el("p",{class:"tiny muted",text:"DU"}), el("p",{class:"small",text:r.yourRole}) ]),
        el("div",{class:"card flat"},[ el("p",{class:"tiny muted",text:"DEIN GEGENÜBER"}), el("p",{class:"small",text:r.partnerRole}) ])
      ]),
      el("div",{style:"margin-top:12px"},[ banner("<strong>Ziel:</strong> "+esc(r.goal), null, "target") ])
    ]));
    if(r.vocabHelp && r.vocabHelp.length){
      const acc = el("details", { class:"acc" }, [ el("summary",{text:"Wortschatzhilfe"}) ]);
      const b = el("div",{class:"body"});
      r.vocabHelp.forEach(v=>b.appendChild(el("div",{class:"row"},[ el("b",{class:"fr",text:v.fr}), el("span",{class:"muted small",text:"– "+v.de}) ])));
      acc.appendChild(b); wrap.appendChild(acc);
    }
    const row = el("div", { class:"stack" });
    row.appendChild(btn("Gespräch beginnen", { cls:"btn primary block", icon:"chat", onclick:()=>guided(r) }));
    if(NC.ai.available()){
      row.appendChild(btn("Freies Gespräch mit Zsuzsi", { cls:"btn block", icon:"star", onclick:()=>freeTalk(r) }));
      row.appendChild(el("p",{class:"tiny muted",text:"Im freien Gespräch antwortet dir ein echter Gesprächspartner, der improvisiert. Nichts ist vorgegeben."}));
    }
    wrap.appendChild(row);
  }

  function chatShell(r, title){
    wrap.innerHTML = "";
    head(wrap, nav, ()=>intro(r), r.title, title);
    const chat = el("div", { class:"chat card", style:"max-height:52vh; overflow:auto" });
    const zone = el("div", { class:"stack" });
    wrap.appendChild(chat); wrap.appendChild(zone);
    return { chat, zone };
  }
  function bubble(chat, who, fr, de){
    const m = el("div", { class:"msg "+(who==="me"?"me":"them") });
    m.appendChild(document.createTextNode(fr));
    if(de) m.appendChild(el("span", { class:"tr", text:de }));
    chat.appendChild(m); chat.scrollTop = chat.scrollHeight;
    return m;
  }
  function inputRow(onSend, placeholder){
    const ta = el("textarea", { placeholder: placeholder||"Deine Antwort auf Französisch…", rows:"2", style:"min-height:62px" });
    const bar2 = UI.accentBar(ta);
    const row = el("div", { class:"row" });
    if(NC.dict.available()){
      let on = false;
      const mb = btn("Sprechen", { cls:"btn sm", icon:"mic", onclick:async ()=>{
        if(on){ await NC.dict.stop(); on=false; mb.lastChild.textContent="Sprechen"; return; }
        const base = ta.value;
        const ok = await NC.dict.start(
          (t)=>{ ta.value = (base?base+" ":"")+t; },
          (t)=>{ ta.value = (ta.value?ta.value.replace(/\s*$/,"")+" ":"")+t; },
          (active)=>{ on = active; mb.lastChild.textContent = active ? "Stopp" : "Sprechen"; });
        if(!ok) mb.style.display = "none";
      }});
      row.appendChild(mb);
    }
    row.appendChild(el("div",{class:"spacer"}));
    const send = btn("Senden", { cls:"btn primary", icon:"arrow", onclick:()=>{ const v=ta.value.trim(); if(v){ ta.value=""; onSend(v); } } });
    row.appendChild(send);
    ta.addEventListener("keydown", e=>{ if(e.key==="Enter" && (e.metaKey||e.ctrlKey)){ e.preventDefault(); send.click(); } });
    const box = el("div", { class:"stack", style:"gap:8px" }, [ ta, bar2, row ]);
    setTimeout(()=>ta.focus(), 50);
    return { box, ta };
  }

  /* --- geführtes Rollenspiel --- */
  function guided(r){
    const { chat, zone } = chatShell(r, "geführtes Gespräch");
    let step = 0, score = 0;
    function ask(){
      if(step >= r.steps.length) return finish();
      const s = r.steps[step];
      bubble(chat, "them", s.partner.fr, s.partner.de);
      if(NC.speech.available() && S.settings.autoSpeak) NC.speech.say(s.partner.fr);
      zone.innerHTML = "";
      const io = inputRow((txt)=>answer(txt, s));
      zone.appendChild(io.box);
      const helpers = el("div", { class:"row tight" });
      if(NC.speech.available()) helpers.appendChild(btn("Nochmal hören", { cls:"btn sm ghost", icon:"volume", onclick:()=>NC.speech.say(s.partner.fr) }));
      helpers.appendChild(btn("Ich komme nicht weiter", { cls:"btn sm ghost", icon:"bulb", onclick:()=>{
        sheet("Vorschläge", [
          s.tip ? banner(esc(s.tip), "warn", "bulb") : null,
          el("div",{class:"stack",style:"gap:8px"}, (s.suggestions||[]).map(x=>el("div",{class:"card flat"},[
            el("p",{class:"fr",text:x}),
            el("div",{class:"row"},[ btn("Übernehmen",{cls:"btn sm",onclick:()=>{ io.ta.value = x; closeSheet(); io.ta.focus(); }}),
                                     NC.speech.available()? speakBtn(x) : null ].filter(Boolean))
          ])))
        ].filter(Boolean));
      }}));
      zone.appendChild(helpers);
    }
    function answer(txt, s){
      bubble(chat, "me", txt);
      const low = NC.deacc(txt).toLowerCase();
      const hits = (s.expect||[]).filter(k => low.includes(NC.deacc(k).toLowerCase()));
      const good = hits.length > 0 || txt.split(/\s+/).length >= 5;
      score += good ? 1 : 0;
      NC.logAnswer("Sprechen", good);
      zone.innerHTML = "";
      const v = el("div", { class:"verdict "+(good?"ok":"near") });
      const vh = el("div",{class:"vh"}); vh.innerHTML = icon(good?"check":"bulb",17)+"<span>"+(good?"Das passt":"Das geht noch genauer")+"</span>";
      v.appendChild(vh);
      v.appendChild(el("p",{class:"small",text: good
        ? "Du bist in der Situation geblieben und hast geantwortet."
        : "Deine Antwort war sehr kurz oder ging an der Frage vorbei. Schau dir an, wie man es sagen könnte." }));
      if(s.suggestions && s.suggestions.length){
        v.appendChild(el("p",{class:"tiny muted",style:"margin-top:5px",text:"So könnte man antworten:"}));
        v.appendChild(el("p",{class:"fr sol",text:s.suggestions[0]}));
      }
      if(s.tip) v.appendChild(el("p",{class:"small",text:s.tip}));
      zone.appendChild(v);
      zone.appendChild(el("div",{class:"row"},[
        NC.speech.available() && s.suggestions ? speakBtn(s.suggestions[0], "Vorschlag anhören") : null,
        el("div",{class:"spacer"}),
        btn("Weiter", { cls:"btn primary", icon:"arrow", onclick:()=>{ step++; ask(); } })
      ].filter(Boolean)));
    }
    function finish(){
      zone.innerHTML = "";
      S.roleplays[r.id] = { done:true, score, date:NC.today() };
      S.writing = S.writing || {};
      NC.save();
      if(blockKey) NC.finishBlock(blockKey);
      zone.appendChild(card([
        mascot("Gespräch durch. <strong>"+score+" von "+r.steps.length+"</strong> Antworten saßen auf Anhieb.", score>=r.steps.length*0.7?"party":"happy", 56),
        el("p",{class:"small muted",style:"margin-top:10px",text:r.wrapUp}),
        el("div",{class:"row",style:"margin-top:12px"},[
          NC.ai.available() ? btn("Dasselbe frei sprechen", { cls:"btn", icon:"star", onclick:()=>freeTalk(r) }) : null,
          btn("Fertig", { cls:"btn primary", onclick:()=>nav(blockKey?"start":"sprechen") })
        ].filter(Boolean))
      ]));
    }
    ask();
  }

  /* --- freies Gespräch mit KI --- */
  function freeTalk(r){
    const { chat, zone } = chatShell(r, "freies Gespräch");
    const sys = r.aiPrompt + "\n\nWeitere Regeln: Antworte ausschließlich auf Französisch. Höchstens drei Sätze. "
      + "Passe dein Französisch an das Niveau " + r.lvl + " an. Bleibe in der Rolle, stelle eine Rückfrage, damit das Gespräch weitergeht. "
      + "Wenn die Lernerin einen schweren Fehler macht, baue die richtige Form beiläufig in deine Antwort ein, ohne sie zu korrigieren.";
    const hist = [];
    let busy = false;
    function render(){
      zone.innerHTML = "";
      const io = inputRow(send);
      zone.appendChild(io.box);
      const row = el("div",{class:"row tight"});
      row.appendChild(btn("Gespräch auswerten", { cls:"btn sm ghost", icon:"check", onclick:evaluate }));
      row.appendChild(btn("Beenden", { cls:"btn sm ghost", onclick:finish }));
      zone.appendChild(row);
    }
    async function send(txt){
      if(busy) return; busy = true;
      bubble(chat, "me", txt);
      hist.push({ role:"user", content: txt });
      NC.logAnswer("Sprechen", txt.split(/\s+/).length >= 4);
      const t = el("div",{class:"msg them typing"}); t.innerHTML = "<i></i><i></i><i></i>";
      chat.appendChild(t); chat.scrollTop = chat.scrollHeight;
      try{
        const msgs = [{ role:"user", content: sys + "\n\nDie Lernerin sagt: " + txt }];
        const full = hist.length > 1
          ? [{ role:"user", content: sys + "\n\nBisheriges Gespräch:\n" + hist.map(m=>(m.role==="user"?"Lernerin: ":"Du: ")+m.content).join("\n") + "\n\nAntworte jetzt als deine Rolle." }]
          : msgs;
        const out = await NC.ai.ask(full);
        t.remove();
        const line = (out||"").trim();
        hist.push({ role:"assistant", content: line });
        const m = bubble(chat, "them", line);
        if(NC.speech.available()){
          const b = btn("", { cls:"btn sm ghost", icon:"volume", aria:"Anhören", onclick:()=>NC.speech.say(line) });
          m.appendChild(b);
          if(S.settings.autoSpeak) NC.speech.say(line);
        }
      }catch(e){
        t.remove();
        bubble(chat, "them", "— (Die Verbindung zum Gesprächspartner klappt gerade nicht. Nimm so lange das geführte Gespräch.)");
      }
      busy = false; render();
    }
    async function evaluate(){
      if(!hist.length) return;
      const box = sheet("Rückmeldung", [ el("p",{class:"small muted",text:"Einen Moment…"}) ]);
      try{
        const out = await NC.ai.ask([{ role:"user", content:
          "Du bist Französischlehrerin und korrigierst eine deutsche Lernerin auf Niveau "+r.lvl+". "
          + "Hier sind ihre Äußerungen aus einem Rollenspiel:\n\n"
          + hist.filter(m=>m.role==="user").map((m,i)=>(i+1)+". "+m.content).join("\n")
          + "\n\nAntworte auf DEUTSCH in genau diesem Aufbau, ohne Einleitung:\n"
          + "GUT: ein bis zwei Sätze, was sie schon kann.\n"
          + "FEHLER: höchstens vier Punkte, je Punkt: falsche Form, Pfeil, richtige Form, dann in Klammern die kurze Regel.\n"
          + "NÄCHSTER SCHRITT: ein konkreter Satz, woran sie als Nächstes arbeiten sollte." }], { modelTier:"default" });
        const panel = box.querySelector(".panel");
        panel.innerHTML = "";
        panel.appendChild(el("h2",{text:"Rückmeldung"}));
        String(out||"").split("\n").filter(Boolean).forEach(l=>panel.appendChild(el("p",{class:"small",text:l})));
        panel.appendChild(btn("Schließen",{cls:"btn primary",onclick:closeSheet}));
      }catch(e){
        const panel = box.querySelector(".panel");
        panel.innerHTML = "";
        panel.appendChild(el("h2",{text:"Rückmeldung"}));
        panel.appendChild(el("p",{class:"small",text:"Die Auswertung klappt gerade nicht. Versuch es später noch einmal."}));
        panel.appendChild(btn("Schließen",{cls:"btn primary",onclick:closeSheet}));
      }
    }
    function finish(){
      S.roleplays[r.id] = { done:true, score:hist.filter(m=>m.role==="user").length, date:NC.today() };
      NC.save();
      if(blockKey) NC.finishBlock(blockKey);
      nav(blockKey?"start":"sprechen");
    }
    bubble(chat, "them", r.setting);
    render();
    if(r.steps && r.steps[0]) send.call(null, "");
  }

  if(arg === "next"){ intro(nextR()); return; }
  if(arg && arg.indexOf("r") === 0){ const r = D.roleplays.find(x=>x.id===arg); if(r){ intro(r); return; } }

  wrap.appendChild(el("h1", { text:"Sprechen" }));
  wrap.appendChild(mascot(NC.ai.available()
    ? "Hier redest du. Entweder geführt, Schritt für Schritt, oder frei mit mir als Gegenüber – da ist nichts vorgegeben."
    : "Hier redest du. Du bekommst eine Situation, dein Gegenüber sagt etwas, und du antwortest selbst. Vorschläge gibt es nur, wenn du sie holst.", "happy", 54));
  if(!NC.ai.available()) wrap.appendChild(banner("Das freie KI-Gespräch steht in dieser Ansicht nicht zur Verfügung. Die geführten Rollenspiele funktionieren vollständig.", "warn", "info"));
  const nr = nextR();
  wrap.appendChild(card([ el("p",{class:"tiny muted",text:"EMPFOHLEN"}), el("h3",{text:nr.title}),
    el("p",{class:"small muted",style:"margin-top:4px",text:nr.setting}),
    el("div",{class:"row",style:"margin-top:12px"},[ btn("Situation öffnen",{cls:"btn primary",icon:"arrow",onclick:()=>intro(nr)}) ]) ], "pop"));
  const lst = el("div",{class:"stack",style:"gap:7px"});
  D.roleplays.forEach(r=>{
    const st = S.roleplays[r.id];
    const row = el("button",{class:"listrow",type:"button",onclick:()=>intro(r)});
    row.appendChild(ring(st?1:0, 34, ""));
    row.appendChild(el("div",{class:"meta"},[ el("b",{text:r.title}), el("span",{text:r.goal}) ]));
    row.appendChild(lvlChip(r.lvl));
    lst.appendChild(row);
  });
  wrap.appendChild(lst);
};

/* =================== SCHREIBEN =================== */
function writingTasks(){
  const D = window.DATA;
  const out = [];
  D.texts.forEach(t => out.push({ id:"t:"+t.id, title:t.title, lvl:t.lvl, from:"Lesetext",
                                  prompt:t.task.prompt, hints:t.task.hints||[] }));
  D.listening.forEach(d => out.push({ id:"l:"+d.id, title:d.title, lvl:d.lvl, from:"Hörtext",
                                      prompt:d.after.prompt, hints:d.after.hints||[] }));
  (window.DATA.writing||[]).forEach(w => out.push(w));
  return out;
}
V.schreiben = function(host, nav, arg, blockKey){
  const wrap = el("div",{class:"wrap"}); host.appendChild(wrap);
  const tasks = writingTasks();
  S.writing = S.writing || { count:0, done:{} };

  function open(t){
    wrap.innerHTML = "";
    head(wrap, nav, ()=>V.schreiben(clear(host), nav), "Schreiben", t.from+" · "+t.title, [lvlChip(t.lvl)]);
    wrap.appendChild(card([ el("p",{style:"font-size:1.05rem",text:t.prompt}),
      t.hints.length ? el("ul",{class:"small muted",style:"margin:10px 0 0 18px"}, t.hints.map(x=>el("li",{text:x}))) : null ].filter(Boolean)));

    const ta = el("textarea",{ placeholder:"Schreib hier auf Französisch…", style:"min-height:200px", "aria-label":"Dein Text" });
    const count = el("p",{class:"tiny muted"});
    function upd(){ const w = ta.value.trim() ? ta.value.trim().split(/\s+/).length : 0;
      count.textContent = w+" "+NC.plural(w,"Wort","Wörter")+(w<40?" · fürs Erste reichen 60 bis 100":""); }
    ta.addEventListener("input", upd); upd();
    wrap.appendChild(card([ ta, UI.accentBar(ta), count ]));

    wrap.appendChild(banner("Achte beim Schreiben auf Akzente, Groß- und Kleinschreibung und die Angleichung der Partizipien. Genau das wird später bewertet.", null, "bulb"));

    const out = el("div",{class:"stack"});
    wrap.appendChild(out);
    const row = el("div",{class:"row"});
    row.appendChild(btn(NC.ai.available() ? "Korrigieren lassen" : "Selbst prüfen", { cls:"btn primary", icon:"check", onclick:()=>correct(t, ta, out) }));
    row.appendChild(el("div",{class:"spacer"}));
    row.appendChild(btn("Als erledigt zählen", { cls:"btn ghost", onclick:()=>save(t, ta) }));
    wrap.appendChild(row);
  }

  async function correct(t, ta, out){
    const txt = ta.value.trim();
    if(!txt){ out.innerHTML=""; out.appendChild(banner("Schreib erst ein paar Sätze.", "warn", "info")); return; }
    out.innerHTML = "";
    if(NC.ai.available()){
      out.appendChild(card([ el("p",{class:"small muted",text:"Ich lese deinen Text…"}) ]));
      try{
        const res = await NC.ai.ask([{ role:"user", content:
          "Du bist Französischlehrerin und korrigierst den Text einer deutschen Lernerin auf Niveau "+t.lvl+".\n"
          + "Aufgabe war: "+t.prompt+"\n\nIhr Text:\n"+txt
          + "\n\nAntworte auf DEUTSCH, genau in diesem Aufbau, ohne Einleitung und ohne Lob am Anfang:\n"
          + "KORRIGIERTE FASSUNG:\n(der vollständige Text korrekt auf Französisch, Stil der Lernerin beibehalten)\n\n"
          + "FEHLER:\n(höchstens sechs Zeilen, je Zeile: falsch -> richtig (kurze Regel auf Deutsch))\n\n"
          + "GUT:\n(ein Satz, was gelungen ist)\n\n"
          + "NÄCHSTER SCHRITT:\n(ein konkreter Satz, woran sie arbeiten sollte)" }], { modelTier:"default" });
        out.innerHTML = "";
        const box = card([]);
        String(res||"").split("\n").forEach(l=>{
          if(!l.trim()) return;
          if(/^[A-ZÄÖÜ ]{4,}:?$/.test(l.trim())) box.appendChild(el("h4",{style:"margin-top:10px",text:l.replace(":","")}));
          else box.appendChild(el("p",{class:"small",style:"margin-top:4px",text:l}));
        });
        out.appendChild(box);
      }catch(e){
        out.innerHTML = "";
        out.appendChild(banner("Die Korrektur klappt gerade nicht. Nutz so lange die Selbstprüfung unten.", "warn", "info"));
        out.appendChild(selfCheck(txt));
      }
    }else{
      out.appendChild(selfCheck(txt));
    }
    out.appendChild(el("div",{class:"row"},[ btn("Erledigt", { cls:"btn primary", onclick:()=>save(t, ta) }) ]));
  }
  function selfCheck(txt){
    const checks = [
      ["Stehen alle Akzente? Prüfe besonders é, è und à.", /[éèêàçù]/.test(txt)],
      ["Beginnt jeder Satz groß und endet mit einem Satzzeichen?", /[.!?]\s*$/.test(txt.trim())],
      ["Hast du mindestens zwei Verbindungswörter benutzt (d'abord, ensuite, parce que, cependant)?",
       /(d'abord|ensuite|enfin|parce que|cependant|pourtant|donc|puis|car|mais)/i.test(txt)],
      ["Stimmen die Artikel? Jedes Nomen braucht le, la, un, une, du oder des.", /\b(le|la|les|un|une|des|du)\b/i.test(txt)],
      ["Passen die Partizipien bei être (elle est allée, nous sommes partis)?", true],
      ["Hast du beim Lesen laut vorgelesen? Das findet die meisten Fehler.", true]
    ];
    const c = card([ el("h3",{text:"Selbstprüfung"}),
      el("p",{class:"small muted",style:"margin-top:4px",text:"Geh die Punkte durch, bevor du den Text abhakst."}) ]);
    const lst = el("div",{class:"stack",style:"gap:8px; margin-top:10px"});
    checks.forEach(([q, auto])=>{
      const id = "sc"+Math.random().toString(36).slice(2,8);
      const row = el("label",{class:"row",style:"gap:9px; align-items:flex-start; cursor:pointer"});
      const cb = el("input",{type:"checkbox", id, style:"width:auto; margin-top:3px"});
      if(auto) cb.checked = true;
      row.appendChild(cb); row.appendChild(el("span",{class:"small",text:q}));
      lst.appendChild(row);
    });
    c.appendChild(lst);
    return c;
  }
  function save(t, ta){
    S.writing.count = (S.writing.count||0) + 1;
    S.writing.done = S.writing.done || {};
    S.writing.done[t.id] = { date:NC.today(), words: ta.value.trim().split(/\s+/).length };
    NC.logAnswer("Schreiben", true);
    NC.save();
    if(blockKey) NC.finishBlock(blockKey);
    nav(blockKey ? "start" : "schreiben");
  }

  if(arg && arg !== "next"){ const t = tasks.find(x=>x.id===arg); if(t){ open(t); return; } }
  if(arg === "next"){
    const rank = NC.userRank();
    const t = tasks.find(x => !(S.writing.done||{})[x.id] && NC.levelRank(x.lvl) <= rank+1) || tasks[0];
    open(t); return;
  }
  wrap.appendChild(el("h1",{text:"Schreiben"}));
  wrap.appendChild(mascot("Schreiben ist die ehrlichste Übung: Hier siehst du sofort, was wirklich sitzt. "+(NC.ai.available()?"Ich korrigiere dir jeden Text.":"Du bekommst eine Prüfliste für jeden Text."), "calm", 54));
  const done = S.writing.done || {};
  wrap.appendChild(el("p",{class:"small muted",text:(S.writing.count||0)+" Texte geschrieben · Ziel bis zum Studium: 60"}));
  const lst = el("div",{class:"stack",style:"gap:7px"});
  tasks.forEach(t=>{
    const r = el("button",{class:"listrow",type:"button",onclick:()=>open(t)});
    r.appendChild(ring(done[t.id]?1:0, 34, ""));
    r.appendChild(el("div",{class:"meta"},[ el("b",{text:t.prompt.slice(0,70)+(t.prompt.length>70?"…":"")}), el("span",{text:t.from+" · "+t.title}) ]));
    r.appendChild(lvlChip(t.lvl));
    lst.appendChild(r);
  });
  wrap.appendChild(lst);
};

/* =================== TIPPS =================== */
const KINDS = { erreur:{label:"Häufige Fehler", cls:"r"}, familier:{label:"Umgangssprache", cls:"p"},
                astuce:{label:"Lerntipps", cls:"a"}, culture:{label:"Landeskunde", cls:"b"} };
V.tipps = function(host, nav, arg, blockKey){
  const D = window.DATA;
  const wrap = el("div",{class:"wrap"}); host.appendChild(wrap);

  if(arg === "daily"){
    const unseen = D.phrases.filter(p => !S.seenTips.includes(p.id));
    const pick3 = NC.sample(unseen.length >= 3 ? unseen : D.phrases, 3);
    head(wrap, nav, ()=>nav("start"), "Zsuzsis Tipp", "drei Sachen, die du dir merken solltest");
    pick3.forEach(p => wrap.appendChild(tipCard(p)));
    wrap.appendChild(btn("Verstanden", { cls:"btn primary block", icon:"check", onclick:()=>{
      pick3.forEach(p=>{ if(!S.seenTips.includes(p.id)) S.seenTips.push(p.id); });
      NC.save(); if(blockKey) NC.finishBlock(blockKey); nav("start");
    }}));
    return;
  }

  wrap.appendChild(el("h1",{text:"Tipps & Fallen"}));
  wrap.appendChild(mascot("Die Sachen, die im Lehrbuch zwischen den Zeilen stehen: typische Fehler, echte Umgangssprache und ein paar Abkürzungen beim Lernen.", "happy", 54));
  let filter = "erreur";
  const tabs = el("div",{class:"row tight"});
  const out = el("div",{class:"stack",style:"gap:9px"});
  function draw(){
    tabs.innerHTML = "";
    Object.keys(KINDS).forEach(k=>{
      const n = D.phrases.filter(p=>p.kind===k).length;
      const b = btn(KINDS[k].label+" ("+n+")", { cls:"btn sm"+(filter===k?" primary":""), onclick:()=>{ filter=k; draw(); } });
      tabs.appendChild(b);
    });
    out.innerHTML = "";
    D.phrases.filter(p=>p.kind===filter).forEach(p=>out.appendChild(tipCard(p)));
  }
  draw();
  wrap.appendChild(tabs); wrap.appendChild(out);
};
function tipCard(p){
  const k = KINDS[p.kind] || KINDS.astuce;
  const c = card([
    el("div",{class:"row tight"},[ chip(k.label, k.cls), p.lvl?lvlChip(p.lvl):null ].filter(Boolean)),
    el("h4",{style:"margin-top:8px",text:p.title})
  ], "flat");
  if(p.kind === "erreur" && p.wrong){
    c.appendChild(el("p",{class:"fr",style:"margin-top:8px; color:var(--bad); text-decoration:line-through",text:p.wrong}));
    c.appendChild(el("p",{class:"fr",style:"color:var(--good); font-size:1.05rem",text:p.right}));
  }else if(p.fr){
    c.appendChild(el("p",{class:"fr",style:"margin-top:8px; font-size:1.05rem",text:p.fr}));
  }
  c.appendChild(el("p",{class:"small muted",style:"margin-top:6px",text:p.de}));
  if(NC.speech.available()){
    const t = p.right || p.fr;
    if(t) c.appendChild(el("div",{class:"row",style:"margin-top:8px"},[ speakBtn(t) ]));
  }
  return c;
}

/* =================== FORTSCHRITT =================== */
V.fortschritt = function(host, nav){
  const wrap = el("div",{class:"wrap wide"}); host.appendChild(wrap);
  const lvl = NC.overallLevel(), lab = NC.levelLabel(lvl);
  const g = NC.goalProgress();
  const eta = NC.etaDays();

  wrap.appendChild(el("h1",{text:"Wo stehst du?"}));
  wrap.appendChild(card([
    el("div",{class:"row"},[
      el("div",{},[ el("p",{class:"tiny muted",text:"GESCHÄTZTES NIVEAU"}),
                    el("h2",{style:"font-size:2.3rem",text:lab}),
                    el("p",{class:"small muted",text:"Ziel bis zum Studium: sicheres B1 mit B2-Anteilen"}) ]),
      el("div",{class:"spacer"}),
      ring(g.pct, 88, Math.round(g.pct*100)+"%")
    ]),
    el("div",{style:"margin-top:14px"},[ bar((lvl-1)/3.4) ]),
    el("div",{class:"row",style:"margin-top:6px; justify-content:space-between"},[
      el("span",{class:"tiny muted",text:"A1"}), el("span",{class:"tiny muted",text:"A2"}),
      el("span",{class:"tiny muted",text:"B1"}), el("span",{class:"tiny muted",text:"B2"})
    ])
  ], "pop"));

  const weak = NC.weakestSkills(2);
  wrap.appendChild(mascot(eta === null
    ? "Für eine Prognose brauche ich noch ein paar Lerntage. Mach erst einmal eine Woche durch, dann rechne ich dir aus, wann du am Ziel bist."
    : (eta === 0 ? "Du hast alle Ziele erreicht. Jetzt geht es ums Halten und Verfeinern."
      : "Bei deinem Tempo bist du in etwa <strong>"+eta+" Tagen</strong> am Ziel. Am meisten holst du gerade bei <strong>"+weak.join("</strong> und <strong>")+"</strong> heraus."),
    "think", 56));

  /* Kompetenzen */
  const sk = card([ el("h3",{text:"Deine sechs Kompetenzen"}) ]);
  const sb = el("div",{class:"skillbars",style:"margin-top:12px"});
  NC.SKILLS.forEach(s=>{
    const v = NC.skillScore(s);
    const acc = NC.accuracy(s);
    const row = el("div",{class:"skillbar"});
    row.appendChild(el("b",{text:s}));
    row.appendChild(bar(v/100, v<40?"sun":null));
    row.appendChild(el("span",{class:"v",text:v+"%"}));
    sb.appendChild(row);
    if(acc !== null){
      const sub = el("div",{class:"skillbar"});
      sub.appendChild(el("span",{}));
      sub.appendChild(el("span",{class:"tiny muted",text:"zuletzt "+Math.round(acc*100)+"% richtig"}));
      sub.appendChild(el("span",{}));
      sb.appendChild(sub);
    }
  });
  sk.appendChild(sb);
  wrap.appendChild(sk);

  /* Was fehlt noch */
  const gc = card([ el("h3",{text:"Was bis zum Ziel noch fehlt"}),
                    el("p",{class:"small muted",style:"margin-top:4px",text:"Diese Marken entsprechen einem sicheren B1 mit B2-Anteilen."}) ]);
  const gl = el("div",{class:"stack",style:"gap:12px; margin-top:13px"});
  g.rows.forEach(r=>{
    const left = Math.max(0, r.target - r.have);
    gl.appendChild(el("div",{},[
      el("div",{class:"row"},[ el("b",{class:"small",text:r.label}), el("div",{class:"spacer"}),
        el("span",{class:"tiny muted nums",text:Math.min(r.have,r.target)+" / "+r.target+" "+r.unit}) ]),
      el("div",{style:"margin-top:5px"},[ bar(r.pct, r.pct>=1?null:"blue") ]),
      el("p",{class:"tiny muted",style:"margin-top:3px",
              text: left ? "noch "+left+" "+r.unit : "erreicht" })
    ]));
  });
  gc.appendChild(gl);
  wrap.appendChild(gc);

  /* Schwerste Wörter */
  const hard = NC.srs.hardest(NC.allVocabIds(), 12).map(NC.vocabById).filter(Boolean);
  if(hard.length){
    const hc = card([ el("div",{class:"row"},[ el("h3",{text:"Deine Problemwörter"}), el("div",{class:"spacer"}),
      btn("Gezielt üben",{cls:"btn sm primary",icon:"play",onclick:()=>nav("vokabeln","hard")}) ]) ]);
    const hl = el("div",{class:"stack",style:"gap:5px; margin-top:11px"});
    hard.forEach(v=>{
      const c = NC.srs.get(v.id);
      hl.appendChild(el("div",{class:"row"},[
        el("b",{class:"fr",text:v.fr}), el("span",{class:"muted small",text:"– "+v.de}),
        el("div",{class:"spacer"}), chip((c?c.lapses:0)+"× vergessen","r") ]));
    });
    hc.appendChild(hl); wrap.appendChild(hc);
  }

  /* Statistik */
  const days = Object.keys(S.streak.days).length;
  wrap.appendChild(el("div",{class:"grid3"},[
    tile(String(NC.currentStreak()), "Tage am Stück"),
    tile(String(days), "Lerntage gesamt"),
    tile(Math.round(S.stats.minutes)+"", "Minuten gelernt"),
    tile(String(S.stats.answers), "Antworten gegeben"),
    tile(S.stats.answers ? Math.round(S.stats.correct/S.stats.answers*100)+"%" : "–", "davon richtig"),
    tile(String(NC.srs.known(NC.allVocabIds(),7).length), "Wörter sitzen")
  ]));

  /* Grammatik-Überblick */
  const D = window.DATA;
  const gm = card([ el("h3",{text:"Grammatik im Überblick"}) ]);
  const gg = el("div",{class:"stack",style:"gap:5px; margin-top:11px"});
  D.grammar.forEach(gr=>{
    const m = (S.grammar[gr.id]||{}).mastery || 0;
    gg.appendChild(el("button",{class:"row",type:"button",style:"width:100%; background:none; border:0; cursor:pointer; padding:3px 0",
      onclick:()=>nav("grammatik", gr.id)},[
      el("span",{class:"small",style:"flex:1; min-width:0; text-align:left; overflow:hidden; text-overflow:ellipsis; white-space:nowrap",text:gr.title}),
      el("span",{style:"width:92px"},[ bar(m, m>=.75?null:"blue") ]),
      el("span",{class:"tiny muted nums",style:"width:36px; text-align:right",text:Math.round(m*100)+"%"})
    ]));
  });
  gm.appendChild(gg); wrap.appendChild(gm);
};
function tile(k, l){ return el("div",{class:"tile"},[ el("span",{class:"k",text:k}), el("span",{class:"l",text:l}) ]); }

/* =================== EINSTELLUNGEN =================== */
V.einstellungen = function(host, nav){
  const wrap = el("div",{class:"wrap"}); host.appendChild(wrap);
  wrap.appendChild(el("h1",{text:"Einstellungen"}));

  const name = el("input",{type:"text",value:S.profile.name||"",placeholder:"Wie soll ich dich nennen?"});
  name.addEventListener("input",()=>{ S.profile.name = name.value.trim(); NC.save(); });
  const mins = el("select",{},[5,10,15,20,30,45,60].map(m=>el("option",{value:String(m),text:m+" Minuten",selected:S.profile.dailyMin===m?"":null})));
  mins.value = String(S.profile.dailyMin||30);
  mins.addEventListener("change",()=>{ S.profile.dailyMin = Number(mins.value); NC.buildPlan(true); NC.save(); });
  const exam = el("input",{type:"text",value:S.profile.examDate||"",placeholder:"z.B. Oktober 2027"});
  exam.addEventListener("input",()=>{ S.profile.examDate = exam.value.trim(); NC.save(); });

  wrap.appendChild(card([ el("h3",{text:"Dein Lernplan"}),
    el("div",{class:"stack",style:"gap:11px; margin-top:11px"},[
      el("label",{class:"field"},[ document.createTextNode("Name"), name ]),
      el("label",{class:"field"},[ document.createTextNode("Wie viel willst du täglich lernen?"), mins ]),
      el("label",{class:"field"},[ document.createTextNode("Wann beginnt dein Studium?"), exam ]),
      el("div",{class:"row"},[ btn("Tagesplan neu berechnen",{cls:"btn sm",icon:"repeat",onclick:()=>{ NC.buildPlan(true); nav("start"); }}),
                               btn("Einstufung wiederholen",{cls:"btn sm ghost",onclick:()=>nav("einstufung")}) ])
    ])]));

  /* Als App installieren */
  const standalone = (window.matchMedia && window.matchMedia("(display-mode: standalone)").matches) || window.navigator.standalone === true;
  const isIOS = /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
  const instStatus = el("p",{class:"tiny muted"});
  const instRow = el("div",{class:"row"});
  const instBtn = btn("Auf den Startbildschirm legen",{cls:"btn sm primary",icon:"arrow",onclick:async ()=>{
    const ev = window.__canInstall;
    if(!ev) return;
    ev.prompt();
    try{
      const res = await ev.userChoice;
      window.__canInstall = null;
      instStatus.textContent = res.outcome === "accepted"
        ? "Zsuzsi wird installiert. Du findest sie gleich bei deinen Apps."
        : "Abgebrochen. Du kannst es jederzeit erneut versuchen.";
      instBtn.style.display = res.outcome === "accepted" ? "none" : "";
    }catch(e){}
  }});
  function updInstall(){
    instRow.innerHTML = "";
    if(standalone){
      instStatus.textContent = "Zsuzsi läuft gerade als eigene App. Sie funktioniert auch ohne Internet.";
    }else if(window.__canInstall){
      instRow.appendChild(instBtn);
      instStatus.textContent = "Dann hast du Zsuzsi als eigenes Symbol, ohne Browserleiste und offline nutzbar.";
    }else if(isIOS){
      instStatus.textContent = "Auf dem iPhone: unten auf das Teilen-Symbol tippen, dann „Zum Home-Bildschirm“.";
    }else{
      instStatus.textContent = "Im Browsermenü findest du „Installieren“ oder „Zu Apps hinzufügen“. In manchen Browsern erscheint der Punkt erst nach ein paar Besuchen.";
    }
  }
  updInstall();
  window.addEventListener("zsuzsi:installable", updInstall, { once:true });
  const offlineLine = el("p",{class:"tiny muted"});
  (async ()=>{
    try{
      if(!navigator.serviceWorker){ offlineLine.textContent = "Offline-Betrieb ist hier nicht verfügbar."; return; }
      const ready = await Promise.race([
        navigator.serviceWorker.ready.then(()=>"ok"),
        new Promise(r=>setTimeout(()=>r("timeout"), 4000))
      ]);
      offlineLine.textContent = ready === "ok"
        ? "Offline-Betrieb ist eingerichtet: alle Lektionen liegen auf dem Gerät."
        : "Offline-Betrieb ist hier nicht verfügbar. Auf der installierten App funktioniert Zsuzsi ohne Internet.";
    }catch(e){ offlineLine.textContent = "Offline-Betrieb ist hier nicht verfügbar."; }
  })();
  wrap.appendChild(card([ el("h3",{text:"Zsuzsi als App"}),
    el("div",{class:"stack",style:"gap:11px; margin-top:11px"},[ instRow, instStatus, offlineLine ])]));

  /* Erinnerung */
  const time = el("input",{type:"time",value:S.profile.reminder||"20:00"});
  time.addEventListener("change",()=>{ S.profile.reminder = time.value; NC.saveNow(); NC.remind.schedule(); updStatus(); });
  const status = el("p",{class:"tiny muted"});
  const hintBox = el("div");
  async function updStatus(){
    if(!S.settings.notify){ status.textContent = "Erinnerung ist aus."; hintBox.innerHTML = ""; return; }
    const bg = await NC.remind.hasPeriodic();
    status.textContent = bg
      ? "Erinnerung ist an, auch im Hintergrund. Zsuzsi meldet sich um " + esc(S.profile.reminder||"20:00") + " Uhr, wenn du an dem Tag noch nicht geübt hast."
      : "Erinnerung ist an. Sie kommt, sobald Zsuzsi geöffnet ist oder im Hintergrund läuft.";
    hintBox.innerHTML = "";
    if(!bg){
      hintBox.appendChild(banner(
        isIOS
          ? "Auf dem iPhone kann eine Website nicht von allein erinnern. Leg Zsuzsi auf den Home-Bildschirm und trag dir " + esc(S.profile.reminder||"20:00") + " Uhr zusätzlich als Wecker oder Erinnerung ein."
          : "Für eine Erinnerung, die ohne offene App kommt, installiere Zsuzsi oben als App. Sonst meldet sie sich nur, solange sie geöffnet ist.",
        "warn", "info"));
    }
  }
  updStatus();
  const testBtn = btn("Testbenachrichtigung",{cls:"btn sm ghost",onclick:async ()=>{
    const r = await NC.remind.test();
    if(r === "denied") status.textContent = "Dafür müssen Benachrichtigungen erlaubt sein.";
  }});
  testBtn.style.display = S.settings.notify ? "" : "none";
  const remBtn = btn(S.settings.notify?"Erinnerung ausschalten":"Erinnerung einschalten",{cls:"btn sm",onclick:async ()=>{
    if(S.settings.notify){ NC.remind.disable(); }
    else{
      const r = await NC.remind.enable();
      if(r === "denied"){ status.textContent = "Dein Browser hat Benachrichtigungen blockiert. Du kannst sie in den Browsereinstellungen für diese Seite wieder erlauben."; }
      else if(r === "unsupported"){ status.textContent = "Dieser Browser kann keine Benachrichtigungen anzeigen."; }
    }
    remBtn.lastChild.textContent = S.settings.notify?"Erinnerung ausschalten":"Erinnerung einschalten";
    testBtn.style.display = S.settings.notify ? "" : "none";
    if(S.settings.notify || status.textContent.indexOf("blockiert") < 0) updStatus();
  }});
  wrap.appendChild(card([ el("h3",{text:"Tägliche Erinnerung"}),
    el("div",{class:"stack",style:"gap:11px; margin-top:11px"},[
      el("label",{class:"field"},[ document.createTextNode("Uhrzeit"), time ]),
      el("div",{class:"row"},[ remBtn, testBtn ]), status, hintBox
    ])]));

  /* Üben */
  const strict = el("input",{type:"checkbox",style:"width:auto"}); strict.checked = S.settings.strictAccents !== false;
  strict.addEventListener("change",()=>{ S.settings.strictAccents = strict.checked; NC.save(); });
  const autos = el("input",{type:"checkbox",style:"width:auto"}); autos.checked = S.settings.autoSpeak !== false;
  autos.addEventListener("change",()=>{ S.settings.autoSpeak = autos.checked; NC.save(); });
  const theme = el("select",{},[ el("option",{value:"auto",text:"Automatisch"}), el("option",{value:"light",text:"Hell"}), el("option",{value:"dark",text:"Dunkel"}) ]);
  theme.value = S.settings.theme || "auto";
  theme.addEventListener("change",()=>{ S.settings.theme = theme.value; NC.save(); applyTheme(); });
  wrap.appendChild(card([ el("h3",{text:"Üben"}),
    el("div",{class:"stack",style:"gap:11px; margin-top:11px"},[
      el("label",{class:"row",style:"cursor:pointer"},[ strict, el("span",{class:"small",text:"Akzente und Groß-/Kleinschreibung streng bewerten (empfohlen)"}) ]),
      el("label",{class:"row",style:"cursor:pointer"},[ autos, el("span",{class:"small",text:"Im Gespräch automatisch vorlesen"}) ]),
      el("label",{class:"field"},[ document.createTextNode("Darstellung"), theme ])
    ])]));

  /* Daten */
  wrap.appendChild(card([ el("h3",{text:"Deine Daten"}),
    el("p",{class:"small muted",style:"margin-top:5px",text:"Dein Fortschritt liegt nur in diesem Browser. Er geht verloren, wenn du den Browserspeicher löschst oder ein anderes Gerät benutzt. Sicherung: Daten kopieren und irgendwo einfügen."}),
    el("div",{class:"row",style:"margin-top:11px"},[
      btn("Fortschritt kopieren",{cls:"btn sm",onclick:async (e)=>{
        try{ await navigator.clipboard.writeText(JSON.stringify(S)); e.currentTarget.lastChild.textContent = "Kopiert"; }
        catch(err){ sheet("Fortschritt sichern",[ el("p",{class:"small",text:"Markiere den Text und kopiere ihn."}),
          el("textarea",{style:"min-height:200px",text:JSON.stringify(S)}) ]); }
      }}),
      btn("Fortschritt einspielen",{cls:"btn sm ghost",onclick:()=>{
        const ta = el("textarea",{placeholder:"Gesicherten Text hier einfügen",style:"min-height:150px"});
        sheet("Fortschritt einspielen",[ ta, btn("Übernehmen",{cls:"btn primary",onclick:()=>{
          try{ const o = JSON.parse(ta.value); localStorage.setItem("zsuzsi.v1", JSON.stringify(o)); location.reload(); }
          catch(e2){ alertBox("Das war kein gültiger Sicherungstext."); }
        }}) ]);
      }}),
      btn("Alles zurücksetzen",{cls:"btn sm danger",onclick:()=>{
        sheet("Wirklich alles löschen?",[
          el("p",{class:"small",text:"Dein gesamter Fortschritt, deine eigenen Wörter und deine Einstellungen werden gelöscht. Das lässt sich nicht rückgängig machen."}),
          el("div",{class:"row"},[ btn("Abbrechen",{cls:"btn",onclick:closeSheet}),
            btn("Ja, löschen",{cls:"btn danger",onclick:()=>{ NC.reset(); location.reload(); }}) ])
        ]);
      }})
    ])]));

  wrap.appendChild(el("p",{class:"tiny muted center",style:"margin-top:8px",
    text:"Zsuzsi · "+window.DATA.vocab.length+" Vokabeln · "+window.DATA.grammar.length+" Grammatiklektionen · "
        +window.DATA.verbs.length+" Verben · "+window.DATA.texts.length+" Lesetexte · "+window.DATA.listening.length
        +" Hördialoge · "+window.DATA.roleplays.length+" Rollenspiele"}));
};
function alertBox(msg){ sheet("Hinweis", [ el("p",{class:"small",text:msg}), btn("Ok",{cls:"btn primary",onclick:closeSheet}) ]); }
function applyTheme(){
  const t = S.settings.theme || "auto";
  if(t === "auto") document.documentElement.removeAttribute("data-theme");
  else document.documentElement.setAttribute("data-theme", t);
}
function clear(host){ host.innerHTML=""; return host; }

window.VIEWS = Object.assign(window.VIEWS || {}, V);
window.applyTheme = applyTheme;
})();
