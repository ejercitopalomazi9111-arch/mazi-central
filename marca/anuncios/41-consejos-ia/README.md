# Reel 10 · 5 consejos para trabajar con IA

Reel vertical 1080×1920, ~34 s. Formato «En este pueblo todos…, excepto yo»: un narrador de bloques camina y
demuestra cada consejo con resultados **reales** de una IA (pedido malo → respuesta mala → pedido bueno →
respuesta buena). Cierra con el logo de Grupo Mazi.

## Cómo se abre
- El video ligero (6 MB, H.264, abre en el celular) va aquí mismo: `reel-10-consejos-ia-ligero.mp4`. El completo (45 MB) se rearma con el comando de abajo y sale en `marca/anuncios/salida/` (no se sube al repo por peso).
- La composición en el navegador: `python3 -m http.server 8765` en la raíz del repo y abrir
  `http://localhost:8765/marca/anuncios/41-consejos-ia/index.html`.

## Cómo se edita
| Qué | Dónde |
|---|---|
| Lo que dice la voz y sus tiempos | `guion.json` → `MAZI_LLAVE=… node marca/anuncios/voces.mjs marca/anuncios/41-consejos-ia` |
| Los pedidos y respuestas de la IA | `gen.mjs` → `node gen.mjs` (vuelve a preguntar y reescribe `resultados.json`) |
| Qué pedazo se enseña y qué se marca | `TIPS` en `index.html` (si el texto ya no está en la respuesta, el armado truena y avisa) |
| Música y efectos | `sonido.py` → `python3 sonido.py` |
| Armar el video | `node herramientas/video/armar.mjs marca/anuncios/41-consejos-ia/index.html marca/anuncios/salida/41-consejos-ia.mp4` (con `PREVIA=15` sale una muestra de cuadros) |

## Licencias
- Personajes: «Mini Characters» de Kenney (CC0). Caja: «Cardboard Box 01» de Poly Haven (CC0).
- Música y efectos (incluida la respiración «huss»): generados en `sonido.py`; son nuestros.
- Voz: Google (Orus), la de la casa.
- Letra: Space Grotesk e Inter Tight (SIL Open Font License).
- A las respuestas de la IA que se enseñan se les quitaron los emojis (regla de la casa); el texto es literal.

Guía con los consejos comprobados: `GUIA.md`. Texto para publicar: `PUBLICAR.md`.
