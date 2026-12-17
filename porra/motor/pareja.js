/* LA PAREJA compu–teléfono de Porra: el código (24 letras, sólo lo saben los dos) y la dirección del relevo de La Sala.
   Aparte del resto para que el control del teléfono (control.html) cargue esto y nada más. */
const CLAVE = 'porra.pareja', LETRAS = 'abcdefghijklmnopqrstuvwxyz0123456789';
export const codigoBueno = (c) => /^[a-z0-9]{24}$/.test(c || '');
export function miCodigo(nuevo = false) {
  let c = ''; try { c = localStorage.getItem(CLAVE) || ''; } catch {}
  if (nuevo || !codigoBueno(c)) { c = Array.from(crypto.getRandomValues(new Uint8Array(24)), (b) => LETRAS[b % 36]).join(''); try { localStorage.setItem(CLAVE, c); } catch {} }
  return c;
}
export function urlRelevo(codigo, rol) {
  const base = (globalThis.PORRA_RELEVO || '').replace(/\/$/, '');
  if (base) return `${base}/${codigo}?rol=${rol}`;
  const u = new URL(`/api/sala/vr/espejo/${codigo}?rol=${rol}`, location.href); u.protocol = u.protocol === 'https:' ? 'wss:' : 'ws:'; return u.href;
}
