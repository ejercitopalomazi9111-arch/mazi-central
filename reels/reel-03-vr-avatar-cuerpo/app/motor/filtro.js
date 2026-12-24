/* EL SUAVIZADO · filtro «One Euro» (Casiez, Roussel y Vogel, CHI 2012).
   Quita el temblor cuando la mano está quieta y casi no se atrasa cuando se mueve rápido: la frecuencia de corte
   sube con la velocidad. Es el que usan los rastreadores de VR para no marear. */
const alfa = (corte, dt) => { const tau = 1 / (2 * Math.PI * corte); return 1 / (1 + tau / dt); };

export class UnEuro {
  constructor({ minimo = 1.2, beta = 0.6, dCorte = 1.0 } = {}) { this.minimo = minimo; this.beta = beta; this.dCorte = dCorte; this.x = null; this.dx = 0; }
  filtrar(v, dt) {
    if (this.x === null || !(dt > 0)) { this.x = v; this.dx = 0; return v; }
    const dv = (v - this.x) / dt, ad = alfa(this.dCorte, dt);
    this.dx = this.dx + ad * (dv - this.dx);
    const corte = this.minimo + this.beta * Math.abs(this.dx), a = alfa(corte, dt);
    this.x = this.x + a * (v - this.x);
    return this.x;
  }
  reiniciar() { this.x = null; this.dx = 0; }
}

/** Filtra una lista de puntos {x, y, z} a la vez (los 33 del cuerpo, por ejemplo). */
export class FiltroPuntos {
  constructor(n, opciones) { this.f = Array.from({ length: n * 3 }, () => new UnEuro(opciones)); this.n = n; }
  filtrar(puntos, dt) {
    return puntos.map((p, i) => ({ ...p,
      x: this.f[i * 3].filtrar(p.x, dt), y: this.f[i * 3 + 1].filtrar(p.y, dt), z: this.f[i * 3 + 2].filtrar(p.z ?? 0, dt) }));
  }
  reiniciar() { this.f.forEach((f) => f.reiniciar()); }
}
