<#
  KIT GRUPO MAZI - instalar todo
  ------------------------------
  Pone el tema completo de Grupo Mazi y lo deja PRENDIDO cada vez que entras a Windows:
    cursores animados, sonidos de cristal, fondo y pantalla de bloqueo, Windows oscuro, fondo animado con widgets
    (Lively), barra transparente (TranslucentTB), MAZI HUB con Matzi y el clic derecho bonito (Nilesoft).
  Y apaga el arranque solo de TODO lo demas (Spotify, WhatsApp, Discord, Steam, OneDrive, Teams...).
  Antes de cambiar algo guarda como estaba; "Deshacer.bat" lo regresa.
  Pide permiso de administrador UNA vez (pantalla de bloqueo, apps de todo el equipo y Nilesoft si falta).
#>
$ErrorActionPreference = 'Continue'
$raiz = Split-Path -Parent $PSScriptRoot
. (Join-Path $PSScriptRoot 'comun.ps1')
function Titulo([string]$t){ Write-Host ''; Write-Host "== $t" -ForegroundColor Cyan }
function Bien([string]$t){ Write-Host "   $t" -ForegroundColor Green }
function Ojo([string]$t){ Write-Host "   $t" -ForegroundColor Yellow }
[Net.ServicePointManager]::SecurityProtocol = [Net.SecurityProtocolType]::Tls12

Write-Host ''
Write-Host '  KIT GRUPO MAZI' -ForegroundColor Magenta
Write-Host '  Tema completo + todo prendido al encender. Nada de Spotify, WhatsApp ni otras apps solas.'

# ---------- 1. el kit se copia a tu usuario (asi no depende de Descargas ni de OneDrive) ----------
Titulo 'Copiando el kit a tu usuario'
if((Resolve-Path $raiz).Path -ne (Join-Path $MaziDir 'Kit')){
  robocopy "$raiz" "$KitDir" /MIR /R:1 /W:1 /NFL /NDL /NJH /NJS /NP | Out-Null
  if($LASTEXITCODE -ge 8){ Write-Host "   No pude copiar el kit (robocopy $LASTEXITCODE)." -ForegroundColor Red; return }
}
Bien "Listo: $KitDir"

# ---------- 2. Windows oscuro, con transparencias y la barra limpia ----------
Titulo 'Windows oscuro y barra limpia'
$P   = 'HKCU:\Software\Microsoft\Windows\CurrentVersion\Themes\Personalize'
$ADV = 'HKCU:\Software\Microsoft\Windows\CurrentVersion\Explorer\Advanced'
Poner-Valor $P 'AppsUseLightTheme' 0 DWord
Poner-Valor $P 'SystemUsesLightTheme' 0 DWord
Poner-Valor $P 'EnableTransparency' 1 DWord
Poner-Valor 'HKCU:\Software\Microsoft\Windows\CurrentVersion\Search' 'SearchboxTaskbarMode' 0 DWord
Poner-Valor $ADV 'ShowCortanaButton' 0 DWord
Poner-Valor $ADV 'ShowTaskViewButton' 0 DWord
Poner-Valor $ADV 'HideFileExt' 0 DWord
Poner-Valor $ADV 'LaunchTo' 1 DWord
Bien 'Oscuro, vidrio, sin cuadro de busqueda ni Cortana, extensiones visibles.'

# ---------- 3. cursores animados ----------
Titulo 'Cursores animados'
$cur = Join-Path $KitDir 'Cursores\Animados'
$mapa = [ordered]@{ Arrow = 'normal'; Help = 'ayuda'; AppStarting = 'segundo-plano'; Wait = 'ocupado'; Crosshair = 'precision'; IBeam = 'texto';
  NWPen = 'escritura'; No = 'no-disponible'; SizeNS = 'vertical'; SizeWE = 'horizontal'; SizeNWSE = 'diagonal-1'; SizeNESW = 'diagonal-2';
  SizeAll = 'mover'; UpArrow = 'alternativa'; Hand = 'vinculo'; Pin = 'ubicacion'; Person = 'persona' }
$C = 'HKCU:\Control Panel\Cursors'
if(Test-Path -LiteralPath (Join-Path $cur 'normal.ani')){
  foreach($k in $mapa.Keys){ Poner-Valor $C $k (Join-Path $cur ($mapa[$k] + '.ani')) ExpandString }
  Poner-Valor $C '(default)' 'Grupo Mazi Animado' String
  Poner-Valor $C 'Scheme Source' 1 DWord
  $lista = ($mapa.Keys | ForEach-Object { Join-Path $cur ($mapa[$_] + '.ani') }) -join ','
  if(-not (Test-Path "$C\Schemes")){ New-Item -Path "$C\Schemes" -Force | Out-Null }
  Set-ItemProperty -LiteralPath "$C\Schemes" -Name 'Grupo Mazi Animado' -Value $lista -Type ExpandString
  Recargar-Cursores
  Bien 'Puestos (esquema "Grupo Mazi Animado").'
} else { Ojo 'No encontre Cursores\Animados en el kit; me lo salto.' }

# ---------- 4. sonidos de cristal ----------
Titulo 'Sonidos de cristal'
$son = Join-Path $KitDir 'Sonidos'
$eventos = [ordered]@{
  '.Default\.Default' = 'Predeterminado'; '.Default\Notification.Default' = 'Notificacion'; '.Default\Notification.IM' = 'Mensaje'
  '.Default\Notification.Mail' = 'Mensaje'; '.Default\SystemAsterisk' = 'Notificacion'; '.Default\SystemHand' = 'Error'
  '.Default\SystemExclamation' = 'Advertencia'; '.Default\DeviceConnect' = 'Conectar dispositivo'; '.Default\DeviceDisconnect' = 'Desconectar dispositivo'
  '.Default\WindowsLogon' = 'Inicio de sesion'; '.Default\WindowsLogoff' = 'Cierre de sesion'; '.Default\WindowsUnlock' = 'Inicio de sesion'
  'Explorer\EmptyRecycleBin' = 'Vaciar papelera'; 'Explorer\Navigating' = 'Clic' }
$base = 'HKCU:\AppEvents\Schemes\Apps'
if(Test-Path -LiteralPath (Join-Path $son 'Clic.wav')){
  foreach($k in $eventos.Keys){
    $wav = Join-Path $son ($eventos[$k] + '.wav')
    Poner-Valor "$base\$k\.Current" '(default)' $wav String
    if(-not (Test-Path "$base\$k\GrupoMazi")){ New-Item -Path "$base\$k\GrupoMazi" -Force | Out-Null }
    Set-ItemProperty -LiteralPath "$base\$k\GrupoMazi" -Name '(default)' -Value $wav
  }
  if(-not (Test-Path 'HKCU:\AppEvents\Schemes\Names\GrupoMazi')){ New-Item -Path 'HKCU:\AppEvents\Schemes\Names\GrupoMazi' -Force | Out-Null }
  Set-ItemProperty -LiteralPath 'HKCU:\AppEvents\Schemes\Names\GrupoMazi' -Name '(default)' -Value 'Grupo Mazi'
  Poner-Valor 'HKCU:\AppEvents\Schemes' '(default)' 'GrupoMazi' String
  Bien 'Puestos (esquema "Grupo Mazi").'
} else { Ojo 'No encontre los sonidos en el kit; me los salto.' }

# ---------- 5. el fondo (el de respaldo cuando el animado no esta) ----------
Titulo 'Fondo de pantalla'
Add-Type -AssemblyName System.Windows.Forms
$ancho = [System.Windows.Forms.Screen]::PrimaryScreen.Bounds.Width
$fondo = if($ancho -gt 1920){ 'Fondos\Fondo-Grupo-Mazi-4K.jpg' } else { 'Fondos\Fondo-Grupo-Mazi-1366x768.png' }
$fondo = Join-Path $KitDir $fondo
if(Test-Path -LiteralPath $fondo){
  $D = 'HKCU:\Control Panel\Desktop'
  Poner-Valor $D 'Wallpaper' $fondo String
  Poner-Valor $D 'WallpaperStyle' '10' String
  Poner-Valor $D 'TileWallpaper' '0' String
  Poner-Fondo $fondo
  Bien 'Puesto.'
}

# ---------- 6. las apps del tema ----------
Titulo 'Apps del tema'
$hayWinget = [bool](Get-Command winget -ErrorAction SilentlyContinue)
function Instalar-Winget([string]$id, [string]$nombre){
  if(-not $hayWinget){ Ojo "Sin winget no puedo instalar $nombre. Instalalo de la tienda (App Installer) y vuelve a correr esto."; return }
  Write-Host "   Instalando $nombre..."
  winget install --id $id -e --source winget --accept-package-agreements --accept-source-agreements --silent | Out-Host
}
# MAZI HUB con Matzi
if(Ruta-Hub){ Bien 'MAZI HUB ya esta (se actualiza solo).' }
else {
  try {
    $rel = Invoke-RestMethod -UseBasicParsing -Headers @{ 'User-Agent' = 'Kit-Grupo-Mazi' } -Uri 'https://api.github.com/repos/ejercitopalomazi9111-arch/mazi-central/releases?per_page=40'
    $a = $rel | Where-Object { $_.tag_name -like 'hub-v*' } | ForEach-Object { $_.assets } | Where-Object { $_.name -like '*-instalar.exe' } | Select-Object -First 1
    $exe = Join-Path $env:TEMP $a.name
    Write-Host "   Bajando $($a.name)..."
    Invoke-WebRequest -UseBasicParsing -Uri $a.browser_download_url -OutFile $exe
    Start-Process -FilePath $exe -ArgumentList '/S' -Wait
    if(Ruta-Hub){ Bien 'MAZI HUB instalado.' } else { Ojo 'MAZI HUB no quedo; instalalo a mano con el instalador de la 0.8.' }
  } catch { Ojo "No pude bajar MAZI HUB: $($_.Exception.Message)" }
}
# Lively (fondo animado)
if(Ruta-Lively){ Bien 'Lively ya esta.' }
elseif(App-Tienda '^Lively'){ Bien 'Lively (de la tienda) ya esta.' }
else { Instalar-Winget 'rocksdanister.LivelyWallpaper' 'Lively Wallpaper (fondo animado)' }
# TranslucentTB (barra transparente)
if(App-Tienda 'TranslucentTB'){ Bien 'TranslucentTB ya esta.' } else { Instalar-Winget 'CharlesMilette.TranslucentTB' 'TranslucentTB (barra transparente)' }

# ---------- 7. que NADA mas arranque solo ----------
Titulo 'Apps que arrancan solas'
$patron = Patron-Permitidas
$porApagar = @(Lista-Arranque $true | Where-Object { -not (Es-Permitida $_ $patron) -and (Esta-Prendida $_) })
$equipo = @($porApagar | Where-Object { $_.apr -like 'HKLM:*' })
$mias = @($porApagar | Where-Object { $_.apr -notlike 'HKLM:*' })
if($porApagar.Count){
  Write-Host '   Estas dejarian de arrancar solas (las puedes abrir cuando quieras, igual que siempre):'
  $porApagar | ForEach-Object { Write-Host "     - $($_.nombre)" }
  $r = Read-Host '   Las apago? (S/N)'
  if($r -match '^[sSyY]'){
    foreach($e in $mias){ try { Apagar-App $e } catch { Ojo "$($e.nombre): $_" } }
    Apuntar-Apagadas $mias
    if($equipo.Count){ $equipo | ConvertTo-Json -Depth 4 | Set-Content -Path (Join-Path $MaziDir 'por-apagar.json') -Encoding UTF8 }
    Bien "Apagadas $($mias.Count) de tu usuario$(if($equipo.Count){ " (+$($equipo.Count) del equipo, con el permiso de administrador)" })."
  } else { $equipo = @(); Ojo 'Va, no apague ninguna.' }
} else { Bien 'Ninguna app extra arranca sola.' }

# ---------- 8. lo que pide administrador: pantalla de bloqueo, apps del equipo y Nilesoft ----------
Titulo 'Pantalla de bloqueo y clic derecho (permiso de administrador)'
$bloqueo = Join-Path $KitDir $(if($ancho -gt 1920){ 'Fondos\Bloqueo-Grupo-Mazi-4K.jpg' } else { 'Fondos\Bloqueo-Grupo-Mazi-1366x768.png' })
$nile = @("$env:ProgramFiles\Nilesoft Shell\shell.exe", "${env:ProgramFiles(x86)}\Nilesoft Shell\shell.exe") | Where-Object { Test-Path $_ } | Select-Object -First 1
$paso = Join-Path $MaziDir 'equipo.ps1'
@"
`$ErrorActionPreference = 'Continue'
. '$KitDir\Herramientas\comun.ps1'
`$log = '$MaziDir\equipo.log'
Set-Content -Path `$log -Value 'equipo'
try {
  `$dest = Join-Path `$env:ProgramData 'GrupoMazi'; New-Item -ItemType Directory -Force -Path `$dest | Out-Null
  `$img = Join-Path `$dest ('bloqueo' + [IO.Path]::GetExtension('$bloqueo'))
  Copy-Item -LiteralPath '$bloqueo' -Destination `$img -Force
  `$k = 'HKLM:\SOFTWARE\Microsoft\Windows\CurrentVersion\PersonalizationCSP'
  if(-not (Test-Path `$k)){ New-Item -Path `$k -Force | Out-Null }   # -Force sobre una clave que ya existe le borra sus valores
  Set-ItemProperty -LiteralPath `$k -Name LockScreenImagePath -Value `$img -Type String
  Set-ItemProperty -LiteralPath `$k -Name LockScreenImageUrl -Value `$img -Type String
  Set-ItemProperty -LiteralPath `$k -Name LockScreenImageStatus -Value 1 -Type DWord
  Add-Content `$log 'bloqueo ok'
} catch { Add-Content `$log "bloqueo: `$_" }
`$pa = '$MaziDir\por-apagar.json'
if(Test-Path `$pa){
  `$l = @(Get-Content `$pa -Raw | ConvertFrom-Json)
  foreach(`$e in `$l){ try { Apagar-App `$e; Add-Content `$log ('apagada ' + `$e.nombre) } catch { Add-Content `$log ('no: ' + `$e.nombre) } }
  Apuntar-Apagadas `$l; Remove-Item `$pa -Force
}
if(-not '$nile'){
  try {
    `$msi = Join-Path `$env:TEMP 'nilesoft-shell-1.9.18.msi'
    Invoke-WebRequest -UseBasicParsing -Uri 'https://nilesoft.org/download/shell/1.9.18/setup-x64.msi' -OutFile `$msi
    `$p = Start-Process msiexec.exe -Wait -PassThru -ArgumentList '/i', ('"' + `$msi + '"'), '/qb', '/norestart'
    Add-Content `$log ('nilesoft ' + `$p.ExitCode)
  } catch { Add-Content `$log "nilesoft: `$_" }
}
"@ | Set-Content -Path $paso -Encoding UTF8
Write-Host '   Windows te va a pedir permiso: dale Si.'
try {
  Start-Process powershell -Verb RunAs -Wait -ArgumentList '-NoProfile', '-ExecutionPolicy', 'Bypass', '-File', "`"$paso`""
  Get-Content (Join-Path $MaziDir 'equipo.log') -ErrorAction SilentlyContinue | ForEach-Object { Write-Host "   $_" }
} catch { Ojo 'Sin permiso de administrador: la pantalla de bloqueo y las apps del equipo se quedan como estaban.' }

# ---------- 9. que todo se prenda al encender ----------
Titulo 'Arranque al encender'
$vbs = Join-Path $KitDir 'Herramientas\arranque.vbs'
Poner-Valor 'HKCU:\Software\Microsoft\Windows\CurrentVersion\Run' 'Grupo Mazi' "wscript.exe `"$vbs`"" String
Bien 'Cada vez que entres: cursores, sonido, MAZI HUB con Matzi, fondo animado con widgets y barra transparente.'

# ---------- 10. aplicarlo ya ----------
Titulo 'Aplicando'
Get-Process -Name 'Lively' -ErrorAction SilentlyContinue | Stop-Process -Force    # Lively se descompone si se reinicia el Explorador con el abierto
Stop-Process -Name explorer -Force
Start-Sleep -Seconds 3
if(-not (Get-Process explorer -ErrorAction SilentlyContinue)){ Start-Process explorer }
Start-Sleep -Seconds 3
Start-Process wscript.exe -ArgumentList "`"$vbs`""
$animado = Join-Path $KitDir 'Fondos\Animado'
$lv = Ruta-Lively
if($lv){
  for($i = 0; $i -lt 40 -and -not (Get-Process -Name 'Lively' -ErrorAction SilentlyContinue); $i++){ Start-Sleep -Seconds 1 }
  Start-Sleep -Seconds 10
  & $lv setwp --file "$animado"
  Bien 'Fondo animado puesto en Lively (con reloj, fecha, lo que suena, CPU y RAM).'
} else {
  Ojo "Pon el fondo animado una vez: abre Lively > boton + > elige la carpeta $animado (o su index.html)."
}
Write-Host ''
Write-Host '  LISTO. Reinicia cuando quieras para ver todo arrancar solo.' -ForegroundColor Magenta
Write-Host "  Para que una app SI arranque sola: escribe su nombre en $Extra" -ForegroundColor DarkGray
Write-Host '  Para quitar todo: Deshacer.bat' -ForegroundColor DarkGray
