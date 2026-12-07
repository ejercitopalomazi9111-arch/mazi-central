# Kit Grupo Mazi - lo que comparten instalar.ps1, arranque.ps1 y deshacer.ps1.
# Solo ASCII a proposito: PowerShell 5.1 lee los .ps1 sin BOM como ANSI y los acentos se rompen.

$Global:MaziDir  = Join-Path $env:LOCALAPPDATA 'GrupoMazi'
$Global:KitDir   = Join-Path $MaziDir 'Kit'
$Global:Respaldo = Join-Path $MaziDir 'respaldo.json'
$Global:Apagadas = Join-Path $MaziDir 'apagadas.json'
$Global:Extra    = Join-Path $MaziDir 'permitidas.txt'
if(-not (Test-Path $MaziDir)){ New-Item -ItemType Directory -Force -Path $MaziDir | Out-Null }

if(-not ('Mazi.Win' -as [type])){
  Add-Type -Namespace Mazi -Name Win -MemberDefinition @'
[DllImport("user32.dll", CharSet = CharSet.Unicode, SetLastError = true)]
public static extern bool SystemParametersInfo(uint accion, uint p1, string p2, uint flags);
'@
}
# 0x57 = SPI_SETCURSORS (vuelve a leer los cursores del registro); 0x14 = SPI_SETDESKWALLPAPER; 3 = guardar y avisar
function Recargar-Cursores { [void][Mazi.Win]::SystemParametersInfo(0x57, 0, $null, 3) }
function Poner-Fondo([string]$ruta){ [void][Mazi.Win]::SystemParametersInfo(0x14, 0, $ruta, 3) }

# ---------- respaldo: el valor de ANTES se guarda una sola vez, la primera vez que el kit lo cambia ----------
$Global:R = @{}
if(Test-Path $Respaldo){
  try { (Get-Content $Respaldo -Raw | ConvertFrom-Json).psobject.Properties | ForEach-Object { $Global:R[$_.Name] = $_.Value } } catch {}
}
function Guardar-Respaldo { $Global:R | ConvertTo-Json -Depth 6 | Set-Content -Path $Respaldo -Encoding UTF8 }
function Leer-Valor([string]$ruta, [string]$nombre){
  try { $k = Get-Item -LiteralPath $ruta -ErrorAction Stop } catch { return $null }
  $n = $nombre; if($nombre -eq '(default)'){ $n = '' }
  $v = $k.GetValue($n, $null, 'DoNotExpandEnvironmentNames')
  if($null -eq $v){ return $null }
  return @{ v = $v; t = $k.GetValueKind($n).ToString() }
}
function Poner-Valor([string]$ruta, [string]$nombre, $valor, [string]$tipo){
  $clave = "$ruta|$nombre"
  if(-not $Global:R.ContainsKey($clave)){
    $antes = Leer-Valor $ruta $nombre
    if($antes){ $Global:R[$clave] = $antes } else { $Global:R[$clave] = @{ v = $null; t = $null } }
    Guardar-Respaldo
  }
  if(-not (Test-Path -LiteralPath $ruta)){ New-Item -Path $ruta -Force | Out-Null }
  Set-ItemProperty -LiteralPath $ruta -Name $nombre -Value $valor -Type $tipo
}

# ---------- lo que arranca con Windows ----------
# Se deja prender SOLO lo de Grupo Mazi, el antivirus y los controladores del equipo (audio, video, touchpad,
# teclas de la laptop). Spotify, WhatsApp, Discord, Steam, Edge, OneDrive, Teams... no arrancan solos.
# Para dejar una app prendida: escribe su nombre (o parte) en %LOCALAPPDATA%\GrupoMazi\permitidas.txt
$Global:Permitidas = 'MAZI|Grupo ?Mazi|Lively|Translucent|Rainmeter|SecurityHealth|Defender|MsMpEng|Realtek|\bRtk|RtHD|igfx|\bIntel|HotKeysCmds|Persistence|IAStor|Synaptics|SynTP|\bETD|\bElan|ctfmon|Nilesoft|\bAMD\b|Radeon|NVIDIA|Waves|MaxxAudio|Dolby|Conexant|BTTray|Touchpad|\bAsus|\bATK|Lenovo|\bHP\b|\bDell\b|\bAcer\b|Huawei|Samsung'
function Patron-Permitidas {
  $p = $Global:Permitidas
  if(Test-Path $Extra){
    $mas = Get-Content $Extra -ErrorAction SilentlyContinue | ForEach-Object { $_.Trim() } | Where-Object { $_ -and -not $_.StartsWith('#') } | ForEach-Object { [regex]::Escape($_) }
    if($mas){ $p = $p + '|' + ($mas -join '|') }
  }
  return $p
}
$Global:APR = 'Software\Microsoft\Windows\CurrentVersion\Explorer\StartupApproved'
$Global:Apagado  = [byte[]](3,0,0,0,0,0,0,0,0,0,0,0)
$Global:Prendido = [byte[]](2,0,0,0,0,0,0,0,0,0,0,0)

function Lista-Arranque([bool]$tambienEquipo){
  $l = New-Object System.Collections.ArrayList
  $fuentes = @(@{ run = 'HKCU:\Software\Microsoft\Windows\CurrentVersion\Run'; apr = "HKCU:\$APR\Run" })
  if($tambienEquipo){
    $fuentes += @{ run = 'HKLM:\Software\Microsoft\Windows\CurrentVersion\Run'; apr = "HKLM:\$APR\Run" }
    $fuentes += @{ run = 'HKLM:\Software\WOW6432Node\Microsoft\Windows\CurrentVersion\Run'; apr = "HKLM:\$APR\Run32" }
  }
  foreach($f in $fuentes){
    $k = Get-Item -LiteralPath $f.run -ErrorAction SilentlyContinue
    if(-not $k){ continue }
    foreach($n in $k.GetValueNames()){
      if(-not $n){ continue }
      [void]$l.Add([pscustomobject]@{ tipo = 'reg'; nombre = $n; que = [string]$k.GetValue($n); apr = $f.apr; ruta = '' })
    }
  }
  $carpetas = @(@{ dir = [Environment]::GetFolderPath('Startup'); apr = "HKCU:\$APR\StartupFolder" })
  if($tambienEquipo){ $carpetas += @{ dir = [Environment]::GetFolderPath('CommonStartup'); apr = "HKLM:\$APR\StartupFolder" } }
  foreach($c in $carpetas){
    if(-not $c.dir){ continue }
    Get-ChildItem -LiteralPath $c.dir -File -ErrorAction SilentlyContinue | Where-Object { $_.Name -ne 'desktop.ini' } | ForEach-Object {
      [void]$l.Add([pscustomobject]@{ tipo = 'reg'; nombre = $_.Name; que = $_.FullName; apr = $c.apr; ruta = '' })
    }
  }
  # apps de la tienda (Spotify, WhatsApp, Teams...): su interruptor es el valor State de su StartupTask
  $sad = 'HKCU:\Software\Classes\Local Settings\Software\Microsoft\Windows\CurrentVersion\AppModel\SystemAppData'
  Get-ChildItem -LiteralPath $sad -ErrorAction SilentlyContinue | ForEach-Object {
    $pfn = $_.PSChildName
    Get-ChildItem -LiteralPath $_.PSPath -ErrorAction SilentlyContinue | ForEach-Object {
      $st = (Get-ItemProperty -LiteralPath $_.PSPath -Name State -ErrorAction SilentlyContinue).State
      if($null -ne $st){ [void]$l.Add([pscustomobject]@{ tipo = 'tienda'; nombre = ($pfn -split '_')[0]; que = $pfn; apr = ''; ruta = $_.PSPath }) }
    }
  }
  return $l
}
function Esta-Prendida($e){
  if($e.tipo -eq 'tienda'){
    $st = (Get-ItemProperty -LiteralPath $e.ruta -Name State -ErrorAction SilentlyContinue).State
    return ($st -eq 2 -or $st -eq 4)
  }
  $b = (Get-ItemProperty -LiteralPath $e.apr -Name $e.nombre -ErrorAction SilentlyContinue).($e.nombre)
  if(-not $b){ return $true }
  return (($b[0] -band 1) -eq 0)
}
function Es-Permitida($e, [string]$patron){ return ("$($e.nombre) $($e.que)" -match $patron) }
function Apagar-App($e){
  if($e.tipo -eq 'tienda'){ Set-ItemProperty -LiteralPath $e.ruta -Name State -Value 1 -Type DWord; return }
  if(-not (Test-Path -LiteralPath $e.apr)){ New-Item -Path $e.apr -Force | Out-Null }
  Set-ItemProperty -LiteralPath $e.apr -Name $e.nombre -Value $Global:Apagado -Type Binary
}
function Prender-App($e){
  if($e.tipo -eq 'tienda'){ Set-ItemProperty -LiteralPath $e.ruta -Name State -Value 2 -Type DWord -ErrorAction SilentlyContinue; return }
  if(Test-Path -LiteralPath $e.apr){ Set-ItemProperty -LiteralPath $e.apr -Name $e.nombre -Value $Global:Prendido -Type Binary -ErrorAction SilentlyContinue }
}
function Leer-Apagadas {
  if(-not (Test-Path $Apagadas)){ return @() }
  try { return @(Get-Content $Apagadas -Raw | ConvertFrom-Json) } catch { return @() }
}
function Apuntar-Apagadas($nuevas){
  $todas = @(Leer-Apagadas)
  foreach($n in $nuevas){ if(-not ($todas | Where-Object { $_.nombre -eq $n.nombre -and $_.apr -eq $n.apr -and $_.ruta -eq $n.ruta })){ $todas += $n } }
  ConvertTo-Json -InputObject @($todas) -Depth 4 | Set-Content -Path $Apagadas -Encoding UTF8
}

# ---------- donde viven las apps ----------
function Ruta-Hub {
  $run = (Get-ItemProperty 'HKCU:\Software\Microsoft\Windows\CurrentVersion\Run' -Name 'MAZI HUB' -ErrorAction SilentlyContinue).'MAZI HUB'
  if($run){ $p = $run.Trim().Trim('"'); if(Test-Path -LiteralPath $p){ return $p } }
  foreach($d in @((Join-Path $env:LOCALAPPDATA 'MAZI HUB'), (Join-Path $env:LOCALAPPDATA 'Programs\MAZI HUB'))){
    $e = Get-ChildItem -LiteralPath $d -Filter *.exe -ErrorAction SilentlyContinue | Where-Object { $_.Name -notmatch 'unins' } | Select-Object -First 1
    if($e){ return $e.FullName }
  }
  return $null
}
function Ruta-Lively {
  foreach($x in @((Join-Path $env:LOCALAPPDATA 'Programs\Lively Wallpaper\Lively.exe'), (Join-Path $env:ProgramFiles 'Lively Wallpaper\Lively.exe'))){
    if(Test-Path -LiteralPath $x){ return $x }
  }
  return $null
}
function App-Tienda([string]$patron){
  try { return (Get-StartApps | Where-Object { $_.Name -match $patron } | Select-Object -First 1).AppID } catch { return $null }
}
function Abrir-App-Tienda([string]$id){ if($id){ Start-Process explorer.exe "shell:AppsFolder\$id" } }
