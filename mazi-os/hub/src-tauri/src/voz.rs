//! LA VOZ DE MATZI EN LA LAPTOP. Tres capas, de la más rápida a la de respaldo:
//!  1. Lo ya dicho se guarda: cada frase con su voz queda en %APPDATA%\…\voces\<Voz>\<huella>.wav y la siguiente vez
//!     suena al instante, sin internet. Las frases de siempre («Dime», «Déjame ver», «Listo»…) se preparan solas.
//!  2. Lo nuevo se pide a La Sala con la voz elegida (Charon, Orus, Fenrir o Despina), POR ORACIONES y en paralelo:
//!     la primera suena en cuanto llega, no cuando acaba la última.
//!  3. Sin internet o si la nube falla: la voz de Windows (System.Speech, en español si está instalada).
//!  0. Desde 0.10 la de fábrica es JORGE (la neural de Microsoft de Edge, `edge.rs`): gratis, sin tope y suena natural.
use base64::Engine;
use std::path::PathBuf;
use std::sync::Mutex;

static DIR: Mutex<Option<PathBuf>> = Mutex::new(None);
pub fn poner_dir(d: PathBuf) { *DIR.lock().unwrap() = Some(d); }

/// Las frases de siempre: suenan sin esperar a nadie.
pub const FRASES: [(&str, &str); 12] = [
    ("oigo", "Dime."), ("pienso", "Déjame ver."), ("listo", "Listo."), ("hecho", "Ya quedó."),
    ("nooi", "No te oí bien, ¿me lo repites?"), ("error", "Algo falló, inténtalo otra vez."), ("confirmo", "¿Lo hago?"),
    ("cancelo", "Va, no hago nada."), ("aqui", "Aquí está."), ("clic", "Ahí le di clic."), ("sinred", "No tengo internet ahorita."),
    ("macro", "Listo, ya armé la macro."),
];

#[derive(serde::Serialize, Clone, Debug)]
pub struct Clip { pub mime: String, pub audio: String, pub de: String }

/// Huella FNV-1a de 64 bits de «voz|texto» (sin mayúsculas ni espacios de más).
pub fn huella(voz: &str, texto: &str) -> String {
    let t = format!("{}|{}", voz, texto.split_whitespace().collect::<Vec<_>>().join(" ").to_lowercase());
    let mut h: u64 = 0xcbf29ce484222325;
    for b in t.as_bytes() { h ^= *b as u64; h = h.wrapping_mul(0x100000001b3); }
    format!("{h:016x}")
}

/// Parte un texto en oraciones para pedirlas en paralelo; junta las muy cortas para que no suene a pedazos.
pub fn oraciones(t: &str) -> Vec<String> {
    let mut crudas: Vec<String> = Vec::new(); let mut cur = String::new();
    for c in t.chars() {
        cur.push(c);
        if matches!(c, '.' | '!' | '?' | '…' | '\n' | ';') && cur.trim().chars().count() > 1 { crudas.push(cur.trim().to_string()); cur.clear(); }
    }
    if !cur.trim().is_empty() { crudas.push(cur.trim().to_string()); }
    let mut res: Vec<String> = Vec::new();
    for o in crudas {
        match res.last_mut() { Some(u) if u.chars().count() < 28 || o.chars().count() < 12 => { u.push(' '); u.push_str(&o); } _ => res.push(o) }
    }
    res.into_iter().filter(|o| o.chars().any(|c| c.is_alphanumeric())).collect()
}

/* las voces de Edge (Jorge…) se guardan en MP3; las de La Sala en WAV */
fn archivo(voz: &str, texto: &str) -> Option<PathBuf> {
    let ext = if crate::edge::voz_edge(voz).is_some() { "mp3" } else { "wav" };
    DIR.lock().unwrap().as_ref().map(|d| d.join(voz).join(format!("{}.{ext}", huella(voz, texto))))
}
fn leer(p: &PathBuf) -> Option<Clip> {
    let mime = if p.extension().map_or(false, |e| e == "mp3") { "audio/mpeg" } else { "audio/wav" };
    std::fs::read(p).ok().filter(|b| b.len() > 100).map(|b| Clip { mime: mime.into(), audio: base64::engine::general_purpose::STANDARD.encode(b), de: "guardada".into() })
}
/// Jorge y las demás de Edge: gratis y sin tope. Lo que sale se guarda para la próxima.
fn edge_dice(texto: &str, voz: &str) -> Option<Result<Clip, String>> {
    let v = crate::edge::voz_edge(voz)?;
    Some(crate::edge::decir(v, texto, 4).map(|b| {
        if let Some(p) = archivo(voz, texto) { if let Some(d) = p.parent() { let _ = std::fs::create_dir_all(d); } let _ = std::fs::write(&p, &b); }
        Clip { mime: "audio/mpeg".into(), audio: base64::engine::general_purpose::STANDARD.encode(b), de: "edge".into() }
    }))
}

/// La voz propia de Matzi (el motor de sílabas, sin internet), si ya tiene el banco de esa voz.
pub fn local(texto: &str, voz: &str) -> Option<Clip> {
    crate::motor_voz::wav(voz, texto).map(|b| Clip { mime: "audio/wav".into(), audio: base64::engine::general_purpose::STANDARD.encode(b), de: "local".into() })
}
/// Una frase con la voz elegida: guardada → (local primero, si lo pidió) → nube (y se guarda) → motor local → voz de Windows.
pub fn decir(llave: &str, texto: &str, voz: &str, local_primero: bool) -> Result<Clip, String> {
    if let Some(p) = archivo(voz, texto) { if let Some(c) = leer(&p) { return Ok(c); } }
    if let Some(r) = edge_dice(texto, voz) { return r.or_else(|_| windows_habla(texto)); }
    if local_primero { if let Some(c) = local(texto, voz) { return Ok(c); } }
    match crate::matzi::voz_nube(llave, texto, voz) {
        Ok((mime, b64)) if !b64.is_empty() => {
            if mime == "audio/wav" { if let (Some(p), Ok(b)) = (archivo(voz, texto), base64::engine::general_purpose::STANDARD.decode(&b64)) {
                if let Some(d) = p.parent() { let _ = std::fs::create_dir_all(d); }
                let _ = std::fs::write(&p, b);
            } }
            Ok(Clip { mime, audio: b64, de: "nube".into() })
        }
        _ => local(texto, voz).map(Ok).unwrap_or_else(|| windows_habla(texto)),
    }
}
/// Sólo lo guardado (o la voz de Windows): para las frases rápidas, que no esperan a la red.
pub fn frase(texto: &str, voz: &str) -> Result<Clip, String> {
    if let Some(p) = archivo(voz, texto) { if let Some(c) = leer(&p) { return Ok(c); } }
    if let Some(Ok(c)) = edge_dice(texto, voz) { return Ok(c); }
    local(texto, voz).map(Ok).unwrap_or_else(|| windows_habla(texto))
}
/// En segundo plano: deja guardadas las frases de siempre con esa voz.
pub fn preparar(llave: String, voz: String) {
    std::thread::spawn(move || for (_, t) in FRASES {
        if archivo(&voz, t).map_or(false, |p| p.exists()) { continue; }
        let _ = decir(&llave, t, &voz, false);
        std::thread::sleep(std::time::Duration::from_millis(700));
    });
}

/// La voz de Windows, a un WAV temporal. El texto va por variable de entorno (nada de comillas que escapar).
#[cfg(windows)]
pub fn windows_habla(texto: &str) -> Result<Clip, String> {
    use std::os::windows::process::CommandExt;
    let ruta = std::env::temp_dir().join(format!("matzi-{}.wav", huella("win", texto)));
    let guion = "Add-Type -AssemblyName System.Speech; $s = New-Object System.Speech.Synthesis.SpeechSynthesizer; \
        $v = $s.GetInstalledVoices() | Where-Object { $_.VoiceInfo.Culture.Name -like 'es-*' } | Select-Object -First 1; \
        if($v){ $s.SelectVoice($v.VoiceInfo.Name) }; $s.Rate = 1; $s.SetOutputToWaveFile($env:MATZI_SALIDA); $s.Speak($env:MATZI_TEXTO); $s.Dispose()";
    let o = std::process::Command::new("powershell").args(["-NoProfile", "-NonInteractive", "-Command", guion])
        .env("MATZI_TEXTO", texto).env("MATZI_SALIDA", &ruta).creation_flags(0x0800_0000).output().map_err(|e| e.to_string())?;
    if !o.status.success() { return Err("La voz de Windows tampoco salió.".into()); }
    let b = std::fs::read(&ruta).map_err(|e| e.to_string())?;
    let _ = std::fs::remove_file(&ruta);
    Ok(Clip { mime: "audio/wav".into(), audio: base64::engine::general_purpose::STANDARD.encode(b), de: "windows".into() })
}
#[cfg(not(windows))]
pub fn windows_habla(_: &str) -> Result<Clip, String> { Err("sólo en Windows".into()) }

#[cfg(test)]
mod pruebas {
    use super::*;
    #[test]
    fn por_oraciones() {
        let o = oraciones("Listo. Abrí la carpeta de descargas y ahí está tu archivo. ¿Quieres que lo abra? Dime.");
        assert_eq!(o, ["Listo. Abrí la carpeta de descargas y ahí está tu archivo.", "¿Quieres que lo abra? Dime."]);
        assert_eq!(oraciones("Hola"), ["Hola"]);
        assert!(oraciones("...").is_empty(), "sin letras no se pide nada");
    }
    #[test]
    fn la_huella_no_cambia_por_espacios() {
        assert_eq!(huella("Charon", "Ya  quedó."), huella("Charon", "ya quedó."));
        assert_ne!(huella("Charon", "Ya quedó."), huella("Orus", "Ya quedó."));
    }
    #[test]
    fn guarda_y_reusa() {
        let d = std::env::temp_dir().join(format!("matzi-voz-{}", std::process::id()));
        poner_dir(d.clone());
        let p = archivo("Charon", "Dime.").unwrap();
        std::fs::create_dir_all(p.parent().unwrap()).unwrap();
        std::fs::write(&p, vec![1u8; 500]).unwrap();
        let c = decir("sin-llave", "Dime.", "Charon", false).unwrap();
        assert_eq!(c.de, "guardada", "lo guardado ni toca la red");
        let _ = std::fs::remove_dir_all(d);
    }
}
