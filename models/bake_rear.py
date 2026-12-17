"""Render rear views from the same poses and rigs used for side scrolling."""
from pathlib import Path
import sys
sys.dont_write_bytecode = True
sys.path.insert(0, str(Path(__file__).resolve().parent))
import bake_sprites as atlas
from bake_sprites import bpy, Vector, DIRECTORY, studio


def furniture(plant):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    scene = bpy.context.scene
    bpy.ops.import_scene.gltf(filepath=str(DIRECTORY / 'backgrounds/office.glb'))
    for obj in list(scene.objects):
        if obj.type != 'MESH':
            continue
        center = obj.matrix_world @ (sum((Vector(c) for c in obj.bound_box), Vector()) / 8)
        selected = -3.55 < center.x < -1 and center.y < 2.9 and center.z < 2
        if plant:
            selected = -5.4 < center.x < -3.65 and center.z < 2 and center.y < 3.5
        if not selected:
            bpy.data.objects.remove(obj, do_unlink=True)
    camera = bpy.data.objects.new('Desk camera', bpy.data.cameras.new('Desk'))
    scene.collection.objects.link(camera)
    direction = Vector((1,-.52,.44)).normalized()
    focus = (-4.48,2.65,.85) if plant else (-2.25,2.03,.8)
    camera.location = Vector(focus) + direction * 6
    camera.rotation_euler = direction.to_track_quat('Z','Y').to_euler()
    camera.data.type = 'ORTHO'
    camera.data.ortho_scale = 3
    scene.camera = camera
    studio(scene)
    scene.render.resolution_x = scene.render.resolution_y = 480
    scene.render.resolution_percentage = 100
    scene.render.image_settings.color_mode = 'RGBA'
    scene.render.filepath = str(DIRECTORY / ('plant_rear.png' if plant else 'desk_rear.png'))
    bpy.ops.render.render(write_still=True)


if __name__ == '__main__':
    furniture(True)
    furniture(False)
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.context.scene.render.fps = 24
    atlas.FORWARD = Vector((0,1,.21)).normalized()
    atlas.CAMERA_ROTATION = atlas.FORWARD.to_track_quat('Z','Y')
    atlas.RIGHT = atlas.CAMERA_ROTATION @ Vector((1,0,0))
    atlas.UP = atlas.CAMERA_ROTATION @ Vector((0,1,0))
    for character in ('employee','boss'):
        atlas.bake(character, rear=True)
