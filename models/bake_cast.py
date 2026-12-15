"""Create the talking coworkers, the two pursuing bosses, and the hand obstacle.

blender -b -t 8 --python models/bake_cast.py
"""
from math import cos, pi, radians, sin
from pathlib import Path
import sys

import bmesh
import bpy
from mathutils import Vector
import numpy as np

sys.dont_write_bytecode = True
sys.path.insert(0, str(Path(__file__).resolve().parent))
from bake_sprites import action_pose, load, rotate, suit_variant
from bake_props import box, material

OUT = Path(__file__).resolve().parent
BRIEFCASE_PARTS = ('Briefcase', 'Flap clasp', 'Handle mount')


def select(objects):
    bpy.ops.object.select_all(action='DESELECT')
    for ob in objects:
        ob.select_set(True)
    bpy.context.view_layer.objects.active = objects[0]


def export(name, objects, animation=False):
    select(objects)
    bpy.ops.export_scene.gltf(filepath=str(OUT/f'{name}.glb'), export_format='GLB',
                              use_selection=True, use_active_scene=True, export_animations=animation,
                              export_animation_mode='NLA_TRACKS', export_reset_pose_bones=True)


def reset():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.context.scene.render.fps = 24


def slender_mesh(ob):
    for vertex in ob.data.vertices:
        v = vertex.co
        head = max(0, min(1, (v.z - 1.49) / .09))
        if head:
            v.x *= 1 - head * .035
            v.z += head * .009


def pipe(name, points, radius, mat, closed=False):
    data = bpy.data.curves.new(name, 'CURVE')
    data.dimensions = '3D'
    data.resolution_u = 9
    data.bevel_depth = radius
    data.bevel_resolution = 2
    spline = data.splines.new('BEZIER')
    spline.bezier_points.add(len(points)-1)
    spline.use_cyclic_u = closed
    for bp, coords in zip(spline.bezier_points, points):
        bp.co = coords
        bp.handle_left_type = bp.handle_right_type = 'AUTO'
    obj = bpy.data.objects.new(name,data)
    bpy.context.collection.objects.link(obj)
    select([obj])
    bpy.ops.object.convert(target='MESH')
    obj.data.materials.append(mat)
    return obj


def skin_to_head(ob, rig):
    ob.parent = rig
    group = ob.vertex_groups.new(name='head')
    group.add(list(range(len(ob.data.vertices))), 1, 'REPLACE')
    mod = ob.modifiers.new('Head attachment','ARMATURE')
    mod.object = rig
    return ob


def glasses(rig):
    frame = material('Titanium graphite frames',(.026,.040,.053),.31,.62)
    eyeglasses=[]
    for side in (-1,1):
        lock=[]
        for i in range(20):
            a=2*pi*i/20
            # Rounded rectangular contemporary frames.
            round_x = np.sign(cos(a))*abs(cos(a))**.70
            round_z = np.sign(sin(a))*abs(sin(a))**.74
            lock.append((side*.036 + .029*round_x,-.157+side*.004*round_x,1.625+.016*round_z))
        eyeglasses.append(pipe('Rectangular frame',lock,.00245,frame,True))
        eyeglasses.append(pipe('Temple arm',[(side*.065,-.150,1.631),(side*.078,-.087,1.629),
                                             (side*.076,-.018,1.613)],.0028,frame))
    eyeglasses.append(pipe('Eyeglass bridge',[(-.009,-.159,1.63),(0,-.166,1.635),
                                             (.009,-.159,1.63)],.0028,frame))
    return [skin_to_head(ob,rig) for ob in eyeglasses]


def director_hair(meshes):
    for ob in meshes:
        if not ob.name.startswith(('Receding', 'Swept')):
            continue
        for mat in ob.data.materials:
            bsdf = next(node for node in mat.node_tree.nodes if node.type=='BSDF_PRINCIPLED')
            r,g,b,_ = bsdf.inputs['Base Color'].default_value
            color = (r*.58+.11,g*.58+.12,b*.58+.13,1)
            bsdf.inputs['Base Color'].default_value = color
            mat.diffuse_color = color
        for leaf in ob.data.vertices:
            # Higher, shorter sweep over the temples.
            leaf.co.z += .003


def moustache(rig):
    gray = material('Salt-and-pepper moustache',(.089,.075,.064),.78)
    light = material('Silver moustache hairs',(.25,.24,.23),.84)
    strands = []
    for side in (-1,1):
        for i in range(5):
            z = 1.604 + i*.0012
            strands.append(pipe('Moustache sweep',[(side*.002,-.153,z+.003),
                 (side*.010,-.159,z+.002),(side*.022,-.154,z),
                 (side*.029,-.146,z-.004)],.0014,light if i%4 == 0 else gray))
    return [skin_to_head(ob,rig) for ob in strands]


def recolor_suit(meshes, name, cloth, tie):
    suit = next(ob for ob in meshes if ob.name.startswith('Tailored two-piece'))
    mat = suit_variant(suit.active_material, np.array(cloth),np.array(tie))
    mat.name = name
    texture = next(node for node in mat.node_tree.nodes if node.type=='TEX_IMAGE').image
    texture.name = name+' albedo'
    texture.pack()
    suit.data.materials[0] = mat


def make_pursuer(is_director):
    reset()
    name = 'director' if is_director else 'manager'
    rig, meshes, _ = load('boss' if is_director else 'employee')
    rig.name = 'Executive director' if is_director else 'Section manager'
    for mesh in meshes[:]:
        if mesh.name.startswith(BRIEFCASE_PARTS):
            meshes.remove(mesh)
            bpy.data.objects.remove(mesh, do_unlink=True)
    if is_director:
        recolor_suit(meshes,'Plum worsted and gold tie',[1.38,.76,1.50],[1.40,.81,.12])
        director_hair(meshes)
        meshes.extend(moustache(rig))
        rig.scale = (1.15,1.10,.98)
    else:
        recolor_suit(meshes,'Ink navy and sky-blue tie',[.68,.94,1.29],[.15,.65,1.35])
        for mesh in meshes:
            slender_mesh(mesh)
        meshes.extend(glasses(rig))
        rig.scale = (.96,1,1.025)
        # Open the fingers that held the briefcase.
        for track in rig.animation_data.nla_tracks:
            action = track.strips[0].action
            channel = next(bag for layer in action.layers for strip in layer.strips
                           for bag in strip.channelbags)
            for curve in channel.fcurves:
                if any(f'finger{i}-' in curve.data_path for i in (2,3,4,5)) and '.R"' in curve.data_path:
                    if curve.data_path.endswith('rotation_quaternion'):
                        for key in curve.keyframe_points:
                            key.co.y = 1.0 if curve.array_index == 0 else 0.0
                        curve.update()
    export(name,[rig,*meshes],True)


def evaluated_copy(ob, name=None):
    dg = bpy.context.evaluated_depsgraph_get()
    evaluated = ob.evaluated_get(dg)
    mesh = bpy.data.meshes.new_from_object(evaluated, preserve_all_data_layers=True, depsgraph=dg)
    mesh.transform(ob.matrix_world)
    piece = bpy.data.objects.new(name or ob.name,mesh)
    bpy.context.collection.objects.link(piece)
    return piece


def coworker_pair():
    reset()
    scene = bpy.context.scene
    posed = []
    for index, side in enumerate((-1,1)):
        rig, meshes, tracks = load('employee')
        parts = [ob for ob in meshes if not ob.name.startswith(BRIEFCASE_PARTS)]
        colors = ([.78,1.12,1.07],[.26,.91,.80]) if index == 0 else ([1.38,1.13,.84],[1,.50,.11])
        recolor_suit(parts,('Petrol' if index==0 else 'Walnut')+' office suit',*colors)
        pose = action_pose(scene,rig,tracks['Idle'],1)
        for bone in rig.pose.bones:
            bone.rotation_mode='QUATERNION'
            bone.matrix_basis=pose[bone.name]
        rotate(rig,'head',(0,0,1),5*side)
        if index == 0:
            rotate(rig,'upperarm01.L',(1,0,0),-24)
            rotate(rig,'lowerarm01.L',(1,0,0),-53)
        else:
            rotate(rig,'upperarm01.R',(1,0,0),-17)
            rotate(rig,'lowerarm01.R',(1,0,0),-35)
            parts.extend(glasses(rig))
            rig.scale=(.98,1,.945)
        rig.rotation_mode = 'XYZ'
        rig.rotation_euler = (0, 0, radians(-48*side))
        rig.location=(side*.34, .07*side, 0)
        bpy.context.view_layer.update()
        posed.extend(evaluated_copy(ob, f'Coworker {index+1} · {ob.name}') for ob in parts)
        for ob in [rig,*meshes,*[o for o in parts if o not in meshes]]:
            bpy.data.objects.remove(ob,do_unlink=True)
    export('chatting_staff',posed)


def arm():
    reset()
    rig, meshes, _ = load('boss')
    rig.data.pose_position = 'REST'
    bpy.context.view_layer.update()
    elbow = rig.data.bones['lowerarm01.R'].head_local.copy()
    wrist = rig.data.bones['wrist.R'].head_local.copy()
    axis = (wrist-elbow).normalized()
    pieces=[]
    for original in meshes:
        if not original.name.startswith(('Face and hands', 'Tailored two-piece')):
            continue
        allowed={g.index for g in original.vertex_groups if '.R' in g.name and
                g.name.startswith(('lowerarm01','wrist','finger'))}
        piece = evaluated_copy(original,'Grasping hand' if original.name.startswith('Face') else 'Suit sleeve')
        coords = [v.co.copy() for v in piece.data.vertices]
        arm_verts = [sum(w.weight for w in v.groups if w.group in allowed) > .40
                     and (coords[v.index]-elbow).dot(axis) > -.02 for v in original.data.vertices]
        bm=bmesh.new()
        bm.from_mesh(piece.data)
        bmesh.ops.delete(bm,geom=[v for v in bm.verts if not arm_verts[v.index]],context='VERTS')
        if piece.name.startswith('Suit sleeve'):
            rim = [edge for edge in bm.edges if edge.is_boundary and
                   all((vertex.co-elbow).dot(axis) < .045 for vertex in edge.verts)]
            bmesh.ops.holes_fill(bm, edges=rim, sides=64)
        bm.to_mesh(piece.data)
        bm.free()
        pieces.append(piece)

    hand = next(piece for piece in pieces if piece.name.startswith('Grasping'))
    sleeve = next(piece for piece in pieces if piece.name.startswith('Suit sleeve'))
    hand_center = sum((v.co for v in hand.data.vertices),Vector()) / len(hand.data.vertices)
    sleeve_center = sum((v.co for v in sleeve.data.vertices),Vector()) / len(sleeve.data.vertices)
    turn = (hand_center-sleeve_center).normalized().rotation_difference(Vector((-1,0,0)))
    center = hand_center.lerp(sleeve_center,.55)
    for piece in pieces:
        for vertex in piece.data.vertices:
            vertex.co = turn @ (vertex.co-center)
        piece.data.update()
    export('boss_arm',pieces)


if __name__ == '__main__':
    make_pursuer(False)
    make_pursuer(True)
    coworker_pair()
    arm()
