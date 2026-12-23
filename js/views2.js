/* Zsuzsi – Ansichten: Lesen, Hören, Sprechen, Schreiben, Tipps, Fortschritt, Einstellungen */
(function(){
"use strict";
const NC = window.NC, UI = window.UI;
const { el, esc, S } = NC;
const { card, btn, chip, lvlChip, bar, ring, banner, mascot, icon, sheet, closeSheet, Runner, speakBtn } = UI;
const WB = window.WOERTERBUCH;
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

    const body = WB.lauschen(el("div", { class:"reader card", lang:"fr" }, t.body.map(par=>el("p", {}, [ WB.antippbar(par, t.gloss) ]))));
    wrap.appendChild(body);
    wrap.appendChild(el("p", { class:"tiny muted", text:"Tippe auf ein beliebiges Wort, dann siehst du die Übersetzung. Zu den gepunkteten gibt es eine Hilfe extra für diesen Text." }));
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
    wrap.appendChild(card([ mascot(NC.anrede("Du hast <strong>"+res.correct+" von "+res.total+"</strong> Fragen getroffen, {name}. Jetzt noch die Schreibaufgabe, dann sitzt der Text wirklich."), res.pct>=.7?"party":"happy", 56) ]));
    wrap.appendChild(card([
      el("h3", { text:"Schreibaufgabe" }),
      el("p", { style:"margin-top:6px", text:t.task.prompt }),
      (t.task.hints||[]).length ? el("ul", { class:"small muted", },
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

/* Eingabezeile: tippen oder sprechen (Rollenspiele und Mitspielen) */
function inputRow(onSend, placeholder){
  const ta = el("textarea", { placeholder: placeholder||"Deine Antwort auf Französisch…", rows:"2", style:"min-height:62px" });
  const bar2 = UI.accentBar(ta);
  const hinweis = el("p", { class:"tiny muted", style:"min-height:16px" });
  const row = el("div", { class:"row" });
  if(NC.dict.available()){
    let an = false, fest = "";
    const mb = btn("Sprechen statt tippen", { cls:"btn sm", icon:"mic", onclick:async ()=>{
      if(an){ await NC.dict.stop(); return; }
      NC.speech.stop();
      fest = ta.value.trim();
      hinweis.textContent = "Mikrofon wird geöffnet…";
      const ok = await NC.dict.start(
        (t)=>{ ta.value = (fest ? fest+" " : "") + t; },
        (t)=>{ fest = (fest ? fest+" " : "") + t; ta.value = fest; },
        (aktiv)=>{
          an = aktiv;
          mb.lastChild.textContent = aktiv ? "Fertig" : "Sprechen statt tippen";
          if(aktiv) hinweis.textContent = "Ich höre zu – sprich jetzt auf Französisch.";
          else hinweis.textContent = NC.dict.lastError || (ta.value.trim() ? "Passt das so? Dann abschicken." : "");
        });
      if(!ok && !ta.value.trim()) hinweis.textContent = NC.dict.lastError || "Das Mikrofon klappt hier nicht – tippe deine Antwort einfach.";
    }});
    row.appendChild(mb);
  }
  row.appendChild(el("div",{class:"spacer"}));
  const send = btn("Abschicken", { cls:"btn primary", icon:"arrow", onclick:()=>{ const v=ta.value.trim(); if(v){ ta.value=""; hinweis.textContent=""; onSend(v); } else { hinweis.textContent = "Schreib oder sprich zuerst etwas – auch ein halber Satz ist in Ordnung."; } } });
  row.appendChild(send);
  ta.addEventListener("keydown", e=>{ if(e.key==="Enter" && (e.metaKey||e.ctrlKey)){ e.preventDefault(); send.click(); } });
  const box = el("div", { class:"stack", style:"gap:8px" }, [ ta, bar2, row, hinweis ]);
  setTimeout(()=>ta.focus(), 50);
  return { box, ta };
}


/* Wer spricht wie? Sprecher bekommen feste Stimmen nach ihrer Reihenfolge */
const STIMMEN_CLAUDE = ["buttery","airy","glassy","rounded"];
function sprecherIndex(liste){
  const m = {}; (liste||[]).forEach((s,i)=> m[s] = i);
  return (sp)=> (sp in m) ? m[sp] : 0;
}
/* Rollenspiel-Schritt: ein Gegenueber oder mehrere (Trialog) */
function reden(s){
  return [].concat((s && s.partner) || []);
}
/* Wie nah ist ein Satz am Original? Anteil der Woerter, die vorkommen */
function naehe(eigen, muster){
  const w = (t)=> window.KORREKTUR.schluessel(String(t).toLowerCase().replace(/[’]/g,"'")).split(/[^a-z0-9']+/).filter(x=>x.length > 1);
  const e = new Set(w(eigen)), m = w(muster);
  if(!m.length) return 0;
  return m.filter(x=>e.has(x)).length / m.length;
}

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
    head(wrap, nav, ()=>V.hoeren(clear(host), nav), d.title, d.lines.length+" Sätze", [lvlChip(d.lvl), chip(d.topic)]);
    wrap.appendChild(banner(esc(d.intro), null, "ear"));

    if(NC.speech.noFrenchVoice()){
      wrap.appendChild(banner("Auf diesem Gerät finde ich keine französische Stimme. Du kannst den Dialog trotzdem lesen und alle Aufgaben machen – lies ihn am besten laut mit. In Chrome klappt das Vorlesen meist.", "warn", "info"));
    }
    const idx = sprecherIndex(d.speakers);
    const playBox = el("div", { class:"row" });
    const stateTxt = el("span", { class:"tiny muted" });
    function play(rate){
      stateTxt.textContent = "läuft…";
      NC.speech.sayLines(d.lines.map(l=>({ text:l.fr, voice: STIMMEN_CLAUDE[idx(l.sp) % 4], stimme: idx(l.sp), rate: rate })))
        .then(()=>{ stateTxt.textContent = "fertig"; });
    }
    if((d.speakers||[]).length >= 3){
      wrap.appendChild(el("div", { class:"trio" }, d.speakers.map((sp,i)=>
        el("span", { class:"trio-p p"+i }, [ el("b",{text:sp}), d.roles && d.roles[sp] ? el("small",{text:d.roles[sp]}) : null ].filter(Boolean)))));
    }
    if(NC.speech.available()){
      playBox.appendChild(btn("Dialog anhören", { cls:"btn primary", icon:"play", onclick:()=>play(1) }));
      playBox.appendChild(btn("Langsam", { cls:"btn sm ghost", icon:"play", aria:"Langsam anhören", onclick:()=>play(0.68) }));
      playBox.appendChild(btn("Stopp", { cls:"btn sm ghost", icon:"stop", onclick:()=>{ NC.speech.stop(); stateTxt.textContent=""; } }));
      playBox.appendChild(stateTxt);
      wrap.appendChild(card([ el("p",{class:"small muted",text:"Hör erst zweimal zu, ohne den Text zu lesen."}), playBox ]));
    }

    const textBox = WB.lauschen(el("div", { class:"chat" , style:"display:none" }));
    d.lines.forEach(l=>{
      const m = el("div", { class:"msg them" });
      m.appendChild(el("span", { class:"sp p"+(idx(l.sp)%4), text:l.sp }));
      m.appendChild(WB.antippbar(l.fr));
      m.appendChild(el("span", { class:"tr", text:l.de }));
      if(NC.speech.available()){
        const b = btn("", { cls:"btn sm ghost", icon:"volume", aria:"Diese Zeile anhören", onclick:()=>NC.speech.say(l.fr, { stimme: idx(l.sp) }) });
        b.style.marginTop = "4px"; m.appendChild(b);
      }
      textBox.appendChild(m);
    });
    const toggle = btn("Text anzeigen", { cls:"btn", icon:"text", onclick:()=>{
      const on = textBox.style.display === "none";
      textBox.style.display = on ? "flex" : "none";
      toggle.lastChild.textContent = on ? "Text verbergen" : "Text anzeigen";
    }});
    wrap.appendChild(el("div", { class:"row" }, [ toggle,
      btn("Mitspielen", { cls:"btn ghost", icon:"mic", aria:"Eine Rolle selbst sprechen", onclick:()=>rolleWaehlen(d) }) ]));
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
  /* --- Mitspielen: eine Rolle selbst sprechen, die App spricht die anderen --- */
  function rolleWaehlen(d){
    NC.speech.stop();
    const zaehl = {}; d.lines.forEach(l=> zaehl[l.sp] = (zaehl[l.sp]||0) + 1);
    sheet("Wen spielst du?", [
      el("p",{class:"small muted",text:(d.speakers||[]).length >= 3
        ? "Du übernimmst eine der drei Personen. Die anderen beiden spricht die App – du hörst zu und antwortest an deiner Stelle selbst."
        : "Du übernimmst eine Person. Die andere spricht die App – an deiner Stelle sagst du den Satz selbst."}),
      el("div",{class:"stack",style:"gap:8px; margin-top:10px"}, (d.speakers||[]).map((sp,i)=>
        btn(sp + " · " + zaehl[sp] + " Sätze" + (d.roles && d.roles[sp] ? " · " + d.roles[sp] : ""), { cls:"btn block", icon:"chat", onclick:()=>{ closeSheet(); mitspielen(d, sp); } })))
    ]);
  }
  function mitspielen(d, rolle){
    NC.speech.stop();
    wrap.innerHTML = "";
    head(wrap, nav, ()=>{ NC.speech.stop(); open(d); }, d.title, "Du bist " + rolle);
    const idx = sprecherIndex(d.speakers);
    const mein = d.lines.filter(l=>l.sp === rolle).length;
    const fort = el("div"); wrap.appendChild(fort);
    const chat = el("div", { class:"chat card", style:"max-height:50vh; overflow:auto" });
    const zone = el("div", { class:"stack" });
    wrap.appendChild(chat); wrap.appendChild(zone);
    let i = 0, eigene = 0, nah = 0;
    function blase(l, wer, text){
      const m = el("div", { class:"msg "+(wer==="me"?"me":"them") });
      m.appendChild(el("span", { class:"sp p"+(idx(l.sp)%4), text:l.sp }));
      m.appendChild(document.createTextNode(text));
      if(wer !== "me") m.appendChild(el("span", { class:"tr", text:l.de }));
      chat.appendChild(m); chat.scrollTop = chat.scrollHeight;
      return m;
    }
    function weiter(){
      if(!document.body.contains(zone)) return;
      fort.innerHTML = ""; fort.appendChild(bar(i / d.lines.length));
      if(i >= d.lines.length) return ende();
      const l = d.lines[i];
      if(l.sp !== rolle){
        blase(l, "them", l.fr);
        zone.innerHTML = "";
        i++;
        if(NC.speech.available()){
          const hin = el("p",{class:"tiny muted",text:l.sp + " spricht …"});
          zone.appendChild(hin);
          const skip = btn("Weiter", { cls:"btn sm ghost", icon:"arrow", onclick:()=>{ NC.speech.stop(); weiter(); } });
          zone.appendChild(el("div",{class:"row"},[ el("div",{class:"spacer"}), skip ]));
          NC.speech.say(l.fr, { stimme: idx(l.sp) }).then(()=>{ if(zone.contains(skip)) setTimeout(()=>{ if(zone.contains(skip)) weiter(); }, 350); });
        } else {
          zone.appendChild(el("div",{class:"row"},[ el("div",{class:"spacer"}), btn("Weiter", { cls:"btn primary", icon:"arrow", onclick:weiter }) ]));
        }
        return;
      }
      /* Jetzt ist sie dran */
      zone.innerHTML = "";
      zone.appendChild(el("div",{class:"card flat"},[
        el("p",{class:"tiny muted",text:"DU BIST DRAN – SAG ES AUF FRANZÖSISCH"}),
        el("p",{style:"margin-top:4px",text:l.de})
      ]));
      const io = inputRow((txt)=>antwort(l, txt), "Was sagt " + rolle + "? Auf Französisch…");
      zone.appendChild(io.box);
      zone.appendChild(el("div",{class:"row tight"},[
        btn("Original zeigen", { cls:"btn sm ghost", icon:"bulb", onclick:()=>antwort(l, "") })
      ]));
    }
    function antwort(l, txt){
      zone.innerHTML = "";
      const n = txt ? naehe(txt, l.fr) : 0;
      if(txt){ eigene++; blase(l, "me", txt); if(n >= .5) nah++; NC.logAnswer("Sprechen", n >= .5); }
      else blase(l, "me", l.fr);
      const urteil = !txt ? null : n >= .8 ? "Fast wörtlich wie im Original!" : n >= .5 ? "Sehr nah dran – der Sinn stimmt." : "Vergleich mal mit dem Original:";
      const v = el("div", { class:"verdict "+(txt && n >= .5 ? "ok" : "near") });
      if(urteil) v.appendChild(el("p",{class:"small",text:urteil}));
      v.appendChild(el("p",{class:"tiny muted",style:"margin-top:4px",text:"Im Dialog sagt " + l.sp + ":"}));
      v.appendChild(el("p",{class:"fr sol",text:l.fr}));
      zone.appendChild(v);
      const r = el("div",{class:"row tight"});
      if(NC.speech.available()) r.appendChild(btn("Anhören",{cls:"btn sm ghost",icon:"volume",onclick:()=>NC.speech.say(l.fr, { stimme: idx(l.sp) })}));
      const pb = UI.pronounceBtn(l.fr, "Nachsprechen"); if(pb) r.appendChild(pb);
      r.appendChild(el("div",{class:"spacer"}));
      r.appendChild(btn("Weiter", { cls:"btn primary", icon:"arrow", onclick:()=>{ i++; weiter(); } }));
      zone.appendChild(r);
    }
    function ende(){
      zone.innerHTML = "";
      const satz = eigene
        ? "Du hast " + rolle + " gespielt: <strong>" + nah + " von " + mein + "</strong> Sätzen waren nah am Original."
        : "Du hast " + rolle + " mitgelesen. Beim nächsten Mal sag die Sätze vorher selbst – auch halb ist super.";
      zone.appendChild(card([
        mascot(NC.anrede(satz + " Bien joué, {name} !"), nah >= mein*.6 ? "party" : "happy", 56),
        el("div",{class:"row",style:"margin-top:12px"},[
          (d.speakers||[]).length > 1 ? btn("Andere Rolle", { cls:"btn", icon:"repeat", onclick:()=>rolleWaehlen(d) }) : null,
          el("div",{class:"spacer"}),
          btn("Zum Dialog", { cls:"btn primary", onclick:()=>open(d) })
        ].filter(Boolean))
      ]));
    }
    weiter();
  }
  function done(d, res){
    wrap.innerHTML = "";
    head(wrap, nav, ()=>V.hoeren(clear(host), nav), "Geschafft", d.title);
    wrap.appendChild(card([ mascot(NC.anrede("<strong>"+res.correct+" von "+res.total+"</strong>, {name}. Hören wird mit jedem Dialog leichter – das merkst du spätestens nach zehn Stück."), res.pct>=.7?"party":"happy", 56) ]));
    if(d.phrases && d.phrases.length){
      wrap.appendChild(card([ el("h3",{text:"Wendungen aus dem Dialog"}),
        el("div",{class:"stack",style:"gap:7px; margin-top:9px"}, d.phrases.map(p=>el("div",{class:"row"},[
          el("b",{class:"fr",text:p.fr}), el("span",{class:"muted small",text:"– "+p.de}),
          NC.speech.available()? speakBtn(p.fr) : null ].filter(Boolean)))) ]));
    }
    wrap.appendChild(card([
      el("h3",{text:"Danach"}), el("p",{style:"margin-top:6px",text:d.after.prompt}),
      (d.after.hints||[]).length ? el("ul",{class:"small muted"}, d.after.hints.map(x=>el("li",{text:x}))) : null,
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
    const trio = (d.speakers||[]).length >= 3;
    r.appendChild(el("div",{class:"meta"},[ el("b",{text:d.title}), el("span",{text:(trio ? "Trialog · " : "")+d.topic+" · "+d.lines.length+" Sätze"}) ]));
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
        el("div",{class:"card flat"},[ el("p",{class:"tiny muted",text:(r.speakers||[]).length >= 2 ? "DIE BEIDEN ANDEREN" : "DEIN GEGENÜBER"}), el("p",{class:"small",text:r.partnerRole}) ])
      ]),
      el("div",{style:"margin-top:12px"},[ banner("<strong>Ziel:</strong> "+esc(r.goal), null, "target") ])
    ]));
    if(r.vocabHelp && r.vocabHelp.length){
      const acc = el("details", { class:"acc" }, [ el("summary",{text:"Wortschatzhilfe"}) ]);
      const b = el("div",{class:"body"});
      r.vocabHelp.forEach(v=>{
        const z = el("div",{class:"row"},[ el("b",{class:"fr",text:v.fr}), el("span",{class:"muted small",text:"– "+v.de}), el("div",{class:"spacer"}) ]);
        if(NC.speech.available()) z.appendChild(btn("",{cls:"btn sm ghost",icon:"volume",aria:"Anhören",onclick:()=>NC.speech.say(v.fr)}));
        const pb = UI.pronounceBtn(v.fr, "");
        if(pb){ pb.setAttribute("aria-label","Aussprache üben"); z.appendChild(pb); }
        b.appendChild(z);
      });
      acc.appendChild(b); wrap.appendChild(acc);
    }
    const row = el("div", { class:"stack" });
    row.appendChild(btn("Gespräch beginnen", { cls:"btn primary block", icon:"chat", onclick:()=>guided(r) }));
    row.appendChild(el("p",{class:"tiny muted",text:((r.speakers||[]).length >= 2 ? "So läuft es: Die beiden anderen reden – mal mit dir, mal miteinander –, dann bist du dran und antwortest frei" : "So läuft es: Dein Gegenüber sagt einen Satz, du antwortest frei")+" – getippt oder gesprochen. Danach siehst du einen Musterantwortsatz. "+r.steps.length+" Schritte, etwa 5 Minuten."}));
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
  /* --- geführtes Rollenspiel --- */
  function guided(r){
    const { chat, zone } = chatShell(r, "Gespräch Schritt für Schritt");
    const fortschritt = el("div", { class:"stack", style:"gap:6px" });
    wrap.insertBefore(fortschritt, chat);
    let step = 0, score = 0;

    function kopf(){
      fortschritt.innerHTML = "";
      fortschritt.appendChild(el("p", { class:"tiny muted",
        text:"Schritt " + Math.min(step+1, r.steps.length) + " von " + r.steps.length }));
      fortschritt.appendChild(bar(step / r.steps.length));
    }

    function ask(){
      if(step >= r.steps.length) return finish();
      const s = r.steps[step];
      kopf();
      const rd = reden(s);
      const idx = sprecherIndex(r.speakers);
      rd.forEach(p=>{
        const m = bubble(chat, "them", p.fr, p.de);
        if(p.sp) m.insertBefore(el("span", { class:"sp p"+(idx(p.sp)%4), text:p.sp }), m.firstChild);
      });
      chat.scrollTop = chat.scrollHeight;
      const vorlesen = (rate)=> NC.speech.sayLines(rd.map(p=>({ text:p.fr, voice:STIMMEN_CLAUDE[idx(p.sp)%4], stimme:idx(p.sp), rate })));
      if(NC.speech.available() && S.settings.autoSpeak) vorlesen();
      zone.innerHTML = "";
      const io = inputRow((txt)=>answer(txt, s));
      zone.appendChild(io.box);

      const helpers = el("div", { class:"row tight" });
      if(NC.speech.available()){
        helpers.appendChild(btn("Nochmal hören", { cls:"btn sm ghost", icon:"volume", onclick:()=>{ NC.speech.stop(); vorlesen(); } }));
        helpers.appendChild(btn("Langsam", { cls:"btn sm ghost", icon:"volume", aria:"Langsam anhören", onclick:()=>{ NC.speech.stop(); vorlesen(0.62); } }));
      }
      helpers.appendChild(btn("Ich weiß nicht weiter", { cls:"btn sm ghost", icon:"bulb", onclick:()=>{
        sheet("So kannst du antworten", [
          s.tip ? banner(esc(s.tip), "warn", "bulb") : null,
          el("p",{class:"tiny muted",text:"Tippe auf „Übernehmen“, dann steht der Satz in deinem Feld und du kannst ihn ändern."}),
          el("div",{class:"stack",style:"gap:8px"}, (s.suggestions||[]).map(x=>el("div",{class:"card flat"},[
            el("p",{class:"fr",text:x}),
            el("div",{class:"row tight",style:"margin-top:6px"},[
              btn("Übernehmen",{cls:"btn sm",onclick:()=>{ io.ta.value = x; closeSheet(); io.ta.focus(); }}),
              NC.speech.available()? btn("Anhören",{cls:"btn sm ghost",icon:"volume",onclick:()=>NC.speech.say(x)}) : null,
              UI.pronounceBtn(x, "Nachsprechen")
            ].filter(Boolean))
          ])))
        ].filter(Boolean));
      }}));
      zone.appendChild(helpers);
      if(step === 0) zone.appendChild(el("p",{class:"tiny muted",
        text:"Antworte frei – es ist nichts vorgegeben. Wenn du nicht weiterkommst, hol dir einen Vorschlag."}));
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
      const nachher = el("div",{class:"row tight"});
      if(s.suggestions && s.suggestions.length && NC.speech.available()){
        nachher.appendChild(btn("Vorschlag anhören",{cls:"btn sm ghost",icon:"volume",onclick:()=>NC.speech.say(s.suggestions[0])}));
        const pb = UI.pronounceBtn(s.suggestions[0], "Nachsprechen");
        if(pb) nachher.appendChild(pb);
      }
      nachher.appendChild(el("div",{class:"spacer"}));
      nachher.appendChild(btn("Weiter", { cls:"btn primary", icon:"arrow", onclick:()=>{ step++; ask(); } }));
      zone.appendChild(nachher);
    }

    function finish(){
      zone.innerHTML = "";
      fortschritt.innerHTML = "";
      fortschritt.appendChild(bar(1));
      S.roleplays[r.id] = { done:true, score, date:NC.today() };
      S.writing = S.writing || { count:0, done:{} };
      NC.save();
      if(blockKey) NC.finishBlock(blockKey);
      zone.appendChild(card([
        mascot(NC.anrede("Gespräch geschafft, {name}! <strong>"+score+" von "+r.steps.length+"</strong> Antworten saßen auf Anhieb."), score>=r.steps.length*0.7?"party":"happy", 56),
        el("p",{class:"small muted",style:"margin-top:10px",text:r.wrapUp}),
        el("div",{class:"row",style:"margin-top:12px"},[
          btn("Nochmal üben", { cls:"btn", icon:"repeat", onclick:()=>{ step=0; score=0; chat.innerHTML=""; guidedNeustart(r); } }),
          NC.ai.available() ? btn("Dasselbe frei sprechen", { cls:"btn", icon:"star", onclick:()=>freeTalk(r) }) : null,
          el("div",{class:"spacer"}),
          btn("Fertig", { cls:"btn primary", onclick:()=>nav(blockKey?"start":"sprechen") })
        ].filter(Boolean))
      ]));
    }
    ask();
  }
  function guidedNeustart(r){ NC.speech.stop(); guided(r); }

  /* --- freies Gespräch mit KI --- */
  function freeTalk(r){
    const { chat, zone } = chatShell(r, "freies Gespräch");
    const sys = r.aiPrompt + "\n\nWeitere Regeln: Antworte ausschließlich auf Französisch. Höchstens drei Sätze. "
      + "Passe dein Französisch an das Niveau " + r.lvl + " an. Bleibe in der Rolle, stelle eine Rückfrage, damit das Gespräch weitergeht. "
      + "Deine Gesprächspartnerin heißt "+NC.vorname()+". Wenn sie einen schweren Fehler macht, baue die richtige Form beiläufig in deine Antwort ein, ohne sie zu korrigieren.";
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
    ? "Hier redest du. Entweder Schritt für Schritt durch eine Situation oder frei mit mir als Gegenüber."
    : "Dein Gegenüber sagt einen Satz, du antwortest frei – getippt"+(NC.dict.available() ? " oder ins Mikrofon" : "")+". Auch halbe Sätze zählen, und fertige Beispiele gibt es auf Knopfdruck.", "happy", 54));
  if(NC.speech.noFrenchVoice())
    wrap.appendChild(banner("Auf diesem Gerät finde ich keine französische Stimme, daher kann ich nicht vorlesen. Alles andere funktioniert. In Chrome klappt das Vorlesen fast immer.", "warn", "info"));
  const nr = nextR();
  wrap.appendChild(card([ el("p",{class:"tiny muted",text:"EMPFOHLEN"}), el("h3",{text:nr.title}),
    el("p",{class:"small muted",style:"margin-top:4px",text:nr.setting}),
    el("div",{class:"row",style:"margin-top:12px"},[ btn("Situation öffnen",{cls:"btn primary",icon:"arrow",onclick:()=>intro(nr)}) ]) ], "pop"));
  const lst = el("div",{class:"stack",style:"gap:7px"});
  D.roleplays.forEach(r=>{
    const st = S.roleplays[r.id];
    const row = el("button",{class:"listrow",type:"button",onclick:()=>intro(r)});
    row.appendChild(ring(st?1:0, 34, st?"✓":""));
    row.appendChild(el("div",{class:"meta"},[ el("b",{text:r.title}), el("span",{text: ((r.speakers||[]).length >= 2 ? "Trialog · " : "") + (st ? "schon geübt · "+r.goal : r.goal)}) ]));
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
/* Angefangene Texte bleiben auf dem Geraet liegen, bis sie fertig sind. Nicht im Abgleich:
   dort werden Staende vereinigt, ein geloeschter Entwurf kaeme immer wieder. */
function entwurf(id, text){
  let alle = {};
  try{ alle = JSON.parse(localStorage.getItem(NC.ENTWUERFE) || "{}"); }catch(e){}
  if(text === undefined) return alle[id] || "";
  if(text.trim()) alle[id] = text; else delete alle[id];
  try{ localStorage.setItem(NC.ENTWUERFE, JSON.stringify(alle)); }catch(e){}
}
V.schreiben = function(host, nav, arg, blockKey){
  const wrap = el("div",{class:"wrap"}); host.appendChild(wrap);
  const tasks = writingTasks();
  S.writing = S.writing || { count:0, done:{} };

  function open(t){
    wrap.innerHTML = "";
    head(wrap, nav, ()=>V.schreiben(clear(host), nav), "Schreiben", t.from+" · "+t.title, [lvlChip(t.lvl)]);
    wrap.appendChild(card([ el("p",{style:"font-size:1.05rem",text:t.prompt}),
      t.hints.length ? el("ul",{class:"small muted"}, t.hints.map(x=>el("li",{text:x}))) : null ].filter(Boolean)));

    const ta = el("textarea",{ placeholder:"Schreib hier auf Französisch…", style:"min-height:200px", "aria-label":"Dein Text" });
    const count = el("p",{class:"tiny muted"});
    function upd(){ const w = ta.value.trim() ? ta.value.trim().split(/\s+/).length : 0;
      count.textContent = w+" "+NC.plural(w,"Wort","Wörter")+(w<40?" · fürs Erste reichen 60 bis 100":""); }
    ta.value = entwurf(t.id);
    ta.addEventListener("input", ()=>{ upd(); entwurf(t.id, ta.value); }); upd();
    wrap.appendChild(card([ ta, UI.accentBar(ta), count ]));
    const fertig = entwurf("fertig:"+t.id);
    if(fertig) wrap.appendChild(el("details",{class:"acc"},[
      el("summary",{text:"Dein fertiger Text"}),
      el("div",{class:"body"},[
        el("p",{class:"fr",style:"white-space:pre-wrap",text:fertig}),
        el("div",{class:"row"},[ btn("Daran weiterschreiben",{cls:"btn sm",icon:"pen",onclick:()=>{
          if(ta.value.trim() && !window.confirm("Dein angefangener Text oben wird dabei ersetzt. Weiter?")) return;
          ta.value = fertig; ta.dispatchEvent(new Event("input")); ta.focus();
        }}) ])
      ])
    ]));

    wrap.appendChild(banner("Achte beim Schreiben auf Akzente, Groß- und Kleinschreibung und die Angleichung der Partizipien. Genau das wird später bewertet.", null, "bulb"));

    const out = el("div",{class:"stack"});
    wrap.appendChild(out);
    const row = el("div",{class:"row"});
    row.appendChild(btn("Text korrigieren", { cls:"btn primary", icon:"check", onclick:()=>correct(t, ta, out) }));
    row.appendChild(el("div",{class:"spacer"}));
    row.appendChild(btn("Als erledigt zählen", { cls:"btn ghost", onclick:()=>save(t, ta, out) }));
    wrap.appendChild(row);
  }

  async function correct(t, ta, out){
    const txt = ta.value.trim();
    if(!txt) return leer(out);
    out.innerHTML = "";
    if(NC.ai.available()){
      out.appendChild(card([ el("p",{class:"small muted",text:"Ich lese deinen Text…"}) ]));
      try{
        const res = await NC.ai.ask([{ role:"user", content:
          "Du bist Französischlehrerin und korrigierst den Text deiner deutschen Schülerin "+NC.vorname()+" (Niveau "+t.lvl+", sie wird Französisch auf Lehramt studieren). Sprich sie mit du an.\n"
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
        out.appendChild(banner("Die Korrektur klappt gerade nicht. Nutz so lange die Prüfung unten.", "warn", "info"));
        out.appendChild(selfCheck(txt, ta, ()=>correct(t, ta, out)));
      }
    }else{
      const warte = mascot(NC.anrede("Ich lese deinen Text, {name} …"), "calm", 46);
      out.appendChild(warte);
      let lt = null;
      try{ lt = await window.KORREKTUR.grammatik(txt); }catch(e){ lt = null; }
      if(ta.value.trim() !== txt) return;          /* inzwischen weitergeschrieben */
      out.innerHTML = "";
      out.appendChild(selfCheck(txt, ta, ()=>correct(t, ta, out), lt));
    }
    out.appendChild(el("div",{class:"row"},[ btn("Erledigt", { cls:"btn primary", onclick:()=>save(t, ta, out) }) ]));
  }
  function markiere(txt, funde){
    let html = "", pos = 0;
    funde.forEach(f=>{
      if(f.i < pos || f.i >= txt.length) return;
      html += esc(txt.slice(pos, f.i)) + '<mark class="d">' + esc(txt.slice(f.i, f.e)) + "</mark>";
      pos = f.e;
    });
    return html + esc(txt.slice(pos));
  }
  function selfCheck(txt, ta, nochmal, lt){
    const K = window.KORREKTUR.gesamt(txt, lt);
    const funde = K.funde;
    const fehler = funde.filter(f=>f.art !== "Stil");
    const c = card([]);
    const online = Array.isArray(lt);
    if(!fehler.length){
      c.appendChild(mascot(online
        ? NC.anrede("Ich habe nichts gefunden, {name} – weder Rechtschreibung noch Grammatik. Wuff, richtig stark!")
        : NC.anrede("Keine Akzent-, Groß- oder Apostrophfehler, {name}. Sauber geschrieben!"), "party", 50));
    }else{
      c.appendChild(el("h3",{text: fehler.length+" "+NC.plural(fehler.length,"Stelle","Stellen")+" verbessert"}));
      /* korrigierte Fassung */
      c.appendChild(el("p",{class:"tiny muted",style:"margin-top:10px",text:"SO IST ES RICHTIG"}));
      const korr = el("p",{class:"fr",style:"margin-top:4px; line-height:1.75; white-space:pre-wrap"});
      korr.innerHTML = K.teile.map(x=>x.neu ? '<mark class="g">'+esc(x.t)+"</mark>" : esc(x.t)).join("");
      c.appendChild(korr);
      const knoepfe = el("div",{class:"row tight",style:"margin-top:10px"});
      if(ta) knoepfe.appendChild(btn("In mein Textfeld übernehmen",{cls:"btn sm primary",icon:"check",onclick:()=>{
        ta.value = K.korrigiert; ta.dispatchEvent(new Event("input")); nochmal && nochmal();
      }}));
      if(NC.speech.available()) knoepfe.appendChild(btn("Anhören",{cls:"btn sm ghost",icon:"volume",onclick:()=>NC.speech.say(K.korrigiert)}));
      c.appendChild(knoepfe);
      /* eigene Fassung mit Markierungen */
      c.appendChild(el("p",{class:"tiny muted",style:"margin-top:16px",text:"DEINE FASSUNG"}));
      const vor = el("p",{class:"fr",style:"margin-top:4px; line-height:1.75; white-space:pre-wrap"});
      vor.innerHTML = markiere(txt, fehler.filter(f=>!f.folge));
      c.appendChild(vor);
      c.appendChild(el("p",{class:"tiny muted",style:"margin-top:16px",text:"WAS ICH GEÄNDERT HABE"}));
      const lst = el("div",{class:"stack",style:"gap:8px; margin-top:6px"});
      fehler.forEach(f=>{
        const zeile = el("div",{class:"card flat"},[
          el("div",{class:"row tight"},[ chip(f.art) ]),
          el("p",{class:"fr",style:"margin-top:6px",html:"<s>"+esc(f.falsch)+"</s> → <b>"+esc(f.einfuegen ? f.richtig : (f.richtig || "?"))+"</b>"}),
          f.warum ? el("p",{class:"small muted",style:"margin-top:3px",text:f.warum}) : null,
          f.hinweis ? el("p",{class:"tiny muted",style:"margin-top:3px",text:"Regel (frz.): "+f.hinweis}) : null,
          f.richtig && f.richtig.indexOf(" oder ") >= 0 ? el("p",{class:"tiny muted",style:"margin-top:3px",text:"Ich habe die erste Möglichkeit eingesetzt. Prüf, ob sie in deinem Satz passt."}) : null
        ]);
        lst.appendChild(zeile);
      });
      c.appendChild(lst);
    }
    const stil = funde.filter(f=>f.art === "Stil" && f.richtig);
    if(stil.length){
      c.appendChild(el("p",{class:"tiny muted",style:"margin-top:16px",text:"KEIN FEHLER, ABER SCHÖNER"}));
      stil.forEach(f=>c.appendChild(el("p",{class:"small",style:"margin-top:4px",html:esc(f.falsch)+" → <b>"+esc(f.richtig)+"</b> <span class='muted tiny'>"+esc(f.hinweis)+"</span>"})));
    }
    c.appendChild(el("p",{class:"tiny muted",style:"margin-top:14px",text: online
      ? "Geprüft: Rechtschreibung, Akzente, Grammatik, Angleichung und Zeichensetzung. Für die Grammatik geht dein Text kurz an LanguageTool (kostenlos, ohne Anmeldung). Den Inhalt und ob es gut klingt, beurteilt keine Maschine perfekt – lies die korrigierte Fassung einmal laut."
      : "Gerade ohne Internet: Geprüft wurden nur Akzente, Groß-/Kleinschreibung, Apostrophe und à le/de le. Mit Internet prüfe ich auch die Grammatik."}));
    if(!online){
      const sel = el("div",{class:"stack",style:"gap:8px; margin-top:12px"});
      sel.appendChild(el("h4",{text:"Das prüfst du selbst"}));
      [ "Passen die Partizipien bei être? (elle est allée, nous sommes partis)",
        "Stimmen Artikel und Geschlecht? (la maison, le livre)",
        "Passt die Zeitform? Erzählung: passé composé und imparfait." ].forEach(q=>{
        const row = el("label",{class:"row",style:"gap:9px; align-items:flex-start; cursor:pointer"});
        row.appendChild(el("input",{type:"checkbox", style:"width:auto; margin-top:3px"}));
        row.appendChild(el("span",{class:"small",text:q}));
        sel.appendChild(row);
      });
      c.appendChild(sel);
    }
    return c;
  }
  function leer(out){ out.innerHTML = ""; out.appendChild(banner("Schreib erst ein paar Sätze.", "warn", "info")); }
  function save(t, ta, out){
    const txt = ta.value.trim();
    if(!txt) return leer(out);
    S.writing.count = (S.writing.count||0) + 1;
    S.writing.done = S.writing.done || {};
    S.writing.done[t.id] = { date:NC.today(), words: txt.split(/\s+/).length };
    /* der Text selbst bleibt auf dem Geraet: S geht in die Cloud, geschuetzt nur durch den kurzen Code */
    entwurf("fertig:"+t.id, txt);
    if(entwurf("fertig:"+t.id) === txt) entwurf(t.id, "");   /* Speicher voll: Entwurf behalten */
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
  wrap.appendChild(mascot(NC.anrede("Schreiben ist die ehrlichste Übung, {name}: Hier siehst du sofort, was wirklich sitzt. ")+"Ich korrigiere dir jeden Text komplett – Rechtschreibung, Akzente und Grammatik – und zeige dir, was ich geändert habe und warum.", "calm", 54));
  const done = S.writing.done || {};
  const anz = S.writing.count||0;
  wrap.appendChild(el("p",{class:"small muted",text:anz+" "+NC.plural(anz,"Text","Texte")+" geschrieben · Ziel bis zum Studium: 60"}));
  const rank = NC.userRank();
  const empf = tasks.find(x => !done[x.id] && NC.levelRank(x.lvl) <= rank+1) || tasks.find(x => !done[x.id]) || tasks[0];
  if(empf) wrap.appendChild(card([ el("p",{class:"tiny muted",text:"EMPFOHLEN"}),
    el("p",{style:"margin-top:4px; font-weight:600",text:empf.prompt}),
    el("p",{class:"small muted",style:"margin-top:4px",text:empf.from+" · "+empf.title}),
    el("div",{class:"row",style:"margin-top:12px"},[ btn("Aufgabe öffnen",{cls:"btn primary",icon:"arrow",onclick:()=>open(empf)}) ]) ], "pop"));
  const lst = el("div",{class:"stack",style:"gap:7px"});
  tasks.forEach(t=>{
    const r = el("button",{class:"listrow",type:"button",onclick:()=>open(t)});
    r.appendChild(ring(done[t.id]?1:0, 34, done[t.id]?"✓":""));
    r.appendChild(el("div",{class:"meta"},[ el("b",{text:t.prompt.slice(0,70)+(t.prompt.length>70?"…":"")}), el("span",{text:(entwurf(t.id) ? "angefangen · " : "")+t.from+" · "+t.title}) ]));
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
  wrap.appendChild(mascot(NC.anrede("{name}, hier stehen die Sachen, die im Lehrbuch zwischen den Zeilen stehen:")+" typische Fehler, echte Umgangssprache und ein paar Abkürzungen beim Lernen.", "happy", 54));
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
    ? NC.anrede("Für eine Prognose brauche ich noch ein paar Lerntage, {name}. Mach erst einmal eine Woche durch, dann rechne ich dir aus, wann du am Ziel bist.")
    : (eta === 0 ? NC.anrede("Du hast alle Ziele erreicht, {name}! Jetzt geht es ums Halten und Verfeinern.")
      : NC.anrede("Bei deinem Tempo bist du in etwa <strong>"+eta+" Tagen</strong> am Ziel, {name}.")+" Am meisten holst du gerade bei <strong>"+weak.join("</strong> und <strong>")+"</strong> heraus."),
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
    tile(String(NC.futter.reihe()), NC.plural(NC.futter.reihe(),"Tag","Tage")+" Zsuzsi gefüttert"),
    tile(String(NC.futter.gesamt()), "Leckerli verteilt"),
    tile(String(days), "Lerntage gesamt"),
    tile(Math.round(S.stats.minutes)+"", "Minuten gelernt"),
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

  const name = el("input",{type:"text",value:S.profile.name||"Klara",placeholder:"Wie soll ich dich nennen?"});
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
  const designs = el("div",{class:"designs"});
  function zeigeDesigns(){
    designs.innerHTML = "";
    DESIGNS.forEach(d=>{
      const an = (S.settings.theme || "auto") === d.k;
      const v = el("div",{class:"vorschau",style:"background:"+d.f[0]},[
        el("i",{style:"width:42%; background:"+d.f[1]}), el("i",{style:"width:22%; background:"+d.f[2]}) ]);
      designs.appendChild(el("button",{type:"button",class:"design","aria-pressed":an?"true":"false",onclick:()=>{
        S.settings.theme = d.k; NC.save(); applyTheme(); zeigeDesigns();
      }},[ v, el("b",{text:d.name}), el("span",{text:d.info}) ]));
    });
  }
  zeigeDesigns();
  wrap.appendChild(card([ el("h3",{text:"Üben"}),
    el("div",{class:"stack",style:"gap:11px; margin-top:11px"},[
      el("label",{class:"row",style:"cursor:pointer"},[ strict, el("span",{class:"small",text:"Akzente und Groß-/Kleinschreibung streng bewerten (empfohlen)"}) ]),
      el("label",{class:"row",style:"cursor:pointer"},[ autos, el("span",{class:"small",text:"Französisch automatisch vorlesen (Vokabeln und Gespräche)"}) ]),
    ])]));
  wrap.appendChild(card([ el("h3",{text:"Aussehen"}),
    el("p",{class:"small muted",style:"margin-top:5px",text:NC.anrede("Such dir aus, was dir gefällt, {name}. Du kannst jederzeit wechseln – am Lernstand ändert sich nichts.")}),
    el("div",{style:"margin-top:12px"},[ designs ]) ]));

  /* Stimme */
  const tempo = el("select",{},[
    el("option",{value:"0.7",text:"Langsam – zum Mitsprechen"}),
    el("option",{value:"0.85",text:"Ruhig"}),
    el("option",{value:"0.92",text:"Normal (empfohlen)"}),
    el("option",{value:"1.05",text:"Zügig – wie Muttersprachler"})
  ]);
  tempo.value = String(S.settings.speechRate || 0.92);
  tempo.addEventListener("change",()=>{ S.settings.speechRate = parseFloat(tempo.value); NC.save();
    NC.speech.say("Bonjour, je m'appelle Zsuzsi. On commence ?"); });
  const stimmName = el("p",{class:"tiny muted"});
  function zeigeStimme(){
    if(NC.speech.claudeTTS){ stimmName.textContent = "Stimme: die eingebaute Vorlesestimme."; return; }
    const v = NC.speech.frVoice;
    stimmName.textContent = v ? "Stimme: " + v.name + " (" + v.lang + ")"
                              : "Auf diesem Gerät ist keine französische Stimme installiert.";
  }
  zeigeStimme();
  const stimmKarte = [ el("h3",{text:"Vorlesen"}),
    el("p",{class:"small muted",style:"margin-top:5px",text:"Vorgelesen wird mit der Stimme, die dein Gerät mitbringt. Das kostet nichts. Manche besonders gute Stimmen (etwa die von Google in Chrome) brauchen dafür Internet."}),
    el("div",{class:"stack",style:"gap:11px; margin-top:11px"},[
      el("label",{class:"field"},[ document.createTextNode("Sprechtempo"), tempo ]),
      el("div",{class:"row tight"},[
        btn("Stimme testen",{cls:"btn sm",icon:"volume",onclick:()=>{ NC.speech.loadVoices(); zeigeStimme();
          NC.speech.say("Bonjour ! Je voudrais un croissant et un café, s'il vous plaît."); }}),
        btn("Stopp",{cls:"btn sm ghost",icon:"stop",onclick:()=>NC.speech.stop()})
      ]),
      stimmName
    ])];
  if(NC.speech.noFrenchVoice())
    stimmKarte.push(banner("Keine französische Stimme gefunden. Am Handy kommt sie meist über Chrome oder über die Systemeinstellungen (Sprachausgabe → Französisch herunterladen). Alles andere in der App funktioniert ohne sie.", "warn", "info"));
  if(NC.dict.available())
    stimmKarte.push(el("p",{class:"tiny muted",text:"Mikrofon: vorhanden. Beim Nachsprechen prüft die App, ob eine französische Spracherkennung dich versteht. Die Erkennung macht dein Browser – in Chrome über Google, daher braucht sie Internet. Die App selbst speichert keine Aufnahmen."}));
  else
    stimmKarte.push(el("p",{class:"tiny muted",text:"Mikrofon: dieser Browser kann nicht zuhören. In Chrome oder Safari funktioniert das Nachsprechen."}));
  wrap.appendChild(card(stimmKarte));

  /* Geraete */
  wrap.appendChild(geraeteKarte());

  /* Daten */
  wrap.appendChild(card([ el("h3",{text:"Deine Daten"}),
    el("p",{class:"small muted",style:"margin-top:5px",text:"Dein Fortschritt liegt auf diesem Gerät und, solange der Abgleich oben an ist, auch in der Cloud. Zusätzlich kannst du ihn kopieren und irgendwo aufheben."}),
    el("div",{class:"row",style:"margin-top:11px"},[
      btn("Fortschritt kopieren",{cls:"btn sm",onclick:async (e)=>{
        try{ await navigator.clipboard.writeText(JSON.stringify(S)); e.currentTarget.lastChild.textContent = "Kopiert"; }
        catch(err){ sheet("Fortschritt sichern",[ el("p",{class:"small",text:"Markiere den Text und kopiere ihn."}),
          el("textarea",{style:"min-height:200px",text:JSON.stringify(S)}) ]); }
      }}),
      btn("Fortschritt einspielen",{cls:"btn sm ghost",onclick:()=>{
        const ta = el("textarea",{placeholder:"Gesicherten Text hier einfügen",style:"min-height:150px"});
        sheet("Fortschritt einspielen",[ ta, btn("Übernehmen",{cls:"btn primary",onclick:()=>{
          let o = null;
          try{ o = JSON.parse(ta.value); }catch(e2){}
          const ding = (x)=>x && typeof x === "object" && !Array.isArray(x);
          if(!ding(o) || !ding(o.srs) || !ding(o.profile)){ alertBox("Das war kein gültiger Sicherungstext."); return; }
          localStorage.setItem(NC.KEY, JSON.stringify(o));
          NC.load();        /* sonst schreibt das Verlassen der Seite den alten Stand zurueck */
          location.reload();
        }}) ]);
      }}),
      btn("Alles zurücksetzen",{cls:"btn sm danger",onclick:()=>{
        sheet("Wirklich alles löschen?",[
          el("p",{class:"small",text:"Dein gesamter Fortschritt, deine eigenen Wörter und deine Einstellungen werden auf diesem Gerät gelöscht, und es wird von der Cloud getrennt. Die Sicherung in der Cloud bleibt – mit deinem Code holst du sie dir jederzeit zurück."}),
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
function geraeteKarte(){
  const SY = window.SYNC;
  const c = card([ el("h3",{text:"Auf all deinen Geräten"}) ]);
  const inhalt = el("div",{class:"stack",style:"gap:10px; margin-top:8px"});
  c.appendChild(inhalt);
  const statusZeile = el("p",{class:"tiny muted"});
  function zeigeStatus(st){
    st = st || SY.status;
    const wann = SY.status.zeit ? " · zuletzt " + new Date(SY.status.zeit).toLocaleString("de-DE",{ day:"numeric", month:"short", hour:"2-digit", minute:"2-digit" }) : "";
    statusZeile.textContent = (st.ok ? "✓ " : "") + "Status: " + st.text + wann;
  }
  let gezeigt = "";
  function zeichnen(){
    inhalt.innerHTML = "";
    gezeigt = SY.code + SY.alterCode;
    if(SY.code){
      inhalt.appendChild(el("p",{class:"small muted",text:NC.anrede("Dein Fortschritt wird automatisch verschlüsselt in der Cloud gesichert, {name}. Mit diesem Code hast du auf iPhone, iPad und Computer denselben Stand – auch nach Browser-Aufräumen geht nichts verloren.")}));
      inhalt.appendChild(el("div",{class:"card flat center"},[
        el("p",{class:"tiny muted",text:"DEIN CODE"}),
        el("p",{class:"fr",style:"font-size:1.25rem; font-weight:700; margin-top:4px; word-break:break-word",text:SY.code})
      ]));
      if(SY.alterCode) inhalt.appendChild(el("div",{class:"stack",style:"gap:8px"},[
        el("p",{class:"small",text:"Neu: ein Code, den niemand erraten kann. Deine anderen Geräte übernehmen ihn von allein, sobald du Zsuzsi dort öffnest. Steht überall derselbe Code, lösch den alten ("+SY.alterCode+"). Bis dahin führt er noch zu deinem Lernstand."}),
        el("div",{class:"row tight"},[ btn("Alten Code löschen",{cls:"btn sm",onclick:altenCodeFragen}) ])
      ]));
      inhalt.appendChild(el("p",{class:"small",text:"So geht's auf dem iPad: diese Seite öffnen → Einstellungen → „Mit Code verbinden“ → Code eingeben. Oder einfach den Link schicken und dort öffnen."}));
      inhalt.appendChild(el("div",{class:"row tight"},[
        btn("Link schicken",{cls:"btn sm primary",icon:"arrow",onclick:async (e)=>{
          const link = SY.link();
          const knopf = e.currentTarget;
          try{
            if(navigator.share){ await navigator.share({ title:"Zsuzsi", text:"Mein Französisch-Lernstand", url:link }); return; }
            await navigator.clipboard.writeText(link); knopf.lastChild.textContent = "Link kopiert";
          }catch(err){ if(err && err.name === "AbortError") return; sheet("Link", [ el("textarea",{text:link}) ]); }
        }}),
        btn("Code kopieren",{cls:"btn sm",onclick:async (e)=>{ const k = e.currentTarget; try{ await navigator.clipboard.writeText(SY.code); k.lastChild.textContent = "Kopiert"; }catch(err){} }}),
        btn("Jetzt abgleichen",{cls:"btn sm ghost",icon:"repeat",onclick:()=>SY.jetzt()})
      ]));
      inhalt.appendChild(statusZeile);
      if(SY.status.fehlt) inhalt.appendChild(banner("Der Cloud-Speicher ist noch nicht eingerichtet. Dein Fortschritt liegt sicher auf diesem Gerät und wird übertragen, sobald es geht.", "warn", "info"));
      const mehr = el("details",{class:"small"},[ el("summary",{class:"muted",style:"cursor:pointer",text:"Anderen Code eingeben oder trennen"}),
        el("div",{class:"row tight",style:"margin-top:8px"},[
          btn("Mit anderem Code verbinden",{cls:"btn sm",onclick:()=>SY.verbindenSheet("", ()=>location.reload())}),
          btn("Dieses Gerät trennen",{cls:"btn sm ghost danger",onclick:()=>{ SY.trennen(); zeichnen(); }})
        ]) ]);
      inhalt.appendChild(mehr);
    }else{
      inhalt.appendChild(el("p",{class:"small muted",text:"Lernst du auch auf einem anderen Gerät? Dann verbinde es mit einem Code – danach ist überall derselbe Stand, und nichts geht verloren."}));
      inhalt.appendChild(el("div",{class:"row tight"},[
        btn("Mit Code verbinden",{cls:"btn sm primary",onclick:()=>SY.verbindenSheet("", ()=>location.reload())}),
        btn("Sichern und Code erstellen",{cls:"btn sm",onclick:async ()=>{ await SY.einschalten(); zeichnen(); }})
      ]));
      inhalt.appendChild(statusZeile);
    }
    zeigeStatus();
  }
  function altenCodeFragen(){
    const info = el("p",{class:"small muted"});
    const ja = btn("Ja, löschen",{cls:"btn danger",onclick:async ()=>{
      ja.disabled = true; info.textContent = "Einen Moment …";
      if(await SY.altenCodeLoeschen()){ closeSheet(); zeichnen(); return; }
      ja.disabled = false; info.textContent = "Das klappt gerade nicht. Der alte Code gilt noch, versuch es später noch einmal.";
    }});
    sheet("Alten Code löschen?",[
      el("p",{class:"small",text:"Steht auf jedem deiner Geräte schon der neue Code? Der alte gilt danach nicht mehr. Ein Gerät, das noch fehlt, behält seinen Fortschritt, braucht dann aber den neuen Code von hier."}),
      el("div",{class:"row"},[ btn("Abbrechen",{cls:"btn",onclick:closeSheet}), ja ]),
      info
    ]);
  }
  zeichnen();
  const ab = SY.hoeren((st)=>{ if(!c.isConnected){ ab(); return; } if(SY.code + SY.alterCode !== gezeigt) zeichnen(); zeigeStatus(st); });
  return c;
}
function alertBox(msg){ sheet("Hinweis", [ el("p",{class:"small",text:msg}), btn("Ok",{cls:"btn primary",onclick:closeSheet}) ]); }
const DESIGNS = [
  { k:"auto",      name:"Salbei",          info:"hell oder dunkel wie dein Gerät", f:["#eff3ee","#2c6a4a","#a8761a"] },
  { k:"light",     name:"Salbei hell",     info:"ruhig und frisch",                f:["#eff3ee","#2c6a4a","#dfe7dd"] },
  { k:"dark",      name:"Salbei dunkel",   info:"für abends",                      f:["#0f1412","#79c197","#28332c"] },
  { k:"lavendel",  name:"Lavendel",        info:"Provence im Sommer",              f:["#f3f0f8","#6b4fa0","#e3dcef"] },
  { k:"rose",      name:"Rosé",            info:"warm und zart",                   f:["#f9f1f0","#b0485c","#ecdcda"] },
  { k:"azur",      name:"Côte d'Azur",     info:"Meer und Himmel",                 f:["#edf4f8","#1f6f9c","#d8e7ef"] },
  { k:"croissant", name:"Croissant",       info:"Butter und Karamell",             f:["#f8f1e4","#a95f17","#eadcc2"] },
  { k:"papier",    name:"Papier",          info:"wie ein Buch, gut zum Lesen",     f:["#f4efe3","#23406b","#e2d9c5"] },
  { k:"nuit",      name:"Paris la nuit",   info:"dunkelblau mit Gold",             f:["#0e1220","#e2b864","#262e46"] },
  { k:"bordeaux",  name:"Bordeaux",        info:"dunkel und weinrot",              f:["#170f12","#e48aa0","#36262c"] }
];
function applyTheme(){
  const t = S.settings.theme || "auto";
  if(t === "auto") document.documentElement.removeAttribute("data-theme");
  else document.documentElement.setAttribute("data-theme", t);
  /* Farbe der Statusleiste am Handy anpassen */
  try{
    const farbe = getComputedStyle(document.documentElement).getPropertyValue("--paper").trim();
    document.querySelectorAll('meta[name="theme-color"]').forEach(m=>{
      if(t === "auto") m.setAttribute("content", m.getAttribute("media") && /dark/.test(m.getAttribute("media")) ? "#0f1412" : "#eff3ee");
      else m.setAttribute("content", farbe || "#eff3ee");
    });
  }catch(e){}
}
function clear(host){ host.innerHTML=""; return host; }

window.VIEWS = Object.assign(window.VIEWS || {}, V);
window.applyTheme = applyTheme;
})();
