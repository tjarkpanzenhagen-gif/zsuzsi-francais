# Zsuzsi — Französisch bis zum Studium

Eine Lernwebsite, die von A2 zu sicherem B1 mit B2-Anteilen führt. Kein Konto, keine
Kosten, keine Abhängigkeit von einem Server: alles läuft im Browser, der Fortschritt
liegt in `localStorage`.

## Was sie kann

- **Einstufungstest** (22 Aufgaben, aufsteigend) und daraus ein persönlicher Lernplan
- **Tagesplan**, der sich jeden Tag neu baut: die schwächsten Kompetenzen zuerst,
  Wortschatz fest eingeplant, nie nur Vokabeln
- **953 Vokabeln** mit Artikel, Plural, weiblicher Form, Beispielsatz und Fallenhinweis
- **28 Grammatiklektionen** mit Erklärung, Tabellen, Stolpersteinen und 336 Übungen
- **64 Verben** in sechs Zeiten inklusive passé simple
- **18 Lesetexte**, **19 Hördialoge**, **16 Rollenspiele**, **123 Tipp- und Fehlerkarten**
- **Schreibtraining** mit Offline-Prüfung: fehlende oder falsche Akzente, œ, Großschreibung
  am Satzanfang, klein geschriebene Wochentage und Monate, Apostroph-Pflicht (je ai → j'ai),
  à le / de le → au / du und das Satzzeichen am Ende. Fehler werden im Text markiert und lassen
  sich mit einem Tipp übernehmen. Getestet: 0 Fehlalarme auf 2172 App-Sätzen.
- **Eigene Vokabelliste**, Wiederholungssystem nach SM-2, Streak, Fortschrittsseite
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
js/ui.js          Bausteine, Maskottchen, Übungsmotor
js/views1.js      Start, Vokabeln, eigene Liste, Grammatik, Konjugation
js/views2.js      Lesen, Hören, Sprechen, Schreiben, Tipps, Fortschritt, Einstellungen
js/app.js         Einstufung, Navigation, Start
data/*.js         Lerninhalte, je Datei ein `window.X = [...]`
```

Kein Build, keine Abhängigkeiten. Lokal starten:

```bash
python3 -m http.server 8000
```

## Lizenz

Privates Lernprojekt.

## Als App installieren

Die Seite ist eine PWA. Auf dem Desktop (Chrome, Edge) und auf Android erscheint
in den Einstellungen der Knopf „Auf den Startbildschirm legen“; auf dem iPhone
geht es über Teilen → „Zum Home-Bildschirm“.

Danach läuft Zsuzsi als eigene App mit eigenem Symbol, ohne Browserleiste und
**vollständig offline** – alle Lektionen liegen über einen Service Worker auf
dem Gerät.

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
