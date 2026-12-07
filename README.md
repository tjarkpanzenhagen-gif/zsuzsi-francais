# Zsuzsi — Französisch bis zum Studium

Eine Lernwebsite, die von A2 zu sicherem B1 mit B2-Anteilen führt. Kein Konto, keine
Kosten, keine Abhängigkeit von einem Server: alles läuft im Browser, der Fortschritt
liegt in `localStorage`.

## Was sie kann

- **Einstufungstest** (22 Aufgaben, aufsteigend) und daraus ein persönlicher Lernplan
- **Tagesplan**, der sich jeden Tag neu baut: die schwächsten Kompetenzen zuerst,
  Wortschatz fest eingeplant, nie nur Vokabeln
- **952 Vokabeln** mit Artikel, Plural, weiblicher Form, Beispielsatz und Fallenhinweis
- **28 Grammatiklektionen** mit Erklärung, Tabellen, Stolpersteinen und 336 Übungen
- **64 Verben** in sechs Zeiten inklusive passé simple
- **18 Lesetexte**, **19 Hördialoge**, **16 Rollenspiele**, **123 Tipp- und Fehlerkarten**
- **Schreibtraining** mit buchstabengenauer Rückmeldung zu Akzenten und Rechtschreibung
- **Eigene Vokabelliste**, Wiederholungssystem nach SM-2, Streak, Fortschrittsseite
- Sprachausgabe über die Claude-Stimme oder die des Browsers; Mikrofon und freier
  KI-Gesprächspartner, wo die Umgebung sie anbietet — sonst blendet die App sie aus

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
