//! LA VOZ DE JORGE (Carlos, 8 dic: «ponle la voz de neural Jorge, esa sí es gratis y sin límites»).
//! Es la voz neural de Microsoft que usa Edge para «Leer en voz alta» (es-MX-JorgeNeural y compañía): gratis, sin llave
//! y sin tope diario. Se habla con el mismo servicio que Edge, por websocket, y llega en MP3.
//! OJO: el servicio pide una firma («Sec-MS-GEC») que Microsoft cambia de vez en cuando; ésta es la v2 (dic 2026),
//! copiada de edge-tts y comprobada contra sus resultados en las pruebas de abajo. Si un día contesta 403 con el reloj
//! bien puesto, es que la cambiaron: se actualiza aquí. Mientras, la barra cae sola a la voz de Windows.
use std::io::{Read, Write};
use std::net::TcpStream;
use std::time::{Duration, SystemTime, UNIX_EPOCH};
use tungstenite::client::IntoClientRequest;
use tungstenite::Message;

/// Las voces de Edge que ofrece la barra (nombre corto → voz de Microsoft).
pub const VOCES: [(&str, &str); 5] = [
    ("Jorge", "es-MX-JorgeNeural"), ("Dalia", "es-MX-DaliaNeural"), ("Alonso", "es-US-AlonsoNeural"),
    ("Paloma", "es-US-PalomaNeural"), ("Álvaro", "es-ES-AlvaroNeural"),
];
pub fn voz_edge(corta: &str) -> Option<&'static str> { VOCES.iter().find(|(c, _)| *c == corta).map(|(_, v)| *v) }

const TOKEN: &str = "6A5AA1D4EAFF4E9FB37E23D68491D6F4";
const VERSION: &str = "2-143.0.3650.75";
const AGENTE: &str = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/143.0.0.0 Safari/537.36 Edg/143.0.0.0";

/* ── la firma v2: un SHA-256 con estado inicial propio + una suma «CS64» ── */
const INICIAL: [u32; 8] = [0x6A09E667, 0xBB67AE85, 0x3C6EF372, 0xA54FF53A, 0x510E527F, 0x9B05688C, 0x1F83D9AB, 0x5BE0CD19];
const ESTADO: [u32; 8] = [0xFD9FBEA2, 0x91243CE7, 0xBE499094, 0xCD2E1E0A, 0x6C006F49, 0x04BD35AB, 0xFEB0A7E4, 0x03EFFBD2];
const PROGRAMA: [u32; 14] = [0xEB24BF9E, 0x1558691F, 0xA0C09EE2, 0x0CFA32BA, 0xA622EE8C, 0xD1DD9491, 0xC0DD25A0, 0xF9E70AB6,
    0xF0C31573, 0x7058CE4E, 0x7188E606, 0x00E5AB33, 0xD258B060, 0x72766564];
const K: [u32; 64] = [
    0x428A2F98, 0x71374491, 0xB5C0FBCF, 0xE9B5DBA5, 0x3956C25B, 0x59F111F1, 0x923F82A4, 0xAB1C5ED5, 0xD807AA98, 0x12835B01, 0x243185BE, 0x550C7DC3,
    0x72BE5D74, 0x80DEB1FE, 0x9BDC06A7, 0xC19BF174, 0xE49B69C1, 0xEFBE4786, 0x0FC19DC6, 0x240CA1CC, 0x2DE92C6F, 0x4A7484AA, 0x5CB0A9DC, 0x76F988DA,
    0x983E5152, 0xA831C66D, 0xB00327C8, 0xBF597FC7, 0xC6E00BF3, 0xD5A79147, 0x06CA6351, 0x14292967, 0x27B70A85, 0x2E1B2138, 0x4D2C6DFC, 0x53380D13,
    0x650A7354, 0x766A0ABB, 0x81C2C92E, 0x92722C85, 0xA2BFE8A1, 0xA81A664B, 0xC24B8B70, 0xC76C51A3, 0xD192E819, 0xD6990624, 0xF40E3585, 0x106AA070,
    0x19A4C116, 0x1E376C08, 0x2748774C, 0x34B0BCB5, 0x391C0CB3, 0x4ED8AA4A, 0x5B9CCA4F, 0x682E6FF3, 0x748F82EE, 0x78A5636F, 0x84C87814, 0x8CC70208,
    0x90BEFFFA, 0xA4506CEB, 0xBEF9A3F7, 0xC67178F2];
const AJUSTE: u32 = 0xC9DC06A7;
const AJ_S0: u32 = 0x059C0B80;
const AJ_S1: u32 = 0x000B92C0;
const CS64: [(u32, u32); 14] = [(0xE82E91B1, 0xB32700D0), (0x44DE24C6, 0x88DFF51D), (0x3BEB65BC, 0x29514038), (0xC89C5933, 0xB328CBDF),
    (0x8D1EC211, 0xD405B4D5), (0x314EF5D5, 0x26E55F3C), (0xE92491B1, 0x607801C6), (0xF0A5B9D5, 0x82B2C1FB), (0x06064CF3, 0xFA51A3DA),
    (0xDA79FA60, 0x207CC464), (0xBED20560, 0x3C3C74F3), (0x89F9C9F8, 0xD2D14B61), (0x35FA38C6, 0xBB04A2C1), (0xCB49E3C6, 0xC5626167)];

fn s0(v: u32) -> u32 { v.rotate_right(7) ^ v.rotate_right(18) ^ (v >> 3) }
fn s1(v: u32) -> u32 { v.rotate_right(17) ^ v.rotate_right(19) ^ (v >> 10) }
fn rol16(v: u32) -> u32 { v.rotate_left(16) }

fn rondas(st: [u32; 8], w: &[u32; 64], primera: usize) -> [u32; 8] {
    let [mut a, mut b, mut c, mut d, mut e, mut f, mut g, mut h] = st;
    for i in primera..64 {
        let k = if primera == 14 && i == 14 { AJUSTE } else { K[i] };
        let t1 = h.wrapping_add(e.rotate_right(6) ^ e.rotate_right(11) ^ e.rotate_right(25)).wrapping_add(g ^ (e & (f ^ g))).wrapping_add(k).wrapping_add(w[i]);
        let t2 = (a.rotate_right(2) ^ a.rotate_right(13) ^ a.rotate_right(22)).wrapping_add((a & b) | (c & (a | b)));
        h = g; g = f; f = e; e = d.wrapping_add(t1); d = c; c = b; b = a; a = t1.wrapping_add(t2);
    }
    [a, b, c, d, e, f, g, h]
}
fn expandir(w: &mut [u32; 64], desde: usize) {
    for i in desde..64 { w[i] = s1(w[i - 2]).wrapping_add(w[i - 7]).wrapping_add(s0(w[i - 15])).wrapping_add(w[i - 16]); }
}
fn inicio(d: &[u8]) -> [u32; 8] {
    let mut w = [0u32; 64];
    w[14] = u32::from_be_bytes([0, d[0], d[1], d[2]]);
    w[15] = u32::from_be_bytes([d[3], d[4], d[5], d[6]]);
    for i in 16..30 {
        let mut v = PROGRAMA[i - 16];
        if i - 2 >= 14 { v = v.wrapping_add(if i == 16 { s1(w[i - 2]) ^ AJ_S1 } else { s1(w[i - 2]) }); }
        if i - 7 >= 14 { v = v.wrapping_add(w[i - 7]); }
        if i - 15 >= 14 { v = v.wrapping_add(if i == 29 { s0(w[i - 15]) ^ AJ_S0 } else { s0(w[i - 15]) }); }
        w[i] = v;
    }
    w[30] = s1(w[28]).wrapping_add(w[23]).wrapping_add(s0(w[15])).wrapping_add(w[14]).wrapping_add(AJUSTE).wrapping_sub(K[14]);
    expandir(&mut w, 31);
    let t = rondas(ESTADO, &w, 14);
    let mut r = [0u32; 8]; for i in 0..8 { r[i] = INICIAL[i].wrapping_add(t[i]); } r
}
fn sha(d: &[u8]) -> [u8; 32] {
    let largo = 57 + d.len();
    let mut p = d[7..].to_vec(); p.push(0x80);
    let ceros = (55i64 - largo as i64).rem_euclid(64) as usize; p.extend(std::iter::repeat(0).take(ceros));
    p.extend(((largo * 8) as u64).to_be_bytes());
    let mut st = inicio(&d[..7]);
    for bloque in p.chunks(64) {
        let mut w = [0u32; 64];
        for i in 0..16 { w[i] = u32::from_be_bytes([bloque[i * 4], bloque[i * 4 + 1], bloque[i * 4 + 2], bloque[i * 4 + 3]]); }
        expandir(&mut w, 16);
        let t = rondas(st, &w, 0);
        for i in 0..8 { st[i] = st[i].wrapping_add(t[i]); }
    }
    let mut o = [0u8; 32]; for i in 0..8 { o[i * 4..i * 4 + 4].copy_from_slice(&st[i].to_be_bytes()); } o
}
fn cs64(d: &[u8], dig: &[u8; 32]) -> (u32, u32) {
    let ka = u32::from_le_bytes([dig[0], dig[1], dig[2], dig[3]]) | 1;
    let kb = u32::from_le_bytes([dig[4], dig[5], dig[6], dig[7]]) | 1;
    let fac = [ka.wrapping_mul(0x82893933), kb.wrapping_mul(0x82893933)];
    let mut terms: Vec<u32> = CS64.iter().enumerate().map(|(i, (c, _))| c.wrapping_mul(fac[i % 2])).collect();
    let mut offs: Vec<u32> = CS64.iter().map(|(_, o)| *o).collect();
    let mut datos = vec![0u8]; datos.extend_from_slice(d);
    while datos.len() % 4 != 0 { datos.push(0); }
    let mut palabras: Vec<u32> = datos.chunks(4).map(|c| u32::from_le_bytes([c[0], c[1], c[2], c[3]])).collect();
    if palabras.len() % 2 == 1 { palabras.push(0); }
    for (i, w) in palabras.iter().enumerate() {
        let mut t = w.wrapping_mul(if i % 2 == 0 { ka } else { kb });
        let mut o = rol16(*w).wrapping_mul(if i % 2 == 0 { 0xEF0569FB } else { 0xC31713DB });
        if i == 0 { t = t.wrapping_add(0xF2F90B1Au32.wrapping_mul(fac[0])); o = o.wrapping_add(0x0B1A0000); }
        terms.push(t); offs.push(o);
    }
    let (mut swap_acc, mut swap_last, mut st, mut acc) = (0u32, 0u32, 0u32, 0u32);
    for i in (0..terms.len()).step_by(2) {
        let (x, y) = (terms[i], terms[i + 1]);
        let q = rol16(offs[i].wrapping_add(x)).wrapping_mul(0x76F50F34);
        swap_acc = swap_acc.wrapping_add(rol16(q).wrapping_mul(0xC3EFEA97).wrapping_add(q));
        let q = rol16(offs[i + 1].wrapping_add(y)).wrapping_mul(0x1881CE3C);
        swap_last = rol16(q).wrapping_mul(0x35BD1EC9).wrapping_add(q);
        swap_acc = swap_acc.wrapping_add(swap_last);
        st = st.wrapping_mul(ka).wrapping_add(x);
        st = rol16(st).wrapping_mul(0xCF98B111);
        st = rol16(st).wrapping_mul(0x87085B9F);
        st = rol16(st).wrapping_mul(0x12CEB96D);
        st = rol16(st).wrapping_mul(0x257E1D83);
        acc = acc.wrapping_add(st);
        let mut t = st.wrapping_mul(kb).wrapping_add(y);
        t = rol16(t).wrapping_mul(0xA27416F5);
        t = rol16(t).wrapping_mul(0xD38396FF);
        st = rol16(rol16(t).wrapping_mul(0x7C932B89)).wrapping_mul(0xBFA49F69);
        acc = acc.wrapping_add(st);
    }
    (swap_last ^ st, swap_acc ^ acc)
}
fn hex(b: &[u8]) -> String { b.iter().map(|x| format!("{x:02X}")).collect() }
/// La firma para un momento dado (segundos Unix). Cambia cada 5 minutos.
pub fn firma(unix: f64) -> String {
    let mut t = unix + 11644473600.0;
    t -= t % 300.0;
    t *= 1e9 / 100.0;
    let d = format!("{t:.0}{TOKEN}");
    let dig = sha(d.as_bytes());
    let (a, b) = cs64(d.as_bytes(), &dig);
    let mut c = a.to_le_bytes().to_vec(); c.extend(b.to_le_bytes());
    format!("{}-{}", hex(&c), hex(&dig))
}

/* ── lo demás del protocolo ── */
static DESFASE: std::sync::Mutex<f64> = std::sync::Mutex::new(0.0);   /* si el reloj de la laptop va mal, se corrige con la hora del servidor */
fn ahora() -> f64 { SystemTime::now().duration_since(UNIX_EPOCH).map(|d| d.as_secs_f64()).unwrap_or(0.0) + *DESFASE.lock().unwrap() }
fn azar_hex() -> String {
    use std::hash::{BuildHasher, Hasher};
    let mut s = String::new();
    for i in 0..2u64 { let mut h = std::collections::hash_map::RandomState::new().build_hasher(); h.write_u64(i ^ ahora().to_bits()); s.push_str(&format!("{:016X}", h.finish())); }
    s
}
/// «Tue Dec 08 2026 01:30:00 GMT+0000 (Coordinated Universal Time)», como lo escribe Edge.
pub fn fecha_js(unix: i64) -> String {
    let dias = unix.div_euclid(86400); let seg = unix.rem_euclid(86400);
    let (y, m, d) = civil(dias);
    const DS: [&str; 7] = ["Thu", "Fri", "Sat", "Sun", "Mon", "Tue", "Wed"];
    const MS: [&str; 12] = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
    format!("{} {} {:02} {} {:02}:{:02}:{:02} GMT+0000 (Coordinated Universal Time)", DS[dias.rem_euclid(7) as usize], MS[(m - 1) as usize], d, y, seg / 3600, seg % 3600 / 60, seg % 60)
}
fn civil(z: i64) -> (i64, i64, i64) {
    let z = z + 719468; let era = z.div_euclid(146097); let doe = z - era * 146097;
    let yoe = (doe - doe / 1460 + doe / 36524 - doe / 146096) / 365; let doy = doe - (365 * yoe + yoe / 4 - yoe / 100);
    let mp = (5 * doy + 2) / 153; let d = doy - (153 * mp + 2) / 5 + 1; let m = if mp < 10 { mp + 3 } else { mp - 9 };
    (yoe + era * 400 + if m <= 2 { 1 } else { 0 }, m, d)
}
/// «Mon, 08 Dec 2026 01:30:00 GMT» (la cabecera Date del servidor) → segundos Unix.
pub fn leer_fecha(s: &str) -> Option<f64> {
    const MS: [&str; 12] = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
    let p: Vec<&str> = s.split_whitespace().collect();
    if p.len() < 5 { return None; }
    let d: i64 = p[1].parse().ok()?; let m = MS.iter().position(|x| *x == p[2])? as i64 + 1; let y: i64 = p[3].parse().ok()?;
    let h: Vec<i64> = p[4].split(':').filter_map(|x| x.parse().ok()).collect(); if h.len() != 3 { return None; }
    let (yy, mm) = if m <= 2 { (y - 1, m + 9) } else { (y, m - 3) };
    let era = yy.div_euclid(400); let yoe = yy - era * 400; let doy = (153 * mm + 2) / 5 + d - 1;
    let dias = era * 146097 + yoe * 365 + yoe / 4 - yoe / 100 + doy - 719468;
    Some((dias * 86400 + h[0] * 3600 + h[1] * 60 + h[2]) as f64)
}
fn escapar(t: &str) -> String { t.replace('&', "&amp;").replace('<', "&lt;").replace('>', "&gt;").replace('"', "&quot;").replace('\'', "&apos;") }
pub fn ssml(voz: &str, texto: &str, ritmo: i32) -> String {
    format!("<speak version='1.0' xmlns='http://www.w3.org/2001/10/synthesis' xml:lang='en-US'><voice name='{voz}'><prosody pitch='+0Hz' rate='{:+}%' volume='+0%'>{}</prosody></voice></speak>", ritmo, escapar(texto))
}

type Ws = tungstenite::WebSocket<native_tls::TlsStream<TcpStream>>;
/// Abre el túnel (directo o por el proxy de HTTPS_PROXY, si lo hay) y el websocket.
fn conectar() -> Result<Ws, tungstenite::Error> {
    let url = format!("wss://speech.platform.bing.com/consumer/speech/synthesize/readaloud/edge/v1?TrustedClientToken={TOKEN}&ConnectionId={}&Sec-MS-GEC={}&Sec-MS-GEC-Version={VERSION}", azar_hex().to_lowercase(), firma(ahora()));
    let host = "speech.platform.bing.com";
    let proxy = std::env::var("HTTPS_PROXY").or_else(|_| std::env::var("https_proxy")).ok().filter(|p| !p.is_empty());
    let tcp = if let Some(p) = proxy {
        let dir = p.trim_start_matches("http://").trim_end_matches('/').to_string();
        let mut s = TcpStream::connect(&dir)?;
        write!(s, "CONNECT {host}:443 HTTP/1.1\r\nHost: {host}:443\r\n\r\n")?;
        let mut buf = [0u8; 1]; let mut r = Vec::new();
        while !r.ends_with(b"\r\n\r\n") { s.read_exact(&mut buf)?; r.push(buf[0]); if r.len() > 8192 { break; } }
        if !String::from_utf8_lossy(&r).contains(" 200") { return Err(tungstenite::Error::Io(std::io::Error::other("el proxy no dejó pasar"))); }
        s
    } else { TcpStream::connect((host, 443))? };
    tcp.set_read_timeout(Some(Duration::from_secs(20)))?;
    tcp.set_write_timeout(Some(Duration::from_secs(20)))?;
    let tls = native_tls::TlsConnector::new().map_err(|e| tungstenite::Error::Io(std::io::Error::other(e.to_string())))?
        .connect(host, tcp).map_err(|e| tungstenite::Error::Io(std::io::Error::other(e.to_string())))?;
    let mut q = url.into_client_request()?;
    let h = q.headers_mut();
    for (k, v) in [("Pragma", "no-cache".to_string()), ("Cache-Control", "no-cache".into()), ("Origin", "chrome-extension://jdiccldimpdaibmpdkjnbmckianbfold".into()),
                   ("User-Agent", AGENTE.into()), ("Accept-Language", "en-US,en;q=0.9".into()), ("Cookie", format!("muid={};", azar_hex()))] {
        h.insert(k, v.parse().unwrap());
    }
    tungstenite::client(q, tls).map(|(w, _)| w).map_err(|e| match e {
        tungstenite::HandshakeError::Failure(e) => e,
        tungstenite::HandshakeError::Interrupted(_) => tungstenite::Error::Io(std::io::Error::other("se cortó el saludo")),
    })
}

/// Habla: regresa el MP3 de `texto` con la voz de Microsoft `voz` (p. ej. «es-MX-JorgeNeural»).
pub fn decir(voz: &str, texto: &str, ritmo: i32) -> Result<Vec<u8>, String> {
    let mut ws = match conectar() {
        Ok(w) => w,
        Err(tungstenite::Error::Http(r)) if r.status() == 403 => {
            /* reloj chueco: se toma la hora del servidor y se intenta una vez más */
            let srv = r.headers().get("date").and_then(|d| d.to_str().ok()).and_then(leer_fecha).ok_or("Microsoft no aceptó la firma (403)")?;
            *DESFASE.lock().unwrap() = srv - (ahora() - *DESFASE.lock().unwrap());
            conectar().map_err(|e| format!("Microsoft no aceptó la firma: {e}"))?
        }
        Err(e) => return Err(format!("No pude conectar con la voz: {e}")),
    };
    let marca = fecha_js(ahora() as i64);
    ws.send(Message::text(format!("X-Timestamp:{marca}\r\nContent-Type:application/json; charset=utf-8\r\nPath:speech.config\r\n\r\n{{\"context\":{{\"synthesis\":{{\"audio\":{{\"metadataoptions\":{{\"sentenceBoundaryEnabled\":\"false\",\"wordBoundaryEnabled\":\"false\"}},\"outputFormat\":\"audio-24khz-48kbitrate-mono-mp3\"}}}}}}}}\r\n"))).map_err(|e| e.to_string())?;
    ws.send(Message::text(format!("X-RequestId:{}\r\nContent-Type:application/ssml+xml\r\nX-Timestamp:{marca}Z\r\nPath:ssml\r\n\r\n{}", azar_hex().to_lowercase(), ssml(voz, texto, ritmo)))).map_err(|e| e.to_string())?;
    let mut mp3 = Vec::new();
    loop {
        match ws.read().map_err(|e| format!("Se cortó la voz: {e}"))? {
            Message::Text(t) => if t.contains("Path:turn.end") { break; },
            Message::Binary(b) => {
                if b.len() < 2 { continue; }
                let hl = u16::from_be_bytes([b[0], b[1]]) as usize;
                if hl + 2 > b.len() { continue; }
                let cab = String::from_utf8_lossy(&b[..hl + 2]);
                if cab.contains("Path:audio") && cab.contains("audio/mpeg") { mp3.extend_from_slice(&b[hl + 2..]); }
            }
            Message::Close(_) => break,
            _ => {}
        }
    }
    let _ = ws.close(None);
    if mp3.is_empty() { return Err("La voz no mandó audio".into()); }
    Ok(mp3)
}

#[cfg(test)]
mod pruebas {
    use super::*;
    #[test]
    fn la_firma_es_la_de_edge_tts() {
        /* sacadas de edge_tts.drm.generate_sec_ms_gec_v2 (edge-tts, dic 2026) */
        assert_eq!(firma(1765000000.0), "B538F7BBB3CD8361-E46801D7149FAB338E06D8EE425515989069F4E177D2D6E7B0E7B586BD9F1D86");
        assert_eq!(firma(1700000000.0), "2CD23A2CA0B2595A-F3C846C370E05F9CC83ACC5F995C5F5D87A4D0F14CE8936A0F902E64099E38A2");
        assert_eq!(firma(1765166400.5), "D2564BAC6A1B6DB7-94F96975C8BCE315E17BCCDAFE0D27EA4C489AD901B6832220821FE3BFEFAAD9");
        assert_eq!(firma(1800000123.25), "99E54519B490BE5C-E162DB0977FBDCB9B86DD8148BF1BCDC3C0303176CE39852A42B415935C20654");
    }
    #[test]
    fn fechas() {
        assert_eq!(fecha_js(1765157400), "Mon Dec 08 2025 01:30:00 GMT+0000 (Coordinated Universal Time)");
        assert_eq!(leer_fecha("Mon, 08 Dec 2025 01:30:00 GMT"), Some(1765157400.0));
        assert!(ssml("es-MX-JorgeNeural", "a < b & \"c\"", 5).contains("a &lt; b &amp; &quot;c&quot;</prosody>"));
        assert!(ssml("x", "hola", -10).contains("rate='-10%'"));
    }
    #[test]
    #[ignore] /* con internet: cargo test -- --ignored jorge_habla */
    fn jorge_habla() {
        let mp3 = decir("es-MX-JorgeNeural", "Qué onda Carlos, soy Matzi con la voz de Jorge.", 0).unwrap();
        assert!(mp3.len() > 5000, "salió muy corto: {}", mp3.len());
        std::fs::write(std::env::temp_dir().join("jorge-rust.mp3"), mp3).unwrap();
    }
}
