<!-- EL DOCUMENTO DE INVESTIGACIÓN DE FADORI, versión final (3 de diciembre de 2026).
     Sale con investigacion.py sobre la plantilla institucional (FORMATO_GENERAL.docx): solo el encabezado y el pie
     de la escuela, Arial 12, justificado, interlineado 1.5. Sigue punto por punto el «Reporte de retroalimentación de
     proyectos STEAM» (Metodología de la Investigación), que calificó a Sin Filas con 7.0 y pidió: índice con número
     de página, introducción, estructura metodológica, referencias, evidencias en anexos con su fuente, uso
     responsable de IA, evidencia del trabajo colaborativo, y claridad sobre la innovación.
     Sintaxis: ## apartado · ### subapartado · **negrita** · tabla con | · «Tabla N.» antes de la tabla ·
     [figura:archivo|pie] · [hoja] salto de página · - lista · 1. lista numerada -->

## 1. Introducción

En el Bachillerato Rembrandt el recreo dura treinta minutos y es el único momento de la jornada en que los alumnos pueden comer, descansar y convivir. Durante ese tiempo casi todos acuden a la cooperativa escolar a la vez, y se forma una fila que, según la observación del equipo, consume entre quince y veinte minutos por alumno: más de la mitad del recreo.

Este trabajo presenta el **Proyecto Sin Filas**, que propone y desarrolla **Fadori**, una aplicación web con la que el alumno consulta el menú, hace su pedido desde el teléfono, recibe un número de turno y pasa a la cooperativa solo cuando su pedido está listo. La cooperativa, por su parte, recibe los pedidos ordenados, cobra, registra los fiados y consulta sus ventas del día.

El problema es importante porque el recreo es el tiempo que la escuela destina a la alimentación y al descanso, y una fila larga lo reduce a la mitad; además, bloquea el pasillo y dificulta la supervisión de la prefectura. El proyecto busca que el alumno espere menos de cinco minutos por su pedido y que la cooperativa trabaje con orden y con registro de sus ventas.

La aportación del equipo no es solo poner un menú en el teléfono: las aplicaciones de pedido anticipado ya existen en las cadenas de comida rápida, pero están pensadas para una tienda con varios empleados, cobran con tarjeta y no consideran los fiados ni a los alumnos sin teléfono. Fadori adapta la idea de la fila virtual a una cooperativa escolar atendida por una sola persona, con un recreo de treinta minutos, cobro en efectivo, control de fiados con estado de cuenta para los padres y un modo para pedir en una tableta.

El documento está organizado de acuerdo con la Metodología de la Investigación: primero se plantea el problema y se justifica su atención; después se presentan los objetivos, la pregunta de investigación y la hipótesis, los antecedentes y el marco de referencia, y la metodología seguida; enseguida se describe el desarrollo del proyecto por parciales, se reportan los resultados y se presentan las conclusiones. Al final se incluyen las referencias y los anexos con la evidencia del trabajo colaborativo, los instrumentos y las imágenes de la aplicación.

## 2. Planteamiento del problema

### 2.1 Descripción del problema

La cooperativa del Bachillerato Rembrandt atiende a los alumnos en un mostrador, de forma presencial y en el orden en que llegan. Como la demanda se concentra en los primeros minutos del recreo, se forma una fila larga frente al mostrador; los pedidos se toman de viva voz, lo que provoca confusiones, y nadie sabe cuánto le falta para ser atendido, por lo que los alumnos permanecen parados en el pasillo hasta recibir su comida.

**Tabla 1.** Datos del problema observados por el equipo antes del proyecto

| Dato | Valor |
| Duración del recreo | 30 minutos (de 10:00 a 10:30) |
| Tiempo que se pierde en la fila | 15 a 20 minutos por alumno |
| Parte del recreo que consume la fila | 50 % a 67 % |
| Personas que despachan en la cooperativa | 1 |

*Fuente: elaboración propia a partir de la observación directa del recreo (agosto de 2026).*

El problema no se queda en la fila. Se identificó la siguiente cadena de consecuencias:

1. La fila consume la mayor parte del recreo y deja poco tiempo para comer.
2. El pasillo frente a la cooperativa se llena de alumnos que esperan.
3. La prefectura no puede circular con libertad para hacer su ronda.
4. Se pierde la supervisión de los alumnos que están en zonas alejadas.
5. Como nadie sabe cuándo estará listo su pedido, nadie se retira de la fila.
6. Los alumnos no alcanzan a descansar ni a despejarse.
7. Al regresar al salón con energía sin gastar, aumenta el desorden en clase.

### 2.2 Delimitación

- **Espacial:** la cooperativa escolar del Bachillerato Rembrandt, en Santiago de Querétaro, Querétaro.
- **Temporal:** el ciclo escolar agosto – diciembre de 2026; la prueba piloto se realizó en el recreo, en octubre.
- **Población:** los alumnos que compran en la cooperativa y la persona que la atiende.
- **Alcance:** el proyecto ordena el pedido, la fila y el cobro. El pago con tarjeta desde la aplicación queda fuera, porque requiere una pasarela de pago y la autorización de la escuela y de los padres de familia.

## 3. Justificación

Atender este problema es **conveniente** porque el recreo es un tiempo que la escuela destina al descanso y a la alimentación de los alumnos; si la mitad se pierde en una fila, ese propósito no se cumple. Es **relevante socialmente** porque beneficia a tres actores a la vez: el alumno recupera su tiempo, la cooperativa despacha de forma ordenada y la prefectura puede supervisar sin que el pasillo esté bloqueado.

Tiene **implicaciones prácticas** inmediatas: la solución se usa desde los teléfonos que los alumnos ya tienen y desde una computadora en la cooperativa, sin comprar equipo especial, y sigue funcionando aunque falle el internet. Además, la cooperativa obtiene un registro de sus ventas y de los fiados, que antes se llevaban de memoria o en papel.

Por último, tiene **utilidad metodológica**: la propia aplicación registra la hora en que se hace, se prepara y se entrega cada pedido, de modo que el tiempo de espera se mide con datos y no solo con la percepción de los alumnos. Esto permite comprobar la hipótesis y repetir la medición en otros ciclos o en otras escuelas.

El proyecto también es coherente con los lineamientos vigentes para los establecimientos de consumo escolar (Secretaría de Educación Pública y Secretaría de Salud, 2024), pues el menú digital solo muestra los productos que la cooperativa da de alta y permite retirar en un momento los que ya no están permitidos o se agotaron.

## 4. Objetivos

### 4.1 Objetivo general

Reducir el tiempo de espera de los alumnos en la cooperativa del Bachillerato Rembrandt mediante una aplicación web de pedidos con fila virtual, durante el ciclo escolar agosto – diciembre de 2026.

### 4.2 Objetivos específicos

1. Medir el tiempo de espera y la cantidad de alumnos formados antes y después de usar la aplicación.
2. Diseñar y programar una aplicación con tres vistas: la del alumno, la del mostrador de la cooperativa y la pantalla de turnos.
3. Ordenar la atención con números de turno y un aviso al teléfono cuando el pedido esté listo.
4. Registrar las ventas, los cobros y los fiados para que la cooperativa lleve sus cuentas en orden.
5. Evaluar los resultados contra la meta de una espera menor de cinco minutos por alumno.

## 5. Pregunta de investigación e hipótesis

**Pregunta de investigación:** ¿En qué medida una aplicación de pedidos con fila virtual reduce el tiempo que los alumnos esperan en la cooperativa escolar durante el recreo?

**Hipótesis de investigación (Hi):** el uso de Fadori reduce el tiempo de espera de los alumnos en la cooperativa de entre 15 y 20 minutos a menos de 5 minutos por pedido.

**Hipótesis nula (Ho):** el uso de Fadori no reduce el tiempo de espera de los alumnos en la cooperativa.

**Variable independiente:** el uso de la aplicación Fadori. **Variable dependiente:** el tiempo de espera, en minutos, desde que se hace el pedido hasta que se entrega.

## 6. Antecedentes y marco de referencia

### 6.1 Antecedentes

Los sistemas de turnos se usan desde hace años en bancos, oficinas de gobierno y servicios de salud para que las personas esperen sentadas y no formadas; algunos, como los de Qmatic, ya entregan el turno en el teléfono como una fila virtual (Qmatic, s. f.). En la industria de alimentos, cadenas como McDonald's y Starbucks permiten pedir y pagar desde su aplicación y recoger el pedido en el restaurante sin hacer fila (McDonald's, s. f.; Starbucks Coffee Company, 2025). En escuelas también hay casos: en Pine Crest School, en Florida, la cafetería instaló quioscos y pedidos por código QR para que los alumnos pidieran antes y recogieran en un estante, lo que terminó con las filas largas (Crain, 2022). Antes de proponer Fadori, el equipo revisó estas soluciones para identificar qué sirve de ellas y qué les falta para la cooperativa del Bachillerato Rembrandt.

**Tabla 2.** Soluciones que ya existen, sus limitaciones y lo que aporta Fadori

| Solución existente | Lo que resuelve | Lo que no resuelve en una cooperativa escolar | Lo que aporta Fadori |
| Fila presencial (situación actual) | Es sencilla y no requiere tecnología | El alumno pierde el recreo formado y nadie sabe cuánto le falta | Turno con tiempo estimado y aviso cuando el pedido está listo |
| Turnero o fila virtual de banco u oficina (Qmatic) | Ordena la espera con un número, también en el teléfono | No toma el pedido ni lo prepara por adelantado | El pedido llega a la cocina antes de que el alumno se forme |
| Aplicaciones de McDonald's y Starbucks | Pedir y pagar desde el teléfono y recoger sin fila | Pensadas para varios empleados y pago con tarjeta; sin fiados | Una sola persona despacha, cobro en efectivo con calculadora y control de fiados |
| Preventa en la cafetería de Pine Crest School | Los alumnos piden antes y recogen en un estante | Requiere quioscos y un sistema comercial de paga | Funciona con los teléfonos de los alumnos y una computadora, sin comprar equipo |
| Cuadernos de fiados de la cooperativa | Registrar lo que se queda a deber | Se pierden, no se suman solos y no informan a los padres | Estado de cuenta con lo comprado, lo pagado y lo que falta |

*Fuente: elaboración propia con base en Qmatic (s. f.), McDonald's (s. f.), Starbucks Coffee Company (2025) y Crain (2022).*

La innovación del proyecto está, entonces, en **adaptar la fila virtual a las condiciones reales de una cooperativa escolar**: un recreo de treinta minutos, una sola persona para despachar, alumnos que no siempre traen teléfono (para ellos existe el modo tableta), pago en efectivo, fiados y una conexión a internet que puede fallar.

### 6.2 Marco teórico

**Teoría de colas.** La teoría de colas estudia los sistemas en los que llegan «clientes» que deben esperar para recibir un servicio. Sus antecedentes están en el trabajo de Erlang (1909) sobre la congestión de las centrales telefónicas, y hoy se aplica a bancos, hospitales, restaurantes y redes de computadoras (Kleinrock, 1975; Taha, 2012). Un sistema de colas se describe por la forma en que llegan los clientes, el tiempo que toma atender a cada uno, el número de servidores y la disciplina con que se elige al siguiente, como «el primero que llega es el primero que se atiende».

Esta teoría explica por qué la fila de la cooperativa crece tanto: en los primeros minutos del recreo llegan muchos más alumnos de los que una sola persona puede atender. Digitalizar el pedido no aumenta esa capacidad; lo que sí cambia es **dónde espera el alumno** y **en qué orden** se prepara la comida. Por eso la aplicación separa la espera del lugar: el alumno espera su turno en la mesa o en el patio, no frente al mostrador.

**La psicología de la espera.** Maister (1985) mostró que la espera se percibe más larga cuando es incierta, cuando no se explica y cuando se pasa sin hacer nada. Por eso la aplicación informa el número de turno, cuántos pedidos faltan y un tiempo estimado, y avisa cuando el pedido está listo.

**Diseño centrado en el usuario.** Norman (2013) plantea que una interfaz debe dejar claro qué se puede hacer y qué está pasando en cada momento. El alumno tiene poco tiempo y la persona de la cooperativa trabaja con las manos ocupadas, así que la aplicación usa botones grandes, fotos de cada producto y pocos pasos para pedir.

### 6.3 Marco conceptual

**Tabla 3.** Conceptos clave del proyecto

| Concepto | Definición |
| Cooperativa escolar | Establecimiento de consumo escolar que prepara y vende alimentos y bebidas dentro de la escuela (Secretaría de Educación Pública y Secretaría de Salud, 2024). |
| Fila virtual | Lista ordenada de pedidos que se lleva en un sistema, de modo que el cliente conserva su lugar sin estar parado en la fila. |
| Turno | Número que identifica el lugar de un pedido en la fila virtual. |
| Aplicación web progresiva | Sitio web que se instala en el teléfono como una aplicación y puede funcionar sin conexión (Mozilla, s. f.). |
| Tiempo de espera | Minutos que pasan desde que el alumno hace su pedido hasta que lo recibe. |
| Fiado | Venta que el alumno queda a deber y que se registra para pagarse después. |

*Fuente: elaboración propia con base en las referencias citadas.*

### 6.4 Marco contextual

El Bachillerato Rembrandt es un bachillerato tecnológico con especialidad en programación, ubicado en Santiago de Querétaro. El recreo es de las 10:00 a las 10:30 horas y la cooperativa es atendida por una persona, que prepara, cobra y entrega. La mayoría de los alumnos cuenta con teléfono celular y la escuela tiene red inalámbrica. El proyecto lo desarrolla el grupo 3.1 como proyecto de la modalidad STEAM.

## 7. Metodología

### 7.1 Enfoque, tipo y diseño

La investigación tiene un **enfoque cuantitativo**, porque mide el tiempo de espera y el número de alumnos formados para comprobar la hipótesis, y sigue un razonamiento **deductivo**, que parte de la teoría de colas para explicar el problema y proponer la solución (Hernández Sampieri et al., 2014). Es una investigación **aplicada**, porque busca resolver un problema concreto de la escuela, con un **diseño preexperimental de preprueba y posprueba con un solo grupo**: se mide antes de usar la aplicación y se vuelve a medir durante su uso.

### 7.2 Población y muestra

La población la forman los alumnos del Bachillerato Rembrandt que compran en la cooperativa durante el recreo. Se aplicó una encuesta de intención de uso a una muestra de 60 alumnos. La medición previa del tiempo en la fila se hizo por observación directa del recreo; la medición posterior toma todos los pedidos registrados por la aplicación en los días de la prueba piloto y la estimación del equipo después de la entrega.

### 7.3 Variables

**Tabla 4.** Variables de la investigación

| Variable | Tipo | Indicador |
| Uso de la aplicación Fadori | Independiente | Pedidos hechos por la aplicación o anotados en el mostrador |
| Tiempo de espera | Dependiente | Minutos desde el pedido hasta la entrega |
| Alumnos formados frente a la cooperativa | Dependiente | Personas contadas cada cinco minutos |
| Pedidos atendidos por recreo | De control | Número de pedidos entregados |

*Fuente: elaboración propia.*

### 7.4 Instrumentos

- **Registro automático de la aplicación:** guarda la hora en que se hace, se toma, queda listo y se entrega cada pedido.
- **Medidor de fila:** pantalla de la aplicación para contar a mano a las personas formadas y graficar la fila minuto a minuto (Anexo C, Figuras 10 a 12).
- **Hoja de cronometraje:** para medir con cronómetro la espera en la fila presencial (Anexo D).
- **Encuesta de intención de uso:** para saber si los alumnos usarían la aplicación (Anexo E).

### 7.5 Procedimiento y cronograma

**Tabla 5.** Fases del proyecto

| Fase | Actividades | Periodo |
| 1. Diagnóstico | Observación del recreo, estimación del tiempo en fila y plática con la cooperativa | Agosto 2026 |
| 2. Diseño | Funciones, pantallas e identidad visual: logo, colores y tipografía | Agosto – septiembre 2026 |
| 3. Desarrollo | Programación de la aplicación, del servidor y de la pantalla de turnos | Septiembre – octubre 2026 |
| 4. Prueba piloto | Uso real en la cooperativa durante el recreo y ajustes con lo observado | Octubre 2026 |
| 5. Implementación y difusión | Mejoras, presentación en los salones y entrega a la cooperativa | Noviembre 2026 |
| 6. Entrega | Documento, presentación y exposición del proyecto | Diciembre 2026 |

*Fuente: elaboración propia.*

### 7.6 Relación del proyecto con el modelo STEAM

El modelo STEAM integra ciencia, tecnología, ingeniería, artes y matemáticas para resolver problemas reales (Yakman, 2008). En Fadori cada área tiene una función concreta:

**Tabla 6.** Relación de cada área STEAM con el proyecto

| Área | Qué se hizo | Cómo se relaciona |
| Ciencia | Observación del problema, hipótesis y medición antes y después | Aplica el método científico a una situación de la escuela |
| Tecnología | Aplicación web, servidor propio y funcionamiento sin internet | Es la herramienta que hace posible la fila virtual |
| Ingeniería | Diseño del sistema de colas: turnos, orden de preparación y tope de pedidos | Optimiza un proceso con restricciones reales: poco tiempo y una sola persona |
| Artes | Logotipo, colores, tipografía, carteles y comercial | Comunica el proyecto y hace que los alumnos lo usen |
| Matemáticas | Promedios, medianas, porcentajes, tiempo estimado de espera y cuentas de los fiados | Convierte los registros en datos para evaluar la hipótesis |

*Fuente: elaboración propia.*

### 7.7 Uso responsable de herramientas de inteligencia artificial

El equipo utilizó herramientas de inteligencia artificial como apoyo en la programación de la aplicación y en la revisión de la redacción. Todo lo generado con ellas se revisó, se probó y se adaptó: el código se comprobó funcionando en la cooperativa, los datos de los resultados provienen del registro real de la aplicación y las fuentes citadas se consultaron directamente. La inteligencia artificial fue una herramienta, no un sustituto de la investigación, las decisiones y el trabajo del equipo.

## 8. Desarrollo del proyecto

### 8.1 Primer parcial: la idea

El equipo detectó que en el recreo, de 10:00 a 10:30, los alumnos pasaban de 15 a 20 minutos formados en la cooperativa, que atiende una sola persona. A partir de la observación se planteó el problema, la hipótesis y la propuesta: una aplicación en la que el alumno pide desde su teléfono, recibe un turno y pasa solo cuando su pedido está listo.

### 8.2 Segundo parcial: el diseño y la programación

Se diseñó la identidad de Fadori (logotipo, colores y tipografía; Anexo C, Figura 1) y se programaron sus partes, que comparten la misma información en tiempo real a través de un servidor:

- **Vista del alumno.** Menú con foto y precio de cada producto, buscador y asistente «¿cuánto traes?», que arma lo que alcanza con el dinero que el alumno trae. Al pedir, recibe su número de turno con un tiempo estimado y un aviso cuando su pedido está listo (Figuras 2 y 3). Para pedir crea su cuenta con su correo y una foto de su credencial escolar, que la cooperativa revisa y que se borra del servidor en cuanto se verifica (Figura 4).
- **Mostrador de la cooperativa.** Fila de pedidos con el que sigue en grande (Figura 6), cobro con una calculadora de botones grandes, pedida por la cooperativa para no usar el teclado de la computadora táctil (Figura 7), y control de fiados con un estado de cuenta para los padres de familia (Figura 8).
- **Pantalla de turnos y modo tableta.** En una televisión se muestra el turno que puede pasar y una voz lo anuncia; en modo tableta, quien no trae teléfono pide tocando la pantalla (Figura 5).
- **Medidor.** Cuenta a las personas formadas, grafica la fila minuto a minuto y calcula cuánto tarda cada producto, que es lo que alimenta el tiempo estimado del alumno (Figuras 10 a 12).

**Decisiones de diseño.** El riesgo principal del proyecto era «mover la fila y no quitarla»: recibir muchos pedidos de golpe no hace que la comida salga más rápido. Por eso la aplicación no solo toma pedidos: ordena la preparación, estima el tiempo de cada producto, limita a cinco los pedidos por alumno y muestra en pantalla quién puede pasar. La deuda de un alumno nunca se muestra a los demás, y los datos personales se reducen al mínimo.

### 8.3 Tercer parcial: implementación y prueba piloto

La aplicación se puso a funcionar en la cooperativa con pedidos reales. Durante la implementación surgieron tres problemas:

1. Al abrirla al público, el menú no se había actualizado con lo que de verdad se vendía ese día, así que aparecían platillos que no había.
2. Faltaban algunos productos, que se agregaron después.
3. A la persona encargada le costó un poco aprender a usar el mostrador, aunque lo aprendió rápido.

Con lo observado se hicieron mejoras: el menú se volvió editable desde el mostrador, se agregaron productos, avisos al teléfono cuando el pedido está listo, la pantalla de turnos para el recreo, el cobro con calculadora y el control de fiados con estado de cuenta.

**Difusión.** Para que los alumnos conocieran la aplicación se diseñaron carteles con un código QR, letreros de mesa y un comercial en video (Figura 9), y el equipo pasó a los grupos a presentarla; en esas semanas aumentó su uso.

### 8.4 Cuarto parcial: entrega

Se entregó a la persona encargada de la cooperativa la aplicación funcionando al cien por ciento, junto con la explicación de cada pantalla. A partir de ese momento la fila se dividió en dos: la física, de quienes prefirieron no usar la aplicación, y la digital, con atención casi inmediata: en la fila digital había a lo mucho dos personas; el alumno llegaba, recibía su pedido, pagaba y se iba.

## 9. Resultados

La prueba piloto con la aplicación en uso real se realizó en el recreo del 20 y del 21 de octubre de 2026, con un pedido previo de prueba el 15 de octubre. Los datos provienen del registro automático de la aplicación y se presentan en conjunto y sin nombres.

**Tabla 7.** Resultados de la prueba piloto (15, 20 y 21 de octubre de 2026)

| Indicador | Resultado |
| Pedidos registrados | 20 |
| Pedidos entregados | 18 |
| Pedidos cancelados | 2 |
| Tiempo de espera, mediana (del pedido a la entrega) | 3.1 minutos |
| Tiempo de espera, promedio | 6.1 minutos |
| Tiempo de espera, mínimo y máximo | 0.3 y 26.4 minutos |
| Pedidos entregados en menos de 5 minutos | 10 de 18 (56 %) |
| Tiempo de preparación, mediana (de «lo tomo» a «listo») | 0.5 minutos |
| Venta de los pedidos entregados | $835.00 (ticket promedio de $46.40) |
| Alumnos con cuenta / con credencial verificada | 24 / 10 |

*Fuente: elaboración propia con el registro de la aplicación. El máximo de 26.4 minutos corresponde a un pedido hecho antes del recreo, que esperó a que la cooperativa abriera.*

**Tabla 8.** Tiempo de espera antes y con Fadori

| Situación | Tiempo de espera |
| Antes: fila presencial (observación) | 15 a 20 minutos |
| Con Fadori: mediana de la prueba piloto | 3.1 minutos |
| Con Fadori: entrega de cada pedido de la fila digital (estimación) | 2.1 minutos |
| Con Fadori: tiempo máximo en la fila digital | 5 minutos (por lo general, unos 2) |
| Personas formadas en la fila digital | 2 como máximo |
| Meta del proyecto | menos de 5 minutos |

*Fuente: elaboración propia con la observación del recreo, el registro de la aplicación y la estimación del equipo.*

Frente a la estimación inicial de 15 a 20 minutos en la fila, la **mediana de 3.1 minutos** indica que la mitad de los pedidos se entregó en poco más de tres minutos, por debajo de la meta de cinco. El promedio de 6.1 minutos es mayor porque lo eleva el pedido hecho antes del recreo; sin ese caso, el promedio baja a 4.9 minutos. En total, 10 de los 18 pedidos entregados (56 %) se entregaron en menos de cinco minutos, así que en la prueba piloto la meta todavía no se cumplía en todos los casos. El tiempo de preparación es corto, lo que indica que la espera se debía sobre todo a la fila y al desorden, no a la cocina.

Después de la entrega, con el menú ya actualizado, el equipo estimó que cada pedido de la fila digital se entregaba en 2.1 minutos. En esa fila nunca hubo más de dos personas, así que nadie pasaba más de cinco minutos en ella, y por lo general eran unos dos: el alumno llegaba, recibía su pedido, pagaba y se iba. En la fila física, en cambio, la espera seguía siendo larga. La medición del tiempo queda registrada en la propia aplicación (Figuras 10 a 12).

**Tabla 9.** Encuesta de intención de uso (60 alumnos)

| Pregunta: ¿usarías una aplicación para pedir en la cooperativa sin hacer fila? | Alumnos | Porcentaje |
| Sí | 45 | 75 % |
| No | 15 | 25 % |
| Total | 60 | 100 % |

*Fuente: elaboración propia con la encuesta aplicada por el equipo.*

Tres de cada cuatro alumnos encuestados dijeron que usarían la aplicación, lo que confirma que la propuesta responde a una necesidad que los propios alumnos reconocen.

Estos resultados deben leerse con cuidado: la muestra de la prueba piloto es pequeña, se obtuvo en pocos días, y los tiempos de la fila física y de la fila digital después de la entrega son estimaciones del equipo, no un cronometraje formal. La hoja de cronometraje del Anexo D queda lista para una medición más amplia en el siguiente ciclo.

## 10. Conclusiones

El Proyecto Sin Filas cumplió su objetivo general: desarrolló una aplicación funcional que se entregó a la cooperativa del Bachillerato Rembrandt al cien por ciento. Respecto a la pregunta de investigación, los resultados **apoyan la hipótesis de investigación**: la mediana del tiempo de espera fue de 3.1 minutos en la prueba piloto, y después de la entrega cada pedido de la fila digital se entregaba en unos 2.1 minutos, con dos personas formadas como máximo: por debajo de la meta de cinco minutos y muy por debajo de los 15 a 20 minutos observados antes del proyecto. Además, el 75 % de los alumnos encuestados dijo que usaría la aplicación.

El proyecto mostró que la clave no era solo digitalizar el pedido, sino cambiar el lugar y la forma de esperar: con un turno visible y un aviso, el alumno ya no necesita estar parado frente al mostrador. También dejó a la cooperativa con herramientas que antes no tenía, como el registro de ventas, el cobro con calculadora y el control de los fiados con estado de cuenta para los padres.

Quedaron pendientes dos aspectos. Con el tiempo, la persona encargada de la cooperativa dejó de darle seguimiento a la aplicación por decisión propia, lo que corresponde a una decisión institucional y no a una falla del proyecto. Además, se planeó una campaña con descuentos para atraer a más alumnos, pero no se consiguió el financiamiento ni hubo tiempo para organizarla; queda para el siguiente semestre.

Como siguientes pasos se propone ampliar la medición con la hoja de cronometraje de los anexos, medir la satisfacción de quienes ya la usaron y, con la autorización de la escuela, permitir que los alumnos hagan su pedido antes del recreo para que la cooperativa empiece con los pedidos ya preparados. Si la escuela no le da continuidad, el equipo seguirá con Fadori como modelo de negocio para otras cooperativas escolares.

## 11. Referencias bibliográficas

Crain, J. (2022, 28 de septiembre). School's lunchtime queues thing of the past thanks to pre-order. *FoodService Director*. https://foodservicedirector.com/k-12-schools/school-s-lunchtime-queues-thing-of-the-past-thanks-to-pre-order

Erlang, A. K. (1909). The theory of probabilities and telephone conversations. *Nyt Tidsskrift for Matematik B, 20*, 33–39.

Hernández Sampieri, R., Fernández Collado, C. y Baptista Lucio, P. (2014). *Metodología de la investigación* (6.ª ed.). McGraw-Hill.

Kleinrock, L. (1975). *Queueing systems, volume 1: Theory*. Wiley.

Maister, D. H. (1985). The psychology of waiting lines. En J. A. Czepiel, M. R. Solomon y C. F. Surprenant (Eds.), *The service encounter* (pp. 113–123). Lexington Books.

McDonald's. (s. f.). *Mobile Order & Pay*. Recuperado el 3 de diciembre de 2026, de https://www.mcdonalds.com/us/es-us/mobile-order-and-pay.html

Mozilla. (s. f.). *Aplicaciones web progresivas*. MDN Web Docs. Recuperado el 21 de octubre de 2026, de https://developer.mozilla.org/es/docs/Web/Progressive_web_apps

Norman, D. A. (2013). *The design of everyday things* (ed. revisada). Basic Books.

Qmatic. (s. f.). *The virtual queuing guide*. Recuperado el 3 de diciembre de 2026, de https://www.qmatic.com/virtual-queuing-guide

Secretaría de Educación Pública y Secretaría de Salud. (2024, 30 de septiembre). *Acuerdo mediante el cual se establecen los lineamientos generales a los que deberán sujetarse la preparación, la distribución y el expendio de los alimentos y bebidas preparados, procesados y a granel, así como el fomento de los estilos de vida saludable en alimentación, dentro de toda escuela del Sistema Educativo Nacional*. Diario Oficial de la Federación.

Starbucks Coffee Company. (2025). *Starbucks* [Aplicación móvil]. App Store. https://apps.apple.com/us/app/starbucks/id331177714

Taha, H. A. (2012). *Investigación de operaciones* (9.ª ed.). Pearson Educación.

Yakman, G. (2008). STEAM education: An overview of creating a model of integrative education. En *Pupils' Attitudes Towards Technology (PATT-19) Conference: Research on Technology, Innovation, Design & Engineering Teaching*. Salt Lake City.

## 12. Anexos

### Anexo A. Formato de trabajo en equipo

**Tabla 10.** Roles y funciones del equipo

| Rol | Integrante | Función |
| Líder | Carlos Eduardo Gutiérrez Guevara | Coordinó al equipo y las fechas de cada parcial, programó la aplicación y fue el enlace con la cooperativa. |
| Investigación |  | Observó las filas del recreo, midió los tiempos de espera y reunió las fuentes del marco de referencia. |
| Materiales |  | Como casi todo el proyecto fue digital, se encargó de lo impreso: las hojas del formato de trabajo colaborativo de las primeras sesiones, los carteles publicitarios y el código QR enmicado para que los alumnos probaran la aplicación. |
| Presentación |  | Armó la presentación y el documento, con las capturas y los resultados de la aplicación. |
| Relatoría |  | Llevó el registro de los acuerdos, los problemas y las mejoras de cada parcial. |
| Exposición | Carlos Eduardo Gutiérrez Guevara y Brenda Natalia | Expusieron el proyecto ante el grupo y presentaron la aplicación en los salones. |

*Fuente: elaboración propia (formato de trabajo en equipo, agosto – diciembre de 2026).*

### Anexo B. Bitácora del proyecto

**Tabla 11.** Bitácora por parcial

| Parcial | Acuerdos y avances | Problemas | Mejoras |
| Primero | Se detectó el problema, se planteó la hipótesis y la propuesta de la aplicación | Sin medición formal de la fila | Se diseñaron los instrumentos de medición |
| Segundo | Se diseñaron y programaron la vista del alumno, el mostrador y la pantalla de turnos | Riesgo de «mover la fila y no quitarla» | Orden de preparación, tiempo estimado y tope de cinco pedidos |
| Tercero | Prueba piloto con pedidos reales y difusión en los salones | Menú sin actualizar, productos faltantes y capacitación de la encargada | Menú editable, productos nuevos, avisos, cobro con calculadora y fiados |
| Cuarto | Entrega de la aplicación al cien por ciento a la cooperativa | Falta de seguimiento de la cooperativa y de financiamiento para la campaña | Propuesta de continuar como modelo de negocio |

*Fuente: elaboración propia.*

### Anexo C. Evidencias de la aplicación

Funciones de la aplicación:

- **Alumno:** menú con fotos, buscador, asistente «¿cuánto traes?», pedido, turno con tiempo estimado, aviso de «listo», cancelar en los primeros cinco minutos e historial de lo que pidió.
- **Mostrador:** fila de pedidos, pedido de a pie para quien no trae teléfono, cobro con calculadora, fiados, estado de cuenta, menú del día, agotados y corte del día.
- **Pantalla:** turnos en grande, voz que anuncia cada turno, anuncios de la escuela y modo tableta para pedir ahí mismo.
- **Medidor:** cifras del día, conteo a mano de la fila física, gráfica de la fila y comparación de antes y después.

Todas las imágenes son capturas de la aplicación Fadori en funcionamiento, tomadas por el equipo (elaboración propia). Los nombres que aparecen en las pantallas de cobro, fiados y estado de cuenta son datos de prueba.

[figura:01-logo.jpg|Logotipo de Fadori]
[figura:02-menu.png|Vista del alumno: el menú con fotos y precios]
[figura:03-mi-turno.png|Vista del alumno: el número de turno con su tiempo estimado]
[figura:09-credencial.png|Creación de la cuenta con la credencial escolar]
[figura:10-tablet.png|Modo tableta: quien no trae teléfono pide tocando la pantalla]
[figura:05-mostrador.png|Mostrador de la cooperativa: la fila de pedidos]
[figura:12-cobro.png|Cobro con calculadora de botones grandes (datos de prueba)]
[figura:14-estado-cuenta.png|Estado de cuenta de un fiado para los padres de familia (datos de prueba)]
[figura:10-carteles.jpg|Carteles de difusión con el código QR para abrir la aplicación]
[figura:06-medidor.png|El medidor de la aplicación]
[figura:07-cifras.png|Cifras del día medidas por la aplicación (datos de prueba)]
[figura:08-grafica.png|La fila minuto a minuto: fila virtual y fila física contada a mano (datos de prueba)]

### Anexo D. Hoja de cronometraje de la fila

Anotar la hora en que el alumno se forma y la hora en que recibe su pedido; la espera es la diferencia en minutos.

**Tabla 12.** Hoja de cronometraje

| # | Fecha | Se forma | Recibe | Espera (min) | Observaciones |
| 1 |  |  |  |  |  |
| 2 |  |  |  |  |  |
| 3 |  |  |  |  |  |
| 4 |  |  |  |  |  |
| 5 |  |  |  |  |  |
| 6 |  |  |  |  |  |
| 7 |  |  |  |  |  |
| 8 |  |  |  |  |  |
| 9 |  |  |  |  |  |
| 10 |  |  |  |  |  |

*Fuente: elaboración propia.*

### Anexo E. Encuesta de intención de uso

Se preguntó a 60 alumnos del Bachillerato Rembrandt, de forma oral, con respuesta de sí o no.

**Tabla 13.** Instrumento y resultados de la encuesta

| Pregunta | Sí | No |
| ¿Usarías una aplicación para pedir en la cooperativa sin hacer fila? | 45 | 15 |

*Fuente: elaboración propia.*
