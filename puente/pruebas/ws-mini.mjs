// Un servidor WebSocket mínimo (sólo para pruebas): texto, ping y cierre. Sin dependencias.
import { createHash } from 'node:crypto';
export function aceptar(req, socket){
  const k = req.headers['sec-websocket-key'];
  const acc = createHash('sha1').update(k + '258EAFA5-E914-47DA-95CA-C5AB0DC85B11').digest('base64');
  socket.write(`HTTP/1.1 101 Switching Protocols\r\nUpgrade: websocket\r\nConnection: Upgrade\r\nSec-WebSocket-Accept: ${acc}\r\n\r\n`);
  const ws = { abierto: true, alMensaje: null, alCerrar: null,
    send(t){ if(!ws.abierto) return; const b = Buffer.from(String(t)); let h;
      if(b.length < 126) h = Buffer.from([0x81, b.length]);
      else if(b.length < 65536){ h = Buffer.alloc(4); h[0] = 0x81; h[1] = 126; h.writeUInt16BE(b.length, 2); }
      else { h = Buffer.alloc(10); h[0] = 0x81; h[1] = 127; h.writeBigUInt64BE(BigInt(b.length), 2); }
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
      if(op === 1 && fin) ws.alMensaje?.(p.toString());
      else if(op === 1) partes = [p];
      else if(op === 0 && partes){ partes.push(p); if(fin){ const t = Buffer.concat(partes).toString(); partes = null; ws.alMensaje?.(t); } }
      else if(op === 8){ ws.close(); return; }
      else if(op === 9){ socket.write(Buffer.concat([Buffer.from([0x8A, p.length]), p])); }
    }
  });
  socket.on('close', () => { if(ws.abierto){ ws.abierto = false; ws.alCerrar?.(); } });
  socket.on('error', () => {});
  return ws;
}
