//! VRCHAT EN VR DE VERDAD (Carlos, 12 dic: «quiero poder jugar VRChat completamente VR»). El teléfono manda, 60 veces
//! por segundo, la cabeza, las dos manos (cuatro puntos y cómo está cada dedo) y las palancas y botones del control:
//!   {t:"svr", c:[x,y,z,qx,qy,qz,qw], m:[{v,p:[12],d:[5],g,a,s:[x,y],b}, {…}]}   (m[0] izquierda, m[1] derecha)
//! Aquí sólo se empaqueta (220 bytes, ver `mazi-os/steamvr/src/paquete.h`) y se manda al driver de SteamVR por UDP.
//! Además: instalar el driver (va dentro del instalador de la barra) y abrir SteamVR y VRChat.
use std::path::{Path, PathBuf};

pub const DESTINO: &str = "127.0.0.1:47779";
pub const MAGIA: u32 = 0x3156_5A4D;
pub const TAMANO: usize = 220;

fn f(v: &serde_json::Value, lim: f32) -> f32 {
    let x = v.as_f64().unwrap_or(0.0) as f32;
    if x.is_finite() { x.clamp(-lim, lim) } else { 0.0 }
}

/// El JSON del teléfono → el paquete binario del driver. None si no trae cabeza.
pub fn empacar(v: &serde_json::Value, numero: u32) -> Option<Vec<u8>> {
    let c = v.get("c")?.as_array()?;
    if c.len() != 7 { return None; }
    let mut b = Vec::with_capacity(TAMANO);
    let pon = |b: &mut Vec<u8>, x: f32| b.extend_from_slice(&x.to_le_bytes());
    b.extend_from_slice(&MAGIA.to_le_bytes());
    b.extend_from_slice(&numero.to_le_bytes());
    for x in c { pon(&mut b, f(x, 50.0)); }
    let manos = v.get("m").and_then(|m| m.as_array()).cloned().unwrap_or_default();
    for i in 0..2 {
        let m = manos.get(i).cloned().unwrap_or(serde_json::Value::Null);
        let p = m.get("p").and_then(|p| p.as_array()).cloned().unwrap_or_default();
        let valida = m.get("v").and_then(|x| x.as_u64()).unwrap_or(0) == 1 && p.len() == 12;
        b.extend_from_slice(&(valida as u32).to_le_bytes());
        for k in 0..12 { pon(&mut b, if valida { f(&p[k], 50.0) } else { 0.0 }); }
        let d = m.get("d").and_then(|d| d.as_array()).cloned().unwrap_or_default();
        for k in 0..5 { pon(&mut b, d.get(k).map(|x| f(x, 1.0).max(0.0)).unwrap_or(0.0)); }
        pon(&mut b, m.get("g").map(|x| f(x, 1.0).max(0.0)).unwrap_or(0.0));
        pon(&mut b, m.get("a").map(|x| f(x, 1.0).max(0.0)).unwrap_or(0.0));
        let s = m.get("s").and_then(|s| s.as_array()).cloned().unwrap_or_default();
        for k in 0..2 { pon(&mut b, s.get(k).map(|x| f(x, 1.0)).unwrap_or(0.0)); }
        b.extend_from_slice(&(m.get("b").and_then(|x| x.as_u64()).unwrap_or(0) as u32 & 0x3FF).to_le_bytes());
    }
    debug_assert_eq!(b.len(), TAMANO);
    Some(b)
}

/// Las bibliotecas de Steam (la principal y las de `libraryfolders.vdf`).
pub fn bibliotecas(steam: &Path, vdf: &str) -> Vec<PathBuf> {
    let mut v = vec![steam.to_path_buf()];
    for l in vdf.lines() {
        let l = l.trim();
        if let Some(r) = l.strip_prefix("\"path\"") {
            let p = r.trim().trim_matches('"').replace("\\\\", "\\");
            if !p.is_empty() { let p = PathBuf::from(p); if !v.contains(&p) { v.push(p); } }
        }
    }
    v
}

#[cfg(windows)]
fn steam() -> Option<PathBuf> {
    crate::apps::reg(r"HKCU\Software\Valve\Steam", Some("SteamPath")).map(|s| PathBuf::from(s.replace('/', "\\")))
}

/// Dónde está SteamVR (la carpeta con bin\win64\vrpathreg.exe).
#[cfg(windows)]
fn steamvr() -> Option<PathBuf> {
    let s = steam()?;
    let vdf = std::fs::read_to_string(s.join(r"steamapps\libraryfolders.vdf")).unwrap_or_default();
    bibliotecas(&s, &vdf).into_iter().map(|b| b.join(r"steamapps\common\SteamVR")).find(|p| p.join(r"bin\win64\vrpathreg.exe").exists())
}

fn copiar(de: &Path, a: &Path) -> std::io::Result<()> {
    std::fs::create_dir_all(a)?;
    for e in std::fs::read_dir(de)? {
        let e = e?; let t = a.join(e.file_name());
        if e.file_type()?.is_dir() { copiar(&e.path(), &t)?; } else { std::fs::copy(e.path(), &t)?; }
    }
    Ok(())
}

/// Ajustes de SteamVR que ayudan a la laptop: sin el cuarto de inicio de SteamVR (pesa) y sin «suavizado de movimiento».
pub fn ajustar_vrsettings(texto: &str) -> String {
    let mut j: serde_json::Value = serde_json::from_str(texto).unwrap_or_else(|_| serde_json::json!({}));
    if !j.is_object() { j = serde_json::json!({}); }
    let s = j.as_object_mut().unwrap().entry("steamvr").or_insert_with(|| serde_json::json!({}));
    if let Some(o) = s.as_object_mut() {
        o.insert("enableHomeApp".into(), false.into());
        o.insert("motionSmoothing".into(), false.into());
        o.insert("activateMultipleDrivers".into(), true.into());
    }
    serde_json::to_string_pretty(&j).unwrap_or_default()
}

/// Copia el driver a %LOCALAPPDATA%\MAZI\steamvr\mazi y se lo presenta a SteamVR (vrpathreg adddriver).
pub fn instalar(recursos: Option<PathBuf>) -> Result<String, String> {
    #[cfg(windows)] {
        use std::os::windows::process::CommandExt;
        let origen = recursos.map(|r| r.join("steamvr").join("mazi")).filter(|p| p.join(r"bin\win64\driver_mazi.dll").exists())
            .ok_or("Este MAZI HUB no trae el driver de VR. Actualiza la barra.")?;
        let svr = steamvr().ok_or("No encuentro SteamVR. Instálalo en Steam (es gratis) y vuelve a picar Instalar.")?;
        let destino = PathBuf::from(std::env::var("LOCALAPPDATA").map_err(|e| e.to_string())?).join(r"MAZI\steamvr\mazi");
        copiar(&origen, &destino).map_err(|e| format!("No pude copiar el driver (¿SteamVR está abierto? ciérralo): {e}"))?;
        let o = std::process::Command::new(svr.join(r"bin\win64\vrpathreg.exe")).arg("adddriver").arg(&destino)
            .creation_flags(0x0800_0000).output().map_err(|e| e.to_string())?;
        if !o.status.success() { return Err(format!("SteamVR no aceptó el driver: {}", String::from_utf8_lossy(&o.stderr))); }
        if let Some(s) = steam() {
            let f = s.join(r"config\steamvr.vrsettings");
            let t = std::fs::read_to_string(&f).unwrap_or_default();
            let _ = std::fs::write(&f, ajustar_vrsettings(&t));
        }
        Ok("Driver instalado. Abre SteamVR: debe salir el visor «Puente VR» y dos controles.".into())
    }
    #[cfg(not(windows))] { let _ = recursos; Err("Sólo en Windows".into()) }
}

/// ¿Está todo? (para los letreros de la página de la PC)
pub fn estado() -> serde_json::Value {
    #[cfg(windows)] {
        let svr = steamvr();
        let puesto = std::env::var("LOCALAPPDATA").map(|l| PathBuf::from(l).join(r"MAZI\steamvr\mazi\bin\win64\driver_mazi.dll").exists()).unwrap_or(false);
        return serde_json::json!({ "t": "steamvr", "steamvr": svr.is_some(), "driver": puesto });
    }
    #[cfg(not(windows))] serde_json::json!({ "t": "steamvr", "steamvr": false, "driver": false })
}

#[cfg(test)]
mod pruebas {
    use super::*;
    fn leer(b: &[u8], i: usize) -> f32 { f32::from_le_bytes(b[i..i + 4].try_into().unwrap()) }
    fn leer_u(b: &[u8], i: usize) -> u32 { u32::from_le_bytes(b[i..i + 4].try_into().unwrap()) }
    #[test]
    fn paquete() {
        let v = serde_json::json!({ "t": "svr", "c": [0, 1.6, 0, 0, 0.5, 0, 0.866],
            "m": [ { "v": 1, "p": [0,1,0, 0.1,1,0, 0.2,1,0, 0.3,1,0], "d": [0, 0.5, 1, 2, -1], "g": 0.7, "a": 0.2, "s": [0.5, -3], "b": 5 },
                   { "v": 0 } ] });
        let b = empacar(&v, 9).unwrap();
        assert_eq!(b.len(), TAMANO);
        assert_eq!(leer_u(&b, 0), MAGIA);
        assert_eq!(leer_u(&b, 4), 9);
        assert!((leer(&b, 12) - 1.6).abs() < 1e-6);
        assert!((leer(&b, 32) - 0.866).abs() < 1e-6);
        let m0 = 36;
        assert_eq!(leer_u(&b, m0), 1);
        assert!((leer(&b, m0 + 4 + 3 * 4) - 0.1).abs() < 1e-6);
        assert_eq!(leer(&b, m0 + 52 + 8), 1.0);
        assert_eq!(leer(&b, m0 + 52 + 12), 1.0, "un dedo se topa en 1");
        assert_eq!(leer(&b, m0 + 52 + 16), 0.0, "y en 0");
        assert!((leer(&b, m0 + 72) - 0.7).abs() < 1e-6, "gatillo");
        assert_eq!(leer(&b, m0 + 84), -1.0, "la palanca se topa en -1");
        assert_eq!(leer_u(&b, m0 + 88), 5);
        let m1 = m0 + 92;
        assert_eq!(leer_u(&b, m1), 0, "la derecha no viene");
        assert!(empacar(&serde_json::json!({ "c": [1, 2] }), 0).is_none());
        let raro = serde_json::json!({ "c": [1e6, 0, 0, 0, 0, 0, 1] });
        assert_eq!(leer(&empacar(&raro, 0).unwrap(), 8), 50.0);
    }
    #[test]
    fn steam() {
        let vdf = "\"libraryfolders\"\n{\n\t\"0\"\n\t{\n\t\t\"path\"\t\t\"C:\\\\Program Files (x86)\\\\Steam\"\n\t}\n\t\"1\"\n\t{\n\t\t\"path\"\t\t\"D:\\\\Juegos\"\n\t}\n}";
        let b = bibliotecas(Path::new("C:\\Program Files (x86)\\Steam"), vdf);
        assert_eq!(b, vec![PathBuf::from("C:\\Program Files (x86)\\Steam"), PathBuf::from("D:\\Juegos")]);
        let a = ajustar_vrsettings("{\"steamvr\":{\"supersampleScale\":0.5}}");
        let j: serde_json::Value = serde_json::from_str(&a).unwrap();
        assert_eq!(j["steamvr"]["enableHomeApp"], false);
        assert_eq!(j["steamvr"]["supersampleScale"], 0.5, "lo que ya tenía se queda");
        assert_eq!(serde_json::from_str::<serde_json::Value>(&ajustar_vrsettings("basura")).unwrap()["steamvr"]["motionSmoothing"], false);
    }
}
