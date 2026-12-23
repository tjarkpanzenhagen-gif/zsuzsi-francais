window.GRAMMAR3 = [
{id:"g13", title:"Der subjonctif présent: Bildung und Auslöser", lvl:"B1", area:"Modi",
 summary:"Du bildest den subjonctif sicher und erkennst, welche Ausdrücke ihn verlangen.",
 explain:[
  "Der subjonctif ist kein Zeit-, sondern ein Modusproblem. Er steht fast immer im Nebensatz nach que und drückt aus, dass etwas gewollt, gefühlt, bezweifelt oder nur möglich ist. Was dagegen als Tatsache gilt, steht im indicatif.",
  "Die Bildung ist regelmäßiger, als sie aussieht. Nimm die 3. Person Plural im Präsens, streiche die Endung -ent und hänge an: -e, -es, -e, -ions, -iez, -ent. Aus ils parlent wird que je parle, aus ils finissent wird que je finisse, aus ils prennent wird que je prenne.",
  "Die Formen für nous und vous sind mit dem imparfait identisch: que nous prenions, que vous preniez. Genau dort vergessen Lernende das i am häufigsten.",
  "Nur eine Handvoll Verben ist wirklich unregelmäßig. Diese lernst du als Block: être, avoir, aller, faire, pouvoir, savoir, vouloir, falloir, valoir.",
  "Entscheidend ist die Liste der Auslöser. Wille, Gefühl, Zweifel, Notwendigkeit und bestimmte Konjunktionen verlangen den subjonctif. Meinung und Sicherheit verlangen den indicatif."
 ],
 tables:[
  {caption:"Regelmäßige Bildung", head:["Person","parler","finir","prendre"],
   rows:[["que je","parle","finisse","prenne"],["que tu","parles","finisses","prennes"],["qu'il / elle","parle","finisse","prenne"],
         ["que nous","parlions","finissions","prenions"],["que vous","parliez","finissiez","preniez"],["qu'ils / elles","parlent","finissent","prennent"]]},
  {caption:"Die unregelmäßigen Formen", head:["Verb","que je","que nous","qu'ils"],
   rows:[["être","sois","soyons","soient"],["avoir","aie","ayons","aient"],["aller","aille","allions","aillent"],
         ["faire","fasse","fassions","fassent"],["pouvoir","puisse","puissions","puissent"],["savoir","sache","sachions","sachent"],
         ["vouloir","veuille","voulions","veuillent"],["falloir","(qu'il) faille","–","–"]]},
  {caption:"Subjonctif oder indicatif?", head:["subjonctif","indicatif"],
   rows:[["il faut que, vouloir que, souhaiter que","espérer que"],["être content que, avoir peur que, regretter que","penser que, croire que (bejaht)"],
         ["douter que, ne pas penser que","il est certain que, il est évident que"],["bien que, quoique, pour que, afin que","parce que, puisque"],
         ["avant que, jusqu'à ce que, à condition que","après que, depuis que"],["il est important que, il est possible que","il est probable que"]]}
 ],
 examples:[
  {fr:"Il faut que tu fasses tes devoirs avant le dîner.", de:"Du musst deine Hausaufgaben vor dem Abendessen machen.", note:"il faut que ist der häufigste Auslöser überhaupt."},
  {fr:"Je veux que vous soyez à l'heure demain.", de:"Ich will, dass ihr morgen pünktlich seid.", note:"vouloir que verlangt immer den subjonctif."},
  {fr:"J'espère que tu viendras.", de:"Ich hoffe, dass du kommst.", note:"espérer ist die große Ausnahme: indicatif."},
  {fr:"Bien qu'elle soit fatiguée, elle continue à travailler.", de:"Obwohl sie müde ist, arbeitet sie weiter."},
  {fr:"Je ne pense pas qu'il ait raison.", de:"Ich glaube nicht, dass er recht hat.", note:"Verneint und als Frage kippt penser in den subjonctif."},
  {fr:"Nous partirons avant qu'il ne pleuve.", de:"Wir fahren los, bevor es regnet.", note:"Das ne nach avant que ist stilistisch und bedeutet keine Verneinung."},
  {fr:"Il est important que nous prenions une décision aujourd'hui.", de:"Es ist wichtig, dass wir heute eine Entscheidung treffen.", note:"nous prenions: das i gehört dazu."}
 ],
 pitfalls:[
  "Wenn beide Satzteile dasselbe Subjekt haben, steht im Französischen meist ein Infinitiv statt que: Je veux partir, nicht Je veux que je parte.",
  "espérer que verlangt den indicatif, obwohl hoffen im Deutschen genauso klingt wie wünschen.",
  "Bei nous und vous geht das i verloren, wenn man zu schnell schreibt: que nous fassions, nicht que nous fassons.",
  "après que steht traditionell mit dem indicatif, avant que mit dem subjonctif. Diese beiden werden am häufigsten verwechselt."
 ],
 exercises:[
  {type:"fill", q:"Il faut que tu ___ (être) plus patient.", a:["sois"], hint:"unregelmäßig", why:"être im subjonctif: que je sois, que tu sois, qu'il soit."},
  {type:"fill", q:"Je veux que vous ___ (venir) avec nous.", a:["veniez"], hint:"ils viennent, aber vous wie im imparfait", why:"vous-Form des subjonctif ist mit dem imparfait identisch: que vous veniez."},
  {type:"choice", q:"J'espère qu'il ___ demain.", options:["vient","vienne","viendrait"], a:["vient"], hint:"Welcher Modus nach espérer?", why:"espérer que verlangt den indicatif, anders als souhaiter que."},
  {type:"fill", q:"Bien qu'elle ___ (avoir) peu de temps, elle nous aide.", a:["ait"], hint:"avoir, 3. Person Singular", why:"bien que verlangt den subjonctif: qu'elle ait."},
  {type:"choice", q:"Il est certain qu'elle ___ raison.", options:["a","ait","aurait"], a:["a"], hint:"Sicherheit oder Zweifel?", why:"Ausdrücke der Sicherheit stehen mit dem indicatif."},
  {type:"fill", q:"Nous resterons jusqu'à ce que le train ___ (partir).", a:["parte"], hint:"3. Person Plural: ils partent", why:"jusqu'à ce que verlangt den subjonctif: qu'il parte."},
  {type:"fill", q:"Il faut que nous ___ (prendre) une décision.", a:["prenions"], hint:"Das i nicht vergessen.", why:"que nous prenions, mit i wie im imparfait."},
  {type:"translate", q:"Ich möchte, dass du mehr liest.", a:["Je voudrais que tu lises davantage.","Je voudrais que tu lises plus.","J'aimerais que tu lises davantage.","J'aimerais que tu lises plus."], hint:"lire im subjonctif: ils lisent", why:"vouloir que und aimer que verlangen den subjonctif: que tu lises."},
  {type:"choice", q:"Je ne crois pas qu'il ___ la vérité.", options:["dit","dise","dirait"], a:["dise"], hint:"Verneintes croire", why:"Verneintes croire que oder penser que kippt in den subjonctif."},
  {type:"transform", q:"Setze in den subjonctif: Il est possible que nous (faire) une erreur.", a:["Il est possible que nous fassions une erreur."], hint:"faire: que je fasse", why:"il est possible que verlangt den subjonctif: que nous fassions."},
  {type:"translate", q:"Obwohl er jung ist, kennt er die Stadt gut.", a:["Bien qu'il soit jeune, il connaît bien la ville.","Quoiqu'il soit jeune, il connaît bien la ville."], hint:"bien que + subjonctif", why:"Nach bien que und quoique steht immer der subjonctif."},
  {type:"translate", q:"Es ist wichtig, dass ihr pünktlich seid.", a:["Il est important que vous soyez à l'heure.","Il est important que vous soyez ponctuels.","C'est important que vous soyez à l'heure."], hint:"être, vous-Form", why:"il est important que verlangt den subjonctif: que vous soyez."}
 ]},

{id:"g14", title:"Der Imperativ und höfliche Aufforderungen", lvl:"A2", area:"Modi",
 summary:"Du forderst jemanden auf, etwas zu tun, und kannst das vom Befehl bis zur höflichen Bitte abstufen.",
 explain:[
  "Der Imperativ hat nur drei Formen: die von tu, nous und vous. Das Subjektpronomen fällt weg. Aus tu écoutes wird écoute, aus nous écoutons wird écoutons, aus vous écoutez wird écoutez.",
  "Bei den Verben auf -er fällt in der tu-Form das s weg: parle, mange, va. Eine Ausnahme gibt es vor y und en, wo das s aus Klanggründen zurückkommt: vas-y, manges-en.",
  "Vier Verben haben eigene Imperativformen: être (sois, soyons, soyez), avoir (aie, ayons, ayez), savoir (sache, sachons, sachez) und vouloir (veuille, veuillez), das fast nur in der Höflichkeitsformel veuillez vorkommt.",
  "Pronomen wandern: Im bejahten Satz stehen sie hinter dem Verb, mit Bindestrich, und me und te werden zu moi und toi. Im verneinten Satz stehen sie wieder vor dem Verb und behalten ihre normale Form.",
  "Im Alltag klingt der nackte Imperativ oft schroff. Höflicher sind Pourriez-vous ..., Vous pourriez ... oder Veuillez ... Und in Rezepten, Anleitungen und Prüfungsaufgaben steht statt des Imperativs der Infinitiv: Mélanger les œufs. Lies das in einer Klausuraufgabe als Anweisung an dich."
 ],
 tables:[
  {caption:"Die drei Formen", head:["Verb","tu","nous","vous"],
   rows:[["parler","parle","parlons","parlez"],["finir","finis","finissons","finissez"],["attendre","attends","attendons","attendez"],
         ["aller","va","allons","allez"],["faire","fais","faisons","faites"],["être","sois","soyons","soyez"],["avoir","aie","ayons","ayez"],["savoir","sache","sachons","sachez"]]},
  {caption:"Pronomen im Imperativ", head:["bejaht","verneint"],
   rows:[["Donne-moi le livre.","Ne me donne pas le livre."],["Lève-toi !","Ne te lève pas !"],["Dis-le-lui.","Ne le lui dis pas."],["Prends-en.","N'en prends pas."],["Vas-y !","N'y va pas !"]]},
  {caption:"Von schroff bis höflich", head:["Form","Beispiel"],
   rows:[["Imperativ","Ouvrez la fenêtre."],["Imperativ mit bitte","Ouvrez la fenêtre, s'il vous plaît."],["Frage im conditionnel","Pourriez-vous ouvrir la fenêtre ?"],["Formel","Veuillez ouvrir la fenêtre."],["Infinitiv in Anleitungen","Ouvrir la fenêtre pendant dix minutes."]]}
 ],
 examples:[
  {fr:"Écoute-moi bien, c'est important.", de:"Hör mir gut zu, das ist wichtig.", note:"me wird im bejahten Imperativ zu moi."},
  {fr:"Ne t'inquiète pas, tout va bien.", de:"Mach dir keine Sorgen, alles ist gut.", note:"Verneint steht das Pronomen wieder vor dem Verb."},
  {fr:"Soyez les bienvenus !", de:"Seid willkommen!", note:"être hat eigene Imperativformen."},
  {fr:"Vas-y, je t'attends.", de:"Geh schon, ich warte auf dich.", note:"Vor y kommt das s zurück: vas-y, nicht va-y."},
  {fr:"Veuillez patienter quelques instants.", de:"Bitte warten Sie einen Augenblick.", note:"Sehr förmlich, typisch am Telefon und in Ansagen."},
  {fr:"Mélanger la farine et les œufs, puis laisser reposer la pâte.", de:"Mehl und Eier vermischen, dann den Teig ruhen lassen.", note:"Rezepte und Aufgabenstellungen nutzen den Infinitiv."},
  {fr:"N'ayez pas peur de faire des fautes.", de:"Habt keine Angst, Fehler zu machen."}
 ],
 pitfalls:[
  "Das weggefallene s bei den -er-Verben wird im Französischunterricht selten betont: es heißt parle und va, nicht parles und vas.",
  "me und te werden nur im bejahten Imperativ zu moi und toi. Verneint bleiben sie me und te.",
  "Der Bindestrich im bejahten Imperativ gehört zur Rechtschreibung: donne-le-moi, nicht donne le moi.",
  "Der Infinitiv in Aufgabenstellungen ist keine Grammatikschlamperei, sondern die übliche Form. Erkenne ihn als Anweisung."
 ],
 exercises:[
  {type:"transform", q:"Bilde den Imperativ für tu: Tu fermes la porte.", a:["Ferme la porte."], hint:"Das s fällt weg.", why:"Bei -er-Verben verliert die tu-Form im Imperativ ihr s: ferme."},
  {type:"transform", q:"Bilde den Imperativ für vous: Vous êtes patients.", a:["Soyez patients."], hint:"être ist unregelmäßig.", why:"être im Imperativ: sois, soyons, soyez."},
  {type:"choice", q:"Welche Form ist richtig?", options:["Va-y !","Vas-y !","Vais-y !"], a:["Vas-y !"], hint:"Vor y kommt das s zurück.", why:"Vor y und en steht bei -er-Verben wieder ein s: vas-y, manges-en."},
  {type:"fill", q:"___-moi la vérité, s'il te plaît. (dire)", a:["Dis"], hint:"tu-Form von dire", why:"dire im Imperativ: dis, disons, dites."},
  {type:"transform", q:"Verneine: Lève-toi maintenant.", a:["Ne te lève pas maintenant."], hint:"toi wird wieder zu te.", why:"Verneint steht das Reflexivpronomen vor dem Verb und heißt wieder te."},
  {type:"translate", q:"Gib mir bitte das Buch.", a:["Donne-moi le livre, s'il te plaît.","Donnez-moi le livre, s'il vous plaît."], hint:"me wird zu moi.", why:"Im bejahten Imperativ steht das Pronomen hinter dem Verb: donne-moi."},
  {type:"choice", q:"Höflichste Variante für « Mach das Fenster auf »:", options:["Ouvre la fenêtre.","Ouvrez la fenêtre.","Pourriez-vous ouvrir la fenêtre ?"], a:["Pourriez-vous ouvrir la fenêtre ?"], hint:"conditionnel", why:"Eine Frage im conditionnel ist die höflichste der drei Formen."},
  {type:"fill", q:"___ patients, l'examen commence bientôt. (être, vous)", a:["Soyez"], hint:"unregelmäßig", why:"soyez ist die vous-Form von être im Imperativ."},
  {type:"transform", q:"Bilde den Imperativ für nous: Nous allons au cinéma.", a:["Allons au cinéma."], hint:"Pronomen weglassen.", why:"Die nous-Form des Imperativs entspricht der Präsensform ohne Pronomen: allons."},
  {type:"translate", q:"Hab keine Angst.", a:["N'aie pas peur.","N'ayez pas peur."], hint:"avoir ist unregelmäßig.", why:"avoir im Imperativ: aie, ayons, ayez. Verneint: n'aie pas."},
  {type:"choice", q:"Welche unpersönliche Form (statt des Imperativs) steht oft in Rezepten?", options:["Mélangez les œufs.","Mélanger les œufs.","Vous mélangez les œufs."], a:["Mélanger les œufs."], hint:"Anleitungen", why:"In Rezepten und Aufgabenstellungen steht der Infinitiv."},
  {type:"translate", q:"Sag es ihm nicht.", a:["Ne le lui dis pas.","Ne le lui dites pas."], hint:"Beide Pronomen vor das Verb.", why:"Verneint stehen die Pronomen vor dem Verb, direkt vor indirekt: ne le lui dis pas."}
 ]}
];
