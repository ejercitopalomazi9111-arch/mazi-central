// ── Nadie ve números (regla de Carlos) ────────────────────────────────────
// El jugador nunca sabe sus estadísticas: ni daño, ni vida, ni maná, ni dados.
// Sólo palabras. La única excepción es el Ojo de la Verdad (1 en 10 millones,
// de un jefe especial) o el narrador en privado.

export const OJO = 'Ojo de la Verdad';
export const veNumeros = (f) => !!f?.inventario?.some((o) => o.nombre === OJO);

const entre = (x, cortes, palabras) => { for (let k = 0; k < cortes.length; k++) if (x < cortes[k]) return palabras[k]; return palabras[palabras.length - 1]; };

// lo que queda de algo (vida, maná) como fracción
export function cuantoQueda(actual, max, cosa = 'vida') {
  if (actual <= 0) return cosa === 'vida' ? 'no le queda vida' : `no le queda ${cosa}`;
  const r = actual / Math.max(1, max);
  const m = /^(maná|mana|aguante)$/i.test(cosa); // masculinos: el maná
  return entre(r, [0.15, 0.4, 0.75, 1], [`casi no le queda ${cosa}`, `le queda ${m ? 'poco' : 'poca'} ${cosa}`, `le queda bastante ${cosa}`, `le queda ${m ? 'mucho' : 'mucha'} ${cosa}`, `tiene ${m ? 'todo' : 'toda'} su ${cosa}`]);
}
// para ti mismo
export const teQueda = (actual, max, cosa = 'vida') => cuantoQueda(actual, max, cosa).replace(/^no le/, 'no te').replace(/^casi no le/, 'casi no te').replace(/\ble queda\b/, 'te queda').replace(/^tiene (toda|todo) su/, 'tienes $1 tu');

// cómo se ve un enemigo
export function comoSeVe(actual, max) {
  if (actual <= 0) return 'cae';
  return entre(actual / Math.max(1, max), [0.15, 0.4, 0.75, 1], ['apenas se sostiene', 'se ve muy herido', 'se ve lastimado', 'apenas tiene rasguños', 'está intacto']);
}

export function cuantoDano(dano, maxDefensor) {
  const r = dano / Math.max(1, maxDefensor);
  return entre(r, [0.08, 0.25, 0.5], ['hizo poco daño', 'hizo daño medio', 'hizo un chingo de daño', 'hizo un daño brutal']);
}

// atributos: 5 es lo normal de cualquier raza, 50 el tope
export const nivelAtributo = (v) => entre(v, [4, 8, 12, 18, 28, 40], ['débil', 'normal', 'buena', 'muy buena', 'sobresaliente', 'sobrehumana', 'legendaria']);

export const comoVaFama = (fama) => entre(fama, [-60, -20, 10, 30, 60, 120], ['te odian', 'tienes mala fama', 'nadie te conoce', 'algunos te conocen', 'te reconocen en los pueblos', 'eres famoso', 'eres una leyenda']);
export const comoVaAfinidad = (a) => entre(a, [10, 30, 60, 90], ['apenas lo sientes', 'lo empiezas a entender', 'te obedece', 'es parte de ti', 'es tuyo por completo']);
export const comoVaCorrupcion = (c) => entre(c, [10, 30, 60, 90], ['limpio', 'algo manchado', 'se nota la corrupción', 'muy corrupto', 'a punto de perderse']);
export const comoVaDurabilidad = (d, max = 100) => entre(d / max, [0.15, 0.4, 0.75, 1], ['a punto de romperse', 'muy gastado', 'algo gastado', 'casi nuevo', 'nuevo']);
export const comoVaXp = (nivel) => entre(nivel, [2, 4, 7, 11, 16], ['recién llegado', 'ya sabe lo que hace', 'curtido', 'veterano', 'temible', 'de otro mundo']);
export const comoVaCreatividad = (n) => ['', 'bien chafa', 'sencillo', 'bien pensado', 'muy creativo', 'épico'][n] || 'bien pensado';
