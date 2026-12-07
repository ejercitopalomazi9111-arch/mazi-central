//! MATZI en la barra: «Revisar pantalla» y «Revisar equipo» (Carlos, 6 dic: «que me revise… y que cheque la pantalla,
//! eso sí lo quiero desde ahí, darle un botón»). La IA es la de La Sala (Gemini, con respaldo de otras compañías);
//! la llave de La Sala la pega Carlos una vez en la barra y se queda en la computadora, nunca en el código.
//! La petición sale desde Rust (sin cabecera Origin) para que La Sala la acepte igual que a curl.
use base64::Engine;

const BASE: &str = "https://sala.palomazi9111.workers.dev/api/sala/GRUPAZ/";
const SISTEMA: &str = "Eres Matzi, el asistente de la computadora de Grupo Mazi (Windows 10). Contestas en español de México, \
directo, corto y sin tecnicismos. Si ves un error, di qué es y cómo arreglarlo en pasos numerados (máximo 5). \
Cuando hables de algo de la pantalla di dónde está (arriba a la izquierda, el botón azul, etc.). \
Nunca recomiendes desactivar el antivirus, borrar archivos del sistema ni instalar programas de dudosa procedencia.";

/// Foto de la pantalla principal en JPEG (base64). La barra se esconde antes para no salir en la foto.
pub fn captura() -> Result<String, String> {
    let m = xcap::Monitor::from_point(0, 0).map_err(|e| format!("No pude ver la pantalla: {e}"))?;
    let img = m.capture_image().map_err(|e| format!("No pude tomar la foto: {e}"))?;
    let mut rgb = image::DynamicImage::ImageRgba8(img).to_rgb8();
    if rgb.width() > 1600 {
        let h = rgb.height() * 1600 / rgb.width();
        rgb = image::imageops::resize(&rgb, 1600, h, image::imageops::FilterType::Triangle);
    }
    let mut buf = Vec::new();
    image::codecs::jpeg::JpegEncoder::new_with_quality(&mut buf, 72).encode_image(&rgb).map_err(|e| e.to_string())?;
    Ok(base64::engine::general_purpose::STANDARD.encode(buf))
}

pub fn preguntar(llave: &str, texto: &str, imagen: Option<String>) -> Result<String, String> {
    let adj = imagen.map(|b| vec![("image/jpeg", b)]).unwrap_or_default();
    let v = pedir(llave, "ia-texto", serde_json::json!({ "texto": texto, "sistema": SISTEMA, "tope": 2500, "espera": 90000,
        "imagenes": adj.iter().map(|(m, d)| serde_json::json!({ "mime": m, "data": d })).collect::<Vec<_>>() }))?;
    v.get("texto").and_then(|t| t.as_str()).map(|t| t.trim().to_string()).filter(|t| !t.is_empty())
        .ok_or_else(|| "La IA regresó vacío; intenta otra vez.".into())
}

/* ── POR VOZ (0.5): la pregunta llega en audio y la respuesta se DICE con una voz de la casa ── */
const SISTEMA_VOZ: &str = "Eres Matzi, el asistente de la computadora de Grupo Mazi (Windows 10). Te hablan por VOZ: el audio adjunto es lo que te dijeron y la imagen es su pantalla en ese momento (úsala sólo si la pregunta tiene que ver con la pantalla). Tu respuesta se va a DECIR en voz alta: español de México, de compa, máximo 3 oraciones cortas, sin listas, sin markdown, sin emojis, sin leer direcciones web. Si el audio no se entiende, dilo y pide que lo repitan. Nunca recomiendes desactivar el antivirus, borrar archivos del sistema ni instalar programas de dudosa procedencia. Contesta SÓLO JSON: {\"oi\": \"transcripción literal de lo que dijo la persona en el audio\", \"respuesta\": \"lo que vas a decir\"}";
pub const VOCES: [&str; 4] = ["Charon", "Orus", "Fenrir", "Despina"];

#[derive(serde::Serialize)]
pub struct Dicho { pub oi: String, pub texto: String, pub mime: String, pub audio: String, pub error_voz: String }

/// Del JSON de la IA (a veces con texto alrededor o sin JSON) a (lo que oyó, lo que contesta).
pub fn entender(t: &str) -> (String, String) {
    let ini = t.find('{'); let fin = t.rfind('}');
    if let (Some(a), Some(b)) = (ini, fin) {
        if let Ok(v) = serde_json::from_str::<serde_json::Value>(&t[a..=b]) {
            let s = |k: &str| v.get(k).and_then(|x| x.as_str()).unwrap_or("").trim().to_string();
            if !s("respuesta").is_empty() { return (s("oi"), s("respuesta")); }
        }
    }
    (String::new(), t.trim().to_string())
}

/// El PCM crudo de Google (audio/L16;rate=24000, 16 bits little-endian mono) envuelto en WAV para que la barra lo toque.
pub fn a_wav(mime: &str, b64: &str) -> (String, String) {
    if !mime.to_ascii_lowercase().starts_with("audio/l16") && !mime.to_ascii_lowercase().starts_with("audio/pcm") { return (mime.to_string(), b64.to_string()); }
    let tasa = mime.split(';').find_map(|p| p.trim().strip_prefix("rate=")).and_then(|r| r.parse::<u32>().ok()).unwrap_or(24000);
    let Ok(pcm) = base64::engine::general_purpose::STANDARD.decode(b64) else { return (mime.to_string(), b64.to_string()) };
    let m: Vec<f32> = pcm.chunks_exact(2).map(|c| i16::from_le_bytes([c[0], c[1]]) as f32 / 32768.0).collect();
    ("audio/wav".into(), base64::engine::general_purpose::STANDARD.encode(crate::microfono::wav(&m, tasa)))
}

pub fn hablar(llave: &str, audio_wav: &str, pantalla: Option<String>, voz: &str, ahora: &str) -> Result<Dicho, String> {
    let mut adj = vec![serde_json::json!({ "mime": "audio/wav", "data": audio_wav })];
    if let Some(p) = pantalla { adj.push(serde_json::json!({ "mime": "image/jpeg", "data": p })); }
    let v = pedir(llave, "ia-texto", serde_json::json!({ "texto": format!("Ahora es {ahora}. Contesta lo que te digo en el audio."), "sistema": SISTEMA_VOZ,
        "imagenes": adj, "tope": 2500, "espera": 120000, "json": true, "pensarPoco": true }))?;
    let crudo = v.get("texto").and_then(|t| t.as_str()).unwrap_or("").to_string();
    let (oi, texto) = entender(&crudo);
    if texto.is_empty() { return Err("Matzi no contestó; intenta otra vez.".into()); }
    let voz = if VOCES.contains(&voz) { voz } else { "Charon" };
    let mut d = Dicho { oi, texto: texto.clone(), mime: String::new(), audio: String::new(), error_voz: String::new() };
    match pedir(llave, "ia-voz", serde_json::json!({ "texto": texto, "voz": format!("google:{voz}") })) {
        Ok(a) if a.get("bien").and_then(|b| b.as_bool()).unwrap_or(false) => {
            let (m, b) = a_wav(a.get("mime").and_then(|x| x.as_str()).unwrap_or("audio/wav"), a.get("data").and_then(|x| x.as_str()).unwrap_or(""));
            d.mime = m; d.audio = b;
        }
        Ok(a) => d.error_voz = a.get("error").and_then(|x| x.as_str()).unwrap_or("La voz no salió.").to_string(),
        Err(e) => d.error_voz = e,
    }
    Ok(d)
}

/// Una llamada a La Sala con la conexión segura de Windows y un reintento.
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
    fn llave_de_la_liga() {
        assert_eq!(limpiar_llave("https://mazi-central.palomazi9111.workers.dev/sala/?sala=GRUPAZ&llave=abc123xyz"), "abc123xyz");
        assert_eq!(limpiar_llave("  abc123xyz \n"), "abc123xyz");
        assert_eq!(limpiar_llave("…?llave=abc&otra=1"), "abc");
    }
    #[test]
    fn entiende_la_respuesta() {
        assert_eq!(entender("```json\n{\"oi\": \"¿qué hora es?\", \"respuesta\": \"Son las cinco.\"}\n```"), ("¿qué hora es?".into(), "Son las cinco.".into()));
        assert_eq!(entender("Son las cinco."), ("".into(), "Son las cinco.".into()), "sin JSON, lo dice tal cual");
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
