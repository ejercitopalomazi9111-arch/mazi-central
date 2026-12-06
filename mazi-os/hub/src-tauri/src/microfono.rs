//! El oído de Matzi: graba el micrófono de la laptop (WASAPI, con cpal) hasta que hablas y te callas, y lo entrega en
//! WAV de 16 kHz para que la IA lo oiga. Se graba desde Rust y no desde la página para que no salga el permiso del
//! navegador (en una barra de 48 px se ve cortado) y para que funcione con la barra escondida.
use std::sync::atomic::{AtomicBool, Ordering};
pub static GRABANDO: AtomicBool = AtomicBool::new(false);
pub static PARAR: AtomicBool = AtomicBool::new(false);

/// Cuándo se acaba la grabación, aparte del micrófono para poder probarla.
/// `rms` de cada tramo de 50 ms → Some(true) termina con voz, Some(false) termina sin voz, None sigue.
pub struct Corte { pub piso: f32, pub hablo: bool, pub callado_ms: u32, pub total_ms: u32 }
impl Corte {
    pub fn nuevo() -> Self { Corte { piso: 0.0, hablo: false, callado_ms: 0, total_ms: 0 } }
    pub fn paso(&mut self, rms: f32) -> Option<bool> {
        self.total_ms += 50;
        if self.total_ms <= 300 { self.piso = self.piso.max(rms); return None; }   /* el ruido del cuarto, los primeros 0.3 s */
        let umbral = (self.piso * 2.5).max(0.012);
        if rms > umbral { self.hablo = true; self.callado_ms = 0; } else if self.hablo { self.callado_ms += 50; }
        if self.hablo && self.callado_ms >= 1300 { return Some(true); }          /* te callaste 1.3 s */
        if !self.hablo && self.total_ms >= 6000 { return Some(false); }         /* 6 s y nada */
        if self.total_ms >= 15000 { return Some(self.hablo); }                   /* tope: 15 s */
        None
    }
}

/// WAV PCM 16 bits mono.
pub fn wav(muestras: &[f32], tasa: u32) -> Vec<u8> {
    let datos = (muestras.len() * 2) as u32;
    let mut v = Vec::with_capacity(44 + datos as usize);
    v.extend_from_slice(b"RIFF"); v.extend_from_slice(&(36 + datos).to_le_bytes()); v.extend_from_slice(b"WAVEfmt ");
    v.extend_from_slice(&16u32.to_le_bytes()); v.extend_from_slice(&1u16.to_le_bytes()); v.extend_from_slice(&1u16.to_le_bytes());
    v.extend_from_slice(&tasa.to_le_bytes()); v.extend_from_slice(&(tasa * 2).to_le_bytes()); v.extend_from_slice(&2u16.to_le_bytes());
    v.extend_from_slice(&16u16.to_le_bytes()); v.extend_from_slice(b"data"); v.extend_from_slice(&datos.to_le_bytes());
    for m in muestras { v.extend_from_slice(&((m.clamp(-1.0, 1.0) * 32767.0) as i16).to_le_bytes()); }
    v
}

/// De la tasa del micrófono a 16 kHz (promediando, para que no suene a lata).
pub fn a16k(m: &[f32], tasa: u32) -> Vec<f32> {
    if tasa == 16000 || m.is_empty() { return m.to_vec(); }
    let paso = tasa as f64 / 16000.0;
    let n = (m.len() as f64 / paso) as usize;
    (0..n).map(|i| { let a = (i as f64 * paso) as usize; let b = (((i + 1) as f64 * paso) as usize).min(m.len()).max(a + 1);
        m[a..b].iter().sum::<f32>() / (b - a) as f32 }).collect()
}

#[cfg(windows)]
pub fn escuchar(nivel: impl Fn(f32)) -> Result<String, String> {
    use base64::Engine;
    use cpal::traits::{DeviceTrait, HostTrait, StreamTrait};
    use std::sync::{Arc, Mutex};
    if GRABANDO.swap(true, Ordering::SeqCst) { return Err("Ya estoy escuchando.".into()); }
    PARAR.store(false, Ordering::SeqCst);
    let res = (|| {
        let dev = cpal::default_host().default_input_device().ok_or("No encontré micrófono.")?;
        let cfg = dev.default_input_config().map_err(|e| format!("El micrófono no contestó: {e}"))?;
        let canales = cfg.channels() as usize; let tasa = cfg.sample_rate().0;
        let buf: Arc<Mutex<Vec<f32>>> = Arc::new(Mutex::new(Vec::new()));
        let err = |e| eprintln!("micrófono: {e}");
        macro_rules! flujo { ($t:ty, $f:expr) => {{ let b = buf.clone();
            dev.build_input_stream(&cfg.clone().into(), move |d: &[$t], _: &_| {
                let mut v = b.lock().unwrap();
                for c in d.chunks(canales) { v.push(c.iter().map(|x| $f(*x)).sum::<f32>() / canales as f32); }
            }, err, None) }} }
        let s = match cfg.sample_format() {
            cpal::SampleFormat::F32 => flujo!(f32, |x: f32| x),
            cpal::SampleFormat::I16 => flujo!(i16, |x: i16| x as f32 / 32768.0),
            cpal::SampleFormat::U16 => flujo!(u16, |x: u16| (x as f32 - 32768.0) / 32768.0),
            f => return Err(format!("Formato de micrófono raro: {f:?}")),
        }.map_err(|e| format!("No pude abrir el micrófono: {e}"))?;
        s.play().map_err(|e| format!("No pude abrir el micrófono: {e}"))?;
        let mut corte = Corte::nuevo(); let mut leido = 0usize;
        let hablo = loop {
            std::thread::sleep(std::time::Duration::from_millis(50));
            if PARAR.load(Ordering::SeqCst) { break corte.hablo || corte.total_ms > 800; }
            let v = buf.lock().unwrap();
            let nuevo = &v[leido.min(v.len())..]; leido = v.len();
            let rms = if nuevo.is_empty() { 0.0 } else { (nuevo.iter().map(|x| x * x).sum::<f32>() / nuevo.len() as f32).sqrt() };
            drop(v);
            nivel((rms * 6.0).min(1.0));
            if let Some(h) = corte.paso(rms) { break h; }
        };
        drop(s);
        if !hablo { return Err("No te oí. Habla un poco más fuerte o más cerca.".into()); }
        let m = buf.lock().unwrap().clone();
        Ok(base64::engine::general_purpose::STANDARD.encode(wav(&a16k(&m, tasa), 16000)))
    })();
    GRABANDO.store(false, Ordering::SeqCst);
    nivel(0.0);
    res
}
#[cfg(not(windows))]
pub fn escuchar(_: impl Fn(f32)) -> Result<String, String> { Err("sólo en Windows".into()) }

#[cfg(test)]
mod pruebas {
    use super::*;
    #[test]
    fn corta_cuando_te_callas() {
        let mut c = Corte::nuevo();
        for _ in 0..6 { assert_eq!(c.paso(0.004), None); }            /* el cuarto */
        for _ in 0..20 { assert_eq!(c.paso(0.08), None); }            /* hablas 1 s */
        for _ in 0..10 { assert_eq!(c.paso(0.004), None); }           /* respiras medio segundo: sigue */
        for _ in 0..10 { assert_eq!(c.paso(0.08), None); }
        let mut fin = None; for _ in 0..30 { fin = c.paso(0.004); if fin.is_some() { break; } }
        assert_eq!(fin, Some(true), "a los 1.3 s callado se acaba, con voz");
        let mut c = Corte::nuevo(); let mut fin = None;
        for _ in 0..200 { fin = c.paso(0.004); if fin.is_some() { break; } }
        assert_eq!(fin, Some(false), "si no dices nada, a los 6 s se rinde");
        assert!(c.total_ms <= 6000);
    }
    #[test]
    fn wav_bien_formado() {
        let w = wav(&a16k(&vec![0.5f32; 48000], 48000), 16000);
        assert_eq!(&w[..4], b"RIFF"); assert_eq!(&w[8..12], b"WAVE");
        assert_eq!(w.len(), 44 + 16000 * 2, "1 s a 48 kHz → 1 s a 16 kHz");
        assert_eq!(i16::from_le_bytes([w[44], w[45]]), 16383);
    }
}
