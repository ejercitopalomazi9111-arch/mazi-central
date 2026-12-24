/* ══════════════════════════════════════════════════════════════════════════
   LA ESCENA · el avatar pintado encima de ti, al lado o solo
   ──────────────────────────────────────────────────────────────────────────
   three.js pinta al avatar en un lienzo transparente con la MISMA proporción que el video; luego un lienzo 2D
   arma la vista que toca (y es el que se graba):
     juntos  → tu video y el avatar encima (con la transparencia que elijas)
     lado    → tú a un lado y el avatar al otro (arriba/abajo si el teléfono está parado)
     avatar  → sólo el avatar
     tu      → sólo tu video (para comparar)
   ═════════════════════════════════════════════════════════════════════════ */
import * as THREE from 'three';
import { Cuerpo } from './cuerpo.js';
import { cargarAvatar, soltarAvatar } from './avatares.js';

export class Escenario {
  constructor() {
    this.lienzo = document.createElement('canvas'); this.lienzo.width = 720; this.lienzo.height = 1280;
    this.render = new THREE.WebGLRenderer({ canvas: this.lienzo, antialias: true, alpha: true, preserveDrawingBuffer: true, powerPreference: 'high-performance' });
    this.render.setClearColor(0x000000, 0); this.render.outputColorSpace = THREE.SRGBColorSpace; this.render.setPixelRatio(1);
    this.render.shadowMap.enabled = true; this.render.shadowMap.type = THREE.PCFSoftShadowMap;
    this.escena = new THREE.Scene();
    this.camara = new THREE.PerspectiveCamera(40, 9 / 16, .05, 50);
    this.escena.add(new THREE.HemisphereLight(0xfff4e8, 0x3a2618, 1.6));
    const sol = new THREE.DirectionalLight(0xffffff, 2.2); sol.position.set(1.2, 3, 2); sol.castShadow = true;
    sol.shadow.mapSize.set(1024, 1024); Object.assign(sol.shadow.camera, { left: -2, right: 2, top: 2, bottom: -2, near: .1, far: 12 });
    this.sol = sol; this.escena.add(sol); this.escena.add(sol.target);
    const contra = new THREE.DirectionalLight(0xFF9A4A, 1.3); contra.position.set(-1.5, 2, -2); this.escena.add(contra);
    /* el piso sólo recibe la sombra (en «juntos» es invisible) */
    this.piso = new THREE.Mesh(new THREE.PlaneGeometry(8, 8), new THREE.ShadowMaterial({ opacity: .32 }));
    this.piso.rotation.x = -Math.PI / 2; this.piso.receiveShadow = true; this.escena.add(this.piso);
    this.reloj = new THREE.Clock(); this.ultimo = null;
  }
  async ponerAvatar(fuente) {
    const av = await cargarAvatar(fuente);
    if (this.av) soltarAvatar(this.av);
    this.av = av; this.cuerpo = new Cuerpo(av); this.escena.add(av.raiz); return av;
  }
  /** El tamaño del lienzo 3D: la proporción del video (así el avatar cae exacto encima). */
  medir(ancho, alto, max = 1280) {
    const k = Math.min(1, max / Math.max(ancho, alto)), w = Math.round(ancho * k), h = Math.round(alto * k);
    if (this.lienzo.width !== w || this.lienzo.height !== h) { this.render.setSize(w, h, false); }
    this.camara.aspect = w / h; this.camara.updateProjectionMatrix();
  }
  /** Un cuadro: mueve el avatar con lo que vio MediaPipe y lo pinta. */
  paso(r, dt) {
    if (!this.av) return null;
    const res = this.cuerpo.resolver(r, dt);
    if (res.img) this.cuerpo.colocar(this.camara, res.img, this.camara.aspect, dt);
    if (r?.cara) this.av.gestos(r.cara);
    if (r?.manos) for (const lado of ['l', 'r']) if (r.manos[lado]) this.av.dedos(lado, r.manos[lado]);
    this.av.actualizar(dt);
    /* el piso a la altura del pie más bajo, para que la sombra caiga donde pisa */
    const pl = this.av.pie('l', new THREE.Vector3()), pr = this.av.pie('r', new THREE.Vector3());
    if (pl && pr) { this.piso.position.set((pl.x + pr.x) / 2, Math.min(pl.y, pr.y) - .01 * this.cuerpo.fTam, (pl.z + pr.z) / 2);
      this.sol.target.position.copy(this.piso.position); this.sol.position.copy(this.piso.position).add(new THREE.Vector3(1.2, 3, 2)); }
    this.render.render(this.escena, this.camara);
    return res;
  }
  /**
   * Arma la vista en un lienzo 2D.
   * @param g     contexto 2D de salida
   * @param video la imagen de la persona (video o lienzo)
   * @param o     { modo: 'juntos'|'lado'|'avatar'|'tu', espejo, opacidad, fondo }
   */
  componer(g, video, { modo = 'juntos', espejo = false, opacidad = 1, fondo = '#15110f' } = {}) {
    const W = g.canvas.width, H = g.canvas.height, vw = video.videoWidth || video.width, vh = video.videoHeight || video.height;
    g.save(); g.fillStyle = fondo; g.fillRect(0, 0, W, H);
    /* dibuja algo con la proporción del video, «cover» dentro de un recuadro */
    const poner = (img, x, y, w, h, alfa = 1) => {
      const k = Math.max(w / vw, h / vh), dw = vw * k, dh = vh * k;
      g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip(); g.globalAlpha = alfa;
      if (espejo) { g.translate(x + w, y); g.scale(-1, 1); g.drawImage(img, (w - dw) / 2, (h - dh) / 2, dw, dh); }
      else g.drawImage(img, x + (w - dw) / 2, y + (h - dh) / 2, dw, dh);
      g.restore();
    };
    if (modo === 'juntos') { poner(video, 0, 0, W, H); poner(this.lienzo, 0, 0, W, H, opacidad); }
    else if (modo === 'tu') poner(video, 0, 0, W, H);
    else if (modo === 'avatar') poner(this.lienzo, 0, 0, W, H);
    else if (modo === 'lado') {
      if (W >= H) { poner(video, 0, 0, W / 2, H); poner(this.lienzo, W / 2, 0, W / 2, H); g.fillStyle = '#FF7A1A'; g.fillRect(W / 2 - 2, 0, 4, H); }
      else { poner(video, 0, 0, W, H / 2); poner(this.lienzo, 0, H / 2, W, H / 2); g.fillStyle = '#FF7A1A'; g.fillRect(0, H / 2 - 2, W, 4); }
    }
    g.restore();
  }
}
