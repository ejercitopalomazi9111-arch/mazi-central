//! LO QUE SUENA (Carlos, 7 dic: «únelo con Spotify para que se vea atrás de los de reproducción el banner de lo que
//! estoy escuchando»). Windows ya sabe qué suena en Spotify, Brave, YouTube o lo que sea (los controles multimedia del
//! sistema, SMTC): de ahí salen la canción, el artista, la portada y si está sonando. Cada 1.5 s; la portada se lee
//! sólo cuando cambia la canción.
#[derive(serde::Serialize, Clone, PartialEq, Default, Debug)]
pub struct Suena { pub titulo: String, pub artista: String, pub app: String, pub portada: String, pub tocando: bool }

#[cfg(windows)]
pub fn vigilar(al_cambiar: impl Fn(Option<Suena>) + Send + 'static) {
    use windows::Media::Control::{GlobalSystemMediaTransportControlsSessionManager as Gestor, GlobalSystemMediaTransportControlsSessionPlaybackStatus as Estado};
    use windows::Storage::Streams::DataReader;
    use windows::Win32::System::Com::{CoInitializeEx, COINIT_MULTITHREADED};
    use base64::Engine;
    std::thread::spawn(move || unsafe {
        let _ = CoInitializeEx(None, COINIT_MULTITHREADED);
        let mut gestor: Option<Gestor> = None;
        let mut antes: Option<Suena> = None;
        let mut portada_de = String::new(); let mut portada = String::new();
        loop {
            std::thread::sleep(std::time::Duration::from_millis(1500));
            if gestor.is_none() { gestor = Gestor::RequestAsync().ok().and_then(|o| o.join().ok()); }
            let Some(g) = gestor.as_ref() else { continue };
            let ahora = (|| -> windows::core::Result<Option<Suena>> {
                let Ok(s) = g.GetCurrentSession() else { return Ok(None) };
                let p = s.TryGetMediaPropertiesAsync()?.join()?;
                let titulo = p.Title()?.to_string(); let artista = p.Artist()?.to_string();
                if titulo.is_empty() { return Ok(None); }
                let tocando = s.GetPlaybackInfo().and_then(|i| i.PlaybackStatus()).map(|e| e == Estado::Playing).unwrap_or(false);
                let app = s.SourceAppUserModelId().map(|h| h.to_string()).unwrap_or_default();
                let llave = format!("{titulo}|{artista}");
                if llave != portada_de {
                    portada_de = llave; portada.clear();
                    if let Ok(r) = p.Thumbnail() {
                        if let Ok(st) = r.OpenReadAsync().and_then(|o| o.join()) {
                            let n = st.Size().unwrap_or(0) as u32;
                            if n > 0 && n < 4_000_000 {
                                let tipo = st.ContentType().map(|h| h.to_string()).unwrap_or_else(|_| "image/png".into());
                                if let Ok(lector) = DataReader::CreateDataReader(&st) {
                                    if lector.LoadAsync(n).and_then(|o| o.join()).is_ok() {
                                        let mut b = vec![0u8; n as usize];
                                        if lector.ReadBytes(&mut b).is_ok() { portada = format!("data:{};base64,{}", if tipo.is_empty() { "image/png" } else { &tipo }, base64::engine::general_purpose::STANDARD.encode(b)); }
                                    }
                                }
                            }
                        }
                    }
                }
                Ok(Some(Suena { titulo, artista, app, portada: portada.clone(), tocando }))
            })().unwrap_or_else(|_| { None });
            if ahora != antes { antes = ahora.clone(); al_cambiar(ahora); }
        }
    });
}
#[cfg(not(windows))]
pub fn vigilar(_: impl Fn(Option<Suena>) + Send + 'static) {}
