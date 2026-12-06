//! El brillo de la pantalla de la laptop (Windows lo maneja por WMI: WmiMonitorBrightness). Un monitor de escritorio
//! no lo tiene: entonces `leer` da error y el centro esconde la barrita.
#[cfg(windows)]
fn ps(cmd: &str) -> Result<String, String> {
    use std::os::windows::process::CommandExt;
    let o = std::process::Command::new("powershell")
        .args(["-NoProfile", "-NonInteractive", "-Command", cmd])
        .creation_flags(0x0800_0000) /* sin ventana negra */
        .output().map_err(|e| e.to_string())?;
    if !o.status.success() { return Err(String::from_utf8_lossy(&o.stderr).trim().to_string()); }
    Ok(String::from_utf8_lossy(&o.stdout).trim().to_string())
}
#[cfg(windows)]
pub fn leer() -> Result<u8, String> {
    let s = ps("(Get-CimInstance -Namespace root/WMI -ClassName WmiMonitorBrightness -ErrorAction Stop | Select-Object -First 1).CurrentBrightness")?;
    s.parse::<u8>().map_err(|_| "Esta pantalla no deja cambiar el brillo desde aquí".to_string())
}
#[cfg(windows)]
pub fn poner(n: u8) -> Result<(), String> {
    let n = n.min(100);
    ps(&format!("Get-CimInstance -Namespace root/WMI -ClassName WmiMonitorBrightnessMethods -ErrorAction Stop | Invoke-CimMethod -MethodName WmiSetBrightness -Arguments @{{Brightness=[byte]{n};Timeout=[uint32]0}} | Out-Null"))?;
    Ok(())
}
#[cfg(not(windows))] pub fn leer() -> Result<u8, String> { Err("sólo en Windows".into()) }
#[cfg(not(windows))] pub fn poner(_: u8) -> Result<(), String> { Err("sólo en Windows".into()) }
