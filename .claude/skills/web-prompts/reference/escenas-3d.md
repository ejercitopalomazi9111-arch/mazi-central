# Webs con escena 3D: la receta (de los 5 prompts que pasó Carlos el 11 dic 2026)

Carlos pasó cinco prompts de un carrusel («Rumbo», «Brava», «Torno», «Mora» y «Pausa»): webs de una sola pasada con una
escena 3D. **No se copian tal cual** (vienen en español rioplatense y con marcas inventadas); lo que sirve es el MÉTODO, y
cada giro de los cinco es una demo que le podemos hacer a un cliente de ese giro en Querétaro.

## El método: un prompt que no deja nada por adivinar

1. **Rol + entrega**: «un único `index.html` autocontenido»; librerías por CDN con la versión EXACTA (Three 0.160, GSAP
   3.12.5 + ScrollTrigger). En casa preferimos lo vendorizado (`marca/anuncios/vendor/`; ojo, three ≥ r185 son DOS
   archivos) o CSS 3D cuando alcanza.
2. **Concepto en 3 renglones**: qué es el negocio y qué hace la escena al bajar.
3. **Tokens**: colores con hex, tipografías con pesos, radios, anchos, botones. Las palabras entre asteriscos = itálica + acento.
4. **Layout con TEXTOS EXACTOS**, sección por sección, con medidas (`clamp`, px, vw) y hovers con su duración.
5. **La escena**: cámara (fov y posición), luces, geometría con números (perfiles, radios), materiales, y qué la mueve.
6. **Entrada**: cada pieza con su retraso, duración y curva («t = 0.3 s: las líneas suben desde yPercent 110, stagger .12, 1.1 s expo.out»).
7. **Interacción**, **responsive (< 900 px)**, **rendimiento** (un solo rAF, pausar oculto, resize con debounce) y **checklist**.

## Las técnicas que valen oro

| Técnica | De cuál | Para qué nos sirve |
|---|---|---|
| **Escenario fijo**: sección de 300-400vh con un contenedor `position:sticky; top:0; height:100vh`; el progreso del scroll (0 a 1) decide la etapa | Brava, Torno, Mora | Enseñar varios productos/planes/trabajos sin que la página brinque. **Ya en `/web/` (Trabajo)** |
| **Cambio de etapa = la pieza da una vuelta y cambia de «piel» a media vuelta**; las variables de color de la página se animan | Brava | El teléfono 3D de `/web/` que cambia de pantalla y de fondo con cada proyecto |
| **Marquesina gigante en contorno** detrás (`-webkit-text-stroke`, 30vw, dos filas en sentidos opuestos) | Brava, Mora | Le da ritmo a un fondo vacío sin una sola imagen |
| **Títulos en máscara** (`overflow:hidden` por línea, sube desde 110 %) | todas | Entrada de título que se ve cara |
| **Morph por scroll** de una forma (perfiles de torno interpolados) | Torno | Producto que «se arma» al bajar (pastelería, carpintería, joyería) |
| **Globo de puntos con rutas** (círculo máximo con slerp; nunca Bézier de un punto) | Rumbo | Agencias de viajes, mensajería, cobertura de reparto |
| **Anillo de afiches 3D** que gira con scroll y adelanta el que tiene el mouse | Mora | Portafolios (fotógrafos, diseñadores, la propia agencia) |
| **Forma que respira** (shader de ruido, ciclo 4-2-4) | Pausa | Yoga, spa, psicología, consultorios |

## Los tropiezos que ellos mismos anotaron (y que coinciden con los nuestros)

- El estado inicial escondido se pone con GSAP (`gsap.set`), **nunca con un `transform` en el CSS**: GSAP lo lee como px y el título se queda escondido.
- Un título largo junto a la pieza 3D se **mide** al cargar y en cada resize, y se achica si invade.
- Lo que se cambia (texturas, pantallas, etiquetas) se crea al cargar y sólo se intercambia: cero parpadeo (regla 13).
- En CSS 3D, **cada papá entre la perspectiva y las caras necesita `transform-style: preserve-3d`**; si uno lo pierde, la
  cara de atrás sale como la de enfrente en espejo (pasó en `/web/` el 11 dic).

## Demos por giro que salen de aquí (para la lista de prospectos)

Restaurantes y barberías ya tienen demo. Siguientes, en este orden: **yoga/spa** (forma que respira), **pastelería o
taller** (morph de torno), **agencia de viajes** (globo), **fotógrafo/diseñador** (anillo).
