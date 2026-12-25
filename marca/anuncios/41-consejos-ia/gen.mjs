import fs from 'fs';
const K = fs.readFileSync(new URL('../../../.llaves/grupaz.txt', import.meta.url),'utf8').trim();
const SIS = 'Eres un asistente útil. Contesta en español de México.';
const DATOS = 'Precios de Grupo Mazi: Página para negocio local: $2,000, $6,500 o $12,000 según el paquete. Mantenimiento mensual: $450, $650 o $2,500. WhatsApp 442 883 3786. Trabajamos en Querétaro.';
const P = [
 ['contexto','malo',[ 'Escribe un anuncio para mi negocio.' ]],
 ['contexto','bueno',[ 'Tengo Grupo Mazi: hacemos páginas web para negocios locales en Querétaro. Escribe un anuncio corto para dueños de taquerías y barberías que todavía no tienen página. Tono cercano, de tú.' ]],
 ['formato','malo',[ 'Dame ideas para publicar en redes.' ]],
 ['formato','bueno',[ 'Dame 3 ideas de publicación para Instagram de una agencia que hace páginas web. Cada una: un título de máximo 6 palabras y una frase final para que escriban por WhatsApp. Sin emojis. Sólo la lista.' ]],
 ['ejemplo','malo',[ 'Contesta a un cliente que pregunta si hacemos páginas.' ]],
 ['ejemplo','bueno',[ 'Contesta igual de corto y con este estilo.\nEjemplo de pregunta: ¿hacen logos?\nEjemplo de respuesta: Claro que sí. Te mando ejemplos por aquí y lo platicamos.\nPregunta: ¿hacen páginas web?\nRespuesta:' ]],
 ['datos','malo',[ '¿Cuánto cuesta una página web con Grupo Mazi?' ]],
 ['datos','bueno',[ 'Usa sólo estos datos y no inventes nada; si algo no está, di que lo confirmamos por WhatsApp.\n'+DATOS+'\nPregunta de un cliente: ¿Cuánto cuesta una página web para mi taquería y cuánto el mantenimiento? Contesta en máximo 3 renglones.' ]],
 ['corrige','malo',[ 'Escribe el texto de bienvenida para la página de una barbería.' ]],
 ['corrige','bueno',[ 'Escribe el texto de bienvenida para la página de una barbería.', 'Más corto: máximo 2 frases, sin palabras rebuscadas y que suene a barrio de Querétaro.' ]],
];
const out = [];
for (const [tip, cual, pasos] of P) {
  const mensajes = []; let r;
  for (const p of pasos) {
    mensajes.push({ de:'tu', texto:p });
    const res = await fetch('https://sala.palomazi9111.workers.dev/api/sala/GRUPAZ/ia-texto', { method:'POST', headers:{'X-Llave':K,'content-type':'application/json'}, body: JSON.stringify({ mensajes, sistema: SIS, tope: 1200, motor:'gemini' }) });
    r = await res.json();
    const txt = r.texto || r.respuesta || r.txt || JSON.stringify(r).slice(0,300);
    mensajes.push({ de:'yo', texto: txt });
  }
  out.push({ tip, cual, mensajes, motor: r.motor || r.modelo || null });
  console.log('✓', tip, cual, (r.modelo||r.motor||''), String(mensajes.at(-1).texto).slice(0,80).replace(/\n/g,' '));
}
fs.writeFileSync('resultados.json', JSON.stringify(out, null, 1));
