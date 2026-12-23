//! La app de macros: correr (con un «par de manos» que en Windows son de verdad y en las pruebas de mentiras),
//! guardar en %APPDATA%, atajos que se registran solos, el horario y los comandos que usa la ventana.
use super::*;
use std::sync::atomic::{AtomicBool, Ordering};
use std::sync::{Arc, Mutex};

/// Lo que una macro le hace a la computadora. En Windows es `win`; en las pruebas, un cuaderno que apunta todo.
pub trait Manos: Sync {
    fn mover(&self, x: i32, y: i32);
    fn cursor(&self) -> (i32, i32);
    fn boton(&self, b: u8, abajo: bool);
    fn rueda(&self, n: i32);
    fn tecla(&self, vk: u16, scan: u16, ext: bool, abajo: bool);
    fn letra(&self, c: char);
    fn color(&self, x: i32, y: i32) -> (u8, u8, u8);
    fn abrir(&self, objetivo: &str) -> Result<(), String>;
    fn esquina(&self) -> (i32, i32);
    /// esperar de verdad (en las pruebas no se espera: sólo se suma)
    fn dormir(&self, ms: u64);
}

fn num_boton(b: &str) -> u8 { match b { "der" => 1, "medio" => 2, _ => 0 } }

pub struct Corrida<'a> {
    pub manos: &'a dyn Manos,
    pub parar: &'a AtomicBool,
    pub esquina: bool,
    pub todas: &'a [Macro],
    pub aviso: &'a (dyn Fn(u32, usize) + Sync),
    pub azar: Azar,
    ultimo: Option<(i32, i32)>,
    hondura: u32,
}
#[derive(Debug, PartialEq)]
pub enum Salida { Termino, Parada, Error(String) }

impl<'a> Corrida<'a> {
    pub fn nueva(manos: &'a dyn Manos, parar: &'a AtomicBool, esquina: bool, todas: &'a [Macro], aviso: &'a (dyn Fn(u32, usize) + Sync), semilla: u64) -> Self {
        Corrida { manos, parar, esquina, todas, aviso, azar: Azar::nuevo(semilla), ultimo: None, hondura: 0 }
    }
    /// ¿Hay que frenar? Por el botón/atajo, o porque Carlos llevó el mouse a la esquina de arriba a la izquierda.
    fn frenar(&self) -> bool {
        if self.parar.load(Ordering::SeqCst) { return true; }
        if self.esquina {
            let (cx, cy) = self.manos.cursor(); let (ex, ey) = self.manos.esquina();
            let en_esquina = (cx - ex).abs() <= 2 && (cy - ey).abs() <= 2;
            let lo_puse_yo = self.ultimo.map_or(false, |(x, y)| (x - ex).abs() <= 2 && (y - ey).abs() <= 2);
            if en_esquina && !lo_puse_yo { self.parar.store(true, Ordering::SeqCst); return true; }
        }
        false
    }
    fn dormir(&self, ms: u64) -> bool {
        let mut falta = ms;
        loop {
            if self.frenar() { return false; }
            if falta == 0 { return true; }
            let t = falta.min(15); self.manos.dormir(t); falta -= t;
        }
    }
    fn llevar(&mut self, m: &Macro, x: i32, y: i32, ms: u32) -> bool {
        let desde = self.manos.cursor();
        if m.humano && ms == 0 {
            for (px, py, espera) in ruta_humana((desde.0 as f64, desde.1 as f64), (x as f64, y as f64), m.velocidad, &mut self.azar) {
                if !self.dormir(espera as u64) { return false; }
                self.manos.mover(px, py); self.ultimo = Some((px, py));
            }
        } else if ms > 0 {
            let n = (ms / 10).max(1) as i32;
            for i in 1..=n {
                if !self.dormir((ms as u64 / n as u64).max(1)) { return false; }
                let (px, py) = (desde.0 + (x - desde.0) * i / n, desde.1 + (y - desde.1) * i / n);
                self.manos.mover(px, py); self.ultimo = Some((px, py));
            }
        } else { self.manos.mover(x, y); self.ultimo = Some((x, y)); }
        true
    }
    /// pausita de persona (o fija sin modo humano)
    fn pausa(&mut self, m: &Macro, de: f64, a: f64) -> bool {
        let ms = if m.humano { self.azar.entre(de, a) } else { de } / m.velocidad.max(0.05) as f64;
        self.dormir(ms as u64)
    }
    fn clic(&mut self, m: &Macro, b: u8, veces: u32) -> bool {
        for v in 0..veces.max(1) {
            if v > 0 && !self.pausa(m, 70.0, 140.0) { return false; }
            self.manos.boton(b, true);
            if !self.pausa(m, 45.0, 115.0) { self.manos.boton(b, false); return false; }
            self.manos.boton(b, false);
        }
        true
    }

    /// Corre la macro entera con sus vueltas. 0 vueltas = hasta que la paren.
    pub fn correr(&mut self, m: &Macro) -> Salida {
        let nodos = armar(&m.pasos);
        let mut vuelta = 0u32;
        loop {
            vuelta += 1;
            match self.nodos(m, &nodos, vuelta) { Ok(true) => {}, Ok(false) => return Salida::Parada, Err(e) => return Salida::Error(e) }
            if m.repetir != 0 && vuelta >= m.repetir { return Salida::Termino; }
            let entre = tiempo(m.entre.max(1), m.azar, m.velocidad, &mut self.azar);
            if !self.dormir(entre) { return Salida::Parada; }
        }
    }
    fn nodos(&mut self, m: &Macro, nodos: &[Nodo], vuelta: u32) -> Result<bool, String> {
        let mut saltar = false;
        for n in nodos {
            if saltar { saltar = false; continue; }
            if self.frenar() { return Ok(false); }
            match n {
                Nodo::Bloque { veces, dentro } => {
                    let mut i = 0;
                    while *veces == 0 || i < *veces { i += 1; if !self.nodos(m, dentro, vuelta)? { return Ok(false); } }
                }
                Nodo::Paso(i) => {
                    (self.aviso)(vuelta, *i);
                    match self.paso(m, &m.pasos[*i])? { Hecho::Si => {}, Hecho::Parar => return Ok(false), Hecho::Saltar => saltar = true }
                }
            }
        }
        Ok(true)
    }
    fn paso(&mut self, m: &Macro, p: &Paso) -> Result<Hecho, String> {
        let ok = |b: bool| if b { Hecho::Si } else { Hecho::Parar };
        Ok(match p {
            Paso::Mover { x, y, ms } => ok(self.llevar(m, *x, *y, *ms)),
            Paso::Clic { boton, x, y, veces } => {
                if let (Some(x), Some(y)) = (x, y) { if !self.llevar(m, *x, *y, 0) || !self.pausa(m, 40.0, 120.0) { return Ok(Hecho::Parar); } }
                ok(self.clic(m, num_boton(boton), *veces))
            }
            Paso::Arrastrar { x1, y1, x2, y2, boton } => {
                let b = num_boton(boton);
                if !self.llevar(m, *x1, *y1, 0) || !self.pausa(m, 60.0, 140.0) { return Ok(Hecho::Parar); }
                self.manos.boton(b, true);
                let llego = self.pausa(m, 80.0, 160.0) && self.llevar(m, *x2, *y2, 0) && self.pausa(m, 60.0, 140.0);
                self.manos.boton(b, false);
                ok(llego)
            }
            Paso::Rueda { cantidad } => {
                let s = cantidad.signum();
                for _ in 0..cantidad.abs() { self.manos.rueda(s); if !self.pausa(m, 25.0, 70.0) { return Ok(Hecho::Parar); } }
                Hecho::Si
            }
            Paso::Tecla { tecla, veces } => {
                let vks = combo(tecla)?;
                for v in 0..(*veces).max(1) {
                    if v > 0 && !self.pausa(m, 60.0, 160.0) { return Ok(Hecho::Parar); }
                    for (i, vk) in vks.iter().enumerate() { if i > 0 { self.pausa(m, 15.0, 45.0); } self.manos.tecla(*vk, 0, extendida(*vk), true); }
                    self.pausa(m, 40.0, 100.0);
                    for vk in vks.iter().rev() { self.manos.tecla(*vk, 0, extendida(*vk), false); self.pausa(m, 10.0, 35.0); }
                }
                Hecho::Si
            }
            Paso::Escribir { texto, ms } => {
                for c in texto.chars() {
                    if c == '\n' { self.manos.tecla(0x0D, 0, false, true); self.manos.tecla(0x0D, 0, false, false); } else { self.manos.letra(c); }
                    let espera = if *ms > 0 { tiempo(*ms, m.azar, m.velocidad, &mut self.azar) }
                        else if m.humano { let mut t = self.azar.entre(45.0, 150.0); if c == ' ' && self.azar.n() < 0.08 { t += self.azar.entre(150.0, 450.0); } (t / m.velocidad.max(0.05) as f64) as u64 }
                        else { 0 };
                    if !self.dormir(espera) { return Ok(Hecho::Parar); }
                }
                Hecho::Si
            }
            Paso::Esperar { ms, azar } => {
                let extra = if *azar > 0 { self.azar.entre(0.0, *azar as f64) as u32 } else { 0 };
                let t = tiempo(ms + extra, m.azar, m.velocidad, &mut self.azar);
                ok(self.dormir(t))
            }
            Paso::Abrir { objetivo } => { self.manos.abrir(objetivo)?; Hecho::Si }
            Paso::Color { x, y, color, tolerancia, espera, si_no } => {
                let quiero = color_de(color).ok_or("Color mal escrito.")?;
                let mut pasado = 0u32;
                loop {
                    if parecido(self.manos.color(*x, *y), quiero, *tolerancia) { break Hecho::Si; }
                    if *espera != 0 && pasado >= *espera {
                        break match si_no.as_str() { "parar" => return Err(format!("El punto ({x}, {y}) nunca se puso {color}.")), "saltar" => Hecho::Saltar, _ => Hecho::Si };
                    }
                    if !self.dormir(100) { break Hecho::Parar; }
                    pasado += 100;
                }
            }
            Paso::Macro { id } => {
                if self.hondura >= 5 { return Err("Demasiadas macros adentro de macros (¿una se llama a sí misma?).".into()); }
                let otra = self.todas.iter().find(|x| &x.id == id).ok_or("Esa macro ya no existe.")?.clone();
                self.hondura += 1;
                let r = self.nodos(&otra, &armar(&otra.pasos), 1);
                self.hondura -= 1;
                ok(r?)
            }
            Paso::Grabacion { eventos } => {
                let v = m.velocidad.max(0.05) as f64;
                for e in eventos {
                    if !self.dormir((e.ms as f64 / v) as u64) { return Ok(Hecho::Parar); }
                    match e.e {
                        Ev::M { x, y } => { self.manos.mover(x, y); self.ultimo = Some((x, y)); }
                        Ev::B { b, abajo, x, y } => { self.manos.mover(x, y); self.ultimo = Some((x, y)); self.manos.boton(b, abajo); }
                        Ev::R { d } => self.manos.rueda(d),
                        Ev::K { vk, scan, ext, abajo } => self.manos.tecla(vk, scan, ext, abajo),
                    }
                }
                Hecho::Si
            }
            Paso::Repetir { .. } | Paso::Fin | Paso::Nota { .. } => Hecho::Si,
        })
    }
}
enum Hecho { Si, Parar, Saltar }

/* ── en la app ──────────────────────────────────────────────────────────────────────────────────────────────── */
static DATOS: Mutex<Option<Datos>> = Mutex::new(None);
static ARCHIVO: Mutex<Option<std::path::PathBuf>> = Mutex::new(None);
static CORRIENDO: Mutex<Option<(String, Arc<AtomicBool>)>> = Mutex::new(None);
/// atajo (su id) → qué hace
static ATAJOS: Mutex<Vec<(u32, Accion, tauri_plugin_global_shortcut::Shortcut)>> = Mutex::new(Vec::new());
#[derive(Clone, Debug)]
enum Accion { Parar, Grabar, Correr(String) }
/// atajos que ya usa la barra y no se pueden tomar
pub const OCUPADOS: [&str; 4] = ["Alt+Space", "Ctrl+Alt+M", "Ctrl+Alt+Shift+M", "Ctrl+Alt+Space"];

#[derive(serde::Serialize, Clone)]
pub struct Estado { pub corriendo: Option<String>, pub vuelta: u32, pub paso: i64, pub mensaje: String }

pub fn datos() -> Datos { DATOS.lock().unwrap().clone().unwrap_or_default() }

/// «Ctrl+Alt+1», «Mayús+F5», «Ctrl+Espacio» → atajo de Windows.
pub fn a_atajo(t: &str) -> Result<tauri_plugin_global_shortcut::Shortcut, String> {
    let partes: Vec<String> = t.split('+').map(|p| p.trim()).filter(|p| !p.is_empty()).map(|p| match p.to_lowercase().as_str() {
        "mayús" | "mayus" => "Shift".into(), "espacio" => "Space".into(), "intro" => "Enter".into(), "supr" => "Delete".into(),
        "inicio" => "Home".into(), "fin" => "End".into(), "arriba" => "ArrowUp".into(), "abajo" => "ArrowDown".into(),
        "izquierda" => "ArrowLeft".into(), "derecha" => "ArrowRight".into(), "win" => "Super".into(), _ => p.to_string() }).collect();
    if partes.len() < 2 && !partes.first().map_or(false, |p| p.to_uppercase().starts_with('F') && p.len() <= 3) {
        return Err(format!("«{t}»: usa una combinación (Ctrl+Alt+1) o una tecla F."));
    }
    partes.join("+").parse::<tauri_plugin_global_shortcut::Shortcut>().map_err(|_| format!("No entiendo el atajo «{t}»."))
}

/// Ctrl+Alt+Q es AltGr+Q: con ese atajo tomado no se puede escribir la @ en el teclado latinoamericano.
const ARROBA: &str = "Ctrl+Alt+Q";
fn es_arroba(t: &str) -> bool { matches!((a_atajo(t), a_atajo(ARROBA)), (Ok(a), Ok(b)) if a.id() == b.id()) }
/// Quien ya tenía guardado el freno de antes (Ctrl+Alt+Q) pasa al nuevo; si el nuevo ya lo usa otra cosa, se queda sin atajo.
fn soltar_arroba(d: &mut Datos) {
    if es_arroba(&d.ajustes.grabar) { d.ajustes.grabar.clear(); }
    for m in &mut d.macros { if es_arroba(&m.atajo) { m.atajo.clear(); } }
    if es_arroba(&d.ajustes.parar) {
        let nuevo = super::a_parar();
        let id = a_atajo(&nuevo).ok().map(|s| s.id());
        let usado = std::iter::once(&d.ajustes.grabar).chain(d.macros.iter().map(|m| &m.atajo)).any(|t| a_atajo(t).ok().map(|s| s.id()) == id);
        d.ajustes.parar = if usado { String::new() } else { nuevo };
    }
}

pub fn cargar(ruta: std::path::PathBuf) {
    let mut d: Datos = std::fs::read_to_string(&ruta).ok().and_then(|s| serde_json::from_str(&s).ok()).unwrap_or_default();
    soltar_arroba(&mut d);
    *ARCHIVO.lock().unwrap() = Some(ruta);
    *DATOS.lock().unwrap() = Some(d);
}

/// Revisa todo (nombres, teclas, atajos sin repetir ni chocar con la barra) y guarda en el disco.
pub fn guardar(app: &tauri::AppHandle, d: Datos) -> Result<(), String> {
    for m in &d.macros { revisar(m)?; }
    let mut vistos: Vec<(u32, String)> = OCUPADOS.iter().filter_map(|o| a_atajo(o).ok().map(|s| (s.id(), format!("la barra ({o})")))).collect();
    let mut checar = |t: &str, quien: String| -> Result<(), String> {
        if t.trim().is_empty() { return Ok(()); }
        let s = a_atajo(t)?;
        if es_arroba(t) { return Err(format!("{t} es la @ del teclado; usa otro atajo.")); }
        if let Some((_, otro)) = vistos.iter().find(|(id, _)| *id == s.id()) { return Err(format!("{t} ya lo usa {otro}.")); }
        vistos.push((s.id(), quien)); Ok(())
    };
    checar(&d.ajustes.parar, "«Parar todo»".into())?;
    checar(&d.ajustes.grabar, "«Grabar»".into())?;
    for m in &d.macros { checar(&m.atajo, format!("«{}»", m.nombre))?; }
    let ruta = ARCHIVO.lock().unwrap().clone().ok_or("Sin carpeta para guardar.")?;
    if let Some(p) = ruta.parent() { std::fs::create_dir_all(p).map_err(|e| e.to_string())?; }
    let tmp = ruta.with_extension("json.tmp");
    std::fs::write(&tmp, serde_json::to_vec_pretty(&d).map_err(|e| e.to_string())?).map_err(|e| format!("No pude guardar: {e}"))?;
    std::fs::rename(&tmp, &ruta).map_err(|e| format!("No pude guardar: {e}"))?;
    *DATOS.lock().unwrap() = Some(d);
    registrar(app);
    Ok(())
}

/// Vuelve a poner los atajos de las macros (los de la barra no se tocan).
pub fn registrar(app: &tauri::AppHandle) {
    use tauri_plugin_global_shortcut::GlobalShortcutExt;
    let gs = app.global_shortcut();
    let mut lista = ATAJOS.lock().unwrap();
    for (_, _, s) in lista.drain(..) { let _ = gs.unregister(s); }
    let d = datos();
    let mut poner = |t: &str, a: Accion| { if let Ok(s) = a_atajo(t) { if gs.register(s).is_ok() { lista.push((s.id(), a, s)); } } };
    poner(&d.ajustes.parar, Accion::Parar);
    poner(&d.ajustes.grabar, Accion::Grabar);
    for m in &d.macros { if !m.atajo.trim().is_empty() { poner(&m.atajo, Accion::Correr(m.id.clone())); } }
}
/// Lo llama el manejador de atajos de la barra con los que no son suyos.
pub fn en_atajo(app: &tauri::AppHandle, id: u32) {
    let a = ATAJOS.lock().unwrap().iter().find(|(i, _, _)| *i == id).map(|(_, a, _)| a.clone());
    match a {
        Some(Accion::Parar) => parar(),
        Some(Accion::Grabar) => { let _ = grabar(app); }
        Some(Accion::Correr(mid)) => {
            let ya = CORRIENDO.lock().unwrap().as_ref().map(|(i, _)| i == &mid).unwrap_or(false);
            if ya { parar(); } else { let _ = correr(app, &mid); }
        }
        None => {}
    }
}

pub fn parar() { if let Some((_, p)) = CORRIENDO.lock().unwrap().as_ref() { p.store(true, Ordering::SeqCst); } }
pub fn corriendo() -> Option<String> { CORRIENDO.lock().unwrap().as_ref().map(|(i, _)| i.clone()) }

/// Corre una macro en su propio hilo (si ya corría otra, la para primero).
pub fn correr(app: &tauri::AppHandle, id: &str) -> Result<(), String> {
    use tauri::Emitter;
    let d = datos();
    let m = d.macros.iter().find(|m| m.id == id).cloned().ok_or("Esa macro no existe.")?;
    parar();
    for _ in 0..50 { if CORRIENDO.lock().unwrap().is_none() { break; } std::thread::sleep(std::time::Duration::from_millis(20)); }
    let alto = Arc::new(AtomicBool::new(false));
    *CORRIENDO.lock().unwrap() = Some((m.id.clone(), alto.clone()));
    let app = app.clone();
    let esquina = d.ajustes.esquina;
    std::thread::spawn(move || {
        let _ = app.emit("macro-estado", Estado { corriendo: Some(m.id.clone()), vuelta: 1, paso: -1, mensaje: format!("Corriendo «{}»", m.nombre) });
        let a2 = app.clone(); let mid = m.id.clone();
        let ultimo = Mutex::new(std::time::Instant::now() - std::time::Duration::from_secs(1));
        let aviso = move |vuelta: u32, paso: usize| {
            /* a la ventana, máximo 10 veces por segundo */
            let mut u = ultimo.lock().unwrap();
            if u.elapsed().as_millis() >= 100 { *u = std::time::Instant::now(); let _ = a2.emit("macro-estado", Estado { corriendo: Some(mid.clone()), vuelta, paso: paso as i64, mensaje: String::new() }); }
        };
        let manos = Reales;
        let semilla = std::time::SystemTime::now().duration_since(std::time::UNIX_EPOCH).map(|d| d.as_nanos() as u64).unwrap_or(9);
        let mut c = Corrida::nueva(&manos, &alto, esquina, &d.macros, &aviso, semilla);
        let fin = c.correr(&m);
        *CORRIENDO.lock().unwrap() = None;
        let mensaje = match fin { Salida::Termino => format!("«{}» terminó", m.nombre), Salida::Parada => format!("«{}» parada", m.nombre), Salida::Error(e) => format!("«{}»: {e}", m.nombre) };
        let _ = app.emit("macro-estado", Estado { corriendo: None, vuelta: 0, paso: -1, mensaje });
    });
    Ok(())
}

/// Empieza o termina de grabar. Al terminar, lo grabado llega a la ventana como «macro-grabado».
pub fn grabar(app: &tauri::AppHandle) -> Result<bool, String> {
    use tauri::{Emitter, Manager};
    #[cfg(windows)]
    {
        if super::win::GRABANDO.load(Ordering::SeqCst) {
            let ev = limpiar(super::win::grabar_parar());
            let _ = app.emit("macro-grabado", ev);
            if let Some(w) = app.get_webview_window("macros") { let _ = w.unminimize(); let _ = w.show(); let _ = w.set_focus(); }
            let _ = app.emit("macro-grabando", false);
            return Ok(false);
        }
        if corriendo().is_some() { return Err("Para la macro que está corriendo antes de grabar.".into()); }
        if let Some(w) = app.get_webview_window("macros") { let _ = w.minimize(); }
        std::thread::sleep(std::time::Duration::from_millis(250));
        super::win::grabar_empezar();
        let _ = app.emit("macro-grabando", true);
        return Ok(true);
    }
    #[cfg(not(windows))] { let _ = (app.emit("macro-grabando", false), app.get_webview_window("macros")); Err("sólo en Windows".into()) }
}

/// Esconde la ventana, espera un clic en cualquier parte de la pantalla y regresa ese punto con su color.
#[derive(serde::Serialize)]
pub struct Punto { pub x: i32, pub y: i32, pub color: String }
pub fn tomar(app: &tauri::AppHandle) -> Result<Option<Punto>, String> {
    use tauri::Manager;
    #[cfg(windows)]
    {
        if let Some(w) = app.get_webview_window("macros") { let _ = w.minimize(); }
        std::thread::sleep(std::time::Duration::from_millis(250));
        let p = super::win::tomar_punto();
        std::thread::sleep(std::time::Duration::from_millis(60));
        let r = p.map(|(x, y)| { let c = super::win::color(x, y); Punto { x, y, color: format!("#{:02X}{:02X}{:02X}", c.0, c.1, c.2) } });
        if let Some(w) = app.get_webview_window("macros") { let _ = w.unminimize(); let _ = w.set_focus(); }
        return Ok(r);
    }
    #[cfg(not(windows))] { let _ = app.get_webview_window("macros"); Err("sólo en Windows".into()) }
}

/// El horario: cada 15 s mira la hora; una macro corre una sola vez por minuto que le toca.
pub fn programador(app: tauri::AppHandle) {
    std::thread::spawn(move || {
        let mut hecho: Vec<String> = Vec::new();
        loop {
            std::thread::sleep(std::time::Duration::from_secs(15));
            #[cfg(windows)]
            {
                let (fecha, dia, hm) = super::win::ahora();
                for m in datos().macros {
                    let llave = format!("{}|{fecha}|{hm}", m.id);
                    if toca(&m.horario, &fecha, dia, &hm) && !hecho.contains(&llave) && corriendo().is_none() {
                        hecho.push(llave); let _ = correr(&app, &m.id);
                    }
                }
                if hecho.len() > 200 { hecho.drain(..100); }
            }
            #[cfg(not(windows))] { let _ = (&app, &mut hecho); }
        }
    });
}

/// Las manos de verdad (Windows).
pub struct Reales;
#[cfg(windows)]
impl Manos for Reales {
    fn mover(&self, x: i32, y: i32) { super::win::mover(x, y) }
    fn cursor(&self) -> (i32, i32) { super::win::cursor() }
    fn boton(&self, b: u8, abajo: bool) { super::win::boton(b, abajo) }
    fn rueda(&self, n: i32) { super::win::rueda(n) }
    fn tecla(&self, vk: u16, scan: u16, ext: bool, abajo: bool) { super::win::tecla(vk, scan, ext, abajo) }
    fn letra(&self, c: char) { super::win::letra(c) }
    fn color(&self, x: i32, y: i32) -> (u8, u8, u8) { super::win::color(x, y) }
    fn abrir(&self, o: &str) -> Result<(), String> { crate::apps::abrir(o) }
    fn esquina(&self) -> (i32, i32) { super::win::esquina() }
    fn dormir(&self, ms: u64) { std::thread::sleep(std::time::Duration::from_millis(ms)) }
}
#[cfg(not(windows))]
impl Manos for Reales {
    fn mover(&self, _: i32, _: i32) {} fn cursor(&self) -> (i32, i32) { (500, 500) } fn boton(&self, _: u8, _: bool) {} fn rueda(&self, _: i32) {}
    fn tecla(&self, _: u16, _: u16, _: bool, _: bool) {} fn letra(&self, _: char) {} fn color(&self, _: i32, _: i32) -> (u8, u8, u8) { (0, 0, 0) }
    fn abrir(&self, _: &str) -> Result<(), String> { Ok(()) } fn esquina(&self) -> (i32, i32) { (0, 0) } fn dormir(&self, _: u64) {}
}

#[cfg(test)]
mod pruebas {
    use super::*;
    use std::sync::Mutex as M;
    /// Un mouse y un teclado de mentiras que apuntan todo y llevan su propio reloj.
    #[derive(Default)]
    struct Cuaderno { hecho: M<Vec<String>>, pos: M<(i32, i32)>, reloj: M<u64>, colores: M<Vec<(u64, (u8, u8, u8))>>, esquina_en: M<Option<u64>> }
    impl Manos for Cuaderno {
        fn mover(&self, x: i32, y: i32) { *self.pos.lock().unwrap() = (x, y); self.hecho.lock().unwrap().push(format!("m{x},{y}")); }
        fn cursor(&self) -> (i32, i32) {
            if let Some(t) = *self.esquina_en.lock().unwrap() { if *self.reloj.lock().unwrap() >= t { return (0, 0); } }
            *self.pos.lock().unwrap()
        }
        fn boton(&self, b: u8, abajo: bool) { self.hecho.lock().unwrap().push(format!("b{b}{}", if abajo { "v" } else { "^" })); }
        fn rueda(&self, n: i32) { self.hecho.lock().unwrap().push(format!("r{n}")); }
        fn tecla(&self, vk: u16, _: u16, _: bool, abajo: bool) { self.hecho.lock().unwrap().push(format!("k{vk:X}{}", if abajo { "v" } else { "^" })); }
        fn letra(&self, c: char) { self.hecho.lock().unwrap().push(format!("l{c}")); }
        fn color(&self, _: i32, _: i32) -> (u8, u8, u8) { let t = *self.reloj.lock().unwrap(); self.colores.lock().unwrap().iter().rev().find(|(d, _)| t >= *d).map(|x| x.1).unwrap_or((0, 0, 0)) }
        fn abrir(&self, o: &str) -> Result<(), String> { self.hecho.lock().unwrap().push(format!("abrir {o}")); Ok(()) }
        fn esquina(&self) -> (i32, i32) { (0, 0) }
        fn dormir(&self, ms: u64) { *self.reloj.lock().unwrap() += ms; }
    }
    fn mac(pasos: Vec<Paso>) -> Macro { Macro { id: "a".into(), nombre: "a".into(), pasos, repetir: 1, entre: 0, velocidad: 1.0, humano: false, azar: 0, atajo: String::new(), horario: Horario::default() } }
    fn correr_con(c: &Cuaderno, m: &Macro, todas: &[Macro], parar: &AtomicBool) -> Salida {
        *c.pos.lock().unwrap() = (500, 500);
        let aviso = |_: u32, _: usize| {};
        Corrida::nueva(c, parar, true, todas, &aviso, 5).correr(m)
    }
    fn sin_movs(c: &Cuaderno) -> Vec<String> { c.hecho.lock().unwrap().iter().filter(|s| !s.starts_with('m')).cloned().collect() }

    #[test]
    fn clic_tecla_y_texto() {
        let c = Cuaderno::default(); let no = AtomicBool::new(false);
        let m = mac(vec![Paso::Clic { boton: "der".into(), x: Some(100), y: Some(200), veces: 2 }, Paso::Tecla { tecla: "Ctrl+S".into(), veces: 1 }, Paso::Escribir { texto: "sí\n".into(), ms: 0 }, Paso::Rueda { cantidad: -2 }, Paso::Abrir { objetivo: "notepad".into() }]);
        assert_eq!(correr_con(&c, &m, &[], &no), Salida::Termino);
        assert_eq!(*c.pos.lock().unwrap(), (100, 200), "fue al punto antes de dar clic");
        assert_eq!(sin_movs(&c), ["b1v", "b1^", "b1v", "b1^", "k11v", "k53v", "k53^", "k11^", "ls", "lí", "kDv", "kD^", "r-1", "r-1", "abrir notepad"]);
    }
    #[test]
    fn humano_llega_y_tarda_como_persona() {
        let c = Cuaderno::default(); let no = AtomicBool::new(false);
        let mut m = mac(vec![Paso::Clic { boton: "izq".into(), x: Some(1200), y: Some(100), veces: 1 }]); m.humano = true;
        correr_con(&c, &m, &[], &no);
        let movs = c.hecho.lock().unwrap().iter().filter(|s| s.starts_with('m')).count();
        assert!(movs > 15, "muchos pasitos, no un brinco: {movs}");
        assert_eq!(*c.pos.lock().unwrap(), (1200, 100));
        let t = *c.reloj.lock().unwrap(); assert!((300..2500).contains(&t), "tarda como persona: {t} ms");
    }
    #[test]
    fn vueltas_infinitas_hasta_parar_y_esquina() {
        let c = Cuaderno::default(); let no = AtomicBool::new(false);
        let mut m = mac(vec![Paso::Clic { boton: "izq".into(), x: None, y: None, veces: 1 }, Paso::Esperar { ms: 1000, azar: 0 }]); m.repetir = 0;
        *c.esquina_en.lock().unwrap() = Some(10_500); /* a los 10.5 s Carlos lleva el mouse a la esquina */
        assert_eq!(correr_con(&c, &m, &[], &no), Salida::Parada, "la esquina la frena");
        let clics = sin_movs(&c).iter().filter(|s| *s == "b0v").count();
        assert!((9..=11).contains(&clics), "repitió solita hasta que la frenaron: {clics}");
        assert!(no.load(Ordering::SeqCst));
        /* y tres vueltas son tres */
        let c = Cuaderno::default(); let no = AtomicBool::new(false); m.repetir = 3;
        assert_eq!(correr_con(&c, &m, &[], &no), Salida::Termino);
        assert_eq!(sin_movs(&c).iter().filter(|s| *s == "b0v").count(), 3);
    }
    #[test]
    fn bloques_color_y_otras_macros() {
        let c = Cuaderno::default(); let no = AtomicBool::new(false);
        c.colores.lock().unwrap().push((3000, (0, 200, 0)));
        let otra = Macro { id: "b".into(), ..mac(vec![Paso::Tecla { tecla: "F5".into(), veces: 1 }]) };
        let m = mac(vec![Paso::Repetir { veces: 2 }, Paso::Rueda { cantidad: 1 }, Paso::Fin,
            Paso::Color { x: 1, y: 1, color: "#00C800".into(), tolerancia: 5, espera: 10_000, si_no: "parar".into() }, Paso::Macro { id: "b".into() },
            Paso::Color { x: 1, y: 1, color: "#FF0000".into(), tolerancia: 0, espera: 500, si_no: "saltar".into() }, Paso::Rueda { cantidad: -9 }, Paso::Rueda { cantidad: 1 }]);
        assert_eq!(correr_con(&c, &m, &[m.clone(), otra], &no), Salida::Termino);
        assert_eq!(sin_movs(&c), ["r1", "r1", "k74v", "k74^", "r1"], "bloque ×2, esperó al verde, corrió la otra y SALTÓ el paso de -9");
        assert!(*c.reloj.lock().unwrap() >= 3000, "esperó a que se pusiera verde");
        let falla = mac(vec![Paso::Color { x: 1, y: 1, color: "#123456".into(), tolerancia: 0, espera: 300, si_no: "parar".into() }]);
        assert!(matches!(correr_con(&Cuaderno::default(), &falla, &[], &no), Salida::Error(_)));
        let a_si_misma = Macro { id: "a".into(), ..mac(vec![Paso::Macro { id: "a".into() }]) };
        assert!(matches!(correr_con(&Cuaderno::default(), &a_si_misma, &[a_si_misma.clone()], &no), Salida::Error(e) if e.contains("Demasiadas")));
    }
    #[test]
    fn grabacion_a_velocidad() {
        let c = Cuaderno::default(); let no = AtomicBool::new(false);
        let mut m = mac(vec![Paso::Grabacion { eventos: vec![Evento { ms: 1000, e: Ev::M { x: 5, y: 6 } }, Evento { ms: 1000, e: Ev::B { b: 0, abajo: true, x: 7, y: 8 } }, Evento { ms: 50, e: Ev::K { vk: 0x41, scan: 30, ext: false, abajo: true } }] }]);
        m.velocidad = 2.0;
        correr_con(&c, &m, &[], &no);
        assert_eq!(*c.hecho.lock().unwrap(), ["m5,6", "m7,8", "b0v", "k41v"]);
        assert_eq!(*c.reloj.lock().unwrap(), 1025, "al doble de rápido: 2050 ms → 1025");
    }
    #[test]
    fn atajos() {
        assert!(a_atajo("Ctrl+Alt+1").is_ok() && a_atajo("Mayús+F5").is_ok() && a_atajo("F8").is_ok());
        assert!(a_atajo("A").is_err(), "una letra sola estorbaría al escribir");
        assert_eq!(a_atajo("ctrl+alt+q").unwrap().id(), a_atajo("Ctrl+Alt+Q").unwrap().id());
    }
    #[test]
    fn la_arroba_queda_libre() {
        assert!(!es_arroba(&Datos::default().ajustes.parar));
        let mut d = Datos::default();
        d.ajustes.parar = "ctrl+alt+q".into();
        soltar_arroba(&mut d);
        assert_eq!(d.ajustes.parar, "Ctrl+Alt+P", "el freno guardado de antes se cambia");
        let mut m = mac(vec![]); m.atajo = "Ctrl+Alt+P".into();
        let mut d = Datos { macros: vec![m], ..Datos::default() };
        d.ajustes.parar = "Ctrl+Alt+Q".into();
        soltar_arroba(&mut d);
        assert_eq!((d.ajustes.parar.as_str(), d.macros[0].atajo.as_str()), ("", "Ctrl+Alt+P"), "no le quita el atajo a una macro");
        d.ajustes.parar = "Ctrl+Alt+F9".into();
        soltar_arroba(&mut d);
        assert_eq!(d.ajustes.parar, "Ctrl+Alt+F9", "uno elegido no se toca");
    }
}
