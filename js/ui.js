/* Zsuzsi – Oberflächenbausteine, Maskottchen, Übungsmotor */
(function(){
"use strict";
const { el, esc, check, charDiff, speech, S } = window.NC;
const NC = window.NC;

/* ---------- Symbole ---------- */
const P = {
  home:"M3 10.5 12 3l9 7.5M5 9.5V20h5v-5h4v5h5V9.5",
  book:"M4 4.5A2.5 2.5 0 0 1 6.5 2H20v16H6.5A2.5 2.5 0 0 0 4 20.5zM4 20.5A2.5 2.5 0 0 1 6.5 18H20v4H6.5A2.5 2.5 0 0 1 4 19.5z",
  grid:"M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z",
  ear:"M8 20a3 3 0 0 0 3-3v-2a4 4 0 1 0-4-4M7 8a5 5 0 0 1 10 0c0 3-2 4-3 6",
  text:"M5 5h14M5 10h14M5 15h9M5 20h6",
  pen:"M4 20l4-1 10-10a2.1 2.1 0 0 0-3-3L5 16zM13 6l3 3",
  chat:"M4 5h16v11H9l-5 4z",
  chart:"M5 20V9M12 20V4M19 20v-7",
  star:"M12 3.5l2.6 5.3 5.9.9-4.3 4.1 1 5.8-5.2-2.8-5.2 2.8 1-5.8L3.5 9.7l5.9-.9z",
  flame:"M12 3c3 3.5 1 5 3 7 1.3 1.3 2 2.6 2 4a5 5 0 0 1-10 0c0-2 1-3.5 2.5-5 .3 1 .8 1.6 1.5 2 .2-3 .5-5.5 1-8z",
  swap:"M4 8h13l-3-3M20 16H7l3 3",
  repeat:"M4 10a6 6 0 0 1 6-6h8l-3-3M20 14a6 6 0 0 1-6 6H6l3 3",
  settings:"M12 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6M19.4 15a1.6 1.6 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.6 1.6 0 0 0-2.7 1.1V21a2 2 0 1 1-4 0v-.1A1.6 1.6 0 0 0 7.9 19.4l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1A1.6 1.6 0 0 0 4 13.9H4a2 2 0 1 1 0-4h.1A1.6 1.6 0 0 0 5.1 7.2L5 7.1a2 2 0 1 1 2.8-2.8l.1.1a1.6 1.6 0 0 0 1.8.3H10a1.6 1.6 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.6 1.6 0 0 0 2.7 1.1l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.6 1.6 0 0 0-.3 1.8V9a1.6 1.6 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.6 1.6 0 0 0-1.5 1z",
  plus:"M12 5v14M5 12h14",
  check:"M4 12.5 9.5 18 20 6",
  x:"M6 6l12 12M18 6 6 18",
  play:"M7 4.5 19 12 7 19.5z",
  stop:"M6 6h12v12H6z",
  mic:"M12 3a3 3 0 0 1 3 3v6a3 3 0 0 1-6 0V6a3 3 0 0 1 3-3M5 11a7 7 0 0 0 14 0M12 18v3",
  volume:"M4 9.5h3.5L12 5v14l-4.5-4.5H4zM16 9a4 4 0 0 1 0 6",
  arrow:"M5 12h14M13 6l6 6-6 6",
  back:"M19 12H5M11 6l-6 6 6 6",
  bulb:"M9 18h6M10 21h4M12 3a6 6 0 0 0-3.5 10.9c.5.4.8 1 .8 1.6V17h5.4v-1.5c0-.6.3-1.2.8-1.6A6 6 0 0 0 12 3",
  list:"M8 6h12M8 12h12M8 18h12M4 6h.01M4 12h.01M4 18h.01",
  info:"M12 8h.01M11 12h1v5h1M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18",
  target:"M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8M12 12h.01",
  trash:"M4 7h16M9 7V5h6v2M6 7l1 13h10l1-13M10 11v6M14 11v6"
};
function icon(name, size){
  const s = size || 22;
  return '<svg viewBox="0 0 24 24" width="'+s+'" height="'+s+'" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="'+(P[name]||P.info)+'"/></svg>';
}
function iconEl(name, size){ const d=el("span"); d.innerHTML = icon(name,size); return d.firstChild; }

/* ---------- Maskottchen: Zsuzsi, Cavalier King Charles Spaniel ----------
   Gezeichnet wird in js/zsuzsi-art.js (Kopf, ganze Figur, Salon, Sachen, Orte). */
const SACHE_SVG = window.ZART.KOPF_SACHEN;
/* sache: eine Sache, mehrere ("beret+brille"), eine Liste, "ohne" oder nicht angegeben (= was sie gerade traegt) */
function mascotSVG(mood, size, sache){ return window.ZART.kopf(mood, size, sache === "ohne" ? [] : sache); }
function mascot(text, mood, size){
  const w = el("div", { class:"mascot" });
  const m = el("div"); m.innerHTML = mascotSVG(mood, size);
  const b = el("div", { class:"bubble" });
  b.innerHTML = text;
  w.appendChild(m.firstChild); w.appendChild(b);
  return w;
}

/* ---------- Bausteine ---------- */
function card(kids, cls){ return el("div", { class:"card"+(cls?" "+cls:"") }, kids); }
function h(level, text, cls){ return el("h"+level, { class:cls||null, text }); }
function btn(label, opts){
  opts = opts || {};
  const b = el("button", { class:"btn"+(opts.cls?" "+opts.cls:""), type:"button", onclick:opts.onclick, disabled:opts.disabled||null,
                           "aria-label": opts.aria || null });
  if(opts.icon){ const i=el("span"); i.innerHTML = icon(opts.icon, opts.iconSize||18); b.appendChild(i.firstChild); }
  if(label) b.appendChild(document.createTextNode(label));
  return b;
}
function chip(text, kind){ return el("span", { class:"chip"+(kind?" "+kind:""), text }); }
function lvlChip(l){ return chip(l, l==="A1"||l==="A2" ? "a" : (l==="B1" ? "b" : "p")); }
function bar(pct, cls){
  const w = el("div", { class:"bar"+(cls?" "+cls:"") });
  w.appendChild(el("i", { style:"width:"+Math.round(Math.max(0,Math.min(1,pct))*100)+"%" }));
  return w;
}
function ring(pct, size, label){
  const s = size||34, r=(s-5)/2, c=2*Math.PI*r;
  const off = c*(1-Math.max(0,Math.min(1,pct)));
  const d = el("div");
  d.innerHTML = '<svg class="ring" viewBox="0 0 '+s+' '+s+'" width="'+s+'" height="'+s+'" aria-hidden="true">'
   +'<circle cx="'+s/2+'" cy="'+s/2+'" r="'+r+'" fill="none" stroke="var(--surface-2)" stroke-width="3.6"/>'
   +'<circle cx="'+s/2+'" cy="'+s/2+'" r="'+r+'" fill="none" stroke="var(--accent)" stroke-width="3.6" stroke-linecap="round"'
   +' stroke-dasharray="'+c.toFixed(1)+'" stroke-dashoffset="'+off.toFixed(1)+'" transform="rotate(-90 '+s/2+' '+s/2+')"/>'
   +(label?'<text x="'+s/2+'" y="'+(s/2+3.4)+'" text-anchor="middle" font-size="'+(s*0.3)+'" fill="currentColor" font-weight="700">'+esc(label)+'</text>':'')
   +'</svg>';
  return d.firstChild;
}
function banner(text, kind, iconName){
  const b = el("div", { class:"banner"+(kind?" "+kind:"") });
  const i = el("span"); i.innerHTML = icon(iconName||"info", 17);
  b.appendChild(i.firstChild);
  b.appendChild(el("span", { html:text }));
  return b;
}
function speakBtn(text, label){
  const b = btn(label||"", { cls:"btn sm ghost", icon:"volume", aria:"Vorlesen", onclick:()=>speech.say(text) });
  if(!speech.available()) b.style.display = "none";
  return b;
}
let sheetOpen = null;
function sheet(title, kids, opts){
  closeSheet();
  const panel = el("div", { class:"panel", tabindex:"-1" });
  const head = el("div", { class:"row" }, [ el("h2", { text:title }), el("div", { class:"spacer" }),
      btn("", { cls:"btn sm ghost", icon:"x", aria:"Schließen", onclick:closeSheet }) ]);
  panel.appendChild(head);
  (Array.isArray(kids)?kids:[kids]).forEach(k=>k&&panel.appendChild(k));
  const back = el("dialog", { class:"sheet", "aria-label":title, onclick:(e)=>{ if(e.target===back) closeSheet(); } }, [panel]);
  back.addEventListener("cancel", (e)=>{ if(e.target !== back) return; e.preventDefault(); closeSheet(); });
  document.body.appendChild(back);
  sheetOpen = back;
  document.querySelectorAll(".toast").forEach(toast);
  back.showModal();
  ((!(opts && opts.noFocus) && panel.querySelector("input,textarea")) || panel).focus();
  return back;
}
function closeSheet(){
  const d = sheetOpen;
  if(d){ sheetOpen = null; d.querySelectorAll(".toast").forEach(toast); d.close(); d.remove(); }
}
/* Meldung unten; ein offener Dialog verdeckt alles ausserhalb, deshalb gehoert sie dann hinein */
function toast(t){ (sheetOpen || document.body).appendChild(t); }

/* ---------- Akzent-Tastatur ---------- */
const ACCENTS = ["é","è","ê","ë","à","â","î","ï","ô","ö","û","ù","ü","ç","œ","«","»"];
function accentBar(input){
  const w = el("div", { class:"accents" });
  ACCENTS.forEach(ch=>{
    w.appendChild(el("button", { type:"button", text:ch, onmousedown:(e)=>e.preventDefault(), onclick:()=>{
      const s = input.selectionStart ?? input.value.length;
      const e2 = input.selectionEnd ?? s;
      input.value = input.value.slice(0,s) + ch + input.value.slice(e2);
      input.focus();
      input.selectionStart = input.selectionEnd = s + ch.length;
      input.dispatchEvent(new Event("input"));
    }}));
  });
  return w;
}

/* ---------- Frage darstellen ---------- */
function renderQ(text){
  const d = el("div", { class:"q" });
  const parts = String(text).split("___");
  parts.forEach((p,i)=>{
    d.appendChild(document.createTextNode(p));
    if(i < parts.length-1) d.appendChild(el("span", { class:"gap", html:"&nbsp;" }));
  });
  return d;
}

/* ---------- Übungsmotor ----------
   items: [{type:"choice"|"translate"|"self", q, options, a, hint, why, skill, srsId, speak, probe}]
          probe: neues Wort zum Kennenlernen – Raten ist erlaubt und zaehlt nicht
   opts:  {onDone(res), skill, wiederholen}
          wiederholen: Falsches kommt am Ende der Runde noch einmal (hoechstens zweimal);
          gewertet wird nur die erste Antwort
*/
function Runner(host, items, opts){
  opts = opts || {};
  items = items.slice();
  const gewertet = items.filter(x=>!x.probe).length;
  let i = 0, correct = 0, results = [];
  const prog = el("div", { class:"progressline" });
  const slot = el("div", { class:"stack" });
  const wrap = el("div", { class:"stack" }, [prog, slot]);
  host.innerHTML = ""; host.appendChild(wrap);

  function drawProg(){
    prog.innerHTML = "";
    items.forEach((_,k)=>{
      const cls = k<i ? (results[k] ? "done" : "wrong") : (k===i ? "now" : "");
      prog.appendChild(el("i", { class:cls }));
    });
  }
  function finish(){
    document.removeEventListener("keydown", tasten);
    const res = { correct, total: gewertet, pct: gewertet ? correct/gewertet : 0 };
    slot.innerHTML = "";
    const good = res.pct >= .8, ok = res.pct >= .6;
    slot.appendChild(card([
      mascot(good ? NC.anrede("Das saß, {name}! <strong>"+correct+" von "+gewertet+"</strong> auf Anhieb richtig. Ich bin stolz auf dich.")
             : ok ? NC.anrede("Solide, {name}: <strong>"+correct+" von "+gewertet+"</strong> auf Anhieb. Die wackeligen hole ich dir bald wieder.")
             : NC.anrede("<strong>"+correct+" von "+gewertet+"</strong> auf Anhieb – kein Problem, {name}. Die schweren lege ich dir bald noch einmal vor, dann sitzen sie."),
             good ? "party" : (ok ? "happy" : "calm"), 58),
      el("div", { class:"row", style:"margin-top:14px" }, [
        btn("Fertig", { cls:"btn primary", onclick:()=>opts.onDone && opts.onDone(res) })
      ])
    ]));
  }
  function next(){ i++; if(i >= items.length) finish(); else step(); }
  /* Am Computer: 1–4 oder A–D waehlt eine Antwort aus */
  function tasten(e){
    if(!wrap.isConnected){ document.removeEventListener("keydown", tasten); return; }
    if(e.metaKey || e.ctrlKey || e.altKey || sheetOpen || /^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName)) return;
    const k = "1234".indexOf(e.key) >= 0 ? Number(e.key) - 1 : "abcd".indexOf(e.key.toLowerCase());
    const b = e.key.length === 1 && k >= 0 ? slot.querySelectorAll(".opt")[k] : null;
    if(b && !b.disabled){ e.preventDefault(); b.click(); }
  }
  document.addEventListener("keydown", tasten);

  function step(){
    drawProg();
    const it = items[i];
    slot.innerHTML = "";
    const box = card([], "fade");
    slot.appendChild(box);

    if(it.pre) box.appendChild(it.pre());
    if(it.lead || it.versuch) box.appendChild(el("p", { class:"small muted", text:(it.versuch ? "Noch einmal" : "") + (it.versuch && it.lead ? " · " : "") + (it.lead || "") }));
    box.appendChild(renderQ(it.q));

    const after = el("div", { class:"stack", style:"margin-top:14px" });
    box.appendChild(after);

    let answered = false;
    function judge(userText, forcedVerdict, chosenNode, nodes){
      if(answered) return; answered = true;
      const r = forcedVerdict ? { verdict:forcedVerdict, best:(it.a&&it.a[0])||"", note:"" }
                              : check(userText, it.a, { strict: S.settings.strictAccents });
      const good = r.verdict === "ok";
      const part = NC.verdictPartial(r.verdict);
      /* andere richtige Uebersetzung als das Wort, um das es geht */
      const anderes = good && it.srsId && it.a.length > 1 && NC.stripPunct(r.best) !== NC.stripPunct(it.a[0]);
      results[i] = good || !!it.probe;
      if(it.versuch){
        if(good && it.srsId) NC.srs.grade(it.srsId, 4);   /* jetzt gewusst: morgen wieder statt heute */
      }else if(!it.probe){
        if(good) correct++;
        if(it.skill || opts.skill) NC.logAnswer(it.skill || opts.skill, good);
        if(it.srsId) NC.srs.grade(it.srsId, good && !anderes ? 4 : (good || part ? 3 : 0));
        if(it.onAnswer) it.onAnswer(good, r, userText);
      }
      if(opts.wiederholen && !good && !it.probe && (it.versuch || 0) < 2) items.push(Object.assign({}, it, { versuch:(it.versuch || 0) + 1 }));

      if(nodes){
        nodes.forEach(n=>{ n.disabled = true;
          const v = n.dataset.val;
          if(NC.stripPunct(v).toLowerCase() === NC.stripPunct((it.a&&it.a[0])||"").toLowerCase()) n.classList.add("ok");
          else if(n===chosenNode) n.classList.add("no");
        });
      }
      after.innerHTML = "";
      const vcls = good ? "ok" : (part || it.probe || r.verdict === "article" ? "near" : "no");
      const title = good ? NC.pick(["Richtig", "Richtig, "+NC.vorname()+"!", "Genau so.", "Super, "+NC.vorname()+"!", "Bravo !", "Sitzt."])
                 : it.probe ? "Neu für dich – das bedeutet es"
                 : (r.verdict==="article" ? "Das Wort stimmt, der Artikel noch nicht"
                 : r.verdict==="accent" ? "Fast, "+NC.vorname()+" – nur die Akzente"
                 : r.verdict==="case" ? "Fast – Groß- und Kleinschreibung"
                 : r.verdict==="near" ? "Knapp daneben" : "Noch nicht – schau mal");
      const v = el("div", { class:"verdict "+vcls, role:"status" });
      const vh = el("div", { class:"vh" }); vh.innerHTML = icon(good ? "check" : it.probe ? "bulb" : "x",17) + "<span>"+esc(title)+"</span>";
      v.appendChild(vh);
      if(!good){
        if(userText && r.best && NC.stripPunct(userText) !== NC.stripPunct(r.best)){
          const dd = el("div", { class:"small" });
          dd.innerHTML = "Deine Eingabe: <span class=\"fr\">"+esc(userText)+"</span><br>Richtig: <span class=\"fr sol\">"+charDiff(NC.unify(userText), NC.unify(r.best))+"</span>";
          v.appendChild(dd);
        }else{
          v.appendChild(el("div", { class:"sol fr", text:r.best }));
        }
        if(it.a && it.a.length>1) v.appendChild(el("div", { class:"tiny muted", text:"Auch richtig: "+it.a.slice(1).join(" · ") }));
      }
      if(anderes) v.appendChild(el("div", { class:"small", text:"Geht auch. Hier übst du: "+it.a[0] }));
      if(r.note && !good) v.appendChild(el("div", { class:"tiny", text:r.note }));
      if(it.why) v.appendChild(el("div", { class:"small", text:it.why }));
      after.appendChild(v);
      const row = el("div", { class:"row" });
      const sol = (it.speak || r.best || "");
      if(sol && speech.available()) row.appendChild(speakBtn(sol, "Anhören"));
      if(sol && it.srsId && S.settings.autoSpeak !== false && speech.frenchVoiceReady()) speech.say(sol);
      row.appendChild(el("div", { class:"spacer" }));
      const nb = btn(i === items.length-1 ? "Auswerten" : "Weiter", { cls:"btn primary", icon:"arrow", onclick:next });
      row.appendChild(nb);
      after.appendChild(row);
      setTimeout(()=>nb.focus(), 30);
    }

    if(it.type === "self"){
      const ta = el("textarea", { placeholder: it.placeholder || "Deine Antwort auf Französisch", "aria-label":"Antwort" });
      after.appendChild(ta);
      after.appendChild(accentBar(ta));
      const row = el("div", { class:"row" });
      row.appendChild(el("div", { class:"spacer" }));
      row.appendChild(btn("Mit der Musterantwort vergleichen", { cls:"btn primary", icon:"check", onclick:()=>{
        if(answered) return;
        after.innerHTML = "";
        const model = el("div", { class:"verdict near" });
        const mh = el("div", { class:"vh" }); mh.innerHTML = icon("bulb",17)+"<span>So könnte es aussehen</span>";
        model.appendChild(mh);
        (it.a||[]).forEach(a2 => model.appendChild(el("div", { class:"sol fr", text:a2 })));
        if(it.why) model.appendChild(el("div", { class:"small", text:it.why }));
        after.appendChild(model);
        if(ta.value.trim()) after.appendChild(el("div", { class:"card flat" }, [
          el("p", { class:"tiny muted", text:"Deine Antwort" }), el("p", { class:"fr", text:ta.value.trim() }) ]));
        after.appendChild(el("p", { class:"small muted", text:"Wie nah war deine Antwort dran? Sei ehrlich, davon hängt ab, was ich dir wieder vorlege." }));
        const g = el("div", { class:"row" });
        [["Getroffen", 5],["Teilweise", 3],["Daneben", 0]].forEach(([lab, grade])=>{
          g.appendChild(btn(lab, { cls:"btn"+(grade===5?" primary":""), onclick:()=>{
            answered = true;
            results[i] = grade >= 4;
            if(grade >= 4) correct++;
            if(it.skill || opts.skill) NC.logAnswer(it.skill || opts.skill, grade >= 4);
            if(it.srsId) NC.srs.grade(it.srsId, grade);
            if(it.onAnswer) it.onAnswer(grade >= 4, { verdict: grade>=4?"ok":"no" }, ta.value);
            next();
          }}));
        });
        after.appendChild(g);
        if(it.speak && speech.available()) after.appendChild(el("div", { class:"row" }, [ speakBtn(it.speak, "Musterantwort anhören") ]));
      }}));
      after.appendChild(row);
    }else if(it.type === "choice"){
      const opts2 = el("div", { class:"opts" });
      const nodes = [];
      NC.shuffle(it.options).forEach((o, k)=>{
        const b = el("button", { class:"opt", type:"button", dataset:{ val:o } });
        b.innerHTML = '<span class="idx">'+String.fromCharCode(65+k)+'</span><span>'+esc(o)+'</span>';
        b.addEventListener("click", ()=>{
          const good = NC.stripPunct(o).toLowerCase() === NC.stripPunct(it.a[0]).toLowerCase()
                     || it.a.some(x=>NC.stripPunct(x).toLowerCase()===NC.stripPunct(o).toLowerCase());
          judge(o, good ? "ok" : "no", b, nodes);
        });
        nodes.push(b); opts2.appendChild(b);
      });
      after.appendChild(opts2);
      /* Ehrlich "weiß nicht" sagen duerfen, statt raten zu muessen */
      after.appendChild(el("div", { class:"row" }, [
        btn("Weiß ich nicht", { cls:"btn sm ghost", icon:"bulb", onclick:()=>judge("", "no", null, nodes) })
      ]));
    }else{
      const inp = el("input", { type:"text", autocomplete:"off", autocapitalize:"off", spellcheck:"false",
                                placeholder: it.placeholder || "Deine Antwort auf Französisch", "aria-label":"Antwort" });
      after.appendChild(inp);
      after.appendChild(accentBar(inp));
      const row = el("div", { class:"row" });
      if(it.hint){
        row.appendChild(btn("Tipp", { cls:"btn sm ghost", icon:"bulb", onclick:(e)=>{
          e.currentTarget.replaceWith(el("span", { class:"chip s", text:it.hint }));
        }}));
      }
      if(it.a && it.a.length){
        row.appendChild(btn("Weiß ich nicht", { cls:"btn sm ghost", onclick:()=>judge(inp.value, "no") }));
      }
      row.appendChild(el("div", { class:"spacer" }));
      row.appendChild(btn("Prüfen", { cls:"btn primary", icon:"check", onclick:()=>judge(inp.value) }));
      after.appendChild(row);
      inp.addEventListener("keydown", e=>{ if(e.key==="Enter"){ e.preventDefault(); judge(inp.value); } });
      setTimeout(()=>inp.focus(), 40);
    }
  }
  if(!items.length){ slot.appendChild(card([ el("p",{text:"Hier ist gerade nichts zu tun."}) ])); }
  else step();
}

/* ---------- Hoeren: normal und langsam ---------- */
function hearRow(text, label){
  if(!speech.available()) return null;
  const row = el("div", { class:"row tight" });
  row.appendChild(btn(label || "Anhören", { cls:"btn sm ghost", icon:"volume", onclick:()=>speech.say(text) }));
  row.appendChild(btn("Langsam", { cls:"btn sm ghost", icon:"volume", aria:"Langsam anhören",
                                   onclick:()=>speech.say(text, { rate:0.62 }) }));
  return row;
}

/* ---------- Aussprache ueben ----------
   Kostenlos: die Spracherkennung des Browsers hoert zu und wir vergleichen,
   was sie verstanden hat, mit dem Zielsatz. Das misst Verstaendlichkeit. */
function pronounceSheet(ziel, opts){
  opts = opts || {};
  const satz = String(ziel || "").trim();
  const norm = (s)=>NC.deacc(s).toLowerCase().replace(/[^a-zäöüß ]/g, " ").replace(/\s+/g, " ").trim();
  const status = el("p", { class:"small muted", text:"Erst anhören, dann selbst sprechen." });
  const gehoert = el("p", { class:"fr", style:"min-height:26px;opacity:.85" });
  const ergebnis = el("div", { class:"stack", style:"gap:8px" });

  let laeuft = false;
  const mic = btn("Jetzt sprechen", { cls:"btn primary block", icon:"mic", onclick:async ()=>{
    if(laeuft){ await NC.dict.stop(); return; }
    ergebnis.innerHTML = "";
    gehoert.textContent = "";
    speech.stop();
    status.textContent = "Mikrofon wird geöffnet…";
    let letzter = "";
    const ok = await NC.dict.start(
      (t)=>{ gehoert.textContent = t; },
      (t)=>{ letzter = t; gehoert.textContent = t; bewerten(t); NC.dict.stop(); },
      (an)=>{
        laeuft = an;
        mic.lastChild.textContent = an ? "Fertig" : "Jetzt sprechen";
        if(an) status.textContent = "Ich höre zu – sprich den Satz.";
        else if(!letzter && !gehoert.textContent) status.textContent = NC.dict.lastError || "Ich habe nichts gehört.";
      });
    if(!ok && !gehoert.textContent){
      status.textContent = NC.dict.lastError || "Das Mikrofon ist hier nicht verfügbar.";
    }
  }});

  function bewerten(gesagt){
    const a = norm(satz), b = norm(gesagt);
    if(!a){ return; }
    const d = NC.lev(a, b);
    const p = Math.max(0, Math.min(100, Math.round((1 - d / Math.max(a.length, 1)) * 100)));
    const stufe = p >= 85 ? "ok" : (p >= 62 ? "near" : "no");
    const titel = p >= 85 ? "Sehr gut verständlich"
                : (p >= 62 ? "Verständlich, ein paar Wörter gingen unter" : "Nochmal – das kam nicht an");
    const v = el("div", { class:"verdict " + stufe });
    const vh = el("div", { class:"vh" });
    vh.innerHTML = icon(p >= 85 ? "check" : "bulb", 17) + "<span>" + esc(titel) + "</span>";
    v.appendChild(vh);
    v.appendChild(el("p", { class:"small", text:"Verständlichkeit: " + p + " %" }));
    /* Welche Woerter des Zielsatzes kamen nicht an? */
    const gehoertW = b.split(" ");
    const zielW = satz.replace(/[’]/g,"'").split(/\s+/).filter(Boolean);
    const fehlt = zielW.filter(w=>{
      const n = norm(w);
      if(!n) return false;
      return !n.split(" ").every(t=>gehoertW.some(g=>g === t || (t.length >= 6 && NC.lev(g, t) <= 1)));
    });
    if(p < 85){
      v.appendChild(el("p", { class:"tiny muted", style:"margin-top:5px", text:"Verstanden wurde:" }));
      v.appendChild(el("p", { class:"fr", text: gesagt || "—" }));
      if(fehlt.length && fehlt.length < zielW.length){
        const f = el("p", { class:"small", style:"margin-top:5px" });
        f.innerHTML = "Nicht angekommen: " + fehlt.map(w=>'<mark class="d">'+esc(w.replace(/[.,!?;:]+$/,""))+"</mark>").join(" ");
        v.appendChild(f);
      }
      v.appendChild(el("p", { class:"small", style:"margin-top:5px",
        text: fehlt.length && fehlt.length < zielW.length
          ? "Hör dir genau diese Wörter langsam an und sprich den ganzen Satz noch einmal."
          : "Hör den Satz noch einmal langsam an und sprich ihn gleich danach nach. Sprich lauter als du denkst." }));
    }
    ergebnis.appendChild(v);
    const r = hearRow(satz, "Nochmal anhören");
    if(r) ergebnis.appendChild(r);
    status.textContent = "";
    NC.logAnswer("Sprechen", p >= 70);
    if(opts.onScore) opts.onScore(p);
  }

  const kinder = [
    el("p", { class:"fr", style:"font-size:1.15rem", text:satz }),
    hearRow(satz, "Vorsprechen lassen"),
    NC.dict.available() ? mic : banner("Zum Nachsprechen braucht es ein Mikrofon. In Chrome oder Safari klappt das; dort fragt der Browser einmal nach Erlaubnis.", "warn", "mic"),
    status, gehoert, ergebnis,
    el("p", { class:"tiny muted", text:"Geprüft wird, ob eine französische Spracherkennung dich versteht. Das ist kein Akzent-Urteil, aber genau das, worauf es im Gespräch ankommt." })
  ].filter(Boolean);
  return sheet("Aussprache üben", kinder);
}

function pronounceBtn(text, label){
  if(!NC.dict.available()) return null;
  return btn(label || "Aussprache üben", { cls:"btn sm ghost", icon:"mic", onclick:()=>pronounceSheet(text) });
}

window.UI = { icon, iconEl, mascot, mascotSVG, SACHE_SVG, card, h, btn, chip, lvlChip, bar, ring, banner,
              speakBtn, hearRow, pronounceSheet, pronounceBtn,
              sheet, closeSheet, toast, accentBar, renderQ, Runner, ACCENTS };
})();
