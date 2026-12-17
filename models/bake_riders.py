"""Bake office racers and swivel poses with Blender 5, using the game's rigs."""
from pathlib import Path
import sys
from math import radians, sin, cos, pi
sys.dont_write_bytecode = True
sys.path.insert(0, str(Path(__file__).resolve().parent))
from bake_sprites import bpy, Vector, load, action_pose, rotate, lower, replica, studio, DIRECTORY
from bake_props import box, cylinder, material
from bake_cast import export, reset


def chair():
    leather = material('Oxblood leather', (.32, .025, .011), .36)
    black = material('Soft rubber', (.015, .016, .02))
    chrome = material('Brushed aluminium', (.46, .51, .55), .22, .7)
    gold = material('Executive gold', (1, .48, .026), .25, .35)
    red = material('Intake', (.96, .05, .004), .4, .1, .4)
    light = material('Afterburner', (1, .38, .02), .4, .1, 3)
    box('Chair cushion', (0, 0, .52), (.68,.62,.15), leather, .065)
    box('Chair back', (0, .24, .86), (.67,.16,.78), leather, .075)
    box('Gold piping', (0,.325,.85), (.53,.025,.62), gold, .012)
    box('Padded panel', (0,.35,.85), (.49,.045,.57), leather, .022)
    cylinder('Chair lift', (0,0,.29), .058,.37,chrome)
    for i in range(5):
        angle = 2*pi*i/5
        x, y = cos(angle), sin(angle)
        box('Caster arm', (.18*x,.18*y,.15),(.42,.07,.053),chrome,.02,72*i)
        wheel = cylinder('Caster', (.36*x,.36*y,.075),.074,.065,black,True)
        wheel.rotation_euler.z=angle
    for side in (-1, 1):
        x = side*.38
        box('Arm post',(x,-.01,.66),(.055,.055,.33),chrome)
        box('Armrest',(x,-.05,.835),(.10,.41,.061),black)
        for y,r,d,mat in [(0,.137,.83,red),(-.36,.141,.08,gold),(.36,.145,.14,chrome),
                          (.44,.12,.055,black),(.48,.092,.03,light)]:
            cylinder('Booster',(x,y,.465),r,d,mat,True)


def build_rider(boss):
    reset()
    source = bpy.context.scene
    rig, meshes, actions = load('boss' if boss else 'employee')
    pose = action_pose(source,rig,actions['Idle'],1)
    scene = bpy.data.scenes.new('Rider')
    bpy.context.window.scene = scene
    replica(scene,rig,meshes,pose,Vector())
    rider = next(ob for ob in scene.objects if ob.type=='ARMATURE')
    lower(rider, -.005 if not boss else .31)
    axis = (1,0,0)
    for side in ('.L','.R'):
        rotate(rider, 'upperleg01'+side,axis,-89 if boss else -82)
        rotate(rider, 'lowerleg01'+side,axis,77 if boss else 35)
        rotate(rider, 'upperarm01'+side,axis,-52 if boss else -104)
        rotate(rider, 'lowerarm01'+side,axis,-27 if boss else -10)
    if boss:
        before = set(scene.objects)
        chair()
        export('rocket_chair', list(set(scene.objects)-before))
    else:
        before = set(scene.objects)
        bpy.ops.import_scene.gltf(filepath=str(DIRECTORY/'copier.glb'))
        bpy.context.view_layer.update()
        from mathutils import Matrix
        for obj in set(scene.objects)-before:
            if not obj.parent:
                obj.matrix_world = Matrix.Rotation(pi,4,'Z') @ Matrix.Scale(.55,4) @ obj.matrix_world
    return scene


def render(boss):
    # Independent linked instances keep all angles on one transparent texture.
    scene = bpy.context.scene
    camera = bpy.data.objects.new('Camera',bpy.data.cameras.new('Orthographic'))
    scene.collection.objects.link(camera)
    span = 2.45 if boss else 2.72
    direction = Vector((0,1,.16)).normalized()
    camera.location = direction*15 + Vector((0,0,.96 if boss else 1.07))
    camera.rotation_euler = direction.to_track_quat('Z','Y').to_euler()
    camera.data.type = 'ORTHO'
    camera.data.ortho_scale = span*4
    scene.camera = camera
    studio(scene)
    scene.view_settings.exposure=.85
    from mathutils import Matrix
    bpy.context.view_layer.update()
    originals = [obj for obj in scene.objects if obj.type in ('MESH','ARMATURE')]
    for index in range(8):
        dx = (1.5-index%4)*span
        dy = (.5-index//4)*span
        offset = Vector((dx,0,0)) + camera.rotation_euler.to_matrix() @ Vector((0,dy,0))
        transform = Matrix.Translation(offset) @ Matrix.Rotation(index*pi/4,4,'Z')
        clones = {obj:obj.copy() for obj in originals}
        for obj, clone in clones.items():
            scene.collection.objects.link(clone)
            if obj.parent in clones:
                clone.parent=clones[obj.parent]
            else:
                clone.matrix_world=transform @ obj.matrix_world
            for mod in clone.modifiers:
                if mod.type=='ARMATURE':
                    mod.object=clones[mod.object]
    for obj in originals:
        obj.hide_render=True
    scene.render.resolution_x=1280
    scene.render.resolution_y=640
    scene.render.resolution_percentage=100
    scene.render.image_settings.color_mode='RGBA'
    scene.render.filepath=str(DIRECTORY/('chair_rider.png' if boss else 'copier_rider.png'))
    bpy.ops.render.render(write_still=True)


if __name__ == '__main__':
    for boss in [True, False]:
        build_rider(boss)
        render(boss)
