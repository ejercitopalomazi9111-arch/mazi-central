//! Matzi HACE lo que le pidieron: señalar (un aro encima de la pantalla que no estorba al mouse), clic, doble clic,
//! clic derecho, escribir, teclas, y armar / correr / parar macros. El mouse se mueve como persona (el mismo motor de
//! las macros) y la barra se quita del camino mientras tanto.
use crate::macros::{self, app::Corrida, Paso};
use crate::matzi::{a_pixel, Accion, Pantalla};
use std::sync::atomic::AtomicBool;
use tauri::{AppHandle, Emitter, Manager};

/// Para la capa del aro: el punto en pixeles lógicos dentro del monitor, y qué es.
#[derive(serde::Serialize, Clone)]
struct Senal { x: f64, y: f64, que: String, ms: u64 }

/// La capa del aro: una ventanita transparente (560×120) puesta justo sobre el punto, que deja pasar los clics.
/// NO cubre la pantalla entera: una ventana transparente del tamaño del monitor y siempre encima es justo lo que
/// Windows confunde con «pantalla completa», y en la laptop de Carlos congelaba el escritorio (7 dic).
const CAPA_W: f64 = 560.0;
const CAPA_H: f64 = 120.0;
fn capa(app: &AppHandle, p: &Pantalla, px: i32, py: i32) -> Option<tauri::WebviewWindow> {
    let w = match app.get_webview_window("senal") {
        Some(w) => w,
        None => tauri::WebviewWindowBuilder::new(app, "senal", tauri::WebviewUrl::App("senal.html".into()))
            .title("Matzi").transparent(true).decorations(false).always_on_top(true).skip_taskbar(true).focused(false)
            .resizable(false).shadow(false).visible(false).build().ok()?,
    };
    let esc = if p.escala > 0.0 { p.escala } else { 1.0 };
    let _ = w.set_size(tauri::LogicalSize::new(CAPA_W, CAPA_H));
    let _ = w.set_position(tauri::PhysicalPosition::new(px - (CAPA_W / 2.0 * esc) as i32, py - (CAPA_H / 2.0 * esc) as i32));
    let _ = w.set_ignore_cursor_events(true);
    Some(w)
}
fn mostrar_sin_foco(w: &tauri::WebviewWindow) {
    #[cfg(windows)]
    if let Ok(h) = w.hwnd() {
        use windows_sys::Win32::UI::WindowsAndMessaging::{ShowWindow, SW_SHOWNOACTIVATE};
        unsafe { ShowWindow(h.0 as _, SW_SHOWNOACTIVATE); }
        return;
    }
    let _ = w.show();
}

/// Pinta el aro en (px, py) reales durante `ms`.
pub fn senalar(app: &AppHandle, p: &Pantalla, px: i32, py: i32, que: &str, ms: u64) {
    let Some(w) = capa(app, p, px, py) else { return };
    mostrar_sin_foco(&w);
    let _ = w.emit("senal", Senal { x: CAPA_W / 2.0, y: CAPA_H / 2.0, que: que.to_string(), ms });
    let w2 = w.clone();
    std::thread::spawn(move || { std::thread::sleep(std::time::Duration::from_millis(ms + 400)); let _ = w2.hide(); });
}

/// Corre unos pasos con el motor de macros (mouse humano) y regresa si llegó al final.
fn con_manos(pasos: Vec<Paso>) -> Result<(), String> {
    let m = macros::Macro { id: "matzi".into(), nombre: "Matzi".into(), pasos, repetir: 1, entre: 0, velocidad: 1.0, humano: true, azar: 10, atajo: String::new(), horario: Default::default() };
    let parar = AtomicBool::new(false);
    let aviso = |_: u32, _: usize| {};
    let manos = macros::app::Reales;
    let semilla = std::time::SystemTime::now().duration_since(std::time::UNIX_EPOCH).map(|d| d.as_nanos() as u64).unwrap_or(3);
    match Corrida::nueva(&manos, &parar, true, &[], &aviso, semilla).correr(&m) {
        macros::app::Salida::Termino => Ok(()),
        macros::app::Salida::Parada => Err("Me detuviste.".into()),
        macros::app::Salida::Error(e) => Err(e),
    }
}

fn sin_acentos(s: &str) -> String {
    s.to_lowercase().chars().map(|c| match c { 'á' => 'a', 'é' => 'e', 'í' => 'i', 'ó' => 'o', 'ú' | 'ü' => 'u', c => c }).filter(|c| c.is_alphanumeric()).collect()
}

/// Hace la acción. Regresa una frase corta de lo que hizo.
pub fn hacer(app: &AppHandle, a: &Accion, p: Option<&Pantalla>) -> Result<String, String> {
    let punto = || -> Result<(i32, i32), String> {
        let p = p.ok_or("No tengo la foto de la pantalla para saber dónde.")?;
        Ok(a_pixel(a.punto.ok_or("No me dijo en qué punto.")?, p))
    };
    let que = if a.que.trim().is_empty() { "eso".to_string() } else { a.que.trim().to_string() };
    match a.tipo.as_str() {
        "senalar" => { let (x, y) = punto()?; senalar(app, p.unwrap(), x, y, &que, 3500); Ok(format!("Ahí está {que}.")) }
        "clic" | "doble" | "derecho" => {
            let (x, y) = punto()?;
            senalar(app, p.unwrap(), x, y, &que, 900);
            std::thread::sleep(std::time::Duration::from_millis(350));
            crate::vista::mostrar(false);                   /* la barra se quita del camino */
            let r = con_manos(vec![Paso::Clic { boton: if a.tipo == "derecho" { "der".into() } else { "izq".into() }, x: Some(x), y: Some(y), veces: if a.tipo == "doble" { 2 } else { 1 } }]);
            crate::vista::destello(4000);
            r.map(|_| format!("Listo, le di clic a {que}."))
        }
        "escribir" => { crate::vista::mostrar(false); let r = con_manos(vec![Paso::Escribir { texto: a.texto.clone(), ms: 0 }]); crate::vista::destello(3000); r.map(|_| "Ya lo escribí.".into()) }
        "tecla" => { macros::combo(&a.tecla)?; crate::vista::mostrar(false); let r = con_manos(vec![Paso::Tecla { tecla: a.tecla.clone(), veces: 1 }]); crate::vista::destello(3000); r.map(|_| format!("Listo, {}.", a.tecla)) }
        "macro_nueva" => {
            let mut v = a.macro_.clone().ok_or("No me dio la macro.")?;
            let id = format!("m{}", std::time::SystemTime::now().duration_since(std::time::UNIX_EPOCH).map(|d| d.as_millis()).unwrap_or(0));
            if let Some(o) = v.as_object_mut() { o.insert("id".into(), id.clone().into()); }
            let m: macros::Macro = serde_json::from_value(v).map_err(|e| format!("La macro vino mal armada: {e}"))?;
            macros::revisar(&m)?;
            let mut d = macros::app::datos();
            let nombre = m.nombre.clone();
            d.macros.push(m);
            macros::app::guardar(app, d)?;
            let _ = app.emit("macros-cambio", ());
            Ok(format!("Listo, armé la macro «{nombre}». Está en Macros."))
        }
        "macro_correr" => {
            let buscado = sin_acentos(&a.nombre);
            let d = macros::app::datos();
            let m = d.macros.iter().find(|m| sin_acentos(&m.nombre) == buscado).or_else(|| d.macros.iter().find(|m| !buscado.is_empty() && sin_acentos(&m.nombre).contains(&buscado)))
                .ok_or_else(|| format!("No encontré una macro que se llame «{}».", a.nombre))?;
            macros::app::correr(app, &m.id)?;
            Ok(format!("Corriendo «{}».", m.nombre))
        }
        "macro_parar" => { macros::app::parar(); Ok("Ya la paré.".into()) }
        otro => Err(format!("No sé hacer «{otro}» todavía.")),
    }
}
