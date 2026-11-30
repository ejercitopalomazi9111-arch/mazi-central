# Taller de letra

Herramienta de Carlos (29 nov 2026) para reconstruir y reproducir manuscritos con la caligrafía de quien los escribió:
se le enseñan letras desde fotos, se escribe texto nuevo con esa letra y se baja en PDF o imagen.
Rediseño de Luna (30 nov) para que la use cualquiera: tres pasos (Mi letra → Escribir → Descargar) y lo técnico
en «Catálogo», «Hoja de fondo», «Más ajustes» y «Proyecto». El motor es el de Carlos, sin cambios.

- **Sello «Documento no oficial».** Cada hoja exportada lo lleva abajo, centrado y legible, sin tapar el texto
  (el texto nunca baja de `selloAlto`), y el PDF lo dice en sus metadatos. No se puede desactivar. A propósito.
- **Sin internet:** jsPDF 2.5.1 y opentype.js 1.3.4 van en `vendor/` (ambas MIT).
- **Privacidad:** todo se guarda en el navegador (IndexedDB). Los perfiles de letra de personas reales
  (por ejemplo el de Lorena) NO van en este repo, que es público: se cargan con «Cargar mi letra guardada».
- `GUIA.md` es la guía original de uso con todas las funciones.
