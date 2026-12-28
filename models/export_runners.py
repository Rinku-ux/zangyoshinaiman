"""Export the game stride as a reusable GLB without changing the source rig.
blender -b --python models/export_runners.py
"""
from pathlib import Path
import sys
sys.dont_write_bytecode=True
sys.path.insert(0,str(Path(__file__).resolve().parent))
from bake_sprites import bpy, load, DIRECTORY
from stride import tailor, stride
from bake_cast import reset, export

for name in ('employee','boss','manager','director'):
    reset()
    scene=bpy.context.scene
    rig,meshes,tracks=load(name)
    tailor(meshes,name)
    steps=stride(scene,rig,meshes,tracks,name)
    # The source clips use different time bases. Preserve idle in seconds.
    scene.render.fps=40
    for i,pose in enumerate(steps+steps[:1],1):
        for b in rig.pose.bones:
            b.matrix_basis=pose[b.name]
            b.keyframe_insert('rotation_quaternion',frame=i)
            b.keyframe_insert('location',frame=i)
    data=rig.animation_data
    run=data.action
    data.action=None
    for label,action in [('Run',run),('Idle',tracks['Idle'])]:
        track=data.nla_tracks.new()
        track.name=label
        strip=track.strips.new(label,1,action)
        strip.action_slot=action.slots[0]
        if label=='Idle':
            strip.scale=40/24
        strip.extrapolation='NOTHING'
    scene.frame_start=1
    scene.frame_end=int(strip.frame_end+1)
    scene.frame_set(1)
    export(name+'_runner',[rig,*meshes],True)
