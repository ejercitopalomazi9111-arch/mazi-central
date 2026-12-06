<#
  MAZI - Diagnostico del equipo (SOLO LECTURA)
  ---------------------------------------------
  Que hace:   lee datos del hardware y de Windows y los guarda en un archivo de texto
              en tu Escritorio: MAZI-diagnostico.txt
  Que NO hace: no instala nada, no cambia configuraciones, no toca el registro,
              no borra nada y no manda nada a internet.
  No guarda: tu usuario, el nombre del equipo, numeros de serie ni direcciones IP/MAC.

  Como correrlo (no necesita administrador):
    1. Guarda este archivo en tu Escritorio.
    2. Abre PowerShell en el Escritorio y escribe:
         powershell -ExecutionPolicy Bypass -File .\diagnostico-mazi.ps1
       (-ExecutionPolicy Bypass solo aplica a ESTA ejecucion; no cambia nada del sistema.)
    3. Manda el archivo MAZI-diagnostico.txt que aparece en el Escritorio.
  Algunas lineas dicen "necesita administrador": es normal, no pasa nada.
#>

$ErrorActionPreference = 'SilentlyContinue'
$out = New-Object System.Collections.Generic.List[string]
function T($t){ $out.Add(''); $out.Add('== ' + $t + ' ==') }
function L($k,$v){ $out.Add(('{0,-28} {1}' -f ($k + ':'), $v)) }
function GB($b){ if($b){ '{0:N1} GB' -f ($b/1GB) } else { 'desconocido' } }

$out.Add('MAZI - diagnostico del equipo')
$out.Add('Fecha: ' + (Get-Date -Format 'yyyy-MM-dd HH:mm'))

T 'Windows'
$os = Get-CimInstance Win32_OperatingSystem
$cv = Get-ItemProperty 'HKLM:\SOFTWARE\Microsoft\Windows NT\CurrentVersion'
L 'Edicion' $os.Caption
L 'Version' ($cv.DisplayVersion + ' ' + $cv.ReleaseId)
L 'Compilacion' ($cv.CurrentBuild + '.' + $cv.UBR)
L 'Arquitectura' $os.OSArchitecture
L 'Instalado' $os.InstallDate
L 'Ultimo arranque' $os.LastBootUpTime
L 'Idioma' (Get-Culture).Name
$hf = Get-HotFix | Sort-Object InstalledOn -Descending | Select-Object -First 1
L 'Ultima actualizacion' ($hf.HotFixID + ' ' + $hf.InstalledOn)

T 'Equipo'
$cs = Get-CimInstance Win32_ComputerSystem
L 'Fabricante' $cs.Manufacturer
L 'Modelo' $cs.Model
L 'Tipo' $(if((Get-CimInstance Win32_Battery)){'Laptop (tiene bateria)'}else{'Escritorio (sin bateria)'})
$bios = Get-CimInstance Win32_BIOS
L 'BIOS' ($bios.Manufacturer + ' ' + $bios.SMBIOSBIOSVersion)
$fw = if($env:firmware_type){ $env:firmware_type } else { 'desconocido' }
L 'Firmware' $fw
$sb = $null; try { $sb = Confirm-SecureBootUEFI } catch {}
L 'Secure Boot' $(if($sb -eq $true){'activado'}elseif($sb -eq $false){'desactivado'}else{'necesita administrador o no aplica'})
$tpm = Get-CimInstance -Namespace root/cimv2/security/microsofttpm -ClassName Win32_Tpm
L 'TPM' $(if($tpm){ 'version ' + $tpm.SpecVersion }else{'necesita administrador para verlo'})

T 'Procesador'
foreach($p in Get-CimInstance Win32_Processor){
  L 'Modelo' ("$($p.Name)".Trim())
  L 'Nucleos / hilos' "$($p.NumberOfCores) / $($p.NumberOfLogicalProcessors)"
  L 'Velocidad max' "$($p.MaxClockSpeed) MHz"
  L 'Virtualizacion' $(if($p.VirtualizationFirmwareEnabled){'activada'}else{'desactivada o desconocida'})
}

T 'Memoria RAM'
L 'Total' (GB $cs.TotalPhysicalMemory)
L 'Libre ahora' ('{0:N1} GB' -f ($os.FreePhysicalMemory*1KB/1GB))
foreach($m in Get-CimInstance Win32_PhysicalMemory){
  L ('Modulo ' + $m.DeviceLocator) ((GB $m.Capacity) + ' a ' + $m.ConfiguredClockSpeed + ' MHz')
}
$slots = (Get-CimInstance Win32_PhysicalMemoryArray).MemoryDevices
L 'Ranuras totales' $slots

T 'Tarjeta de video'
foreach($g in Get-CimInstance Win32_VideoController){
  L 'Modelo' $g.Name
  L 'Driver' ($g.DriverVersion + ' (' + $g.DriverDate + ')')
  L 'Resolucion' "$($g.CurrentHorizontalResolution)x$($g.CurrentVerticalResolution) a $($g.CurrentRefreshRate) Hz"
}
# VRAM real (AdapterRAM se queda en 4 GB maximo; el registro da el valor bueno)
Get-ChildItem 'HKLM:\SYSTEM\CurrentControlSet\Control\Class\{4d36e968-e325-11ce-bfc1-08002be10318}' |
  ForEach-Object { $q = Get-ItemProperty $_.PSPath
    if($q.'HardwareInformation.qwMemorySize'){ L ('VRAM ' + $q.DriverDesc) (GB $q.'HardwareInformation.qwMemorySize') } }
$nv = Get-Command nvidia-smi
if($nv){ L 'nvidia-smi' ((& nvidia-smi --query-gpu=name,memory.total,driver_version --format=csv,noheader) -join ' | ') }

T 'Pantallas'
foreach($mon in Get-CimInstance -Namespace root/wmi -ClassName WmiMonitorBasicDisplayParams){
  L 'Monitor' ('{0} x {1} cm' -f $mon.MaxHorizontalImageSize, $mon.MaxVerticalImageSize)
}
L 'Monitores activos' (Get-CimInstance -Namespace root/wmi -ClassName WmiMonitorID | Measure-Object).Count

T 'Almacenamiento'
foreach($d in Get-PhysicalDisk){ L ('Disco ' + $d.DeviceId) ($d.FriendlyName + ' | ' + $d.MediaType + ' | ' + $d.BusType + ' | ' + (GB $d.Size) + ' | salud: ' + $d.HealthStatus) }
foreach($v in Get-CimInstance Win32_LogicalDisk -Filter 'DriveType=3'){
  L ('Unidad ' + $v.DeviceID) ((GB $v.FreeSpace) + ' libres de ' + (GB $v.Size) + (' ({0:N0}% libre)' -f (100*$v.FreeSpace/$v.Size)))
}

T 'Bateria'
$b = Get-CimInstance Win32_Battery
if($b){ L 'Carga' "$($b.EstimatedChargeRemaining)%" ; L 'Estado' $b.BatteryStatus } else { L 'Bateria' 'no tiene' }

T 'Energia'
L 'Plan activo' ((powercfg /getactivescheme) -replace '.*\((.*)\).*','$1')

T 'Audio, camara y Bluetooth'
foreach($a in Get-CimInstance Win32_SoundDevice){ L 'Audio' $a.Name }
foreach($c in Get-PnpDevice -Class Camera,Image -PresentOnly){ L 'Camara' $c.FriendlyName }
$bt = Get-PnpDevice -Class Bluetooth -PresentOnly | Where-Object { $_.FriendlyName -match 'Bluetooth|Radio|Adapter' } | Select-Object -First 3
if($bt){ foreach($x in $bt){ L 'Bluetooth' $x.FriendlyName } } else { L 'Bluetooth' 'no se encontro adaptador' }

T 'Red'
foreach($n in Get-NetAdapter | Where-Object Status -eq 'Up'){ L $n.InterfaceDescription ($n.LinkSpeed + ' | ' + $n.MediaType) }
$wifi = netsh wlan show interfaces | Select-String 'Radio type|Tipo de radio|Receive rate|Velocidad de recepci'
foreach($w in $wifi){ $out.Add('  ' + $w.ToString().Trim()) }

T 'Software que importa para MAZI'
L 'PowerShell' "$($PSVersionTable.PSVersion)"
L '.NET Framework' ((Get-ItemProperty 'HKLM:\SOFTWARE\Microsoft\NET Framework Setup\NDP\v4\Full').Version)
$wv = Get-ItemProperty 'HKLM:\SOFTWARE\WOW6432Node\Microsoft\EdgeUpdate\Clients\{F3017226-FE2A-4295-8BDF-00C3A9A7E4C5}'
L 'WebView2' $(if($wv){$wv.pv}else{'no encontrado'})
L 'winget' $(if(Get-Command winget){ (winget --version) }else{'no instalado'})
L 'Python' $(if(Get-Command python){ (python --version 2>&1) }else{'no instalado'})
L 'Node' $(if(Get-Command node){ (node --version) }else{'no instalado'})
L 'Git' $(if(Get-Command git){ (git --version) }else{'no instalado'})
L 'Ollama' $(if(Get-Command ollama){ 'instalado' }else{'no instalado'})
$def = Get-MpComputerStatus
L 'Windows Defender' $(if($def){ 'antivirus ' + $def.AntivirusEnabled + ' | tiempo real ' + $def.RealTimeProtectionEnabled }else{'no se pudo leer (puede haber otro antivirus)'})
foreach($av in Get-CimInstance -Namespace root/SecurityCenter2 -ClassName AntiVirusProduct){ L 'Antivirus registrado' $av.displayName }

T 'Personalizacion que ya tiene'
$known = 'Wallpaper Engine','Lively','Rainmeter','TranslucentTB','StartAllBack','Start11','Open-Shell','ExplorerPatcher','Windhawk','PowerToys','Flow Launcher','Everything','Seelen','YASB','GlazeWM','Nilesoft','RoundedTB','Stardock','Fences','Spotify','Discord','OBS','Visual Studio Code','Steam'
$apps = @()
foreach($k in 'HKLM:\Software\Microsoft\Windows\CurrentVersion\Uninstall\*','HKLM:\Software\WOW6432Node\Microsoft\Windows\CurrentVersion\Uninstall\*','HKCU:\Software\Microsoft\Windows\CurrentVersion\Uninstall\*'){
  $apps += Get-ItemProperty $k | Where-Object DisplayName | Select-Object -ExpandProperty DisplayName }
foreach($n in $known){ $hit = $apps | Where-Object { $_ -like "*$n*" } | Select-Object -First 1; if($hit){ L 'Instalado' $hit } }
L 'Programas instalados' ($apps | Sort-Object -Unique | Measure-Object).Count
L 'Tema de apps' $(if((Get-ItemProperty 'HKCU:\Software\Microsoft\Windows\CurrentVersion\Themes\Personalize').AppsUseLightTheme -eq 0){'oscuro'}else{'claro'})
L 'Transparencia' $(if((Get-ItemProperty 'HKCU:\Software\Microsoft\Windows\CurrentVersion\Themes\Personalize').EnableTransparency -eq 1){'activada'}else{'desactivada'})

T 'Arranque (lo que se abre solo)'
foreach($s in Get-CimInstance Win32_StartupCommand | Sort-Object Name){ L 'Inicio' $s.Name }

T 'Lo que mas consume ahora'
Get-Process | Sort-Object WorkingSet64 -Descending | Select-Object -First 12 |
  ForEach-Object { L $_.ProcessName ('{0:N0} MB RAM' -f ($_.WorkingSet64/1MB)) }
$cpu = (Get-CimInstance Win32_Processor | Measure-Object -Property LoadPercentage -Average).Average
L 'CPU en este momento' "$cpu%"

T 'Temperaturas'
$tz = Get-CimInstance -Namespace root/wmi -ClassName MSAcpi_ThermalZoneTemperature
if($tz){ foreach($z in $tz){ L 'Zona termica' ('{0:N0} C' -f (($z.CurrentTemperature/10)-273.15)) } } else { L 'Temperaturas' 'Windows no las expone sin herramientas (normal); se leeran con LibreHardwareMonitor' }

T 'Fin'
$out.Add('Listo. Este archivo no contiene contrasenas, usuario, nombre del equipo ni numeros de serie.')

$dest = Join-Path ([Environment]::GetFolderPath('Desktop')) 'MAZI-diagnostico.txt'
$out | Out-File -FilePath $dest -Encoding utf8
Write-Host ''
Write-Host "Listo: $dest" -ForegroundColor Cyan
Write-Host 'Manda ese archivo. No se cambio nada en tu computadora.'
