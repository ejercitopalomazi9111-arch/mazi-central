# MONARCH · anuncio para el docente (30 nov)

Carlos: «un video donde se muestre todo lo de todas mis materias, en inglés y español, 3 minutos cada uno, un anuncio
publicitario para mi profesor que explique todo».

- `capturas.mjs`: tomas reales de Mazi VR (Monarch en vista de un ojo, cada escena en español e inglés) → `tomas/`.
- `es/guion.json`, `en/guion.json`: lo que dice el narrador (voz Google **Charon**); `node marca/anuncios/voces.mjs videos/monarch/es`.
- `index.html`: la composición (`?l=es` | `?l=en`). Cada materia con su número, su dato y sus tomas.
- Música: «Inspired», Kevin MacLeod (incompetech.com), CC BY 4.0. Se baja a `/tmp/claude-0/musica/Inspired.mp3`
  (`https://incompetech.com/music/royalty-free/mp3-royaltyfree/Inspired.mp3`).

Armar (servidor en :8765):

    node herramientas/video/armar.mjs videos/monarch/index.html videos/monarch/salida/monarch-es.mp4
    QUERY=l=en node herramientas/video/armar.mjs videos/monarch/index.html videos/monarch/salida/monarch-en.mp4
    herramientas/video/firmar.sh videos/monarch/salida/monarch-es.mp4 videos/monarch/salida/MONARCH-es.mp4 videos/monarch/salida/firma-h.mp4
