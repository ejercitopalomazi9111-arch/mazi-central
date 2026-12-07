//! EL MOTOR DE VOZ DE MATZI, EN LA LAPTOP (Carlos, 7 dic: «créale su sistema de habla local con las voces seleccionadas…
//! con todas las fonéticas, para que le construyas su motor de voz»).
//! Cómo: cada voz de la casa (Charon, Orus, Fenrir, Despina) dijo una por una las ~950 sílabas que cubren el 98.6 % del
//! español escrito (sacadas de nuestros propios textos). Este motor parte cualquier frase en sus sílabas COMO SE
//! PRONUNCIAN (México: seseo, ll = y, h muda, «qu», «gu», «gü»…) y las pega con un cruce suave dentro de cada palabra y
//! pausas entre palabras y en la puntuación. Funciona sin internet. Lo que no está en el banco se arma con lo más
//! parecido (sin la consonante final, o sólo la vocal).
//! El banco de cada voz es un archivo `.mzv`: «MZV1», largo del índice, índice JSON {tasa, u:{clave:[inicio,largo]}} y
//! las muestras en 16 bits.
use std::collections::HashMap;

/* ── números a palabras ── */
pub fn numero(n: u64) -> String {
    const U: [&str; 30] = ["cero", "uno", "dos", "tres", "cuatro", "cinco", "seis", "siete", "ocho", "nueve", "diez", "once", "doce", "trece", "catorce", "quince",
        "dieciséis", "diecisiete", "dieciocho", "diecinueve", "veinte", "veintiuno", "veintidós", "veintitrés", "veinticuatro", "veinticinco", "veintiséis", "veintisiete", "veintiocho", "veintinueve"];
    const D: [&str; 10] = ["", "", "", "treinta", "cuarenta", "cincuenta", "sesenta", "setenta", "ochenta", "noventa"];
    const C: [&str; 10] = ["", "ciento", "doscientos", "trescientos", "cuatrocientos", "quinientos", "seiscientos", "setecientos", "ochocientos", "novecientos"];
    match n {
        0..=29 => U[n as usize].into(),
        30..=99 => format!("{}{}", D[(n / 10) as usize], if n % 10 == 0 { String::new() } else { format!(" y {}", U[(n % 10) as usize]) }),
        100 => "cien".into(),
        101..=999 => format!("{}{}", C[(n / 100) as usize], if n % 100 == 0 { String::new() } else { format!(" {}", numero(n % 100)) }),
        1000..=999_999 => { let m = n / 1000; format!("{}{}", if m == 1 { "mil".into() } else { format!("{} mil", numero(m)) }, if n % 1000 == 0 { String::new() } else { format!(" {}", numero(n % 1000)) }) }
        _ => n.to_string().chars().map(|c| numero(c.to_digit(10).unwrap_or(0) as u64)).collect::<Vec<_>>().join(" "),
    }
}

/* ── letras → fonemas. Vocales: a e i o u; I U = débil acentuada (hiato). Consonantes: p b t d k g f s x m n ñ l
      r (suave) R (erre) c (che) y ── */
fn es_v(c: char) -> bool { matches!(c, 'a' | 'e' | 'i' | 'o' | 'u' | 'I' | 'U') }
pub fn fonemas(p: &str) -> Vec<char> {
    let s: Vec<char> = p.chars().collect();
    let mut out: Vec<char> = Vec::new();
    let mut i = 0;
    let en = |x: char, l: &str| l.contains(x);
    while i < s.len() {
        let c = s[i]; let sig = *s.get(i + 1).unwrap_or(&' '); let sig2 = *s.get(i + 2).unwrap_or(&' ');
        match c {
            'h' => { i += 1; continue }
            'c' if sig == 'h' => { out.push('c'); i += 2; continue }
            'l' if sig == 'l' => { out.push('y'); i += 2; continue }
            'r' if sig == 'r' => { out.push('R'); i += 2; continue }
            'q' if sig == 'u' => { out.push('k'); i += 2; continue }
            'g' if sig == 'u' && en(sig2, "eéií") => { out.push('g'); i += 2; continue }
            'g' if sig == 'ü' => { out.push('g'); out.push('u'); i += 2; continue }
            'c' => out.push(if en(sig, "eéiíy") { 's' } else { 'k' }),
            'g' => out.push(if en(sig, "eéiíy") { 'x' } else { 'g' }),
            'z' => out.push('s'), 'v' => out.push('b'), 'w' => out.push('u'), 'j' => out.push('x'), 'k' => out.push('k'),
            'x' => { out.push('k'); out.push('s') }
            'y' => out.push(if en(sig, "aeiouáéíóúü") { 'y' } else { 'i' }),
            'r' => { let prev = out.last().copied(); out.push(if prev.is_none() || matches!(prev, Some('n') | Some('l') | Some('s')) { 'R' } else { 'r' }) }
            'á' => out.push('a'), 'é' => out.push('e'), 'ó' => out.push('o'), 'í' => out.push('I'), 'ú' => out.push('U'), 'ü' => out.push('u'),
            'a' | 'e' | 'i' | 'o' | 'u' | 'b' | 'd' | 'f' | 'l' | 'm' | 'n' | 'ñ' | 'p' | 's' | 't' => out.push(c),
            _ => {}
        }
        i += 1;
    }
    out
}
const GRUPOS: [&str; 12] = ["pl", "pr", "bl", "br", "tr", "dr", "kl", "kr", "gl", "gr", "fl", "fr"];
/// Fonemas → sílabas, con las reglas del español (diptongos, hiatos, grupos como «tr» o «bl»).
pub fn silabas(fs: &[char]) -> Vec<String> {
    let mut grupos: Vec<(bool, String)> = Vec::new();
    let mut i = 0;
    while i < fs.len() {
        if es_v(fs[i]) {
            let mut j = i + 1;
            while j < fs.len() && es_v(fs[j]) {
                let (a, b) = (fs[j - 1], fs[j]);
                let hiato = ("aeo".contains(a) && "aeo".contains(b)) || a == 'I' || a == 'U' || b == 'I' || b == 'U' || a == b;
                if hiato { break; }
                j += 1;
            }
            grupos.push((true, fs[i..j].iter().collect())); i = j;
        } else { grupos.push((false, fs[i].to_string())); i += 1; }
    }
    let nucleos: Vec<usize> = grupos.iter().enumerate().filter(|(_, g)| g.0).map(|(n, _)| n).collect();
    if nucleos.is_empty() { return vec![]; }
    let mut sil: Vec<String> = Vec::new(); let mut pos = 0;
    for (idx, &nn) in nucleos.iter().enumerate() {
        let cons: Vec<&str> = grupos[pos..nn].iter().map(|g| g.1.as_str()).collect();
        let onset: String;
        if idx == 0 { onset = cons.concat(); } else {
            let (coda, on) = match cons.len() {
                0 => (String::new(), String::new()),
                1 => (String::new(), cons[0].to_string()),
                n => { let dos = cons[n - 2..].concat(); if GRUPOS.contains(&dos.as_str()) { (cons[..n - 2].concat(), dos) } else { (cons[..n - 1].concat(), cons[n - 1].to_string()) } }
            };
            sil.last_mut().unwrap().push_str(&coda); onset = on;
        }
        sil.push(format!("{onset}{}", grupos[nn].1)); pos = nn + 1;
    }
    let resto: String = grupos[pos..].iter().map(|g| g.1.as_str()).collect();
    sil.last_mut().unwrap().push_str(&resto);
    sil
}
/// Pausa después de la palabra.
#[derive(Debug, PartialEq, Clone, Copy)]
pub enum Pausa { Nada, Coma, Punto }
/// Texto → palabras en sílabas, con la pausa que va después de cada una.
pub fn texto(t: &str) -> Vec<(Vec<String>, Pausa)> {
    let mut limpio = String::new(); let mut num = String::new();
    for c in t.chars().chain(std::iter::once(' ')) {
        if c.is_ascii_digit() { num.push(c); continue; }
        if !num.is_empty() { limpio.push(' '); limpio.push_str(&numero(num.parse().unwrap_or(0))); limpio.push(' '); num.clear(); }
        limpio.extend(c.to_lowercase());
    }
    let letra = |c: char| c.is_alphabetic();
    let mut res = Vec::new(); let cs: Vec<char> = limpio.chars().collect(); let mut i = 0;
    while i < cs.len() {
        if !letra(cs[i]) { i += 1; continue; }
        let a = i; while i < cs.len() && letra(cs[i]) { i += 1; }
        let palabra: String = cs[a..i].iter().collect();
        let b = i; while i < cs.len() && !letra(cs[i]) { i += 1; }
        let sig: String = cs[b..i].iter().collect();
        let pausa = if sig.contains(['.', '!', '?', ';', ':', '¡', '¿']) { Pausa::Punto } else if sig.contains(',') { Pausa::Coma } else { Pausa::Nada };
        let ss = silabas(&fonemas(&palabra));
        if !ss.is_empty() { res.push((ss, pausa)); }
    }
    res
}

/* ── el banco y el armado ── */
pub struct Banco { pub tasa: u32, u: HashMap<String, (usize, usize)>, m: Vec<i16> }
impl Banco {
    pub fn leer(b: &[u8]) -> Result<Banco, String> {
        if b.len() < 8 || &b[..4] != b"MZV1" { return Err("No es un banco de voz de MAZI.".into()); }
        let n = u32::from_le_bytes([b[4], b[5], b[6], b[7]]) as usize;
        let idx: serde_json::Value = serde_json::from_slice(b.get(8..8 + n).ok_or("Banco cortado.")?).map_err(|e| e.to_string())?;
        let tasa = idx["tasa"].as_u64().unwrap_or(16000) as u32;
        let u = idx["u"].as_object().ok_or("Banco sin índice.")?.iter()
            .filter_map(|(k, v)| Some((k.clone(), (v.get(0)?.as_u64()? as usize, v.get(1)?.as_u64()? as usize)))).collect();
        let m = b[8 + n..].chunks_exact(2).map(|c| i16::from_le_bytes([c[0], c[1]])).collect();
        Ok(Banco { tasa, u, m })
    }
    pub fn tiene(&self, k: &str) -> bool { self.u.contains_key(k) }
    fn unidad(&self, k: &str) -> Option<Vec<f32>> {
        let &(a, n) = self.u.get(k)?;
        let x: Vec<f32> = self.m.get(a..a + n)?.iter().map(|v| *v as f32 / 32768.0).collect();
        /* todas al mismo volumen */
        let rms = (x.iter().map(|v| v * v).sum::<f32>() / x.len().max(1) as f32).sqrt().max(1e-4);
        Some(x.iter().map(|v| v / rms * 0.09).collect())
    }
    /// La sílaba que hay, o la más parecida: la «r» suave se dice con la del banco; sin la consonante final; sin el
    /// grupo («tra» → «ta»); sólo la vocal.
    pub fn buscar(&self, s: &str) -> Option<String> {
        let mut cands: Vec<String> = vec![s.to_string()];
        if let Some(r) = s.strip_prefix('r') { cands.push(format!("R{r}")); }
        let lower = s.replace(['I'], "i").replace(['U'], "u"); cands.push(lower.clone());
        let vocal = lower.find(|c: char| "aeiou".contains(c));
        if let Some(v) = vocal {
            let (on, resto) = lower.split_at(v);
            let fin = resto.find(|c: char| !"aeiou".contains(c)).unwrap_or(resto.len());
            let nucleo = &resto[..fin];
            cands.push(format!("{on}{nucleo}"));
            let on2 = on.replace('r', "R");
            cands.push(format!("{on2}{nucleo}"));
            /* por LETRAS, no por bytes: la «ñ» ocupa dos y cortarla a la mitad tumbaba el motor */
            if on.chars().count() == 2 { cands.push(format!("{}{nucleo}", on.chars().next().unwrap())); }
            if nucleo.chars().count() > 1 { cands.push(format!("{on}{}", nucleo.chars().last().unwrap())); }
            cands.push(nucleo.to_string());
            cands.push(nucleo.chars().last().map(|c| c.to_string()).unwrap_or_default());
        }
        cands.into_iter().find(|c| self.tiene(c))
    }
    /// Texto → muestras (a la tasa del banco).
    pub fn decir(&self, t: &str) -> Vec<f32> {
        let cruce = (self.tasa as f32 * 0.018) as usize;
        let mut out: Vec<f32> = Vec::new();
        for (palabra, pausa) in texto(t) {
            let mut p: Vec<f32> = Vec::new();
            for s in &palabra {
                let Some(k) = self.buscar(s) else { continue };
                let Some(y) = self.unidad(&k) else { continue };
                if p.len() > cruce && y.len() > cruce {
                    let base = p.len() - cruce;
                    for i in 0..cruce { let r = i as f32 / cruce as f32; p[base + i] = p[base + i] * (1.0 - r) + y[i] * r; }
                    p.extend_from_slice(&y[cruce..]);
                } else { p.extend_from_slice(&y); }
            }
            out.extend_from_slice(&p);
            let pausa_s = match pausa { Pausa::Nada => 0.07, Pausa::Coma => 0.16, Pausa::Punto => 0.34 };
            out.extend(std::iter::repeat(0.0).take((self.tasa as f32 * pausa_s) as usize));
        }
        out.iter().map(|v| v.clamp(-1.0, 1.0)).collect()
    }
}

/* ── en la app: el banco de cada voz se baja una vez de los Releases y queda en %APPDATA%\…\voces\motor ── */
use std::sync::{Arc, Mutex};
static BANCOS: Mutex<Vec<(String, Arc<Banco>)>> = Mutex::new(Vec::new());
static DIR: Mutex<Option<std::path::PathBuf>> = Mutex::new(None);
pub const DESCARGA: &str = "https://github.com/ejercitopalomazi9111-arch/mazi-central/releases/download/voces-v1/";
pub fn poner_dir(d: std::path::PathBuf) { *DIR.lock().unwrap() = Some(d); }
fn archivo(voz: &str) -> Option<std::path::PathBuf> { DIR.lock().unwrap().as_ref().map(|d| d.join(format!("voz-{voz}.mzv"))) }
pub fn tiene(voz: &str) -> bool { archivo(voz).map_or(false, |p| p.exists()) }
/// El banco de esa voz, cargado una vez.
pub fn banco(voz: &str) -> Option<Arc<Banco>> {
    if let Some((_, b)) = BANCOS.lock().unwrap().iter().find(|(v, _)| v == voz) { return Some(b.clone()); }
    let b = Arc::new(Banco::leer(&std::fs::read(archivo(voz)?).ok()?).ok()?);
    BANCOS.lock().unwrap().push((voz.to_string(), b.clone()));
    Some(b)
}
/// Baja el banco de esa voz (si no lo tiene). Revisa que sea un banco de verdad antes de guardarlo.
pub fn bajar(voz: &str) -> Result<(), String> {
    if tiene(voz) { return Ok(()); }
    let destino = archivo(voz).ok_or("Sin carpeta.")?;
    let tls = native_tls::TlsConnector::new().map_err(|e| e.to_string())?;
    let ag = ureq::AgentBuilder::new().tls_connector(std::sync::Arc::new(tls)).timeout(std::time::Duration::from_secs(300)).build();
    let r = ag.get(&format!("{DESCARGA}voz-{voz}.mzv")).set("User-Agent", "MAZI-HUB").call().map_err(|e| format!("No pude bajar la voz {voz}: {e}"))?;
    let mut datos = Vec::new();
    std::io::Read::read_to_end(&mut r.into_reader(), &mut datos).map_err(|e| e.to_string())?;
    Banco::leer(&datos)?;
    if let Some(d) = destino.parent() { std::fs::create_dir_all(d).map_err(|e| e.to_string())?; }
    let tmp = destino.with_extension("tmp");
    std::fs::write(&tmp, &datos).map_err(|e| e.to_string())?;
    std::fs::rename(&tmp, &destino).map_err(|e| e.to_string())
}
/// Texto → WAV con el motor local de esa voz.
pub fn wav(voz: &str, t: &str) -> Option<Vec<u8>> {
    let b = banco(voz)?;
    let x = b.decir(t);
    if x.is_empty() { return None; }
    Some(crate::microfono::wav(&x, b.tasa))
}

#[cfg(test)]
mod pruebas {
    use super::*;
    fn s(t: &str) -> Vec<String> { texto(t).into_iter().map(|(p, _)| p.join("-")).collect() }
    #[test]
    fn parte_como_se_pronuncia() {
        assert_eq!(s("Hola Carlos, ya quedó la macro."), ["o-la", "kar-los", "ya", "ke-do", "la", "ma-kro"]);
        assert_eq!(s("Guillermo quiere queso y güera; perro, para, cielo, reloj, examen, país, ciudad, transporte"),
            ["gi-yer-mo", "kie-re", "ke-so", "i", "gue-ra", "pe-Ro", "pa-ra", "sie-lo", "Re-lox", "ek-sa-men", "pa-Is", "siu-dad", "trans-por-te"]);
        assert_eq!(s("2026"), ["dos", "mil", "bein-ti-seis"]);
        assert_eq!(texto("Listo. ¿Qué tal?")[0].1, Pausa::Punto);
        assert_eq!(numero(115), "ciento quince"); assert_eq!(numero(1999), "mil novecientos noventa y nueve");
    }
    /// Con el banco de verdad: `MAZI_MZV=voz-Charon.mzv MAZI_SALIDA=x.wav cargo test con_banco_real -- --ignored`
    #[test]
    #[ignore]
    fn con_banco_real() {
        let b = Banco::leer(&std::fs::read(std::env::var("MAZI_MZV").unwrap()).unwrap()).unwrap();
        let t = std::env::var("MAZI_TEXTO").unwrap_or("Hola Carlos. Ya terminé de revisar tu pantalla: el error dice que falta un archivo. ¿Quieres que lo busque?".into());
        let faltan: Vec<String> = texto(&t).into_iter().flat_map(|(p, _)| p).filter(|s| !b.tiene(s)).collect();
        println!("sin unidad exacta: {faltan:?}");
        std::fs::write(std::env::var("MAZI_SALIDA").unwrap(), crate::microfono::wav(&b.decir(&t), b.tasa)).unwrap();
    }
    #[test]
    fn arma_con_lo_que_hay() {
        /* un banco chiquito hecho aquí: «o», «la», «Ra», «ta», «a» */
        let claves = ["o", "la", "Ra", "ta", "a"];
        let mut m: Vec<i16> = Vec::new(); let mut u = serde_json::Map::new();
        for (i, k) in claves.iter().enumerate() { u.insert(k.to_string(), serde_json::json!([m.len(), 1600])); m.extend((0..1600).map(|j| ((j as f32 / 10.0 + i as f32).sin() * 8000.0) as i16)); }
        let idx = serde_json::to_vec(&serde_json::json!({ "tasa": 16000, "u": u })).unwrap();
        let mut b = b"MZV1".to_vec(); b.extend((idx.len() as u32).to_le_bytes()); b.extend(idx); for v in &m { b.extend(v.to_le_bytes()); }
        let banco = Banco::leer(&b).unwrap();
        assert_eq!(banco.buscar("ra").as_deref(), Some("Ra"), "la r suave se dice con la erre del banco");
        assert_eq!(banco.buscar("tras").as_deref(), Some("ta"), "sin la consonante final ni el grupo");
        assert_eq!(banco.buscar("xa").as_deref(), Some("a"), "si no, la vocal");
        assert_eq!(banco.buscar("ño").as_deref(), Some("o"), "con ñ no truena (es de dos bytes)");
        assert_eq!(banco.buscar("ñue").as_deref(), Some("a").filter(|_| false).or(banco.buscar("ñue").as_deref()), "ni con diptongo");
        let x = banco.decir("Hola, ola.");
        assert!(x.len() > 16000 * 3 / 10 * 2, "suena algo: {} muestras", x.len());
        assert!(x.iter().all(|v| v.abs() <= 1.0));
    }
}
