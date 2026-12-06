# Toques finales Grupo Mazi: tema de un clic, "Acerca de" con la marca, disco C: con el logo
# e inicio de sesion con el fondo de bloqueo. Correr como ADMINISTRADOR desde esta carpeta:
#   powershell -ExecutionPolicy Bypass -File ".\Instalar-toques.ps1"
$ErrorActionPreference = 'Stop'
$aqui = Split-Path -Parent $MyInvocation.MyCommand.Path
$kit  = Split-Path -Parent $aqui
$casa = Join-Path $env:LOCALAPPDATA 'GrupoMazi'

# 1. Fondos a una carpeta fija (el tema los busca ahi)
$fondos = Join-Path $casa 'Fondos'
New-Item -ItemType Directory -Force -Path $fondos | Out-Null
Copy-Item (Join-Path $kit '1 Fondos\*.jpg') $fondos -Force
Copy-Item (Join-Path $kit '1 Fondos\*.png') $fondos -Force

# 2. Tema "Grupo Mazi" (fondo, color morado, modo oscuro y cursores)
$cur = Join-Path $env:SystemRoot 'Cursors\Grupo Mazi'
$tema = @"
[Theme]
DisplayName=Grupo Mazi

[Control Panel\Desktop]
Wallpaper=$fondos\Fondo-Grupo-Mazi-4K.jpg
WallpaperStyle=10
TileWallpaper=0

[Control Panel\Cursors]
DefaultValue=Grupo Mazi
Arrow=$cur\normal.cur
Help=$cur\ayuda.cur
AppStarting=$cur\segundo-plano.ani
Wait=$cur\ocupado.ani
Crosshair=$cur\precision.cur
IBeam=$cur\texto.cur
NWPen=$cur\escritura.cur
No=$cur\no-disponible.cur
SizeNS=$cur\vertical.cur
SizeWE=$cur\horizontal.cur
SizeNWSE=$cur\diagonal-1.cur
SizeNESW=$cur\diagonal-2.cur
SizeAll=$cur\mover.cur
UpArrow=$cur\alternativa.cur
Hand=$cur\vinculo.cur

[VisualStyles]
Path=%SystemRoot%\resources\themes\Aero\Aero.msstyles
ColorStyle=NormalColor
Size=NormalSize
AutoColorization=0
ColorizationColor=0XC4AC27FF
SystemMode=Dark
AppMode=Dark

[MasterThemeSelector]
MTSM=RJSPBS
"@
$temas = Join-Path $env:LOCALAPPDATA 'Microsoft\Windows\Themes'
New-Item -ItemType Directory -Force -Path $temas | Out-Null
$archivoTema = Join-Path $temas 'Grupo Mazi.theme'
Set-Content -Path $archivoTema -Value $tema -Encoding Unicode
Write-Host "Tema guardado: $archivoTema (Configuracion > Personalizacion > Temas > Grupo Mazi)"

# 3. "Acerca de" con la marca
$info = Join-Path $env:SystemRoot 'System32\oobe\info'
New-Item -ItemType Directory -Force -Path $info | Out-Null
Copy-Item (Join-Path $aqui 'logo-oem.bmp') (Join-Path $info 'logo-grupo-mazi.bmp') -Force
$oem = 'HKLM:\SOFTWARE\Microsoft\Windows\CurrentVersion\OEMInformation'
New-Item -Path $oem -Force | Out-Null
Set-ItemProperty $oem -Name Manufacturer -Value 'Grupo Mazi'
Set-ItemProperty $oem -Name Model        -Value 'Estacion Mazi'
Set-ItemProperty $oem -Name SupportPhone -Value 'WhatsApp 442 883 3786'
Set-ItemProperty $oem -Name SupportURL   -Value 'https://mazi-central.palomazi9111.workers.dev/'
Set-ItemProperty $oem -Name SupportHours -Value 'Si no existe la herramienta, se construye'
Set-ItemProperty $oem -Name Logo         -Value (Join-Path $info 'logo-grupo-mazi.bmp')

# 4. Disco C: con el logo
$prog = 'C:\ProgramData\GrupoMazi'
New-Item -ItemType Directory -Force -Path $prog | Out-Null
Copy-Item (Join-Path $aqui 'disco-grupo-mazi.ico') (Join-Path $prog 'disco.ico') -Force
$di = 'HKLM:\SOFTWARE\Microsoft\Windows\CurrentVersion\Explorer\DriveIcons\C\DefaultIcon'
New-Item -Path $di -Force | Out-Null
Set-ItemProperty $di -Name '(default)' -Value (Join-Path $prog 'disco.ico')

# 5. Inicio de sesion con el fondo de la pantalla de bloqueo (no el azul de Windows)
$pol = 'HKLM:\SOFTWARE\Policies\Microsoft\Windows\System'
New-Item -Path $pol -Force | Out-Null
Set-ItemProperty $pol -Name DisableLogonBackgroundImage -Value 0 -Type DWord

# Aplicar el tema (abre Configuracion un momento) y refrescar iconos
Start-Process $archivoTema
Start-Sleep 3
ie4uinit.exe -show
Write-Host 'Listo. Revisa: Configuracion > Sistema > Acerca de, y Este equipo (el disco C: con el logo).'
