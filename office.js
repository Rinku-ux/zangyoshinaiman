// WebGL 2 office in lane units. The geometry and the sprite overlay share
// one off-axis perspective projection, including camera lag and boost zoom.
const office = (() => {
    const surface = document.getElementById('office-scene');
    let engine, failed = false, quality = 2, samples = 0, elapsed = 0, smoothSeconds = 0;
    const common = `
        precision highp float;
        uniform vec4 projection; // focal length in screen fractions, vanishing point
        uniform vec3 eye;        // horizontal offset, height, scroll
        uniform int quality;
        uniform int zone;
        uniform float endZ;
        out vec4 pixel;
        vec3 film(vec3 c){
            c=max(c,vec3(0.));
            return sqrt(clamp((c*(2.51*c+.03))/(c*(2.43*c+.59)+.14),0.,1.));
        }
        float hash(vec2 p){
            vec3 q=fract(vec3(p.xyx)*vec3(.1031,.103,.0973));
            q+=dot(q,q.yzx+33.33);
            return fract((q.x+q.y)*q.z);
        }
        vec3 graded(vec3 c,vec2 ray,float depth){
            vec2 delta=ray*projection.xy;
            delta.x*=projection.y/projection.x;
            float r=length(delta-vec2(0.,.003));
            float mist=smoothstep(10.,119.,depth);
            if(zone==1){
                c=mix(c,vec3(.61,.72,.85),.17*smoothstep(14.,57.,depth));
                c+=vec3(.067,.084,.101)*exp(-r*13.);
            }else if(zone==2){
                c=mix(c,vec3(.051,.086,.148),.19*mist);
            }else{
            c=mix(c,vec3(.97,.405,.161),.49*mist);
            c+=vec3(1.,.43,.12)*(.105*exp(-r*8.)+1.85*exp(-r*66.));
            c+=vec3(.66,.26,.052)*exp(-abs(delta.y)*196.-abs(delta.x)*29.);
            c+=vec3(4.,2.6,1.1)*(1.-smoothstep(.002,.006,r));
            }
            vec2 v=ray*projection.xy+projection.zw-.5;
            return film(c)*(1.-dot(v,v)*.34);
        }
    `;
    const roomVertex = `#version 300 es
        out vec2 uv;
        void main(){
            uv=vec2((gl_VertexID<<1)&2,gl_VertexID&2);
            gl_Position=vec4(uv*2.-1.,0.,1.);
        }`;
    const roomFragment = `#version 300 es
        ${common}
        in vec2 uv;
        uniform sampler2D skyline;
        uniform sampler2D reflections;
        uniform sampler2D stone;
        float stripe(float x,float width,float aa){
            return 1.-smoothstep(width-aa,width+aa,abs(x));
        }
        float seam(float x,float period){
            return abs(fract(x/period+.5)-.5)*period;
        }
        ${commute.scenery}
        // GGX distribution and Smith visibility for the low sun on honed tile.
        float gloss(vec3 V,float rough){
            vec3 L=normalize(vec3(.012,.065,1.));
            vec3 H=normalize(L+V);
            float nv=max(.005,V.y), nl=L.y, nh=max(.0,H.y);
            float a=rough*rough, k=a*.5;
            float den=nh*nh*(a*a-1.)+1.;
            float D=a*a/(3.14159*den*den);
            float F=.04+.96*pow(1.-clamp(dot(H,V),0.,1.),5.);
            return min(1.1,F*D*nl/(4.*mix(nv,1.,k)*mix(nl,1.,k)));
        }
        // Project the distant skyline by angle. Only the nearby window frames
        // inherit the corridor scroll. The view is mirrored below the floor.
        vec3 city(vec2 r){
            vec2 st=vec2(.497+atan(r.x*projection.x)*.702+eye.x*.009,
                         .661-r.y*projection.y*clamp(1.93*projection.x/projection.y,1.6,3.5));
            vec3 sky=texture(skyline,clamp(st,.003,.997)).rgb;
            return sky*sky*vec3(.88,.8,.74)+vec3(.023,.028,.049);
        }
        void main(){
            vec2 r=(uv-projection.zw)/projection.xy;
            if(zone==1){pixel=vec4(hall(r),1.);return;}
            if(zone==2){pixel=vec4(station(r),1.);return;}
            float wall=(3.64-sign(r.x)*eye.x)/max(.0001,abs(r.x));
            float rise=max(2.04,eye.y*1.08);
            float plane=(r.y<0.?eye.y:rise)/max(.0001,abs(r.y));
            float d=min(115.,min(wall,plane));
            vec3 p=vec3(eye.x+r.x*d,eye.y+r.y*d,d+eye.z);
            float a=abs(p.x);
            float aa=max(.001,d*.00086);
            vec3 c;
            float post=seam(p.z,2.25);
            float blur=clamp(fwidth(p.z)*.52,aa,.59);
            vec3 warm=vec3(1.,.52,.19);
            if(d>=115.) c=vec3(.52,.21,.061)+city(r+vec2(0.,-.06))*.23;
            else if(wall<plane){
                c=city(r);
                float sideLight=exp(-abs(r.y)*24.);
                c+=warm*.06*sideLight;
                c+=vec3(.022,.021,.028)*(1.-smoothstep(.0,.31,post));
                c+=warm*.03*stripe(p.y-1.42,.016,aa);
                if(p.y<.15)c=vec3(.052,.049,.046)*(.4+p.y*4.);
                float jamb=min(post-.097-d*.009,min(p.y-.045,plane-wall-.05));
                vec3 trim=vec3(.018,.021,.029)+vec3(.075,.073,.066)*stripe(post-.049,.019,aa);
                trim+=warm*(.56*stripe(post-.076,.012,blur)+.037*sideLight);
                c=mix(c,trim,1.-smoothstep(-blur,blur,jamb));
                c+=warm*.26*sideLight*exp(-post*13.);
            }else if(r.y>0.){
                float hot=seam(p.z-1.125,2.25);
                float joint=min(abs(a-2.45),seam(p.z,1.125));
                float grain=texture(stone,p.xz*vec2(1.2,.18)).r-.5;
                c=vec3(.137,.107,.092)*(.72+.36*exp(-hot*2.)+.11*grain);
                c+=vec3(.08,.042,.027)*smoothstep(1.7,3.55,a);
                c*=1.-.66*stripe(joint,.006,min(.16,blur))-.55*exp(-abs(a-3.63)*15.);
                float rail=abs(a-1.78);
                float strip=stripe(rail,.034,aa)*smoothstep(.22-blur,.23+blur,post);
                c*=1.-.95*stripe(rail,.088,aa);
                c+=warm*(.128*exp(-rail*8.)+3.7*strip+.12*stripe(rail-.068,.005,aa));
                float lamp=max(a-.53,hot-.091);
                float spot=length(vec2(a-2.82,hot))-.049;
                float bulb=min(spot,lamp);
                c*=1.-.69*stripe(bulb-.025,.019,aa);
                c+=vec3(1.,.545,.227)*(.26*exp(-max(0.,bulb)*9.)+6.*(1.-smoothstep(-aa,aa,bulb)));
                c+=warm*.021*exp(-abs(a-2.82)*7.);
            }else{
                vec2 coord=p.xz;
                vec2 tex=texture(stone,coord*.63).rg-.5;
                vec2 cloud=texture(stone,coord*.058).rg-.5;
                float grain=tex.r+.66*cloud.r;
                float grout=min(seam(p.z,1.02),seam(p.x-.5,1.));
                float variation=hash(floor(vec2(p.x+.5,p.z/1.02)))-.5;
                vec3 V=normalize(-vec3(r,1.));
                float falloff=smoothstep(2.,13.,d);
                c=vec3(.109,.102,.112)*(.94+.14*grain+.098*variation+.1*cloud.g);
                // Window beams, occlusion at the desks and along the aisle.
                float chair=length(vec2(a-2.05,seam(p.z+.83,2.25)));
                float shade=smoothstep(1.55,2.22,a)*(.53+.4*stripe(post,.58,.2));
                float opening=seam(p.z+a*.72,2.25);
                float lit=smoothstep(.08,.55,opening);
                c*=1.-.68*shade-.42*exp(-chair*5.);
                c+=vec3(.064,.036,.016)*lit*(.15+.85*falloff);
                c+=vec3(.83,.415,.162)*gloss(V,.31+grain*.068);
                // Stretched specular highlights from strip lighting, downlights
                // and the window wall on a worn, slightly uneven stone surface.
                float rayScale=2.+rise/eye.y;
                float lateral=p.x+(p.x-eye.x)*(rayScale-1.)+tex.y*.062+cloud.y*.085;
                float across=abs(lateral);
                float along=seam(d*rayScale+eye.z-1.125,2.25);
                float lamp=exp(-along*1.52);
                float reflected=exp(-across*2.4)*(.056+.52*lamp)
                    +exp(-abs(across-1.78)*6.)*(.085+.22*lamp)
                    +exp(-abs(across-2.82)*7.)*(.016+.78*lamp);
                reflected+=exp(-abs(across-3.6)*3.6)*(.02+.32*lit);
                c+=vec3(1.,.57,.26)*reflected*(.37+.63*falloff)*(.76+.27*grain);
                float glint=exp(-abs(across-3.58)*16.)*(.06+.58*lit);
                glint+=exp(-abs(across-2.84)*21.)*.64*lamp;
                c+=vec3(1.,.62,.32)*glint*(.24+.65*falloff);
                if(a>1.45){
                    float band=seam(wall+eye.z+grain*.08,2.25);
                    c+=city(vec2(r.x,-r.y*.64)+tex*.014)*smoothstep(.03,.38,band)*.41;
                }
                if(quality>0){
                    vec2 q=uv+(tex+cloud)*vec2(.002,.011);
                    vec4 ref=texture(reflections,q)*2.;
                    ref+=texture(reflections,q+vec2(.001,.009));
                    ref+=texture(reflections,q-vec2(.001,.009));
                    ref*=.25;
                    c=c*(1.-.62*ref.a)+.208*ref.rgb;
                }
                c*=1.-.46*stripe(grout,.004,min(.09,blur))*(1.-smoothstep(.026,.16,blur));
                c+=vec3(.365,.265,.195)*stripe(a-.50,.006,aa);
                c*=1.-.75*stripe(a-1.5,.026,aa);
                c+=vec3(1.4,.66,.081)*(stripe(a-1.50,.013,aa)+.13*exp(-abs(a-1.5)*23.));
                c+=vec3(.75,.59,.4)*stripe(a-1.527,.003,aa);
            }
            pixel=vec4(graded(c,r,d),1.);
        }`;

    const meshVertex = `#version 300 es
        precision highp float;
        layout(location=0) in vec3 point;
        layout(location=1) in vec3 normal;
        layout(location=2) in vec3 center;
        layout(location=3) in vec3 size;
        layout(location=4) in vec4 paint;
        layout(location=5) in vec2 angles;
        uniform vec4 projection;
        uniform vec3 eye;
        uniform float flip;
        out vec3 world, n, local;
        flat out vec4 style;
        void main(){
            vec2 c=cos(angles),s=sin(angles);
            mat3 R=mat3(c.x,0.,s.x,0.,1.,0.,-s.x,0.,c.x)*mat3(c.y,s.y,0.,-s.y,c.y,0.,0.,0.,1.);
            vec3 vertex=point*size;
            // The flexible seat back curves around the shoulders.
            if(paint.a==5.)vertex.z+=point.x*point.x*.21-point.y*.091;
            world=center+R*vertex;
            world.y*=clamp(eye.y/1.78,1.,1.42);
            n=R*normal;
            local=point;
            style=paint;
            vec3 v=vec3(world.x-eye.x,world.y*flip-eye.y,world.z);
            gl_Position=vec4(2.*(v.xy*projection.xy+v.z*(projection.zw-.5)),v.z*1.002-.22,v.z);
        }`;
    const meshFragment = `#version 300 es
        ${common}
        uniform sampler2D signMap;
        in vec3 world,n,local;
        flat in vec4 style;
        uniform float flip;
        void main(){
            vec3 N=normalize(n);
            vec3 V=normalize(vec3(eye.xy,0.)-world);
            vec3 L=normalize(vec3(-.35*sign(world.x),.36,1.));
            vec3 base=style.rgb;
            float mat=style.a;
            // Rounded edge highlights on joinery and brushed steel.
            if(mat!=4. && mat!=3. && mat!=6.){
                vec3 edge=smoothstep(vec3(.459),vec3(.505),abs(local))*sign(local);
                N=normalize(N+edge*(1.-abs(N))*.76);
            }
            if(mat==1.){
                float grain=sin(local.x*168.+sin(local.z*11.)*.83+sin(local.x*58.)*.8);
                base*=.9+.068*grain+.036*sin(361.*local.x);
                base*=1.-.26*exp(-abs(local.z-.18)*10.);
            }
            if(mat==4. && dot(N,V)<0.) N=-N;
            float diffuse=max(0.,dot(N,L));
            float rim=pow(1.-abs(clamp(dot(N,V),-1.,1.)),3.);
            float spec=max(0.,dot(N,normalize(V+L)));
            vec3 gold=vec3(1.,.64,.335);
            vec3 c=base*(vec3(.25,.26,.325)+.29*N.y+diffuse*gold*1.82);
            float edgeLight=pow(max(0.,dot(N,normalize(V+vec3(.42*sign(world.x),.54,1.)))),12.);
            c+=gold*(edgeLight*.3+pow(max(0.,N.y),6.)*.045);
            if(mat==1.)c+=gold*(.32*pow(spec,8.)+.039);
            c+=gold*(pow(spec,28.)*.26+rim*.055);
            if(mat==2.){
                float y=reflect(-V,N).y;
                c=base*(vec3(.11,.12,.15)+smoothstep(-.25,.6,y)*.42);
                c+=gold*(.52*exp(-abs(y-.10)*16.)+1.85*pow(spec,62.)+.21*rim);
            }else if(mat==3.){
                // Emissive monitor with fine ruled spreadsheets and blue bar charts.
                vec2 q=local.xy+.5;
                float row=floor(q.y*25.);
                float ink=1.-smoothstep(.08,.31,abs(fract(q.y*25.)-.5));
                c=vec3(.41,.50,.62)*(.97+.12*q.y);
                if(q.x<.23||q.y>.9)c=vec3(.021,.055,.116);
                if(base.b>.5 && q.x>.32 && q.y>.2 && q.y<.8){
                    float col=floor(q.x*16.);
                    if(fract(q.x*16.)<.71 && q.y<.16+col*.028+hash(vec2(col,1.))*.24)
                        c=vec3(.035,.155,.34);
                }else if(q.y<.86 && fract(q.x*7.)<.32+.66*hash(vec2(row,floor(q.x*7.)))){
                    c=mix(c,q.x<.23?vec3(.18,.25,.36):vec3(.15,.23,.35),ink*.81*(1.-smoothstep(5.,14.,world.z)));
                }
                c*=.51+.19*local.x;
                if(base.r>.5)c*=vec3(.18,.22,.34);
                c=mix(c,vec3(.047,.061,.079),smoothstep(11.,34.,world.z));
                c+=gold*.074*exp(-abs(q.x-.66-q.y*.54)*4.);
            }else if(mat==4.){
                float rib=1.-smoothstep(.002,.03,abs(local.z));
                c=base*(.27+1.1*abs(N.y)+diffuse*.57+rib*.78)*(.4+.9*local.x);
                c+=gold*(.23*pow(spec,19.)+rim*.062);
                c*=.82+.13*sin(local.x*40.+abs(local.z)*3.)+.08*local.z;
            }else if(mat==5.){
                c+=vec3(.018,.017,.016)*(.7+local.y);
                c*=.83+.23*sin(local.y*195.)*sin(local.x*180.)*(1.-smoothstep(6.,11.,world.z));
            }else if(mat==6.){
                c=vec3(5.,2.2,.62);
            }
            if(mat==7.){
                vec2 st=vec2(local.x+.5,(base.r+.5-local.y*.96)/8.);
                vec3 signColor=texture(signMap,st).rgb;
                c=signColor*signColor*1.9;
            }else if(mat==8.) c=vec3(.05,3.,1.36);
            if(zone==2 && (mat==2. || mat==9.)){
                c=base*vec3(.13,.19,.26)+vec3(.051,.071,.106)*(.51+.46*N.y);
                c+=gold*(.25*pow(abs(N.y),7.)+.31*rim+.32*pow(spec,38.));
                float band=reflect(-V,N).y;
                c+=gold*(.28*exp(-abs(band-.17)*14.)+.11*exp(-abs(band-.49)*10.));
                c*=.82+.16*cos(local.y*6.7)+.07*sin(local.y*471.);
                c+=gold*.12*exp(-abs(world.y-2.58*clamp(eye.y/1.78,1.,1.42))*6.);
            }
            if(zone==1 && mat==4.)c*=vec3(.86,.88,.86);
            if(zone==1 && mat==0.)c*=.85+.3*hash(floor(world.xy*314.));
            if(zone==1 && mat==5.)c=vec3(.041,.024,.013)*(.75+.5*hash(floor(world.xz*170.)));
            float bulb=length(vec2(abs(world.x)-1.91,world.y-clamp(eye.y/1.78,1.,1.42)*1.26));
            if(zone==0 && mat!=3. && mat!=4.)c+=gold*(.14*exp(-bulb*5.)+.86*exp(-bulb*22.));
            c*=.35+.65*smoothstep(.0,.46,world.y);
            if(flip<0.) pixel=vec4(c,1.);
            else pixel=vec4(graded(c,(world.xy-eye.xy)/world.z,world.z),1.);
        }`;

    function stoneNoise() {
        const image = document.createElement('canvas');
        image.width = image.height = 256;
        const g = image.getContext('2d');
        let seed = 607;
        const random = () => (seed = seed * 16807 % 2147483647) / 2147483647;
        const data = g.createImageData(256,256);
        for (let i=0;i<data.data.length;i+=4) {
            data.data[i]=random()*255;
            data.data[i+1]=random()*255;
            data.data[i+3]=255;
        }
        g.putImageData(data,0,0);
        return image;
    }

    function shape(type) {
        const vertices=[];
        const quad=(a,b,c,d)=>vertices.push(...a,...b,...c,...a,...c,...d);
        if(type===0){
            for(let i=0;i<3;i++) for(const sign of [-1,1]){
                const point=(u,v)=>{
                    let p=[0,0,0,0,0,0];
                    p[i]=sign*.5;p[(i+1)%3]=u;p[(i+2)%3]=v;p[3+i]=sign;
                    return p;
                };
                quad(point(-.5,-.5),point(.5,-.5),point(.5,.5),point(-.5,.5));
            }
        } else if(type===1) {
            const count=16;
            for(let i=0;i<count;i++){
                const pt=(j,t,cap=0)=>{
                    const angle=j*2*Math.PI/count;
                    const c=Math.cos(angle),s=Math.sin(angle);
                    return [.5*c,t-.5,.5*s,cap?0:c,cap,cap?0:s];
                };
                quad(pt(i,0),pt(i+1,0),pt(i+1,1),pt(i,1));
                for(const t of [0,1]) vertices.push(0,t-.5,0,0,t*2-1,0,...pt(i,t,t*2-1),...pt(i+1,t,t*2-1));
            }
        } else {
            // A drooping leaf split along the midrib, with two differently lit faces.
            for(const side of [-1,1]) {
                const leaf=(t,k)=>{
                    const width=Math.sin(t*Math.PI);
                    return [t,.29*width-.112*t*t-k*.047*width,k*side*.5*width,
                        -.91*Math.cos(t*Math.PI)+.224*t,1,side*(.23+k*.39)];
                };
                for(let i=0;i<6;i++)quad(leaf(i/6,0),leaf(i/6,1),leaf((i+1)/6,1),leaf((i+1)/6,0));
            }
        }
        return new Float32Array(vertices);
    }

    // Shared workstation prefabs. Distances are in lane widths, with y=0 at floor level.
    function furniture(side, variant, detail) {
        const rows=[[],[],[]];
        function put(x,y,z,w,h,d,color,material=0,shape=0,yaw=0,roll=0) {
            rows[shape].push(side*x,y,z,w,h,d,...color,material,side*yaw,shape===2 ? roll : side*roll);
        }
        const black=[.019,.021,.027], metal=[.31,.32,.35], oak=[.43,.149+.012*variant,.043];
        const leather=[.031,.033,.042], paper=[.78,.74,.65], bronze=[.47,.29,.15];
        const file=[.34,.32,.29];
        function plant(x,y,z,size,count){
            const pot=(h,r,t,c,mat=0)=>put(x,y+h*size,z,r*size,t*size,r*size,c,mat,1);
            pot(.32,.54,.64,[.48,.39,.31]);
            pot(.618,.56,.051,bronze,2);
            pot(.646,.51,.025,black,5);
            pot(.83,.046,.49,[.08,.107,.029]);
            for(let i=0;i<count;i++){
                const a=2.4*i, t=i/count;
                const len=(.53+.09*Math.sin(a*7.)-.04*t)*size;
                put(x,y+size*(.66+.51*t),z,len,len,.165*size,
                    [[.10,.173,.016],[.055,.112,.012],[.18,.235,.029]][i%3],4,2,a,t*1.24+.18);
            }
        }
        if(variant===5){
            plant(2.12,0,0,.87,detail?32:15);
        }else if(variant===2){
            plant(2.15,0,0,1.06,detail?29:12);
            if(detail)plant(2.78,0,.16,.74,18);
        }else{
            // Open steel desk frame, walnut top and a wheeled drawer pedestal.
            put(2.68,.752,0,1.62,.057,1.075,oak,1);
            if(detail)put(2.68,.781,-.53,1.62,.008,.014,[.86,.46,.18]);
            if(detail && variant===4){
                for(const h of [.801,.893,.985]){
                    put(2.98,h,-.271,.36,.016,.414,metal,2);
                    put(2.98,h+.023,-.271,.319,.032,.376,paper);
                }
                for(const x of [2.81,3.15])for(const z of [-.427,-.089])
                    put(x,.911,z,.012,.255,.012,metal,2);
            }
            put(2.68,.712,0,1.60,.029,1.02,black);
            for(const z of [-.468,.468]){
                for(const x of [1.915,3.39])put(x,.355,z,.044,.71,.047,black);
                put(2.65,.042,z,1.51,.04,.04,black);
            }
            put(2.98,.346,0,.61,.66,.86,file);
            put(2.98,.036,0,.57,.072,.78,black);
            if(detail)for(let i=0;i<3;i++){
                put(2.98,.168+i*.20,-.45,.582,.188,.039,file);
                put(2.98,.227+i*.20,-.476,.189,.021,.022,black);
            }
            const yaw=variant===3 ? -.29 : .091*variant;
            const screenX=variant===1?2.53:2.29;
            put(screenX,1.096,.23,.844,.471,.045,black,0,0,yaw);
            put(screenX+.026*Math.sin(yaw),1.101,.23-.026*Math.cos(yaw),.806,.421,.009,[variant===3?1:0,0,variant%2],3,0,yaw);
            put(screenX,.853,.23,.061,.153,.06,metal,2);
            put(screenX,.791,.21,.31,.023,.179,black);
            // Rolling mesh task chair, stem and five-spoke base.
            const cx=variant===1?2.35:1.926+variant*.044;
            const cz=-.815+.052*Math.sin(variant*3);
            put(cx,.435,cz,.53,.098,.48,leather);
            put(cx,.73,cz-.233,.478,.53,.058,leather,5);
            put(cx,.258,cz,.069,.27,.069,metal,2,1);
            if(detail){
                for(let i=0;i<5;i++){
                    const a=i*1.25664+.47;
                    const x=Math.cos(a),z=Math.sin(a);
                    put(cx+x*.148,.106,cz+z*.148,.33,.029,.036,metal,2,0,a);
                    put(cx+x*.289,.049,cz+z*.289,.087,.097,.087,black,0,1);
                }
                for(const sign of [-1,1]){
                    for (const h of [-1,1]) {
                        put(cx+sign*.236,.73+h*.132,cz-.181-h*.022,.028,.27,.052,metal,2);
                    }
                    put(cx+sign*.257,.546,cz,.026,.22,.04,metal,2);
                    put(cx+sign*.257,.658,cz,.063,.036,.305,black);
                }
                put(cx,1.002,cz-.256,.5,.024,.076,metal,2);
                put(cx,.604,cz-.268,.26,.085,.068,black);
                put(cx,.54,cz-.287,.055,.24,.04,metal,2);
                put(screenX,.797,-.195,.482,.029,.176,black);
                for(let i=0;i<4;i++)put(screenX,.814,-.255+.04*i,.449,.004,.023,[.123,.125,.129]);
                put(screenX+.329,.799,-.206,.085,.037,.128,black,0,1);
                if(variant===4){
                    for(let i=0;i<4;i++){
                        const x=2.83+i*.076;
                        put(x,.969,.19,.072,.374,.244,i===1?file:black);
                        put(x,.998,.065,.045,.21,.007,paper);
                        put(x,.848,.064,.025,.028,.005,metal);
                    }
                }else plant(3.13,.78,.18,.26,13);
                if(variant!==4)put(variant===1?3.24:3.01,.801,-.234,.35,.039,.39,paper,0,0,.063*variant-.12);
                if(variant===1)plant(2.026,.78,-.27,.38,18);
                if(variant===0||variant===3){
                    put(1.926,.88,.071,.121,.192,.121,paper,0,1);
                    put(1.926,.978,.071,.106,.009,.106,black,0,1);
                }
            }
            // Small pool of warm light under a bronze desk lamp.
            if(variant!==3 && variant!==1){
                put(1.91,.796,.362,.184,.023,.184,black,0,1);
                put(1.91,1.044,.362,.018,.503,.018,bronze,2,1);
                put(1.91,1.285,.318,.164,.063,.164,black,2,1);
                put(1.91,1.26,.318,.175,.017,.175,paper,6,1);
            }
        }
        return rows.map(a=>new Float32Array(a));
    }

    function setup(gl){
        function program(v,f) {
            const p=gl.createProgram();
            for(const [src,type] of [[v,gl.VERTEX_SHADER],[f,gl.FRAGMENT_SHADER]]){
                const s=gl.createShader(type);
                gl.shaderSource(s,src);
                gl.compileShader(s);
                if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s));
                gl.attachShader(p,s);
                gl.deleteShader(s);
            }
            gl.linkProgram(p);
            if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(p));
            const u={};
            for(const k of ['projection','eye','quality','flip','skyline','stone','reflections','nightSky','ticketHall','liftWall','signMap','zone','endZ'])u[k]=gl.getUniformLocation(p,k);
            return {p,u};
        }
        const room=program(roomVertex,roomFragment), mesh=program(meshVertex,meshFragment);
        const groups=[0,1,2].map(type=>{
            const vao=gl.createVertexArray();
            gl.bindVertexArray(vao);
            const vertices=shape(type);
            gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());
            gl.bufferData(gl.ARRAY_BUFFER,vertices,gl.STATIC_DRAW);
            for(let i=0;i<2;i++){
                gl.enableVertexAttribArray(i);
                gl.vertexAttribPointer(i,3,gl.FLOAT,false,24,i*12);
            }
            const buffer=gl.createBuffer(), data=new Float32Array(12*3200);
            gl.bindBuffer(gl.ARRAY_BUFFER,buffer);
            gl.bufferData(gl.ARRAY_BUFFER,data.byteLength,gl.DYNAMIC_DRAW);
            for (const [loc,len,offset] of [[2,3,0],[3,3,12],[4,4,24],[5,2,40]]){
                gl.enableVertexAttribArray(loc);
                gl.vertexAttribPointer(loc,len,gl.FLOAT,false,48,offset);
                gl.vertexAttribDivisor(loc,1);
            }
            gl.bindVertexArray(null);
            return {vao,buffer,data,count:vertices.length/6,used:0};
        });
        const templates=[-1,1].map(side=>[false,true].map(detail=>
            Array.from({length:5},(_,i)=>furniture(side,i,detail))));
        const plants=[-1,1].map(side=>[false,true].map(detail=>furniture(side,5,detail)));
        const anisotropy=gl.getExtension('EXT_texture_filter_anisotropic');
        for(const [unit,loc,image] of [[0,'skyline',officeSky],[1,'stone',stoneNoise()],
            [3,'nightSky',nightSky],[4,'ticketHall',ticketHall],[5,'liftWall',liftWall],[6,'signMap',commute.signs()]]){
            const program=unit===6?mesh:room;
            gl.useProgram(program.p);
            gl.activeTexture(gl.TEXTURE0+unit);
            gl.bindTexture(gl.TEXTURE_2D,gl.createTexture());
            gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,image);
            gl.generateMipmap(gl.TEXTURE_2D);
            gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);
            if(unit===5 && anisotropy)gl.texParameterf(gl.TEXTURE_2D,
                anisotropy.TEXTURE_MAX_ANISOTROPY_EXT,Math.min(8,gl.getParameter(anisotropy.MAX_TEXTURE_MAX_ANISOTROPY_EXT)));
            gl.uniform1i(program.u[loc],unit);
        }
        gl.useProgram(room.p);
        const mirror=gl.createFramebuffer(),depth=gl.createRenderbuffer(),texture=gl.createTexture();
        gl.activeTexture(gl.TEXTURE2);
        gl.bindTexture(gl.TEXTURE_2D,texture);
        gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);
        for(const edge of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,edge,gl.CLAMP_TO_EDGE);
        gl.uniform1i(room.u.reflections,2);
        let rw=0,rh=0;
        function resize(w,h){
            surface.width=w;surface.height=h;
            rw=Math.max(1,w>>2);rh=Math.max(1,h>>2);
            gl.bindFramebuffer(gl.FRAMEBUFFER,mirror);
            gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,rw,rh,0,gl.RGBA,gl.UNSIGNED_BYTE,null);
            gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,texture,0);
            gl.bindRenderbuffer(gl.RENDERBUFFER,depth);
            gl.renderbufferStorage(gl.RENDERBUFFER,gl.DEPTH_COMPONENT16,rw,rh);
            gl.framebufferRenderbuffer(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.RENDERBUFFER,depth);
            gl.bindFramebuffer(gl.FRAMEBUFFER,null);
        }
        return function render({horizon,feet,step,camera,focal},shakeX,shakeY) {
            const scale=Math.min([.78,1.15,1.65][quality]*viewScale,canvas.width/W,Math.sqrt(2000000/(W*H)));
            const w=Math.round(W*scale),h=Math.round(H*scale);
            if(!rw||surface.width!==w||surface.height!==h)resize(w,h);
            const scroll=distance*PIXELS_PER_METER/83;
            const first=Math.floor(scroll/2.25);
            const left=LAP_DISTANCE-distance%LAP_DISTANCE;
            const end=currentZone===2 ? 7.72+left*PIXELS_PER_METER/83
                : 23+Math.max(0,left-100)*.23;
            function append(parts,z){
                for(let i=0;i<3;i++){
                    const g=groups[i],batch=parts[i];
                    g.data.set(batch,g.used);
                    for(let j=2;j<batch.length;j+=12){
                        g.data[g.used+j]+=z;
                        if(currentZone===1 && g.data[g.used+j]>end)g.data[g.used+j]=-4;
                    }
                    g.used+=batch.length;
                }
            }
            for(const g of groups)g.used=0;
            if(currentZone)commute.place(currentZone,scroll,end,append,plants);
            else for(let row=-3;row<(quality?34:21);row++){
                const z=5.12+row*2.25-scroll%2.25;
                if(z<.2)continue;
                for(let index=0;index<2;index++){
                    const side=index*2-1;
                    if((1.64-side*camera)*focal>W*.5*(z+1.2))continue;
                    const ordinal=first+row+7+index*2;
                    const variant=(ordinal%6===3) ? 2 : [0,1,3,4,0,3,1,4,3,0,4][ordinal%11];
                    const parts=templates[index][z<(quality?18:10)?1:0][variant];
                    append(parts,z);
                }
            }
            for(const g of groups)if(g.used){
                gl.bindBuffer(gl.ARRAY_BUFFER,g.buffer);
                gl.bufferSubData(gl.ARRAY_BUFFER,0,g.data,0,g.used);
            }
            function bind({p,u}){
                gl.useProgram(p);
                gl.uniform4f(u.projection,focal/W,focal/H,.5+shakeX/W,1-(horizon+shakeY)/H);
                gl.uniform3f(u.eye,camera,(feet-horizon)/step,scroll-5.12);
                gl.uniform1i(u.quality,quality);
                gl.uniform1i(u.zone,currentZone);
                gl.uniform1f(u.endZ,end);
            }
            function instances(flip){
                gl.enable(gl.DEPTH_TEST);
                gl.uniform1f(mesh.u.flip,flip);
                for(const g of groups)if(g.used){
                    gl.bindVertexArray(g.vao);
                    gl.drawArraysInstanced(gl.TRIANGLES,0,g.count,g.used/12);
                }
                gl.bindVertexArray(null);
            }
            if(quality){
                gl.bindFramebuffer(gl.FRAMEBUFFER,mirror);
                gl.viewport(0,0,rw,rh);
                gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
                bind(mesh);
                instances(-1);
                gl.bindFramebuffer(gl.FRAMEBUFFER,null);
            }
            gl.viewport(0,0,w,h);
            gl.clear(gl.DEPTH_BUFFER_BIT);
            gl.disable(gl.DEPTH_TEST);
            bind(room);
            gl.drawArrays(gl.TRIANGLES,0,3);
            bind(mesh);
            instances(1);
        };
    }

    surface.addEventListener('webglcontextlost',e=>{e.preventDefault();failed=true;engine=null;surface.hidden=true;});
    surface.addEventListener('webglcontextrestored',()=>{failed=false;});
    return {
        get quality(){return quality;},
        frame(ms){
            if (surface.hidden || ms<=0) return;
            elapsed+=Math.min(ms,100);
            if(++samples<60)return;
            const avg=elapsed/samples;
            smoothSeconds = avg < 17.4 ? smoothSeconds + elapsed / 1000 : 0;
            if(avg>22 && quality>0) quality--;
            else if(smoothSeconds>=6 && quality<2) {
                quality++;
                smoothSeconds=0;
            }
            samples=elapsed=0;
        },
        render(view,dx,dy){
            if(failed || !officeSky.naturalWidth || !nightSky.naturalWidth || !liftWall.naturalWidth || !ticketHall.naturalWidth)return false;
            try{
                if(!engine){
                    const gl=surface.getContext('webgl2',{alpha:false,antialias:true,powerPreference:'high-performance'});
                    if(!gl){failed=true;return false;}
                    engine=setup(gl);
                }
                if(surface.hidden)surface.hidden=false;
                engine(view,dx,dy);
                return true;
            }catch(e){
                console.warn('Using canvas corridor',e);
                failed=true;
                surface.hidden=true;
                return false;
            }
        },
        hide(){if(!surface.hidden)surface.hidden=true;}
    };
})();
