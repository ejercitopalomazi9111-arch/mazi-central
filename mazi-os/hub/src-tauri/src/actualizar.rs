//! Que se actualice sola: el flujo de GitHub publica cada versión como «hub-vX.Y.Z» con su instalador. La barra pregunta
//! al arrancar y cada 6 horas; si hay una más nueva, avisa (punto en el logo). Con «Actualizar» baja el instalador SÓLO
//! de los Releases de este repo, lo abre (el de siempre, el que ya conoces) y se cierra para que pueda reemplazarla.
const API: &str = "https://api.github.com/repos/ejercitopalomazi9111-arch/mazi-central/releases?per_page=20";
const DESCARGA: &str = "https://github.com/ejercitopalomazi9111-arch/mazi-central/releases/download/";

#[derive(serde::Serialize, Clone, Debug, PartialEq)]
pub struct Nueva { pub version: String, pub url: String, pub notas: String }

pub fn version_num(v: &str) -> (u32, u32, u32) {
    let mut p = v.trim_start_matches("hub-v").trim_start_matches('v').split('.').map(|x| x.parse::<u32>().unwrap_or(0));
    (p.next().unwrap_or(0), p.next().unwrap_or(0), p.next().unwrap_or(0))
}

/// De la lista de Releases (JSON de GitHub), la más nueva de MAZI HUB si es mayor que la instalada.
pub fn elegir(lista: &serde_json::Value, actual: &str) -> Option<Nueva> {
    let mut mejor: Option<Nueva> = None;
    for r in lista.as_array()? {
        /* un Release raro (sin etiqueta, sin instalador o con un enlace de fuera) se SALTA; no tumba la búsqueda */
        let Some(tag) = r.get("tag_name").and_then(|t| t.as_str()) else { continue };
        if !tag.starts_with("hub-v") || r.get("draft").and_then(|x| x.as_bool()).unwrap_or(false) { continue; }
        let Some(url) = r.get("assets").and_then(|a| a.as_array()).and_then(|l| l.iter()
            .filter_map(|a| a.get("browser_download_url")?.as_str())
            .find(|u| u.starts_with(DESCARGA) && u.ends_with(".exe"))) else { continue };
        let url = url.to_string();
        let n = Nueva { version: tag.trim_start_matches("hub-v").to_string(), url, notas: r.get("body").and_then(|b| b.as_str()).unwrap_or("").chars().take(400).collect() };
        if version_num(&n.version) > version_num(actual) && mejor.as_ref().map_or(true, |m| version_num(&n.version) > version_num(&m.version)) { mejor = Some(n); }
    }
    mejor
}

fn agente() -> Result<ureq::Agent, String> {
    let tls = native_tls::TlsConnector::new().map_err(|e| e.to_string())?;
    Ok(ureq::AgentBuilder::new().tls_connector(std::sync::Arc::new(tls)).timeout(std::time::Duration::from_secs(120)).build())
}

pub fn buscar() -> Result<Option<Nueva>, String> {
    let v: serde_json::Value = agente()?.get(API).set("User-Agent", "MAZI-HUB").set("Accept", "application/vnd.github+json")
        .call().map_err(|e| e.to_string())?.into_json().map_err(|e| e.to_string())?;
    Ok(elegir(&v, env!("CARGO_PKG_VERSION")))
}

/// Baja el instalador a la carpeta temporal y lo abre. Regresa la ruta.
pub fn bajar_y_abrir(url: &str) -> Result<(), String> {
    if !url.starts_with(DESCARGA) || !url.ends_with(".exe") { return Err("Esa descarga no es de MAZI HUB.".into()); }
    let r = agente()?.get(url).set("User-Agent", "MAZI-HUB").call().map_err(|e| e.to_string())?;
    let mut datos = Vec::new();
    std::io::Read::read_to_end(&mut r.into_reader(), &mut datos).map_err(|e| e.to_string())?;
    if datos.len() < 500_000 || &datos[..2] != b"MZ" { return Err("La descarga salió incompleta; intenta otra vez.".into()); }
    let ruta = std::env::temp_dir().join("MAZI-HUB-actualizar.exe");
    std::fs::write(&ruta, &datos).map_err(|e| e.to_string())?;
    crate::apps::abrir(&ruta.to_string_lossy())
}

#[cfg(test)]
mod pruebas {
    use super::*;
    #[test]
    fn elige_la_mas_nueva_y_segura() {
        let d = |v: &str, u: &str| serde_json::json!({ "tag_name": v, "draft": false, "body": "notas", "assets": [{ "browser_download_url": u }] });
        let ok = |v: &str| format!("{DESCARGA}hub-v{v}/MAZI.HUB_{v}_x64-setup.exe");
        let lista = serde_json::json!([d("hub-v0.4.0", &ok("0.4.0")), d("hub-v0.5.1", &ok("0.5.1")), d("hub-v0.5.0", &ok("0.5.0")),
            d("v9.9.9", &ok("9.9.9")), d("hub-v9.0.0", "https://malo.com/x.exe")]);
        let n = elegir(&lista, "0.4.0").unwrap();
        assert_eq!(n.version, "0.5.1", "la más nueva de MAZI HUB");
        assert!(elegir(&lista, "0.5.1").is_none(), "si ya es la última, nada");
        assert!(version_num("0.10.0") > version_num("0.9.3"), "10 es más que 9 (no orden de texto)");
        assert!(bajar_y_abrir("https://malo.com/x.exe").is_err(), "nada fuera de los Releases del repo");
    }
}
