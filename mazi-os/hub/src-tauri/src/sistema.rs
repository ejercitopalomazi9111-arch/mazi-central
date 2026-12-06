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
