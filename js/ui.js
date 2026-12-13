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

/* ---------- Maskottchen: Zsuzsi, Cavalier King Charles Spaniel ---------- */
const FUR="#c97b45", FUR_D="#ad6531", WHITE="#fbf7f2", WHITE_S="#e9dfd3", DARK="#43302a", TONGUE="#df8b8b";
/* Zsuzsis Sachen (mit Leckerli freigeschaltet) */
const SACHE_SVG = {
  schleife: '<g><path d="M44.5 15.5l-6.2-4.6v9.2zM44.5 15.5l6.2-4.6v9.2z" fill="#d64545" stroke="#a83232" stroke-width=".8" stroke-linejoin="round"/><circle cx="44.5" cy="15.5" r="2.2" fill="#b83a3a"/></g>',
  beret: '<g><rect x="29.4" y="6.6" width="2.4" height="3.6" rx="1" fill="#232c45"/><ellipse cx="30.5" cy="14.2" rx="15.2" ry="5.6" transform="rotate(-9 30.5 14.2)" fill="#2b3550"/><path d="M17 16.8q13.6 3.4 27.6-1.6" stroke="#1c2338" stroke-width="1.4" fill="none" stroke-linecap="round"/></g>',
  tuch: '<g><path d="M19.5 46.2h25L32 58.6z" fill="url(#zsTri)" stroke="#d7d0c6" stroke-width=".6" stroke-linejoin="round"/></g>',
  brille: '<g><rect x="17.2" y="27.6" width="13.4" height="8.6" rx="3.6" fill="#1d1d24"/><rect x="33.4" y="27.6" width="13.4" height="8.6" rx="3.6" fill="#1d1d24"/><path d="M30.6 30.6q1.4-1 2.8 0" stroke="#1d1d24" stroke-width="1.5" fill="none"/><path d="M19.6 29.6l3.2 0M35.8 29.6l3.2 0" stroke="#fff" stroke-width="1" opacity=".55" stroke-linecap="round"/></g>',
  kranz: '<g><path d="M18 21q14-10 28 0" stroke="#5f9b5a" stroke-width="1.6" fill="none"/>'
    + [[19,20.4,"#f29bb8"],[24.2,16.6,"#f6d365"],[32,15,"#f29bb8"],[39.8,16.6,"#f6d365"],[45,20.4,"#f29bb8"]]
      .map(c=>'<circle cx="'+c[0]+'" cy="'+c[1]+'" r="2.7" fill="'+c[2]+'"/><circle cx="'+c[0]+'" cy="'+c[1]+'" r=".9" fill="#fff" opacity=".8"/>').join("") + '</g>',
  krone: '<g><path d="M23.4 16.4L25 7l4.6 5.2L32 4.8l2.4 7.4L39 7l1.6 9.4z" fill="#e8b931" stroke="#b8860b" stroke-width=".9" stroke-linejoin="round"/><circle cx="32" cy="12.8" r="1.4" fill="#d64545"/><circle cx="27" cy="13.8" r="1" fill="#3f7fd6"/><circle cx="37" cy="13.8" r="1" fill="#3f7fd6"/></g>',
  halsband: '<g><path d="M19.2 45.2q12.8 6.2 25.6 0" stroke="#3f6fc4" stroke-width="3" fill="none" stroke-linecap="round"/><path d="M19.2 45.2q12.8 6.2 25.6 0" stroke="#fff" stroke-width=".7" stroke-dasharray="1.4 2.6" fill="none" opacity=".7"/><circle cx="32" cy="51.4" r="2.8" fill="#e8b931" stroke="#b8860b" stroke-width=".8"/><path d="M30.4 51.8h3.2" stroke="#8a6a14" stroke-width=".8" stroke-linecap="round"/><circle cx="31.1" cy="50.4" r=".6" fill="#fff" opacity=".7"/></g>',
  bluemchen: '<g>' + [0,60,120,180,240,300].map(a=>'<ellipse cx="19.4" cy="15.2" rx="1.5" ry="3" fill="#fff" stroke="#e4ddd2" stroke-width=".4" transform="rotate('+a+' 19.4 18.2)"/>').join("") + '<circle cx="19.4" cy="18.2" r="1.9" fill="#f2c230"/></g>',
  echarpe: '<g><path d="M18 44.4q14 7.4 28 0" stroke="#c8423f" stroke-width="5" fill="none" stroke-linecap="round"/><path d="M18 44.4q14 7.4 28 0" stroke="#fbf7f2" stroke-width="5" stroke-dasharray="1.8 3" fill="none"/><path d="M38.4 47.6l5.4-.8 1.6 11.4-5.4.8z" fill="#c8423f"/><path d="M39 51.4l5.4-.8M39.6 55.4l5.4-.8" stroke="#fbf7f2" stroke-width="1.6"/><path d="M40.6 59.2l.5 2M42.4 59l.5 2M44.2 58.7l.5 2" stroke="#c8423f" stroke-width=".9" stroke-linecap="round"/></g>',
  lesebrille: '<g fill="#fff" fill-opacity=".14" stroke="#7a4f2a" stroke-width="1.5"><circle cx="24" cy="31.8" r="5.7"/><circle cx="40" cy="31.8" r="5.7"/></g><path d="M29.7 31.2q2.3-1.8 4.6 0M18.3 31l-2.4-1.2M45.7 31l2.4-1.2" stroke="#7a4f2a" stroke-width="1.4" fill="none" stroke-linecap="round"/>',
  marin: '<g><path d="M21 13.6h22v3.8q-11 2.6-22 0z" fill="#22305a"/><ellipse cx="32" cy="12.6" rx="14.4" ry="4.2" fill="#fbfbfb" stroke="#d6d2cc" stroke-width=".7"/><path d="M21.4 16.4q10.6 2.2 21.2 0" stroke="#e8b931" stroke-width=".6" fill="none"/><circle cx="32" cy="8.8" r="2.8" fill="#d64545"/><circle cx="31.1" cy="8" r=".8" fill="#fff" opacity=".45"/></g>',
  toque: '<g fill="#fdfdfd" stroke="#d9d5cf" stroke-width=".8"><circle cx="24.6" cy="9.4" r="5"/><circle cx="39.4" cy="9.4" r="5"/><circle cx="32" cy="6.6" r="6"/><path d="M22.4 10.4h19.2v6.4q-9.6 2-19.2 0z" stroke="none"/><path d="M22.2 12.6h19.6v4.6q-9.8 2-19.6 0z"/></g>',
  diplom: '<g><path d="M23 12.6v3.6q9 3.4 18 0v-3.6z" fill="#1f1f27"/><path d="M32 5l16.4 5.4L32 15.8 15.6 10.4z" fill="#2a2a33" stroke="#15151b" stroke-width=".6" stroke-linejoin="round"/><circle cx="32" cy="10.4" r=".9" fill="#e8b931"/><path d="M32 10.4l12.2 2.4v6.6" stroke="#e8b931" stroke-width="1" fill="none" stroke-linecap="round"/><path d="M43.2 19l1-0.2 1 0.2.4 3.4h-2.8z" fill="#e8b931"/></g>'
};
const SACHE_DEFS = '<defs><linearGradient id="zsTri" x1="0" x2="1" y1="0" y2="0"><stop offset=".33" stop-color="#2b4c9b"/><stop offset=".33" stop-color="#fbf7f2"/><stop offset=".67" stop-color="#fbf7f2"/><stop offset=".67" stop-color="#d64545"/></linearGradient></defs>';
function mascotSVG(mood, size, sache){
  const s = size || 56;
  const m = mood || "calm";
  /* sache: eine Sache, mehrere ("beret+brille"), "ohne" oder nicht angegeben (= was sie gerade traegt) */
  let liste;
  if(sache === undefined){ try{ liste = NC.futter.outfit(); }catch(e){ liste = []; } }
  else liste = Array.isArray(sache) ? sache : String(sache || "").split("+");
  const reihe = ["hals","augen","kopf","ohr"];
  const extra = liste.filter(id=>SACHE_SVG[id])
    .sort((a, b)=>{ const p = id=>{ const x = NC.sacheById && NC.sacheById(id); return x ? reihe.indexOf(x.platz) : 9; }; return p(a) - p(b); })
    .map(id=>SACHE_SVG[id]).join("");
  const eyes = (m === "happy" || m === "party")
    ? '<path d="M20.4 31.6q3.6-4.2 7.2 0" stroke="'+DARK+'" stroke-width="2.5" fill="none" stroke-linecap="round"/>'
      + '<path d="M36.4 31.6q3.6-4.2 7.2 0" stroke="'+DARK+'" stroke-width="2.5" fill="none" stroke-linecap="round"/>'
    : (m === "sad")
    ? '<circle cx="24" cy="32.6" r="3.5" fill="'+DARK+'"/><circle cx="40" cy="32.6" r="3.5" fill="'+DARK+'"/>'
      + '<circle cx="25.2" cy="31.4" r="1.15" fill="#fff"/><circle cx="41.2" cy="31.4" r="1.15" fill="#fff"/>'
      + '<path d="M19.6 26.6q3.2-2.4 6 -.4M44.4 26.6q-3.2-2.4-6-.4" stroke="'+DARK+'" stroke-width="1.5" fill="none" stroke-linecap="round" opacity=".75"/>'
    : '<circle cx="24" cy="31.8" r="3.7" fill="'+DARK+'"/><circle cx="40" cy="31.8" r="3.7" fill="'+DARK+'"/>'
      + '<circle cx="25.3" cy="30.5" r="1.25" fill="#fff"/><circle cx="41.3" cy="30.5" r="1.25" fill="#fff"/>'
      + (m === "think" ? '<path d="M19.4 25.4q3.4-2.6 6.2-.6" stroke="'+DARK+'" stroke-width="1.5" fill="none" stroke-linecap="round" opacity=".8"/>' : "");
  const mouth = (m === "sad")
    ? '<path d="M32 40.8v2M27.4 44.4q4.6-2.8 9.2 0" stroke="'+DARK+'" stroke-width="1.35" fill="none" stroke-linecap="round"/>'
    : '<path d="M32 40.6v2.1" stroke="'+DARK+'" stroke-width="1.35" stroke-linecap="round"/>'
      + '<path d="M32 42.7q-2.6 2.2-5.2.2M32 42.7q2.6 2.2 5.2.2" stroke="'+DARK+'" stroke-width="1.35" fill="none" stroke-linecap="round"/>';
  const tongue = (m === "happy" || m === "party")
    ? '<path d="M30.2 44.4h3.6q0 2.6-1.8 2.6t-1.8-2.6z" fill="'+TONGUE+'"/>' : "";
  const sparks = (m === "party")
    ? '<g stroke="#b5801f" stroke-width="2" stroke-linecap="round" opacity=".9">'
      + '<path d="M7 13l2.6 3.4M57 13l-2.6 3.4M5 26h3.4M55.6 26H59"/></g>' : "";
  return '<svg viewBox="0 0 64 64" width="'+s+'" height="'+s+'" role="img" aria-label="Zsuzsi">'
    + sparks
    /* Ohren hinter dem Kopf */
    + '<path d="M21 19c-10 2-16 13-13 24 2 8 10 11 14 5 3-5-2-9-3-15-1-6 2-11 2-14z" fill="'+FUR+'"/>'
    + '<path d="M43 19c10 2 16 13 13 24-2 8-10 11-14 5-3-5 2-9 3-15 1-6-2-11-2-14z" fill="'+FUR+'"/>'
    + '<path d="M13.6 31c-1.6 5-1.4 10 .4 14M50.4 31c1.6 5 1.4 10-.4 14" stroke="'+FUR_D+'" stroke-width="1.4" fill="none" stroke-linecap="round" opacity=".55"/>'
    /* Kopf */
    + '<ellipse cx="32" cy="31.4" rx="17.4" ry="16.2" fill="'+FUR+'"/>'
    /* Blesse */
    + '<path d="M32 13.6c-2.7 0-4.1 2.3-4.5 5.5-.5 3.9-1.1 6.8-1.1 9 0 3.5 2.5 6.2 5.6 6.2s5.6-2.7 5.6-6.2c0-2.2-.6-5.1-1.1-9-.4-3.2-1.8-5.5-4.5-5.5z" fill="'+WHITE+'"/>'
    /* Blenheim-Fleck */
    + '<ellipse cx="32" cy="14.2" rx="3.4" ry="2.4" fill="'+FUR_D+'"/>'
    /* Schnauze */
    + '<ellipse cx="32" cy="39.4" rx="11.6" ry="8.4" fill="'+WHITE+'"/>'
    + '<path d="M22.4 43.6q9.6 5.4 19.2 0" stroke="'+WHITE_S+'" stroke-width="1.2" fill="none" opacity=".8"/>'
    + eyes
    /* Nase */
    + '<path d="M32 34.4c-1.7 0-3 1.2-3 2.5 0 1.7 2 3 3 3.8 1-.8 3-2.1 3-3.8 0-1.3-1.3-2.5-3-2.5z" fill="'+DARK+'"/>'
    + '<ellipse cx="30.8" cy="36.2" rx="0.7" ry="0.5" fill="#fff" opacity=".45"/>'
    + mouth + tongue
    /* Wangen */
    + '<circle cx="20.6" cy="38.6" r="2.9" fill="#e59b8e" opacity=".42"/>'
    + '<circle cx="43.4" cy="38.6" r="2.9" fill="#e59b8e" opacity=".42"/>'
    + (extra ? SACHE_DEFS + extra : "")
    + '</svg>';
}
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
  opts = opts || {};
  const panel = el("div", { class:"panel" });
  const head = el("div", { class:"row" }, [ el("h2", { text:title }), el("div", { class:"spacer" }),
      btn("", { cls:"btn sm ghost", icon:"x", aria:"Schließen", onclick:closeSheet }) ]);
  panel.appendChild(head);
  (Array.isArray(kids)?kids:[kids]).forEach(k=>k&&panel.appendChild(k));
  const back = el("div", { class:"sheet", onclick:(e)=>{ if(e.target===back) closeSheet(); } }, [panel]);
  document.body.appendChild(back);
  sheetOpen = back;
  const esckey = (e)=>{ if(e.key==="Escape") closeSheet(); };
  back._esc = esckey; document.addEventListener("keydown", esckey);
  const f = panel.querySelector("input,textarea,button");
  if(f && !opts.noFocus) setTimeout(()=>f.focus(), 40);
  return back;
}
function closeSheet(){
  if(sheetOpen){ document.removeEventListener("keydown", sheetOpen._esc); sheetOpen.remove(); sheetOpen = null; }
}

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
   items: [{type:"choice"|"fill"|"translate"|"transform"|"info", q, options, a, hint, why, skill, srsId, speak}]
   opts:  {title, onDone(res), skill, autoNext}
*/
function Runner(host, items, opts){
  opts = opts || {};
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
    const res = { correct, total: items.length, pct: items.length ? correct/items.length : 0 };
    slot.innerHTML = "";
    const good = res.pct >= .8, ok = res.pct >= .6;
    slot.appendChild(card([
      mascot(good ? NC.anrede("Das saß, {name}! <strong>"+correct+" von "+items.length+"</strong> richtig. Ich bin stolz auf dich.")
             : ok ? NC.anrede("Solide, {name}: <strong>"+correct+" von "+items.length+"</strong>. Die wackeligen hole ich dir bald wieder.")
             : NC.anrede("<strong>"+correct+" von "+items.length+"</strong> – kein Problem, {name}. Die schweren lege ich dir bald noch einmal vor, dann sitzen sie."),
             good ? "party" : (ok ? "happy" : "calm"), 58),
      el("div", { class:"row", style:"margin-top:14px" }, [
        btn("Fertig", { cls:"btn primary", onclick:()=>opts.onDone && opts.onDone(res) })
      ])
    ]));
    if(opts.onDoneAuto) opts.onDoneAuto(res);
  }
  function next(){ i++; if(i >= items.length) finish(); else step(); }

  function step(){
    drawProg();
    const it = items[i];
    slot.innerHTML = "";
    const box = card([], "fade");
    slot.appendChild(box);

    if(it.pre) box.appendChild(it.pre());
    if(it.lead) box.appendChild(el("p", { class:"small muted", text:it.lead }));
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
      results[i] = good;
      if(good) correct++;
      if(it.skill || opts.skill) NC.logAnswer(it.skill || opts.skill, good);
      if(it.srsId) NC.srs.grade(it.srsId, good ? (it.easy?5:4) : (part ? 3 : 0));
      if(it.onAnswer) it.onAnswer(good, r, userText);

      if(nodes){
        nodes.forEach(n=>{ n.disabled = true;
          const v = n.dataset.val;
          if(NC.stripPunct(v).toLowerCase() === NC.stripPunct((it.a&&it.a[0])||"").toLowerCase()) n.classList.add("ok");
          else if(n===chosenNode) n.classList.add("no");
        });
      }
      after.innerHTML = "";
      const vcls = good ? "ok" : (part ? "near" : "no");
      const title = good ? NC.pick(["Richtig", "Richtig, "+NC.vorname()+"!", "Genau so.", "Super, "+NC.vorname()+"!", "Bravo !", "Sitzt."])
                 : (r.verdict==="accent" ? "Fast, "+NC.vorname()+" – nur die Akzente"
                 : r.verdict==="case" ? "Fast – Groß- und Kleinschreibung"
                 : r.verdict==="near" ? "Knapp daneben" : "Noch nicht – schau mal");
      const v = el("div", { class:"verdict "+vcls });
      const vh = el("div", { class:"vh" }); vh.innerHTML = icon(good?"check":"x",17) + "<span>"+esc(title)+"</span>";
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
      if(r.note && !good) v.appendChild(el("div", { class:"tiny", text:r.note }));
      if(it.why) v.appendChild(el("div", { class:"small", text:it.why }));
      after.appendChild(v);
      const row = el("div", { class:"row" });
      const sol = (it.speak || r.best || "");
      if(sol && speech.available()) row.appendChild(speakBtn(sol, "Anhören"));
      row.appendChild(el("div", { class:"spacer" }));
      const nb = btn(i === items.length-1 ? "Auswerten" : "Weiter", { cls:"btn primary", icon:"arrow", onclick:next });
      row.appendChild(nb);
      after.appendChild(row);
      setTimeout(()=>nb.focus(), 30);
      if(opts.onEach) opts.onEach(good, it);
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
  return { get index(){ return i; } };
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
              sheet, closeSheet, accentBar, renderQ, Runner, ACCENTS };
})();
