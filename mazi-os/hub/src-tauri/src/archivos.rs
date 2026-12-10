//! ARCHIVOS DESDE EL TELÉFONO (Carlos, 10 dic: «pasar archivos», «avisos», «reels automáticos»).
//! Sólo carpetas conocidas del usuario (Descargas, Escritorio, Documentos, Imágenes, Videos y «Del teléfono»); nunca
//! rutas sueltas: el nombre se valida pieza por pieza y, ya resuelto, tiene que quedar DENTRO de su carpeta.
//! Nada se borra ni se sobrescribe: lo que llega del teléfono va a Descargas\Del teléfono con nombre nuevo si ya existe.
//!   {t:"archivos", carpeta}                 → {t:"archivos", carpeta, lista:[{n, tam, fecha}]}   (lo más nuevo primero)
//!   {t:"archivo_leer", carpeta, n, desde}   → {t:"archivo_trozo", carpeta, n, desde, total, b64, fin}
//!   {t:"archivo_escribir", n, desde, b64, fin} → {t:"archivo_ok", n, hasta, fin}  (n = el nombre final que dio la PC)
//!   {t:"vigia", desde}                      → {t:"vigia", ahora, nuevos:[{carpeta, n, tam}]}  (descargas y videos terminados)
//!   {t:"reel_ultimo"}                       → {t:"reel_ultimo", carpeta, n, tam, fecha}  (el video más nuevo)
//!   {t:"reel_listo", carpeta, n, texto}     → copia el video a Videos\Reels listos con su descripción al lado (.txt)
use serde_json::{json, Value};
use std::path::{Component, Path, PathBuf};
use std::time::{SystemTime, UNIX_EPOCH};

pub const TROZO: usize = 384 * 1024;
const MAX_LEER: u64 = 500 * 1024 * 1024;
const MAX_ESCRIBIR: u64 = 500 * 1024 * 1024;
const VIDEO: [&str; 5] = ["mp4", "mov", "m4v", "webm", "mkv"];
/// a medio bajar o temporales: no son archivos «listos»
const A_MEDIAS: [&str; 6] = ["crdownload", "part", "tmp", "download", "partial", "opdownload"];

fn casa() -> PathBuf { std::env::var_os("USERPROFILE").map(PathBuf::from).unwrap_or_else(|| PathBuf::from(".")) }
/// OneDrive se queda con Escritorio, Documentos e Imágenes cuando respalda; si existe ahí, ésa es la buena.
fn conocida(ingles: &str) -> PathBuf {
    if let Some(od) = std::env::var_os("OneDrive") { let p = PathBuf::from(od).join(ingles); if p.is_dir() { return p; } }
    casa().join(ingles)
}
pub fn carpeta(nombre: &str) -> Option<PathBuf> {
    Some(match nombre {
        "descargas" => casa().join("Downloads"),
        "escritorio" => conocida("Desktop"),
        "documentos" => conocida("Documents"),
        "imagenes" => conocida("Pictures"),
        "videos" => casa().join("Videos"),
        "deltel" => casa().join("Downloads").join("Del teléfono"),
        "reels" => casa().join("Videos").join("Reels listos"),
        _ => return None,
    })
}

/// «Videos/CapCut/x.mp4» → sí; «../x», «C:\x», «\\red», vacío o con «:» → no. Hasta 3 niveles.
pub fn nombre_bueno(n: &str) -> bool {
    if n.is_empty() || n.len() > 260 || n.contains(':') || n.starts_with(['/', '\\']) { return false; }
    let p = Path::new(n);
    let partes: Vec<_> = p.components().collect();
    !partes.is_empty() && partes.len() <= 3 && partes.iter().all(|c| matches!(c, Component::Normal(s) if !s.is_empty() && s.to_str().map_or(false, |s| !s.starts_with('.'))))
}
/// sólo el nombre, sin carpetas ni caracteres que Windows no deja; nunca vacío
pub fn limpio(n: &str) -> String {
    let base = n.rsplit(['/', '\\']).next().unwrap_or("");
    let s: String = base.chars().filter(|c| !matches!(c, '<' | '>' | ':' | '"' | '|' | '?' | '*') && !c.is_control()).take(120).collect();
    let s = s.trim().trim_matches('.').to_string();
    if s.is_empty() { "archivo".into() } else { s }
}
fn dentro(base: &Path, n: &str) -> Option<PathBuf> {
    if !nombre_bueno(n) { return None; }
    let p = base.join(n);
    let (b, c) = (base.canonicalize().ok()?, p.canonicalize().ok()?);
    if c.starts_with(&b) && c.is_file() { Some(c) } else { None }
}
fn ms(t: SystemTime) -> u64 { t.duration_since(UNIX_EPOCH).map(|d| d.as_millis() as u64).unwrap_or(0) }
fn ext(p: &Path) -> String { p.extension().and_then(|e| e.to_str()).unwrap_or("").to_lowercase() }
fn escondido(p: &Path) -> bool {
    let n = p.file_name().and_then(|n| n.to_str()).unwrap_or("");
    n.starts_with('.') || n.starts_with('~') || n.eq_ignore_ascii_case("desktop.ini") || ext(p) == "lnk" || ext(p) == "url"
}

/// Archivos de una carpeta (y, con hondo > 0, de sus subcarpetas), con su nombre relativo.
fn recorrer(base: &Path, rel: &Path, hondo: u8, fuera: &mut Vec<(String, u64, u64)>) {
    let Ok(rd) = std::fs::read_dir(base.join(rel)) else { return };
    for e in rd.flatten().take(2000) {
        let p = e.path(); if escondido(&p) { continue; }
        let Ok(md) = e.metadata() else { continue };
        let r = rel.join(e.file_name());
        if md.is_dir() { if hondo > 0 { recorrer(base, &r, hondo - 1, fuera); } continue; }
        let n = r.to_string_lossy().replace('\\', "/");
        fuera.push((n, md.len(), md.modified().map(ms).unwrap_or(0)));
    }
}
fn lista_de(nombre: &str, hondo: u8) -> Vec<(String, u64, u64)> {
    let mut v = vec![]; if let Some(b) = carpeta(nombre) { recorrer(&b, Path::new(""), hondo, &mut v); }
    v.sort_by(|a, b| b.2.cmp(&a.2)); v
}

pub fn archivos(v: &Value) -> Value {
    let c = v["carpeta"].as_str().unwrap_or("");
    if carpeta(c).is_none() { return json!({ "t": "archivos", "carpeta": c, "error": "Esa carpeta no." }); }
    let lista: Vec<Value> = lista_de(c, 0).into_iter().filter(|(n, ..)| !A_MEDIAS.contains(&ext(Path::new(n)).as_str())).take(80)
        .map(|(n, tam, fecha)| json!({ "n": n, "tam": tam, "fecha": fecha })).collect();
    json!({ "t": "archivos", "carpeta": c, "lista": lista })
}

pub fn leer(v: &Value) -> Value {
    let (c, n, desde) = (v["carpeta"].as_str().unwrap_or(""), v["n"].as_str().unwrap_or(""), v["desde"].as_u64().unwrap_or(0));
    let mal = |e: &str| json!({ "t": "archivo_trozo", "carpeta": c, "n": n, "error": e });
    let Some(p) = carpeta(c).and_then(|b| dentro(&b, n)) else { return mal("No encontré ese archivo.") };
    let total = std::fs::metadata(&p).map(|m| m.len()).unwrap_or(0);
    if total > MAX_LEER { return mal("Pesa más de 500 MB: muy grande para pasarlo al teléfono."); }
    use std::io::{Read, Seek, SeekFrom};
    let Ok(mut f) = std::fs::File::open(&p) else { return mal("Windows no me deja abrirlo (¿está abierto en otro programa?).") };
    if f.seek(SeekFrom::Start(desde.min(total))).is_err() { return mal("No pude leerlo."); }
    let mut buf = vec![0u8; TROZO.min((total - desde.min(total)) as usize)];
    if f.read_exact(&mut buf).is_err() { return mal("No pude leerlo."); }
    use base64::Engine;
    let hasta = desde + buf.len() as u64;
    json!({ "t": "archivo_trozo", "carpeta": c, "n": n, "desde": desde, "total": total, "fin": hasta >= total,
        "b64": base64::engine::general_purpose::STANDARD.encode(&buf) })
}

/// Un nombre que todavía no exista: «foto.jpg» → «foto (2).jpg».
pub fn libre(dir: &Path, n: &str) -> PathBuf {
    let p = dir.join(n); if !p.exists() { return p; }
    let (base, e) = match n.rsplit_once('.') { Some((b, e)) if !b.is_empty() => (b.to_string(), format!(".{e}")), _ => (n.to_string(), String::new()) };
    (2..1000).map(|i| dir.join(format!("{base} ({i}){e}"))).find(|p| !p.exists()).unwrap_or(p)
}

pub fn escribir(v: &Value) -> Value {
    let (n, desde, fin) = (v["n"].as_str().unwrap_or(""), v["desde"].as_u64().unwrap_or(0), v["fin"].as_bool().unwrap_or(false));
    let mal = |e: &str| json!({ "t": "archivo_ok", "n": n, "error": e });
    let Some(dir) = carpeta("deltel") else { return mal("Sin carpeta.") };
    if std::fs::create_dir_all(&dir).is_err() { return mal("No pude crear la carpeta Descargas\\Del teléfono."); }
    use base64::Engine;
    let Ok(datos) = base64::engine::general_purpose::STANDARD.decode(v["b64"].as_str().unwrap_or("")) else { return mal("Llegó roto.") };
    if desde + datos.len() as u64 > MAX_ESCRIBIR { return mal("Pesa más de 500 MB."); }
    use std::io::Write;
    // el primer trozo escoge el nombre (sin pisar nada); los siguientes siguen en ese mismo archivo, justo donde va
    let p = if desde == 0 { libre(&dir, &limpio(n)) } else { dir.join(limpio(n)) };
    let r = if desde == 0 { std::fs::File::create(&p) } else {
        match std::fs::metadata(&p) { Ok(m) if m.len() == desde => std::fs::OpenOptions::new().append(true).open(&p), _ => return mal("Se perdió un pedazo; vuelve a mandarlo.") }
    };
    let Ok(mut f) = r else { return mal("No pude guardarlo.") };
    if f.write_all(&datos).is_err() { return mal("No pude guardarlo (¿disco lleno?)."); }
    let final_n = p.file_name().and_then(|s| s.to_str()).unwrap_or("").to_string();
    json!({ "t": "archivo_ok", "n": final_n, "hasta": desde + datos.len() as u64, "fin": fin })
}

/// Lo nuevo y TERMINADO en Descargas y Videos desde «desde» (ms): sin los que van a medias y sin los que siguen
/// creciendo (cambiaron hace menos de 4 s). La primera vez (desde = 0) sólo regresa la hora.
pub fn vigia(v: &Value) -> Value {
    let ahora = ms(SystemTime::now());
    let desde = v["desde"].as_u64().unwrap_or(0);
    let mut nuevos = vec![];
    if desde > 0 {
        for (c, hondo) in [("descargas", 0u8), ("videos", 1)] {
            for (n, tam, f) in lista_de(c, hondo).into_iter().take_while(|x| x.2 > desde) {
                if A_MEDIAS.contains(&ext(Path::new(&n)).as_str()) || ahora.saturating_sub(f) < 4000 || tam == 0 { continue; }
                nuevos.push(json!({ "carpeta": c, "n": n, "tam": tam }));
            }
        }
    }
    // si algo sigue creciendo, la próxima vez se vuelve a ver desde aquí menos esos 4 s
    nuevos.truncate(10);
    json!({ "t": "vigia", "ahora": ahora.saturating_sub(4000), "nuevos": nuevos })
}

pub fn reel_ultimo() -> Value {
    let mut mejor: Option<(String, String, u64, u64)> = None;
    for (c, hondo) in [("videos", 2u8), ("descargas", 0), ("escritorio", 0)] {
        for (n, tam, f) in lista_de(c, hondo) {
            if !VIDEO.contains(&ext(Path::new(&n)).as_str()) || n.starts_with("Reels listos/") || tam == 0 { continue; }
            if mejor.as_ref().map_or(true, |m| f > m.3) { mejor = Some((c.into(), n, tam, f)); }
            break; // ya vienen del más nuevo al más viejo
        }
    }
    match mejor {
        Some((c, n, tam, f)) => json!({ "t": "reel_ultimo", "carpeta": c, "n": n, "tam": tam, "fecha": f }),
        None => json!({ "t": "reel_ultimo", "error": "No encontré videos en Videos, Descargas ni el Escritorio." }),
    }
}

pub fn reel_listo(v: &Value) -> Value {
    let (c, n, texto) = (v["carpeta"].as_str().unwrap_or(""), v["n"].as_str().unwrap_or(""), v["texto"].as_str().unwrap_or(""));
    let mal = |e: &str| json!({ "t": "reel_listo", "error": e });
    let Some(origen) = carpeta(c).and_then(|b| dentro(&b, n)) else { return mal("No encontré ese video.") };
    let Some(dir) = carpeta("reels") else { return mal("Sin carpeta.") };
    if std::fs::create_dir_all(&dir).is_err() { return mal("No pude crear Videos\\Reels listos."); }
    let destino = libre(&dir, &limpio(n));
    if std::fs::copy(&origen, &destino).is_err() { return mal("No pude copiar el video."); }
    let txt = destino.with_extension("txt");
    let _ = std::fs::write(&txt, texto.chars().take(2200).collect::<String>());
    json!({ "t": "reel_listo", "n": destino.file_name().and_then(|s| s.to_str()).unwrap_or(""), "carpeta": "reels" })
}

#[cfg(test)]
mod pruebas {
    use super::*;
    #[test]
    fn nombres() {
        assert!(nombre_bueno("foto.jpg")); assert!(nombre_bueno("CapCut/2026/x.mp4"));
        for m in ["", "../x", "a/../../x", "C:\\x", "\\\\red\\x", "/etc/x", ".oculto", "a/b/c/d.mp4", "a/.git/x"] { assert!(!nombre_bueno(m), "{m}"); }
        assert_eq!(limpio("..\\..\\mal:nombre?.jpg"), "malnombre.jpg");
        assert_eq!(limpio("..."), "archivo");
        assert_eq!(limpio("carpeta/foto.jpg"), "foto.jpg");
    }
    #[test]
    fn ida_y_vuelta() {
        let d = std::env::temp_dir().join(format!("mazi-arch-{}", std::process::id()));
        std::fs::create_dir_all(&d).unwrap();
        std::fs::write(d.join("a.txt"), b"hola").unwrap();
        assert_eq!(libre(&d, "a.txt"), d.join("a (2).txt"));
        assert_eq!(libre(&d, "b.txt"), d.join("b.txt"));
        assert!(dentro(&d, "a.txt").is_some());
        assert!(dentro(&d, "../a.txt").is_none());
        assert!(dentro(&d, "no.txt").is_none());
        let _ = std::fs::remove_dir_all(&d);
    }
}
