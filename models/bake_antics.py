"""Blender 5: blender -b -t 8 --python models/bake_antics.py
Pose the existing cast, export the props, then bake the 6x10 game sheet.
"""
import sys
from pathlib import Path
from math import pi, sin, cos, radians
sys.dont_write_bytecode=True
sys.path.insert(0,str(Path(__file__).resolve().parent))
from mathutils import Matrix, Vector
from bake_sprites import bpy, load, action_pose, rotate, studio, sunlight, DIRECTORY
from bake_cast import reset, export, pipe, evaluated_copy, recolor_suit
from bake_props import box, cylinder, material
from stride import stride, tailor

reset()
source=bpy.context.scene
gallery=bpy.data.scenes.new('After hours')
black=material('Vulcanised rubber',(.009,.013,.023),.69)
dark=material('Graphite enamel',(.029,.049,.075),.25,.45)
steel=material('Satin alloy',(.57,.66,.73),.21,.86)
brass=material('Champagne',(.91,.52,.12),.21,.73)
yellow=material('Industrial yellow',(.98,.42,.006),.29,.13)
cyan=material('Turquoise enamel',(.003,.42,.49),.21,.38)
led=material('LED strip',(.07,.91,1),.23,.1,3)
tail=material('Brake light',(1,.025,.002),.21,.1,4)
white=material('Ivory',(.92,.95,.98))
red=material('Seal',(.91,.032,.012))
X=Vector((1,0,0))
Z=Vector((0,0,1))


def rod(name,a,b,r,mat):
    d=Vector(b)-Vector(a)
    obj=cylinder(name,(Vector(a)+Vector(b))*.5,r,d.length,mat)
    obj.rotation_euler=d.to_track_quat('Z','Y').to_euler()
    return obj


def ring(name,p,r,tube,mat,axis=Z):
    bpy.ops.mesh.primitive_torus_add(major_radius=r,minor_radius=tube,major_segments=48,minor_segments=12,location=p)
    ob=bpy.context.object
    ob.name=name
    ob.rotation_euler=axis.to_track_quat('Z','Y').to_euler()
    ob.data.materials.append(mat)
    for f in ob.data.polygons:f.use_smooth=True


def wheel(y,r,trim):
    z=r
    ring('Pneumatic tyre',(0,y,z),r*.77,r*.23,black,X)
    for size,w,mat in [(.59,.063,dark),(.45,.068,trim),(.35,.073,steel),(.18,.079,dark)]:
        rod('Hub motor',(-w/2,y,z),(w/2,y,z),r*size,mat)
    for i in range(8):
        a=i*pi/4
        yy,zz=y+r*.26*sin(a),z+r*.26*cos(a)
        rod('Disc vent',(-.038,yy,zz),(.038,yy,zz),.006,black)
    for s in [-1,1]:
        ring('Rim stripe',(s*.024,y,z),r*.72,.004,trim,X)


def scooter():
    for y in [-.59,.50]:
        wheel(y,.145,brass)
    box('Die-cast deck',(0,-.043,.151),(.32,.86,.091),cyan,.04)
    box('Footplate',(0,-.036,.202),(.305,.778,.021),black,.009)
    for i in range(17):
        box('Grip',(0,i*.042-.37,.214),(.248,.009,.005),dark,.002,6)
    for s in [-1,1]:
        box('Running light',(s*.16,-.023,.147),(.008,.70,.015),led,.004)
        rod('Swing arm',(s*.096,.26,.15),(s*.053,.50,.145),.031,steel)
        rod('Fork',(s*.06,-.59,.145),(s*.047,-.557,.4),.027,cyan)
        rod('Rear stay',(s*.049,.49,.147),(s*.057,.41,.322),.013,brass)
    box('Mudguard',(0,.467,.316),(.167,.34,.053),cyan,.026)
    box('Brake surround',(0,.619,.309),(.159,.061,.076),black,.022)
    box('Tail cluster',(0,.649,.312),(.124,.012,.038),tail,.006)
    rod('Head tube',(0,-.443,.155),(0,-.56,.413),.058,dark)
    rod('Telescopic column',(0,-.56,.34),(0,-.52,1.147),.044,steel)
    rod('Battery',(0,-.56,.38),(0,-.538,.86),.059,cyan)
    for z in [.405,.458,.86,1.097]:
        cylinder('Locking collar',(0,-.56+(z-.34)*.052,z),.064,.028,brass)
    rod('Handlebar',(-.366,-.517,1.154),(.366,-.517,1.154),.026,steel)
    for s in [-1,1]:
        rod('Grip',(s*.186,-.517,1.154),(s*.382,-.517,1.154),.034,black)
        for x in [.174,.369]:
            rod('Grip trim',(s*x,-.517,1.154),(s*(x+.015),-.517,1.154),.037,cyan)
        rod('Brake lever',(s*.157,-.52,1.15),(s*.303,-.595,1.145),.009,steel)
        pipe('Brake cable',[(s*.17,-.56,1.15),(s*.114,-.67,.97),(0,-.59,.65)],.009,black)
    box('Console',(0,-.53,1.161),(.184,.121,.075),dark,.028)
    box('Speedometer',(0,-.525,1.201),(.123,.073,.01),led,.005)
    rod('Headlamp',(0,-.556,1.025),(0,-.633,1.025),.078,dark)
    rod('Projector',(0,-.63,1.025),(0,-.648,1.025),.061,led)


def vacuum():
    # A bright wet/dry canister and a flexible hose on the operator's right.
    x,y=-.488,.279
    for z,r,h,m in [(.103,.265,.095,black),(.174,.24,.074,dark),(.382,.229,.39,yellow),
                    (.573,.246,.057,black),(.64,.238,.113,yellow),(.704,.189,.037,dark)]:
        cylinder('Dust extractor',(x,y,z),r,h,m)
    for z in [.208,.54,.673]:
        ring('Polished band',(x,y,z),.232,.012,steel)
    for s in [-1,1]:
        p=x+s*.238
        rod('Caster',(p-.033,y,.112),(p+.033,y,.112),.112,black)
        rod('Hubcap',(p-.037,y,.112),(p+.037,y,.112),.067,steel)
        box('Latch',(p,y,.563),(.04,.093,.135),dark,.013)
        box('Latch tab',(p+s*.018,y,.55),(.023,.062,.062),steel,.008)
    box('Hood',(x,y+.217,.409),(.257,.05,.182),dark,.018)
    for i in range(5):
        box('Charge LED',(x-.08+i*.04,y+.246,.412),(.023,.009,.078),led if i<4 else black,.004)
    pipe('Carry grip',[(x-.135,y,.70),(x-.12,y,.79),(x+.12,y,.79),(x+.135,y,.70)],.026,black)
    for i in range(7):
        box('Air vent',(x-.09+.03*i,y+.235,.639),(.014,.026,.053),black,.005)
    # The nozzle stays outside the stride envelope, clear of both shoes.
    pipe('Intake hose',[(x-.15,y+.164,.345),(-.84,.36,.43),(-.84,.05,.92),
                         (-.67,-.30,1.14),(-.454,-.52,1.045),(-.308,-.495,.976)],.046,black)
    for i in range(8):
        a=i/7
        rod('Bellows',(-.308,-.495-.12*a,.976-.12*a),(-.308,-.504-.12*a,.967-.12*a),.055,dark)
    rod('Grip',(-.3,-.433,1.043),(-.317,-.605,.855),.038,black)
    rod('Wand',(-.317,-.605,.855),(-.45,-.866,.096),.034,steel)
    box('Suction head',(-.45,-.86,.071),(.475,.195,.105),dark,.039)
    box('Bumper',(-.45,-.88,.103),(.454,.139,.052),yellow,.024)
    box('Dust lamp',(-.45,-.956,.059),(.427,.016,.027),led,.006)


def watch():
    for s in [-1,1]:
        for i in range(4):
            box('Steel link',(0,0,s*(.466+i*.127)),(.39,.117,.124),steel,.024)
            box('Centre link',(0,-.064,s*(.466+i*.127)),(.192,.02,.115),brass,.008)
    for r,y,deep,m in [(.509,0,.19,steel),(.48,-.101,.04,brass),(.451,-.13,.018,dark)]:
        cylinder('Chronometer',(0,y,0),r,deep,m,True)
    for i in range(60):
        a=i*pi/30
        ob=box('Index',(.395*sin(a),-.147,.395*cos(a)),(.023 if i%5==0 else .008,.01,.079 if i%5==0 else .03),white,.003)
        ob.rotation_euler.y=a
    rod('Crown',(.49,0,0),(.58,0,0),.057,brass)
    box('Minute hand',(0,-.162,.165),(.026,.017,.33),white,.006)
    box('Hour hand',(0,-.162,-.122),(.049,.017,.244),brass,.009)
    rod('Sweep',(-.22,-.184,-.176),(.061,-.184,.049),.008,red)
    cylinder('Arbor',(0,-.202,0),.038,.03,brass,True)


def forms():
    for i in range(4):
        box('Overtime form',(i*.038,i*.02,i*.017),(.60,.016,.78),white,.005,i*2)
    box('Header',(0,-.011,.26),(.458,.01,.069),dark,.002)
    for i in range(5):
        box('Line',(-.042,-.011,.14-.056*i),(.37,.01,.018),dark,.002)
    ring('Hanko',(.14,-.016,-.239),.093,.016,red,Vector((0,1,0)))


def prop(builder,name):
    before=set(source.objects)
    builder()
    objects=list(set(source.objects)-before)
    export(name,objects)
    return objects


def freeze(meshes):
    bpy.context.view_layer.update()
    return [evaluated_copy(o,o.name+' posed') for o in meshes]


def tile(i,objects,angle=0,span=2.65,z=1,tilt=.23,center=(0,0)):
    # Use a common orthographic camera. Transform a linked instance into each cell.
    a=radians(angle)
    view=Vector((sin(a),cos(a),tilt)).normalized()
    rot=view.to_track_quat('Z','Y').inverted().to_matrix().to_4x4()
    origin=Vector((center[0],center[1],z))
    shift=Vector(((i%6-2.5)*3,(4.5-i//6)*3,0))
    mat=Matrix.Translation(shift)@Matrix.Scale(3/span,4)@rot@Matrix.Translation(-origin)
    for ob in objects:
        clone=bpy.data.objects.new(ob.name,ob.data)
        gallery.collection.objects.link(clone)
        clone.matrix_world=mat@ob.matrix_world


def bend(rig,name,a):
    rotate(rig,name,(1,0,0),a)


def grip(rig,k):
    for finger in range(2,6):
        for joint,angle in enumerate((42,61,40),1):
            s=1 if k=='L' else -1
            rotate(rig,f'finger{finger}-{joint}.'+k,(.49,.69*s,-.64*s),angle)


def restore(rig,pose):
    for b in rig.pose.bones:
        b.rotation_mode='QUATERNION'
        b.matrix_basis=pose[b.name]


board=prop(scooter,'kick_scooter')
vac=prop(vacuum,'office_vacuum')
clock=prop(watch,'quitting_time')
forms3d=prop(forms,'overtime_forms')
tile(42,clock,180,2.03,0,.03)
tile(43,forms3d,175,1.13,0,.12)
tile(44,vac,-135,1.72,.526,.26,(-.46,-.21))
before=set(source.objects)
bpy.ops.import_scene.gltf(filepath=str(DIRECTORY/'copier.glb'))
copier=freeze([o for o in set(source.objects)-before if o.type=='MESH'])
bounds=[Vector(c) for o in copier for c in o.bound_box]
lo,hi=[Vector([f(v[k] for v in bounds) for k in range(3)]) for f in (min,max)]
tile(45,copier,-148,(hi-lo).length*.85,(hi.z+lo.z)/2,.33,((hi.x+lo.x)/2,(hi.y+lo.y)/2))

for role in ['manager','director']:
    rig,meshes,tracks=load(role)
    tailor(meshes,role)
    if role=='director':
        recolor_suit(meshes,'Facilities tweed',[1.21,1.33,.60],[1.2,.6,.18])
    run=stride(source,rig,meshes,tracks,role)
    idle=action_pose(source,rig,tracks['Idle'],1)
    restore(rig,idle)
    if role=='manager':
        rig.location.z+=.213
        bend(rig,'spine05',12)
        bend(rig,'head',-9)
        for k in 'LR':
            bend(rig,'upperarm01.'+k,-36)
            bend(rig,'lowerarm01.'+k,-12)
            grip(rig,k)
        mounted=freeze(meshes)
        for i,a in enumerate((-34,-71,-111,-149,-202,-254)):
            tile(i,board+mounted,a,2.78,1.02)
            tile(i+6,board,a,2.25,.56)
        rig.location.z-=.213
        for i in range(12):
            restore(rig,run[i*2])
            tile(24+i,freeze(meshes),164)
        restore(rig,idle)
        bend(rig,'head',29)
        bend(rig,'upperarm01.L',-36)
        bend(rig,'lowerarm01.L',-72)
        rotate(rig,'upperarm01.L',Z,-27)
        bend(rig,'upperarm01.R',-41)
        bend(rig,'lowerarm01.R',-45)
        rotate(rig,'upperarm01.R',Z,28)
        pose=freeze(meshes)
        wrist=rig.matrix_world@rig.pose.bones['wrist.L'].head
        for piece in clock:
            accessory=bpy.data.objects.new('Six oclock',piece.data)
            source.collection.objects.link(accessory)
            accessory.matrix_world=Matrix.Translation(wrist)@Matrix.Rotation(-pi/2,4,'Z')@Matrix.Scale(.054,4)@piece.matrix_world
            pose.append(accessory)
        bpy.context.view_layer.update()
        tile(36,pose,-131)
        tile(37,pose,-78)
        restore(rig,run[9])
        for k in 'LR':
            bend(rig,'upperarm01.'+k,-79)
        tile(38,freeze(meshes),-105)
        restore(rig,idle)
        bend(rig,'spine05',-22)
        for k in 'LR':
            bend(rig,'upperleg01.'+k,-85)
            bend(rig,'lowerleg01.'+k,24)
        tile(39,freeze(meshes),-152,2.55,1.26)
        restore(rig,idle)
        bend(rig,'spine05',-16)
        bend(rig,'head',-26)
        bend(rig,'upperarm01.R',-98)
        bend(rig,'upperarm01.L',-109)
        tile(46,freeze(meshes),-145)
        tile(47,freeze(meshes),-51)
    else:
        for j in range(12):
            restore(rig,idle)
            bend(rig,'spine05',12)
            bend(rig,'upperarm01.R',-36)
            bend(rig,'lowerarm01.R',-12)
            grip(rig,'R')
            for b in rig.pose.bones:
                if 'leg' in b.name or b.name.startswith(('foot','root','upperarm01.L','lowerarm01.L')):
                    b.matrix_basis=run[j*2][b.name]
            pose=freeze(meshes)
            tile((12 if j%2==0 else 48)+j//2,pose+vac,-24,2.84,.94)
            tile((18 if j%2==0 else 54)+j//2,pose+vac,-102,2.84,.94)
        restore(rig,idle)
        bend(rig,'spine05',-13)
        bend(rig,'head',-21)
        bend(rig,'upperarm01.R',-114)
        bend(rig,'upperarm01.L',-89)
        tile(40,freeze(meshes),-158)
        restore(rig,run[9])
        bend(rig,'spine05',25)
        bend(rig,'upperarm01.R',-88)
        tile(41,freeze(meshes),-105)

bpy.context.window.scene=gallery
studio(gallery)
sunlight(gallery,'Atrium rim',(-1,3,-2),(1,.71,.42),5,14)
sunlight(gallery,'Overhead softbox',(-1,4,3),(.78,.9,1),2.2,26)
gallery.view_settings.look='AgX - Medium High Contrast'
gallery.view_settings.exposure=.32
cam=bpy.data.objects.new('Gags',bpy.data.cameras.new('Sheet'))
gallery.collection.objects.link(cam)
gallery.camera=cam
cam.location=(0,0,30)
cam.data.type='ORTHO'
cam.data.ortho_scale=30
gallery.render.resolution_x=6*384
gallery.render.resolution_y=10*384
gallery.render.resolution_percentage=100
gallery.render.image_settings.file_format='WEBP'
gallery.render.image_settings.color_mode='RGBA'
gallery.render.image_settings.quality=96
gallery.render.filepath=str(DIRECTORY/'antics.webp')
bpy.ops.render.render(write_still=True)
