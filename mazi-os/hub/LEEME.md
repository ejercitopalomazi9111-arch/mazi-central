# MAZI HUB

La barra de vidrio de MAZI (arriba al centro) y el **ayudante del Puente VR**. Hecha con Tauri 2: usa el WebView2 que ya trae
Windows, así que pesa poco (la laptop es i5-7200U con Intel HD 620 y 12 GB).

## Qué hace

| Pieza | Qué es |
|---|---|
| Barra | Logo (abre el centro), Buscar, hasta 5 favoritos, multimedia, CPU, RAM, batería, reloj y «VR» cuando el Puente está conectado |
| Lanzador | `Alt + Espacio`: busca apps del menú Inicio y acciones (Wi-Fi, Bluetooth, Sonido, Bloquear, Puente VR…). Flechas y Enter. La estrella marca favoritos |
| Centro | Procesador, memoria y batería con barras; accesos a ajustes; **modo invitado** (PIN de 4 números para salir) y Salir |
| Ayudante | Servidor en `127.0.0.1:47777`, sólo para páginas nuestras (cabecera Origin). Pasa al VRChat de escritorio: mirar (`/input/LookHorizontal`, `LookVertical`), caminar y saltar por OSC (puerto 9000) y los gestos de mano con `Shift izquierdo/derecho + F1…F8`. Al desconectarse el teléfono suelta todo |
| Emergencia | `Ctrl + Alt + Shift + M` cierra MAZI HUB al instante; la barra de Windows nunca se toca |

## Cómo se instala

1. Bajar `MAZI HUB_0.1.0_x64-setup.exe` (lo arma GitHub en el flujo «MAZI HUB»).
2. Windows dirá «Windows protegió tu PC» porque no está firmado: **Más información → Ejecutar de todas formas**.
3. Se instala sólo para tu usuario (no pide administrador) y aparece en el menú Inicio.

## VRChat con el teléfono (Puente)

1. En VRChat: menú de acciones → Opciones → **OSC → Activado** (una sola vez).
2. Abre MAZI HUB, luego en la barra: Buscar → «Puente VR» (abre `/puente/pc.html` en el navegador).
3. «Abrir VRChat» (entra en modo escritorio) y «Compartir VRChat» (elige su ventana; «Compartir audio» si lo quieres oír).
   Edge o Chrome pueden preguntar si la página puede «acceder a apps de este dispositivo»: **Permitir** (es MAZI HUB).
4. En el iPhone: `mazi-central.palomazi9111.workers.dev/puente/telefono.html` → código de 4 números → Entrar → al visor.
   - Girar la cabeza = mirar. Mantener el dedo = caminar. Doble toque = saltar. Dos dedos = salir.
   - La cámara de atrás lee tus manos: puño, abierta, apuntar, victoria, rock, pistola, pulgar arriba.
   - Un control Bluetooth también sirve: palanca izquierda camina, A salta.

**Límite real:** VRChat pide una GTX 970 y la laptop trae Intel HD 620. En escritorio corre (lento, con gráficos al mínimo);
en VR de verdad (SteamVR, una imagen por ojo) no. Por eso el Puente usa el modo escritorio y la misma imagen en los dos ojos.

## Pruebas

- `node mazi-os/hub/pruebas-ui.mjs`: la barra en un navegador con el lado de Rust de mentiras (28).
- `cargo test` (en Windows, lo corre el flujo): el ayudante (OSC, orígenes, soltar todo).
- `node puente/pruebas-puente.mjs` y `node puente/pruebas-gestos.mjs`: el Puente de punta a punta (22) y los gestos (21).
