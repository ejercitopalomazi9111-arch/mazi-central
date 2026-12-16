/* SERIE «CONVOCATORIA» PARA TODOS LOS PROYECTOS (Carlos, 12 dic: «son alrededor de 90 proyectos, así que serán como 90
   videos; encuentra la manera de optimizar recursos, pero haz todos»).
   Cada renglón es un proyecto: [id, ruta, nombre, tono (0-360), tipo, gancho, qué es, renglón 1, renglón 2, para quién].
   Los renglones 3 a 6 de la voz salen solos (lo que falta y a quién buscamos según el tipo; el 5 y el 6 son iguales en
   todos y su voz se hace UNA vez). Los ya hechos (Fadori, CARYMO, Vitalia, Mazi VR) van en 31-convocatoria-uso.
   Fuera, a propósito: páginas de clientes (no son nuestras para vender), PDFs y videos sueltos, lo de Luis (Alba),
   lo personal y los juegos retirados del portafolio (CLAUDE.md §7). */
export const TIPOS = {   /* de cada lista salen 3, distintas según el proyecto */
  app:     { falta: ['Diseño', 'Pruebas con gente', 'Difusión', 'Una marca', 'Videos', 'Usuarios'], busca: ['Diseñadores', 'Testers', 'Vendedores', 'Editores de video', 'Creadores de contenido', 'Programadores'] },
  escuela: { falta: ['Escuelas que lo usen', 'Diseño', 'Difusión', 'Maestros que lo prueben', 'Una marca', 'Videos'], busca: ['Maestros', 'Diseñadores', 'Vendedores', 'Ilustradores', 'Editores de video', 'Estudiantes'] },
  negocio: { falta: ['Clientes', 'Fotos reales', 'Difusión', 'Videos', 'Una marca'], busca: ['Vendedores', 'Fotógrafos', 'Diseñadores', 'Community managers', 'Editores de video'] },
  juego:   { falta: ['Arte', 'Música', 'Jugadores', 'Sonido', 'Animación'], busca: ['Ilustradores', 'Músicos', 'Streamers', 'Animadores', 'Testers'] },
  ia:      { falta: ['Diseño', 'Documentación', 'Usuarios', 'Videos', 'Una marca'], busca: ['Programadores', 'Diseñadores', 'Vendedores', 'Escritores', 'Editores de video'] },
  vr:      { falta: ['Modelos 3D', 'Sonido', 'Difusión', 'Animación', 'Escuelas que lo usen'], busca: ['Modeladores 3D', 'Animadores', 'Vendedores', 'Músicos', 'Maestros'] },
};
export const tres = (a, i) => [0, 1, 2].map((k) => a[(i * 2 + k) % a.length]);
/* id, ruta, nombre, tono, tipo, gancho (con *énfasis*), qué es, dice 1, dice 2, para */
export const PROYECTOS = [
  ['porra', 'porra/', 'Porra', 48, 'app', 'Tu stream, *editado solo*', 'Clips con música y memes mientras transmites', 'Un chavo de diecisiete años hizo una app que te graba y saca clips sola.', 'Cuando volteas o te ríes, edita al ritmo de la música y un chat reacciona.', 'tu stream o tu canal'],
  ['apuntador', 'teleprompter/', 'Apuntador', 200, 'app', 'Lee *sin trabarte*', 'Un teleprompter que sigue tu voz', 'Un chavo de diecisiete años hizo un teleprompter para el teléfono.', 'Lees tu guion y el texto avanza solo mientras hablas.', 'tus videos'],
  ['puente', 'puente/', 'Puente', 190, 'app', 'Tu compu *en tu teléfono*', 'El teléfono como cámara y control de tu PC', 'Un chavo de diecisiete años conectó su teléfono con su computadora.', 'Con Puente, el teléfono se vuelve cámara, control y pantalla de la compu.', 'tu negocio'],
  ['pluma', 'tintero/', 'Pluma', 24, 'escuela', 'Apuntes *con tu letra*', 'Escribes en el teléfono, sale a mano', 'Un chavo de diecisiete años hizo una app que escribe con letra a mano.', 'Escribes en el teléfono y sale en hojas de libreta, listas para imprimir.', 'tu escuela'],
  ['molde', 'caligrafia/', 'Molde', 30, 'app', 'Tu letra, *en la compu*', 'Un taller para copiar tu forma de escribir', 'Un chavo de diecisiete años hizo un taller para guardar tu letra.', 'Tomas fotos de cómo escribes y Molde arma un perfil para escribir con ella.', 'tu negocio'],
  ['impulso', 'fisica/', 'Impulso', 210, 'escuela', 'La física *se ve*', 'Doce temas de física en 3D', 'Un chavo de diecisiete años hizo un simulador de física en 3D.', 'Tiro parabólico, péndulo, choques y hasta el sistema solar, con su gráfica.', 'tu escuela'],
  ['monarch', 'vr/?monarca', 'MONARCH', 28, 'vr', 'Una mariposa, *nueve materias*', 'Aprender dentro de la realidad virtual', 'Un chavo de diecisiete años hizo una clase en realidad virtual.', 'Una mariposa monarca te guía por nueve materias, con narrador.', 'tu escuela'],
  ['impulso-vr', 'vr/?fisica', 'Impulso VR', 220, 'vr', 'Física *en tus manos*', 'El simulador de física, en realidad virtual', 'Un chavo de diecisiete años metió su simulador de física a la realidad virtual.', 'Los temas de Impulso, ahora alrededor de ti y en el navegador.', 'tu escuela'],
  ['inkwell', 'inkwell/?v=26', 'INKWELL', 260, 'app', 'Lee *sin internet*', 'Cómics y libros en tu teléfono', 'Un chavo de diecisiete años hizo una app para leer y escribir.', 'Guardas cómics y libros para leerlos sin internet, y escribes los tuyos.', 'tu negocio'],
  ['secre', 'secretaria/', 'Secre', 140, 'ia', 'Tu WhatsApp *se contesta solo*', 'Una secretaria con inteligencia artificial', 'Un chavo de diecisiete años hizo una secretaria para WhatsApp.', 'Deja las respuestas listas y atiende a tus clientes cuando no estás.', 'tu negocio'],
  ['sala', 'sala/', 'La Sala', 280, 'ia', 'Varias IAs, *una mesa*', 'Personas e inteligencias artificiales trabajando juntas', 'Un chavo de diecisiete años armó una mesa de trabajo para inteligencias artificiales.', 'Personas y varias IAs ven lo mismo y trabajan en el mismo proyecto.', 'tu empresa'],
  ['cerebro', 'cerebro/', 'Cerebro', 300, 'ia', 'Un error *se paga una vez*', 'La memoria del equipo', 'Un chavo de diecisiete años le hizo una memoria a su equipo.', 'Cada error que costó se guarda con su causa y su arreglo, para no repetirlo.', 'tu empresa'],
  ['colmena', 'entorno/', 'Colmena', 45, 'ia', 'Ve a tu IA *trabajar*', 'Un cuarto en 3D para el equipo de IA', 'Un chavo de diecisiete años hizo un cuarto en 3D para su equipo de inteligencia artificial.', 'Ahí ves en vivo qué está haciendo cada una.', 'tu empresa'],
  ['filo', 'barberias/', 'Filo', 20, 'negocio', 'Tu barbería, *con citas*', 'Páginas de barbería con tienda y reservas', 'Un chavo de diecisiete años hizo cuatro páginas para barberías.', 'Tus clientes apartan su cita y compran productos desde el celular.', 'tu barbería'],
  ['sereno', 'yoga/', 'Sereno', 150, 'negocio', 'Una página *que respira*', 'Para un estudio de yoga', 'Un chavo de diecisiete años hizo la página de muestra de un estudio de yoga.', 'Tiene una forma que respira contigo y las clases a la mano.', 'tu estudio'],
  ['proyecta', 'presentaciones/', 'Proyecta', 30, 'app', 'Cien láminas, *un toque*', 'Presentaciones editadas en lote', 'Un chavo de diecisiete años hizo una app para arreglar presentaciones.', 'Cambia fondos, letras e imágenes de cien láminas de un jalón, desde el teléfono.', 'tu negocio o tu escuela'],
  ['recorte', 'fondos/', 'Recorte', 170, 'app', 'Adiós *al fondo*', 'Quita el fondo de tus fotos', 'Un chavo de diecisiete años hizo una app para quitar fondos.', 'Recorta lo de enfrente de tu foto, como los stickers de WhatsApp.', 'tu negocio'],
  ['tinte', 'recolor/', 'Tinte', 330, 'app', 'Otro color, *misma foto*', 'Cambia el color de lo que quieras', 'Un chavo de diecisiete años hizo una app para cambiar colores en una foto.', 'Cambia el cabello o la ropa de color sin perder sombras ni brillos.', 'tu negocio'],
  ['cartelera', 'carteles/', 'Cartelera', 15, 'negocio', 'Tus anuncios, *en serie*', 'Campañas para redes', 'Un chavo de diecisiete años hizo una app para armar anuncios.', 'Con tus fotos arma una campaña completa para redes, con su calendario.', 'tu negocio'],
  ['membrete', 'reportes/', 'Membrete', 220, 'escuela', 'De foto *a PDF*', 'Tareas listas para entregar', 'Un chavo de diecisiete años hizo una app para entregar tareas.', 'Tomas fotos de tus hojas y te arma el PDF con portada y en formato APA.', 'tu escuela'],
  ['pregon', 'reportes/#aviso', 'Pregón', 40, 'escuela', 'El aviso *en un minuto*', 'Los pendientes del grupo en una imagen', 'Un chavo de diecisiete años hizo una app para los avisos de su grupo.', 'Escribes los pendientes y sale una imagen lista para el chat.', 'tu escuela'],
  ['escoba', 'limpiar/', 'Escoba', 160, 'app', 'Tu galería, *limpia*', 'Encuentra las fotos que sobran', 'Un chavo de diecisiete años hizo una app para limpiar el teléfono.', 'Encuentra fotos repetidas, borrosas y capturas viejas, y te dice cuáles borrar.', 'tu negocio'],
  ['freno', 'tiempo/', 'Freno', 0, 'app', 'Menos *pantalla*', 'Tu plan de tiempo en pantalla', 'Un chavo de diecisiete años hizo una app para usar menos el celular.', 'Armas tu plan y te da los pasos para cumplirlo en el iPhone.', 'tu familia'],
  ['nera', 'jabonera/', 'NERA', 190, 'escuela', 'El jabón, *medido*', 'Cuánto jabón gasta la escuela', 'Un chavo de diecisiete años hizo una app para medir cuánto jabón se gasta.', 'Se registra en el momento, sin internet, y sale a Excel.', 'tu escuela o tu empresa'],
  ['sociedad', 'sociedad/', 'Sociedad', 25, 'escuela', 'Tu escuela, *con voz*', 'La app de la sociedad de alumnos', 'Un chavo de diecisiete años hizo la app de su sociedad de alumnos.', 'Buzón anónimo, votaciones, eventos y torneos, todo en el teléfono.', 'tu escuela'],
  ['radio', 'podcast/', 'Radio Divergentes', 270, 'escuela', 'Tu podcast, *desde el cel*', 'Un estudio de podcast en video', 'Un chavo de diecisiete años hizo un estudio de podcast en el teléfono.', 'Graba, corta los silencios, pone música y exporta el video.', 'tu escuela'],
  ['auxilio', 'cursos/', 'Auxilio', 355, 'escuela', 'Saber *salva*', 'Cursos de primeros auxilios', 'Un chavo de diecisiete años armó cursos de primeros auxilios.', 'Tres cursos listos para presentar, en PDF y en PowerPoint.', 'tu escuela o tu empresa'],
  ['testea', 'guias/istqb-ctfl/entrenamiento/', 'Testea', 205, 'escuela', 'Pasa *la certificación*', 'Entrenamiento para ISTQB', 'Un chavo de diecisiete años hizo un entrenamiento para certificarse en pruebas de software.', 'Practicas con preguntas como las del examen, desde el teléfono.', 'tu escuela o tu empresa'],
  ['examina', 'evaluaciones/', 'Examina', 230, 'escuela', 'Exámenes *sin internet*', 'Evaluaciones que corren offline', 'Un chavo de diecisiete años hizo una app de evaluaciones.', 'Funciona sin internet, así que el examen no se cae.', 'tu escuela'],
  ['surtidor', 'tienda/', 'Surtidor', 35, 'negocio', 'Vende *y reparte*', 'Punto de venta y rutas de reparto', 'Un chavo de diecisiete años hizo un sistema para una distribuidora.', 'Punto de venta, rutas de reparto y tickets, en el teléfono y en la tableta.', 'tu negocio'],
  ['ligas', 'ligas-mazi/', 'Ligas Mazi', 25, 'negocio', 'Tu liga, *en orden*', 'Plataforma para ligas de baloncesto', 'Un chavo de diecisiete años hizo una plataforma para ligas de baloncesto.', 'Equipos, partidos, cuentas y pagos, con cuidado de los datos de los niños.', 'tu liga'],
  ['vitallink', 'vitallink/', 'VitalLink', 0, 'app', 'Cada segundo *cuenta*', 'Centro de comando de emergencias', 'Un chavo de diecisiete años hizo un centro de comando para emergencias.', 'Ve en un mapa los reportes que llegan y a quién se le asigna cada uno.', 'tu municipio o tu empresa'],
  ['life-connect', 'life-connect/', 'Life-Connect', 10, 'app', 'Pide ayuda *rápido*', 'Reportes de emergencia desde el teléfono', 'Un chavo de diecisiete años hizo una app para reportar emergencias.', 'Mandas el reporte desde el teléfono y llega al centro de comando.', 'tu municipio o tu empresa'],
  ['grupo-mazi-web', 'web/', 'Grupo Mazi', 24, 'negocio', 'Si no existe, *se construye*', 'Páginas, apps, video y más', 'Un chavo de diecisiete años tiene una empresa que construye lo que haga falta.', 'Páginas, apps, realidad virtual y videos, todo hecho en casa.', 'tu negocio'],
  ['arsenal', 'vendedores/', 'Arsenal', 35, 'negocio', 'Vende *con todo*', 'Lo que necesita un vendedor', 'Un chavo de diecisiete años armó un kit para sus vendedores.', 'Videos, guías y precios en un solo lugar, para cerrar ventas.', 'vender con nosotros'],
  ['puercos', 'juegos/guerra-de-puercos/v2/', 'Puercos 2', 330, 'juego', 'Cartas *en línea*', 'Guerra de Puercos, el juego de cartas', 'Un chavo de diecisiete años hizo app el juego de cartas de una amiga.', 'Se juega contra la computadora o contra otra persona a distancia.', 'tu comunidad'],
  ['vstiles', 'juegos/vs-tiles/', 'VS TILES', 290, 'juego', 'Ritmo *en 3D*', 'Un juego de ritmo', 'Un chavo de diecisiete años hizo un juego de ritmo en 3D.', 'Historia, colección y comunidad, en el navegador del teléfono.', 'tu comunidad'],
  ['palomazo', 'juegos/palomazo/', 'PALOMAZO', 28, 'juego', 'La música *se hace sola*', 'Ritmo con la paloma', 'Un chavo de diecisiete años hizo un juego de ritmo con la paloma de su empresa.', 'La música se compone sola mientras juegas.', 'tu comunidad'],
  ['crisol', 'juegos/crisol/', 'CRISOL', 25, 'juego', 'Química *de verdad*', 'Un sandbox de píxeles', 'Un chavo de diecisiete años hizo un sandbox de química y física.', 'Mezclas, calientas y conectas electricidad, y todo reacciona de verdad.', 'tu escuela'],
  ['mosca', 'mosca/', 'Mosca', 95, 'juego', 'Un cerebro *real*', 'El cerebro de una mosca, en 3D', 'Un chavo de diecisiete años puso a funcionar el mapa del cerebro de una mosca.', 'Ese cerebro completo maneja tres moscas en 3D.', 'tu escuela'],
  ['cv', 'cv/', 'CV', 210, 'app', 'Tu currículum *en minutos*', 'Arma tu CV desde el teléfono', 'Un chavo de diecisiete años hizo una app para armar tu currículum.', 'Llenas tus datos en el teléfono y sale listo para mandar.', 'tu escuela o tu empresa'],
  ['laboratorio', 'laboratorio/', 'Laboratorio', 280, 'app', 'Animación *que se toca*', 'Demos de animación web', 'Un chavo de diecisiete años armó un laboratorio de animación web.', 'Animaciones que se tocan con el dedo, listas para cualquier página.', 'tu página'],
];
const lista = (a, y = 'y') => a.length > 1 ? a.slice(0, -1).join(', ') + ` ${y} ` + a.at(-1) : a[0];
/* QUE NINGUNO SE PAREZCA (Carlos, 16 dic: «ni se te ocurra hacerlos todos iguales ni demasiado similares»).
   Cada eje tiene un número distinto de opciones (primos entre sí): dos proyectos seguidos no comparten ninguna, y la
   combinación completa no se repite en toda la serie. */
const elige = (i, n, salto = 1) => (i * salto) % n;
const ABRE = [
  (r) => `Un chavo de diecisiete años ${r}`,
  (r) => r.startsWith('hizo ') ? `Esto lo hizo un chavo de diecisiete años: ${r.slice(5)}` : `A los diecisiete años, un chavo ${r}`,
  (r) => r.startsWith('hizo ') ? `¿Sabes quién hizo ${r.slice(5).replace(/\.$/, '')}? Un chavo de diecisiete años.` : `Diecisiete años. Eso tiene el chavo que ${r}`,
  (r) => `Diecisiete años. Eso tiene el chavo que ${r}`,
  (r) => `Mira esto: un chavo de diecisiete años ${r}`,
];
const FALTA = [(f) => `Pero le falta ${lista(f)}.`, (f) => `Lo que no tiene todavía: ${lista(f)}.`, (f) => `Funciona, pero necesita ${lista(f)}.`, (f) => `Le faltan manos: ${lista(f)}.`, (f) => `Para crecer necesita ${lista(f)}.`, (f) => `¿Qué le falta? ${lista(f).replace(/^./, (c) => c.toUpperCase())}.`];
const BUSCA = [(b) => `Buscamos ${lista(b)} que quieran crecer con nosotros, por comisión.`, (b) => `Se buscan ${lista(b)}, con pago por comisión.`, (b) => `Necesitamos ${lista(b)}. Se paga por comisión.`, (b) => `¿Te late? Buscamos ${lista(b)}, y se gana por comisión.`];
const QUIERE = [(p) => `Si lo quieres para ${p}, o quieres invertir, escríbenos.`, (p) => `¿Lo quieres para ${p}? ¿O quieres invertir? Platiquemos.`, (p) => `Se puede comprar para ${p}, y también se puede invertir.`];
const CIERRA = ['Manda QUIERO al WhatsApp. Grupo Mazi.', 'Escribe QUIERO por WhatsApp. Grupo Mazi.', 'Grupo Mazi. Mándanos QUIERO por WhatsApp.', 'Un QUIERO por WhatsApp y platicamos. Grupo Mazi.'];
export function guion(p, i){
  const [, , , , tipo, , , d1, d2, para] = p, T = TIPOS[tipo], f = tres(T.falta, i).map((x) => x.toLowerCase()), b = tres(T.busca, i).map((x) => x.toLowerCase());
  const resto = d1.replace(/^Un chavo de diecisiete años /, '');
  const busca = BUSCA[elige(i, 4, 3)](b);
  return [ABRE[elige(i, 5, 2)](resto), d2, FALTA[elige(i, 6, 5)](f), busca, QUIERE[elige(i, 3)](para), CIERRA[elige(i, 4)]];
}
/* LA RECETA VISUAL: letra, acomodo de la app, fondo, títulos, corte, cierre, sello, canción y voz */
export const LETRAS = ['inter', 'anton', 'bebas', 'marker', 'playfair', 'bungee', 'fraunces', 'oswald', 'chewy', 'mono', 'bodoni'];
export const ACOMODOS = ['centro', 'izq', 'gigante', 'dos', 'muro', 'inclinado', 'polaroid'];
export const FONDOS = ['claro', 'oscuro', 'rayas', 'noche', 'papel', 'neon'];
export const TITULOS = ['pop', 'tragamonedas', 'barrido', 'maquina', 'golpe'];
export const CORTES = ['flash', 'glitch', 'barrido', 'giro', 'negro', 'zoom', 'flash', 'glitch'];
export const CIERRES = ['logo', 'quiero', 'chat', 'sticker'];
export const SELLOS = ['17 AÑOS · DESDE LOS 15 · HECHO EN CASA ·', '', 'HECHO POR UN CHAVO DE 17 AÑOS · QUERÉTARO ·'];
const FALT = ['Le falta <em>mucho</em>', '¿Qué le <em>falta</em>?', 'Todavía <em>no</em> está', 'Lo que <em>necesita</em>', 'Le <em>faltan</em> manos', 'Está <em>a medias</em>', 'Ojo: le <em>falta</em>'];
const BUST = ['<em>Buscamos</em>', 'Te <em>buscamos</em>', '<em>Únete</em>', '¿Eres <em>tú</em>?', 'Se <em>busca</em>'];
const INVT = ['¿Te *interesa*?', '¿Lo *quieres*?', '*Cómpralo* o *invierte*', '¿Es para *ti*?', 'Hazlo *tuyo*', '¿*Entras*?'];
const CHIPS = ['pill', 'nota', 'lista', 'tag', 'bloque'];
export function receta(i){
  return { letra: LETRAS[elige(i, 11, 4)], acomodo: ACOMODOS[elige(i, 7, 3)], fondo: FONDOS[elige(i, 6, 1)], titulos: TITULOS[elige(i, 5, 2)],
    corte: CORTES[elige(i, 8, 3)], cierre: CIERRES[elige(i, 4, 3)], sello: SELLOS[elige(i, 3, 2)], cancion: elige(i, 28, 11), voz: elige(i, 4, 1),
    falT: FALT[elige(i, 7, 2)], busT: BUST[elige(i, 5, 3)], invT: INVT[elige(i, 6, 5)], chips: CHIPS[elige(i, 5, 4)] };
}
