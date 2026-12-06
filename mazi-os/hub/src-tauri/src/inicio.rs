//! «Al iniciar Windows»: un valor en HKCU\…\Run (sólo tu usuario, sin administrador). Se pone o se quita desde el centro.
#[cfg(windows)]
mod win {
    use windows_sys::Win32::System::Registry::{RegDeleteKeyValueW, RegGetValueW, RegSetKeyValueW, HKEY_CURRENT_USER, REG_SZ, RRF_RT_REG_SZ};
    fn w(s: &str) -> Vec<u16> { s.encode_utf16().chain(Some(0)).collect() }
    const RUN: &str = r"Software\Microsoft\Windows\CurrentVersion\Run";
    const NOMBRE: &str = "MAZI HUB";
    pub fn esta() -> bool {
        let mut tam: u32 = 0;
        unsafe { RegGetValueW(HKEY_CURRENT_USER, w(RUN).as_ptr(), w(NOMBRE).as_ptr(), RRF_RT_REG_SZ, std::ptr::null_mut(), std::ptr::null_mut(), &mut tam) == 0 }
    }
    pub fn poner(si: bool) -> Result<(), String> {
        unsafe {
            if si {
                let exe = std::env::current_exe().map_err(|e| e.to_string())?;
                let valor = w(&format!("\"{}\"", exe.display()));
                let r = RegSetKeyValueW(HKEY_CURRENT_USER, w(RUN).as_ptr(), w(NOMBRE).as_ptr(), REG_SZ, valor.as_ptr() as _, (valor.len() * 2) as u32);
                if r != 0 { return Err(format!("No pude guardarlo ({r})")); }
            } else {
                RegDeleteKeyValueW(HKEY_CURRENT_USER, w(RUN).as_ptr(), w(NOMBRE).as_ptr());
            }
        }
        Ok(())
    }
}
#[cfg(windows)] pub use win::{esta, poner};
#[cfg(not(windows))] pub fn esta() -> bool { false }
#[cfg(not(windows))] pub fn poner(_: bool) -> Result<(), String> { Err("sólo en Windows".into()) }
