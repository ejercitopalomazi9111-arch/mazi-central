# Taller de Reconstrucción Caligráfica: guía de uso

Fecha: 2026-11-29

Esta herramienta sirve para la paleografía, la restauración y la reproducción digital de manuscritos. Con ella puedes:

* crear un catálogo de letras a partir de muestras reales;
* escribir texto nuevo con esa caligrafía sobre un fondo;
* señalar lo que es ilegible, lo que falta y lo que se deduce;
* revisar cada página antes de exportarla.

## Cómo abrirla
Haz doble clic en `Taller de reconstruccion caligrafica.html`. Se abre en Chrome o Edge y no necesita instalación.

* **Guardado automático:** el trabajo se guarda solo en ese navegador (IndexedDB).
* **Copias de seguridad:** usa **Exportar proyecto** (.json) para hacer una copia o para pasar el trabajo a otra computadora.
* **Exportar en PDF:** necesita internet la primera vez, porque carga la librería jsPDF. PNG y JPG funcionan sin conexión.

## Flujo de trabajo
1. **Muestras.** Carga fotos o escaneos del manuscrito. La copia original se guarda sin cambios dentro del perfil.
   * *Modo carácter:* dibuja un rectángulo sobre una letra y escribe cuál es. También acepta ligaduras de hasta 3 caracteres, como «ll».
   * *Modo palabra:* selecciona una palabra y escribe sus letras. La herramienta las separa por los huecos entre letras, o por el punto más delgado si están unidas. Revisa los recuadros azules antes de aceptar. En letra cursiva muy ligada, conviene registrar cada letra por separado.
   * Haz clic en la vista previa para colocar la **línea base**.
   * Si se pierde tinta o entra suciedad, ajusta el **umbral de tinta**.
2. **Catálogo y perfil.** Aquí ves:
   * la cobertura del alfabeto: en verde lo registrado y en rojo lo que falta;
   * las variantes de cada letra y su posición (inicial, media, final o aislada);
   * las notas del perfil: procedencia, rasgos observados, rasgos que no se pudieron determinar y grado de certeza.

   Puedes tener varios perfiles, duplicarlos, exportarlos e importarlos.
3. **Plantilla de fondo.** Carga una página de papel o de documento. **Separar fondo del texto** borra los trazos finos de tinta y deja el papel. El original se guarda junto a la plantilla.
4. **Editor y vista previa.** Escribe o pega el texto y ajusta:
   * tamaño, interlineado, márgenes e inclinación;
   * las variaciones controladas de giro, tamaño, línea base y espaciado;
   * los colores.

   **Regenerar variación** cambia qué variantes se eligen. La herramienta nunca repite la misma variante dos veces seguidas. Las páginas se crean solas.
5. **Control y exportación.** Revisa el informe y marca **Aprobada** en cada página. Solo se exportan las páginas aprobadas. Si cambias algo en una página, se anula su aprobación. Formatos disponibles:
   * PNG, JPG o PDF;
   * una transcripción con informe (.txt), que incluye la versión diplomática, la versión de lectura y el resumen.

## Fotos de cuaderno (cuadriculado o rayado)
* Deja activada **«Quitar cuadrícula / renglones»**. La herramienta detecta las líneas largas en toda la foto y las borra, pero conserva los trazos más oscuros que las cruzan. También tolera la luz desigual de las fotos de celular.
* Dibuja recuadros **ajustados** a la letra o palabra. Si dentro del recuadro entra una raya tuya (por ejemplo, la línea de una fracción), quedará pegada al glifo.
* El modo palabra separa las letras por trazos conectados, aunque estén inclinadas o se encimen. Si las letras están unidas por la cursiva, regístralas una por una.

## Tipografía promedio (pestaña 2)
1. Registra muchas variantes de cada carácter, de todas tus fotos: letras, números y signos. Mientras más variantes, más limpio sale el promedio.
2. Pulsa **Generar perfil promedio**. La herramienta:
   * iguala la escala de cada foto;
   * alinea las variantes de cada carácter por línea base y centro, y luego afina la alineación píxel a píxel;
   * conserva el trazo en el que coinciden la mayoría de las variantes.

   Se crea un perfil nuevo «(promedio)» con un glifo por carácter. El perfil original, con todas sus variantes, se conserva.
3. **Consenso:** si sube, el trazo sale más delgado y «seguro»; si baja, sale más grueso.
4. **Exportar fuente .otf** vectoriza los glifos del perfil activo, con los huecos de letras como «o», «a» o «e». El resultado es una fuente que puedes instalar en Windows (doble clic → Instalar) y usar en Word, por ejemplo. Necesita internet la primera vez para cargar opentype.js. Las ligaduras de varios caracteres no se incluyen en la fuente.

## Letra viva: Naturalidad y Errores ocasionales (pestaña 4)
Con estos controles, cada vez que una letra aparece se deforma un poco distinto, como cuando escribes a mano:
* cambia el largo de los «palitos» (astas, colas, entradas y salidas) y del cuerpo de la letra;
* el trazo se curva, así que la «o» cierra en otro punto;
* la tinta sale con presión desigual y algunas partes se transparentan.

**Naturalidad** controla cuánto varían las letras: 0 = todas iguales; 60 = recomendado, calibrado con la variación medida en tu cuaderno; 100 = máximo.

**Errores ocasionales** controla con qué frecuencia aparece un trazo cortado (la letra no cierra), un repaso doble o una gota de tinta.

## Decorar (pestaña 4)
Elige una herramienta y arrastra sobre la página:
* resaltador, subrayado, doble subrayado y tachado;
* recuadro, círculo, flecha, estrella, palomita y cancelar (✕);
* lápiz libre;
* **Nota**, que escribe con tu caligrafía;
* **Borrador**, que quita la decoración que toques.

Las decoraciones tienen la misma textura que la letra:
* **Pluma:** el grosor cambia con la presión, la entrada es más gruesa y la salida más delgada, con temblor, grano de tinta y alguna parte transparente.
* **Marcatextos:** el **Resaltador** y el **Recuadro con marcatextos** se pintan en pasadas translúcidas, sin borde oscuro. Las pasadas se enciman un poco y donde se cruzan se ve más intensa.

La intensidad de estos efectos sigue el control **Naturalidad**. Puedes elegir el color y el grosor, y tienes **Deshacer**. En «Tipo de papel» puedes elegir hoja lisa, de renglones o cuadriculada.

## Convenciones documentales
| Marca en el texto | Cómo se ve en la página |
|---|---|
| `[ILEGIBLE]` | Línea ondulada gris y la etiqueta «[ilegible]» |
| `[FRAGMENTO FALTANTE]` | Recuadro discontinuo y la etiqueta «[faltante]» |
| `[RECONSTRUCCIÓN PROBABLE: texto]` | El texto en color de reconstrucción, subrayado con puntos |
| Carácter sin glifo en el catálogo | En rojo y dentro de un recuadro. Nunca se sustituye en silencio |

## Garantías incluidas (no se pueden desactivar)
* Cada página exportada lleva esta marca visible: «Reproducción / reconstrucción digital — no es un documento original», junto con el perfil, la fecha y el número de página. El PDF también lo indica en sus metadatos.
* Lo deducido se dibuja siempre distinto de lo confirmado.
* La herramienta no reproduce firmas.

## Límites honestos
* La calidad depende de las muestras: con más variantes por letra el resultado es más natural.
* No une letras cursivas con trazos de conexión. Si la escritura es ligada, registra las combinaciones frecuentes como ligaduras («ll», «de», «la»...).
* Separar el fondo funciona bien con papel uniforme y tinta fina. Con manchas grandes o sellos, el resultado es parcial.
* La separación automática de palabras es una ayuda: confirma siempre los recuadros.

## Uso conjunto con Claude
Los archivos `Perfil - *.json` y `* - proyecto.json` son legibles y contienen el catálogo, los ajustes, el texto y el historial. Claude puede leerlos y modificarlos, o abrir la herramienta en el navegador integrado de Claude Code y usarla igual que tú: registrar glifos, escribir, revisar páginas y exportar.
