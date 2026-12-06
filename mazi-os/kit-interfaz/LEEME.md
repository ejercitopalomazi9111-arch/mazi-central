# Kit de interfaz MAZI (Windows 10)

`kit.ps1` cambia cómo se ve Windows por partes. Antes de cada parte dice qué hace y pregunta (S/N); guarda cómo estaba
todo en `%APPDATA%\MAZI\kit-respaldo.json` y la opción **9** lo regresa.

| # | Qué cambia | Dónde | Se quita con |
|---|---|---|---|
| 1 | Oscuro, transparencias, color de acento en barra de tareas y ventanas | tu usuario (HKCU) | opción 9 |
| 2 | Barra de tareas limpia: sin cuadro de búsqueda, sin Cortana ni Vista de tareas, íconos chicos | HKCU | opción 9 |
| 3 | Explorador: extensiones visibles, abre en «Este equipo» | HKCU | opción 9 |
| 4 | Menú del clic derecho con el tema MAZI (`mazi.nss`) usando **Nilesoft Shell** (gratis, código abierto) | instala con winget; el tema va a `Program Files\Nilesoft Shell\imports\theme.nss` (pide administrador); el original se guarda en `%APPDATA%\MAZI\theme-original.nss` | Aplicaciones → Nilesoft Shell → Desinstalar |
| 5 | Barra de tareas transparente con **TranslucentTB** | instala con winget | Aplicaciones → TranslucentTB → Desinstalar |

Cómo correrlo: clic derecho en `kit.ps1` → **Ejecutar con PowerShell**.

Lo que queda para después (investigado en `../documento.html`, secciones B y C): explorador **Files**, mods de **Windhawk**
compilación por compilación, y los indicadores de volumen y brillo propios dentro de MAZI HUB.
