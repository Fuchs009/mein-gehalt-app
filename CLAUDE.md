# Mein Gehalt – Arbeitsanweisung

Eigentümer hat keine Programmierkenntnisse: Deutsch, einfache Worte, ein Schritt nach dem anderen.

- Stand: Version 1.2.4 (Impressum und Datenschutz in der Fußzeile) ist live, Umzugsversion 1.2.3 vom Eigentümer bestätigt (Dezember 2026). Umzug von ChatGPT erledigt; die alte ChatGPT-Seite wird nicht mehr gepflegt.
- Zertifikat, Dateien und erzwungenes HTTPS live geprüft. Keine offenen Punkte.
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

## Gut zu wissen
- Impressum und Datenschutz stehen in `dist/index.html` (Fenster `imprintDialog`, `privacyDialog`, Links in der Fußzeile). Name, Anschrift und E-Mail sind dieselben wie in der Boule Arena (Repository `Fuchs009/Boule-Arena`, `src/impressum.html`, `src/datenschutz.html`): bei Änderungen beide Apps anpassen.
- DNS bei Febas: `gehalt` CNAME `fuchs009.github.io`, TTL 3600. Andere Einträge dort nie ändern. „Enforce HTTPS“ ist bei GitHub eingeschaltet.
- Der Eigentümer nutzt die App auf einem Android-Handy; iPhone/iPad ist nicht getestet.
- Die App hat keine PIN; der Eigentümer weiß das und kann sie sich bei Bedarf wünschen.
- Für Änderungen an der App ist seine Sicherungsdatei nicht nötig. Schickt er sie trotzdem, nur im Scratchpad verwenden.
