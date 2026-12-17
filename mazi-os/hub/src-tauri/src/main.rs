//! MAZI HUB: la barra de vidrio arriba al centro, el lanzador (Alt+Espacio), el centro de control
//! y el ayudante del Puente VR. Ctrl+Alt+Shift+M la cierra al instante (interruptor de emergencia).
#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]
mod actualizar;
mod apps;
mod brillo;
mod inicio;
mod sonido;
mod suena;
mod iconos;
mod macros;
mod hacer;
mod matzi;
mod microfono;
mod oido;
mod ayudante;
mod sistema;
mod teclas;
mod vista;
mod voz;
mod motor_voz;
mod edge;
mod limpiar;
mod diagnostico;
mod archivos;
mod steamvr;

mod porra;
use std::sync::atomic::{AtomicUsize, Ordering};
use std::sync::Arc;
use tauri::menu::{Menu, MenuItem};
use tauri::tray::{MouseButton, MouseButtonState, TrayIconBuilder, TrayIconEvent};
use tauri::{AppHandle, Emitter, LogicalSize, Manager, PhysicalPosition, RunEvent, WebviewWindow};
use tauri_plugin_global_shortcut::{Code, GlobalShortcutExt, Modifiers, Shortcut, ShortcutState};

/* 0.8 (Carlos, 7 dic: «más minimalista, más como Nilesoft, un solo botón»): cerrada es una píldora chiquita y al tocarla
   se vuelve un menú. La ventana mide EXACTO lo que se ve (nada invisible tapando clics). */
const ANCHO_PILDORA: f64 = 190.0;
const ALTO_BARRA: f64 = 36.0;
const RADIO_MENU: f64 = 14.0;
/// Los argumentos del motor web: TODAS las ventanas llevan los mismos (los de la barra en tauri.conf.json).
pub const ARGUMENTOS_WEB: &str = "--disable-features=msWebOOUI,msPdfOOUI,msSmartScreenProtection --autoplay-policy=no-user-gesture-required";

/// Ningún comando que cree ventanas puede ser síncrono (ver `abrir_macros`).
#[cfg(test)]
#[test]
fn ventanas_desde_comandos_async() {
    let src = include_str!("main.rs");
    let sincrono = ["\n", "fn abrir_macros(app: AppHandle)"].concat();
    assert!(!src.contains(&sincrono), "abrir_macros tiene que ser async: si no, Windows traba la app al abrir Macros");
}
#[cfg(test)]
#[test]
fn argumentos_iguales() {
    let conf: serde_json::Value = serde_json::from_str(include_str!("../tauri.conf.json")).unwrap();
    assert_eq!(conf["app"]["windows"][0]["additionalBrowserArgs"].as_str(), Some(ARGUMENTOS_WEB), "la barra y Macros deben arrancar el motor web igual");
}

/// Pone la barra arriba al centro del monitor, del alto pedido. Las esquinas redondas las pone `redondear` cuando
/// Windows YA cambió el tamaño (antes se ponían aquí, con el tamaño viejo, y quedaban esquinas cuadradas).
fn acomodar(w: &WebviewWindow, ancho: f64, alto: f64) {
    let ancho = ancho.clamp(120.0, 520.0);
    let Ok(Some(m)) = w.current_monitor().or_else(|_| w.primary_monitor()) else { return };
    let esc = m.scale_factor();
    let _ = w.set_size(LogicalSize::new(ancho, alto));
    let x = m.position().x + ((m.size().width as f64 - ancho * esc) / 2.0) as i32;
    let y = m.position().y + (6.0 * esc) as i32;
    let _ = w.set_position(PhysicalPosition::new(x, y));
    vista::VISTA.geometria(x, y, (ancho * esc) as i32, (alto * esc) as i32, m.position().y);
}

/// Recorta la ventana con esquinas redondas al tamaño que tiene DE VERDAD (se llama en cada cambio de tamaño):
/// barra = píldora (radio 24), panel abierto = radio 18, igual que el CSS. Nada se pinta fuera de ahí.
fn redondear(w: &tauri::Window) {
    #[cfg(windows)]
    if let (Ok(h), Ok(t), Ok(esc)) = (w.hwnd(), w.inner_size(), w.scale_factor()) {
        use windows_sys::Win32::Graphics::Gdi::{CreateRoundRectRgn, SetWindowRgn};
        /* la píldora cerrada va RECTANGULAR (Carlos, 8 dic: «cambia la píldora por algo rectangular para que no se note el
           problema»): el recorte redondo de Windows no se suaviza y en las puntas de la píldora se notaba. El menú sí va redondo. */
        if (t.height as f64) <= (ALTO_BARRA + 1.0) * esc {
            unsafe { SetWindowRgn(h.0 as _, std::ptr::null_mut(), 1); }
            return;
        }
        let d = (RADIO_MENU * 2.0 * esc) as i32;
        unsafe { let rg = CreateRoundRectRgn(0, 0, t.width as i32 + 1, t.height as i32 + 1, d, d); SetWindowRgn(h.0 as _, rg, 1); }
    }
    #[cfg(not(windows))] let _ = w;
}

#[tauri::command]
fn estado(st: tauri::State<sistema::Estado>) -> sistema::Lectura { sistema::leer(&st) }

/// El logo de una app (su acceso directo) para el buscador.
#[tauri::command]
async fn icono_app(ruta: String) -> Option<String> {
    tauri::async_runtime::spawn_blocking(move || iconos::icono(&ruta)).await.ok().flatten()
}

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

/// El Puente VR como app (ventana propia del navegador). Sólo esa dirección: no abre otra cosa.
#[tauri::command]
async fn abrir_puente() -> Result<(), String> { apps::abrir_como_app(PUENTE_PC) }
const PUENTE_PC: &str = "https://mazi-central.palomazi9111.workers.dev/puente/pc.html";

#[tauri::command]
fn multimedia(que: String) -> bool { teclas::multimedia(&que) }

#[tauri::command]
fn bloquear() {
    #[cfg(windows)] unsafe { windows_sys::Win32::System::Shutdown::LockWorkStation(); }
}

#[tauri::command]
fn tamano(app: AppHandle, ancho: Option<f64>, alto: f64) {
    if let Some(w) = app.get_webview_window("barra") {
        vista::VISTA.abierta.store(alto > ALTO_BARRA + 1.0, Ordering::SeqCst);
        acomodar(&w, ancho.unwrap_or(ANCHO_PILDORA), alto);
    }
}

#[tauri::command]
fn salir(app: AppHandle) { app.exit(0); }

/// MATZI piensa: lo que pidió (escrito y/o en audio), su pantalla (si hace falta) y, si es del equipo, los datos de la
/// computadora. Regresa lo que dice, lo que va a leer y, si se lo pidieron, la acción.
#[tauri::command]
async fn matzi_pensar(app: AppHandle, llave: String, pregunta: String, audio: Option<String>, pantalla: bool, equipo: bool, ahora: String) -> Result<matzi::Respuesta, String> {
    let datos = if equipo { sistema::detalle(&app.state::<sistema::Estado>()) } else { String::new() };
    let r = tauri::async_runtime::spawn_blocking(move || {
        let foto = if pantalla {
            /* la barra se quita un instante para no salir en la foto (y para que Matzi vea lo que hay debajo) */
            let estaba = vista::VISTA.visible.load(Ordering::SeqCst);
            if estaba { vista::mostrar(false); std::thread::sleep(std::time::Duration::from_millis(220)); }
            let f = matzi::captura();
            if estaba { vista::mostrar(true); }
            Some(f?)
        } else { None };
        let mut q = pregunta.trim().to_string();
        if equipo {
            q = format!("{}\n\nDatos de mi computadora (laptop con Windows 10, i5-7200U, Intel HD 620):\n{datos}\nDime qué está bien, qué consume de más y qué me conviene hacer (en «detalle», máximo 6 puntos). No me pidas cerrar procesos del sistema ni desactivar el antivirus.",
                if q.is_empty() { "Revisa cómo está mi computadora." } else { &q });
        } else if q.is_empty() && audio.is_none() {
            q = "Revisa mi pantalla: dime qué estoy viendo y si hay algún error o algo raro, cómo arreglarlo.".into();
        }
        matzi::pensar(&llave, &q, audio.as_deref(), foto.as_ref(), &ahora)
    }).await.map_err(|e| e.to_string())?;
    if r.is_err() { oido::OCUPADO.store(false, Ordering::SeqCst); }
    r
}
/// Matzi hace la acción (después de contestar, o cuando dijiste «Sí» a una delicada).
#[tauri::command]
async fn matzi_hacer(app: AppHandle, accion: matzi::Accion, pantalla: Option<matzi::Pantalla>) -> Result<String, String> {
    tauri::async_runtime::spawn_blocking(move || hacer::hacer(&app, &accion, pantalla.as_ref())).await.map_err(|e| e.to_string())?
}
/// Decir un texto con la voz elegida, por oraciones: cada una llega como «matzi-voz» {turno, i, n, …} en orden.
#[tauri::command]
fn voz_decir(app: AppHandle, llave: String, texto: String, voz: String, turno: u32, local: Option<bool>) {
    let local = local.unwrap_or(false);
    std::thread::spawn(move || {
        let partes = voz::oraciones(&texto);
        let n = partes.len();
        let hilos: Vec<_> = partes.into_iter().map(|o| { let (l, v) = (llave.clone(), voz.clone()); std::thread::spawn(move || voz::decir(&l, &o, &v, local)) }).collect();
        for (i, h) in hilos.into_iter().enumerate() {
            let r = h.join().unwrap_or_else(|_| Err("se cayó".into()));
            let _ = app.emit("matzi-voz", serde_json::json!({ "turno": turno, "i": i, "n": n, "clip": r.ok() }));
        }
    });
}
/// Una de las frases de siempre (guardada o con la voz de Windows), al instante.
#[tauri::command]
async fn voz_frase(clave: String, voz: String) -> Option<voz::Clip> {
    let t = voz::FRASES.iter().find(|(k, _)| *k == clave)?.1;
    tauri::async_runtime::spawn_blocking(move || voz::frase(t, &voz).ok()).await.ok().flatten()
}
/// ¿Ya tiene el motor propio de esa voz? Y si no, lo baja (en segundo plano) y avisa con «voz-motor».
#[tauri::command]
fn voz_motor(app: AppHandle, voz: String, bajar: bool) -> bool {
    let ya = motor_voz::tiene(&voz);
    if !ya && bajar { std::thread::spawn(move || { let r = motor_voz::bajar(&voz); let _ = app.emit("voz-motor", serde_json::json!({ "voz": voz, "listo": r.is_ok(), "error": r.err() })); }); }
    ya
}
/// Deja guardadas las frases de siempre con esa voz (en segundo plano).
#[tauri::command]
fn voz_preparar(llave: String, voz: String) { voz::preparar(llave, voz); }

/// Que la barra salga y se quede unos segundos (cuando Matzi termina de pensar con la barra escondida).
#[tauri::command]
fn mostrar_barra(ms: u64) { vista::destello(ms.clamp(500, 30000)); }

#[tauri::command]
fn version() -> String { env!("CARGO_PKG_VERSION").to_string() }

/* ── MAZI MACROS (0.6) ── */
#[tauri::command]
fn macros_leer() -> macros::Datos { macros::app::datos() }
#[tauri::command]
fn macros_guardar(app: AppHandle, datos: macros::Datos) -> Result<(), String> { macros::app::guardar(&app, datos) }
#[tauri::command]
fn macro_correr(app: AppHandle, id: String) -> Result<(), String> { macros::app::correr(&app, &id) }
#[tauri::command]
fn macro_parar() { macros::app::parar(); }
#[tauri::command]
fn macro_corriendo() -> Option<String> { macros::app::corriendo() }
#[tauri::command]
async fn macro_grabar(app: AppHandle) -> Result<bool, String> { tauri::async_runtime::spawn_blocking(move || macros::app::grabar(&app)).await.map_err(|e| e.to_string())? }
#[tauri::command]
async fn macro_tomar(app: AppHandle) -> Result<Option<macros::app::Punto>, String> { tauri::async_runtime::spawn_blocking(move || macros::app::tomar(&app)).await.map_err(|e| e.to_string())? }
/// Seguro (Carlos, 8 dic, captura): después de abrir Macros la barra salía con marco (_ □ X) y un recuadro blanco junto
/// a la píldora. La causa de fondo eran los argumentos distintos de WebView2 (arreglado en 0.10); por si Windows vuelve
/// a pintarle el marco, cada vez que Macros nace, cambia de foco o se cierra, a la barra se le quita otra vez.
fn barra_limpia(app: &AppHandle) {
    if let Some(b) = app.get_webview_window("barra") {
        let _ = b.set_decorations(false); let _ = b.set_shadow(false);
        redondear(&b.as_ref().window());
    }
}

/// Abre (o trae al frente) la ventana de macros.
/// ASYNC A PROPÓSITO (Carlos, 8 dic, captura: Macros en blanco, la barra gris y nada se cerraba): en Windows, crear una
/// ventana desde un comando SÍNCRONO traba el hilo principal con WebView2 (lo dice la documentación de Tauri en
/// `WebviewWindowBuilder::new`). Se trababa TODA la app; no eran los argumentos ni el recorte.
#[tauri::command]
async fn abrir_macros(app: AppHandle) -> Result<(), String> {
    if let Some(w) = app.get_webview_window("macros") {
        /* si una versión vieja la dejó recortada o chiquita, se le regresa su tamaño */
        #[cfg(windows)] if let Ok(h) = w.hwnd() { unsafe { windows_sys::Win32::Graphics::Gdi::SetWindowRgn(h.0 as _, std::ptr::null_mut(), 1); } }
        if w.inner_size().map(|t| t.width < 600 || t.height < 400).unwrap_or(false) { let _ = w.set_size(tauri::LogicalSize::new(1080.0, 680.0)); let _ = w.center(); }
        let _ = w.unminimize(); let _ = w.show(); let _ = w.set_focus(); return Ok(());
    }
    /* con los MISMOS argumentos del motor web que la barra (tauri.conf.json): si no coinciden, WebView2 no puede
       compartir el motor y la ventana nace en blanco y no se deja cerrar (Carlos, 8 dic; pasaba desde la 0.5,
       cuando la barra estrenó «autoplay» para la voz de Matzi). La prueba `argumentos_iguales` lo cuida. */
    tauri::WebviewWindowBuilder::new(&app, "macros", tauri::WebviewUrl::App("macros.html".into()))
        .additional_browser_args(ARGUMENTOS_WEB)
        .title("MAZI Macros").inner_size(1080.0, 680.0).min_inner_size(860.0, 560.0).center()
        .build().map(|_| { barra_limpia(&app); }).map_err(|e| e.to_string())
}

/* ── Porra (0.22): escritorio, ventana o apagada ── */
#[tauri::command]
async fn porra_modo(app: AppHandle, modo: String) -> Result<String, String> {
    porra::construir(&app, &modo)?;
    if let Ok(dir) = app.path().app_data_dir() { let _ = std::fs::create_dir_all(&dir); let _ = std::fs::write(dir.join("porra.txt"), &modo); }
    Ok(modo)
}
#[tauri::command]
fn porra_estado(app: AppHandle) -> String {
    if app.get_webview_window("porra").is_none() { return "apagada".into(); }
    app.path().app_data_dir().ok().and_then(|d| std::fs::read_to_string(d.join("porra.txt")).ok()).unwrap_or_else(|| "apagada".into())
}
/// La capa del escritorio deja pasar los clics (se prende cuando la página ya tiene permiso de cámara).
#[tauri::command]
fn porra_capa(app: AppHandle, si: bool) -> Result<(), String> { porra::capa(&app, si) }
#[tauri::command]
fn porra_atravesar(app: AppHandle, si: bool) { if let Some(w) = app.get_webview_window("porra") { let _ = w.set_ignore_cursor_events(si); } }
#[tauri::command]
async fn porra_pantalla(ancho: u32) -> Result<tauri::ipc::Response, String> {
    let b = tauri::async_runtime::spawn_blocking(move || porra::pantalla(ancho)).await.map_err(|e| e.to_string())??;
    Ok(tauri::ipc::Response::new(b))
}

/* ── Matzi por voz (0.5) ── */
/// Escucha el micrófono hasta que hablas y te callas; manda el nivel a la barra (las ondas de Matzi).
#[tauri::command]
async fn matzi_escuchar(app: AppHandle) -> Result<String, String> {
    oido::OCUPADO.store(true, Ordering::SeqCst);
    let r = tauri::async_runtime::spawn_blocking(move || microfono::escuchar(|n| { let _ = app.emit("nivel", n); })).await.map_err(|e| e.to_string())?;
    if r.is_err() { oido::OCUPADO.store(false, Ordering::SeqCst); }
    r
}
#[tauri::command]
fn matzi_parar() { microfono::PARAR.store(true, Ordering::SeqCst); }
/// Matzi terminó de hablar: ya puede volver a despertarse con su nombre.
#[tauri::command]
fn matzi_libre() { oido::OCUPADO.store(false, Ordering::SeqCst); }
/// Prender o apagar el oído de «Matzi» (el reconocedor de Windows, local). `ligero`: sin el dictado (gasta menos).
/// Con un juego o pantalla completa se apaga solo y sólo queda Ctrl+Alt+Espacio (`oido::vigilar`).
#[tauri::command]
fn oido_poner(app: AppHandle, si: bool, ligero: Option<bool>) -> Result<(), String> {
    if !si { oido::apagar(); return Ok(()); }
    oido::prender(ligero.unwrap_or(false), move |q| {
        if q == "oido" { oido::OCUPADO.store(true, Ordering::SeqCst); vista::mostrar_a_mano(); }
        let _ = app.emit("oido", q);
    })
}

/// El brillo de la laptop (lento: abre PowerShell por WMI, por eso en otro hilo)
#[tauri::command]
async fn brillo_leer() -> Result<u8, String> { tauri::async_runtime::spawn_blocking(brillo::leer).await.map_err(|e| e.to_string())? }
#[tauri::command]
async fn brillo_poner(nivel: u8) -> Result<(), String> { tauri::async_runtime::spawn_blocking(move || brillo::poner(nivel)).await.map_err(|e| e.to_string())? }

/// Limpiar la RAM ya (botón del menú)
#[tauri::command]
async fn limpiar_ya(app: AppHandle) -> Result<limpiar::Resultado, String> {
    tauri::async_runtime::spawn_blocking(move || limpiar::limpiar(&app.state::<sistema::Estado>())).await.map_err(|e| e.to_string())
}
/// Automático sí/no, el umbral (%) y la lista de lo que se puede cerrar
#[tauri::command]
fn limpiar_conf(auto: bool, umbral: u8, lista: Option<Vec<String>>) -> Vec<String> {
    limpiar::AUTO.store(auto, Ordering::SeqCst); limpiar::UMBRAL.store(umbral.clamp(40, 95), Ordering::SeqCst);
    if let Some(l) = lista { limpiar::poner_lista(l); }
    limpiar::lista()
}
/// El vidrio: el fondo de Windows desenfocado detrás de la barra (Carlos, 8 dic: «semi transparente, más bonito»)
#[tauri::command]
fn vidrio(app: AppHandle, si: bool) {
    let Some(w) = app.get_webview_window("barra") else { return };
    if si {
        let _ = w.set_effects(tauri::window::EffectsBuilder::new().effect(tauri::window::Effect::Blur).color(tauri::window::Color(22, 17, 13, 110)).build());
    } else { let _ = w.set_effects(None); }
}

/// La llave de La Sala y la voz, para que Matzi también conteste al teléfono
#[tauri::command]
fn matzi_poner(llave: String, voz: String) { *matzi::LLAVE.lock().unwrap() = llave; *matzi::VOZ.lock().unwrap() = voz; }

/// El volumen desde la barrita del menú
#[tauri::command]
fn volumen_leer() -> Option<sonido::Volumen> { sonido::leer() }
#[tauri::command]
fn volumen_poner(nivel: u8) -> Result<(), String> { sonido::poner(nivel) }
#[tauri::command]
fn volumen_silencio(si: bool) -> Result<(), String> { sonido::silencio(si) }

/// «Al iniciar Windows»
#[tauri::command]
fn inicio_estado() -> bool { inicio::esta() }
#[tauri::command]
fn inicio_poner(si: bool) -> Result<bool, String> { inicio::poner(si)?; Ok(inicio::esta()) }

/// El indicador de volumen: el de MAZI (y el de Windows escondido) o el de Windows
#[tauri::command]
fn osd(mazi: bool) { sonido::OSD_MAZI.store(mazi, Ordering::SeqCst); }   /* el vigilante del volumen esconde o regresa el de Windows */

/// ¿Hay versión nueva? (también la busca sola al arrancar y cada 6 horas)
#[tauri::command]
async fn buscar_actualizacion() -> Result<Option<actualizar::Nueva>, String> {
    tauri::async_runtime::spawn_blocking(actualizar::buscar).await.map_err(|e| e.to_string())?
}
/// Baja el instalador nuevo, lo abre y se cierra para que pueda reemplazarla.
#[tauri::command]
async fn actualizar_ya(app: AppHandle, url: String) -> Result<(), String> {
    tauri::async_runtime::spawn_blocking(move || actualizar::bajar_y_abrir(&url)).await.map_err(|e| e.to_string())??;
    std::thread::sleep(std::time::Duration::from_millis(800));
    app.exit(0);
    Ok(())
}

/// «Fijar»: siempre a la vista (de fábrica se esconde sola).
#[tauri::command]
fn fijar(si: bool) { vista::VISTA.fija.store(si, Ordering::SeqCst); if si { vista::mostrar(true); } }

/// Una sola MAZI HUB: si el arranque del Kit y el «Arrancar con Windows» la abren a la vez, la segunda se va
/// (si no, salían dos píldoras encimadas).
#[cfg(windows)]
fn ya_hay_otra() -> bool {
    use windows_sys::Win32::Foundation::{GetLastError, ERROR_ALREADY_EXISTS};
    use windows_sys::Win32::System::Threading::CreateMutexW;
    let nombre: Vec<u16> = "Local\\MAZI-HUB-una-sola".encode_utf16().chain(Some(0)).collect();
    unsafe { let m = CreateMutexW(std::ptr::null(), 0, nombre.as_ptr()); !m.is_null() && GetLastError() == ERROR_ALREADY_EXISTS }
}
#[cfg(not(windows))]
fn ya_hay_otra() -> bool { false }

fn main() {
    if ya_hay_otra() { return; }
    let lanzador = Shortcut::new(Some(Modifiers::ALT), Code::Space);
    let panico = Shortcut::new(Some(Modifiers::CONTROL | Modifiers::ALT | Modifiers::SHIFT), Code::KeyM);
    /* respaldo por si otra app ya tiene Alt+Espacio (PowerToys, por ejemplo) */
    let respaldo = Shortcut::new(Some(Modifiers::CONTROL | Modifiers::ALT), Code::KeyM);
    /* hablarle a Matzi sin decir su nombre */
    let hablar = Shortcut::new(Some(Modifiers::CONTROL | Modifiers::ALT), Code::Space);
    tauri::Builder::default()
        .plugin(
            tauri_plugin_global_shortcut::Builder::new()
                .with_handler(move |app, atajo, ev| {
                    if ev.state() != ShortcutState::Pressed { return; }
                    if atajo == &panico { app.exit(0); return; }
                    if atajo == &respaldo { vista::mostrar_a_mano(); return; }
                    if atajo == &hablar { vista::mostrar_a_mano(); let _ = app.emit("oido", "atajo"); return; }
                    if atajo == &lanzador {
                        vista::mostrar_a_mano();
                        if let Some(w) = app.get_webview_window("barra") { let _ = w.set_focus(); }
                        let _ = app.emit("lanzador", ());
                        return;
                    }
                    /* lo demás son atajos de las macros */
                    macros::app::en_atajo(app, atajo.id());
                })
                .build(),
        )
        .manage(sistema::Estado::nuevo())
        .invoke_handler(tauri::generate_handler![porra_modo, porra_estado, porra_capa, porra_atravesar, porra_pantalla, macros_leer, macros_guardar, macro_correr, macro_parar, macro_corriendo, macro_grabar, macro_tomar, abrir_macros, matzi_escuchar, matzi_parar, matzi_pensar, matzi_hacer, mostrar_barra, voz_decir, voz_frase, voz_preparar, voz_motor, matzi_libre, oido_poner, matzi_poner, limpiar_ya, limpiar_conf, vidrio, volumen_leer, volumen_poner, volumen_silencio, brillo_leer, brillo_poner, version, inicio_estado, inicio_poner, osd, buscar_actualizacion, actualizar_ya, estado, lista_apps, icono_app, abrir, abrir_puente, multimedia, bloquear, tamano, salir, fijar])
        .setup(move |app| {
            let gs = app.global_shortcut();
            let _ = gs.register(lanzador);
            let _ = gs.register(panico);
            let _ = gs.register(respaldo);
            let _ = gs.register(hablar);
            /* las macros: se leen del disco, se ponen sus atajos y arranca el horario */
            if let Ok(dir) = app.path().app_data_dir() { macros::app::cargar(dir.join("macros.json")); voz::poner_dir(dir.join("voces")); motor_voz::poner_dir(dir.join("voces").join("motor")); oido::poner_dir(dir.clone()); diagnostico::vigilar(app.handle().clone(), dir.clone()); }
            /* con un juego o pantalla completa el oído de «Matzi» se apaga solo; al salir vuelve */
            oido::vigilar(vista::hay_juego);
            /* Porra: si se quedó prendida (escritorio o ventana), vuelve igual al arrancar */
            if let Ok(dir) = app.path().app_data_dir() {
                if let Ok(m) = std::fs::read_to_string(dir.join("porra.txt")) {
                    /* al prender la compu sólo regresa la ventana; la capa del escritorio se abre a mano */
                    if m == "ventana" { let h = app.handle().clone(); tauri::async_runtime::spawn(async move { let _ = porra::construir(&h, &m); }); }
                }
            }
            macros::app::registrar(app.handle());
            macros::app::programador(app.handle().clone());
            /* el ícono junto al reloj: clic = mostrar u ocultar; clic derecho = menú */
            let m_mostrar = MenuItem::with_id(app, "mostrar", "Mostrar la barra", true, None::<&str>)?;
            let m_fijar = MenuItem::with_id(app, "fijar", "Fijar o soltar la barra", true, None::<&str>)?;
            let m_salir = MenuItem::with_id(app, "salir", "Salir de MAZI HUB", true, None::<&str>)?;
            let menu = Menu::with_items(app, &[&m_mostrar, &m_fijar, &m_salir])?;
            let mut icono = TrayIconBuilder::with_id("mazi").tooltip("MAZI HUB · clic para la barra").menu(&menu).show_menu_on_left_click(false)
                .on_menu_event(|app, ev| match ev.id.as_ref() {
                    "mostrar" => vista::mostrar_a_mano(),
                    "fijar" => { let _ = app.emit("fijar-alternar", ()); }
                    "salir" => app.exit(0),
                    _ => {}
                })
                .on_tray_icon_event(|_t, ev| {
                    if let TrayIconEvent::Click { button: MouseButton::Left, button_state: MouseButtonState::Up, .. } = ev {
                        if vista::VISTA.visible.load(Ordering::SeqCst) { vista::mostrar(false); } else { vista::mostrar_a_mano(); }
                    }
                });
            if let Some(i) = app.default_window_icon() { icono = icono.icon(i.clone()); }
            icono.build(app)?;
            let w = app.get_webview_window("barra").expect("falta la ventana barra");
            acomodar(&w, ANCHO_PILDORA, ALTO_BARRA);
            #[cfg(windows)]
            if let Ok(h) = w.hwnd() { vista::VISTA.hwnd.store(h.0 as isize, Ordering::SeqCst); }
            /* sale un momento al arrancar (para saber que está) y luego se esconde sola */
            vista::mostrar(true);
            let hv = app.handle().clone();
            std::thread::spawn(move || { std::thread::sleep(std::time::Duration::from_millis(2500));
                let hf = hv.clone();
                vista::iniciar(move |vis| { let _ = hv.emit("vista", vis); }, move || { let _ = hf.emit("afuera", ()); }); });
            let h = app.handle().clone();
            let _ = ayudante::APP.set(app.handle().clone());
            ayudante::iniciar(Arc::new(AtomicUsize::new(0)), move |n| { let _ = h.emit("puente", n); });
            /* el volumen: al cambiar, la barra sale un momento con su indicador */
            let hs = app.handle().clone();
            /* lo que suena (Spotify, Brave…): portada y canción detrás de los botones de reproducción */
            let hm = app.handle().clone();
            suena::vigilar(move |s| { *ayudante::SUENA.lock().unwrap() = s.as_ref().map(|x| serde_json::json!({ "titulo": x.titulo, "artista": x.artista, "tocando": x.tocando })); let _ = hm.emit("suena", s); });
            sonido::vigilar(move |v| {
                if !sonido::OSD_MAZI.load(Ordering::SeqCst) || vista::COMPLETA.load(Ordering::SeqCst) { return; }
                vista::destello(1600); let _ = hs.emit("volumen", v);
            });
            /* la RAM: al pasar el 70 % se limpia sola y la barra avisa cuánto liberó */
            let hl = app.handle().clone(); let hl2 = hl.clone();
            limpiar::vigilar(hl, move |r| { vista::destello(3000); let _ = hl2.emit("limpieza", r.clone()); });
            /* versiones nuevas: a los 15 s de arrancar y cada 6 horas */
            let ha = app.handle().clone();
            std::thread::spawn(move || loop {
                std::thread::sleep(std::time::Duration::from_secs(15));
                if let Ok(Some(n)) = actualizar::buscar() { let _ = ha.emit("actualizacion", n); }
                std::thread::sleep(std::time::Duration::from_secs(6 * 3600));
            });
            Ok(())
        })
        .on_window_event(|w, ev| {
            /* SÓLO la barra se recorta. Antes se recortaban todas las ventanas al cambiar de tamaño, y la de Macros (que sí
               tiene marco) quedaba como un recuadro blanco chiquito junto a la píldora (Carlos, 7 dic) */
            if w.label() == "macros" {
                if let tauri::WindowEvent::Focused(_) | tauri::WindowEvent::Destroyed | tauri::WindowEvent::CloseRequested { .. } = ev { barra_limpia(w.app_handle()); }
                return;
            }
            if w.label() != "barra" { return; }
            if let tauri::WindowEvent::Resized(_) | tauri::WindowEvent::ScaleFactorChanged { .. } = ev { redondear(w); }
        })
        .build(tauri::generate_context!())
        .expect("MAZI HUB no pudo arrancar")
        .run(|_app, ev| {
            /* al salir (también con Ctrl+Alt+Shift+M) se regresa el indicador de volumen de Windows */
            if let RunEvent::Exit = ev { sonido::osd_windows(false); oido::apagar(); macros::app::parar(); }
        });
}
