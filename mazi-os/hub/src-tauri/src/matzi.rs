//! MATZI en la barra: «Revisar pantalla» y «Revisar equipo» (Carlos, 6 dic: «que me revise… y que cheque la pantalla,
//! eso sí lo quiero desde ahí, darle un botón»). La IA es la de La Sala (Gemini, con respaldo de otras compañías);
//! la llave de La Sala la pega Carlos una vez en la barra y se queda en la computadora, nunca en el código.
//! La petición sale desde Rust (sin cabecera Origin) para que La Sala la acepte igual que a curl.
use base64::Engine;

const URL: &str = "https://sala.palomazi9111.workers.dev/api/sala/GRUPAZ/ia-texto";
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
    if llave.trim().is_empty() { return Err("Falta la llave de La Sala (Matzi → Llave).".into()); }
    let mut cuerpo = serde_json::json!({ "texto": texto, "sistema": SISTEMA, "tope": 2500, "espera": 90000 });
    if let Some(b) = imagen { cuerpo["imagenes"] = serde_json::json!([{ "mime": "image/jpeg", "data": b }]); }
    /* la conexión segura de WINDOWS (la misma que usa Brave), no la de Rust: en la laptop de Carlos la otra la cortaba
       al saludar («tls connection init failed… os error 10054», 6 dic). Un reintento por si fue un tropezón. */
    let tls = native_tls::TlsConnector::new().map_err(|e| format!("Sin conexión segura: {e}"))?;
    let agente = ureq::AgentBuilder::new().tls_connector(std::sync::Arc::new(tls))
        .timeout(std::time::Duration::from_secs(150)).build();
    let mut r = agente.post(URL).set("X-Llave", llave.trim()).send_json(cuerpo.clone());
    if matches!(r, Err(ureq::Error::Transport(_))) {
        std::thread::sleep(std::time::Duration::from_millis(1200));
        r = agente.post(URL).set("X-Llave", llave.trim()).send_json(cuerpo);
    }
    let v: serde_json::Value = match r {
        Ok(resp) => resp.into_json().map_err(|e| e.to_string())?,
        Err(ureq::Error::Status(401, _)) | Err(ureq::Error::Status(403, _)) => return Err("La llave de La Sala no es correcta.".into()),
        Err(ureq::Error::Status(c, resp)) => {
            let t = resp.into_string().unwrap_or_default();
            return Err(format!("La IA no contestó ({c}). {}", t.chars().take(160).collect::<String>()));
        }
        Err(e) => return Err(format!("Sin conexión con La Sala: {e}")),
    };
    v.get("texto").and_then(|t| t.as_str()).map(|t| t.trim().to_string()).filter(|t| !t.is_empty())
        .ok_or_else(|| "La IA regresó vacío; intenta otra vez.".into())
}
