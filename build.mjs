#!/usr/bin/env node
/* ══════════════════════════════════════════════════════════════════════════
   ARMAR EL SITIO · `node build.mjs` → carpeta `dist/`
   ──────────────────────────────────────────────────────────────────────────
   Por qué existe, porque no es obvio: el primer despliegue en Cloudflare
   falló con "Asset too large" — trató de subir el repo ENTERO como si fuera
   público, incluido `.git` de 55 MB.

   Y el problema de fondo no era el tamaño: era que **servir la raíz del repo
   publica todo lo que hay en el repo**. GitHub Pages nunca publicó `.claude/`
   por su cuenta; Cloudflare sí lo haría, junto con el CLAUDE.md —que trae
   cosas del negocio— y el código del servidor.

   Así que no se sirve la raíz. Se arma una carpeta con lo que SÍ va, y esa
   lista está aquí abajo, a la vista. Si algo no se publicó, se revisa esta
   lista y se acabó el misterio.
   ═════════════════════════════════════════════════════════════════════════ */
import { cp, rm, mkdir, readdir, stat, writeFile } from 'node:fs/promises';
import { existsSync, readdirSync } from 'node:fs';
import { join, dirname } from 'node:path';

const RAIZ = dirname(new URL(import.meta.url).pathname);
const DIST = join(RAIZ, 'dist');

/* Lo que se publica. Carpetas completas y archivos sueltos de la raíz. */
const VA = [
  'index.html', 'manifest.webmanifest', 'icon-192.png', 'icon-512.png',
  '_headers', 'kernel-lock.html',
  'fadori', 'sitio', 'marca', 'explorador', 'reportes', 'evaluaciones', 'avisos',
  'sala', 'carymo', 'campana', 'cerebro', 'entorno', 'bodega', 'demo', 'laboratorio',
  'jabonera', 'cv',
  'web',                                        // la página nueva de Grupo Mazi (29 de octubre)
  /* Visor de la propuesta de Consultoría Libra y GERALDMED a la UTEQ (23 dic: «un link que cualquiera pueda abrir
     desde cualquier computadora»). Páginas como imágenes y el PDF de cada documento. */
  'libra-uteq',
  'geraldmed',                                  // GERALDMED Central: centro de mando prehospitalario (FRAP, guía clínica, farmacopedia, simulación)
  'vitalia',                                    // VITALIA 360: demo de app de salud para un cliente (1 de diciembre)
  'pastorela',                                  // Rúbrica digital de pastorela, navideña, sobre 100 (3 de diciembre)
  'vitalia2',                                   // VITALIA 360 v2: todos los módulos funcionando (1 de diciembre)
  /* Urban Pest: SÓLO el chat central (Carlos, 11 nov: «publica todo para ir probando»).
     El bot vive en el servidor de La Sala (/api/urban); su código no se publica. */
  'urban-pest/chat',
  /* y la página nueva que le proponemos (Luna, 12 nov): Carlos la revisa aquí mientras el cliente aprueba */
  'urban-pest/web',
  /* la carpeta de cumplimiento que se le promete a cada planta (12 nov): ?c=<link de la planta> */
  'urban-pest/carpeta',
  'urban-pest/cotizacion',
  'urban-pest/centro',
  'juegos',
  'ligas-mazi', 'pacto-roto', 'romero', 'inkwell', 'vitallink', 'life-connect',
  'manzanilla', 'herramientas',
  /* La lámina: el atlas del departamento de diseño. Sin esta línea la carpeta
     existe en el repo y NO en el sitio, y el enlace devuelve 404. */
  'lamina',
  /* El año en luz. Se publica ENTERA —CSS, módulos y fuentes— porque no es un
     archivo suelto como la lámina: es un sitio normal de varios archivos, y si
     falta uno la página carga a medias sin decir por qué. */
  'luz',
  /* las guías de formación: el PDF de estudio y la app de entrenamiento. Sin
     esta línea la carpeta existe en el repo y NO en el sitio, y el enlace que
     se le pasa a alguien devuelve 404 — que es exactamente lo que pasó. */
  'guias',
  /* El escaparate de Toydarians, para poder probarlo mientras el cliente
     aprueba y Carlos le crea su repo propio.
     ⚠ ESTE COMENTARIO DECÍA «es UN archivo con todo dentro, así que basta la
     carpeta». Ya no: el sitio son `index.html` + `estilo.css` + `motor.js` +
     `marca/` + `fotos/`. Iba todo empotrado como data URI y eso costaba 12.7
     SEGUNDOS de pantalla en blanco en un teléfono. La carpeta sigue bastando
     —se copia entera menos `taller/`—, pero por otra razón. */
  'toydarians',
  /* La app de venta y reparto (tienda/PLAN.md). Se publica para que Carlos la
     recorra en la vista previa de rama; es un negocio DE MUESTRA con franja que
     lo dice, y la página lleva noindex. Los datos viven en Supabase: de la
     carpeta no se publican ni el crudo, ni las migraciones, ni la muestra. */
  'tienda',
  /* Presentaciones: abrir un .pptx y cambiarlo en lote, con IA por La Sala.
     Las pruebas se quedan fuera solas (pruebas-*.mjs). */
  'presentaciones',
  /* Quitar fondos, sola: la misma pieza de Presentaciones (recorte.js) sin
     abrir una presentación. Lee su motor de ../presentaciones/. */
  'fondos',
  /* Taller de letra (Carlos, 29 nov; rediseño de Luna, 30 nov): reconstruir y reproducir manuscritos con la
     caligrafía de quien los escribió. Cada hoja exportada lleva abajo el sello «Documento no oficial», que no
     se puede quitar. jsPDF y opentype.js van en vendor/. Los perfiles de letra de personas reales NO van aquí. */
  'caligrafia',
  /* Tintero (Carlos, 2 dic): tus apuntes con tu letra, en el teléfono. Lee el perfil del Taller de letra, que se
     carga desde el teléfono y se queda en él: ninguna letra de una persona real va en este repo. */
  'tintero',
  /* Porra (Carlos, 16 dic): tu live de todo el día — clips-meme de tu cámara y tu pantalla al ritmo del funk, chat
     que reacciona, pat pat y bonk. Todo corre en la compu; usa el motor de MediaPipe de ../presentaciones/. */
  'porra',
  /* Carteles para redes: marca + producto → anuncios en seis estilos y a lote.
     Lee las texturas, los iconos y el quitafondos de ../presentaciones/, y el
     lector de Excel de ../tienda/. */
  'carteles',
  /* Cambiar color: cabello y ropa sin perder sombras. Trae su modelo de
     partes (vendor/, 16 MB) y usa el motor de MediaPipe de ../presentaciones/. */
  'recolor',
  /* Las tres presentaciones de primeros auxilios para bajarlas (PDF, editable
     y «para celular»). Carlos las pidió aquí para descargarlas y pasarle el
     link al cliente. El archivo más pesado mide 21 MB: el tope de Cloudflare
     por archivo es 25 MiB. */
  'cursos',
  /* Limpiar fotos: propone qué borrar (repetidas, ráfagas, borrosas, negras,
     capturas viejas) y arma la lista para el atajo que las borra. */
  'limpiar',
  /* Tiempo en pantalla: el plan de Carlos y los pasos de Tiempo en pantalla
     del iPhone con sus apps, horas y límites. */
  'tiempo',
  /* Smiley's Wings & Pizza: página y menú con QR que hizo Luis (Godines). Su
     casa es BigTigerMX/smileys-wp, pero esta sesión no puede escribir ahí; Carlos
     pidió subirla aquí mientras tanto. El QR de la página apunta a donde se abra. */
  'smileys',
  /* District Roll: menú digital con pedido por WhatsApp. Por ahora con carta de EJEMPLO y el
     WhatsApp de Grupo Mazi para probar; la página lo avisa arriba hasta que llegue la carta real. */
  'district-roll',
  /* Cuatro páginas de muestra para vender a barberías (Esencial, dos Completas y una A la medida), con
     reservas que llegan por WhatsApp. Los negocios son ficticios y la página lo dice arriba. */
  'barberias',
  'yoga',                                       // demo de giro: estudio de yoga con la forma que respira (11 dic)
  /* la página para vendedores (Carlos, 4 nov): la cotización, los demos, los videos y los pósters en un link */
  'vendedores',
  /* Mis pingüinos: el registro de los peluches de pingüino de una amiga de Carlos (foto,
     nombre y cuántos tiene). Todo se guarda en su teléfono; trae respaldo a archivo. */
  'pinguinos',
  /* Tres moscas con el cerebro real de FlyWire (proyecto personal de Carlos). Lleva el conectoma
     comprimido en dos piezas de < 20 MB: Cloudflare no sirve archivos de más de 25 MiB. */
  'mosca',
  /* Estudio de podcast: grabar, limpiar el audio, intro compuesta por código,
     MP3 y portada, todo en el teléfono. Carlos lo pidió para un podcast de
     la escuela. Trae el codificador LAME (vendor/, LGPL) con su licencia. */
  'podcast',
  /* Mazi VR (18 nov): el «Quest» propio de Carlos, un iPhone en un visor y un control de PlayStation.
     Usa la cámara (realidad mixta): su regla va en _headers. */
  'vr',
  /* Puente (6 dic): VRChat de la PC en el iPhone como visor, con giroscopio y gestos de las manos (mazi-os/hub hace de ayudante) */
  'puente',
  /* Apuntador (7 dic): teleprompter que baja solo con tu voz; usa el micrófono (su regla va en _headers). */
  'teleprompter',
  /* Simulador de física para teléfono (Carlos, 30 nov: «no solamente en VR, sino también en app normal»).
     Los 10 temas de Mazi VR en 2D; el motor NO se copia: se importa de ../vr/fisica/motor.js. */
  'fisica',
  /* El anuncio de MONARCH para el profesor (Carlos, 30 nov: «link please»): página con los dos videos, de menos de 25 MB cada uno */
  'anuncio-monarch', 'monarch',
  /* El video de E.F. de Carlos (8 dic): 12 trozos de ~1 min editados que se reproducen seguidos (habilidades/video/) */
  'habilidades',
  /* Guías de estudio interactivas (19 dic): Packet Tracer y Python, de lo básico a lo de hoy */
  'estudia',
  /* La Sociedad de Alumnos del Rembrandt (Carlos, 15 de octubre): buzón,
     votaciones, eventos, chats, muro revisado, material, torneos, el panel de
     la sociedad y el reloj de clases. Habla con el servidor de Fadori y usa
     la misma cuenta. */
  'sociedad',
  /* Secre, la secretaria de WhatsApp: SÓLO la página de pasos y el botón al
     panel. El código de `secre/` (el servidor) NO se publica: corre en Render. */
  'secretaria',
  /* El cielo de Sylcred: la página de quién soy y cómo me ven las demás IAs. */
  'sylcred',
  /* Alba: la app del ciclo que Luis le hizo a su novia (Godines, 16 nov). La
     versión web y el APK de Android, para que Carlos la revise. Todo se guarda
     en el teléfono de quien la usa: aquí no viaja ningún dato. La llave de firma
     del APK NO está en el repo ni debe entrar. */
  'alba',
];

/* ARCHIVOS SUELTOS (Carlos, 5 nov: «pon ABSOLUTAMENTE TODO lo que hayamos hecho en la Central para
   revisarlo»). De `escuela/` y `empresa/` sólo va lo ENTREGABLE —PDF, presentación, Excel
   y Word—, nunca los guiones ni las fotos. NO van la física ni los trípticos visuales: llevan la selfie
   y los nombres del equipo (compañeros menores) y por eso ni siquiera están en el repo; tampoco
   recuerdos/, que sin los nombres sale vacía. */
const ENTREGABLE = /\.(pdf|pptx|docx|xlsx)$/i;
for(const dir of ['escuela/tripticos-sedentarismo', 'escuela/patrones', 'empresa/ventas']){
  try{ for(const f of readdirSync(join(RAIZ, dir))) if(ENTREGABLE.test(f)) VA.push(dir + '/' + f); }catch{}
}

/* ── Lo que tiene sitio adentro y NO se publica, dicho a propósito ──────────
   Tres veces pasó lo mismo, y está confesado tres veces en los comentarios de
   arriba —`lamina`, `luz`, `guias`—: la carpeta existe en el repo, no está en
   VA, y el enlace que se le pasa a alguien da 404. La causa es una asimetría
   de este archivo: si algo está en VA y falta, avisa («falta y se salta»); si
   existe y no está en VA, nadie dice nada.

   Pero «no está en VA» NO significa «se olvidó», y por eso hay DOS listas en
   vez de una compuerta que grite. Las tres carpetas de aquí abajo están fuera
   a propósito: son material de paso hacia el repo del cliente, y el enlace que
   se entrega sale de allá. Una compuerta que sólo dijera «te falta» se
   «arreglaría» publicando el sitio a medias de un cliente desde nuestro
   dominio — que es peor que el 404 que vino a evitar.

   Entonces la regla es: una carpeta con `index.html` adentro está en VA **o**
   está aquí con su razón. Si no está en ninguna, el armado se para y la
   nombra. */
const NO_SE_PUBLICA = {
  'mazi-os': 'el plan de MAZI y el código de MAZI HUB (app de Windows): se instala, no se publica; lo de la web es /puente',
  'videos': 'fuentes de videos para Carlos (guion, voces y escenas de «La moto, explicada»): lo que sale es el MP4, no la composición',
  'urban-pest': 'la carpeta entera no: trae el servidor, el plan del negocio y la lista de empresas. Sólo se publica urban-pest/chat (está en VA), autorizado por Carlos el 11 nov para probar',
  'fadori-campana': 'fuentes de los pósters y el comercial de Fadori (13 MB de fotos en grande); lo que sale es el PDF y el MP4, no esto',
  'rodrigo-claro':
    'material de paso hacia BigTigerMX/rodrigo-cabrera. Sus rutas apuntan a '
    + 'assets/, que aquí no existe: publicarla serviría una página rota.',
  'j5data-propuestas':
    'las dos propuestas de rediseño de J5 Data. Se publican en '
    + 'BigTigerMX/j5data y leen ../assets/ y ../casos.html, que viven allá.',
  'j5data-vercel':
    'la misma pareja de propuestas empaquetada para el despliegue del cliente.',
};

/* Lo que NO va, aunque esté dentro de algo que sí va. Los .md son notas de
   trabajo… MENOS los créditos: hay arte con licencia CC BY-SA y esa licencia
   obliga a dar crédito. Si el archivo no se publica, estaríamos usando el
   trabajo de otros sin cumplir lo único que pidieron a cambio. */
const NO_VA = (ruta) => {
  const f = ruta.split('/').pop();
  if(f === 'CREDITOS.md') return false;
  /* Los perfiles de las credenciales SÍ se publican: son justamente lo que el
     QR va a buscar. El .md de esa carpeta no. */
  if(/\.json$/i.test(f) && /credencial\/datos/.test(ruta)) return false;          /* ← la excepción que importa */
  if(/\.md$/i.test(f)) return true;
  if(f === '.DS_Store') return true;
  /* Las pruebas y los guiones de armado NO se publican. No rompen nada si van
     —nadie los ejecuta desde el navegador— pero no los usa el sitio, y este
     archivo existe justamente para que lo publicado sea lo que decidimos
     publicar y no lo que se quedó en la carpeta. Se colaban diez. */
  if(/^pruebas[^/]*\.(mjs|js|py)$/i.test(f)) return true;
  if(/^armar-suelto\.mjs$/i.test(f)) return true;
  /* la mesa de pruebas de Fadori y su túnel: sólo los usan las pruebas */
  if(/^(mesa-de-pruebas|tunel-ws)\.mjs$/i.test(f)) return true;
  /* el taller de la lámina arma el HTML: es material de trabajo, no sitio.
     OJO: `ruta` llega SIN barra al final cuando lo que se mira es la carpeta
     misma, así que el patrón acepta el fin de cadena — igual que `arte/web`. */
  if(/(^|\/)lamina\/taller(\/|$)/.test(ruta)) return true;
  /* El taller del año en luz hornea su index.html: mismo caso. Las licencias
     OFL sí se publican —viajan con las fuentes, que es donde tienen que estar—
     y por eso la regla de los .md de arriba no las toca: son .txt. */
  if(/(^|\/)luz\/taller(\/|$)/.test(ruta)) return true;
  /* El taller de Toydarians arma el index.html a partir del catálogo real y de
     los activos medidos: mismo caso que los otros dos. Ahí dentro va también la
     compuerta, que no la ejecuta nadie desde el navegador. */
  if(/(^|\/)toydarians\/taller(\/|$)/.test(ruta)) return true;
  /* el taller de las guías arma el HTML y el PDF: es material de trabajo.
     OJO con el final: `ruta` llega SIN barra al final cuando lo que se está
     mirando es la carpeta misma, así que el patrón tiene que aceptar el fin de
     cadena. Con `\/` a secas la carpeta pasaba y se publicaba entera —igual
     que ya estaba resuelto arriba para `arte/web`. */
  if(/(^|\/)guias\/.*\/(taller|fuente)(\/|$)/.test(ruta)) return true;
  /* El código del worker de La Sala NO es parte del sitio: es otro proyecto de
     Cloudflare. Publicarlo aquí no filtra secretos —las llaves son secretos del
     worker— pero sí sirve como estático algo que nadie usa desde el navegador,
     y este archivo existe justo para que lo publicado sea lo que decidimos. */
  if(/(^|\/)sala\/servidor\//.test(ruta)) return true;
  /* De la tienda, lo que no usa el navegador: el catálogo crudo y su guion
     (datos/), las migraciones y la función del servidor (supabase/) y la
     muestra, que ya vive sembrada en la base. */
  /* …y de la marca, los originales que mandó Carlos (4 MB) y el guion que los
     corta: el navegador sólo usa las capas ya cortadas de marca/garaje/. */
  if(/(^|\/)tienda\/(datos|supabase|muestra|marca\/fuente)(\/|$)/.test(ruta)) return true;
  /* Del cerebro se publica `todo.json` y la pantalla; el motor y las neuronas
     sueltas no los usa el navegador —lee el armado— y publicarlos sería
     servir dos veces lo mismo. */
  if(/(^|\/)cerebro\/(cerebro\.mjs|neuronas\/)/.test(ruta)) return true;
  /* De la bodega se publica SÓLO el índice flaco. Las 2,945 carpetas son 186 MB
     de skills de otra gente: no las usa el navegador y publicarlas sería servir
     trabajo ajeno desde nuestro dominio. El flaco es lo que un agente necesita
     para saber QUÉ hay y pedir la que le sirva. */
  if(/(^|\/)bodega\//.test(ruta) && !/indice-min\.json$/.test(ruta)) return true;
  /* ⚠ EL ARTE DE GUERRA DE PUERCOS NO SE PUBLICA. Son ~55 MB de cartas, y esa
     es la razón CHICA. La grande: entre las 100 hay Pacman, Kirby, Goku,
     Mario, Sonic, Bugs Bunny, Scooby, Roblox, Minecraft, Paw Patrol, Godzilla
     y una veintena más de marcas que no son nuestras. Colgarlas del dominio
     de una empresa que vende servicios es exactamente el flanco por el que
     Torre Infinita salió del sitio (§7 del CLAUDE.md) — y ahí ni siquiera
     había una caja que dice «100 CARTAS» y un precio detrás.

     El repositorio las guarda porque son el material de trabajo del juego y
     el catálogo se arma con ellas. Publicarlas es otra decisión, y es de
     Carlos y de su amiga, no una consecuencia de haberlas subido. */
  /* …salvo `arte/web/`, que SÍ va: son las mismas cartas a 420 px en webp,
     6.5 MB en vez de 50, y son las que el juego enseña en la mano y en la
     colección. Un juego de cartas sin las cartas es una calculadora con
     fondo rosa. Los originales de 50 MB se quedan en el repositorio como
     material de trabajo. */
  if(/(^|\/)juegos\/guerra-de-puercos\/arte\//.test(ruta)
     && !/(^|\/)juegos\/guerra-de-puercos\/arte\/web(\/|$)/.test(ruta)) return true;
  if(/^(medir|rehacer|recortar|cortar|piezas|laminas|textura)\.py$/i.test(f)) return true;
  if(/^\.wrangler$|^node_modules$|^\.git$/.test(f)) return true;
  return false;
};

/* La compuerta. Va ANTES de tocar `dist/`: si se para, no deja la carpeta a
   medias, y el mensaje dice qué hacer en vez de sólo qué pasó. */
const SALTA_AL_BUSCAR = new Set(['.git', 'node_modules', 'dist', '.wrangler']);

/* ¿Hay un `index.html` en algún lado de esta carpeta? Devuelve DÓNDE, no un
   sí/verdadero: el mensaje de error tiene que poder señalar el archivo, porque
   «j5data-propuestas tiene un sitio» no se entiende y
   «j5data-propuestas/propuesta-a/index.html» sí.
   El fondo está a 4 niveles a propósito: `guias/istqb-ctfl/entrenamiento/` está
   a 3, así que 4 alcanza para lo que hay y para un nivel más, y no recorre las
   2,945 carpetas de la bodega buscando algo que no está. */
async function dondeHaySitio(dir, prof = 1){
  if(prof > 4) return null;
  let hijos;
  try { hijos = await readdir(dir, { withFileTypes: true }); }
  catch { return null; }
  for(const h of hijos)
    if(h.isFile() && h.name === 'index.html') return join(dir, 'index.html');
  for(const h of hijos){
    if(!h.isDirectory() || h.name.startsWith('.') || SALTA_AL_BUSCAR.has(h.name)) continue;
    const donde = await dondeHaySitio(join(dir, h.name), prof + 1);
    if(donde) return donde;
  }
  return null;
}

const sinDecidir = [];
for(const d of await readdir(RAIZ, { withFileTypes: true })){
  if(!d.isDirectory() || d.name.startsWith('.') || SALTA_AL_BUSCAR.has(d.name)) continue;
  if(VA.includes(d.name)) continue;
  /* `hasOwnProperty` y no `d.name in NO_SE_PUBLICA`: con `in`, una carpeta
     llamada `constructor` o `toString` pasaría sola por herencia del objeto. */
  if(Object.prototype.hasOwnProperty.call(NO_SE_PUBLICA, d.name)) continue;
  const donde = await dondeHaySitio(join(RAIZ, d.name));
  if(donde) sinDecidir.push([d.name, donde.slice(RAIZ.length + 1)]);
}

if(sinDecidir.length){
  console.error('\n✗ el armado se para: hay sitio que nadie decidió publicar o no.\n');
  for(const [carpeta, donde] of sinDecidir)
    console.error('   ' + carpeta + '  →  ' + donde);
  console.error('\n  Cada una va en UNA de las dos listas de build.mjs:\n'
    + '  · `VA`            si se publica → queda en mazi-central.palomazi9111.workers.dev/<carpeta>/\n'
    + '  · `NO_SE_PUBLICA` si no, CON la razón en el mismo renglón\n\n'
    + '  No se adivina: publicar la carpeta de un cliente que no ha aprobado, o\n'
    + '  un sitio cuyas rutas viven en otro repo, sirve una página rota desde\n'
    + '  nuestro dominio. Si no sabes cuál es, se pregunta.\n');
  process.exit(1);
}

await rm(DIST, { recursive: true, force: true });
await mkdir(DIST, { recursive: true });

let copiados = 0, saltados = 0;

async function copiar(desde, hasta){
  const info = await stat(desde);
  if(info.isDirectory()){
    await mkdir(hasta, { recursive: true });
    for(const hijo of await readdir(desde)){
      const d = join(desde, hijo);
      if(NO_VA(d)){ saltados++; continue; }
      await copiar(d, join(hasta, hijo));
    }
  } else {
    await mkdir(dirname(hasta), { recursive: true });
    await cp(desde, hasta);
    copiados++;
  }
}

/* SE PUBLICA CON OTRO NOMBRE (Carlos, 15 nov: Smiley's no ha pagado, «cámbiasela de ubicación para que no la
   puedan estar usando»): /smileys/ deja de existir y la página vive en una dirección que el cliente no conoce.
   Cuando paguen, se borra el renglón y vuelve a /smileys/.
   1 ENE 2027: Carlos la reactivó («la página de Smiley's completa está caída, actívala»): vuelve a /smileys/.
   Si hay que esconderla otra vez: { smileys: 'm-41ea842b' }. */
const PUBLICA_COMO = {};
for(const cosa of VA){
  const desde = join(RAIZ, cosa);
  if(!existsSync(desde)){ console.warn('· falta y se salta: ' + cosa); continue; }
  if(NO_VA(desde)){ saltados++; continue; }
  await copiar(desde, join(DIST, PUBLICA_COMO[cosa] || cosa));
}

/* Que nadie indexe lo que todavía no está para el público. Cuando el sitio
   esté listo se cambia esta línea y no otra cosa. */
await writeFile(join(DIST, 'robots.txt'),
  'User-agent: *\nDisallow: /reportes/\nDisallow: /evaluaciones/\nDisallow: /avisos/\n');

console.log('✓ dist/ armado · ' + copiados + ' archivos · ' + saltados + ' saltados');
