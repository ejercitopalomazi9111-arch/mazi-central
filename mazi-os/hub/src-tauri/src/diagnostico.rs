//! DIAGNÓSTICO DESDE EL TELÉFONO (Carlos, 9 dic, después de cuatro pantallazos en una noche: «quiero que el Puente
//! también me dé diagnósticos de la compu desde el teléfono»). Todo lo pide el teléfono por el Puente:
//!   {t:"diag_vivo"}           → CPU, RAM, disco, red, batería y lo que más gasta ahorita
//!   {t:"diag_cerrar", nombre} → cierra ese programa (todas sus ventanas). Nunca el sistema, el antivirus ni MAZI
//!   {t:"diag_bitacora"}       → los últimos pantallazos, apagones y cuelgues de video, en palabras de persona
//!   {t:"diag_avisos"}         → lo grave que pasó y el teléfono no ha visto (pantallazo, cuelgue de video, RAM llena)
//!   {t:"diag_visto", hasta}   → ya los vio: no se vuelven a avisar (ni después de reiniciar)
//!   {t:"diag_doctor"}         → el chequeo de un toque: Bluetooth, controladores, espacio, Defender, apagones…
//!   {t:"diag_arreglar", id}   → lo que el Doctor te preguntó y dijiste que sí
//! Reglas de Carlos: sólo leer y acciones seguras; cerrar un programa sí, borrar o desinstalar NO sin preguntar;
//! nada de llaves; que gaste poco: nada corre si el teléfono no está mirando (salvo el vigilante de avisos: lee un
//! archivo y la RAM cada 20 s).
use std::path::PathBuf;
use std::sync::Mutex;
use std::sync::atomic::{AtomicU64, Ordering};
use serde_json::{json, Value};

/* ─────────────────────────── la bitácora (la arma la tarea «Grupo Mazi\Bitacora de errores») ─────────────────────────── */

/// `%USERPROFILE%\GrupoMazi\Bitacora errores\errores.log`: una línea por falla, «2026-12-09 20:28:03 | Proveedor Id | mensaje».
pub fn archivo_bitacora() -> PathBuf {
    let casa = std::env::var("USERPROFILE").unwrap_or_else(|_| r"C:\Users\Public".into());
    PathBuf::from(casa).join("GrupoMazi").join("Bitacora errores").join("errores.log")
}

#[derive(Debug, Clone, PartialEq, serde::Serialize)]
pub struct Entrada { pub hora: String, pub que: String, pub codigo: String, pub grave: bool, pub tipo: &'static str }

/// Lo que quiere decir cada código de pantallazo, para una persona.
pub fn pantallazo(codigo: u32) -> &'static str {
    match codigo {
        0x0A => "un controlador tocó memoria que no debía",
        0x1E => "un controlador o programa del sistema falló",
        0x1A => "falla de la memoria RAM",
        0x3B => "un servicio del sistema falló",
        0x50 => "se leyó memoria que no existe (RAM o controlador)",
        0x7E => "un controlador falló",
        0x9F => "un controlador no despertó bien",
        0xD1 => "un controlador tocó memoria que no debía",
        0xEF => "se cayó un proceso vital de Windows",
        0x116 | 0x117 | 0x119 => "la tarjeta de video dejó de responder",
        0x124 => "error de hardware (procesador, RAM o calor)",
        0x133 => "un controlador se quedó trabado",
        0x139 => "Windows detectó datos dañados",
        0x154 => "falla al leer el disco",
        _ => "error del sistema",
    }
}

/// Una línea de la bitácora → algo que se entiende. `None` si es ruido (avisos que no dicen nada nuevo).
pub fn entender(linea: &str) -> Option<Entrada> {
    let mut partes = linea.splitn(3, " | ");
    let hora = partes.next()?.trim().trim_start_matches('\u{feff}').to_string();
    let fuente = partes.next()?.trim().to_string();
    let msg = partes.next().unwrap_or("").trim().to_string();
    if hora.len() < 16 { return None; }
    let id: u32 = fuente.rsplit(' ').next()?.parse().ok()?;
    let prov = fuente.to_lowercase();
    let e = |que: String, codigo: String, grave: bool, tipo: &'static str| Some(Entrada { hora: hora.clone(), que, codigo, grave, tipo });
    if prov.contains("wer-systemerrorreporting") && id == 1001 {
        let c = msg.split("0x").nth(1).map(|x| x.chars().take_while(|c| c.is_ascii_hexdigit()).collect::<String>()).unwrap_or_default();
        let n = u32::from_str_radix(&c, 16).unwrap_or(0);
        return e(format!("Pantallazo azul: {}", pantallazo(n)), format!("0x{:X}", n), true, "pantallazo");
    }
    if prov.contains("kernel-power") && id == 41 { return e("Se apagó de golpe (se trabó o se fue la luz)".into(), "41".into(), true, "apagon"); }
    if id == 6008 { return None; }   /* repite el 41 con otras palabras */
    if prov.contains("display") && id == 4101 { return e("La tarjeta de video se colgó (se recuperó sola)".into(), "4101".into(), true, "video"); }
    if prov.contains("whea") { return e("Error de hardware (procesador, memoria o calor)".into(), format!("WHEA {id}"), true, "hardware"); }
    if prov.contains("volmgr") && id == 161 { return e("No se pudo guardar el volcado del pantallazo".into(), "161".into(), false, "volcado"); }
    if prov.contains("wer-systemerrorreporting") { return None; }
    if prov.contains("memorydiagnostics") { return e("Se programó la prueba de memoria".into(), id.to_string(), false, "info"); }
    if id == 1000 || id == 1002 {
        let app = msg.split(": ").nth(1).and_then(|x| x.split([',', ' ']).next()).unwrap_or("un programa").to_string();
        return e(if id == 1000 { format!("Se cerró de golpe: {app}") } else { format!("Se colgó: {app}") }, id.to_string(), false, "programa");
    }
    e(format!("Error de Windows ({})", fuente.split(' ').next().unwrap_or("").trim_start_matches("Microsoft-Windows-")), id.to_string(), false, "otro")
}

/// Las últimas `n` entradas, la más nueva primero.
pub fn bitacora(texto: &str, n: usize) -> Vec<Entrada> {
    let mut v: Vec<Entrada> = texto.lines().filter_map(entender).collect();
    v.reverse(); v.truncate(n); v
}
fn leer_bitacora() -> String {
    std::fs::read(archivo_bitacora()).map(|b| String::from_utf8_lossy(&b).into_owned()).unwrap_or_default()
}

/* ─────────────────────────── en vivo ─────────────────────────── */

struct Red { nets: sysinfo::Networks, cuando: std::time::Instant }
static RED: Mutex<Option<Red>> = Mutex::new(None);

/// Lo que se pueden cerrar desde el teléfono: todo menos el sistema, el antivirus, el escritorio, el sonido y MAZI.
pub fn se_puede_cerrar(nombre: &str) -> bool {
    let n = nombre.to_lowercase();
    !n.is_empty() && !crate::limpiar::INTOCABLES.contains(&n.as_str())
        && !["registry", "memory compression", "idle", "system idle process", "conhost.exe", "ctfmon.exe", "msedgewebview2.exe",
             "taskhostw.exe", "runtimebroker.exe", "searchindexer.exe", "spoolsv.exe", "nissrv.exe", "lsaiso.exe"].contains(&n.as_str())
}

pub fn vivo(e: &crate::sistema::Estado) -> Value {
    use sysinfo::{Disks, ProcessesToUpdate};
    let l = crate::sistema::leer(e);
    let gb = |b: u64| (b as f64 / 1_073_741_824.0 * 10.0).round() / 10.0;
    /* el disco de Windows */
    let sistema = std::env::var("SystemDrive").unwrap_or_else(|_| "C:".into()).to_uppercase();
    let disco = Disks::new_with_refreshed_list().list().iter()
        .find(|d| d.mount_point().to_string_lossy().to_uppercase().starts_with(&sistema))
        .map(|d| json!({ "libre_gb": gb(d.available_space()), "total_gb": gb(d.total_space()),
                         "uso": if d.total_space() > 0 { 100 - (d.available_space() * 100 / d.total_space()) } else { 0 } }));
    /* la red: lo que pasó desde la vez anterior, en KB por segundo */
    let red = {
        let mut g = RED.lock().unwrap();
        match g.as_mut() {
            None => { *g = Some(Red { nets: sysinfo::Networks::new_with_refreshed_list(), cuando: std::time::Instant::now() }); json!(null) }
            Some(r) => {
                r.nets.refresh(true);
                let s = r.cuando.elapsed().as_secs_f64().max(0.2); r.cuando = std::time::Instant::now();
                let (mut baja, mut sube) = (0u64, 0u64);
                for n in r.nets.list().values() { baja += n.received(); sube += n.transmitted(); }
                json!({ "baja_kbs": (baja as f64 / 1024.0 / s).round(), "sube_kbs": (sube as f64 / 1024.0 / s).round() })
            }
        }
    };
    /* lo que más gasta, sumando los procesos del mismo programa */
    let mut s = e.sys.lock().unwrap();
    s.refresh_processes(ProcessesToUpdate::All, true);
    let nucleos = s.cpus().len().max(1) as f32;
    let mut por: std::collections::HashMap<String, (u64, f32, u32)> = Default::default();
    for p in s.processes().values() {
        let n = p.name().to_string_lossy().to_string();
        let x = por.entry(n).or_default(); x.0 += p.memory(); x.1 += p.cpu_usage(); x.2 += 1;
    }
    drop(s);
    let mut v: Vec<_> = por.into_iter().collect();
    /* ordena por lo que más pesa: la RAM, pero un programa que se come el procesador sube a la lista */
    v.sort_by(|a, b| { let pa = a.1 .0 as f64 / 1_048_576.0 + a.1 .1 as f64 * 40.0; let pb = b.1 .0 as f64 / 1_048_576.0 + b.1 .1 as f64 * 40.0; pb.total_cmp(&pa) });
    let top: Vec<Value> = v.iter().filter(|(n, _)| n.to_lowercase() != "system idle process" && n.to_lowercase() != "idle").take(8)
        .map(|(n, (m, c, k))| json!({ "nombre": n, "mb": m / 1_048_576, "cpu": ((c / nucleos) * 10.0).round() / 10.0, "procesos": k, "cerrar": se_puede_cerrar(n) }))
        .collect();
    json!({ "t": "diag_vivo", "cpu": l.cpu.round(), "ram": l.ram.round(), "ram_usada_gb": (l.ram_usada_gb * 10.0).round() / 10.0,
            "ram_total_gb": (l.ram_total_gb * 10.0).round() / 10.0, "bat": l.bateria, "carga": l.cargando, "disco": disco, "red": red,
            /* los sensores que trae Windows en esta laptop marcan 28 °C fijos: no es el procesador, y no se inventa */
            "temp": null, "top": top })
}

/// Cierra todas las ventanas/procesos de ese programa. No cierra lo intocable.
pub fn cerrar(e: &crate::sistema::Estado, nombre: &str) -> Value {
    use sysinfo::ProcessesToUpdate;
    if !se_puede_cerrar(nombre) { return json!({ "t": "diag_cerrar", "nombre": nombre, "bien": false, "error": "Ese no se cierra: es del sistema, del antivirus o de MAZI." }); }
    let mut s = e.sys.lock().unwrap();
    s.refresh_processes(ProcessesToUpdate::All, true);
    let mio = std::process::id();
    let mut n = 0;
    for p in s.processes().values() {
        if p.pid().as_u32() != mio && p.name().to_string_lossy().eq_ignore_ascii_case(nombre) && p.kill() { n += 1; }
    }
    json!({ "t": "diag_cerrar", "nombre": nombre, "bien": n > 0, "cerrados": n, "error": if n == 0 { "No pude cerrarlo (ya estaba cerrado o Windows no dejó)." } else { "" } })
}

/* ─────────────────────────── avisos graves ─────────────────────────── */

#[derive(Debug, Clone, PartialEq, serde::Serialize)]
pub struct Alerta { pub id: u64, pub hora: String, pub titulo: String, pub detalle: String }

static ALERTAS: Mutex<Vec<Alerta>> = Mutex::new(Vec::new());
static VISTO: AtomicU64 = AtomicU64::new(0);
static DIR: Mutex<Option<PathBuf>> = Mutex::new(None);
fn archivo_visto() -> Option<PathBuf> { DIR.lock().unwrap().clone().map(|d| d.join("diagnostico-visto.txt")) }

/// El id de una entrada: su hora como número (aaaammddhhmmss) — así no se repiten después de reiniciar.
pub fn id_de(hora: &str) -> u64 { hora.chars().filter(|c| c.is_ascii_digit()).take(14).collect::<String>().parse().unwrap_or(0) }

/// De la bitácora, lo grave que todavía no se ha visto.
pub fn graves_nuevas(texto: &str, visto: u64) -> Vec<Alerta> {
    let mut v: Vec<Alerta> = texto.lines().filter_map(entender).filter(|e| e.grave && id_de(&e.hora) > visto)
        .map(|e| Alerta { id: id_de(&e.hora), hora: e.hora.clone(), titulo: e.que.clone(), detalle: format!("Código {}", e.codigo) }).collect();
    v.dedup_by(|a, b| a.id == b.id);
    v
}

/// La RAM llena avisa cuando pasa el 92 % dos vueltas seguidas (40 s), y no repite antes de 15 minutos.
#[derive(Default)]
pub struct Ram { pub altas: u32, pub ultima: u64 }
pub fn ram_llena(r: &mut Ram, ram: f32, ahora_s: u64) -> bool {
    if ram < 92.0 { r.altas = 0; return false; }
    r.altas += 1;
    if r.altas >= 2 && ahora_s.saturating_sub(r.ultima) >= 900 { r.ultima = ahora_s; r.altas = 0; return true; }
    false
}

fn ahora_texto() -> String {
    #[cfg(windows)] {
        let mut t: windows_sys::Win32::Foundation::SYSTEMTIME = unsafe { std::mem::zeroed() };
        unsafe { windows_sys::Win32::System::SystemInformation::GetLocalTime(&mut t); }
        format!("{:04}-{:02}-{:02} {:02}:{:02}:{:02}", t.wYear, t.wMonth, t.wDay, t.wHour, t.wMinute, t.wSecond)
    }
    #[cfg(not(windows))] { String::from("2026-01-01 00:00:00") }
}

/// Arranca el vigilante: cada 20 s mira si la bitácora creció y cómo va la RAM. Lo grave queda guardado hasta que el
/// teléfono lo vea (si la PC tronó, el aviso sale en cuanto vuelve a prender y se conecta el Puente).
pub fn vigilar(app: tauri::AppHandle, dir: PathBuf) {
    let _ = std::fs::create_dir_all(&dir);
    *DIR.lock().unwrap() = Some(dir);
    if let Some(f) = archivo_visto() { if let Ok(t) = std::fs::read_to_string(f) { VISTO.store(t.trim().parse().unwrap_or(0), Ordering::SeqCst); } }
    /* la primera vez (sin archivo) no avisa de todo el historial: sólo de lo de hoy en adelante */
    if VISTO.load(Ordering::SeqCst) == 0 { VISTO.store(id_de(&ahora_texto()) / 1_000_000 * 1_000_000, Ordering::SeqCst); }
    std::thread::spawn(move || {
        use tauri::Manager;
        let mut tam = u64::MAX; let mut ram = Ram::default();
        loop {
            let t = std::fs::metadata(archivo_bitacora()).map(|m| m.len()).unwrap_or(0);
            if t != tam {
                tam = t;
                let nuevas = graves_nuevas(&leer_bitacora(), VISTO.load(Ordering::SeqCst));
                let mut a = ALERTAS.lock().unwrap();
                for n in nuevas { if !a.iter().any(|x| x.id == n.id) { a.push(n); } }
                a.sort_by_key(|x| x.id); let sobra = a.len().saturating_sub(30); a.drain(..sobra);
            }
            let r = crate::sistema::leer(&app.state::<crate::sistema::Estado>()).ram;
            let s = crate::vista::ahora_ms() / 1000;
            if ram_llena(&mut ram, r, s) {
                let h = ahora_texto();
                ALERTAS.lock().unwrap().push(Alerta { id: id_de(&h), hora: h, titulo: "Memoria casi llena".into(),
                    detalle: format!("La RAM va en {:.0} %. Abre Diagnóstico para ver qué la está usando.", r) });
            }
            std::thread::sleep(std::time::Duration::from_secs(20));
        }
    });
}

pub fn avisos() -> Value {
    let v = VISTO.load(Ordering::SeqCst);
    let l: Vec<Alerta> = ALERTAS.lock().unwrap().iter().filter(|a| a.id > v).cloned().collect();
    json!({ "t": "diag_avisos", "avisos": l })
}
pub fn visto(hasta: u64) {
    if hasta <= VISTO.load(Ordering::SeqCst) { return; }
    VISTO.store(hasta, Ordering::SeqCst);
    ALERTAS.lock().unwrap().retain(|a| a.id > hasta);
    if let Some(f) = archivo_visto() { let _ = std::fs::write(f, hasta.to_string()); }
}

/* ─────────────────────────── el Doctor ─────────────────────────── */

/// Un solo PowerShell, sólo para leer (tarda 2–5 s y sólo corre cuando tocas «Doctor»).
pub const GUION_DOCTOR: &str = r#"
$ErrorActionPreference = 'SilentlyContinue'
$o = [ordered]@{}
$b = Get-Service bthserv
$o.bt = @{ hay = [bool]$b; corre = ($b.Status -eq 'Running'); auto = ($b.StartType -ne 'Disabled' -and $b.StartType -ne 'Manual') }
$o.disp = @(Get-CimInstance Win32_PnPEntity | Where-Object { $_.ConfigManagerErrorCode -ne 0 -and $_.ConfigManagerErrorCode -ne 45 -and $_.ConfigManagerErrorCode -ne 22 } | ForEach-Object { @{ n = "$($_.Name)"; c = [int]$_.ConfigManagerErrorCode } })
$d = Get-PSDrive ($env:SystemDrive.TrimEnd(':'))
$o.disco = @{ libre = [math]::Round($d.Free / 1GB, 1); total = [math]::Round(($d.Free + $d.Used) / 1GB, 1) }
$m = Get-MpComputerStatus
$o.def = @{ hay = [bool]$m; tiempo_real = [bool]$m.RealTimeProtectionEnabled; dias = if($m){ [math]::Round(((Get-Date) - $m.AntivirusSignatureLastUpdated).TotalDays, 1) } else { -1 } }
$desde = (Get-Date).AddDays(-7)
$a = @(Get-WinEvent -FilterHashtable @{ LogName = 'System'; Id = 41; StartTime = $desde })
$p = @(Get-WinEvent -FilterHashtable @{ LogName = 'System'; ProviderName = 'Microsoft-Windows-WER-SystemErrorReporting'; Id = 1001; StartTime = $desde })
$v = @(Get-WinEvent -FilterHashtable @{ LogName = 'System'; Id = 4101; StartTime = $desde })
$o.apagones = @{ golpe = $a.Count; pantallazos = $p.Count; video = $v.Count; ultimo = if($a.Count){ $a[0].TimeCreated.ToString('dd/MM HH:mm') } else { '' } }
# lo que arranca con Windows (prendido), para ver repetidos
$apr = 'HKCU:\Software\Microsoft\Windows\CurrentVersion\Explorer\StartupApproved'
function Prendido($llave, $n){ $x = (Get-ItemProperty "$apr\$llave" -Name $n).$n; return -not ($x -and ($x[0] % 2) -eq 1) }
$ini = @()
foreach($r in @(@{ k = 'HKCU:\Software\Microsoft\Windows\CurrentVersion\Run'; a = 'Run' }, @{ k = 'HKLM:\Software\Microsoft\Windows\CurrentVersion\Run'; a = 'Run' })){
  $p2 = Get-ItemProperty $r.k
  if($p2){ foreach($n in $p2.PSObject.Properties.Name | Where-Object { $_ -notlike 'PS*' }){ if(Prendido $r.a $n){ $ini += @{ n = $n; donde = $r.k; cmd = "$($p2.$n)" } } } }
}
$sh = New-Object -ComObject WScript.Shell
foreach($f in Get-ChildItem ([Environment]::GetFolderPath('Startup')) -Filter *.lnk){ if(Prendido 'StartupFolder' $f.Name){ $ini += @{ n = $f.BaseName; donde = 'Inicio'; cmd = $sh.CreateShortcut($f.FullName).TargetPath } } }
$o.inicio = $ini
$bt = Get-CimInstance -Namespace root\wmi -ClassName BatteryStaticData | Select-Object -First 1
$bf = Get-CimInstance -Namespace root\wmi -ClassName BatteryFullChargedCapacity | Select-Object -First 1
$o.bateria = @{ hay = [bool](Get-CimInstance Win32_Battery); diseno = [int]$bt.DesignedCapacity; llena = [int]$bf.FullChargedCapacity }
$o | ConvertTo-Json -Depth 4 -Compress
"#;

#[derive(Debug, Clone, PartialEq, serde::Serialize)]
pub struct Punto { pub id: String, pub titulo: String, pub estado: &'static str, pub detalle: String,
                   /// "solo" = ya lo arreglé · "pregunta" = te pregunto antes · "" = nada que hacer (o sólo avisar)
                   pub arreglo: &'static str, pub boton: String }

fn punto(id: &str, titulo: &str, estado: &'static str, detalle: String, arreglo: &'static str, boton: &str) -> Punto {
    Punto { id: id.into(), titulo: titulo.into(), estado, detalle, arreglo, boton: boton.into() }
}

/// El nombre del programa de un comando de arranque («"C:\x\Rainmeter.exe" -algo» → rainmeter.exe).
pub fn programa_de(cmd: &str) -> String {
    let c = cmd.trim();
    let ruta = if let Some(r) = c.strip_prefix('"') { r.split('"').next().unwrap_or("") } else { c.split(" -").next().unwrap_or(c).split(" /").next().unwrap_or(c) };
    ruta.rsplit(['\\', '/']).next().unwrap_or("").trim().to_lowercase()
}

/// La lectura del PowerShell → los puntos del Doctor, en palabras de persona. `ram` viene de la barra (ya la sabe).
pub fn revisar(j: &Value, ram: f32) -> Vec<Punto> {
    let mut v = Vec::new();
    let b = &j["bt"];
    if !b["hay"].as_bool().unwrap_or(false) { v.push(punto("bt", "Bluetooth", "aviso", "Esta PC no tiene el servicio de Bluetooth.".into(), "", "")); }
    else if b["corre"].as_bool().unwrap_or(false) && b["auto"].as_bool().unwrap_or(false) { v.push(punto("bt", "Bluetooth", "bien", "Prendido y arranca solo.".into(), "", "")); }
    else { v.push(punto("bt", "Bluetooth", "mal", "El servicio de Bluetooth está apagado: por eso no se conecta el control.".into(), "pregunta",
        "Prenderlo (pide permiso en la PC)")); }

    let disp: Vec<&Value> = j["disp"].as_array().map(|a| a.iter().collect()).unwrap_or_default();
    if disp.is_empty() { v.push(punto("disp", "Controladores", "bien", "Ningún aparato con error.".into(), "", "")); }
    else {
        let l: Vec<String> = disp.iter().take(5).map(|d| format!("{} (código {})", d["n"].as_str().unwrap_or("?"), d["c"])).collect();
        v.push(punto("disp", "Controladores", "mal", format!("Con error: {}. No los toco solo: dime y lo revisamos.", l.join("; ")), "", ""));
    }

    let (libre, total) = (j["disco"]["libre"].as_f64().unwrap_or(0.0), j["disco"]["total"].as_f64().unwrap_or(0.0));
    let pct = if total > 0.0 { libre / total * 100.0 } else { 100.0 };
    if pct < 10.0 { v.push(punto("disco", "Espacio", "mal", format!("Quedan {libre:.0} GB de {total:.0} GB."), "pregunta", "Borrar temporales viejos")); }
    else if pct < 20.0 { v.push(punto("disco", "Espacio", "aviso", format!("Quedan {libre:.0} GB de {total:.0} GB."), "pregunta", "Borrar temporales viejos")); }
    else { v.push(punto("disco", "Espacio", "bien", format!("{libre:.0} GB libres de {total:.0} GB."), "", "")); }

    let d = &j["def"];
    let dias = d["dias"].as_f64().unwrap_or(-1.0);
    if !d["hay"].as_bool().unwrap_or(false) { v.push(punto("def", "Defender", "aviso", "No pude leer a Defender (¿hay otro antivirus?).".into(), "", "")); }
    else if !d["tiempo_real"].as_bool().unwrap_or(false) { v.push(punto("def", "Defender", "mal", "La protección en tiempo real está apagada. Préndela en Seguridad de Windows.".into(), "", "")); }
    else if dias > 3.0 { v.push(punto("def", "Defender", "aviso", format!("Prendido, pero sus firmas tienen {dias:.0} días. Ya le pedí que se actualice."), "solo", "")); }
    else { v.push(punto("def", "Defender", "bien", "Prendido y al día.".into(), "", "")); }

    let a = &j["apagones"];
    let (g, p, vi) = (a["golpe"].as_u64().unwrap_or(0), a["pantallazos"].as_u64().unwrap_or(0), a["video"].as_u64().unwrap_or(0));
    if g + p + vi == 0 { v.push(punto("apagones", "Apagones (7 días)", "bien", "Ni pantallazos ni apagones de golpe.".into(), "", "")); }
    else {
        let mut t = Vec::new();
        if p > 0 { t.push(format!("{p} pantallazo{}", if p == 1 { "" } else { "s" })); }
        if g > 0 { t.push(format!("{g} apagado{} de golpe", if g == 1 { "" } else { "s" })); }
        if vi > 0 { t.push(format!("{vi} cuelgue{} de video", if vi == 1 { "" } else { "s" })); }
        let u = a["ultimo"].as_str().unwrap_or("");
        v.push(punto("apagones", "Apagones (7 días)", if p + g > 0 { "mal" } else { "aviso" },
            format!("{}{}. Los detalles están en la Bitácora.", t.join(", "), if u.is_empty() { String::new() } else { format!(" (el último: {u})") }), "", ""));
    }

    /* repetidos al iniciar (Rainmeter salía dos veces: en la carpeta Inicio y en el registro) */
    let ini: Vec<(String, String, String)> = j["inicio"].as_array().map(|l| l.iter().map(|x| (
        x["n"].as_str().unwrap_or("").to_string(), x["donde"].as_str().unwrap_or("").to_string(), programa_de(x["cmd"].as_str().unwrap_or("")))).collect()).unwrap_or_default();
    let mut vistos: std::collections::HashMap<&str, Vec<&(String, String, String)>> = Default::default();
    for x in &ini { if !x.2.is_empty() && x.2 != "wscript.exe" && x.2 != "powershell.exe" && x.2 != "rundll32.exe" { vistos.entry(x.2.as_str()).or_default().push(x); } }
    let mut rep: Vec<_> = vistos.iter().filter(|(_, l)| l.len() > 1).collect();
    rep.sort_by_key(|(k, _)| k.to_string());
    if rep.is_empty() { v.push(punto("inicio", "Arranque", "bien", format!("{} programas arrancan con Windows, ninguno repetido.", ini.len()), "", "")); }
    for (prog, l) in rep.iter().take(3) {
        let reg = l.iter().find(|x| x.1.starts_with("HKCU:")).map(|x| x.0.clone());
        v.push(punto(&format!("inicio:{}", reg.clone().unwrap_or_default()), "Arranque", "aviso",
            format!("{prog} arranca {} veces ({}).", l.len(), l.iter().map(|x| if x.1 == "Inicio" { "carpeta Inicio".to_string() } else { "registro".to_string() }).collect::<Vec<_>>().join(" y ")),
            if reg.is_some() { "pregunta" } else { "" }, if reg.is_some() { "Quitar el repetido" } else { "" }));
    }

    let bat = &j["bateria"];
    let (dis, lle) = (bat["diseno"].as_f64().unwrap_or(0.0), bat["llena"].as_f64().unwrap_or(0.0));
    if !bat["hay"].as_bool().unwrap_or(false) { v.push(punto("bateria", "Batería", "aviso", "Sin batería: va sólo con el cargador. Si se desconecta, se apaga.".into(), "", "")); }
    else if dis > 0.0 && lle > 0.0 {
        let s = (lle / dis * 100.0).round();
        v.push(punto("bateria", "Batería", if s < 40.0 { "mal" } else if s < 70.0 { "aviso" } else { "bien" },
            format!("Salud {s:.0} % (aguanta {s:.0} % de lo que aguantaba nueva).{}", if s < 40.0 { " Ya toca cambiarla." } else { "" }), "", ""));
    }

    if ram >= 85.0 { v.push(punto("ram", "Memoria", "aviso", format!("La RAM va en {ram:.0} %."), "pregunta", "Limpiar RAM")); }
    else { v.push(punto("ram", "Memoria", "bien", format!("La RAM va en {ram:.0} %."), "", "")); }
    /* lo malo primero */
    v.sort_by_key(|p| match p.estado { "mal" => 0, "aviso" => 1, _ => 2 });
    v
}

/// Corre un guion de PowerShell como ARCHIVO (-File), no como -Command: así las comillas y los saltos de línea llegan tal
/// cual (con -Command, Windows reparte las comillas de otro modo y PowerShell se puede quedar esperando). Máximo 60 s.
#[cfg(windows)]
fn powershell(guion: &str) -> Option<String> {
    use std::os::windows::process::CommandExt;
    use std::sync::atomic::AtomicU32;
    static N: AtomicU32 = AtomicU32::new(0);
    let f = std::env::temp_dir().join(format!("mazi-diag-{}-{}.ps1", std::process::id(), N.fetch_add(1, Ordering::SeqCst)));
    let mut b = vec![0xEF, 0xBB, 0xBF]; b.extend_from_slice(guion.as_bytes());   /* con BOM: PowerShell 5 lee bien los acentos */
    std::fs::write(&f, b).ok()?;
    let hijo = std::process::Command::new("powershell").args(["-NoProfile", "-NonInteractive", "-ExecutionPolicy", "Bypass", "-File"]).arg(&f)
        .stdin(std::process::Stdio::null()).stdout(std::process::Stdio::piped()).stderr(std::process::Stdio::null())
        .creation_flags(0x0800_0000 | 0x0000_4000).spawn();
    let r = hijo.ok().and_then(|mut h| {
        /* la salida se lee en otro hilo: si se llenara el tubo mientras esperamos, PowerShell se quedaría trabado */
        let mut sal = h.stdout.take()?;
        let lector = std::thread::spawn(move || { let mut o = String::new(); let _ = std::io::Read::read_to_string(&mut sal, &mut o); o });
        let fin = std::time::Instant::now() + std::time::Duration::from_secs(60);
        loop {
            match h.try_wait() {
                Ok(Some(_)) => break,
                Ok(None) if std::time::Instant::now() < fin => std::thread::sleep(std::time::Duration::from_millis(100)),
                _ => { let _ = h.kill(); let _ = h.wait(); return None; }
            }
        }
        lector.join().ok()
    });
    let _ = std::fs::remove_file(&f);
    r
}
#[cfg(not(windows))]
fn powershell(_: &str) -> Option<String> { None }

pub fn doctor(e: &crate::sistema::Estado) -> Value {
    let Some(salida) = powershell(GUION_DOCTOR) else { return json!({ "t": "diag_doctor", "error": "No pude revisar el equipo." }) };
    /* la última línea con «{» es el JSON (por si algún comando de Windows escribió algo antes) */
    let Some(j) = salida.lines().rev().find(|l| l.trim_start().starts_with('{')).and_then(|l| serde_json::from_str::<Value>(l.trim()).ok())
        else { return json!({ "t": "diag_doctor", "error": "Windows no contestó el chequeo. Intenta otra vez en un minuto." }) };
    let puntos = revisar(&j, crate::sistema::leer(e).ram);
    /* lo que arregla solo: pedirle a Defender que se actualice (no borra nada) */
    if puntos.iter().any(|p| p.id == "def" && p.arreglo == "solo") {
        std::thread::spawn(|| { let _ = powershell(r#"& "$env:ProgramFiles\Windows Defender\MpCmdRun.exe" -SignatureUpdate | Out-Null"#); });
    }
    json!({ "t": "diag_doctor", "puntos": puntos })
}

/// Lo que el Doctor preguntó y Carlos dijo que sí.
pub fn arreglar(e: &crate::sistema::Estado, id: &str) -> Value {
    let r: Result<String, String> = match id {
        "bt" => {
            /* prender un servicio pide administrador: sale la ventanita de Windows en la PC (alguien tiene que decir Sí ahí) */
            powershell(r#"Start-Process powershell -Verb RunAs -WindowStyle Hidden -ArgumentList '-NoProfile','-Command','Set-Service bthserv -StartupType Automatic; Start-Service bthserv'"#)
                .map(|_| "Le pedí permiso a Windows en la PC: alguien tiene que tocar «Sí» en la pantalla.".to_string()).ok_or("No pude pedirlo.".into())
        }
        "disco" => {
            let tmp = std::env::temp_dir();
            let (n, b) = crate::limpiar::borrar_viejos(&tmp, 24);
            Ok(format!("Borré {n} temporales de más de un día ({} MB).", b / 1_048_576))
        }
        "ram" => { let r = crate::limpiar::limpiar(e); Ok(format!("RAM {:.0} % → {:.0} %.", r.antes, r.despues)) }
        x if x.starts_with("inicio:") && x.len() > 7 => {
            /* apagar (no borrar) la entrada repetida del registro, como lo hace el Administrador de tareas */
            let n = x[7..].replace('\'', "''");
            powershell(&format!(r#"$k = 'HKCU:\Software\Microsoft\Windows\CurrentVersion\Explorer\StartupApproved\Run'; if(-not (Test-Path $k)){{ New-Item $k -Force | Out-Null }}; Set-ItemProperty $k -Name '{n}' -Value ([byte[]](3,0,0,0,0,0,0,0,0,0,0,0)); 'ok'"#))
                .filter(|s| s.contains("ok")).map(|_| format!("Listo: «{}» ya no arranca dos veces (se puede volver a prender en el Administrador de tareas).", &x[7..])).ok_or("No pude cambiarlo.".into())
        }
        _ => Err("Eso no lo sé arreglar.".into()),
    };
    match r { Ok(t) => json!({ "t": "diag_arreglo", "id": id, "bien": true, "texto": t }), Err(t) => json!({ "t": "diag_arreglo", "id": id, "bien": false, "texto": t }) }
}

#[cfg(test)]
mod pruebas {
    use super::*;
    const LOG: &str = "\u{feff}2026-12-09 20:20:24 | Microsoft-Windows-Kernel-Power 41 | Se reinició el sistema sin apagarlo limpiamente primero.
2026-12-09 20:20:31 | EventLog 6008 | El cierre anterior del sistema a las 08:02:48 p. m. resultó inesperado.
2026-12-09 20:20:55 | Microsoft-Windows-WER-SystemErrorReporting 1001 | El equipo se reinició después de una comprobación de errores. La comprobación de errores fue: 0x0000000a (0x0000000000000000, 0x0000000000000002).
2026-12-09 20:20:55 | Microsoft-Windows-WER-SystemErrorReporting 1005 | No se puede crear un archivo de mini volcado.
2026-12-09 20:20:23 | volmgr 161 | No se pudo crear el archivo de volcado.
2026-12-09 20:28:03 | Microsoft-Windows-WER-SystemErrorReporting 1001 | La comprobación de errores fue: 0x0000001e (0xffffffffc0000005, 0xfffff8040cb0dd30).
2026-12-08 07:22:00 | Display 4101 | El controlador de pantalla igfx dejó de responder y se recuperó correctamente.
2026-12-09 21:25:24 | Microsoft-Windows-MemoryDiagnostics-Schedule 1001 | Diagnóstico de memoria de Windows programó la prueba.
2026-12-09 22:00:00 | Application Error 1000 | Nombre de la aplicación con errores: brave.exe, versión: 1.0
basura sin formato";
    #[test]
    fn la_bitacora_en_palabras() {
        let b = bitacora(LOG, 50);
        assert_eq!(b[0].que, "Se cerró de golpe: brave.exe", "la más nueva primero");
        assert!(b.iter().any(|e| e.codigo == "0x1E" && e.que.contains("Pantallazo azul") && e.grave));
        assert!(b.iter().any(|e| e.codigo == "0xA" && e.que.contains("tocó memoria")));
        assert!(b.iter().any(|e| e.tipo == "apagon" && e.grave));
        assert!(b.iter().any(|e| e.tipo == "video" && e.grave), "el cuelgue de video es grave");
        assert!(!b.iter().any(|e| e.codigo == "6008" || e.codigo == "1005"), "lo repetido no sale");
        assert!(b.iter().any(|e| e.tipo == "info" && e.que.contains("prueba de memoria")) && !b.iter().find(|e| e.tipo == "info").unwrap().grave);
        assert_eq!(bitacora(LOG, 2).len(), 2);
        assert!(bitacora("", 10).is_empty());
    }
    #[test]
    fn avisa_lo_grave_una_vez() {
        let todas = graves_nuevas(LOG, 0);
        assert_eq!(todas.len(), 4, "dos pantallazos, un apagón y un cuelgue de video: {todas:?}");
        let despues = graves_nuevas(LOG, id_de("2026-12-09 20:21:00"));
        assert_eq!(despues.len(), 1, "lo ya visto no se vuelve a avisar");
        assert_eq!(despues[0].detalle, "Código 0x1E");
        assert_eq!(id_de("2026-12-09 20:28:03"), 20261209202803);
    }
    #[test]
    fn ram_llena_sin_lata() {
        let mut r = Ram::default();
        assert!(!ram_llena(&mut r, 95.0, 1000), "una vuelta alta no avisa");
        assert!(ram_llena(&mut r, 95.0, 1020), "dos seguidas sí");
        assert!(!ram_llena(&mut r, 95.0, 1040) && !ram_llena(&mut r, 95.0, 1060), "no repite luego luego");
        assert!(!ram_llena(&mut r, 50.0, 2000));
        assert!(!ram_llena(&mut r, 96.0, 2020) && ram_llena(&mut r, 96.0, 2040), "a los 15 min otra vez");
    }
    #[test]
    fn no_cierra_lo_del_sistema() {
        for n in ["svchost.exe", "MsMpEng.exe", "explorer.exe", "csrss.exe", "mazi-hub.exe", "System", "msedgewebview2.exe", ""] {
            assert!(!se_puede_cerrar(n), "{n} no se debe cerrar");
        }
        for n in ["brave.exe", "Claude.exe", "FortniteClient-Win64-Shipping.exe", "Spotify.exe"] { assert!(se_puede_cerrar(n), "{n} sí"); }
    }
    #[test]
    fn el_doctor_en_palabras() {
        let j: Value = serde_json::from_str(r#"{"bt":{"hay":true,"corre":false,"auto":false},"disp":[{"n":"Cámara","c":28}],
          "disco":{"libre":700,"total":894},"def":{"hay":true,"tiempo_real":true,"dias":0.5},
          "apagones":{"golpe":4,"pantallazos":2,"video":0,"ultimo":"09/12 21:19"},
          "inicio":[{"n":"Rainmeter","donde":"HKCU:\\Software\\Microsoft\\Windows\\CurrentVersion\\Run","cmd":"\"C:\\Program Files\\Rainmeter\\Rainmeter.exe\""},
                    {"n":"Rainmeter","donde":"Inicio","cmd":"C:\\Program Files\\Rainmeter\\Rainmeter.exe"},
                    {"n":"Steam","donde":"HKCU:\\x","cmd":"\"C:\\Steam\\steam.exe\" -silent"}],
          "bateria":{"hay":false,"diseno":0,"llena":0}}"#).unwrap();
        let p = revisar(&j, 60.0);
        let de = |id: &str| p.iter().find(|x| x.id == id).unwrap_or_else(|| panic!("falta {id}: {p:?}"));
        assert_eq!(de("bt").estado, "mal"); assert_eq!(de("bt").arreglo, "pregunta");
        assert!(de("disp").detalle.contains("Cámara (código 28)") && de("disp").arreglo.is_empty(), "controladores: sólo avisa");
        assert_eq!(de("disco").estado, "bien"); assert_eq!(de("def").estado, "bien");
        assert!(de("apagones").detalle.starts_with("2 pantallazos, 4 apagados de golpe"));
        let r = de("inicio:Rainmeter"); assert!(r.detalle.contains("rainmeter.exe arranca 2 veces")); assert_eq!(r.arreglo, "pregunta");
        assert!(de("bateria").detalle.contains("Sin batería"));
        assert_eq!(p[0].estado, "mal", "lo malo primero");
        assert_eq!(programa_de("\"C:\\Steam\\steam.exe\" -silent"), "steam.exe");
        assert_eq!(programa_de("C:\\Windows\\system32\\wscript.exe //B x.vbs"), "wscript.exe");
        let j2: Value = serde_json::from_str(r#"{"bateria":{"hay":true,"diseno":48944,"llena":11719},"def":{"hay":true,"tiempo_real":true,"dias":9}}"#).unwrap();
        let p2 = revisar(&j2, 90.0);
        assert!(p2.iter().any(|x| x.id == "bateria" && x.estado == "mal" && x.detalle.contains("24 %")), "la batería de 24 % ya toca cambiarla");
        assert!(p2.iter().any(|x| x.id == "def" && x.arreglo == "solo"), "firmas viejas: se actualizan solas");
        assert!(p2.iter().any(|x| x.id == "ram" && x.arreglo == "pregunta"), "RAM alta: pregunta antes de limpiar");
    }
    #[test]
    fn el_doctor_solo_lee() {
        for malo in ["Remove-Item", "Uninstall", "Stop-Process", "Set-ItemProperty", "Disable-", "Format-"] {
            assert!(!GUION_DOCTOR.contains(malo), "el chequeo no debe cambiar nada: {malo}");
        }
    }
}
