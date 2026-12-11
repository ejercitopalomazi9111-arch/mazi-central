"""Arma web/index.html (la página de Grupo Mazi, rediseño del 11 dic 2026: fondo claro, crema/naranja/café).
   python3 web/armar.py   — mete los íconos de Lucide en línea; lo demás es la plantilla de abajo."""
import json, pathlib, urllib.parse
R = pathlib.Path(__file__).resolve().parent
I = json.load(open(R.parent / 'presentaciones/vendor/lucide-1.48.0.json'))['iconos']
def ic(n, c='ic'): return f'<svg class="{c}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">{I[n]}</svg>'
WA = 'https://wa.me/524428833786?text='
def wa(t): return WA + urllib.parse.quote(t)

def plan(nombre, precio, para, cosas, rec=False, desde=False, msg=''):
    li = ''.join(f'<li>{ic("check","ck")}<span>{c}</span></li>' for c in cosas)
    tag = '<span class="tag">Recomendado</span>' if rec else ''
    pre = f'<small>desde</small> {precio}' if desde else precio
    return f'''<article class="plan{' rec' if rec else ''} rv">{tag}
  <h3>{nombre}</h3><p class="para">{para}</p><p class="precio">{pre}</p>
  <ul>{li}</ul>
  <a class="btn {'pri' if rec else 'sec'}" href="{wa(msg or f'Hola, me interesa el plan {nombre}.')}">{ic('message-circle')}<span>Lo quiero</span></a></article>'''

LOC = (plan('Pro', '$12,000', 'Para vender y agendar solo', ['Todo lo del plan Negocio', 'Pedidos o reservas con sistema', 'Tienda en línea chica', '4 videos para redes', 'Más visible en Google']) +
       plan('Negocio', '$6,500', 'El que más conviene', ['Página a la medida con tus fotos', 'Tu perfil de Google Maps listo', 'Pedidos o citas por WhatsApp', '2 videos cortos para redes', 'Lista en una semana'], rec=True) +
       plan('Arranque', '$2,000', 'Para empezar ya', ['Página lista en 3 días', 'WhatsApp, mapa y teléfono', 'Diseño de la casa']))
EMP = (plan('Enterprise', 'A cotizar', 'Varias áreas, un sistema', ['Proyectos grandes', 'Se conecta con lo que ya usan', 'Equipo dedicado'], msg='Hola, quiero cotizar un proyecto Enterprise.') +
       plan('A la medida', '$90,000', 'Sistemas para tu operación', ['Cotizador o punto de venta', 'Portal de clientes', 'Apps hechas para tu equipo'], desde=True) +
       plan('Empresarial', '$24,900', 'El sitio que trabaja por ti', ['Hasta 10 secciones', 'Posicionamiento en Google', 'Formularios a WhatsApp y correo', 'Casos y video de presentación'], rec=True))

# EL ESCENARIO DE TRABAJOS (técnica del prompt «Brava»: sección alta con un escenario fijo; al bajar, el teléfono 3D
# da una vuelta, cambia de pantalla y todo el escenario cambia de color). Todo se crea UNA vez y sólo se prende/apaga.
CASOS_D = [
  # img, nombre, etiqueta, texto, url, fondo, tinta, acento, palabra del fondo
  ('district', 'District Roll', 'Restaurante', 'Carta con fotos, la promo del día se aplica sola y el pedido llega a WhatsApp.', '../district-roll/', '#FFE08A', '#2B1A05', '#C2410C', 'SUSHI'),
  ('navaja', 'Navaja Norte', 'Barbería · muestra', 'Escoges barbero, día y hora desde el teléfono. Sin llamadas.', '../barberias/navaja/', '#FFD3BC', '#2A140A', '#E2461A', 'NAVAJA'),
  ('obsidian', 'Obsidian', 'Barbería · muestra', 'Reserva en cuatro toques y tienda de productos en la misma página.', '../barberias/obsidian/', '#1C1814', '#F1E3C8', '#D9B26A', 'RITUAL'),
  ('casa', 'Casa Brava', 'Barbería · muestra', 'Una barbería clásica con la agenda de hoy.', '../barberias/casa-brava/', '#F3E3D8', '#3A1414', '#8E1C2C', 'CLÁSICA'),
  ('carymo', 'CARYMO', 'App propia', 'Nuestra app para aprender: planes, pizarrón con IA y juegos.', '../carymo/', '#E4DBFF', '#21143F', '#7C4DFF', 'APRENDE'),
]
PANTALLAS = ''.join(f'<img class="pant{" on" if i == 0 else ""}" src="img/tel/{c[0]}.webp" alt="{c[1]} en un teléfono" width="260" height="563" decoding="async">' for i, c in enumerate(CASOS_D))
TEXTOS = ''.join(f'''<div class="ct{" on" if i == 0 else ""}" data-i="{i}"><p class="ct-et">{c[2]}</p><h3><span class="m"><span>{c[1]}</span></span></h3><p class="ct-tx">{c[3]}</p>
  <a class="btn sec" href="{c[4]}"><span>Ábrela</span>{ic("arrow-right")}</a></div>''' for i, c in enumerate(CASOS_D))
MARQ = ''.join(f'<div class="mq{" on" if i == 0 else ""}" aria-hidden="true"><div class="mq-f"><span>{(c[8] + " ") * 8}</span><span>{(c[8] + " ") * 8}</span></div><div class="mq-f r"><span>{(c[8] + " ") * 8}</span><span>{(c[8] + " ") * 8}</span></div></div>' for i, c in enumerate(CASOS_D))
PUNTOS = ''.join(f'<button class="pt{" on" if i == 0 else ""}" data-i="{i}" aria-label="{c[1]}"><i style="background:{c[5]}"></i><span>{c[1]}</span></button>' for i, c in enumerate(CASOS_D))
COLORES = json.dumps([[c[5], c[6], c[7]] for c in CASOS_D])
# respaldo sin JavaScript: la lista de links de siempre
LISTA = ''.join(f'<li><a href="{c[4]}">{c[1]}</a> · {c[2]}</li>' for c in CASOS_D)

def ben(n, t, d): return f'<div class="ben rv"><span class="bi">{ic(n)}</span><h3>{t}</h3><p>{d}</p></div>'
BEN = (ben('map-pin', 'Sales en Google', 'Tu perfil de Maps con fotos, horario y reseñas.') +
       ben('message-circle', 'Te escriben por WhatsApp', 'El pedido o la cita te llega directo.') +
       ben('smartphone', 'Se ve bien en el celular', 'Ahí te busca casi toda la gente.') +
       ben('refresh-cw', 'Nos quedamos', '3 meses de mantenimiento incluidos.'))

def paso(n, t, d): return f'<li class="rv"><span class="n">{n}</span><div><h3>{t}</h3><p>{d}</p></div></li>'
PASOS = (paso(1, 'Platicamos', '10 minutos: qué vendes y a quién.') + paso(2, 'Propuesta', 'Qué incluye, cuánto cuesta y cuándo queda. Sin letras chiquitas.') +
         paso(3, 'La armamos', 'La ves en tu celular y pides cambios.') + paso(4, 'Sale publicada', 'Y seguimos contigo con el mantenimiento.'))

import re
ICO = (R.parent / 'marca/paloma-2026/logo-icono.svg').read_text()
ICO = re.sub(r'id="([^"]+)"', r'id="ic-\1"', ICO).replace('url(#', 'url(#ic-')
ICO = ICO.replace('fill="#F6ECFF"/>', 'fill="#F6ECFF" class="plumita"/>').replace('<svg ', '<svg aria-hidden="true" ', 1)
H = (R / 'plantilla.html').read_text()
for k, v in {'{{LOC}}': LOC, '{{EMP}}': EMP, '{{PANTALLAS}}': PANTALLAS, '{{TEXTOS}}': TEXTOS, '{{MARQ}}': MARQ, '{{PUNTOS}}': PUNTOS, '{{COLORES}}': COLORES, '{{LISTA}}': LISTA, '{{N}}': str(len(CASOS_D)), '{{BEN}}': BEN, '{{PASOS}}': PASOS,
             '{{WA}}': wa('Hola, vi su página y quiero información.'), '{{WA_DIAG}}': wa('Hola, quiero el diagnóstico gratis de mi negocio en Google.'),
             '{{ICONO}}': ICO, '{{IC_WA}}': ic('message-circle'), '{{IC_FLECHA}}': ic('arrow-right'), '{{IC_ESCUDO}}': ic('shield-check', 'ic big'),
             '{{IC_LUPA}}': ic('search', 'ic big'), '{{IC_TEL}}': ic('phone'), '{{IC_MAIL}}': ic('mail'), '{{IC_PIN}}': ic('map-pin')}.items():
    H = H.replace(k, v)
assert '{{' not in H
(R / 'index.html').write_text(H)
print('ok', len(H))
