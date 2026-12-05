# Sonidos de Windows de Grupo Mazi: copia los WAV y crea el esquema "Grupo Mazi" (sin permisos de administrador).
$dest = Join-Path $env:LOCALAPPDATA 'GrupoMazi\Sonidos'
New-Item -ItemType Directory -Force -Path $dest | Out-Null
Copy-Item (Join-Path $PSScriptRoot '*.wav') $dest -Force
$mapa = [ordered]@{
  '.Default'='predeterminado'; 'SystemAsterisk'='info'; 'SystemExclamation'='aviso'; 'SystemHand'='error'; 'SystemQuestion'='pregunta'
  'SystemNotification'='notificacion'; 'Notification.Default'='notificacion'; 'Notification.IM'='mensaje'; 'Notification.Mail'='correo'
  'Notification.Reminder'='recordatorio'; 'MailBeep'='correo'; 'WindowsLogon'='inicio'; 'WindowsLogoff'='cierre'; 'WindowsUnlock'='desbloquear'
  'DeviceConnect'='conectar'; 'DeviceDisconnect'='desconectar'; 'DeviceFail'='fallo-conexion'; 'LowBatteryAlarm'='bateria-baja'; 'CriticalBatteryAlarm'='bateria-critica'
}
$raiz = 'HKCU:\AppEvents\Schemes'
function Poner($ruta, $valor) { if (-not (Test-Path $ruta)) { New-Item -Path $ruta -Force | Out-Null }; Set-ItemProperty -Path $ruta -Name '(default)' -Value $valor }
Poner "$raiz\Names\GrupoMazi" 'Grupo Mazi'
foreach ($k in $mapa.Keys) { $f = Join-Path $dest ($mapa[$k] + '.wav'); foreach ($n in 'GrupoMazi', '.Current') { Poner "$raiz\Apps\.Default\$k\$n" $f } }
foreach ($n in 'GrupoMazi', '.Current') { Poner "$raiz\Apps\Explorer\EmptyRecycleBin\$n" (Join-Path $dest 'papelera.wav') }
Set-ItemProperty -Path $raiz -Name '(default)' -Value 'GrupoMazi'
foreach ($e in 'WindowsLogon', 'WindowsLogoff', 'WindowsUnlock') { $p = "HKCU:\AppEvents\EventLabels\$e"; if (Test-Path $p) { Set-ItemProperty -Path $p -Name 'ExcludeFromCPL' -Value 0 -Type DWord } }
Write-Host "Listo: esquema 'Grupo Mazi' puesto. Para oirlos: Panel de control > Sonido > pestaña Sonidos."
