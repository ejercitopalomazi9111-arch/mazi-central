# Editar los videos de Carlos a cámara (domingos del calendario)

Sale de la guía «Mi flujo para editar videos con IA» (Horizontes IA, @sanmunoz.ia) que pasó Carlos el 11 dic 2026: 8
videos de YouTube sobre editar con Claude. No los pudimos ver desde aquí; lo que sirve está en la guía y casi todo ya lo
tenemos en casa.

## La idea clave
Claude no ve el video: **lo lee con tiempos al milisegundo** (la transcripción con marcas de tiempo) y edita sobre eso.

## El flujo (con lo nuestro)
1. **Carlos graba** con el Apuntador y manda el video crudo.
2. **Transcripción con tiempos**: `node herramientas/oficios.mjs oir <video>` (pasa por La Sala) o el motor del podcast.
   La guía usa AssemblyAI; nosotros lo hacemos sin pagar.
3. **Base limpia**: se quitan silencios y retomas («Me equivoqué», frases repetidas). El corte de silencios ya existe en
   `podcast/motor.js` (imagen y sonido en el mismo punto).
4. **Visuales por nivel** (de la guía):
   - Nivel 1, volumen: subtítulos grandes palabra por palabra, en la paleta de la casa.
   - Nivel 2, reels: + zooms en las frases fuertes, cortes cada 1-2 s, chips de texto (lo que ya hacen nuestros anuncios).
   - Nivel 3, lanzamientos: + B-roll de nuestras páginas grabadas de verdad (`marca/video/grabar.mjs`) y el logo vivo.
5. **Sonido**: un efecto por evento y la voz al frente (`SONIDO.md`), a −14 LUFS.
6. **Se vuelve receta**: después del primero, cada video sale en minutos.

## El método para el estilo (para no salir genérico)
Proponer 10 estilos, maquetar en mínimo y máximo, escoger 3 y de ahí el ganador. Se hace con el primer video de Carlos.

## Lo que además se puede vender
«Edición como servicio» para negocios (anuncios para clínicas, inmobiliarias, tiendas) y, más adelante, instalarle a un
cliente su propio editor con IA. Ya está dentro de «video» en lo que vendemos.
