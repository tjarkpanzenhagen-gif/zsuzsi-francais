/* node --test – prüft Inhalte und Lernlogik ohne Browser und ohne Abhängigkeiten */
const test = require("node:test"), assert = require("node:assert/strict");
const fs = require("node:fs"), path = require("node:path"), vm = require("node:vm");
const root = path.join(__dirname, "..");
const lies = f => fs.readFileSync(path.join(root, f), "utf8");
const dateien = d => fs.readdirSync(path.join(root, d)).filter(f => f.endsWith(".js")).map(f => d + "/" + f);

function app(gespeichert) {
  const speicher = gespeichert ? { "zsuzsi.v1": JSON.stringify(gespeichert) } : {};
  const w = { addEventListener() {}, dispatchEvent() {} };
  w.window = w;
  const ctx = vm.createContext({
    window: w, document: { addEventListener() {}, visibilityState: "visible" }, navigator: {},
    localStorage: { getItem: k => speicher[k] ?? null, setItem: (k, v) => { speicher[k] = v; }, removeItem: k => { delete speicher[k]; } },
    setTimeout, clearTimeout, console, URL
  });
  const laden = f => vm.runInContext(lies(f), ctx, { filename: f });
  dateien("data").forEach(laden);
  const alle = p => Object.keys(w).filter(k => new RegExp("^" + p + "\\d*$").test(k)).sort().flatMap(k => w[k]);
  w.DATA = { vocab: alle("VOCAB"), verbs: alle("VERBS"), grammar: alle("GRAMMAR"), texts: alle("TEXTS"), listening: alle("LISTENING"),
             roleplays: alle("ROLEPLAYS"), phrases: alle("PHRASES"), placement: alle("PLACEMENT") };
  ["js/merge.js", "js/core.js", "js/woerterbuch.js", "js/korrektur.js"].forEach(laden);
  w.NC.load();
  return w;
}
const w = app(), { NC, DATA, WOERTERBUCH, KORREKTUR, ZMERGE } = w;

test("index.html und sw.js laden dieselben Dateien, und alle gibt es", () => {
  const skripte = [...lies("index.html").matchAll(/<script src="([^"]+)"/g)].map(m => m[1]);
  const assets = [...lies("sw.js").match(/const ASSETS = \[([\s\S]*?)\];/)[1].matchAll(/"\.\/([^"?]*)/g)].map(m => m[1]).filter(Boolean);
  assets.forEach(f => assert.ok(fs.existsSync(path.join(root, f)), f + " fehlt"));
  assert.deepEqual(assets.filter(f => f.endsWith(".js")).sort(), skripte.slice().sort());
  assert.deepEqual(skripte.slice().sort(), dateien("data").concat(dateien("js")).sort());
});

test("Inhalte sind vollständig und lösbar", () => {
  for (const [name, liste] of Object.entries(DATA)) {
    const ids = liste.map(x => x.id || x.inf);
    assert.equal(new Set(ids).size, ids.length, "doppelte id in " + name);
  }
  DATA.vocab.forEach(v => {
    assert.ok(v.fr && v.w && v.de && v.ex && v.exDe, v.id);
    if (v.pos === "nom") assert.ok(v.g === "f" ? !/^(le|un) /.test(v.fr) : v.g === "m" && !/^(la|une) /.test(v.fr), v.id + " Artikel");
  });
  const aufgaben = [...DATA.grammar.flatMap(g => g.exercises.map(e => [g.id, e])), ...DATA.placement.map(p => [p.id, p]),
                    ...[...DATA.texts, ...DATA.listening].flatMap(t => t.questions.map(e => [t.id, e]))];
  aufgaben.forEach(([id, e]) => {
    assert.ok(e.a.length && e.a.every(Boolean), id + ": " + e.q);
    if (e.type !== "choice") return;
    assert.ok(e.a.every(a => e.options.includes(a)), id + ": " + e.q);
    assert.equal(new Set(e.options).size, e.options.length, id + ": " + e.q);
  });
  DATA.verbs.forEach(v => ["present", "imparfait", "futur", "cond", "subj", "passeSimple"].forEach(t => assert.equal(v[t].length, 6, v.inf + " " + t)));
  DATA.listening.forEach(l => l.lines.forEach(x => assert.ok(l.speakers.includes(x.sp), l.id + " " + x.sp)));
});

test("Antwortprüfung unterscheidet Artikel, Akzent und Groß-/Kleinschreibung", () => {
  const v = (u, a, o) => NC.check(u, a, o).verdict;
  assert.equal(v("la maison", ["la maison"]), "ok");
  assert.equal(v("le maison", ["la maison"]), "article");
  assert.equal(v("maison", ["la maison"]), "article");
  assert.equal(v("l’école", ["l'école"]), "ok");
  assert.equal(v("l'ecole", ["l'école"]), "accent");
  assert.equal(v("l'ecole", ["l'école"], { strict: false }), "ok");
  assert.equal(v("le chat", ["la maison"]), "no");
  assert.equal(v("", ["la maison"]), "no");
});

test("Gleichbedeutend sind nur Wörter mit gemeinsamer Bedeutung, nicht mit gemeinsamem „dass“", () => {
  const quelle = lies("js/views1.js");
  const holen = n => quelle.match(new RegExp("^function " + n + "\\(.*\\}$", "m"))[0];
  const gleich = vm.runInNewContext(holen("bedeutungen") + holen("gleichbedeutend") + "gleichbedeutend");
  const wort = fr => DATA.vocab.find(v => v.fr === fr);
  assert.ok(gleich(wort("le jour"), wort("la journée")));
  assert.ok(!gleich(wort("je pense que"), wort("je doute que")));
});

test("Wiederholungssystem: früh zählt nicht, verspätet zählt mehr, vergessen beginnt neu", () => {
  const karte = (faellig, extra) => { NC.S.srs.x = { e: 2.5, i: 10, due: NC.addDays(NC.today(), faellig), reps: 4, lapses: 0, seen: 4, last: "", ...extra }; };
  karte(5); const termin = NC.S.srs.x.due;
  NC.srs.grade("x", 4);
  assert.equal(NC.S.srs.x.i, 10); assert.equal(NC.S.srs.x.due, termin);
  karte(0); NC.srs.grade("x", 4); const puenktlich = NC.S.srs.x.i;
  karte(-10); NC.srs.grade("x", 4);
  assert.ok(NC.S.srs.x.i > puenktlich && puenktlich > 10);
  NC.srs.grade("x", 0);
  assert.equal(NC.S.srs.x.i, 0); assert.equal(NC.S.srs.x.due, NC.today()); assert.equal(NC.S.srs.x.lapses, 1);
  delete NC.S.srs.x;
});

test("Eigenes Wort wird nur einmal angelegt und bekommt Artikel und Geschlecht", () => {
  const vorher = NC.S.own.length;
  NC.wortAnlegen({ fr: "la bricole", de: "die Kleinigkeit" });
  NC.wortAnlegen({ fr: "La bricole", de: "die Kleinigkeit" });
  assert.equal(NC.S.own.length, vorher + 1);
  assert.equal(NC.S.own.at(-1).g, "f"); assert.equal(NC.S.own.at(-1).pos, "nom");
  NC.wortAnlegen({ fr: "la bricole", de: "der Klacks" });
  assert.equal(NC.S.own.length, vorher + 2, "andere Bedeutung ist ein eigener Eintrag");
  const art = (fr, de) => NC.wortAnlegen({ fr, de }).pos;
  assert.equal(art("trancher", "entscheiden"), "verbe"); assert.equal(art("morose", "trübsinnig"), "expr");
  assert.equal(WOERTERBUCH.nachschlagen("clair")[0].pos, "adj");
});

test("Alter Spielstand lädt ohne Verlust", () => {
  const alt = app({ profile: { name: "Klara", placed: true }, srs: { v1001: { e: 2.4, i: 3, due: "2026-01-01", reps: 2, lapses: 0, seen: 2, last: "2025-12-29" } }, writing: { count: 2, done: { "t:t01": { date: "2026-01-01", words: 60 } } } });
  assert.equal(alt.NC.S.srs.v1001.i, 3);
  assert.equal(alt.NC.S.writing.count, 2); assert.equal(alt.NC.S.writing.done["t:t01"].words, 60);
  assert.ok(alt.NC.buildPlan().blocks.length);
});

test("Abgleich behält Karten und Texte beider Geräte", () => {
  const stand = (id, datum) => ({ ...JSON.parse(JSON.stringify(NC.S)), srs: { [id]: { e: 2.4, i: 1, due: datum, reps: 1, lapses: 0, seen: 1, last: datum } },
                                  writing: { count: 1, done: { ["t:" + id]: { date: datum, words: 3, text: "Texte " + id } } } });
  const o = ZMERGE.merge(stand("a", "2026-01-01"), stand("b", "2026-01-02"));
  assert.deepEqual(Object.keys(o.srs).sort(), ["a", "b"]);
  assert.equal(o.writing.done["t:a"].text, "Texte a"); assert.equal(o.writing.done["t:b"].text, "Texte b");
});

test("Wörterbuch kennt Grundformen, Verbformen und fast alle Wörter der Texte", () => {
  const erste = x => WOERTERBUCH.nachschlagen(x)[0]?.fr;
  assert.equal(erste("suis"), "être");
  assert.equal(erste("s'asseyant".slice(2)), "s'asseoir");
  ["mangeons", "préfère", "comprenaient", "chevaux", "Etat"].forEach(x => assert.ok(erste(x), x));
  assert.equal(WOERTERBUCH.nachschlagen("zinzin").length, 0);
  const alle = DATA.texts.flatMap(t => t.body.flatMap(WOERTERBUCH.woerter));
  assert.ok(alle.filter(x => erste(x)).length / alle.length > .97);
});

test("Textkorrektur findet Fehler und meldet keine falschen in den eigenen Texten", () => {
  assert.equal(KORREKTUR.gesamt("je ai achete un gateau a la boulangerie").korrigiert, "J'ai acheté un gâteau a la boulangerie.");
  const falsch = DATA.vocab.map(v => v.ex).concat(DATA.texts.flatMap(t => t.body)).filter(s => /[.!?»]$/.test(s)).flatMap(s => KORREKTUR.pruefe(s).map(f => s + " → " + f.richtig));
  assert.deepEqual(falsch, []);
});
