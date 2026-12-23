# Zsuzsi — Französisch bis zum Studium

Eine Lernwebsite für Klara, die von A2 zu sicherem B1 mit B2-Anteilen führt. Kein Konto,
keine Kosten: alles läuft im Browser, der Fortschritt liegt in `localStorage` und wird
zusätzlich in der Cloud gesichert, damit iPhone, iPad und Computer denselben Stand haben.

## Was sie kann

- **Einstufungstest** (22 Aufgaben, aufsteigend) und daraus ein persönlicher Lernplan
- **Tagesplan**, der sich jeden Tag neu baut: die schwächsten Kompetenzen zuerst,
  Wortschatz fest eingeplant, nie nur Vokabeln
- **1189 Vokabeln** (neu: Feste & Traditionen, Behörden & Papierkram, Haushalt, Küche & Kochen, Umgangssprache, Mit Zsuzsi) mit Artikel, Plural, weiblicher Form, Beispielsatz und Fallenhinweis
- **28 Grammatiklektionen** mit Erklärung, Tabellen, Stolpersteinen und 336 Übungen
- **64 Verben** in sechs Zeiten inklusive passé simple
- **18 Lesetexte**, **30 Hördialoge**, **22 Rollenspiele**, **123 Tipp- und Fehlerkarten**
- **Trialoge**: Hördialoge und Rollenspiele mit drei Personen. Jede Person bekommt eine eigene Stimme
  (mehrere französische Stimmen des Geräts, sonst höher/tiefer). Bei Rollenspiel-Trialogen spricht die
  App die beiden anderen, du bist die dritte Person.
- **Mitspielen** bei jedem Hördialog: eine Rolle wählen, die App spricht die anderen, du sagst deine
  Sätze selbst (Deutsch als Stichwort) und vergleichst mit dem Original
- **Schreibtraining mit kompletter Korrektur**: Der ganze Text wird korrigiert und als
  richtige Fassung gezeigt (Änderungen grün), mit Erklärung jeder Änderung auf Deutsch und
  „In mein Textfeld übernehmen“. Grammatik, Angleichung und Verwechslungen prüft der freie
  Dienst LanguageTool (kostenlos, ohne Anmeldung); ohne Internet bleibt die eigene Prüfung: fehlende oder falsche Akzente, œ, Großschreibung
  am Satzanfang, klein geschriebene Wochentage und Monate, Apostroph-Pflicht (je ai → j'ai),
  à le / de le → au / du und das Satzzeichen am Ende. Fehler werden im Text markiert und lassen
  sich mit einem Tipp übernehmen. Angefangene und fertige Texte bleiben nur auf dem
  Gerät und lassen sich weiterschreiben; abgeglichen werden bloß Datum und Wortzahl.
- **Wörter antippen**: in Lesetexten und Hördialogen jedes Wort antippen, Bedeutung und Aussprache
  sehen und mit „Auf meinen Stapel“ zum Lernen vormerken
- **Eigene Vokabelliste**, Wiederholungssystem nach SM-2, Fortschrittsseite
- **Üben**: Hören, Lesen, Sprechen, Schreiben, Konjugation, eigene Wörter und Tipps auf einer Seite
- **Zsuzsi füttern statt Streak**: Tagesziel geschafft → ein Leckerli, das Klara Zsuzsi selbst
  gibt. Extra-Leckerli fürs doppelte und dreifache Tagesziel, die komplette Einheit und jede
  volle Woche (höchstens drei am Tag). Am 3. und 7. Tag am Stück und danach jede volle Woche
  ein Notfall-Leckerli in der Vorratsdose (höchstens drei), das verpasste Tage von allein überbrückt.
  **Nachholen:** Ein oder zwei verpasste Tage lassen sich am Tag danach (oder dem Tag darauf)
  nachholen – erst das Tagesziel, dann je verpasstem Tag ein halbes Tagesziel mehr; die Reihe
  bleibt dann ganz. Alles auf einen Blick in „Zsuzsis Ecke“ (Napf auf der Startseite antippen).
- **Zsuzsis Garderobe & Salon**: Zsuzsi in ganzer Figur, gezeichnet nach der echten Zsuzsi
  (kleiner Blenheim-Cavalier: dunkles Kastanienrot, Sommersprossen, weißer Schwanzpuschel).
  73 Sachen auf elf Plätzen, frei kombinierbar: Frisuren (Löckchen, Zöpfchen, Dutt, Sommerschnitt,
  Pudel-Pompons, Föhnwelle, Irokese), Strähnchen, Fellfarben, Kopf, Ohr, Augen, Hals, Kleidung,
  Pfoten, Begleiter und Orte (Eiffelturm, Côte d'Azur, Montmartre, Bibliothek, Hörsaal …).
  Die meisten werden mit Leckerli frei, manche nur mit Lernerfolgen (gelesene Texte, sichere
  Wörter, Grammatik, Rekord-Reihe, Lerntage im Winter). Jede Sache hat ihren französischen Namen,
  ein Satz beschreibt Zsuzsis Look auf Französisch (zum Anhören) und Deutsch. Dazu Salon-Szenen
  mit Schere und Schaum, Kraulen per Tipp, „Überrasch mich“, drei Lieblings-Looks und ein Foto
  zum Teilen. Zeichnungen in `js/zsuzsi-art.js`, Garderobe in `js/garderobe.js`.
- **Zehn Designs** zum Umschalten in den Einstellungen (Salbei, Lavendel, Rosé, Côte d'Azur,
  Croissant, Papier, Paris la nuit, Bordeaux …)
- **Vorlesen** mit der besten französischen Stimme des Geräts (natürliche Stimmen vor
  Roboterstimmen), langsames Tempo auf Knopfdruck, Tempo einstellbar
- **Mikrofon** über die kostenlose Spracherkennung des Browsers (Chrome, Edge, Safari):
  Antworten im Gespräch einsprechen und **Nachsprechen** mit Verständlichkeitswert und
  Markierung der Wörter, die nicht angekommen sind
- Freier KI-Gesprächspartner nur in der Claude-Artefakt-Fassung; auf der Website fällt er
  weg, weil er laufend Geld kosten würde

## Aufbau

```
index.html        Einstiegspunkt, lädt Daten und Module in fester Reihenfolge
css/app.css       Gestaltung, Farbtokens für hell und dunkel
js/core.js        Speicher, Wiederholungssystem, Antwortprüfung, Sprachausgabe, Tagesplan
js/ui.js          Bausteine, Maskottchen (mit Zsuzsis Sachen), Übungsmotor
js/zsuzsi-art.js  Zsuzsi als SVG: Kopf, ganze Figur, Fell, Frisuren, Sachen, Orte
js/futter.js      Napf, Füttern, Extra-Leckerli, Nachholen, Zsuzsis Ecke
js/garderobe.js   Garderobe & Salon, Lieblings-Looks, Foto
js/merge.js       zwei Lernstände ohne Verlust zusammenführen (Browser; auf dem Server nur für alte Codes)
js/sync.js        Abgleich zwischen Geräten per Code: verschlüsseln, zusammenführen, Umzug alter Codes
api/sync.js       Vercel-Funktion: speichert den verschlüsselten Stand in einem privaten Vercel-Blob-Speicher
js/woerterbuch.js Nachschlagen in Texten: Grundform, Verbform, Bedeutung, Wort vormerken
js/korrektur.js   Textkorrektur fürs Schreibtraining (eigene Prüfung und LanguageTool)
js/views1.js      Start, Üben, Vokabeln, eigene Liste, Grammatik, Konjugation
js/views2.js      Lesen, Hören, Sprechen, Schreiben, Tipps, Fortschritt, Einstellungen
js/app.js         Einstufung, Navigation, Start
js/dev.js         Entwicklermodus
sw.js             Offline-Speicher und Erinnerungen
data/*.js         Lerninhalte, je Datei ein `window.X = [...]`
test/app.test.js  prüft Inhalte und Lernlogik
test/sync.test.js prüft Codes, Verschlüsselung, Umzug und Zusammenführen gegen die echte Funktion
```

Kein Build. Die einzige Abhängigkeit ist `@vercel/blob` für die Abgleich-Funktion. Lokal starten:

```bash
python3 -m http.server 8000
```

Tests (ohne Installation, Node ab Version 20):

```bash
node --test
```

Neue Dateien in `index.html` **und** in der Liste `ASSETS` in `sw.js` eintragen; der Test meldet,
wenn eine fehlt.

## Lizenz

Privates Lernprojekt.

## Als App installieren

Die Seite ist eine PWA. Auf dem Desktop (Chrome, Edge) und auf Android erscheint
in den Einstellungen der Knopf „Auf den Startbildschirm legen“; auf dem iPhone
geht es über Teilen → „Zum Home-Bildschirm“.

Danach läuft Zsuzsi als eigene App mit eigenem Symbol, ohne Browserleiste und
**vollständig offline** – alle Lektionen liegen über einen Service Worker auf
dem Gerät. Die App startet sofort aus diesem Speicher und sucht im Hintergrund nach
Änderungen. Gibt es welche, erscheint „Zsuzsi hat etwas Neues gelernt“ mit „Neu laden“.
Unter `localhost` ist der Speicher abgeschaltet; zum Ausprobieren `127.0.0.1` benutzen.

## Erinnerungen

In den Einstellungen lässt sich eine Uhrzeit festlegen (Standard 20:00).
Gemeldet wird nur, wenn an dem Tag noch nicht geübt wurde.

- **Installierte App unter Chrome/Edge:** die Erinnerung kommt über
  Periodic Background Sync auch ohne geöffnete App.
- **Nur im Browsertab:** die Erinnerung kommt, solange der Tab offen ist.
- **iPhone:** eine Website kann dort nicht von allein erinnern. Die App auf den
  Home-Bildschirm legen und zusätzlich eine Erinnerung im Handy eintragen.

## Entwicklermodus

Versteckt, taucht in keiner Navigation auf. Öffnen:

- im Browser: `#dev` an die Adresse hängen, z. B. `https://zsuzsi-francais.vercel.app/#dev`
- in der installierten App (ohne Adresszeile): **7× schnell auf das Zsuzsi-Logo** oben links tippen

Solange er an ist, steht oben ein **DEV**-Schild. **Beenden** schaltet ihn ab.

Enthält: Gerätedaten und Offline-Status, alle französischen Stimmen mit Probehören
und fester Auswahl, Vorlese-Protokoll mit Tempo und Dauer, Mikrofon-Test mit Live-Protokoll,
Nachsprech-Test, KI-Status, Schreibprüfung zum Ausprobieren, Testbenachrichtigung,
Fehlerprotokoll und **Diagnose kopieren** (zum Einfügen in einen Chat).

## Abgleich zwischen Geräten (iPhone, iPad, Computer)

Nach der Einstufung legt die App automatisch einen Code an (z. B. `lusab-babad-gutih-tugad-mudof`)
und sichert den Stand in der Cloud. Auf einem weiteren Gerät: Einstellungen →
„Auf all deinen Geräten“ → „Mit Code verbinden“ – oder den Link aus „Link schicken“ öffnen.
Beim Abgleich wird nie etwas überschrieben: Vokabeln, Lerntage, Leckerli, Texte und
Grammatik beider Geräte werden zusammengeführt (`js/merge.js`).

**Schutz:** Ein Code hat 80 Bit Zufall und lässt sich nicht durchprobieren. Aus ihm entstehen auf dem
Gerät per HKDF zwei getrennte Werte: die Kennung, unter der der Stand liegt, und der Schlüssel, mit dem er
verschlüsselt wird (AES-GCM). Der Server bekommt nur die Kennung und kann nichts lesen. Deshalb führt das
Gerät die Stände zusammen; der Server schreibt nur, wenn die mitgeschickte ETag noch stimmt, sonst schickt
er den neueren Stand zurück und das Gerät versucht es damit noch einmal. Wer den Code hat, hat den Lernstand.
Sind alle Geräte und der Code weg, ist auch die Sicherung nicht mehr zu öffnen.

**Alte Codes** (`soleil-chat-pomme-123`) hatten nur rund 28 Bit, und ihr Stand liegt unverschlüsselt. Der Umzug
läuft von allein:

1. Das erste Gerät mit der neuen Fassung übernimmt den alten Stand, hinterlegt beim alten Code einen neuen und
   sichert ab dann verschlüsselt.
2. Jedes weitere Gerät findet beim nächsten Start den neuen Code und bringt seinen Fortschritt mit. Bis dahin
   kann es unter dem alten Code weiter sichern, sieht aber noch nicht, was die anderen inzwischen gelernt haben.
3. Zeigen alle Geräte denselben neuen Code: Einstellungen → „Auf all deinen Geräten“ → **Alten Code löschen**.

Erst Schritt 3 schließt die Lücke, denn bis dahin führt der alte Code zum neuen. Ein vergessenes Gerät verliert
danach nichts, es braucht dann nur den neuen Code. Der gelöschte Stand liegt noch 30 Tage im Blob-Speicher unter
`sync/papierkorb/`, nur über das Vercel-Dashboard erreichbar, und verschwindet dann von selbst. Besteht der Verdacht, dass jemand den alten Code kannte:
auf einem Gerät „Dieses Gerät trennen“, dann „Sichern und Code erstellen“, und die anderen mit dem neuen Code verbinden.

**Einmalige Einrichtung in Vercel** (sonst bleibt alles nur auf dem jeweiligen Gerät):

1. Vercel → Projekt `zsuzsi-francais` → **Storage** → **Create Database** → **Blob**
2. Name z. B. `zsuzsi-fortschritt`, Zugriff **Private**, Region Frankfurt → **Create**
3. Mit dem Projekt verbinden (Häkchen bei Production und Preview) → **Connect**
4. **Deployments** → beim obersten Eintrag „…“ → **Redeploy**

Kostet nichts: Der Hobby-Plan enthält genug Speicher und Zugriffe.

**Anfragen begrenzen** (vor dem Deploy der neuen Codes anlegen: Bis zum Löschen führt ein erratener alter Code
auch zum neuen): Das geht nur in der Vercel-Firewall, nicht in
`vercel.json`. Der Hobby-Plan enthält eine solche Regel je Projekt. Vercel → Projekt → **Firewall** → neue Regel:
Pfad gleich `/api/sync`, Aktion **Rate Limit**, 120 Anfragen in 600 Sekunden je IP. Oder im verknüpften Projekt:

```bash
vercel firewall rules add "Abgleich begrenzen" --condition '{"type":"path","op":"eq","value":"/api/sync"}' --action rate_limit --rate-limit-window 600 --rate-limit-requests 120 --rate-limit-keys ip --yes
vercel firewall publish
```

Normaler Betrieb bleibt weit darunter (ein Gerät sichert beim Lernen etwa alle 90 Sekunden). Wird die Grenze
doch erreicht, wartet die App und holt den Abgleich nach.
