# Reel 05 · «Tacho, el único sin casa»

Escena original de bloques, vertical 1080×1920, ~34 s. Personaje, pueblo, historia y música: nada del reel de referencia.

**La historia, sin necesitar el audio:** en el pueblo todos se arman su casa en un segundo, menos Tacho (un solo
bloque chueco, y hasta la puertita se le cae). Le echa ganas, *huss huss huss huss*, levanta una torre… que se le
cae encima. Decide construirse la herramienta, *huss huss huss huss*, arma una máquina con el escombro, la máquina
le hace la casa a cañonazos, *huss huss huss huss* corre a estrenarla… y la máquina se le mete primero y le azota
la puerta en la cara. De noche: «Ahora la máquina tiene casa. Yo no.» Cierra el logo con «Si no existe la
herramienta, se construye».

## Cómo se abre
1. `python3 preparar.py` — baja texturas, cielos, música y efectos a `recursos/` (no van al repo).
2. `node musica.mjs` — corta la canción a la línea de tiempo (se corta en seco en el portazo).
3. Desde la raíz del repo: `python3 -m http.server 8765 --bind 127.0.0.1` y abrir
   `http://localhost:8765/reels/reel-05-escena-de-bloques/` (en consola: `pintar(12.3)` pone el segundo 12.3).
4. Video: `node herramientas/video/armar.mjs reels/reel-05-escena-de-bloques/index.html reels/reel-05-escena-de-bloques/salida/reel05.mp4`
   (`PREVIA=6` para un animatic rápido, un cuadro de cada 6).

## Cómo se edita
| Quiero cambiar… | Archivo |
|---|---|
| Lo que dice el narrador | `guion.json` y luego `node voces.mjs` (o `node voces.mjs v03` para una sola) — todo se reacomoda solo |
| Cuánto dura cada toma | `linea.js` |
| Cámara, actuación, hora del día de cada toma | `index.html`, objeto `TOMAS` |
| Subtítulos | `index.html`, `SUB` (1 a 3 palabras por trozo) |
| Efectos de sonido | `index.html`, bloque «sonido» |
| El pueblo, casas, texturas, cielos | `mundo.js` |
| Los personajes y sus caras | `muneco.js` (`crearMuneco(PALETAS.tacho)` se puede reusar en otros reels) |

Créditos y licencias: `CREDITOS.md`. Texto para publicar: `PUBLICAR.md`.
