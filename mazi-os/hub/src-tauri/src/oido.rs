//! «Matzi» sin tocar nada: el reconocedor de voz QUE YA TRAE Windows (System.Speech, sin internet, nada sale de la
//! laptop) escucha sólo esa palabra. Se corre en un PowerShell escondido y avisa por su salida. Junto a la palabra se
//! carga el dictado en español: así lo que dices en una plática normal cae en el dictado y no despierta a Matzi.
//! Si Windows no tiene el reconocedor en español, lo dice («SIN») y la barra explica cómo ponerlo.
use std::sync::Mutex;
use std::sync::atomic::{AtomicBool, Ordering};
pub static OCUPADO: AtomicBool = AtomicBool::new(false);   /* mientras Matzi graba o habla, no se despierta solo */
static HIJO: Mutex<Option<std::process::Child>> = Mutex::new(None);
static VUELTA: std::sync::atomic::AtomicU32 = std::sync::atomic::AtomicU32::new(0);   /* el hilo de un oído viejo ya no avisa */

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
try { $e.LoadGrammar((New-Object System.Speech.Recognition.DictationGrammar)) } catch {}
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

/// Lo que contesta el PowerShell, ya entendido.
#[derive(Debug, PartialEq)]
pub enum Linea { Listo, Sin, Oido, Otra }
pub fn leer(l: &str) -> Linea { match l.trim() { "LISTO" => Linea::Listo, "SIN" => Linea::Sin, "OIDO" => Linea::Oido, _ => Linea::Otra } }

#[cfg(windows)]
pub fn prender(al_oir: impl Fn(&str) + Send + 'static) -> Result<(), String> {
    use std::io::BufRead;
    use std::os::windows::process::CommandExt;
    apagar();
    let mut h = std::process::Command::new("powershell")
        .args(["-NoProfile", "-NonInteractive", "-ExecutionPolicy", "Bypass", "-Command", GUION])
        .stdout(std::process::Stdio::piped()).stderr(std::process::Stdio::null()).stdin(std::process::Stdio::null())
        .creation_flags(0x0800_0000 | 0x0000_4000) /* sin ventana, prioridad baja */
        .spawn().map_err(|e| format!("No pude prender el oído: {e}"))?;
    let salida = h.stdout.take().ok_or("sin salida")?;
    let mia = VUELTA.fetch_add(1, Ordering::SeqCst) + 1;
    *HIJO.lock().unwrap() = Some(h);
    std::thread::spawn(move || {
        for l in std::io::BufReader::new(salida).lines().map_while(Result::ok) {
            if VUELTA.load(Ordering::SeqCst) != mia { return; }
            match leer(&l) {
                Linea::Listo => al_oir("listo"),
                Linea::Sin => al_oir("sin"),
                Linea::Oido => if !OCUPADO.load(Ordering::SeqCst) { al_oir("oido") },
                Linea::Otra => {}
            }
        }
        if VUELTA.load(Ordering::SeqCst) == mia { al_oir("apagado"); }
    });
    Ok(())
}
#[cfg(not(windows))]
pub fn prender(_: impl Fn(&str) + Send + 'static) -> Result<(), String> { Err("sólo en Windows".into()) }

pub fn apagar() {
    VUELTA.fetch_add(1, Ordering::SeqCst); if let Some(mut h) = HIJO.lock().unwrap().take() { let _ = h.kill(); let _ = h.wait(); } }

#[cfg(test)]
mod pruebas {
    use super::*;
    #[test]
    fn entiende_al_powershell() {
        assert_eq!(leer("LISTO\r"), Linea::Listo);
        assert_eq!(leer("OIDO"), Linea::Oido);
        assert_eq!(leer("SIN"), Linea::Sin);
        assert_eq!(leer("Exception calling…"), Linea::Otra);
        assert!(GUION.contains("$res.Grammar.Name -eq 'matzi'"), "la palabra despierta");
        for n in ["'Masi'", "'Maxi'", "'Matsi'", "'Matzi'", "'Oye'"] { assert!(GUION.contains(n), "falta {n}"); }
        assert!(GUION.contains("Confidence -ge 0.45"), "con confianza media");
    }
}
