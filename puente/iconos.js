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
  escritorio: ['M3 5h18v11H3z', 'M8 20h8M12 16v4'], recorte: ['M4 8V4h4M16 4h4v4M20 16v4h-4M8 20H4v-4', 'M9 12h6M12 9v6'],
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
  rayo: ['M12 12m-9 0a9 9 0 1 0 18 0a9 9 0 1 0-18 0', 'M13 6.5 8.5 13H12l-1 4.5 4.5-6.5H12z'], ojo: ['M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12z', 'M12 12m-2.8 0a2.8 2.8 0 1 0 5.6 0a2.8 2.8 0 1 0-5.6 0'],
  diag: ['M3 12h4l2.5-6 4 12 2.5-6H21'], equipo: ['M7 3h10v18H7z', 'M10 6.5h4M10 9.5h4', 'M12 16.5h.01'],
  /* 0.15 (Carlos, 10 dic: «pon íconos diferentes a todo, no quiero nada igual a nada»): más dibujos, todos distintos */
  retroceder: ['M11 6v12l-8-6zM20 6v12l-8-6z'], avanzar: ['M13 6v12l8-6zM4 6v12l8-6z'],
  videocam: ['M3 7h12v10H3z', 'M15 10.5l6-3.5v10l-6-3.5'],
  micno2: ['M12 12m-9 0a9 9 0 1 0 18 0a9 9 0 1 0-18 0', 'M12 7a2 2 0 0 0-2 2v3a2 2 0 0 0 4 0V9a2 2 0 0 0-2-2z', 'M5.6 5.6l12.8 12.8'],
  micno3: ['M4 5h16v11H9l-5 4z', 'M9.5 8l5 5M14.5 8l-5 5'],
  joystick: ['M12 14V7.5', 'M12 5m-2.5 0a2.5 2.5 0 1 0 5 0a2.5 2.5 0 1 0-5 0', 'M4.5 16.5h15l1.5 4H3z'],
  capas: ['M12 3l9 5-9 5-9-5z', 'M3 12.5l9 5 9-5', 'M3 16.5l9 5 9-5'],
  playcirculo: ['M12 12m-9 0a9 9 0 1 0 18 0a9 9 0 1 0-18 0', 'M10 8.5v7l5.5-3.5z'],
  cuchilla: ['M14.5 3.5l6 6-9 9H5.5v-6z', 'M9.5 9.5l5 5', 'M3 21l2.5-2.5'],
  atras: ['M3.5 3.5h17v17h-17z', 'M14 8l-4 4 4 4'],
  cohete: ['M12 2.5c3 2 4.5 5.5 4.5 9.5l-2 3h-5l-2-3c0-4 1.5-7.5 4.5-9.5z', 'M9.5 15 7 19.5l3-1M14.5 15l2.5 4.5-3-1', 'M12 9.5h.01'],
  pantallaoff: ['M3 5h18v11H3z', 'M8 20h8M12 16v4', 'M9.5 8.5h4.5l-4.5 4.5H14'],
  sol: ['M12 12m-4 0a4 4 0 1 0 8 0a4 4 0 1 0-8 0', 'M12 2.5v2M12 19.5v2M2.5 12h2M19.5 12h2M5.3 5.3l1.4 1.4M17.3 17.3l1.4 1.4M5.3 18.7l1.4-1.4M17.3 6.7l1.4-1.4'],
  escoba: ['M15 3l-4 9', 'M6.5 12h8l2 8.5H4.5z', 'M8.5 15.5l-.5 5M12.5 15.5l.5 5'],
  cancelar: ['M12 12m-8.5 0a8.5 8.5 0 1 0 17 0a8.5 8.5 0 1 0-17 0', 'M6 6l12 12'],
  chip: ['M7 7h10v10H7z', 'M10 10h4v4h-4z', 'M9.5 3v4M14.5 3v4M9.5 17v4M14.5 17v4M3 9.5h4M3 14.5h4M17 9.5h4M17 14.5h4'],
  memoria: ['M2.5 7h19v9h-19z', 'M6 10h2v3H6zM11 10h2v3h-2zM16 10h2v3h-2z', 'M5 16v3M9 16v3M15 16v3M19 16v3'],
  disco: ['M3 14h18v6H3z', 'M5 14l2.5-9h9l2.5 9', 'M17 17h.01'],
  red: ['M2.5 9a14 14 0 0 1 19 0', 'M5.5 12.5a9.5 9.5 0 0 1 13 0', 'M8.7 15.8a5 5 0 0 1 6.6 0', 'M12 19.5h.01'],
  bateria: ['M3 8h15v8H3z', 'M21 11v2', 'M5.5 10.5h6v3h-6z'],
  termometro: ['M14 14.8V5a2 2 0 0 0-4 0v9.8a4 4 0 1 0 4 0z', 'M12 9v8'],
  ondas: ['M3 12h2M7 8v8M11 5v14M15 9v6M19 11v2'],
  tv: ['M3 6h18v12H3z', 'M8 3l4 3 4-3'],
  pelicula: ['M4 4h16v16H4z', 'M8 4v16M16 4v16M4 8h4M4 12h4M4 16h4M16 8h4M16 12h4M16 16h4'],
  cubo: ['M12 2.5l8.5 4.75v9.5L12 21.5l-8.5-4.75v-9.5z', 'M3.5 7.25 12 12l8.5-4.75M12 12v9.5'],
  enlace: ['M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1', 'M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1'],
  lapiz: ['M4 20l1-4.5L16 4.5l3.5 3.5-11 11z', 'M14 6.5l3.5 3.5'],
  nota: ['M4 4h16v11l-5 5H4z', 'M15 20v-5h5'],
  infinito: ['M7 8.5a3.5 3.5 0 1 0 0 7c2 0 3.5-1.6 5-3.5s3-3.5 5-3.5a3.5 3.5 0 1 1 0 7c-2 0-3.5-1.6-5-3.5S9 8.5 7 8.5z'],
  diamante: ['M6 3.5h12l3.5 5L12 20.5 2.5 8.5z', 'M2.5 8.5h19M9 3.5 7.5 8.5 12 20.5l4.5-12L15 3.5'],
  corona: ['M3 8l4.5 4L12 5l4.5 7L21 8l-2 11H5z'],
  bandera: ['M5 21V4', 'M5 4.5h12l-2.5 4 2.5 4H5'],
  ancla: ['M12 5m-2 0a2 2 0 1 0 4 0a2 2 0 1 0-4 0', 'M12 7v13.5M8 11h8', 'M4.5 13a7.5 7.5 0 0 0 15 0'],
  planeta: ['M12 12m-5.5 0a5.5 5.5 0 1 0 11 0a5.5 5.5 0 1 0-11 0', 'M3.6 15.5C1.7 17.6 1.3 19.3 2.5 20s4-.2 7.4-2.2M20.4 8.5c1.9-2.1 2.3-3.8 1.1-4.5s-4 .2-7.4 2.2'],
  nube: ['M7 18.5a4.5 4.5 0 0 1-.6-9A6 6 0 0 1 18 8.5a4.5 4.5 0 0 1-.5 10z'],
  gota: ['M12 3s6.5 7 6.5 11.5a6.5 6.5 0 0 1-13 0C5.5 10 12 3 12 3z'],
  hoja: ['M5 19C5 10 10 5 20 4c-1 10-6 15-15 15z', 'M5 19l8-8'],
  trofeo: ['M7 4h10v5a5 5 0 0 1-10 0z', 'M7 6H4a3 3 0 0 0 3 4M17 6h3a3 3 0 0 1-3 4', 'M12 14v6.5M8.5 20.5h7'],
  campana: ['M6 16v-5a6 6 0 0 1 12 0v5l1.5 2h-15z', 'M10 20.5a2 2 0 0 0 4 0'],
  reloj: ['M12 12m-8.5 0a8.5 8.5 0 1 0 17 0a8.5 8.5 0 1 0-17 0', 'M12 7v5l3.5 2'],
  calendario: ['M4 5.5h16v15H4z', 'M4 10h16M8 3.5v4M16 3.5v4'],
  regalo: ['M4 10h16v10.5H4z', 'M3 7h18v3H3z', 'M12 7v13.5', 'M12 7c-1-3-5-4-5-1.5S12 7 12 7zM12 7c1-3 5-4 5-1.5S12 7 12 7z'],
  pincel: ['M18.5 3.5l2 2-9 9-2-2z', 'M9.5 12.5c-2 0-4 1.5-4 4 0 1.5-1 2.5-2 3 4 1 8 0 8-5z'],
  paleta: ['M12 3a9 9 0 0 0 0 18c1.4 0 2-1 2-2s-1-1.6-1-2.6 1-1.9 2.2-1.9H18a3 3 0 0 0 3-3C21 6.6 17 3 12 3z', 'M7.5 11h.01M10 7h.01M14.5 7h.01'],
  pin: ['M12 21s-6.5-6-6.5-11a6.5 6.5 0 0 1 13 0c0 5-6.5 11-6.5 11z', 'M12 10m-2.2 0a2.2 2.2 0 1 0 4.4 0a2.2 2.2 0 1 0-4.4 0'],
  casa: ['M3.5 11 12 4l8.5 7', 'M6 9.5V20h12V9.5', 'M10 20v-5h4v5'],
  usuario: ['M12 8m-3.8 0a3.8 3.8 0 1 0 7.6 0a3.8 3.8 0 1 0-7.6 0', 'M4.5 20.5a7.5 7.5 0 0 1 15 0'],
  correo: ['M3.5 5.5h17v13h-17z', 'M3.5 6.5l8.5 6.5 8.5-6.5'],
  celular: ['M7.5 2.5h9v19h-9z', 'M11 18.5h2'],
  impresora: ['M7 9V3.5h10V9', 'M7 17H4V9h16v8h-3', 'M7 14h10v6.5H7z'],
  dados: ['M4 4h16v16H4z', 'M8.5 8.5h.01M15.5 8.5h.01M12 12h.01M8.5 15.5h.01M15.5 15.5h.01'],
  etiqueta: ['M3.5 3.5h8l9 9-8 8-9-9z', 'M8 8h.01'],
  sonrisa: ['M12 12m-8.5 0a8.5 8.5 0 1 0 17 0a8.5 8.5 0 1 0-17 0', 'M8.5 14.5a4.5 4.5 0 0 0 7 0', 'M9 9.5h.01M15 9.5h.01'],
  cafe: ['M4 8h13v6a5 5 0 0 1-5 5H9a5 5 0 0 1-5-5z', 'M17 9.5h1.5a2.5 2.5 0 0 1 0 5H17', 'M8 3.5v2M12 3.5v2'],
  /* los del menú principal */
  laptop: ['M5 5h14v10H5z', 'M2.5 18.5h19', 'M8 12l2.5-2.5 2 2 3.5-3.5'],
  dedo: ['M9 12V5.5a1.5 1.5 0 0 1 3 0v5', 'M12 10V8.5a1.5 1.5 0 0 1 3 0V11', 'M15 10.5a1.5 1.5 0 0 1 3 0v4a6.5 6.5 0 0 1-6.5 6.5h-.3a6 6 0 0 1-4.9-2.5l-2.6-3.6a1.5 1.5 0 0 1 2.4-1.8L9 15'],
  botonera: ['M3.5 5h5v5h-5zM9.5 5h5v5h-5zM15.5 5h5v5h-5zM3.5 13h5v5h-5zM9.5 13h5v5h-5zM15.5 13h5v5h-5z'],
  visor: ['M3 8h18v8a2 2 0 0 1-2 2h-4l-2-2.5h-2L9 18H5a2 2 0 0 1-2-2z', 'M7.5 12.5m-1.6 0a1.6 1.6 0 1 0 3.2 0a1.6 1.6 0 1 0-3.2 0M16.5 12.5m-1.6 0a1.6 1.6 0 1 0 3.2 0a1.6 1.6 0 1 0-3.2 0'],
  telcam: ['M6 3h9v18H6z', 'M9.5 18h2', 'M18 9a4.5 4.5 0 0 1 0 6M20.6 6.5a8 8 0 0 1 0 11'],
  mando: ['M7 8h10a4 4 0 0 1 4 4v1.5a3 3 0 0 1-5.4 1.8L14.5 14h-5l-1.1 1.3A3 3 0 0 1 3 13.5V12a4 4 0 0 1 4-4z', 'M8 10.5v3M6.5 12h3', 'M15.5 11h.01M17.5 13h.01'],
  matzi: ['M4 5h16v11H9l-5 4z', 'M12 6.8c.3 1.9 1 2.6 3 3.4-2 .8-2.7 1.5-3 3.4-.3-1.9-1-2.6-3-3.4 2-.8 2.7-1.5 3-3.4z'],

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

/* NADA IGUAL A NADA (Carlos, 10 dic). Los íconos que ya usa el teléfono fuera de las teclas (Equipo, Diagnóstico, los
   botones de lo que suena, la barra de arriba y la estrella del reloj) no se repiten en ninguna tecla. */
export const RESERVADOS = ['pantallaoff', 'sol', 'escoba', 'bloquear', 'luna', 'reiniciar', 'apagar', 'cancelar',
  'chip', 'memoria', 'disco', 'red', 'bateria', 'termometro', 'retroceder', 'play', 'avanzar', 'teclado', 'mic', 'estrella',
  'laptop', 'dedo', 'botonera', 'visor', 'mando', 'telcam', 'matzi'];
/* si el ícono que le toca ya lo tiene otra tecla, el que se le parece más */
const PARECIDOS = {
  playpausa: ['playcirculo', 'pausa'], siguiente: ['derecha'], anterior: ['izquierda'], volmas: ['ondas'], silencio: ['micno3'],
  grabar: ['videocam'], micno: ['micno2', 'micno3'], mic: ['ondas'], control: ['joystick', 'dados'], ventanas: ['capas', 'escritorio'],
  deshacer: ['atras'], rehacer: ['derecha'], tijeras: ['cuchilla'], exportar: ['cohete'], camara: ['recorte', 'videocam'], recorte: ['camara'],
  transmitir: ['tv', 'ondas'], escena: ['pelicula', 'tv'], app: ['cubo', 'casa'], web: ['enlace', 'pin'], texto: ['lapiz', 'nota', 'correo'],
  macro: ['rayo', 'infinito', 'cohete'], limpiar: ['diamante'], guardar: ['marcador'], musica: ['ondas', 'audifonos'], audifonos: ['ondas'],
  buscar: ['ojo'], carpeta: ['nota'], chat: ['correo', 'micno3'], foco: ['sol'], teclado: ['lapiz', 'etiqueta'], apagar: ['cancelar'],
};
/* y si ninguno de esos está libre, uno de estos (los de «adorno» primero, para que no salga uno que confunda) */
const LIBRES = ['corazon', 'fuego', 'diamante', 'corona', 'trofeo', 'cohete', 'planeta', 'hoja', 'gota', 'nube', 'campana', 'regalo', 'bandera',
  'ancla', 'dados', 'cafe', 'sonrisa', 'paleta', 'pincel', 'infinito', 'rayo', 'etiqueta', 'pin', 'reloj', 'calendario', 'usuario', 'celular', 'impresora', 'casa', 'cubo'];

/* El ícono de CADA tecla, sin repetirse. `tableros`: [{ n, botones }] en el orden en que se ven. Respeta el ícono que
   Carlos eligió a mano (aunque lo repita); a las demás les toca el suyo o el más parecido que esté libre. Devuelve
   (nombreDelTablero, botón) → ícono. Es la misma cuenta en el teléfono y en la vista previa de la PC. */
export function iconosUnicos(tableros, reservados = RESERVADOS){
  const usados = new Set(reservados), mapa = new Map();
  const clave = (t, b) => [t, b?.n || '', b?.tipo || '', b?.v || ''].join('\u0000');
  const todos = (tableros || []).flatMap((t) => (t.botones || []).map((b) => [t.n, b]));
  for(const [, b] of todos) if(b?.i && ICONOS[b.i]) usados.add(b.i);
  for(const [t, b] of todos){
    const k = clave(t, b); if(mapa.has(k)) continue;
    if(b?.i && ICONOS[b.i]){ mapa.set(k, b.i); continue; }
    const base = iconoDe(b), libre = [base, ...(PARECIDOS[base] || []), ...LIBRES, ...NOMBRES_ICONOS].find((x) => !usados.has(x));
    const ic = libre || base; usados.add(ic); mapa.set(k, ic);
  }
  return (t, b) => mapa.get(clave(t, b)) || iconoDe(b);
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
