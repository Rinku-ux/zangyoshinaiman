"""Bake a 2x2 game atlas in Blender 5. Cell order is coin, phone, coffee, stamp."""
from math import sin, cos, pi, radians
from pathlib import Path
import sys
import bpy
from mathutils import Matrix, Vector

sys.dont_write_bytecode = True
OUT = Path(__file__).resolve().parent
sys.path.insert(0,str(OUT))
from bake_props import box, cylinder, material
from bake_items import coffee, stamp, lathe
from bake_cast import export
from bake_sprites import studio, sunlight


def lettering(label, size, y, z, mat, font=None):
    data = bpy.data.curves.new('Lettering','FONT')
    data.body = label
    data.align_x = data.align_y = 'CENTER'
    data.size = size
    if font:
        data.font = bpy.data.fonts.load(str(font))
    data.extrude = .008
    data.bevel_depth = .004
    ob = bpy.data.objects.new(label,data)
    bpy.context.collection.objects.link(ob)
    ob.location = (0,y,z)
    data.materials.append(mat)
    bpy.ops.object.select_all(action='DESELECT')
    ob.select_set(True)
    bpy.context.view_layer.objects.active = ob
    bpy.ops.object.convert(target='MESH')


def coin():
    gold = material('Gold rim',(1,.42,.018),.21,.57,.12)
    inset = material('Honey enamel',(1,.435,.013),.46,.35,.13)
    edge = material('Polished bevel',(1,.73,.22),.19,.38,.21)
    ink = material('Dark bronze',(.085,.016,.002),.32,.32)
    lathe('18 oclock token',[(-.10,.738,0),(-.072,.78,0),(.074,.78,2),(.109,.751,0),
          (.109,.689,2),(.069,.653,3),(.07,.633,1),(.077,.61,1)],[gold,inset,edge,ink],96)
    for i in range(52):
        a=i*2*pi/52
        box('Reeded edge',(.779*cos(a),.779*sin(a),0),(.018,.021,.132),gold,.005,360*i/52)
    lettering('18',1.04,.005,.089,ink)
    for side in [-1,1]:
        cylinder('Mint mark',(0,side*.502,.083),.031,.009,edge)


def handset():
    shell=material('Blackened glass',(.004,.006,.014),.21,.17)
    metal=material('Champagne frame',(.67,.38,.24),.24,.74)
    red=material('Missed call',(.96,.012,.006),.23,.17,.81)
    white=material('Caller display',(.98,.93,.84),.31,.1,.78)
    display=material('OLED',(.003,.006,.017),.37,.05,.12)
    box('Body',(0,0,0),(.90,1.64,.178),metal,.088)
    box('Backlit rim',(0,0,.028),(.889,1.628,.152),red,.074)
    box('Bezel',(0,0,.045),(.861,1.60,.154),shell,.075)
    box('Display',(0,0,.075),(.80,1.53,.113),display,.055)
    box('Speaker',(0,.661,.138),(.213,.043,.013),shell,.005)
    box('Switch',(.456,.294,.016),(.032,.28,.047),metal,.012)
    for y in [.16,.395]:
        box('Volume',(-.454,y,.016),(.023,.17,.05),metal,.009)
    cylinder('Avatar',(0,.39,.143),.084,.01,white)
    box('Shoulders',(0,.256,.141),(.258,.095,.018),white,.009)
    jp=Path('C:/Windows/Fonts/YuGothB.ttc')
    lettering('部長' if jp.exists() else 'BOSS', .285 if jp.exists() else .181, .004,.145,white,jp if jp.exists() else None)
    cylinder('Hang up',(0,-.408,.144),.144,.013,red)
    for i in range(-3,4):
        box('Receiver',(i*.023,-.387-.003*i*i,.157),(.032,.037 if abs(i)<3 else .06,.012),white,.005,-i*11)
    box('Home bar',(0,-.676,.139),(.25,.016,.009),white,.005)


def render():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    sc = bpy.context.scene
    for i,(fn,asset,tilt,yaw) in enumerate([
        (coin,'overtime_coin',79,-16),(handset,'boss_call',76,-11),
        (coffee,None,13,10),(stamp,None,16,18)]):
        old = set(sc.objects)
        fn()
        objs = list(set(sc.objects)-old)
        if asset:
            export(asset,objs)
        bpy.context.view_layer.update()
        rot=Matrix.Rotation(radians(yaw),4,'Z') @ Matrix.Rotation(radians(tilt),4,'X')
        points=[rot @ obj.matrix_world @ v.co for obj in objs for v in obj.data.vertices]
        xs,zs=[v.x for v in points],[v.z for v in points]
        k=1.78/max(max(xs)-min(xs),max(zs)-min(zs))
        origin=Vector((2*(i%2)-1-(max(xs)+min(xs))*k/2,0,1-2*(i//2)-(max(zs)+min(zs))*k/2))
        for obj in objs:
            obj.matrix_world=Matrix.Translation(origin) @ Matrix.Scale(k,4) @ rot @ obj.matrix_world
    camera=bpy.data.objects.new('Orthographic',bpy.data.cameras.new('Game'))
    sc.collection.objects.link(camera)
    camera.location=(0,-12,0)
    camera.rotation_euler=(pi/2,0,0)
    camera.data.type='ORTHO'
    camera.data.ortho_scale=4
    sc.camera=camera
    studio(sc)
    sunlight(sc,'Warm strip',(-3,-2,1),(1,.78,.49),2.4,12)
    sunlight(sc,'Rim',(4,1,2),(.79,.89,1),5,11)
    sc.view_settings.look='AgX - Medium High Contrast'
    sc.view_settings.exposure=.29
    sc.render.resolution_percentage=100
    sc.render.resolution_x=sc.render.resolution_y=640
    sc.render.image_settings.file_format='WEBP'
    sc.render.image_settings.color_mode='RGBA'
    sc.render.image_settings.quality=97
    sc.render.filepath=str(OUT/'pickups.webp')
    bpy.ops.render.render(write_still=True)


if __name__=='__main__':
    render()
