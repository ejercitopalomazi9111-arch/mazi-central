//! Teclas que MAZI manda a Windows: las de multimedia (con su código virtual) y los gestos de VRChat
//! (Shift izquierdo o derecho + F1…F8, con códigos de escaneo, que es lo que leen los juegos).
#[cfg(windows)]
mod win {
    use windows_sys::Win32::UI::Input::KeyboardAndMouse::{
        SendInput, INPUT, INPUT_0, INPUT_KEYBOARD, KEYBDINPUT, KEYEVENTF_KEYUP, KEYEVENTF_SCANCODE,
    };
    fn tecla(vk: u16, scan: u16, arriba: bool) -> INPUT {
        let mut flags = if scan != 0 { KEYEVENTF_SCANCODE } else { 0 };
        if arriba { flags |= KEYEVENTF_KEYUP; }
        INPUT { r#type: INPUT_KEYBOARD, Anonymous: INPUT_0 { ki: KEYBDINPUT { wVk: vk, wScan: scan, dwFlags: flags, time: 0, dwExtraInfo: 0 } } }
    }
    pub fn mandar(lista: &[INPUT]) {
        unsafe { SendInput(lista.len() as u32, lista.as_ptr(), std::mem::size_of::<INPUT>() as i32); }
    }
    pub fn virtual_(vk: u16) { mandar(&[tecla(vk, 0, false), tecla(vk, 0, true)]); }
    pub fn gesto(izquierda: bool, n: u8) {
        let shift: u16 = if izquierda { 0x2A } else { 0x36 };
        let f: u16 = 0x3B + (n.clamp(1, 8) as u16 - 1); // F1 = 0x3B … F8 = 0x42
        mandar(&[tecla(0, shift, false)]);
        std::thread::sleep(std::time::Duration::from_millis(25));
        mandar(&[tecla(0, f, false)]);
        std::thread::sleep(std::time::Duration::from_millis(40));
        mandar(&[tecla(0, f, true)]);
        std::thread::sleep(std::time::Duration::from_millis(25));
        mandar(&[tecla(0, shift, true)]);
    }
}

/// Multimedia: reproducir, siguiente, anterior, subir, bajar, silencio.
pub fn multimedia(que: &str) -> bool {
    let vk: u16 = match que {
        "play" => 0xB3, "siguiente" => 0xB0, "anterior" => 0xB1,
        "subir" => 0xAF, "bajar" => 0xAE, "silencio" => 0xAD,
        _ => return false,
    };
    #[cfg(windows)] win::virtual_(vk);
    #[cfg(not(windows))] let _ = vk;
    true
}

/// Gesto de VRChat en escritorio: 1 Neutral … 8 Pulgar arriba.
pub fn gesto_vrchat(izquierda: bool, n: u8) {
    #[cfg(windows)] win::gesto(izquierda, n);
    #[cfg(not(windows))] let _ = (izquierda, n);
}
