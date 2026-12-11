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

def caso(img, nombre, que, url, etiqueta):
    return f'''<a class="caso" href="{url}"><div class="tel"><img src="img/tel/{img}.webp" alt="{nombre} en un teléfono" width="260" height="563" loading="lazy" decoding="async"></div>
  <span class="et">{etiqueta}</span><h3>{nombre}</h3><p>{que}</p><span class="ver">Verla {ic('arrow-right')}</span></a>'''

CASOS = (caso('district', 'District Roll', 'Carta con fotos, la promo del día se aplica sola y el pedido llega a WhatsApp.', '../district-roll/', 'Restaurante') +
         caso('navaja', 'Navaja Norte', 'Escoges barbero, día y hora desde el teléfono.', '../barberias/navaja/', 'Barbería · muestra') +
         caso('obsidian', 'Obsidian', 'Reserva en cuatro toques y tienda de productos.', '../barberias/obsidian/', 'Barbería · muestra') +
         caso('casa', 'Casa Brava', 'Una barbería clásica con agenda de hoy.', '../barberias/casa-brava/', 'Barbería · muestra') +
         caso('carymo', 'CARYMO', 'Nuestra app para aprender: planes, pizarrón con IA y juegos.', '../carymo/', 'App propia'))

def ben(n, t, d): return f'<div class="ben rv"><span class="bi">{ic(n)}</span><h3>{t}</h3><p>{d}</p></div>'
BEN = (ben('map-pin', 'Sales en Google', 'Tu perfil de Maps con fotos, horario y reseñas.') +
       ben('message-circle', 'Te escriben por WhatsApp', 'El pedido o la cita te llega directo.') +
       ben('smartphone', 'Se ve bien en el celular', 'Ahí te busca casi toda la gente.') +
       ben('refresh-cw', 'Nos quedamos', '3 meses de mantenimiento incluidos.'))

def paso(n, t, d): return f'<li class="rv"><span class="n">{n}</span><div><h3>{t}</h3><p>{d}</p></div></li>'
PASOS = (paso(1, 'Platicamos', '10 minutos: qué vendes y a quién.') + paso(2, 'Propuesta', 'Qué incluye, cuánto cuesta y cuándo queda. Sin letras chiquitas.') +
         paso(3, 'La armamos', 'La ves en tu celular y pides cambios.') + paso(4, 'Sale publicada', 'Y seguimos contigo con el mantenimiento.'))

H = (R / 'plantilla.html').read_text()
for k, v in {'{{LOC}}': LOC, '{{EMP}}': EMP, '{{CASOS}}': CASOS, '{{BEN}}': BEN, '{{PASOS}}': PASOS,
             '{{WA}}': wa('Hola, vi su página y quiero información.'), '{{WA_DIAG}}': wa('Hola, quiero el diagnóstico gratis de mi negocio en Google.'),
             '{{IC_WA}}': ic('message-circle'), '{{IC_FLECHA}}': ic('arrow-right'), '{{IC_ESCUDO}}': ic('shield-check', 'ic big'),
             '{{IC_LUPA}}': ic('search', 'ic big'), '{{IC_TEL}}': ic('phone'), '{{IC_MAIL}}': ic('mail'), '{{IC_PIN}}': ic('map-pin')}.items():
    H = H.replace(k, v)
assert '{{' not in H
(R / 'index.html').write_text(H)
print('ok', len(H))
