# Bot de rol de Grupo Mazi: La Torre del Aventurero

Lleva el juego de rol de Carlos en Discord. Las reglas del juego, tal como él las contó, están en
[`JUEGO.md`](JUEGO.md). Los números que puse yo de propuesta (bonos de raza, oficios, precios) están en
`src/motor.js` → `REGLAS` y se cambian ahí, sin tocar lo demás.

## Quién narra
- **Se narra solo** (de inicio): `/explorar` describe un lugar del piso y un evento, y tira suerte.
  Si sale, encuentras algo con trasfondo, porque en la torre todo tiene algo, y se guarda en tu inventario.
- **Narra Carlos**: con `/narrador modo` → «yo narro», el bot pasa a segundo plano.
  `/explorar` ya no inventa nada y le avisa al narrador. Los dados, fichas, combate, tienda y misiones siguen.
- `/narrador idea` le da a Carlos, sólo a él, un objeto con trasfondo y un personaje con secreto para inspirarse.
- El contenido del narrador automático está en `src/narrador.js`. Cada línea que se agrega se combina con las demás.

## Jugadores
- `/empezar`: abre un chat privado (sólo tú y el bot) para crear tu personaje.
- `/ficha crear`:
  - nombre, raza (escrita: sharkita, palomita, darkita, troll o cualquiera de DyD), animal y elemento;
  - los 15 puntos entre fuerza, resistencia, maná, suerte, palomium, destreza y velocidad (exactos, máximo 10 en uno);
  - oficio (opcional, +1 a un atributo).
  - Cada raza trae su base. Lo normal es 5 en todo. Hay excepciones:
    - darkita: 25 a 30 en todo y no usa palomium;
    - enano: destreza 50 fija;
    - sharkita: velocidad 20;
    - troll: triple de vida y doble de daño.
- `/ficha habilidad`, `/ficha trasfondo`, `/ficha ver [jugador]`: la ficha muestra también fama, hazañas, elementos y deuda.
- `/explorar [qué revisas]`.
- `/escaleras`: busca las escaleras y sube de piso.
  - Pisos 5, 15, 25 y 35: mercados.
  - Pisos 10, 20...: el jefe tapa las escaleras.
  - Piso 7 con masacre: lobos.
- `/tirar 2d6+1`, `/prueba atributo [dificultad] [qué intentas]`, `/objeto usar`.
- `/pueblo …`:
  - `lista`, `ver`, `fundar` (uno grande por piso, no en mercados), `unirse`;
  - `aportar`: te hace socio del pueblo y te quiere más;
  - `alcalde`: lo nombra el fundador, y no puede ser él;
  - `visitar`: te tratan según tu raza, tu fama y lo que hiciste por ellos; cuentan tus hazañas;
  - `gremio` (Villa), `hospital` (Villa o mercado: cura y quita la zombificación), `coliseo @rival` (Ciudad).
- `/combate …`:
  - `unirse`;
  - `atacar [como] [enemigo | @objetivo] [elemento] [objetos] [habilidad] [extra]`;
  - `accion` (moverse, esquivar, defenderse, prepararse o cambiar equipo: turno completo);
  - `pasar`, `ver`.
- `/botin ver` y `/botin tomar objeto|orbe`: una cosa por enemigo. Si nadie la toma, desaparece al empezar el siguiente combate.
- `/pagar [cantidad]`: la deuda del hospital.
- `/tienda ver`, `/tienda comprar`, `/mision ver`, `/mision unirse`, `/ranking`.

## Combate (día 2)
- El orden va por **velocidad**.
- Por turno: 1 ataque + 2 objetos + 1 habilidad. Con más acciones se tira d20 × destreza:
  - menos de 40: desastre (te lastimas);
  - menos de 100: falla;
  - menos de 200: sale a medias;
  - 200 o más: perfecto.
- Para pegar: d20 + destreza/2 contra 10 + resistencia/2 del otro (+5 si se defiende).
- Daño: d6 × multiplicadores, dividido entre la resistencia del otro.
  - **Creatividad:** 1 ×0.25, 2 ×0.5, 3 ×1, 4 ×2, 5 ×3. Sin narrador, el bot la mide por lo detallado de `como`; con `/narrador creatividad`, la pone Carlos.
  - **Suerte:** 0.1 por punto, según el dado.
  - **Fuerza:** 0.05 por punto, según el dado.
  - **Elemento:** según tu afinidad.
  - **Raza:** el troll hace el doble.
  - **Crítico:** ×2.
- Los enemigos juegan solos cuando el bot narra; cuando narra Carlos, le toca a él.
- Si gana el equipo, los caídos se levantan. Si cae todo el equipo, todos mueren:
  - pierden el 35 % de sus objetos (el carcaj protege las flechas), 10 % de XP y 20 % de afinidad;
  - despiertan en el hospital más cercano de abajo; si no hay ninguno, mueren de verdad;
  - si no pagan el hospital en 7 días, pierden 20 de fama por semana; con fama de -50 o menos quedan como «se busca».

## Reputación
- Entre todas las razas hay odios, amistades y neutralidad: tabla `RELACIONES` en `src/motor.js`.
- Palomitas y darkitas siguen las reglas de Carlos.
- Tu **fama** (50 o más, o -50 o menos) y lo que has hecho por un pueblo suben o bajan la opinión. La opinión va de -2 a 2:
  - tienda: de ×0.7 a ×2;
  - paga: de ×1.3 a ×0.5.

## Maestro de Rol (`/narrador …`)
- `modo`: yo narro, o se narra solo.
- `idea`, `escena`.
- `habilidad @jugador [ajuste] [bono]`: aprueba la habilidad. Puede dar +1 a un atributo una vez.
- `vida`, `xp`, `dar`, `monedas`, `descanso`, `piso`, `prueba`.
- `fama @jugador cantidad hazaña`: así se contará en otros pueblos.
- `pacto @jugador elemento [condición]`: los darkitas llevan 3; los demás cambian el suyo.
- `estado` (mordido por zombi, zombificado o curado), `muerte`, `masacre`, `jefe`, `creatividad`, `guerra`.
- `/combate enemigo nombre [tipo] [piso]` (básico, especial, jefe o cazador del Gremio), `iniciar`, `siguiente`, `terminar`.
- `/tienda poner | quitar | vendedor`.
- `/mision publicar | completar | cancelar`: al completarla, el pueblo quiere más a quienes ayudaron.

Los textos van sin menciones: nadie puede hacer `@everyone` con el bot.

## Cómo funciona
- Es un Worker de Cloudflare que Discord llama en cada comando. No usa la compu de Carlos y entra en el plan gratis.
- Fichas, pueblos, tienda y misiones se guardan en un Durable Object con SQLite, uno por servidor.
- Las piezas:
  - `src/motor.js`: reglas.
  - `src/narrador.js`: narración automática.
  - `src/manejar.js`: respuestas.
  - `src/comandos.js`: comandos.
  - `src/index.js`: firma de Discord, guardado y chats privados.
- Pruebas: `node rol/pruebas/motor.test.mjs`.

## Día 3: el flujo en Discord, la casa y las clases
- **Canales:** `/narrador preparar` crea la categoría «Torre del Aventurero» y el rol «🗡️ Aventurero».
  - **la-torre** trae la explicación; **personajes** muestra cada personaje nuevo. En los dos sólo escribe el bot.
  - **rol-principal**: todos ven, pero sólo escriben los aventureros.
  - **registro**: ahí se usa `/empezar`, que abre el chat privado del jugador (lo ven él, los narradores, los moderadores y el bot).
  - **resumen**: nadie escribe. `/resumen reciente` y `/resumen historia` contestan sólo a quien pregunta.
- **Chat privado:** cuando juegas y algo cambió, el bot te manda ahí tu inventario al día, con durabilidad y equipo (máximo cada 5 minutos).
- **Entrar:** `/entrar`.
  - Los primeros despiertan en **la casa** de la figura de sombras y la juegan con `/casa`. Termina con la rebanada de pastel, que es el primer objeto.
  - Los demás llegan con un evento: Gremio, encontrado, enemigo que se une o huevo. El narrador lo elige con `/narrador unir`.
  - Si el grupo va muy avanzado, el nuevo llega con equipo y afinidad.
- **Clases:** al vencer al jefe del 10 bajas al **piso 0**.
  - `/clase ver` muestra 3 clases según cómo has jugado; `/clase buscar` encuentra otra por arma o idea; `/clase elegir` la toma.
  - Con cada jefe, `/clase mejorar` en los siguientes 10 pisos: peleas contra tu **reflejo** y vives un capítulo de la historia de la clase.
  - Hay 12 clases en `src/clases.js`; para agregar una basta con sumar un objeto.
- **Combate:** `/combate hablar` para hacerte amigo de un enemigo.
  - Le caes bien y te da un objeto; o queda en deuda moral y se vuelve un objeto o un huevo.
  - Desde entonces es tu aliado en su piso.
- **Botín:** `/botin tomar materiales` se lleva **todos** los materiales.
- **Equipo:** las armas y armaduras se desgastan y se rompen. Se equipan con `/combate accion tipo:equipar objeto:…` y se modifican con `/tienda modificar`.
- **Pisos:** puzzle y exterminio sólo se pasan cuando el narrador lo marca con `/narrador jefe`. Hay pueblos de NPC rarísimos.
  - En un mismo piso caben dos pueblos, pero entran en guerra.
- **Encargos de jefe:** cada jefe da un pergamino. El narrador lo da por cumplido con `/narrador encargo` y se canjea en el Gremio con `/pueblo canjear`.
- **Grupos:** `/grupo` abre un canal aparte. Cada canal tiene su propio combate.

## Ponerlo en marcha (lo hace Carlos: son su cuenta y su token)
1. En https://discord.com/developers/applications, «New Application», con nombre «La Torre» o como quieras.
2. En **General Information**:
   - copiar la **Public Key** a `rol/wrangler.jsonc` → `DISCORD_LLAVE_PUBLICA`;
   - copiar el **Application ID** a `DISCORD_APP_ID`.
   - Ninguno de los dos es secreto.
3. Publicar:
   ```powershell
   cd rol; npx wrangler deploy
   ```
4. En **Interactions Endpoint URL** poner `https://mazi-rol.palomazi9111.workers.dev/interacciones`.
5. En **Bot**, «Reset Token». **No se guarda en ningún archivo.** Con ese token:
   ```powershell
   npx wrangler secret put DISCORD_TOKEN
   ```
   Te lo pide y lo pegas; sirve para `/empezar`. Luego:
   ```powershell
   $env:DISCORD_TOKEN = "<pega aquí>"; $env:DISCORD_APP_ID = "<Application ID>"; node rol/registrar.mjs
   ```
6. Invitar el bot con `bot` y `applications.commands`, y los permisos **Gestionar canales**, **Gestionar roles** y **Enviar mensajes**. Luego, en Discord, `/narrador preparar`. El rol del bot debe quedar arriba de «🗡️ Aventurero» para poder darlo.
7. Opcional:
   - `ROL_NARRADOR`: id del rol que narra sin ser admin.
   - `ROL_CATEGORIA`: id de la categoría donde caen los chats de crear personaje (por ejemplo «ROL»).

## Siguiente
- Narración con IA (que el narrador automático escriba libre en vez de combinar tablas). Necesita una llave de API de pago:
  sólo si Carlos la autoriza.
- Lo que falta que cuente Carlos está en `JUEGO.md` → «Falta que Carlos cuente».
