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

## Segunda ronda (5 dic, noche)

| Qué | Dónde | Cómo |
|---|---|---|
| **Fondo animado** (40 s en bucle, 1080p, para Lively) | `animado/` | `vida.html` anima a Temmie con su esqueleto (recargada en su caja del Tem Shop, se estira, camina, come Temmie Flakes y regresa) y `vida-ciclo.mjs` saca 1,200 cuadros; `escena.html` junta el logo vivo (`vivo-bucle.js`: `vivo.js` con frecuencias de 40 s para que el bucle empate), estrellas, fugaces y rayos; `grabar.mjs` graba y `ffmpeg` arma el MP4 |
| **Fondo fijo** | `animado/escena-fija.html` + `fija.mjs` | el mismo cuadro a 4K |
| **Sonidos** (teclas y Windows) | `sonidos/` | `python3.13 sonidos_pc.py` (usa las campanas de `sala/sonidos/hacer.py`); `Instalar-sonidos.ps1` crea el esquema «Grupo Mazi» sin administrador |
| **Rainmeter** (reloj, CPU/RAM/disco, ondas de audio) | `rainmeter/armar.py` | sale la carpeta `GrupoMazi` lista para `Documentos\Rainmeter\Skins` |
| **Teclas Mazi** (sonido al teclear + la tecla con rebote sobre la barra de tareas) | `teclas/Teclas Mazi.ahk` | AutoHotkey v2; no aparece si la barra está escondida o hay pantalla completa. Ctrl+Alt+K lo apaga |

- Temmie es MeshBasic (anime, sin luz): los colores se ven como en su textura. Su caja original la envuelve; aquí va
  enfrente, más angosta (0.55 × 0.62) y girada 28° para que se lea TEM SHOP.
- Los ejes de los huesos, medidos: brazos abajo `upper_arm x −72`; adelante: `upper_armL z −`, `upper_armR z +`;
  codo: `lower_armL z −`, `lower_armR z +`; pierna adelante `upper_leg x −`; rodilla `lower_leg x +`.
- El rebote del busto es un resorte (3.2 Hz, amortiguado .22, tope 1.8 cm) en el sombreado, empujado por la
  aceleración del pecho: el modelo no trae huesos para eso.
- Nada de esto se probó en Windows desde aquí (no hay Windows): Rainmeter, AutoHotkey y el esquema de sonidos van
  con la sintaxis documentada, pero se confirman en la laptop de Carlos.
