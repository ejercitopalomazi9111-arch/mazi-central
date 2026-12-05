# Plan · la PC de Carlos (5 de diciembre de 2026)

> Pedido por Carlos el 5 de diciembre, ya con laptop propia. Son cinco cosas y comparten una base. Los nombres son
> propuesta: si no le laten, se cambian (regla de Nido: cada proyecto con nombre de una o dos palabras y su logo).

## La máquina, porque todo se diseña para ella

| Pieza | Qué es | Qué significa para el plan |
|---|---|---|
| CPU i5-7200U | 2 núcleos, 4 hilos, de bajo consumo | **El cuello de botella.** Nada pesado corriendo de fondo; lo que se pueda, en la tarjeta o en la nube |
| Intel HD 620 | Gráficos integrados | Tiene **Quick Sync**: codifica y decodifica video por hardware sin gastar CPU. Es la llave del hub de VR |
| RAM 12 GB (4 + 8) | Dispareja | Suficiente; al cambiar la de 4 por una de 8 (2133 MHz) queda en 16 GB parejos y los gráficos suben un poco |
| SSD 960 GB | Rápido y sobrado | Archivo de paginación holgado, cachés y modelos locales chicos |
| Windows 10 Home | Se queda | Todo lo de aquí corre en Windows 10; nada que pida Windows 11 |

**La verdad incómoda, dicha una vez:** el disco no puede hacer el trabajo del procesador. Lo que sí ayuda al
procesador es **quitarle carga** (procesos de fondo, efectos, telemetría), **mandar trabajo a la tarjeta** (Quick
Sync) o **a la nube** (la IA de La Sala), y **que no se caliente** (una laptop de 2017 casi seguro se frena por
temperatura: limpieza de ventilador y pasta térmica nueva es la mejora más grande y más barata que tiene).

## La base que comparten: **Raíz** (servidor local)

Un solo programa chico en la PC (Node.js, ya instalado) que sirve a todos los demás por Wi-Fi:

- **Mide**: CPU, RAM, disco, red, temperatura y procesos (temperatura con LibreHardwareMonitor, open source, que ya
  saca un JSON local).
- **Hace**: abrir programas, teclas y atajos, volumen y multimedia, ventanas, apagar o suspender, scripts.
- **Transmite**: la pantalla en video (para la VR), con Quick Sync.
- **Seguridad**: sólo en la red de la casa, emparejado con un QR la primera vez, y sólo hace acciones de una lista
  que él aprueba. Nada expuesto a internet. Borrar o apagar pide confirmación.
- Arranca con Windows, en la bandeja, y gasta lo mínimo cuando nadie lo usa.

Los teléfonos (el Stream Deck, el de la VR) y Jarvis le hablan a Raíz; así cada proyecto nuevo es sólo una pantalla.

## 1 · **Aire**: rendimiento (va primero, todo lo demás corre encima)

1. **Medir antes**: cuánto gasta la PC sin hacer nada (CPU y RAM en reposo, arranque, temperatura). Sin número antes,
   no hay forma de saber si algo sirvió.
2. **Limpieza de una vez, con punto de restauración**: programas que arrancan solos, servicios que sobran, efectos
   visuales, plan de energía en alto rendimiento conectado, indexado del buscador acotado, telemetría y apps de
   fábrica. Se usa WinUtil de Chris Titus (open source) **eligiendo a mano**, no con «todo».
3. **El guardián de memoria** (lo propio, como Mem Reduct pero nuestro):
   - Vigila la RAM; si pasa de ~85 % un rato, vacía la lista en espera y recorta la memoria de lo que está de fondo.
   - Avisa **quién** se la está comiendo (casi siempre el navegador) en vez de sólo limpiar a ciegas.
   - Ojo honesto: limpiar RAM de más hace que todo vuelva a cargar y se sienta MÁS lento; por eso va con umbral, no
     cada 5 minutos.
4. **Limpieza programada de disco**: temporales de usuario y de Windows, papelera, cachés de actualizaciones y
   miniaturas, una vez por semana. Lo que borra lo enseña antes la primera vez.
5. **Usar el disco a favor**: archivo de paginación fijo y holgado en el SSD (evita que Windows lo redimensione en
   pleno uso).
6. **Medir después** y quedarse sólo con lo que movió el número.

## 2 · **Piel**: Windows 10 que se vea moderno (sin pagar rendimiento)

No se construye: hay herramientas open source y ligeras que ya lo hacen bien. Se instalan en este orden y se mide la
RAM con cada una; la que pese de más, se va.

| Herramienta | Qué hace | Peso |
|---|---|---|
| **Windhawk** | Mods de la barra de tareas y el menú inicio (centrar, redondear, esconder lo que estorba) | Muy ligero |
| **TranslucentTB** | Barra de tareas transparente o difuminada | Muy ligero |
| **Open-Shell** | Menú inicio limpio y rápido | Muy ligero |
| **PowerToys** (sólo Run y FancyZones) | Buscador tipo Spotlight y acomodar ventanas | Ligero |
| **Paquete de iconos y cursor modernos** | Que no se vea de 2015 | Nada |
| **Rainmeter** (opcional) | Widgets en el escritorio (reloj, stats) | Ligero si se usan pocos |
| ~~Fondos animados en video~~ | Lively Wallpaper se come el procesador en esta máquina | Sólo si se pausa con ventanas abiertas, y en 720p |

Tema oscuro, acento de color y letra moderna para cerrar. Todo se puede regresar.

## 3 · **Mando**: Stream Deck en un teléfono viejo

Una página web (PWA) que sirve Raíz y se abre en el teléfono viejo, pegado a la PC, con la pantalla siempre prendida.

- **Botones**: abrir programas, atajos, multimedia, silenciar micrófono, carpetas, scripts. Se editan desde el mismo
  teléfono; botones grandes, de una o dos palabras, con iconos de Lucide.
- **Panel de rendimiento**: CPU, RAM, disco, red y temperatura en vivo, con gráficas chiquitas, como el administrador
  de tareas pero en bonito. Alertas cuando algo se dispara.
- **El fondo**: sus propios GIF o videos en bucle (las monas chinas bailando que él escoja), que corren en el
  teléfono, no en la PC.
- Funciona por Wi-Fi; si el teléfono es Android, también por USB.
- Referencia que existe: Macro Deck (open source). Se mira para no repetir errores; el nuestro es más ligero y
  comparte la base con lo demás.

## 4 · **Orbe**: el hub tipo Jarvis

Una capa encima de Windows: se abre con un atajo o con la voz y desde ahí se controla todo.

- **Pantalla**: lanzador de programas y archivos, ventanas, stats, clima, recordatorios, pendientes de la escuela y
  accesos a lo de la casa (Nido, La Sala, CARYMO). Ventana ligera (Tauri usa el motor web que ya trae Windows, no
  carga otro navegador como Electron).
- **Voz**:
  - Palabra para despertarlo («Orbe» o la que escoja) detectada en la PC con openWakeWord, que es ligero.
  - Lo que dice se pasa a texto **en la nube** (Whisper de Groq por La Sala), porque en 2 núcleos un Whisper local
    tarda demasiado.
  - Entiende la orden la IA de La Sala (Gemini o Groq) y la ejecuta por Raíz: «abre Spotify», «sube el volumen»,
    «¿cuánta RAM llevo?», «recuérdame la tarea de física a las 8».
  - Contesta con voz: las de la casa (Google) cuando hay internet y la voz de Windows en español de México cuando no.
- **Sin internet** sigue sirviendo el lanzador, los atajos y las órdenes fijas; sólo la charla libre pide red.

## 5 · **Mirador**: el hub de VR con el teléfono

Se apoya en lo que ya existe: **Mazi VR** (el visor con el teléfono, las manos con MediaPipe, mirar fijo y el control).

- **Ver la PC en VR**: Raíz captura la pantalla (o una sola ventana) y la manda en video por Wi-Fi al teléfono con
  WebRTC, codificada con Quick Sync. En el visor sale como una pantalla grande flotando, en un cuarto o con la cámara
  (realidad mixta).
- **Varias pantallas**: con un controlador de pantalla virtual (open source) se crean monitores extra que sólo existen
  en la VR.
- **Usarla**: pellizco o control para clic, el teléfono como ratón, teclado en el aire o el físico.
- **Sirve para lo que esté viendo**: videos, navegador, Discord, juegos ligeros, la escuela.
- **VRChat, dicho claro:** VRChat no corre decente en esta máquina (pide tarjeta de video dedicada), y SteamVR
  tampoco. Lo que sí se puede es **ver VRChat en modo escritorio dentro del Mirador** como cualquier otra ventana. VR de
  PC de verdad (ALVR o similar) queda para cuando haya una PC con tarjeta; el Mirador ya estará hecho y se reusa.

## El orden general

| Fase | Qué | Por qué en este orden | Cuánto |
|---|---|---|---|
| **0** | Aire (medir, limpiar, guardián) + Piel | La máquina tiene que estar ligera antes de echarle más cosas encima; y es lo que se nota desde el día uno | 1–2 días |
| **1** | Raíz + Mando | Lo más chico que prueba la base: si el teléfono ve las stats y abre programas, la base sirve | 3–5 días |
| **2** | Orbe | Ya con Raíz andando, es pantalla + voz + IA | 1–2 semanas |
| **3** | Mirador | Lo más pesado (video en vivo); se apoya en Raíz y en Mazi VR | 2–3 semanas |

Cada fase termina con algo que él usa ese mismo día y con su número medido (RAM, CPU, latencia).

## Lo que hace falta de Carlos

1. **El teléfono viejo**: marca y si es Android o iPhone (para el Mando).
2. **El visor**: cuál tiene para el teléfono, y qué control (para el Mirador).
3. **VRChat**: qué fue lo que platicamos; aquí no quedó apuntado y no quiero inventarlo.
4. **Sus programas de diario**, para los botones y las órdenes de voz.
5. **El micrófono** que va a usar con Orbe.

## Cómo se trabaja en su PC

Este contenedor no es su máquina: lo de Windows se construye aquí, se prueba lo que se pueda (la parte web, el
servidor con Windows simulado) y lo que toca Windows se corre en su laptop con Claude Code ahí mismo, con los
comandos en PowerShell. Nada se borra ni se apaga sin que él lo confirme.
