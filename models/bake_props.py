"""Create the reusable office GLBs and their 2.5D game atlas.

Run with Blender 5: blender -b -t 8 --python models/bake_props.py
"""
from math import radians
from pathlib import Path

import bpy
from mathutils import Vector

OUT = Path(__file__).resolve().parent
CELL = 384
SPAN = 2.60


def material(name, rgb, rough=.52, metal=0, emission=0):
    mat = bpy.data.materials.new(name)
    mat.diffuse_color = (*rgb, 1)
    mat.use_nodes = True
    bsdf = next(n for n in mat.node_tree.nodes if n.type == 'BSDF_PRINCIPLED')
    bsdf.inputs['Base Color'].default_value = (*rgb, 1)
    bsdf.inputs['Roughness'].default_value = rough
    bsdf.inputs['Metallic'].default_value = metal
    bsdf.inputs['Emission Color'].default_value = (*rgb, 1)
    bsdf.inputs['Emission Strength'].default_value = emission
    return mat


def box(name, xyz, size, mat, bevel=.018, turn=0):
    bpy.ops.mesh.primitive_cube_add(size=1, location=xyz)
    ob = bpy.context.object
    ob.name = name
    ob.dimensions = size
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    ob.rotation_euler.z = radians(turn)
    ob.data.materials.append(mat)
    if bevel:
        mod = ob.modifiers.new('Machined edges', 'BEVEL')
        mod.width = bevel
        mod.segments = 3
        bpy.ops.object.modifier_apply(modifier=mod.name)
        for polygon in ob.data.polygons:
            polygon.use_smooth = True
        normal = ob.modifiers.new('Weighted normals', 'WEIGHTED_NORMAL')
        bpy.ops.object.modifier_apply(modifier=normal.name)
    return ob


def cylinder(name, pos, radius, depth, mat, facing=False):
    bpy.ops.mesh.primitive_cylinder_add(vertices=32, radius=radius, depth=depth, location=pos)
    ob = bpy.context.object
    ob.name = name
    if facing:
        ob.rotation_euler.x = radians(90)
    ob.data.materials.append(mat)
    for polygon in ob.data.polygons:
        polygon.use_smooth = len(polygon.vertices) == 4
    return ob


def text(name, content, pos, size, mat, flat=False, angle=0):
    font = bpy.data.curves.new(name, 'FONT')
    font.body = content
    font.align_x = 'CENTER'
    font.align_y = 'CENTER'
    font.size = size
    ob = bpy.data.objects.new(name, font)
    bpy.context.collection.objects.link(ob)
    ob.location = pos
    ob.rotation_euler = (0 if flat else radians(90), 0, radians(angle))
    bpy.ops.object.select_all(action='DESELECT')
    ob.select_set(True)
    bpy.context.view_layer.objects.active = ob
    bpy.ops.object.convert(target='MESH')
    ob.data.materials.append(mat)
    return ob


def sheet(name, pos, w, h, mat, rz):
    # Thin, curled paper with an unstressed middle and lifted corners.
    points = []
    for j in range(9):
        for i in range(9):
            x = i / 8 - .5
            y = j / 8 - .5
            points.append((x*w, y*h, .028*(2*y)**4 + .046*(2*x)**3*(.3+y)))
    faces = [(j*9+i, j*9+i+1, (j+1)*9+i+1, (j+1)*9+i)
             for j in range(8) for i in range(8)]
    mesh = bpy.data.meshes.new(name)
    mesh.from_pydata(points, [], faces)
    ob = bpy.data.objects.new(name, mesh)
    bpy.context.collection.objects.link(ob)
    ob.location = pos
    ob.rotation_euler.z = radians(rz)
    ob.data.materials.append(mat)
    for polygon in mesh.polygons:
        polygon.use_smooth = True
    bpy.ops.object.select_all(action='DESELECT')
    ob.select_set(True)
    bpy.context.view_layer.objects.active = ob
    mod = ob.modifiers.new('Paper thickness', 'SOLIDIFY')
    mod.thickness = .004
    bpy.ops.object.modifier_apply(modifier=mod.name)


def copier():
    box('Recessed charcoal plinth', (0,0,.12), (1.13,.80,.20), dark, .045)
    box('Main warm-white housing', (0,0,.67), (1.27,.90,1.12), pearl, .055)
    box('Upper graphite module', (0,0,1.10), (1.30,.92,.29), dark, .034)
    box('Recessed output bay', (-.12,-.466,1.05), (.89,.05,.20), black, .015)
    box('Output tray lip', (-.14,-.49,.95), (.93,.14,.05), gray, .015)
    box('Raised scanning cover', (0,0,1.29), (1.31,.92,.14), pearl, .040)
    box('Auto document feeder', (-.10,.06,1.41), (.99,.72,.12), gray, .036)
    box('Feed guide', (-.13,.099,1.48), (.59,.59,.041), dark, .013)
    box('Trapped page', (-.15,-.066,1.510), (.47,.38,.012), ivory, .004, 12)
    for level in (.37,.63):
        box('Paper drawer', (-.027,-.461,level), (1.10,.060,.207), ivory, .032)
        box('Drawer grip', (-.04,-.497,level+.038), (.31,.026,.039), dark, .009)
    box('Control pod', (.44,-.414,1.26), (.40,.255,.14), dark, .02)
    box('Paper jam indicator', (.43,-.548,1.276), (.24,.014,.071), red, .008)
    text('Jam status', 'JAM', (.43,-.558,1.275), .063, white)
    for j in range(6):
        box('Cooling louver', (.638,.17,.40+j*.043), (.010,.32,.018), gray, .004)
    for x in (-.43,.43):
        for y in (-.28,.28):
            cylinder('Roller foot', (x,y,.05), .075,.10,black)


def documents():
    for i in range(6):
        sheet('Loose printed report', (.025*i-.07,-.014*i,.022*i+.025),1.21,1.42,
              ivory if i % 2 else pearl, -13+i*5)
    sheet('Urgent cover sheet', (.038,-.034,.179),1.20,1.40,white, 6)
    box('Urgent heading block', (.012,.29,.205), (.77,.23,.012), red, .012, 6)
    text('Urgent heading', 'URGENT', (.012,.29,.215), .155, white, True,6)
    for i, length in enumerate((.67,.60,.71,.53,.64)):
        box('Report rule', (.045,-.04-i*.085,.191), (length,.017,.005), ink, .001)
    cylinder('Foldback clip', (-.36,.56,.205), .067,.040,steel)
    box('Foldback clip jaws', (-.36,.54,.221), (.15,.088,.054), dark, .012, 6)


def phone():
    box('Anodized housing', (0,0,.12), (.81,1.56,.19), steel, .057)
    box('Dark bezel', (0,0,.222), (.79,1.54,.066), black, .058)
    box('Cover glass', (0,0,.262), (.724,1.45,.030), glass, .038)
    box('Incoming call display', (0,-.04,.281), (.682,1.31,.012), screen, .034)
    box('Speaker grille', (0,.596,.293), (.20,.026,.009), black, .012)
    cylinder('Face camera', (.215,.596,.292), .026,.010,black)
    box('Side lock button', (.415,.34,.141), (.028,.23,.070), dark, .014)
    box('Volume buttons', (-.415,.37,.141), (.028,.31,.063), dark, .014)
    cylinder('Caller badge', (0,.24,.300), .153,.016, red)
    text('Caller initial', '!', (0,.235,.311), .229, white,True)
    text('Caller', 'BOSS', (0,-.012,.298), .147,white,True)
    cylinder('Decline', (0,-.413,.299), .127,.016, red)
    box('Call dash', (0,-.414,.31), (.111,.025,.004), white, .007)
    box('Home indicator', (0,-.641,.293), (.204,.019,.005), white, .009)


def gate():
    for side in (-1,1):
        x = side*.74
        box('Stainless anchoring foot', (x,0,.045), (.36,.83,.09), steel, .034)
        box('Portal column', (x,.11,.87), (.29,.59,1.72), dark, .046)
        box('Brushed steel column facing', (x,-.207,.68), (.235,.025,1.27), steel, .011)
        box('Platform status strip', (x,-.224,1.255), (.057,.025,.39), jade, .012)
        box('Inset safety stripe', (x,-.227,.20), (.195,.019,.10), yellow, .010)
    box('Canopy', (0,.13,1.71), (1.85,.72,.39), dark, .051)
    box('Green enamel sign board', (0,-.235,1.741), (1.54,.038,.24), teal, .015)
    box('Canopy light', (0,-.115,1.51), (1.12,.12,.035), white, .007)
    box('Ticket validation pod', (-.73,-.48,.99), (.32,.34,.23), steel, .044)
    box('Contactless reader', (-.73,-.48,1.12), (.23,.25,.045), teal, .02)
    box('Reader status', (-.73,-.53,1.148), (.12,.084,.012), jade, .01)
    text('Entry arrow', '>', (-.74,-.239,.82), .185, dark)


def bake():
    scene = bpy.context.scene
    # A top-down view makes the screen and cover sheet readable in flight.
    direction = Vector((.39,-.86,.32)).normalized()
    rotation = direction.to_track_quat('Z', 'Y')
    right = rotation @ Vector((1,0,0))
    up = rotation @ Vector((0,1,0))

    for i, (name, build, focus, is_flat) in enumerate([
        ('copier', copier, .765, False),
        ('rush_documents', documents, 0, True),
        ('office_phone', phone, 0, True),
        ('station_gate', gate, .94, False),
    ]):
        old = set(scene.objects)
        build()
        meshes = set(scene.objects) - old
        root = bpy.data.objects.new(name, None)
        scene.collection.objects.link(root)
        bpy.ops.object.select_all(action='DESELECT')
        root.select_set(True)
        for ob in meshes:
            ob.parent = root
            ob.select_set(True)
        bpy.context.view_layer.objects.active = root
        bpy.ops.export_scene.gltf(filepath=str(OUT / f'{name}.glb'), export_format='GLB',
                                  use_active_scene=True, use_selection=True, export_animations=False)
        position = right * ((i%2-.5)*SPAN) + up * ((.5-i//2)*SPAN)
        root.location = position - Vector((0,0,focus))
        if is_flat:
            # Tilt the prop toward the near side for the gameplay artwork.
            root.rotation_euler.x = radians(59)
            root.location -= rotation @ Vector((0, .10, 0))

    camera = bpy.data.objects.new('Prop camera', bpy.data.cameras.new('Prop camera'))
    scene.collection.objects.link(camera)
    camera.location = direction * 12
    camera.rotation_euler = rotation.to_euler()
    camera.data.type = 'ORTHO'
    camera.data.ortho_scale = SPAN*2
    scene.camera = camera
    for name, pos, strength, color in [
        ('Warm key',(-4,-6,7),2.45,(1,.92,.82)),
        ('Blue fill',(4,-2,4),1.25,(.68,.84,1)),
        ('Rim',(3,5,6),1.75,(.80,.89,1)),
    ]:
        data = bpy.data.lights.new(name, 'SUN')
        data.energy = strength
        data.angle = radians(24)
        data.color = color
        light = bpy.data.objects.new(name, data)
        scene.collection.objects.link(light)
        light.rotation_euler = (-Vector(pos)).to_track_quat('-Z','Y').to_euler()
    scene.render.engine = 'BLENDER_EEVEE'
    scene.view_settings.view_transform = 'AgX'
    scene.render.film_transparent = True
    scene.render.resolution_x = scene.render.resolution_y = CELL*2
    scene.render.resolution_percentage = 100
    scene.render.image_settings.color_mode = 'RGBA'
    scene.render.filepath = str(OUT/'office_props.png')
    bpy.ops.render.render(write_still=True)


if __name__ == "__main__":
    bpy.ops.wm.read_factory_settings(use_empty=True)
    dark = material('Graphite enamel',(.032,.063,.093))
    gray = material('Textured gunmetal polymer',(.13,.17,.20))
    black = material('Black rubber',(.009,.014,.019),.74)
    pearl = material('Ceramic white housing',(.78,.82,.85),.29)
    white = material('Clean report paper',(.93,.90,.83),.65)
    ivory = material('Warm recycled paper',(.77,.75,.67),.7)
    ink = material('Printer ink',(.10,.17,.23),.75)
    steel = material('Brushed nickel',(.53,.61,.68),.28,.74)
    glass = material('Tinted cover glass',(.033,.063,.093),.16,.28)
    red = material('Urgency red',(.67,.019,.034),.38,0,.18)
    screen = material('Backlit navy display',(.015,.032,.080),.78,0,.20)
    teal = material('Deep green transit enamel',(.015,.25,.16),.34,.13)
    jade = material('Green reader LEDs',(.035,.78,.31),.31,0,.55)
    yellow = material('Yellow safety reflector',(.93,.53,.025),.41)
    bake()

