# PALOMAZI PARA EL FONDO DE PANTALLA (Carlos, 12 dic: «en su pose normal y que de repente apunte con su bastón… recuerda
# que un cuerpo humano se mueve TODO con cada movimiento por básico que sea»). Bucle de 40 s (el mismo de Temmie) a 30 cuadros.
# Todo lo que oscila tiene un periodo que cabe exacto en 40 s, así el bucle empata sin brinco.
# Apuntar (medido con renders): brazo izq X-88, antebrazo X-5, mano X-185 = la cabeza del bastón al frente, el palo hacia atrás.
#   python3 animar.py <PaloMAZI.blend> <salida.glb>
import bpy, sys, math
blend, salida = sys.argv[-2], sys.argv[-1]
bpy.ops.wm.open_mainfile(filepath=blend)
ao = bpy.data.objects['Armature']; pb = ao.pose.bones
for b in pb: b.rotation_mode = 'XYZ'
FPS, T = 30, 40.0
S = lambda t, per, f=0: math.sin(2 * math.pi * t / per + f)
cl = lambda v, a=0, b=1: min(b, max(a, v))
suave = lambda u: u * u * (3 - 2 * u)
def resorte(u):                       # sube con un poquito de sobretiro, como un brazo de verdad
  if u <= 0: return 0
  if u >= 1: return 1
  return 1 - math.cos(u * math.pi * 2.2) * math.exp(-u * 5.5)
def suma(*ds):
  r = {}
  for d in ds:
    for k, v in d.items():
      a = r.setdefault(k, [0, 0, 0])
      for j in range(3): a[j] += v[j]
  return r
def reposo(t):
  resp = S(t, 5)                       # respira: 8 veces en el bucle (más tranquilo)
  peso = S(t, 10)                      # pasa el peso de una pierna a otra: 4 veces
  mira = S(t, 20)                      # voltea a ver: 2 veces
  return {
    'Hips': (0, 2.5 * S(t, 10, .7), 2.2 * peso),
    'Spine': (1.0 * resp, -1.2 * S(t, 10, .7), -1.4 * peso),
    'Chest': (1.4 * resp, -.8 * S(t, 10, .9), -.9 * peso),
    'Neck': (-.8 * resp, 0, .5 * peso),
    'Head': (-1.5 + 2.2 * S(t, 20, 1.3) + .8 * S(t, 8, .4), .6 * S(t, 10, 2), 9 * mira + .6 * peso + 2.5 * S(t, 40 / 3, 1.7)),
    'LeftShoulder': (0, 0, -1.3 * resp), 'RightShoulder': (0, 0, 1.3 * resp),
    'RightUpperArm': (1.8 * S(t, 5, .6) + 1.2 * peso, 0, 3 + 1.5 * resp), 'RightLowerArm': (-6 - 2 * S(t, 5, 1.1), 0, 0), 'RightHand': (2 * S(t, 10, 2) + 1.5 * S(t, 8, .9), 0, 1.2 * S(t, 40 / 3, .2)),
    'LeftUpperArm': (1.4 * S(t, 5, .8) + .9 * S(t, 10, .3), 0, .8 * S(t, 8, 1.1)), 'LeftLowerArm': (-.8 * S(t, 5, 1.2), 0, 0),
    'LeftUpperLeg': (-1.5 - 1.5 * peso, 0, .8 * peso), 'RightUpperLeg': (-1.5 + 1.5 * peso, 0, .8 * peso),
    'LeftLowerLeg': (3 + 3 * peso, 0, 0), 'RightLowerLeg': (3 - 3 * peso, 0, 0),
    'LeftFoot': (-1.5 - 1.5 * peso, 0, 0), 'RightFoot': (-1.5 + 1.5 * peso, 0, 0),
  }
def apunta(t, a, b, k=1.0, gira=0.0):
  """t0 = a: se prepara (0.5 s), sube despacio (1.4 s), sostiene y baja en 1.6 s antes de b (Carlos: «más tranquilo»).
  k y gira hacen que cada apuntado salga distinto (Carlos: «la imperfección da la perfección»)."""
  if t < a - .05 or t > b + .05: return {}, 0
  prep = suave(cl((t - a) / .5)) * (1 - cl((t - a - .5) / .45))            # se hace un poquito para atrás antes
  e = suave(cl((t - a - .45) / 1.4)) * (1 - suave(cl((t - (b - 1.6)) / 1.6)))
  tiembla = .5 * S(t, 40 / 25) * e + .3 * S(t, 40 / 37) * e                     # el pulso no es perfecto
  d = {
    # pose medida con renders (c4): el cristal al frente a la altura de la cara, el palo por fuera del cuerpo
    'LeftUpperArm': (12 * prep - 72 * k * e + tiembla, 0, gira * e), 'LeftLowerArm': (-15 * e, 0, 0), 'LeftHand': (-145 * e - 2 * tiembla, 0, 0),
    'Spine': (4 * e - 2 * prep, -10 * e, 0), 'Chest': (3 * e - 2 * prep, -20 * e, 2 * e), 'Neck': (2 * e, -2 * e, 0), 'Head': (3 * e, 0, 8 * e + 3 * gira * e),
    'LeftShoulder': (0, 0, 3 * e),
    'RightUpperArm': (14 * e, 0, 4 * e), 'RightLowerArm': (-14 * e, 0, 0), 'RightHand': (8 * e, 0, 0),
    'Hips': (0, 4 * e, -2 * e),
    'LeftUpperLeg': (-9 * e, 0, 0), 'LeftLowerLeg': (9 * e + 6 * prep, 0, 0), 'RightLowerLeg': (7 * e + 6 * prep, 0, 0), 'RightUpperLeg': (3 * e, 0, 0),
    'LeftFoot': (-3 * e, 0, 0),
  }
  return d, e
EVENTOS = [(9.0, 15.0, 1.0, 0.0), (26.8, 32.4, 1.12, -6.0)]
sc = bpy.context.scene; sc.render.fps = FPS; sc.frame_start = 0; sc.frame_end = int(T * FPS) - 1
ao.animation_data_create(); act = bpy.data.actions.new('Fondo'); ao.animation_data.action = act
fuerza = []
for f in range(0, int(T * FPS)):
  t = f / FPS; base = reposo(t); extra = {}; e_tot = 0
  for a, b, k, g in EVENTOS:
    d, e = apunta(t, a, b, k, g)
    if d:
      extra = suma(extra, d); e_tot = max(e_tot, e)
  P = suma(base, extra); fuerza.append(round(e_tot, 4))
  for bn in pb:
    r = P.get(bn.name, (0, 0, 0)); bn.rotation_euler = tuple(math.radians(x) for x in r)
    bn.keyframe_insert('rotation_euler', frame=f)
import json, os
json.dump({'fps': FPS, 'T': T, 'apunta': fuerza}, open(os.path.join(os.path.dirname(salida), 'apunta.json'), 'w'))
bpy.ops.object.select_all(action='DESELECT')
for o in bpy.data.objects: o.select_set(o.type in ('MESH', 'ARMATURE'))
bpy.ops.export_scene.gltf(filepath=salida, export_format='GLB', use_selection=True, export_animations=True, export_force_sampling=True,
  export_frame_range=True, export_anim_single_armature=True, export_skins=True, export_image_format='JPEG', export_jpeg_quality=92)
print('LISTO', salida)
