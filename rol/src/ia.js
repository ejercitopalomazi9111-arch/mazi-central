// ── El narrador con IA de La Torre del Aventurero ───────────────────────────
// Carlos, 18 dic: «que se roten entre ellas. Cuando una se quede sin API y
// tarde mucho en responder (1 minuto, 1 minuto y medio), que se cambie a la
// siguiente… Si ninguna de las 3 responde, se regresa a la primera y se le dan
// 2 minutos y medio. Si no respondió, se marque que no hay uso y que se dé un
// rato o al día siguiente. Y que llamen a un narrador… y el bot, al no poder
// usar el modo IA, que nada más use los comandos sin IA.»
//
// Las tres IA:
//   gemini · Paulina, por La Sala (la llave vive allá, no aquí)
//   groq   · Negro, por La Sala
//   nube   · Cloudflare Workers AI, por el enlace `AI` del Worker (sin llave)
// La IA SÓLO narra: vida, maná, inventario y piso los lleva el bot.
import * as P from './pisos.js';
import { leerNovela, limpiar } from './novela.js';

export const ESTADO = '__ia';
export const COLA = '__ia_cola';
export const RONDA = [
  { id: 'gemini', espera: 90_000 },
  { id: 'groq', espera: 90_000 },
  { id: 'nube', espera: 90_000 },
  { id: 'gemini', espera: 150_000 },
];
const HORA = 3600_000;
const SALA = 'https://sala.palomazi9111.workers.dev/api/sala/GRUPAZ/ia-texto';
const MODELOS_NUBE = ['@cf/meta/llama-3.3-70b-instruct-fp8-fast', '@cf/mistralai/mistral-small-3.1-24b-instruct', '@cf/openai/gpt-oss-120b'];

// El día de México (UTC-6): «al día siguiente» es la medianoche de aquí.
const diaMx = (t) => new Date(t - 6 * HORA).toISOString().slice(0, 10);
const medianocheMx = (t) => Date.parse(diaMx(t) + 'T00:00:00Z') + 30 * HORA;

export function sinUso(estado, ahora) {
  return !!(estado?.sinUsoHasta && estado.sinUsoHasta > ahora);
}

// Si fallan todas: la primera vez del día descansa una hora; la segunda, hasta mañana.
export function marcarSinUso(estado = {}, ahora) {
  const hoy = diaMx(ahora);
  const veces = estado.dia === hoy ? (estado.veces || 0) + 1 : 1;
  return { dia: hoy, veces, sinUsoHasta: veces >= 2 ? medianocheMx(ahora) : ahora + HORA, desde: ahora };
}

export function horaMx(t) {
  const d = new Date(t - 6 * HORA);
  return `${String(d.getUTCHours()).padStart(2, '0')}:${String(d.getUTCMinutes()).padStart(2, '0')}`;
}

// Un intento con su propio reloj: si la IA no contesta a tiempo, cuenta como falla.
function conReloj(promesa, ms, dormir) {
  const reloj = dormir(ms).then(() => ({ bien: false, error: 'tardó demasiado' }));
  return Promise.race([promesa.catch((e) => ({ bien: false, error: String(e?.message || e) })), reloj]);
}

// proveedores: { gemini(sistema, mensajes, espera), groq(…), nube(…) } → { bien, texto, error }
export async function rotar(proveedores, sistema, mensajes, { dormir = (ms) => new Promise((ok) => setTimeout(ok, ms)), ronda = RONDA } = {}) {
  const intentos = [];
  for (const { id, espera } of ronda) {
    const p = proveedores[id];
    if (!p) { intentos.push({ id, error: 'apagada' }); continue; }
    const r = await conReloj(Promise.resolve().then(() => p(sistema, mensajes, espera)), espera, dormir);
    const texto = String(r?.texto || '').trim();
    if (r?.bien && texto) return { bien: true, texto, quien: id, intentos };
    intentos.push({ id, error: r?.error || 'contestó vacío' });
  }
  return { bien: false, intentos };
}

// Las tres de verdad, con lo que trae el Worker.
export function proveedores(env) {
  const out = {};
  if (env.SALA && env.SECRE_LLAVE) {
    const sala = (motor) => async (sistema, mensajes, espera) => {
      const r = await env.SALA.fetch(SALA, {
        method: 'POST',
        headers: { 'X-Llave': env.SECRE_LLAVE, 'Content-Type': 'application/json' },
        body: JSON.stringify({ motor, sistema, mensajes, tope: 900, espera, sinRespaldo: true }),
      });
      const j = await r.json().catch(() => ({}));
      return j.bien ? { bien: true, texto: j.texto } : { bien: false, error: j.error || `La Sala contestó ${r.status}` };
    };
    out.gemini = sala('gemini');
    out.groq = sala('groq');
  }
  if (env.AI) {
    out.nube = async (sistema, mensajes) => {
      let error = '';
      for (const m of MODELOS_NUBE) {
        try {
          const r = await env.AI.run(m, {
            messages: [{ role: 'system', content: sistema }, ...mensajes.map((x) => ({ role: x.de === 'yo' ? 'assistant' : 'user', content: x.texto }))],
            max_tokens: 900,
          });
          const t = r?.response ?? r?.choices?.[0]?.message?.content ?? '';
          if (String(t).trim()) return { bien: true, texto: String(t) };
        } catch (e) { error = String(e?.message || e); }
      }
      return { bien: false, error: error || 'sin respuesta' };
    };
  }
  return out;
}

// ── Lo que el narrador sabe ────────────────────────────────────────────────
export const REGLAS_NARRADOR = `Eres el Narrador de «La Torre del Aventurero», un juego de rol por texto en Discord creado por Carlos (Palomazi). Narras en español de México, en segunda persona, como una novela: sensorial, con tensión y humor cuando toca. Contestas en 1 a 3 párrafos cortos (máximo unas 180 palabras) y terminas dejando la escena abierta para que el jugador decida. Nunca hables por el jugador ni decidas lo que hace.

REGLAS QUE NUNCA ROMPES
- A un jugador normal NO se le da ninguna pista ni ayuda. Él solito, con sus compañeros o con algún objeto se tiene que dar cuenta. No sugieras qué hacer, no expliques mecánicas, no enlistes opciones.
- Una acción por turno. Si el jugador intenta hacer muchas cosas a la vez, narra sólo la primera y para ahí.
- Un objeto por enemigo vencido (más su orbe si lo tiene). Nadie se lleva el botín de los demás.
- Tú SÓLO narras. La vida, el maná, el inventario, el oro y el piso los lleva el bot. No inventes que gana objetos, oro, niveles ni que cambia de piso; si algo así pasaría, descríbelo como algo que está ahí, al alcance, y que el jugador tendrá que tomar con los comandos del juego.
- Si el jugador intenta algo imposible para su ficha o su lugar (usar lo que no tiene, estar donde no está), la torre no lo deja: narra el fracaso con naturalidad.
- No reveles secretos del mundo que el personaje no podría saber.
- Nada de contenido sexual explícito ni crueldad gratuita contra gente real.

EL MUNDO
- La torre BAJA: el piso 0 está arriba y el 9111 hasta abajo. Se «baja» a los pisos siguientes, nunca se «sube».
- Todos despiertan en la casa silenciosa de la dama de sombras (una figura de sombras amable y triste, casi tan vieja como la torre, que alimenta y prepara a los aventureros). En la casa no se oyen los propios pasos.
- Piso 1: la sala blanca. Ahí está Milly, una chica muy pequeña, guardiana de los diez primeros pisos; no puede bajar porque los cuida desde ahí.
- Cada cinco pisos hay un mercado (como el piso 5): ahí la escalera aparece si se le pide. En los demás pisos la escalera hay que encontrarla.
- Cada diez pisos hay un jefe (en el 10, un tiburón de fuego); desde el piso 10 todo se vuelve mil veces más difícil.
- Los Palomatzi crearon el Palomium, la sustancia de la magia. Las palomitas tienen la aureola rota. Los Darkitas son palomitas radicales que rechazan el Palomium. Palomazzi (doble Z) tiene una fuente infinita de Palomium y creó la torre.
- Los slimes tienen reinos y colores con carácter: rojos guerreros, morados sabios y miedosos, rositas del amor. Pueden hacer simbiosis y volverse objetos.

LA MAGIA (idioma palomiano, en círculos dibujados o pensados)
- Elementos: Venti (aire), Aqua (agua), Terra (tierra), Pyro (fuego), Plantae (planta), Vitae (sangre), Venux (veneno), Lux (luz) y oscuridad (se escribe como «Darkitas»).
- Direcciones: Vante adelante, Traequis atrás, Destia derecha, Isquia izquierda, Sutia arriba, Doudia abajo.
- Complex junta y comprime; Explosion revienta; Rasputín es una condición («si pasa esto, entonces…», sirve para trampas); la arroba atrapa; el símbolo de rastreo (una X con círculos, flechas hacia adentro y una gota de sangre) une a un cazador con su presa.
- Repetir el elemento da más cantidad; repetir la dirección da más fuerza; repetir Complex comprime más; una flecha más grande da más impulso.
- Cuatro direcciones simétricas son estables; tres dejan un lado cojo y desestabilizan. Doudia en diagonales evita el vacío.
- Los círculos toman el maná del ambiente (el aire que ya existe), no del mago, salvo que el elemento tenga que crearse de la nada. Soltar magia sin palabras sí vacía al mago.
- Con un cubo de Palomium el poder sale gratis y el maná se va en diseñar: pensar también cuesta.
- Con el báculo pegado al cuerpo, pensar un hechizo ya es lanzarlo.
- Un cuerpo aguanta máximo 6 habilidades, y la calidad del orbe es el techo de lo que puede aprender.
Aplica estas reglas con lógica física: si el jugador combina mal los símbolos, el hechizo sale mal o le pega a él.`;

function lineaFicha(f) {
  if (!f) return 'Sin ficha.';
  const inv = (f.inventario || []).map((o) => (o.cantidad > 1 ? `${o.nombre} x${o.cantidad}` : o.nombre)).join(', ') || 'nada';
  const lugar = f.casa ? `en la casa de la dama de sombras (${f.casa.lugar || 'habitación'})` : `en el piso ${f.piso}`;
  return [
    `Nombre: ${f.nombre}. Raza: ${f.raza}. Animal: ${f.animal || '—'}. Elemento: ${(f.elementos || []).map((e) => e.nombre).join(', ') || f.elemento || '—'}. Oficio: ${f.oficio || '—'}.`,
    `Está ${lugar}. Vida ${f.vida ?? '?'}, maná ${f.mana ?? '?'}.`,
    `Habilidad: ${f.habilidad?.nombre || f.habilidad || 'ninguna'}. Lleva: ${inv}.`,
    f.trasfondo ? `Trasfondo: ${String(f.trasfondo).slice(0, 400)}` : '',
  ].filter(Boolean).join('\n');
}

function lineaPiso(f) {
  if (!f || f.casa) return 'La casa de la dama de sombras: comedor para mil, carnicería y bar en el segundo piso, cuchillos y bandejas que se mueven solos.';
  try {
    const p = P.piso(f.piso || 1);
    const en = (p.enemigos || []).map((e) => `${e.nombre}${e.amigable ? ' (no siempre hostil)' : ''}`).join(', ');
    return `Piso ${p.n}: ${p.nombre}${p.bioma ? ` (${p.bioma})` : ''}. ${p.descripcion || ''}${en ? `\nQuién vive aquí: ${en}.` : ''}`;
  } catch { return `Piso ${f.piso}.`; }
}

// trabajo: { usuario, nombre, tipo: 'hacer'|'decir', texto, canal }
export async function armarPregunta(almacen, trabajo) {
  const f = await almacen.get(trabajo.usuario);
  const piso = f?.casa ? 0 : f?.piso;
  const novela = (await leerNovela(almacen).catch(() => [])).filter((m) => m.piso === piso || piso == null).slice(-12);
  const antes = novela.map((m) => (m.tipo === 'narra' ? `Narrador: ${limpiar(m.texto)}` : `${m.quien} ${m.tipo === 'decir' ? 'dice' : 'hace'}: ${limpiar(m.texto)}`).slice(0, 600)).join('\n');
  const sistema = `${REGLAS_NARRADOR}\n\nEL PERSONAJE\n${lineaFicha(f)}\n\nDÓNDE ESTÁ\n${lineaPiso(f)}`;
  const accion = trabajo.tipo === 'decir' ? `${trabajo.nombre} dice: «${trabajo.texto}»` : `${trabajo.nombre} hace: ${trabajo.texto}`;
  const mensajes = [{ de: 'tu', texto: `${antes ? `Lo que pasó hace poco:\n${antes}\n\n` : ''}Turno nuevo. ${accion}\n\nNarra qué pasa.` }];
  return { sistema, mensajes };
}

// ── Un turno: se pregunta en rotación y se publica en el canal ──────────────
// deps: { almacen, proveedores, enviar(canal, texto), avisar(canal, texto), anotar(momento), ahora(), dormir }
export async function narrarTurno(trabajo, deps) {
  const { almacen, enviar, avisar } = deps;
  const ahora = deps.ahora || Date.now;
  const estado = (await almacen.get(ESTADO)) || {};
  if (sinUso(estado, ahora())) return { omitido: true };
  const { sistema, mensajes } = await armarPregunta(almacen, trabajo);
  const r = await rotar(deps.proveedores, sistema, mensajes, { dormir: deps.dormir });
  if (r.bien) {
    const texto = r.texto.replace(/@(everyone|here)/g, '@\u200b$1').slice(0, 3800);
    await enviar(trabajo.canal, `📖 ${texto}`);
    if (deps.anotar) await deps.anotar({ tipo: 'narra', quien: 'Narrador', texto, piso: trabajo.piso }).catch(() => {});
    await almacen.put(ESTADO, { ...estado, sinUsoHasta: 0, ultima: r.quien, ultimaVez: ahora() });
    return r;
  }
  const nuevo = marcarSinUso(estado, ahora());
  await almacen.put(ESTADO, { ...nuevo, intentos: r.intentos });
  const hasta = nuevo.veces >= 2 ? 'mañana' : `las ${horaMx(nuevo.sinUsoHasta)}`;
  await avisar(trabajo.canal, `🕯️ Las tres IA del narrador no contestaron (no hay uso por ahora). Hasta ${hasta} la torre sigue con los comandos de siempre. **Narrador**, te toca continuar la historia de **${trabajo.nombre}**: *${String(trabajo.texto).slice(0, 300)}*`);
  return r;
}
