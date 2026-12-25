# Guía: cómo pedirle las cosas a una IA (Grupo Mazi)

Comprobada el 24 de diciembre de 2026 contra las guías oficiales de prompts de tres proveedores
(Anthropic: *Prompt engineering overview / Best practices*; Google: *Prompt design strategies* de la
API de Gemini y *Include few-shot examples* de Vertex AI; OpenAI: *Prompt engineering guide*).
Lo que está aquí lo dicen al menos dos de las tres. Los ejemplos «antes» y «después» de los consejos
1 a 5 son **reales**: salieron de una IA de verdad el 24 de diciembre y están completos en
`resultados.json` (se rehacen con `node gen.mjs`).

> **Ojo:** el video de referencia (`10.mp4`) y sus notas viven en la laptop de Carlos y no se
> pudieron abrir desde la nube. Esta lista sale de la documentación oficial, no del video. Cuando se
> abra el video, se cruza consejo por consejo con esta lista (ver «Pendiente» al final).

---

## Los 5 del reel (los más útiles para un negocio normal)

### 1. Dile quién eres y para quién es (contexto)
Las tres guías lo ponen primero: la IA no sabe nada de tu negocio si no se lo dices.

- **Antes:** «Escribe un anuncio para mi negocio.»
  → La IA contestó con cuatro preguntas (de qué es tu negocio, la oferta, dónde lo publicas, el
  nombre) y dos plantillas genéricas.
- **Después:** «Tengo Grupo Mazi: hacemos páginas web para negocios locales en Querétaro. Escribe un
  anuncio corto para dueños de taquerías y barberías que todavía no tienen página. Tono cercano, de tú.»
  → «Si tienes una taquería o barbería en Querétaro, sabes que la competencia está buena…»
- **En nuestros proyectos:** en Secre, el sistema de cada cuenta ya trae quién es Carlos y cómo
  escribe; en Urban Pest, el bot sabe qué plagas y qué zonas atiende. Ese contexto es lo que hace que
  no conteste como folleto.

### 2. Pide cuántas y qué tan largo (formato)
Google y OpenAI piden decir el formato de salida (lista, tabla, número de opciones, largo máximo).

- **Antes:** «Dame ideas para publicar en redes.» → una lista larga por categorías, con plantillas.
- **Después:** «Dame 3 ideas de publicación para Instagram de una agencia que hace páginas web. Cada
  una: un título de máximo 6 palabras y una frase final para que escriban por WhatsApp. Sin emojis.
  Sólo la lista.» → exactamente 3, con título y frase final.
- **En nuestros proyectos:** CARYMO pide la lección en JSON con campos fijos; los reels piden
  subtítulos de 1 a 3 palabras. Si el formato no se pide, cada respuesta sale distinta.

### 3. Enséñale un ejemplo (pocos ejemplos)
Las tres guías: uno o varios ejemplos del resultado que quieres valen más que describirlo. Google
avisa que demasiados ejemplos hacen que copie de más; uno o dos bastan.

- **Antes:** «Contesta a un cliente que pregunta si hacemos páginas.» → tres opciones largas «para
  que elijas».
- **Después:** «Contesta igual de corto y con este estilo. Ejemplo de pregunta: ¿hacen logos?
  Ejemplo de respuesta: Claro que sí. Te mando ejemplos por aquí y lo platicamos. Pregunta: ¿hacen
  páginas web?» → «Claro que sí. Te mando ejemplos por aquí y lo platicamos.»
- **En nuestros proyectos:** Secre escribe «como Carlos» porque se le pasan mensajes de Carlos de
  ejemplo, no un adjetivo («informal»).

### 4. Dale tus datos y pídele que no invente
Anthropic recomienda darle el material y permitirle decir «no sé»; Google, poner los datos en el
pedido. Sin datos, la IA rellena con lo que «suena» bien.

- **Antes:** «¿Cuánto cuesta una página web con Grupo Mazi?» → **inventó** rangos «entre $4,000 y
  $8,000 MXN» y «entre $10,000 y $25,000 MXN». Ninguno es nuestro.
- **Después:** «Usa sólo estos datos y no inventes nada; si algo no está, di que lo confirmamos por
  WhatsApp. [nuestra tabla de precios] ¿Cuánto cuesta una página para mi taquería y cuánto el
  mantenimiento? Máximo 3 renglones.» → «$2,000, $6,500 o $12,000 según el paquete, y el
  mantenimiento mensual es de $450, $650 o $2,500.»
- **En nuestros proyectos:** es justo el arreglo de Urban Pest (`ponerPrecio`): la IA escribe
  `{precio}` y el código pone la cantidad. Para cualquier bot que hable de dinero, ésta es la regla.

### 5. Corrígelo en otra vuelta
Las tres guías tratan el prompt como algo que se prueba y se ajusta. No hace falta empezar de cero:
se le dice qué no gustó.

- **Antes (primera vuelta):** «Escribe el texto de bienvenida para la página de una barbería.» →
  tres opciones de varios párrafos.
- **Después (segunda vuelta, en la misma plática):** «Más corto: máximo 2 frases, sin palabras
  rebuscadas y que suene a barrio de Querétaro.» → «¡Caile a [Nombre de la Barbería], carnal! Pásale
  a arreglarte el corte o la barba y sal bien al tiro para andar al cien.»
- **En nuestros proyectos:** las páginas de barberías y District Roll se pulieron así: primera
  versión, y luego «más corto», «sin palabras de folleto».

---

## Otros que también son ciertos (no entraron al reel por tiempo)

| Consejo | Qué dice la documentación | Ejemplo en lo nuestro |
|---|---|---|
| Dale un papel | Anthropic: un rol en el sistema cambia el tono y la profundidad | «Eres el recepcionista de Urban Pest…» |
| Separa las partes con etiquetas | Anthropic (etiquetas tipo XML) y OpenAI (delimitadores) | En CARYMO: `<tema>`, `<nivel>`, `<formato>` |
| Pide en pasos | Anthropic: encadenar pedidos en tareas largas | Reportes: primero el índice, luego cada sección |
| Lo importante, al final también | Google: repetir las restricciones clave al final del pedido | «Recuerda: sin emojis y máximo 3 renglones» |
| Di qué SÍ hacer, no sólo qué no | Anthropic y Google prefieren instrucciones en positivo | «Escribe en frases cortas» en vez de «no escribas largo» |

## Los que se descartan (falsos o viejos)

| Lo que se dice | Por qué se tira |
|---|---|
| «Dile "por favor" / prométele propina / amenázala» | Ninguna guía oficial lo recomienda; lo que mueve el resultado es el contexto y el formato |
| «Escribe en MAYÚSCULAS y con NUNCA para que obedezca» | Anthropic avisa que en los modelos nuevos el énfasis agresivo hace que se pasen de rígidos; basta decirlo normal y con el porqué |
| «Hay palabras mágicas / prompts secretos» | No existen: cada guía dice que se prueba y se ajusta |
| «"Actúa como experto con 20 años de experiencia" y ya» | El rol ayuda, pero sin contexto ni datos no arregla nada (ver consejo 4) |
| «Entre más largo el prompt, mejor» | Lo que cuenta es que tenga lo necesario; Google avisa que el exceso de ejemplos hace que copie de más |

## Pendiente
- Abrir `10.mp4` (referencia) y cruzar sus consejos con esta lista: marcar cuáles coinciden, cuáles
  faltan aquí y cuáles se descartan.

## Fuentes
- Anthropic, *Prompt engineering overview* y *Best practices for prompt engineering* (claude.com / docs).
- Google, *Prompt design strategies* (ai.google.dev/gemini-api/docs/prompting-strategies) y *Include few-shot examples* (cloud.google.com/vertex-ai).
- OpenAI, *Prompt engineering* (platform.openai.com/docs/guides/prompt-engineering).
