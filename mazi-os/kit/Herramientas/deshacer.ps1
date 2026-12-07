# Kit Grupo Mazi - DESHACER: regresa todo como estaba antes del kit (lo guardado en %LOCALAPPDATA%\GrupoMazi\respaldo.json),
# vuelve a prender las apps que apago y quita el arranque. No desinstala programas: eso se hace en Configuracion > Aplicaciones.
$ErrorActionPreference = 'Continue'
. (Join-Path $PSScriptRoot 'comun.ps1')
Write-Host ''
Write-Host '  KIT GRUPO MAZI - deshacer' -ForegroundColor Magenta
$r = Read-Host '  Regreso cursores, sonidos, fondo, colores y las apps que arrancaban solas? (S/N)'
if($r -notmatch '^[sSyY]'){ Write-Host '  Nada cambio.'; return }

# 1. el registro, valor por valor, como estaba
$fondoAntes = $null
foreach($clave in @($Global:R.Keys)){
  $ruta, $nombre = $clave -split '\|', 2
  $e = $Global:R[$clave]
  try {
    if($null -eq $e.v){ Remove-ItemProperty -LiteralPath $ruta -Name $nombre -ErrorAction SilentlyContinue; continue }
    $v = $e.v
    switch($e.t){ 'Binary' { $v = [byte[]]$e.v } 'DWord' { $v = [int]$e.v } 'QWord' { $v = [long]$e.v } 'MultiString' { $v = [string[]]$e.v } }
    Set-ItemProperty -LiteralPath $ruta -Name $nombre -Value $v -Type $e.t
    if($nombre -eq 'Wallpaper'){ $fondoAntes = [string]$v }
  } catch { Write-Host "   $ruta $nombre : $_" -ForegroundColor Yellow }
}
Recargar-Cursores
if($fondoAntes){ Poner-Fondo $fondoAntes }
Write-Host '   Cursores, sonidos, fondo y colores: como antes.' -ForegroundColor Green

# 2. las apps que apago el kit vuelven a arrancar solas
$todas = @(Leer-Apagadas)
$mias = @($todas | Where-Object { $_.apr -notlike 'HKLM:*' })
$equipo = @($todas | Where-Object { $_.apr -like 'HKLM:*' })
foreach($e in $mias){ Prender-App $e }
Write-Host "   $($mias.Count) apps vuelven a arrancar solas." -ForegroundColor Green

# 3. lo del equipo (pantalla de bloqueo y apps de todo el equipo) pide administrador
$paso = Join-Path $MaziDir 'equipo-deshacer.ps1'
$equipo | ConvertTo-Json -Depth 4 | Set-Content -Path (Join-Path $MaziDir 'por-prender.json') -Encoding UTF8
@"
. '$PSScriptRoot\comun.ps1'
`$k = 'HKLM:\SOFTWARE\Microsoft\Windows\CurrentVersion\PersonalizationCSP'
foreach(`$n in 'LockScreenImagePath', 'LockScreenImageUrl', 'LockScreenImageStatus'){ Remove-ItemProperty -LiteralPath `$k -Name `$n -ErrorAction SilentlyContinue }
`$pp = '$MaziDir\por-prender.json'
if(Test-Path `$pp){ foreach(`$e in @(Get-Content `$pp -Raw | ConvertFrom-Json)){ if(`$e){ Prender-App `$e } } }
"@ | Set-Content -Path $paso -Encoding UTF8
Write-Host '   Windows te va a pedir permiso para la pantalla de bloqueo: dale Si.'
try { Start-Process powershell -Verb RunAs -Wait -ArgumentList '-NoProfile', '-ExecutionPolicy', 'Bypass', '-File', "`"$paso`"" } catch { Write-Host '   Sin permiso: la pantalla de bloqueo se queda.' -ForegroundColor Yellow }

# 4. el fondo animado se cierra y se borra lo apuntado
$lv = Ruta-Lively
if($lv -and (Get-Process -Name 'Lively' -ErrorAction SilentlyContinue)){ & $lv closewp --monitor -1 }
Remove-Item $Respaldo, $Apagadas -Force -ErrorAction SilentlyContinue
Stop-Process -Name explorer -Force; Start-Sleep -Seconds 3
if(-not (Get-Process explorer -ErrorAction SilentlyContinue)){ Start-Process explorer }
Write-Host ''
Write-Host '  Listo, regresado. Los programas (MAZI HUB, Lively, TranslucentTB, Nilesoft) siguen instalados;' -ForegroundColor Magenta
Write-Host '  se quitan en Configuracion > Aplicaciones si ya no los quieres.' -ForegroundColor Magenta
