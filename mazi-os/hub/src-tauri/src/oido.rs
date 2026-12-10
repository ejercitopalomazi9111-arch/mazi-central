//! «Matzi» sin tocar nada: el reconocedor de voz QUE YA TRAE Windows (System.Speech, sin internet, nada sale de la
//! laptop) escucha sólo esa palabra y avisa por su salida (LISTO, SIN, OIDO).
//!
//! 0.12 (Carlos, 9 dic: «apaga la escucha activa en gaming… y mejora el motor para que no consuma tanto»):
//!   · El oído es un programa chiquito (`oido.cs`, ~33 MB) que el HUB arma una sola vez con el compilador de C# que
//!     trae Windows (.NET 4). Antes era un PowerShell escondido de ~99 MB y 3.5 % de CPU sin hacer nada. Si no se
//!     puede armar, se usa el PowerShell de siempre (`GUION`).
//!   · Con un juego o cualquier cosa en pantalla completa el oído se APAGA solo (0 MB, 0 % de CPU) y Matzi sólo
//!     responde a Ctrl+Alt+Espacio. Al salir del juego vuelve a oír solo.
//!   · «Oído ligero» (centro → Opciones): sin el dictado de Windows. Gasta ~0.5 % de CPU en vez de ~6 %, pero oye
//!     menos. De fábrica va el normal, que es el que ya se probó.
use std::path::PathBuf;
use std::sync::{Arc, Mutex};
use std::sync::atomic::{AtomicBool, Ordering};
pub static OCUPADO: AtomicBool = AtomicBool::new(false);   /* mientras Matzi graba o habla, no se despierta solo */
static HIJO: Mutex<Option<std::process::Child>> = Mutex::new(None);
static VUELTA: std::sync::atomic::AtomicU32 = std::sync::atomic::AtomicU32::new(0);   /* el hilo de un oído viejo ya no avisa */
/// Carlos lo quiere prendido (interruptor del centro). Que esté pausado por un juego no lo cambia.
pub static QUIERE: AtomicBool = AtomicBool::new(false);
pub static LIGERO: AtomicBool = AtomicBool::new(false);
/// Ahorita está apagado porque hay un juego o pantalla completa.
pub static PAUSADO: AtomicBool = AtomicBool::new(false);
type Aviso = Arc<dyn Fn(&str) + Send + Sync>;
static AVISO: Mutex<Option<Aviso>> = Mutex::new(None);
static DIR: Mutex<Option<PathBuf>> = Mutex::new(None);
pub fn poner_dir(d: PathBuf) { *DIR.lock().unwrap() = Some(d); }

/// El oído chiquito, en C#. Se compila al primer uso (y otra vez si este texto cambia).
pub const OIDO_CS: &str = include_str!("oido.cs");

/// El de antes (por si no hay compilador de C#): mismo reconocedor, dentro de un PowerShell.
pub const GUION: &str = r#"
$ErrorActionPreference = 'Stop'
Add-Type -AssemblyName System.Speech
$r = [System.Speech.Recognition.SpeechRecognitionEngine]::InstalledRecognizers() | Where-Object { $_.Culture.Name -like 'es-*' } | Select-Object -First 1
if(-not $r){ [Console]::Out.WriteLine('SIN'); [Console]::Out.Flush(); exit }
$e = New-Object System.Speech.Recognition.SpeechRecognitionEngine($r)
$c = New-Object System.Speech.Recognition.Choices
$nombres = @('Matzi', 'Mazi', 'Masi', 'Massi', 'Matsi', 'Maxi', 'Maci', 'Mati', 'Marci', 'Mashi')
$frases = New-Object System.Collections.Generic.List[string]
foreach($n in $nombres){ $frases.Add($n); foreach($o in @('Oye', 'Ey', 'Hey', 'Oiga', 'Oye tú')){ $frases.Add("$o $n") } }
$c.Add($frases.ToArray())
$gb = New-Object System.Speech.Recognition.GrammarBuilder($c); $gb.Culture = $r.Culture
$g = New-Object System.Speech.Recognition.Grammar($gb); $g.Name = 'matzi'
$e.LoadGrammar($g)
if($env:OIDO_LIGERO -ne '1'){ try { $e.LoadGrammar((New-Object System.Speech.Recognition.DictationGrammar)) } catch {} }
$e.SetInputToDefaultAudioDevice()
[Console]::Out.WriteLine('LISTO'); [Console]::Out.Flush()
while($true){
  $res = $e.Recognize([TimeSpan]::FromSeconds(20))
  if(-not $res){ continue }
  # por la palabra (con confianza media: antes pedía 0.7 y «casi nunca respondía», Carlos 8 dic)
  if($res.Grammar.Name -eq 'matzi' -and $res.Confidence -ge 0.45){ [Console]::Out.WriteLine('OIDO'); [Console]::Out.Flush(); continue }
  # o por el dictado: si escribió «oye maxi…», «ey masi…», también cuenta (sólo con el «oye» delante, para que una plática no la despierte)
  if($res.Text -match '^\s*(oye|ey|hey|oiga)[,\s]+(ma[tcsxz]{1,3}h?i|mazzi|marci|mati)\b'){ [Console]::Out.WriteLine('OIDO'); [Console]::Out.Flush() }
}
"#;

/// Lo que contesta el oído, ya entendido.
#[derive(Debug, PartialEq)]
pub enum Linea { Listo, Sin, Oido, Otra }
pub fn leer(l: &str) -> Linea { match l.trim() { "LISTO" => Linea::Listo, "SIN" => Linea::Sin, "OIDO" => Linea::Oido, _ => Linea::Otra } }

/// Nombre del .exe según el texto del C#: si el texto cambia en otra versión, se arma uno nuevo.
pub fn nombre_exe(fuente: &str) -> String {
    let mut h: u64 = 0xcbf2_9ce4_8422_2325;   /* FNV-1a: estable entre versiones de Rust */
    for b in fuente.bytes() { h ^= b as u64; h = h.wrapping_mul(0x0100_0000_01b3); }
    format!("mazi-oido-{:08x}.exe", h as u32)
}

/// La pausa, aparte de Windows para poder probarla: cada vuelta (1.5 s) ¿hay juego? → qué hacer con el oído.
#[derive(Default)]
pub struct Pausa { pub libre: u32 }
#[derive(Debug, PartialEq)]
pub enum Hacer { Apagar, Prender, Nada }
pub fn decidir(p: &mut Pausa, quiere: bool, pausado: bool, juego: bool) -> Hacer {
    if !quiere { p.libre = 0; return Hacer::Nada; }
    if juego { p.libre = 0; return if pausado { Hacer::Nada } else { Hacer::Apagar }; }
    if !pausado { return Hacer::Nada; }
    p.libre += 1;
    if p.libre >= 3 { p.libre = 0; Hacer::Prender } else { Hacer::Nada }   /* ~4.5 s sin juego: que no prenda y apague en un alt-tab */
}

#[cfg(windows)]
mod win {
    use super::*;
    use std::os::windows::process::CommandExt;
    const SIN_VENTANA_BAJA: u32 = 0x0800_0000 | 0x0000_4000; /* sin ventana, prioridad baja */

    /// El .exe del oído, armado una vez con el csc.exe de .NET 4 (viene en todo Windows 10/11).
    fn exe() -> Option<PathBuf> {
        let dir = DIR.lock().unwrap().clone()?.join("oido");
        let exe = dir.join(nombre_exe(OIDO_CS));
        if exe.exists() { return Some(exe); }
        let win = std::env::var("WINDIR").unwrap_or_else(|_| r"C:\Windows".into());
        let net = ["Framework64", "Framework"].iter().map(|f| PathBuf::from(&win).join(r"Microsoft.NET").join(f).join("v4.0.30319"))
            .find(|p| p.join("csc.exe").exists())?;
        let csc = net.join("csc.exe");
        /* System.Speech no está junto al compilador sino en su carpeta WPF (probado en la laptop de Carlos, 9 dic) */
        let lib = net.join("WPF");
        std::fs::create_dir_all(&dir).ok()?;
        if let Ok(viejos) = std::fs::read_dir(&dir) { for v in viejos.flatten() { let _ = std::fs::remove_file(v.path()); } }   /* sólo los del oído viejo */
        let cs = dir.join("oido.cs");
        std::fs::write(&cs, OIDO_CS).ok()?;
        let ok = std::process::Command::new(csc)
            .args(["/nologo", "/optimize", "/target:exe"])
            .arg(format!("/lib:{}", lib.display())).arg("/reference:System.Speech.dll")
            .arg(format!("/out:{}", exe.display())).arg(&cs)
            .stdout(std::process::Stdio::null()).stderr(std::process::Stdio::null()).creation_flags(SIN_VENTANA_BAJA)
            .status().map(|s| s.success()).unwrap_or(false);
        if ok && exe.exists() { Some(exe) } else { None }
    }

    pub fn arrancar(aviso: Aviso) -> Result<(), String> {
        use std::io::BufRead;
        parar_proceso();
        let ligero = LIGERO.load(Ordering::SeqCst);
        let mut cmd = match exe() {
            Some(e) => { let mut c = std::process::Command::new(e); c.arg(if ligero { "ligero" } else { "preciso" }); c }
            None => {
                let mut c = std::process::Command::new("powershell");
                c.args(["-NoProfile", "-NonInteractive", "-ExecutionPolicy", "Bypass", "-Command", GUION]);
                if ligero { c.env("OIDO_LIGERO", "1"); }
                c
            }
        };
        let mut h = cmd.stdout(std::process::Stdio::piped()).stderr(std::process::Stdio::null()).stdin(std::process::Stdio::null())
            .creation_flags(SIN_VENTANA_BAJA)
            .spawn().map_err(|e| format!("No pude prender el oído: {e}"))?;
        let salida = h.stdout.take().ok_or("sin salida")?;
        let mia = VUELTA.fetch_add(1, Ordering::SeqCst) + 1;
        *HIJO.lock().unwrap() = Some(h);
        std::thread::spawn(move || {
            for l in std::io::BufReader::new(salida).lines().map_while(Result::ok) {
                if VUELTA.load(Ordering::SeqCst) != mia { return; }
                match leer(&l) {
                    Linea::Listo => aviso("listo"),
                    Linea::Sin => aviso("sin"),
                    Linea::Oido => if !OCUPADO.load(Ordering::SeqCst) { aviso("oido") },
                    Linea::Otra => {}
                }
            }
            if VUELTA.load(Ordering::SeqCst) == mia { aviso("apagado"); }
        });
        Ok(())
    }
}

fn parar_proceso() {
    VUELTA.fetch_add(1, Ordering::SeqCst);
    if let Some(mut h) = HIJO.lock().unwrap().take() { let _ = h.kill(); let _ = h.wait(); }
}

/// Prender (o cambiar a ligero/normal) el oído. Si ahorita hay un juego, queda listo y prende al salir.
pub fn prender(ligero: bool, aviso: impl Fn(&str) + Send + Sync + 'static) -> Result<(), String> {
    let aviso: Aviso = Arc::new(aviso);
    *AVISO.lock().unwrap() = Some(aviso.clone());
    LIGERO.store(ligero, Ordering::SeqCst);
    QUIERE.store(true, Ordering::SeqCst);
    if PAUSADO.load(Ordering::SeqCst) { parar_proceso(); aviso("pausa"); return Ok(()); }
    #[cfg(windows)] { win::arrancar(aviso) }
    #[cfg(not(windows))] { let _ = aviso; Err("sólo en Windows".into()) }
}

pub fn apagar() { QUIERE.store(false, Ordering::SeqCst); parar_proceso(); }

/// El vigilante de juegos: cada 1.5 s mira si hay juego o pantalla completa y apaga o vuelve a prender el oído.
/// Cuesta casi nada: una mirada a la ventana de enfrente y, si cambia algo, mata o arranca el proceso.
pub fn vigilar(hay_juego: impl Fn() -> bool + Send + 'static) {
    std::thread::spawn(move || {
        let mut p = Pausa::default();
        loop {
            std::thread::sleep(std::time::Duration::from_millis(1500));
            let quiere = QUIERE.load(Ordering::SeqCst);
            match decidir(&mut p, quiere, PAUSADO.load(Ordering::SeqCst), quiere && hay_juego()) {
                Hacer::Apagar => {
                    PAUSADO.store(true, Ordering::SeqCst); parar_proceso();
                    if let Some(a) = AVISO.lock().unwrap().clone() { a("pausa"); }
                }
                Hacer::Prender => {
                    PAUSADO.store(false, Ordering::SeqCst);
                    #[cfg(windows)]
                    if let Some(a) = AVISO.lock().unwrap().clone() { let _ = win::arrancar(a); }
                }
                Hacer::Nada => if !quiere { PAUSADO.store(false, Ordering::SeqCst); },
            }
        }
    });
}

#[cfg(test)]
mod pruebas {
    use super::*;
    #[test]
    fn entiende_al_oido() {
        assert_eq!(leer("LISTO\r"), Linea::Listo);
        assert_eq!(leer("OIDO"), Linea::Oido);
        assert_eq!(leer("SIN"), Linea::Sin);
        assert_eq!(leer("# matzi 0.6 Oye Matsi"), Linea::Otra, "lo de depurar no despierta");
        assert_eq!(leer("Exception calling…"), Linea::Otra);
    }
    #[test]
    fn los_dos_oidos_oyen_igual() {
        for f in [GUION, OIDO_CS] {
            for n in ["Masi", "Maxi", "Matsi", "Matzi", "Oye"] { assert!(f.contains(n), "falta {n}"); }
            assert!(f.contains("0.45"), "con confianza media");
            assert!(f.contains("(oye|ey|hey|oiga)[,\\s]+(ma[tcsxz]{1,3}h?i|mazzi|marci|mati)\\b"), "«oye maxi…» por el dictado");
            assert!(f.contains("LISTO") && f.contains("SIN") && f.contains("OIDO"));
        }
        assert!(OIDO_CS.contains("\"ligero\"") && OIDO_CS.contains("DictationGrammar"), "ligero = sin dictado");
        assert!(GUION.contains("OIDO_LIGERO"));
    }
    #[test]
    fn exe_nuevo_si_cambia_el_codigo() {
        assert_eq!(nombre_exe("a"), nombre_exe("a"));
        assert_ne!(nombre_exe("a"), nombre_exe("b"));
        assert!(nombre_exe(OIDO_CS).starts_with("mazi-oido-") && nombre_exe(OIDO_CS).ends_with(".exe"));
    }
    #[test]
    fn se_calla_con_juegos() {
        let mut p = Pausa::default();
        assert_eq!(decidir(&mut p, true, false, true), Hacer::Apagar, "entra el juego: se apaga");
        assert_eq!(decidir(&mut p, true, true, true), Hacer::Nada, "y se queda apagado mientras dure");
        assert_eq!(decidir(&mut p, true, true, false), Hacer::Nada, "un alt-tab no lo prende");
        assert_eq!(decidir(&mut p, true, true, true), Hacer::Nada);
        assert_eq!(decidir(&mut p, true, true, false), Hacer::Nada);
        assert_eq!(decidir(&mut p, true, true, false), Hacer::Nada);
        assert_eq!(decidir(&mut p, true, true, false), Hacer::Prender, "salió del juego unos segundos: vuelve a oír");
        assert_eq!(decidir(&mut p, true, false, false), Hacer::Nada);
        assert_eq!(decidir(&mut p, false, false, true), Hacer::Nada, "si Carlos lo apagó, el juego no lo toca");
    }
}
