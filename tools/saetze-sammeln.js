/* Sammelt jeden französischen Satz, den die App vorlesen kann, und schreibt
   eine Liste für die Aufnahme. Aufruf: node tools/saetze-sammeln.js > saetze.json
   Nutzt dieselben Funktionen wie die App (js/audio.js), damit die Dateinamen passen. */
const fs = require("fs");
const path = require("path");
const ROOT = path.join(__dirname, "..");
global.window = {};
for (const f of fs.readdirSync(path.join(ROOT, "data"))) {
  if (f === "audio-index.js") continue;
  eval(fs.readFileSync(path.join(ROOT, "data", f), "utf8"));
}
const ZA = require(path.join(ROOT, "js", "audio.js"));
const W = global.window;

const liste = new Map();   /* schluessel -> { text, stimme } */
let quellen = 0;
function add(text, stimme) {
  if (!text || typeof text !== "string") return;
  if (!/[a-zàâäçéèêëîïôöùûüÿœ]/i.test(text)) return;
  quellen++;
  for (const s of ZA.saetze(text)) {
    const st = stimme === "m" ? "m" : "f";
    const k = ZA.schluessel(s, st);
    const alt = liste.get(k);
    if (alt) {
      if (ZA.norm(alt.text) !== ZA.norm(s) || alt.stimme !== st) throw new Error("Hash-Kollision: " + alt.text + " / " + s);
      continue;
    }
    liste.set(k, { k, text: s, stimme: st });
  }
}

const vocab = [].concat(W.VOCAB1 || [], W.VOCAB2 || [], W.VOCAB3 || [], W.VOCAB4 || []);
vocab.forEach(v => { add(v.fr); add(v.ex); add(v.fem); });

const PRON_RAW = ["je", "tu", "il", "nous", "vous", "ils"];
const elide = (p, form) => (p === "je" && /^[aeiouéèêh]/i.test(form)) ? "j'" : p + " ";
const TENSES = ["present", "imparfait", "futur", "cond", "subj", "passeSimple"];
[].concat(W.VERBS1 || [], W.VERBS2 || []).forEach(v => {
  add(v.inf); add(v.pp);
  TENSES.forEach(t => {
    const forms = v[t]; if (!forms) return;
    forms.forEach((f, i) => { if (f) add(elide(PRON_RAW[i], f) + f); });
    add(PRON_RAW.map((p, k) => forms[k] ? elide(PRON_RAW[k], forms[k]) + forms[k] : "").filter(Boolean).join(", "));
  });
});

[].concat(W.GRAMMAR1 || [], W.GRAMMAR2 || [], W.GRAMMAR3 || []).forEach(g => {
  (g.examples || []).forEach(e => add(e.fr));
  (g.exercises || []).forEach(e => (e.a || []).forEach(a => add(a)));
});

(W.TEXTS || []).forEach(t => {
  (t.body || []).forEach(p => add(p));
  (t.gloss || []).forEach(g => add(g.fr));
});

(W.LISTENING || []).forEach(d => d.lines.forEach(l => add(l.fr, ZA.sprecherMann(l.sp) ? "m" : "f")));

(W.ROLEPLAYS || []).forEach(r => {
  const frau = ZA.rolleFrau(r.partnerRole);
  (r.steps || []).forEach(s => {
    add(s.partner && s.partner.fr, frau ? "f" : "m");
    (s.suggestions || []).forEach(x => add(x));
  });
  (r.vocabHelp || []).forEach(v => add(v.fr));
});

(W.PHRASES || []).forEach(p => { add(p.right); add(p.fr); });

/* feste Saetze aus Einstellungen und Entwicklermodus */
["Bonjour, je m'appelle Zsuzsi. On commence ?",
 "Bonjour ! Je voudrais un croissant et un café, s'il vous plaît. Merci beaucoup, bonne journée !",
 "Bonsoir ! Vous avez choisi ?", "Oui, je voudrais le plat du jour, s'il vous plaît.", "Très bien. Et comme boisson ?",
 "Samedi dernier, je me suis levée très tôt. Il était sept heures et demie et il faisait encore un peu froid.",
 "Ma voisine Claire m'a proposé de l'accompagner au marché. Nous avons acheté des légumes, du fromage et des fleurs.",
 "Ensuite, nous avons bu un café en terrasse et nous avons parlé de nos projets pour les vacances.",
 "Je voudrais le plat du jour, s'il vous plaît."].forEach(s => add(s));

const out = Array.from(liste.values());
process.stderr.write(out.length + " Sätze aus " + quellen + " Quellen · männlich: " +
  out.filter(x => x.stimme === "m").length + " · Zeichen: " + out.reduce((n, x) => n + x.text.length, 0) + "\n");
process.stdout.write(JSON.stringify(out));
