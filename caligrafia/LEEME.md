# Taller de letra

Herramienta de Carlos (29 nov 2026) para reconstruir y reproducir manuscritos con la caligrafía de quien los escribió:
se le enseñan letras desde fotos, se escribe texto nuevo con esa letra y se baja en PDF o imagen.
Rediseño de Luna (30 nov) para que la use cualquiera: tres pasos (Mi letra → Escribir → Descargar) y lo técnico
en «Catálogo», «Hoja de fondo», «Más ajustes» y «Proyecto». El motor es el de Carlos, sin cambios.

- **Sello «Documento no oficial».** Cada hoja exportada lo lleva abajo, centrado y legible, sin tapar el texto
  (el texto nunca baja de `selloAlto`), y el PDF lo dice en sus metadatos. No se puede desactivar. A propósito.
- **PDF o foto → texto** (30 nov): «Cargar PDF o foto» en el paso 2. Si el PDF trae texto, lo lee pdf.js (0.5 s por documento);
  si una página es imagen (escaneo o foto), la lee Tesseract en español (~12 s por hoja). Junta renglones en párrafos,
  une palabras partidas con guion y quita los números de página. Se cargan sólo cuando se usan.
- **Sin internet:** todo va en `vendor/`: jsPDF 2.5.1 y opentype.js 1.3.4 (MIT), pdf.js 3.11.174 (Apache 2.0),
  tesseract.js 5.1.1 y su núcleo (Apache 2.0) y `spa.traineddata` de tessdata_fast (Apache 2.0).
- **Privacidad:** todo se guarda en el navegador (IndexedDB). Los perfiles de letra de personas reales
  (por ejemplo el de Lorena) NO van en este repo, que es público: se cargan con «Cargar mi letra guardada».
- `GUIA.md` es la guía original de uso con todas las funciones.
