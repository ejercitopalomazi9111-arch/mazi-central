# ANIMA A PALOMAZI para su showcase (Carlos, 12 dic: «anímalo y haz un breve video de presentación»).
# Un solo clip de 21 s a 30 cuadros: respira, camina, saluda, levanta el bastón, mira a los lados y posa.
# Cada parte es una función de pose y se mezclan con fundidos de 0.35 s, así no hay brincos.
# Los ejes se midieron con renders de prueba: brazo derecho Z+ = hacia afuera, antebrazo Z+ = hacia arriba;
# bastón en alto = brazo X-130, mano X-130 (si no, el bastón queda de cabeza); cabeza X- = mira arriba.
#   python3 animar.py <PaloMAZI.blend> <salida.glb>
import bpy, sys, math
blend, salida = sys.argv[-2], sys.argv[-1]
bpy.ops.wm.open_mainfile(filepath=blend)
ao = bpy.data.objects['Armature']; pb = ao.pose.bones
for b in pb: b.rotation_mode = 'XYZ'
FPS, DUR = 30, 21.0
sn = lambda t, per, fase=0: math.sin(2 * math.pi * t / per + fase)
def respira(t):
  return {'Spine': (1.6 * sn(t, 3.4), 0, 0), 'Chest': (1.2 * sn(t, 3.4, .6), 0, 1.5 * sn(t, 6)), 'Neck': (1.5 * sn(t, 3.4, 1), 0, 0),
          'Head': (-2 + 2 * sn(t, 4.1), 0, 7 * sn(t, 6.3)), 'RightUpperArm': (2 * sn(t, 3.4, 2), 0, 3), 'LeftUpperArm': (1.5 * sn(t, 3.4, 2.4), 0, 0)}
def camina(t):
  p = 2 * math.pi * t / 1.05; s = math.sin(p)
  return {'LeftUpperLeg': (-24 * s, 0, 0), 'RightUpperLeg': (24 * s, 0, 0),
          'LeftLowerLeg': (30 * max(0, math.sin(p + 1.3)), 0, 0), 'RightLowerLeg': (30 * max(0, math.sin(p + 1.3 + math.pi)), 0, 0),
          'LeftFoot': (-8 * s, 0, 0), 'RightFoot': (8 * s, 0, 0),
          'RightUpperArm': (-20 * s, 0, 4), 'RightLowerArm': (-8 - 6 * s, 0, 0), 'LeftUpperArm': (7 * s, 0, 0),
          'Spine': (2, 0, 5 * s), 'Chest': (0, 0, -3 * s), 'Head': (0, 0, -2 * s)}
def saluda(t):
  # ¡ADELANTE!: señala al frente con el brazo estirado (saludar con la mano emplumada se leía como una tabla)
  e = min(1, t / .5); e = e * e * (3 - 2 * e); empuje = 4 * math.sin(min(1, max(0, (t - .5) / .35)) * math.pi)
  return {'RightUpperArm': (-82 * e - empuje, 0, 8 * e), 'RightLowerArm': (-8 * e, 0, 0), 'RightHand': (10 * e, 0, 0),
          'Chest': (2 * e, 0, -8 * e), 'Spine': (2 * e, 0, -4 * e), 'Head': (4 * e, 0, -10 * e), 'Neck': (2 * e, 0, -4 * e),
          'RightUpperLeg': (-10 * e, 0, 0), 'RightLowerLeg': (8 * e, 0, 0)}
def poder(t):
  e = min(1, t / .6); e = e * e * (3 - 2 * e)
  return {'LeftUpperArm': (-130 * e, 0, 0), 'LeftLowerArm': (0, 0, 0), 'LeftHand': (-130 * e, 0, 0),
          'Head': (-14 * e, 0, 6 * e), 'Spine': (-6 * e, 0, 0), 'Chest': (-5 * e, 0, 0),
          'RightUpperArm': (-10 * e, 0, 35 * e), 'RightLowerArm': (0, 0, 20 * e),
          'LeftUpperLeg': (-8 * e, 0, 0), 'RightUpperLeg': (6 * e, 0, 0)}
def mira(t):
  g = 38 * math.sin(2 * math.pi * t / 2.6)
  return {**respira(t), 'Head': (-6, 0, g), 'Neck': (0, 0, g * .3), 'Chest': (0, 0, g * .12)}
def pose_final(t):
  return {**respira(t), 'Head': (-8, 0, 8), 'Chest': (-2, 0, 0)}     # de pie, firme: el brazo derecho cae natural (el de antes quedaba torcido)
PARTES = [(0.0, 6.6, respira), (6.6, 9.7, camina), (9.7, 12.6, saluda), (12.6, 16.1, poder), (16.1, 18.6, mira), (18.6, 21.0, pose_final)]
F = .35
def pose(t):
  total = {}; peso_t = 0
  for a, b, fn in PARTES:
    w = min(1, max(0, (t - a + F / 2) / F)) * min(1, max(0, (b + F / 2 - t) / F))
    if w <= 0: continue
    for k, v in fn(t - a).items():
      acc = total.setdefault(k, [0, 0, 0, 0])
      for j in range(3): acc[j] += v[j] * w
      acc[3] += w
    peso_t += w
  return {k: tuple(v[j] / max(peso_t, 1e-6) for j in range(3)) for k, v in total.items()}
sc = bpy.context.scene; sc.render.fps = FPS; sc.frame_start = 0; sc.frame_end = int(DUR * FPS)
ao.animation_data_create(); act = bpy.data.actions.new('Showcase'); ao.animation_data.action = act
for f in range(0, int(DUR * FPS) + 1):
  P = pose(f / FPS)
  for b in pb:
    r = P.get(b.name, (0, 0, 0)); b.rotation_euler = tuple(math.radians(x) for x in r)
    b.keyframe_insert('rotation_euler', frame=f)
bpy.ops.object.select_all(action='DESELECT')
for o in bpy.data.objects: o.select_set(o.type in ('MESH', 'ARMATURE'))
bpy.ops.export_scene.gltf(filepath=salida, export_format='GLB', use_selection=True, export_animations=True, export_force_sampling=True,
  export_frame_range=True, export_anim_single_armature=True, export_skins=True, export_image_format='JPEG', export_jpeg_quality=92)
print('LISTO', salida)
