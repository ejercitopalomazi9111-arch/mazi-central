/* ══════════════════════════════════════════════════════════════════════════
   SENSORES (preparado para SlimeVR y parecidos)
   ──────────────────────────────────────────────────────────────────────────
   Hoy todo sale de la cámara. Cuando haya sensores en el cuerpo (SlimeVR, o cualquier rastreador que dé el giro
   de cada hueso), sus giros MANDAN sobre lo que adivina la cámara en esos huesos: la cámara sigue poniendo al
   avatar en su lugar y lo que no tenga sensor.
   Un navegador no puede oír UDP (que es como SlimeVR manda VMC/OSC), así que se conecta por WebSocket a un
   puentecito en la compu o en la red local. El puente manda, unas 60 veces por segundo, un JSON así:
     { "huesos": { "hips": [x, y, z, w], "lUpperLeg": [x, y, z, w], "lLowerLeg": [...], ... } }
   Cada cuaternión es el giro del hueso EN EL MUNDO respecto a estar parado en reposo (mirando a la cámara,
   y arriba). Los nombres son los roles de cuerpo.js (hips, spine, chest, neck, head, l/rUpperArm, l/rLowerArm,
   l/rHand, l/rUpperLeg, l/rLowerLeg, l/rFoot). Los datos no salen de la red de la casa.
   SIN PROBAR CON SENSORES DE VERDAD: la prueba usa un puente de mentiras (pruebas/pruebas-sensores.mjs).
   ═════════════════════════════════════════════════════════════════════════ */
import * as THREE from 'three';

export class Sensores {
  constructor() { this.huesos = new Map(); this.ultimo = 0; this.ws = null; this.estado = 'apagado'; }
  conectar(url = 'ws://localhost:21111', alCambiar = () => {}) {
    this.cerrar(); this.estado = 'conectando'; alCambiar(this.estado);
    let ws; try { ws = new WebSocket(url); } catch { this.estado = 'error'; alCambiar(this.estado); return; }
    this.ws = ws;
    ws.onopen = () => { this.estado = 'conectado'; alCambiar(this.estado); };
    ws.onclose = () => { if (this.ws === ws) { this.estado = 'apagado'; alCambiar(this.estado); } };
    ws.onerror = () => { this.estado = 'error'; alCambiar(this.estado); };
    ws.onmessage = (e) => { try { const d = JSON.parse(e.data); for (const [rol, q] of Object.entries(d.huesos || {}))
      if (Array.isArray(q) && q.length === 4 && q.every(Number.isFinite)) this.huesos.set(rol, new THREE.Quaternion(...q).normalize());
      this.ultimo = performance.now(); } catch {} };
  }
  /** Los giros vigentes (si llegaron hace menos de 300 ms), o null. */
  vigentes() { return this.huesos.size && performance.now() - this.ultimo < 300 ? this.huesos : null; }
  cerrar() { try { this.ws?.close(); } catch {} this.ws = null; this.huesos.clear(); }
}
