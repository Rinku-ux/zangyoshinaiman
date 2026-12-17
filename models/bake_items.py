"""Build the coffee and recovery items and bake the additional 2.5D prop atlas.

Run bake_cast.py first, then:
    blender -b -t 8 --python models/bake_items.py
"""
from math import cos, pi, sin
from pathlib import Path
import sys

import bpy
from mathutils import Matrix, Vector

sys.dont_write_bytecode = True
sys.path.insert(0, str(Path(__file__).resolve().parent))
from bake_cast import export
from bake_props import box, cylinder, material, text
from bake_sprites import studio

OUT = Path(__file__).resolve().parent
SPAN = 2.55
CELL = 384


def lathe(name, stations, materials, segments=64):
    vertices = [(radius*cos(t), radius*sin(t), z)
                for z,radius,_ in stations for t in (i*2*pi/segments for i in range(segments))]
    faces = [(r*segments+i,r*segments+(i+1)%segments,(r+1)*segments+(i+1)%segments,(r+1)*segments+i)
             for r in range(len(stations)-1) for i in range(segments)]
    faces += [tuple(reversed(range(segments))), tuple(range(len(vertices)-segments,len(vertices)))]
    mesh=bpy.data.meshes.new(name)
    mesh.from_pydata(vertices,[],faces)
    ob=bpy.data.objects.new(name,mesh)
    bpy.context.collection.objects.link(ob)
    for mat in materials:
        mesh.materials.append(mat)
    for polygon in mesh.polygons:
        polygon.use_smooth = polygon.index < len(faces)-2
        polygon.material_index = stations[min(polygon.index//segments,len(stations)-1)][2]
    return ob


def coffee():
    paper = material('Warm double-wall paper',(.72,.60,.39),.58)
    lid = material('Cream molded lid',(.89,.83,.69),.43)
    sleeve = material('Chestnut cardboard sleeve',(.115,.025,.013),.72)
    sleeve_trim = material('Gold foil striping',(1,.57,.025),.39,.28)
    dark = material('Lid opening',(.069,.035,.019),.67)
    lathe('Insulated takeaway cup',[
        (.00,.219,0),(.018,.232,0),(.075,.236,0),(.19,.25,2),(.217,.272,3),
        (.237,.273,2),(.547,.312,3),(.562,.312,2),(.583,.299,0),(.736,.318,0),
        (.754,.339,1),(.780,.345,1),(.806,.343,1),(.829,.321,1),(.886,.285,1),(.897,.267,1)
    ],[paper,lid,sleeve,sleeve_trim])
    ob=box('Recessed sip opening',(0,-.215,.897),(.134,.057,.010),dark,.012)
    ob.rotation_euler.z=.03
    cylinder('Embossed lid center',(0,0,.901),.105,.011,lid)
    # A raised lightning bolt stays legible at gameplay scale.
    outline = [(.02,.548),(-.133,.373),(-.022,.373),(-.068,.224),
               (.139,.427),(.034,.427),(.097,.548)]
    mesh = bpy.data.meshes.new('Bolt')
    front = [(x,-.322,z) for x,z in outline]
    mesh.from_pydata(front, [], [list(range(len(front)))])
    bolt = bpy.data.objects.new('Espresso bolt',mesh)
    bpy.context.collection.objects.link(bolt)
    mesh.materials.append(material('Lemon enamel',(1,.78,.034),.34))
    bolt.modifiers.new('Relief','SOLIDIFY').thickness = .069
    edge = bolt.modifiers.new('Soft edge','BEVEL')
    edge.width = .006
    edge.segments = 3


def stamp():
    mint=material('Mint enamel stamp body',(.008,.56,.22),.34,.11)
    green=material('Dark green grip',(.018,.16,.088),.58)
    soft=material('Silicone stamp base',(.031,.075,.046),.74)
    white=material('White recovery inset',(.88,.89,.75),.38)
    metal=material('Satin brass edge',(.60,.45,.21),.30,.60)
    box('Stamp pad', (0,0,.072), (.80,.58,.143), soft,.055)
    box('Stamped brass rim',(0,0,.145),(.81,.60,.061),metal,.024)
    box('Green transit stamp housing',(0,0,.323),(.77,.57,.331),mint,.055)
    box('Handle neck',(0,0,.537),(.33,.29,.13),mint,.049)
    box('Soft press handle',(0,0,.666),(.56,.41,.19),green,.081)
    box('Vertical first-aid inlay',(0,-.29,.321),(.117,.022,.302),white,.012)
    box('Horizontal first-aid inlay',(0,-.29,.321),(.338,.023,.102),white,.012)
    for offset in (-1,1):
        box('Non-slip grip detail',(offset*.236,-.177,.662),(.028,.015,.12),mint,.007)


def overtime_sign():
    frame = material('Charcoal sign frame',(.044,.058,.073),.42,.22)
    metal = material('Brushed steel suspension',(.39,.47,.51),.36,.68)
    caution = material('Amber powder coating',(.84,.40,.035),.46,0,.16)
    cream = material('Warm enamel lightbox',(.90,.74,.34),.43,0,.16)
    box('Rounded steel lightbox', (0,0,.32), (1.67,.21,.58), frame,.062)
    box('Recessed amber face', (0,-.114,.32), (1.54,.031,.45), caution,.044)
    box('Backlit title area', (.076,-.135,.32), (1.29,.013,.323), cream,.020)
    for side in (-1,1):
        box('Safety stripe', (side*.691,-.134,.129), (.117,.010,.047), frame,.008)
        box('Hanger tab', (side*.552,.008,.647), (.10,.088,.130), metal,.018)
        cylinder('Hanger rivet', (side*.552,-.053,.654), .023,.020,frame,True)
    box('Exclamation stroke', (-.654,-.140,.355), (.026,.012,.107), frame,.004)
    box('Exclamation dot', (-.654,-.140,.272), (.026,.012,.026), frame,.006)


def save_item(name,builder):
    before=set(bpy.context.scene.objects)
    builder()
    objects=list(set(bpy.context.scene.objects)-before)
    export(name,objects)
    for ob in objects:
        bpy.data.objects.remove(ob,do_unlink=True)


def render_atlas():
    direction=Vector((.125,-1,.17)).normalized()
    rotation=direction.to_track_quat('Z','Y')
    right=rotation @ Vector((1,0,0))
    up=rotation @ Vector((0,1,0))
    scene=bpy.context.scene
    for i,(name,turn) in enumerate([
        ('overtime_sign',Matrix.Identity(4)),
        ('chatting_staff',Matrix.Identity(4)),
        ('coffee_pickup',Matrix.Rotation(-.10,4,'Z')),
        ('recovery_stamp',Matrix.Rotation(.23,4,'Z') @ Matrix.Rotation(.21,4,'X'))
    ]):
        before=set(scene.objects)
        bpy.ops.import_scene.gltf(filepath=str(OUT/f'{name}.glb'))
        objects=set(scene.objects)-before
        meshes=[ob for ob in objects if ob.type=='MESH']
        points=[turn @ ob.matrix_world @ v.co for ob in meshes for v in ob.data.vertices]
        px=[p.dot(right) for p in points]
        py=[p.dot(up) for p in points]
        mid_x,mid_y=(max(px)+min(px))/2,(max(py)+min(py))/2
        scale=2.10/max(max(px)-min(px),max(py)-min(py))
        offset = right*((i%2-.5)*SPAN-mid_x*scale) + up*((.5-i//2)*SPAN-mid_y*scale)
        transform=Matrix.Translation(offset) @ Matrix.Scale(scale,4) @ turn
        bpy.context.view_layer.update()
        for ob in [o for o in objects if o.parent not in objects]:
            ob.matrix_world=transform @ ob.matrix_world

    camera=bpy.data.objects.new('Prop atlas camera',bpy.data.cameras.new('Prop atlas camera'))
    scene.collection.objects.link(camera)
    camera.location=direction*12
    camera.rotation_euler=rotation.to_euler()
    camera.data.type='ORTHO'
    camera.data.ortho_scale=SPAN*2
    scene.camera=camera
    studio(scene)
    scene.render.resolution_x=scene.render.resolution_y=CELL*2
    scene.render.resolution_percentage=100
    scene.render.image_settings.file_format='PNG'
    scene.render.image_settings.color_mode='RGBA'
    scene.render.filepath=str(OUT/'additional_props.png')
    bpy.ops.render.render(write_still=True)


if __name__ == '__main__':
    bpy.ops.wm.read_factory_settings(use_empty=True)
    save_item('coffee_pickup',coffee)
    save_item('recovery_stamp',stamp)
    save_item('overtime_sign',overtime_sign)
    render_atlas()
