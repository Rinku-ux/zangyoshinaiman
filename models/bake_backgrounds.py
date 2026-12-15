"""Render and export the three repeating 2.5D backgrounds in Blender 5.

blender -b -t 8 --python models/bake_backgrounds.py
"""
from math import cos, pi, sin
from pathlib import Path

import bpy
from mathutils import Vector

OUT = Path(__file__).resolve().parent / 'backgrounds'
SPAN = 18
OUTPUT_SIZE = (1728, 648)
OUT.mkdir(exist_ok=True)


def paint(name, rgb, roughness=.62, metal=0, glow=0, grain=0):
    mat = bpy.data.materials.new(name)
    mat.diffuse_color = (*rgb, 1)
    mat.use_nodes = True
    nodes = mat.node_tree.nodes
    links = mat.node_tree.links
    bsdf = next(node for node in nodes if node.type == 'BSDF_PRINCIPLED')
    bsdf.inputs['Base Color'].default_value = (*rgb, 1)
    bsdf.inputs['Roughness'].default_value = roughness
    bsdf.inputs['Metallic'].default_value = metal
    bsdf.inputs['Emission Color'].default_value = (*rgb, 1)
    bsdf.inputs['Emission Strength'].default_value = glow
    if grain:
        noise = nodes.new('ShaderNodeTexNoise')
        noise.inputs['Scale'].default_value = 28
        noise.inputs['Detail'].default_value = 2
        bump = nodes.new('ShaderNodeBump')
        bump.inputs['Strength'].default_value = grain
        bump.inputs['Distance'].default_value = .03
        links.new(noise.outputs['Fac'], bump.inputs['Height'])
        links.new(bump.outputs['Normal'], bsdf.inputs['Normal'])
    return mat


def box(name, x, y, z, w, d, h, mat, bevel=.025):
    bpy.ops.mesh.primitive_cube_add(size=1,location=(x,y,z))
    ob = bpy.context.object
    ob.name = name
    ob.dimensions = (w,d,h)
    bpy.ops.object.transform_apply(location=False,rotation=False,scale=True)
    ob.data.materials.append(mat)
    if bevel:
        edge = ob.modifiers.new('Edge highlights','BEVEL')
        edge.width = bevel
        edge.segments = 2
        ob.modifiers.new('Hard surface normals','WEIGHTED_NORMAL')
    return ob


def round_mesh(name, loc, scale, mat, sphere=False):
    if sphere:
        bpy.ops.mesh.primitive_uv_sphere_add(segments=12,ring_count=8,location=loc)
    else:
        bpy.ops.mesh.primitive_cylinder_add(vertices=32,location=loc,radius=1,depth=2)
    ob=bpy.context.object
    ob.name=name
    ob.scale=scale
    ob.data.materials.append(mat)
    for polygon in ob.data.polygons:
        polygon.use_smooth = sphere or len(polygon.vertices)==4
    return ob


def label(message, x, y, z, size, mat):
    data=bpy.data.curves.new(message,'FONT')
    data.body=message
    data.align_x='CENTER'
    data.align_y='CENTER'
    data.size=size
    ob=bpy.data.objects.new(message,data)
    bpy.context.collection.objects.link(ob)
    ob.location=(x,y,z)
    ob.rotation_euler.x=pi/2
    data.materials.append(mat)


def line_light(name, x, y, z, width, color, power):
    light=bpy.data.lights.new(name,'AREA')
    light.shape='RECTANGLE'
    light.size=width
    light.size_y=.65
    light.energy=power
    light.color=color
    ob=bpy.data.objects.new(name,light)
    bpy.context.scene.collection.objects.link(ob)
    ob.location=(x,y,z)


def plant(x,y,scale,colors):
    pot, leaf, leaf_light = colors
    round_mesh('Ceramic planter',(x,y,.29*scale),(.33*scale,.33*scale,.29*scale),pot)
    stem=round_mesh('Plant stems',(x,y,.76*scale),(.031*scale,.031*scale,.43*scale),leaf)
    stem.rotation_euler.y=.08
    for i in range(11):
        a=i*2.399
        spread=(.26+(i%3)*.09)*scale
        ob=round_mesh('Foliage',(x+cos(a)*spread,y+sin(a)*spread,(.82+i*.048)*scale),
                      (.27*scale,.12*scale,.082*scale),leaf if i%3 else leaf_light,True)
        ob.rotation_euler=(.35,-.46,a)


def office():
    wall=paint('Warm limestone',(.48,.39,.32),grain=.2)
    beam=paint('Chocolate window frames',(.085,.075,.069),.48,.11)
    sill=paint('Honed stone sill',(.58,.46,.35),.37,grain=.17)
    wood=paint('Smoked oak',(.25,.142,.079),.54,grain=.15)
    dark=paint('Monitor and chair felt',(.047,.067,.076),.60)
    muted=paint('Velvet paper folders',(.15,.27,.29))
    screen=paint('Standby screen',(.11,.30,.37),.42,0,.24)
    white=paint('Paper and wall clock',(.75,.71,.62))
    lamp=paint('Warm ceiling diffuser',(.93,.72,.46),.35,0,2.1)
    leaf=paint('Rubber plant green',(.066,.19,.109),.44)
    leaf_light=paint('Backlit foliage',(.16,.29,.102),.52)
    box('Continuous stone bulkhead',0,4,6.02,54,.68,1.35,wall)
    box('Low wall under glazing',0,4,.60,54,.42,1.45,wall)
    box('Continuous sill',0,3.69,1.36,54,.42,.085,sill)
    box('Dark ceiling fascia',0,3.01,5.72,54,.41,.28,beam)
    box('Warm indirect strip',0,2.78,5.63,54,.05,.045,lamp,.008)
    for i in range(-7,8):
        x=i*3.60
        box('Window mullion',x,3.87,3.4,.077,.16,4.02,beam,.008)
        if i%5 in (1,3):
            box('Stone window pier',x+.05,3.56,3.41,.62,.47,4.24,wall,.055)
        box('Linear ceiling light',x+.9,1.5,5.75,2.05,.15,.075,lamp)
        line_light('Office bounce',x+.9,1.5,5.7,2.15,(1,.74,.49),230)

    for offset in (-SPAN,0,SPAN):
        for j, local in enumerate((-6.8,-2.25,3.,7.00)):
            x=offset+local
            box('Desk top',x,2.17,1.00,2.23,.86,.12,wood,.037)
            for side in (-1,1):
                box('Slim desk support',x+.91*side,2.19,.48,.095,.68,.96,dark)
            box('Desk drawer bank',x+.74,2.22,.50,.39,.62,.86,sill)
            for h in (.28,.50,.71):
                box('Drawer pull',x+.74,1.892,h,.17,.045,.032,dark,.009)
            m=x+(-.40 if j%2 else .21)
            box('Monitor stand',m,2.37,1.16,.16,.19,.27,dark,.022)
            box('Monitor housing',m,2.36,1.48,.75,.10,.48,dark,.035)
            box('Dim office monitor',m,2.304,1.48,.67,.012,.40,screen,.012)
            for k in range(3):
                box('Small UI stripe',m-.055,2.296,1.55-k*.047,.38-k*.058,.005,.010,white,.002)
            box('Keyboard',m,1.96,1.079,.53,.19,.036,dark,.018)
            for k in range(3):
                box('Document stack',x-.74,2.21,1.075+k*.026,.34,.28,.025,white,.004)
            box('Office chair seat',m-.1,1.58,.57,.51,.48,.09,muted,.04)
            box('Office chair back',m-.1,1.38,.83,.53,.11,.46,muted,.06)
            round_mesh('Chair column',(m-.1,1.58,.31),(.046,.046,.24),dark)
        for local in (-4.48,5.40):
            plant(offset+local,2.65,1.16,(sill,leaf,leaf_light))
        clock=round_mesh('Clock frame',(offset+1.11,3.42,5.14),(.35,.35,.08),beam)
        clock.rotation_euler.x=pi/2
        face=round_mesh('Clock dial',(offset+1.11,3.33,5.14),(.305,.305,.012),white)
        face.rotation_euler.x=pi/2
        box('Minute hand',offset+1.11,3.30,5.23,.026,.014,.18,beam,.005)
        box('Hour hand',offset+1.11,3.30,5.06,.032,.014,.16,beam,.005)


def hall():
    stone=paint('Blue-grey architectural stone',(.22,.30,.36),.59,grain=.22)
    edge=paint('Polished stone surround',(.35,.45,.50),.34,.20,grain=.12)
    metal=paint('Brushed stainless doors',(.43,.50,.53),.32,.67,grain=.18)
    dark=paint('Black control plates',(.023,.041,.053),.41)
    cool=paint('Neutral ceiling luminaires',(.68,.83,.86),.32,0,2.0)
    amber=paint('Floor indicator',(.91,.48,.115),.45,0,1.45)
    teal=paint('Wayfinding enamel',(.017,.18,.15),.46)
    green=paint('Exit lettering',(.44,.88,.62),.41,0,.75)
    wood=paint('Walnut bench',(.24,.126,.066),.55,grain=.12)
    box('Wall behind doors',0,4.01,2.95,54,.48,6.27,stone,.0)
    box('Continuous kick plate',0,3.67,.20,54,.28,.40,dark)
    box('Upper perforated fascia',0,3.40,5.90,54,.37,1.13,dark)
    box('Continuous transom highlight',0,3.13,5.34,54,.07,.06,cool)
    for i in range(-6,7):
        x=i*4.50
        box('Ceiling fixture',x+1,1.4,5.67,2.9,.34,.09,cool,.04)
        line_light('Cool hall pool',x+1,1.48,5.61,2.9,(.66,.82,1),295)
        box('Long stone join',x+2.25,3.724,3.25,.027,.015,5.84,dark,.0)
        if i%4!=3:
            box('Recessed elevator surround',x,3.52,2.21,2.63,.33,4.42,edge,.065)
            box('Door recess',x,3.319,1.93,2.08,.08,3.83,dark,.022)
            for side in (-1,1):
                box('Steel lift door',x+side*.511,3.27,1.94,1.005,.082,3.80,metal,.02)
                box('Door jamb trim',x+side*1.19,3.17,1.93,.115,.20,3.84,edge,.022)
            box('Lift status glass',x,3.326,4.15,.74,.082,.28,dark,.031)
            label('▼  1F',x,3.277,4.154,.165,amber)
            box('Wall call controls',x+1.53,3.68,1.69,.18,.085,.56,dark,.025)
            for h in (1.56,1.80):
                round_mesh('Illuminated call button',(x+1.53,3.62,h),(.036,.028,.038),amber,True)
        else:
            box('Exit sign housing',x,3.591,4.31,1.27,.19,.38,teal,.035)
            label('EXIT  >',x,3.486,4.31,.24,green)
            box('Bench seat',x+.17,2.98,.64,2.18,.57,.13,wood,.032)
            box('Bench back',x+.17,3.24,1.00,2.18,.10,.40,wood,.030)
            for j in (-.90,.90):
                box('Bench supports',x+.17+j,2.98,.31,.12,.45,.62,dark)
            plant(x-1.64,2.57,.87,(edge,teal,green))


def station():
    blue=paint('Midnight platform steel',(.052,.121,.168),.48,.28)
    pale=paint('Paving and low railing post',(.40,.50,.52),.46,.05,grain=.20)
    metal=paint('Platform trim',(.15,.29,.34),.38,.45)
    ivory=paint('Platform light bars',(.89,.80,.59),.36,0,1.7)
    amber=paint('Tactile warning',(.68,.40,.049),.61,grain=.20)
    navy=paint('Rail canopy back',(.054,.073,.12),.59)
    sign=paint('Railway sign',(.023,.086,.092),.40)
    green=paint('Train departure display',(.23,.77,.67),.44,0,.9)
    terra=paint('Muted orange vending front',(.47,.15,.073),.46)
    box('Trackside retaining wall',0,4.35,.31,54,.38,.72,blue)
    box('Continuous rail',0,3.91,.74,54,.084,.09,metal,.018)
    box('Continuous rail top',0,3.91,1.18,54,.089,.092,metal,.019)
    box('Trackside tactile edge',0,3.25,.107,54,.37,.076,amber)
    box('Canopy roof',0,2.87,5.83,54,2.53,.23,navy,.02)
    box('Light front fascia',0,1.56,5.57,54,.16,.24,blue)
    box('Under-canopy light stripe',0,1.46,5.51,54,.045,.057,ivory,.008)
    for i in range(-8,9):
        x=i*3.6
        box('Painted steel canopy post',x,3.62,2.66,.20,.29,5.29,blue)
        box('Platform post foot',x,3.64,.18,.37,.45,.36,pale,.042)
        box('Post base yellow band',x,3.463,.65,.207,.022,.14,amber,.012)
        box('Canopy brace',x,2.86,5.36,.24,1.75,.18,metal)
        box('Platform light',x+1.23,2.26,5.40,2.13,.27,.082,ivory)
        line_light('Warm platform pool',x+1.23,2.10,5.26,2.1,(1,.78,.42),295)
        for dx in (1.15,2.25):
            box('Narrow guard rail post',x+dx,3.92,.74,.058,.061,1.46,metal,.016)
        if i%5 in (0,3):
            box('Passenger departure board',x+1.18,3.25,4.43,2.09,.14,.62,sign,.05)
            box('Left route color panel',x+.40,3.162,4.43,.37,.035,.51,green,.02)
            label('1',x+.40,3.141,4.447,.32,navy)
            label('18:00   LOCAL',x+1.36,3.159,4.51,.195,ivory)
            label('DEPARTURE  >',x+1.36,3.157,4.31,.104,green)
        elif i%5 == 1:
            for dx in (1.18,2.16):
                box('Bench seat',x+dx,3.16,.58,.93,.47,.13,metal)
                box('Bench back',x+dx,3.37,.87,.93,.12,.34,blue)
                for dd in (-.34,.34):
                    box('Bench feet',x+dx+dd,3.14,.26,.082,.34,.52,metal)
        elif i%5 == 2:
            box('Vending machine',x+1.45,3.63,1.06,1.14,.62,2.11,terra,.052)
            box('Lit vending machine glass',x+1.33,3.30,1.38,.82,.055,1.14,ivory,.025)
            for row in range(3):
                level=1.01+row*.32
                box('Product shelf',x+1.33,3.258,level,.76,.066,.04,blue)
                for col in range(5):
                    box('Drink can',x+.99+col*.154,3.263,level+.113,.105,.074,.17,(metal,green,terra)[(col+row)%3],.019)
            box('Delivery tray',x+1.44,3.29,.36,.58,.065,.20,blue)


def export_set(name, scene):
    bpy.ops.object.select_all(action='DESELECT')
    for ob in scene.objects:
        if ob.type not in {'MESH', 'FONT'}:
            continue
        if ob.dimensions.x > SPAN + 2:
            ob.dimensions.x = SPAN
        bounds = [ob.matrix_world @ Vector(corner) for corner in ob.bound_box]
        if min(point.x for point in bounds) < SPAN/2 and max(point.x for point in bounds) > -SPAN/2:
            ob.select_set(True)

    finish = {'office': (.33,.25,.19), 'hall': (.30,.39,.45), 'station': (.19,.28,.34)}[name]
    selection = list(bpy.context.selected_objects)
    floor = box('Walkable floor',0,1.95,-.069,SPAN,8.8,.13,paint('Floor finish',finish,grain=.22),.012)
    for ob in [*selection, floor]:
        ob.select_set(True)
    bpy.ops.export_scene.gltf(filepath=str(OUT/f'{name}.glb'), export_format='GLB',
                              use_active_scene=True, use_selection=True, export_animations=False)



def bake(name, builder):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    scene=bpy.context.scene
    builder()
    # Orthographic projection keeps the two sides of each tile aligned as it scrolls.
    target=Vector((0,0,3.38))
    direction=Vector((0,-1,.114)).normalized()
    camera=bpy.data.objects.new('Side scrolling camera',bpy.data.cameras.new('Side scrolling camera'))
    scene.collection.objects.link(camera)
    camera.location=target+direction*22
    camera.rotation_euler=direction.to_track_quat('Z','Y').to_euler()
    camera.data.type='ORTHO'
    camera.data.ortho_scale=SPAN
    scene.camera=camera
    for loc, color, energy in [
        ((-4,-7,9),(1,.81,.65) if name=='office' else (.78,.89,1),1.9 if name=='office' else 1.45),
        ((5,-2,4),(.71,.83,1),.65),
    ]:
        light=bpy.data.lights.new('Daylight bounce','SUN')
        light.energy=energy
        light.color=color
        light.angle=.43
        ob=bpy.data.objects.new('Daylight bounce',light)
        scene.collection.objects.link(ob)
        ob.rotation_euler=(-Vector(loc)).to_track_quat('-Z','Y').to_euler()
    scene.render.engine='BLENDER_EEVEE'
    scene.render.film_transparent=True
    scene.view_settings.view_transform='AgX'
    scene.render.resolution_x,scene.render.resolution_y=OUTPUT_SIZE
    scene.render.resolution_percentage=100
    scene.render.image_settings.file_format='PNG'
    scene.render.image_settings.color_mode='RGBA'
    scene.render.filepath=str(OUT/f'{name}.png')
    bpy.ops.render.render(write_still=True)
    export_set(name, scene)


for name,builder in [('office',office),('hall',hall),('station',station)]:
    bake(name,builder)
