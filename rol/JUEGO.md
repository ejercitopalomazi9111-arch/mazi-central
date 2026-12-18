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
- Cómo funciona el combate en su juego.
- Cómo se sube de piso.
- Qué hay en el Gremio: rangos y eventos.
- Las razas típicas exactas.
- Si el palomium como atributo hace algo especial.
