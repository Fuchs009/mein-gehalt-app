# Mein Gehalt – Arbeitsanweisung

Eigentümer hat keine Programmierkenntnisse: Deutsch, einfache Worte, ein Schritt nach dem anderen.

- Stand: Version 1.2.3 ist live, vom Eigentümer installiert und bestätigt (Dezember 2026). Umzug von ChatGPT erledigt; die alte ChatGPT-Seite wird nicht mehr gepflegt.
- Zertifikat und Dateien live geprüft. Offen: bei GitHub unter Settings > Pages „Enforce HTTPS“ einschalten (macht der Eigentümer).
- Offline-App (PWA) für eine persönliche Gehaltschronik. Technik und Datenformat: `README.md`.
- Adresse: https://gehalt.fuchs-boule.de (GitHub Pages, Zweig `gh-pages`; Quellcode im Zweig `main`).
- Dieses Repository ist ÖFFENTLICH. Niemals Gehaltsdaten, Sicherungsdateien, Bildschirmfotos mit Zahlen oder persönliche Angaben einchecken. Tests nur mit erfundenen Zahlen.
- Die Daten liegen nur auf dem Gerät des Eigentümers (localStorage-Schlüssel `mein-gehalt:local:v2`) und in seiner Sicherungsdatei. Schlüssel und Formate nie ohne Migration ändern.
- Nur gewünschte Änderungen umsetzen, Aussehen und Funktionen sonst beibehalten.

## Update (nur nach Go des Eigentümers)
1. Ändern, dann die Version an drei Stellen erhöhen: `dist/app-v2.js`, `dist/index.html`, `dist/sw.js`. README ergänzen.
2. `python3 scripts/create-project-snapshot.py`
3. `node tests/test.js <dist der vorigen Version>` (vorige Version: Zweig `gh-pages`).
4. Auf `main` committen und pushen, dann `scripts/veroeffentlichen.sh`.
5. Dateien unter der Adresse mit `dist/` vergleichen. `CNAME` und `.nojekyll` nie löschen.
6. Eigentümer: App öffnen, „Update“ tippen. Vorher Sicherung exportieren lassen.
