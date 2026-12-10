//! EL LIMPIADOR (Carlos, 8 dic: «un botón tipo Mem Reduct que solito, al llegar al 70 % de RAM, elimine archivos
//! temporales y cierre procesos que no se están usando y sólo consumen RAM y procesador a lo buey»).
//!   1. Recorta la memoria de cada programa (lo mismo que hace Mem Reduct: EmptyWorkingSet). No cierra nada.
//!   2. Borra lo temporal de %TEMP% con más de un día (lo que está en uso, Windows no deja borrarlo y se salta).
//!   3. Cierra SOLO los programas de la lista «se pueden cerrar» (de fábrica: cosas de fondo que nadie extraña),
//!      y nunca uno con ventana a la vista. Cerrar a ciegas lo que «no se usa» tumba cosas que sí se usan
//!      (el antivirus, el audio, un juego minimizado): por eso es lista, y la lista se cambia en Opciones.
//! Automático: cada 10 s mira la RAM; al pasar el umbral (70 %) limpia, y no repite antes de 5 minutos.
use std::sync::atomic::{AtomicBool, AtomicU8, AtomicU64, Ordering};
use std::sync::Mutex;

pub static AUTO: AtomicBool = AtomicBool::new(true);
pub static UMBRAL: AtomicU8 = AtomicU8::new(70);
static ULTIMA: AtomicU64 = AtomicU64::new(0);
/// De fábrica: cosas de fondo de Windows y actualizadores que se vuelven a abrir solos cuando hacen falta.
pub const DE_FABRICA: [&str; 8] = ["PhoneExperienceHost.exe", "YourPhone.exe", "GameBar.exe", "GameBarFTServer.exe", "Widgets.exe",
    "MicrosoftEdgeUpdate.exe", "GoogleUpdate.exe", "OneDriveStandaloneUpdater.exe"];
pub static LISTA: Mutex<Vec<String>> = Mutex::new(Vec::new());
/// Nunca, aunque estén en la lista: el sistema, el antivirus, el sonido, el escritorio y MAZI.
pub const INTOCABLES: [&str; 16] = ["system", "smss.exe", "csrss.exe", "wininit.exe", "winlogon.exe", "services.exe", "lsass.exe", "svchost.exe",
    "explorer.exe", "dwm.exe", "msmpeng.exe", "securityhealthservice.exe", "audiodg.exe", "mazi-hub.exe", "fontdrvhost.exe", "sihost.exe"];

#[derive(serde::Serialize, Clone, Debug, Default)]
pub struct Resultado { pub antes: f32, pub despues: f32, pub liberado_mb: u64, pub recortados: u32, pub temporales: u32, pub temporales_mb: u64, pub cerrados: Vec<String> }

pub fn lista() -> Vec<String> { let l = LISTA.lock().unwrap(); if l.is_empty() { DE_FABRICA.iter().map(|s| s.to_string()).collect() } else { l.clone() } }
pub fn poner_lista(l: Vec<String>) { *LISTA.lock().unwrap() = l.into_iter().map(|s| s.trim().to_string()).filter(|s| !s.is_empty()).take(60).collect(); }

/// ¿Se puede cerrar este programa? (está en la lista, no es intocable y no tiene ventana a la vista)
pub fn se_cierra(nombre: &str, lista: &[String], con_ventana: bool) -> bool {
    let n = nombre.to_lowercase();
    !con_ventana && !INTOCABLES.contains(&n.as_str()) && lista.iter().any(|l| l.to_lowercase() == n || l.to_lowercase() + ".exe" == n)
}

/// Borra lo de una carpeta con más de `horas` de viejo; regresa (cuántos, bytes).
pub fn borrar_viejos(dir: &std::path::Path, horas: u64) -> (u32, u64) {
    let (mut n, mut b) = (0u32, 0u64);
    let limite = std::time::SystemTime::now() - std::time::Duration::from_secs(horas * 3600);
    let Ok(rd) = std::fs::read_dir(dir) else { return (0, 0) };
    for e in rd.flatten() {
        let p = e.path();
        let Ok(md) = std::fs::symlink_metadata(&p) else { continue };
        if md.file_type().is_symlink() { continue; }
        let viejo = md.modified().map(|m| m < limite).unwrap_or(false);
        if md.is_dir() {
            let (a, c) = borrar_viejos(&p, horas); n += a; b += c;
            if viejo { let _ = std::fs::remove_dir(&p); }   /* sólo si quedó vacía */
        } else if viejo && std::fs::remove_file(&p).is_ok() { n += 1; b += md.len(); }
    }
    (n, b)
}

fn ram(s: &mut sysinfo::System) -> (f32, u64) { s.refresh_memory(); let t = s.total_memory(); (if t > 0 { s.used_memory() as f32 / t as f32 * 100.0 } else { 0.0 }, s.used_memory()) }

/// Limpia ya (el botón, el teléfono o el automático).
pub fn limpiar(e: &crate::sistema::Estado) -> Resultado {
    use sysinfo::ProcessesToUpdate;
    ULTIMA.store(crate::vista::ahora_ms(), Ordering::SeqCst);
    let mut r = Resultado::default();
    let lista = lista();
    let (antes, usada0) = { let mut s = e.sys.lock().unwrap(); ram(&mut s) };
    r.antes = antes;
    /* 3. cerrar lo de la lista */
    let pids: Vec<(u32, String)> = { let mut s = e.sys.lock().unwrap(); s.refresh_processes(ProcessesToUpdate::All, true);
        s.processes().iter().map(|(p, x)| (p.as_u32(), x.name().to_string_lossy().to_string())).collect() };
    let visibles = win::con_ventana();
    for (pid, n) in &pids {
        if se_cierra(n, &lista, visibles.contains(pid)) && win::cerrar(*pid) && !r.cerrados.contains(n) { r.cerrados.push(n.clone()); }
    }
    /* 1. recortar la memoria de todos los que se dejen */
    for (pid, _) in &pids { if win::recortar(*pid) { r.recortados += 1; } }
    /* 2. temporales de más de un día */
    let (n, b) = borrar_viejos(&std::env::temp_dir(), 24);
    r.temporales = n; r.temporales_mb = b / 1_048_576;
    std::thread::sleep(std::time::Duration::from_millis(400));
    let (despues, usada1) = { let mut s = e.sys.lock().unwrap(); ram(&mut s) };
    r.despues = despues; r.liberado_mb = usada0.saturating_sub(usada1) / 1_048_576;
    r
}

/// El vigilante: cada 10 s; al pasar el umbral limpia (y avisa a la barra).
pub fn vigilar(app: tauri::AppHandle, al_limpiar: impl Fn(&Resultado) + Send + 'static) {
    std::thread::spawn(move || {
        use tauri::Manager;
        let mut s = sysinfo::System::new();
        loop {
            std::thread::sleep(std::time::Duration::from_secs(10));
            if !AUTO.load(Ordering::SeqCst) { continue; }
            let (p, _) = ram(&mut s);
            let hace = crate::vista::ahora_ms().saturating_sub(ULTIMA.load(Ordering::SeqCst));
            if p >= UMBRAL.load(Ordering::SeqCst) as f32 && hace > 5 * 60_000 {
                let r = limpiar(&app.state::<crate::sistema::Estado>());
                al_limpiar(&r);
            }
        }
    });
}

#[cfg(windows)]
mod win {
    use windows_sys::Win32::Foundation::{CloseHandle, HWND, LPARAM};
    use windows_sys::Win32::System::ProcessStatus::K32EmptyWorkingSet;
    use windows_sys::Win32::System::Threading::{OpenProcess, TerminateProcess, PROCESS_QUERY_LIMITED_INFORMATION, PROCESS_SET_QUOTA, PROCESS_TERMINATE};
    use windows_sys::Win32::UI::WindowsAndMessaging::{EnumWindows, GetWindowThreadProcessId, IsWindowVisible};
    pub fn recortar(pid: u32) -> bool {
        unsafe { let h = OpenProcess(PROCESS_SET_QUOTA | PROCESS_QUERY_LIMITED_INFORMATION, 0, pid); if h.is_null() { return false; }
            let ok = K32EmptyWorkingSet(h) != 0; CloseHandle(h); ok }
    }
    pub fn cerrar(pid: u32) -> bool {
        unsafe { let h = OpenProcess(PROCESS_TERMINATE, 0, pid); if h.is_null() { return false; }
            let ok = TerminateProcess(h, 0) != 0; CloseHandle(h); ok }
    }
    unsafe extern "system" fn una(h: HWND, l: LPARAM) -> i32 {
        if IsWindowVisible(h) != 0 { let mut pid = 0u32; GetWindowThreadProcessId(h, &mut pid); (*(l as *mut Vec<u32>)).push(pid); }
        1
    }
    /// Los programas que tienen una ventana a la vista (ésos no se cierran nunca).
    pub fn con_ventana() -> Vec<u32> { let mut v: Vec<u32> = Vec::new(); unsafe { EnumWindows(Some(una), &mut v as *mut _ as LPARAM); } v }
}
#[cfg(not(windows))]
mod win {
    pub fn recortar(_: u32) -> bool { false }
    pub fn cerrar(_: u32) -> bool { false }
    pub fn con_ventana() -> Vec<u32> { Vec::new() }
}

#[cfg(test)]
mod pruebas {
    use super::*;
    #[test]
    fn solo_cierra_lo_de_la_lista() {
        let l = lista();
        assert!(se_cierra("GameBar.exe", &l, false));
        assert!(se_cierra("gamebar.exe", &l, false), "sin importar mayúsculas");
        assert!(!se_cierra("GameBar.exe", &l, true), "con ventana a la vista, nunca");
        assert!(!se_cierra("Spotify.exe", &l, false), "lo que no está en la lista, nunca");
        assert!(!se_cierra("explorer.exe", &["explorer.exe".into()], false), "lo intocable, ni aunque lo pongan");
        assert!(se_cierra("Discord.exe", &["Discord".into()], false), "en la lista sin .exe también");
    }
    #[test]
    fn borra_solo_lo_viejo() {
        let d = std::env::temp_dir().join(format!("mazi-limpia-{}", std::process::id()));
        std::fs::create_dir_all(d.join("sub")).unwrap();
        std::fs::write(d.join("nuevo.tmp"), b"hola").unwrap();
        std::fs::write(d.join("sub").join("nuevo2.tmp"), b"hola").unwrap();
        assert_eq!(borrar_viejos(&d, 24).0, 0, "lo de hoy no se toca");
        assert_eq!(borrar_viejos(&d, 0).0, 2, "lo viejo sí, también en subcarpetas");
        let _ = std::fs::remove_dir_all(&d);
    }
}
