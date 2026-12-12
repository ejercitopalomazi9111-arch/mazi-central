# Driver de SteamVR del Puente (`driver_mazi.dll`)

VRChat en VR de verdad sin visor de PC (Carlos, 12 dic). SteamVR ve **un visor** (tu cabeza: el giroscopio del teléfono)
y **dos controles de Index** (tus manos: la cámara de atrás del teléfono, con cada dedo; y el control de PlayStation para
caminar, girar, saltar y agarrar). La imagen de SteamVR sale en una ventana (un ojo en cada mitad) que la página de la PC
comparte al teléfono, y el teléfono la pone en el visor.

```
teléfono (puente/telefono.html, «VRChat VR»)  →  página de la PC (puente/pc.html)  →  MAZI HUB (steamvr.rs)  →  UDP 127.0.0.1:47779  →  este driver
```

- `src/driver.cpp`: el visor (ventana de 1280×720, 640×720 por ojo, 60 Hz, sin distorsión: la lente la corrige el teléfono)
  y los dos controles (perfil de Index: palanca, A, B, gatillo, agarre, dedos y esqueleto).
- `src/postura.h`: de 4 puntos de tu mano (muñeca y nudillos del índice, medio y meñique) a la postura del control: se arma
  la mano de muestra abierta con la misma simulación que dibuja los dedos, se miden ahí los mismos 4 puntos y se busca el
  giro y lugar que la ponen encima de la tuya. Así no hay que adivinar los ejes de `/pose/raw`.
- `src/paquete.h`: los 220 bytes que llegan (y `mazi-os/hub/src-tauri/src/steamvr.rs` los arma igual).
- `mazi/`: la carpeta del driver tal cual la lee SteamVR (`driver.vrdrivermanifest`, ajustes y `bin/win64/` al compilar).
- Las cuentas del teléfono (cabeza, mano en el espacio, dedos, control): `puente/vr-completo.js`.

## Armar y probar

- Lo compila el flujo de MAZI HUB en Windows y va dentro del instalador (`bundle.resources`).
  A mano: `cmake -B build -A x64 && cmake --build build --config Release`.
- Prueba sin SteamVR (aquí, en Linux): `g++ -std=c++17 -Ivendor/openvr -Isrc pruebas/prueba-postura.cpp src/mano_simulada.cpp -o /tmp/pp && /tmp/pp`.
- `node puente/pruebas-vr-completo.mjs` (las cuentas) y `node puente/pruebas-vr-completo-pantalla.mjs` (la página).

## Ajustes (`mazi/resources/settings/default.vrsettings`, sección `driver_mazi`)

`window_*` (dónde y de qué tamaño sale la ventana del visor), `render_width/height` (por ojo; bajo a propósito para la
Intel HD 620), `tan_vertical` (1 = 90° de campo vertical), `frecuencia` y `puerto`.

## Lo que no se ha probado

Todo lo de aquí corrió en Linux (la cuenta de la postura, 806 de 806; la página, en Chromium). **SteamVR y VRChat de
verdad sólo se prueban en la laptop de Carlos.** Lo que más puede pedir ajuste: la altura, el campo de la cámara del
teléfono y el giro de la cámara (los tres están en Ajustes del Puente), y que la ventana del visor tenga el foco.

## Créditos

- OpenVR (encabezado `openvr_driver.h`, `vrmath.h` y la simulación de la mano en `mano_simulada.cpp`): © Valve Corporation,
  licencia BSD de 3 cláusulas (`vendor/openvr/LICENSE`).
