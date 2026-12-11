# Efectos de sonido para los videos

Carlos pasó este flujo el 12 de noviembre en La Sala («¡Aquí tienes los efectos de sonido!»):
**Openverse** para encontrar grabaciones con licencia, **Earshot** para compararlas y medirlas,
y **Real SFX** (de Clipwing) para ponerlas en la línea de tiempo. Aquí queda **adaptado a lo que
ya tenemos**, para que el siguiente video lo use sin volver a leer el documento original.

## Lo que se comprobó desde aquí (12 nov)

| Pieza | ¿Se alcanza? | Qué hacemos |
|---|---|---|
| API de audio de Openverse (`api.openverse.org/v1/audio/`) | ✅ contesta **sin cuenta** (`?q=mouse click&license=cc0` dio 240 resultados, todos con su licencia) | Se usa para buscar. Primero CC0; CC BY sólo con el crédito puesto |
| Los archivos (`cdn.freesound.org/previews/…`) | ✅ | Se bajan a `herramientas/video/efectos/` con su ficha en `CREDITOS` |
| Earshot (`github.com/Leonxlnx/earshot`) | ❌ 403 desde este contenedor | Pendiente. No se instala nada de un tercero sin leerlo primero (`ecosistema/SEGURIDAD.md`) |
| Real SFX (`clipwing.pro/skills/real-sfx`) | ✅ la página abre | No hace falta para nuestros videos: los hacemos con código y ya sabemos el milisegundo de cada evento |

## La ventaja que tenemos: los «cues» salen solos

El documento pide sacar a mano la lista de momentos (cuándo entra una imagen, cuándo algo se
mueve, cuándo llega). **Nosotros no la adivinamos:** los anuncios y comerciales se arman por
escenas en código (`herramientas/video/`, `marca/anuncios/`), así que cada escena sabe en qué
milisegundo pasa cada cosa. La lista de cues es esa misma línea de tiempo.

## Qué sonido para qué

- **Aparece algo** → un *pop* breve.
- **Un toque en la interfaz** → un *clic* discreto.
- **Algo se desliza** → un *whoosh* corto, con el pico en la llegada.
- **Algo llega con peso** → un *impacto* suave.
- Lo decorativo que ya se entiende **no lleva sonido**, y dos acciones muy juntas se agrupan si
  pelearían con la voz.

## Cómo se mezcla

1. **La voz al frente** (Chris, la de la casa). Si un efecto tapa una palabra, se baja ese efecto,
   no se sube toda la voz.
2. **La música por debajo**, y se agacha mientras se habla, con entradas y salidas suaves.
3. **Los efectos**: los importantes se oyen; los clics secundarios, discretos.
4. **Volumen final para reels: −14 LUFS integrados y pico real máximo de −1 dBTP**, medido otra
   vez DESPUÉS de codificar el MP4. Que se entienda en mono y en la bocina del teléfono.

## Qué se entrega

- El MP4 con la mezcla final.
- Un WAV sólo con los efectos, desde 00:00 y del largo exacto del video.
- La hoja de cues (JSON o CSV): tiempo, archivo, volumen y de dónde salió.
- Los créditos y licencias de cada sonido.
- Un reporte corto: LUFS y pico medidos, y qué momentos necesitan que una persona los escuche.

## Y en las apps (Carlos, 12 nov: «úsalos para editar Y EN APPS»)

Las apps usan **`sala/sonidos/`**: doce sonidos con su función (toque, pop, whoosh, golpe, bien, mal,
logro, moneda, combo, hielo, voltear, subir), cada uno de 1 a 17 KB.

- **De dónde salen:** se generan con `python3 sala/sonidos/hacer.py` (la receta de cada uno está en el
  código y en `recetas.json`). Freesound y Kenney dan 403 a las descargas desde aquí y Commons da 429,
  así que se aplicó la regla del flujo: si las grabaciones no encajan, se genera el efecto y se apunta.
  Son nuestros: no hay licencia de nadie que cuidar.
- **Cómo se usan:** `import { sonar } from '…/sala/sonidos/sonidos.js'` y `sonar('bien', { vol: .7 })`.
  El primer toque de la página despierta el audio (el iPhone no deja sonar antes) y trae los doce.
- **Dónde ya están:** CARYMO (toque, correcto, incorrecto, moneda, combo, logro, subir de grado,
  racha congelada, voltear tarjeta, abrir pantallas) y Explica (un clic apenas audible por cursor y un
  pop al terminar cada elemento, bajito para que la voz vaya al frente).
- Mismo criterio que en video: cada sonido con su función, los clics discretos, nada tapa la voz, y
  cada app trae su interruptor para apagarlos.

## Flujo de diseño de sonido para reels (prompt que pasó Carlos, 11 dic 2026)

Openverse para buscar grabaciones con licencia, **Earshot** (`github.com/Leonxlnx/earshot`) para comparar, medir y
generar un efecto puntual, y Real SFX de Clipwing para acomodarlos. Lo que tomamos:

1. **Hoja de cues primero**: ID, tiempo en ms, acción que se ve, familia (pop = aparece, clic = interacción, whoosh =
   se desplaza, impacto suave = llega con peso) y prioridad. Lo decorativo que ya se entiende no lleva sonido, y dos
   acciones pegadas que competirían con la voz van en uno solo. Es lo que ya hacen `VIDEO.sonidos` en cada anuncio.
2. **Sincronía**: el ATAQUE audible del pop/clic cae en el cuadro del evento (medir el silencio inicial del archivo antes
   de moverlo); en un whoosh, la subida acompaña el movimiento y el pico cae en la llegada.
3. **Licencias**: CC0 primero; CC BY sólo con el crédito en el texto de la publicación; nada «no comercial» en anuncios.
   Se apunta título, autor, URL y licencia de cada uno. Desde este contenedor Openverse pide cuenta (401) y Freesound/Kenney
   dan 403: por eso nuestros efectos se generan con receta (`sala/sonidos/hacer.py`), que también vale según el flujo.
4. **Mezcla**: voz al frente; si un efecto tapa una palabra se baja ESE efecto, no se sube toda la voz. Final a **−14 LUFS
   integrados** y pico real ≤ −1 dBTP. `armar.mjs` ya lo hace (`loudnorm=I=-14:TP=-1.5`): los reels 1 y 2 midieron −14.2.
5. **Entrega completa** cuando el cliente lo pida: MP4, WAV de efectos solos desde 00:00 con la duración exacta, la hoja de
   cues (CSV/JSON) y el archivo de créditos.

Pendiente: probar Earshot (`earshot sfx list` / `earshot sfx check`) para revisar efectos generados; anotado en
`herramientas/PENDIENTES.md`.
