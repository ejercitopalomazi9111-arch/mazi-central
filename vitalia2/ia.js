/* VITALIA 360 · lo que usa la IA: la foto del plato (NutriScan) y las preguntas a VITALIA AI.
   La IA pasa por La Sala con una CUENTA MAZI (usuario y contraseña, la misma de CARYMO), nunca con la llave de
   la sala: esa puerta sólo abre la IA y con tope por día (sala/servidor, «CARYMO SIN LA LLAVE»).
   La foto se achica en el teléfono a 1024 px antes de mandarse y no se guarda en ningún lado. */
import { cuenta, guardarSesion, cerrarSesion, usuarioCuenta, tokenCuenta, pedirSala } from '../sala/acceso.js';
import { sacarJSON } from '../sala/json-ia.js';

export const conCuenta = () => !!tokenCuenta();
export { usuarioCuenta, cerrarSesion };

async function preguntarIA({ sistema, texto, imagenes = [], json = false, tope = 3000 }){
  if(!conCuenta()){ const e = new Error('Para usar la IA crea tu cuenta Mazi (es gratis).'); e.cuenta = true; throw e; }
  let ultimo = null;
  for(let intento = 0; intento < (json ? 2 : 1); intento++){
    const extra = intento ? '\n\nTu respuesta anterior no era JSON válido. Contesta SÓLO el JSON completo.' : '';
    const r = await pedirSala('ia-texto', { cuerpo: { motor: imagenes.length ? 'gemini' : 'groq', json, tope, sistema: sistema + extra, mensajes: [{ de: 'tu', texto }], imagenes, espera: 90000, pensarPoco: true }, espera: 100000 });
    const j = await r.json().catch(() => ({}));
    if(r.status === 401){ const e = new Error('Entra a tu cuenta Mazi para usar la IA.'); e.cuenta = true; throw e; }
    if(!r.ok || j.bien === false) throw new Error(j.error || `La IA no contestó (${r.status}). Prueba otra vez.`);
    if(!json) return String(j.texto || '').trim();
    try{ return sacarJSON(j.texto); }catch(e){ ultimo = e; }
  }
  throw new Error('La IA contestó algo que no se entiende. Prueba otra vez.' + (ultimo ? '' : ''));
}

/* la foto, achicada: JPEG de 1024 px de lado mayor */
export function achicar(archivo, lado = 1024){
  return new Promise((ok, mal) => {
    const url = URL.createObjectURL(archivo), img = new Image();
    img.onload = () => { const f = Math.min(1, lado / Math.max(img.width, img.height)), c = document.createElement('canvas');
      c.width = Math.round(img.width * f); c.height = Math.round(img.height * f); c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
      URL.revokeObjectURL(url); ok(c.toDataURL('image/jpeg', .82)); };
    img.onerror = () => { URL.revokeObjectURL(url); mal(new Error('No se pudo leer esa foto.')); };
    img.src = url;
  });
}

const SISTEMA_PLATO = `Eres el nutriólogo de VITALIA 360, una app mexicana de bienestar. Te mandan la foto de un plato o una comida.
Identifica cada alimento que se ve y estima su porción y sus nutrientes APROXIMADOS (comida mexicana cuando aplique).
Contesta SÓLO un JSON así: {"platillos":[{"nombre":"Tacos de bistec","porcion":"3 piezas","ingredientes":["Tortilla de maíz","Bistec de res","Cebolla","Cilantro","Salsa verde"],"kcal":480,"carb":42,"prot":30,"grasa":20,"fibra":5,"azucar":2}],"nota":"una frase corta y amable sobre el plato, sin regañar"}
En "ingredientes" van los que se ven o que casi seguro lleva, de 2 a 8, con nombre corto.
Números en gramos (kcal en kilocalorías), enteros. Si la foto no es comida, contesta {"platillos":[],"nota":"No alcanzo a ver comida en la foto."}.
Nunca des diagnósticos ni consejos médicos.`;
export async function leerPlato(dataUrl){
  const j = await preguntarIA({ sistema: SISTEMA_PLATO, texto: 'Esta es mi comida. ¿Qué tiene y cuántas calorías aproximadas?', imagenes: [{ mime: 'image/jpeg', data: dataUrl.split(',')[1] }], json: true, tope: 2500 });
  const num = (x, a = 0, b = 5000) => { const n = Math.round(Number(x)); return Number.isFinite(n) ? Math.min(b, Math.max(a, n)) : 0; };
  return { nota: String(j.nota || '').slice(0, 240), platillos: (Array.isArray(j.platillos) ? j.platillos : []).slice(0, 8).map((p) => ({
    nombre: String(p.nombre || 'Alimento').slice(0, 60), porcion: String(p.porcion || '1 porción').slice(0, 40),
    ingredientes: (Array.isArray(p.ingredientes) ? p.ingredientes : []).map((x) => String(x).slice(0, 30)).filter(Boolean).slice(0, 8),
    kcal: num(p.kcal), carb: num(p.carb, 0, 600), prot: num(p.prot, 0, 400), grasa: num(p.grasa, 0, 400), fibra: num(p.fibra, 0, 150), azucar: num(p.azucar, 0, 400) })) };
}

const SISTEMA_PREGUNTA = (p) => `Eres VITALIA AI, la asistente de bienestar de la app VITALIA 360 (México). Hablas en español de México, cálida y clara, en 3 a 6 renglones.
Ayudas con alimentación, hábitos, sueño, actividad y organización. La persona: objetivo «${p.objetivo || 'mejorar hábitos'}», no consume «${p.noConsume || 'nada indicado'}», alergias «${p.alergias || 'ninguna'}».
NUNCA diagnosticas, NUNCA cambias ni sugieres cambiar dosis o suspender tratamientos, y no prometes resultados. Si mencionan síntomas de alarma (dolor de pecho, falta de aire, desmayo, sangrado, ideas de hacerse daño) diles que busquen atención médica de inmediato o llamen al 911 (Línea de la Vida 800 911 2000).
Si tienen diabetes, enfermedad renal, embarazo o un trastorno de la conducta alimentaria, recomienda que un profesional revise lo que les propones.`;
export const preguntar = (texto, perfil) => preguntarIA({ sistema: SISTEMA_PREGUNTA(perfil || {}), texto: String(texto).slice(0, 1500), tope: 1500 });

/* la hoja de la cuenta Mazi: crear, entrar o recuperar */
export function hojaCuenta({ hoja, $, esc, brindis, alEntrar }, modo = 'crear'){
  const titulo = { crear: 'Crea tu cuenta Mazi', entrar: 'Entra a tu cuenta', recuperar: 'Recupera tu cuenta' }[modo];
  const d = hoja(`<h2>${titulo}</h2>
    <p class="tenue chico" style="margin-bottom:12px">${modo === 'crear' ? 'Es gratis y sólo se usa para la IA (foto del plato y preguntas). Tus datos de salud siguen sólo en este teléfono.' : modo === 'entrar' ? 'Con tu usuario y tu contraseña.' : 'Con el código que te dimos al crear tu cuenta.'}</p>
    ${modo === 'crear' ? '<label class="campo"><span>Tu nombre</span><input class="entrada" id="kNombre" maxlength="40" autocomplete="given-name"></label>' : ''}
    <label class="campo"><span>Usuario</span><input class="entrada" id="kUsuario" maxlength="20" autocapitalize="none" spellcheck="false" autocomplete="username" placeholder="sin espacios ni acentos"></label>
    ${modo === 'recuperar' ? '<label class="campo"><span>Código de recuperación</span><input class="entrada" id="kCodigo" autocapitalize="characters" autocomplete="off"></label>' : ''}
    <label class="campo"><span>${modo === 'recuperar' ? 'Contraseña nueva' : 'Contraseña'}</span><input class="entrada" id="kClave" type="password" autocomplete="${modo === 'entrar' ? 'current-password' : 'new-password'}" placeholder="al menos 8 caracteres"></label>
    <p class="chico" id="kError" role="alert" style="color:var(--vino);min-height:22px;margin:0"></p>
    <button class="bt prim ancho" id="kListo">${modo === 'crear' ? 'Crear mi cuenta' : modo === 'entrar' ? 'Entrar' : 'Cambiar contraseña'}</button>
    <div class="fila" style="margin-top:10px">${modo !== 'crear' ? '<button class="bt" data-modo="crear">No tengo cuenta</button>' : ''}${modo !== 'entrar' ? '<button class="bt" data-modo="entrar">Ya tengo cuenta</button>' : ''}${modo === 'entrar' ? '<button class="bt" data-modo="recuperar">Olvidé mi contraseña</button>' : ''}</div>`, (dl) => {
    dl.addEventListener('click', async (e) => {
      const m = e.target.closest('[data-modo]'); if(m){ dl.close(); setTimeout(() => hojaCuenta({ hoja, $, esc, brindis, alEntrar }, m.dataset.modo), 230); return; }
      if(!e.target.closest('#kListo')) return;
      const usuario = $('#kUsuario', dl).value.trim().toLowerCase(), clave = $('#kClave', dl).value, err = (t) => { $('#kError', dl).textContent = t; };
      if(!/^[a-z0-9_]{3,20}$/.test(usuario)) return err('El usuario va de 3 a 20 letras sin acentos ni espacios.');
      if(clave.length < 8) return err('La contraseña necesita al menos 8 caracteres.');
      const b = $('#kListo', dl); b.disabled = true; b.textContent = 'Un momento…';
      try{
        const j = modo === 'crear' ? await cuenta('registro', { usuario, clave, nombre: ($('#kNombre', dl).value.trim() || usuario).slice(0, 40) })
          : modo === 'entrar' ? await cuenta('entrar', { usuario, clave }) : await cuenta('recuperar', { usuario, clave, codigo: $('#kCodigo', dl).value });
        guardarSesion(j); alEntrar?.(j.yo);
        if(j.recuperacion){ dl.querySelector('.hoja').innerHTML = `<h2>¡Listo, ${esc(j.yo?.nombre || usuario)}!</h2><p>Guarda este código: es la única forma de recuperar tu cuenta si olvidas la contraseña.</p>
          <p style="font-family:var(--titulo);font-size:28px;font-weight:900;letter-spacing:.08em;text-align:center;margin:18px 0;user-select:all">${esc(j.recuperacion)}</p><button class="bt prim ancho" data-cerrar>Ya lo guardé</button>`;
          dl.querySelector('[data-cerrar]').addEventListener('click', () => dl.close()); }
        else { dl.close(); brindis(`¡Hola, ${j.yo?.nombre || usuario}!`); }
      }catch(x){ err(x.message); b.disabled = false; b.textContent = modo === 'crear' ? 'Crear mi cuenta' : modo === 'entrar' ? 'Entrar' : 'Cambiar contraseña'; }
    });
  });
  return d;
}
