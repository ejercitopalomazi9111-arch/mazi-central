//! Las apps instaladas: los accesos directos del menú Inicio (de todos y del usuario).
use std::path::{Path, PathBuf};

#[derive(serde::Serialize, Clone)]
pub struct App { pub nombre: String, pub ruta: String }

fn juntar(dir: &Path, prof: u8, out: &mut Vec<App>) {
    let Ok(rd) = std::fs::read_dir(dir) else { return };
    for e in rd.flatten() {
        let p = e.path();
        if p.is_dir() { if prof > 0 { juntar(&p, prof - 1, out); } continue; }
        let ext = p.extension().and_then(|x| x.to_str()).unwrap_or("").to_ascii_lowercase();
        if ext != "lnk" && ext != "url" { continue; }
        let nombre = p.file_stem().and_then(|x| x.to_str()).unwrap_or("").to_string();
        let bajo = nombre.to_lowercase();
        if nombre.is_empty() || ["uninstall", "desinstalar", "readme", "léame", "leame", "help", "ayuda"].iter().any(|m| bajo.contains(m)) { continue; }
        out.push(App { nombre, ruta: p.to_string_lossy().to_string() });
    }
}

pub fn lista() -> Vec<App> {
    let mut dirs: Vec<PathBuf> = vec![];
    if let Ok(pd) = std::env::var("ProgramData") { dirs.push(Path::new(&pd).join(r"Microsoft\Windows\Start Menu\Programs")); }
    if let Ok(ad) = std::env::var("APPDATA") { dirs.push(Path::new(&ad).join(r"Microsoft\Windows\Start Menu\Programs")); }
    let mut out = vec![];
    for d in dirs { juntar(&d, 3, &mut out); }
    out.sort_by(|a, b| a.nombre.to_lowercase().cmp(&b.nombre.to_lowercase()));
    out.dedup_by(|a, b| a.nombre.eq_ignore_ascii_case(&b.nombre));
    out
}

/// Saca el .exe de la orden «abrir» de un navegador, p. ej. `"C:\...\brave.exe" --single-argument %1`.
fn exe_de_orden(orden: &str) -> Option<String> {
    let o = orden.trim();
    let exe = if let Some(r) = o.strip_prefix('"') { r.split('"').next()? } else { o.split(' ').next()? };
    if exe.is_empty() { None } else { Some(exe.to_string()) }
}

/// Los navegadores que entienden `--app=` (todos los de Chromium). Con Firefox se abre normal.
fn entiende_app(exe: &str) -> bool {
    let n = exe.rsplit(|c: char| c == '\\' || c == '/').next().unwrap_or("").to_lowercase();
    ["brave.exe", "chrome.exe", "msedge.exe", "vivaldi.exe", "opera.exe", "chromium.exe"].contains(&n.as_str())
}

#[cfg(test)]
#[test]
fn navegador_de_la_orden() {
    let b = exe_de_orden("\"C:\\Program Files\\BraveSoftware\\Brave-Browser\\Application\\brave.exe\" --single-argument %1").unwrap();
    assert_eq!(b, "C:\\Program Files\\BraveSoftware\\Brave-Browser\\Application\\brave.exe");
    assert!(entiende_app(&b));
    assert!(!entiende_app("C:\\Program Files\\Mozilla Firefox\\firefox.exe"));
    assert_eq!(exe_de_orden("C:\\x\\msedge.exe %1").as_deref(), Some("C:\\x\\msedge.exe"));
    assert_eq!(exe_de_orden(""), None);
}

/// Lee un texto del registro con `reg query` (sin ventana de consola). `valor` None = el predeterminado.
#[cfg(windows)]
pub(crate) fn reg(clave: &str, valor: Option<&str>) -> Option<String> {
    use std::os::windows::process::CommandExt;
    let mut c = std::process::Command::new("reg");
    c.args(["query", clave]);
    match valor { Some(v) => { c.args(["/v", v]); } None => { c.arg("/ve"); } }
    let out = c.creation_flags(0x0800_0000).output().ok()?;
    let txt = String::from_utf8_lossy(&out.stdout).to_string();
    txt.lines().find_map(|l| l.split_once("REG_SZ").or_else(|| l.split_once("REG_EXPAND_SZ")).map(|(_, v)| v.trim().to_string()))
}

/// Abre una página como APP (Carlos, 10 dic: «que el botón de Puente VR no abra una web sino la app»): ventana propia,
/// sin pestañas ni barra de direcciones, con TU navegador predeterminado (así conserva lo que guardaste en él, como
/// los botones del Deck). Si tu navegador no es de Chromium, con Edge; y si tampoco se puede, se abre normal.
pub fn abrir_como_app(url: &str) -> Result<(), String> {
    #[cfg(windows)]
    {
        use std::os::windows::process::CommandExt;
        let pred = reg(r"HKCU\Software\Microsoft\Windows\Shell\Associations\UrlAssociations\https\UserChoice", Some("ProgId"))
            .and_then(|p| reg(&format!(r"HKCR\{p}\shell\open\command"), None))
            .and_then(|o| exe_de_orden(&o));
        let edge = r"C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe".to_string();
        let exe = pred.filter(|e| entiende_app(e) && std::path::Path::new(e).exists())
            .or_else(|| if std::path::Path::new(&edge).exists() { Some(edge) } else { None });
        if let Some(exe) = exe {
            if std::process::Command::new(exe).arg(format!("--app={url}")).creation_flags(0x0800_0000).spawn().is_ok() { return Ok(()); }
        }
    }
    abrir(url)
}

/// Abre una ruta, un enlace (https:, steam:, ms-settings:) o un programa, como si se le diera doble clic.
pub fn abrir(objetivo: &str) -> Result<(), String> {
    #[cfg(windows)]
    {
        use std::os::windows::process::CommandExt;
        std::process::Command::new("cmd").args(["/C", "start", "", objetivo]).creation_flags(0x0800_0000)
            .spawn().map(|_| ()).map_err(|e| e.to_string())
    }
    #[cfg(not(windows))]
    { let _ = objetivo; Err("sólo en Windows".into()) }
}
