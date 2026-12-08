//! El volumen de MAZI: cuando cambia (teclas, la barra o cualquier app), la barra enseña su indicador de vidrio.
//! El cuadrito negro de Windows se esconde (truco conocido: minimizar su ventana «NativeHWNDHost») y se regresa al salir.
#[derive(Clone, Copy, PartialEq, serde::Serialize)]
pub struct Volumen { pub nivel: u8, pub mudo: bool }

/// Esconder el indicador de Windows (de fábrica sí; se cambia en el centro).
pub static OSD_MAZI: std::sync::atomic::AtomicBool = std::sync::atomic::AtomicBool::new(true);

#[cfg(windows)]
mod win {
    use super::Volumen;
    use windows::Win32::Media::Audio::Endpoints::IAudioEndpointVolume;
    use windows::Win32::Media::Audio::{eConsole, eRender, IMMDeviceEnumerator, MMDeviceEnumerator};
    use windows::Win32::System::Com::{CoCreateInstance, CoInitializeEx, CLSCTX_ALL, COINIT_MULTITHREADED};

    pub fn vigilar(al_cambiar: impl Fn(Volumen) + Send + 'static) {
        std::thread::spawn(move || unsafe {
            let _ = CoInitializeEx(None, COINIT_MULTITHREADED);
            let mut antes: Option<Volumen> = None;
            let mut vol: Option<IAudioEndpointVolume> = None;
            let mut vueltas = 0u32;
            let mut escondido = false;
            loop {
                std::thread::sleep(std::time::Duration::from_millis(150));
                vueltas += 1;
                /* cada ~6 s se vuelve a pedir la bocina de fábrica (si conectas audífonos, cambia) */
                /* el de Windows se esconde sólo si MAZI enseña el suyo; con un juego en pantalla completa regresa el de Windows */
                let quiero = super::OSD_MAZI.load(std::sync::atomic::Ordering::SeqCst) && !crate::vista::COMPLETA.load(std::sync::atomic::Ordering::SeqCst);
                if quiero != escondido { osd_windows(quiero); escondido = quiero; }
                else if quiero && vueltas % 40 == 0 { osd_windows(true); }   /* Windows a veces lo vuelve a crear */
                if vol.is_none() || vueltas % 40 == 0 {
                    vol = (|| -> windows::core::Result<IAudioEndpointVolume> {
                        let en: IMMDeviceEnumerator = CoCreateInstance(&MMDeviceEnumerator, None, CLSCTX_ALL)?;
                        let dev = en.GetDefaultAudioEndpoint(eRender, eConsole)?;
                        dev.Activate(CLSCTX_ALL, None)
                    })().ok();
                }
                let Some(v) = vol.as_ref() else { continue };
                let (Ok(n), Ok(m)) = (v.GetMasterVolumeLevelScalar(), v.GetMute()) else { vol = None; continue };
                let ahora = Volumen { nivel: (n * 100.0).round() as u8, mudo: m.as_bool() };
                if let Some(a) = antes { if a != ahora { al_cambiar(ahora); } }
                antes = Some(ahora);
            }
        });
    }

    fn bocina() -> windows::core::Result<IAudioEndpointVolume> {
        unsafe {
            let _ = CoInitializeEx(None, COINIT_MULTITHREADED);
            let en: IMMDeviceEnumerator = CoCreateInstance(&MMDeviceEnumerator, None, CLSCTX_ALL)?;
            en.GetDefaultAudioEndpoint(eRender, eConsole)?.Activate(CLSCTX_ALL, None)
        }
    }
    /// El volumen de ahora (la barrita de la barra lo lee al abrir).
    pub fn leer() -> Option<Volumen> {
        let v = bocina().ok()?;
        unsafe { Some(Volumen { nivel: (v.GetMasterVolumeLevelScalar().ok()? * 100.0).round() as u8, mudo: v.GetMute().ok()?.as_bool() }) }
    }
    /// Poner el volumen (0-100); subirlo quita el silencio.
    pub fn poner(nivel: u8) -> Result<(), String> {
        let v = bocina().map_err(|e| e.to_string())?;
        unsafe {
            v.SetMasterVolumeLevelScalar(nivel.min(100) as f32 / 100.0, std::ptr::null()).map_err(|e| e.to_string())?;
            if nivel > 0 { let _ = v.SetMute(false, std::ptr::null()); }
        }
        Ok(())
    }
    pub fn silencio(si: bool) -> Result<(), String> {
        let v = bocina().map_err(|e| e.to_string())?;
        unsafe { v.SetMute(si, std::ptr::null()).map_err(|e| e.to_string()) }
    }

    /// Esconde (true) o regresa (false) el indicador de volumen de Windows.
    pub fn osd_windows(esconder: bool) {
        use windows_sys::Win32::UI::WindowsAndMessaging::{FindWindowExW, ShowWindow, SW_MINIMIZE, SW_RESTORE};
        let w = |s: &str| -> Vec<u16> { s.encode_utf16().chain(Some(0)).collect() };
        unsafe {
            let mut h = std::ptr::null_mut();
            loop {
                h = FindWindowExW(std::ptr::null_mut(), h, w("NativeHWNDHost").as_ptr(), std::ptr::null());
                if h.is_null() { break; }
                if !FindWindowExW(h, std::ptr::null_mut(), w("DirectUIHWND").as_ptr(), std::ptr::null()).is_null() {
                    ShowWindow(h, if esconder { SW_MINIMIZE } else { SW_RESTORE });
                }
            }
        }
    }
}
#[cfg(windows)] pub use win::{leer, osd_windows, poner, silencio, vigilar};
#[cfg(not(windows))] pub fn vigilar(_: impl Fn(Volumen) + Send + 'static) {}
#[cfg(not(windows))] pub fn leer() -> Option<Volumen> { None }
#[cfg(not(windows))] pub fn poner(_: u8) -> Result<(), String> { Err("sólo en Windows".into()) }
#[cfg(not(windows))] pub fn silencio(_: bool) -> Result<(), String> { Err("sólo en Windows".into()) }
#[cfg(not(windows))] pub fn osd_windows(_: bool) {}
