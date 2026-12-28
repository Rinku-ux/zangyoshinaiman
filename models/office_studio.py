"""Blender stage for the executive and audit prop sheets."""
from math import pi, cos, sin
from pathlib import Path
from mathutils import Matrix, Vector
from bake_sprites import bpy, load, action_pose, rotate, studio, sunlight, DIRECTORY
from bake_cast import reset, export, pipe, evaluated_copy, recolor_suit
from bake_props import box, cylinder, material
from stride import tailor

reset()
source=bpy.context.scene
gallery=bpy.data.scenes.new('Executive travel')
ink=material('Carbon',(.009,.012,.025),.43)
rubber=material('Rubber',(.011,.015,.023),.68)
gold=material('Brushed gold',(.98,.45,.038),.23,.62,.06)
bright=material('Champagne edge',(1,.78,.33),.22,.52,.18)
navy=material('Midnight lacquer',(.023,.047,.103),.22,.46)
plum=material('Burgundy leather',(.23,.016,.032),.36)
glass=material('Polarised canopy',(.035,.168,.26),.17,.32)
trim=material('Blue steel',(.12,.21,.29),.27,.55)
alloy=material('Aluminium',(.53,.59,.65),.26,.77)
white=material('Letter enamel',(.97,.99,1),.35,.14,.21)
red=material('Beacon',(1,.018,.006),.25,.1,4)
lamp=material('Landing light',(1,.84,.46),.24,0,5)
mint=material('Display segments',(.14,1,.65),.25,0,1.15)
paper=material('Thermal paper',(.98,.93,.81),.77,0,.18)
seal=material('Vermilion seal',(.91,.012,.008),.54,0,.15)
Z=Vector((0,0,1))
Y=Vector((0,1,0))
font=Path('C:/Windows/Fonts/YuGothB.ttc')


def label(words,pos,size,mat,rot=0,jp=False):
    text=bpy.data.curves.new('Print','FONT')
    text.body=words
    text.align_x=text.align_y='CENTER'
    text.size=size
    text.resolution_u=4
    text.extrude=.006
    if jp:
        text.font=bpy.data.fonts.get('YuGothB') or bpy.data.fonts.load(str(font))
        text.font.name='YuGothB'
    ob=bpy.data.objects.new(words,text)
    source.collection.objects.link(ob)
    text.materials.append(mat)
    bpy.ops.object.select_all(action='DESELECT')
    ob.select_set(True)
    bpy.context.view_layer.objects.active=ob
    bpy.ops.object.convert(target='MESH')
    ob.location=pos
    ob.rotation_euler.x=rot
    return ob


def strut(name,a,b,r,m):
    v=Vector(b)-Vector(a)
    ob=cylinder(name,(Vector(a)+Vector(b))/2,r,v.length,m)
    ob.rotation_euler=v.to_track_quat('Z','Y').to_euler()
    return ob


def torus(name,pos,r,t,m,axis=Z):
    bpy.ops.mesh.primitive_torus_add(major_radius=r,minor_radius=t,major_segments=48,
                                    minor_segments=12,location=pos)
    ob=bpy.context.object
    ob.name=name
    ob.rotation_euler=axis.to_track_quat('Z','Y').to_euler()
    ob.data.materials.append(m)
    for poly in ob.data.polygons:poly.use_smooth=True


def ellipsoid(name,pos,scale,mat):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=40,ring_count=24,location=pos)
    ob=bpy.context.object
    ob.name=name
    ob.scale=scale
    ob.data.materials.append(mat)
    for p in ob.data.polygons:p.use_smooth=True
    return ob


def shell(name,rows,mat):
    # x, centre height, transverse radius, vertical radius
    pts=[]
    faces=[]
    n=48
    for j,(x,z,w,h) in enumerate(rows):
        for i in range(n):
            a=2*pi*i/n
            pts.append((x,w*cos(a),z+h*sin(a)))
            if j:
                l=(j-1)*n+i
                r=(j-1)*n+(i+1)%n
                faces.append((l,r,r+n,l+n))
    faces.extend([tuple(reversed(range(n))),tuple(range(len(pts)-n,len(pts)))])
    mesh=bpy.data.meshes.new(name)
    mesh.from_pydata(pts,[],faces)
    ob=bpy.data.objects.new(name,mesh)
    source.collection.objects.link(ob)
    mesh.materials.append(mat)
    for p in mesh.polygons:p.use_smooth=True


def tile(i,objects,span,origin=(0,0,0),view=(0,0,1),width=1,height=1,grid=3):
    rotation=Vector(view).to_track_quat('Z','Y').inverted().to_matrix().to_4x4() if view!=(0,0,1) else Matrix.Identity(4)
    offset=Matrix.Translation((i%grid+(width-grid)*.5,(grid-height)*.5-i//grid,0))
    mat=offset@Matrix.Scale(width/span,4)@rotation@Matrix.Translation(-Vector(origin))
    bpy.context.view_layer.update()
    for obj in objects:
        if obj.type!='MESH':continue
        clone=bpy.data.objects.new(obj.name,obj.data)
        gallery.collection.objects.link(clone)
        clone.matrix_world=mat@obj.matrix_world


def freeze(meshes):
    bpy.context.view_layer.update()
    return [evaluated_copy(m,m.name+' posed') for m in meshes]


def idle(name):
    rig,meshes,tracks=load(name)
    tailor(meshes,name)
    pose=action_pose(source,rig,tracks['Idle'],1)
    for b in rig.pose.bones:
        b.rotation_mode='QUATERNION'
        b.matrix_basis=pose[b.name]
    return rig,meshes,tracks


def render(filename,grid=3,pixels=1536):
    bpy.context.window.scene=gallery
    studio(gallery)
    sunlight(gallery,'Gold rim',(-3,2,-2),(1,.61,.27),6,18)
    sunlight(gallery,'Key',(1,3,4),(.92,.95,1),2.86,24)
    gallery.view_settings.look='AgX - Medium High Contrast'
    gallery.view_settings.exposure=.24
    cam=bpy.data.objects.new('Office gags',bpy.data.cameras.new('Executive sheet'))
    gallery.collection.objects.link(cam)
    gallery.camera=cam
    cam.location.z=30
    cam.data.type='ORTHO'
    cam.data.ortho_scale=grid
    gallery.render.resolution_x=gallery.render.resolution_y=pixels
    gallery.render.resolution_percentage=100
    gallery.render.image_settings.file_format='WEBP'
    gallery.render.image_settings.color_mode='RGBA'
    gallery.render.image_settings.quality=96
    gallery.render.filepath=str(DIRECTORY/filename)
    bpy.ops.render.render(write_still=True)
