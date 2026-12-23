# Fuente de los documentos de Consultoría Libra · GERALDMED para la UTEQ

No se publica: sólo `libra-uteq/` (el visor) está en la lista de `build.mjs`.

Aquí viven los guiones que arman todos los documentos. Para regenerar, desde esta carpeta:

```
python3 armar3.py        # temario y resumen de paramédicos (HTML)
python3 laminas.py       # presentación de paramédicos
python3 pc.py            # propuesta y presentación de protección civil
python3 cumplimiento.py && python3 cu_laminas.py   # obligaciones normativas
python3 legales.py       # convenio, consentimiento y guía de seguros (HTML + DOCX)
python3 carpeta.py       # carpeta de negociación
python3 sh_docs.py && python3 sh_laminas.py && python3 sh_normas.py   # seguridad e higiene
python3 tamp_docx.py     # Word del temario de paramédicos
node render.cjs doc <archivo.html> <salida.pdf> "<pie de página>"
node render.cjs laminas <laminas.html> <salida.pdf> <carpeta-png>
```

- Datos de paramédicos: `datos.py` (módulos, calendario por cuatrimestre, modalidades, pedagogía).
- Datos de seguridad e higiene: `sh_modulos.py` (28 sesiones) y `sh_datos.py`.
- `legales.py` es el motor de documentos por bloques (HTML y DOCX a la vez).
- Las presentaciones .pptx se arman con una imagen por lámina (para que el visor del iPhone no las desacomode).
- `entregables/`: los Word y PowerPoint vigentes.
- Requiere: Playwright (Chromium), poppler (`pdftoppm`), Pillow, python-docx y python-pptx.
