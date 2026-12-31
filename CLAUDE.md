# Mein Gehalt – Arbeitsanweisung

Eigentümer hat keine Programmierkenntnisse: Deutsch, einfache Worte, ein Schritt nach dem anderen.

- Stand: Version 1.3.2 (Update-Fenster mit Fuchs, „Weiterleiten“, einheitliches Impressum), veröffentlicht am 31.12.2026. Umzugsversion 1.2.3 vom Eigentümer bestätigt (Dezember 2026). Umzug von ChatGPT erledigt; die alte ChatGPT-Seite wird nicht mehr gepflegt.
- Zertifikat, Dateien und erzwungenes HTTPS live geprüft. Keine offenen Punkte.
- Offline-App (PWA) für eine persönliche Gehaltschronik. Technik und Datenformat: `README.md`.
- Adresse: https://gehalt.fuchs-boule.de (GitHub Pages, Zweig `gh-pages`; Quellcode im Zweig `main`).
- Dieses Repository ist ÖFFENTLICH. Niemals Gehaltsdaten, Sicherungsdateien, Bildschirmfotos mit Zahlen oder persönliche Angaben einchecken. Tests nur mit erfundenen Zahlen.
- Die Daten liegen nur auf dem Gerät des Eigentümers (localStorage-Schlüssel `mein-gehalt:local:v2`) und in seiner Sicherungsdatei. Schlüssel und Formate nie ohne Migration ändern.
- Nur gewünschte Änderungen umsetzen, Aussehen und Funktionen sonst beibehalten.

## Update (nur nach Go des Eigentümers)
1. Ändern, dann die Version an drei Stellen erhöhen: `dist/app-v2.js`, `dist/index.html`, `dist/sw.js`. Oben in `dist/neuigkeiten.js` eintragen, was neu ist (nach dem Gleichheitszeichen reines JSON, Aufbau nie ändern). README ergänzen.
2. `python3 scripts/create-project-snapshot.py`
3. `node tests/test.js <dist der vorigen Version>` (vorige Version: Zweig `gh-pages`).
4. Auf `main` committen und pushen, dann `scripts/veroeffentlichen.sh`.
5. Dateien unter der Adresse mit `dist/` vergleichen. `CNAME` und `.nojekyll` nie löschen.
6. Eigentümer: App öffnen, im Fuchs-Fenster „Jetzt aktualisieren“ tippen. Vorher Sicherung exportieren lassen.
7. Danach auch die Übersicht `Fuchs_Apps_Uebersicht.txt` (alle fünf Apps, ohne Schlüssel und PIN) erneuern und mitschicken: Versionen, Offenes, was zu tun ist. Alle Textdateien müssen auch nach einem Jahr ohne Vorwissen reichen (Wunsch des Eigentümers, 31.12.2026).

## Gut zu wissen
- Gemeinsam in allen Fuchs-Apps (Wunsch des Eigentümers, 31.12.2026): großes Update-Fenster, unten Impressum, Datenschutz und rechts daneben „Weiterleiten“ (WhatsApp, E-Mail; nur Text und Link, nie Daten).
  `fuchsfenster.js`, `fuchsfenster.css` und `fuchs.webp` sind in Rechne wie ein Fuchs, Mein Gehalt, Freischaltwerkzeug und Boule Arena (`src/`) dieselben Dateien, die Spielanalyse hat eine eigene Fassung in `pwa.js` und `zentrale.js`. Änderungen überall übernehmen.
  Das Impressum ist in allen fünf Apps wortgleich, der Datenschutz je App angepasst.
- Impressum und Datenschutz stehen in `dist/index.html` (Fenster `imprintDialog`, `privacyDialog`, Links in der Fußzeile). Der Satz „ersetzt keine Lohnabrechnung …“ steht in der Fußzeile.
- DNS bei Febas: `gehalt` CNAME `fuchs009.github.io`, TTL 3600. Andere Einträge dort nie ändern. „Enforce HTTPS“ ist bei GitHub eingeschaltet.
- Der Eigentümer nutzt die App auf einem Android-Handy; iPhone/iPad ist nicht getestet.
- Die App hat keine PIN; der Eigentümer weiß das und kann sie sich bei Bedarf wünschen.
- Für Änderungen an der App ist seine Sicherungsdatei nicht nötig. Schickt er sie trotzdem, nur im Scratchpad verwenden.
