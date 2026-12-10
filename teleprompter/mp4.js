/* APUNTADOR · MP4 (H.264 + AAC) a partir de los pedazos que sacan VideoEncoder y AudioEncoder (WebCodecs).
   Arma un .mp4 normal con el índice («moov») al principio para que Instagram/WhatsApp lo abran rápido.
   Cada muestra va en su propio «chunk» (stsc de una sola entrada): simple y válido. */
const te = new TextEncoder();
function u32(n){ return [(n >>> 24) & 255, (n >>> 16) & 255, (n >>> 8) & 255, n & 255]; }
function u16(n){ return [(n >>> 8) & 255, n & 255]; }
function caja(tipo, ...partes){
  const datos = partes.map((p) => p instanceof Uint8Array ? p : Uint8Array.from(p));
  const tam = 8 + datos.reduce((s, d) => s + d.length, 0), out = new Uint8Array(tam);
  out.set(u32(tam), 0); out.set(te.encode(tipo), 4); let o = 8; for(const d of datos){ out.set(d, o); o += d.length; }
  return out;
}
const llena = (tipo, ver, flags, ...p) => caja(tipo, [ver, (flags >> 16) & 255, (flags >> 8) & 255, flags & 255], ...p);
const MATRIZ = [0x00010000, 0, 0, 0, 0x00010000, 0, 0, 0, 0x40000000].flatMap(u32);
const ceros = (n) => new Array(n).fill(0);

/* v = { muestras: [{ datos: Uint8Array, t: µs, clave }], desc: avcC, w, h }   a = { muestras: [...], desc: AudioSpecificConfig, tasa, canales } */
export function armarMp4(v, a){
  const ESC_V = 90000;
  const dv = v.muestras.map((m, i, arr) => { const sig = arr[i + 1]; return Math.max(1, Math.round(((sig ? sig.t : m.t + 33333) - m.t) * ESC_V / 1e6)); });
  const durV = dv.reduce((s, x) => s + x, 0), durA = a ? a.muestras.length * 1024 : 0;
  const durMs = Math.max(Math.round(durV / ESC_V * 1000), a ? Math.round(durA / a.tasa * 1000) : 0);
  const stts = (ds) => { const runs = []; for(const d of ds){ const u = runs.at(-1); if(u && u[1] === d) u[0]++; else runs.push([1, d]); }
    return llena('stts', 0, 0, u32(runs.length), runs.flatMap(([n, d]) => [...u32(n), ...u32(d)])); };
  const tabla = (muestras, offs) => [
    llena('stsz', 0, 0, u32(0), u32(muestras.length), muestras.flatMap((m) => u32(m.datos.length))),
    llena('stsc', 0, 0, u32(1), u32(1), u32(1), u32(1)),
    llena('stco', 0, 0, u32(offs.length), offs.flatMap(u32)),
  ];
  const pista = (id, tipo, escala, dur, durMov, stsd, extra, muestras, offs, ds) => caja('trak',
    llena('tkhd', 0, 3, ceros(8), u32(id), ceros(4), u32(durMov), ceros(8), u16(0), u16(0), u16(tipo === 'soun' ? 0x0100 : 0), ceros(2), MATRIZ,
      u32(tipo === 'vide' ? v.w << 16 : 0), u32(tipo === 'vide' ? v.h << 16 : 0)),
    caja('mdia',
      llena('mdhd', 0, 0, ceros(8), u32(escala), u32(dur), u16(0x55c4), u16(0)),
      llena('hdlr', 0, 0, ceros(4), te.encode(tipo), ceros(12), te.encode(tipo === 'vide' ? 'Apuntador video\0' : 'Apuntador audio\0')),
      caja('minf', tipo === 'vide' ? llena('vmhd', 0, 1, ceros(8)) : llena('smhd', 0, 0, ceros(4)),
        caja('dinf', llena('dref', 0, 0, u32(1), llena('url ', 0, 1))),
        caja('stbl', stsd, stts(ds), ...extra, ...tabla(muestras, offs)))));
  const avc1 = caja('avc1', ceros(6), u16(1), ceros(16), u16(v.w), u16(v.h), u32(0x00480000), u32(0x00480000), ceros(4), u16(1), ceros(32), u16(0x18), u16(0xffff), caja('avcC', v.desc));
  const esds = () => { const asc = Array.from(a.desc);
    const dec = [0x04, 13 + 2 + asc.length, 0x40, 0x15, 0, 0, 0, ...u32(128000), ...u32(128000), 0x05, asc.length, ...asc];
    const es = [0x03, 3 + dec.length + 3, 0, 0, 0, ...dec, 0x06, 1, 2];
    return llena('esds', 0, 0, es); };
  const mp4a = a ? caja('mp4a', ceros(6), u16(1), ceros(8), u16(a.canales), u16(16), ceros(4), u32(a.tasa << 16), esds()) : null;
  const claves = v.muestras.map((m, i) => m.clave ? i + 1 : 0).filter(Boolean);
  const moov = (offV, offA) => caja('moov',
    llena('mvhd', 0, 0, ceros(8), u32(1000), u32(durMs), u32(0x00010000), u16(0x0100), ceros(10), MATRIZ, ceros(24), u32(a ? 3 : 2)),
    pista(1, 'vide', ESC_V, durV, durMs, llena('stsd', 0, 0, u32(1), avc1), [llena('stss', 0, 0, u32(claves.length), claves.flatMap(u32))], v.muestras, offV, dv),
    ...(a ? [pista(2, 'soun', a.tasa, durA, durMs, llena('stsd', 0, 0, u32(1), mp4a), [], a.muestras, offA, a.muestras.map(() => 1024))] : []));
  const ftyp = caja('ftyp', te.encode('isom'), u32(512), te.encode('isomiso2avc1mp41'));
  /* primero se mide el moov (su tamaño no depende de los números), luego se ponen los lugares reales */
  const nV = v.muestras.length, nA = a ? a.muestras.length : 0;
  const tamMoov = moov(new Array(nV).fill(0), new Array(nA).fill(0)).length;
  let o = ftyp.length + tamMoov + 8; const offV = [], offA = [];
  for(const m of v.muestras){ offV.push(o); o += m.datos.length; }
  if(a) for(const m of a.muestras){ offA.push(o); o += m.datos.length; }
  const mdatTam = o - ftyp.length - tamMoov;
  const partes = [ftyp, moov(offV, offA), Uint8Array.from(u32(mdatTam)), te.encode('mdat'), ...v.muestras.map((m) => m.datos), ...(a ? a.muestras.map((m) => m.datos) : [])];
  return new Blob(partes, { type: 'video/mp4' });
}
