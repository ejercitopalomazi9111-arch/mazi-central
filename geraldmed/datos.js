// GERALDMED Central — datos clínicos de referencia (uso educativo / entrenamiento).
// Verificar siempre contra el protocolo institucional y la guía vigente antes de administrar.

window.BIBLIO = [
 "American Heart Association. (2025). Guías de la AHA para RCP y ACE 2025. Circulation, 152(16, Supl. 2).",
 "NAEMT. (2023). PHTLS: Soporte Vital de Trauma Prehospitalario (10.ª ed.). Jones & Bartlett.",
 "NAEMT. (2024). AMLS: Soporte Vital Médico Avanzado (4.ª ed.). Jones & Bartlett.",
 "NAEMT. (2023). EPC: Atención Pediátrica Prehospitalaria (4.ª ed.). Jones & Bartlett.",
 "AAOS. (2026). Atención del Paciente en Urgencias y su Transporte (13.ª ed.).",
 "ECSI / Jones & Bartlett. (2018). Advanced First Aid, CPR, and AED (7.ª ed.).",
 "Secretaría de Salud. (2014). NOM-034-SSA3-2013, Atención médica prehospitalaria. DOF.",
 "Secretaría de Salud. (2016). NOM-007-SSA2-2016, Atención de la mujer durante el embarazo, parto y puerperio.",
 "Secretaría de Transporte. (2024). Guía de Respuesta en Caso de Emergencia (GRE 2024)."
];

// ---- FARMACOPEDIA ----
window.FARMACOS = [
 {n:"Adrenalina (Epinefrina)", fam:"Cardiovascular", esc:["Paro cardiaco","Anafilaxia"], pres:"Ampolleta 1 mg/1 mL (1:1000)",
  dosis:"Paro: 1 mg IV/IO c/3-5 min. Anafilaxia: 0.3-0.5 mg IM en cara anterolateral del muslo, repetir c/5-15 min.",
  peso:"Pediátrico paro: 0.01 mg/kg IV/IO. Anafilaxia: 0.01 mg/kg IM (máx 0.3 mg).", via:"IV / IO / IM",
  ind:"Paro cardiorrespiratorio, anafilaxia, bradicardia refractaria.", ref:[0,1,3]},
 {n:"Amiodarona", fam:"Cardiovascular", esc:["Paro cardiaco"], pres:"Ampolleta 150 mg/3 mL",
  dosis:"FV / TV sin pulso: 300 mg IV/IO en bolo; 2.ª dosis 150 mg.",
  peso:"Pediátrico: 5 mg/kg IV/IO en bolo (puede repetir hasta 3 dosis).", via:"IV / IO",
  ind:"FV / TV sin pulso que persiste tras desfibrilación.", ref:[0]},
 {n:"Atropina", fam:"Cardiovascular", esc:["Bradicardia"], pres:"Ampolleta 1 mg/1 mL",
  dosis:"Bradicardia sintomática: 0.5 mg IV c/3-5 min, dosis máxima total 3 mg.",
  peso:"Pediátrico: 0.02 mg/kg IV (mínimo 0.1 mg).", via:"IV / IO",
  ind:"Bradicardia sintomática, intoxicación por organofosforados.", ref:[0,2]},
 {n:"Ácido acetilsalicílico (AAS)", fam:"Cardiovascular", esc:["Dolor torácico"], pres:"Tableta 300 mg",
  dosis:"SICA: 160-300 mg vía oral, masticada, lo antes posible.", peso:"No de rutina en pediatría.", via:"VO",
  ind:"Sospecha de síndrome coronario agudo sin alergia ni sangrado activo.", ref:[2,4]},
 {n:"Nitroglicerina", fam:"Cardiovascular", esc:["Dolor torácico"], pres:"Tableta/spray 0.4 mg sublingual",
  dosis:"0.4 mg SL c/5 min, hasta 3 dosis, si TA sistólica > 90 mmHg.", peso:"No en pediatría.", via:"Sublingual",
  ind:"Angina / dolor torácico isquémico.", bandera:"No administrar con TAS<90, infarto de ventrículo derecho o uso de inhibidores de la fosfodiesterasa (sildenafil).", ref:[2]},
 {n:"Salbutamol", fam:"Respiratorio", esc:["Crisis asmática"], pres:"Solución para nebulizar 5 mg/mL",
  dosis:"2.5-5 mg nebulizado con oxígeno, repetir según respuesta.", peso:"Pediátrico: 2.5 mg nebulizado.", via:"Inhalado",
  ind:"Broncoespasmo, crisis asmática, EPOC agudizado.", ref:[2,3]},
 {n:"Naloxona", fam:"Antídotos", esc:["Intoxicación"], pres:"Ampolleta 0.4 mg/1 mL",
  dosis:"0.4-2 mg IV/IM/IN, repetir c/2-3 min hasta respuesta.", peso:"Pediátrico: 0.1 mg/kg.", via:"IV / IM / Intranasal",
  ind:"Depresión respiratoria por opioides.", ref:[2]},
 {n:"Glucosa 50% (Dextrosa)", fam:"Endocrino", esc:["Hipoglucemia"], pres:"Ampolleta 50% (25 g/50 mL)",
  dosis:"25 g IV (50 mL de D50) en hipoglucemia confirmada con glucómetro.", peso:"Pediátrico: usar D25 (2-4 mL/kg) o D10.", via:"IV",
  ind:"Hipoglucemia con alteración del estado de conciencia.", ref:[2]},
 {n:"Midazolam", fam:"Neurológico", esc:["Convulsión"], pres:"Ampolleta 5 mg/5 mL o 15 mg/3 mL",
  dosis:"Crisis convulsiva: 0.1-0.2 mg/kg IM/IV; adulto 10 mg IM.", peso:"Pediátrico: 0.1-0.2 mg/kg (máx 10 mg).", via:"IM / IV / Intranasal",
  ind:"Estado epiléptico, sedación.", ref:[2,3]},
 {n:"Sulfato de magnesio", fam:"Cardiovascular", esc:["Paro cardiaco","Crisis asmática"], pres:"Ampolleta 1 g/10 mL",
  dosis:"Torsades de Pointes: 1-2 g IV. Asma grave: 2 g IV en 20 min. Eclampsia: 4-6 g IV de impregnación.", peso:"Pediátrico: 25-50 mg/kg.", via:"IV",
  ind:"Torsades, asma grave refractaria, eclampsia.", ref:[0,2]},
 {n:"Ketorolaco", fam:"Analgesia", esc:["Dolor"], pres:"Ampolleta 30 mg/1 mL",
  dosis:"30 mg IV o 60 mg IM dosis única.", peso:"No menores de 2 años.", via:"IV / IM",
  ind:"Dolor moderado a severo sin sangrado ni falla renal.", ref:[2,4]},
 {n:"Naloxona intranasal", fam:"Antídotos", esc:["Intoxicación"], pres:"Atomizador 4 mg",
  dosis:"4 mg en una narina, repetir c/2-3 min en la narina opuesta.", peso:"Igual en adolescentes.", via:"Intranasal",
  ind:"Sobredosis de opioides fuera de acceso venoso.", ref:[2]},
 {n:"Difenhidramina", fam:"Alergias", esc:["Anafilaxia"], pres:"Ampolleta 100 mg/2 mL",
  dosis:"25-50 mg IV/IM.", peso:"Pediátrico: 1 mg/kg (máx 50 mg).", via:"IV / IM",
  ind:"Reacción alérgica / anafilaxia (coadyuvante de la adrenalina).", ref:[2,3]},
 {n:"Hidrocortisona", fam:"Endocrino", esc:["Anafilaxia","Crisis asmática"], pres:"Frasco 100 mg",
  dosis:"100-200 mg IV.", peso:"Pediátrico: 2-4 mg/kg.", via:"IV",
  ind:"Anafilaxia, asma grave, insuficiencia suprarrenal.", ref:[2]},
 {n:"Ondansetrón", fam:"Gastrointestinal", esc:["Náusea"], pres:"Ampolleta 4 mg/2 mL",
  dosis:"4-8 mg IV lento.", peso:"Pediátrico: 0.1-0.15 mg/kg.", via:"IV",
  ind:"Náusea y vómito.", ref:[2]},
 {n:"Fentanilo", fam:"Analgesia", esc:["Dolor"], pres:"Ampolleta 0.5 mg/10 mL",
  dosis:"1-2 mcg/kg IV/IN lento; vigilar depresión respiratoria.", peso:"Pediátrico: 1-2 mcg/kg.", via:"IV / Intranasal",
  ind:"Dolor severo, trauma.", bandera:"Vigilar hipoventilación e hipotensión. Tener naloxona disponible.", ref:[2,4]}
];
window.FARM_FAMILIAS = ["Todas","Cardiovascular","Respiratorio","Neurológico","Analgesia","Endocrino","Alergias","Antídotos","Gastrointestinal"];

// ---- ALFACLÍNICA (protocolos) ----
window.PROTOCOLOS = [
 {id:"sica", n:"Dolor torácico / SICA", cat:"Cardiovascular", color:"r",
  rec:["Dolor retroesternal opresivo, puede irradiar a brazo izquierdo, cuello o mandíbula.","Diaforesis, náusea, disnea.","ECG de 12 derivaciones en los primeros 10 minutos."],
  manejo:["Monitorización y oxígeno solo si SpO2 < 94%.","AAS 160-300 mg masticado si no hay contraindicación.","Nitroglicerina 0.4 mg SL c/5 min (máx 3) si TAS > 90.","Analgesia y traslado a unidad con capacidad de reperfusión.","Aviso al hospital receptor (código infarto si hay elevación del ST)."],
  banderas:["Elevación del ST en el ECG.","Hipotensión, síncope o datos de choque.","Dolor que no cede con nitratos."], ref:[2,4]},
 {id:"pcr", n:"Paro cardiorrespiratorio", cat:"Reanimación", color:"r",
  rec:["Inconsciencia, sin respiración o solo boqueo, sin pulso central en 10 seg.","Confirmar ritmo con monitor: desfibrilable (FV/TV) o no desfibrilable (AESP/asistolia)."],
  manejo:["Compresiones de alta calidad: 100-120/min, 5-6 cm, permitir reexpansión completa.","Relación 30:2 (un rescatador) o continuas con vía aérea avanzada.","Minimizar interrupciones; rotar compresor cada 2 min.","Desfibrilar cuanto antes si es FV/TV sin pulso.","Adrenalina 1 mg c/3-5 min; amiodarona 300 mg tras la 3.ª descarga en ritmo desfibrilable.","Buscar y tratar causas reversibles (H y T)."],
  banderas:["Las 5 H: hipovolemia, hipoxia, hidrogeniones (acidosis), hipo/hiperkalemia, hipotermia.","Las 5 T: taponamiento, neumotórax a tensión, trombosis (coronaria/pulmonar), tóxicos."], ref:[0]},
 {id:"anafilaxia", n:"Anafilaxia", cat:"Alergias", color:"r",
  rec:["Inicio rápido tras exposición a un alérgeno.","Compromiso de piel/mucosas + vía aérea, respiración o circulación.","Urticaria, angioedema, sibilancias, hipotensión."],
  manejo:["Adrenalina 0.3-0.5 mg IM en muslo lo antes posible, repetir c/5-15 min.","Oxígeno y posición en decúbito con piernas elevadas si hay hipotensión.","Líquidos IV en bolo si hay choque.","Salbutamol nebulizado si hay broncoespasmo.","Difenhidramina e hidrocortisona como coadyuvantes."],
  banderas:["Estridor o dificultad respiratoria progresiva.","Hipotensión que no responde a adrenalina."], ref:[2,3]},
 {id:"asma", n:"Crisis asmática", cat:"Respiratorio", color:"a",
  rec:["Disnea, sibilancias, tos, uso de músculos accesorios.","Dificultad para hablar en oraciones completas en los casos graves."],
  manejo:["Posición cómoda, oxígeno para mantener SpO2 ≥ 94%.","Salbutamol 2.5-5 mg nebulizado, repetir según respuesta.","Hidrocortisona IV en crisis moderada-grave.","Sulfato de magnesio 2 g IV en crisis grave refractaria.","Traslado; vigilar fatiga respiratoria."],
  banderas:["Silencio auscultatorio, cianosis o somnolencia.","SpO2 < 90% a pesar del tratamiento."], ref:[2,3]},
 {id:"evc", n:"Enfermedad vascular cerebral", cat:"Neurológico", color:"a",
  rec:["Déficit neurológico súbito: cara, brazo, lenguaje (escala FAST/Cincinnati).","Registrar la hora de inicio de los síntomas (clave para reperfusión)."],
  manejo:["Vía aérea y oxígeno según necesidad.","Glucemia capilar (descartar hipoglucemia).","No bajar la presión de forma agresiva en campo.","Traslado rápido a unidad con capacidad de código cerebral; preaviso."],
  banderas:["Hora de inicio dentro de la ventana de tratamiento.","Deterioro del estado de conciencia."], ref:[2]},
 {id:"hipoglucemia", n:"Hipoglucemia", cat:"Endocrino", color:"a",
  rec:["Glucemia capilar baja con alteración del estado de conciencia, diaforesis, temblor.","Antecedente de diabetes / uso de insulina."],
  manejo:["Si está consciente y protege la vía aérea: carbohidratos vía oral.","Si hay alteración de la conciencia: glucosa 50% 25 g IV.","Reevaluar glucemia a los minutos.","En pediátricos usar D25 o D10."],
  banderas:["No recupera el estado de conciencia tras corregir la glucosa.","Convulsión asociada."], ref:[2]},
 {id:"trauma", n:"Trauma grave (XABCDE)", cat:"Trauma prehospitalario", color:"r",
  rec:["Mecanismo de alta energía.","Hemorragia evidente, alteración de conciencia o signos de choque."],
  manejo:["X: control de hemorragia exanguinante (presión directa, torniquete).","A: vía aérea con control cervical.","B: ventilación y oxígeno; buscar neumotórax.","C: circulación, control de hemorragias, accesos y líquidos con criterio.","D: déficit neurológico (Glasgow, pupilas, glucemia).","E: exposición y prevención de hipotermia.","Traslado al centro de trauma; no retrasar por procedimientos."],
  banderas:["Choque que no responde.","Glasgow ≤ 8 (considerar vía aérea avanzada)."], ref:[1]}
];
window.PROTO_CATS = ["Todas","Cardiovascular","Reanimación","Respiratorio","Neurológico","Endocrino","Alergias","Trauma prehospitalario"];

// ---- Catálogos FRAP ----
window.CAT = {
 sexo:["","Masculino","Femenino"],
 sangre:["","O+","O-","A+","A-","B+","B-","AB+","AB-","Desconocido"],
 tipoFrap:["Atención","Traslado"],
 causa:["Clínica","Traumática","Gineco-obstétrica"],
 firmante:["Paciente","Responsable del paciente","Paramédico que atiende","Paramédico de apoyo","Médico receptor","Médico regulador"],
 tiempos:[["llamada","Llamada"],["salida","Salida de base"],["arribo","Arribo a escena"],["traslado","Inicio de traslado"],["hospital","Llegada a hospital"],["disponible","Disponible / base"]]
};
// Rangos de referencia de signos vitales (adulto) para la escala de color
window.VITALES = [
 {k:"ta_sis", n:"TA sistólica", u:"mmHg", min:70, max:200, ok:[90,140], step:1, def:120},
 {k:"ta_dia", n:"TA diastólica", u:"mmHg", min:40, max:130, ok:[60,90], step:1, def:80},
 {k:"fc", n:"Frecuencia cardiaca", u:"lpm", min:30, max:180, ok:[60,100], step:1, def:80},
 {k:"fr", n:"Frecuencia respiratoria", u:"rpm", min:5, max:50, ok:[12,20], step:1, def:16},
 {k:"temp", n:"Temperatura", u:"°C", min:33, max:42, ok:[36,37.5], step:0.1, def:36.5},
 {k:"spo2", n:"Saturación (SpO2)", u:"%", min:70, max:100, ok:[94,100], step:1, def:98},
 {k:"glasgow", n:"Glasgow", u:"/15", min:3, max:15, ok:[14,15], step:1, def:15},
 {k:"glucosa", n:"Glucosa capilar", u:"mg/dL", min:30, max:400, ok:[70,140], step:1, def:100}
];

window.SHORT = ["AHA 2025","PHTLS 2023","AMLS 2024","EPC 2023","AAOS 2026","ECSI 2018","NOM-034","NOM-007","GRE 2024"];
