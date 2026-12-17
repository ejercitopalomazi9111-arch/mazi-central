//! PORRA en el escritorio (Carlos, 16 dic): «que salga en mi escritorio, o en una ventana que yo pueda abrir, o apagada
//! si voy a jugar y me da tirones». La página vive publicada (mazi-central/porra), así se actualiza sin reinstalar:
//! · escritorio — primero una ventanita con el menú de ajustes (Carlos, 17 dic: «no abrió ni menú, pidió micro y cámara
//!   y comenzó sin dejarme ajustar nada, y no me dejaba usar la lap»); al darle «Empezar», la página pide `capa` y se
//!   vuelve una capa transparente del tamaño del monitor, siempre encima, que deja pasar los clics y que NO sale en las
//!   capturas (así la foto de la pantalla no se trae a sí misma, ni sale en OBS si no se quiere);
//! · ventana — la página normal, con sus ajustes, que se mueve a otra pantalla o se cierra;
//! · apagada — se cierra y deja de usar cámara y procesador.
//! La pantalla la toma Rust (sin el diálogo de «compartir»): JPEG chiquito para el rollo de la página.
use tauri::{AppHandle, Manager};

const MENU: (f64, f64) = (560.0, 680.0);

pub const URL: &str = "https://mazi-central.palomazi9111.workers.dev/porra/";

pub fn construir(app: &AppHandle, modo: &str) -> Result<(), String> {
    if let Some(w) = app.get_webview_window("porra") { let _ = w.destroy(); }
    if modo != "escritorio" && modo != "ventana" { return Ok(()); }
    let escritorio = modo == "escritorio";
    let url: tauri::Url = (if escritorio { format!("{URL}?hub=1") } else { URL.to_string() }).parse().map_err(|e| format!("{e}"))?;
    let mut b = tauri::WebviewWindowBuilder::new(app, "porra", tauri::WebviewUrl::External(url))
        .additional_browser_args(crate::ARGUMENTOS_WEB).title("Porra");
    if escritorio {
        /* transparente desde el principio (no se puede cambiar después), pero chiquita, normal y sin quedarse encima */
        b = b.transparent(true).decorations(false).shadow(false).resizable(false).inner_size(MENU.0, MENU.1).center();
    } else {
        b = b.inner_size(1100.0, 680.0).min_inner_size(640.0, 420.0).center();
    }
    let w = b.build().map_err(|e| e.to_string())?;
    #[cfg(windows)]
    if escritorio {
        if let Ok(h) = w.hwnd() {
            /* WDA_EXCLUDEFROMCAPTURE (0x11): la capa no sale en capturas de pantalla ni en la foto que toma Porra */
            unsafe { windows_sys::Win32::UI::WindowsAndMessaging::SetWindowDisplayAffinity(h.0 as _, 0x11); }
        }
    }
    let _ = w;
    Ok(())
}

/// Escritorio: `si` = ya empezó, la ventanita se vuelve la capa de todo el monitor, encima y sin atrapar clics;
/// `no` = regresa a la ventanita del menú, normal, para ajustar.
pub fn capa(app: &AppHandle, si: bool) -> Result<(), String> {
    let w = app.get_webview_window("porra").ok_or("Porra no está abierta")?;
    if si {
        let m = w.current_monitor().ok().flatten().or_else(|| app.primary_monitor().ok().flatten()).ok_or("No encontré el monitor")?;
        let _ = w.set_position(tauri::PhysicalPosition::new(m.position().x, m.position().y));
        let _ = w.set_size(tauri::PhysicalSize::new(m.size().width, m.size().height));
        let _ = w.set_always_on_top(true); let _ = w.set_skip_taskbar(true); let _ = w.set_ignore_cursor_events(true);
    } else {
        let _ = w.set_ignore_cursor_events(false); let _ = w.set_always_on_top(false); let _ = w.set_skip_taskbar(false);
        let _ = w.set_size(tauri::LogicalSize::new(MENU.0, MENU.1)); let _ = w.center(); let _ = w.set_focus();
    }
    Ok(())
}

/// Foto del monitor principal en JPEG, a `ancho` píxeles (480 para el rollo): rápida y chiquita.
pub fn pantalla(ancho: u32) -> Result<Vec<u8>, String> {
    let m = xcap::Monitor::from_point(0, 0).map_err(|e| format!("No pude ver la pantalla: {e}"))?;
    let img = m.capture_image().map_err(|e| format!("No pude tomar la foto: {e}"))?;
    let ancho = ancho.clamp(160, 1280);
    let alto = (img.height() as u64 * ancho as u64 / img.width().max(1) as u64) as u32;
    let chica = image::imageops::resize(&img, ancho, alto.max(1), image::imageops::FilterType::Triangle);
    let rgb = image::DynamicImage::ImageRgba8(chica).to_rgb8();
    let mut buf = Vec::new();
    image::codecs::jpeg::JpegEncoder::new_with_quality(&mut buf, 72).encode_image(&rgb).map_err(|e| e.to_string())?;
    Ok(buf)
}
