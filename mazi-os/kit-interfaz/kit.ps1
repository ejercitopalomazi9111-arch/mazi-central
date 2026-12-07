<#
  MAZI - Kit de interfaz para Windows 10
  ---------------------------------------
  Cambia como se ve Windows por partes. ANTES de cada parte te dice que va a hacer y te pregunta (S/N).
  Guarda como estaba todo en  %APPDATA%\MAZI\kit-respaldo.json  y la opcion 9 lo regresa todo.

  Lo que toca:
    1  Oscuro con vidrio y color de acento en barra de tareas y ventanas  (solo tu usuario, HKCU)
    2  Barra de tareas limpia: sin cuadro de busqueda, sin Cortana ni Vista de tareas, iconos chicos (HKCU)
    3  Explorador: ver extensiones (.pdf, .exe) y abrir en "Este equipo" (HKCU)
    4  Menu del clic derecho MAZI: instala Nilesoft Shell (winget) y le pone el tema MAZI (pide administrador)
    5  Barra de tareas transparente: instala TranslucentTB (winget)
    9  Deshacer: regresa 1, 2 y 3 como estaban y explica como quitar 4 y 5
  No toca nada del sistema que no sea de tu usuario, salvo el 4 (Windows te pregunta antes).

  Como correrlo:  clic derecho en kit.ps1 -> "Ejecutar con PowerShell"
     o en PowerShell:  powershell -ExecutionPolicy Bypass -File .\kit.ps1
#>
$ErrorActionPreference = 'Stop'
$dir = Join-Path $env:APPDATA 'MAZI'
$respaldo = Join-Path $dir 'kit-respaldo.json'
if(-not (Test-Path $dir)){ New-Item -ItemType Directory -Path $dir | Out-Null }

function Preguntar($texto){
  Write-Host ''
  Write-Host $texto -ForegroundColor Yellow
  $r = Read-Host 'Lo hago? (S/N)'
  return ($r -match '^[sSyY]')
}

# --- respaldo: se guarda el valor de antes UNA vez (la primera vez que se cambia) ---
$antes = @{}
if(Test-Path $respaldo){ try { (Get-Content $respaldo -Raw | ConvertFrom-Json).psobject.Properties | ForEach-Object { $antes[$_.Name] = $_.Value } } catch {} }
function Poner($ruta, $nombre, $valor){
  $k = "$ruta|$nombre"
  if(-not $antes.ContainsKey($k)){
    $v = $null
    try { $v = (Get-ItemProperty -Path $ruta -Name $nombre -ErrorAction Stop).$nombre } catch {}
    $antes[$k] = $v
    $antes | ConvertTo-Json | Set-Content -Path $respaldo -Encoding UTF8
  }
  if(-not (Test-Path $ruta)){ New-Item -Path $ruta -Force | Out-Null }
  Set-ItemProperty -Path $ruta -Name $nombre -Value $valor -Type DWord
}
function ReiniciarExplorador(){
  Write-Host 'Reiniciando el Explorador para que se vea el cambio (la barra parpadea un segundo)...'
  Stop-Process -Name explorer -Force
  Start-Sleep -Seconds 2
  if(-not (Get-Process explorer -ErrorAction SilentlyContinue)){ Start-Process explorer }
}

$P  = 'HKCU:\Software\Microsoft\Windows\CurrentVersion\Themes\Personalize'
$DWM = 'HKCU:\Software\Microsoft\Windows\DWM'
$ADV = 'HKCU:\Software\Microsoft\Windows\CurrentVersion\Explorer\Advanced'
$BUS = 'HKCU:\Software\Microsoft\Windows\CurrentVersion\Search'

function Parte1(){
  if(-not (Preguntar '1. Windows en oscuro, con transparencias y el color de acento en la barra de tareas y en las ventanas.')){ return $false }
  Poner $P 'AppsUseLightTheme' 0
  Poner $P 'SystemUsesLightTheme' 0
  Poner $P 'EnableTransparency' 1
  Poner $P 'ColorPrevalence' 1
  Poner $DWM 'ColorPrevalence' 1
  Write-Host 'Listo. Para el color naranja: se abre Colores, elige el naranja en "Colores de Windows".' -ForegroundColor Green
  Start-Process 'ms-settings:colors'
  return $true
}
function Parte2(){
  if(-not (Preguntar '2. Barra de tareas limpia: quitar el cuadro de busqueda, el boton de Cortana y el de Vista de tareas, e iconos chicos.')){ return $false }
  Poner $BUS 'SearchboxTaskbarMode' 0
  Poner $ADV 'ShowCortanaButton' 0
  Poner $ADV 'ShowTaskViewButton' 0
  Poner $ADV 'TaskbarSmallIcons' 1
  Write-Host 'Listo. Si quieres que la barra de Windows tambien se esconda sola (como MAZI HUB): Configuracion > Barra de tareas > "Ocultar automaticamente".' -ForegroundColor Green
  return $true
}
function Parte3(){
  if(-not (Preguntar '3. Explorador: ver las extensiones de los archivos (.pdf, .exe) y que abra en "Este equipo".')){ return $false }
  Poner $ADV 'HideFileExt' 0
  Poner $ADV 'LaunchTo' 1
  Write-Host 'Listo.' -ForegroundColor Green
  return $true
}
function Parte4(){
  if(-not (Preguntar '4. Menu del clic derecho MAZI: instalar Nilesoft Shell (gratis, codigo abierto) con winget y ponerle el tema MAZI. Windows va a pedir permiso de administrador.')){ return }
  # --source winget: la tienda de Microsoft (msstore) a veces truena con «0x8a15005e certificado» y deja todo a medias
  winget install --id Nilesoft.Shell -e --source winget --accept-package-agreements --accept-source-agreements
  $base = @((Join-Path $env:ProgramFiles 'Nilesoft Shell'), (Join-Path ${env:ProgramFiles(x86)} 'Nilesoft Shell'), (Join-Path $env:LOCALAPPDATA 'Programs\Nilesoft Shell')) |
    Where-Object { $_ -and (Test-Path (Join-Path $_ 'shell.exe')) } | Select-Object -First 1
  if(-not $base){ $base = Join-Path $env:ProgramFiles 'Nilesoft Shell' }
  $tema = Join-Path $PSScriptRoot 'mazi.nss'
  $dest = Join-Path $base 'imports\theme.nss'
  if(-not (Test-Path $base)){ Write-Host "No encontre Nilesoft Shell en $base. Si se instalo en otro lado, copia mazi.nss sobre imports\theme.nss de su carpeta." -ForegroundColor Red; return }
  if(Test-Path $dest){ Copy-Item $dest (Join-Path $dir 'theme-original.nss') -Force }
  $cmd = "Copy-Item -LiteralPath '$tema' -Destination '$dest' -Force"
  Start-Process powershell -Verb RunAs -Wait -ArgumentList '-NoProfile', '-Command', $cmd
  Write-Host 'Listo. Haz clic derecho en el escritorio para verlo (si no cambia, reinicia la computadora).' -ForegroundColor Green
}
function Parte5(){
  if(-not (Preguntar '5. Barra de tareas transparente: instalar TranslucentTB (gratis) con winget. Se configura desde su icono junto al reloj.')){ return }
  winget install --id CharlesMilette.TranslucentTB -e --source winget --accept-package-agreements --accept-source-agreements
  Write-Host 'Listo. Abre TranslucentTB desde el menu Inicio; en su icono junto al reloj eliges Clear (transparente) o Acrylic (vidrio).' -ForegroundColor Green
}
function Deshacer(){
  if(-not (Test-Path $respaldo)){ Write-Host 'No hay nada que deshacer.'; return }
  if(-not (Preguntar 'Regresar los cambios 1, 2 y 3 a como estaban antes del kit?')){ return }
  foreach($k in $antes.Keys){
    $ruta, $nombre = $k -split '\|', 2
    if($null -eq $antes[$k]){ Remove-ItemProperty -Path $ruta -Name $nombre -ErrorAction SilentlyContinue }
    else { Set-ItemProperty -Path $ruta -Name $nombre -Value $antes[$k] -Type DWord }
  }
  Remove-Item $respaldo
  $antes = @{}
  ReiniciarExplorador
  Write-Host 'Listo, regresado.' -ForegroundColor Green
  Write-Host 'Para quitar el menu MAZI o TranslucentTB: Configuracion > Aplicaciones > "Nilesoft Shell" o "TranslucentTB" > Desinstalar.'
}

Write-Host ''
Write-Host '  MAZI - Kit de interfaz' -ForegroundColor Cyan
Write-Host '  1 Oscuro y vidrio   2 Barra limpia   3 Explorador   4 Clic derecho MAZI   5 Barra transparente'
Write-Host '  T Todo (pregunta en cada parte)      9 Deshacer      S Salir'
$op = (Read-Host 'Que quieres hacer').Trim().ToUpper()
$explorador = $false
switch($op){
  '1' { $explorador = Parte1 }
  '2' { $explorador = Parte2 }
  '3' { $explorador = Parte3 }
  '4' { Parte4 }
  '5' { Parte5 }
  'T' { $a = Parte1; $b = Parte2; $c = Parte3; $explorador = ($a -or $b -or $c); Parte4; Parte5 }
  '9' { Deshacer }
  default { Write-Host 'Nada que hacer.' }
}
if($explorador){ ReiniciarExplorador }
Write-Host ''
Read-Host 'Enter para cerrar'
