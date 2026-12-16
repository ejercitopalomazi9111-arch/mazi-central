//! PORRA en el escritorio (Carlos, 16 dic): «que salga en mi escritorio, o en una ventana que yo pueda abrir, o apagada
//! si voy a jugar y me da tirones». La página vive publicada (mazi-central/porra), así se actualiza sin reinstalar:
//! · escritorio — una capa transparente del tamaño del monitor, siempre encima, que deja pasar los clics y que
//!   NO sale en las capturas (así la foto de la pantalla no se trae a sí misma, ni sale en OBS si no se quiere);
//! · ventana — la página normal, con sus ajustes, que se mueve a otra pantalla o se cierra;
//! · apagada — se cierra y deja de usar cámara y procesador.
//! La pantalla la toma Rust (sin el diálogo de «compartir»): JPEG chiquito para el rollo de la página.
use tauri::{AppHandle, Manager};

pub const URL: &str = "https://mazi-central.palomazi9111.workers.dev/porra/";

pub fn construir(app: &AppHandle, modo: &str) -> Result<(), String> {
    if let Some(w) = app.get_webview_window("porra") { let _ = w.destroy(); }
    if modo != "escritorio" && modo != "ventana" { return Ok(()); }
    let escritorio = modo == "escritorio";
    let url: tauri::Url = (if escritorio { format!("{URL}?hub=1") } else { URL.to_string() }).parse().map_err(|e| format!("{e}"))?;
    let mut b = tauri::WebviewWindowBuilder::new(app, "porra", tauri::WebviewUrl::External(url))
        .additional_browser_args(crate::ARGUMENTOS_WEB).title("Porra");
    if escritorio {
        let m = app.primary_monitor().ok().flatten().ok_or("No encontré el monitor")?;
        let esc = m.scale_factor();
        b = b.transparent(true).decorations(false).always_on_top(true).skip_taskbar(true).focused(false).shadow(false).resizable(false)
            .position(m.position().x as f64 / esc, m.position().y as f64 / esc)
            .inner_size(m.size().width as f64 / esc, m.size().height as f64 / esc);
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
