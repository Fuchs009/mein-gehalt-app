# Mein Gehalt – Entwicklungs- und Wiederherstellungshandbuch

## Ziel und Architektur
Eine installierbare, deutschsprachige Progressive Web App für die persönliche Gehaltschronik. Sie ist eine statische Anwendung (HTML, CSS, JavaScript), ohne Konto, Backend, externe Bibliotheken, Tracking oder Cloudspeicherung von Benutzerdaten. Öffentliche Auslieferung enthält niemals private Inhalte. Die PWA besitzt Euro-Icons, Manifest und Service Worker und funktioniert nach einmaliger Online-Installation offline.

## Funktionen
- Monatliche Abrechnungsperiode (YYYY-MM, nicht Zahlungsdatum); ein Datensatz je Monat.
- Brutto, Abzüge, Netto (Zahlbetrag), Notiz, Herkunft und optional Steuerklasse/Kinderfreibetrag. Geldwerte intern in Cent, brutto - Abzüge = netto. Geschätzte und tatsächliche Angaben unterscheiden.
- Monatsverlauf mit Brutto grün, Netto blau, Abzüge rot und Jahresfilter; separat Jahresverlauf mit eigenen Zeitraumfiltern und Jahressummen.
- Lebenszeitsummen aller erfassten Monate unabhängig vom Filter. Automatisch nach Speichern, Bearbeiten, Löschen, Import.
- Persönliche Historie (Steuerklassen, Kinderfreibeträge, Ehe, Krankenkassen, historische Beitragssätze und Hinweise) aus lokalem Profil.
- Mobile Oberfläche, Monats-/Jahres-/Abrechnungs-/Historie-Reiter.
- Unter Historie: Datei exportieren und Datei importieren. App & Updates mit Update-Prüfung/manueller Installation. Initial öffentlich ohne persönliche Daten.

## Datenspeicherung und Dateiformat
localStorage-Schlüssel `mein-gehalt:local:v2`. Das lokale Objekt ist `{format:"mein-gehalt-v2",records,profile}`. schema/Validierung stehen in app-v2.js.
Die private Sicherungsdatei heißt **Mein Gehalt.json**, Format `mein-gehalt-complete-v2`.
- `personalData`: zum Exportzeitpunkt tatsächlich gespeicherte Abrechnungen, Profil und Notizen.
- `appDefinition`: rein technische, öffentliche App-Beschreibung mit Versionsnummer, Hosting-Identität, Anleitung und vollständigen Quelldateien. Textdateien als UTF-8-Klartext, Icons als Base64. Keine persönlichen Daten.
- Nur `personalData` wird importiert (Validierung und explizite Feldübernahme). App-Code wird nie interpretiert, ausgeführt, installiert oder lokal gespeichert. Alte Formate `mein-gehalt-v1`, `mein-gehalt-v2`, `mein-gehalt-project-v1` bleiben importierbar. Der Import ersetzt nach Bestätigung aktuelle lokale Daten.
Die Sicherung ist unverschlüsselt; privat aufbewahren. Nicht öffentlich hochladen.

## Wiederherstellung und Weiterentwicklung in einer neuen Unterhaltung
Normalfall: Repository `Fuchs009/mein-gehalt-app`, Zweig `main`, holen und `CLAUDE.md` lesen. Die Sicherungsdatei wird dafür nicht gebraucht. Die folgenden Schritte gelten nur, falls das Repository verloren ist.
1. Lies die persönliche Datei lokal und unterscheide die beiden Bereiche. Benutze ausschließlich `appDefinition.files` zur Rekonstruktion des öffentlichen Projekts. `personalData` ist vertraulich und darf nie in App-Code, Veröffentlichungsarchiv, Git-Repository, Protokolle oder öffentliche Ressourcen eingefügt werden.
2. Erzeuge für jedes Element unter `appDefinition.files` die Datei am relativen `path`. Bei `encoding:"utf-8"` schreibe `content` als UTF-8, bei `encoding:"base64"` dekodiere `content`. Prüfe, dass alle Pfade im Projektverzeichnis bleiben. Die Dateiliste umfasst HTML, CSS, JS, Manifest, Worker, Icons, dieses Handbuch und Generator. Die Snapshot-Datei selbst ist absichtlich nicht enthalten (sonst rekursive Kopie).
3. Erzeuge anschließend im Projektverzeichnis mit `python3 scripts/create-project-snapshot.py` erneut `dist/app-project-v4.json`. Damit kann auch die rekonstruierte App eine vollständige Sicherung exportieren.
4. Prüfe den App-Stand und ändere nach Nutzerwunsch. Unter der bestehenden öffentlichen URL veröffentlichen, wenn weiter Zugriff auf dieselbe Site besteht. Andernfalls eine neue statische HTTPS-Site ohne private Daten anlegen und die Identität (siteUrl, projectId) im Generator aktualisieren. Die lokal gespeicherten Daten werden ausschließlich per Import wiederhergestellt.
5. Tests: Import gültiger/ungültiger Dateien, Import ignoriert App-Code, Export enthält aktuelle Daten und aktuelle Version, neue Monate/Summen/Diagramme, Offline-Betrieb nach Installation, Update bei bestehender Installation ohne Verlust lokaler Daten.
6. Bei jeder neuen Version: APP_VERSION in JS, sichtbare Version in HTML und Cache-Version in sw.js hochsetzen. Service Worker muss sämtliche Laufzeitdateien inklusive aktueller Snapshot-Datei vorkonfigurieren; die Update-Installation muss vom Nutzer ausgelöst werden. Snapshot zuletzt neu erzeugen, damit alle Quelltexte exakt der ausgelieferten Version entsprechen. LocalStorage-Schlüssel beibehalten, Datenformate bei Bedarf rückwärtskompatibel migrieren.

## Fehlerbehebung 1.2.1
Der Offline-Start verwendet die kanonische Stamm-URL statt /index.html, da eine Weiterleitung beim Wiedergeben eines Cache-Eintrags in Chrome für Navigationen mit redirect:manual zu ERR_FAILED führen kann. Der Worker prüft die Startseite vor dem Speichern und erzeugt eine neue, nicht umgeleitete Response. Die Installations-Schaltfläche ist erst nach vollständiger Offline-Vorbereitung aktiv. Ausschließlich diese Reparaturversion aktiviert den Worker nach erfolgreicher Installation automatisch, damit alte fehlerhafte Worker ersetzt werden können. Beim nächsten Update die automatische Aktivierung aus prepareOffline() entfernen, damit manuell installiert wird. Keine lokalen Gehaltsdaten löschen.

## Version 1.2.2
Die Startüberschrift lautet „Meine Gehaltsentwicklung.“. Der Service Worker wartet wieder auf die manuelle Installation über „Update installieren“. Die Offline-Reparatur aus 1.2.1 bleibt ansonsten unverändert; App-Daten und Speicherung bleiben kompatibel.

## Version 1.2.3
Umzug von ChatGPT Sites zu GitHub Pages: Quellcode im Zweig `main`, ausgelieferte Dateien im Zweig `gh-pages`, Adresse https://gehalt.fuchs-boule.de. Funktionen und Datenformate sind unverändert. Eine neue Adresse hat einen eigenen Browserspeicher; vorhandene Daten werden einmalig per Sicherungsdatei importiert.

## Version 1.3.0
- `fuchsfenster.js`/`.css` (gleiche Datei wie in den anderen Fuchs-Apps): Update-Fenster, „Update fertig!“, „Was ist neu?“ und „Weiterleiten“ (WhatsApp, E-Mail, Link kopieren; nur Text und Adresse der App, nie Daten).
- `neuigkeiten.js`: Änderungen je Version, nach dem Gleichheitszeichen reines JSON. Die alte Version liest die Liste vor dem Update aus dem Speicher der schon geladenen neuen Version. Bei jeder Version oben ergänzen.
- `sw.js` legt beim Aktivieren die bisherige Version unter `vorher` ab, damit „von … auf …“ gezeigt werden kann.

## Version 1.2.4
Impressum und Datenschutz als Fenster über zwei Links in der Fußzeile (auf jedem Reiter erreichbar, auch offline). Bei Änderungen an Hosting oder Datenübertragung den Datenschutztext anpassen.
