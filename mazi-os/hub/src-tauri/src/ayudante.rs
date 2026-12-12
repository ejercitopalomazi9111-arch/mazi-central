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
        /* sin x/y (los gatillos del control fuera del cuarto VR): el clic cae donde ya está el mouse */
        "bajar" => { if let Some((x, y)) = pos() { m.mover(x, y); } m.boton(b, true); }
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
        if let Some(v) = crate::sonido::leer() { o["vol"] = (if v.mudo { 0 } else { v.nivel }).into(); }
    }
    if let Some(s) = SUENA.lock().unwrap().clone() { o["suena"] = s; }
    o.to_string()
}

/// MATZI DESDE EL TELÉFONO: oye el audio (WAV) o lee lo escrito, ve la pantalla de la PC, contesta, hace la acción
/// (las delicadas esperan tu «Sí» en el teléfono) y regresa la respuesta con la voz de Jorge. Va en su propio hilo:
/// mientras piensa, el mouse y las teclas del teléfono siguen andando.
static PENDIENTE: std::sync::Mutex<Option<crate::matzi::Respuesta>> = std::sync::Mutex::new(None);
fn matzi_tel(v: serde_json::Value, tx: std::sync::mpsc::Sender<String>) {
    std::thread::spawn(move || {
        let manda = |j: serde_json::Value| { let _ = tx.send(j.to_string()); };
        let llave = crate::matzi::LLAVE.lock().unwrap().clone();
        if llave.is_empty() { return manda(serde_json::json!({ "t": "matzi", "error": "Abre la barra de MAZI en la PC y pon la llave de La Sala (Matzi › una sola vez)." })); }
        let audio = v.get("audio").and_then(|a| a.as_str()).map(|a| a.to_string());
        let pregunta = v.get("pregunta").and_then(|a| a.as_str()).unwrap_or("").chars().take(800).collect::<String>();
        let solo_texto = v.get("solo_texto").and_then(|s| s.as_bool()).unwrap_or(false);
        let foto = if solo_texto { None } else { crate::matzi::captura().ok() };
        let r = match crate::matzi::pensar(&llave, &pregunta, audio.as_deref(), foto.as_ref(), &crate::matzi::ahora_local()) {
            Ok(r) => r, Err(e) => return manda(serde_json::json!({ "t": "matzi", "error": e })),
        };
        let mut hecho = String::new(); let mut confirmar = String::new();
        if solo_texto { return manda(serde_json::json!({ "t": "matzi", "oi": r.oi, "texto": r.texto, "solo_texto": true })); }
        if let (Some(a), Some(app)) = (r.accion.as_ref(), APP.get()) {
            if a.confirmar { confirmar = format!("{} {}", a.tipo, a.que); *PENDIENTE.lock().unwrap() = Some(r.clone()); }
            else { hecho = crate::hacer::hacer(app, a, r.pantalla.as_ref()).unwrap_or_else(|e| format!("No pude: {e}")); }
        }
        let voz = { let v = crate::matzi::VOZ.lock().unwrap().clone(); if v.is_empty() { "Jorge".to_string() } else { v } };
        let mp3 = crate::edge::voz_edge(&voz).or(Some("es-MX-JorgeNeural")).and_then(|ve| crate::edge::decir(ve, &r.texto, 4).ok());
        manda(serde_json::json!({ "t": "matzi", "oi": r.oi, "texto": r.texto, "detalle": r.detalle, "hecho": hecho, "confirmar": confirmar,
            "audio": mp3.map(|b| { use base64::Engine; base64::engine::general_purpose::STANDARD.encode(b) }) }));
    });
}

/// Procesa un mensaje; regresa la respuesta (si hay) para mandarla de vuelta.
pub fn procesar(texto: &str, sock: &UdpSocket, abrir: &dyn Fn(&str), tx: &std::sync::mpsc::Sender<String>) -> Option<String> {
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
        "abrir" => {
            match v.get("que")?.as_str()? {
                "vrchat" => abrir("steam://run/438100//--no-vr/"),
                /* VR de verdad (12 dic): SteamVR con el driver del Puente, y VRChat ya en VR */
                "steamvr" => abrir("steam://run/250820"),
                /* 12 dic: VRChat en VR tronaba en d3d11.dll con la Intel HD 620 al empezar a dibujar el mundo; Direct3D en un
                   solo hilo es lo que menos le exige al driver de Intel */
                "vrchat_vr" => abrir("steam://run/438100//-force-d3d11-singlethreaded/"),
                _ => {}
            }
            None
        }
        /* la cabeza, las manos y el control para el driver de SteamVR (ver steamvr.rs); sin respuesta: van 60 por segundo */
        "svr" => {
            static N: std::sync::atomic::AtomicU32 = std::sync::atomic::AtomicU32::new(0);
            if let Some(b) = crate::steamvr::empacar(&v, N.fetch_add(1, Ordering::Relaxed)) { let _ = sock.send_to(&b, crate::steamvr::DESTINO); }
            None
        }
        "steamvr_instalar" => {
            use tauri::Manager;
            let r = crate::steamvr::instalar(APP.get().and_then(|a| a.path().resource_dir().ok()));
            Some(match r { Ok(m) => serde_json::json!({ "t": "steamvr", "listo": true, "texto": m }), Err(e) => serde_json::json!({ "t": "steamvr", "error": e }) }.to_string())
        }
        "steamvr_estado" => Some(crate::steamvr::estado().to_string()),
        "raton" => { mouse(&v); None }
        "tecla" => { teclas(v.get("combo")?.as_str()?); None }
        "texto" => {
            use crate::macros::app::{Manos, Reales};
            for c in v.get("texto")?.as_str()?.chars().take(500) { Reales.letra(c); } None
        }
        "multimedia" => { crate::teclas::multimedia(v.get("que")?.as_str()?); None }
        "macro" => { let id = v.get("id")?.as_str()?; if let Some(app) = APP.get() { let _ = crate::macros::app::correr(app, id); } None }
        "app" => { let o = v.get("objetivo")?.as_str()?; if objetivo_bueno(o) { abrir(o); } None }
        "limpiar" => {
            use tauri::Manager;
            let app = APP.get()?;
            let r = crate::limpiar::limpiar(&app.state::<crate::sistema::Estado>());
            Some(serde_json::json!({ "t": "limpieza", "r": r }).to_string())
        }
        "volumen" => { let n = v.get("n")?.as_u64()?.min(100) as u8; let _ = crate::sonido::poner(n); None }
        "energia" => {
            let a = v.get("a")?.as_str()?;
            if a == "despertar" {
                let r = despertar_a_las(v.get("hora")?.as_str()?);
                return Some(serde_json::json!({ "t": "energia", "a": "despertar", "bien": r.is_ok(), "error": r.err() }).to_string());
            }
            energia(a); None
        }
        "matzi" => { matzi_tel(v.clone(), tx.clone()); Some(r#"{"t":"matzi","pensando":true}"#.into()) }
        "matzi_si" => {
            let r = PENDIENTE.lock().unwrap().take()?;
            let hecho = crate::hacer::hacer(APP.get()?, r.accion.as_ref()?, r.pantalla.as_ref()).unwrap_or_else(|e| format!("No pude: {e}"));
            Some(serde_json::json!({ "t": "matzi", "hecho": hecho }).to_string())
        }
        "matzi_no" => { PENDIENTE.lock().unwrap().take(); None }
        /* APUNTADOR: guion de reel con Matzi (en su hilo; tarda unos segundos) */
        "guion" => {
            let (idea, cat) = (v.get("idea")?.as_str()?.to_string(), v.get("cat").and_then(|c| c.as_str()).unwrap_or("").to_string());
            let tx = tx.clone();
            std::thread::spawn(move || {
                let llave = crate::matzi::LLAVE.lock().unwrap().clone();
                let r = if llave.is_empty() { Err("Abre la barra de MAZI en la PC y pon la llave de La Sala (Matzi › una sola vez).".to_string()) }
                    else { crate::matzi::guion(&llave, &idea, &cat) };
                let j = match r {
                    Ok((titulo, texto, desc)) => serde_json::json!({ "t": "guion", "titulo": titulo, "texto": texto, "desc": desc }),
                    Err(e) => serde_json::json!({ "t": "guion", "error": e }),
                };
                let _ = tx.send(j.to_string());
            });
            Some(r#"{"t":"guion","pensando":true}"#.into())
        }
        /* APUNTADOR: transcribir un pedazo de audio de un video (en su hilo; tarda unos segundos). Trae su «id» de vuelta */
        "transcribir" => {
            let audio = v.get("audio")?.as_str()?.to_string(); let id = v.get("id").cloned().unwrap_or(serde_json::Value::Null);
            let tx = tx.clone();
            std::thread::spawn(move || {
                let llave = crate::matzi::LLAVE.lock().unwrap().clone();
                let r = if llave.is_empty() { Err("Abre la barra de MAZI en la PC y pon la llave de La Sala (Matzi › una sola vez).".to_string()) }
                    else { crate::matzi::transcribir(&llave, &audio) };
                let j = match r { Ok(t) => serde_json::json!({ "t": "transcribir", "id": id, "texto": t }), Err(e) => serde_json::json!({ "t": "transcribir", "id": id, "error": e }) };
                let _ = tx.send(j.to_string());
            });
            None
        }
        /* DIAGNÓSTICO (9 dic): sólo leer y acciones seguras; lo lento (Doctor, arreglos) va en su hilo */
        "diag_vivo" => { use tauri::Manager; Some(crate::diagnostico::vivo(&APP.get()?.state::<crate::sistema::Estado>()).to_string()) }
        "diag_cerrar" => { use tauri::Manager; let n = v.get("nombre")?.as_str()?.chars().take(120).collect::<String>();
            Some(crate::diagnostico::cerrar(&APP.get()?.state::<crate::sistema::Estado>(), &n).to_string()) }
        "diag_bitacora" => {
            let t = std::fs::read(crate::diagnostico::archivo_bitacora()).map(|b| String::from_utf8_lossy(&b).into_owned()).unwrap_or_default();
            Some(serde_json::json!({ "t": "diag_bitacora", "hay": !t.is_empty(), "lista": crate::diagnostico::bitacora(&t, 40) }).to_string())
        }
        "diag_avisos" => Some(crate::diagnostico::avisos().to_string()),
        "diag_visto" => { crate::diagnostico::visto(v.get("hasta")?.as_u64()?); None }
        "diag_doctor" | "diag_arreglar" => {
            let (tx, v) = (tx.clone(), v.clone());
            std::thread::spawn(move || { use tauri::Manager; let Some(app) = APP.get() else { return };
                let e = app.state::<crate::sistema::Estado>();
                let r = if v["t"] == "diag_doctor" { crate::diagnostico::doctor(&e) } else { crate::diagnostico::arreglar(&e, v["id"].as_str().unwrap_or("")) };
                let _ = tx.send(r.to_string()); });
            Some(r#"{"t":"diag_pensando"}"#.into())
        }
        /* ARCHIVOS, AVISOS Y REELS (10 dic): sólo carpetas del usuario, nada se borra ni se pisa (ver archivos.rs) */
        "archivos" => Some(crate::archivos::archivos(&v).to_string()),
        "archivo_leer" => Some(crate::archivos::leer(&v).to_string()),
        "archivo_escribir" => Some(crate::archivos::escribir(&v).to_string()),
        "vigia" => Some(crate::archivos::vigia(&v).to_string()),
        "reel_ultimo" => Some(crate::archivos::reel_ultimo().to_string()),
        "reel_listo" => Some(crate::archivos::reel_listo(&v).to_string()),
        "lista" => Some(lista()),
        "estado" => Some(estado()),
        _ => None,
    }
}

/// Bloquear, suspender, reiniciar o apagar (desde el teléfono; sólo con el permiso marcado en la PC).
/// Mientras «duerme», Windows no se suspende solo (la conexión con el teléfono sigue viva).
static DESPIERTA: std::sync::atomic::AtomicBool = std::sync::atomic::AtomicBool::new(false);
fn despierta(si: bool) {
    DESPIERTA.store(si, Ordering::SeqCst);
    #[cfg(windows)] if si {
        std::thread::spawn(|| { use windows_sys::Win32::System::Power::{SetThreadExecutionState, ES_CONTINUOUS, ES_SYSTEM_REQUIRED};
            unsafe { SetThreadExecutionState(ES_CONTINUOUS | ES_SYSTEM_REQUIRED); }
            while DESPIERTA.load(Ordering::SeqCst) { std::thread::sleep(std::time::Duration::from_secs(2)); }
            unsafe { SetThreadExecutionState(ES_CONTINUOUS); } });
    }
}
/// Apagar (false) o prender (true) la pantalla.
fn pantalla(si: bool) {
    #[cfg(windows)] unsafe {
        use windows_sys::Win32::UI::WindowsAndMessaging::{SendMessageTimeoutW, HWND_BROADCAST, SC_MONITORPOWER, SMTO_ABORTIFHUNG, WM_SYSCOMMAND};
        let mut r = 0usize;
        SendMessageTimeoutW(HWND_BROADCAST, WM_SYSCOMMAND, SC_MONITORPOWER as usize, if si { -1isize } else { 2 }, SMTO_ABORTIFHUNG, 800, &mut r);
        if si { use crate::macros::app::{Manos, Reales}; let (x, y) = principal(); Reales.mover(x / 2, y / 2); Reales.mover(x / 2 + 1, y / 2); }
    }
    #[cfg(not(windows))] let _ = si;
}
/// La próxima vez que el reloj marque HH:MM (hoy o mañana), en minutos desde ahora.
pub fn minutos_hasta(hora: &str, ahora_h: u32, ahora_m: u32) -> Option<u32> {
    let (h, m) = hora.split_once(':')?; let (h, m): (u32, u32) = (h.trim().parse().ok()?, m.trim().parse().ok()?);
    if h > 23 || m > 59 { return None; }
    let (a, b) = (ahora_h * 60 + ahora_m, h * 60 + m);
    Some(if b > a { b - a } else { b + 1440 - a })
}
/// SUSPENDER Y DESPERTAR A LAS HH:MM: una tarea de Windows con «despertar para ejecutar» y luego a dormir.
fn despertar_a_las(hora: &str) -> Result<(), String> {
    #[cfg(windows)] {
        use std::os::windows::process::CommandExt;
        let mut t: windows_sys::Win32::Foundation::SYSTEMTIME = unsafe { std::mem::zeroed() };
        unsafe { windows_sys::Win32::System::SystemInformation::GetLocalTime(&mut t); }
        let min = minutos_hasta(hora, t.wHour as u32, t.wMinute as u32).ok_or("Hora no válida")?;
        let guion = format!("$a = New-ScheduledTaskAction -Execute 'cmd.exe' -Argument '/c exit'; $t = New-ScheduledTaskTrigger -Once -At (Get-Date).AddMinutes({min});             $s = New-ScheduledTaskSettingsSet -WakeToRun -AllowStartIfOnBatteries -DontStopIfGoingOnBatteries;             Register-ScheduledTask -TaskName 'MAZI despertar' -Action $a -Trigger $t -Settings $s -Force | Out-Null;             powercfg /SETACVALUEINDEX SCHEME_CURRENT SUB_SLEEP RTCWAKE 1; powercfg /SETDCVALUEINDEX SCHEME_CURRENT SUB_SLEEP RTCWAKE 1; powercfg /SETACTIVE SCHEME_CURRENT");
        let o = std::process::Command::new("powershell").args(["-NoProfile", "-NonInteractive", "-Command", &guion]).creation_flags(0x0800_0000).output().map_err(|e| e.to_string())?;
        if !o.status.success() { return Err("Windows no dejó programar el despertador".into()); }
        despierta(false);
        std::thread::spawn(|| { std::thread::sleep(std::time::Duration::from_secs(3)); unsafe { windows_sys::Win32::System::Power::SetSuspendState(0, 0, 0); } });
        Ok(())
    }
    #[cfg(not(windows))] { let _ = hora; Err("sólo en Windows".into()) }
}

pub fn energia(a: &str) {
    #[cfg(windows)] {
        use std::os::windows::process::CommandExt;
        let corre = |args: &[&str]| { let _ = std::process::Command::new(args[0]).args(&args[1..]).creation_flags(0x0800_0000).spawn(); };
        match a {
            "bloquear" => unsafe { windows_sys::Win32::System::Shutdown::LockWorkStation(); },
            /* suspender de verdad (con rundll32 a veces hibernaba): directo a Windows, sin bloquear los despertadores */
            "suspender" => { despierta(false); std::thread::spawn(|| unsafe { windows_sys::Win32::System::Power::SetSuspendState(0, 0, 0); }); }
            /* DORMIR (Carlos, 8 dic: «prenderla desde el teléfono»): la pantalla se apaga y la PC se queda callada pero
               CONECTADA (no se suspende), así «Prender» la regresa desde donde estés. No se bloquea: con la pantalla de
               bloqueo de Windows nadie puede escribir la contraseña desde lejos (es un escritorio protegido). */
            "dormir" => { despierta(true); pantalla(false); }
            "prender" => { despierta(false); pantalla(true); }
            "reiniciar" => corre(&["shutdown.exe", "/r", "/t", "5"]),
            "apagar" => corre(&["shutdown.exe", "/s", "/t", "5"]),
            "cancelar" => corre(&["shutdown.exe", "/a"]),
            _ => {}
        }
    }
    #[cfg(not(windows))] let _ = a;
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
                let _ = flujo.set_read_timeout(Some(std::time::Duration::from_millis(80)));
                let Ok(mut ws) = accept_hdr(flujo, revisar) else { return };
                let (tx, rx) = std::sync::mpsc::channel::<String>();
                let Ok(sock) = UdpSocket::bind("127.0.0.1:0") else { return };
                al_cambiar(conectados.fetch_add(1, Ordering::SeqCst) + 1);
                let abrir = |u: &str| { let _ = crate::apps::abrir(u); };
                loop {
                    /* lo que contesta Matzi desde su hilo */
                    while let Ok(r) = rx.try_recv() { let _ = ws.send(Message::text(r)); }
                    match ws.read() {
                        Ok(Message::Text(t)) => {
                            if let Some(r) = procesar(t.as_str(), &sock, &abrir, &tx) { let _ = ws.send(Message::text(r)); }
                        }
                        Ok(Message::Close(_)) => break,
                        Err(tungstenite::Error::Io(e)) if matches!(e.kind(), std::io::ErrorKind::WouldBlock | std::io::ErrorKind::TimedOut) => continue,
                        Err(_) => break,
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
        let (tx, _rx) = std::sync::mpsc::channel::<String>();
        assert_eq!(minutos_hasta("07:30", 7, 0), Some(30));
        assert_eq!(minutos_hasta("07:00", 7, 30), Some(1410), "si ya pasó, mañana");
        assert_eq!(minutos_hasta("25:00", 7, 0), None);
        assert!(procesar(r#"{"t":"hola"}"#, &s, &nada, &tx).unwrap().contains("hola"));
        procesar(r#"{"t":"eje","n":"LookHorizontal","v":-3}"#, &s, &nada, &tx);
        let m = recibir(&vr).unwrap(); assert_eq!(m.addr, "/input/LookHorizontal"); assert_eq!(m.args, vec![OscType::Float(-1.0)]);
        procesar(r#"{"t":"boton","n":"Jump","v":1}"#, &s, &nada, &tx);
        let m = recibir(&vr).unwrap(); assert_eq!(m.addr, "/input/Jump"); assert_eq!(m.args, vec![OscType::Int(1)]);
        procesar(r#"{"t":"boton","n":"Apagar","v":1}"#, &s, &nada, &tx);
        procesar(r#"{"t":"eje","n":"/../avatar","v":1}"#, &s, &nada, &tx);
        assert!(recibir(&vr).is_none(), "lo que no es de la lista no sale");
        let abierto = std::cell::RefCell::new(String::new());
        let abrir = |u: &str| { *abierto.borrow_mut() = u.to_string(); };
        procesar(r#"{"t":"abrir","que":"vrchat"}"#, &s, &abrir, &tx);
        assert_eq!(*abierto.borrow(), "steam://run/438100//--no-vr/");
        procesar(r#"{"t":"abrir","que":"C:\\Windows\\System32\\cmd.exe"}"#, &s, &abrir, &tx);
        /* las coordenadas del teléfono (0..1) caen en la pantalla principal, sin salirse */
        assert_eq!(a_pixel(0.0, 0.0, (1366, 768)), (0, 0));
        assert_eq!(a_pixel(1.0, 1.0, (1366, 768)), (1365, 767));
        assert_eq!(a_pixel(0.5, 0.5, (1366, 768)), (683, 384));
        assert_eq!(a_pixel(-3.0, 9.0, (1366, 768)), (0, 767));
        assert!(objetivo_bueno("C:\\x\\Spotify.lnk") && objetivo_bueno("https://x.com") && !objetivo_bueno("C:\\Windows\\System32\\cmd.exe"));
        assert!(procesar(r#"{"t":"lista"}"#, &s, &nada, &tx).unwrap().contains("\"macros\""));
        assert!(procesar(r#"{"t":"estado"}"#, &s, &nada, &tx).unwrap().contains("estado"));
        assert!(procesar(r#"{"t":"raton","a":"bajar","x":0.5,"y":0.5}"#, &s, &nada, &tx).is_none());
        assert_eq!(*abierto.borrow(), "steam://run/438100//--no-vr/", "no abre nada que no sea VRChat");
        soltar_todo(&s);
        let mut n = 0; while recibir(&vr).is_some() { n += 1; }
        assert_eq!(n, 11, "soltar todo = 4 ejes + 7 botones en cero");
    }
}
