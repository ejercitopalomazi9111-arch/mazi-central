/* La Central (Nido): qué proyectos hay, cómo se llaman y cuál es su logo.
   Carlos, 2 de diciembre: «a todo proyecto que tengamos créale un logo y ponle un nombre específico, para que
   siempre sepamos de qué carajos estamos hablando».

   Cada proyecto lleva:
     n    el NOMBRE (una o dos palabras; es como le decimos)
     q    qué es, en tres o cuatro palabras (el nombre viejo, para no perderse)
     img  su logo de verdad, si ya tiene uno (la ruta publicada)
     ico  si no tiene: el ícono de Lucide que lo dibuja…
     h    …y el tono de su color (0-360). Con los dos se compone su logo en `armar.mjs`.
   Los textos largos (resumen, detalle, fecha) salen de `extraido.json`, que es la central de antes, por `href`.
   Para agregar algo: se pone aquí y se corre `node central/armar.mjs`. */

export const SECCIONES = [
  ['nuevo', 'Lo último'],
  ['casa', 'Apps de la casa'],
  ['ia', 'Equipo de IA'],
  ['clientes', 'Clientes'],
  ['herramientas', 'Herramientas'],
  ['escuela', 'Escuela'],
  ['plataformas', 'Plataformas'],
  ['ventas', 'Ventas'],
  ['marca', 'Marca y anuncios'],
  ['juegos', 'Juegos'],
  ['personal', 'Personal'],
  ['taller', 'Piezas internas'],
  ['fuera', 'Publicado fuera'],
  ['codigo', 'Código y respaldo'],
];

/* Lo que no estaba en la central de antes: lleva su propio resumen y detalle. */
export const NUEVOS = {
  'teleprompter/': {
    desde: '2026-12-07',
    resumen: 'Teleprompter que baja solo con tu voz: lees en la compu y grabas con el teléfono.',
    detalle: 'Abres la página en la compu (Edge o Chrome), das <b>Empezar</b> y el texto va bajando conforme hablas: lo dicho se pone gris y lo que sigue en amarillo. <b>Texto</b> para pegar otro guion, flechas para moverlo a mano, <b>Espejo</b> si usas cristal. Trae cargado el guion del video de Educación Física.',
  },
  'puente/': {
    desde: '2026-12-06',
    resumen: 'La pantalla de tu PC en el teléfono (VRChat, un juego o lo que sea), derecho o acostado.',
    detalle: 'Tu PC en el bolsillo. Emparejas el teléfono una vez y luego sólo tocas <b>Mi PC</b>, desde donde estés. Modos: <b>Normal</b>, <b>VR</b>, <b>Tocar</b> (tu dedo es el mouse) y <b>Deck</b> con tableros de General, Streaming (OBS), Gaming, Edición, Equipo (volumen, limpiar RAM, apagar…) y Macros. Teclado del teléfono o uno conectado, Matzi por voz con la voz de Jorge y un <b>cuarto 3D</b> en VR (tu PC en una pantalla curva, tus manos, el índice es el mouse). Desde otra red, si no conecta directo, la imagen se va por La Sala (gratis). <b>Dormir</b> y <b>Prender</b> la PC desde el teléfono, o suspenderla y que despierte sola a una hora. Necesita <b>MAZI HUB</b> 0.11 y, para que arranque sola, «Puente al encender» del Kit. <a href="puente/telefono.html">Abrir en el teléfono</a>.',
  },
  'estudia/': {
    desde: '2026-12-19',
    resumen: 'Guías para aprender a mano Packet Tracer y Python: niveles cortos, juegos, retos y videos.',
    detalle: 'Dos guías de 13 niveles cada una. <b>Packet Tracer</b>: cables, IP, consola de práctica que se porta como la de Cisco (misiones de switch, VLAN, router e IPv6), TCP/UDP, FTP, correo y DNS. <b>Python</b>: el código corre en el teléfono, con «paso a paso» que enseña cada variable y retos que se revisan solos. El avance se guarda en el teléfono. <a href="estudia/packet-tracer.html">Packet Tracer</a> · <a href="estudia/python.html">Python</a>.',
  },
  'habilidades/': {
    desde: '2026-12-08',
    resumen: 'El video de Educación Física de Carlos, editado y en partes que se pasan solas.',
    detalle: 'Doce partes de un minuto, cada una editada aparte: portada, escudo de la escuela todo el video, zoom a la cara, tarjetas con cada concepto y subtítulos. Se reproducen una tras otra sin descargar nada.',
  },
  'porra/': {
    desde: '2026-12-16',
    resumen: 'Te sientes acompañado: un live de todo el día con chat, memes y clips editados al ritmo del funk.',
    detalle: 'Tu cámara (y/o tu pantalla) en una esquina con <b>EN VIVO</b> y un chat que comenta en varios idiomas, cada mensaje con su inglés. Cuando haces algo (volteas, te ríes, toses, avientas algo) un escáner te sigue la cara y sale un clip: <b>volteos</b> al golpe del funk, <b>5 clips antes y durante</b>, gente reaccionando, la <b>diabólica</b> en rojo con 666 o el circulito rojo. De vez en cuando, <b>pat pat</b> o <b>bonk</b>. Y si no quieres salir en cámara, un <b>avatar</b>: una <b>VTuber 3D</b> que te sigue la cara y el gesto, o un <b>PNGTuber</b> que abre la boca con tu micrófono, parpadea y cambia de cara (feliz, enojada, triste, sorprendida) con las teclas. Con la llave de La Sala, la IA ve qué hiciste y le pone título. Fondo verde para usarla en OBS. Todo corre en tu compu.',
  },
  'tintero/': {
    desde: '2026-12-02',
    resumen: 'Tus apuntes con tu letra, en el teléfono. Sale en PDF para imprimir o calcar.',
    detalle: 'Escribes o pegas el texto y se acomoda solo en hojas de tu libreta, con <b>tu letra de verdad</b> (el perfil de Molde). Diez herramientas: texto, título, lista, fórmula, icono, gráfica, tabla, flecha, círculo y adorno; tocas para cambiar y arrastras para mover. PDF carta o libreta, normal o alta calidad, <b>tinta de pluma</b> o <b>para calcar</b>. Funciona sin internet y nada sale de tu teléfono.',
  },
  'vitalia2/': {
    desde: '2026-12-01',
    resumen: 'App de salud: agua, platos con IA, ejercicio, alerta por micrófono y mapa al hospital.',
    detalle: 'La versión 2, con todos los módulos funcionando. <a href="vitalia/">La versión 1</a>.',
  },
  'podcast/': {
    desde: '2026-10-05',
    resumen: 'El podcast de Ética del 3.1: estudio para grabar y editar, y su presentación.',
    detalle: 'Graba en video o audio, corta silencios, pone nombres y música, y exporta para YouTube y redes. <a href="podcast/presentacion/video.html">La presentación del podcast</a>.',
  },
};

export const P = {
  /* ── lo último ── */
  'estudia/':                 { n: 'Estudia', q: 'Packet Tracer y Python', s: 'nuevo', img: 'estudia/icono.svg', dest: 1 },
  'habilidades/':             { n: 'Habilidades', q: 'Video de E.F.', s: 'nuevo', img: 'habilidades/escudo.png' },
  'porra/':                   { n: 'Porra', q: 'Tu live de todo el día', s: 'nuevo', img: 'porra/logo.svg', dest: 1 },
  'teleprompter/':            { n: 'Apuntador', q: 'Teleprompter por voz', s: 'nuevo', img: 'teleprompter/icono.svg', dest: 1 },
  'puente/':                  { n: 'Puente', q: 'Tu PC en el teléfono', s: 'nuevo', img: 'puente/icono.svg' },
  'tintero/':                 { n: 'Pluma', q: 'Apuntes con tu letra', s: 'nuevo', img: 'tintero/marca/pluma.svg', dest: 1 },
  'vitalia2/':                { n: 'Vitalia 360', q: 'App de salud', s: 'nuevo', img: 'vitalia2/icono-192.png' },
  'caligrafia/':              { n: 'Molde', q: 'Taller de letra', s: 'nuevo', ico: 'feather', h: 28 },
  'fisica/':                  { n: 'Impulso', q: 'Simulador de física', s: 'nuevo', img: 'fisica/icono-192.png' },

  /* ── apps de la casa ── */
  'carymo/':                  { n: 'CARYMO', q: 'Aprender de todo', s: 'casa', img: 'carymo/marca/icono-180.png', dest: 1 },
  'vr/':                      { n: 'Mazi VR', q: 'El visor propio', s: 'casa', ico: 'glasses', h: 195 },
  'vr/?monarca':              { n: 'MONARCH', q: 'La mariposa en VR', s: 'casa', img: 'monarch/mariposa.webp' },
  'vr/?fisica':               { n: 'Impulso VR', q: 'Física en 3D', s: 'casa', ico: 'orbit', h: 210 },
  'inkwell/?v=26':            { n: 'INKWELL', q: 'Leer y escribir', s: 'casa', img: 'inkwell/marca/inkwell.svg' },
  'secretaria/':              { n: 'Secre', q: 'Secretaria de WhatsApp', s: 'casa', ico: 'message-circle-heart', h: 145 },

  /* ── equipo de IA ── */
  'sala/':                    { n: 'La Sala', q: 'La mesa de las IAs', s: 'ia', img: 'sala/icono.svg' },
  'cerebro/':                 { n: 'Cerebro', q: 'La memoria del equipo', s: 'ia', ico: 'brain', h: 340 },
  'entorno/':                 { n: 'Colmena', q: 'El cuarto 3D de las IAs', s: 'ia', ico: 'hexagon', h: 45 },

  /* ── clientes ── */
  'urban-pest/centro/?muestra': { n: 'Urban Pest · Centro', q: 'Bot y centro del dueño', s: 'clientes', img: 'urban-pest/web/img/sello.png' },
  'urban-pest/web/':          { n: 'Urban Pest · Web', q: 'La página nueva', s: 'clientes', img: 'urban-pest/web/img/sello.png' },
  'm-41ea842b/':              { n: "Smiley's · Completa", q: 'Página de $6,000', s: 'clientes', img: 'm-41ea842b/img/logo.svg', dest: 1 },
  'm-41ea842b/basica/':       { n: "Smiley's · Esencial", q: 'Página básica', s: 'clientes', img: 'm-41ea842b/img/logo.svg' },
  'district-roll/':           { n: 'District Roll', q: 'Sushi: carta y pedidos', s: 'clientes', img: 'district-roll/img/icono-192.png' },
  'barberias/':               { n: 'Filo', q: 'Las 4 páginas de barbería', s: 'clientes', ico: 'scissors', h: 18 },
  'yoga/':                    { n: 'Sereno', q: 'Demo de estudio de yoga: la forma que respira', s: 'clientes', ico: 'wind', h: 260 },
  'toydarians/':              { n: 'Toydarians', q: 'Tienda de figuras', s: 'clientes', img: 'toydarians/marca/logo.webp', fondo: '#22160D' },
  'vendedores/videos/18-geraldmed-tu-evento.mp4': { n: 'GERALDMED', q: 'Paramédicos: 4 videos', s: 'clientes', ico: 'ambulance', h: 0 },
  'https://bigtigermx.github.io/Fernanda-Berm-dez/': { n: 'Fernanda Ramos', q: 'Su página y su CV', s: 'clientes', ico: 'leaf', h: 150 },
  'https://bigtigermx.github.io/Ricardo/': { n: 'Ricardo Garrido', q: 'Abogado: página y CV', s: 'clientes', ico: 'scale', h: 215 },

  /* ── herramientas ── */
  'presentaciones/':          { n: 'Proyecta', q: 'Presentaciones en lote', s: 'herramientas', ico: 'presentation', h: 25 },
  'fondos/':                  { n: 'Recorte', q: 'Quitar fondos', s: 'herramientas', ico: 'scissors-line-dashed', h: 185 },
  'recolor/':                 { n: 'Tinte', q: 'Cambiar color', s: 'herramientas', ico: 'paintbrush', h: 330 },
  'carteles/':                { n: 'Cartelera', q: 'Anuncios para redes', s: 'herramientas', ico: 'megaphone', h: 12 },
  'reportes/':                { n: 'Membrete', q: 'Reportes y tareas a PDF', s: 'herramientas', ico: 'file-text', h: 205 },
  'reportes/#aviso':          { n: 'Pregón', q: 'Avisos del 3.1', s: 'herramientas', ico: 'bell-ring', h: 40 },
  'limpiar/':                 { n: 'Escoba', q: 'Limpiar fotos', s: 'herramientas', ico: 'brush-cleaning', h: 165 },
  'tiempo/':                  { n: 'Freno', q: 'Tiempo en pantalla', s: 'herramientas', ico: 'hourglass', h: 355 },
  'explorador/':              { n: 'Brújula', q: 'Todo el GitHub', s: 'herramientas', ico: 'compass', h: 220 },
  'jabonera/':                { n: 'NERA', q: 'Consumo de jabón', s: 'herramientas', ico: 'droplets', h: 190 },

  /* ── escuela ── */
  'fadori/':                  { n: 'Fadori', q: 'Pedidos sin filas', s: 'escuela', img: 'fadori/marca/apple-touch-icon.png', dest: 1 },
  'sociedad/':                { n: 'Sociedad', q: 'Sociedad de Alumnos', s: 'escuela', img: 'sociedad/icon-192.png' },
  'podcast/':                 { n: 'Radio Divergentes', q: 'Podcast de Ética', s: 'escuela', img: 'podcast/marca/radio-divergentes.svg' },
  'cursos/':                  { n: 'Auxilio', q: 'Cursos de primeros auxilios', s: 'escuela', ico: 'cross', h: 0 },
  'escuela/tripticos-sedentarismo/Triptico-1-sedentarismo.pdf': { n: 'Trípticos', q: 'Sedentarismo, 5 PDFs', s: 'escuela', ico: 'book-open', h: 100 },
  'escuela/patrones/mis-patrones-saludables.xlsx': { n: 'Patrones', q: 'Tabla saludable (Excel)', s: 'escuela', ico: 'sheet', h: 135 },
  'guias/istqb-ctfl/entrenamiento/': { n: 'Testea', q: 'Certificación ISTQB', s: 'escuela', ico: 'badge-check', h: 200 },
  'campana/':                 { n: 'Campaña', q: 'Expediente del comité', s: 'escuela', img: 'campana/cet/logo.png' },
  'evaluaciones/':            { n: 'Examina', q: 'Evaluaciones sin internet', s: 'escuela', ico: 'clipboard-check', h: 175 },
  'manzanilla/':              { n: 'Manzanilla', q: 'Sitio de la escuela', s: 'escuela', ico: 'flower-2', h: 55 },
  'https://guanajuato-trip.netlify.app/': { n: 'Guanajuato', q: 'Crónica del viaje', s: 'escuela', ico: 'map', h: 30 },

  /* ── plataformas ── */
  'tienda/':                  { n: 'Surtidor', q: 'Venta y reparto', s: 'plataformas', img: 'tienda/nucleo/iconos-app/apple-touch-icon.png' },
  'ligas-mazi/':              { n: 'Ligas Mazi', q: 'Ligas de baloncesto', s: 'plataformas', ico: 'trophy', h: 32 },
  'alba/':                    { n: 'Alba', q: 'La app del ciclo', s: 'plataformas', img: 'alba/icono-192.png' },
  'vitallink/':               { n: 'VitalLink', q: 'Centro de comando', s: 'plataformas', ico: 'heart-pulse', h: 355 },
  'life-connect/':            { n: 'Life-Connect', q: 'Reporte de emergencias', s: 'plataformas', img: 'life-connect/icon-192.png' },

  /* ── ventas ── */
  'web/':                     { n: 'Grupo Mazi', q: 'Nuestra página', s: 'ventas', img: 'marca/paloma-2026/icono-512.png', dest: 1 },
  'sitio/':                   { n: 'Vitrina', q: 'El sitio de julio', s: 'ventas', ico: 'app-window', h: 230 },
  'vendedores/':              { n: 'Arsenal', q: 'Todo para vendedores', s: 'ventas', ico: 'briefcase', h: 28 },
  'web/Grupo-Mazi-cotizacion-2026.pdf': { n: 'Tarifario', q: 'Cotización 2026', s: 'ventas', ico: 'receipt-text', h: 140 },
  'empresa/ventas/Vender-con-Grupo-Mazi.pdf': { n: 'Conferencia', q: 'Vender con Grupo Mazi', s: 'ventas', ico: 'mic-vocal', h: 15 },
  'empresa/ventas/Guia-del-vendedor.pdf': { n: 'Guía', q: 'Guía del vendedor', s: 'ventas', ico: 'book-open-check', h: 210 },
  'empresa/ventas/Chuleta-de-Carlos.pdf': { n: 'Chuleta', q: 'Qué decir en cada lámina', s: 'ventas', ico: 'sticky-note', h: 50 },

  /* ── marca ── */
  'vendedores/videos/01-no-somos-una-agencia-mas.mp4': { n: 'Anuncios', q: '17 videos de la casa', s: 'marca', ico: 'clapperboard', h: 5 },
  'marca/logo.html':          { n: 'Identidad', q: 'El logo y cómo se usa', s: 'marca', img: 'marca/paloma-2026/icono-512.png' },
  'marca/cubo/final/animacion.html': { n: 'M Cubo', q: 'La M volviéndose cubo', s: 'marca', ico: 'box', h: 270 },
  'marca/propuestas/':        { n: 'Propuestas', q: '200 logos y el consejo', s: 'marca', ico: 'shapes', h: 300 },
  'marca/posters/posters.html': { n: 'Pósters', q: '12 de dos caras', s: 'marca', ico: 'image', h: 35 },
  'marca/video/grupo-mazi.html': { n: 'Comercial', q: 'El video de la casa', s: 'marca', ico: 'film', h: 20 },
  'vendedores/videos/22-barberias-todo.mp4': { n: 'Filo · Video', q: 'Mega video de barberías', s: 'marca', ico: 'scissors', h: 18 },
  'marca/anuncios/22-barberias/guion.html': { n: 'Filo · Guion', q: 'Lo que dices en el video', s: 'marca', ico: 'scroll-text', h: 18 },
  'vendedores/videos/23-a-humano.mp4': { n: 'Memes GMod', q: '3 videos de risa', s: 'marca', ico: 'drama', h: 60 },

  /* ── juegos ── */
  'juegos/guerra-de-puercos/v2/': { n: 'Puercos 2', q: 'Guerra de Puercos nueva', s: 'juegos', ico: 'piggy-bank', h: 345, dest: 1 },
  'juegos/guerra-de-puercos/': { n: 'Puercos', q: 'La original', s: 'juegos', ico: 'piggy-bank', h: 330 },
  'juegos/vs-tiles/':         { n: 'VS TILES', q: 'Ritmo: EXÓRCIST', s: 'juegos', ico: 'music-4', h: 285 },
  'juegos/palomazo/':         { n: 'PALOMAZO', q: 'Ritmo con la paloma', s: 'juegos', ico: 'bird', h: 25 },
  'juegos/crisol/':           { n: 'CRISOL', q: 'Sandbox de química', s: 'juegos', ico: 'flask-conical', h: 22 },
  'mosca/':                   { n: 'Mosca', q: 'Cerebro real de mosca', s: 'juegos', ico: 'bug', h: 90 },
  'pacto-roto/':              { n: 'El Pacto Roto', q: 'RPG de mundo abierto', s: 'juegos', img: 'pacto-roto/arte/museo/circulo_magico.jpg' },
  'kernel-lock.html':         { n: 'KERNEL://LOCK', q: 'Escape room', s: 'juegos', ico: 'lock-keyhole', h: 160 },
  'romero/':                  { n: 'Hoja de Romero', q: 'Cocina y campo', s: 'juegos', img: 'romero/icon-192.png' },
  'https://ejercitopalomazi9111-arch.github.io/torre-infinita/': { n: 'Torre Infinita', q: 'Roguelike de 9111 pisos', s: 'juegos', ico: 'castle', h: 210 },

  /* ── personal ── */
  'herramientas/moda/anuncios.html': { n: "All's fashion", q: 'Anuncios de la tienda', s: 'personal', ico: 'shirt', h: 335 },
  'pinguinos/':               { n: 'Pingüinera', q: 'Registro de peluches', s: 'personal', img: 'pinguinos/icono-192.png' },
  'sylcred/cielo.html':       { n: 'Sylcred', q: 'Quién soy yo', s: 'personal', ico: 'sparkles', h: 45 },
  'cv/':                      { n: 'CV', q: 'Tu currículum', s: 'personal', ico: 'id-card', h: 205 },
  'demo/':                    { n: 'El minuto antes', q: 'Demo de Ligas Mazi', s: 'personal', ico: 'timer', h: 32 },
  'laboratorio/':             { n: 'Laboratorio', q: 'Animación web', s: 'personal', img: 'laboratorio/paloma.svg' },
  'lamina/':                  { n: 'Lámina', q: 'Defectos del diseño web', s: 'personal', ico: 'layers', h: 190 },
  'luz/':                     { n: 'Solsticio', q: 'El año en luz', s: 'personal', ico: 'sun', h: 45 },

  /* ── piezas internas ── */
  'juegos/vs-tiles/herramientas/ver-baile.html': { n: 'VS TILES · Taller', q: 'Bailes, retratos, notas', s: 'taller', ico: 'wrench', h: 285 },
  'm-41ea842b/scripts/compartir.html': { n: "Smiley's · Taller", q: 'Caja, horno, letra', s: 'taller', ico: 'wrench', h: 15 },

  /* ── publicado fuera ── */
  'https://inscripcion-geraldmed-curso.netlify.app/': { n: 'Inscripción GeraldMed', q: 'Registro del curso', s: 'fuera', ico: 'clipboard-pen', h: 0 },
  'https://luz-del-conocimiento-louvre.netlify.app/': { n: 'Louvre', q: 'Luz del conocimiento', s: 'fuera', ico: 'landmark', h: 40 },
  'https://our-magical-trip.netlify.app/': { n: 'Magical Trip', q: 'Viaje en fotos', s: 'fuera', ico: 'plane', h: 195 },
  'https://velvety-parfait-5345b5.netlify.app/': { n: 'Parfait', q: 'Publicado en Netlify', s: 'fuera', ico: 'ice-cream-cone', h: 330 },
  'https://venerable-bombolone-d2df4e.netlify.app/': { n: 'Bombolone', q: 'Publicado en Netlify', s: 'fuera', ico: 'donut', h: 30 },

  /* ── código ── */
  'https://github.com/ejercitopalomazi9111-arch/palomazi': { n: 'palomazi', q: 'El respaldo privado', s: 'codigo', ico: 'shield-check', h: 150 },
  'https://github.com/ejercitopalomazi9111-arch/torre-infinita': { n: 'torre-infinita', q: 'Código del juego', s: 'codigo', ico: 'folder-git-2', h: 210 },
  'https://github.com/ejercitopalomazi9111-arch/VitalLink': { n: 'VitalLink · código', q: 'Repositorio', s: 'codigo', ico: 'folder-git-2', h: 355 },
  'https://github.com/ejercitopalomazi9111-arch?tab=repositories': { n: 'Repos', q: 'Todos los repositorios', s: 'codigo', ico: 'library', h: 220 },
};

/* Lo que se junta en otra tarjeta (su detalle se agrega al de la que lo recibe). */
export const JUNTAR = {
  'fadori/pantalla.html': 'fadori/',
  'cursos/ver.html': 'cursos/',
  'podcast/presentacion/video.html': 'podcast/',
};
