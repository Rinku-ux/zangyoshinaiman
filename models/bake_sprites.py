"""Bake the game atlases from the rigged character GLBs using Blender 5.

Run from the project directory with:
    blender -b -t 8 --python models/bake_sprites.py
"""
from pathlib import Path
from math import radians, sin, pi
import bpy
import numpy as np
from mathutils import Quaternion, Vector

DIRECTORY = Path(__file__).resolve().parent
CELL = 256
SPAN = 2.45
COLUMNS = 6
RUN_FRAMES = 12
FORWARD = Vector((-0.86, -0.51, 0.11)).normalized()
CAMERA_ROTATION = FORWARD.to_track_quat('Z', 'Y')
RIGHT = CAMERA_ROTATION @ Vector((1, 0, 0))
UP = CAMERA_ROTATION @ Vector((0, 1, 0))


def load(name):
    before = set(bpy.data.objects)
    bpy.ops.import_scene.gltf(filepath=str(DIRECTORY / f'{name}.glb'))
    objects = set(bpy.data.objects) - before
    rig, = (obj for obj in objects if obj.type == 'ARMATURE')
    meshes = [obj for obj in objects if obj.type == 'MESH' and obj.parent == rig]
    tracks = {track.name: track.strips[0].action for track in rig.animation_data.nla_tracks}
    return rig, meshes, tracks


def action_pose(scene, rig, action, frame):
    rig.animation_data_clear()
    rig.animation_data_create()
    rig.animation_data.action = action
    rig.animation_data.action_slot = action.slots[0]
    scene.frame_set(frame)
    pose = {bone.name: bone.matrix_basis.copy() for bone in rig.pose.bones}
    rig.animation_data_clear()
    return pose


def rotate(rig, bone, axis, angle):
    part = rig.pose.bones[bone]
    basis = part.bone.matrix_local.to_quaternion()
    local_turn = basis.inverted() @ Quaternion(axis, radians(angle)) @ basis
    part.rotation_mode = 'QUATERNION'
    part.rotation_quaternion = local_turn @ part.rotation_quaternion


def lower(rig, amount):
    root = rig.pose.bones['root']
    root.location += root.bone.matrix_local.to_quaternion().inverted() @ Vector((0, 0, -amount))


def extra_pose(rig, name):
    axis = (1, 0, 0)
    if name == 'jump_up':
        rotate(rig, 'spine03', axis, 12)
        lower(rig, .05)
        rotate(rig, 'upperleg01.L', axis, -50)
        rotate(rig, 'lowerleg01.L', axis, 56)
        rotate(rig, 'upperleg01.R', axis, -22)
        rotate(rig, 'lowerleg01.R', axis, 38)
        rotate(rig, 'lowerarm01.L', axis, -54)
    elif name == 'jump_down':
        rotate(rig, 'spine03', axis, -7)
        rotate(rig, 'upperleg01.L', axis, -20)
        rotate(rig, 'lowerleg01.L', axis, 30)
        rotate(rig, 'upperleg01.R', axis, -38)
        rotate(rig, 'lowerleg01.R', axis, 53)
        rotate(rig, 'upperarm01.L', axis, -47)
    elif name == 'slide':
        lower(rig, .69)
        rotate(rig, 'spine05', axis, -69)
        rotate(rig, 'head', axis, 46)
        rotate(rig, 'upperleg01.L', axis, -89)
        rotate(rig, 'lowerleg01.L', axis, 6)
        rotate(rig, 'upperleg01.R', axis, -108)
        rotate(rig, 'lowerleg01.R', axis, 27)
        rotate(rig, 'upperarm01.R', axis, -21)
        rotate(rig, 'lowerarm01.R', axis, -12)
        rotate(rig, 'upperarm01.L', axis, -33)
    elif name == 'guard':
        lower(rig, .095)
        rotate(rig, 'spine05', axis, 11)
        rotate(rig, 'upperleg01.L', axis, -20)
        rotate(rig, 'upperleg01.R', axis, -17)
        rotate(rig, 'lowerleg01.L', axis, 26)
        rotate(rig, 'lowerleg01.R', axis, 23)
        rotate(rig, 'upperarm01.L', axis, -54)
        rotate(rig, 'lowerarm01.L', axis, -88)
        rotate(rig, 'upperarm01.L', (0, 0, 1), -26)
        rotate(rig, 'upperarm01.R', axis, -13)

    elif name == 'boss_run':
        rotate(rig, 'upperarm01.R', axis, 38)
        rotate(rig, 'lowerarm01.R', axis, -33)
    elif name == 'throw_windup':
        rotate(rig, 'spine03', (0, 0, 1), -13)
        rotate(rig, 'head', (0, 0, 1), 10)
        rotate(rig, 'upperarm01.R', axis, 26)
        rotate(rig, 'lowerarm01.R', axis, -125)
        rotate(rig, 'upperarm01.L', axis, -28)
    elif name == 'throw_release':
        rotate(rig, 'spine05', axis, 15)
        rotate(rig, 'spine03', (0, 0, 1), 14)
        rotate(rig, 'upperarm01.R', axis, -78)
        rotate(rig, 'lowerarm01.R', axis, -18)
        rotate(rig, 'upperarm01.L', axis, 23)


def suit_variant(material, cloth, tie):
    variant = material.copy()
    node = next(node for node in variant.node_tree.nodes if node.type == 'TEX_IMAGE')
    image = node.image.copy()
    pixels = np.empty(len(image.pixels), dtype=np.float32)
    image.pixels.foreach_get(pixels)
    rgb = pixels.reshape(-1, 4)[:, :3]
    r, g, b = rgb.T.copy()
    is_tie = (r > .06) & (r > g * 1.5) & (r > b * 1.4)
    fabric = (np.max(rgb, axis=1) < .31) & ~is_tie
    rgb[fabric] *= cloth
    rgb[is_tie] = np.clip(r[is_tie, None] * tie, 0, 1)
    image.pixels.foreach_set(pixels)
    node.image = image
    return variant


def replica(scene, rig, meshes, pose, position, special=None):
    copy = rig.copy()
    scene.collection.objects.link(copy)
    copy.animation_data_clear()
    copy.location += position
    for bone in copy.pose.bones:
        bone.rotation_mode = 'QUATERNION'
        bone.matrix_basis = pose[bone.name]
    if special:
        extra_pose(copy, special)
    for original in meshes:
        mesh = original.copy()
        scene.collection.objects.link(mesh)
        mesh.parent = copy
        for modifier in mesh.modifiers:
            if modifier.type == 'ARMATURE':
                modifier.object = copy


def sunlight(scene, name, position, color, energy, angle):
    data = bpy.data.lights.new(name, 'SUN')
    data.energy = energy
    data.color = color
    data.angle = radians(angle)
    light = bpy.data.objects.new(name, data)
    scene.collection.objects.link(light)
    light.rotation_euler = (-Vector(position)).to_track_quat('-Z', 'Y').to_euler()


def studio(scene):
    scene.world = bpy.data.worlds.new('Neutral')
    scene.world.use_nodes = True
    nodes = scene.world.node_tree.nodes
    background = nodes.new('ShaderNodeBackground')
    background.inputs['Color'].default_value = (.18, .18, .18, 1)
    background.inputs['Strength'].default_value = .22
    output = nodes.new('ShaderNodeOutputWorld')
    scene.world.node_tree.links.new(background.outputs['Background'], output.inputs['Surface'])
    sunlight(scene, 'Key', (-4, -5, 7), (1, .87, .76), 2.0, 26)
    sunlight(scene, 'Fill', (-6, 4, 4), (.72, .84, 1), .8, 35)
    sunlight(scene, 'Rim', (4, 3, 6), (.82, .89, 1), 1.7, 20)
    scene.render.engine = 'BLENDER_EEVEE'
    scene.view_settings.view_transform = 'AgX'
    scene.render.film_transparent = True


def bake_boss_portraits(source, rig, meshes, tracks):
    pose = action_pose(source, rig, tracks['Idle'], 1)
    scene = bpy.data.scenes.new('Boss reaction portraits')
    bpy.context.window.scene = scene

    direction = Vector((-.29, -.95, .09)).normalized()
    rotation = direction.to_track_quat('Z', 'Y')
    right = rotation @ Vector((1, 0, 0))
    portrait_span = .325
    for index in range(2):
        position = right * (index - .5) * portrait_span
        replica(scene, rig, meshes, pose, position)
        portrait = [obj for obj in scene.collection.objects if obj.type == 'ARMATURE'][-1]
        if index == 1:
            rotate(portrait, 'head', (1, 0, 0), -21)
            rotate(portrait, 'head', (0, 1, 0), 16)
        else:
            rotate(portrait, 'head', (1, 0, 0), 5)

    camera = bpy.data.objects.new('Portrait camera', bpy.data.cameras.new('Portrait camera'))
    scene.collection.objects.link(camera)
    camera.location = Vector((0, -.032, 1.66)) + direction * 3
    camera.rotation_euler = rotation.to_euler()
    camera.data.type = 'ORTHO'
    camera.data.ortho_scale = portrait_span * 2
    scene.camera = camera
    studio(scene)
    scene.view_settings.exposure = .95
    scene.render.resolution_x = 768
    scene.render.resolution_y = 384
    scene.render.resolution_percentage = 100
    scene.render.image_settings.file_format = 'PNG'
    scene.render.image_settings.color_mode = 'RGBA'
    scene.render.filepath = str(DIRECTORY / 'boss_faces.png')
    bpy.ops.render.render(write_still=True)
    bpy.context.window.scene = source


def fabric(meshes, rear=False):
    for obj in meshes:
        if not obj.name.startswith('Tailored'):
            continue
        tree = obj.active_material.node_tree
        cloth = next(node for node in tree.nodes if node.type == 'BSDF_PRINCIPLED')
        cloth.inputs['Sheen Weight'].default_value = .13
        cloth.inputs['Roughness'].default_value = .66
        weave = tree.nodes.new('ShaderNodeTexNoise')
        weave.inputs['Scale'].default_value = 240
        bump = tree.nodes.new('ShaderNodeBump')
        bump.inputs['Strength'].default_value = .22
        bump.inputs['Distance'].default_value = .001
        tree.links.new(weave.outputs['Fac'], bump.inputs['Height'])
        if rear:
            # Stretch a second normal layer across the grain of the wool.
            # Generated coordinates stay anchored to the suit during animation.
            coords = tree.nodes.new('ShaderNodeTexCoord')
            stretch = tree.nodes.new('ShaderNodeVectorMath')
            stretch.operation = 'MULTIPLY'
            stretch.inputs[1].default_value = (1.1, 1.5, 6.5)
            folds = tree.nodes.new('ShaderNodeTexNoise')
            folds.inputs['Scale'].default_value = 5.5
            folds.inputs['Detail'].default_value = 1.0
            folds.inputs['Distortion'].default_value = .24
            crease = tree.nodes.new('ShaderNodeBump')
            crease.inputs['Strength'].default_value = .31
            crease.inputs['Distance'].default_value = .014
            tree.links.new(coords.outputs['Generated'], stretch.inputs[0])
            tree.links.new(stretch.outputs[0], folds.inputs['Vector'])
            tree.links.new(folds.outputs['Fac'], crease.inputs['Height'])
            tree.links.new(crease.outputs['Normal'], bump.inputs['Normal'])
        tree.links.new(bump.outputs['Normal'], cloth.inputs['Normal'])


def bake(name, rear=False):
    source = bpy.context.scene
    names = ('employee',) if name == 'employee' else ('boss', 'manager', 'director')
    characters = [load(character) for character in names]
    frames = []
    for index, (rig, meshes, tracks) in enumerate(characters):
        employee = name == 'employee'
        if employee or rear:
            fabric(meshes, rear)
        count = 24 if employee else RUN_FRAMES
        for frame in range(count):
            pose = action_pose(source, rig, tracks['Run'], 1 + frame * (24 // count))
            if employee:
                # Let the case trail the right arm through each change in direction.
                phase = 2 * pi * frame / count
                rotate(rig, 'wrist.R', (1, 0, 0), 7 * sin(phase - .78))
                pose['wrist.R'] = rig.pose.bones['wrist.R'].matrix_basis.copy()
            if rear:
                swing = sin(2*pi*frame/count)
                rotate(rig, 'spine03', (0,0,1), 5*swing)
                pose['spine03'] = rig.pose.bones['spine03'].matrix_basis.copy()
                if name == 'boss' and index == 1:
                    # The section manager runs without the employee's case.
                    rotate(rig, 'lowerarm01.R', (1,0,0), -54)
                    rotate(rig, 'upperarm01.R', (1,0,0), 7 + 30*swing)
                    for bone in ('lowerarm01.R', 'upperarm01.R'):
                        pose[bone] = rig.pose.bones[bone].matrix_basis.copy()
            special = 'boss_run' if name == 'boss' and index == 0 else None
            frames.append((rig, meshes, pose, special))
    rig, meshes, tracks = characters[0]
    idle = action_pose(source, rig, tracks['Idle'], 1)
    specials = ('jump_up', 'jump_down', 'slide', 'guard') if name == 'employee' else (
        'jump_up', 'jump_down', 'slide', 'throw_windup', 'throw_release'
    )
    frames.extend((rig, meshes, idle, special) for special in specials)
    rows = (len(frames) + COLUMNS - 1) // COLUMNS
    scene = bpy.data.scenes.new(name + ' sprite atlas')
    bpy.context.window.scene = scene
    for index, (rig, meshes, pose, special) in enumerate(frames):
        col, row = index % COLUMNS, index // COLUMNS
        horizontal = (col - (COLUMNS - 1) / 2) * SPAN
        vertical = ((rows - 1) / 2 - row) * SPAN - .96
        replica(scene, rig, meshes, pose, RIGHT * horizontal + UP * vertical, special)

    camera = bpy.data.objects.new('Atlas camera', bpy.data.cameras.new('Atlas camera'))
    scene.collection.objects.link(camera)
    camera.location = FORWARD * 28
    camera.rotation_euler = CAMERA_ROTATION.to_euler()
    camera.data.type = 'ORTHO'
    camera.data.ortho_scale = SPAN * max(COLUMNS, rows)
    scene.camera = camera
    studio(scene)
    if name == 'employee':
        sunlight(scene, 'Sunset edge', (2, -4, 2), (1, .62, .32), 3.2, 12)
        scene.view_settings.look = 'AgX - Medium High Contrast'
    if rear:
        sunlight(scene, 'Backlight', (-1.7, -4, 1.2), (1, .52, .22), 10, 8)
        sunlight(scene, 'Glass rim', (4, -1, 1), (1, .71, .51), 2.4, 14)
        scene.view_settings.look = 'AgX - Medium High Contrast'
    cell = 384 if rear else CELL
    scene.render.resolution_x = cell * COLUMNS
    scene.render.resolution_y = cell * rows
    scene.render.resolution_percentage = 100
    scene.render.image_settings.file_format = 'PNG'
    scene.render.image_settings.color_mode = 'RGBA'
    suffix = 'rear' if rear else 'sprites'
    if rear:
        scene.view_settings.exposure = .77
    if employee or rear:
        scene.render.image_settings.file_format = 'WEBP'
        scene.render.image_settings.quality = 95
    extension = 'webp' if employee or rear else 'png'
    scene.render.filepath = str(DIRECTORY / f'{name}_{suffix}.{extension}')
    bpy.ops.render.render(write_still=True)
    bpy.context.window.scene = source
    if name == 'boss' and not rear:
        bake_boss_portraits(source, *characters[0])
    for rig, meshes, _ in characters:
        for obj in [rig, *meshes]:
            bpy.data.objects.remove(obj, do_unlink=True)


if __name__ == "__main__":
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.context.scene.render.fps = 24
    for character_name in ('employee', 'boss'):
        bake(character_name)


