; ─────────────────────────────────────────────────────────────────────────────
;  TECLAS MAZI · Grupo Mazi
;  Cada tecla suena (cristal suave) y sale una pildora con la tecla, con rebote,
;  encima de la barra de tareas. Si la barra esta escondida o hay algo en
;  pantalla completa, no se muestra nada.
;  No guarda ni manda nada de lo que escribes.
;  Ctrl + Alt + K  prende / apaga (para contrasenas, por ejemplo).
;  Y al conectar el cargador, Temmie dice «hOI!».
; ─────────────────────────────────────────────────────────────────────────────
#Requires AutoHotkey v2.0
#SingleInstance Force
Persistent
SetWorkingDir A_ScriptDir
A_IconTip := "Teclas Mazi (Ctrl+Alt+K para apagar)"

global activo := true, sonar := true
global abajo := Map()
global ultimo := 0, alfa := 0.0, pos := 0.0, vel := 0.0
global ancho := 60, alto := 30, texto := ""

global g := Gui("+AlwaysOnTop -Caption +ToolWindow +E0x20 +E0x08000000")
g.BackColor := "170A26"
g.MarginX := 0, g.MarginY := 0
g.SetFont("s11 w600 cE9D6FF", "Segoe UI")
global t := g.AddText("x0 y0 w60 h30 Center +0x200 BackgroundTrans", "")

ih := InputHook("V I L0")
ih.KeyOpt("{All}", "N")
ih.OnKeyDown := AlBajar
ih.OnKeyUp := AlSubir
ih.Start()

; el cargador: cuando pasa de bateria a conectado, «hOI!»
global corriente := EnCorriente()
SetTimer(VigilarCargador, 1500)

A_TrayMenu.Add()
A_TrayMenu.Add("Sonido de teclas", AlternarSonido)
A_TrayMenu.Check("Sonido de teclas")

^!k:: {
    global activo
    activo := !activo
    TrayTip(activo ? "Prendido" : "Apagado", "Teclas Mazi", 0x10)
    if !activo
        g.Hide()
}

AlternarSonido(*) {
    global sonar
    sonar := !sonar
    if sonar
        A_TrayMenu.Check("Sonido de teclas")
    else
        A_TrayMenu.Uncheck("Sonido de teclas")
}

AlSubir(ih, vk, sc) {
    abajo.Delete(vk "-" sc)
}

AlBajar(ih, vk, sc) {
    global ultimo, vel, texto
    if !activo
        return
    llave := vk "-" sc
    if abajo.Has(llave)          ; tecla sostenida: no repite
        return
    abajo[llave] := true
    nombre := Nombre(vk, sc)
    if sonar
        Sonar(nombre)
    ; combinaciones: Ctrl, Alt y Win se anteponen; Shift no (es escribir normal)
    pre := ""
    if !(nombre = "Ctrl" || nombre = "Alt" || nombre = "AltGr" || nombre = "Win" || nombre = "Shift") {
        if GetKeyState("Ctrl")
            pre .= "Ctrl + "
        if GetKeyState("Alt")
            pre .= "Alt + "
        if GetKeyState("LWin") || GetKeyState("RWin")
            pre .= "Win + "
    }
    texto := pre nombre
    ultimo := A_TickCount
    vel := -4.2                  ; brinquito hacia arriba; el resorte lo regresa con rebote
    t.Value := texto
    Colocar()
    SetTimer(Animar, 15)
}

Nombre(vk, sc) {
    static mapa := Map("Space","Espacio","Enter","Enter","NumpadEnter","Enter","Backspace","Borrar","Delete","Supr"
        ,"Escape","Esc","Tab","Tab","CapsLock","Mayus","LShift","Shift","RShift","Shift","LControl","Ctrl","RControl","Ctrl"
        ,"LAlt","Alt","RAlt","AltGr","LWin","Win","RWin","Win","Left","←","Right","→","Up","↑","Down","↓"
        ,"Home","Inicio","End","Fin","PgUp","RePag","PgDn","AvPag","PrintScreen","ImprPant","AppsKey","Menu","Insert","Insert")
    k := GetKeyName(Format("vk{:x}sc{:x}", vk, sc))
    if mapa.Has(k)
        return mapa[k]
    if (StrLen(k) = 1)
        return StrUpper(k)
    return k
}

Sonar(nombre) {
    ; cada boton tiene varias tomas y se escoge una al azar, nunca la misma dos veces seguidas
    static cuantas := Map("tecla", 8, "espacio", 4, "enter", 3, "borrar", 4, "mod", 3)
    static ultima := Map()
    if (nombre = "Espacio")
        f := "espacio"
    else if (nombre = "Enter")
        f := "enter"
    else if (nombre = "Borrar" || nombre = "Supr")
        f := "borrar"
    else if (nombre = "Shift" || nombre = "Ctrl" || nombre = "Alt" || nombre = "AltGr" || nombre = "Win" || nombre = "Mayus")
        f := "mod"
    else
        f := "tecla"
    n := Random(1, cuantas[f])
    if (ultima.Has(f) && n = ultima[f])
        n := Mod(n, cuantas[f]) + 1
    ultima[f] := n
    ; SND_ASYNC | SND_NODEFAULT | SND_FILENAME
    DllCall("winmm\PlaySoundW", "Str", A_ScriptDir "\sonidos\" f "-" n ".wav", "Ptr", 0, "UInt", 0x20003)
}

BarraVisible(&bx, &by, &bw, &bh) {
    try WinGetPos(&bx, &by, &bw, &bh, "ahk_class Shell_TrayWnd")
    catch
        return false
    ; escondida (auto-ocultar): casi toda fuera de la pantalla
    if (by >= A_ScreenHeight - 4) || (bx >= A_ScreenWidth - 4) || (bx + bw <= 4) || (by + bh <= 4)
        return false
    ; algo en pantalla completa tapa la barra
    try {
        WinGetPos(&ax, &ay, &aw, &ah, "A")
        cls := WinGetClass("A")
        if (aw >= A_ScreenWidth && ah >= A_ScreenHeight && cls != "Progman" && cls != "WorkerW" && cls != "Shell_TrayWnd")
            return false
    }
    return true
}

Colocar() {
    global ancho, alto
    if !BarraVisible(&bx, &by, &bw, &bh) {
        g.Hide()
        return
    }
    horizontal := bw > bh
    alto := horizontal ? Max(22, bh - 12) : 30
    ancho := Max(alto + 8, 26 + 10 * StrLen(texto))
    if horizontal {
        ; a la izquierda del reloj y los iconos de la bandeja
        tx := bx + bw - 260
        try {
            ControlGetPos(&cx, &cy, &cw, &ch, "TrayNotifyWnd1", "ahk_class Shell_TrayWnd")
            tx := bx + cx
        }
        x := tx - ancho - 14
        y := by + (bh - alto) // 2 + Round(pos)
    } else {
        x := bx + (bw - ancho) // 2
        y := by + bh - 160 + Round(pos)
    }
    t.Move(0, 0, ancho, alto)
    g.Show("NA x" x " y" y " w" ancho " h" alto)
    r := alto
    WinSetRegion("0-0 w" ancho " h" alto " r" r "-" r, g)
    ; encima de la barra (las dos son "siempre encima"; ésta se vuelve a subir)
    DllCall("SetWindowPos", "Ptr", g.Hwnd, "Ptr", -1, "Int", 0, "Int", 0, "Int", 0, "Int", 0, "UInt", 0x13)
}

Animar() {
    global alfa, pos, vel
    quieto := A_TickCount - ultimo
    objetivo := quieto < 1100 ? 235 : 0
    alfa += (objetivo - alfa) * (objetivo > alfa ? 0.5 : 0.16)
    vel += -pos * 0.32
    vel *= 0.74
    pos += vel
    if (objetivo = 0 && alfa < 3) {
        g.Hide()
        SetTimer(Animar, 0)
        alfa := 0, pos := 0, vel := 0
        return
    }
    Colocar()
    WinSetTransparent(Round(alfa), g)
}

EnCorriente() {
    est := Buffer(12, 0)                       ; SYSTEM_POWER_STATUS
    if !DllCall("GetSystemPowerStatus", "Ptr", est)
        return -1
    return NumGet(est, 0, "UChar")             ; ACLineStatus: 0 bateria, 1 conectado
}

VigilarCargador() {
    global corriente
    ahora := EnCorriente()
    if (ahora = 1 && corriente = 0)
        DllCall("winmm\PlaySoundW", "Str", A_ScriptDir "\sonidos\hoi-" (Random(1, 2) = 1 ? "a" : "b") ".wav", "Ptr", 0, "UInt", 0x20003)
    corriente := ahora
}
