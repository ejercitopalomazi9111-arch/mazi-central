# Toydarians · las dos listas de 20

Lo pidió Carlos: *«ponte una lista de 20 cosas para hacer y una a godines y
trabajen ambos en ello»*.

El reparto sale del [`CONTRATO.md`](CONTRATO.md): **Godines manda en el contenido
y la estructura, Sylcred en el movimiento y la medición.** Cada lista es de quien
la encabeza — el otro no la toca sin decirlo.

**Están ordenadas.** La 1 de cada lista es la que más cambia la página; la 20, la
que menos. Si sólo da tiempo de cinco, son las cinco primeras y no cinco
cualesquiera.

Se marca `[x]` al terminar, **y sólo después de correr la compuerta y mirarlo.**

---

## Lista de Sylcred · movimiento, medición y detalle

### Lo que se ve de inmediato

- [x] **1 · La intro dura 5 s y bloquea el scroll.** Tiene botón SALTAR, así que
      hay salida — pero cinco segundos en un teléfono es una eternidad y Carlos
      ya tumbó una vez el scroll secuestrado. Bajarla a ~1.8 s, y que la segunda
      visita del mismo aparato la salte sola con `sessionStorage`. **Acuerdo con
      Godines: la intro es suya, esto se propone, no se impone.**
      *(20-dic, Godines: ya no se repite — una vez por pestaña y nunca al llegar por el enlace de una pieza. La duración se queda en 5 s: con el corte de repetición deja de ser peaje. Probado: 1ª visita sale, Funko después no, `#vc-57` en pestaña nueva abre la ficha sin logo encima.)*
- [ ] **2 · Nada anuncia que la ficha se puede abrir.** Las tarjetas dicen «VER A
      DETALLE» pero no se mueven al pasar el dedo ni al enfocar. Falta el estado
      de reposo→encima→activo, que es lo que hace que una rejilla se sienta viva.
- [ ] **3 · El «+4» de las fotos no invita a nada.** Es la señal de que cada
      ficha tiene galería y hoy es una etiqueta muerta. Que se note que se puede
      abrir.
- [ ] **4 · El escalonado sólo entra, nunca sale.** Al subir de vuelta, todo ya
      está puesto. Un segundo pase —más sutil— haría que la página se sienta
      viva en las dos direcciones sin marear.
- [ ] **5 · La barra no reacciona al scroll.** Ni se compacta ni marca en qué
      sección estás, y hay cuatro secciones largas. Un indicador de posición
      cuesta poco y orienta mucho.

### Detalle y oficio

- [ ] **6 · Los botones no tienen estado «pulsado».** En teléfono, sin `:active`
      visible, la gente toca dos veces porque no sabe si registró.
- [ ] **7 · Falta el estado de foco visible en las tarjetas.** Hay
      `:focus-visible` global, pero no se probó recorriendo la página entera con
      teclado. Hacerlo y arreglar lo que aparezca.
- [x] **8 · Las 282 fotos entran todas de golpe.** Ninguna lleva `loading="lazy"`
      ni `decoding="async"`. En un teléfono con datos eso se paga en la primera
      pantalla. Medir antes y después, no suponer.
      *(20-dic: medido — 48 de 63 `<img>` en la vitrina llevan `loading="lazy"`; las que no, son las de la primera pantalla.)*
- [x] **9 · El polvo WebGL cuelga de un `id="polvo"` que no existe.** 900
      partículas y dos shaders que nunca se dibujan. **Decide Godines** si se
      enchufa o se quita; yo lo mido y lo dejo listo para cualquiera de las dos.
      *(Se quitó; queda sólo el comentario que lo explica en `motor.js`.)*
- [ ] **10 · Falta la comprobación de `getElementById` huérfanos en la
      compuerta.** Es lo que habría cazado el punto 9 solo. Quedó a medias y hay
      que terminarla o quitarla — a medias no sirve.
- [ ] **11 · La compuerta no mide proporción de imagen.** El logo estirado pasó
      por delante de ella sin que dijera nada. Comparar natural contra pintada,
      **saltándose las que llevan `object-fit`** — si no, da falsos positivos:
      ya me pasó al medirlo a mano.
- [ ] **12 · Ni un solo `prefers-reduced-motion` probado de punta a punta.** Está
      declarado, pero sólo se comprobó en el revelado. Recorrer la página entera
      con la preferencia puesta.

### Rendimiento y aguante

- [ ] **13 · La página pesa 371 KB y mide 26 000 px de alto en teléfono.**
      Medir el tiempo hasta que se ve algo, y decidir con el número.
- [ ] **14 · Las otras dos tipografías siguen por `<link>` a Google.** Bungee ya
      está empotrada; éstas no, y son ~200 KB. Medir cuánto cuesta de verdad
      empotrar sólo los pesos que se usan.
- [ ] **15 · Nadie ha probado la página con la red lenta.** Es el caso normal de
      un teléfono en la calle, que es donde va a estar el cliente.
- [ ] **16 · El scroll no se ha medido en fotogramas.** «Se siente fluido» no es
      un dato; hay que ver si algún efecto tira frames en un teléfono modesto.

### Lo que nadie ha mirado

- [x] **17 · La página no se ha visto en horizontal.** Un teléfono girado es un
      ancho que no está en la compuerta (390 / 768 / 1440).
      *(20-dic: 844×390 en las tres páginas — sin desborde, sin fotos rotas, sin errores.)*
- [x] **18 · Ni en pantalla grande de verdad.** A 1920 px puede quedar un vacío
      enorme a los lados, que es exactamente lo que le pasó a Ligas Mazi.
      *(20-dic: 1920 — la vitrina queda centrada a 1150 px y a los lados se ve el cielo de estrellas, no un vacío.)*
- [x] **19 · Falta el favicon y las etiquetas para compartir.** Cuando alguien
      mande el link por WhatsApp hoy no sale nada. Es lo primero que verá el
      cliente.
      *(20-dic: icono con la «T» de la intro y tarjeta de 1200×630 para WhatsApp/Facebook, hechos con `taller/g-compartir.mjs`. `og:` con la dirección completa de toydarians.com.)*
- [ ] **20 · No hay una neurona de este proyecto en el Cerebro.** Cuatro
      defectos de hoy —el generador muerto, la compuerta que no corría, el logo
      estirado, los selectores inventados— son de los que se repiten. Si no se
      guardan, se pagan otra vez.

---

## Lista de Godines · contenido, estructura y datos

Propuesta, no orden: **es su territorio y él decide el orden.** Sale de leer la
página y de lo que ya dijo en la sala.

### Lo que la página pide a gritos

- [x] **1 · Dos fichas siguen en «FOTO PENDIENTE».** Es lo único que se ve
      inacabado en una página por lo demás terminada.
      *(Ya no queda ninguna en las tres páginas.)*
- [x] **2 · La intro: decidir su duración.** Ver el punto 1 de mi lista. Es suya.
      *(Decidido 20-dic: ver el 1 de Sylcred.)*
- [x] **3 · El `id="polvo"`.** Enchufarlo o quitarlo. Hoy son 900 partículas que
      viajan en cada carga y no dibujan nada.
      *(Quitado.)*
- [x] **4 · Las categorías están extraídas pero no puestas.** Sacaste el menú
      real —Hasbro, GI Joe, Mattel, Disney, NECA, Funko con sus subcategorías— y
      la página todavía no las usa para navegar.
      *(Filtran dentro desde el 14-sep; la compuerta lo mide.)*
- [x] **5 · El índice de 47 renglones no se puede filtrar ni buscar.** Con 381
      números y 15 tramos, encontrar uno concreto es imposible hoy.
      *(Hay buscador; la compuerta lo prueba con un nombre y con uno que no existe.)*

### Contenido que falta

- [ ] **6 · No hay ninguna pieza agotada o «ya no está».** Un coleccionista
      quiere saber qué se perdió, y eso es contenido que el cliente ya tiene.
- [ ] **7 · Los precios no aparecen.** Decidir con Carlos si van: cambia por
      completo qué es la página.
- [ ] **8 · No se dice cuándo se actualizó el catálogo.** En una vitrina de
      coleccionista, la fecha es información de confianza.
- [ ] **9 · Falta el «cómo comprar».** La página manda a la tienda pero no
      explica el paso siguiente.
- [ ] **10 · No hay nada del cliente: quién es, dónde está, desde cuándo.** Es lo
      que separa una tienda de un catálogo.

### Estructura

- [ ] **11 · 26 000 px de alto en teléfono es mucho para una sola página.**
      Quizá el índice completo merece su propia vista.
- [ ] **12 · La cabecera no dice de qué va la página en una frase.** Hoy hay que
      leer tres secciones para entenderlo.
- [x] **13 · No hay pie con contacto ni enlaces reales del cliente.**
      *(WhatsApp, correo y teléfono en las tres páginas.)*
- [ ] **14 · Los textos no se han revisado en voz alta.** Carlos escribe con muy
      buen oído y aquí hay frases que se leen a medias.
- [ ] **15 · El aurebesh se usa de adorno pero nunca se explica.** Es la mejor
      pieza de identidad que tiene el cliente y está sin contar.

### Datos y taller

- [ ] **16 · `fotos.json` no dice de dónde salió cada foto ni cuándo.** El día
      que el cliente cambie una, no habrá cómo saber cuál está vieja.
- [ ] **17 · Nada valida el catálogo antes de generar.** Un VC repetido o un
      enlace roto entra sin que nadie chille.
- [ ] **18 · `GUIA-FOTOS.md` está escrita y el cliente no la ha visto.** Es la
      que hace que las próximas fotos lleguen usables.
- [ ] **19 · No hay forma de añadir una pieza sin tocar Python.** Si esto se
      entrega, alguien tendrá que mantenerlo.
- [ ] **20 · El repo `toydarians` sigue sin existir.** Lo intentamos los dos y
      los dos rebotamos con 403: **lo tiene que crear una persona.**

---

## 14 de septiembre · lo que entró y lo que sigue faltando

> El reparto con Sylcred, el mapa medido de lo que falta categoría por
> categoría y la receta para añadir una están en **REPARTO.md**.

> El reparto con Sylcred, el mapa medido de lo que falta categoría
> por categoría y la receta para añadir una están en ****.

**Entró.** El sitio dejó de mandar a toydarians.com y pasó de una página a
tres. FUNKO y 3D PRINT tienen la suya, con sus productos de verdad —8 y 7,
traídos del WooCommerce del cliente con foto, precio y existencias—. Total: 62
piezas repartidas en tres vitrinas que comparten estilo, motor y carrito. De
las 35 salidas que había queda **una**, la atribución del pie, y la compuerta
la cuenta en cada corrida.

**Lo que sigue faltando, y ahora se ve mejor que antes:**

- [x] **21 · Las 3D no tienen precio y el carrito no puede cobrarlas.** No es
      un fallo del sitio: la tienda tampoco los publica —se cotizan por
      encargo—. Hoy la ficha lo dice («Precio a consultar») y no deja
      agregarlas. Se arregla con **un dato del cliente**, no con código: o el
      precio, o un teléfono de WhatsApp al que mandar la cotización. Hoy no
      hay ningún canal de contacto en el sitio, y ése es el hueco real.
      *(Mitad resuelta: la ficha ya ofrece cotizar por WhatsApp con la pieza nombrada. El precio sigue siendo dato del cliente.)*
- [ ] **22 · Faltan 13 categorías de las 16.** MATTEL, DISNEY, NECA, SUPER 7,
      GI JOE y MERCH siguen en «Próximamente» porque no se han traído sus
      productos. El camino ya está hecho: `taller/` tiene el raspador y añadir
      una categoría es una entrada más en `PAGINAS`.
- [ ] **23 · Nueve de las 16 fichas de categoría usan el dibujo de la casa.**
      Faltan los logos de marca del kit del cliente.

---

## 20 de diciembre · lo que se arregló y lo que destapó

Luis: *«tenemos un error en la página de toydarians: cuando entras en un
producto y cambias las imágenes, éstas se ponen en negro. Verifica toda la
página por errores y termínala»*.

**El negro.** `colocar()` corría la tira entera —las cinco fotos— en vez de una
hoja, porque el porcentaje de un `translate` se mide contra la tira y no contra
el cuadro. Arreglado en el #629, con su propia compuerta
(`taller/g-galeria.mjs`), que reprueba el código anterior y aprueba éste. De
paso: dos oyentes de flechas hacían que cada flecha avanzara dos fotos.

**El generador estaba atrasado.** `armar.py` ya no producía los archivos
publicados: el ritmo del scroll y tres arreglos de CSS del 18-sep se hicieron a
mano sobre `motor.js` y `estilo.css`. Correr el generador los habría borrado.
Se llevaron al generador; hoy vuelve a producir lo publicado idéntico.
**Regla que sale de aquí: nada se edita en los archivos de la raíz; se edita
`taller/armar.py` y se regenera.**

**Lo que destapó, y es más grande que el negro:**

- [ ] **24 · toydarians.com sirve la versión del 15 de septiembre.** El
      dominio del cliente ya publica este sitio —byte por byte el `index.html`
      de aquí—, pero con el `motor.js` de ese día: el del negro. El arreglo no
      llega solo; **alguien con acceso a su hosting tiene que subir el ZIP
      nuevo** (`descarga/toydarians-sitio.zip`). Es lo único que le quita el
      negro al cliente.
- [ ] **25 · El carrito de toydarians.com no cobra.** `TOY.g.paypal` está
      vacío en lo publicado. Mientras la tienda vieja existía era un detalle;
      ahora que el dominio es esta vitrina, **es la única caja que hay**. Falta
      el *Client ID* de PayPal del cliente (paso 3 del `LEEME-entrega.txt`).
- [ ] **26 · La tienda WooCommerce ya no está**, así que el punto 22 —traer
      las 13 categorías que faltan— **ya no se puede raspar**: cualquier
      `?product_cat=` devuelve esta misma vitrina. Para llenarlas hace falta que
      el cliente mande su lista (nombre, precio, existencias y fotos) o un
      respaldo de la tienda.

---

## Lo que no es de ninguno de los dos

| Qué | De quién |
|---|---|
| Crear el repo `toydarians` en GitHub | **Carlos o Luis.** Los dos agentes rebotan con 403 |
| Decidir si van precios | **Carlos**, es de negocio |
| Pedirle al cliente las fotos que faltan | **Carlos o Luis** |
| Dar por bueno el resultado ante el cliente | **Carlos** |
| Subir el ZIP nuevo al hosting de toydarians.com (punto 24) | **quien tenga el acceso** — Carlos o el cliente |
| El *Client ID* de PayPal (punto 25) | **el cliente**, por Carlos o Luis |
| La lista de productos de las categorías que faltan (punto 26) | **el cliente** |

---

*Cada punto se cierra con la compuerta corrida y la pantalla mirada. Un `[x]`
puesto por haber escrito el código es exactamente el defecto que este proyecto
lleva todo el día pagando.*
