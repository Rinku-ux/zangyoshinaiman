"""Blender 5: blender -b --python models/bake_audit.py. Requires the original
cast GLBs, rocket_chair.glb and the executive_helicopter.glb export."""
import sys
from pathlib import Path
from functools import partial
from math import pi, sin, cos
sys.dont_write_bytecode = True
sys.path.insert(0, str(Path(__file__).resolve().parent))
from office_studio import (
    bpy, Vector, Matrix, DIRECTORY, source, action_pose, rotate, recolor_suit,
    export, pipe, ink, rubber, gold, bright, navy, trim, alloy, white, mint,
    paper, seal, Z, box, cylinder, label, strut, torus, ellipsoid, material,
    tile, freeze, idle, render
)
cell=partial(tile,grid=5)
lacquer=material('Cinnabar lacquer',(.57,.009,.006),.215,.19)
silk=material('Rescue orange',(.96,.067,.009),.48,0,.07)
blue=material('Punch card blue',(.015,.112,.29),.48)
cream=material('Porcelain',(.75,.77,.73),.34,.16)
ivory=material('Ivory nylon',(.97,.87,.65),.56,0,.13)
scarlet=material('Sealing wax',(.82,.004,.002),.45,0,.09)


def collect(fn,name=None):
    old=set(source.objects)
    fn()
    parts=sorted(set(source.objects)-old,key=lambda ob:ob.name)
    if name:export(name,parts)
    return parts


def stamp():
    # Turned handle, with a brass collar and replaceable red rubber die.
    for z,r,h,m in [(.053,.61,.105,lacquer),(.101,.631,.047,gold),
                    (.177,.645,.128,navy),(.243,.642,.024,bright),
                    (.27,.594,.036,navy),(.332,.276,.105,gold),(.415,.219,.091,ink),
                    (.61,.177,.4,lacquer),(.49,.197,.029,bright),(.769,.214,.084,gold)]:
        cylinder('Seal', (0,0,z),r,h,m)
    ellipsoid('Lacquered handle',(0,0,1.021),(.39,.39,.372),lacquer)
    torus('Inlay',(0,0,1.047),.389,.019,bright)
    cylinder('Crest',(0,0,1.387),.132,.021,gold)
    for i in range(28):
        a=i*pi/14
        cylinder('Knurl',(.641*cos(a),.641*sin(a),.173),.009,.078,gold)
    die=label('却下',(0,0,.002),.48,seal,pi,True)
    die.scale.x=-1
    torus('Die rim',(0,0,0),.55,.026,seal)


def rejected():
    for r,w in [(.469,.029),(.405,.009)]:
        torus('Vermilion impression',(0,0,0),r,w,scarlet)
    label('却下',(0,0,.012),.372,scarlet,jp=True)
    for y in [-.213,.213]:
        box('Rule',(0,y,0),(.555,.025,.008),scarlet,.003)


def clock():
    box('Foot',(0,0,.06),(1.06,.715,.12),rubber,.045)
    box('Enclosure',(0,0,.715),(1.04,.661,1.32),cream,.093)
    box('Blue fascia',(0,-.313,.859),(.979,.128,.88),navy,.06)
    box('Display rim',(0,-.378,1.043),(.902,.023,.392),alloy,.011)
    box('Backlit LCD',(0,-.396,1.043),(.85,.026,.334),ink,.012)
    label('18:00',(0,-.416,1.046),.302,mint,pi/2)
    for i in [-1,1]:
        x=i*.219
        box('In / out',(x,-.404,.651),(.394,.084,.239),blue if i<0 else lacquer,.024)
        label('出勤' if i<0 else '退勤',(x,-.45,.658),.153,white,pi/2,True)
        for z in [.133,1.255]:
            cylinder('Pin',(i*.433,-.338,z),.024,.021,alloy,True)
        for j in range(7):
            box('Vent',(.517*i,.029,.43+j*.059),(.011,.32,.021),trim,.004)
    box('Badge',(0,-.334,.239),(.667,.025,.128),trim)
    label('TIME   RECORDER',(0,-.35,.236),.073,white,pi/2)
    box('Chrome mouth',(0,0,1.383),(.9,.261,.068),alloy,.028)
    box('Slot',(0,0,1.411),(.79,.087,.026),ink,.01)


def card():
    box('Card',(0,0,0),(.75,1.184,.021),paper,.01)
    box('Header',(0,.428,.015),(.733,.257,.009),blue)
    label('退 勤',(0,.432,.021),.203,white,jp=True)
    for i in range(8):
        box('Row',(0,.263-i*.11,.018),(.684,.009,.011),blue,.001)
    for x in [-.33,-.132,.312]:
        box('Column',(x,-.125,.018),(.009,.79,.008),blue,.001)
    for j in range(4):
        label(str(j+1),(-.242,.207-j*.11,.022),.078,blue)
        label('18:00',(.099,.207-j*.11,.022),.103,scarlet)


def seizure():
    box('Steel backing',(0,0,0),(1.54,.877,.068),gold,.031)
    box('Vermilion silk',(0,0,.033),(1.49,.821,.051),scarlet,.02)
    box('Inner rule',(0,0,.062),(1.388,.715,.014),paper,.007)
    box('Face',(0,0,.071),(1.35,.68,.014),scarlet,.007)
    label('差 押',(0,-.046,.09),.529,white,jp=True)
    label('監 査 室',(0,.241,.088),.112,bright,jp=True)
    for x in [-.632,.632]:
        torus('Rivet',(x,.273,.09),.032,.013,bright)
        cylinder('Hole',(x,.273,.086),.024,.016,ink)


cell(0,collect(stamp,'rejection_stamp'),1.73,(0,0,.67),(.24,-1,.36))
cell(1,collect(rejected),1.04)
cell(2,collect(clock,'time_recorder'),1.78,(0,0,.695),(.34,-1,.32))
cell(3,collect(card,'time_card'),1.28)
cell(4,collect(seizure,'seizure_notice'),1.63)


def band():
    box('Tamper tape',(0,0,0),(1.94,.305,.028),scarlet)
    for x in [-.77,0,.77]:
        label('差押',(x,0,.023),.164,white,jp=True)
    for x in [-.483,-.384,-.285,.285,.384,.483]:
        box('Stripe',(x,0,.02),(.048,.288,.012),bright,.002,-18)


def mobile():
    box('Mobile',(0,0,0),(.64,1.21,.073),alloy,.036)
    box('Screen',(0,0,.035),(.61,1.18,.066),ink,.033)
    box('Speaker',(0,.511,.072),(.22,.052,.015),trim)
    cylinder('Alert',(0,.236,.078),.178,.015,scarlet)
    label('!',(0,.233,.094),.372,white)
    label('残業',(0,-.111,.08),.216,white,jp=True)
    label('超過',(0,-.321,.08),.216,white,jp=True)


cell(9,collect(band,'seizure_tape'),2)
cell(14,collect(mobile),1.27)

def parachute():
    # Sewn, inflated gores. Reinforcement tapes follow the canopy's seams.
    n=16
    def point(i,u,v):
        a=(i+u)*2*pi/n
        phi=.079+v*1.47
        puff=sin(pi*u)**2
        r=(1.64+.098*puff)*sin(phi)
        return Vector((r*cos(a),r*sin(a),3.12+1.19*cos(phi)+.092*puff*v))
    for i in range(n):
        verts=[point(i,x/8,y/16) for y in range(17) for x in range(9)]
        faces=[(k,k+9,k+10,k+1) for y in range(16) for k in range(9*y,9*y+8)]
        mesh=bpy.data.meshes.new('Ripstop')
        mesh.from_pydata(verts,[],faces)
        mesh.materials.append([silk,ivory,silk,navy][i%4])
        source.collection.objects.link(bpy.data.objects.new('Canopy',mesh))
        for p in mesh.polygons:p.use_smooth=True
        pipe('Load tape',[point(i,0,k/8) for k in range(9)],.014,bright)
        pipe('Hem',[point(i,k/8,1) for k in range(9)],.017,ivory)
        anchor=point(i,0,1)
        side=1 if anchor.x>0 else -1
        strut('Suspension line',anchor,(.31*side,-.043,1.754),.012,ivory)
    torus('Vent',(0,0,4.307),.132,.019,bright)
    for s in [-1,1]:
        torus('D ring',(.31*s,-.043,1.754),.057,.018,gold,Vector((0,1,0)))
        pipe('Riser',[(.31*s,-.043,1.727),(.255*s,-.13,1.414),(.121*s,-.225,1.12)],.037,ink)
        pipe('Safety webbing',[(.121*s,-.225,1.12),(.178*s,-.196,.89),(.165*s,.083,.84)],.038,gold)
    box('Latch',(0,-.24,1.121),(.271,.062,.111),alloy)
    box('Quick release',(0,-.279,1.121),(.109,.022,.092),lacquer)


rig,meshes,tracks=idle('director')
def bend(b,a):rotate(rig,b,(1,0,0),a)
for s in ['L','R']:
    bend('upperarm01.'+s,-133)
    bend('lowerarm01.'+s,-31)
    bend('upperleg01.'+s,-61 if s=='L' else -42)
    bend('lowerleg01.'+s,77 if s=='L' else 66)
bend('head',14)
fall=freeze(meshes)+collect(parachute)
export('director_parachute',fall)
cell(10,fall,4.58,(0,0,2.25),(.25,-1,.106),2,2)


def existing(name):
    return collect(lambda:bpy.ops.import_scene.gltf(filepath=str(DIRECTORY/(name+'.glb'))))


aircraft=existing('executive_helicopter')
body=[o for o in aircraft if not o.parent and 'posed' not in o.name and 'Safety harness' not in o.name]
cell(12,body,6.38,(-.73,0,1.343),(.34,-1,.19),2)
chair=existing('rocket_chair')
cell(20,[o for o in chair if o.name.startswith(('Chair back','Gold piping','Padded','Welting','Brass tack'))],1.04,(0,.27,.85),(.39,1,.26))
cell(21,[o for o in chair if o.name.startswith(('Caster','Lift collar','Chair lift','Chair cushion','Arm'))],1.32,(0,0,.39),(.3,1,.31))
cell(22,[o for o in chair if o.name.startswith('Booster') and o.location.x>0],1.22,(.38,0,.45),(-1,.48,.31))


for idx,name in enumerate(['boss','manager','director']):
    rig,meshes,tracks=idle(name)
    pose=action_pose(source,rig,tracks['Idle'],1)
    def restore():
        for b in rig.pose.bones:b.matrix_basis=pose[b.name]
    bend('head',19)
    bend('upperarm01.R',-34)
    bend('lowerarm01.R',-61)
    cell(17+idx,freeze(meshes),2.43,(0,0,.967),(-1,-.56,.21))
    if name!='manager':continue
    # Freeze the neutral poses before assigning the auditor's slate suit.
    recolor_suit(meshes,'Compliance | slate',[1.32,1.53,1.67],[1.06,.76,.15])
    for j in range(4):
        restore()
        bend('head',[0,28,-19,4][j])
        bend('spine05',[5,12,-17,22][j])
        bend('upperarm01.R',[-84,-41,-133,-101][j])
        bend('lowerarm01.R',[-8,-78,-25,-8][j])
        bend('upperarm01.L',[-21,-28,-98,-54][j])
        bend('lowerarm01.L',[-71,-73,-29,-59][j])
        if j==1:rotate(rig,'upperarm01.R',Z,27)
        if j==3:
            bend('upperleg01.R',-84)
            bend('lowerleg01.R',36)
            bend('upperleg01.L',22)
            bend('lowerleg01.L',65)
        cell(5+j,freeze(meshes),2.58,(0,0,1.04),(-.94,-1,.21))
    restore()
    bend('upperarm01.R',-152)
    bend('upperarm01.L',-156)
    bend('head',-31)
    cell(23,freeze(meshes),2.7,(0,0,1.12),(-.671,-1,.19))
    restore()
    bend('head',33)
    bend('spine05',21)
    cell(24,freeze(meshes),2.36,(0,0,.91),(.6,1,.114))

render('audit.webp',5,2000)
