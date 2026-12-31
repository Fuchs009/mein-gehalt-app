#!/usr/bin/env bash
# Prüft die App und legt den Inhalt von dist/ auf den Zweig gh-pages. Erst nach Go des Eigentümers ausführen.
set -euo pipefail
cd "$(dirname "$0")/.."
[ -z "$(git status --porcelain)" ] || { echo "Erst alles auf main committen."; exit 1; }
python3 scripts/create-project-snapshot.py
[ -z "$(git status --porcelain)" ] || { echo "Snapshot war veraltet: bitte committen."; exit 1; }
v=$(sed -n "s/^const APP_VERSION='\(.*\)';/\1/p" dist/app-v2.js)
grep -q "id=\"appVersion\">$v<" dist/index.html && grep -q "public-v2-$v'" dist/sw.js || { echo "Versionsnummern passen nicht zusammen."; exit 1; }
node --check dist/app-v2.js; node --check dist/sw.js
if grep -rlE '"(gross|net|deductions)": *[0-9]' dist; then echo "Mögliche private Daten gefunden."; exit 1; fi
ls -A dist | sort | diff - <(printf '%s\n' .nojekyll CNAME app-project-v4.json app-v2.js fuchs.webp fuchsfenster.css fuchsfenster.js icon-180.png icon-192.png icon-512.png index.html manifest.webmanifest neuigkeiten.js style-v2.css sw.js | sort)
t=$(git rev-parse HEAD:dist)
p=$(git ls-remote origin refs/heads/gh-pages | cut -f1)
[ -z "$p" ] || git fetch -q origin gh-pages
c=$(git commit-tree "$t" ${p:+-p "$p"} -m "Version $v veröffentlicht")
git push origin "$c:refs/heads/gh-pages"
echo "Version $v hochgeladen."
