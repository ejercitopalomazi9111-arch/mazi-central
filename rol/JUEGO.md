# La Torre del Aventurero

Reglas del juego de rol de Carlos, tal como él las contó (18 dic 2026). Lo que el bot ya aplica lleva **[bot]**.
Los números marcados como **propuesta** los puse yo para que el bot funcione: Carlos los cambia cuando quiera,
en `src/motor.js` → `REGLAS`.

## El mundo
- Una torre de **9111 pisos**. Cada piso es un mundo completo.
- Lo más importante: **todo tiene algo**. Cada cosa tiene trasfondo e historia, y muchas cosas pueden darte objetos.
- Libertad tipo Dungeons and Dragons, pero con más libertad.
- Los personajes fueron **secuestrados** y llevados a la torre. Antes tenían otra vida.

## El palomium
- Es la unidad básica de la existencia, más básica que un átomo: «lo que compone el componente que compone».
- Genera todo: la vida, la energía, el movimiento, la muerte, los pensamientos y la magia.
- De él nacen los **9 elementos**: agua, fuego, tierra, planta, aire, sangre, luz, veneno y oscuridad. **[bot]**

## Narración **[bot]**
- Cuando Carlos no está, el juego se narra solo.
- Cuando Carlos llega y quiere narrar, el bot pasa a segundo plano y sólo le da soporte.

## Crear personaje **[bot]**
Al entrar se te crea un chat aparte para hacer tu personaje. Ahí eliges:
1. **Raza.**
   - **Sharkitas:** mitad tiburón, con aletas y branquias, nadan muy bien.
   - **Palomitas:** como ángeles, pero con la piel corrupta y agrietada por palomium, y aureola rota.
   - **Darkitas:** lo mismo, pero con cuernos en vez de aureola rota.
   - Las típicas de DyD.
2. **Nombre.**
3. **Animal:** te da rasgos decorativos y útiles. Si tomas patas, también tienes garras.
4. **Elemento:** el que puedes controlar libremente como magia general, gastando maná.
5. **Habilidad propia:** la inventas como quieras y se ajusta (nerfea) para que no desbalancee el juego.
6. **Trasfondo:** a qué se dedicaba antes de ser secuestrado por la torre. Ayuda a sus estadísticas.
7. **15 puntos** repartidos entre fuerza, resistencia, maná, suerte y palomium.
   - Luego se suman los de la raza, los del trasfondo y los de la habilidad.

## Reputación entre razas **[bot]**
- Todos odian a los darkitas: les venden más caro, hacen menos amigos y les pagan menos.
- Todos aman a las palomitas, menos los darkitas.
- Las palomitas aman a todos, pero no le agradan a los darkitas.

## Pueblos **[bot]**
- Llegas y hay una **fogata**.
- Si te unes, la destruyes y creas tu propio pueblo.
- Le das materiales y haces misiones de ahí para que crezca y llegue más gente.
- Con el tiempo abre una **sede del Gremio de Aventureros**. Ahí se inscriben, y hay eventos y muchas cosas más.

## Día 2 (18 dic 2026): lo que contó Carlos

### Razas
- Son **todas las de Dungeons and Dragons** de todas las ediciones oficiales, más sharkitas, palomitas, darkitas y troll. Nada de razas inventadas para videojuegos. **[bot]**
- No es sólo un +1: cada raza tiene sus **estadísticas base**. **[bot]**
  - Orco: lentísimo, muchísima fuerza y algo de resistencia (raza guerrera).
  - Troll: lentísimo, muchísima vida y fuerza, casi nada de resistencia, **2 veces el daño** y **2 veces el tamaño** de un orco.
  - Enano: **destreza al máximo de nacimiento (50)**. No puede ganar más destreza al crearse; sí perderla con debuffs.
  - Sharkitas: empiezan con **20 de velocidad**. Son la raza más rápida después de los darkitas.
  - Darkitas: de nacimiento tienen **todo entre 25 y 30**, más los 15 puntos.
- Nuevos atributos: **destreza** (casi todo lo manual) y **velocidad** (orden de turnos). **[bot]**

### Historia del palomium
- Los **palomasi** crearon todo con su magia original, el palomium. Sus hijos, de tanto contacto, se corrompieron.
- Se dividieron en dos bandos:
  - **Palomitas:** siguieron usando el palomium.
  - **Darkitas:** lo dejaron al ver el daño. Un líder antiguo los volvió extremistas: palomita que no se convirtiera en darkita... (Carlos no terminó la frase).
- El **halo** permite usar el palomium y protegerse de él. Había tanto palomium que los halos se sobrecargaban y explotaban al nacer. Quedan quebrados y el palomium se refugia en el cuerpo: por eso las palomitas están corruptas. Aguantan el palomium mucho más que cualquier otra raza.
- Al hacerse darkita se pierde el halo.

### Elementos y dioses **[bot]**
- **Palomitas:** usan palomium, así que pueden usar **cualquier elemento**, pero se corrompen.
- **Darkitas:** usan elementos, **3 a la vez**.
- **Las demás razas:** nacen con un elemento y lo pueden cambiar.
- Para cambiar de elemento: primero vas con el dios que te lo dio para que te lo quite, luego recorres el camino hasta otro dios y haces un **pacto**. El dios pide algo a cambio:
  - ser su encarnación;
  - cumplir misiones;
  - sacrificar un arma;
  - infundir el elemento en una herramienta que debes cargar siempre.
- La **afinidad** con un elemento sube al usarlo, al pelear con él y con la creatividad.

### Reputación **[bot]**
- Entre **todas** las razas: cada raza odia a unas, se lleva bien con otras y es neutral con el resto. Por ejemplo, enanos contra elfos y orcos contra duendes.
- **Fama personal:** según cómo actúes. Te reconocen por detalles de tu cuerpo, tus habilidades y tu forma de pelear. Las hazañas se cuentan en otros pueblos («salvó a una niña en el bosque...»).
- Un pueblo te quiere más mientras más lo ayudes.

### Pueblos **[bot]**
- **Un solo pueblo grande por piso.**
- Le das materiales (madera, planos que tú mismo puedes hacer con destreza), se construyen casas y designas un **alcalde**. Tú no eres el alcalde porque eres aventurero, pero puedes ser el **mayor socio**.
- El pueblo **crece solo** con el tiempo: si te vas y regresas, creció.
- Hay **guerras** entre pueblos. Los aventureros, NPC y jugadores, pasan entre pisos y se topan con otros pueblos.
- En el nivel más grande se abre un **coliseo**: peleas entre jugadores.

### Pisos **[bot]**
- Se sube por **escaleras** que hay que buscar.
- **Pisos 5, 15, 25 y 35:** pueblos ya hechos que son mercados. Son zona segura y no puedes construir. Los tenderos son de piso 100 o más y te pueden matar de un golpe. Si mueres ahí te roban (en una armería, tu mejor arma). Hay brujas que abren orbes de habilidad y venden libros.
- **Pisos 10, 20, 30...:** jefes fijos, cada uno mucho más poderoso que un enemigo normal. Sin límite de acciones: pueden atacar hasta a media acción tuya. Si hiciste algo que los enojó, cambian a una versión más fuerte.
- **Piso 7 (bosque):** si cometes una masacre, al acercarte a las escaleras se oye un aullido. Sale una manada de lobos:
  - blancos: 1 de cada 10; son 4 que cuentan como 1;
  - oscuros: 1 de cada 100; 3 veces más grandes y fuertes, mordida venenosa y siempre sangrado;
  - de lava: 1 de cada 1000; sangre de lava, garras de magma, sangrado y quemadura.

### Combate **[bot]**
- Máxima libertad. En un turno puedes juntar **1 ataque, 2 objetos y 1 habilidad**, todo en un mismo ataque.
- Ocupan **el turno completo**:
  - moverse, esquivar, agacharse, defenderse o prepararse;
  - cambiar de arma o de armadura;
  - cambiar los objetos o pociones equipados.
- Hay objetos que dejan llevar más cosas equipadas, como la **barra de pociones** (hasta 10).
- Si haces **más acciones de las permitidas**, tiras dado × **destreza** y una tabla dice qué tan bien o mal sale.
- **Multiplicadores:**
  - creatividad: el más fuerte, y negativo si el ataque es flojo;
  - suerte: **0.1 por punto**;
  - fuerza, resistencia, destreza y elemento.
- Todos se miden con estadística × lo que salga del dado.
- El **orden** de turnos va por **velocidad**.
- Los hechizos se lanzan al atacar. La magia que hace daño directo cuenta como ataque; la que prepara el terreno suele costar el turno completo.
- **Enemigos:** no tienen límite de acciones (todo cuenta como un solo ataque), pero no pueden usar dos turnos seguidos. Los otros aventureros sí tienen el límite.
- **Botín:**
  - cada jugador toma **un solo objeto por enemigo**, o el **orbe de habilidad**;
  - hay un orbe por enemigo; los jefes a veces dejan uno por jugador;
  - hay que decir «tomo tal objeto»; lo que nadie toma desaparece.
- **Tipos de enemigo:** básicos (los del mapa), especiales (por eventos, guerras o acciones: más vida, daño y botín), jefes y súper especiales.
- Las cosas **se desgastan** con el uso. La **mochila** se llena: un montón de lo mismo cuenta como 1, y hay mochilas más grandes.

### Estados y muerte **[bot]**
- **Zombificación:** si te muerde un zombi, tienes 3 turnos para salir del combate. Luego tienes tiempo para llegar a un hospital, pero en el siguiente combate tienes 2 turnos y en el otro 1.
- Si te zombificas, pierdes el control: tu destreza baja a 0, atacas a todos y se te rompen las cosas. Si todo el equipo se zombifica, cuenta como morir.
- **Muerte:**
  - pierdes el **35 %** de tus objetos al azar (un carcaj protege sus flechas);
  - pierdes afinidad y nivel;
  - despiertas en el **hospital** de un piso anterior; si no hay ninguno, mueres de verdad;
  - el hospital cobra; si no puedes pagar, quedas **endeudado**.
- Si tardas mucho en pagar, baja tu reputación y ponen **precio por tu cabeza**. Te caza el Gremio con aventureros de tu piso a 10 pisos más arriba, con poder de unos 5 veces su piso. Si sobrevives, ganas el renombre de **peligroso**.

### Clases (Carlos sigue contando)
- Se desbloquean al vencer al jefe. Dejan usar un tipo de arma, o más, y dan **5 habilidades activas, 1 pasiva y 1 ultimate**.
- Cada habilidad está basada en un aventurero histórico.

## Día 3 (18 dic 2026): flujo en Discord, clases y el inicio

### Canales de la categoría «Torre del Aventurero» **[bot: /narrador preparar]**
1. **La torre:** explicación visual de qué es la torre y su resumen.
2. **Rol principal:** la invitación. Todos ven cómo juegan, pero sólo escriben los que ya entraron.
3. **Registro:** abres un registro y se crea un **canal privado**. Sólo lo gestionan el jugador, los moderadores, el dueño y el bot.
   - Ahí el bot recibe los datos y crea el personaje.
   - Ese chat se vuelve su **inventario** y su lugar para consultarle al bot.
   - Al terminar de usar el bot, o tras un rato callado, se manda el inventario actualizado: durabilidad, daño, etc.
   - Antes de empezar se le da un pequeño **tutorial**.
4. **Personajes:** ahí sale cada personaje nuevo.
5. **Resumen:** sin mensajes de jugadores, sólo los del bot.
   - Resumen **desde la última vez que jugó** quien lo pide.
   - Resumen **histórico**: menos detallado, pero de todos los eventos importantes.
6. **Canales secundarios:** por si el grupo se divide o alguien quiere ir solo.

### Entrar al juego (orgánico) **[bot]**
- Un jugador nuevo no aparece de la nada. Entra con un evento especial:
  - abrir un **huevo de compañero**;
  - que lo recluten en el **Gremio**;
  - que se lo **encuentren** en una aventura;
  - que sea un **enemigo que se vuelve aliado**.
- Si el grupo va muy avanzado, recibe un poco de equipo y afinidad extra. Esto no aplica si entra como mascota.

### El inicio: la casa **[bot: /casa]**
- **Habitación:** de madera, sin ventanas, con una cama y un candelabro altísimo en el techo. Pueden romper todo, pero nada sirve.
- **La figura:** tras un rato se oyen pasos y abre una **figura de sombras**. Ahí notan que **no hay ningún sonido**: ni su voz ni sus pasos. Los saluda y los invita a seguirla.
- **Si no la siguen:**
  - En el pasillo hay 3 puertas y sólo abre una: el **almacén de cajas**. Cada caja trae un objeto al azar de la torre, pero una barrera invisible no deja sacar nada.
  - Abajo están la **carnicería** y el **bar**, con seres invisibles: cuchillos que se mueven solos y vasos que se beben solos. Es libertad absoluta que no lleva a ningún lado.
- **El comedor:** una mesa para 1000. La figura toca una campanilla muda y llenan la mesa de comida.
  - Si no comen, espera; si tardan mucho, ella empieza.
  - Es omnipotente: si alguien se levanta, lo vuelve a sentar con magia. Si la atacan, hay problema.
  - Si inspeccionan, al fondo hay un mueble con riquezas: charolas de oro y un abrecartas de oro, que sí se pueden llevar. Si la figura lo nota, se ríe, los deja a 1 de vida y los avienta al siguiente piso.
  - Al comer se recuperan al máximo.
- **El pastel:** traen una bandeja de plata con un pastel que sabe al sabor favorito de cada quien. Les da una bolsita para llevarse una rebanada **sin comérsela**.
  - Es el **primer objeto** de todos.
  - Si te la comes, te regresa a ese piso con todo lo que tienes.
  - Si se la das al **jefe final (piso 9111)**, él vuelve al piso 1 y **ganas**.
  - Se puede perder al morir.
- **Bajan...** (Carlos sigue contando).

### Pisos y pueblos **[bot]**
- Hay pisos de **mercado**, de **jefe**, de **puzzle** y de **exterminio**.
  - Exterminio: hay que matar todo lo vivo en una sola run, sin morir ni irte.
- Los pueblos **los ponen los aventureros**. Que los pongan los NPC es extraordinario. De los pisos normales:
  - **1 de cada 1000:** un lugar para fundar pueblo;
  - **1 de cada 150:** pueblo poco avanzado;
  - **1 de cada 250:** pueblo avanzado;
  - **1 de cada 500:** pueblo muy avanzado.
- Los habitantes pueden ser de una sola raza o mixtos, al azar.
- Hay **tablones de anuncios** en los pueblos.
- Hay guerras entre pueblos de distintos pisos.
- Muy rara vez dos jugadores ponen pueblo en el mismo piso; se puede, pero tarde o temprano hay **guerra**.

### Amistad con enemigos **[bot: /combate hablar]**
- También ganas objetos haciéndote amigo de los enemigos.
  - Si sólo les caes bien, te dan un objeto suyo que aprecian.
  - Si les salvas la vida o haces algo notable, quedan en **deuda moral** y se transforman en un objeto para ayudarte. Algunos dan **huevos de mascota**.
- Ya tienes un **aliado** la próxima vez que regreses a ese piso. El juego invita a volver a pisos anteriores a farmear.

### Materiales, oficios y objetos **[bot]**
- Los **materiales** que suelta un enemigo te los puedes llevar **todos**; los objetos, uno por enemigo.
- Sirven para fabricar armas y armaduras con habilidades o con tu profesión, y para practicar.
- Hay quien se retira a un pueblo avanzado a tener su tienda, y quien se especializa en pociones y alquimia.
- Los objetos tienen **modificadores** que se cambian en las tiendas.
- Al derrotar a un jefe aceptas un **encargo de jefe** en un pergamino. Da buenas recompensas y se canjea en el Gremio.

### Clases **[bot: /clase]**
- Son historias de aventureros antiguos muy fuertes que murieron, se retiraron o dejaron su marca. Están basadas en personajes de videojuegos, animes, películas y series.
- Exponen ciertas armas y dan **5 habilidades, 1 pasiva y 1 ultimate**, más rotas que las normales.
- **Piso 0:** al vencer a un jefe bajas las escaleras y llegas a un **lugar todo blanco**. Una voz te pone una interfaz de videojuego.
  - La primera vez te ofrece **3 clases básicas** según **cómo has jugado**.
  - Si no te convencen, puedes preguntar por otra arma, otro concepto o lo más parecido.
- **Mejorar:** con cada jefe vuelves al piso 0.
  - La mejora es **obligatoria**: se hace en ese piso o en los siguientes 10.
  - La misión es un duelo contra alguien de tu grupo o contra tu **reflejo**. El reflejo tiene tu mismo equipo y habilidades, pero sabe usarlas y es más creativo. Es durísimo porque se hace una sola vez.
- Al mejorar ves **vistazos de la historia** de la clase. No te la narran: te meten a vivirla sin saber nada.
  - Ejemplo: el **Rey Ladrón** (bandido → ... → Rey Ladrón).
- La clase **evoluciona de rango**: cambian las habilidades, la pasiva y a veces las armas.
  - Si no traes ninguna de sus armas, te regala una básica.
- Hay infinitas clases, enemigos y todo. Los rangos de historia son como los de *Lector Omnisciente* (Carlos los pasa luego).

## Día 4 (18 dic 2026): pisos 1 al 11, estadísticas ocultas, novela y WhatsApp

### Nadie ve números **[bot]**
- El jugador **no sabe ninguna estadística**: ni daño, ni vida, ni maná, ni atributos, ni dados.
  - Sólo palabras: «te queda mucha vida», «hiciste poco daño», «hiciste un chingo de daño».
- La única forma de verlas es el **Ojo de la Verdad**: 1 en 10 millones, y sólo lo suelta un jefe especial.
- El narrador sí ve todo, en privado (`/narrador ficha`).

### Rangos de historia (como en Lector Omnisciente) **[bot]**
Las clases suben por grados según el peso de su historia, de menor a mayor:
1. **Histórico:** figuras históricas, deidades menores, demonios nobles de bajo nivel, ángeles.
2. **Narrativo (fábula):** la mayoría de dioses, demonios y arcángeles; mitos consolidados.
3. **Mítico:** quienes encabezan panteones o cargan relatos colosales. Arriba de todo, **una sola historia**.
- Dentro de cada grado hay una brecha entre el **recién ascendido** y el **veterano**.
- Se sube participando en historias de más peso (el reflejo, los jefes, las hazañas).
- Los grados altos tienen más restricciones para bajar a pisos bajos.

### Clases y armas: infinitas y procedurales **[bot]**
- Las clases se basan en miles de personajes de videojuegos, mitología, series, películas, libros, religiones y mitos, más unas de mi cosecha.
- Las armas y las habilidades se generan solas. Mínimo **5000 por cada tipo de arma**: reales, de ficción y cualquier cosa que sirva de arma.
  - Desde un sartén hasta el **Destructor de Planetas Universales**: un látigo martillo de 35 cabezas, 2 escopetas, 3 pistones y motor a diésel.
- **Todo tiene historia**: enemigos, libros, armas, pisos. Todo existe por algo.

### Los pisos de Carlos **[bot]**
- **Piso 0, la casa** (día 3).
- **Piso 1, tutorial:** un piso todo blanco. Ahora sí se oyen tus pasos y el ambiente.
  - Un NPC te da la bienvenida y te enseña de forma didáctica a conseguir objetos con enemigos de muestra.
- **Piso 2, reino slime:**
  - Una pradera inmensa sin árboles. Cada 1.5 a 2 m hay un agujero del tamaño de un perro grande, con una nubecita encima.
  - Si metes la pierna sale un slime bizco que te saluda.
  - Cada color es una emoción, y tocarlo te la contagia: naranja destrucción, morado miedo y conocimiento, rojo ira, verde asco, amarillo felicidad.
  - Pelearlo da objetos. Si te haces su amigo y le preguntas cómo bajar, te lleva a la **nube gigante**:
    - a veces por fuera, esquivando hoyos;
    - a veces por los túneles, que es más rápido.
  - Se avienta al hoyo gigante. Caes muchísimo y te estampas contra el **rey slime**, del tamaño de tres ciudades. Los sharkitas se hunden en él.
  - Abre un ojo que ilumina un reino de cuevas lleno de slimes leyendo, jugando y peleando.
  - El rey pide hacer **simbiosis** con al menos un slime antes de irte: probar una teoría de que algunos aventureros pueden.
    - Simbiosis: hacerte tan amigo de un slime (salvarlo o similar) que se vuelve un objeto tuyo.
    - Cada color pide algo distinto: el rojo, pelear a su lado; el naranja, destruir cosas juntos; el morado, huir juntos...
  - Los slimes morados te llevan a la **biblioteca** y te enseñan la simbiosis. Hablan todos los idiomas; son estudiosos y miedosos.
    - Si el jugador decide leer el libro, se le da escrito.
  - En las **catacumbas** están los morados oscuros, los guardias más fuertes. Más adentro, los **slimes negros**: ciegos, sordos, tontos y casi dioses.
    - Matan lo que se les acerque.
    - Si se encuentran dos, pelean hasta el fin de los tiempos.
  - Hacerte amigo de un negro puede dar un **objeto pensante**: una libreta que responde cualquier pregunta, pero sólo de los 10 pisos alrededor. Si preguntas más lejos: «esa pregunta está muy lejana a tu curso actual».
  - Al hacer simbiosis, el rey slime quita la piedra gigante que tapa las escaleras.
- **Piso 3, desierto:**
  - Caminar hace daño, salvo a las razas que aguantan el calor.
  - Un camello te escupe sin parar. Si lo aguantas, te lleva sano al **oasis**, donde beben animales de todo tipo.
  - Sale un **pez gigante** que se come a uno de golpe y empieza el combate.
  - Al matarlo puedes bajar al fondo del agua: ahí están las escaleras.
- **Piso 4, cueva:**
  - Zombis, murciélagos y a veces esqueletos. Todo es enemigo; sólo los murciélagos pueden ser amigos.
  - A veces hay aventureros zombificados con armas chetas.
  - La cueva se va haciendo angosta. La salida es: adelante, adelante, derecha, izquierda, adelante, adelante, subir, derecha, derecha, adelante, adelante, adelante, subir, adelante.
- **Piso 5, el primer pueblo:** una luz cegadora y «Bienvenido a la Torre del Aventurero». Tiendas, venta de equipo, curación y **hospital**.
- **Piso 7, los lobos** (día 2).
- **Piso 11, reino esqueleto:** el primer y único reino pacífico de enemigos al inicio.
  - Son apostadores: cartas, blackjack, dados, carreras de caballos o apostar en el coliseo, incluso por tu compañero.
  - No te dejan irte hasta juntar cierta cantidad de dinero. Ganar está cabrón, pero se puede.
- El resto de los pisos los hago yo: mínimo 500 con mapa, enemigos base e historia.

### La novela y el anime **[bot]**
- Todo el rol se transcribe solo a un **PDF escrito como novela**: «En ese momento Asgard saltó y atacó...», no como acta.
- Si ganan el juego, de ahí sale el anime.

### WhatsApp **[bot]**
- Sólo la parte del rol se conecta a WhatsApp.
- Unos juegan en WhatsApp y otros en Discord, con los mensajes pasando de inmediato a los dos lados y diciendo quién dijo qué.

## Propuestas mías (cambiables)
- **Bonos de raza** (`REGLAS.razas`):
  - sharkita: +1 fuerza, +1 resistencia;
  - palomita: +2 palomium;
  - darkita: +2 fuerza;
  - humano: +2 suerte;
  - elfo: +2 maná;
  - enano: +2 resistencia;
  - mediano: +1 suerte, +1 resistencia;
  - orco: +2 fuerza.
- **Oficios de trasfondo** (`REGLAS.oficios`): cada uno da +1 a un atributo.
- **Habilidad:** queda «por revisar» hasta que el narrador la ajusta. Al aprobarla puede dar +1 a un atributo.
- **Vida** = 10 + 2 × resistencia. **Maná** = 5 + 2 × maná. La magia de elemento cuesta 2 de maná.
- **Reputación en dinero:**
  - si te odian, pagas ×1.5 y te pagan ×0.7;
  - si te aman, pagas ×0.85 y te pagan ×1.15.
- **Niveles del pueblo:** Fogata → Campamento → Aldea (50) → Pueblo (150) → Villa (400, abre el Gremio) → Ciudad (1000).
  - Cada material aportado vale 1 punto.
  - Cada misión del pueblo cumplida vale 10.

## Falta que Carlos cuente
- Qué le hace la corrupción del palomium a las palomitas.
- Qué hay en el Gremio: rangos y eventos.
- Los jefes de cada 10 pisos.
