// Un servidor WebSocket mínimo (sólo para pruebas): texto, ping y cierre. Sin dependencias.
import { createHash } from 'node:crypto';
export function aceptar(req, socket){
  const k = req.headers['sec-websocket-key'];
  const acc = createHash('sha1').update(k + '258EAFA5-E914-47DA-95CA-C5AB0DC85B11').digest('base64');
  socket.write(`HTTP/1.1 101 Switching Protocols\r\nUpgrade: websocket\r\nConnection: Upgrade\r\nSec-WebSocket-Accept: ${acc}\r\n\r\n`);
  const ws = { abierto: true, alMensaje: null, alCerrar: null,
    send(t){ if(!ws.abierto) return; const bin = Buffer.isBuffer(t), b = bin ? t : Buffer.from(String(t)), op = bin ? 0x82 : 0x81; let h;
      if(b.length < 126) h = Buffer.from([op, b.length]);
      else if(b.length < 65536){ h = Buffer.alloc(4); h[0] = op; h[1] = 126; h.writeUInt16BE(b.length, 2); }
      else { h = Buffer.alloc(10); h[0] = op; h[1] = 127; h.writeBigUInt64BE(BigInt(b.length), 2); }
      socket.write(Buffer.concat([h, b])); },
    close(code = 1000){ if(!ws.abierto) return; ws.abierto = false; const b = Buffer.alloc(2); b.writeUInt16BE(code); try{ socket.end(Buffer.concat([Buffer.from([0x88, 2]), b])); }catch{} ws.alCerrar?.(); } };
  let buf = Buffer.alloc(0), partes = null;   /* un mensaje grande puede llegar en varios marcos (op 0 = continuación) */
  socket.on('data', (d) => {
    buf = Buffer.concat([buf, d]);
    for(;;){
      if(buf.length < 2) return;
      const op = buf[0] & 15, bFin = (buf[0] & 0x80) !== 0; let len = buf[1] & 127, off = 2;
      if(len === 126){ if(buf.length < 4) return; len = buf.readUInt16BE(2); off = 4; }
      else if(len === 127){ if(buf.length < 10) return; len = Number(buf.readBigUInt64BE(2)); off = 10; }
      const mask = buf[1] & 128; const m = mask ? buf.subarray(off, off + 4) : null; if(mask) off += 4;
      if(buf.length < off + len) return;
      const p = Buffer.from(buf.subarray(off, off + len)); if(m) for(let i = 0; i < p.length; i++) p[i] ^= m[i & 3];
      buf = buf.subarray(off + len);
      const fin = bFin;
      /* texto (1) o binario (2), entero o en varios marcos (0 = continuación) */
      if((op === 1 || op === 2) && fin) ws.alMensaje?.(op === 2 ? p : p.toString());
      else if(op === 1 || op === 2){ partes = [p]; partes.bin = op === 2; }
      else if(op === 0 && partes){ partes.push(p); if(fin){ const t = Buffer.concat(partes), bin = partes.bin; partes = null; ws.alMensaje?.(bin ? t : t.toString()); } }
      else if(op === 8){ ws.close(); return; }
      else if(op === 9){ socket.write(Buffer.concat([Buffer.from([0x8A, p.length]), p])); }
    }
  });
  socket.on('close', () => { if(ws.abierto){ ws.abierto = false; ws.alCerrar?.(); } });
  socket.on('error', () => {});
  return ws;
}
