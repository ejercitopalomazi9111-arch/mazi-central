import html, re
E = html.escape
CSS = re.search(r'CSS = """(.*?)"""', open('laminas.py').read(), re.S).group(1)
CSS += """
.g3 { display: grid; grid-template-columns: repeat(3, 1fr); gap: 12px; }
.g4 { display: grid; grid-template-columns: repeat(4, 1fr); gap: 12px; }
.mini { border: 2px solid #D7E0EE; padding: 12px 14px; }
.mini b { display: block; font-size: 18px; color: #1F2A5C; line-height: 1.2; }
.mini span { display: block; font-size: 14.5px; color: #4b5468; margin-top: 4px; line-height: 1.3; }
.num { font-size: 44px; font-weight: 700; color: #1F2A5C; line-height: 1; }
.alerta { border-left: 6px solid #7E1735; background: #FCEFF1; padding: 16px 20px; font-size: 22px; line-height: 1.35; }
.t td { padding: 7px 10px; border-bottom: 1px solid #E5EBF4; font-size: 17px; vertical-align: top; }
.t td:first-child { font-weight: 700; color: #1C7ED6; white-space: nowrap; width: 150px; }
"""

L = []
def l(k, h, cuerpo):
    n = len(L) + 1
    L.append(f'<section class="l"><div class="k">{k}</div><h2 style="margin-bottom:18px">{h}</h2>{cuerpo}<div class="pie"><span>GERALDMED · Obligaciones normativas de la UTEQ en protección civil y STPS</span><span>{n}</span></div></section>')

L.append('''<section class="l" style="display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center">
<img src="geraldmed.jpg" style="width:220px;height:220px">
<div class="k" style="margin-top:26px">Protección civil · Seguridad y salud en el trabajo</div>
<h1 style="font-size:50px;margin-top:12px">Obligaciones normativas<br>de la Universidad Tecnológica de Querétaro</h1>
<p class="g" style="margin-top:16px">Para la Unidad Interna de Protección Civil y la Comisión de Seguridad e Higiene</p>
<p style="margin-top:34px;font-size:18px;color:#6b7280">Santiago de Querétaro, Qro. · Noviembre de 2026</p></section>''')

l("El punto de partida", "La UTEQ es un establecimiento de alto riesgo",
  '''<div class="alerta">El Reglamento de Protección Civil para el Municipio de Querétaro clasifica a los <b>centros educativos</b> como establecimientos de <b>alto riesgo</b> (artículo 48, fracción I, inciso m). Es la categoría con más requisitos.</div>
<p class="g" style="margin-top:24px;font-size:21px">Además cumple otros criterios de alto riesgo del mismo artículo:</p>
<div class="g3" style="margin-top:14px"><div class="mini"><b>Más de 3,000 m²</b><span>de superficie</span></div><div class="mini"><b>Más de 250 personas</b><span>de ocupación</span></div><div class="mini"><b>Subestación eléctrica</b><span>y, en su caso, sustancias químicas de laboratorio</span></div></div>''')

l("Marco normativo", "Cuatro niveles de normas aplican a la vez",
  '''<div class="g4">
<div class="mini"><b>Federal</b><span>Ley General de Protección Civil (DOF 2012, última reforma 2023) y su reglamento</span></div>
<div class="mini"><b>Estatal</b><span>Ley del Sistema Estatal de Protección Civil de Querétaro (2015, última reforma 2021)</span></div>
<div class="mini"><b>Municipal</b><span>Reglamento de Protección Civil del Municipio de Querétaro (reformas hasta 2024)</span></div>
<div class="mini"><b>Normas técnicas</b><span>NOM-003-SEGOB-2011 de señalización y Normas Oficiales Mexicanas de la STPS</span></div></div>
<p class="g" style="margin-top:28px;font-size:21px">La ley general fija la base, la estatal y la municipal la detallan, y las NOM dicen cómo se cumple técnicamente. La UTEQ es a la vez un inmueble con concentración de personas y un centro de trabajo.</p>''')

l("Ley General de Protección Civil", "Lo que exige la ley federal",
  '<table class="t">' + "".join(f"<tr><td>{a}</td><td>{E(b)}</td></tr>" for a, b in [
    ("Arts. 39 y 40", "Todo inmueble de los sectores público, privado y social debe tener Programa Interno, elaborado y vigilado por su Unidad Interna de Protección Civil."),
    ("Art. 11", "Quien elabore programas internos, capacite o asesore debe estar registrado; ese registro permite emitir la carta de corresponsabilidad."),
    ("Art. 2", "El Programa Interno incluye plan operativo, plan de continuidad de operaciones y plan de contingencias. Las brigadas cubren primeros auxilios, incendios, evacuación, búsqueda y rescate."),
    ("Art. 77", "Los eventos masivos (graduaciones, ferias, eventos deportivos) requieren un programa específico de protección civil aprobado por la autoridad."),
    ("Arts. 78 y 80", "Los inmuebles con afluencia masiva deben integrar su Unidad Interna con su propio personal.")]) + '</table>')

l("Ley estatal de Querétaro", "Lo que exige la ley estatal",
  '<table class="t">' + "".join(f"<tr><td>{a}</td><td>{E(b)}</td></tr>" for a, b in [
    ("Art. 35", "Las entidades paraestatales y organismos públicos estatales deben tener una Unidad Interna de Protección Civil en operación."),
    ("Art. 37", "El Programa Interno se actualiza cada año, por escrito y firmado por personal competente."),
    ("Art. 38", "Se entrega a la Coordinación Municipal para su revisión, aprobación y registro."),
    ("Art. 39", "Su cumplimiento es responsabilidad del titular de la institución."),
    ("Art. 41", "Fija el contenido mínimo y exige carta de corresponsabilidad de consultor registrado ante la Coordinación Estatal."),
    ("Arts. 43 y 44", "Capacitar al personal cada año y dotarlo del equipo de protección civil necesario."),
    ("Art. 84", "Concentraciones masivas: atención prehospitalaria y bomberos registrados, programa específico y seguro.")]) + '</table>')

comp = ["Organización (acta de la Unidad Interna y brigadas)", "Calendario de actividades", "Directorios e inventarios", "Identificación y evaluación de riesgos", "Señalización NOM-003-SEGOB", "Mantenimiento preventivo y correctivo", "Medidas y normas de seguridad", "Equipos y dispositivos de seguridad", "Identificación de brigadistas", "Capacitación (8 h mínimo por curso)", "Difusión y concientización", "Dos simulacros de evacuación total al año", "Subprograma de auxilio", "Subprograma de recuperación", "Plan de contingencias", "Plan de continuidad de operaciones"]
l("Programa Interno de Protección Civil", "Los 16 componentes mínimos (ley estatal, art. 41)",
  '<div class="g4">' + "".join(f'<div class="mini" style="padding:9px 12px"><b style="font-size:15.5px"><span style="display:inline;color:#1C7ED6;font-size:15.5px;margin:0">{i+1}.</span> {E(c)}</b></div>' for i, c in enumerate(comp)) + '</div>')

req = [("Programa Interno", "con carta de corresponsabilidad de tercero acreditado estatal"), ("Constancias de capacitación", "primeros auxilios, incendios y evacuación, 8 h por tema, vigencia de 1 año"), ("Seguro de responsabilidad civil", "póliza vigente"), ("Dictamen estructural", "unidad de inspección o perito"), ("Dictamen eléctrico", "unidad de inspección o perito"), ("Dictamen de gas", "si hay instalación de gas"), ("Detección de humo", "sistemas de detección de incendio"), ("Extintores", "con vigencia máxima de un año"), ("Lámparas de emergencia", "por actividades después de las 18:00 h"), ("Señalización y botiquín", "conforme a la NOM-003-SEGOB-2011"), ("Plano de evacuación", "rutas, salidas y dispositivos"), ("Bitácora de simulacros", "con fotografías"), ("DEA", "aforo de 500 personas o más, con personal capacitado"), ("Alberca", "si existe: guardavidas, equipo de rescate y señalización")]
l("Reglamento municipal", "Requisitos del visto bueno de alto riesgo (art. 49)",
  '<div class="g4">' + "".join(f'<div class="mini" style="padding:9px 12px"><b style="font-size:16px">{E(a)}</b><span style="font-size:13.5px">{E(b)}</span></div>' for a, b in req) + '</div><p style="margin-top:14px;font-size:17px;color:#4b5468">El visto bueno vale por un año y se renueva en los primeros cinco meses de cada año (art. 46).</p>')

l("Capacitación y simulacros", "Personal preparado y practicado",
  '''<div class="dos"><div><div class="num">8 h</div><p class="g" style="font-size:19px;margin-top:6px">mínimo por tema: primeros auxilios, combate de incendios y evacuación. Constancias con vigencia de un año, de instructores con registro ante la Coordinación Estatal.</p>
<div class="num" style="margin-top:20px">20 %</div><p class="g" style="font-size:19px;margin-top:6px">del personal capacitado en los tres temas, con más de 100 trabajadores, y personal capacitado en cada turno para integrar la brigada.</p></div>
<div><div class="num">2</div><p class="g" style="font-size:19px;margin-top:6px">simulacros de evacuación total al año, con hipótesis, punto de reunión externo, bitácora, fotografías y aviso previo a la autoridad. Uno puede coincidir con el Simulacro Nacional.</p>
<div class="num" style="margin-top:20px">DC-3</div><p class="g" style="font-size:19px;margin-top:6px">constancia de la STPS cuando el curso lo imparte un agente capacitador registrado. Un programa bien hecho cubre ambas autoridades.</p></div></div>''')

l("NOM-002-STPS-2010 · Incendios", "Las cifras que se revisan en una inspección",
  '<div class="g3">' + "".join(f'<div class="mini"><div class="num" style="font-size:36px">{a}</div><span style="font-size:15.5px">{E(b)}</span></div>' for a, b in [
    ("1 / 200 m²", "un extintor por cada 200 m² en riesgo alto (300 m² en ordinario)"),
    ("23 m", "recorrido máximo a un extintor para fuego clase A y C; 10 a 15 m para clase B; 10 m para cocinas (clase K)"),
    ("1.50 m", "altura máxima de colocación del extintor, visible, señalizado y sin obstáculos"),
    ("Cada mes", "revisión de cada extintor con registro; mantenimiento anual conforme a la NOM-154-SCFI-2005"),
    ("40 m", "recorrido máximo hasta la ruta de evacuación; puertas que abren hacia afuera y sin candados"),
    ("2 al año", "simulacros de incendio en riesgo alto, con brigadas, alarmas y programa anual de capacitación")]) + '</div>')

gen = [("NOM-001-STPS-2008", "Edificios: revisión anual de pisos, escaleras, barandales y salidas"), ("NOM-019-STPS-2011", "Comisión de Seguridad e Higiene con recorridos trimestrales"), ("NOM-030-STPS-2009", "Responsable, diagnóstico y programa anual de seguridad y salud"), ("NOM-035-STPS-2018", "Riesgo psicosocial: política, evaluación cada dos años y atención"), ("NOM-026-STPS-2008", "Colores y señales de seguridad; identificación de tuberías"), ("NOM-029-STPS-2011", "Mantenimiento eléctrico seguro, diagrama unifilar y autorizaciones"), ("NOM-025-STPS-2008", "Niveles de iluminación evaluados y mantenimiento de luminarias"), ("NOM-017-STPS-2024", "Equipo de protección personal según el riesgo de cada puesto")]
l("Normas de la STPS", "Las que aplican a toda la Universidad",
  '<div class="g4">' + "".join(f'<div class="mini"><b style="font-size:16.5px">{E(a)}</b><span>{E(b)}</span></div>' for a, b in gen) + '</div>')

area = [("Laboratorios", "NOM-005 y NOM-018 (sustancias químicas y hojas de seguridad), NOM-010 (contaminantes)"), ("Talleres", "NOM-004 (maquinaria), NOM-027 (soldadura), NOM-011 (ruido)"), ("Cuartos de máquinas", "NOM-020 (recipientes a presión y calderas), NOM-022 (electricidad estática y tierras)"), ("Mantenimiento", "NOM-009 (trabajos en altura), NOM-033 (cisternas y espacios confinados), NOM-036-1 (cargas)"), ("Servicio médico", "NOM-087-SEMARNAT-SSA1-2002 (residuos biológico-infecciosos)")]
l("Normas de la STPS", "Las que aplican según el área",
  '<table class="t">' + "".join(f"<tr><td>{E(a)}</td><td>{E(b)}</td></tr>" for a, b in area) + '</table><p style="margin-top:16px;font-size:17px;color:#4b5468">El diagnóstico inicial define en qué edificios y laboratorios se activa cada una.</p>')

l("Calendario", "Cada cuánto se cumple cada obligación",
  '<table class="t">' + "".join(f"<tr><td>{a}</td><td>{E(b)}</td></tr>" for a, b in [
    ("Mensual", "Revisión de extintores con registro"),
    ("Trimestral", "Recorridos de la Comisión de Seguridad e Higiene"),
    ("Enero a mayo", "Renovación del visto bueno municipal"),
    ("Anual", "Actualización y registro del Programa Interno · dos simulacros · capacitación · mantenimiento de extintores · revisión eléctrica, de gas y de edificios · programa de seguridad y salud"),
    ("Cada dos años", "Evaluación de riesgo psicosocial (NOM-035)"),
    ("Por evento", "Programa específico para eventos masivos"),
    ("Por cambio", "Nuevos dictámenes si se modifican las instalaciones o hay un siniestro")]) + '</table>')

l("Sanciones", "Lo que está en juego",
  '''<div class="g3"><div class="mini"><div class="num" style="font-size:34px">20 a 20,000</div><span style="font-size:16px">veces el salario mínimo diario de multa (ley estatal, art. 145)</span></div>
<div class="mini"><div class="num" style="font-size:34px">Clausura</div><span style="font-size:16px">temporal o definitiva, parcial o total, y suspensión de actividades o eventos</span></div>
<div class="mini"><div class="num" style="font-size:34px">36 h</div><span style="font-size:16px">de arresto administrativo como máximo</span></div></div>
<p class="g" style="margin-top:26px;font-size:20px">Son infracciones, entre otras: no tener Programa Interno o tenerlo vencido, no capacitar, no tener análisis de riesgos, no acreditar simulacros y tener señalización o equipo de seguridad deficiente (ley estatal art. 143; reglamento municipal art. 114).</p>''')

l("Siguientes pasos", "Ruta de cumplimiento propuesta",
  '<table class="t">' + "".join(f"<tr><td>{a}</td><td>{E(b)}</td></tr>" for a, b in [
    ("1. Diagnóstico", "Recorrido por cada edificio y revisión del expediente actual contra las listas del documento."),
    ("2. Matriz", "Brechas por edificio y por norma, con responsable, fecha y costo."),
    ("3. Prioridades", "Primero lo que impide el visto bueno: Programa Interno, capacitación, dictámenes y seguro."),
    ("4. Programa anual", "Capacitación y simulacros integrados para protección civil y STPS."),
    ("5. Seguimiento", "Revisión trimestral en la Comisión de Seguridad e Higiene y la Unidad Interna.")]) + '</table><p style="margin-top:16px;font-size:16px;color:#6b7280">Pendiente de confirmar por el área jurídica: el régimen laboral del personal y el alcance de las NOM de la STPS como obligación laboral.</p>')

L.append('''<section class="l" style="display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center">
<img src="geraldmed.jpg" style="width:200px;height:200px">
<h1 style="font-size:60px;margin-top:18px">Gracias</h1>
<p class="g" style="margin-top:12px">Una universidad preparada cuida a toda su comunidad.</p></section>''')

open('cu-laminas.html', 'w').write(f'<!doctype html><html lang="es"><head><meta charset="utf-8"><style>{CSS}</style></head><body>{"".join(L)}</body></html>')
print(len(L))
