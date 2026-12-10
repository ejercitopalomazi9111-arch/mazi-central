/* PRUEBA A OJO del teléfono sin PC: en la consola de /puente/telefono.html
     await import('./pruebas/simular-pc.js')
   Pone una pantalla de mentiras que se mueve, abre el visor en modo Deck y le manda los tableros de fábrica y el estado. */
const P = window.__puente;
const c = document.createElement('canvas'); c.width = 1280; c.height = 720; const g = c.getContext('2d');
(function dib(t){
  const gr = g.createLinearGradient(0, 0, 1280, 720); gr.addColorStop(0, '#1b2a4a'); gr.addColorStop(1, '#4a1b5e'); g.fillStyle = gr; g.fillRect(0, 0, 1280, 720);
  g.fillStyle = '#e0458a'; g.fillRect(100 + (t / 10) % 800, 120, 300, 200); g.fillStyle = '#3fd0ff'; g.fillRect(700, 300 + Math.sin(t / 500) * 80, 420, 260);
  g.fillStyle = '#fff'; g.font = '60px sans-serif'; g.fillText('Escritorio de la PC', 80, 640); requestAnimationFrame(dib);
})(0);
const v = document.querySelector('#vid'); v.srcObject = c.captureStream(30); v.play();
P.abrirVisor(); setTimeout(() => P.ponerModo('deck'), 10);
const B = (n, tipo, v) => ({ n, tipo, v });
export const TABLEROS = [
  { n: 'General', botones: [B('Play / Pausa', 'multimedia', 'play'), B('Siguiente', 'multimedia', 'siguiente'), B('Anterior', 'multimedia', 'anterior'), B('Subir volumen', 'multimedia', 'subir'),
    B('Bajar volumen', 'multimedia', 'bajar'), B('Silencio', 'multimedia', 'silencio'), B('Copiar', 'tecla', 'Ctrl+C'), B('Pegar', 'tecla', 'Ctrl+V'), B('Deshacer', 'tecla', 'Ctrl+Z'),
    B('Escritorio', 'tecla', 'Win+D'), B('Recorte', 'tecla', 'Win+Shift+S'), B('Cambiar ventana', 'tecla', 'Alt+Tab')] },
  { n: 'Streaming', botones: [B('Transmitir', 'obs', 'stream'), B('Grabar', 'obs', 'grabar'), B('Pausar grabación', 'obs', 'pausa'), B('Silenciar mic', 'obs', 'mic'),
    B('Guardar repetición', 'obs', 'clip'), B('Mute Discord', 'tecla', 'Ctrl+Shift+M'), B('Escena Juego', 'obs', 'escena:Juego'), B('Escena Cámara', 'obs', 'escena:Cámara')] },
  { n: 'Gaming', botones: [B('Grabar (Game Bar)', 'tecla', 'Win+Alt+R'), B('Captura', 'tecla', 'Win+Alt+ImprPant'), B('Game Bar', 'tecla', 'Win+G'), B('Mute Discord', 'tecla', 'Ctrl+Shift+M'),
    B('Ensordecer Discord', 'tecla', 'Ctrl+Shift+D'), B('Steam', 'app', ''), B('Cambiar ventana', 'tecla', 'Alt+Tab'), B('Limpiar RAM', 'limpiar', 'si')] },
  { n: 'Edición', botones: [B('Play / Pausa', 'tecla', 'Espacio'), B('Cortar (CapCut)', 'tecla', 'Ctrl+B'), B('Deshacer', 'tecla', 'Ctrl+Z'), B('Rehacer', 'tecla', 'Ctrl+Shift+Z'),
    B('Guardar', 'tecla', 'Ctrl+S'), B('Marcador', 'tecla', 'M'), B('Exportar', 'tecla', 'Ctrl+E'), B('Al inicio', 'tecla', 'Inicio')] },
];
P.deCanal({ t: 'deck', perfiles: TABLEROS, macros: [{ id: 'a', nombre: 'Abrir todo' }, { id: 'b', nombre: 'Modo trabajo' }] });
P.deCanal({ t: 'permiso', si: true, pantalla: true });
let k = 0;
setInterval(() => { k++; P.deCanal({ t: 'estado', cpu: Math.round(30 + 25 * Math.sin(k / 3)), ram: 70 + (k % 25), bat: -1, carga: false, vol: 62,
  suena: { titulo: 'Canción de prueba', artista: 'Artista', tocando: true } }); }, 2000);
