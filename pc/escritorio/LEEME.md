# El escritorio de la PC de Carlos (5 dic 2026)

Fondo, pantalla de bloqueo, los 17 cursores de Windows y los iconos de las carpetas, todo con la marca.

| Qué | Cómo se rehace |
|---|---|
| **Temmie** (la humanoide flaca del Tem Shop, sin su caja) | `node servir.mjs &` y `node foto.mjs "m=temmie-tienda.glb&ocultar=Object_65&w=1300&h=2400&ang=30&tm=no&z=1.04" temmie-grande.png` |
| **Fondo y bloqueo** (3840×2160) | `python3.13 fondo.py escritorio.png` · `python3.13 fondo.py bloqueo.png` |
| **Cursores** (`.cur` de 32 a 128 px y `.ani` de 16 cuadros) | en `cursor/`: `node mano.mjs` (la mano sale del icono «pointer» de Lucide) y `python3.13 cursores.py` |
| **Iconos de carpeta** (`.ico` de 16 a 256) | en `iconos/`: `node hacer.mjs`, y se juntan en `.ico` con PIL (ver `cursores.py` para el formato) |

- La izquierda del fondo va vacía a propósito: ahí caen los iconos del escritorio. Abajo hay 112 px libres para la barra de tareas.
- Temmie usa material sin luz (anime): la luz de borde y el tono se ponen al componer, no en three.js (el sombreado toon con borde inyectado salía negro).
- `Instalar.inf` va en ASCII y con CRLF: Windows no lee bien un INF en UTF-8.
- Temmie es personaje de **Undertale** (Toby Fox); el modelo es «undertale temmie» de **xunbile** (Sketchfab, CC BY 4.0). Uso personal, no se vende.
- El logo es el de `marca/paloma-2026/`; los iconos de dentro de las carpetas son de **Lucide** (ISC).
