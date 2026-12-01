/* VITALIA 360 · VITALIA AI, el planeador de menús.
   Funciona sin internet y sin cuenta: arma el menú con la tabla de alimentos de la app, respetando lo que la persona
   no come y sus alergias, y ajusta las porciones a sus calorías del día (Mifflin-St Jeor por su actividad).
   Es orientación general, no un plan médico: con diabetes, enfermedad renal o embarazo lo revisa un profesional.
   Funciones puras: se prueban en pruebas.mjs sin pantalla. */
import { ALIMENTOS } from './alimentos.js';

const A = Object.fromEntries(ALIMENTOS.map((a) => [a.id, a]));
/* precio aproximado por porción en Querétaro (pesos, diciembre 2026): para el presupuesto y la lista del súper */
export const PRECIO = { a0: 1.5, a1: 4, a2: 4, a3: 5, a4: 5, a5: 4, a6: 3, a7: 5, a8: 6, a9: 4, a10: 12, a11: 22, a12: 30, a13: 28, a14: 22, a15: 15, a16: 18, a17: 20,
  a18: 60, a19: 55, a20: 22, a21: 40, a22: 70, a23: 45, a24: 12, a25: 6, a26: 10, a27: 3, a28: 4, a29: 15, a30: 12, a31: 4, a32: 7, a33: 4, a34: 8, a35: 10,
  a36: 5, a37: 5, a38: 3, a39: 12, a40: 6, a41: 8, a42: 8, a43: 12, a44: 8, a45: 10, a46: 6, a47: 14, a48: 18, a49: 35, a50: 55, a51: 3, a52: 18, a53: 15, a54: 12 };
/* qué puede ir en cada lugar del plato */
const GRUPO = {
  protDesayuno: ['a9', 'a10', 'a45', 'a43', 'a44'],
  cerealDesayuno: ['a36', 'a0', 'a37', 'a38'],
  fruta: ['a31', 'a32', 'a33', 'a34', 'a35'],
  colacion: ['a32', 'a33', 'a34', 'a43', 'a47', 'a46', 'a27', 'a42'],
  prot: ['a11', 'a12', 'a13', 'a14', 'a9', 'a45'],
  cereal: ['a6', 'a5', 'a0', 'a7', 'a29'],
  leguminosa: ['a2', 'a4'],
  verdura: ['a24', 'a25', 'a26', 'a27', 'a28'],
  cena: ['a23', 'a14', 'a45', 'a9', 'a13', 'a11'],
  tortilla: ['a0', 'a37'],
};
export const TIEMPOS_MENU = [
  { k: 'desayuno', nombre: 'Desayuno', parte: .25, lugares: ['protDesayuno', 'cerealDesayuno', 'fruta'] },
  { k: 'colacion1', nombre: 'Colación', parte: .1, lugares: ['colacion', 'colacion'] },
  { k: 'comida', nombre: 'Comida', parte: .35, lugares: ['prot', 'cereal', 'leguminosa', 'verdura'] },
  { k: 'colacion2', nombre: 'Colación', parte: .1, lugares: ['colacion', 'colacion'] },
  { k: 'cena', nombre: 'Cena', parte: .2, lugares: ['cena', 'tortilla', 'verdura'] },
];

/* calorías del día: Mifflin-St Jeor × actividad; sin peso o estatura, 2,000 (la referencia de las etiquetas) */
export function caloriasDia(p = {}){
  const peso = Number(p.peso), est = Number(p.estatura), edad = Number(p.edad) || 30;
  if(!(peso > 25 && peso < 300 && est > 100 && est < 230)) return { kcal: 2000, calculado: false };
  const base = 10 * peso + 6.25 * est - 5 * edad + (p.sexo === 'Hombre' ? 5 : p.sexo === 'Mujer' ? -161 : -78);
  const fac = { Poca: 1.2, Moderada: 1.55, Mucha: 1.725 }[p.actividad] || 1.375;
  const ajuste = p.objetivo === 'Bajar de peso' ? -400 : p.objetivo === 'Subir de peso' ? 300 : 0;
  return { kcal: Math.round(Math.min(3500, Math.max(1200, base * fac + ajuste)) / 50) * 50, calculado: true };
}

/* azar repetible: el mismo día da el mismo menú hasta que se pide otro */
export const semilla = (txt) => { let h = 2166136261; for(const c of String(txt)) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return () => ((h = Math.imul(h ^ (h >>> 15), 2246822507) ^ Math.imul(h ^ (h >>> 13), 3266489909)) >>> 0) / 4294967296; };

/* candidatos de un lugar del plato: sin lo prohibido; con presupuesto bajo, la mitad más barata */
export function candidatos(lugar, { prohibido = () => false, presupuesto = 'Normal' } = {}){
  let l = GRUPO[lugar].filter((id) => A[id] && !prohibido(A[id].nombre));
  if(presupuesto === 'Económico' && l.length > 2) l = [...l].sort((a, b) => PRECIO[a] - PRECIO[b]).slice(0, Math.ceil(l.length / 2));
  return l;
}
/* nadie come tres naranjas de colación: cada lugar tiene su tope de porciones */
const TOPE = { fruta: 1.5, colacion: 1.5, verdura: 2, prot: 2, protDesayuno: 2, cena: 1.5, tortilla: 3, leguminosa: 1.5, cereal: 2, cerealDesayuno: 2 };
const redondea = (x, lugar) => Math.min(TOPE[lugar] || 2, Math.max(.5, Math.round(x * 2) / 2));
/* un día completo: por cada tiempo elige un alimento por lugar y ajusta las porciones a su parte de las calorías */
export function menuDelDia({ kcal = 2000, prohibido, presupuesto, azar = Math.random, cambios = {} } = {}){
  return TIEMPOS_MENU.map((t) => {
    const usados = new Set();
    let items = t.lugares.map((lugar, i) => {
      const c = candidatos(lugar, { prohibido, presupuesto }).filter((id) => !usados.has(id));
      if(!c.length) return null;
      const id = c[(Math.floor(azar() * c.length) + (cambios[`${t.k}:${i}`] || 0)) % c.length]; usados.add(id);
      return { lugar, i, id, porciones: 1 };
    }).filter(Boolean);
    const meta = kcal * t.parte, base = items.reduce((s, x) => s + A[x.id].kcal, 0) || 1, f = meta / base;
    items = items.map((x) => ({ ...x, porciones: redondea(f, x.lugar) }));
    /* si los topes dejaron corto el tiempo, lo que falta se le pone al cereal o la tortilla (lo que llena) */
    const cereal = items.find((x) => /cereal|tortilla/i.test(x.lugar));
    if(cereal){ const falta = meta - items.reduce((s2, x) => s2 + A[x.id].kcal * x.porciones, 0); if(falta > A[cereal.id].kcal * .4) cereal.porciones = Math.min(3, cereal.porciones + Math.round(falta / A[cereal.id].kcal * 2) / 2); }
    return { ...t, meta: Math.round(meta), items, kcal: Math.round(items.reduce((s, x) => s + A[x.id].kcal * x.porciones, 0)) };
  });
}
export const totalDia = (dia) => { const s = (k) => Math.round(dia.reduce((t, m) => t + m.items.reduce((u, x) => u + (A[x.id][k] || 0) * x.porciones, 0), 0)); return { kcal: s('kcal'), carb: s('carb'), prot: s('prot'), grasa: s('grasa'), fibra: s('fibra') }; };
export const costoDia = (dia) => Math.round(dia.reduce((t, m) => t + m.items.reduce((u, x) => u + PRECIO[x.id] * x.porciones, 0), 0));
/* la lista del súper: cada alimento con sus porciones juntas y lo que cuesta, de mayor a menor */
export function listaSuper(dias){
  const m = new Map();
  for(const d of dias) for(const t of d) for(const x of t.items){ const v = m.get(x.id) || { id: x.id, porciones: 0 }; v.porciones += x.porciones; m.set(x.id, v); }
  return [...m.values()].map((v) => ({ ...v, nombre: A[v.id].nombre, porcion: A[v.id].porcion, costo: Math.round(PRECIO[v.id] * v.porciones) })).sort((a, b) => b.costo - a.costo);
}
export const alimento = (id) => A[id];
