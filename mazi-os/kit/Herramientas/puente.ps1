# Kit Grupo Mazi - PUENTE AL ENCENDER (Carlos, 8 dic: "la PC en el bolsillo").
# Abre la pagina del Puente en una ventana de Edge APARTE (su propio perfil) que comparte la pantalla completa sola,
# sin preguntar: asi, en cuanto prendes la PC y pones tu contrasena, tu telefono emparejado ya puede entrar.
#   puente.ps1 -Activar   lo prende (y lo abre ya, para emparejar el telefono la primera vez)
#   puente.ps1 -Quitar    lo apaga
#   puente.ps1            lo abre si esta prendido (lo llama arranque.ps1)
param([switch]$Activar, [switch]$Quitar)
. (Join-Path $PSScriptRoot 'comun.ps1')
$Bandera = Join-Path $MaziDir 'puente-auto.txt'
$Perfil  = Join-Path $MaziDir 'PuenteEdge'
$Url     = 'https://mazi-central.palomazi9111.workers.dev/puente/pc.html?auto=1'

function Ruta-Edge {
  foreach($x in @("${env:ProgramFiles(x86)}\Microsoft\Edge\Application\msedge.exe", "$env:ProgramFiles\Microsoft\Edge\Application\msedge.exe")){
    if($x -and (Test-Path -LiteralPath $x)){ return $x }
  }
  return $null
}
function Puente-Abierto {
  try { return [bool](Get-CimInstance Win32_Process -Filter "Name='msedge.exe'" -ErrorAction Stop | Where-Object { $_.CommandLine -like '*PuenteEdge*' }) } catch { return $false }
}
function Abrir-Puente {
  if(Puente-Abierto){ return 'ya estaba abierto' }
  $edge = Ruta-Edge
  if(-not $edge){ return 'falta Edge' }
  # --lang=en-US: asi la pantalla se llama "Entire screen" y la elige sola; los otros apagan el ahorro de Edge en segundo plano
  $argumentos = @("--app=$Url", "--user-data-dir=`"$Perfil`"", '--lang=en-US', '--auto-select-desktop-capture-source="Entire screen"',
    '--autoplay-policy=no-user-gesture-required', '--disable-background-timer-throttling', '--disable-renderer-backgrounding',
    '--disable-backgrounding-occluded-windows', '--no-first-run', '--window-size=760,820')
  Start-Process -FilePath $edge -ArgumentList $argumentos
  return 'abierto'
}

if($Quitar){
  if(Test-Path $Bandera){ Remove-Item $Bandera -Force }
  Write-Host 'Listo: el Puente ya no se abre solo al prender la PC.'
  return
}
if($Activar){
  Set-Content -Path $Bandera -Value 'si' -Encoding ASCII
  # el kit instalado corre SU copia de arranque.ps1: se le ponen las nuevas (asi no hace falta reinstalar todo)
  $dst = Join-Path $KitDir 'Herramientas'
  if((Test-Path $dst) -and ((Resolve-Path $PSScriptRoot).Path -ne (Resolve-Path $dst).Path)){
    foreach($f in @('puente.ps1', 'arranque.ps1', 'comun.ps1')){ Copy-Item -LiteralPath (Join-Path $PSScriptRoot $f) -Destination $dst -Force }
  }
  $r = Abrir-Puente
  Write-Host ''
  Write-Host 'Listo: desde ahora el Puente se abre solo al prender la PC y comparte la pantalla.'
  if($r -eq 'falta Edge'){ Write-Host 'OJO: no encontre Microsoft Edge. Instalalo (viene con Windows) y vuelve a correr esto.' }
  else {
    Write-Host 'Ya se abrio la ventana del Puente. La PRIMERA vez:'
    Write-Host '  1. En el iPhone abre /puente/telefono y escribe el codigo que sale en esa ventana.'
    Write-Host '  2. En la ventana de la PC toca "Emparejar este telefono".'
    Write-Host '  Desde ahi, en el telefono solo tocas "Mi PC", desde donde estes.'
  }
  return
}
if(Test-Path $Bandera){ Abrir-Puente } else { 'apagado' }
