//! El logo de cada app de Windows para el buscador: el mismo ícono que enseña el Explorador para su acceso directo,
//! convertido a PNG (data URL). Se guarda en memoria: cada ícono se saca una sola vez.
use std::collections::HashMap;
use std::sync::Mutex;

static CACHE: Mutex<Option<HashMap<String, Option<String>>>> = Mutex::new(None);

pub fn icono(ruta: &str) -> Option<String> {
    if let Some(c) = CACHE.lock().unwrap().as_ref().and_then(|m| m.get(ruta).cloned()) { return c; }
    let r = sacar(ruta);
    CACHE.lock().unwrap().get_or_insert_with(HashMap::new).insert(ruta.to_string(), r.clone());
    r
}

#[cfg(windows)]
fn sacar(ruta: &str) -> Option<String> {
    use base64::Engine;
    use std::mem::{size_of, zeroed};
    use std::ptr::null_mut;
    use windows_sys::Win32::Graphics::Gdi::{CreateCompatibleDC, DeleteDC, DeleteObject, GetDIBits, GetObjectW, BITMAP, BITMAPINFO, BITMAPINFOHEADER, BI_RGB, DIB_RGB_COLORS};
    use windows_sys::Win32::System::Com::{CoInitializeEx, COINIT_APARTMENTTHREADED};
    use windows_sys::Win32::UI::Shell::{SHGetFileInfoW, SHFILEINFOW, SHGFI_ICON, SHGFI_LARGEICON};
    use windows_sys::Win32::UI::WindowsAndMessaging::{DestroyIcon, GetIconInfo, ICONINFO};
    unsafe {
        CoInitializeEx(null_mut(), COINIT_APARTMENTTHREADED as _);
        let w: Vec<u16> = ruta.encode_utf16().chain(Some(0)).collect();
        let mut sfi: SHFILEINFOW = zeroed();
        if SHGetFileInfoW(w.as_ptr(), 0, &mut sfi, size_of::<SHFILEINFOW>() as u32, SHGFI_ICON | SHGFI_LARGEICON) == 0 || sfi.hIcon.is_null() { return None; }
        let mut ii: ICONINFO = zeroed();
        if GetIconInfo(sfi.hIcon, &mut ii) == 0 { DestroyIcon(sfi.hIcon); return None; }
        let mut bm: BITMAP = zeroed();
        GetObjectW(ii.hbmColor as _, size_of::<BITMAP>() as i32, &mut bm as *mut BITMAP as *mut _);
        let (an, al) = (bm.bmWidth, bm.bmHeight);
        let mut out = None;
        if an > 0 && al > 0 && !ii.hbmColor.is_null() {
            let mut bi: BITMAPINFO = zeroed();
            bi.bmiHeader.biSize = size_of::<BITMAPINFOHEADER>() as u32;
            bi.bmiHeader.biWidth = an; bi.bmiHeader.biHeight = -al; bi.bmiHeader.biPlanes = 1;
            bi.bmiHeader.biBitCount = 32; bi.bmiHeader.biCompression = BI_RGB as _;
            let mut px = vec![0u8; (an * al * 4) as usize];
            let dc = CreateCompatibleDC(null_mut());
            let ok = GetDIBits(dc, ii.hbmColor, 0, al as u32, px.as_mut_ptr() as *mut _, &mut bi, DIB_RGB_COLORS);
            DeleteDC(dc);
            if ok > 0 {
                /* BGRA → RGBA; los íconos viejos no traen transparencia (todo alfa 0): se ponen opacos */
                let sin_alfa = px.chunks(4).all(|c| c[3] == 0);
                for c in px.chunks_mut(4) { c.swap(0, 2); if sin_alfa { c[3] = 255; } }
                if let Some(img) = image::RgbaImage::from_raw(an as u32, al as u32, px) {
                    let mut png = Vec::new();
                    if img.write_to(&mut std::io::Cursor::new(&mut png), image::ImageFormat::Png).is_ok() {
                        out = Some(format!("data:image/png;base64,{}", base64::engine::general_purpose::STANDARD.encode(png)));
                    }
                }
            }
        }
        if !ii.hbmColor.is_null() { DeleteObject(ii.hbmColor as _); }
        if !ii.hbmMask.is_null() { DeleteObject(ii.hbmMask as _); }
        DestroyIcon(sfi.hIcon);
        out
    }
}
#[cfg(not(windows))]
fn sacar(_: &str) -> Option<String> { None }
