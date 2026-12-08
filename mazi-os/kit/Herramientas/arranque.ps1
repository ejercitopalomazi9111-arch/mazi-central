# Kit Grupo Mazi - corre SOLO cada vez que entras a Windows (lo lanza arranque.vbs, sin ventana).
# Prende el tema completo: cursores, sonido de entrada, MAZI HUB (Matzi), el fondo animado con sus widgets (Lively)
# y la barra transparente. Y vuelve a apagar cualquier app que se haya puesto a arrancar sola (Spotify, WhatsApp...).
. (Join-Path $PSScriptRoot 'comun.ps1')
$log = Join-Path $MaziDir 'arranque.log'
if((Test-Path $log) -and (Get-Item $log).Length -gt 200KB){ Remove-Item $log -Force }
function Apuntar([string]$t){ Add-Content -Path $log -Value ("{0:yyyy-MM-dd HH:mm:ss} {1}" -f (Get-Date), $t) }
Apuntar 'arranque'

# 1. esperar a que el escritorio exista
for($i = 0; $i -lt 90 -and -not (Get-Process explorer -ErrorAction SilentlyContinue); $i++){ Start-Sleep -Seconds 1 }
Start-Sleep -Seconds 3

# 2. cursores animados (ya estan en el registro; esto obliga a Windows a volver a leerlos)
try { Recargar-Cursores } catch { Apuntar "cursores: $_" }

# 3. MAZI HUB con Matzi (si ya arranco por su cuenta, no se abre otra: la barra solo deja una)
try {
  if(-not (Get-Process -Name 'mazi-hub', 'MAZI HUB' -ErrorAction SilentlyContinue)){
    $hub = Ruta-Hub
    if($hub){ Start-Process -FilePath $hub; Apuntar "hub: $hub" } else { Apuntar 'hub: no esta instalado' }
  }
} catch { Apuntar "hub: $_" }

# 4. el fondo animado (Lively guarda cual fondo tenia y lo vuelve a poner solo)
try {
  if(-not (Get-Process -Name 'Lively' -ErrorAction SilentlyContinue)){
    $lv = Ruta-Lively
    if($lv){ Start-Process -FilePath $lv; Apuntar 'lively' }
    else { $id = App-Tienda '^Lively'; if($id){ Abrir-App-Tienda $id; Apuntar 'lively (tienda)' } }
  }
} catch { Apuntar "lively: $_" }

# 5. la barra de tareas transparente
try {
  if(-not (Get-Process -Name 'TranslucentTB' -ErrorAction SilentlyContinue)){
    $id = App-Tienda 'TranslucentTB'
    if($id){ Abrir-App-Tienda $id; Apuntar 'translucenttb' }
  }
} catch { Apuntar "translucenttb: $_" }

# 5b. Rainmeter (los widgets de escritorio de Carlos, 7 dic), si esta instalado
try {
  if(-not (Get-Process -Name 'Rainmeter' -ErrorAction SilentlyContinue)){
    $rm = @("$env:ProgramFiles\Rainmeter\Rainmeter.exe", "${env:ProgramFiles(x86)}\Rainmeter\Rainmeter.exe") | Where-Object { Test-Path $_ } | Select-Object -First 1
    if($rm){ Start-Process -FilePath $rm; Apuntar 'rainmeter' }
  }
} catch { Apuntar "rainmeter: $_" }

# 5c. el Puente (la PC en el bolsillo), si se prendio con "Puente al encender.bat"
try {
  $r = & (Join-Path $PSScriptRoot 'puente.ps1')
  if($r -ne 'apagado'){ Apuntar "puente: $r" }
} catch { Apuntar "puente: $_" }

# 6. el sonido de entrada (Windows 10 ya no suena al iniciar sesion; lo tocamos nosotros)
try {
  $wav = Join-Path $KitDir 'Sonidos\Inicio de sesion.wav'
  if(Test-Path -LiteralPath $wav){ (New-Object System.Media.SoundPlayer $wav).PlaySync() }
} catch { Apuntar "sonido: $_" }

# 7. nada mas arranca solo: si Spotify, WhatsApp o cualquier otra se volvio a prender, se apaga otra vez
try {
  $patron = Patron-Permitidas
  $nuevas = @()
  foreach($e in (Lista-Arranque $false)){
    if((Es-Permitida $e $patron) -or -not (Esta-Prendida $e)){ continue }
    Apagar-App $e; $nuevas += $e; Apuntar "apagada: $($e.nombre)"
  }
  if($nuevas.Count){ Apuntar-Apagadas $nuevas }
} catch { Apuntar "apagar: $_" }
Apuntar 'listo'
