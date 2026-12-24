"""LO QUE NO VA AL REPO DEL REEL 05: texturas y cielos (Poly Haven, CC0) y música y efectos (Mixkit).
Se bajan una vez a recursos/ (ignorada por git) y la escena los lee de ahí.
    python3 reels/reel-05-escena-de-bloques/preparar.py
Licencias y autores en CREDITOS.md. Mixkit no deja repartir el archivo suelto: por eso no se sube."""
import os, json, urllib.request
AQUI = os.path.dirname(os.path.abspath(__file__)); R = os.path.join(AQUI, 'recursos')
UA = {'User-Agent': 'Mozilla/5.0'}
def bajar(url, dst, ref=None):
  if os.path.exists(dst) and os.path.getsize(dst) > 2000: return
  os.makedirs(os.path.dirname(dst), exist_ok=True)
  h = dict(UA); h.update({'Referer': ref} if ref else {})
  with urllib.request.urlopen(urllib.request.Request(url, headers=h), timeout=90) as r, open(dst, 'wb') as o: o.write(r.read())
  print('✓', os.path.relpath(dst, AQUI))
def ph(id): return json.load(urllib.request.urlopen(urllib.request.Request('https://api.polyhaven.com/files/' + id, headers=UA), timeout=60))

# texturas 1k: color, normal (GL) y rugosidad
TEX = {'pasto': 'leafy_grass', 'camino': 'cobblestone_floor_04', 'madera': 'oak_wood_planks', 'piedra': 'castle_brick_07',
       'teja': 'clay_roof_tiles', 'aplanado': 'clay_plaster', 'tierra': 'dirt'}
for n, id in TEX.items():
  f = ph(id)
  for mapa, k in (('Diffuse', 'color'), ('nor_gl', 'normal'), ('Rough', 'rugoso')):
    if mapa in f: bajar(f[mapa]['1k']['jpg']['url'], f'{R}/tex/{n}-{k}.jpg')
# cielos del mismo lugar a distintas horas: la luz cambia con la historia
for n in ['qwantani_morning_puresky', 'qwantani_noon_puresky', 'qwantani_late_afternoon_puresky', 'qwantani_sunset_puresky',
          'qwantani_dusk_2_puresky', 'qwantani_night_puresky']:
  bajar(ph(n)['hdri']['1k']['hdr']['url'], f'{R}/cielo/{n.replace("qwantani_", "").replace("_puresky", "")}.hdr')
# Mixkit: música y efectos (licencia libre de Mixkit, uso comercial sin crédito obligatorio)
MK = 'https://mixkit.co/'
bajar('https://assets.mixkit.co/music/2/2.mp3', f'{R}/musica.mp3', MK)  # «Comical»
SFX = {'pop': 2364, 'boing': 2894, 'madera': 2182, 'tablas': 3141, 'domino': 3136, 'whoosh': 1490, 'whoosh2': 1492, 'aire': 1489,
       'risa': 414, 'fracaso': 473, 'trombon': 744, 'silbido': 395, 'pajaros': 746, 'splat': 2889, 'punch': 2151,
       'grillos': 1789, 'maquina': 2689, 'pasos': 1921, 'escombro': 403, 'cruje': 178, 'magia': 2350, 'ovacion': 437, 'impacto': 2918}
for n, i in SFX.items(): bajar(f'https://assets.mixkit.co/active_storage/sfx/{i}/{i}-preview.mp3', f'{R}/sfx/{n}.mp3', MK)
print('listo')
