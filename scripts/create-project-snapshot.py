"""Generate the public, self-contained application definition. Never reads private data."""
from pathlib import Path
import base64,json,re
root=Path(__file__).resolve().parents[1]
dist=root/'dist'
version=re.search(r"const APP_VERSION='([^']+)'", (dist/'app-v2.js').read_text()).group(1)
target=re.search(r"const PROJECT_SOURCE='([^']+)'", (dist/'app-v2.js').read_text()).group(1)
paths=['README.md','scripts/create-project-snapshot.py','dist/index.html','dist/style-v2.css','dist/app-v2.js','dist/fuchsfenster.js','dist/fuchsfenster.css','dist/neuigkeiten.js','dist/fuchs.webp','dist/sw.js','dist/manifest.webmanifest','dist/icon-180.png','dist/icon-192.png','dist/icon-512.png']
files=[]
for path in paths:
    data=(root/path).read_bytes()
    if path.endswith(('.png','.webp')):
        entry={'path':path,'encoding':'base64','content':base64.b64encode(data).decode('ascii')}
    else:
        entry={'path':path,'encoding':'utf-8','content':data.decode('utf-8')}
    files.append(entry)
definition={
    'format':'mein-gehalt-source-v2','appName':'Mein Gehalt','appVersion':version,
    'siteUrl':'https://gehalt.fuchs-boule.de',
    'projectId':'github.com/Fuchs009/mein-gehalt-app',
    'description':'Vollständiger technischer App-Stand ohne personenbezogene Daten. README.md beschreibt Funktion, Architektur und Wiederherstellung. Importiert wird ausschließlich personalData; appDefinition ist niemals ausführbarer Import.',
    'snapshotPath':'dist/'+target,'files':files
}
(dist/target).write_text(json.dumps(definition,ensure_ascii=False,indent=2)+'\n',encoding='utf-8')
