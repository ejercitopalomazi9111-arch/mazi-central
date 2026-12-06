//! Estado del equipo para la barra: procesador, memoria y batería.
use std::sync::Mutex;
use sysinfo::System;

pub struct Estado { pub sys: Mutex<System> }
impl Estado { pub fn nuevo() -> Self { Estado { sys: Mutex::new(System::new()) } } }

#[derive(serde::Serialize)]
pub struct Lectura { pub cpu: f32, pub ram: f32, pub ram_usada_gb: f32, pub ram_total_gb: f32, pub bateria: i32, pub cargando: bool }

pub fn leer(e: &Estado) -> Lectura {
    let mut s = e.sys.lock().unwrap();
    s.refresh_cpu_usage();
    s.refresh_memory();
    let total = s.total_memory() as f32;
    let usada = s.used_memory() as f32;
    let (bateria, cargando) = bateria();
    Lectura {
        cpu: s.global_cpu_usage(),
        ram: if total > 0.0 { usada / total * 100.0 } else { 0.0 },
        ram_usada_gb: usada / 1_073_741_824.0,
        ram_total_gb: total / 1_073_741_824.0,
        bateria, cargando,
    }
}

#[cfg(windows)]
fn bateria() -> (i32, bool) {
    use windows_sys::Win32::System::Power::{GetSystemPowerStatus, SYSTEM_POWER_STATUS};
    let mut p: SYSTEM_POWER_STATUS = unsafe { std::mem::zeroed() };
    if unsafe { GetSystemPowerStatus(&mut p) } == 0 || p.BatteryLifePercent == 255 { return (-1, false); }
    (p.BatteryLifePercent as i32, p.ACLineStatus == 1)
}
#[cfg(not(windows))]
fn bateria() -> (i32, bool) { (-1, false) }

/// Todo lo que Matzi necesita para revisar el equipo, en texto: memoria, discos, lo que más consume y cuánto lleva prendida.
pub fn detalle(e: &Estado) -> String {
    use sysinfo::{Disks, ProcessesToUpdate};
    let mut s = e.sys.lock().unwrap();
    s.refresh_cpu_usage();
    s.refresh_memory();
    s.refresh_processes(ProcessesToUpdate::All, true);
    let gb = |b: u64| b as f64 / 1_073_741_824.0;
    let mut t = format!("Procesador: {:.0}% en uso, {} hilos. Memoria: {:.1} de {:.1} GB usados. Encendida desde hace {} horas.\n",
        s.global_cpu_usage(), s.cpus().len(), gb(s.used_memory()), gb(s.total_memory()), System::uptime() / 3600);
    for d in Disks::new_with_refreshed_list().list() {
        t += &format!("Disco {}: {:.0} GB libres de {:.0} GB.\n", d.mount_point().display(), gb(d.available_space()), gb(d.total_space()));
    }
    /* lo que más memoria usa, sumando los procesos del mismo programa (Brave abre decenas) */
    let mut por: std::collections::HashMap<String, (u64, f32, u32)> = Default::default();
    for p in s.processes().values() {
        let n = p.name().to_string_lossy().to_string();
        let x = por.entry(n).or_default(); x.0 += p.memory(); x.1 += p.cpu_usage(); x.2 += 1;
    }
    let mut v: Vec<_> = por.into_iter().collect();
    v.sort_by(|a, b| b.1 .0.cmp(&a.1 .0));
    t += &format!("Programas abiertos: {}. Los que más memoria usan:\n", v.len());
    for (n, (m, c, k)) in v.iter().take(10) {
        t += &format!("- {n}: {:.0} MB{}{}\n", *m as f64 / 1_048_576.0, if *k > 1 { format!(" ({k} procesos)") } else { String::new() },
            if *c > 5.0 { format!(", {:.0}% CPU", c) } else { String::new() });
    }
    t
}
