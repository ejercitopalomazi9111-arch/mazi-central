//! Lo que toca Windows: mandar mouse y teclado (SendInput), leer dónde está el mouse y el color de un punto,
//! y GRABAR con ganchos de bajo nivel (WH_MOUSE_LL / WH_KEYBOARD_LL). Lo que manda MAZI llega marcado como
//! «inyectado» y el gancho lo ignora: así una macro corriendo no se graba a sí misma.
use super::{Ev, Evento};
use std::sync::atomic::{AtomicBool, AtomicU32, Ordering};
use std::sync::Mutex;
use windows_sys::Win32::Foundation::{LPARAM, LRESULT, POINT, WPARAM};
use windows_sys::Win32::Graphics::Gdi::{GetDC, GetPixel, ReleaseDC};
use windows_sys::Win32::System::LibraryLoader::GetModuleHandleW;
use windows_sys::Win32::System::SystemInformation::GetLocalTime;
use windows_sys::Win32::System::Threading::GetCurrentThreadId;
use windows_sys::Win32::UI::Input::KeyboardAndMouse::*;
use windows_sys::Win32::UI::WindowsAndMessaging::*;

/* ── mandar ─────────────────────────────────────────────────────────────────────────────────────────────────── */
fn mandar(lista: &[INPUT]) { unsafe { SendInput(lista.len() as u32, lista.as_ptr(), std::mem::size_of::<INPUT>() as i32); } }
fn raton(dx: i32, dy: i32, datos: i32, flags: u32) -> INPUT {
    INPUT { r#type: INPUT_MOUSE, Anonymous: INPUT_0 { mi: MOUSEINPUT { dx, dy, mouseData: datos as u32, dwFlags: flags, time: 0, dwExtraInfo: 0 } } }
}
fn escritorio() -> (i32, i32, i32, i32) {
    unsafe { (GetSystemMetrics(SM_XVIRTUALSCREEN), GetSystemMetrics(SM_YVIRTUALSCREEN), GetSystemMetrics(SM_CXVIRTUALSCREEN).max(2), GetSystemMetrics(SM_CYVIRTUALSCREEN).max(2)) }
}
/// Pone el mouse en (x, y) de la pantalla (coordenadas reales, todos los monitores).
pub fn mover(x: i32, y: i32) {
    let (vx, vy, vw, vh) = escritorio();
    let nx = (((x - vx) as i64 * 65535) / (vw as i64 - 1)) as i32;
    let ny = (((y - vy) as i64 * 65535) / (vh as i64 - 1)) as i32;
    mandar(&[raton(nx, ny, 0, MOUSEEVENTF_MOVE | MOUSEEVENTF_ABSOLUTE | MOUSEEVENTF_VIRTUALDESK)]);
}
fn banderas(b: u8) -> (u32, u32) {
    match b { 1 => (MOUSEEVENTF_RIGHTDOWN, MOUSEEVENTF_RIGHTUP), 2 => (MOUSEEVENTF_MIDDLEDOWN, MOUSEEVENTF_MIDDLEUP), _ => (MOUSEEVENTF_LEFTDOWN, MOUSEEVENTF_LEFTUP) }
}
pub fn boton(b: u8, abajo: bool) { let (d, u) = banderas(b); mandar(&[raton(0, 0, 0, if abajo { d } else { u })]); }
pub fn rueda(muescas: i32) { mandar(&[raton(0, 0, muescas * 120, MOUSEEVENTF_WHEEL)]); }
pub fn tecla(vk: u16, scan: u16, ext: bool, abajo: bool) {
    let scan = if scan == 0 { unsafe { MapVirtualKeyW(vk as u32, MAPVK_VK_TO_VSC) as u16 } } else { scan };
    let mut f = if abajo { 0 } else { KEYEVENTF_KEYUP };
    if ext { f |= KEYEVENTF_EXTENDEDKEY; }
    mandar(&[INPUT { r#type: INPUT_KEYBOARD, Anonymous: INPUT_0 { ki: KEYBDINPUT { wVk: vk, wScan: scan, dwFlags: f, time: 0, dwExtraInfo: 0 } } }]);
}
/// Una letra cualquiera (acentos, ñ, signos) como Unicode.
pub fn letra(c: char) {
    let mut b = [0u16; 2];
    for u in c.encode_utf16(&mut b).iter() {
        let k = |f| INPUT { r#type: INPUT_KEYBOARD, Anonymous: INPUT_0 { ki: KEYBDINPUT { wVk: 0, wScan: *u, dwFlags: KEYEVENTF_UNICODE | f, time: 0, dwExtraInfo: 0 } } };
        mandar(&[k(0), k(KEYEVENTF_KEYUP)]);
    }
}
pub fn cursor() -> (i32, i32) { let mut p = POINT { x: 0, y: 0 }; unsafe { GetCursorPos(&mut p); } (p.x, p.y) }
pub fn esquina() -> (i32, i32) { let (vx, vy, _, _) = escritorio(); (vx, vy) }
pub fn color(x: i32, y: i32) -> (u8, u8, u8) {
    unsafe {
        let dc = GetDC(std::ptr::null_mut());
        let c = GetPixel(dc, x, y);
        ReleaseDC(std::ptr::null_mut(), dc);
        ((c & 0xFF) as u8, ((c >> 8) & 0xFF) as u8, ((c >> 16) & 0xFF) as u8)
    }
}
/// (fecha «AAAA-MM-DD», día 0=domingo, «HH:MM») en la hora de la computadora.
pub fn ahora() -> (String, u8, String) {
    let mut t = unsafe { std::mem::zeroed() };
    unsafe { GetLocalTime(&mut t); }
    (format!("{:04}-{:02}-{:02}", t.wYear, t.wMonth, t.wDay), t.wDayOfWeek as u8, format!("{:02}:{:02}", t.wHour, t.wMinute))
}

/* ── grabar ─────────────────────────────────────────────────────────────────────────────────────────────────── */
static EVENTOS: Mutex<Vec<Evento>> = Mutex::new(Vec::new());
static ULTIMO: Mutex<Option<std::time::Instant>> = Mutex::new(None);
static ULTIMO_MOV: Mutex<Option<std::time::Instant>> = Mutex::new(None);
static HILO: AtomicU32 = AtomicU32::new(0);
pub static GRABANDO: AtomicBool = AtomicBool::new(false);
/// modo «tomar un punto»: el siguiente clic izquierdo se guarda aquí y NO le llega a la ventana de abajo
pub static TOMANDO: AtomicBool = AtomicBool::new(false);
static TOMADO: Mutex<Option<(i32, i32)>> = Mutex::new(None);

fn apuntar(e: Ev) {
    let ahora = std::time::Instant::now();
    let mut u = ULTIMO.lock().unwrap();
    let ms = u.map(|t| ahora.duration_since(t).as_millis() as u32).unwrap_or(0);
    *u = Some(ahora);
    EVENTOS.lock().unwrap().push(Evento { ms, e });
}
unsafe extern "system" fn gancho_raton(n: i32, w: WPARAM, l: LPARAM) -> LRESULT {
    if n >= 0 {
        let m = &*(l as *const MSLLHOOKSTRUCT);
        let propio = m.flags & LLMHF_INJECTED != 0;
        let (x, y) = (m.pt.x, m.pt.y);
        if TOMANDO.load(Ordering::SeqCst) && !propio {
            if w as u32 == WM_LBUTTONDOWN { *TOMADO.lock().unwrap() = Some((x, y)); return 1; }
            if w as u32 == WM_LBUTTONUP { TOMANDO.store(false, Ordering::SeqCst); return 1; }
        }
        if GRABANDO.load(Ordering::SeqCst) && !propio {
            match w as u32 {
                WM_MOUSEMOVE => {
                    /* un punto cada 10 ms basta y la grabación no pesa megas */
                    let ahora = std::time::Instant::now();
                    let mut um = ULTIMO_MOV.lock().unwrap();
                    if um.map_or(true, |t| ahora.duration_since(t).as_millis() >= 10) { *um = Some(ahora); drop(um); apuntar(Ev::M { x, y }); }
                }
                WM_LBUTTONDOWN => apuntar(Ev::B { b: 0, abajo: true, x, y }), WM_LBUTTONUP => apuntar(Ev::B { b: 0, abajo: false, x, y }),
                WM_RBUTTONDOWN => apuntar(Ev::B { b: 1, abajo: true, x, y }), WM_RBUTTONUP => apuntar(Ev::B { b: 1, abajo: false, x, y }),
                WM_MBUTTONDOWN => apuntar(Ev::B { b: 2, abajo: true, x, y }), WM_MBUTTONUP => apuntar(Ev::B { b: 2, abajo: false, x, y }),
                WM_MOUSEWHEEL => apuntar(Ev::R { d: ((m.mouseData >> 16) as i16 as i32) / 120 }),
                _ => {}
            }
        }
    }
    CallNextHookEx(std::ptr::null_mut(), n, w, l)
}
unsafe extern "system" fn gancho_teclado(n: i32, w: WPARAM, l: LPARAM) -> LRESULT {
    if n >= 0 {
        let k = &*(l as *const KBDLLHOOKSTRUCT);
        if TOMANDO.load(Ordering::SeqCst) && k.vkCode == 0x1B { TOMANDO.store(false, Ordering::SeqCst); return 1; }  /* Esc cancela */
        if GRABANDO.load(Ordering::SeqCst) && k.flags & LLKHF_INJECTED == 0 {
            let abajo = matches!(w as u32, WM_KEYDOWN | WM_SYSKEYDOWN);
            apuntar(Ev::K { vk: k.vkCode as u16, scan: k.scanCode as u16, ext: k.flags & LLKHF_EXTENDED != 0, abajo });
        }
    }
    CallNextHookEx(std::ptr::null_mut(), n, w, l)
}
/// Los ganchos viven en su propio hilo con su bucle de mensajes, prendidos sólo mientras se graba o se toma un punto.
fn prender_ganchos() {
    if HILO.load(Ordering::SeqCst) != 0 { return; }
    let (tx, rx) = std::sync::mpsc::channel();
    std::thread::spawn(move || unsafe {
        let m = GetModuleHandleW(std::ptr::null());
        let a = SetWindowsHookExW(WH_MOUSE_LL, Some(gancho_raton), m, 0);
        let b = SetWindowsHookExW(WH_KEYBOARD_LL, Some(gancho_teclado), m, 0);
        HILO.store(GetCurrentThreadId(), Ordering::SeqCst);
        let _ = tx.send(());
        let mut msg: MSG = std::mem::zeroed();
        while GetMessageW(&mut msg, std::ptr::null_mut(), 0, 0) > 0 { TranslateMessage(&msg); DispatchMessageW(&msg); }
        UnhookWindowsHookEx(a); UnhookWindowsHookEx(b);
        HILO.store(0, Ordering::SeqCst);
    });
    let _ = rx.recv_timeout(std::time::Duration::from_secs(2));
}
fn apagar_ganchos() {
    let h = HILO.load(Ordering::SeqCst);
    if h != 0 { unsafe { PostThreadMessageW(h, WM_QUIT, 0, 0); } }
}
pub fn grabar_empezar() {
    EVENTOS.lock().unwrap().clear();
    *ULTIMO.lock().unwrap() = None; *ULTIMO_MOV.lock().unwrap() = None;
    prender_ganchos();
    GRABANDO.store(true, Ordering::SeqCst);
}
pub fn grabar_parar() -> Vec<Evento> {
    GRABANDO.store(false, Ordering::SeqCst);
    if !TOMANDO.load(Ordering::SeqCst) { apagar_ganchos(); }
    std::mem::take(&mut *EVENTOS.lock().unwrap())
}
/// Espera el siguiente clic izquierdo (Esc cancela, 60 s máximo) y regresa dónde fue.
pub fn tomar_punto() -> Option<(i32, i32)> {
    *TOMADO.lock().unwrap() = None;
    TOMANDO.store(true, Ordering::SeqCst);
    prender_ganchos();
    let fin = std::time::Instant::now() + std::time::Duration::from_secs(60);
    while TOMANDO.load(Ordering::SeqCst) && std::time::Instant::now() < fin { std::thread::sleep(std::time::Duration::from_millis(20)); }
    TOMANDO.store(false, Ordering::SeqCst);
    if !GRABANDO.load(Ordering::SeqCst) { apagar_ganchos(); }
    *TOMADO.lock().unwrap()
}
