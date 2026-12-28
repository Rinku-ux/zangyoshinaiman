"""Blender 5, run with --background --python models/bake_executive.py.
Shared orthographic sheet, plus separately reusable props for the two gags.
"""
import sys
from pathlib import Path
from math import pi, sin, cos, radians
sys.dont_write_bytecode = True
sys.path.insert(0, str(Path(__file__).resolve().parent))
from office_studio import (
    bpy, Vector, Matrix, source, action_pose, rotate, recolor_suit, export, pipe,
    ink, rubber, gold, bright, navy, plum, glass, trim, alloy, white, red, lamp,
    mint, paper, seal, Z, Y, box, cylinder, label, strut, torus, ellipsoid,
    shell, tile, freeze, idle, render
)


def fuselage():
    shell('Monocoque',[(-1.61,1.45,.17,.17),(-1.38,1.46,.35,.34),(-1.1,1.42,.55,.535),
            (-.74,1.32,.685,.668),(-.19,1.275,.76,.74),(.31,1.26,.78,.73),
            (.88,1.20,.71,.65),(1.34,1.11,.529,.48),(1.58,1.08,.265,.30),(1.65,1.06,.06,.143)],navy)
    shell('Tail boom',[(-3.23,1.66,.087,.1),(-2.94,1.585,.125,.134),
            (-1.7,1.446,.194,.195),(-1.08,1.39,.303,.34)],navy)
    for s in [-1,1]:
        pipe('Go faster stripe',[(-3.14,s*.104,1.63),(-2.27,s*.172,1.52),(-1.48,s*.32,1.415),
             (-1,s*.56,1.275),(-.48,s*.718,1.04),(.36,s*.796,.965),(1.12,s*.694,1.015),(1.46,s*.491,1.04),(1.608,s*.266,1.08)],.035,gold)
        pipe('Pin stripe',[(-1.04,s*.54,1.17),(-.49,s*.68,.958),(.36,s*.741,.888),(1.15,s*.66,.93),(1.48,s*.45,.97)],.011,bright)
        for x in [-.68,.75]:
            strut('Landing brace',(x,s*.343,.73),(x,s*.702,.20),.047,alloy)
            strut('Hydraulic sleeve',(x,s*.42,.624),(x,s*.55,.435),.065,ink)
        pipe('Landing skid',[(-1.12,s*.706,.178),(-.82,s*.706,.145),(1.02,s*.706,.145),
             (1.24,s*.706,.192),(1.39,s*.706,.303)],.062,ink)
        for x in [-.68,.75]:
            box('Skid shoe',(x,s*.705,.15),(.30,.143,.096),gold,.038)
        ellipsoid('Turbine nacelle',(-.44,s*.289,1.986),(.685,.294,.246),navy)
        for i in range(5):
            box('Intake grille',(-.69+.079*i,s*.572,2.014),(.032,.03,.168),alloy,.01).rotation_euler.y=.36
        for x,r,d,mat in [(-1.025,.169,.40,trim),(-1.218,.171,.048,alloy),(-1.245,.142,.015,ink)]:
            strut('Exhaust',(x-d/2,s*.31,1.981),(x+d/2,s*.31,1.981),r,mat)
    # Segmented tinted canopy on the sloping nose.
    ellipsoid('Panoramic windscreen',(.948,0,1.46),(.713,.719,.588),glass)
    for s in [-1,1]:
        pipe('Windscreen pillar',[(.78,s*.48,1.895),(.77,s*.695,1.57),(.736,s*.649,1.167)],.048,ink)
        pipe('Glint',[(.95,s*.609,1.765),(1.177,s*.602,1.721),(1.396,s*.519,1.62)],.013,alloy)
    pipe('Windshield divider',[(.73,0,2.033),(1.192,0,2.018),(1.529,0,1.821),(1.676,0,1.45),(1.598,0,1.13)],.033,navy)
    pipe('Lower surround',[(.75,-.633,1.13),(1.318,-.484,1.125),(1.58,0,1.156),(1.318,.484,1.125),(.75,.633,1.13)],.036,gold)
    # Open side door with the company director leaning out over the sill.
    box('Open door',(.01,-.698,1.522),(1.217,.213,.992),ink,.099)
    for x in [-.553,.588]:
        box('Cabin post',(x,-.803,1.553),(.085,.124,.939),navy,.03)
        box('Edge trim',(x,-.872,1.553),(.016,.02,.872),gold,.008)
    box('Canopy rim',(.012,-.738,2.02),(1.27,.30,.092),navy,.041)
    box('Sill',(.016,-.793,1.041),(1.25,.277,.139),gold,.045)
    box('Door cladding',(.021,-.722,.861),(1.194,.157,.302),navy,.066)
    label('EXECUTIVE',(.018,-.808,.85),.099,bright,pi/2)
    for i in range(9):
        ellipsoid('Rivet',(-.486+.125*i,-.814,.764),(.014,.012,.014),alloy)
    for x in [-.31,.246]:
        strut('Running board',(x,-.475,.661),(x,-.902,.533),.025,alloy)
    box('Step',(.0,-.946,.542),(.823,.175,.049),black,.016)
    ellipsoid('Turret',(1.165,0,.628),(.231,.208,.20),dark)
    strut('Searchlight',(1.22,-.10,.59),(1.259,-.164,.515),.154,lamp)
    # Vertical stabiliser and a shrouded tail rotor.
    box('Tail fin',(-3.015,0,1.86),(.338,.121,1.178),navy,.056).rotation_euler.y=-.423
    box('Fin cap',(-3.21,0,2.341),(.36,.132,.129),gold,.033).rotation_euler.y=-.423
    box('Tailplane',(-2.446,0,1.626),(.305,1.212,.066),gold,.031)
    torus('Tail rotor shroud',(-2.993,-.172,1.637),.397,.086,navy,Y)
    torus('Shroud trim',(-2.993,-.242,1.637),.396,.028,gold,Y)
    cylinder('Tail shaft',(-2.993,-.216,1.637),.089,.177,alloy,True)
    ellipsoid('Navigation lamp',(-3.216,0,2.43),(.066,.066,.064),red)
    for z,r,h,m in [(2.128,.262,.125,trim),(2.231,.186,.088,ink),(2.364,.067,.256,alloy),
                    (2.492,.174,.087,ink),(2.557,.143,.055,gold)]:
        cylinder('Gearbox',(0,0,z),r,h,m)
    for sign in [-1,1]:
        strut('Pitch link',(sign*.132,0,2.193),(sign*.224,0,2.515),.021,alloy)
    ellipsoid('Anti-collision beacon',(-.687,0,2.234),(.093,.093,.073),red)


def rotor(name,center,r,count,axis):
    before=set(source.objects)
    parent=bpy.data.objects.new(name,None)
    source.collection.objects.link(parent)
    parent.location=center
    parent.rotation_euler.x=axis
    cylinder('Hub',(0,0,0),r*.096,r*.063,alloy)
    for i in range(count):
        angle=360*i/count
        v=Vector((cos(radians(angle)),sin(radians(angle)),0))
        for mid,length,w,m in [(.11,.16,.032,steel),(.536,.78,.056,ink),(.896,.042,.056,white),(.959,.082,.054,gold)]:
            blade=box('Aerofoil',v*(mid*r),(length*r,w*r,.014*r),m,r*.006,angle)
    objects=list(set(source.objects)-before-{parent})
    for obj in objects:obj.parent=parent
    bpy.context.view_layer.update()
    return parent,objects


def exec_ride():
    rig,meshes,_=idle('director')
    rotate(rig,'head',Z,19)
    rotate(rig,'spine05',(1,0,0),9)
    for k in ['L','R']:
        rotate(rig,'upperleg01.'+k,(1,0,0),-86)
        rotate(rig,'lowerleg01.'+k,(1,0,0),81)
    rotate(rig,'upperarm01.L',(1,0,0),-39)
    rotate(rig,'lowerarm01.L',(1,0,0),-83)
    rotate(rig,'upperarm01.R',(1,0,0),-45)
    rotate(rig,'lowerarm01.R',(1,0,0),-43)
    pose=freeze(meshes)
    for piece in pose:
        piece.data.transform(Matrix.Translation((.005,-.808,-.219))@Matrix.Scale(1.19,4))
    belt=pipe('Safety harness',[(-.211,-1.001,1.513),(-.023,-1.133,1.367),(.161,-1.046,1.096)],.032,ink)
    pose.append(belt)
    return pose


black=ink
dark=trim
steel=alloy
before=set(source.objects)
fuselage()
body=list(set(source.objects)-before)
rider=exec_ride()
tile(0,body+rider,6.38,(-.73,0,1.343),(.34,-1,.19),2)
main,blades=rotor('Main rotor',(0,0,2.52),2.758,4,0)
tail,tail_blades=rotor('Tail fan',(-2.993,-.225,1.637),.328,6,pi/2)
tile(2,blades,5.57,(0,0,2.52))
# Joint pivots and a one-second seamless loop in the standalone GLB.
# The game draws the same blades separately to avoid a full-frame animation sheet.
for parent,turns in [(main,2),(tail,-4)]:
    parent.rotation_mode='XYZ'
    for frame in range(25):
        if parent==main:
            parent.rotation_euler.z=turns*2*pi*frame/24
        else:
            parent.rotation_euler.y=turns*2*pi*frame/24
        parent.keyframe_insert('rotation_euler',frame=frame+1)
    data=parent.animation_data
    action=data.action
    data.action=None
    track=data.nla_tracks.new()
    track.name='Hover'
    strip=track.strips.new('Hover',1,action)
    strip.action_slot=action.slots[0]
source.frame_end=25
source.frame_set(1)
export('executive_helicopter',body+rider+[main,tail]+blades+tail_blades,True)


def adding_machine():
    box('Case',(0,0,0),(1.12,1.58,.206),plum,.094)
    box('Face',(0,-.024,.095),(1.06,1.478,.097),ink,.044)
    box('Display bezel',(0,.473,.152),(.95,.363,.096),trim,.034)
    box('Display',(0,.473,.21),(.87,.271,.031),rubber,.014)
    label('1,800,000',(.0,.482,.23),.173,mint)
    for row,keys in enumerate(['789C','456+','123-','0.0=']):
        for col,key in enumerate(keys):
            x,y=(col-1.5)*.244,.121-.225*row
            m=(gold if row==3 else seal) if col==3 else alloy
            box('Key '+key,(x,y,.174),(.207,.182,.092),m,.024)
            label(key,(x,y,.226),.136,white if col==3 else ink)
    box('Thermal head',(0,.743,.212),(.928,.198,.224),plum,.05)
    box('Output slot',(0,.713,.325),(.801,.046,.018),ink,.009)
    strut('Paper spool',(-.404,.86,.222),(.404,.86,.222),.131,paper)
    strut('Bearings',(-.423,.86,.222),(.423,.86,.222),.052,alloy)


before=set(source.objects)
adding_machine()
calc=list(set(source.objects)-before)
export('expense_calculator',calc)
tile(3,calc,2.08,(0,.11,.129),(.26,-.43,1))


def receipt():
    mesh=bpy.data.meshes.new('Continuous paper')
    mesh.from_pydata([(x,-.815+1.63*i/120,0) for i in range(121) for x in (-.55,.55)],
                     [],[(i,i+1,i+3,i+2) for i in range(0,240,2)])
    mesh.materials.append(paper)
    source.collection.objects.link(bpy.data.objects.new('Slip',mesh))
    label('領収書',(0,.56,.01),.327,ink,jp=True)
    label('¥1,800,000',(0,.093,.01),.196,ink)
    for y in [.356,.286,-.059,-.094]:
        box('Rule',(0,y,.014),(.99,.015,.004),ink,.001)
    label('ヘリ代',(-.229,-.242,.01),.166,ink,jp=True)
    torus('Stamp',(.279,-.362,.018),.164,.022,seal)
    label('済',(.279,-.363,.018),.207,seal,jp=True)
    for i in range(5):
        box('Line',(-.217,-.351-i*.046,.014),(.49,.013,.004),ink,.001)
    for i in range(33):
        box('Barcode',((i-16)*.028,-.69,.014),(.008+.006*(i*i%5),.131,.004),ink,.0006)
    # Curl the whole printed surface together with its raised ink.
    bpy.context.view_layer.update()
    for obj in set(source.objects)-before:
        obj.data.transform(obj.matrix_world)
        obj.matrix_world=Matrix.Identity(4)
        for v in obj.data.vertices:
            v.co.z+=.094*v.co.y**2+.026*sin(v.co.y*4+.8)


before=set(source.objects)
receipt()
stub=list(set(source.objects)-before)
export('helicopter_receipt',stub)
tile(7,stub,1.81,(0,0,.07))
tile(8,stub,1.99,(0,0,.07),(.08,-.62,1))

rig,meshes,tracks=idle('boss')
recolor_suit(meshes,'Accounts | merlot',[1.98,.72,.84],[1.21,.64,.1])
for i in range(3):
    pose=action_pose(source,rig,tracks['Idle'],1)
    for b in rig.pose.bones:b.matrix_basis=pose[b.name]
    def pitch(b,a):rotate(rig,b,(1,0,0),a)
    pitch('spine05',9)
    pitch('head',22 if i!=2 else -22)
    pitch('upperarm01.L',-35)
    pitch('lowerarm01.L',-64)
    rotate(rig,'upperarm01.L',Z,-22)
    pitch('upperarm01.R',[-73,-50,-98][i])
    pitch('lowerarm01.R',[-54,-33,-47][i])
    rotate(rig,'upperarm01.R',Z,34 if i!=2 else 6)
    pose=freeze(meshes)
    machine=[]
    for piece in calc:
        m=bpy.data.objects.new('Adding machine',piece.data)
        source.collection.objects.link(m)
        m.matrix_world=Matrix.Translation((.126,-.391,1.049))@Matrix.Rotation(2.21,4,'X')@Matrix.Scale(.391,4)@piece.matrix_world
        machine.append(m)
    tile(4+i,pose+machine,2.38,(0,0,.97),(.38,-1,.18))

render('executive.webp')
