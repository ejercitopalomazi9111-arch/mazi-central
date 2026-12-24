# Reel 07 · Dioramas en miniatura

Tres maquetas sobre una mesa. La cámara pasa de una a otra sin cortar, y cada una se arma sola cuando llega.
El narrador es un muñeco de bloques nuestro, y la mascota es **Pico**, la paloma con casco.
Lo que cuenta es una lección de ventas que viene de la guía del vendedor (`empresa/ventas/`):
**pregunta, ofrece una sola cosa y acompaña.**

- Formato: vertical 1080 × 1920, 30 s, 30 cuadros por segundo.
- `salida/reel-07.mp4` es la copia buena.
- `salida/reel-07-ligera.mp4` es la que abre en el teléfono (H.264, menos de 15 MB).

## Cómo abrirlo

- **Ver el video:** abre cualquiera de los dos MP4 de `salida/`.
- **Ver la escena en vivo:** desde la raíz del repo corre `python3 -m http.server 8765` y abre
  `http://localhost:8765/reels/reel-07-dioramas/index.html`. En la consola, `pintar(12.5)` pinta el segundo 12.5.
- **La hoja de las mascotas:** `mascotas.html` muestra las 3 opciones y `mascotas.html?elenco` muestra al elenco.

## Cómo editarlo

| Quieres cambiar… | Dónde |
|---|---|
| Lo que dice el narrador | `guion.json`. Luego corre `MAZI_LLAVE=… node marca/anuncios/voces.mjs reels/reel-07-dioramas` y saca los tiempos de cada palabra otra vez (los subtítulos salen de `voz/palabras.json`) |
| Cuándo entra cada frase | `VOZ` al principio de `index.html` |
| Los «huss» (cuándo y cuántos) | `HUSS` en `index.html`: cada uno lleva su inicio y su fin, y se reparte en 4 golpes |
| La cámara | `CAM` en `index.html`: el segundo, dónde está la cámara y a dónde mira |
| Los muñecos y la mascota | `piezas.js` (`bloque()` es el narrador, `paloma()` es Pico y `palito()` son los del pueblo) |
| Texturas | `texturas/`, todas CC0 |
| Los efectos de sonido | `sonido/hacer.py` los genera; corre `python3 sonido/hacer.py` |

**Para volver a armar el video** (con el servidor de arriba prendido):

```
node herramientas/video/armar.mjs reels/reel-07-dioramas/index.html reels/reel-07-dioramas/salida/reel-07.mp4
ffmpeg -i salida/reel-07.mp4 -c:v libx264 -preset slow -crf 28 -maxrate 3.2M -bufsize 6M -pix_fmt yuv420p -movflags +faststart -c:a aac -b:a 128k salida/reel-07-ligera.mp4
```

Aquí tarda unos 25 minutos (cada cuadro sale en 1.5 s). En la laptop de Carlos no conviene: es pesado.

## La mascota: por qué Pico

Hice tres opciones en plastilina (`mascotas-opciones.png`):

- **A · Pico:** paloma lila con casco amarillo de obra.
- **B · Cubi:** un cubo con la M.
- **C · Tlaco:** un tlacuache.

**Ganó Pico**, por cuatro razones:

1. **Viene del logo.** La marca ya es una paloma, así que Pico la recuerda sin repetirla.
2. **El casco es el lema.** *Si no existe la herramienta, se construye*, y él trae casco de obra.
3. **Se mueve bien cuadro por cuadro.** El cabeceo de paloma es justo el tipo de movimiento que luce en stop-motion.
4. **Se lee en chiquito.** Lila, amarillo y verde agua se distinguen hasta en una miniatura del feed.

**Por qué perdieron las otras:**

- Cubi parece una caja con cara: no tiene personalidad propia.
- Tlaco es simpático, pero no tiene nada que ver con la marca.

## Créditos y licencias

| Qué | De dónde | Licencia |
|---|---|---|
| Música: «Fluffing a Duck», Kevin MacLeod | incompetech.com | CC BY 4.0 (hay que dar crédito, ya va en el texto del post) |
| Texturas de papel, kraft, cartón y plastilina | ambientCG | CC0 |
| Textura de la mesa (Wood Table 001) | Poly Haven | CC0 |
| Efectos (huss, toc, papel, zumbido, caja, ronquido) | Hechos aquí, en `sonido/hacer.py` | Nuestros |
| El «ding» | `herramientas/video/efectos/` | Nuestro |
| Voces | Google Charon (narrador); Orus, Fenrir y Despina (los gritos) | Las voces de la casa |
| Logo vivo | `marca/paloma-2026/vivo.js` | Nuestro |

El detalle de las texturas está en `texturas/CREDITOS.md`.

**Crédito que debe ir en la publicación:**
> Música: "Fluffing a Duck" Kevin MacLeod (incompetech.com) · Licencia CC BY 4.0

## Texto sugerido para publicar

> En este pueblo todos venden gritando. Nosotros primero preguntamos.
> Pregunta qué le quita el tiempo, ofrece una sola cosa y acompaña hasta el final.
>
> Música: "Fluffing a Duck" Kevin MacLeod (incompetech.com) · CC BY 4.0

`#GrupoMazi #Ventas #Emprendedores #NegociosMéxico #Querétaro #Stopmotion #Diorama #ConsejosDeVenta #Pymes`

No se ha publicado nada: eso lo decide Carlos.

## El formato

«En este pueblo todos [algo], excepto yo» viene de una tendencia en inglés, *In This Town Everybody Goes Out
Partying Except Me*. Se usa para contar en primera persona por qué alguien hace las cosas distinto, y el «huss huss»
marca los momentos de acción rapidísima. No encontré de dónde salió la versión en español.

**Nuestra versión:**

- El gancho es la frase completa en los dos primeros segundos, con el mercado gritando de fondo.
- Hay tres «huss», cada uno con su acción:
  1. Corre a la siguiente maqueta.
  2. Esquiva el catálogo.
  3. Arma la casa girando.
- El remate cambia el sentido: el que más gritaba termina de cliente.

**El análisis cuadro por cuadro del video de referencia (07.mp4) está pendiente.** Ese archivo vive en la laptop
de Carlos; en cuanto lo suba a `referencias/`, se agrega aquí qué lo hace bueno y cómo superarlo.
