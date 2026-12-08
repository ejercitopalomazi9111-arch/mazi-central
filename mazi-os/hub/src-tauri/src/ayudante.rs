//! EL AYUDANTE DEL PUENTE. La página /puente/pc.html (en Edge o Chrome) le pasa lo que manda el iPhone:
//!   {t:"eje", n:"LookHorizontal", v:-0.4}   → OSC /input/LookHorizontal (float) a VRChat, 127.0.0.1:9000
//!   {t:"boton", n:"Jump", v:1}              → OSC /input/Jump (int)
//!   {t:"gesto", mano:"i"|"d", n:1..8}       → Shift izquierdo/derecho + F1…F8 (gestos de escritorio de VRChat)
//!   {t:"abrir", que:"vrchat"}               → VRChat en modo escritorio por Steam
//! Desde el 8 dic, el modo TOCAR y el DECK del teléfono (la página de la PC sólo los deja pasar si Carlos marcó
//! «Dejar que el teléfono maneje la PC»):
//!   {t:"raton", a:"mover|bajar|subir|rueda", x:0..1, y:0..1, b:"izq|der", n}  → el mouse en la pantalla principal
//!   {t:"tecla", combo:"Ctrl+C"} · {t:"texto", texto:"…"} · {t:"multimedia", que:"play|siguiente|…"}
//!   {t:"macro", id} · {t:"app", objetivo:".lnk | https://… | ms-settings:…"}
//!   {t:"lista"} → macros y apps (para armar el deck) · {t:"estado"} → CPU, RAM, batería y lo que suena (los widgets)
//! Escucha SÓLO en 127.0.0.1 y SÓLO acepta páginas nuestras (cabecera Origin): ninguna otra página de internet
//! puede mandar teclas a la computadora.
use rosc::{encoder, OscMessage, OscPacket, OscType};
use std::net::{TcpListener, UdpSocket};
use std::sync::atomic::{AtomicUsize, Ordering};
use std::sync::Arc;
use tungstenite::handshake::server::{ErrorResponse, Request, Response};
use tungstenite::{accept_hdr, Message};

pub const PUERTO: u16 = 47777;
const VRCHAT: &str = "127.0.0.1:9000";
const EJES: [&str; 4] = ["LookHorizontal", "LookVertical", "Vertical", "Horizontal"];
const BOTONES: [&str; 7] = ["MoveForward", "MoveBackward", "MoveLeft", "MoveRight", "Jump", "Run", "Voice"];

pub fn origen_bueno(o: &str) -> bool {
    o == "https://mazi-central.palomazi9111.workers.dev"
        || (o.starts_with("https://") && o.ends_with(".palomazi9111.workers.dev"))
        || o.starts_with("http://127.0.0.1:") || o.starts_with("http://localhost:")
        || o == "http://127.0.0.1" || o == "http://localhost"
}

fn osc(sock: &UdpSocket, addr: &str, arg: OscType) {
    let p = OscPacket::Message(OscMessage { addr: addr.to_string(), args: vec![arg] });
    if let Ok(b) = encoder::encode(&p) { let _ = sock.send_to(&b, VRCHAT); }
}

/// Todo en reposo: ningún eje girando, ningún botón apretado (al desconectarse el teléfono o la página).
pub fn soltar_todo(sock: &UdpSocket) {
    for e in EJES { osc(sock, &format!("/input/{e}"), OscType::Float(0.0)); }
    for b in BOTONES { osc(sock, &format!("/input/{b}"), OscType::Int(0)); }
}

/// La app (para correr macros y leer el estado del equipo) y lo último que sonó; los pone main.rs al arrancar.
pub static APP: std::sync::OnceLock<tauri::AppHandle> = std::sync::OnceLock::new();
pub static SUENA: std::sync::Mutex<Option<serde_json::Value>> = std::sync::Mutex::new(None);

/// El tamaño de la pantalla principal en pixeles reales (a ella se refieren las coordenadas 0..1 del teléfono).
fn principal() -> (i32, i32) {
    #[cfg(windows)] unsafe {
        use windows_sys::Win32::UI::WindowsAndMessaging::{GetSystemMetrics, SM_CXSCREEN, SM_CYSCREEN};
        return (GetSystemMetrics(SM_CXSCREEN).max(1), GetSystemMetrics(SM_CYSCREEN).max(1));
    }
    #[cfg(not(windows))] (1920, 1080)
}
/// 0..1 del teléfono → pixel de la pantalla principal.
pub fn a_pixel(x: f64, y: f64, (w, h): (i32, i32)) -> (i32, i32) {
    (((x.clamp(0.0, 1.0) * (w - 1) as f64).round()) as i32, ((y.clamp(0.0, 1.0) * (h - 1) as f64).round()) as i32)
}
/// Lo mismo que deja abrir la barra: accesos directos, enlaces y ajustes; nada de ejecutables sueltos.
pub fn objetivo_bueno(o: &str) -> bool {
    o.ends_with(".lnk") || o.ends_with(".url") || o.starts_with("ms-settings:") || o.starts_with("https://") || o == "explorer.exe" || o.starts_with("steam://")
}
fn mouse(v: &serde_json::Value) -> Option<()> {
    use crate::macros::app::{Manos, Reales};
    let m = Reales;
    let a = v.get("a")?.as_str()?;
    let b: u8 = if v.get("b").and_then(|b| b.as_str()) == Some("der") { 1 } else { 0 };
    let pos = || Some(a_pixel(v.get("x")?.as_f64()?, v.get("y")?.as_f64()?, principal()));
    match a {
        "mover" => { let (x, y) = pos()?; m.mover(x, y); }
        "bajar" => { let (x, y) = pos()?; m.mover(x, y); m.boton(b, true); }
        "subir" => { if let Some((x, y)) = pos() { m.mover(x, y); } m.boton(b, false); }
        "rueda" => { let n = v.get("n")?.as_i64()?.clamp(-10, 10) as i32; if n != 0 { m.rueda(n); } }
        _ => return None,
    }
    Some(())
}
fn teclas(combo: &str) -> Option<()> {
    use crate::macros::app::{Manos, Reales};
    use crate::macros::{combo as armar, extendida};
    let vks = armar(combo).ok()?; let m = Reales;
    for vk in &vks { m.tecla(*vk, 0, extendida(*vk), true); }
    for vk in vks.iter().rev() { m.tecla(*vk, 0, extendida(*vk), false); }
    Some(())
}
fn lista() -> String {
    let macros: Vec<serde_json::Value> = crate::macros::app::datos().macros.iter().map(|m| serde_json::json!({ "id": m.id, "nombre": m.nombre })).collect();
    let apps: Vec<serde_json::Value> = crate::apps::lista().into_iter().take(300).map(|a| serde_json::json!({ "nombre": a.nombre, "ruta": a.ruta })).collect();
    serde_json::json!({ "t": "lista", "macros": macros, "apps": apps }).to_string()
}
fn estado() -> String {
    use tauri::Manager;
    let mut o = serde_json::json!({ "t": "estado" });
    if let Some(app) = APP.get() {
        let l = crate::sistema::leer(&app.state::<crate::sistema::Estado>());
        o["cpu"] = l.cpu.round().into(); o["ram"] = l.ram.round().into(); o["bat"] = l.bateria.into(); o["carga"] = l.cargando.into();
    }
    if let Some(s) = SUENA.lock().unwrap().clone() { o["suena"] = s; }
    o.to_string()
}

/// Procesa un mensaje; regresa la respuesta (si hay) para mandarla de vuelta.
pub fn procesar(texto: &str, sock: &UdpSocket, abrir: &dyn Fn(&str)) -> Option<String> {
    let v: serde_json::Value = serde_json::from_str(texto).ok()?;
    match v.get("t")?.as_str()? {
        "hola" => Some(format!(r#"{{"t":"hola","version":"{}"}}"#, env!("CARGO_PKG_VERSION"))),
        "eje" => {
            let n = v.get("n")?.as_str()?;
            if !EJES.contains(&n) { return None; }
            let x = v.get("v")?.as_f64()?.clamp(-1.0, 1.0) as f32;
            osc(sock, &format!("/input/{n}"), OscType::Float(x)); None
        }
        "boton" => {
            let n = v.get("n")?.as_str()?;
            if !BOTONES.contains(&n) { return None; }
            let x = if v.get("v")?.as_f64()? != 0.0 { 1 } else { 0 };
            osc(sock, &format!("/input/{n}"), OscType::Int(x)); None
        }
        "gesto" => {
            let mano = v.get("mano")?.as_str()?;
            let n = v.get("n")?.as_u64()?;
            if !(1..=8).contains(&n) || (mano != "i" && mano != "d") { return None; }
            crate::teclas::gesto_vrchat(mano == "i", n as u8); None
        }
        "abrir" => { if v.get("que")?.as_str()? == "vrchat" { abrir("steam://run/438100//--no-vr/"); } None }
        "raton" => { mouse(&v); None }
        "tecla" => { teclas(v.get("combo")?.as_str()?); None }
        "texto" => {
            use crate::macros::app::{Manos, Reales};
            for c in v.get("texto")?.as_str()?.chars().take(500) { Reales.letra(c); } None
        }
        "multimedia" => { crate::teclas::multimedia(v.get("que")?.as_str()?); None }
        "macro" => { let id = v.get("id")?.as_str()?; if let Some(app) = APP.get() { let _ = crate::macros::app::correr(app, id); } None }
        "app" => { let o = v.get("objetivo")?.as_str()?; if objetivo_bueno(o) { abrir(o); } None }
        "lista" => Some(lista()),
        "estado" => Some(estado()),
        _ => None,
    }
}

/// Arranca el servidor en su propio hilo. `conectados` cuenta las páginas del Puente abiertas (lo enseña la barra).
pub fn iniciar(conectados: Arc<AtomicUsize>, al_cambiar: impl Fn(usize) + Send + Sync + 'static) {
    let al_cambiar = Arc::new(al_cambiar);
    std::thread::spawn(move || {
        let Ok(lis) = TcpListener::bind(("127.0.0.1", PUERTO)) else { eprintln!("ayudante: el puerto {PUERTO} está ocupado"); return; };
        for flujo in lis.incoming().flatten() {
            let conectados = conectados.clone();
            let al_cambiar = al_cambiar.clone();
            std::thread::spawn(move || {
                let revisar = |req: &Request, resp: Response| -> Result<Response, ErrorResponse> {
                    let o = req.headers().get("origin").and_then(|h| h.to_str().ok()).unwrap_or("");
                    if origen_bueno(o) { Ok(resp) } else {
                        let mut r = ErrorResponse::new(Some("Origen no permitido".into()));
                        *r.status_mut() = tungstenite::http::StatusCode::FORBIDDEN; Err(r)
                    }
                };
                let Ok(mut ws) = accept_hdr(flujo, revisar) else { return };
                let Ok(sock) = UdpSocket::bind("127.0.0.1:0") else { return };
                al_cambiar(conectados.fetch_add(1, Ordering::SeqCst) + 1);
                let abrir = |u: &str| { let _ = crate::apps::abrir(u); };
                loop {
                    match ws.read() {
                        Ok(Message::Text(t)) => {
                            if let Some(r) = procesar(t.as_str(), &sock, &abrir) { let _ = ws.send(Message::text(r)); }
                        }
                        Ok(Message::Close(_)) | Err(_) => break,
                        _ => {}
                    }
                }
                soltar_todo(&sock);
                al_cambiar(conectados.fetch_sub(1, Ordering::SeqCst).saturating_sub(1));
            });
        }
    });
}

#[cfg(test)]
mod pruebas {
    use super::*;
    use rosc::decoder;
    fn oir() -> UdpSocket { let s = UdpSocket::bind("127.0.0.1:9000").expect("puerto 9000 libre para la prueba");
        s.set_read_timeout(Some(std::time::Duration::from_millis(500))).unwrap(); s }
    fn recibir(s: &UdpSocket) -> Option<OscMessage> {
        let mut b = [0u8; 1024]; let (n, _) = s.recv_from(&mut b).ok()?;
        match decoder::decode_udp(&b[..n]).ok()?.1 { OscPacket::Message(m) => Some(m), _ => None }
    }
    #[test]
    fn todo() {
        assert!(origen_bueno("https://mazi-central.palomazi9111.workers.dev"));
        assert!(origen_bueno("https://claude-x-mazi-central.palomazi9111.workers.dev"));
        assert!(!origen_bueno("https://malo.com"));
        assert!(!origen_bueno("https://palomazi9111.workers.dev.malo.com"));
        assert!(!origen_bueno(""));
        let vr = oir();
        let s = UdpSocket::bind("127.0.0.1:0").unwrap();
        let nada = |_: &str| {};
        assert!(procesar(r#"{"t":"hola"}"#, &s, &nada).unwrap().contains("hola"));
        procesar(r#"{"t":"eje","n":"LookHorizontal","v":-3}"#, &s, &nada);
        let m = recibir(&vr).unwrap(); assert_eq!(m.addr, "/input/LookHorizontal"); assert_eq!(m.args, vec![OscType::Float(-1.0)]);
        procesar(r#"{"t":"boton","n":"Jump","v":1}"#, &s, &nada);
        let m = recibir(&vr).unwrap(); assert_eq!(m.addr, "/input/Jump"); assert_eq!(m.args, vec![OscType::Int(1)]);
        procesar(r#"{"t":"boton","n":"Apagar","v":1}"#, &s, &nada);
        procesar(r#"{"t":"eje","n":"/../avatar","v":1}"#, &s, &nada);
        assert!(recibir(&vr).is_none(), "lo que no es de la lista no sale");
        let abierto = std::cell::RefCell::new(String::new());
        let abrir = |u: &str| { *abierto.borrow_mut() = u.to_string(); };
        procesar(r#"{"t":"abrir","que":"vrchat"}"#, &s, &abrir);
        assert_eq!(*abierto.borrow(), "steam://run/438100//--no-vr/");
        procesar(r#"{"t":"abrir","que":"C:\\Windows\\System32\\cmd.exe"}"#, &s, &abrir);
        /* las coordenadas del teléfono (0..1) caen en la pantalla principal, sin salirse */
        assert_eq!(a_pixel(0.0, 0.0, (1366, 768)), (0, 0));
        assert_eq!(a_pixel(1.0, 1.0, (1366, 768)), (1365, 767));
        assert_eq!(a_pixel(0.5, 0.5, (1366, 768)), (683, 384));
        assert_eq!(a_pixel(-3.0, 9.0, (1366, 768)), (0, 767));
        assert!(objetivo_bueno("C:\\x\\Spotify.lnk") && objetivo_bueno("https://x.com") && !objetivo_bueno("C:\\Windows\\System32\\cmd.exe"));
        assert!(procesar(r#"{"t":"lista"}"#, &s, &nada).unwrap().contains("\"macros\""));
        assert!(procesar(r#"{"t":"estado"}"#, &s, &nada).unwrap().contains("estado"));
        assert!(procesar(r#"{"t":"raton","a":"bajar","x":0.5,"y":0.5}"#, &s, &nada).is_none());
        assert_eq!(*abierto.borrow(), "steam://run/438100//--no-vr/", "no abre nada que no sea VRChat");
        soltar_todo(&s);
        let mut n = 0; while recibir(&vr).is_some() { n += 1; }
        assert_eq!(n, 11, "soltar todo = 4 ejes + 7 botones en cero");
    }
}
