# DOBLE · créditos y licencias

Todo lo que usa DOBLE es libre para uso comercial. Ningún modelo 3D se hizo a mano.

| Pieza | De quién | Licencia | Dónde vive |
|---|---|---|---|
| Avatar **Robo** (`avatares/robo.glb`) | «Robot Expressive» de **Tomás Laulhé (Quaternius)**, el que trae three.js en sus ejemplos | CC0 (dominio público) | recoloreado a la paleta de DOBLE en `motor/avatares.js` |
| Avatar **Bloque** (`avatares/bloque.glb` + `avatares/Textures/colormap.png`) | «character-soldier» del Starter Kit Basic Scene / Mini Arena de **Kenney** (kenney.nl) | CC0 | recoloreado en `motor/avatares.js` |
| Avatar **Mazi** (`avatares/mazi.vrm`) | El avatar de la casa (`porra/arte/vtuber/`), hecho sobre «VRM1_Constraint_Twist_Sample» de **pixiv Inc.** | VRM Public License 1.0 (uso comercial, se puede modificar y redistribuir) | ver `porra/arte/vtuber/CREDITOS.md` |
| Lectura del cuerpo, manos y cara | **MediaPipe** Tasks Vision de Google (`pose_landmarker_full/lite.task`, `hand_landmarker.task`, `face_landmarker.task`) | Apache 2.0 | modelos en `modelos/`, `vr/modelos/`, `porra/vendor/`; librería en `presentaciones/vendor/mediapipe/` |
| 3D | **three.js** r185 | MIT | `vr/vendor/` |
| Lector de VRM | **three-vrm** 3.4.4 de pixiv | MIT | `porra/vendor/` |
| Íconos | **Lucide** 1.48.0 | ISC | `motor/iconos.js` (sólo los que se usan) |
| Logo | compuesto para DOBLE con dos figuras «person-standing» de Lucide | ISC (los trazos) | `logo.svg` |
| Suavizado | Filtro «One Euro» (Casiez, Roussel y Vogel, CHI 2012), escrito aquí | — | `motor/filtro.js` |

Los videos de prueba de alguien bailando son de **Mixkit** (licencia libre de Mixkit: uso comercial sin crédito).
Su licencia no deja redistribuirlos sueltos, así que **no están en el repo**: `pruebas/pruebas-baile.mjs` dice cómo bajarlos.
