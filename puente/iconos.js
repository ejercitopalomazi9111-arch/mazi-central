/* PUENTE · los íconos y colores del Deck (10 dic, Carlos: «un Stream Deck chingón, con botoncitos, con profundidad del icono»).
   · ICONOS: dibujos propios en una cuadrícula de 24×24 (trazo redondo). Cada uno es el «d» de uno o varios <path>.
   · iconoDe(b): el ícono que le toca a un botón (el que eligió Carlos en la PC, o uno que se adivina por lo que hace).
   · colorDe(b): su color (el elegido, o el de su tipo) y tonos(c): las tres caras de la tecla (luz, cuerpo, sombra). */

export const ICONOS = {
  play: ['M8 5.5v13l10.5-6.5z'], pausa: ['M8 5v14M16 5v14'], playpausa: ['M4 6v12l8-6zM15 6v12M20 6v12'],
  siguiente: ['M5 6v12l8.5-6zM18 6v12'], anterior: ['M19 6v12l-8.5-6zM6 6v12'],
  volmas: ['M4 9.5h3.5L12 6v12l-4.5-3.5H4z', 'M16 9.5a4 4 0 0 1 0 5M18.8 7a7.5 7.5 0 0 1 0 10'],
  volmenos: ['M4 9.5h3.5L12 6v12l-4.5-3.5H4z', 'M16 12h5'],
  silencio: ['M4 9.5h3.5L12 6v12l-4.5-3.5H4z', 'M16 9.5l5 5M21 9.5l-5 5'],
  copiar: ['M9 9h10v11H9z', 'M5 15V4h10'], pegar: ['M8 4h8v3H8z', 'M8 5.5H5.5V21h13V5.5H16', 'M9 12h6M9 16h4'],
  deshacer: ['M9 7 4.5 11.5 9 16', 'M5 11.5h9.5a5 5 0 0 1 0 10H11'], rehacer: ['M15 7l4.5 4.5L15 16', 'M19 11.5H9.5a5 5 0 0 0 0 10H13'],
  escritorio: ['M3 5h18v11H3z', 'M8 20h8M12 16v4'], recorte: ['M6 8a2.5 2.5 0 1 0 0-.1zM6 18.5a2.5 2.5 0 1 0 0-.1z', 'M8.2 9.3 20 18M8.2 16.7 20 6'],
  ventanas: ['M3 7h13v11H3z', 'M8 4h13v11'], grabar: ['M12 12m-6.5 0a6.5 6.5 0 1 0 13 0a6.5 6.5 0 1 0-13 0', 'M12 12m-2.6 0a2.6 2.6 0 1 0 5.2 0a2.6 2.6 0 1 0-5.2 0'],
  transmitir: ['M12 12m-1.8 0a1.8 1.8 0 1 0 3.6 0a1.8 1.8 0 1 0-3.6 0', 'M8.2 15.8a5.4 5.4 0 0 1 0-7.6M15.8 8.2a5.4 5.4 0 0 1 0 7.6', 'M5.4 18.6a9.3 9.3 0 0 1 0-13.2M18.6 5.4a9.3 9.3 0 0 1 0 13.2'],
  micno: ['M12 3a3 3 0 0 1 3 3v5M9 9v2a3 3 0 0 0 5 2.2', 'M18.5 11a6.5 6.5 0 0 1-1.2 3.8M5.5 11a6.5 6.5 0 0 0 10.3 5.3M12 17.5V21', 'M4 4l16 16'],
  mic: ['M12 3a3 3 0 0 0-3 3v5a3 3 0 0 0 6 0V6a3 3 0 0 0-3-3z', 'M18.5 11a6.5 6.5 0 0 1-13 0M12 17.5V21'],
  repeticion: ['M4 12a8 8 0 1 0 2.3-5.6L4 8.7', 'M4 4v4.7h4.7', 'M12 8v4l3 2'],
  audifonos: ['M4 15v-3a8 8 0 0 1 16 0v3', 'M4 14h3v6H5a1 1 0 0 1-1-1zM20 14h-3v6h2a1 1 0 0 0 1-1z'],
  ensordecer: ['M4 15v-3a8 8 0 0 1 12.3-6.7M19.4 9.2A8 8 0 0 1 20 12v3', 'M4 14h3v6H5a1 1 0 0 1-1-1zM20 14h-3v6h2a1 1 0 0 0 1-1z', 'M3 3l18 18'],
  control: ['M7 8h10a4.5 4.5 0 0 1 4.3 5.8l-1.1 3.6a2.4 2.4 0 0 1-4.1.9L14.3 16H9.7l-1.8 2.3a2.4 2.4 0 0 1-4.1-.9l-1.1-3.6A4.5 4.5 0 0 1 7 8z', 'M8 10.5v3M6.5 12h3', 'M15.5 11h.01M17.5 13h.01'],
  camara: ['M4 8h3l1.6-2.5h6.8L17 8h3v11H4z', 'M12 13.5m-3.2 0a3.2 3.2 0 1 0 6.4 0a3.2 3.2 0 1 0-6.4 0'],
  limpiar: ['M12 3l1.6 4.4L18 9l-4.4 1.6L12 15l-1.6-4.4L6 9l4.4-1.6z', 'M18.5 14.5l.8 2.2 2.2.8-2.2.8-.8 2.2-.8-2.2-2.2-.8 2.2-.8z', 'M5.5 15.5l.6 1.4 1.4.6-1.4.6-.6 1.4-.6-1.4-1.4-.6 1.4-.6z'],
  guardar: ['M5 4h11l3 3v13H5z', 'M8 4v5h7V4M8 20v-6h8v6'], tijeras: ['M6 8a2.5 2.5 0 1 0 0-.1zM6 18.5a2.5 2.5 0 1 0 0-.1z', 'M8.2 9.3 20 18M8.2 16.7 20 6'],
  izquierda: ['M15 5l-7 7 7 7'], derecha: ['M9 5l7 7-7 7'], marcador: ['M7 3.5h10V21l-5-4-5 4z'],
  exportar: ['M12 15V4M7.5 8.5 12 4l4.5 4.5', 'M5 13v7h14v-7'], inicio: ['M6 5v14M19 6v12l-9-6z'],
  app: ['M4 4h6.5v6.5H4zM13.5 4H20v6.5h-6.5zM4 13.5h6.5V20H4zM13.5 13.5H20V20h-6.5z'],
  web: ['M12 12m-8.5 0a8.5 8.5 0 1 0 17 0a8.5 8.5 0 1 0-17 0', 'M3.5 12h17M12 3.5c2.6 2.4 3.8 5.2 3.8 8.5s-1.2 6.1-3.8 8.5c-2.6-2.4-3.8-5.2-3.8-8.5s1.2-6.1 3.8-8.5z'],
  texto: ['M5 7V5h14v2M12 5v14M9 19h6'], macro: ['M13 2.5 4.5 13.5H12l-1 8 8.5-11H12z'],
  apagar: ['M12 3v8', 'M7.2 6.3a7.5 7.5 0 1 0 9.6 0'], bloquear: ['M5.5 11h13v9.5h-13z', 'M8.5 11V8a3.5 3.5 0 0 1 7 0v3'],
  luna: ['M20 14.5A8.5 8.5 0 0 1 9.5 4a8.5 8.5 0 1 0 10.5 10.5z'], reiniciar: ['M20 12a8 8 0 1 1-2.3-5.6L20 8.7', 'M20 4v4.7h-4.7'],
  estrella: ['M12 2.5c.6 4.8 1.9 6.9 9.5 9.5-7.6 2.6-8.9 4.7-9.5 9.5-.6-4.8-1.9-6.9-9.5-9.5 7.6-2.6 8.9-4.7 9.5-9.5z'],
  escena: ['M3.5 5.5h17v13h-17z', 'M3.5 15.5l4.5-4.5 4 4 3-3 5.5 5.5', 'M15.5 9.5h.01'],
  teclado: ['M2.5 6h19v12h-19z', 'M6 9.5h.01M9.5 9.5h.01M13 9.5h.01M16.5 9.5h.01M6 12.5h.01M17.5 12.5h.01M8 15h8'],
  musica: ['M9 18V5.5l11-2.5v12.5', 'M9 18a3 3 0 1 1-3-3 3 3 0 0 1 3 3zM20 15.5a3 3 0 1 1-3-3 3 3 0 0 1 3 3z'],
  buscar: ['M10.5 10.5m-6.5 0a6.5 6.5 0 1 0 13 0a6.5 6.5 0 1 0-13 0', 'M15.5 15.5 21 21'],
  carpeta: ['M3 6.5h6.5l2 2.5H21v10.5H3z'], chat: ['M4 5h16v11H9l-5 4z'], foco: ['M9 18h6M10 21h4', 'M12 3a6 6 0 0 0-3.5 10.9c.6.5 1 1.2 1 2.1h5c0-.9.4-1.6 1-2.1A6 6 0 0 0 12 3z'],
  corazon: ['M12 20s-7.5-4.6-7.5-10A4.3 4.3 0 0 1 12 7.4 4.3 4.3 0 0 1 19.5 10c0 5.4-7.5 10-7.5 10z'],
  fuego: ['M12 21a6.5 6.5 0 0 1-6.5-6.5c0-3.6 3-5.2 3.5-9.5 2.6 1.6 4 3.5 4.3 5.7.9-.6 1.6-1.7 1.8-3 1.9 1.6 3.4 4.1 3.4 6.8A6.5 6.5 0 0 1 12 21z'],
  rayo: ['M13 2.5 4.5 13.5H12l-1 8 8.5-11H12z'], ojo: ['M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12z', 'M12 12m-2.8 0a2.8 2.8 0 1 0 5.6 0a2.8 2.8 0 1 0-5.6 0'],
  diag: ['M3 12h4l2.5-6 4 12 2.5-6H21'], equipo: ['M3.5 5h17v11h-17z', 'M9 20h6M12 16v4'],
};
export const NOMBRES_ICONOS = Object.keys(ICONOS);

/* el SVG de un ícono (con clase para la sombra de profundidad) */
export function svgIcono(nombre, clase = ''){
  const d = ICONOS[nombre] || ICONOS.estrella;
  return `<svg class="${clase}" viewBox="0 0 24 24" aria-hidden="true">${d.map((p) => `<path d="${p}"/>`).join('')}</svg>`;
}

/* lo que hace cada combinación de teclas que traen los tableros de fábrica */
const POR_TECLA = {
  'ctrl+c': 'copiar', 'ctrl+v': 'pegar', 'ctrl+z': 'deshacer', 'ctrl+shift+z': 'rehacer', 'ctrl+y': 'rehacer', 'win+d': 'escritorio', 'win+shift+s': 'recorte',
  'alt+tab': 'ventanas', 'ctrl+s': 'guardar', 'win+g': 'control', 'win+alt+r': 'grabar', 'win+alt+imprpant': 'camara', 'imprpant': 'camara', 'ctrl+shift+m': 'micno',
  'ctrl+shift+d': 'ensordecer', 'espacio': 'playpausa', 'ctrl+b': 'tijeras', 'ctrl+k': 'tijeras', 'izquierda': 'izquierda', 'derecha': 'derecha', 'm': 'marcador',
  'ctrl+e': 'exportar', 'ctrl+m': 'exportar', 'inicio': 'inicio', 'win+l': 'bloquear', 'ctrl+f': 'buscar', 'win+e': 'carpeta', 'win+s': 'buscar', 'win+v': 'pegar',
};
const POR_MULTI = { play: 'playpausa', siguiente: 'siguiente', anterior: 'anterior', subir: 'volmas', bajar: 'volmenos', silencio: 'silencio' };
const POR_OBS = { stream: 'transmitir', grabar: 'grabar', pausa: 'pausa', mic: 'micno', clip: 'repeticion' };
const POR_ENERGIA = { bloquear: 'bloquear', suspender: 'luna', reiniciar: 'reiniciar', apagar: 'apagar', dormir: 'luna' };
/* si no se sabe por lo que hace, por cómo se llama */
const POR_NOMBRE = [[/discord|ensordec/i, 'audifonos'], [/steam|juego|game/i, 'control'], [/spotify|m[uú]sica|canci/i, 'musica'], [/chrome|brave|edge|navega|web|p[aá]gina/i, 'web'],
  [/captura|foto|screenshot/i, 'camara'], [/grab/i, 'grabar'], [/escena/i, 'escena'], [/carpeta|explorador|archivos/i, 'carpeta'], [/whats|mensaje|chat|telegram/i, 'chat'],
  [/luz|foco|l[aá]mpara/i, 'foco'], [/obs|stream|transmit/i, 'transmitir'], [/mic/i, 'mic'], [/macro/i, 'macro'], [/limpi|ram/i, 'limpiar'], [/buscar/i, 'buscar']];

export function iconoDe(b){
  if(b?.i && ICONOS[b.i]) return b.i;
  const v = String(b?.v || '').toLowerCase();
  if(b?.tipo === 'multimedia' && POR_MULTI[v]) return POR_MULTI[v];
  if(b?.tipo === 'obs'){ if(v.startsWith('escena:')) return 'escena'; if(POR_OBS[v]) return POR_OBS[v]; }
  if(b?.tipo === 'energia' && POR_ENERGIA[v]) return POR_ENERGIA[v];
  if(b?.tipo === 'tecla' && POR_TECLA[v]) return POR_TECLA[v];
  for(const [re, ic] of POR_NOMBRE) if(re.test(b?.n || '')) return ic;
  return ({ tecla: 'teclado', multimedia: 'musica', app: 'app', macro: 'macro', texto: 'texto', enlace: 'web', obs: 'transmitir', limpiar: 'limpiar', energia: 'apagar' })[b?.tipo] || 'estrella';
}

/* los colores de la casa (los del widget de Rainmeter: lila, morado, turquesa, rosa) y uno por tipo de botón */
export const PALETA = { morado: '#9B3CF0', lila: '#C77DFF', turquesa: '#22B8D6', rosa: '#FF4F8B', ambar: '#F2A93B', verde: '#2EBF7A', azul: '#3D7BFF', rojo: '#E5484D', grafito: '#4A3D5C' };
const POR_TIPO = { tecla: 'morado', multimedia: 'turquesa', app: 'azul', macro: 'ambar', texto: 'lila', enlace: 'azul', obs: 'rosa', limpiar: 'verde', energia: 'rojo' };
export function colorDe(b){
  if(typeof b?.c === 'string' && /^#[0-9a-f]{6}$/i.test(b.c)) return b.c;
  if(b?.tipo === 'obs' && /^escena:/.test(b?.v || '')) return PALETA.lila;
  return PALETA[POR_TIPO[b?.tipo]] || PALETA.morado;
}
/* las tres caras de la tecla: la luz de arriba, el cuerpo y el canto (la sombra de abajo) */
export function tonos(hex){
  const n = parseInt(hex.slice(1), 16), r = n >> 16, g = (n >> 8) & 255, b = n & 255;
  const mezcla = (k, con) => '#' + [r, g, b].map((x) => Math.round(x + (con - x) * k).toString(16).padStart(2, '0')).join('');
  return { luz: mezcla(.22, 255), cuerpo: hex, sombra: mezcla(.55, 0), brillo: `rgba(${r},${g},${b},.45)` };
}
