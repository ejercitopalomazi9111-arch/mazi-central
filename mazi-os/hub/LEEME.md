# MAZI HUB

La barra de vidrio de MAZI (arriba al centro) y el **ayudante del Puente VR**. Hecha con Tauri 2: usa el WebView2 que ya trae
Windows, así que pesa poco (la laptop es i5-7200U con Intel HD 620 y 12 GB).

## Qué hace

| Pieza | Qué es |
|---|---|
| Barra | Logo (abre el centro), **Matzi**, **Revisar pantalla** (ojo), **Revisar equipo** (pulso), multimedia, CPU, RAM, batería, reloj y «VR» cuando el Puente está conectado. **Sin apps** (Carlos, 6 dic: «estorba») |
| Matzi | Le escribes (opcional) qué revisar. «Revisar pantalla» toma una foto (la barra se esconde para no salir), la IA de La Sala la ve y contesta qué hay o cómo arreglar un error. «Revisar equipo» junta memoria, discos y lo que más consume y dice qué mejorar. La **llave de La Sala** se pega una vez y se queda en la computadora |
| Centro | Procesador, memoria y batería; Wi-Fi, Bluetooth, Sonido, Pantalla, Avisos, Puente VR, Actualizar, Bloquear; **modo invitado** (PIN de 4 números para salir), **Fijar** y Salir |
| Ayudante | Servidor en `127.0.0.1:47777`, sólo para páginas nuestras (cabecera Origin). Pasa al VRChat de escritorio: mirar, caminar y saltar por OSC (puerto 9000) y los gestos con `Shift izquierdo/derecho + F1…F8`. Al desconectarse el teléfono suelta todo |

## Cómo se vuelve a abrir (no estorba: se esconde sola)

- **Mouse al borde de arriba, al centro**, un cuarto de segundo.
- **El ícono de MAZI junto al reloj de Windows**: clic = mostrar u ocultar; clic derecho = Mostrar, Fijar o Salir.
  (Si no se ve, está en la flechita «^» de los íconos ocultos; se puede arrastrar afuera.)
- `Alt + Espacio` abre Matzi; `Ctrl + Alt + M` sólo muestra la barra (por si otra app ya usa Alt+Espacio).
- `Ctrl + Alt + Shift + M` la cierra al instante. Con un juego o un video en pantalla completa no sale.

## Novedades de la 0.22 · Porra
- **Porra** (fila nueva del menú, y en el buscador): tu live de todo el día con chat, memes y clips al ritmo del funk. Cada toque cambia: **Apagada → Escritorio → Ventana**. En *Escritorio* flota encima de todo, los clics pasan de largo y no sale en capturas; en *Ventana* la mueves a otra pantalla o la usas en OBS (fondo verde). La pantalla la toma MAZI HUB, sin el diálogo de «compartir». Si se queda prendida, vuelve igual al arrancar. La primera vez pide permiso de cámara: dale «Permitir».

## Novedades de la 0.20 · VRChat en VR de verdad
- Trae el **driver de SteamVR del Puente**: tu cabeza mueve el visor, tus manos (la cámara de atrás del teléfono) mueven las
  manos del avatar con todo y dedos, y el control de PlayStation camina, gira, salta y agarra. Pasos abajo, en «VRChat en VR».

## Novedades de la 0.19 · Matzi transcribe tus videos
- **Transcribir** (Apuntador › Editar › Subtítulos): con el HUB abierto en la PC, Matzi escucha el video que subiste y escribe lo que dices, palabra por palabra; salen los subtítulos al ritmo de tu voz y lo que dices también escoge efectos («fuego», «círculo mágico», «telaraña»…).

## Novedades de la 0.18 · Guiones listos para editarse solos
- **Guion con Matzi** ahora marca dónde van los efectos: cuadritos con datos o precios, emojis, sonidos y acercamientos. El apuntador los convierte en edición automática al tocar «Editar» después de grabar.

## Novedades de la 0.17 · El apuntador en el Deck y guiones con Matzi
- **Apuntador** (página nueva del Deck): escribe el código del teleprompter (Ajustes › Remoto › Activar) y manéjalo desde el Deck: empezar, pausa, grabar, adelante, atrás y velocidad.
- **Guion con Matzi**: le dictas la idea con el micrófono del teclado, escoges Personal, Grupo Mazi o Publicidad y te arma el guion con notas de toma, pausas y énfasis, más su descripción. Un toque y queda en el apuntador (y en «Míos»). Sólo usa los precios confirmados y nunca inventa clientes.

## Novedades de la 0.16 · Archivos, avisos y reels desde el teléfono
- **Archivos** (página nueva del Deck): manda fotos o archivos del teléfono a la PC (llegan a Descargas › Del teléfono; si el nombre ya existe se guarda como «(2)», nunca se pisa nada) y baja al teléfono lo de Descargas, Escritorio, Videos, Imágenes o Documentos. Hasta 500 MB por archivo.
- **Avisos**: con el Puente abierto, el teléfono avisa cuando termina una descarga o un video (un render) y cuando la batería de la PC baja de 15 % sin cargador.
- **Reels** (página nueva del Deck): «Guardar lo último» con el búfer de repetición de OBS; encuentra tu último video; Matzi escribe la descripción con hashtags; «Dejar listo» lo copia a Videos › Reels listos con su .txt, o «Bajar y compartir» lo trae al teléfono para mandarlo a Instagram con la descripción ya copiada. Publicar solo, sin tocar nada, falta conectar la cuenta de Instagram (Empresa o Creador).
- **VR**: los dos ojos completos, «VR sin lentes» (una sola vista con el control) y la palanca del control como mouse.

## Novedades de la 0.15 · El Puente como app, menú principal y el Deck más cómodo
- **Puente VR abre como app**: el botón de la barra (y el buscador) lo abre en su propia ventana, sin pestañas ni barra de direcciones, con tu navegador de siempre (Brave, Chrome o Edge), así conserva tus botones guardados. Si tu navegador no puede, usa Edge; si tampoco, lo abre normal.
- **Logo nuevo**: tu laptop y tu teléfono unidos por un arco de luz con la estrella de Mazi.
- **Menú principal en el teléfono**: primero eliges qué quieres (ver la laptop, manejarla, Stream Deck, lentes VR, tu teléfono en la PC o Matzi), luego tu PC o el código, y los ajustes van en un apartado que se abre.
- **Deck**: la pantalla de la PC va grande debajo del reloj; arriba ya **no se encoge** y todo el Deck se desliza parejo (se acabó el «pataleo» al bajar). Las pestañas sólo se deslizan de lado y se quedan pegadas arriba. Acostado: a la izquierda reloj, anillos, pantalla y lo que suena; a la derecha los botones.
- **Ningún ícono se repite**: cada tecla (y Equipo, Diagnóstico y el menú) lleva un dibujo distinto; hay más de 100.
- **La tarjeta de una tecla** (la que sale al dejarla apretada) se cierra con la ✕, con «Volver», tocando afuera o deslizando.

## Novedades de la 0.14 · El Deck nuevo, el control en VR y tu teléfono en la PC
- **Deck rediseñado** (morado MAZI): teclas 3D con ícono en relieve y brillo que sigue la inclinación del teléfono; reloj con la estrella girando y el anillo de segundos; anillos de CPU, RAM, batería/corriente y volumen; tarjeta de lo que suena con anterior/play/siguiente; la pantalla de la PC en chiquito (tócala para ir a Tocar). Los tableros **se deslizan** con el dedo; la píldora de pestañas sigue al dedo. Mantener una tecla = Favoritos. Al bajar en una página, el encabezado se hace chiquito.
- **Íconos y colores por botón**: en la PC, cada fila del Deck tiene ícono y color, con vista previa igual a la del teléfono. Si no eliges, salen solos.
- **Control en VR**: gatillo derecho = clic izquierdo (mantener = arrastrar), gatillo izquierdo = clic derecho, L1/R1 = rueda, Select = recentrar. **Y abre el teclado**: cruceta o palanca para moverte, A / X / gatillo para escribir, B borra, Start = Enter. En VR sale uno por ojo.
- **Tu teléfono en la PC** (sección nueva en la página de la PC): ver la cámara del teléfono en vivo, tomar fotos (se guardan en la PC), hacerlo sonar para encontrarlo, mandarle textos (botón Copiar) o enlaces (botón Abrir). Siempre con tu «Permitir» en el teléfono. *El iPhone no deja que una página web comparta su pantalla ni que la manejen de fuera; eso no se puede sin una app nativa.*
- **Doctor más firme**: ahora corre como archivo con límite de 60 s y, si Windows no contesta, lo dice en vez de quedarse «revisando». El teléfono avisa si el HUB de la PC es viejo y hay que darle **Actualizar** (la barra avisa con el puntito en el logo; no se actualiza sola).

## Novedades de la 0.13 · Diagnóstico desde el teléfono
En el Puente, modo **Deck → pestaña Diagnóstico**:
- **En vivo** (cada 3 s, sólo mientras miras la pestaña): procesador, memoria, disco, red y batería. La temperatura no: los sensores de esta laptop marcan 28 °C fijos y no se inventa.
- **Lo que más gasta**, con **Cerrar** (segundo toque para confirmar). Nunca cierra el sistema, el antivirus ni MAZI.
- **Bitácora de errores** (la de `GrupoMazi\Bitacora errores\errores.log`) en palabras de persona: pantallazos con su código, apagones de golpe, cuelgues de video.
- **Avisos graves**: pantallazo, cuelgue de video o RAM arriba de 92 %. El HUB los guarda hasta que tocas «Ya lo vi» (si la PC tronó, el aviso sale en cuanto vuelve y abres el Puente). Vibra y, si lo permites, manda notificación.
- **Doctor de un toque**: Bluetooth, controladores con error, espacio, Defender, apagones de 7 días, programas repetidos al arrancar y salud de la batería. Arregla solo lo inofensivo (actualizar firmas de Defender) y **pregunta** antes de lo demás. No borra ni desinstala nada por su cuenta.

## Novedades de la 0.12 · El oído de Matzi gasta casi nada

Carlos, 9 dic: «apaga la escucha activa en gaming… y mejora el motor para que no consuma tanto». Medido en su laptop:

| | Antes (0.11) | Ahora (0.12) |
|---|---|---|
| Programa que escucha «Matzi» | PowerShell escondido, **~99 MB** | programa chiquito (`oido.cs`), **~33 MB** |
| CPU sin hacer nada | 3.5 – 6 % | igual con el normal; **~0.5 %** con «Oído ligero» |
| Con un juego o pantalla completa | seguía oyendo | **se apaga solo** (0 MB, 0 %) |

- **Juegos**: con cualquier cosa en pantalla completa, o un juego en ventana (Steam, Epic/Fortnite, Riot, Roblox, Xbox,
  Minecraft, VRChat…), el oído se apaga a los 1.5 s y Matzi sólo responde a **Ctrl+Alt+Espacio**. Al salir del juego
  (4.5 s después, para que un Alt+Tab no lo prenda y apague) vuelve a oír solo.
- **El oído chiquito**: el HUB lo arma una sola vez con el compilador de C# que ya trae Windows (.NET 4) en
  `%APPDATA%\mx.grupomazi.hub\oido\`. Si no se puede, usa el PowerShell de antes. Oye exactamente lo mismo.
- **Oído ligero** (centro → Opciones): quita el dictado de Windows, que es lo que más gasta (~6 % → ~0.5 % de CPU),
  pero oye menos. Viene apagado: pruébalo diciendo «Oye Matzi» y si no te oye bien, déjalo apagado.

## Novedades de la 0.6 · Macros

Centro → **Macros** (o Buscar «macros»). Una ventana para armar, grabar y correr macros:

- **Pasos**: mover, clic (izq/der/medio, doble, triple), arrastrar, rueda, tecla o combinación (Ctrl+C, Alt+Tab, Win+D),
  escribir texto (con acentos), esperar (con azar), abrir programa/archivo/página, **esperar un color** en un punto de la
  pantalla (si no llega: seguir, parar o saltar el siguiente), **repetir … fin** (anidables), correr **otra macro** y notas.
- **Grabar** (Ctrl+Alt+R): graba mouse, clics, rueda y teclado con sus tiempos; lo grabado queda como un paso.
- **Tomar**: tocas un punto de la pantalla y se llenan x, y (y su color en «Color»).
- **Cómo corre**: vueltas o **sin fin**, pausa entre vueltas, velocidad (0.25× a 4×), **mouse humano** (curvas, acelera y
  frena, a veces se pasa y corrige, tarda más mientras más lejos) y variación de tiempos.
- **Arranque**: atajo propio (apretarlo otra vez la para), **a una hora** (días de la semana o un día).
- **Frenar**: Ctrl+Alt+P (se cambia; Ctrl+Alt+Q no se puede porque es la @), el botón Parar, o llevar el mouse a la esquina de arriba a la izquierda.
- Se guardan solas en `%APPDATA%\mx.grupomazi.hub\macros.json`; Exportar / Importar en `.json`.

## Novedades de la 0.5 · Matzi con voz

- Di **«Matzi»** (o **Ctrl+Alt+Espacio**, o «Hablar»): te escucha hasta que te callas, ve tu pantalla y te contesta en
  voz alta con una voz de la casa (Charon, Orus, Fenrir o Despina; se cambia en el centro, «Voz»).
- La palabra la oye el **reconocedor de voz de Windows**, en la laptop, sin internet. Si Windows no lo tiene en español:
  Configuración → Hora e idioma → Voz → Español (México). Se apaga en el centro («Oír «Matzi»») y en modo invitado.
- La cara de Matzi son **ondas de sonido** que se mueven con tu voz y con la suya.
- Esc corta: si te está oyendo, deja de oír; si está hablando, se calla.

## Novedades de la 0.4

- **Al iniciar** (en el centro): arranca sola con Windows (HKCU\…\Run, sólo tu usuario; se quita igual).
- **Volumen MAZI**: al subir o bajar el volumen sale el indicador de vidrio de la barra y se esconde el cuadro negro de
  Windows. Con un juego o video en pantalla completa regresa el de Windows. Se apaga en el centro.
- **Brillo**: barrita en el centro (WMI; en un monitor de escritorio no sale).
- **Se actualiza sola**: cada versión que entra a `main` se publica en Releases como `hub-vX.Y.Z`; la barra revisa al
  arrancar y cada 6 horas, pone un punto verde en el logo y el botón «MAZI X.Y.Z» del centro la instala.

## Cómo se instala

1. Bajar `MAZI HUB_0.1.0_x64-setup.exe` (lo arma GitHub en el flujo «MAZI HUB»).
2. Windows dirá «Windows protegió tu PC» porque no está firmado: **Más información → Ejecutar de todas formas**.
3. Se instala sólo para tu usuario (no pide administrador) y aparece en el menú Inicio.

## VRChat con el teléfono (Puente)

1. En VRChat: menú de acciones → Opciones → **OSC → Activado** (una sola vez).
2. Abre MAZI HUB, luego en el centro (logo de la barra) → «Puente VR» (abre `/puente/pc.html` en Brave, tu navegador).
3. «Abrir VRChat» (entra en modo escritorio) y «Compartir VRChat» (elige su ventana; «Compartir audio» si lo quieres oír).
   Brave puede preguntar si la página puede acceder a «localhost» o a «apps de este dispositivo»: **Permitir** (es MAZI HUB).
   Si no pregunta y el chip de MAZI HUB sigue «Apagado», baja los escudos de Brave (el león) en esa página.
4. En el iPhone: `mazi-central.palomazi9111.workers.dev/puente/telefono.html` → código de 4 números → Entrar → al visor.
   - Girar la cabeza = mirar. Mantener el dedo = caminar. Doble toque = saltar. Dos dedos = salir.
   - La cámara de atrás lee tus manos: puño, abierta, apuntar, victoria, rock, pistola, pulgar arriba.
   - Un control Bluetooth también sirve: palanca izquierda camina, A salta.

## VRChat en VR de verdad (0.20)

1. En Steam instala **SteamVR** (gratis). Con SteamVR cerrado, en la página del Puente de la PC: **Instalar driver** (una vez).
2. **Abrir SteamVR**: sale el visor «Puente VR», dos controles y una ventana negra con la vista del visor. Dale un clic
   a esa ventana (necesita el foco).
3. **Compartir el visor** y elige esa ventana. Luego **VRChat en VR**.
4. En el iPhone: **VRChat VR** → Entrar → mete el teléfono al visor. La cámara de atrás tiene que ver tus manos.
   - Palanca izquierda camina, la derecha gira, ✕ salta, △ menú, L1/R1 agarran, L2/R2 gatillos, Share = «al frente».
   - Sin el control en las manos, cerrar el puño agarra y doblar el índice es el gatillo.
   - Si las manos salen corridas: Ajustes › tu altura, campo de la cámara y girar la cámara.

**Límite real:** VRChat pide una GTX 970 y la laptop trae Intel HD 620. En VR de verdad SteamVR dibuja dos veces (un ojo
cada vez): el driver ya pide poca resolución (640×720 por ojo) y SteamVR queda sin cuarto de inicio ni suavizado, pero
va a ir lento; mundos chicos y gráficos al mínimo. El modo escritorio de siempre sigue ahí.

## Pruebas

- `node mazi-os/hub/pruebas-ui.mjs`: la barra en un navegador con el lado de Rust de mentiras (28).
- `cargo test` (en Windows, lo corre el flujo): el ayudante (OSC, orígenes, soltar todo).
- `node puente/pruebas-puente.mjs` y `node puente/pruebas-gestos.mjs`: el Puente de punta a punta (22) y los gestos (21).
