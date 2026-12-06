//! MAZI HUB: la barra de vidrio arriba al centro, el lanzador (Alt+Espacio), el centro de control
//! y el ayudante del Puente VR. Ctrl+Alt+Shift+M la cierra al instante (interruptor de emergencia).
#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]
mod apps;
mod ayudante;
mod sistema;
mod teclas;
mod vista;

use std::sync::atomic::{AtomicUsize, Ordering};
use std::sync::Arc;
use tauri::{AppHandle, Emitter, LogicalSize, Manager, PhysicalPosition, WebviewWindow};
use tauri_plugin_global_shortcut::{Code, GlobalShortcutExt, Modifiers, Shortcut, ShortcutState};

const ANCHO: f64 = 760.0;
const ALTO_BARRA: f64 = 48.0;

/// Pone la barra arriba al centro del monitor, del alto pedido, con las esquinas redondas (región de la ventana:
/// así el vidrio Acrylic de Windows 10 también sale redondo y no como rectángulo).
fn acomodar(w: &WebviewWindow, alto: f64, radio: f64) {
    let Ok(Some(m)) = w.current_monitor().or_else(|_| w.primary_monitor()) else { return };
    let esc = m.scale_factor();
    let _ = w.set_size(LogicalSize::new(ANCHO, alto));
    let x = m.position().x + ((m.size().width as f64 - ANCHO * esc) / 2.0) as i32;
    let y = m.position().y + (6.0 * esc) as i32;
    let _ = w.set_position(PhysicalPosition::new(x, y));
    vista::VISTA.geometria(x, y, (ANCHO * esc) as i32, (alto * esc) as i32, m.position().y);
    #[cfg(windows)]
    if let Ok(h) = w.hwnd() {
        use windows_sys::Win32::Graphics::Gdi::{CreateRoundRectRgn, SetWindowRgn};
        let (pw, ph, r) = ((ANCHO * esc) as i32, (alto * esc) as i32, (radio * 2.0 * esc) as i32);
        unsafe { let rg = CreateRoundRectRgn(0, 0, pw + 1, ph + 1, r, r); SetWindowRgn(h.0 as _, rg, 1); }
    }
}

#[tauri::command]
fn estado(st: tauri::State<sistema::Estado>) -> sistema::Lectura { sistema::leer(&st) }

#[tauri::command]
fn lista_apps() -> Vec<apps::App> { apps::lista() }

#[tauri::command]
fn abrir(objetivo: String) -> Result<(), String> {
    /* sólo rutas de accesos directos y los enlaces que usa la barra */
    let ok = objetivo.ends_with(".lnk") || objetivo.ends_with(".url") || objetivo.starts_with("ms-settings:")
        || objetivo.starts_with("https://") || objetivo == "explorer.exe" || objetivo.starts_with("steam://");
    if !ok { return Err("No permitido".into()); }
    apps::abrir(&objetivo)
}

#[tauri::command]
fn multimedia(que: String) -> bool { teclas::multimedia(&que) }

#[tauri::command]
fn bloquear() {
    #[cfg(windows)] unsafe { windows_sys::Win32::System::Shutdown::LockWorkStation(); }
}

#[tauri::command]
fn tamano(app: AppHandle, alto: f64) {
    if let Some(w) = app.get_webview_window("barra") {
        let radio = if alto <= ALTO_BARRA + 1.0 { ALTO_BARRA / 2.0 } else { 18.0 };
        vista::VISTA.abierta.store(alto > ALTO_BARRA + 1.0, Ordering::SeqCst);
        acomodar(&w, alto, radio);
    }
}

#[tauri::command]
fn salir(app: AppHandle) { app.exit(0); }

/// «Fijar»: siempre a la vista (de fábrica se esconde sola).
#[tauri::command]
fn fijar(si: bool) { vista::VISTA.fija.store(si, Ordering::SeqCst); if si { vista::mostrar(true); } }

fn main() {
    let lanzador = Shortcut::new(Some(Modifiers::ALT), Code::Space);
    let panico = Shortcut::new(Some(Modifiers::CONTROL | Modifiers::ALT | Modifiers::SHIFT), Code::KeyM);
    tauri::Builder::default()
        .plugin(
            tauri_plugin_global_shortcut::Builder::new()
                .with_handler(move |app, atajo, ev| {
                    if ev.state() != ShortcutState::Pressed { return; }
                    if atajo == &panico { app.exit(0); }
                    if atajo == &lanzador {
                        vista::mostrar(true);
                        if let Some(w) = app.get_webview_window("barra") { let _ = w.set_focus(); }
                        let _ = app.emit("lanzador", ());
                    }
                })
                .build(),
        )
        .manage(sistema::Estado::nuevo())
        .invoke_handler(tauri::generate_handler![estado, lista_apps, abrir, multimedia, bloquear, tamano, salir, fijar])
        .setup(move |app| {
            let gs = app.global_shortcut();
            let _ = gs.register(lanzador);
            let _ = gs.register(panico);
            let w = app.get_webview_window("barra").expect("falta la ventana barra");
            acomodar(&w, ALTO_BARRA, ALTO_BARRA / 2.0);
            #[cfg(windows)]
            if let Ok(h) = w.hwnd() { vista::VISTA.hwnd.store(h.0 as isize, Ordering::SeqCst); }
            /* sale un momento al arrancar (para saber que está) y luego se esconde sola */
            vista::mostrar(true);
            let hv = app.handle().clone();
            std::thread::spawn(move || { std::thread::sleep(std::time::Duration::from_millis(2500));
                vista::iniciar(move |vis| { let _ = hv.emit("vista", vis); }); });
            let h = app.handle().clone();
            ayudante::iniciar(Arc::new(AtomicUsize::new(0)), move |n| { let _ = h.emit("puente", n); });
            Ok(())
        })
        .run(tauri::generate_context!())
        .expect("MAZI HUB no pudo arrancar");
}
