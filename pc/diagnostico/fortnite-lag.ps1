<#
  MAZI - Por que se laggea Fortnite (SOLO LECTURA)
  ------------------------------------------------
  Que hace:   mide la laptop MIENTRAS juegas Fortnite (60 segundos) y revisa la configuracion
              de Windows y del juego. Guarda el resultado en tu Escritorio: MAZI-fortnite.txt
  Que NO hace: no instala nada, no cambia nada, no borra nada y no manda nada a internet
              (solo hace ping a 1.1.1.1 y 8.8.8.8 para medir tu red).
  No guarda:  tu usuario, el nombre del equipo, numeros de serie ni direcciones IP/MAC.

  Como correrlo (no necesita administrador; si lo abres como administrador ve tambien la temperatura):
    1. Abre Fortnite y metete a una partida (o al modo creativo/practica).
    2. Sal con Alt+Tab, abre PowerShell y pega:
         irm https://raw.githubusercontent.com/ejercitopalomazi9111-arch/mazi-central/main/pc/diagnostico/fortnite-lag.ps1 | iex
    3. Cuando te diga, regresa al juego y JUEGA normal 60 segundos.
    4. Manda el archivo MAZI-fortnite.txt que aparece en el Escritorio (o una foto de lo que salga en pantalla).
#>

$ErrorActionPreference = 'SilentlyContinue'
$out = New-Object System.Collections.Generic.List[string]
$hallazgos = New-Object System.Collections.Generic.List[string]
function T($t){ $out.Add(''); $out.Add('== ' + $t + ' ==') }
function L($k,$v){ $out.Add(('{0,-30} {1}' -f ($k + ':'), $v)) }
function Anota($t){ $hallazgos.Add($t) }  # ojo: 'h' ya es un atajo de Get-History en PowerShell, por eso no se llama H
function GB($b){ if($b){ '{0:N1} GB' -f ($b/1GB) } else { 'desconocido' } }

$out.Add('MAZI - por que se laggea Fortnite')
$out.Add('Fecha: ' + (Get-Date -Format 'yyyy-MM-dd HH:mm'))

# ---------- el equipo ----------
T 'Equipo'
$os = Get-CimInstance Win32_OperatingSystem
$cv = Get-ItemProperty 'HKLM:\SOFTWARE\Microsoft\Windows NT\CurrentVersion'
L 'Windows' ($os.Caption + ' ' + $cv.DisplayVersion + ' (' + $cv.CurrentBuild + ')')
$cpu = Get-CimInstance Win32_Processor | Select-Object -First 1
L 'Procesador' ("$($cpu.Name)".Trim() + "  ($($cpu.NumberOfCores) nucleos / $($cpu.NumberOfLogicalProcessors) hilos, max $($cpu.MaxClockSpeed) MHz)")
$mods = @(Get-CimInstance Win32_PhysicalMemory)
$i = 0
foreach($m in $mods){ $i++; L "RAM modulo $i" ((GB $m.Capacity) + ' a ' + $m.ConfiguredClockSpeed + ' MHz (' + $m.DeviceLocator + ')') }
$total = ($mods | Measure-Object Capacity -Sum).Sum
L 'RAM total' (GB $total)
if($mods.Count -ge 2){
  $caps = $mods | Select-Object -ExpandProperty Capacity -Unique
  if(@($caps).Count -gt 1){ Anota 'RAM DISPAREJA (ej. 4 + 8 GB): solo una parte trabaja en doble canal. En graficos integrados (Intel HD) eso le quita mucha velocidad al video. Lo ideal: 2 modulos IGUALES (8 + 8 GB).' }
} elseif($mods.Count -eq 1){ Anota 'Un solo modulo de RAM: la memoria va en un canal y los graficos integrados pierden casi la mitad de su velocidad. Agregar otro modulo igual ayuda mucho.' }
foreach($g in Get-CimInstance Win32_VideoController){
  L 'Grafica' ($g.Name + '  driver ' + $g.DriverVersion + ' (' + ($g.DriverDate.ToString('yyyy-MM-dd')) + ')')
  if($g.DriverDate -and $g.DriverDate -lt (Get-Date).AddYears(-1) -and $g.Name -match 'Intel'){ Anota ('El driver de la grafica Intel es de ' + $g.DriverDate.ToString('yyyy-MM') + ': esta viejo. Actualizalo con Intel Driver & Support Assistant.') }
  L 'Pantalla' ("$($g.CurrentHorizontalResolution) x $($g.CurrentVerticalResolution) a $($g.CurrentRefreshRate) Hz")
}
foreach($d in Get-CimInstance Win32_LogicalDisk -Filter 'DriveType=3'){
  $libre = [math]::Round($d.FreeSpace/1GB,1); L ("Disco " + $d.DeviceID) ("$libre GB libres de " + (GB $d.Size))
  if($d.DeviceID -eq 'C:' -and $d.FreeSpace -lt 20GB){ Anota "Al disco C: le quedan $libre GB: Windows y Fortnite necesitan espacio para trabajar. Deja al menos 30 GB libres." }
}

# ---------- energia ----------
T 'Energia'
$bat = Get-CimInstance Win32_Battery
if($bat){
  $enchufe = $bat.BatteryStatus -ne 1
  L 'Bateria' ("$($bat.EstimatedChargeRemaining)%  " + $(if($enchufe){'conectada a la corriente'}else{'SIN CONECTAR (usando bateria)'}))
  if(-not $enchufe){ Anota 'La laptop esta usando BATERIA: Windows baja la velocidad del procesador y de la grafica. Juega siempre conectada.' }
}
$plan = (powercfg /getactivescheme) -join ' '
L 'Plan de energia' ($plan -replace '^.*?:\s*','')
if($plan -match 'a1841308|ahorro|saver'){ Anota 'El plan de energia es AHORRO: cambialo a Alto rendimiento (o Equilibrado con el modo de energia en "Mejor rendimiento").' }
$modoEn = (Get-ItemProperty 'HKLM:\SYSTEM\CurrentControlSet\Control\Power\User\PowerSchemes' -Name ActiveOverlayAcPowerScheme).ActiveOverlayAcPowerScheme
if($modoEn){ L 'Modo de energia (corriente)' $(switch($modoEn){ 'ded574b5-45a0-4f42-8737-46345c09c238' {'Mejor rendimiento'} '961cc777-2547-4f9d-8174-7d86181b8a7a' {'Mejor eficiencia energetica'} default {'Equilibrado'} }) }

# ---------- Windows y el juego ----------
T 'Windows para juegos'
$gm = (Get-ItemProperty 'HKCU:\Software\Microsoft\GameBar' -Name AutoGameModeEnabled).AutoGameModeEnabled
L 'Modo de juego' $(if($gm -eq 0){'APAGADO'}else{'prendido'})
if($gm -eq 0){ Anota 'El Modo de juego de Windows esta apagado: prendelo (Configuracion > Juegos > Modo de juego).' }
$dvr = (Get-ItemProperty 'HKCU:\System\GameConfigStore' -Name GameDVR_Enabled).GameDVR_Enabled
L 'Grabacion en segundo plano' $(if($dvr -eq 1){'PRENDIDA'}else{'apagada'})
if($dvr -eq 1){ Anota 'La Xbox Game Bar esta grabando en segundo plano: eso gasta grafica. Apagalo en Configuracion > Juegos > Capturas.' }

T 'Configuracion de Fortnite'
$ini = Join-Path $env:LOCALAPPDATA 'FortniteGame\Saved\Config\WindowsClient\GameUserSettings.ini'
if(Test-Path $ini){
  $txt = Get-Content $ini
  $claves = 'ResolutionSizeX','ResolutionSizeY','FullscreenMode','FrameRateLimit','bUseVSync','PreferredRHI','PreferredFeatureLevel','sg.ResolutionQuality','sg.ViewDistanceQuality','sg.ShadowQuality','sg.PostProcessQuality','sg.TextureQuality','sg.EffectsQuality','sg.FoliageQuality','sg.GlobalIlluminationQuality','sg.ReflectionQuality','bShowFPS','bUseNanite','bRayTracing'
  $val = @{}
  foreach($l in $txt){ foreach($c in $claves){ if($l -match ('^' + [regex]::Escape($c) + '=(.*)$')){ $val[$c] = $Matches[1]; L $c $Matches[1] } } }
  if($val['PreferredFeatureLevel'] -ne 'es31'){ Anota ('Parece que Fortnite NO esta en Modo Rendimiento' + $(if($val['PreferredRHI']){' (esta en ' + $val['PreferredRHI'] + ')'}) + '. Es el modo que hicieron para compus como la tuya: Configuracion > Video > Modo de renderizado > Rendimiento, y reinicia el juego.') }
  if($val['sg.ResolutionQuality'] -and [double]$val['sg.ResolutionQuality'] -gt 80){ Anota ('La resolucion 3D esta al ' + [math]::Round([double]$val['sg.ResolutionQuality']) + '%. Bajala a 60-75%: es lo que mas FPS regresa.') }
  if($val['sg.ViewDistanceQuality'] -and [int]$val['sg.ViewDistanceQuality'] -ge 2){ Anota 'La distancia de vision esta en Alta o mas: ponla en Media.' }
  if($val['sg.ShadowQuality'] -and [int]$val['sg.ShadowQuality'] -ge 1){ Anota 'Las sombras estan prendidas: apagalas (son de lo que mas pesa).' }
  if($val['FrameRateLimit'] -and [double]$val['FrameRateLimit'] -eq 0){ Anota 'Los FPS no tienen limite: ponles tope a 60 (o 30 si no los alcanza) para que no se caliente y no de tirones.' }
  if($val['bUseVSync'] -eq 'True'){ Anota 'Sincronizacion vertical (VSync) prendida: agrega retraso. Apagala.' }
} else { L 'Archivo' 'no se encontro GameUserSettings.ini (abre Fortnite una vez y vuelve a correr esto)' }

# ---------- lo que corre ----------
$fn = Get-Process -Name 'FortniteClient-Win64-Shipping' -ErrorAction SilentlyContinue
T 'Fortnite abierto'
L 'Fortnite corriendo' $(if($fn){'si'}else{'NO (la medicion sirve mas con el juego abierto en una partida)'})

Write-Host ''
Write-Host '  Listo para medir. Regresa a Fortnite y JUEGA normal 60 segundos.' -ForegroundColor Yellow
Write-Host '  Empieza solo en 10 segundos...' -ForegroundColor Yellow
Start-Sleep -Seconds 10

# ---------- 60 segundos de medicion mientras juegas ----------
$cpuU = @(); $cpuP = @(); $gpuU = @(); $ramL = @(); $discoT = @(); $pings = @()
$ping = New-Object System.Net.NetworkInformation.Ping
$fin = (Get-Date).AddSeconds(60)
while((Get-Date) -lt $fin){
  $pi = Get-CimInstance Win32_PerfFormattedData_Counters_ProcessorInformation -Filter "Name='_Total'"
  if($pi){ $cpuU += [double]$pi.PercentProcessorTime; $cpuP += [double]$pi.PercentProcessorPerformance }
  $eng = Get-CimInstance Win32_PerfFormattedData_GPUPerformanceCounters_GPUEngine | Where-Object { $_.Name -match 'engtype_3D' }
  if($eng){ $gpuU += [math]::Min(100, ($eng | Measure-Object UtilizationPercentage -Sum).Sum) }
  $ramL += [double](Get-CimInstance Win32_OperatingSystem).FreePhysicalMemory * 1KB
  $dk = Get-CimInstance Win32_PerfFormattedData_PerfDisk_PhysicalDisk -Filter "Name='_Total'"
  if($dk){ $discoT += [double]$dk.PercentDiskTime }
  foreach($h in '1.1.1.1','8.8.8.8'){ try { $r = $ping.Send($h, 1000); if($r.Status -eq 'Success'){ $pings += [double]$r.RoundtripTime } else { $pings += -1 } } catch { $pings += -1 } }
  Start-Sleep -Milliseconds 1500
}
function Prom($a){ if($a.Count){ [math]::Round(($a | Measure-Object -Average).Average,1) } else { $null } }
function Maxi($a){ if($a.Count){ [math]::Round(($a | Measure-Object -Maximum).Maximum,1) } else { $null } }

T 'Medicion de 60 segundos jugando'
$pc = Prom $cpuU; $pp = Prom $cpuP; $pg = Prom $gpuU; $rl = Prom $ramL; $dt = Prom $discoT
L 'Procesador usado (promedio)' "$pc %  (max $(Maxi $cpuU) %)"
L 'Velocidad del procesador' "$pp % de su velocidad normal (100% = base; menos de 70% = se esta frenando)"
L 'Grafica usada (promedio)' $(if($pg -ne $null){"$pg %  (max $(Maxi $gpuU) %)"}else{'no se pudo leer'})
L 'RAM libre (promedio)' (GB $rl)
L 'Disco ocupado (promedio)' "$dt %"
$ok = @($pings | Where-Object { $_ -ge 0 }); $perd = @($pings | Where-Object { $_ -lt 0 }).Count
$pm = Prom $ok
$jit = if($ok.Count -gt 1){ [math]::Round((($ok | ForEach-Object { [math]::Abs($_ - $pm) }) | Measure-Object -Average).Average,1) } else { 0 }
L 'Ping a internet' $(if($ok.Count){"$pm ms promedio, max $(Maxi $ok) ms, variacion $jit ms, perdidos $perd de $($pings.Count)"}else{"sin respuesta: se perdieron los $($pings.Count) pings"})

if($pp -ne $null -and $pp -lt 70){ Anota "El procesador se esta FRENANDO (va al $pp % de su velocidad): casi siempre es CALOR o la bateria. Juega conectada, en una superficie dura (no cama ni piernas), limpia las rejillas y usa una base con ventilador." }
if($pc -ne $null -and $pc -gt 90){ Anota "El procesador va al tope ($pc %): son 2 nucleos y Fortnite pide mas. Cierra todo lo demas (navegador, Discord, apps de fondo) y baja la distancia de vision." }
if($pg -ne $null -and $pg -gt 90){ Anota "La grafica va al tope ($pg %): la Intel HD 620 no da para mas en la calidad que tienes. Modo Rendimiento y resolucion 3D al 60-70 % es lo que mas ayuda." }
if($rl -ne $null -and $rl -lt 1.5GB){ Anota ('Casi no queda RAM libre (' + (GB $rl) + '): la grafica integrada usa parte de la RAM. Cierra el navegador y lo que no uses.') }
if($dt -gt 85){ Anota "El disco va al tope ($dt %): algo esta leyendo o escribiendo mucho (actualizaciones, antivirus, OneDrive). Revisa en el Administrador de tareas." }
if($pm -gt 80){ Anota "El internet tiene ping alto ($pm ms): ese lag no es de la compu. Conectate por cable o mas cerca del modem, y en Fortnite elige la region de servidores mas cercana (NA-Central o NA-Este)." }
if($perd -gt 2){ Anota "Se perdieron $perd de $($pings.Count) pings: tu red se corta a ratos (eso se ve como lag, teletransportes). Cable o mejor senal de wifi." }
if($jit -gt 25){ Anota "El ping brinca mucho (variacion de $jit ms): red inestable. Que nadie descargue o vea videos mientras juegas, o usa cable." }

# ---------- wifi ----------
T 'Red'
$wl = (netsh wlan show interfaces) -join "`n"
if($wl -match '(?m)^\s*(Signal|Se.{1,2}al)\s*:\s*(\d+)%'){ $sen = [int]$Matches[2]; L 'Senal del wifi' "$sen %"; if($sen -lt 60){ Anota "La senal del wifi es debil ($sen %): acercate al modem o usa cable." } }
if($wl -match '(?m)^\s*(Radio type|Tipo de radio)\s*:\s*(.+)$'){ L 'Tipo de wifi' $Matches[2] }
if($wl -match '(?m)^\s*(Receive rate \(Mbps\)|Velocidad de recepci.{1,2}n \(Mbps\))\s*:\s*(.+)$'){ L 'Velocidad de recepcion' ($Matches[2] + ' Mbps') }

# ---------- temperatura ----------
T 'Temperatura'
$tz = Get-CimInstance -Namespace root/wmi -ClassName MSAcpi_ThermalZoneTemperature
if($tz){ foreach($z in $tz){ $c = [math]::Round($z.CurrentTemperature/10 - 273.15,1); L 'Zona termica' "$c C"; if($c -ge 90){ Anota "La laptop esta a $c C: se esta cocinando y por eso se frena. Limpieza de ventilador y pasta termica, y base con ventilador." } } }
else { L 'Temperatura' 'necesita abrir PowerShell como administrador para leerla' }

# ---------- quien mas gasta ----------
T 'Lo que mas gasta (aparte de Fortnite)'
$top = Get-Process | Where-Object { $_.ProcessName -notmatch '^(FortniteClient|Idle|System)$' } | Sort-Object WorkingSet64 -Descending | Select-Object -First 8
foreach($p in $top){ L $p.ProcessName ('{0:N0} MB de RAM' -f ($p.WorkingSet64/1MB)) }
$pesados = @(Get-Process | Where-Object { $_.ProcessName -match '^(chrome|msedge|brave|firefox|opera|Discord|OneDrive|Teams|Spotify|obs64|steamwebhelper|EpicWebHelper)$' } | Select-Object -ExpandProperty ProcessName -Unique)
if($pesados.Count){ Anota ('Abiertos mientras juegas: ' + ($pesados -join ', ') + '. Cierralos (sobre todo el navegador): en 12 GB con grafica integrada cada uno resta FPS.') }

# ---------- veredicto ----------
$res = New-Object System.Collections.Generic.List[string]
$res.Add('==============================================')
$res.Add(' LO QUE ENCONTRE (cada punto, arreglalo y vuelve a probar)')
$res.Add('==============================================')
if($hallazgos.Count){ $n=0; foreach($h in $hallazgos){ $n++; $res.Add(" $n. $h") } } else { $res.Add(' No salio nada raro. Si sigue el lag, manda este archivo y lo revisamos a mano.') }
$res.Add('')
$res.Add(' Ojo: la Intel HD 620 esta abajo de lo que Fortnite recomienda. Con todo bien puesto')
$res.Add(' (Modo Rendimiento, resolucion 3D al 60-70 %, tope de 60 FPS) se juega estable.')
$todo = @($res) + @($out)
$dest = Join-Path ([Environment]::GetFolderPath('Desktop')) 'MAZI-fortnite.txt'
$todo | Out-File -FilePath $dest -Encoding utf8
$res | ForEach-Object { Write-Host $_ }
Write-Host ''
Write-Host "  Guardado en: $dest  (mandaselo a Luna)" -ForegroundColor Green
