# Da eseguire prima di ogni pubblicazione: scrive in sw.js un'impronta dei file dell'app.
# Senza questo passaggio i dispositivi restano sulla versione vecchia.
import hashlib,pathlib,re
q=pathlib.Path(__file__).parent
h=hashlib.sha256()
sw=re.sub(r"VERSIONE='[^']*'","VERSIONE=''",(q/'sw.js').read_text('utf-8'),count=1)
h.update(sw.encode())
for f in ['index.html','app.js','stile.css','manifest.webmanifest','icona-180.png','icona-192.png','icona-512.png']:
    b=(q/f).read_bytes();h.update(b if f.endswith('.png') else b.replace(b'\r\n',b'\n'))
v=h.hexdigest()[:10]
(q/'sw.js').write_text(sw.replace("VERSIONE=''","VERSIONE='"+v+"'",1),'utf-8',newline='\n')
print('versione',v)
