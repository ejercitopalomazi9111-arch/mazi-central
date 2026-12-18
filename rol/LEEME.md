# Bot de rol de Grupo Mazi

Bases del bot que va a llevar el juego de rol de Carlos en Discord. Ya juega
con reglas genéricas (atributos, d20, vida, XP, inventario). Cuando Carlos
cuente cómo es SU juego, se cambia `src/motor.js` (las `REGLAS` de arriba y
las funciones) y lo demás sigue igual.

## Qué hace hoy

Jugadores:
- `/ficha crear` — nombre, clase (guerrero, pícaro, mago, bardo) y 4 puntos extra para repartir.
- `/ficha ver [jugador]` — la ficha propia o de otro.
- `/ficha nota` — historia del personaje.
- `/tirar 2d6+1` — cualquier tirada.
- `/prueba atributo [dificultad] [qué intentas]` — d20 + atributo contra fácil 8, normal 12, difícil 16 o heroica 20. Un 20 natural siempre sale (crítico) y un 1 siempre falla (pifia). Si tu vida está en 0, no puedes actuar.
- `/objeto usar` — gasta algo del inventario.

Combate por turnos (`/combate …`):
- Los jugadores entran con `unirse`.
- El narrador arranca con `iniciar`, que tira iniciativa (d20 + agilidad).
- En tu turno: `atacar @objetivo`. Es d20 + atributo contra 10 + agilidad del otro; el daño es d6 + la mitad del atributo, y el crítico hace el doble.
- `pasar` termina tu turno; `ver` muestra el orden y la vida.
- El narrador también tiene `siguiente` (salta un turno) y `terminar`.
- Se salta a quien está caído, y el combate acaba solo cuando queda uno en pie.
- El bot sólo menciona a quien le toca.

Tienda (`/tienda …`):
- Cualquiera puede `ver` y `comprar` con sus monedas.
- El narrador usa `poner` para agregar un objeto o cambiar su precio, y `quitar` para sacarlo.

Misiones (`/mision …`):
- El narrador usa `publicar` con título, XP y monedas (hasta 10 abiertas).
- Los jugadores se apuntan con `unirse <número>` (hasta 10 por misión).
- `completar` reparte la recompensa a cada apuntado y avisa si alguien sube de nivel.
- `cancelar` la quita sin dar recompensa.

`/ranking`: los 10 personajes con más XP.

Maestro de Rol (`/narrador …`):
- `escena` — narra.
- `vida` — daño o curación.
- `xp` — experiencia; cada 100 sube un nivel y la vida máxima.
- `dar` — objetos.
- `monedas` — dinero.
- `prueba` — pedirle una prueba a un jugador.

Los textos van sin menciones: nadie puede hacer `@everyone` con el bot.

## Cómo funciona

- Es un Worker de Cloudflare que Discord llama por HTTP en cada comando. No hay nada encendido en la compu de Carlos, y entra en el plan gratis.
- Las fichas se guardan en un Durable Object con SQLite, uno por servidor.
- Las piezas:
  - `src/motor.js`: las reglas puras.
  - `src/manejar.js`: lo que responde a cada comando.
  - `src/comandos.js`: la lista de comandos.
  - `src/index.js`: comprueba la firma de Discord y guarda.
- Pruebas: `node rol/pruebas/motor.test.mjs`.

## Ponerlo en marcha (lo hace Carlos: son su cuenta y su token)

1. En https://discord.com/developers/applications, «New Application», con nombre «Mazi Rol».
2. En **General Information**, copiar la **Public Key** y pegarla en `rol/wrangler.jsonc` → `DISCORD_LLAVE_PUBLICA`. Esa llave no es secreta.
3. Publicar el Worker:
   ```powershell
   cd rol; npx wrangler deploy
   ```
   La dirección queda en `https://mazi-rol.palomazi9111.workers.dev`.
4. En **General Information** → **Interactions Endpoint URL**, poner `https://mazi-rol.palomazi9111.workers.dev/interacciones` y guardar. Discord lo prueba solo.
5. En **Bot**, «Reset Token» y copiarlo. **No se guarda en ningún archivo.** Luego, en PowerShell:
   ```powershell
   $env:DISCORD_TOKEN = "<pega aquí>"; $env:DISCORD_APP_ID = "<Application ID>"; node rol/registrar.mjs
   ```
6. Invitar el bot: en **OAuth2** → URL Generator, marcar `bot` y `applications.commands`. No hace falta ningún permiso extra.
7. Opcional: copiar el ID del rol «📜 Maestro de Rol» y ponerlo en `ROL_NARRADOR`. Así ese rol narra sin ser admin. Para que vea `/narrador`, en Ajustes del servidor → Integraciones → Mazi Rol, abrirle el comando a ese rol.

## Lo que falta: las reglas de Carlos

Preguntas para cuando las cuente:
- ¿Cómo se juega una partida?
- ¿Qué tiene cada personaje?
- ¿Cómo se decide si una acción sale?
- ¿Qué hace el bot y qué hace el narrador?
- ¿Hay combate por turnos, magia, tiendas, misiones?
