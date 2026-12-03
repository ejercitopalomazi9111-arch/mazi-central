"""Arma pastorela/index.html (íconos dentro) y una copia autónoma con las letras dentro.
   python3 pastorela/armar.py [ruta-copia-autonoma]"""
import json, base64, sys, os
AQUI = os.path.dirname(os.path.abspath(__file__))
d = json.load(open(os.path.join(AQUI, '../presentaciones/vendor/lucide-1.48.0.json')))['iconos']
n = ['star','snowflake','gift','tree-pine','bell','sparkles','drama','users','share-2','plus','trash','trophy','medal','file-spreadsheet','upload',
     'chevron-left','check','message-square','clipboard-list','crown','music','shirt','mic','brain','clock','palette','book-open','x','pencil',
     'rotate-ccw','list-checks','printer','feather','wheat','flame','user-plus','heart-handshake']
s = open(os.path.join(AQUI, 'fuente.html')).read().replace('__ICONOS__', json.dumps({k: d[k] for k in n}))
open(os.path.join(AQUI, 'index.html'), 'w').write(s)
if len(sys.argv) > 1:
    for f in ['gloock.woff2', 'nunito-latin-700-normal.woff2', 'nunito-latin-800-normal.woff2']:
        s = s.replace('url(letra/' + f + ')', 'url(data:font/woff2;base64,' + base64.b64encode(open(os.path.join(AQUI, 'letra', f), 'rb').read()).decode() + ')')
    open(sys.argv[1], 'w').write(s)
