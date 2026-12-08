/* Zsuzsi – Entwicklermodus
   Erreichbar nur über die Adresse …/#dev. Taucht in keiner Navigation auf.
   Zum Testen von Stimmen, Mikrofon, Schreibprüfung, Erinnerung und Gerätedaten. */
(function(){
"use strict";
const NC = window.NC, UI = window.UI;
const { el, esc } = NC;
const { card, btn, chip, banner } = UI;
const S = NC.S;

/* Fehler schon ab dem Laden mitschreiben, damit man sie hier sieht */
const FEHLER = [];
window.addEventListener("error", e=>{
  FEHLER.push({ t:new Date().toLocaleTimeString("de-DE"), m:String(e.message||e.error||"Fehler"),
                q:(e.filename||"").split("/").pop()+":"+(e.lineno||"") });
  if(FEHLER.length > 40) FEHLER.shift();
});
window.addEventListener("unhandledrejection", e=>{
  FEHLER.push({ t:new Date().toLocaleTimeString("de-DE"), m:"Promise: "+String(e.reason && (e.reason.message||e.reason)), q:"" });
  if(FEHLER.length > 40) FEHLER.shift();
});

const DEV_KEY = "zsuzsi.dev";
function devAn(){ try{ return localStorage.getItem(DEV_KEY) === "1"; }catch(e){ return false; } }
function setDev(an){ try{ an ? localStorage.setItem(DEV_KEY,"1") : localStorage.removeItem(DEV_KEY); }catch(e){} }

function zeile(k, v, ok){
  const r = el("div", { class:"row", style:"justify-content:space-between; gap:12px; padding:5px 0; border-bottom:1px solid var(--line)" });
  r.appendChild(el("span", { class:"small muted", text:k }));
  const w = el("span", { class:"small", style:"text-align:right; word-break:break-word"+(ok===false?"; color:var(--bad)":ok===true?"; color:var(--good)":""), text:String(v) });
  r.appendChild(w);
  return r;
}
function logBox(){
  const b = el("div", { style:"font-family:ui-monospace,Menlo,monospace; font-size:.78rem; background:var(--surface-2); border:1px solid var(--line); border-radius:10px; padding:8px 10px; max-height:190px; overflow:auto; white-space:pre-wrap; margin-top:8px" });
  b.textContent = "—";
  b.add = (txt)=>{
    const t = new Date();
    const zeit = t.toLocaleTimeString("de-DE") + "." + String(t.getMilliseconds()).padStart(3,"0");
    if(b.textContent === "—") b.textContent = "";
    b.textContent += zeit + "  " + txt + "\n";
    b.scrollTop = b.scrollHeight;
  };
  b.leeren = ()=>{ b.textContent = "—"; };
  return b;
}

function geraetInfo(){
  const ua = navigator.userAgent;
  const browser = /Edg\//.test(ua) ? "Edge" : /CriOS|Chrome\//.test(ua) ? "Chrome" : /FxiOS|Firefox\//.test(ua) ? "Firefox" : /Safari\//.test(ua) ? "Safari" : "anderer";
  const os = /iPhone|iPad|iPod/.test(ua) ? "iOS" : /Android/.test(ua) ? "Android" : /Mac OS X/.test(ua) ? "macOS" : /Windows/.test(ua) ? "Windows" : /Linux/.test(ua) ? "Linux" : "?";
  const standalone = (window.matchMedia && matchMedia("(display-mode: standalone)").matches) || navigator.standalone === true;
  return { browser, os, standalone, online:navigator.onLine, sprache:navigator.language,
           bildschirm: screen.width+"×"+screen.height+" @"+(window.devicePixelRatio||1)+"x",
           fenster: innerWidth+"×"+innerHeight, ua };
}

window.VIEWS.dev = function(host, nav){
  setDev(true);
  const wrap = el("div", { class:"wrap" }); host.appendChild(wrap);
  wrap.appendChild(el("div", { class:"row" }, [
    el("h1", { text:"Entwicklermodus" }), el("div",{class:"spacer"}),
    btn("Beenden", { cls:"btn sm ghost", icon:"x", onclick:()=>{
      setDev(false);
      const p = document.getElementById("devPill"); if(p) p.remove();
      try{ history.replaceState(null, "", location.pathname + location.search); }catch(e){}
      nav("start");
    } })
  ]));
  wrap.appendChild(banner("Nur zum Testen. Diese Seite taucht nirgends in der Navigation auf. Änderungen hier wirken sich auf das echte Lernen aus (z.&nbsp;B. die gewählte Stimme).", "warn", "info"));

  /* ---------- Gerät ---------- */
  const g = geraetInfo();
  const geraet = card([ el("h3", { text:"Gerät" }) ]);
  [ ["Browser / System", g.browser+" · "+g.os],
    ["Als App installiert", g.standalone ? "ja" : "nein (läuft im Browser)"],
    ["Internet", g.online ? "verbunden" : "offline", g.online],
    ["Sprache", g.sprache], ["Bildschirm", g.bildschirm], ["Fenster", g.fenster],
    ["Speichern möglich", NC.storageOK ? "ja" : "nein (privater Modus?)", NC.storageOK],
    ["Mitteilungen", typeof Notification !== "undefined" ? Notification.permission : "nicht unterstützt"]
  ].forEach(([k,v,ok])=>geraet.appendChild(zeile(k, v, ok)));
  const swZeile = zeile("Offline-Speicher (Service Worker)", "wird geprüft…");
  geraet.appendChild(swZeile);
  (async ()=>{
    try{
      if(!navigator.serviceWorker){ swZeile.lastChild.textContent = "nicht unterstützt"; return; }
      const ctl = !!navigator.serviceWorker.controller;
      const keys = window.caches ? await caches.keys() : [];
      const v = keys.filter(k=>/^zsuzsi-v/.test(k)).join(", ") || "kein Cache";
      let n = 0;
      if(keys.length){ const c = await caches.open(keys.find(k=>/^zsuzsi-v/.test(k)) || keys[0]); n = (await c.keys()).length; }
      swZeile.lastChild.textContent = (ctl ? "aktiv" : "nicht aktiv") + " · " + v + " · " + n + " Dateien";
      swZeile.lastChild.style.color = ctl ? "var(--good)" : "";
    }catch(e){ swZeile.lastChild.textContent = "Fehler: " + e.message; }
  })();
  if(navigator.storage && navigator.storage.estimate){
    const z = zeile("Belegter Speicher", "…"); geraet.appendChild(z);
    navigator.storage.estimate().then(e=>{ z.lastChild.textContent = Math.round((e.usage||0)/1024)+" KB von "+Math.round((e.quota||0)/1048576)+" MB"; }).catch(()=>{});
  }
  geraet.appendChild(el("p", { class:"tiny muted", style:"margin-top:8px; word-break:break-all", text:g.ua }));
  wrap.appendChild(geraet);

  /* ---------- Stimmen ---------- */
  const stimm = card([ el("h3", { text:"Vorlesen / Stimmen" }) ]);
  const stLog = logBox();
  const satz = el("input", { type:"text", value:"Bonjour ! Je voudrais un croissant et un café, s'il vous plaît. Merci beaucoup, bonne journée !" });
  const tempo = el("select", {}, [0.6,0.75,0.85,0.92,1,1.15,1.3].map(r=>el("option",{value:String(r),text:"Tempo "+r+(r===0.92?" (Standard)":"")})));
  tempo.value = String(S.settings.speechRate || 0.92);
  const quelle = el("p", { class:"small", style:"margin-top:8px" });
  const liste = el("div", { class:"stack", style:"gap:6px; margin-top:10px" });

  let t0 = 0;
  /* Original-Callback nur einmal merken, auch wenn die Seite neu gezeichnet wird */
  if(!("__devOrig" in NC.speech)) NC.speech.__devOrig = NC.speech.onstate;
  const altState = NC.speech.__devOrig;
  NC.speech.onstate = (an)=>{
    if(an){ t0 = performance.now(); stLog.add("▶ Sprechen gestartet"); }
    else if(t0){ stLog.add("■ beendet nach " + Math.round(performance.now()-t0) + " ms"); t0 = 0; }
    altState && altState(an);
  };
  function sprich(txt, opts){
    stLog.add("say(\"" + txt.slice(0,50) + (txt.length>50?"…":"") + "\") · Tempo " + ((opts&&opts.rate)||tempo.value) +
              (NC.speech.chunks ? " · " + NC.speech.chunks(txt).length + " Abschnitt(e)" : ""));
    return NC.speech.say(txt, Object.assign({ rate: parseFloat(tempo.value) }, opts||{}));
  }

  function zeichneStimmen(){
    NC.speech.loadVoices && NC.speech.loadVoices();
    liste.innerHTML = "";
    if(NC.speech.claudeTTS){
      quelle.innerHTML = "Quelle: <b>Claude-Vorlesestimme</b> (Artefakt-Fassung). Systemstimmen werden hier nicht benutzt.";
    }else if(!window.speechSynthesis){
      quelle.innerHTML = "<b style='color:var(--bad)'>Dieser Browser kann nicht vorlesen.</b>";
      return;
    }else{
      const v = NC.speech.frVoice;
      quelle.innerHTML = "Benutzt: <b>" + esc(v ? v.name + " (" + v.lang + ")" : "keine französische Stimme") + "</b>"
        + (S.settings.voiceURI ? " · <span style='color:var(--accent)'>fest gewählt</span>" : " · automatisch gewählt");
    }
    const alle = (NC.speech.voices || []).slice();
    const fr = alle.filter(v=>/^fr/i.test((v.lang||"").replace("_","-")));
    liste.appendChild(el("p", { class:"tiny muted", text: alle.length + " Stimmen auf dem Gerät, davon " + fr.length + " französisch. Sortiert nach Qualität (meine Bewertung)." }));
    fr.sort((a,b)=>NC.speech.score(b)-NC.speech.score(a)).forEach(v=>{
      const aktiv = NC.speech.frVoice && NC.speech.frVoice.voiceURI === v.voiceURI;
      const r = el("div", { class:"card flat", style: aktiv ? "border-color:var(--accent)" : "" });
      r.appendChild(el("div", { class:"row tight" }, [
        el("b", { class:"small", text:v.name }), el("div",{class:"spacer"}),
        chip(v.lang), chip(v.localService === false ? "online" : "lokal"), chip("Wert " + NC.speech.score(v))
      ]));
      r.appendChild(el("div", { class:"row tight", style:"margin-top:6px" }, [
        btn("Anhören", { cls:"btn sm", icon:"volume", onclick:()=>{
          /* kurz diese Stimme benutzen, ohne sie zu speichern */
          const alt = NC.speech.frVoice; NC.speech.frVoice = v;
          sprich(satz.value).then(()=>{ if(!S.settings.voiceURI || S.settings.voiceURI !== v.voiceURI) NC.speech.frVoice = alt; });
        }}),
        aktiv && S.settings.voiceURI ? chip("in Benutzung") :
        btn("Diese verwenden", { cls:"btn sm ghost", icon:"check", onclick:()=>{
          S.settings.voiceURI = v.voiceURI; NC.save(); NC.speech.loadVoices(); stLog.add("Stimme fest gewählt: " + v.name); zeichneStimmen();
        }})
      ]));
      liste.appendChild(r);
    });
    if(S.settings.voiceURI){
      liste.appendChild(btn("Wieder automatisch wählen", { cls:"btn sm ghost", icon:"repeat", onclick:()=>{
        delete S.settings.voiceURI; NC.save(); NC.speech.loadVoices(); stLog.add("Stimme: automatisch (" + (NC.speech.frVoice ? NC.speech.frVoice.name : "–") + ")"); zeichneStimmen();
      }}));
    }
  }

  stimm.appendChild(quelle);
  stimm.appendChild(el("label", { class:"field", style:"margin-top:10px" }, [ document.createTextNode("Testsatz"), satz ]));
  stimm.appendChild(el("div", { class:"row tight", style:"margin-top:8px" }, [ tempo,
    btn("Vorlesen", { cls:"btn sm primary", icon:"play", onclick:()=>sprich(satz.value) }),
    btn("Stopp", { cls:"btn sm ghost", icon:"stop", onclick:()=>{ NC.speech.stop(); stLog.add("stop()"); } })
  ]));
  stimm.appendChild(el("div", { class:"row tight", style:"margin-top:6px" }, [
    btn("Langer Text", { cls:"btn sm ghost", onclick:()=>sprich(
      "Samedi dernier, je me suis levée très tôt. Il était sept heures et demie et il faisait encore un peu froid. "
      + "Ma voisine Claire m'a proposé de l'accompagner au marché. Nous avons acheté des légumes, du fromage et des fleurs. "
      + "Ensuite, nous avons bu un café en terrasse et nous avons parlé de nos projets pour les vacances.") }),
    btn("Dialog (2 Sprecher)", { cls:"btn sm ghost", onclick:()=>{
      stLog.add("sayLines: 3 Zeilen");
      NC.speech.sayLines([{text:"Bonsoir ! Vous avez choisi ?"},{text:"Oui, je voudrais le plat du jour, s'il vous plaît."},{text:"Très bien. Et comme boisson ?"}]).then(()=>stLog.add("sayLines fertig"));
    }}),
    btn("Stimmen neu laden", { cls:"btn sm ghost", icon:"repeat", onclick:()=>{ zeichneStimmen(); stLog.add("Stimmen neu geladen: " + (NC.speech.voices||[]).length); } })
  ]));
  stimm.appendChild(stLog);
  stimm.appendChild(liste);
  wrap.appendChild(stimm);
  zeichneStimmen();
  setTimeout(zeichneStimmen, 900);   /* Chrome liefert die Stimmen verzögert */

  /* ---------- Mikrofon ---------- */
  const mic = card([ el("h3", { text:"Mikrofon / Spracherkennung" }) ]);
  const art = NC.dict.kind === "claude" ? "Claude-Diktierfunktion" : NC.dict.kind === "browser" ? "Browser-Spracherkennung (kostenlos)" : "nicht verfügbar";
  mic.appendChild(zeile("Quelle", art, NC.dict.available()));
  mic.appendChild(zeile("Erkennungssprache", "fr-FR"));
  const mLog = logBox();
  const erkannt = el("p", { class:"fr", style:"min-height:26px; margin-top:8px" });
  let laeuft = false;
  const mb = btn("Zuhören", { cls:"btn sm primary", icon:"mic", onclick:async ()=>{
    if(laeuft){ await NC.dict.stop(); mLog.add("stop()"); return; }
    erkannt.textContent = "";
    mLog.add("start() …");
    const t = performance.now();
    const ok = await NC.dict.start(
      (txt)=>{ erkannt.textContent = txt; mLog.add("zwischen: " + txt); },
      (txt)=>{ erkannt.textContent = txt; mLog.add("FINAL: " + txt); },
      (an)=>{ laeuft = an; mb.lastChild.textContent = an ? "Stopp" : "Zuhören"; mLog.add(an ? "● hört zu (" + Math.round(performance.now()-t) + " ms bis bereit)" : "○ hört nicht mehr zu" + (NC.dict.lastError ? " – " + NC.dict.lastError : "")); });
    if(!ok) mLog.add("start() fehlgeschlagen: " + (NC.dict.lastError || "unbekannt"));
  }});
  mic.appendChild(el("div", { class:"row tight", style:"margin-top:8px" }, [ mb,
    btn("Nachsprechen testen", { cls:"btn sm ghost", icon:"mic", onclick:()=>UI.pronounceSheet("Je voudrais le plat du jour, s'il vous plaît.") })
  ]));
  mic.appendChild(erkannt);
  mic.appendChild(mLog);
  if(!NC.dict.available())
    mic.appendChild(banner("Dieser Browser bietet keine Spracherkennung an. Am zuverlässigsten: Chrome (Android, Windows, Mac) oder Safari.", "warn", "mic"));
  wrap.appendChild(mic);

  /* ---------- KI ---------- */
  const ki = card([ el("h3", { text:"KI-Gesprächspartner" }) ]);
  ki.appendChild(zeile("Verfügbar", NC.ai.available() ? "ja" : (NC.ai.blocked ? "gesperrt" : "nein (nur in der Artefakt-Fassung)"), NC.ai.available()));
  if(NC.ai.available()){
    const out = el("p", { class:"small", style:"margin-top:8px" });
    ki.appendChild(btn("Testanfrage", { cls:"btn sm", onclick:async ()=>{
      out.textContent = "…";
      try{ out.textContent = await NC.ai.ask([{ role:"user", content:"Réponds en une phrase : comment dit-on « Guten Morgen » en français ?" }]); }
      catch(e){ out.textContent = "Fehler: " + (e.code || e.message); }
    }}));
    ki.appendChild(out);
  }
  wrap.appendChild(ki);

  /* ---------- Schreibprüfung ---------- */
  const sp = card([ el("h3", { text:"Schreibprüfung" }),
    el("p", { class:"small muted", style:"margin-top:4px", text:"Text eingeben, die Treffer erscheinen sofort." }) ]);
  const ta = el("textarea", { style:"min-height:90px; margin-top:8px" });
  ta.value = "samedi dernier, je suis allee au marche avec ma soeur. Je ai acheté des legumes parce que il faisait beau";
  const res = el("div", { class:"stack", style:"gap:4px; margin-top:8px" });
  function pruefen(){
    res.innerHTML = "";
    const f = (window.VIEWS.schreiben && window.VIEWS.schreiben.pruefe) ? window.VIEWS.schreiben.pruefe(ta.value) : [];
    res.appendChild(el("p", { class:"tiny muted", text: f.length + " Treffer" }));
    f.forEach(x=>res.appendChild(el("p", { class:"small", html:"<b>"+esc(x.art)+"</b>: <s>"+esc(x.falsch)+"</s> → "+esc(x.richtig) })));
  }
  let tim = null;
  ta.addEventListener("input", ()=>{ clearTimeout(tim); tim = setTimeout(pruefen, 200); });
  sp.appendChild(ta); sp.appendChild(UI.accentBar(ta)); sp.appendChild(res);
  wrap.appendChild(sp);
  pruefen();

  /* ---------- Erinnerung ---------- */
  const er = card([ el("h3", { text:"Erinnerung" }) ]);
  er.appendChild(zeile("Eingeschaltet", S.settings.notify ? "ja, " + (S.profile.reminder || "20:00") : "nein"));
  er.appendChild(zeile("Heute gelernt", NC.minutesToday() + " Min · Serie " + NC.currentStreak()));
  const erOut = el("p", { class:"small muted", style:"margin-top:6px" });
  er.appendChild(el("div", { class:"row tight", style:"margin-top:8px" }, [
    btn("Testbenachrichtigung", { cls:"btn sm", icon:"bulb", onclick:async ()=>{
      try{
        if(typeof Notification !== "undefined" && Notification.permission === "default") await Notification.requestPermission();
        const r = await NC.remind.test();
        erOut.textContent = r === "ok" ? "Gesendet – sollte jetzt erscheinen." : r === "denied" ? "Mitteilungen sind für diese Seite nicht erlaubt." : "Dieses Gerät unterstützt das hier nicht.";
      }
      catch(e){ erOut.textContent = "Fehler: " + e.message; }
    }})
  ]));
  er.appendChild(erOut);
  wrap.appendChild(er);

  /* ---------- Daten & Fehler ---------- */
  const da = card([ el("h3", { text:"Daten & Fehlerprotokoll" }) ]);
  da.appendChild(zeile("Name / Niveau", (S.profile.name || "–") + " · " + (S.profile.level || "–")));
  da.appendChild(zeile("Antworten / Karten", S.stats.answers + " · " + Object.keys(S.srs || {}).length));
  da.appendChild(zeile("Einstufungsfragen gesehen", (S.profile.placementSeen || []).length));
  da.appendChild(zeile("Fehler seit dem Laden", FEHLER.length, FEHLER.length === 0));
  if(FEHLER.length){
    const fl = logBox(); fl.textContent = FEHLER.map(f=>f.t + "  " + f.m + (f.q ? "  (" + f.q + ")" : "")).join("\n");
    da.appendChild(fl);
  }
  const kopOut = el("span", { class:"tiny muted" });
  da.appendChild(el("div", { class:"row tight", style:"margin-top:10px" }, [
    btn("Diagnose kopieren", { cls:"btn sm primary", icon:"check", onclick:async ()=>{
      const d = { zeit:new Date().toISOString(), geraet:geraetInfo(),
        stimme: NC.speech.frVoice ? { name:NC.speech.frVoice.name, lang:NC.speech.frVoice.lang } : null,
        festeStimme: S.settings.voiceURI || null,
        stimmen: (NC.speech.voices||[]).filter(v=>/^fr/i.test(v.lang||"")).map(v=>v.name+" ("+v.lang+(v.localService===false?", online":"")+") "+NC.speech.score(v)),
        mikrofon: NC.dict.kind || "keins", ki: NC.ai.available(), fehler: FEHLER,
        stand: { niveau:S.profile.level, antworten:S.stats.answers, serie:NC.currentStreak() } };
      const txt = JSON.stringify(d, null, 2);
      try{ await navigator.clipboard.writeText(txt); kopOut.textContent = "Kopiert – einfach in den Chat einfügen."; }
      catch(e){ UI.sheet("Diagnose", [ el("p",{class:"small",text:"Markieren und kopieren:"}), el("textarea",{style:"min-height:240px",text:txt}) ]); }
    }}),
    kopOut
  ]));
  wrap.appendChild(da);

  /* onstate beim Verlassen wieder freigeben */
  const aufraeumen = ()=>{ NC.speech.onstate = altState; delete NC.speech.__devOrig; window.removeEventListener("hashchange", aufraeumen); };
  window.addEventListener("hashchange", aufraeumen);
};

window.DEV = { an: devAn, setDev };
})();
