//! EL AYUDANTE DEL PUENTE. La página /puente/pc.html (en Edge o Chrome) le pasa lo que manda el iPhone:
//!   {t:"eje", n:"LookHorizontal", v:-0.4}   → OSC /input/LookHorizontal (float) a VRChat, 127.0.0.1:9000
//!   {t:"boton", n:"Jump", v:1}              → OSC /input/Jump (int)
//!   {t:"gesto", mano:"i"|"d", n:1..8}       → Shift izquierdo/derecho + F1…F8 (gestos de escritorio de VRChat)
//!   {t:"abrir", que:"vrchat"}               → VRChat en modo escritorio por Steam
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
        assert_eq!(*abierto.borrow(), "steam://run/438100//--no-vr/", "no abre nada que no sea VRChat");
        soltar_todo(&s);
        let mut n = 0; while recibir(&vr).is_some() { n += 1; }
        assert_eq!(n, 11, "soltar todo = 4 ejes + 7 botones en cero");
    }
}
