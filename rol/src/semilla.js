// Azar con semilla: lo mismo sale siempre igual (el piso 123 es el mismo para
// todos, la espada 4521 de su tipo también). Barato: nada se guarda.
export function hash(texto) {
  let h = 2166136261;
  for (const ch of String(texto)) { h ^= ch.codePointAt(0); h = Math.imul(h, 16777619); }
  return h >>> 0;
}

export function semilla(...partes) {
  let a = hash(partes.join('|'));
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export const uno = (xs, az) => xs[Math.floor(az() * xs.length)];
export const varios = (xs, n, az) => {
  const copia = [...xs];
  const r = [];
  while (r.length < n && copia.length) r.push(copia.splice(Math.floor(az() * copia.length), 1)[0]);
  return r;
};
export const mayus = (t) => (t ? t[0].toUpperCase() + t.slice(1) : t);
export const sinAcentos = (t) => String(t ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
