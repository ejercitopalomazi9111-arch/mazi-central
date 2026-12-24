/* LO QUE SE VE: el «live» (tu cámara en una esquina con EN VIVO, espectadores y el chat que nunca para), el escáner
   que te sigue la cara antes de cada clip, los clips que se asoman desde una orilla, y los gags: una mano que te
   hace «pat pat» y un bate que hace «bonk». Nada se puede tocar en el escritorio: los clics pasan de largo.
   Si «Guardar» está prendido, cada clip mostrado se graba (video + audio) y se guardan los últimos 15. */
import { pintarClip } from './editor.js';
import { comentario, usuario, colorUsuario, azar, uno, gag } from './memes.js';
import { FondoVivo } from './fondo.js';
import { nuevoAccesorio, pintarAccesorio } from './cara.js';

const ARTE = new URL('../arte/', import.meta.url).href;
/* el logo de Grupo Mazi (la paloma viva que levita) para el «vuelvo» y los créditos */
const PALOMA = new URL('../../marca/paloma-2026/', import.meta.url).href;
let svgPaloma = null;
async function paloma(caja) { try { const { crearPaloma } = await import(PALOMA + 'vivo.js'); svgPaloma ||= fetch(PALOMA + 'logo-transparente.svg').then((r) => r.text()); return await crearPaloma(caja, { puntero: false, svg: await svgPaloma }); } catch { const im = new Image(); im.src = PALOMA + 'logo-transparente.svg'; im.alt = ''; im.style.width = '100%'; caja.appendChild(im); return null; } }
const ESTILO = `
.p-carta{position:fixed;z-index:5;pointer-events:none;will-change:transform;filter:drop-shadow(0 14px 30px rgba(0,0,0,.45))}
.p-marco{background:#fff;padding:7px;border-radius:18px;transform-origin:50% 50%}
.p-marco canvas{display:block;border-radius:12px;width:100%;height:auto}
.p-vivo{position:fixed;left:18px;bottom:84px;z-index:4;pointer-events:none;display:flex;align-items:flex-end;gap:12px;font-family:"Segoe UI",Arial,sans-serif}
.p-vivo.croma .p-cam{background:transparent} .p-vivo.sinmarco .p-cam{background:transparent;border:0;border-radius:0;box-shadow:none;overflow:visible} .p-vivo.sinmarco .p-cam canvas{filter:drop-shadow(0 10px 18px rgba(0,0,0,.45));-webkit-mask-image:linear-gradient(180deg,#000 80%,transparent);mask-image:linear-gradient(180deg,#000 80%,transparent)} .p-cam{position:relative;width:240px;border-radius:16px;overflow:hidden;background:#000;box-shadow:0 10px 28px rgba(0,0,0,.5);border:3px solid #fff}
.p-cam canvas{display:block;width:100%;height:auto}
.p-badge{position:absolute;left:8px;top:8px;display:flex;gap:6px;font:800 12px "Segoe UI",Arial,sans-serif}
.p-badge span{padding:3px 7px;border-radius:6px;color:#fff;background:rgba(0,0,0,.6)}
.p-badge .rojo{background:#e8112d}
.p-sub{position:absolute;left:6px;right:6px;bottom:6px;max-height:46%;overflow:hidden;display:flex;flex-direction:column;justify-content:flex-end;font:700 14px/1.25 "Segoe UI",Arial,sans-serif;color:#fff;text-align:center;text-shadow:0 1px 3px #000,0 0 2px #000}
.p-sub:empty{display:none}
.p-subs{position:fixed;left:0;right:0;bottom:14px;z-index:9;pointer-events:none;display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:28px;padding:0 4vw;
  font:700 clamp(16px,2.1vw,26px)/1.3 "Segoe UI",Arial,sans-serif;color:#fff;text-shadow:0 2px 4px #000,0 0 3px #000,0 0 1px #000}
.p-subs.vacia{display:none}
.p-subs.solo{grid-template-columns:minmax(0,1fr);padding:0 12vw} .p-subs.solo .en{display:none}
.p-subs>div{text-align:center;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden;align-self:end}
.p-subs .en{color:#fff6c9}
.p-subs .prov{color:#d8d2e6;font-style:italic}
.p-sub .prov{color:#d8d2e6;font-style:italic;background:rgba(0,0,0,.45)}
.p-sub span{background:rgba(0,0,0,.62);padding:2px 6px;border-radius:5px;-webkit-box-decoration-break:clone;box-decoration-break:clone}
.p-col{display:flex;flex-direction:column;gap:6px;justify-content:flex-end}
.p-aviso{align-self:flex-start;font:700 11px "Segoe UI",Arial,sans-serif;color:#E9DDFB;background:rgba(23,10,38,.82);border:1px solid rgba(172,39,255,.55);border-radius:8px;padding:3px 8px;letter-spacing:.02em}
.p-chat{width:290px;display:flex;flex-direction:column;gap:5px;max-height:300px;overflow:hidden;justify-content:flex-end}
/* LAS BURBUJAS (Carlos, 17 dic: «dales otro estilo más tipo Mazi, igual a mi cámara»): el mismo canto blanco de la cámara,
   cara con luz arriba, canto oscuro abajo como los botones de la casa, y entran con un rebote corto */
.p-msg{font:700 14px/1.28 "Segoe UI","Yu Gothic UI","Malgun Gothic",Arial,sans-serif;color:#fff;overflow-wrap:anywhere;padding:6px 11px 7px;border-radius:14px;border:2px solid #fff;
  background:linear-gradient(180deg,rgba(52,42,70,.96),rgba(22,17,32,.96));box-shadow:inset 0 1px 0 rgba(255,255,255,.22),0 4px 0 rgba(0,0,0,.55),0 10px 22px rgba(0,0,0,.35);transform-origin:0 100%}
.p-msg{background:linear-gradient(180deg,color-mix(in srgb,var(--c,#6a5a8a) 26%,rgba(52,42,70,.96)),rgba(22,17,32,.96));position:relative;overflow:hidden;flex-shrink:0}
.p-msg .cmd{display:inline-block;padding:0 7px;border-radius:6px;background:linear-gradient(180deg,#FFE27A,#E0A100);color:#2a1a00;font:900 12px "Segoe UI",Arial,sans-serif;box-shadow:0 2px 0 #6b4a00;margin-right:2px}
.p-msg img.emo{width:22px;height:22px;vertical-align:-5px;margin-right:2px}
.p-msg .men{display:inline-block;padding:0 6px;border-radius:999px;background:rgba(172,39,255,.35);color:#fff;box-shadow:inset 0 0 0 1px rgba(199,125,255,.7);margin:0 1px}
/* un destello de luz que cruza la burbuja de la gente de verdad y del top */
.p-msg.brillo::after{content:'';position:absolute;inset:0;background:linear-gradient(105deg,transparent 30%,rgba(255,255,255,.35) 48%,transparent 66%);transform:translateX(-120%);animation:pMsgBrillo 1.1s .35s ease-out 1;pointer-events:none}
@keyframes pMsgBrillo{to{transform:translateX(120%)}}
.p-chat .p-msg:nth-last-child(n+6){opacity:.72} .p-chat .p-msg:nth-last-child(n+7){opacity:.5}
.p-msg .red{display:inline-grid;place-items:center;width:19px;height:19px;border-radius:50%;margin-right:6px;vertical-align:-4px;box-shadow:0 2px 0 rgba(0,0,0,.45)}
.p-msg .red img{width:11px;height:11px;display:block}
.p-msg .red.porra{background:#2a2333} .p-msg .red.porra img{width:15px;height:15px}
.p-msg b{margin-right:6px}
.p-msg .ins{display:inline-block;font:800 9.5px "Segoe UI",Arial,sans-serif;padding:1px 5px;border-radius:4px;margin-right:5px;background:#6b46ff;color:#fff;vertical-align:1px}
.p-msg.mod{border-color:#3ddc84;background:linear-gradient(180deg,rgba(24,70,50,.96),rgba(10,36,26,.96))} .p-msg.mod .ins{background:#1fa855} .p-msg.sis{border-color:#ffd23f;background:linear-gradient(180deg,rgba(84,52,150,.96),rgba(46,24,100,.96));color:#f4edff}
.p-msg.real{border-color:#ffd23f}
/* el trato especial: el top de donadores en dorado que brilla, los subs en morado de la casa */
.p-msg.vip-top{border-color:#FFE27A;background:linear-gradient(180deg,rgba(92,64,8,.97),rgba(46,28,4,.97));box-shadow:0 0 0 2px rgba(255,210,63,.35),0 0 16px rgba(255,210,63,.45),0 4px 0 #6b4a00}
.p-msg.vip-top .ins{background:linear-gradient(180deg,#FFE27A,#E0A100);color:#2a1a00}
.p-msg.vip-1{animation:pVipBrilla 2.4s ease-in-out infinite} @keyframes pVipBrilla{50%{box-shadow:0 0 0 2px rgba(255,226,122,.7),0 0 26px rgba(255,210,63,.75),0 4px 0 #6b4a00}}
.p-msg.vip-sub{border-color:#C77DFF;background:linear-gradient(180deg,rgba(76,24,128,.97),rgba(36,10,64,.97));box-shadow:0 0 14px rgba(172,39,255,.45),0 4px 0 #2a0a4a}
.p-msg.vip-sub .ins{background:linear-gradient(180deg,#C77DFF,#7B1FE0)}
.p-msg.borrado{color:#8c84a3;font-style:italic} .p-msg.borrado i{display:none}
.p-encuesta{width:290px;background:linear-gradient(180deg,#2c1846,#170A26);border:3px solid #fff;border-radius:16px;padding:10px 12px;color:#fff;font:700 13px "Segoe UI",Arial,sans-serif;box-shadow:inset 0 1px 0 rgba(255,255,255,.18),0 5px 0 #0b0414,0 14px 28px rgba(0,0,0,.4)}
.p-encuesta .q{font-size:14px;margin:2px 0 8px} .p-encuesta .t{font-size:11px;color:#C77DFF;display:flex;justify-content:space-between;font-weight:900;letter-spacing:.06em}
.p-encuesta .op{position:relative;margin-top:5px;padding:5px 8px;border-radius:7px;background:rgba(255,255,255,.08);overflow:hidden}
.p-encuesta .op span{position:relative} .p-encuesta .op u{position:absolute;left:0;top:0;bottom:0;background:linear-gradient(90deg,#7B1FE0,#AC27FF);opacity:.8;text-decoration:none;transition:width .6s ease-out}
.p-msg img.stk{display:block;width:56px;height:56px;margin-top:3px}
.p-alertaw{position:fixed;left:50%;top:14px;z-index:9;transform:translateX(-50%);pointer-events:none;display:flex;flex-direction:column;align-items:center}
.p-alertaw .p-chica{width:220px;height:auto;margin-bottom:-44px;filter:drop-shadow(0 6px 10px rgba(0,0,0,.45));transform-origin:50% 100%;animation:pChicaBota 1.6s ease-in-out infinite}
.p-alertaw.chico .p-chica{display:none} .p-alertaw.chico{top:74px}
@keyframes pChicaBota{0%,100%{transform:translateY(0) rotate(-2deg)}50%{transform:translateY(-7px) rotate(2deg)}}
.p-palomita{position:fixed;width:200px;z-index:8;pointer-events:none}
.p-laser{position:fixed;height:6px;z-index:10;pointer-events:none;transform-origin:0 50%;border-radius:6px;background:linear-gradient(90deg,rgba(172,39,255,0),var(--l) 18%,#fff 50%,var(--l) 82%,rgba(172,39,255,0));box-shadow:0 0 12px var(--l),0 0 28px var(--l)}
.p-anillo{position:fixed;z-index:10;width:40px;height:40px;margin:-20px 0 0 -20px;border-radius:50%;border:4px solid #fff;box-shadow:0 0 18px #AC27FF,inset 0 0 18px #AC27FF;pointer-events:none}
.p-destello{position:fixed;z-index:10;width:26px;height:26px;margin:-13px 0 0 -13px;background:#fff;clip-path:polygon(50% 0,60% 40%,100% 50%,60% 60%,50% 100%,40% 60%,0 50%,40% 40%);filter:drop-shadow(0 0 6px #C77DFF);pointer-events:none}
.p-alerta{--a1:#AC27FF;--a2:#6A12C9;--canto:#3d0a73;--tinta:#fff;position:relative;display:flex;align-items:center;gap:14px;padding:16px 24px 15px;border-radius:22px;border:3px solid #fff;
  background:linear-gradient(180deg,var(--a1),var(--a2));color:var(--tinta);box-shadow:inset 0 2px 0 rgba(255,255,255,.45),0 7px 0 var(--canto),0 22px 44px rgba(0,0,0,.45);font:900 22px/1.15 "Segoe UI",Arial,sans-serif;max-width:min(92vw,640px);pointer-events:none}
.p-alerta .etq{position:absolute;left:18px;top:-13px;font:900 11px "Segoe UI",Arial,sans-serif;letter-spacing:.08em;padding:4px 10px;border-radius:999px;background:#170A26;color:#fff;border:2px solid #fff}
.p-alerta img{width:62px;height:62px;filter:drop-shadow(0 4px 0 rgba(0,0,0,.25))} .p-alerta .tx b{display:block} .p-alerta small{display:block;font-weight:700;font-size:.7em;opacity:.95;margin-top:2px} .p-alerta i{display:block;font:italic 600 13px "Segoe UI",Arial,sans-serif;opacity:.8}
.p-alerta.t-seguir{--a1:#B4235A;--a2:#7E1735;--canto:#470c1e} .p-alerta.t-sub{--a1:#B857FF;--a2:#7B1FE0;--canto:#3d0a73}
.p-alerta.t-dinero,.p-alerta.t-pedido{--a1:#FFE27A;--a2:#F2B90F;--canto:#9C7400;--tinta:#1a1400} .p-alerta.t-regalo{--a1:#5FE0F2;--a2:#1A8FB8;--canto:#0E5F73} .p-alerta.t-canje{--a1:#FF9A3D;--a2:#E2661A;--canto:#8A3A08} .p-alerta.t-vip{--a1:#3a2208;--a2:#170A26;--canto:#6b4a00;--tinta:#FFE27A}
.p-alerta.vip{border-color:#FFE27A;animation:pVipAlerta 1.6s ease-in-out infinite} @keyframes pVipAlerta{50%{box-shadow:inset 0 2px 0 rgba(255,255,255,.45),0 7px 0 var(--canto),0 0 46px rgba(255,210,63,.8)}}
.p-alerta.vip .etq{background:linear-gradient(180deg,#FFE27A,#E0A100);color:#2a1a00;border-color:#fff}
.p-alerta.chico{font-size:17px;padding:11px 18px 10px;gap:10px} .p-alerta.chico img{width:40px;height:40px} .p-alerta.chico .etq{font-size:9.5px;top:-11px}
.p-chispa{position:fixed;z-index:8;width:10px;height:14px;border-radius:2px;pointer-events:none;will-change:transform}
.p-chispa.c-dinero{width:16px;height:16px;border-radius:50%;background:radial-gradient(circle at 35% 30%,#fff6c2,#FFD23F 45%,#B88600);box-shadow:inset 0 -2px 0 rgba(0,0,0,.2)}
.p-chispa.c-seguir{width:16px;height:14px;background:#ff4d7a;clip-path:path('M8 14 L1 6.5 A3.6 3.6 0 0 1 8 2.5 A3.6 3.6 0 0 1 15 6.5 Z')}
.p-raid{position:fixed;left:0;right:0;top:34%;z-index:10;display:flex;align-items:center;justify-content:center;gap:18px;padding:18px 10vw;pointer-events:none;color:#fff;
  background:linear-gradient(90deg,#E2661A,#FF8A1F 40%,#AC27FF);border-top:4px solid #fff;border-bottom:4px solid #fff;box-shadow:0 10px 0 #93420A,0 30px 60px rgba(0,0,0,.45)}
.p-raid i{font:900 clamp(22px,3vw,34px) Impact,"Arial Black",sans-serif;padding:4px 14px;background:#170A26;border-radius:10px;font-style:normal;letter-spacing:.06em}
.p-raid .chica{height:150px;margin:-60px 0 -30px;transform:skewX(12deg);filter:drop-shadow(0 6px 8px rgba(0,0,0,.4))} .p-raid b{font:900 clamp(26px,4.4vw,54px) Impact,"Arial Black",sans-serif;text-shadow:0 4px 0 rgba(0,0,0,.3)} .p-raid span{font:800 clamp(15px,2vw,22px) "Segoe UI",Arial,sans-serif}
.p-meme{position:fixed;z-index:8;max-width:min(34vw,420px);max-height:46vh;border:6px solid #fff;border-radius:14px;box-shadow:0 8px 0 #3d0a73,0 24px 50px rgba(0,0,0,.5);pointer-events:none;background:#111}
.p-muro{position:fixed;z-index:8;width:54px;height:54px;pointer-events:none}
.p-creditos{position:fixed;inset:0;z-index:12;background:radial-gradient(circle at 50% 30%,rgba(58,20,96,.94),rgba(11,4,20,.96));color:#fff;overflow:hidden;pointer-events:none;font:700 22px "Segoe UI",Arial,sans-serif;text-align:center}
.p-creditos .rollo{position:absolute;left:0;right:0;top:100%} .p-creditos h3{font-size:30px;color:#C77DFF;margin:44px 0 10px} .p-creditos p{margin:6px 0}
.p-apuntador{position:fixed;left:50%;top:12px;transform:translateX(-50%);z-index:7;width:min(760px,calc(100vw - 32px));padding:10px 16px;border-radius:14px;background:rgba(8,6,14,.82);color:#fff;font:700 24px/1.3 "Segoe UI",Arial,sans-serif;text-align:center;pointer-events:none}
.p-apuntador .dicho{opacity:.38} .p-apuntador .toca{color:#ffd23f;text-decoration:underline 3px} .p-apuntador .va{font-size:16px;opacity:.6;margin-top:4px}
.p-tren{position:fixed;left:50%;top:10px;transform:translateX(-50%);z-index:9;width:min(520px,calc(100vw - 24px));padding:8px 12px;border-radius:14px;border:3px solid #fff;background:linear-gradient(90deg,#7E1735,#AC27FF);color:#fff;font:900 14px "Segoe UI",Arial,sans-serif;box-shadow:0 5px 0 #3d0a73,0 14px 28px rgba(0,0,0,.4);pointer-events:none}
.p-tren .b{height:10px;border-radius:6px;background:rgba(0,0,0,.25);margin-top:5px;overflow:hidden} .p-tren .b u{display:block;height:100%;background:linear-gradient(90deg,#FFE27A,#FFD23F);transition:width .4s;text-decoration:none}
.p-brb{position:fixed;inset:0;z-index:11;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:min(12px,1.6vh);background:radial-gradient(circle at 50% 35%,#3a1460,#170A26 55%,#0b0414);color:#fff;text-align:center;padding:20px;pointer-events:none}
.p-brb .logo{width:min(150px,26vw,20vh);aspect-ratio:1;margin:0 auto} .p-creditos .logo{width:min(180px,30vw);aspect-ratio:1;margin:0 auto} .p-creditos .firma{margin-top:60px;color:#C77DFF;font-size:16px;letter-spacing:.08em}
.p-brb h2{font:900 clamp(26px,min(6.5vw,9vh),64px) "Arial Black",Impact,sans-serif;margin:0;letter-spacing:-.02em} .p-brb p{font:700 clamp(14px,min(2.4vw,3vh),22px) "Segoe UI",Arial,sans-serif;margin:0;opacity:.9} .p-brb .r{font:800 clamp(22px,min(5vw,6.5vh),44px) Consolas,monospace;color:#ffe14d}
.p-brb img{max-width:min(70vw,460px);max-height:30vh;border:5px solid #fff;border-radius:14px;box-shadow:0 8px 0 #3d0a73,0 24px 50px rgba(0,0,0,.5);object-fit:contain;background:#111}
.p-quien{position:absolute;left:16px;top:-11px;box-shadow:0 3px 8px rgba(0,0,0,.35);padding:3px 8px;border-radius:6px;background:rgba(0,0,0,.7);color:#fff;font:700 11px "Segoe UI",Arial,sans-serif;z-index:2}
.p-msg i{display:block;font:italic 600 11.5px "Segoe UI",Arial,sans-serif;color:#cfc6ea;margin-top:1px}
.p-vivo.completa{left:0;bottom:0;right:0;top:0;align-items:flex-end;padding:12px 12px 84px}
.p-vivo.completa .p-cam{position:fixed;inset:0;width:auto;border:0;border-radius:0;box-shadow:none;z-index:-1}
.p-vivo.completa .p-cam canvas{width:100%;height:100%}
.p-vivo.completa .p-badge{left:12px;top:12px}
.p-vivo.completa .p-sub{position:fixed;top:auto;bottom:22vh;left:8%;right:8%;max-height:24vh;font-size:22px}
/* Carlos, 17 dic: «el chat y la VTuber cubren media pantalla»: los dos más chicos, la VTuber pegada a la esquina,
   las burbujas más oscuras, y los subtítulos arriba, centrados y sólo en inglés (él habla en español) */
.p-vivo:not(.completa){left:0;bottom:0;gap:8px} .p-vivo.sinmarco .p-cam{width:160px} .p-vivo:not(.sinmarco):not(.completa) .p-cam{width:200px}
.p-vivo:not(.completa) .p-col{padding-bottom:8px} .p-chat{width:215px;max-height:220px;gap:4px}
.p-msg{font-size:12px;line-height:1.22;padding:4px 8px 5px;border-radius:10px;border-width:1.5px;background:linear-gradient(180deg,color-mix(in srgb,var(--c,#6a5a8a) 10%,rgba(14,11,20,.97)),rgba(8,6,12,.97))}
.p-msg i{font-size:10px} .p-msg .red{width:16px;height:16px;margin-right:4px} .p-msg img.emo{width:18px;height:18px} .p-msg img.stk{width:40px;height:40px}
.p-msg.mod{background:linear-gradient(180deg,rgba(10,34,24,.97),rgba(5,18,12,.97))} .p-msg.sis{background:linear-gradient(180deg,rgba(40,24,74,.97),rgba(20,10,44,.97))}
.p-subs{top:10px;bottom:auto;grid-template-columns:minmax(0,1fr);padding:0 14vw} .p-subs .es{display:none} .p-subs>div{align-self:start}
@media (max-width:640px){.p-vivo:not(.completa){flex-direction:column;align-items:flex-start}.p-chat,.p-encuesta{width:min(230px,calc(100vw - 36px))}.p-chat{max-height:30vh;gap:3px}.p-msg{font-size:11.5px;padding:4px 8px;border-radius:8px}.p-msg i{font-size:9.5px}.p-msg img.stk{width:38px;height:38px}.p-encuesta{font-size:11px;padding:7px 9px}}
.p-gag{position:fixed;z-index:7;pointer-events:none;will-change:transform}
.p-gagtxt{position:fixed;z-index:8;pointer-events:none;font:900 34px Impact,"Arial Black",sans-serif;color:#fff;-webkit-text-stroke:2px #000;paint-order:stroke;text-shadow:0 3px 0 #000;text-align:center}
.p-gagtxt i{display:block;font:italic 700 14px "Segoe UI",Arial,sans-serif;-webkit-text-stroke:0;text-shadow:0 1px 3px #000;color:#eee}
`;

/* quién se asoma en cada alerta (Pepper y Kiki, de David Revoy, CC BY 4.0: arte/chicas/CREDITOS.md) */
const CHICA = { seguir: ['pepper-abrazo', 'pepper-baile'], sub: ['kiki-1', 'kiki-4', 'pepper-baile'], dinero: ['kiki-alcancia', 'kiki-alcancia', 'kiki-4', 'kiki-3'], regalo: ['kiki-3', 'kiki-4', 'pepper-baile'], canje: ['kiki-2', 'pepper-hmm'], pedido: ['pepper-hmm', 'kiki-2'], raid: ['kiki-4', 'carrot-ninja'], vip: ['kiki-alcancia', 'pepper-baile', 'pepper-abrazo'] };
const LASER = ['#AC27FF', '#C77DFF', '#ff3d8b', '#22B8D6', '#FFD23F'];
/* LOS COMANDOS EN EL CHAT (Carlos, 17 dic: «veo mensajes de símbolos tipo código, un comando que no se traduce»):
   «!sorteo» sale como pastillita y al lado qué hizo, en español y en inglés */
const COMANDO_TXT = { sorteo: ['entró al sorteo', 'joined the raffle'], bonk: ['pidió un bonk', 'asked for a bonk'], pat: ['pidió palmaditas', 'asked for head pats'],
  cara: ['te cambió la cara', 'changed your face'], meme: ['pidió un meme', 'asked for a meme'], fuego: ['prendió el fondo en llamas', 'set the background on fire'],
  espacio: ['mandó el fondo al espacio', 'sent the background to space'], nada: ['borró el fondo', 'erased the background'], matrix: ['activó Matrix', 'activated Matrix'],
  fiesta: ['armó la fiesta', 'started a party'], cabeza: ['te puso de cabeza', 'flipped you upside down'], emojis: ['lanzó emojis', 'threw emojis'],
  agua: ['te mandó a tomar agua', 'told you to drink water'], clip: ['pidió un clip', 'asked for a clip'], creditos: ['pidió los créditos', 'asked for the credits'],
  puntos: ['preguntó sus puntos', 'checked their points'], comandos: ['pidió la lista de comandos', 'asked for the commands'], ayuda: ['pidió ayuda', 'asked for help'],
  top: ['pidió el top de puntos', 'asked for the points ranking'], donadores: ['pidió el top de donadores', 'asked for top donors'], vip: ['pidió el top de donadores', 'asked for top donors'],
  bots: ['preguntó quién es de verdad', 'asked who is real'], npc: ['preguntó quién es de verdad', 'asked who is real'], si: ['apostó que sí', 'bet yes'], 'sí': ['apostó que sí', 'bet yes'],
  no: ['apostó que no', 'bet no'], pedir: ['te hizo una petición', 'made you a request'] };
const EMOJI_ARCHIVO = (e) => [...e].map((c) => c.codePointAt(0)).filter((n) => n !== 0xfe0f).map((n) => n.toString(16)).join('-');
const ETIQUETA = { seguir: 'NUEVO SEGUIDOR', sub: 'SUSCRIPCIÓN', dinero: 'DONACIÓN', regalo: 'REGALO', canje: 'CANJE', pedido: 'PETICIÓN', raid: 'RAID', vip: 'VIP' };
const CONFETI = ['#AC27FF', '#C77DFF', '#FFD23F', '#7E1735', '#22B8D6', '#ffffff'];
/* las cuatro entradas (la salida la decide cada alerta) */
const ENTRADAS = {
  caer: [{ opacity: 0, transform: 'translateX(-50%) translateY(-140px) scale(.8)' }, { opacity: 1, transform: 'translateX(-50%) translateY(0) scale(1)' }],
  deslizar: [{ opacity: 0, transform: 'translateX(-120vw) rotate(-8deg)' }, { opacity: 1, transform: 'translateX(-50%) rotate(0)' }],
  girar: [{ opacity: 0, transform: 'translateX(-50%) perspective(700px) rotateY(95deg)' }, { opacity: 1, transform: 'translateX(-50%) perspective(700px) rotateY(0)' }],
  sello: [{ opacity: 0, transform: 'translateX(-50%) scale(2.4) rotate(-6deg)' }, { opacity: 1, transform: 'translateX(-50%) scale(.94) rotate(1deg)', offset: .6 }, { opacity: 1, transform: 'translateX(-50%) scale(1) rotate(0)' }],
};
export class Escena {
  constructor(raiz = document.body) {
    this.raiz = raiz; this.ocupado = false; this.volumen = .7; this.chat = true; this.guardar = true; this.vivo = true; this.audio = null;
    const st = document.createElement('style'); st.textContent = ESTILO; document.head.appendChild(st);
    new Image().src = ARTE + 'mano.svg';
    this.bate = Object.assign(new Image(), { src: ARTE + 'bate.png' });
  }
  ctx() { if (!this.audio) this.audio = new AudioContext(); return this.audio; }
  /** A dónde va el sonido: a las bocinas, o (Porra en el teléfono mandando a la compu, salida.js) a la transmisión. */
  destino() { return this.salidaAudio || this.ctx().destination; }

  /* ── EL LIVE: tu cámara, EN VIVO, espectadores y el chat ── */
  montarVivo(video, vigia, { completa = false } = {}) {
    /* la cámara se puede cambiar en caliente (la del teléfono): el lienzo lee siempre la de ahora */
    /* al volver a empezar: un clip que se quedó a medias al apagar no deja a Porra «ocupada» para siempre */
    if (this.apagada) this.ocupado = false;
    this.videoVivo = video; this.apagada = false;
    if (this.panel) return;
    const p = document.createElement('div'); p.className = 'p-vivo' + (completa ? ' completa' : '');
    p.innerHTML = '<div class="p-cam"><canvas></canvas><div class="p-badge"><span class="rojo">EN VIVO</span><span class="ver" hidden>0</span></div><div class="p-sub"></div></div><div class="p-col"><div class="p-aviso" hidden>Parte del chat es del show: hay bots</div><div class="p-encuesta" hidden></div><div class="p-chat"></div></div>';
    this.raiz.appendChild(p); this.panel = p; this.chatCaja = p.querySelector('.p-chat'); this.cvVivo = p.querySelector('canvas');
    const cv = p.querySelector('canvas'), g = cv.getContext('2d'), ver = p.querySelector('.ver'), av = p.querySelector('.p-aviso');
    let gente = 300 + Math.floor(azar() * 900), sig = 0;
    this.escaneo = null;
    const cuadro = (ms) => {
      const video = this.videoVivo;
      /* el lienzo mide lo que se ve: chiquito en la esquina o toda la pantalla («Cámara completa»); con la cámara
         vertical (el teléfono parado), la esquina también va parada */
      const parada = video?.videoHeight > video?.videoWidth * 1.1;
      const cw = completa ? innerWidth : parada ? 270 : 480, ch = completa ? innerHeight : parada ? 480 : 270;
      if (cv.width !== cw || cv.height !== ch) { cv.width = cw; cv.height = ch; }
      if (video && video.readyState >= 2) {
        const vw = video.videoWidth, vh = video.videoHeight, r = cw / ch; let sw = vw, sh = vw / r; if (sh > vh) { sh = vh; sw = vh * r; }
        const sx = (vw - sw) / 2, sy = (vh - sh) / 2;
        /* el reloj de verdad (no el del cuadro: en algunos navegadores empieza en otro lado) para que el efecto SIEMPRE se quite */
        const ya = performance.now() / 1000, fx = this.fx && ya < this.fx.hasta ? this.fx : null; if (this.fx && !fx) this.fx = null;
        if (this.cabeza && ya > this.cabeza) this.cabeza = 0;
        if (this.cabeza) { g.save(); g.translate(cw / 2, ch / 2); g.rotate(Math.PI); g.translate(-cw / 2, -ch / 2); }
        if (fx) this.fondoVivo.pintar(g, video, { vw, vh, sx, sy, sw, sh, cw, ch }, fx.tipo, ya);
        else if (this.croma) this.pintarCroma(g, video, sx, sy, sw, sh, cw, ch);
        else { if (this.sinMarco) g.clearRect(0, 0, cw, ch); g.save(); if (this.espejo !== false) { g.translate(cw, 0); g.scale(-1, 1); } g.drawImage(video, sx, sy, sw, sh, 0, 0, cw, ch); g.restore(); }
        if (this.avisoCam) this.avisoCam = '';
        if (this.cabeza) g.restore();
        /* el marco con las manos y su filtro (marcos.js) */
        try { this.marcos?.pintar(g, { vw, vh, sx, sy, sw, sh, cw, ch }, this.espejo !== false, ya); } catch (e) { if (!this.errMarco) { this.errMarco = true; console.warn('Porra: el marco falló', e); } }
        this.pintarEscaneo(g, vigia, ms / 1000, { vw, vh, sx, sy, sw, sh, cw, ch });
        /* el gag de la cara (lentes, cuernos, láser, doge…) sobre tu cámara del live */
        const cg = this.caraGag, c = vigia?.estado?.caja;
        if (cg) { const k = (ms / 1000 - cg.desde) / cg.dur; if (k > 1) this.caraGag = null;
          else if (c) { const px = (v) => ((v * vw) - sx) / sw * cw, py = (v) => ((v * vh) - sy) / sh * ch;
            pintarAccesorio(g, cg.a, { x: px(c.x), y: py(c.y), w: px(c.x + c.w) - px(c.x), h: py(c.y + c.h) - py(c.y) }, k, ms / 1000, cw, ch); } }
      } else { g.fillStyle = '#111'; g.fillRect(0, 0, cw, ch); if (this.avisoCam) { g.fillStyle = '#d9d2e9'; g.font = '700 22px "Segoe UI",Arial,sans-serif'; g.textAlign = 'center'; g.fillText(this.avisoCam, cw / 2, ch / 2); g.textAlign = 'start'; } }
      /* sin gente inventada no se inventa público: sólo el número real, si lo hay; si no, nada */
      if (av) av.hidden = !this.avisoShow;
      if (ms > sig && this.conGente === false) { ver.hidden = !this.genteReal; if (this.genteReal) ver.textContent = this.genteReal + ' viendo'; sig = ms + 2500; }
      if (ms > sig) { ver.hidden = false; gente = this.gente || Math.max(40, Math.round(gente * (1 + (azar() - .47) * .04))); ver.textContent = gente >= 1000 ? (gente / 1000).toFixed(1) + 'K viendo' : gente + ' viendo'; sig = ms + 2500; }
      this.rafVivo = requestAnimationFrame(cuadro);
    };
    this.rafVivo = requestAnimationFrame(cuadro);
    this.ponerVivo(this.vivo);
  }
  ponerVivo(si) { this.vivo = si; if (this.panel) this.panel.style.display = si ? '' : 'none'; }
  /* APAGAR de verdad (Carlos, 17 dic: «le doy a apagar y siguen saliendo los clips, los subtítulos, y lo que se quedó
     en la pantalla se queda»): se quita todo lo que Porra puso encima y, mientras siga apagada, lo que llegue tarde
     (un clip que se estaba armando, un meme, un subtítulo) se quita en cuanto aparece. */
  quitarVivo() {
    cancelAnimationFrame(this.rafVivo); this.panel?.remove(); this.panel = null; this.apagada = true;
    this.barraSubs?.remove(); this.barraSubs = null; this.escaneo = null; this.caraGag = null; this.fx = null; this.memeVisible = false;
    const limpiar = () => { for (const n of [...this.raiz.children]) if (/(^|\s)p-/.test(typeof n.className === 'string' ? n.className : '')) n.remove(); };
    limpiar();
    if (!this.vigilaApagado) { this.vigilaApagado = new MutationObserver(() => { if (this.apagada) limpiar(); }); this.vigilaApagado.observe(this.raiz, { childList: true }); }
  }

  /** El escáner: esquinas alrededor de tu cara que la siguen, y una línea que sube y baja dos veces (≈1.6 s). */
  escanear() { this.escaneo = { desde: performance.now() / 1000 }; return new Promise((r) => setTimeout(r, 1700)); }
  pintarEscaneo(g, vigia, t, m) {
    const e = this.escaneo; if (!e) return; const k = t - e.desde; if (k > 1.7) { this.escaneo = null; return; }
    const c = vigia?.estado?.caja || { x: .35, y: .2, w: .3, h: .55 };
    /* la caja viene en la imagen completa de la cámara; se pasa al recorte que se ve */
    const px = (v) => ((v * m.vw) - m.sx) / m.sw * m.cw, py = (v) => ((v * m.vh) - m.sy) / m.sh * m.ch;
    const esc = m.cw / 480, x = px(c.x) - 14 * esc, y = py(c.y) - 18 * esc, w = px(c.x + c.w) - px(c.x) + 28 * esc, h = py(c.y + c.h) - py(c.y) + 30 * esc, l = Math.min(w, h) * .25;
    g.save(); g.strokeStyle = '#39ff88'; g.lineWidth = 3 * Math.max(1, esc * .7); g.shadowColor = '#39ff88'; g.shadowBlur = 10;
    for (const [qx, qy, dx, dy] of [[x, y, 1, 1], [x + w, y, -1, 1], [x, y + h, 1, -1], [x + w, y + h, -1, -1]]) { g.beginPath(); g.moveTo(qx, qy + dy * l); g.lineTo(qx, qy); g.lineTo(qx + dx * l, qy); g.stroke(); }
    const ida = (k / .8) % 2, yy = y + h * (ida < 1 ? ida : 2 - ida);
    const gr = g.createLinearGradient(0, yy - 16, 0, yy + 2); gr.addColorStop(0, 'rgba(57,255,136,0)'); gr.addColorStop(1, 'rgba(57,255,136,.55)');
    g.fillStyle = gr; g.fillRect(x, yy - 16, w, 18); g.fillStyle = '#39ff88'; g.fillRect(x, yy, w, 2);
    g.font = `700 ${Math.round(13 * Math.max(1, esc * .8))}px Consolas, monospace`; g.fillText(k < 1.6 ? 'ANALIZANDO' + '.'.repeat(1 + Math.floor(k * 4) % 3) : 'LISTO', x, Math.max(14, y - 6));
    g.restore();
  }

  /** El subtítulo en vivo bajo la cámara (lo que vas diciendo). */
  /* SUBTÍTULOS DE PELÍCULA (Carlos: «siempre abajo en toda la pantalla, a la izquierda en español y a la derecha en
     inglés»). Se crean una vez y sólo cambia el texto (cero parpadeo). */
  subtitulo(es, en = '', provisional = false) {
    if (this.apagada) return;
    if (!this.barraSubs) { const b = document.createElement('div'); b.className = 'p-subs'; b.innerHTML = '<div class="es"></div><div class="en"></div>'; this.raiz.appendChild(b); this.barraSubs = b; }
    const [ces, cen] = this.barraSubs.children, poner = (el, t, prov) => { t = (t || '').slice(-160); if (el.textContent !== t) el.textContent = t; el.classList.toggle('prov', !!prov); };
    poner(ces, es, provisional); poner(cen, en, false);
    /* sólo se ve el inglés: sin traducción todavía, no se enseña nada */
    this.barraSubs.classList.toggle('vacia', !en);
    /* sin inglés, el español va solo y al centro (antes se quedaba en la mitad izquierda) */
    this.barraSubs.classList.toggle('solo', !en);
  }
  /* ── EL CHAT: siempre corriendo, con su inglés abajo ── */
  /** APP VTUBER (VTube Studio, VSeeFace, Warudo… por la cámara virtual de OBS): se quita el fondo verde y queda sólo el
      avatar. Se hace en un lienzo chico (máximo 480 de ancho) para que no pese, y se estira al tamaño del live. */
  pintarCroma(g, video, sx, sy, sw, sh, cw, ch) {
    const w = Math.min(480, cw), h = Math.max(1, Math.round(w * ch / cw)), oc = (this.ocCroma ||= document.createElement('canvas'));
    if (oc.width !== w || oc.height !== h) { oc.width = w; oc.height = h; }
    const og = oc.getContext('2d', { willReadFrequently: true }); og.save(); if (this.espejo !== false) { og.translate(w, 0); og.scale(-1, 1); } og.drawImage(video, sx, sy, sw, sh, 0, 0, w, h); og.restore();
    const im = og.getImageData(0, 0, w, h), d = im.data;
    for (let i = 0; i < d.length; i += 4) { const r = d[i], gg = d[i + 1], b = d[i + 2], m = Math.max(r, b);
      if (gg > 70 && gg > m * 1.25) { const f = Math.min(1, (gg - m * 1.25) / 50); d[i + 3] = 255 * (1 - f); d[i + 1] = m; }   /* verde fuera, y el borde sin halo verde */
    }
    og.putImageData(im, 0, 0); g.clearRect(0, 0, cw, ch); g.drawImage(oc, 0, 0, cw, ch);
  }
  /** El fondo detrás de ti cambia unos segundos (fuego, espacio, nada, matrix, disco). */
  fondo(tipo, seg = 12) { if (!this.fondoVivo) this.fondoVivo = new FondoVivo(new URL('../', import.meta.url).href); this.fondoVivo.preparar(); this.fx = { tipo, hasta: performance.now() / 1000 + seg }; this.sonido('whoosh'); }
  deCabeza(seg = 10) { this.cabeza = performance.now() / 1000 + seg; this.sonido('whoosh'); }
  /** LAS ALERTAS (Carlos, 17 dic: «ponle un estilo más Grupo Mazi… alertas variadas»): cada clase con su color de la casa
      (vino, morado, oro, turquesa, naranja), canto blanco como la cámara y canto de color abajo como los botones de la casa;
      entran de cuatro maneras distintas (caer, deslizar, girar, sello) y avientan lo suyo: corazones, confeti, monedas.
      El raid es una franja que cruza la pantalla. Una a la vez, con su sonido; lo que se lee, se lee en voz alta. */
  alerta(a) {
    (this.colaAlertas ||= []).push(a); if (this.alertando) return; this.alertando = true;
    const sig = () => { const x = this.colaAlertas.shift(); if (!x) { this.alertando = false; return; }
      this.unaAlerta(x).then(sig, (e) => { console.warn('alerta', e); sig(); }); };
    sig();
  }
  /** Una alerta completa, con todo su teatro (Carlos, 17 dic: «más Grupo Mazi: cristales flotando, rayos láser,
      animaciones excesivamente detalladas, mascotitas kawaii»):
        1 · tres láseres de colores cruzan la pantalla y chocan donde va a salir; ahí revienta un anillo de luz;
        2 · la paloma de la casa aparece, abre sus cristales y las plumas vuelan a trazar el marco de la tarjeta
            (la cabeza y la estrella se quedan arriba dirigiendo, las letras de firma abajo);
        3 · la tarjeta se materializa dentro del marco y una chica (Pepper o Kiki) se asoma por arriba y rebota;
        4 · avienta lo suyo (corazones, monedas, confeti) y destellos que titilan alrededor;
        5 · al irse, los cristales se desbaratan hacia fuera y la chica se esconde.
      Las chicas pequeñas (canjes seguidos, avisos) sólo entran y salen, para no tapar el stream. */
  async unaAlerta(x) {
    const tipo = x.tipo || { seguir: 'seguir', sub: 'sub', regalo: 'regalo', bits: 'dinero', canje: 'canje' }[x.sonido] || 'canje';
    if (x.leer && !this.sinVoz && 'speechSynthesis' in window && this.volumen > 0) { try { const u = new SpeechSynthesisUtterance(x.leer); u.lang = 'es-MX'; u.volume = Math.min(1, this.volumen); speechSynthesis.speak(u); } catch {} }
    /* cada tipo con su propio golpe (Carlos, 17 dic: «déjalo a tope»); los chiquitos, con el timbre corto de siempre */
    if (x.chico) this.sonido(x.sonido || 'canje'); else this.timbre(x.vip ? 'vip' : tipo);
    const quieto = matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (tipo === 'raid') { if (!quieto) this.laseres(innerWidth / 2, innerHeight * .4, 5); return this.franjaRaid(x); }
    const chico = !!x.chico, w = document.createElement('div'); w.className = `p-alertaw${chico ? ' chico' : ''}`;
    const d = document.createElement('div'); d.className = `p-alerta t-${tipo}${chico ? ' chico' : ''}${x.vip ? ' vip' : ''}`;
    let chica = null;
    if (!chico && CHICA[tipo]) { chica = document.createElement('img'); chica.className = 'p-chica'; chica.alt = ''; const n = uno(CHICA[tipo]); chica.src = `${ARTE}chicas/${n}.webp`;
      /* cada dibujo tiene la cara a otra altura: Kiki se asoma más, Pepper (con su sombrerote) menos */
      const [an, baja] = { 'kiki-alcancia': [200, 10], 'pepper-baile': [190, 70], 'carrot-ninja': [200, 30], 'pepper-abrazo': [180, 46], 'pepper-hmm': [190, 40] }[n] || [220, 18]; chica.style.width = an + 'px'; chica.style.marginBottom = -baja + 'px'; w.appendChild(chica); }
    const etq = document.createElement('span'); etq.className = 'etq'; etq.textContent = x.etiqueta || ETIQUETA[tipo] || 'ALERTA'; d.appendChild(etq);
    if (x.sticker) { const im = document.createElement('img'); im.src = x.sticker; im.alt = ''; d.appendChild(im); }
    const tx = document.createElement('div'); tx.className = 'tx'; const b = document.createElement('b'); b.textContent = x.arriba; const sm = document.createElement('small'); sm.textContent = x.abajo || ''; tx.append(b, sm);
    if (x.ingles) { const i = document.createElement('i'); i.textContent = x.ingles; tx.appendChild(i); } d.appendChild(tx); w.appendChild(d);
    w.style.opacity = '0'; this.raiz.appendChild(w);
    const espera = (ms) => new Promise((r) => setTimeout(r, ms));
    if (chica) await Promise.race([chica.decode?.().catch(() => {}), espera(500)]);
    const r = d.getBoundingClientRect(), cx = r.left + r.width / 2, cy = r.top + r.height / 2;
    /* 1 · los láseres */
    let pal = null, caja = null;
    /* los cristales sólo a veces (Carlos, 17 dic: «están bien pero sólo a veces»); al top y a los VIP, siempre */
    const cristales = x.vip || Math.random() < (tipo === 'sub' || tipo === 'regalo' ? .45 : .3);
    if (!chico && !quieto) {
      this.laseres(cx, cy, x.vip ? 6 : 3); await espera(260); this.anillo(cx, cy); if (x.vip) setTimeout(() => this.anillo(cx, cy), 220);
    }
    if (!chico && !quieto && cristales) {
      /* 2 · la paloma: aparece donde chocaron, se abre y traza el marco */
      caja = document.createElement('div'); caja.className = 'p-palomita'; caja.style.left = (cx - 100) + 'px'; caja.style.top = Math.max(0, r.top - 150) + 'px'; this.raiz.appendChild(caja);
      pal = await Promise.race([paloma(caja), espera(1200).then(() => null)]);
      if (pal) { pal.abrir(1.4); /* sólo opacidad: si la caja crece mientras la paloma mide, el marco sale del tamaño equivocado */
        await caja.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 260 }).finished.catch(() => {}); this.timbre('cristal'); pal.formar({ x: r.left - 12, y: r.top - 12, w: r.width + 24, h: r.height + 24 }, { escala: .7 });
        /* la cabeza y la estrella se quedarían encima de la cara de la chica: se deshacen en destellos */
        if (chica) for (const q of pal.piezas || []) if (q.papel === 'cabeza' || q.papel === 'estrella') q.el.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 380, delay: 260, fill: 'forwards' }); }
      await espera(pal ? 420 : 0);
    }
    /* 3 · la tarjeta se materializa (de una rayita al centro a la tarjeta entera) y la chica se asoma */
    w.style.opacity = '';
    const v = x.variante || uno(['caer', 'deslizar', 'girar', 'sello']), dur = chico ? 2800 : x.vip ? 7600 : 5600;
    if (chico || quieto) w.animate(ENTRADAS[v], { duration: 620, easing: 'cubic-bezier(.34,1.56,.64,1)', fill: 'backwards' });
    else {
      d.animate([{ clipPath: 'inset(48% 50% 48% 50% round 22px)', filter: 'brightness(3)' }, { clipPath: 'inset(48% 0 48% 0 round 22px)', filter: 'brightness(2)', offset: .45 }, { clipPath: 'inset(0 0 0 0 round 22px)', filter: 'brightness(1)' }], { duration: 520, easing: 'cubic-bezier(.2,.8,.2,1)' });
      if (chica) chica.animate([{ transform: 'translateY(70%) scale(.6)', opacity: 0 }, { transform: 'translateY(-12%) scale(1.06)', opacity: 1, offset: .6 }, { transform: 'translateY(0) scale(1)', opacity: 1 }], { duration: 700, delay: 380, easing: 'cubic-bezier(.34,1.56,.64,1)', fill: 'backwards', composite: 'add' });
      setTimeout(() => this.lluvia(tipo, d), 300); if (x.vip) { setTimeout(() => this.lluvia('dinero', d), 1300); setTimeout(() => this.lluvia('regalo', d), 2400); }
      this.destellos(r, x.vip ? 18 : 9);
    }
    await espera(dur);
    /* 5 · se va: los cristales se desbaratan, la chica se esconde, la tarjeta se apaga */
    if (pal) pal.abrir(4);
    if (chica) chica.animate([{ transform: 'translateY(0)' }, { transform: 'translateY(80%)', opacity: 0 }], { duration: 320, easing: 'ease-in', fill: 'forwards', composite: 'add' });
    const salida = w.animate([{ opacity: 1, transform: 'translateX(-50%)' }, { opacity: 0, transform: v === 'deslizar' ? 'translateX(40vw) rotate(6deg)' : 'translateX(-50%) translateY(-40px) scale(.85)' }], { duration: 420, easing: 'ease-in', fill: 'forwards' });
    if (caja) caja.animate([{ opacity: 1 }, { opacity: 0, transform: 'scale(1.4)' }], { duration: 520, easing: 'ease-in', fill: 'forwards' });
    await salida.finished.catch(() => {}); await espera(caja ? 120 : 0);
    w.remove(); if (caja) { pal?.parar(); caja.remove(); }
  }
  /** Rayos láser de colores que salen de las orillas y chocan en un punto. */
  laseres(cx, cy, n = 3) {
    for (let i = 0; i < n; i++) {
      const lado = (i + Math.floor(Math.random() * 4)) % 4, ox = lado === 0 ? 0 : lado === 1 ? innerWidth : Math.random() * innerWidth, oy = lado === 2 ? 0 : lado === 3 ? innerHeight : Math.random() * innerHeight;
      const largo = Math.hypot(cx - ox, cy - oy), ang = Math.atan2(cy - oy, cx - ox) * 180 / Math.PI, l = document.createElement('i'); l.className = 'p-laser';
      l.style.setProperty('--l', LASER[(i + Math.floor(Math.random() * LASER.length)) % LASER.length]); l.style.left = ox + 'px'; l.style.top = (oy - 3) + 'px'; l.style.width = largo + 'px';
      this.raiz.appendChild(l); if (i < 3) setTimeout(() => this.timbre('pew'), i * 70);
      l.animate([{ transform: `rotate(${ang}deg) scaleX(0)`, opacity: 1 }, { transform: `rotate(${ang}deg) scaleX(1)`, opacity: 1, offset: .35 }, { transform: `rotate(${ang}deg) scaleX(1) scaleY(.2)`, opacity: 0 }],
        { duration: 700, delay: i * 70, easing: 'cubic-bezier(.2,.9,.3,1)', fill: 'backwards' }).finished.then(() => l.remove(), () => l.remove());
    }
  }
  /** El anillo de luz donde chocan los láseres. */
  anillo(cx, cy) {
    for (const [k, d] of [[1, 0], [.6, 90]]) { const a = document.createElement('i'); a.className = 'p-anillo'; a.style.left = cx + 'px'; a.style.top = cy + 'px'; this.raiz.appendChild(a);
      a.animate([{ transform: 'scale(.2)', opacity: 1 }, { transform: `scale(${12 * k})`, opacity: 0 }], { duration: 650, delay: d, easing: 'cubic-bezier(.1,.7,.3,1)', fill: 'backwards' }).finished.then(() => a.remove(), () => a.remove()); }
  }
  /** Destellos de cuatro picos que titilan alrededor de la tarjeta mientras está. */
  destellos(r, n) {
    for (let i = 0; i < n; i++) { const s = document.createElement('i'); s.className = 'p-destello'; const ang = Math.random() * Math.PI * 2;
      s.style.left = (r.left + r.width / 2 + Math.cos(ang) * (r.width / 2 + 18 + Math.random() * 30)) + 'px'; s.style.top = (r.top + r.height / 2 + Math.sin(ang) * (r.height / 2 + 14 + Math.random() * 24)) + 'px'; this.raiz.appendChild(s);
      const k = .5 + Math.random() * .8;
      s.animate([{ transform: 'scale(0) rotate(0)', opacity: 0 }, { transform: `scale(${k}) rotate(45deg)`, opacity: 1, offset: .3 }, { transform: 'scale(0) rotate(90deg)', opacity: 0 }],
        { duration: 900 + Math.random() * 600, delay: 300 + Math.random() * 3500, iterations: 2, fill: 'backwards' }).finished.then(() => s.remove(), () => s.remove()); }
  }
  /** Lo que avienta la alerta: corazones al seguirte, confeti en un sub o un regalo, monedas en una donación. */
  lluvia(tipo, cerca) {
    const r = cerca.getBoundingClientRect(), n = tipo === 'dinero' ? 16 : tipo === 'seguir' ? 10 : 26;
    for (let i = 0; i < n; i++) {
      const p = document.createElement('i'); p.className = `p-chispa c-${tipo}`; const x0 = r.left + r.width * (.2 + Math.random() * .6), y0 = r.top + r.height / 2;
      p.style.left = x0 + 'px'; p.style.top = y0 + 'px'; if (tipo !== 'dinero' && tipo !== 'seguir') p.style.background = uno(CONFETI);
      this.raiz.appendChild(p);
      const dx = (Math.random() - .5) * 420, sube = tipo === 'seguir' ? -160 - Math.random() * 160 : -60 - Math.random() * 140, cae = tipo === 'seguir' ? -260 : 260 + Math.random() * 240, gira = (Math.random() - .5) * 900;
      p.animate([{ transform: 'translate(0,0) rotate(0) scale(.4)', opacity: 1 }, { transform: `translate(${dx * .6}px,${sube}px) rotate(${gira * .5}deg) scale(1)`, opacity: 1, offset: .35 },
        { transform: `translate(${dx}px,${cae}px) rotate(${gira}deg) scale(.9)`, opacity: 0 }], { duration: 1400 + Math.random() * 700, easing: 'cubic-bezier(.2,.7,.4,1)' }).finished.then(() => p.remove(), () => p.remove());
    }
  }
  /** EL RAID: una franja que cruza la pantalla con el nombre de quien llega y cuántos traen. */
  async franjaRaid(x) {
    const f = document.createElement('div'); f.className = 'p-raid'; const b = document.createElement('b'); b.textContent = x.arriba; const s = document.createElement('span'); s.textContent = x.abajo || '';
    const e = document.createElement('i'); e.textContent = 'RAID'; const ch = document.createElement('img'); ch.className = 'chica'; ch.alt = ''; ch.src = `${ARTE}chicas/${uno(CHICA.raid)}.webp`;
    f.append(ch, e, b, s); this.raiz.appendChild(f);
    try {
      await f.animate([{ transform: 'translateX(-110vw) skewX(-12deg)' }, { transform: 'translateX(0) skewX(-12deg)' }], { duration: 650, easing: 'cubic-bezier(.2,.9,.3,1.05)', fill: 'forwards' }).finished;
      this.lluvia('raid', f); await new Promise((r) => setTimeout(r, 3600));
      await f.animate([{ transform: 'translateX(0) skewX(-12deg)' }, { transform: 'translateX(110vw) skewX(-12deg)' }], { duration: 520, easing: 'ease-in', fill: 'forwards' }).finished;
    } finally { f.remove(); }
  }
  /** Un meme del banco en la pantalla: entra de un lado, se queda unos segundos y se va. */
  meme(url) {
    if (this.memeVisible) return; const im = new Image(); im.className = 'p-meme'; im.alt = ''; im.referrerPolicy = 'no-referrer'; this.memeVisible = true;
    /* si la imagen no carga ni falla (pasa en el iPhone), a los 8 s se da por perdida y el siguiente meme sí sale */
    let listo = false; const perder = () => { if (listo) return; listo = true; im.remove(); this.memeVisible = false; this.memesFallidos = (this.memesFallidos || 0) + 1; };
    im.onerror = perder; setTimeout(() => { if (!im.complete || !im.naturalWidth) perder(); }, 8000);
    im.onload = () => { listo = true; this.memesFallidos = 0; const lado = uno(['izq', 'der', 'arriba']), gira = (azar() * 2 - 1) * 8;
      if (innerWidth < 700) { im.style.left = '50%'; im.style.marginLeft = '-36vw'; im.style.width = '72vw'; im.style.maxWidth = '72vw'; im.style.top = '110px'; im.style.objectFit = 'contain'; }
      else if (lado === 'izq') { im.style.left = '24px'; im.style.top = 80 + azar() * 120 + 'px'; } else if (lado === 'der') { im.style.right = '24px'; im.style.top = 80 + azar() * 140 + 'px'; } else { im.style.left = 30 + azar() * 40 + 'vw'; im.style.top = '20px'; }
      this.sonido(uno(['pop', 'whoosh', 'bonk']));
      im.animate([{ opacity: 0, transform: `scale(.2) rotate(${gira * 3}deg)` }, { opacity: 1, transform: `scale(1.08) rotate(${gira}deg)`, offset: .08 }, { transform: `scale(1) rotate(${gira}deg)`, offset: .14 }, { opacity: 1, offset: .9 }, { opacity: 0, transform: `scale(.85) rotate(${gira}deg) translateY(30px)` }], { duration: 6500 }).finished.then(() => { im.remove(); this.memeVisible = false; }); };
    this.raiz.appendChild(im); im.src = url;
  }
  /** El muro de emojis: suben flotando desde abajo, cada uno a su ritmo. */
  muroEmojis(lista) {
    lista.forEach((src, i) => setTimeout(() => { const im = new Image(); im.className = 'p-muro'; im.src = src; im.alt = ''; im.style.left = (5 + azar() * 90) + 'vw'; im.style.top = '100vh'; this.raiz.appendChild(im);
      const dx = (azar() - .5) * 160, s = .7 + azar() * .9; im.animate([{ transform: `translate(0,0) scale(${s})`, opacity: 1 }, { transform: `translate(${dx}px,-${60 + azar() * 40}vh) scale(${s}) rotate(${(azar() - .5) * 60}deg)`, opacity: 0 }], { duration: 2600 + azar() * 1800, easing: 'cubic-bezier(.2,.6,.4,1)' }).finished.then(() => im.remove()); }, i * 90));
    this.sonido('pop');
  }
  /** Los créditos del stream, subiendo como en el cine. */
  creditos(secciones) {
    if (this.creditando) return; this.creditando = true; const d = document.createElement('div'); d.className = 'p-creditos'; const r = document.createElement('div'); r.className = 'rollo';
    const lg = document.createElement('div'); lg.className = 'logo'; r.appendChild(lg); paloma(lg);
    const h = document.createElement('h3'); h.textContent = 'Gracias por estar aquí'; r.appendChild(h);
    for (const [t, l] of secciones) { if (!l?.length) continue; const s = document.createElement('h3'); s.textContent = t; r.appendChild(s); for (const n of l) { const p = document.createElement('p'); p.textContent = n; r.appendChild(p); } }
    const fin = document.createElement('p'); fin.className = 'firma'; fin.textContent = 'Hecho con Porra · Grupo Mazi'; r.appendChild(fin);
    const cr = document.createElement('p'); cr.className = 'firma'; cr.style.cssText = 'margin-top:8px;font-size:13px'; cr.textContent = 'Pepper, Carrot y Kiki por David Revoy · peppercarrot.com · CC BY 4.0'; r.appendChild(cr);
    d.appendChild(r); this.raiz.appendChild(d);
    const alto = () => r.offsetHeight + innerHeight; d.animate([{ opacity: 0 }, { opacity: 1, offset: .05 }, { opacity: 1, offset: .95 }, { opacity: 0 }], { duration: 16000 });
    r.animate([{ transform: 'translateY(0)' }, { transform: `translateY(-${alto()}px)` }], { duration: 16000, easing: 'linear' }).finished.then(() => { d.remove(); this.creditando = false; });
  }
  /** El tren del hype: barra arriba con su nivel; `null` la quita. Se crea una vez. */
  tren(t) {
    if (!t) { this.trenEl?.remove(); this.trenEl = null; return; }
    if (!this.trenEl) { const d = document.createElement('div'); d.className = 'p-tren'; d.innerHTML = '<div class="t"></div><div class="b"><u></u></div>'; this.raiz.appendChild(d); this.trenEl = d; }
    this.trenEl.querySelector('.t').textContent = `TREN DEL HYPE · NIVEL ${t.nivel} · ${t.resta} s`; this.trenEl.querySelector('u').style.width = Math.round(t.avance * 100) + '%';
  }
  /** «Vuelvo en 5 minutos»: letrero con un meme que cambia cada 15 s y su cuenta regresiva; `null` lo quita. */
  brb(meme, frase) {
    if (meme === null) { this.brbEl?.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 300 }).finished.then(() => this.brbEl?.remove()).then(() => { this.brbEl = null; }); clearInterval(this.brbReloj); return; }
    if (!this.brbEl) { const d = document.createElement('div'); d.className = 'p-brb'; d.innerHTML = '<div class="logo"></div><h2>VUELVO EN 5 MINUTOS</h2><p class="f"></p><img alt="" referrerpolicy="no-referrer"><div class="r">5:00</div>'; this.raiz.appendChild(d); this.brbEl = d;
      paloma(d.querySelector('.logo')); d.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 400 }); const fin = Date.now() + 300000;
      this.brbReloj = setInterval(() => { const s = Math.max(0, Math.round((fin - Date.now()) / 1000)); d.querySelector('.r').textContent = s ? `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}` : '…mentira, ya merito'; }, 1000); }
    if (frase) this.brbEl.querySelector('.f').textContent = frase;
    const im = this.brbEl.querySelector('img'); if (meme) { im.src = meme; im.hidden = false; im.animate([{ transform: 'scale(.8) rotate(-4deg)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 400, easing: 'cubic-bezier(.34,1.56,.64,1)' }); im.onerror = () => { im.hidden = true; }; }
  }
  /** Un mensaje que el mod borra: se queda el hueco, como en Twitch. */
  /** LA CARTA DEL CLIP en la compu que sólo repite (salida.html): el clip lo arma y lo pinta el teléfono y llega como
      video; aquí sólo entra, se queda lo que dura y se va, con el acomodo de esta pantalla (no la del teléfono). */
  cartaReplica(info, video) {
    if (info.fase === 'sale') { const c = this.cartaRep; this.cartaRep = null; if (c) c.el.animate([{ transform: c.hasta }, { transform: c.desde }], { duration: 480, easing: 'cubic-bezier(.55,0,.8,.2)', fill: 'forwards' }).finished.then(() => c.el.remove(), () => c.el.remove()); return; }
    this.cartaRep?.el.remove();
    const W = info.W || 16, H = info.H || 9, vw = innerWidth, vh = innerHeight, gira = Number(info.gira) || 0;
    const ancho = W > H ? Math.round(Math.min(560, Math.max(320, vw * .36))) : Math.round(Math.min(W === H ? 380 : 300, (vh - 140) * W / H)), alto = Math.round(ancho * H / W) + 14;
    const el = document.createElement('div'); el.className = 'p-carta'; const marco = document.createElement('div'); marco.className = 'p-marco'; marco.style.width = ancho + 'px';
    video.style.cssText = 'display:block;width:100%;height:auto;border-radius:12px;background:#000'; marco.appendChild(video); el.appendChild(marco);
    if (info.clipero) { const q = document.createElement('div'); q.className = 'p-quien'; q.textContent = 'Clip de ' + info.clipero; q.style.color = info.color || '#fff'; marco.style.position = 'relative'; marco.appendChild(q); }
    let desde, hasta;
    if (info.lado === 'abajo') { el.style.left = Math.max(300, vw * .55 - ancho / 2) + 'px'; el.style.top = (vh - alto - 24) + 'px'; desde = `translate(0, ${alto + 60}px) rotate(${gira}deg)`; hasta = `translate(0,0) rotate(${gira * .5}deg)`; }
    else if (info.lado === 'arriba') { el.style.left = (vw - ancho - 28) + 'px'; el.style.top = '64px'; desde = `translate(0, ${-alto - 60}px) rotate(${-gira}deg)`; hasta = `translate(0,0) rotate(${-gira * .4}deg)`; }
    else { el.style.top = Math.max(16, Math.min(vh - alto - 20, 80)) + 'px'; el.style.left = (vw - ancho - 22) + 'px'; desde = `translate(${ancho + 60}px, 0) rotate(12deg)`; hasta = 'translate(0,0) rotate(-3deg)'; }
    el.style.transform = desde; this.raiz.appendChild(el); video.play?.().catch(() => {});
    el.animate([{ transform: desde }, { transform: hasta }], { duration: 650, easing: 'cubic-bezier(.34,1.56,.64,1)', fill: 'forwards' });
    this.cartaRep = { el, desde, hasta };
    /* si el teléfono se corta a medio clip, la carta no se queda pegada */
    clearTimeout(this.cartaTope); this.cartaTope = setTimeout(() => this.cartaReplica({ fase: 'sale' }), ((Number(info.dur) || 10) + 4) * 1000);
  }
  tacharRid(rid) { this.tachar(this.raiz.querySelector(`.p-msg[data-rid="${CSS.escape(String(rid))}"]`)); }
  tachar(d) { if (!d) return; d.className = 'p-msg borrado'; d.replaceChildren(document.createTextNode('<mensaje eliminado por un moderador>')); }
  /** La encuesta o la apuesta arriba del chat; `null` la quita. Se crea una vez y sólo cambia lo que cambió. */
  tarjeta(t) {
    const c = this.panel?.querySelector('.p-encuesta'); if (!c) return; if (!t) { c.hidden = true; c.dataset.q = ''; return; }
    if (c.dataset.q !== t.q) { c.dataset.q = t.q; c.innerHTML = `<div class="t"><span></span><span class="r"></span></div><div class="q"></div>` + t.ops.map(() => '<div class="op"><u></u><span></span></div>').join('');
      c.querySelector('.t span').textContent = t.titulo.toUpperCase(); c.querySelector('.q').textContent = t.q; c.querySelectorAll('.op span').forEach((s, i) => { s.dataset.o = t.ops[i]; }); }
    c.hidden = false; const tot = t.votos.reduce((a, b) => a + b, 0) || 1;
    c.querySelector('.r').textContent = t.resta + ' s';
    c.querySelectorAll('.op').forEach((o, i) => { o.querySelector('u').style.width = (t.votos[i] / tot * 100).toFixed(1) + '%';
      o.querySelector('span').textContent = `${o.querySelector('span').dataset.o} · ${t.puntos ? t.votos[i].toLocaleString('es-MX') + ' pts' : Math.round(t.votos[i] / tot * 100) + '%'}`; });
  }
  /** Cuánta luz hay en la cámara del live y qué tan pareja es (tapada, apagada o el puro techo). */
  medirLuz() {
    const cv = this.cvVivo; if (!cv || !cv.width) return null;
    const m = this.muestra || (this.muestra = Object.assign(document.createElement('canvas'), { width: 32, height: 18 })), g = m.getContext('2d', { willReadFrequently: true });
    g.drawImage(cv, 0, 0, 32, 18); const d = g.getImageData(0, 0, 32, 18).data; let s = 0, s2 = 0; const n = d.length / 4;
    for (let i = 0; i < d.length; i += 4) { const y = .3 * d[i] + .59 * d[i + 1] + .11 * d[i + 2]; s += y; s2 += y * y; }
    const media = s / n; return { media, desv: Math.sqrt(Math.max(0, s2 / n - media * media)) };
  }
  comentar(m) {
    if (!m) return; if (typeof m === 'string') m = { texto: m, ingles: '' };
    /* «Nada» de gente inventada: sólo pasan los de verdad, los mods y los avisos del sistema */
    if (this.callados && !m.de?.real && !/\b(mod|sis|real)\b/.test(m.clase || '')) return null;
    /* lo último del chat, para el control del teléfono */
    (this.ultimos ||= []).push({ t: String(m.texto || '').slice(0, 160), de: m.de?.nombre || '', red: m.de?.red || '', c: m.clase || '' }); if (this.ultimos.length > 12) this.ultimos.shift();
    const d = document.createElement('div'); d.className = 'p-msg' + (m.clase ? ' ' + m.clase : '');
    /* quién lo dice: su insignia (SUB, VIP, MOD, BOT), su nombre y su color de siempre */
    /* a la izquierda del nombre, de dónde escribe: el logo de su red (Twitch, YouTube, Kick, TikTok); los de Porra, la porra */
    if (!m.clase || !/sis/.test(m.clase)) { const s = document.createElement('span'), im = document.createElement('img'); im.alt = ''; im.decoding = 'async';
      if (m.de?.red && m.de.marca) { s.className = 'red'; s.style.background = m.de.marca[1]; im.src = `${ARTE}redes/${m.de.red}.svg`; s.title = m.de.marca[0]; }
      else { s.className = 'red porra'; im.src = `${ARTE}../logo.svg`; }
      s.appendChild(im); d.appendChild(s); }
    if (m.de?.insignia) { const s = document.createElement('span'); s.className = 'ins'; s.textContent = m.de.insignia; d.appendChild(s); }
    if (!m.de || m.de.nombre) { const n = document.createElement('b'); n.textContent = m.de?.nombre || usuario(); n.style.color = m.de?.color || colorUsuario(); d.appendChild(n); d.style.setProperty('--c', n.style.color); }
    /* cada mensaje con su número: así la compu que repite (salida.html) sabe cuál tachar */
    if (!m.rid) m.rid = 'r' + (this.nRid = (this.nRid || 0) + 1); d.dataset.rid = m.rid;
    const txt = String(m.texto ?? ''), cmd = /^!(\S+)(.*)$/.exec(txt.trim());
    if (cmd) {
      /* un comando: la pastillita con el comando y qué hizo, para que nadie vea «código» */
      const [es, en] = COMANDO_TXT[cmd[1].toLowerCase()] || ['usó un comando', 'used a command'];
      const s = document.createElement('span'); s.className = 'cmd'; s.textContent = '!' + cmd[1]; d.append(s, document.createTextNode(' ' + es + (cmd[2].trim() ? ': ' + cmd[2].trim() : '')));
      m = { ...m, ingles: en + (cmd[2].trim() ? ': ' + cmd[2].trim() : '') };
    } else if (txt.trim() && /^(\p{Extended_Pictographic}\uFE0F?\s*)+$/u.test(txt.trim())) {
      /* puro emoji: cada uno como sticker de Twemoji, que se ve igual en el iPhone, en Windows y en OBS */
      for (const e of txt.trim().match(/\p{Extended_Pictographic}\uFE0F?/gu)) { const im = document.createElement('img'); im.className = 'emo'; im.alt = e; im.src = `${ARTE}stickers/${EMOJI_ARCHIVO(e)}.svg`; im.onerror = () => im.replaceWith(e); d.appendChild(im); }
    } else
    /* las @menciones salen en su pastillita; el texto sigue siendo el mismo (textContent no cambia) */
    for (const [i, pz] of txt.split(/(@[\w\u00C0-\u024F.]+)/).entries()) { if (!pz) continue;
      if (i % 2) { const s = document.createElement('span'); s.className = 'men'; s.textContent = pz; d.appendChild(s); } else d.appendChild(document.createTextNode(pz)); }
    /* lo que trae euforia (GG, JAJA, mayúsculas, ¡!) brinca al llegar */
    const hype = /(ja){3,}|xd|gg|lol|w\b|pog|sii+|!!|[A-ZÁÉÍÓÚÑ]{5,}/i.test(m.texto || '') && /[A-ZÁÉÍÓÚÑ!]{3,}|(ja){3,}|xd|gg/i.test(m.texto || '');
    if (m.sticker) { const im = document.createElement('img'); im.className = 'stk'; im.src = m.sticker; im.alt = ''; d.appendChild(im); }
    if (m.ingles) { const i = document.createElement('i'); i.textContent = m.ingles; d.appendChild(i); }
    if (this.chatCaja && this.vivo) {
      this.chatCaja.appendChild(d); while (this.chatCaja.children.length > 7) this.chatCaja.firstChild.remove();
      /* cuatro maneras de entrar, para que el chat no se vea de plantilla; los VIP y lo eufórico, con más */
      const ENTRA = [[{ opacity: 0, transform: 'translateY(14px) scale(.86)' }, { opacity: 1, transform: 'translateY(-2px) scale(1.03)', offset: .65 }, { opacity: 1, transform: 'none' }],
        [{ opacity: 0, transform: 'translateX(-40px) rotate(-4deg)' }, { opacity: 1, transform: 'translateX(4px) rotate(1deg)', offset: .7 }, { opacity: 1, transform: 'none' }],
        [{ opacity: 0, transform: 'scale(.4)' }, { opacity: 1, transform: 'scale(1.08)', offset: .6 }, { opacity: 1, transform: 'none' }],
        [{ opacity: 0, transform: 'translateY(20px) rotate(3deg)' }, { opacity: 1, transform: 'translateY(-4px) rotate(-1deg)', offset: .6 }, { opacity: 1, transform: 'none' }]];
      d.animate(ENTRA[Math.floor(Math.random() * ENTRA.length)], { duration: 340, easing: 'ease-out' });
      if (hype) d.animate([{ transform: 'none' }, { transform: 'rotate(-3deg) scale(1.05)' }, { transform: 'rotate(3deg) scale(1.05)' }, { transform: 'rotate(-2deg)' }, { transform: 'none' }], { duration: 520, delay: 340 });
      if (/vip-|real/.test(m.clase || '')) d.classList.add('brillo');
    } else {
      d.style.cssText = `position:fixed;z-index:6;pointer-events:none;max-width:300px;right:${20 + azar() * 30}px;bottom:${120 + azar() * 140}px`;
      this.raiz.appendChild(d);
      d.animate([{ opacity: 0, transform: 'translateY(16px)' }, { opacity: 1, transform: 'none', offset: .12 }, { opacity: 1, offset: .82 }, { opacity: 0, transform: 'translateY(-30px)' }], { duration: 3600 }).finished.then(() => d.remove());
    }
    return d;
  }

  /* ── LOS GAGS ── */
  objetivo() {
    /* a qué le pegan o acarician: a tu cámara del live, al clip que está saliendo, o a un lugar del escritorio */
    const cand = [this.panel?.querySelector('.p-cam'), document.querySelector('.p-carta .p-marco')].filter((x) => x?.isConnected);
    if (cand.length && azar() < .8) { const r = uno(cand).getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height * .35, el: uno(cand) }; }
    return { x: 200 + azar() * (innerWidth - 400), y: 160 + azar() * (innerHeight - 360), el: null };
  }
  sonido(tipo) {
    if (this.replica) return;   /* la compu que sólo repite: el sonido ya viene del teléfono */
    const ac = this.ctx(), t = ac.currentTime, g = ac.createGain(); g.connect(this.destino());
    const o = ac.createOscillator();
    if (['seguir', 'sub', 'regalo', 'bits', 'canje', 'pop', 'whoosh'].includes(tipo)) {
      /* los timbres de las alertas: arpegios cortos, cada uno con su forma */
      const notas = { seguir: [660, 880], sub: [523, 659, 784, 1046], regalo: [784, 988, 1175, 1568, 1175], bits: [1318, 1568, 1976, 2637], canje: [440, 660], pop: [900], whoosh: [] }[tipo];
      if (tipo === 'whoosh') { const n = ac.createBufferSource(), b = ac.createBuffer(1, ac.sampleRate * .5, ac.sampleRate), d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * Math.sin(Math.PI * i / d.length); n.buffer = b;
        const f = ac.createBiquadFilter(); f.type = 'bandpass'; f.frequency.setValueAtTime(400, t); f.frequency.exponentialRampToValueAtTime(3000, t + .45); g.gain.value = .5 * this.volumen; n.connect(f).connect(g); n.start(t); return; }
      notas.forEach((fr, i) => { const o2 = ac.createOscillator(), g2 = ac.createGain(); o2.type = tipo === 'bits' ? 'triangle' : 'sine'; o2.frequency.value = fr; const t0 = t + i * (tipo === 'pop' ? 0 : .09);
        g2.gain.setValueAtTime(0, t0); g2.gain.linearRampToValueAtTime(.28 * this.volumen, t0 + .01); g2.gain.exponentialRampToValueAtTime(.001, t0 + (tipo === 'pop' ? .12 : .35)); o2.connect(g2).connect(ac.destination); o2.start(t0); o2.stop(t0 + .4); });
      return;
    }
    if (tipo === 'laser') { o.type = 'sawtooth'; o.frequency.setValueAtTime(900, t); o.frequency.exponentialRampToValueAtTime(140, t + 1.3); g.gain.setValueAtTime(.25 * this.volumen, t); g.gain.exponentialRampToValueAtTime(.001, t + 1.4); o.connect(g); o.start(t); o.stop(t + 1.5); return; }
    if (tipo === 'bonk') { o.frequency.setValueAtTime(620, t); o.frequency.exponentialRampToValueAtTime(170, t + .12); g.gain.setValueAtTime(.9 * this.volumen, t); g.gain.exponentialRampToValueAtTime(.001, t + .35); }
    else { o.frequency.setValueAtTime(170, t); o.frequency.exponentialRampToValueAtTime(90, t + .07); g.gain.setValueAtTime(.35 * this.volumen, t); g.gain.exponentialRampToValueAtTime(.001, t + .12); }
    o.connect(g); o.start(t); o.stop(t + .4);
  }
  /** LOS GOLPES DE LAS ALERTAS: hechos aquí con el sintetizador del navegador (nada de archivos de otros).
      seguir = campanita con brillo · sub = subida de poder y acorde · dinero = cascada de monedas · regalo = fanfarria ·
      canje = burbuja · pedido = timbre de puerta · raid = sirena y bombo · vip = bombo, acorde grande y destellos ·
      pew = el láser · cristal = los cristales tintineando al armar el marco. */
  timbre(tipo) {
    if (this.replica || !(this.volumen > 0)) return;
    let ac; try { ac = this.ctx(); } catch { return; }
    const t = ac.currentTime, V = this.volumen, sal = this.destino();
    const nota = (f, t0, dur, { tipo: ot = 'sine', vol = .22, hasta = null, ataque = .008 } = {}) => {
      const o = ac.createOscillator(), g = ac.createGain(); o.type = ot; o.frequency.setValueAtTime(f, t0); if (hasta) o.frequency.exponentialRampToValueAtTime(hasta, t0 + dur);
      g.gain.setValueAtTime(0, t0); g.gain.linearRampToValueAtTime(vol * V, t0 + ataque); g.gain.exponentialRampToValueAtTime(.0008, t0 + dur); o.connect(g).connect(sal); o.start(t0); o.stop(t0 + dur + .05); };
    const ruido = (t0, dur, { vol = .3, f0 = 800, f1 = 4000, q = 1, tipoF = 'bandpass' } = {}) => {
      const n = ac.createBufferSource(), b = ac.createBuffer(1, Math.ceil(ac.sampleRate * dur), ac.sampleRate), d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
      n.buffer = b; const f = ac.createBiquadFilter(), g = ac.createGain(); f.type = tipoF; f.Q.value = q; f.frequency.setValueAtTime(f0, t0); f.frequency.exponentialRampToValueAtTime(f1, t0 + dur);
      g.gain.setValueAtTime(vol * V, t0); g.gain.exponentialRampToValueAtTime(.0008, t0 + dur); n.connect(f).connect(g).connect(sal); n.start(t0); n.stop(t0 + dur); };
    const bombo = (t0, vol = .9) => nota(150, t0, .45, { vol, hasta: 42, ataque: .002 });
    const acorde = (fs, t0, dur, ot = 'triangle', vol = .12) => fs.forEach((f) => { nota(f, t0, dur, { tipo: ot, vol }); nota(f * 1.006, t0, dur, { tipo: 'sawtooth', vol: vol * .25 }); });
    if (tipo === 'seguir') { [1046, 1318, 1568, 2093].forEach((f, i) => nota(f, t + i * .07, .6, { vol: .16 })); ruido(t + .25, .5, { vol: .08, f0: 6000, f1: 12000 }); }
    else if (tipo === 'sub') { nota(220, t, .5, { tipo: 'sawtooth', vol: .1, hasta: 880 }); acorde([523, 659, 784, 1046], t + .45, 1.1); bombo(t + .45, .6); }
    else if (tipo === 'dinero') { for (let i = 0; i < 9; i++) { const f = 1800 + Math.random() * 1600; nota(f, t + i * .06, .22, { tipo: 'square', vol: .05 }); nota(f * 1.5, t + i * .06 + .03, .2, { vol: .07 }); } nota(2637, t + .6, .8, { vol: .12 }); }
    else if (tipo === 'regalo') { [[523, 0], [659, .12], [784, .24], [1046, .36]].forEach(([f, d]) => nota(f, t + d, .3, { tipo: 'square', vol: .07 })); acorde([523, 659, 784, 1046, 1318], t + .5, 1.2, 'square', .05); bombo(t + .5, .5); }
    else if (tipo === 'canje') { nota(300, t, .25, { hasta: 900, vol: .18 }); nota(600, t + .12, .25, { hasta: 1500, vol: .12 }); }
    else if (tipo === 'pedido') { nota(1318, t, .5, { tipo: 'triangle', vol: .2 }); nota(1046, t + .35, .8, { tipo: 'triangle', vol: .2 }); }
    else if (tipo === 'raid') { for (let i = 0; i < 3; i++) nota(500, t + i * .45, .45, { tipo: 'sawtooth', vol: .08, hasta: 1100 }); bombo(t); bombo(t + .45); bombo(t + .9); ruido(t + .9, .8, { vol: .2, f0: 300, f1: 8000 }); }
    else if (tipo === 'vip') { bombo(t, 1); ruido(t, .9, { vol: .25, f0: 200, f1: 9000 }); acorde([262, 330, 392, 523, 659, 784], t + .08, 2.2, 'sawtooth', .05); acorde([523, 659, 784, 1046], t + .08, 2.2, 'triangle', .1);
      for (let i = 0; i < 8; i++) nota(2093 + i * 220, t + .6 + i * .09, .4, { vol: .06 }); bombo(t + .9, .7); }
    else if (tipo === 'pew') nota(1800 + Math.random() * 600, t, .28, { tipo: 'sawtooth', vol: .07, hasta: 180 });
    else if (tipo === 'cristal') { for (let i = 0; i < 12; i++) nota(2400 + Math.random() * 2400, t + i * .045 + Math.random() * .02, .5, { tipo: 'sine', vol: .045 }); }
  }
  letreroGag(m, x, y) {
    const d = document.createElement('div'); d.className = 'p-gagtxt'; d.textContent = m.texto;
    if (m.ingles) { const i = document.createElement('i'); i.textContent = m.ingles; d.appendChild(i); }
    d.style.left = Math.min(innerWidth - 330, Math.max(10, x - 160)) + 'px'; d.style.top = Math.max(10, y - 110) + 'px'; d.style.width = '320px'; this.raiz.appendChild(d);
    d.animate([{ opacity: 0, transform: 'scale(.4) rotate(-8deg)' }, { opacity: 1, transform: 'scale(1.15) rotate(3deg)', offset: .15 }, { opacity: 1, transform: 'scale(1) rotate(0)', offset: .3 }, { opacity: 1, offset: .8 }, { opacity: 0, transform: 'translateY(-20px)' }], { duration: 1900 }).finished.then(() => d.remove());
  }
  /** Te ponen algo en la cara durante unos segundos (lentes, cuernos, láser, doge, memes de 2012). */
  gagCara(tipo) { if (!this.panel) return false; const a = nuevoAccesorio(tipo); this.caraGag = { a, desde: performance.now() / 1000, dur: a.tipo === 'laser' ? 4.5 : 6 };
    if (a.tipo === 'laser') setTimeout(() => this.sonido('laser'), 1300); else if (a.tipo !== 'doge') this.sonido('pat'); return true; }
  /* la manita 2D de los streamers: baja, da cinco palmaditas (lo que acaricia se aplasta tantito) y se va */
  async pat() {
    const o = this.objetivo(); const im = document.createElement('img'); im.className = 'p-gag'; im.src = ARTE + 'mano.svg';
    const w = 120; im.style.width = w + 'px'; im.style.left = (o.x - w / 2) + 'px'; im.style.top = (o.y - w * .95) + 'px'; im.style.transformOrigin = '50% 100%';
    this.raiz.appendChild(im);
    await im.animate([{ transform: 'translateY(-320px) rotate(-10deg)', opacity: 0 }, { transform: 'translateY(0) rotate(0)', opacity: 1 }], { duration: 380, easing: 'cubic-bezier(.2,.9,.3,1.1)', fill: 'forwards' }).finished;
    this.letreroGag(gag('pat'), o.x, o.y - w * 1.2);
    for (let i = 0; i < 5; i++) {
      this.sonido('pat');
      if (o.el) o.el.animate([{ transform: 'none' }, { transform: 'scale(1.05,.9)', transformOrigin: '50% 100%' }, { transform: 'none' }], { duration: 260, easing: 'ease-in-out' });
      await im.animate([{ transform: 'translate(0,0) scale(1,1)' }, { transform: `translate(${i % 2 ? 4 : -4}px,14px) scale(1.12,.84)` }, { transform: 'translate(0,0) scale(1,1)' }], { duration: 260, easing: 'ease-in-out', fill: 'forwards' }).finished;
    }
    await im.animate([{ transform: 'translateY(0)', opacity: 1 }, { transform: 'translateY(-300px) rotate(8deg)', opacity: 0 }], { duration: 340, easing: 'ease-in', fill: 'forwards' }).finished; im.remove();
  }
  /* el bate de madera: sube, se columpia desde el mango y la punta pega justo en el blanco */
  async bonk() {
    const o = this.objetivo(); const im = document.createElement('img'); im.className = 'p-gag'; im.src = this.bate.src;
    const L = 250, w = L * 94 / 436, lado = o.x > innerWidth / 2 ? -1 : 1;
    const gx = o.x + lado * 160, gy = o.y + 45, golpe = Math.atan2(-lado * 160, 45) * 180 / Math.PI, arriba = lado * 30;
    Object.assign(im.style, { height: L + 'px', width: w + 'px', left: (gx - w / 2) + 'px', top: (gy - L * .92) + 'px', transformOrigin: '50% 92%' });
    this.raiz.appendChild(im);
    await im.animate([{ transform: `translateY(120px) rotate(${arriba + lado * 40}deg)`, opacity: 0 }, { transform: `rotate(${arriba}deg)`, opacity: 1 }], { duration: 300, easing: 'ease-out', fill: 'forwards' }).finished;
    await im.animate([{ transform: `rotate(${arriba}deg)` }, { transform: `rotate(${golpe - lado * 6}deg)` }], { duration: 160, easing: 'cubic-bezier(.7,0,1,.6)', fill: 'forwards' }).finished;
    this.sonido('bonk'); this.letreroGag(gag('bonk'), o.x, o.y);
    if (o.el) o.el.animate([{ transform: 'none' }, { transform: `translate(${-lado * 10}px,6px) rotate(${-lado * 3}deg) scale(1.04,.88)` }, { transform: `translate(${lado * 5}px,-3px)` }, { transform: 'none' }], { duration: 340 });
    await im.animate([{ transform: `rotate(${golpe - lado * 6}deg)` }, { transform: `rotate(${golpe + lado * 8}deg)` }, { transform: `rotate(${golpe}deg)` }], { duration: 260, fill: 'forwards' }).finished;
    await im.animate([{ transform: `rotate(${golpe}deg)`, opacity: 1 }, { transform: `translateY(140px) rotate(${arriba}deg)`, opacity: 0 }], { duration: 420, delay: 200, easing: 'ease-in', fill: 'forwards' }).finished; im.remove();
  }

  /* ── LOS CLIPS: se asoman desde una orilla ── */
  async mostrar(clip) {
    if (this.ocupado || !clip || this.apagada) return false; this.ocupado = true;
    try {
      const W = clip.ancho, H = clip.alto, vw = innerWidth, vh = innerHeight;
      /* el tamaño de la carta según el formato: horizontal ancho, vertical alto (que quepa en la pantalla) */
      const tel = vw < 700;
      /* en el teléfono (Carlos, 16 dic: «los clips salen muy arriba y no los veo»): centrado, del ancho de la pantalla y sin
         pasarse de 62 % del alto, para que no lo tapen la barra de arriba ni el chat */
      let ancho = tel ? Math.round(Math.min(vw - 28, vh * .62 * W / H)) : W > H ? Math.round(Math.min(560, Math.max(320, vw * .36))) : Math.round(Math.min(W === H ? 380 : 300, (vh - 140) * W / H));
      const alto = Math.round(ancho * H / W) + 14;
      const carta = document.createElement('div'); carta.className = 'p-carta';
      const marco = document.createElement('div'); marco.className = 'p-marco'; marco.style.width = ancho + 'px';
      const cv = document.createElement('canvas'); cv.width = W; cv.height = H; marco.appendChild(cv); carta.appendChild(marco); this.raiz.appendChild(carta);
      if (clip.clipero) { const q = document.createElement('div'); q.className = 'p-quien'; q.textContent = 'Clip de ' + clip.clipero; q.style.color = clip.cliperoColor || '#fff'; marco.style.position = 'relative'; marco.appendChild(q); }
      const g = cv.getContext('2d');
      const lado = tel ? 'tel' : uno(['abajo', 'derecha', 'derecha', 'arriba']), gira = (azar() * 2 - 1) * 5; let desde, hasta;
      if (lado === 'tel') { carta.style.left = Math.round((vw - ancho - 14) / 2) + 'px'; carta.style.top = Math.round(Math.max(100, (vh - alto) * .42)) + 'px'; desde = `translate(0, ${vh}px) rotate(${gira}deg)`; hasta = `translate(0,0) rotate(${gira * .3}deg)`; }
      else if (lado === 'abajo') { carta.style.left = Math.max(300, vw * .55 - ancho / 2 + (azar() - .5) * 200) + 'px'; carta.style.top = (vh - alto - 24) + 'px'; desde = `translate(0, ${alto + 60}px) rotate(${gira}deg)`; hasta = `translate(0,0) rotate(${gira * .5}deg)`; }
      else if (lado === 'arriba') { carta.style.left = (vw - ancho - 28) + 'px'; carta.style.top = '64px'; desde = `translate(0, ${-alto - 60}px) rotate(${-gira}deg)`; hasta = `translate(0,0) rotate(${-gira * .4}deg)`; }
      else { carta.style.top = Math.max(16, Math.min(vh - alto - 20, 60 + azar() * Math.max(10, vh - alto - 380))) + 'px'; carta.style.left = (vw - ancho - 22) + 'px'; desde = `translate(${ancho + 60}px, 0) rotate(12deg)`; hasta = 'translate(0,0) rotate(-3deg)'; }
      carta.style.transform = desde; pintarClip(g, clip, 0);
      this.alCarta?.({ fase: 'entra', W, H, lado, gira, clipero: clip.clipero || '', color: clip.cliperoColor || '', dur: clip.duracion });
      await carta.animate([{ transform: desde }, { transform: hasta }], { duration: 650, easing: 'cubic-bezier(.34,1.56,.64,1)', fill: 'forwards' }).finished;
      const ac = this.ctx(); if (ac.state === 'suspended') await ac.resume().catch(() => {});
      const fuente = ac.createBufferSource(); fuente.buffer = clip.audio; const vol = ac.createGain(); vol.gain.value = this.volumen; fuente.connect(vol).connect(this.destino());
      let grab = null; const partes = [];
      if (this.guardar && window.MediaRecorder) {
        try { const dest = ac.createMediaStreamDestination(); vol.connect(dest);
          const st = new MediaStream([...cv.captureStream(30).getVideoTracks(), ...dest.stream.getAudioTracks()]);
          /* Safari graba MP4, no WebM: se pide el que sí soporte (antes en el iPhone tronaba aquí) */
          const tipo = ['video/webm;codecs=vp8,opus', 'video/webm', 'video/mp4'].find((x) => MediaRecorder.isTypeSupported?.(x));
          grab = new MediaRecorder(st, { ...(tipo ? { mimeType: tipo } : {}), videoBitsPerSecond: 2_000_000 });
          grab.ondataavailable = (e) => e.data.size && partes.push(e.data); grab.start(); } catch { grab = null; }
      }
      const t0 = ac.currentTime + .05, r0 = performance.now() / 1000; fuente.start(t0);
      /* el chat reacciona al clip (lo que escribió la IA, si hay) */
      const lista = clip.comentarios || (clip.plantilla === 'silla' ? Array.from({ length: 7 }, (_, i) => (i % 3 === 1 ? comentario('se_fue') : { texto: 'F', ingles: '' })) : Array.from({ length: 5 }, () => comentario(clip.ev.tipo)));
      lista.forEach((m, i) => setTimeout(() => this.comentar(m), 400 + i * (clip.duracion * 900 / lista.length)));
      await new Promise((listo) => {
        /* pase lo que pase, el clip se quita a su tiempo (Carlos: «los clips no desaparecen» en el iPhone) */
        let fin = false; const tope = setTimeout(() => { fin = true; listo(); }, (clip.duracion + 3) * 1000);
        const cuadro = () => {
          if (fin) return;
          /* si el audio no corre (el iPhone lo suspende), el clip sigue con el reloj normal: nunca se queda congelado */
          const real = performance.now() / 1000 - r0, t = ac.state === 'running' && ac.currentTime - t0 > real - 1 ? ac.currentTime - t0 : real - .05; if (t >= clip.duracion) { fin = true; clearTimeout(tope); return listo(); }
          if (t >= 0) { try { pintarClip(g, clip, t); this.alCuadroCarta?.(cv); } catch (e) { if (!this.errDibujo) { this.errDibujo = true; console.warn('Porra: el cuadro del clip falló', e); this.comentar({ texto: 'Falló un cuadro del clip: ' + String(e?.message || e).slice(0, 100), ingles: '', de: { nombre: 'Porra', color: '#ff6b6b' }, clase: 'sis' }); } } let d = 9; for (const b of clip.plan.beats) { const x = t - b; if (x >= 0 && x < d) d = x; } marco.style.transform = `scale(${(1 + .035 * Math.exp(-d * 10)).toFixed(4)})`; }
          requestAnimationFrame(cuadro);
        };
        requestAnimationFrame(cuadro);
      });
      /* Safari a veces nunca avisa que paró: a los 2 s se sigue igual (antes el clip se quedaba «ocupado» para siempre) */
      if (grab) await Promise.race([new Promise((r) => { grab.onstop = r; try { grab.stop(); } catch { r(); } }), new Promise((r) => setTimeout(r, 2000))]);
      await Promise.race([carta.animate([{ transform: hasta }, { transform: desde }], { duration: 480, easing: 'cubic-bezier(.55,0,.8,.2)', fill: 'forwards' }).finished, new Promise((r) => setTimeout(r, 900))]);
      carta.remove(); this.alCarta?.({ fase: 'sale' });
      if (partes.length) { const b = new Blob(partes, { type: grab?.mimeType || 'video/webm' }); guardarClip(b, clip).catch(() => {}); try { this.alClipGuardado?.(b, clip); } catch {} }
      return true;
    } finally { clip.soltar(); this.ocupado = false; }
  }
}

/* ── los clips guardados (IndexedDB, los últimos 15) ── */
function db() { return new Promise((r, x) => { const q = indexedDB.open('porra', 1); q.onupgradeneeded = () => q.result.createObjectStore('clips', { keyPath: 'id' }); q.onsuccess = () => r(q.result); q.onerror = () => x(q.error); }); }
export async function guardarClip(blob, clip) {
  const d = await db(); const id = Date.now();
  await new Promise((r) => { const tx = d.transaction('clips', 'readwrite'); tx.objectStore('clips').put({ id, blob, titulo: clip.titulo?.texto || '', tipo: clip.plantilla }); tx.oncomplete = r; });
  const todos = await listarClips(); for (const c of todos.slice(15)) await borrarClip(c.id);
}
export async function listarClips() { const d = await db(); return new Promise((r) => { const q = d.transaction('clips').objectStore('clips').getAll(); q.onsuccess = () => r(q.result.sort((a, b) => b.id - a.id)); }); }
export async function borrarClip(id) { const d = await db(); return new Promise((r) => { const tx = d.transaction('clips', 'readwrite'); tx.objectStore('clips').delete(id); tx.oncomplete = r; }); }
