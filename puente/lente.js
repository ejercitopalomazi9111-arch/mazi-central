/* PUENTE · el visor: la imagen de la PC en las dos mitades de la pantalla, con la corrección de lente de un visor tipo
   Cardboard (barril: las lentes estiran la orilla, aquí se encoge para que se vea derecha).
   En VRChat VR (12 dic, `sbs`) la imagen de SteamVR ya trae un ojo en cada mitad y cada ojo toma la suya; en los
   demás modos es la MISMA imagen en los dos ojos.
   WebGL 1 con la textura del <video>; si WebGL no está, se pinta con 2D sin lente. */
const VS = `attribute vec2 p; varying vec2 uv; void main(){ uv = p * .5 + .5; gl_Position = vec4(p, 0., 1.); }`;
const FS = `precision mediump float;
varying vec2 uv; uniform sampler2D tex; uniform vec2 centro; uniform float k1, k2, escala, aspOjo, aspVid, mitad, tanV; uniform bool lente, sbs, llenar, repro; uniform mat3 giro;
void main(){
  vec2 q = uv - centro; q.x *= aspOjo;
  float r2 = dot(q, q);
  if(lente) q *= 1. + k1 * r2 + k2 * r2 * r2;
  q /= escala;
  /* la imagen (16:9) cabe a lo ancho del ojo; con «llenar» (VRChat VR, como Mazi VR) cada ojo de SteamVR llena su mitad */
  vec2 t;
  if(llenar){
    /* REPROYECCIÓN (12 dic, «esto marea»): la imagen de la PC llega tarde (red + SteamVR + video). Cada pixel se vuelve el rayo
       que ves AHORA y se busca en el cuadro tal como lo dibujó la PC con la cabeza de hace un momento: girar la cabeza responde
       al instante, como en Mazi VR. q va en unidades del alto del ojo; el alto entero es el campo vertical (2·tanV) */
    if(repro){
      vec3 d = giro * vec3(q.x * 2. * tanV, q.y * 2. * tanV, -1.);
      if(d.z > -.01){ gl_FragColor = vec4(0., 0., 0., 1.); return; }
      q = d.xy / (-d.z) / (2. * tanV);
    }
    /* el ojo de SteamVR con SU proporción (alto completo), aunque la ventana no tenga la forma exacta del teléfono */
    t = vec2(q.x / aspVid, q.y) + .5;
  } else t = vec2(q.x / aspOjo, q.y * aspVid / aspOjo) + .5;
  if(t.x < 0. || t.x > 1. || t.y < 0. || t.y > 1.){ gl_FragColor = vec4(0., 0., 0., 1.); return; }
  /* VRChat VR: la imagen ya trae los dos ojos (izquierdo | derecho); cada ojo toma su mitad */
  if(sbs) t.x = (t.x + mitad) * .5;
  gl_FragColor = texture2D(tex, vec2(t.x, 1. - t.y));
}`;
export function crearLente(lienzo, video){
  const dpr = Math.min(devicePixelRatio || 1, 2);
  const gl = lienzo.getContext('webgl', { antialias: false, alpha: false, preserveDrawingBuffer: false });
  if(!gl) return crear2D(lienzo, video, dpr);
  const sh = (tipo, src) => { const s = gl.createShader(tipo); gl.shaderSource(s, src); gl.compileShader(s); return s; };
  const pr = gl.createProgram(); gl.attachShader(pr, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, FS)); gl.linkProgram(pr); gl.useProgram(pr);
  const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
  const ap = gl.getAttribLocation(pr, 'p'); gl.enableVertexAttribArray(ap); gl.vertexAttribPointer(ap, 2, gl.FLOAT, false, 0, 0);
  const tex = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, tex);
  for(const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
  const U = (n) => gl.getUniformLocation(pr, n);
  const u = { centro: U('centro'), k1: U('k1'), k2: U('k2'), escala: U('escala'), aspOjo: U('aspOjo'), aspVid: U('aspVid'), lente: U('lente'), sbs: U('sbs'), mitad: U('mitad'), llenar: U('llenar'), repro: U('repro'), giro: U('giro'), tanV: U('tanV') };
  let w = 0, h = 0, cuadros = 0;
  return {
    get cuadros(){ return cuadros; },
    /* unOjo (Carlos, 10 dic): VR sin visor, una sola vista a toda la pantalla (sin lente ni separación) */
    /* VRChat VR (12 dic): `llenar`, `k1`, `k2` y `escala` con los valores de Mazi VR (el mismo visor que ya le queda a Carlos) */
    pintar({ sep = 0, zoom = 1, lente = true, unOjo = false, sbs = false, llenar = false, k1 = .22, k2 = .24, escala = null, giro = null, tanV = .9657 } = {}){
      const W = Math.round(lienzo.clientWidth * dpr), H = Math.round(lienzo.clientHeight * dpr);
      if(W !== w || H !== h){ w = lienzo.width = W; h = lienzo.height = H; }  /* sólo si cambia: asignar width BORRA el lienzo */
      gl.clearColor(0, 0, 0, 1); gl.clear(gl.COLOR_BUFFER_BIT);
      if(video.readyState < 2 || !video.videoWidth) return;
      gl.bindTexture(gl.TEXTURE_2D, tex);
      try{ gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, video); }catch{ return; }
      const n = unOjo ? 1 : 2, aspOjo = (w / n) / h, aspVid = video.videoWidth / (sbs ? 2 : 1) / video.videoHeight;
      gl.uniform1i(u.sbs, sbs ? 1 : 0);
      gl.uniform1f(u.k1, k1); gl.uniform1f(u.k2, k2); gl.uniform1f(u.escala, escala ?? zoom * .92); gl.uniform1i(u.llenar, llenar ? 1 : 0);
      gl.uniform1i(u.repro, giro ? 1 : 0); gl.uniform1f(u.tanV, tanV); if(giro) gl.uniformMatrix3fv(u.giro, false, giro);
      gl.uniform1f(u.aspOjo, aspOjo); gl.uniform1f(u.aspVid, aspVid); gl.uniform1i(u.lente, lente && !unOjo ? 1 : 0);
      for(let ojo = 0; ojo < n; ojo++){
        gl.viewport(ojo * w / n, 0, w / n, h);
        /* «separación» acerca o aleja el centro de cada ojo para que cuadre con las lentes del visor */
        gl.uniform2f(u.centro, unOjo ? .5 : .5 + (ojo ? -sep : sep), .5);
        gl.uniform1f(u.mitad, unOjo ? 0 : ojo);
        gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      }
      cuadros++;
    },
  };
}
function crear2D(lienzo, video, dpr){
  const c = lienzo.getContext('2d'); let cuadros = 0;
  return {
    get cuadros(){ return cuadros; },
    pintar({ sep = 0, zoom = 1, unOjo = false, sbs = false } = {}){
      const W = Math.round(lienzo.clientWidth * dpr), H = Math.round(lienzo.clientHeight * dpr);
      if(lienzo.width !== W || lienzo.height !== H){ lienzo.width = W; lienzo.height = H; }
      c.fillStyle = '#000'; c.fillRect(0, 0, W, H);
      if(video.readyState < 2 || !video.videoWidth) return;
      const n = unOjo ? 1 : 2, sw = video.videoWidth / (sbs ? 2 : 1), ow = W / n, vw = Math.min(ow * .92 * zoom, H * .96 * zoom * sw / video.videoHeight), vh = vw * video.videoHeight / sw;
      for(let ojo = 0; ojo < n; ojo++){ const cx = ojo * ow + ow / 2 + (unOjo ? 0 : (ojo ? -sep : sep) * ow), sx = sbs && !unOjo ? ojo * sw : 0;
        c.drawImage(video, sx, 0, sw, video.videoHeight, cx - vw / 2, (H - vh) / 2, vw, vh); }
      cuadros++;
    },
  };
}
