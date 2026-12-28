"""Author a 24-sample stride in armature space. Forward is -Y, up is Z."""
from math import radians, pi, sin, cos, exp
from mathutils import Quaternion, Vector
from bake_sprites import action_pose, rotate, lower, bpy

# Contact, weight acceptance, push-off, heel lift, knee drive, extension.
# Angles measured from the downward vertical, sole pitch relative to the ground.
KEYS = ((-31,-5,-7), (-20,26,0), (4,37,16), (21,58,46),
        (15,91,76), (-16,98,80), (-49,64,47), (-51,16,6))


def leg_angles(frame):
    i, n = divmod(frame, 3)
    t = n / 3
    points = [KEYS[(i+k) % 8] for k in (-1,0,1,2)]
    return [b+.5*t*(c-a+t*(2*a-5*b+4*c-d+t*(3*(b-c)+d-a)))
            for a,b,c,d in zip(*points)]


def tailor(meshes, role):
    # Model folds around the jacket vent, tension at the waist, trouser breaks
    # and the bend of the knee. Deform the rest mesh so all poses share them.
    for ob in meshes:
        if ob.name.startswith('Tailored'):
            for v in ob.data.vertices:
                x,y,z = v.co
                if z < .75:
                    amp = .005*exp(-((z-.50)/.082)**2)+.004*exp(-((z-.175)/.064)**2)
                    v.co.y += amp*sin(z*143+15*abs(x)+y*21)
                elif y > 0 and abs(x)<.204:
                    back = min(1,y/.08)
                    waist = exp(-((z-1.035)/.14)**2)
                    v.co.x *= 1 + waist * {'employee':-.057,'manager':-.031,'boss':.073,'director':.052}[role]
                    v.co.y += back*(.0024*waist*sin(79*z-abs(x)*16+x*7)
                                    -.005*exp(-(x/.012)**2)
                                    +.011*exp(-((z-.87)/.103)**2))
            ob.data.update()
        elif ob.name.startswith('Short black'):
            for v in ob.data.vertices:
                x,y,z=v.co
                crown=max(0,min(1,(z-1.63)*9))
                v.co.z += crown*(.006+.003*sin(213*x+36*y))
                v.co.x += crown*(.009 if role=='employee' else -.014)
            ob.data.update()


def cloth_shader(meshes):
    for ob in meshes:
        if not ob.name.startswith(('Tailored','Leather oxfords','Short black','Briefcase')):
            continue
        tree = ob.active_material.node_tree
        bsdf = next(n for n in tree.nodes if n.type=='BSDF_PRINCIPLED')
        if ob.name.startswith('Tailored'):
            bsdf.inputs['Sheen Weight'].default_value=.041
            bsdf.inputs['Roughness'].default_value=.66
            bsdf.inputs['Specular IOR Level'].default_value=.245
            # Thin dark centre-back seam between the two jacket panels.
            sep=tree.nodes.new('ShaderNodeSeparateXYZ')
            coord=tree.nodes.new('ShaderNodeTexCoord')
            tree.links.new(coord.outputs['Generated'],sep.inputs[0])
            def mathnode(f,x,y):
                n=tree.nodes.new('ShaderNodeMath')
                n.operation=f
                tree.links.new(x,n.inputs[0])
                if isinstance(y,float): n.inputs[1].default_value=y
                else: tree.links.new(y,n.inputs[1])
                return n.outputs[0]
            seam=mathnode('LESS_THAN',mathnode('ABSOLUTE',mathnode('SUBTRACT',sep.outputs['X'],.498),0.),.0028)
            seam=mathnode('MULTIPLY',seam,mathnode('GREATER_THAN',sep.outputs['Y'],.75))
            color=bsdf.inputs['Base Color']
            if color.links:
                mix=tree.nodes.new('ShaderNodeMixRGB')
                tree.links.new(color.links[0].from_socket,mix.inputs[1])
                mix.inputs[2].default_value=(.003,.005,.009,1)
                tree.links.new(seam,mix.inputs[0])
                weave=tree.nodes.new('ShaderNodeMixRGB')
                weave.blend_type='MULTIPLY'
                weave.inputs[0].default_value=1.
                weave.inputs[2].default_value=(.76,.86,1.,1)
                tree.links.new(mix.outputs[0],weave.inputs[1])
                tree.links.new(weave.outputs[0],color)
        elif ob.name.startswith('Short black'):
            bsdf.inputs['Roughness'].default_value=.39
            coord=tree.nodes.new('ShaderNodeTexCoord')
            scale=tree.nodes.new('ShaderNodeVectorMath')
            scale.operation='MULTIPLY'
            scale.inputs[1].default_value=(7.,2.,.84)
            noise=tree.nodes.new('ShaderNodeTexNoise')
            noise.inputs['Scale'].default_value=9.
            bump=tree.nodes.new('ShaderNodeBump')
            bump.inputs['Distance'].default_value=.0017
            bump.inputs['Strength'].default_value=.41
            tree.links.new(coord.outputs['Generated'],scale.inputs[0])
            tree.links.new(scale.outputs[0],noise.inputs['Vector'])
            tree.links.new(noise.outputs[0],bump.inputs['Height'])
            tree.links.new(bump.outputs['Normal'],bsdf.inputs['Normal'])
        else:
            bsdf.inputs['Roughness'].default_value=.32
            bsdf.inputs['Coat Weight'].default_value=.23


def stride(scene,rig,meshes,tracks,role):
    base=action_pose(scene,rig,tracks['Run'],1)
    bones=rig.pose.bones
    shoe=next(o for o in meshes if o.name.startswith('Leather oxfords'))
    sols={s:[v.co.copy() for v in shoe.data.vertices if v.co.x*s>0 and v.co.z<.06] for s in (-1,1)}
    steps=[]
    axis=(1,0,0)
    for frame in range(24):
        for b in bones:
            b.rotation_mode='QUATERNION'
            b.matrix_basis=base[b.name]
        theta=frame*pi/12
        drive=cos(theta+.47)
        case=role=='employee'
        # The pelvis leads the opposing shoulder. Keep gaze fixed down the lane.
        rotate(rig,'spine05',(0,1,0),-2.4*sin(theta+.4))
        rotate(rig,'spine05',axis,{'employee':3,'boss':2,'manager':6,'director':-4}[role]+1.7*sin(2*theta))
        rotate(rig,'spine03',(0,0,1),(7 if case else 10)*drive)
        rotate(rig,'head',(0,0,1),-7*drive)
        rotate(rig,'head',axis,-3-1.2*sin(2*theta-.4))
        # Mirror the free arm on all pursuers, leaving the employee's grip intact.
        if not case:
            for name in ('upperarm01','lowerarm01','wrist'):
                left,right=bones[name+'.L'],bones[name+'.R']
                q=left.bone.matrix_local.to_quaternion()
                r=right.bone.matrix_local.to_quaternion()
                w,x,y,z=q@left.rotation_quaternion@q.inverted()
                right.rotation_quaternion=r.inverted()@Quaternion((w,x,-y,-z))@r
        for sign,side in ((1,'.L'),(-1,'.R')):
            t=(frame+(12 if sign<0 else 0))%24
            thigh,shin,foot=leg_angles(t)
            if role=='director':
                thigh*=.87
                shin*=.91
                foot*=.94
            # Compose rotations from the original joint orientations, taking out
            # the individual rest-pose splay of both skeletons.
            parent=Quaternion()
            for stem,angle,splay in [('upperleg01',thigh,3.4),('lowerleg01',shin,1.),('foot',foot,0)]:
                b=bones[stem+side]
                vec=b.bone.tail_local-b.bone.head_local
                if stem=='foot':
                    target=Quaternion(axis,radians(angle))
                else:
                    target=Quaternion(axis,radians(angle))@Quaternion((0,1,0),radians(sign*splay))@vec.rotation_difference(Vector((0,0,-1)))
                basis=b.bone.matrix_local.to_quaternion()
                b.rotation_quaternion=basis.inverted()@parent.inverted()@target@basis
                parent=target
            if case and sign==-1:
                rotate(rig,'upperarm01.R',axis,-16*drive)
                rotate(rig,'upperarm01.R',(0,1,0),4)
                rotate(rig,'wrist.R',axis,10*cos(theta-.47))
                rotate(rig,'finger1-1.R',(0,0,1),-25)
            else:
                arc={'employee':35,'boss':32,'manager':39,'director':26}[role]
                rotate(rig,'upperarm01'+side,axis,sign*arc*drive+4)
                rotate(rig,'lowerarm01'+side,axis,-13+sign*7*cos(theta+.12))
                rotate(rig,'upperarm01'+side,(0,1,0),-sign*(6+6*drive*drive))
                # Relax the fingers around a loose fist.
                for digit in range(2,6):
                    for joint,degrees in enumerate((38,60,48),1):
                        finger=bones[f'finger{digit}-{joint}'+side]
                        q=finger.bone.matrix_local.to_quaternion()
                        turn=Quaternion((.49,.69*sign,-.64*sign),radians(degrees))
                        finger.rotation_quaternion=q.inverted()@turn@q
        bpy.context.view_layer.update()
        # Measure both leather soles after posing, pin the supporting foot, then
        # allow a short airborne interval between toe-off and the next strike.
        contacts=[]
        for sign,side in ((1,'.L'),(-1,'.R')):
            b=bones['foot'+side]
            mat=b.matrix @ b.bone.matrix_local.inverted()
            contacts.append(min((mat@v for v in sols[sign]),key=lambda v:v.z))
        low=min(v.z for v in contacts)
        t=frame%12
        adjust=low if t<=7 else min(low,(-.018,-.039,-.042,-.019)[t-8])
        lower(rig,adjust)
        steps.append({b.name:b.matrix_basis.copy() for b in bones})
        if frame<12:print('STEP',role,frame,round(bones['head'].head.z-adjust,3),[(round(v.y,3),round(v.z-adjust,3)) for v in contacts])
    return steps
