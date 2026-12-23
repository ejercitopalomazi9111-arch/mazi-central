//! MAZI MACROS (Carlos, 6 dic: «un macros extremadamente configurable: iniciar en un momento dado, reproducir
//! infinitamente, que grabe y reproduzca el mouse, que se le puedan asignar tareas variadas, guardar macros, activación
//! por atajo y mover el mouse de modo humano»).
//! Aquí va lo que NO depende de Windows (el modelo, las teclas, el movimiento humano, el horario): se prueba en cualquier
//! lado. Lo que toca Windows (mandar teclas y clics, grabar con ganchos) vive en `win.rs`; la app (guardar, atajos,
//! horario, comandos) en `app.rs`.
pub mod app;
#[cfg(windows)]
pub mod win;

use serde::{Deserialize, Serialize};

fn izq() -> String { "izq".into() }
fn uno() -> u32 { 1 }
fn verdad() -> bool { true }
fn seguir() -> String { "seguir".into() }

/// Un paso de una macro. Se guardan en JSON con `"t"` diciendo de qué tipo son.
#[derive(Serialize, Deserialize, Clone, Debug, PartialEq)]
#[serde(tag = "t", rename_all = "lowercase")]
pub enum Paso {
    /// Mover el mouse a (x, y). `ms` 0 = lo que tarde una persona (o al instante sin modo humano).
    Mover { x: i32, y: i32, #[serde(default)] ms: u32 },
    /// Clic (izq, der, medio) donde esté el mouse o en (x, y). `veces` 2 = doble clic.
    Clic { #[serde(default = "izq")] boton: String, #[serde(default)] x: Option<i32>, #[serde(default)] y: Option<i32>, #[serde(default = "uno")] veces: u32 },
    /// Arrastrar de un punto a otro con el botón apretado.
    Arrastrar { x1: i32, y1: i32, x2: i32, y2: i32, #[serde(default = "izq")] boton: String },
    /// Rueda: positivo sube, negativo baja (en «muescas»).
    Rueda { cantidad: i32 },
    /// Una tecla o una combinación: «Enter», «Ctrl+C», «Alt+Tab», «Win+D», «F5».
    Tecla { tecla: String, #[serde(default = "uno")] veces: u32 },
    /// Escribir un texto letra por letra (con acentos). `ms` por letra; 0 = ritmo de persona.
    Escribir { texto: String, #[serde(default)] ms: u32 },
    /// Esperar `ms`, más un extra al azar de hasta `azar` ms.
    Esperar { ms: u32, #[serde(default)] azar: u32 },
    /// Abrir un programa, un archivo, una carpeta o una página.
    Abrir { objetivo: String },
    /// Esperar a que un punto de la pantalla tenga un color (que cargue algo). Si no llega: seguir, parar o saltar el siguiente.
    Color { x: i32, y: i32, color: String, #[serde(default)] tolerancia: u8, #[serde(default)] espera: u32, #[serde(default = "seguir")] si_no: String },
    /// Repetir lo que sigue hasta su «fin» tantas veces (0 = mientras corra la macro).
    Repetir { veces: u32 },
    Fin,
    /// Correr otra macro guardada.
    Macro { id: String },
    /// Lo grabado: movimientos, clics, rueda y teclas con sus tiempos.
    Grabacion { eventos: Vec<Evento> },
    /// Un apunte que no hace nada.
    Nota { texto: String },
}

/// Un evento grabado. `ms` = cuánto después del anterior.
#[derive(Serialize, Deserialize, Clone, Debug, PartialEq)]
pub struct Evento { pub ms: u32, pub e: Ev }
#[derive(Serialize, Deserialize, Clone, Debug, PartialEq)]
#[serde(tag = "k", rename_all = "lowercase")]
pub enum Ev {
    M { x: i32, y: i32 },
    B { b: u8, abajo: bool, x: i32, y: i32 },
    R { d: i32 },
    K { vk: u16, scan: u16, ext: bool, abajo: bool },
}

#[derive(Serialize, Deserialize, Clone, Debug, PartialEq, Default)]
pub struct Horario {
    #[serde(default)] pub activo: bool,
    /// «HH:MM» (24 h)
    #[serde(default)] pub hora: String,
    /// días de la semana: 0 domingo … 6 sábado; vacío = todos
    #[serde(default)] pub dias: Vec<u8>,
    /// «AAAA-MM-DD»: sólo ese día (una vez)
    #[serde(default)] pub fecha: String,
}

#[derive(Serialize, Deserialize, Clone, Debug, PartialEq)]
pub struct Macro {
    pub id: String,
    pub nombre: String,
    #[serde(default)] pub pasos: Vec<Paso>,
    /// vueltas: 0 = infinito (hasta que la pares)
    #[serde(default = "uno")] pub repetir: u32,
    /// pausa entre vueltas (ms)
    #[serde(default)] pub entre: u32,
    /// 1 = normal, 2 = el doble de rápido, 0.5 = la mitad
    #[serde(default = "una_vel")] pub velocidad: f32,
    /// mover el mouse como persona (curvas, acelera y frena, a veces se pasa tantito y corrige)
    #[serde(default = "verdad")] pub humano: bool,
    /// variación de los tiempos, en % (0 = siempre igual)
    #[serde(default)] pub azar: u32,
    /// atajo para correrla o pararla: «Ctrl+Alt+1»
    #[serde(default)] pub atajo: String,
    #[serde(default)] pub horario: Horario,
}
fn una_vel() -> f32 { 1.0 }

#[derive(Serialize, Deserialize, Clone, Debug, PartialEq)]
pub struct Ajustes {
    /// parar lo que esté corriendo (siempre activo)
    #[serde(default = "a_parar")] pub parar: String,
    /// empezar / terminar una grabación
    #[serde(default = "a_grabar")] pub grabar: String,
    /// llevar el mouse a la esquina de arriba a la izquierda para frenar todo
    #[serde(default = "verdad")] pub esquina: bool,
}
/// No puede ser Ctrl+Alt+Q: para Windows es AltGr+Q, que es la @ del teclado latinoamericano.
pub fn a_parar() -> String { "Ctrl+Alt+P".into() }
fn a_grabar() -> String { "Ctrl+Alt+R".into() }
impl Default for Ajustes { fn default() -> Self { Ajustes { parar: a_parar(), grabar: a_grabar(), esquina: true } } }

#[derive(Serialize, Deserialize, Clone, Debug, PartialEq, Default)]
pub struct Datos { #[serde(default)] pub macros: Vec<Macro>, #[serde(default)] pub ajustes: Ajustes }

/* ── teclas ───────────────────────────────────────────────────────────────────────────────────────────────────── */

/// Nombre de tecla (en español o inglés) → código virtual de Windows.
pub fn vk_de(nombre: &str) -> Option<u16> {
    let n = nombre.trim().to_lowercase();
    let n = n.as_str();
    if n.chars().count() == 1 {
        let c = n.chars().next()?;
        if c.is_ascii_lowercase() { return Some(c.to_ascii_uppercase() as u16); }
        if c.is_ascii_digit() { return Some(c as u16); }
    }
    if let Some(f) = n.strip_prefix('f') { if let Ok(k) = f.parse::<u16>() { if (1..=24).contains(&k) { return Some(0x6F + k); } } }
    Some(match n {
        "ctrl" | "control" => 0x11, "alt" => 0x12, "shift" | "mayus" | "mayús" => 0x10, "win" | "windows" => 0x5B,
        "enter" | "intro" => 0x0D, "esc" | "escape" => 0x1B, "tab" => 0x09, "espacio" | "space" => 0x20,
        "borrar" | "backspace" | "retroceso" => 0x08, "supr" | "suprimir" | "delete" | "del" => 0x2E, "insert" | "insertar" => 0x2D,
        "inicio" | "home" => 0x24, "fin" | "end" => 0x23, "repag" | "pageup" => 0x21, "avpag" | "pagedown" => 0x22,
        "arriba" | "up" => 0x26, "abajo" | "down" => 0x28, "izquierda" | "left" => 0x25, "derecha" | "right" => 0x27,
        "imprpant" | "printscreen" => 0x2C, "pausa" | "pause" => 0x13, "bloqmayus" | "capslock" => 0x14, "menu" | "menú" => 0x5D,
        "volsubir" | "volumeup" => 0xAF, "volbajar" | "volumedown" => 0xAE, "silencio" | "mute" => 0xAD,
        "play" | "reproducir" => 0xB3, "siguiente" => 0xB0, "anterior" => 0xB1,
        _ => return None,
    })
}
/// «Ctrl+Shift+S» → [Ctrl, Shift, S]. Error con el nombre que no se entendió.
pub fn combo(texto: &str) -> Result<Vec<u16>, String> {
    let partes: Vec<&str> = texto.split('+').map(|p| p.trim()).filter(|p| !p.is_empty()).collect();
    if partes.is_empty() { return Err("Falta la tecla.".into()); }
    partes.iter().map(|p| vk_de(p).ok_or_else(|| format!("No conozco la tecla «{p}»."))).collect()
}
/// Teclas que Windows marca como «extendidas» (flechas, Supr, Inicio…): sin la marca, algunas apps las leen como el teclado numérico.
pub fn extendida(vk: u16) -> bool { matches!(vk, 0x21..=0x28 | 0x2D | 0x2E | 0x5B | 0x5D | 0x6F | 0xA3 | 0xA5) }

/* ── la macro por dentro: los «repetir … fin» se vuelven bloques ─────────────────────────────────────────────── */

#[derive(Debug, PartialEq, Clone)]
pub enum Nodo { Paso(usize), Bloque { veces: u32, dentro: Vec<Nodo> } }

/// Lista plana → árbol. Un «fin» sin «repetir» se ignora; un «repetir» sin «fin» abarca hasta el final.
pub fn armar(pasos: &[Paso]) -> Vec<Nodo> {
    let mut pila: Vec<(u32, Vec<Nodo>)> = vec![(1, vec![])];
    for (i, p) in pasos.iter().enumerate() {
        match p {
            Paso::Repetir { veces } => pila.push((*veces, vec![])),
            Paso::Fin => if pila.len() > 1 { let (v, d) = pila.pop().unwrap(); pila.last_mut().unwrap().1.push(Nodo::Bloque { veces: v, dentro: d }); },
            Paso::Nota { .. } => {}
            _ => pila.last_mut().unwrap().1.push(Nodo::Paso(i)),
        }
    }
    while pila.len() > 1 { let (v, d) = pila.pop().unwrap(); pila.last_mut().unwrap().1.push(Nodo::Bloque { veces: v, dentro: d }); }
    pila.pop().unwrap().1
}

/* ── azar propio (sin crates): xorshift ─────────────────────────────────────────────────────────────────────── */
pub struct Azar(u64);
impl Azar {
    pub fn nuevo(semilla: u64) -> Self { Azar(semilla | 1) }
    pub fn n(&mut self) -> f64 { self.0 ^= self.0 << 13; self.0 ^= self.0 >> 7; self.0 ^= self.0 << 17; (self.0 >> 11) as f64 / (1u64 << 53) as f64 }
    pub fn entre(&mut self, a: f64, b: f64) -> f64 { a + (b - a) * self.n() }
    /// normal (Box-Muller), media 0 y desviación 1
    pub fn normal(&mut self) -> f64 { let u = self.n().max(1e-9); let v = self.n(); (-2.0 * u.ln()).sqrt() * (2.0 * std::f64::consts::PI * v).cos() }
}

/// Un tiempo con variación de ±`azar` %, y a la velocidad pedida.
pub fn tiempo(ms: u32, azar: u32, velocidad: f32, a: &mut Azar) -> u64 {
    let v = if velocidad <= 0.01 { 1.0 } else { velocidad as f64 };
    let f = if azar == 0 { 1.0 } else { 1.0 + a.entre(-1.0, 1.0) * azar.min(90) as f64 / 100.0 };
    ((ms as f64 * f) / v).max(0.0).round() as u64
}

/* ── el mouse como persona ──────────────────────────────────────────────────────────────────────────────────────
   Una persona no va en línea recta ni a velocidad pareja: arranca despacio, acelera y frena al llegar (perfil de
   «mínimo tirón»), dibuja una curva suave, tiembla un poquito, tarda más mientras más lejos (ley de Fitts) y en
   distancias largas a veces se pasa tantito y corrige. Sale una lista de puntos con su espera; el último es EXACTO. */
pub fn ruta_humana(desde: (f64, f64), hasta: (f64, f64), velocidad: f32, a: &mut Azar) -> Vec<(i32, i32, u32)> {
    let (dx, dy) = (hasta.0 - desde.0, hasta.1 - desde.1);
    let d = (dx * dx + dy * dy).sqrt();
    let fin = (hasta.0.round() as i32, hasta.1.round() as i32);
    if d < 2.0 { return vec![(fin.0, fin.1, 0)]; }
    let v = if velocidad <= 0.01 { 1.0 } else { velocidad as f64 };
    let mut puntos = Vec::new();
    /* ¿se pasa y corrige? sólo en tramos largos, a veces */
    let pasarse = d > 220.0 && a.n() < 0.3;
    let meta = if pasarse { let k = a.entre(0.03, 0.07); (hasta.0 + dx * k + a.normal() * 4.0, hasta.1 + dy * k + a.normal() * 4.0) } else { hasta };
    tramo(desde, meta, v, a, &mut puntos, 1.0);
    if pasarse {
        let ult = (meta.0, meta.1);
        let espera = a.entre(40.0, 110.0) as u32; /* se da cuenta de que se pasó */
        puntos.push((ult.0.round() as i32, ult.1.round() as i32, espera));
        tramo(ult, hasta, v, a, &mut puntos, 0.6);
    }
    if let Some(p) = puntos.last_mut() { p.0 = fin.0; p.1 = fin.1; } else { puntos.push((fin.0, fin.1, 0)); }
    puntos
}
fn tramo(desde: (f64, f64), hasta: (f64, f64), v: f64, a: &mut Azar, puntos: &mut Vec<(i32, i32, u32)>, curva: f64) {
    let (dx, dy) = (hasta.0 - desde.0, hasta.1 - desde.1);
    let d = (dx * dx + dy * dy).sqrt().max(1.0);
    /* Fitts: ~90 ms + 120 ms por cada «duplicar la distancia», con su variación de persona */
    let total = ((90.0 + 120.0 * (d / 20.0 + 1.0).log2()) * a.entre(0.85, 1.2) / v).clamp(40.0, 2500.0);
    /* curva: dos puntos de control a un lado de la recta (o en S de vez en cuando) */
    let (nx, ny) = (-dy / d, dx / d);
    let comba = (d * a.entre(0.05, 0.22)).min(140.0) * curva * if a.n() < 0.5 { 1.0 } else { -1.0 };
    let otra = if a.n() < 0.2 { -comba * 0.6 } else { comba * a.entre(0.5, 1.0) };
    let c1 = (desde.0 + dx * a.entre(0.2, 0.4) + nx * comba, desde.1 + dy * a.entre(0.2, 0.4) + ny * comba);
    let c2 = (desde.0 + dx * a.entre(0.6, 0.8) + nx * otra, desde.1 + dy * a.entre(0.6, 0.8) + ny * otra);
    let n = ((total / 8.0).round() as usize).max(3);
    let paso_ms = (total / n as f64).round() as u32;
    for i in 1..=n {
        let t = i as f64 / n as f64;
        let s = 10.0 * t.powi(3) - 15.0 * t.powi(4) + 6.0 * t.powi(5); /* mínimo tirón: suave al salir y al llegar */
        let u = 1.0 - s;
        let x = u * u * u * desde.0 + 3.0 * u * u * s * c1.0 + 3.0 * u * s * s * c2.0 + s * s * s * hasta.0;
        let y = u * u * u * desde.1 + 3.0 * u * u * s * c1.1 + 3.0 * u * s * s * c2.1 + s * s * s * hasta.1;
        let temblor = 0.7 * (1.0 - t); /* tiembla menos al llegar */
        let (x, y) = if i == n { (hasta.0, hasta.1) } else { (x + a.normal() * temblor, y + a.normal() * temblor) };
        puntos.push((x.round() as i32, y.round() as i32, paso_ms));
    }
}

/* ── el horario ─────────────────────────────────────────────────────────────────────────────────────────────── */
/// ¿Le toca ahora? `dia` 0 = domingo; `fecha` «AAAA-MM-DD»; `hm` «HH:MM».
pub fn toca(h: &Horario, fecha: &str, dia: u8, hm: &str) -> bool {
    if !h.activo || h.hora.trim().is_empty() { return false; }
    let hora = normal_hm(&h.hora);
    if hora != hm { return false; }
    if !h.fecha.trim().is_empty() { return h.fecha.trim() == fecha; }
    h.dias.is_empty() || h.dias.contains(&dia)
}
fn normal_hm(s: &str) -> String {
    let mut p = s.trim().split(':');
    let h = p.next().and_then(|x| x.trim().parse::<u32>().ok()).unwrap_or(99);
    let m = p.next().and_then(|x| x.trim().parse::<u32>().ok()).unwrap_or(99);
    format!("{h:02}:{m:02}")
}

/* ── limpiar lo grabado ─────────────────────────────────────────────────────────────────────────────────────────
   Al grabar con el atajo, se cuelan las teclas del atajo: al principio se ven soltarse (Ctrl, Alt, R arriba) y al
   final se ven apretarse. Se quita: todo «soltar» sin su «apretar» y, al final, lo apretado sin soltar. */
pub fn limpiar(ev: Vec<Evento>) -> Vec<Evento> {
    let mut abajo = std::collections::HashSet::new();
    let mut fuera = vec![false; ev.len()];
    for (i, e) in ev.iter().enumerate() {
        if let Ev::K { vk, abajo: a, .. } = e.e {
            if a { abajo.insert(vk); } else if !abajo.remove(&vk) { fuera[i] = true; }
        }
    }
    /* lo que quedó apretado al final (el atajo de parar) */
    for (i, e) in ev.iter().enumerate().rev() {
        if let Ev::K { vk, abajo: true, .. } = e.e { if abajo.contains(&vk) { fuera[i] = true; abajo.remove(&vk); } }
    }
    let mut res: Vec<Evento> = Vec::new();
    let mut deuda = 0u32;
    for (i, e) in ev.into_iter().enumerate() {
        if fuera[i] { deuda += e.ms; continue; }
        res.push(Evento { ms: e.ms + deuda, e: e.e }); deuda = 0;
    }
    if let Some(p) = res.first_mut() { p.ms = p.ms.min(300); }
    res
}

/// Validar una macro antes de guardarla: teclas que existan, colores bien escritos.
pub fn revisar(m: &Macro) -> Result<(), String> {
    if m.nombre.trim().is_empty() { return Err("La macro necesita nombre.".into()); }
    for (i, p) in m.pasos.iter().enumerate() {
        let n = i + 1;
        match p {
            Paso::Tecla { tecla, .. } => { combo(tecla).map_err(|e| format!("Paso {n}: {e}"))?; }
            Paso::Color { color, .. } => { color_de(color).ok_or_else(|| format!("Paso {n}: el color va como #RRGGBB."))?; }
            Paso::Clic { boton, .. } | Paso::Arrastrar { boton, .. } => { if !["izq", "der", "medio"].contains(&boton.as_str()) { return Err(format!("Paso {n}: botón izq, der o medio.")); } }
            _ => {}
        }
    }
    Ok(())
}
pub fn color_de(s: &str) -> Option<(u8, u8, u8)> {
    let h = s.trim().trim_start_matches('#');
    if h.len() != 6 { return None; }
    let v = u32::from_str_radix(h, 16).ok()?;
    Some(((v >> 16) as u8, (v >> 8) as u8, v as u8))
}
pub fn parecido(a: (u8, u8, u8), b: (u8, u8, u8), tol: u8) -> bool {
    (a.0 as i16 - b.0 as i16).abs() <= tol as i16 && (a.1 as i16 - b.1 as i16).abs() <= tol as i16 && (a.2 as i16 - b.2 as i16).abs() <= tol as i16
}

#[cfg(test)]
mod pruebas {
    use super::*;
    #[test]
    fn teclas() {
        assert_eq!(combo("Ctrl+Shift+S").unwrap(), vec![0x11, 0x10, b'S' as u16]);
        assert_eq!(combo("alt + tab").unwrap(), vec![0x12, 0x09]);
        assert_eq!(combo("F5").unwrap(), vec![0x74]);
        assert_eq!(combo("Win+D").unwrap(), vec![0x5B, b'D' as u16]);
        assert_eq!(combo("Enter").unwrap(), vec![0x0D]);
        assert!(combo("Ctrl+Patito").unwrap_err().contains("Patito"));
        assert!(extendida(0x25) && !extendida(0x41));
    }
    #[test]
    fn repetir_y_fin() {
        let p = vec![Paso::Esperar { ms: 1, azar: 0 }, Paso::Repetir { veces: 3 }, Paso::Rueda { cantidad: 1 }, Paso::Repetir { veces: 2 }, Paso::Rueda { cantidad: -1 }, Paso::Fin, Paso::Fin, Paso::Nota { texto: "x".into() }, Paso::Esperar { ms: 2, azar: 0 }];
        assert_eq!(armar(&p), vec![Nodo::Paso(0), Nodo::Bloque { veces: 3, dentro: vec![Nodo::Paso(2), Nodo::Bloque { veces: 2, dentro: vec![Nodo::Paso(4)] }] }, Nodo::Paso(8)]);
        let sin_fin = vec![Paso::Repetir { veces: 0 }, Paso::Rueda { cantidad: 1 }];
        assert_eq!(armar(&sin_fin), vec![Nodo::Bloque { veces: 0, dentro: vec![Nodo::Paso(1)] }], "repetir sin fin abarca hasta el final");
        assert_eq!(armar(&[Paso::Fin, Paso::Rueda { cantidad: 1 }]), vec![Nodo::Paso(1)], "un fin suelto no truena");
    }
    #[test]
    fn mouse_humano() {
        let mut a = Azar::nuevo(42);
        for _ in 0..200 {
            let desde = (a.entre(0.0, 1366.0), a.entre(0.0, 768.0));
            let hasta = (a.entre(0.0, 1366.0), a.entre(0.0, 768.0));
            let r = ruta_humana(desde, hasta, 1.0, &mut a);
            let u = r.last().unwrap();
            assert_eq!((u.0, u.1), (hasta.0.round() as i32, hasta.1.round() as i32), "llega EXACTO");
            let total: u32 = r.iter().map(|p| p.2).sum();
            assert!(total < 3200, "no se tarda una eternidad: {total} ms");
            for w in r.windows(2) { let s = (((w[1].0 - w[0].0).pow(2) + (w[1].1 - w[0].1).pow(2)) as f64).sqrt(); assert!(s < 160.0, "sin brincos: {s}"); }
        }
        /* lejos tarda más que cerca (Fitts) y a doble velocidad, la mitad */
        let t = |d: f64, v: f32| -> u32 { let mut a = Azar::nuevo(7); (0..40).map(|_| ruta_humana((0.0, 0.0), (d, 0.0), v, &mut a).iter().map(|p| p.2).sum::<u32>()).sum::<u32>() / 40 };
        assert!(t(900.0, 1.0) > t(60.0, 1.0) + 150);
        assert!(t(400.0, 2.0) * 3 < t(400.0, 1.0) * 2);
        /* no va en línea recta */
        let mut a = Azar::nuevo(3); let r = ruta_humana((0.0, 0.0), (600.0, 0.0), 1.0, &mut a);
        assert!(r.iter().map(|p| p.1.abs()).max().unwrap() > 8, "hace curva");
        assert_eq!(ruta_humana((5.0, 5.0), (5.4, 5.0), 1.0, &mut a), vec![(5, 5, 0)]);
    }
    #[test]
    fn horario() {
        let h = Horario { activo: true, hora: "7:05".into(), dias: vec![1, 2, 3, 4, 5], fecha: String::new() };
        assert!(toca(&h, "2026-12-07", 1, "07:05"));
        assert!(!toca(&h, "2026-12-06", 0, "07:05"), "domingo no");
        assert!(!toca(&h, "2026-12-07", 1, "07:06"));
        let una = Horario { activo: true, hora: "21:30".into(), dias: vec![], fecha: "2026-12-24".into() };
        assert!(toca(&una, "2026-12-24", 4, "21:30") && !toca(&una, "2026-12-25", 5, "21:30"));
        assert!(!toca(&Horario { activo: false, ..h.clone() }, "2026-12-07", 1, "07:05"), "apagado no corre");
    }
    #[test]
    fn grabacion_sin_el_atajo() {
        let k = |vk, abajo| Evento { ms: 10, e: Ev::K { vk, scan: 0, ext: false, abajo } };
        let m = Evento { ms: 10, e: Ev::M { x: 1, y: 1 } };
        /* al empezar se sueltan Ctrl+Alt+R; en medio escribe «a»; al final aprieta Ctrl+Alt+R para parar */
        let ev = vec![k(0x52, false), k(0x12, false), k(0x11, false), m.clone(), k(0x41, true), k(0x41, false), k(0x11, true), k(0x12, true), k(0x52, true)];
        let l = limpiar(ev);
        assert_eq!(l.len(), 3, "queda el mouse y la «a»: {l:?}");
        assert_eq!(l[0].ms, 40, "el tiempo de lo quitado se suma al siguiente");
    }
    #[test]
    fn guardar_y_leer() {
        let m = Macro { id: "a".into(), nombre: "Prueba".into(), pasos: vec![Paso::Clic { boton: "izq".into(), x: Some(10), y: Some(20), veces: 2 }, Paso::Tecla { tecla: "Ctrl+S".into(), veces: 1 }, Paso::Grabacion { eventos: vec![Evento { ms: 5, e: Ev::B { b: 0, abajo: true, x: 3, y: 4 } }] }],
            repetir: 0, entre: 500, velocidad: 1.5, humano: true, azar: 10, atajo: "Ctrl+Alt+1".into(), horario: Horario::default() };
        let j = serde_json::to_string(&Datos { macros: vec![m.clone()], ajustes: Ajustes::default() }).unwrap();
        let d: Datos = serde_json::from_str(&j).unwrap();
        assert_eq!(d.macros[0], m);
        let minima: Macro = serde_json::from_str(r#"{"id":"x","nombre":"y","pasos":[{"t":"clic"},{"t":"esperar","ms":100}]}"#).unwrap();
        assert_eq!(minima.repetir, 1); assert!(minima.humano); assert_eq!(minima.velocidad, 1.0);
        assert!(revisar(&minima).is_ok());
        assert!(revisar(&Macro { pasos: vec![Paso::Tecla { tecla: "Ctrl+Nada".into(), veces: 1 }], ..minima.clone() }).unwrap_err().starts_with("Paso 1"));
        assert_eq!(color_de("#FF8000"), Some((255, 128, 0)));
        assert!(parecido((250, 130, 0), (255, 128, 0), 6) && !parecido((200, 128, 0), (255, 128, 0), 6));
    }
    #[test]
    fn tiempos() {
        let mut a = Azar::nuevo(1);
        assert_eq!(tiempo(1000, 0, 2.0, &mut a), 500);
        for _ in 0..100 { let t = tiempo(1000, 20, 1.0, &mut a); assert!((800..=1200).contains(&t)); }
    }
}
