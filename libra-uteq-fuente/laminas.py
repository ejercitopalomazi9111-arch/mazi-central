import sys, html
sys.path.insert(0, '.')
import datos as d
E = html.escape
T, P = d.totales(); TOTAL_ = T + P + d.PRACTICAS_CAMPO
NMOD = sum(len(c[2]) for c in d.CUATRIMESTRES)
PCT_ = 0

CSS = """
@page { size: 1280px 720px; margin: 0; }
* { box-sizing: border-box; margin: 0; }
body { font-family: Carlito, Calibri, sans-serif; color: #1b1f2e; background: #fff; }
.l { width: 1280px; height: 720px; position: relative; overflow: hidden; page-break-after: always; background: #fff; padding: 64px 80px 70px; }
.l::before { content: ''; position: absolute; left: 0; top: 0; width: 1280px; height: 10px; background: #1F2A5C; }
.l::after { content: ''; position: absolute; left: 0; top: 10px; width: 240px; height: 4px; background: #1C7ED6; }
.pie { position: absolute; left: 80px; right: 80px; bottom: 26px; font-size: 14px; color: #6b7280; display: flex; justify-content: space-between; border-top: 1px solid #D7E0EE; padding-top: 8px; }
.k { font-size: 17px; letter-spacing: .14em; text-transform: uppercase; color: #1C7ED6; font-weight: 700; }
h1 { font-size: 46px; color: #1F2A5C; line-height: 1.08; margin-top: 8px; }
h2 { font-size: 40px; color: #1F2A5C; line-height: 1.1; margin: 6px 0 26px; }
p.g { font-size: 24px; line-height: 1.4; color: #2b3245; max-width: 1000px; }
ul.b { list-style: none; padding: 0; }
ul.b li { font-size: 23px; line-height: 1.3; padding: 9px 0 9px 26px; position: relative; border-bottom: 1px solid #E5EBF4; }
ul.b li::before { content: ''; position: absolute; left: 0; top: 19px; width: 11px; height: 11px; background: #1C7ED6; }
.dos { display: grid; grid-template-columns: 1fr 1fr; gap: 40px; }
.cif { display: grid; grid-template-columns: repeat(4, 1fr); gap: 22px; margin-top: 20px; }
.cif div { border: 2px solid #D7E0EE; padding: 26px 18px; text-align: center; }
.cif b { display: block; font-size: 72px; color: #1F2A5C; line-height: 1; }
.cif span { font-size: 21px; color: #4b5468; }
table { width: 100%; border-collapse: collapse; font-size: 21px; }
td { padding: 9px 10px; border-bottom: 1px solid #E5EBF4; vertical-align: top; }
td.c { color: #1C7ED6; font-weight: 700; width: 70px; }
td.h { text-align: right; color: #4b5468; width: 90px; white-space: nowrap; }
.nv { background: #1C7ED6; color: #fff; font-size: 13px; font-weight: 700; padding: 2px 7px; margin-left: 8px; vertical-align: 3px; }
.tarjeta { border: 2px solid #D7E0EE; padding: 20px 22px; }
.tarjeta h3 { font-size: 24px; color: #1F2A5C; margin-bottom: 6px; }
.tarjeta p { font-size: 19px; line-height: 1.35; color: #3a4255; }
.rej { display: grid; grid-template-columns: repeat(2, 1fr); gap: 14px 18px; }
.cal td { padding: 5.5px 10px; }
.oscura { background: #1F2A5C; color: #fff; }
.oscura h1, .oscura h2 { color: #fff; }
"""

def l(cuerpo, n, clase=""):
    return f'<section class="l {clase}">{cuerpo}<div class="pie"><span>GERALDMED · {d.PROGRAMA} · {d.NIVEL}</span><span>{n}</span></div></section>'

L = []
L.append(f'''<section class="l" style="display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center">
<img src="geraldmed.jpg" style="width:210px;height:210px">
<div style="font-size:20px;font-weight:700;color:#1F2A5C;letter-spacing:.04em;margin-top:2px">PARA LA UNIVERSIDAD TECNOLÓGICA DE QUERÉTARO</div>
<div class="k" style="margin-top:46px">GERALDMED · Escuela de Atención Médica Prehospitalaria</div>
<h1 style="font-size:54px;margin-top:14px">Técnico en Atención Médica<br>Prehospitalaria · Nivel Básico</h1>
<p class="g" style="margin-top:20px">Propuesta de plan de estudios para aval universitario</p>
<p style="margin-top:44px;font-size:18px;color:#6b7280">Santiago de Querétaro, Qro. · Noviembre de 2026</p></section>''')

L.append(l(f'''<div class="k">La oportunidad</div><h2>Querétaro necesita más y mejores<br>técnicos de urgencias</h2>
<div class="dos"><ul class="b">
<li>Quien llega primero a un choque, un paro o un parto decide buena parte del desenlace.</li>
<li>Los programas de nivel básico que revisamos repiten temas y enseñan cosas que no son del nivel.</li>
<li>Dejan fuera habilidades que la operación real exige: extracción vehicular, rescate acuático, comando de incidentes.</li></ul>
<div class="tarjeta" style="align-self:start"><h3>Nuestra propuesta</h3><p>Un programa depurado, con más práctica, apegado a la NOM-034-SSA3-2013 y a las guías internacionales vigentes, con el respaldo académico de la UTEQ.</p></div></div>''', len(L) + 1))

L.append(l(f'''<div class="k">El programa</div><h2>En cifras</h2>
<div class="cif"><div><b>16</b><span>meses<br>4 cuatrimestres</span></div><div><b>9</b><span>horas<br>por semana</span></div><div><b>{len(d.MODULOS)}</b><span>módulos</span></div><div><b>3</b><span>modalidades<br>presenciales</span></div></div>
<p class="g" style="margin-top:34px">{d.horas_clase()} horas de clase, más prácticas supervisadas en hospital y en ambulancia. Cada cuatrimestre: clases con exámenes cortos, examen en la semana 12, remedial, extraordinarios y vacaciones. Cierra con prácticas finales y graduación.</p>''', len(L) + 1))

tarjetas = "".join(f'<div class="tarjeta"><div class="k" style="font-size:15px">{n}</div><div style="font-size:40px;font-weight:700;color:#1F2A5C;margin:6px 0 2px">{me} meses</div><p style="font-size:20px;color:#1b1f2e"><b>{dias}</b><br>{hor}</p><p style="margin-top:8px">{hs} horas por semana · {cu} cuatrimestres</p></div>' for n, dias, hor, hs, cu, me, det in d.MODALIDADES)
L.append(l(f'''<div class="k">Modalidades · todas presenciales</div><h2>Tres horarios, un mismo programa</h2>
<div style="display:grid;grid-template-columns:repeat(3,1fr);gap:22px">{tarjetas}</div>
<p class="g" style="margin-top:26px;font-size:21px">Mismo calendario semana por semana y misma constancia. Las mañanas respetan la entrada y salida de las escuelas de los hijos; las tardes terminan antes del último camión. Quien falta puede reponer la práctica con el otro grupo ese mismo día.</p>''', len(L) + 1))

COLOR = {"examen": "#FCEFF1", "practica": "#EEF3FA", "fuera": "#EEF3FA", "nota": "#1F2A5C"}
for cn, nom, ws in d.CALENDARIO:
    filas = "".join(f'<tr style="background:{COLOR.get(t, "#fff")}"><td class="c" style="width:90px;white-space:nowrap">{r}</td><td style="{"color:#6b7280" if t in ("remedial", "vacaciones") else ("color:#fff;font-weight:700" if t == "nota" else "")}">{E(txt)}</td></tr>' for r, t, txt, _ in ws)
    tot = sum(d.n_semanas(r) * 9 for r, t, _, _ in ws if t in ("tema", "examen", "practica", "fuera"))
    L.append(l(f'<div class="k">Cuatrimestre {cn} · {tot} horas de clase</div><h2 style="margin-bottom:14px">{E(nom)}</h2><table class="cal" style="font-size:16.5px">{filas}</table>', len(L) + 1))

grid = "".join(f'<div style="border-left:4px solid #1C7ED6;padding:4px 0 4px 14px"><div style="font-size:19px;font-weight:700;color:#1F2A5C">{E(x)}</div><div style="font-size:15px;color:#4b5468;margin-top:2px">{E(c)}</div><div style="font-size:12.5px;color:#6b7280;margin-top:3px;font-style:italic">{E(b)}</div></div>' for x, b, c in d.PEDAGOGIA)
L.append(l(f'''<div class="k">Modelo pedagógico</div><h2 style="margin-bottom:18px">Cómo enseñamos a adultos que trabajan</h2>
<div style="display:grid;grid-template-columns:1fr 1fr;gap:12px 34px">{grid}</div>''', len(L) + 1))

ses = "".join(f'<div class="tarjeta"><h3>{E(t)}</h3>' + "".join(f'<div style="display:flex;gap:12px;font-size:17px;padding:4px 0;border-bottom:1px solid #E5EBF4"><b style="width:118px;flex:none;color:#1C7ED6;font-size:15px">{h}</b><span>{E(x)}</span></div>' for h, x in fil) + '</div>' for t, fil in d.SESIONES)
fam = "".join(f'<li style="font-size:17px;padding:6px 0 6px 24px">{E(x)}</li>' for x in d.FAMILIA)
L.append(l(f'''<div class="k">Pensado para alumnos con familia</div><h2 style="margin-bottom:18px">Así es una clase</h2>
<div style="display:grid;grid-template-columns:1fr 1fr 1fr;gap:18px">{ses}<ul class="b" style="margin-top:-6px">{fam}</ul></div>''', len(L) + 1))

L.append(l(f'''<div class="k">Lo que cambia</div><h2>Lo que la calle de Querétaro pide</h2><div class="dos">
<div class="tarjeta"><h3>Reforzamos</h3><ul class="b" style="margin-top:4px">{"".join(f'<li style="font-size:19px;padding:6px 0 6px 24px">{E(n)}</li>' for n in d.REFORZADOS)}</ul></div>
<div class="tarjeta"><h3>Agregamos</h3><ul class="b" style="margin-top:4px">{"".join(f'<li style="font-size:19px;padding:6px 0 6px 24px">{E(n)}</li>' for n in d.NUEVOS)}</ul></div></div>''', len(L) + 1))

L.append(l('''<div class="k">El nivel</div><h2>Nivel básico con conocimientos de intermedio</h2>
<p class="g">El egresado se gradúa como TAMP básico, pero sale preparado para lo que de verdad se atiende en Querétaro: electrocardiografía, vía aérea con supraglóticos, farmacología, paciente diabético e hipertenso, parto y recién nacido.</p>
<p class="g" style="margin-top:22px">Lo que la NOM-034-SSA3-2013 reserva a niveles superiores se enseña para <b>reconocer, asistir y avisar</b>, no para hacerse sin supervisión. Así el programa cumple la norma y el técnico llega mejor preparado.</p>''', len(L) + 1))

dep = "".join(f'<tr><td style="width:42%;font-weight:700;color:#1F2A5C">{E(a)}</td><td>{E(b)}</td></tr>' for a, b in d.DEPURADO[:6])
L.append(l(f'<div class="k">Lo que quitamos</div><h2>Temarios de referencia, depurados</h2><table style="font-size:18px">{dep}</table>', len(L) + 1))

L.append(l('''<div class="k">Perfil de egreso</div><h2>Al terminar, el técnico puede</h2><div class="dos"><ul class="b">
<li>Evaluar escena y paciente con método (XABCDE).</li><li>Dar RCP de alta calidad, usar el DEA y dirigir un megacódigo.</li><li>Asegurar la vía aérea, incluidos supraglóticos.</li><li>Controlar hemorragias e inmovilizar al traumatizado.</li><li>Atender al paciente psiquiátrico y dar primeros auxilios psicológicos.</li></ul>
<ul class="b"><li>Obtener un ECG y reconocer ritmos de paro y elevación del ST.</li><li>Atender al diabético y al hipertenso, partos, neonatos y niños.</li><li>Extraer pacientes de vehículos y del agua.</li><li>Cubrir eventos deportivos con vendaje funcional.</li><li>Integrarse al comando de incidentes y hacer triage.</li></ul></div>''', len(L) + 1))

L.append(l(f'''<div class="k">Calidad</div><h2>Cómo se evalúa</h2><div class="dos"><ul class="b">
<li>Examen teórico 40 %, práctica con lista de cotejo 50 %, participación 10 %.</li>
<li>Mínimo 8.0 y 90 % de asistencia.</li>
<li>RCP, hemorragias, vía aérea y megacódigo se aprueban por separado.</li></ul>
<ul class="b"><li>Prácticas finales, proyecto y evaluación por estaciones (ECOE).</li>
<li>Exámenes cortos por bloque y examen del cuatrimestre (semana 12), con remedial y extraordinario.</li><li>Uniforme obligatorio desde el segundo mes.</li><li>Bitácora firmada de prácticas en hospital y ambulancia.</li>
</ul></div>''', len(L) + 1))

L.append(l('''<div class="k">La colaboración</div><h2>Qué pedimos y qué aportamos</h2><div class="dos">
<div class="tarjeta"><h3>A la UTEQ le pedimos</h3><ul class="b" style="margin-top:6px"><li style="font-size:20px">Aval académico del plan y de la constancia.</li><li style="font-size:20px">Revisión por el área académica que designe.</li><li style="font-size:20px">Explorar instalaciones y vínculo con educación continua.</li></ul></div>
<div class="tarjeta"><h3>GERALDMED aporta</h3><ul class="b" style="margin-top:6px"><li style="font-size:20px">Plan, temario, evaluaciones y coordinación.</li><li style="font-size:20px">Docentes: urgenciólogos, TAMP avanzados, instructores certificados.</li><li style="font-size:20px">Simuladores y convenios de prácticas.</li></ul></div></div>''', len(L) + 1))

L.append(f'''<section class="l oscura" style="display:flex;flex-direction:column;justify-content:center;padding-left:110px">
<div class="k" style="color:#8EC3FF">GERALDMED</div><h1 style="font-size:64px;margin-top:14px">Gracias</h1>
<p class="g" style="color:#DCE6F5;margin-top:18px">Formemos juntos a los técnicos que llegan primero.</p>
<p style="color:#A9B8D6;font-size:20px;margin-top:40px">Acompañan esta presentación: el temario completo y el resumen ejecutivo del programa.</p></section>''')

open('laminas.html', 'w').write(f'<!doctype html><html lang="es"><head><meta charset="utf-8"><style>{CSS}</style></head><body>{"".join(L)}</body></html>')
print(len(L))
