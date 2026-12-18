// Da de alta (o actualiza) los «/comandos» del bot de rol en el servidor de
// Grupo Mazi. Se corre UNA vez desde la compu de Carlos, y otra cada que
// cambien los comandos:
//
//   $env:DISCORD_TOKEN = "<token del bot>"   # lo pega Carlos, no se guarda
//   $env:DISCORD_APP_ID = "<application id>"
//   node rol/registrar.mjs
//
// El token NO va en el código ni en el repo. Se lee del entorno y ya.
import { COMANDOS } from './src/comandos.js';

const SERVIDOR = '1583318381497421927'; // Grupo Mazi: en un servidor se ven al instante
const { DISCORD_TOKEN: token, DISCORD_APP_ID: app } = process.env;
if (!token || !app) {
  console.error('Faltan DISCORD_TOKEN y DISCORD_APP_ID en el entorno.');
  process.exit(1);
}

const r = await fetch(`https://discord.com/api/v10/applications/${app}/guilds/${SERVIDOR}/commands`, {
  method: 'PUT',
  headers: { Authorization: `Bot ${token}`, 'Content-Type': 'application/json' },
  body: JSON.stringify(COMANDOS),
});
const t = await r.text();
if (!r.ok) {
  console.error(`Discord dijo ${r.status}: ${t}`);
  process.exit(1);
}
console.log(`Listo: ${JSON.parse(t).length} comandos registrados en Grupo Mazi.`);
