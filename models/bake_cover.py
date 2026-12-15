"""Render transparent title artwork from the in-game rigs with Blender 5."""
import sys
from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parent))
sys.dont_write_bytecode = True
from bake_sprites import bpy, load, action_pose, replica, studio, Vector, DIRECTORY

bpy.ops.wm.read_factory_settings(use_empty=True)
source = bpy.context.scene
source.render.fps = 24
for name, frame in [('employee', 7), ('boss', 19)]:
    rig, meshes, tracks = load(name)
    pose = action_pose(source, rig, tracks['Run'], frame)
    scene = bpy.data.scenes.new(name)
    bpy.context.window.scene = scene
    replica(scene, rig, meshes, pose, Vector((0,0,0)), 'boss_run' if name == 'boss' else None)
    camera = bpy.data.objects.new('Cover', bpy.data.cameras.new('Cover'))
    scene.collection.objects.link(camera)
    direction = Vector((-.68,-.75,-.09)).normalized()
    camera.location = Vector((0,-.07,.93)) + direction * 5
    camera.rotation_euler = direction.to_track_quat('Z','Y').to_euler()
    camera.data.type = 'ORTHO'
    camera.data.ortho_scale = 2.05
    scene.camera = camera
    studio(scene)
    scene.view_settings.exposure = .65
    scene.render.resolution_x = 960
    scene.render.resolution_y = 1200
    scene.render.resolution_percentage = 100
    scene.render.image_settings.color_mode = 'RGBA'
    scene.render.filepath = str(DIRECTORY / f'{name}_cover.png')
    bpy.ops.render.render(write_still=True)
    bpy.context.window.scene = source
