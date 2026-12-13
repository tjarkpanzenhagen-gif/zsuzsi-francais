/* Zsuzsi – Zeichnungen: Kopf und ganze Figur, Fellfarben, Frisuren, Strähnchen,
   Sachen zum Anziehen, Begleiter und Orte. Alles reines SVG mit festen Farben,
   damit es auch als Foto (PNG) gespeichert werden kann. */
(function(){
"use strict";

let uidZ = 0;
const uid = (p)=>"zs" + (p || "") + (++uidZ);
const spiegel = (svg)=>'<g transform="matrix(-1 0 0 1 64 0)">' + svg + '</g>';
const DARK = "#43302a", TONGUE = "#df8b8b";

/* ---------- Fellfarben (die vier Farben der Cavalier King Charles Spaniel) ---------- */
const FELL = {
  /* Blenheim wie die echte Zsuzsi: dunkles Kastanienrot, noch dunklere Ohren, schmale Blesse,
     Sommersprossen auf der Schnauze, weisse Brust, weisse Pfoten und weisser Puschel am Schwanz */
  blenheim:  { fur:"#a4542b", furD:"#7a3617", ohr:"#8c4220", blaze:"#fbf7f2", fleck:null, muzzle:"#fbf7f2", muzzleS:"#e9dfd3", chest:"#fbf7f2", chestS:"#e6dbcd", legs:"#fbf7f2", brows:null, dunkel:false, sprossen:"#9c5a3a", tip:"#fbf7f2" },
  ruby:      { tip:null, sprossen:null, fur:"#b4562a", furD:"#8a3d1f", blaze:null, fleck:null, muzzle:"#bd6739", muzzleS:"#9f4d27", chest:"#b25a31", chestS:"#9a4a25", legs:"#a8502b", brows:null, dunkel:false },
  tricolore: { tip:"#fbf7f2", sprossen:"#3a302d", fur:"#2e2725", furD:"#191413", blaze:"#fbf7f2", fleck:null, muzzle:"#fbf7f2", muzzleS:"#e9dfd3", chest:"#fbf7f2", chestS:"#e9dfd3", legs:"#fbf7f2", brows:"#c8803f", dunkel:true },
  noirfeu:   { tip:null, sprossen:null, fur:"#2e2725", furD:"#191413", blaze:null, fleck:null, muzzle:"#c8803f", muzzleS:"#a9672f", chest:"#c8803f", chestS:"#a9672f", legs:"#c8803f", brows:"#c8803f", dunkel:true }
};
/* Strähnchen: Farbe der Ohrspitzen (und von Irokese/Dutt/Pompons) */
const FARBE = { rosa:"#f29bb8", blau:"#6fa8e8", lila:"#b49be0", gold:"#e8b931", regenbogen:"url(#zsRegenbogen)", mint:"#7fd1b3" };
const REGENBOGEN_DEF = '<linearGradient id="zsRegenbogen" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="#e45a5a"/><stop offset=".25" stop-color="#f2b53b"/><stop offset=".5" stop-color="#7cc66a"/><stop offset=".75" stop-color="#5a9ae0"/><stop offset="1" stop-color="#a274d6"/></linearGradient>';

/* ---------- Frisuren: Ohren (linke Seite, wird gespiegelt) und Haarschmuck oben ---------- */
function c(cx, cy, r, fill, extra){ return '<circle cx="'+cx+'" cy="'+cy+'" r="'+r+'" fill="'+fill+'"'+(extra||"")+'/>'; }
const OHR = {
  natur: {
    form: '<path d="M21 19c-10 2-16 13-13 24 2 8 10 11 14 5 3-5-2-9-3-15-1-6 2-11 2-14z"/>',
    linien: (f)=>'<path d="M13.6 31c-1.6 5-1.4 10 .4 14" stroke="'+f.furD+'" stroke-width="1.4" fill="none" stroke-linecap="round" opacity=".55"/>',
    spitze: 39
  },
  locken: {
    form: [[20,21.5,4.6],[15.4,24.6,5],[11.4,29.6,5.2],[10,35.6,5.4],[10.8,41.8,5.4],[14,47,5],[19.2,48.4,4.2],[17.6,41.4,4.6],[17,33.6,4.8]]
      .map(k=>'<circle cx="'+k[0]+'" cy="'+k[1]+'" r="'+k[2]+'"/>').join(""),
    linien: (f)=>[[15.4,24.6],[11.4,29.6],[10,35.6],[10.8,41.8],[14,47],[17,33.6]]
      .map(k=>'<path d="M'+(k[0]-2.4)+' '+(k[1]+.6)+'q2.4-2.8 4.8 0" stroke="'+f.furD+'" stroke-width="1.1" fill="none" stroke-linecap="round" opacity=".7"/>').join(""),
    spitze: 39
  },
  zoepfe: {
    form: '<path d="M21 19c-7 1-11 6-10.6 12.4.2 2.6 4.6 3 6.6 1.6z"/>'
      + [[14.2,33.4],[13.4,38.4],[14,43.4],[13.2,48.4],[13.8,53.2]].map(k=>'<ellipse cx="'+k[0]+'" cy="'+k[1]+'" rx="3.4" ry="3.1"/>').join(""),
    linien: (f)=>[[14.2,33.4],[13.4,38.4],[14,43.4],[13.2,48.4]].map(k=>'<path d="M'+(k[0]-3)+' '+(k[1]+1)+'q3 1.8 6-.6" stroke="'+f.furD+'" stroke-width="1" fill="none" opacity=".75"/>').join("")
      + '<path d="M13.8 56.4l-4.2-2.6v5.2zM13.8 56.4l4.2-2.6v5.2z" fill="#e06c9f" stroke="#b84f7c" stroke-width=".6"/><circle cx="13.8" cy="56.4" r="1.4" fill="#c85a8a"/>',
    spitze: 45
  },
  sommer: {
    form: '<path d="M21 19c-7 1-11.4 8-10.4 15 .8 4.6 6.4 5.4 8.4 2.2 1.8-3 0-6.4 0-10.2 0-3 1-5 2-7z"/>',
    linien: (f)=>'<path d="M14 27c-1 3-1 6 0 8" stroke="'+f.furD+'" stroke-width="1.2" fill="none" stroke-linecap="round" opacity=".5"/>',
    spitze: 31
  },
  pompons: {
    form: '<path d="M21 19c-6 1-10 6-10 12 0 2 2 4 4 4 3 0 4-4 4-8 0-3 1-5 2-8z"/>' + c(12.4, 40, 7.2, "") ,
    linien: (f)=>'<path d="M8.4 38q2-2.6 4 0M11.6 43q2-2.6 4 0M7.6 42.6q1.6-2 3.2 0" stroke="'+f.furD+'" stroke-width="1" fill="none" stroke-linecap="round" opacity=".7"/>',
    spitze: 33
  },
  foehn: {
    form: '<path d="M21 18c-13 1-21 14-18.4 27 1.8 9 12 13.4 17 6.4 3.2-5-1-9.4-1-15.4 0-7 2-12 2.4-18z"/>',
    linien: (f)=>'<path d="M7.6 30c-2.2 5-2 10.4 0 15.4M12 26.4c-2 6-2 12 1 18M16.6 25c-1 5-.6 10 1 14" stroke="'+f.furD+'" stroke-width="1.3" fill="none" stroke-linecap="round" opacity=".55"/>',
    spitze: 41
  },
  irokese: null,   /* Ohren wie natur */
  dutt: null
};
function ohrenSVG(frisur, f, farbe){
  const o = OHR[frisur] || OHR.natur;
  const id = uid("ohr");
  const oc = f.ohr || f.fur;
  const form = o.form.replace(/<(path|circle|ellipse)/g, '<$1 fill="'+oc+'"').replace(/fill=""/g, 'fill="'+oc+'"');
  let tip = "";
  if(farbe && FARBE[farbe]){
    tip = '<clipPath id="'+id+'">'+o.form.replace(/ fill=""/g, "")+'</clipPath>'
      + '<rect x="0" y="'+o.spitze+'" width="32" height="30" fill="'+FARBE[farbe]+'" clip-path="url(#'+id+')" opacity=".9"/>';
  }
  const seite = form + tip + o.linien(f);
  /* rechtes Ohr: gespiegelt, eigene clipPath-id */
  const id2 = uid("ohr");
  const seite2 = seite.replace(new RegExp(id, "g"), id2);
  return seite + spiegel(seite2);
}
/* was oben auf dem Kopf sitzt (vor Hut und Schleife) */
function obenSVG(frisur, f, farbe){
  const tf = farbe && FARBE[farbe] ? FARBE[farbe] : f.fur;
  if(frisur === "dutt")
    return c(32, 10.4, 5.6, tf) + '<path d="M29 9.4q3-3.4 6 0M29.6 12q2.4-1.8 4.8 0" stroke="'+f.furD+'" stroke-width="1" fill="none" opacity=".6"/>'
      + '<ellipse cx="32" cy="15.2" rx="4.8" ry="1.8" fill="#e06c9f" stroke="#b84f7c" stroke-width=".5"/>';
  if(frisur === "irokese")
    return '<path d="M27.6 17.4L27 7.6l2.8 4.4L31 2.6l2 8.6 2.8-6.4.6 12.6z" fill="'+tf+'" stroke="'+f.furD+'" stroke-width=".6" stroke-linejoin="round"/>';
  if(frisur === "pompons")
    return c(32, 11.6, 4.6, tf) + '<path d="M30 11q2-2 4 0" stroke="'+f.furD+'" stroke-width=".9" fill="none" opacity=".6"/>';
  if(frisur === "foehn")
    return '<path d="M20.6 20c3.4-7.6 16.4-10.4 24-2.6-6.8-3.2-14-2.4-19.6 2.6z" fill="'+f.fur+'"/><path d="M24 17.6c4-3 10-3.6 15-1.4" stroke="'+f.furD+'" stroke-width="1" fill="none" opacity=".5"/>';
  if(frisur === "locken")
    return c(28.4, 15.4, 2.6, f.fur) + c(32, 14.2, 2.8, f.fur) + c(35.6, 15.4, 2.6, f.fur);
  return "";
}

/* ---------- Sachen am Kopf (Koordinaten 64 x 64) ---------- */
const KOPF_SACHEN = {
  schleife: '<g><path d="M44.5 15.5l-6.2-4.6v9.2zM44.5 15.5l6.2-4.6v9.2z" fill="#d64545" stroke="#a83232" stroke-width=".8" stroke-linejoin="round"/><circle cx="44.5" cy="15.5" r="2.2" fill="#b83a3a"/></g>',
  beret: '<g><rect x="29.4" y="6.6" width="2.4" height="3.6" rx="1" fill="#232c45"/><ellipse cx="30.5" cy="14.2" rx="15.2" ry="5.6" transform="rotate(-9 30.5 14.2)" fill="#2b3550"/><path d="M17 16.8q13.6 3.4 27.6-1.6" stroke="#1c2338" stroke-width="1.4" fill="none" stroke-linecap="round"/></g>',
  tuch: '<g><path d="M19.5 46.2h25L32 58.6z" fill="url(#zsTri)" stroke="#d7d0c6" stroke-width=".6" stroke-linejoin="round"/></g>',
  brille: '<g><rect x="17.2" y="27.6" width="13.4" height="8.6" rx="3.6" fill="#1d1d24"/><rect x="33.4" y="27.6" width="13.4" height="8.6" rx="3.6" fill="#1d1d24"/><path d="M30.6 30.6q1.4-1 2.8 0" stroke="#1d1d24" stroke-width="1.5" fill="none"/><path d="M19.6 29.6l3.2 0M35.8 29.6l3.2 0" stroke="#fff" stroke-width="1" opacity=".55" stroke-linecap="round"/></g>',
  kranz: '<g><path d="M18 21q14-10 28 0" stroke="#5f9b5a" stroke-width="1.6" fill="none"/>'
    + [[19,20.4,"#f29bb8"],[24.2,16.6,"#f6d365"],[32,15,"#f29bb8"],[39.8,16.6,"#f6d365"],[45,20.4,"#f29bb8"]]
      .map(k=>'<circle cx="'+k[0]+'" cy="'+k[1]+'" r="2.7" fill="'+k[2]+'"/><circle cx="'+k[0]+'" cy="'+k[1]+'" r=".9" fill="#fff" opacity=".8"/>').join("") + '</g>',
  krone: '<g><path d="M23.4 16.4L25 7l4.6 5.2L32 4.8l2.4 7.4L39 7l1.6 9.4z" fill="#e8b931" stroke="#b8860b" stroke-width=".9" stroke-linejoin="round"/><circle cx="32" cy="12.8" r="1.4" fill="#d64545"/><circle cx="27" cy="13.8" r="1" fill="#3f7fd6"/><circle cx="37" cy="13.8" r="1" fill="#3f7fd6"/></g>',
  halsband: '<g><path d="M19.2 45.2q12.8 6.2 25.6 0" stroke="#3f6fc4" stroke-width="3" fill="none" stroke-linecap="round"/><path d="M19.2 45.2q12.8 6.2 25.6 0" stroke="#fff" stroke-width=".7" stroke-dasharray="1.4 2.6" fill="none" opacity=".7"/><circle cx="32" cy="51.4" r="2.8" fill="#e8b931" stroke="#b8860b" stroke-width=".8"/><path d="M30.4 51.8h3.2" stroke="#8a6a14" stroke-width=".8" stroke-linecap="round"/><circle cx="31.1" cy="50.4" r=".6" fill="#fff" opacity=".7"/></g>',
  bluemchen: '<g>' + [0,60,120,180,240,300].map(a=>'<ellipse cx="19.4" cy="15.2" rx="1.5" ry="3" fill="#fff" stroke="#e4ddd2" stroke-width=".4" transform="rotate('+a+' 19.4 18.2)"/>').join("") + '<circle cx="19.4" cy="18.2" r="1.9" fill="#f2c230"/></g>',
  echarpe: '<g><path d="M18 44.4q14 7.4 28 0" stroke="#c8423f" stroke-width="5" fill="none" stroke-linecap="round"/><path d="M18 44.4q14 7.4 28 0" stroke="#fbf7f2" stroke-width="5" stroke-dasharray="1.8 3" fill="none"/><path d="M38.4 47.6l5.4-.8 1.6 11.4-5.4.8z" fill="#c8423f"/><path d="M39 51.4l5.4-.8M39.6 55.4l5.4-.8" stroke="#fbf7f2" stroke-width="1.6"/><path d="M40.6 59.2l.5 2M42.4 59l.5 2M44.2 58.7l.5 2" stroke="#c8423f" stroke-width=".9" stroke-linecap="round"/></g>',
  lesebrille: '<g fill="#fff" fill-opacity=".14" stroke="#7a4f2a" stroke-width="1.5"><circle cx="24" cy="31.8" r="5.7"/><circle cx="40" cy="31.8" r="5.7"/></g><path d="M29.7 31.2q2.3-1.8 4.6 0M18.3 31l-2.4-1.2M45.7 31l2.4-1.2" stroke="#7a4f2a" stroke-width="1.4" fill="none" stroke-linecap="round"/>',
  marin: '<g><path d="M21 13.6h22v3.8q-11 2.6-22 0z" fill="#22305a"/><ellipse cx="32" cy="12.6" rx="14.4" ry="4.2" fill="#fbfbfb" stroke="#d6d2cc" stroke-width=".7"/><path d="M21.4 16.4q10.6 2.2 21.2 0" stroke="#e8b931" stroke-width=".6" fill="none"/><circle cx="32" cy="8.8" r="2.8" fill="#d64545"/><circle cx="31.1" cy="8" r=".8" fill="#fff" opacity=".45"/></g>',
  toque: '<g fill="#fdfdfd" stroke="#d9d5cf" stroke-width=".8"><circle cx="24.6" cy="9.4" r="5"/><circle cx="39.4" cy="9.4" r="5"/><circle cx="32" cy="6.6" r="6"/><path d="M22.4 10.4h19.2v6.4q-9.6 2-19.2 0z" stroke="none"/><path d="M22.2 12.6h19.6v4.6q-9.8 2-19.6 0z"/></g>',
  diplom: '<g><path d="M23 12.6v3.6q9 3.4 18 0v-3.6z" fill="#1f1f27"/><path d="M32 5l16.4 5.4L32 15.8 15.6 10.4z" fill="#2a2a33" stroke="#15151b" stroke-width=".6" stroke-linejoin="round"/><circle cx="32" cy="10.4" r=".9" fill="#e8b931"/><path d="M32 10.4l12.2 2.4v6.6" stroke="#e8b931" stroke-width="1" fill="none" stroke-linecap="round"/><path d="M43.2 19l1-0.2 1 0.2.4 3.4h-2.8z" fill="#e8b931"/></g>',
  /* neu */
  noel: '<g><path d="M18.6 17.2q12-11 26.6-.6Q40 4.4 31 5.4 23 6.4 18.6 17.2z" fill="#d23b3b"/><path d="M40 7.6q8 1.4 9.6 9.2" stroke="#d23b3b" stroke-width="4.4" fill="none" stroke-linecap="round"/><circle cx="49.8" cy="18.2" r="3.2" fill="#fbfbfb"/><path d="M17.4 17.6q14.6-5 28.6-.4" stroke="#fbfbfb" stroke-width="4" fill="none" stroke-linecap="round"/></g>',
  katzenohren: '<g><path d="M17.8 20.6q14.2-9.6 28.4 0" stroke="#2a2a33" stroke-width="2" fill="none" stroke-linecap="round"/><path d="M19 18.6l1.6-9.6 6.4 5.4z" fill="#2a2a33"/><path d="M20.6 16.4l.8-4.6 3 2.6z" fill="#f29bb8"/><path d="M45 18.6l-1.6-9.6-6.4 5.4z" fill="#2a2a33"/><path d="M43.4 16.4l-.8-4.6-3 2.6z" fill="#f29bb8"/></g>',
  barrette: '<g><path d="M44.4 12.2l1.3 2.7 3 .4-2.2 2 .6 3-2.7-1.4-2.7 1.4.6-3-2.2-2 3-.4z" fill="#f2c230" stroke="#c99a12" stroke-width=".6" stroke-linejoin="round"/><circle cx="44.4" cy="16.4" r=".8" fill="#fff" opacity=".7"/></g>',
  herzbrille: '<g fill="#e0457b" stroke="#b02c5e" stroke-width=".8"><path d="M24 37.6c-6-3.6-7.6-6.4-7.6-8.6 0-2.4 1.8-3.8 3.8-3.8 1.6 0 3 .9 3.8 2.3.8-1.4 2.2-2.3 3.8-2.3 2 0 3.8 1.4 3.8 3.8 0 2.2-1.6 5-7.6 8.6z"/><path d="M40 37.6c-6-3.6-7.6-6.4-7.6-8.6 0-2.4 1.8-3.8 3.8-3.8 1.6 0 3 .9 3.8 2.3.8-1.4 2.2-2.3 3.8-2.3 2 0 3.8 1.4 3.8 3.8 0 2.2-1.6 5-7.6 8.6z"/></g><path d="M19.4 28.2q1.4-1.4 3-.8M35.4 28.2q1.4-1.4 3-.8" stroke="#fff" stroke-width=".9" fill="none" opacity=".6" stroke-linecap="round"/>',
  fliege: '<g><path d="M32 50.4l-7-4v8zM32 50.4l7-4v8z" fill="#1f1f27" stroke="#0f0f14" stroke-width=".6" stroke-linejoin="round"/><rect x="30.2" y="48.6" width="3.6" height="3.6" rx="1" fill="#2e2e38"/></g>',
  perlen: '<g>' + Array.from({length:11}, (_, i)=>{ const t = i/10, x = 19.6 + t*24.8, y = 45.4 + Math.sin(t*Math.PI)*6.2; return '<circle cx="'+x.toFixed(1)+'" cy="'+y.toFixed(1)+'" r="1.6" fill="#f7f3ec" stroke="#d8cfc2" stroke-width=".4"/><circle cx="'+(x-.5).toFixed(1)+'" cy="'+(y-.5).toFixed(1)+'" r=".5" fill="#fff"/>'; }).join("") + '</g>',
  sonnenhut: '<g><ellipse cx="32" cy="15.6" rx="20" ry="4.8" fill="#e9cf8f" stroke="#c4a55c" stroke-width=".7"/><path d="M22.6 15.4q.6-9 9.4-9.4 8.8.4 9.4 9.4z" fill="#ecd59c" stroke="#c4a55c" stroke-width=".7"/><path d="M22.8 13.4q9.2 2.6 18.4 0" stroke="#6fa8e8" stroke-width="2.2" fill="none"/></g>'
};
const KOPF_DEFS = '<linearGradient id="zsTri" x1="0" x2="1" y1="0" y2="0"><stop offset=".33" stop-color="#2b4c9b"/><stop offset=".33" stop-color="#fbf7f2"/><stop offset=".67" stop-color="#fbf7f2"/><stop offset=".67" stop-color="#d64545"/></linearGradient>' + REGENBOGEN_DEF;

/* ---------- Zusammenstellung lesen ---------- */
function platzVon(id){ try{ const s = window.NC.sacheById(id); return s ? s.platz : ""; }catch(e){ return ""; } }
function look(liste){
  const o = { fell:"blenheim", frisur:"natur", farbe:"", kulisse:"", ids:[] };
  (liste || []).forEach(id=>{
    const p = platzVon(id);
    if(p === "fell") o.fell = id;
    else if(p === "frisur") o.frisur = id;
    else if(p === "farbe") o.farbe = id;
    else if(p === "kulisse") o.kulisse = id;
    else if(id) o.ids.push(id);
  });
  if(!FELL[o.fell]) o.fell = "blenheim";
  return o;
}
function aktuelleListe(){ try{ return window.NC.futter.outfit(); }catch(e){ return []; } }
function liste(sache){
  if(sache === undefined) return aktuelleListe();
  if(Array.isArray(sache)) return sache;
  return String(sache || "").split("+").filter(Boolean);
}

/* ---------- Kopf (64 x 64) ---------- */
function kopfInnen(mood, lk){
  const f = FELL[lk.fell] || FELL.blenheim;
  const m = mood || "calm";
  const augeFarbe = f.dunkel ? "#0d0908" : DARK;
  const bogen = f.dunkel ? "#f0dcc4" : DARK;
  const sockel = f.dunkel ? '<circle cx="24" cy="31.8" r="4.9" fill="#5b4a44" opacity=".55"/><circle cx="40" cy="31.8" r="4.9" fill="#5b4a44" opacity=".55"/>' : "";
  const eyes = (m === "happy" || m === "party")
    ? '<path d="M20.4 31.6q3.6-4.2 7.2 0" stroke="'+bogen+'" stroke-width="2.5" fill="none" stroke-linecap="round"/>'
      + '<path d="M36.4 31.6q3.6-4.2 7.2 0" stroke="'+bogen+'" stroke-width="2.5" fill="none" stroke-linecap="round"/>'
    : (m === "sad")
    ? sockel + '<circle cx="24" cy="32.6" r="3.5" fill="'+augeFarbe+'"/><circle cx="40" cy="32.6" r="3.5" fill="'+augeFarbe+'"/>'
      + '<circle cx="25.2" cy="31.4" r="1.15" fill="#fff"/><circle cx="41.2" cy="31.4" r="1.15" fill="#fff"/>'
      + '<path d="M19.6 26.6q3.2-2.4 6 -.4M44.4 26.6q-3.2-2.4-6-.4" stroke="'+bogen+'" stroke-width="1.5" fill="none" stroke-linecap="round" opacity=".75"/>'
    : sockel + '<circle cx="24" cy="31.8" r="3.7" fill="'+augeFarbe+'"/><circle cx="40" cy="31.8" r="3.7" fill="'+augeFarbe+'"/>'
      + '<circle cx="25.3" cy="30.5" r="1.25" fill="#fff"/><circle cx="41.3" cy="30.5" r="1.25" fill="#fff"/>'
      + (m === "think" ? '<path d="M19.4 25.4q3.4-2.6 6.2-.6" stroke="'+bogen+'" stroke-width="1.5" fill="none" stroke-linecap="round" opacity=".8"/>' : "");
  const mouth = (m === "sad")
    ? '<path d="M32 40.8v2M27.4 44.4q4.6-2.8 9.2 0" stroke="'+DARK+'" stroke-width="1.35" fill="none" stroke-linecap="round"/>'
    : '<path d="M32 40.6v2.1" stroke="'+DARK+'" stroke-width="1.35" stroke-linecap="round"/>'
      + '<path d="M32 42.7q-2.6 2.2-5.2.2M32 42.7q2.6 2.2 5.2.2" stroke="'+DARK+'" stroke-width="1.35" fill="none" stroke-linecap="round"/>';
  const tongue = (m === "happy" || m === "party") ? '<path d="M30.2 44.4h3.6q0 2.6-1.8 2.6t-1.8-2.6z" fill="'+TONGUE+'"/>' : "";
  const brows = f.brows ? '<ellipse cx="23" cy="25.2" rx="2.4" ry="1.6" fill="'+f.brows+'"/><ellipse cx="41" cy="25.2" rx="2.4" ry="1.6" fill="'+f.brows+'"/>'
    + '<ellipse cx="21" cy="40.6" rx="2.6" ry="2.2" fill="'+f.brows+'" opacity=".9"/><ellipse cx="43" cy="40.6" rx="2.6" ry="2.2" fill="'+f.brows+'" opacity=".9"/>' : "";
  const sachen = lk.ids.filter(id=>KOPF_SACHEN[id])
    .sort((a, b)=>{ const r = ["hals","augen","kopf","ohr"]; return r.indexOf(platzVon(a)) - r.indexOf(platzVon(b)); })
    .map(id=>KOPF_SACHEN[id]).join("");
  return KOPF_DEFS.replace(/^/, "<defs>") + "</defs>"
    + ohrenSVG(lk.frisur, f, lk.farbe)
    + '<ellipse cx="32" cy="31.4" rx="17.4" ry="16.2" fill="'+f.fur+'"/>'
    + obenSVG(lk.frisur, f, lk.farbe)
    + (f.blaze ? '<path d="M32 13.6c-2.7 0-4.1 2.3-4.5 5.5-.5 3.9-1.1 6.8-1.1 9 0 3.5 2.5 6.2 5.6 6.2s5.6-2.7 5.6-6.2c0-2.2-.6-5.1-1.1-9-.4-3.2-1.8-5.5-4.5-5.5z" fill="'+f.blaze+'"/>' : "")
    + (f.fleck ? '<ellipse cx="32" cy="14.2" rx="3.4" ry="2.4" fill="'+f.fleck+'"/>' : "")
    + brows
    + '<ellipse cx="32" cy="39.4" rx="11.6" ry="8.4" fill="'+f.muzzle+'"/>'
    + (f.sprossen ? [[25.4,39.4],[27.8,41.8],[24.6,42.8],[28.6,38.6],[26.6,44.6],[38.6,39.4],[36.2,41.8],[39.4,42.8],[35.4,38.6],[37.4,44.6]]
        .map(k=>'<circle cx="'+k[0]+'" cy="'+k[1]+'" r=".62" fill="'+f.sprossen+'" opacity=".75"/>').join("") : "")
    + '<path d="M22.4 43.6q9.6 5.4 19.2 0" stroke="'+f.muzzleS+'" stroke-width="1.2" fill="none" opacity=".8"/>'
    + eyes
    + '<path d="M32 34.4c-1.7 0-3 1.2-3 2.5 0 1.7 2 3 3 3.8 1-.8 3-2.1 3-3.8 0-1.3-1.3-2.5-3-2.5z" fill="'+DARK+'"/>'
    + '<ellipse cx="30.8" cy="36.2" rx="0.7" ry="0.5" fill="#fff" opacity=".45"/>'
    + mouth + tongue
    + '<circle cx="20.6" cy="38.6" r="2.9" fill="#e59b8e" opacity="'+(f.dunkel ? ".3" : ".42")+'"/>'
    + '<circle cx="43.4" cy="38.6" r="2.9" fill="#e59b8e" opacity="'+(f.dunkel ? ".3" : ".42")+'"/>'
    + sachen;
}
function sparks(m){
  return m === "party" ? '<g stroke="#b5801f" stroke-width="2" stroke-linecap="round" opacity=".9"><path d="M7 13l2.6 3.4M57 13l-2.6 3.4M5 26h3.4M55.6 26H59"/></g>' : "";
}
function kopf(mood, size, sache){
  const s = size || 56;
  return '<svg viewBox="0 0 64 64" width="'+s+'" height="'+s+'" role="img" aria-label="Zsuzsi">'
    + sparks(mood) + kopfInnen(mood, look(liste(sache))) + '</svg>';
}

/* ---------- ganze Figur (120 x 150, sitzend, von vorn) ---------- */
const RUMPF = 'M40 62C30 76 27 104 31 124c6 14 52 14 58 0C93 104 90 76 80 62z';
const KLEID_VERSATZ = 15;   /* Kleidung wurde fuer den alten, laengeren Rumpf gezeichnet */
/* Kleidung am Rumpf: wird auf den Rumpf zugeschnitten, endet oberhalb der Pfoten */
const KLEID = {
  mariniere: (k)=>'<rect x="20" y="46" width="80" height="62" fill="#fbfbf8"/>'
    + [56,63,70,77,84,91,98,105].map(y=>'<rect x="20" y="'+y+'" width="80" height="3" fill="#25335e"/>').join("")
    + '<path d="M36 107.4q24 6 48 0" stroke="#e8e3d8" stroke-width="1.4" fill="none"/>',
  pulli: (k)=>'<rect x="20" y="46" width="80" height="64" fill="#c8423f"/>'
    + [44,50,56,62,68,74].map(x=>'<path d="M'+x+' 52v54" stroke="#a83431" stroke-width="1.1" opacity=".55"/>').join("")
    + '<rect x="20" y="103" width="80" height="6" fill="#a83431"/><path d="M46 52q14 7 28 0" stroke="#a83431" stroke-width="4" fill="none"/>',
  regenmantel: (k)=>'<rect x="20" y="46" width="80" height="66" fill="#f2c230"/>'
    + '<path d="M60 52v58" stroke="#c99a12" stroke-width="1.2"/>' + [62,74,86,98].map(y=>c(64.6, y, 1.6, "#2c3a5c")).join("")
    + '<path d="M44 50l12 10M76 50l-12 10" stroke="#c99a12" stroke-width="3" stroke-linecap="round"/><path d="M38 92h10M72 92h10" stroke="#c99a12" stroke-width="1.6"/>',
  tutu: (k)=>'<rect x="20" y="46" width="80" height="50" fill="#f6b6cc"/><path d="M46 52q14 5 28 0" stroke="#e28aab" stroke-width="2" fill="none"/>'
    + c(60, 70, 1.4, "#fff") + c(54, 80, 1, "#fff") + c(67, 84, 1.1, "#fff"),
  tutuRock: '<g opacity=".93">' + Array.from({length:13}, (_, i)=>{ const x = 26 + i*5.6; return '<ellipse cx="'+x+'" cy="'+(98 + Math.abs(6-i)*.5)+'" rx="5.4" ry="7.6" fill="'+(i % 2 ? "#f9cddc" : "#f4a9c4")+'"/>'; }).join("") + '</g>',
  noelpulli: (k)=>'<rect x="20" y="46" width="80" height="64" fill="#2f7a4f"/>'
    + '<rect x="20" y="64" width="80" height="7" fill="#d23b3b"/><rect x="20" y="96" width="80" height="7" fill="#d23b3b"/>'
    + [30,40,50,60,70,80,90].map(x=>'<path d="M'+x+' 64.6l2.4 3-2.4 3-2.4-3z" fill="#fbfbfb"/>').join("")
    + [44,60,76].map(x=>'<g stroke="#fbfbfb" stroke-width="1" stroke-linecap="round"><path d="M'+x+' 77v12M'+(x-6)+' 83h12M'+(x-4.2)+' 78.8l8.4 8.4M'+(x+4.2)+' 78.8l-8.4 8.4"/></g>').join(""),
  trench: (k)=>'<rect x="20" y="46" width="80" height="66" fill="#c9a877"/>'
    + '<path d="M44 48l14 22-4 4M76 48L62 70l4 4" stroke="#a88857" stroke-width="2.4" fill="#d6b88a" stroke-linejoin="round"/>'
    + '<rect x="20" y="86" width="80" height="5" fill="#a88857"/><rect x="56" y="84.6" width="8" height="7.8" rx="1" fill="none" stroke="#6b5434" stroke-width="1.4"/>'
    + [[52,78],[68,78],[52,98],[68,98]].map(p=>c(p[0], p[1], 1.5, "#6b5434")).join(""),
  ballkleid: (k)=>'<rect x="20" y="46" width="80" height="60" fill="#5a8fd8"/><path d="M42 50q18 10 36 0" stroke="#3f72bd" stroke-width="3" fill="none"/>'
    + [[50,66],[70,72],[58,84],[44,90],[76,92],[62,100]].map(p=>'<path d="M'+p[0]+' '+(p[1]-2)+'l.7 1.6 1.6.4-1.6.6-.7 1.6-.7-1.6-1.6-.6 1.6-.4z" fill="#fff" opacity=".85"/>').join(""),
  ballRock: '<path d="M33 92c-8 10-14 24-16 40 28 6 58 6 86 0-2-16-8-30-16-40-18 4-36 4-54 0z" fill="#5a8fd8"/><path d="M33 92c-8 10-14 24-16 40M87 92c8 10 14 24 16 40M60 96v40M46 95l-6 40M74 95l6 40" stroke="#3f72bd" stroke-width="1.2" fill="none" opacity=".7"/>',
  toga: (k)=>'<rect x="20" y="46" width="80" height="66" fill="#23232c"/>'
    + '<path d="M50 48v62M70 48v62" stroke="#e8b931" stroke-width="5"/><path d="M50 48v62M70 48v62" stroke="#c99a12" stroke-width="1" opacity=".6"/>'
    + '<path d="M38 70q-2 20 2 36M82 70q2 20-2 36" stroke="#15151b" stroke-width="1.6" fill="none"/>',
  schuerze: (k)=>'<path d="M42 54q18-4 36 0l4 54q-22 6-44 0z" fill="#fbfbfb" stroke="#ddd7cd" stroke-width=".8"/>'
    + '<rect x="52" y="80" width="16" height="11" rx="2" fill="none" stroke="#d64545" stroke-width="1.4"/><path d="M42 54q18-4 36 0" stroke="#d64545" stroke-width="2" fill="none"/>'
    + '<path d="M36 70q24 4 48 0" stroke="#e6e0d6" stroke-width="2.4" fill="none"/>',
  latzhose: (k)=>'<path d="M44 66h32l6 44q-22 6-44 0z" fill="#4f78b0"/><path d="M48 48l2 20M72 48l-2 20" stroke="#4f78b0" stroke-width="4" stroke-linecap="round"/>'
    + c(50.4, 68, 1.6, "#e8b931") + c(69.6, 68, 1.6, "#e8b931") + '<rect x="53" y="74" width="14" height="10" rx="1.6" fill="none" stroke="#3a5d8f" stroke-width="1.3"/>'
    + '<path d="M44 66h32" stroke="#3a5d8f" stroke-width="1.2"/>',
  cape: null
};
/* Teile, die hinter dem Körper liegen */
const HINTEN = {
  cape: '<path d="M44 48C26 70 20 104 18 136q42 8 84 0c-2-32-8-66-26-88z" fill="#c8323a"/><path d="M44 48C30 72 26 104 24 134M76 48c14 24 18 56 20 86" stroke="#a12630" stroke-width="1.4" fill="none" opacity=".7"/>',
  kissen: '<path d="M8 132c6-20 26-28 52-28s46 8 52 28c-10 10-34 14-52 14S18 142 8 132z" fill="#e0a85a"/>'
    + '<path d="M22 112q4 14 2 30M40 106q2 18 0 38M60 104v42M80 106q-2 18 0 38M98 112q-4 14-2 30" stroke="#b97f35" stroke-width="1.6" fill="none" opacity=".7"/>'
    + '<path d="M8 132c6-20 26-28 52-28s46 8 52 28" stroke="#f3c983" stroke-width="2" fill="none" opacity=".7"/>'
};
/* Pfoten (vorne bei x 52.5 und 67.5) */
const PFOTEN = {
  socken: '<g>' + [47, 62].map(x=>'<rect x="'+x+'" y="116" width="11" height="22" rx="4.6" fill="#fbfbf8"/>' + [119,125,131].map(y=>'<rect x="'+x+'" y="'+y+'" width="11" height="3" fill="#d64545"/>').join("")).join("") + '</g>',
  gummistiefel: '<g>' + [46.4, 61.4].map(x=>'<path d="M'+x+' 118h12.2v18q0 4-3 4h-6.2q-3 0-3-4z" fill="#f2c230" stroke="#c99a12" stroke-width=".8"/><rect x="'+(x-.6)+'" y="116.6" width="13.4" height="3.6" rx="1.4" fill="#e3ae18"/><rect x="'+x+'" y="136.4" width="12.2" height="3" rx="1.2" fill="#8a6a14"/>').join("") + '</g>',
  turnschuhe: '<g>' + [45.6, 60.6].map(x=>'<path d="M'+x+' 132q0-5 6.9-5t6.9 5v4.6q0 2.4-2.4 2.4h-9q-2.4 0-2.4-2.4z" fill="#fbfbfb" stroke="#cfcfd6" stroke-width=".8"/><path d="M'+(x+1.4)+' 134q5.5 2.4 11 0" stroke="#3f6fc4" stroke-width="1.6" fill="none"/><rect x="'+x+'" y="137" width="13.8" height="2.4" rx="1" fill="#d64545"/><path d="M'+(x+4)+' 129.4h6M'+(x+4)+' 131.4h6" stroke="#9aa0ad" stroke-width=".7"/>').join("") + '</g>',
  ballerinas: '<g>' + [46.4, 61.4].map(x=>'<path d="M'+x+' 134q0-3 6.1-3t6.1 3v3q0 2.2-2.2 2.2h-7.8q-2.2 0-2.2-2.2z" fill="#f4a9c4" stroke="#d9799c" stroke-width=".7"/><path d="M'+(x+6.1)+' 132.6l-2.4-1.6v3.2zM'+(x+6.1)+' 132.6l2.4-1.6v3.2z" fill="#e0457b"/>').join("") + '</g>',
  krallen: '<g>' + [52.5, 67.5].map(x=>[-3,0,3].map(d=>c(x+d, 138.4, 1.3, "#e0457b")).join("")).join("") + '</g>'
};
/* Begleiter: links (x 2–32) oder rechts (x 88–118), Boden bei y 142 */
const DING = {
  ball: c(102, 134, 7.6, "#cfe04a") + '<path d="M95.6 130q6.4 4 12.6-1.6M96 138.4q6.6-4.4 12.6 1.2" stroke="#fbfbf0" stroke-width="1.4" fill="none"/>',
  baguette: '<g transform="rotate(-14 20 120)"><rect x="14" y="88" width="11" height="54" rx="5.5" fill="#d9a35a"/>' + [96,106,116,126].map(y=>'<path d="M16.4 '+y+'q3 3 6.4-1" stroke="#a8742f" stroke-width="1.3" fill="none" stroke-linecap="round"/>').join("") + '</g>',
  buecher: '<g><rect x="4" y="132" width="28" height="8" rx="1" fill="#3f6fc4"/><rect x="6" y="124" width="25" height="8" rx="1" fill="#d64545"/><rect x="5" y="116.4" width="24" height="7.6" rx="1" fill="#2f7a4f"/><path d="M7 120h20M8 128h20M6 136h24" stroke="#fff" stroke-width=".8" opacity=".5"/><path d="M10 116.4q6-6 12 0" stroke="#7a4f2a" stroke-width="1.4" fill="none"/></g>',
  blumen: '<g><path d="M98 142l-4-18h16l-4 18z" fill="#6fa8e8"/><path d="M102 124v-14M98 124l-6-12M106 124l6-12" stroke="#5f9b5a" stroke-width="1.6"/>'
    + [[102,108,"#f29bb8"],[91,110,"#f6d365"],[113,110,"#d64545"],[97,104,"#b49be0"],[107,104,"#f6d365"]].map(k=>c(k[0], k[1], 3.6, k[2]) + c(k[0], k[1], 1.2, "#fff", ' opacity=".7"')).join("") + '</g>',
  kissen: "",   /* liegt hinten (HINTEN.kissen) */
  schirm: '<g><path d="M14 96v42q0 4-4 4" stroke="#5a3d2a" stroke-width="1.8" fill="none" stroke-linecap="round"/><path d="M-1 98q15-19 30 0q-3.75-3.4-7.5 0-3.75-3.4-7.5 0-3.75-3.4-7.5 0-3.75-3.4-7.5 0z" fill="#d64545"/><path d="M6.5 98q3.75-12 7.5-18M21.5 98q-3.75-12-7.5-18" stroke="#a83232" stroke-width=".8" fill="none"/></g>',
  tasche: '<g><path d="M94 124q8-10 16 0" stroke="#b84f7c" stroke-width="2" fill="none"/><path d="M90 126h24l-2.4 16h-19.2z" fill="#e06c9f"/><rect x="99" y="128" width="6" height="3" rx="1" fill="#e8b931"/></g>',
  pokal: '<g><path d="M92 108h20q0 14-10 16-10-2-10-16z" fill="#e8b931" stroke="#b8860b" stroke-width=".8"/><path d="M92 111q-5 0-5 4t6 4M112 111q5 0 5 4t-6 4" stroke="#e8b931" stroke-width="2" fill="none"/><rect x="99.6" y="124" width="4.8" height="8" fill="#e8b931"/><rect x="95" y="132" width="14" height="7" rx="1.4" fill="#8a6a14"/><path d="M102 112l1.2 2.4 2.6.3-1.9 1.8.5 2.6-2.4-1.3-2.4 1.3.5-2.6-1.9-1.8 2.6-.3z" fill="#fff6c8"/></g>',
  teddy: '<g>' + c(17, 130, 9, "#b07a4a") + c(17, 116, 7.4, "#b07a4a") + c(11.4, 110.6, 3, "#b07a4a") + c(22.6, 110.6, 3, "#b07a4a") + c(17, 118.4, 3.2, "#e3c39c")
    + c(14.4, 115, 1.1, "#2a1d14") + c(19.6, 115, 1.1, "#2a1d14") + c(17, 117.6, 1.1, "#2a1d14") + c(10.6, 138, 3.4, "#9a6a3e") + c(23.4, 138, 3.4, "#9a6a3e")
    + '<path d="M13 124.4q4 2.4 8 0" stroke="#d64545" stroke-width="2" fill="none"/></g>',
  croissant: '<g transform="translate(100 134)"><path d="M-14 2q2-12 14-12t14 12q-4-2-7 1-3-6-7-6t-7 6q-3-3-7-1z" fill="#d99a4e"/><path d="M-7 3q1-6 7-6t7 6" stroke="#b06f2a" stroke-width="1.2" fill="none"/><path d="M-3-9l1 7M3-9l-1 7" stroke="#b06f2a" stroke-width="1.1"/></g>',
  ballon: '<g><path d="M104 96q-4 20 0 46" stroke="#9aa0ad" stroke-width=".8" fill="none"/><ellipse cx="104" cy="84" rx="10" ry="12" fill="#e0457b"/><path d="M102 96l2 2.6 2-2.6z" fill="#b02c5e"/><ellipse cx="100.6" cy="79" rx="2.6" ry="4" fill="#fff" opacity=".35"/></g>'
};

/* ---------- Orte (Hintergrund 120 x 150) ---------- */
function himmel(a, b, id){ return '<defs><linearGradient id="'+id+'" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="'+a+'"/><stop offset="1" stop-color="'+b+'"/></linearGradient></defs><rect width="120" height="150" fill="url(#'+id+')"/>'; }
const ORT = {
  zuhause: ()=>'<rect width="120" height="150" fill="#f3e6d6"/><rect y="112" width="120" height="38" fill="#e2c9a8"/>'
    + '<rect x="72" y="16" width="34" height="40" rx="2" fill="#cfe6f3" stroke="#fbf7f2" stroke-width="3"/><path d="M89 16v40M72 36h34" stroke="#fbf7f2" stroke-width="2"/>'
    + '<rect x="10" y="22" width="22" height="16" rx="1" fill="#e9b97a" stroke="#c99a5a" stroke-width="1.4"/><circle cx="21" cy="30" r="4" fill="#f29bb8"/>'
    + '<ellipse cx="60" cy="140" rx="54" ry="8" fill="#c96f5a" opacity=".55"/>',
  park: ()=>himmel("#bfe3f5", "#e5f4fb", uid("h")) + '<rect y="104" width="120" height="46" fill="#9fcf7f"/>'
    + c(14, 70, 16, "#6fae5c") + c(28, 60, 14, "#7dbb66") + '<rect x="19" y="74" width="5" height="32" fill="#8a5a3a"/>'
    + c(104, 66, 18, "#6fae5c") + '<rect x="101" y="78" width="5" height="28" fill="#8a5a3a"/>'
    + '<path d="M44 150q8-26 16-46h0q8 20 16 46z" fill="#e8d7b0"/>' + c(30, 18, 7, "#fff6c8", ' opacity=".9"')
    + '<path d="M70 26q4-4 8 0 4-4 8 0" stroke="#5a6b7a" stroke-width="1" fill="none"/>',
  eiffel: ()=>himmel("#f7c9a8", "#fbe9d8", uid("h")) + c(96, 30, 10, "#fbe3b4")
    + '<g fill="none" stroke="#7a5a4a" stroke-width="1.6" stroke-linejoin="round"><path d="M22 112L32 20l10 92"/><path d="M25 86h14M27.6 62h8.8M29.6 42h4.8"/><path d="M24 112q8-14 16 0"/><path d="M32 20v-8"/></g>'
    + '<rect y="108" width="120" height="42" fill="#d8c4a8"/><path d="M0 108h120" stroke="#c4ad8f" stroke-width="2"/>'
    + '<rect x="70" y="84" width="40" height="24" fill="#e7d3bd"/><path d="M70 84l20-10 20 10z" fill="#9aa6b4"/>' + [74,84,94,104].map(x=>'<rect x="'+x+'" y="90" width="5" height="8" fill="#a9c4d8"/>').join(""),
  strand: ()=>himmel("#8fd0f0", "#d5eefa", uid("h")) + c(98, 24, 10, "#fff2a8") + '<rect y="78" width="120" height="30" fill="#3f9ccc"/>'
    + '<path d="M0 84q10-3 20 0t20 0 20 0 20 0 20 0 20 0" stroke="#bfe6f7" stroke-width="1.4" fill="none"/><rect y="104" width="120" height="46" fill="#f1d9a4"/>'
    + '<path d="M0 104q30-6 60 0t60 0v4H0z" fill="#e6c98c"/>'
    + '<path d="M16 104L14 64" stroke="#8a5a3a" stroke-width="1.6"/><path d="M-4 66q18-16 36 0z" fill="#e0457b"/><path d="M5 66q9-12 9-16M23 66q-9-12-9-16" stroke="#b02c5e" stroke-width=".8" fill="none"/>'
    + '<path d="M80 60l6-3 6 3" stroke="#3a3a3a" stroke-width=".9" fill="none"/>',
  lavendel: ()=>himmel("#cfd9f2", "#f1e9f6", uid("h")) + '<path d="M0 84q30-16 60-6t60-4v26H0z" fill="#a7b98a"/>'
    + '<rect y="96" width="120" height="54" fill="#8d9f6e"/>'
    + Array.from({length:7}, (_, r)=>{ const y = 98 + r*7.4; return '<path d="M-4 '+y+'q64 -8 128 0" stroke="#9a7ad0" stroke-width="'+(2.2 + r*.5)+'" fill="none" stroke-dasharray="2 2.4" stroke-linecap="round"/>'; }).join("")
    + '<rect x="88" y="66" width="18" height="14" fill="#efdcc4"/><path d="M86 67l11-7 11 7z" fill="#c96f5a"/>' + c(20, 22, 8, "#fff3c4"),
  montmartre: ()=>'<rect width="120" height="150" fill="#efe2cf"/><rect x="0" y="22" width="120" height="90" fill="#2f5d4f"/>'
    + '<path d="M0 22h120v14H0z" fill="#fbfbf8"/>' + Array.from({length:12}, (_, i)=>'<path d="M'+(i*10)+' 22h5v14q-2.5 4-5 0z" fill="#d23b3b"/>').join("")
    + '<path d="M0 36q5 5 10 0t10 0 10 0 10 0 10 0 10 0 10 0 10 0 10 0 10 0 10 0 10 0" fill="#fbfbf8"/>'
    + '<rect x="8" y="48" width="30" height="40" fill="#f6e7b8" opacity=".9"/><rect x="82" y="48" width="30" height="40" fill="#f6e7b8" opacity=".9"/>'
    + '<path d="M23 48v40M8 68h30M97 48v40M82 68h30" stroke="#2f5d4f" stroke-width="1.6"/>'
    + '<rect y="112" width="120" height="38" fill="#b9a68c"/>' + Array.from({length:8}, (_, i)=>'<path d="M'+(i*16)+' 112v38" stroke="#a8957b" stroke-width=".8"/>').join("")
    + '<ellipse cx="102" cy="118" rx="12" ry="3" fill="#7a6a5a"/><path d="M102 118v20M96 140h12" stroke="#5a4a3a" stroke-width="1.6"/><path d="M98 112h8l-1 6h-6z" fill="#fbfbf8"/>',
  bibliothek: ()=>'<rect width="120" height="150" fill="#6b4a33"/>'
    + [14, 44, 74].map(y=>'<rect x="4" y="'+(y+26)+'" width="112" height="4" fill="#4e3423"/>' + Array.from({length:18}, (_, i)=>{ const h = 18 + (i*7 % 8); const col = ["#d64545","#3f6fc4","#2f7a4f","#e8b931","#8a5aa8","#c96f5a"][i % 6]; return '<rect x="'+(6 + i*6)+'" y="'+(y+26-h)+'" width="5" height="'+h+'" fill="'+col+'"/>'; }).join("")).join("")
    + '<rect y="112" width="120" height="38" fill="#8a5a3a"/><path d="M0 112h120" stroke="#5a3a24" stroke-width="2"/>'
    + '<ellipse cx="60" cy="142" rx="48" ry="7" fill="#a83a3a" opacity=".6"/>',
  schnee: ()=>himmel("#bcd6ec", "#eaf3fb", uid("h")) + '<path d="M0 92L24 48l18 26 22-40 28 44 12-18 16 32z" fill="#9fb4c8"/>'
    + '<path d="M24 48l-6 11 6-3 5 4zM64 34l-8 14 8-4 7 5zM92 78l-5 7 5-2 4 3z" fill="#fbfbfb"/>'
    + '<rect y="100" width="120" height="50" fill="#f4f8fb"/><path d="M0 100q30-8 60 0t60 0" fill="#fbfdff"/>'
    + Array.from({length:16}, (_, i)=>c((i*37) % 118 + 2, (i*23) % 92 + 4, 1.3, "#fff", ' opacity=".9"')).join("")
    + '<path d="M96 100v-14l6-10 6 10v14z" fill="#3f6a4f"/><path d="M92 92l10-16 10 16z" fill="#4f7d5f"/><path d="M93 88l9-12 9 12" stroke="#fff" stroke-width="2" fill="none"/>',
  hoersaal: ()=>'<rect width="120" height="150" fill="#e9e1d3"/><rect x="18" y="12" width="84" height="44" rx="2" fill="#2f4a3e" stroke="#8a6a4a" stroke-width="3"/>'
    + '<path d="M28 26h22M28 33h30M28 40h16M66 24q8 10 18 0M70 42h20" stroke="#e8efe9" stroke-width="1.4" fill="none" stroke-linecap="round" opacity=".85"/>'
    + '<rect y="68" width="120" height="10" fill="#b58b5e"/><rect y="88" width="120" height="10" fill="#a87c50"/><rect y="78" width="120" height="10" fill="#cfb48e"/><rect y="98" width="120" height="14" fill="#c4a67c"/>'
    + '<rect y="112" width="120" height="38" fill="#9a7a58"/>',
  nacht: ()=>himmel("#14204a", "#3b3f7a", uid("h")) + Array.from({length:22}, (_, i)=>c((i*53) % 116 + 2, (i*29) % 80 + 4, i % 3 ? .9 : 1.4, "#fff6c8", ' opacity=".9"')).join("")
    + c(96, 22, 9, "#fff3c4") + c(100, 19, 8, "#24306a")
    + '<g fill="none" stroke="#f2c230" stroke-width="1.6" stroke-linejoin="round"><path d="M18 112L30 18l12 94"/><path d="M21.6 86h16.8M24.6 62h10.8M27 42h6"/><path d="M20 112q10-14 20 0"/><path d="M30 18v-8"/></g>'
    + '<path d="M30 10l-3-5M30 10l3-5" stroke="#fff6c8" stroke-width=".8"/>'
    + '<rect y="108" width="120" height="42" fill="#232a52"/><path d="M0 116h120" stroke="#f2c230" stroke-width=".8" stroke-dasharray="3 5" opacity=".6"/>',
  kueste: ()=>himmel("#9cc9e6", "#e4f1f8", uid("h")) + '<path d="M0 70h120v40H0z" fill="#4a8fb8"/>'
    + '<path d="M0 96l30-34 18 14 20-22 24 30 28-10v40H0z" fill="#c9b79a"/><path d="M84 52v-14h8v14z" fill="#fbfbfb"/><path d="M84 42h8M84 47h8" stroke="#d64545" stroke-width="2.4"/><path d="M83 38h10l-5-6z" fill="#3a3a3a"/>'
    + '<rect y="108" width="120" height="42" fill="#a7c08a"/>' + Array.from({length:10}, (_, i)=>'<path d="M'+(6+i*12)+' 112l2-6 2 6" stroke="#7a9a5a" stroke-width="1" fill="none"/>').join("")
};

/* ---------- Ganze Figur ---------- */
function ganz(mood, size, sache, opts){
  opts = opts || {};
  const lk = look(liste(sache));
  const f = FELL[lk.fell] || FELL.blenheim;
  const ids = lk.ids;
  const has = (id)=>ids.indexOf(id) >= 0;
  const ortId = opts.ohneOrt ? "" : (opts.ort || lk.kulisse || "");
  const ort = ortId && ORT[ortId] ? ORT[ortId]() : "";
  const rumpfId = uid("r");
  const w = size || 120;
  const h = Math.round(w * 150 / 120);
  /* Kleidung (nur eine Sache auf dem Rumpf) */
  const kleidId = ids.find(id=>KLEID[id] !== undefined && platzVon(id) === "koerper");
  const kleid = kleidId && KLEID[kleidId] ? KLEID[kleidId]() : "";
  const pfote = ids.filter(id=>PFOTEN[id]).map(id=>PFOTEN[id]).join("");
  const dingId = ids.find(id=>platzVon(id) === "ding");
  const cape = has("cape") ? '<g transform="translate(0 13)">' + HINTEN.cape + '</g>' : "";
  const kissen = dingId === "kissen" ? HINTEN.kissen : "";
  const vorneDing = dingId && DING[dingId] ? DING[dingId] : "";
  const schwanz = '<path d="M86 124c15-2 24-13 22-26-.6-6-6.4-5-5.6 1 .8 9-5.4 16-17.4 18z" fill="'+f.fur+'"/>'
    + '<path d="M104 101q1 7-3.4 12M99.6 110q-3 4-9 6" stroke="'+f.furD+'" stroke-width="1.2" fill="none" opacity=".55" stroke-linecap="round"/>'
    + '<path d="M90 118q8-1 13-8M95 114q6-3 9-10" stroke="'+f.fur+'" stroke-width="5" fill="none" stroke-linecap="round" opacity=".9"/>'
    + (f.tip ? c(105.6, 96.6, 4.4, f.tip) + c(103, 92.6, 3.4, f.tip) + c(108.4, 92.2, 3.4, f.tip) + c(105.8, 89.4, 2.8, f.tip)
      + '<path d="M103.6 94.6q1.4 2 3 0M105 91.4q1.2 1.6 2.4 0" stroke="'+f.chestS+'" stroke-width=".7" fill="none" stroke-linecap="round"/>' : "");
  const koerper =
      '<ellipse cx="34" cy="125" rx="17" ry="14" fill="'+f.fur+'"/><ellipse cx="86" cy="125" rx="17" ry="14" fill="'+f.fur+'"/>'
    + '<path d="M22 124q3 7 1 12M98 124q-3 7-1 12" stroke="'+f.furD+'" stroke-width="1.2" fill="none" opacity=".5"/>'
    + '<ellipse cx="25" cy="138.4" rx="8.6" ry="4.2" fill="'+f.legs+'"/><ellipse cx="95" cy="138.4" rx="8.6" ry="4.2" fill="'+f.legs+'"/>'
    + '<path d="'+RUMPF+'" fill="'+f.fur+'"/>'
    /* flauschige Brust mit Federn */
    + '<path d="M50 62C44 76 44 94 49 106c2 3 3.6 2 4.8 5 1.6-2.4 3.6-1 6.2 1.4 2.6-2.4 4.6-3.8 6.2-1.4 1.2-3 2.8-2 4.8-5 5-12 5-30-1-44z" fill="'+f.chest+'"/>'
    + '<path d="M53 80q2.4 4 .8 8.6M58 88q1.6 5 0 9.4M62 88q-1.6 5 0 9.4M67 80q-2.4 4-.8 8.6M60 72q1.4 3.6 0 7M54 98q1.6 3.6.8 7M66 98q-1.6 3.6-.8 7" stroke="'+f.chestS+'" stroke-width="1.1" fill="none" opacity=".9" stroke-linecap="round"/>'
    + '<path d="M47.5 110h10.5v25q0 3.6-5.25 3.6T47.5 135zM62 110h10.5v25q0 3.6-5.25 3.6T62 135z" fill="'+f.legs+'"/>'
    + '<ellipse cx="52.75" cy="138" rx="7" ry="3.8" fill="'+f.legs+'"/><ellipse cx="67.25" cy="138" rx="7" ry="3.8" fill="'+f.legs+'"/>'
    + '<path d="M50.4 137v2.4M55 137v2.4M64.9 137v2.4M69.6 137v2.4" stroke="'+f.chestS+'" stroke-width=".9" stroke-linecap="round"/>';
  const kleidSVG = kleid
    ? '<clipPath id="'+rumpfId+'"><path d="'+RUMPF+'"/></clipPath><g clip-path="url(#'+rumpfId+')"><g transform="translate(0 '+KLEID_VERSATZ+')">' + kleid + '</g></g>'
      + '<g transform="translate(0 '+KLEID_VERSATZ+')">' + (kleidId === "tutu" ? KLEID.tutuRock : "") + (kleidId === "ballkleid" ? KLEID.ballRock : "") + '</g>'
    : "";
  /* Aermel als Kappen ueber den Beinen, damit die Kleidung "angezogen" wirkt */
  const aermelFarbe = { mariniere:"#fbfbf8", pulli:"#c8423f", regenmantel:"#f2c230", noelpulli:"#2f7a4f", trench:"#c9a877", toga:"#23232c", tutu:"#f6b6cc", ballkleid:"#5a8fd8" }[kleidId];
  const aermel = aermelFarbe ? '<path d="M46.5 108h12.5v10q-6.25 3-12.5 0zM61 108h12.5v10q-6.25 3-12.5 0z" fill="'+aermelFarbe+'"/>'
    + (kleidId === "mariniere" ? '<path d="M46.5 112.6h12.5M61 112.6h12.5" stroke="#25335e" stroke-width="2.2"/>' : "") : "";
  const tanzend = opts.tanz ? ' class="zs-tanz"' : "";
  return '<svg viewBox="0 0 120 150" width="'+w+'" height="'+h+'" role="img" aria-label="Zsuzsi" xmlns="http://www.w3.org/2000/svg">'
    + ort
    + '<ellipse cx="60" cy="142" rx="44" ry="5" fill="#000" opacity=".13"/>'
    + kissen + '<g'+tanzend+'>'
    /* kleiner, gedrungener Koerper (zum Boden hin gestaucht) und grosser Kopf: Zsuzsi ist ein kleiner Hund */
    + '<g transform="translate(0 140) scale(1 .86) translate(0 -140)">' + cape + schwanz + koerper + kleidSVG + aermel + pfote + '</g>'
    + '<g transform="translate(12 1) scale(1.5)">' + sparks(mood) + kopfInnen(mood, lk) + '</g></g>'
    + vorneDing
    + '</svg>';
}

/* kleine Vorschau eines Ortes mit Zsuzsi */
function ortBild(ort, size, sache){ return ganz("happy", size, sache, { ort }); }

window.ZART = { FELL, FARBE, OHR, KOPF_SACHEN, KLEID, PFOTEN, DING, ORT, look, kopf, ganz, ortBild, kopfInnen };
})();
