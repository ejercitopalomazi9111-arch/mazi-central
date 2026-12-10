//! MATZI: mira la pantalla, oye, contesta, SEÑALA y HACE (Carlos, 6-7 dic: «que me revise y cheque la pantalla»,
//! «que señale», «que pueda hacer click si se lo pido y configurar macros»). La IA es la de La Sala (Gemini, con
//! respaldo de otras compañías); la llave la pega Carlos una vez en la barra y se queda en la computadora.
//! La IA contesta un JSON con lo que dice y, si se lo pidieron, UNA acción. Lo delicado (borrar, pagar, mandar,
//! publicar) trae `confirmar` y la barra pregunta antes de hacerlo.
use base64::Engine;
use serde::{Deserialize, Serialize};

const BASE: &str = "https://sala.palomazi9111.workers.dev/api/sala/GRUPAZ/";
pub const VOCES: [&str; 4] = ["Charon", "Orus", "Fenrir", "Despina"];

/// La foto de la pantalla y dónde está ese monitor (pixeles reales), para convertir lo que señala la IA en un punto.
#[derive(Serialize, Deserialize, Clone, Debug, Default, PartialEq)]
pub struct Pantalla { pub x: i32, pub y: i32, pub w: u32, pub h: u32, pub escala: f64 }
pub struct Foto { pub b64: String, pub p: Pantalla }

/// Foto del monitor principal en JPEG, a 1280 de ancho (pesa poco y se lee bien: así contesta más rápido).
pub fn captura() -> Result<Foto, String> {
    let m = xcap::Monitor::from_point(0, 0).map_err(|e| format!("No pude ver la pantalla: {e}"))?;
    let p = Pantalla { x: m.x().unwrap_or(0), y: m.y().unwrap_or(0), w: m.width().unwrap_or(1366), h: m.height().unwrap_or(768), escala: m.scale_factor().unwrap_or(1.0) as f64 };
    let img = m.capture_image().map_err(|e| format!("No pude tomar la foto: {e}"))?;
    let mut rgb = image::DynamicImage::ImageRgba8(img).to_rgb8();
    if rgb.width() > 1280 {
        let h = rgb.height() * 1280 / rgb.width();
        rgb = image::imageops::resize(&rgb, 1280, h, image::imageops::FilterType::Triangle);
    }
    let mut buf = Vec::new();
    image::codecs::jpeg::JpegEncoder::new_with_quality(&mut buf, 70).encode_image(&rgb).map_err(|e| e.to_string())?;
    Ok(Foto { b64: base64::engine::general_purpose::STANDARD.encode(buf), p })
}

/// Una acción que Matzi va a hacer (sólo si se la pidieron).
#[derive(Serialize, Deserialize, Clone, Debug, Default, PartialEq)]
pub struct Accion {
    #[serde(default)] pub tipo: String,
    /// [y, x] de 0 a 1000 sobre la foto (y de arriba a abajo, x de izquierda a derecha)
    #[serde(default)] pub punto: Option<[f64; 2]>,
    /// qué es lo que va a tocar, en corto
    #[serde(default)] pub que: String,
    #[serde(default)] pub texto: String,
    #[serde(default)] pub tecla: String,
    #[serde(default)] pub nombre: String,
    #[serde(default, rename = "macro")] pub macro_: Option<serde_json::Value>,
    #[serde(default)] pub confirmar: bool,
}
#[derive(Serialize, Clone, Debug, Default, PartialEq)]
pub struct Respuesta { pub oi: String, pub texto: String, pub detalle: String, pub accion: Option<Accion>, pub pantalla: Option<Pantalla> }

fn sistema(w: u32, h: u32) -> String {
    format!(r##"Eres Matzi, el asistente de la computadora de Grupo Mazi (Windows 10). Hablas español de México, de compa, directo y sin tecnicismos.
Te pueden hablar por voz (viene un audio) o por escrito. Si viene una imagen, es su pantalla en este momento ({w}×{h} pixeles); úsala sólo si la pregunta tiene que ver con lo que ve o con hacer algo en ella.
Contesta SÓLO un JSON:
{{"oi": "lo que te dijeron, literal (si fue audio)", "respuesta": "lo que vas a DECIR en voz alta: máximo 3 oraciones cortas, sin listas, sin markdown, sin emojis, sin leer direcciones web", "detalle": "opcional: pasos numerados o explicación más larga para LEER (vacío si no hace falta)", "accion": null}}
"accion" va SÓLO si la persona te PIDE que hagas algo (si sólo pregunta, null). Una sola acción, una de éstas:
- {{"tipo":"senalar","punto":[y,x],"que":"…"}} cuando pregunta dónde está algo o te pide que lo señales.
- {{"tipo":"clic"|"doble"|"derecho","punto":[y,x],"que":"…"}} cuando te pide dar clic, abrir, presionar, seleccionar algo de la pantalla.
- {{"tipo":"escribir","texto":"…"}} escribe donde está el cursor. {{"tipo":"tecla","tecla":"Ctrl+C"}} (Enter, Esc, Tab, Alt+Tab, Win+D, F5…).
- {{"tipo":"macro_nueva","macro":{{…}}}} cuando te pide armar o configurar una macro. {{"tipo":"macro_correr","nombre":"…"}} y {{"tipo":"macro_parar"}}.
"punto" es [y, x] de 0 a 1000 sobre la imagen (0,0 arriba a la izquierda; 1000,1000 abajo a la derecha), en el CENTRO de lo que vas a tocar. Si no lo ves en la pantalla, no inventes: accion null y dilo.
Pon "confirmar": true si la acción borra algo, compra o paga, manda un mensaje o correo, publica, sube archivos, cierra sin guardar o instala algo.
Una macro va así: {{"nombre":"…","pasos":[…],"repetir":1,"entre":0,"velocidad":1,"humano":true,"azar":10,"atajo":"","horario":{{"activo":false,"hora":"HH:MM","dias":[1,2,3,4,5],"fecha":""}}}}. repetir 0 = sin fin. Cada paso es uno de:
{{"t":"mover","x":0,"y":0}} {{"t":"clic","boton":"izq|der|medio","x":0,"y":0,"veces":1}} (sin x,y: donde esté el mouse) {{"t":"arrastrar","x1":0,"y1":0,"x2":0,"y2":0}} {{"t":"rueda","cantidad":-3}} {{"t":"tecla","tecla":"Ctrl+S","veces":1}} {{"t":"escribir","texto":"…"}} {{"t":"esperar","ms":1000,"azar":0}} {{"t":"abrir","objetivo":"notepad | ruta | https://…"}} {{"t":"color","x":0,"y":0,"color":"#RRGGBB","tolerancia":10,"espera":10000,"si_no":"seguir|parar|saltar"}} {{"t":"repetir","veces":3}} … {{"t":"fin"}} {{"t":"nota","texto":"…"}}
En los pasos de macro, x y y van en PIXELES de la pantalla ({w}×{h}), no de 0 a 1000.
Nunca recomiendes desactivar el antivirus, borrar archivos del sistema ni instalar programas de dudosa procedencia."##)
}

/// Del JSON de la IA (a veces con texto alrededor, o sin JSON) a una Respuesta.
pub fn entender(t: &str) -> Respuesta {
    let (ini, fin) = (t.find('{'), t.rfind('}'));
    if let (Some(a), Some(b)) = (ini, fin) {
        if let Ok(v) = serde_json::from_str::<serde_json::Value>(&t[a..=b]) {
            let s = |k: &str| v.get(k).and_then(|x| x.as_str()).unwrap_or("").trim().to_string();
            if !s("respuesta").is_empty() || v.get("accion").map_or(false, |a| !a.is_null()) {
                let accion = v.get("accion").filter(|a| a.is_object()).and_then(|a| serde_json::from_value::<Accion>(a.clone()).ok())
                    .filter(|a| !a.tipo.is_empty() && a.tipo != "ninguna");
                return Respuesta { oi: s("oi"), texto: s("respuesta"), detalle: s("detalle"), accion, pantalla: None };
            }
        }
    }
    Respuesta { texto: t.trim().to_string(), ..Default::default() }
}

/// Pensar: lo que pidió (texto y/o audio), su pantalla y, si es del equipo, los datos de la computadora.
/// La llave de La Sala (la barra la pasa al arrancar y al guardarla) y la voz elegida: así el teléfono también le habla.
pub static LLAVE: std::sync::Mutex<String> = std::sync::Mutex::new(String::new());
pub static VOZ: std::sync::Mutex<String> = std::sync::Mutex::new(String::new());
/// La hora de aquí, para que Matzi sepa qué día es.
pub fn ahora_local() -> String {
    #[cfg(windows)] unsafe {
        let mut t: windows_sys::Win32::Foundation::SYSTEMTIME = std::mem::zeroed();
        windows_sys::Win32::System::SystemInformation::GetLocalTime(&mut t);
        format!("{:04}-{:02}-{:02} {:02}:{:02}", t.wYear, t.wMonth, t.wDay, t.wHour, t.wMinute)
    }
    #[cfg(not(windows))] format!("{} (hora UTC)", crate::edge::fecha_js(crate::vista::ahora_ms() as i64 / 1000))
}
pub fn pensar(llave: &str, texto: &str, audio: Option<&str>, foto: Option<&Foto>, ahora: &str) -> Result<Respuesta, String> {
    let (w, h) = foto.map(|f| (f.p.w, f.p.h)).unwrap_or((1366, 768));
    let mut adj = Vec::new();
    if let Some(a) = audio { adj.push(serde_json::json!({ "mime": "audio/wav", "data": a })); }
    if let Some(f) = foto { adj.push(serde_json::json!({ "mime": "image/jpeg", "data": f.b64 })); }
    let pide = if texto.trim().is_empty() { "Contesta lo que te digo en el audio.".to_string() } else { texto.trim().to_string() };
    let v = pedir(llave, "ia-texto", serde_json::json!({ "texto": format!("Ahora es {ahora}.\n{pide}"), "sistema": sistema(w, h),
        "imagenes": adj, "tope": 3000, "espera": 60000, "json": true, "pensarPoco": true }))?;
    let crudo = v.get("texto").and_then(|t| t.as_str()).unwrap_or("").to_string();
    let mut r = entender(&crudo);
    if r.texto.is_empty() && r.accion.is_none() { return Err("Matzi no contestó; intenta otra vez.".into()); }
    r.pantalla = foto.map(|f| f.p.clone());
    Ok(r)
}

/// GUIONES PARA EL APUNTADOR (Carlos, 10 dic: «guiones con Matzi: le dices una idea y te arma el guion»).
/// Con las reglas de la casa (CLAUDE.md): sólo los precios que Carlos confirmó, nada de clientes inventados, su lema y su
/// WhatsApp. Regresa (título, guion con el formato del apuntador, descripción para Instagram).
fn sistema_guion() -> &'static str {
    r##"Eres el guionista de reels de Carlos (Palomazi), dueño de Grupo Mazi, en Querétaro: páginas web, sistemas a la medida y videos para negocios.
Escribe UN guion de reel de 30 a 60 segundos sobre la idea que te den, en español de México, natural y directo, como habla Carlos (de tú, sin palabras rebuscadas).
Formato del apuntador (respétalo):
- Las líneas que empiezan con "#" son notas de toma (qué se ve o qué hace Carlos); no se leen. Pon una antes de cada parte, por ejemplo "# Gancho (a la cámara)".
- "[pausa]" donde debe respirar. *palabra* para recalcar (máximo una vez por párrafo).
- Primera frase = gancho fuerte. Frases cortas. Cierra con una llamada a la acción.
- Marcas de edición (el apuntador las convierte en efectos; no se leen). Ponlas justo después de la palabra donde deben salir, de 2 a 5 en todo el guion, nunca dos seguidas: [caja: texto corto] para un cuadrito con un dato o precio (máximo 4 palabras), [emoji: 🔥] para un emoji que salta, [sonido: pop|ding|whoosh|boom|click] para un efecto de sonido, [zoom] para acercar la cámara en un momento fuerte.
Datos del negocio (sólo éstos; si no hacen falta, no los uses):
Web Esencial $2,000. Web Completa $6,500 con 2 videos de regalo. Sistemas a la medida desde $9,000. 2 videos para redes $1,200. Toda página incluye 3 meses de mantenimiento. WhatsApp 442 883 3786. Lema: "si no existe la herramienta, se construye la herramienta". "Entregamos rápido y nos quedamos". En persona sólo en Querétaro.
Nunca inventes clientes, testimonios, cifras, descuentos ni precios. Si la categoría es Personal, no vendas nada.
Contesta SÓLO un JSON: {"titulo": "máximo 6 palabras", "texto": "el guion completo, con saltos de línea", "desc": "descripción para Instagram, 1 a 3 líneas y de 3 a 6 hashtags; en Publicidad incluye el WhatsApp"}"##
}
pub fn guion(llave: &str, idea: &str, cat: &str) -> Result<(String, String, String), String> {
    let cat = if ["Personal", "Grupo Mazi", "Publicidad"].contains(&cat) { cat } else { "Grupo Mazi" };
    let idea: String = idea.trim().chars().take(600).collect();
    if idea.is_empty() { return Err("Falta la idea.".into()); }
    let v = pedir(llave, "ia-texto", serde_json::json!({ "texto": format!("Categoría: {cat}\nIdea: {idea}"), "sistema": sistema_guion(),
        "tope": 2500, "espera": 60000, "json": true, "pensarPoco": true }))?;
    guion_de(v.get("texto").and_then(|t| t.as_str()).unwrap_or(""))
}
/// Lo que contestó la IA → (título, guion, descripción). Aguanta texto antes o después del JSON.
pub fn guion_de(t: &str) -> Result<(String, String, String), String> {
    let (ini, fin) = (t.find('{'), t.rfind('}'));
    if let (Some(a), Some(b)) = (ini, fin) {
        if let Ok(v) = serde_json::from_str::<serde_json::Value>(&t[a..=b]) {
            let s = |k: &str| v.get(k).and_then(|x| x.as_str()).unwrap_or("").trim().to_string();
            if !s("texto").is_empty() {
                let titulo: String = s("titulo").chars().take(60).collect();
                return Ok((if titulo.is_empty() { "Guion de Matzi".into() } else { titulo }, s("texto").chars().take(20000).collect(), s("desc").chars().take(2200).collect()));
            }
        }
    }
    Err("Matzi no armó el guion; intenta otra vez.".into())
}

/// TRANSCRIBIR PARA EL APUNTADOR (Carlos, 10 dic: editar videos subidos «con subtítulos al ritmo de mi voz»).
/// El apuntador manda pedazos de ~18 s del audio (WAV 16 kHz mono) y regresa lo que se dijo, palabra por palabra.
fn sistema_transcribir() -> &'static str {
    r##"Eres un transcriptor. Escribe palabra por palabra lo que se dice en el audio, en el idioma en que se dice (casi siempre español de México), con puntuación normal.
No resumas, no contestes, no expliques, no agregues nada que no se oiga. Si una palabra no se entiende, pon la más probable. Si no habla nadie, deja el texto vacío.
Contesta SÓLO un JSON: {"texto": "lo que se dijo"}"##
}
pub fn transcribir(llave: &str, audio_wav_b64: &str) -> Result<String, String> {
    if audio_wav_b64.is_empty() { return Err("Falta el audio.".into()); }
    if audio_wav_b64.len() > 6_500_000 { return Err("El pedazo de audio es muy grande.".into()); }
    let v = pedir(llave, "ia-texto", serde_json::json!({ "texto": "Transcribe este audio.", "sistema": sistema_transcribir(),
        "imagenes": [{ "mime": "audio/wav", "data": audio_wav_b64 }], "tope": 2000, "espera": 60000, "json": true, "pensarPoco": true }))?;
    texto_de(v.get("texto").and_then(|t| t.as_str()).unwrap_or(""))
}
/// Lo que contestó la IA → el texto (aguanta texto antes o después del JSON; vacío = no habló nadie).
pub fn texto_de(t: &str) -> Result<String, String> {
    let (ini, fin) = (t.find('{'), t.rfind('}'));
    if let (Some(a), Some(b)) = (ini, fin) {
        if let Ok(v) = serde_json::from_str::<serde_json::Value>(&t[a..=b]) {
            if let Some(x) = v.get("texto").and_then(|x| x.as_str()) { return Ok(x.trim().chars().take(6000).collect()); }
        }
    }
    Err("Matzi no pudo transcribir este pedazo; intenta otra vez.".into())
}

/// [y, x] de 0 a 1000 → pixel real de la pantalla.
pub fn a_pixel(punto: [f64; 2], p: &Pantalla) -> (i32, i32) {
    let y = punto[0].clamp(0.0, 1000.0); let x = punto[1].clamp(0.0, 1000.0);
    (p.x + (x / 1000.0 * p.w as f64).round() as i32, p.y + (y / 1000.0 * p.h as f64).round() as i32)
}

/// Pedirle una voz a La Sala (Google: Charon, Orus, Fenrir o Despina). Regresa (mime, base64) ya en WAV si venía crudo.
pub fn voz_nube(llave: &str, texto: &str, voz: &str) -> Result<(String, String), String> {
    let voz = if VOCES.contains(&voz) { voz } else { "Charon" };
    let a = pedir(llave, "ia-voz", serde_json::json!({ "texto": texto, "voz": format!("google:{voz}") }))?;
    if !a.get("bien").and_then(|b| b.as_bool()).unwrap_or(false) { return Err(a.get("error").and_then(|x| x.as_str()).unwrap_or("La voz no salió.").to_string()); }
    Ok(a_wav(a.get("mime").and_then(|x| x.as_str()).unwrap_or("audio/wav"), a.get("data").and_then(|x| x.as_str()).unwrap_or("")))
}

/// El PCM crudo de Google (audio/L16;rate=24000, 16 bits little-endian mono) envuelto en WAV para que la barra lo toque.
pub fn a_wav(mime: &str, b64: &str) -> (String, String) {
    if !mime.to_ascii_lowercase().starts_with("audio/l16") && !mime.to_ascii_lowercase().starts_with("audio/pcm") { return (mime.to_string(), b64.to_string()); }
    let tasa = mime.split(';').find_map(|p| p.trim().strip_prefix("rate=")).and_then(|r| r.parse::<u32>().ok()).unwrap_or(24000);
    let Ok(pcm) = base64::engine::general_purpose::STANDARD.decode(b64) else { return (mime.to_string(), b64.to_string()) };
    let m: Vec<f32> = pcm.chunks_exact(2).map(|c| i16::from_le_bytes([c[0], c[1]]) as f32 / 32768.0).collect();
    ("audio/wav".into(), base64::engine::general_purpose::STANDARD.encode(crate::microfono::wav(&m, tasa)))
}

/// La llave sola, aunque hayan pegado la liga completa de La Sala («…?sala=GRUPAZ&llave=XXXX»).
pub fn limpiar_llave(t: &str) -> String {
    let t = t.trim();
    if let Some(i) = t.to_lowercase().find("llave=") { return t[i + 6..].split(|c| c == '&' || c == '#' || char::is_whitespace(c)).next().unwrap_or("").to_string(); }
    t.split_whitespace().collect()
}

fn pedir(llave: &str, ruta: &str, cuerpo: serde_json::Value) -> Result<serde_json::Value, String> {
    let llave = &limpiar_llave(llave);
    if llave.trim().is_empty() { return Err("Falta la llave de La Sala (Matzi → Llave).".into()); }
    let url = format!("{BASE}{ruta}");
    /* la conexión segura de WINDOWS (la misma que usa Brave), no la de Rust: en la laptop de Carlos la otra la cortaba
       al saludar («tls connection init failed… os error 10054», 6 dic). Un reintento por si fue un tropezón. */
    let tls = native_tls::TlsConnector::new().map_err(|e| format!("Sin conexión segura: {e}"))?;
    let agente = ureq::AgentBuilder::new().tls_connector(std::sync::Arc::new(tls))
        .timeout(std::time::Duration::from_secs(150)).build();
    let mut r = agente.post(&url).set("X-Llave", llave.trim()).send_json(cuerpo.clone());
    if matches!(r, Err(ureq::Error::Transport(_))) {
        std::thread::sleep(std::time::Duration::from_millis(1200));
        r = agente.post(&url).set("X-Llave", llave.trim()).send_json(cuerpo);
    }
    match r {
        Ok(resp) => resp.into_json().map_err(|e| e.to_string()),
        Err(ureq::Error::Status(c @ (401 | 403), resp)) => {
            let t = resp.into_string().unwrap_or_default();
            let dice = serde_json::from_str::<serde_json::Value>(&t).ok().and_then(|v| v.get("error").and_then(|e| e.as_str()).map(String::from)).unwrap_or_default();
            return Err(format!("La llave de La Sala no es correcta ({c}{}). Pega sólo la llave o la liga completa de La Sala.", if dice.is_empty() { String::new() } else { format!(": {dice}") }));
        }
        Err(ureq::Error::Status(c, resp)) => {
            let t = resp.into_string().unwrap_or_default();
            return Err(format!("La IA no contestó ({c}). {}", t.chars().take(160).collect::<String>()));
        }
        Err(e) => Err(format!("Sin conexión con La Sala: {e}")),
    }
}

#[cfg(test)]
mod pruebas {
    use super::*;
    #[test]
    fn texto_de_la_ia() {
        assert_eq!(texto_de("ok {\"texto\": \" Hola, ¿qué tal? \"} ").unwrap(), "Hola, ¿qué tal?");
        assert_eq!(texto_de("{\"texto\": \"\"}").unwrap(), "", "nadie habló");
        assert!(texto_de("Entendido, compa.").is_err(), "si no viene el JSON, es error (no se cuela basura a los subtítulos)");
    }
    #[test]
    fn guion_de_la_ia() {
        let (t, g, d) = guion_de("Aquí va:\n{\"titulo\":\"Tu página en 3 días\",\"texto\":\"# Gancho\\n¿Tu negocio no sale en Google?\",\"desc\":\"#web\"} listo").unwrap();
        assert_eq!(t, "Tu página en 3 días"); assert!(g.starts_with("# Gancho\n")); assert_eq!(d, "#web");
        assert_eq!(guion_de("{\"texto\":\"hola\"}").unwrap().0, "Guion de Matzi");
        assert!(guion_de("no hay json").is_err());
        assert!(guion_de("{\"titulo\":\"x\",\"texto\":\"\"}").is_err());
    }
    #[test]
    fn llave_de_la_liga() {
        assert_eq!(limpiar_llave("https://mazi-central.palomazi9111.workers.dev/sala/?sala=GRUPAZ&llave=abc123xyz"), "abc123xyz");
        assert_eq!(limpiar_llave("  abc123xyz \n"), "abc123xyz");
        assert_eq!(limpiar_llave("…?llave=abc&otra=1"), "abc");
    }
    #[test]
    fn entiende_la_respuesta() {
        let r = entender("```json\n{\"oi\": \"¿qué hora es?\", \"respuesta\": \"Son las cinco.\", \"accion\": null}\n```");
        assert_eq!((r.oi.as_str(), r.texto.as_str(), r.accion.is_none()), ("¿qué hora es?", "Son las cinco.", true));
        assert_eq!(entender("Son las cinco.").texto, "Son las cinco.", "sin JSON, lo dice tal cual");
        let c = entender(r#"{"oi":"dale clic a guardar","respuesta":"Va.","accion":{"tipo":"clic","punto":[120,880],"que":"Guardar"}}"#);
        let a = c.accion.unwrap(); assert_eq!((a.tipo.as_str(), a.punto, a.confirmar), ("clic", Some([120.0, 880.0]), false));
        let m = entender(r#"{"respuesta":"Lista.","accion":{"tipo":"macro_nueva","macro":{"nombre":"x","pasos":[{"t":"clic"}]}}}"#);
        assert!(m.accion.unwrap().macro_.is_some());
        assert!(entender(r#"{"respuesta":"Nada.","accion":{"tipo":"ninguna"}}"#).accion.is_none());
    }
    #[test]
    fn del_punto_al_pixel() {
        let p = Pantalla { x: 0, y: 0, w: 1366, h: 768, escala: 1.0 };
        assert_eq!(a_pixel([500.0, 500.0], &p), (683, 384));
        assert_eq!(a_pixel([0.0, 1000.0], &p), (1366, 0));
        assert_eq!(a_pixel([-5.0, 2000.0], &p), (1366, 0), "se topa a la pantalla");
        let otra = Pantalla { x: -1920, y: 0, w: 1920, h: 1080, escala: 1.25 };
        assert_eq!(a_pixel([500.0, 500.0], &otra), (-960, 540));
    }
    #[test]
    fn el_pcm_de_google_sale_en_wav() {
        let pcm = base64::engine::general_purpose::STANDARD.encode([0u8, 64, 0, 192]);
        let (m, b) = a_wav("audio/L16;codec=pcm;rate=24000", &pcm);
        let w = base64::engine::general_purpose::STANDARD.decode(b).unwrap();
        assert_eq!(m, "audio/wav"); assert_eq!(&w[..4], b"RIFF"); assert_eq!(u32::from_le_bytes([w[24], w[25], w[26], w[27]]), 24000);
        assert_eq!(a_wav("audio/mpeg", "xx"), ("audio/mpeg".into(), "xx".into()), "un MP3 pasa tal cual");
    }
}
