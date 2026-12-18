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
  - nombre, raza, animal y elemento;
  - los 15 puntos repartidos entre fuerza, resistencia, maná, suerte y palomium (exactos, máximo 10 en uno);
  - oficio (opcional).
  - Se suman el bono de raza y +1 del oficio.
- `/ficha habilidad`: inventas tu habilidad. Queda «por revisar» hasta que el narrador la ajusta.
- `/ficha trasfondo`: tu vida antes de que la torre te secuestrara.
- `/ficha ver [jugador]`.
- `/explorar [qué revisas]`.
- `/tirar 2d6+1`.
- `/prueba atributo [dificultad] [qué intentas]`: d20 + atributo contra fácil 8, normal 12, difícil 16 o heroica 20.
  - El 20 natural siempre sale; el 1 siempre falla.
- `/objeto usar`.
- `/pueblo …`:
  - `lista` y `ver`;
  - `fundar`: apaga la fogata y nace tu pueblo;
  - `unirse`;
  - `aportar`: materiales de tu inventario;
  - `gremio`: inscribirte cuando tu pueblo ya es Villa.
- `/combate …`: `unirse`, `atacar @objetivo [atributo]`, `pasar`, `ver`.
  - Iniciativa: d20 + suerte. Defensa: 10 + resistencia.
  - Atacar con maná es magia de tu elemento y cuesta 2 de maná.
- `/tienda ver` (cada quien ve su precio según su raza) y `/tienda comprar`.
- `/mision ver`, `/mision unirse`, `/ranking`.

## Reputación entre razas
- Todos odian a los darkitas: pagan ×1.5 en tienda y les pagan ×0.7 en misiones.
- Todos aman a las palomitas menos los darkitas: ×0.85 y ×1.15.
- Las palomitas aman a todos, así que si una palomita atiende la tienda nadie paga de más.

## Maestro de Rol (`/narrador …`)
- `modo`: yo narro, o se narra solo.
- `idea`.
- `escena`: narra.
- `habilidad @jugador [ajuste] [bono]`: aprueba la habilidad. Puede dar +1 a un atributo una vez.
- `vida`, `xp`, `dar`, `monedas`.
- `descanso`: vida y maná al máximo.
- `piso`: mueve a alguien de piso (1 a 9111).
- `prueba`.
- `/combate iniciar | siguiente | terminar`.
- `/tienda poner | quitar | vendedor`: la raza de quien atiende cambia los precios.
- `/mision publicar`: título, XP, monedas, raza de quien paga y pueblo que gana puntos. Luego `completar` o `cancelar`.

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
6. Invitar el bot con `bot` y `applications.commands`, y el permiso **Gestionar canales**, que necesita para los chats privados.
7. Opcional:
   - `ROL_NARRADOR`: id del rol que narra sin ser admin.
   - `ROL_CATEGORIA`: id de la categoría donde caen los chats de crear personaje (por ejemplo «ROL»).

## Siguiente
- Narración con IA (que el narrador automático escriba libre en vez de combinar tablas). Necesita una llave de API de pago:
  sólo si Carlos la autoriza.
- Lo que falta que cuente Carlos está en `JUEGO.md` → «Falta que Carlos cuente».
