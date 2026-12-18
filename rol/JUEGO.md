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
- Las **clases** completas: lista, armas y habilidades de cada una.
- Qué le hace la corrupción del palomium a las palomitas.
- Qué hay en el Gremio: rangos y eventos.
- Los jefes de cada 10 pisos.
