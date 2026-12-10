//! QUE LA BARRA NO ESTORBE (Carlos, 6 dic: «asegúrate de que no estorbe ni dificulte mi trabajo»).
//!   · Escondida de fábrica: aparece sólo si el mouse se queda en el borde de arriba, frente a la barra (un cuarto de
//!     segundo, para que pasar rumbo a una pestaña no la saque), o con Alt+Espacio.
//!   · Se vuelve a esconder cuando el mouse se va (menos de un segundo), salvo si hay un panel abierto o está «fija».
//!   · Con un juego, un video o una presentación en pantalla completa no sale nunca.
//!   · Aparece SIN robar el teclado: lo que estabas escribiendo sigue recibiendo las teclas.
use std::sync::atomic::{AtomicBool, AtomicI32, AtomicIsize, AtomicU64, Ordering};

pub struct Vista {
    pub hwnd: AtomicIsize,
    pub visible: AtomicBool,
    pub abierta: AtomicBool,
    pub fija: AtomicBool,
    pub x: AtomicI32, pub y: AtomicI32, pub w: AtomicI32, pub h: AtomicI32,
    pub arriba: AtomicI32,
    /// hasta cuándo (ms) no se esconde sola: al abrirla desde el ícono o con el atajo, el mouse está lejos
    pub gracia: AtomicU64,
}
impl Vista {
    pub const fn nueva() -> Self {
        Vista { hwnd: AtomicIsize::new(0), visible: AtomicBool::new(false), abierta: AtomicBool::new(false), fija: AtomicBool::new(false),
            x: AtomicI32::new(0), y: AtomicI32::new(0), w: AtomicI32::new(0), h: AtomicI32::new(0), arriba: AtomicI32::new(0), gracia: AtomicU64::new(0) }
    }
    pub fn geometria(&self, x: i32, y: i32, w: i32, h: i32, arriba: i32) {
        self.x.store(x, Ordering::SeqCst); self.y.store(y, Ordering::SeqCst); self.w.store(w, Ordering::SeqCst);
        self.h.store(h, Ordering::SeqCst); self.arriba.store(arriba, Ordering::SeqCst);
    }
}
pub static VISTA: Vista = Vista::nueva();
/// ¿Hay algo en pantalla completa? (lo apunta el vigilante cada 120 ms; lo lee el volumen)
pub static COMPLETA: AtomicBool = AtomicBool::new(false);

/// La decisión, aparte de Windows para poder probarla: dónde está el mouse y cuánto lleva ahí → mostrar o esconder.
#[derive(Default)]
pub struct Reloj { pub en_borde: u32, pub fuera: u32, pub vuelta: u32 }
pub enum Que { Mostrar, Esconder, Nada }
pub fn decidir(r: &mut Reloj, visible: bool, abierta: bool, fija: bool, completa: bool,
               cx: i32, cy: i32, (x, y, w, h): (i32, i32, i32, i32), arriba: i32) -> Que {
    if completa { r.en_borde = 0; r.fuera = 0; return if visible { Que::Esconder } else { Que::Nada }; }
    if fija { return if visible { Que::Nada } else { Que::Mostrar }; }
    if !visible {
        r.fuera = 0;
        let (cx0, mitad) = (x + w / 2, (w / 2 + 220).max(320)); /* zona ancha: el centro de arriba, aunque la píldora sea chiquita */
        let frente = cy <= arriba + 2 && cx >= cx0 - mitad && cx <= cx0 + mitad;
        r.en_borde = if frente { r.en_borde + 1 } else { 0 };
        if r.en_borde >= 2 { r.en_borde = 0; return Que::Mostrar; }      /* 2 vueltas de 120 ms */
        return Que::Nada;
    }
    if abierta { r.fuera = 0; return Que::Nada; }
    let dentro = cx >= x - 24 && cx <= x + w + 24 && cy >= arriba && cy <= y + h + 24;
    r.fuera = if dentro { 0 } else { r.fuera + 1 };
    if r.fuera >= 6 { r.fuera = 0; return Que::Esconder; }              /* ~0.7 s fuera */
    Que::Nada
}

#[cfg(windows)]
mod win {
    use super::*;
    use windows_sys::Win32::Foundation::POINT;
    use windows_sys::Win32::Foundation::RECT;
    use windows_sys::Win32::Graphics::Gdi::{GetMonitorInfoW, MonitorFromWindow, MONITORINFO, MONITOR_DEFAULTTONEAREST};
    use windows_sys::Win32::UI::WindowsAndMessaging::{GetClassNameW, GetCursorPos, GetForegroundWindow, GetWindowRect, ShowWindowAsync, SW_HIDE, SW_SHOWNOACTIVATE};
    pub fn mostrar(si: bool) {
        let h = VISTA.hwnd.load(Ordering::SeqCst);
        if h == 0 { return; }
        unsafe { ShowWindowAsync(h as _, if si { SW_SHOWNOACTIVATE } else { SW_HIDE }); }
        VISTA.visible.store(si, Ordering::SeqCst);
    }
    /// Pantalla completa = la ventana de enfrente cubre TODO su monitor y no es el escritorio ni la barra de tareas.
    pub fn pantalla_completa() -> bool {
        unsafe {
            let f = GetForegroundWindow();
            if f.is_null() || f as isize == VISTA.hwnd.load(Ordering::SeqCst) { return false; }
            let mut clase = [0u16; 64];
            let n = GetClassNameW(f, clase.as_mut_ptr(), 64) as usize;
            let c = String::from_utf16_lossy(&clase[..n]);
            if c == "Progman" || c == "WorkerW" || c == "Shell_TrayWnd" { return false; }
            let mut r: RECT = std::mem::zeroed();
            if GetWindowRect(f, &mut r) == 0 { return false; }
            let mon = MonitorFromWindow(f, MONITOR_DEFAULTTONEAREST);
            let mut mi: MONITORINFO = std::mem::zeroed(); mi.cbSize = std::mem::size_of::<MONITORINFO>() as u32;
            if GetMonitorInfoW(mon, &mut mi) == 0 { return false; }
            let m = mi.rcMonitor;
            r.left <= m.left && r.top <= m.top && r.right >= m.right && r.bottom >= m.bottom
        }
    }
    /// La ruta del programa de la ventana de enfrente, para reconocer juegos en ventana.
    pub fn programa_al_frente() -> Option<String> {
        use windows_sys::Win32::Foundation::CloseHandle;
        use windows_sys::Win32::System::Threading::{OpenProcess, QueryFullProcessImageNameW, PROCESS_NAME_WIN32, PROCESS_QUERY_LIMITED_INFORMATION};
        use windows_sys::Win32::UI::WindowsAndMessaging::GetWindowThreadProcessId;
        unsafe {
            let f = GetForegroundWindow();
            if f.is_null() { return None; }
            let mut pid = 0u32;
            GetWindowThreadProcessId(f, &mut pid);
            if pid == 0 { return None; }
            let h = OpenProcess(PROCESS_QUERY_LIMITED_INFORMATION, 0, pid);
            if h.is_null() { return None; }
            let mut buf = [0u16; 520]; let mut n = buf.len() as u32;
            let ok = QueryFullProcessImageNameW(h, PROCESS_NAME_WIN32, buf.as_mut_ptr(), &mut n) != 0;
            CloseHandle(h);
            if ok { Some(String::from_utf16_lossy(&buf[..n as usize])) } else { None }
        }
    }
    pub fn boton_abajo() -> bool {
        use windows_sys::Win32::UI::Input::KeyboardAndMouse::{GetAsyncKeyState, VK_LBUTTON, VK_RBUTTON};
        unsafe { (GetAsyncKeyState(VK_LBUTTON as i32) as u16 & 0x8000) != 0 || (GetAsyncKeyState(VK_RBUTTON as i32) as u16 & 0x8000) != 0 }
    }
    pub fn cursor() -> (i32, i32) { let mut p = POINT { x: 0, y: 0 }; unsafe { GetCursorPos(&mut p); } (p.x, p.y) }
}

/// ¿Ese programa es un juego? Por dónde lo instalan las tiendas, o por su nombre (los que Carlos juega).
pub fn es_juego(ruta: &str) -> bool {
    let r = ruta.to_lowercase().replace('/', "\\");
    if r.contains("\\epic games\\launcher\\") { return false; }   /* la tienda de Epic no es juego */
    const CARPETAS: [&str; 8] = ["\\steamapps\\common\\", "\\epic games\\", "\\riot games\\", "\\xboxgames\\", "\\windowsapps\\microsoft.minecraft",
                                 "\\ea games\\", "\\ubisoft game launcher\\games\\", "\\gog galaxy\\games\\"];
    const NOMBRES: [&str; 5] = ["fortniteclient-win64-shipping.exe", "robloxplayerbeta.exe", "vrchat.exe", "minecraft.windows.exe", "gta5.exe"];
    CARPETAS.iter().any(|c| r.contains(c)) || NOMBRES.iter().any(|n| r == *n || r.ends_with(&format!("\\{n}")))
}

/// Para el oído de Matzi: con un juego (aunque sea en ventana) o cualquier cosa en pantalla completa, se calla.
pub fn hay_juego() -> bool {
    if COMPLETA.load(Ordering::SeqCst) { return true; }
    #[cfg(windows)] { win::programa_al_frente().map(|p| es_juego(&p)).unwrap_or(false) }
    #[cfg(not(windows))] { false }
}

pub fn ahora_ms() -> u64 { std::time::SystemTime::now().duration_since(std::time::UNIX_EPOCH).map(|d| d.as_millis() as u64).unwrap_or(0) }

/// Sale un momento (volumen, avisos) y se vuelve a esconder sola si el mouse no está ahí.
pub fn destello(ms: u64) { VISTA.gracia.store(ahora_ms() + ms, Ordering::SeqCst); if !VISTA.visible.load(Ordering::SeqCst) { mostrar(true); } }

/// Mostrarla a mano (ícono, atajo): se queda unos segundos aunque el mouse esté lejos.
pub fn mostrar_a_mano() { VISTA.gracia.store(ahora_ms() + 5000, Ordering::SeqCst); mostrar(true); }

pub fn mostrar(si: bool) {
    #[cfg(windows)] win::mostrar(si);
    #[cfg(not(windows))] VISTA.visible.store(si, Ordering::SeqCst);
}

/// El vigilante: cada 120 ms mira el mouse y la pantalla completa. Cuesta casi nada (dos llamadas a Windows).
/// ¿El clic cayó fuera de la barra? (Carlos, 8 dic: «que si hago clic fuera del hub se oculte»)
pub fn fuera(cx: i32, cy: i32, (x, y, w, h): (i32, i32, i32, i32)) -> bool { cx < x || cx > x + w || cy < y || cy > y + h }

pub fn iniciar(al_cambiar: impl Fn(bool) + Send + 'static, al_clic_fuera: impl Fn() + Send + 'static) {
    #[cfg(windows)]
    std::thread::spawn(move || {
        let mut r = Reloj::default();
        let mut apretado = false;
        loop {
            std::thread::sleep(std::time::Duration::from_millis(40));
            let v = &VISTA;
            let (cx, cy) = win::cursor();
            /* el clic de afuera se mira cada 40 ms (un clic dura ~100 ms); lo demás cada 120 */
            let boton = win::boton_abajo();
            if boton && !apretado && v.visible.load(Ordering::SeqCst) && v.abierta.load(Ordering::SeqCst)
                && fuera(cx, cy, (v.x.load(Ordering::SeqCst), v.y.load(Ordering::SeqCst), v.w.load(Ordering::SeqCst), v.h.load(Ordering::SeqCst))) { al_clic_fuera(); }
            apretado = boton;
            r.vuelta = (r.vuelta + 1) % 3; if r.vuelta != 0 { continue; }
            let geo = (v.x.load(Ordering::SeqCst), v.y.load(Ordering::SeqCst), v.w.load(Ordering::SeqCst), v.h.load(Ordering::SeqCst));
            let gracia = ahora_ms() < v.gracia.load(Ordering::SeqCst);
            let completa = win::pantalla_completa();
            COMPLETA.store(completa, Ordering::SeqCst);
            match decidir(&mut r, v.visible.load(Ordering::SeqCst), v.abierta.load(Ordering::SeqCst) || gracia, v.fija.load(Ordering::SeqCst),
                          completa, cx, cy, geo, v.arriba.load(Ordering::SeqCst)) {
                Que::Mostrar => { win::mostrar(true); al_cambiar(true); }
                Que::Esconder => { win::mostrar(false); al_cambiar(false); }
                Que::Nada => {}
            }
        }
    });
    #[cfg(not(windows))] { let _ = al_cambiar; let _ = al_clic_fuera; }
}

#[cfg(test)]
mod pruebas {
    use super::*;
    const G: (i32, i32, i32, i32) = (303, 6, 760, 48);
    fn paso(r: &mut Reloj, vis: bool, ab: bool, fija: bool, comp: bool, cx: i32, cy: i32) -> &'static str {
        match decidir(r, vis, ab, fija, comp, cx, cy, G, 0) { Que::Mostrar => "mostrar", Que::Esconder => "esconder", Que::Nada => "nada" }
    }
    #[test]
    fn no_estorba() {
        let mut r = Reloj::default();
        assert_eq!(paso(&mut r, false, false, false, false, 600, 0), "nada", "un instante en el borde no la saca");
        assert_eq!(paso(&mut r, false, false, false, false, 600, 0), "mostrar", "un cuarto de segundo en el borde sí");
        let mut r = Reloj::default();
        assert_eq!(paso(&mut r, false, false, false, false, 600, 0), "nada");
        assert_eq!(paso(&mut r, false, false, false, false, 600, 30), "nada", "pasar rumbo a una pestaña no la saca");
        assert_eq!(paso(&mut r, false, false, false, false, 600, 0), "nada");
        let mut r = Reloj::default();
        for _ in 0..5 { assert_eq!(paso(&mut r, false, false, false, false, 20, 0), "nada", "en la esquina (lejos de la barra) no sale"); }
        let mut r = Reloj::default();
        for _ in 0..5 { assert_eq!(paso(&mut r, true, false, false, false, 600, 400), "nada"); }
        assert_eq!(paso(&mut r, true, false, false, false, 600, 400), "esconder", "se va sola cuando el mouse se va");
        let mut r = Reloj::default();
        for _ in 0..20 { assert_eq!(paso(&mut r, true, true, false, false, 600, 400), "nada", "con un panel abierto no se esconde"); }
        let mut r = Reloj::default();
        for _ in 0..20 { assert_eq!(paso(&mut r, true, false, false, false, 600, 40), "nada", "con el mouse encima no se esconde"); }
        let mut r = Reloj::default();
        assert_eq!(paso(&mut r, true, true, true, true, 600, 0), "esconder", "pantalla completa la esconde aunque esté fija");
        for _ in 0..5 { assert_eq!(paso(&mut r, false, false, false, true, 600, 0), "nada", "y no sale mientras dure"); }
        let mut r = Reloj::default();
        assert_eq!(paso(&mut r, false, false, true, false, 600, 400), "mostrar", "fija: siempre a la vista");
        assert_eq!(paso(&mut r, true, false, true, false, 600, 400), "nada");
    }
    #[test]
    fn reconoce_juegos() {
        assert!(es_juego(r"C:\Program Files\Epic Games\Fortnite\FortniteGame\Binaries\Win64\FortniteClient-Win64-Shipping.exe"));
        assert!(es_juego(r"D:\SteamLibrary\steamapps\common\Terraria\Terraria.exe"), "Steam en otro disco");
        assert!(es_juego(r"C:\Users\ejerc\AppData\Local\Roblox\Versions\version-1\RobloxPlayerBeta.exe"));
        assert!(!es_juego(r"C:\Program Files\BraveSoftware\Brave-Browser\Application\brave.exe"), "el navegador no es juego");
        assert!(!es_juego(r"C:\Program Files (x86)\Steam\steam.exe"), "la tienda de Steam sola no es juego");
        assert!(!es_juego(r"C:\Program Files (x86)\Epic Games\Launcher\Portal\Binaries\Win64\EpicGamesLauncher.exe"), "ni la de Epic");
    }
    #[test]
    fn clic_fuera() {
        assert!(!fuera(400, 20, G), "dentro de la barra no cuenta");
        assert!(fuera(100, 20, G) && fuera(400, 300, G), "a un lado o abajo sí");
    }
}
