// Shared projection with office.js. One unit is the distance between lanes.
// The glass, tile, and lift cladding use ray/plane intersections. Lamps,
// handrails, plants, signage, the station canopy and gates are mesh instances.
const commute = (() => {
    const scenery = `
        uniform sampler2D nightSky;
        uniform sampler2D liftWall;
        uniform sampler2D ticketHall;
        const vec3 amber=vec3(1.,.59,.265);

        vec3 cityLights(vec2 r){
            vec2 delta=r*projection.xy;
            float aspect=projection.x/projection.y;
            float skyScale=clamp(1.62*aspect,1.22,2.82);
            float vertical=delta.y*skyScale;
            if(vertical<-.32)vertical=-.32-.114*(1.-exp(8.*(vertical+.32)));
            if(vertical>.412)vertical=.412+.145*(1.-exp(-6.9*(vertical-.412)));
            vec2 st=vec2(.5+delta.x*clamp(1.13-aspect*.17,.74,.95)+eye.x*.012,.56-vertical);
            vec3 col=texture(nightSky,clamp(st,.001,.999)).rgb;
            return col*col*vec3(.89,.83,.68)+vec3(.001,.002,.006);
        }

        vec3 promenade(vec2 r, float d, float h, bool night){
            vec2 p=vec2(eye.x+r.x*d,d+eye.z);
            float a=abs(p.x);
            float aa=max(.001,d*.0008);
            vec2 grit=texture(stone,p*.48).rg-.5;
            vec2 cloud=texture(stone,p*.059).rg-.5;
            float grain=grit.x+cloud.y*.61;
            float tile=hash(floor(vec2(p.x+.5,p.y/1.13)))-.5;
            float joint=min(seam(p.x-.5,1.),seam(p.y,1.13));
            float band=night?3.3:2.25;
            float hot=seam(p.y,band);
            vec3 c=(night?vec3(.040,.048,.066):vec3(.184,.178,.177))*(.98+tile*.09+.19*grain);
            float lampHeight=night?2.58*h:3.05*h;
            float k=1.+lampHeight/eye.y;
            float s=abs(eye.x+(p.x-eye.x)*k+grit.x*.094+cloud.x*.082);
            float pool=seam(d*k+eye.z+grit.y*.58,band);
            float reflected=exp(-pool*1.36);
            float radius=abs(s-(night?2.32:2.22));
            float attenuation=.39+.61*smoothstep(2.,10.,d);
            float streak=(exp(-radius*4.8)+.91*exp(-radius*14.))*reflected;
            streak+=exp(-radius*7.4)*.13;
            float fresnel=.12+.58*pow(1.-abs(normalize(vec3(r,1.)).y),3.);
            if(night){
                c+=cityLights(vec2(r.x,-r.y*.48)+grit*.027)*fresnel*.14;
                c+=vec3(.055,.055,.058)*(.66+grain*.2);
                c*=1.-.59*smoothstep(2.21,2.64,a);
                c+=amber*(.091*exp(-abs(a-2.31)*4.)+.068*exp(-hot*2.)*smoothstep(1.52,2.46,a));
                c+=amber*(.115*exp(-abs(a-1.68)*14.)+.062*exp(-abs(a-1.95)*9.));
                c+=vec3(.056,.076,.13)*exp(-abs(a-.48)*7.)*(.36+reflected);
                c+=amber*.24*exp(-abs(d*k-endZ)*.33)*exp(-a*1.3);
            }else{
                float lamps=exp(-s*1.35)*reflected+.41*exp(-abs(s-1.56)*6.);
                c+=vec3(.55,.43,.34)*lamps*attenuation;
                c+=vec3(.48,.63,.86)*smoothstep(6.,endZ,d)*exp(-a*1.6);
                c+=amber*.21*exp(-abs(a-1.93)*9.)*(1.-.56*hot);
                c*=1.-.34*smoothstep(1.92,2.58,a);
                c*=1.-.57*exp(-length(vec2(a-2.13,seam(p.y,5.06)))*5.);
            }
            c+=amber*(night?1.02:.62)*streak*attenuation*(.86+.34*grain);
            if(quality>0){
                vec2 q=uv+(grit+cloud)*vec2(.004,.013);
                vec4 mirror=texture(reflections,q)*2.;
                mirror+=texture(reflections,q+vec2(.001,.009));
                mirror+=texture(reflections,q-vec2(.001,.009));
                c=c*(1.-.119*mirror.a)+mirror.rgb*.061;
            }
            c*=1.-.43*stripe(joint,.004,aa)*(.96-smoothstep(8.,35.,d));
            c=mix(c,night?vec3(.18,.18,.18):vec3(.67,.64,.58),.72*stripe(a-.5,.008,aa));
            c=mix(c,night?vec3(.76,.343,.041):vec3(1.07,.62,.14),stripe(a-1.5,.022,aa));
            return c;
        }

        vec3 hall(vec2 r){
            float h=clamp(eye.y/1.78,1.,1.42);
            float height=3.05*h;
            float wall=(2.58-sign(r.x)*eye.x)/max(.0001,abs(r.x));
            float plane=(r.y>0.?height-eye.y:eye.y)/max(.0001,abs(r.y));
            float d=min(endZ,min(wall,plane));
            vec3 p=vec3(eye.x+r.x*d,eye.y+r.y*d,d+eye.z);
            float aa=max(.001,d*.00085);
            float a=abs(p.x);
            vec3 c;
            if(d>=endZ){
                vec2 st=vec2(.33+p.x*.093,.85-p.y/height*.59);
                vec3 sky=texture(skyline,st).rgb;
                float luma=dot(sky,vec3(.29,.52,.19));
                c=vec3(.046,.076,.118)+vec3(1.14,1.46,1.76)*luma*luma;
                c*=1.-.88*stripe(seam(p.x,.97),.026,aa);
                if(a>2.23 || p.y<.16 || p.y>height-.17)c=vec3(.23,.24,.25);
            }else if(wall<plane){
                vec2 st=vec2((p.z/10.12+.13)*-sign(r.x),1.-p.y/height);
                vec3 panel=texture(liftWall,st,-.56).rgb;
                float metal=1.-smoothstep(.067,.071,min(abs(fract(st.x)-.19),abs(fract(st.x)-.39)));
                float light=seam(p.z,2.25);
                float sky=exp(-abs(st.y-.49)*27.);
                c=panel*panel*vec3(.63,.76,.96)+vec3(.016,.021,.032);
                c+=vec3(.146,.15,.151)*metal*sky*(.7+.3*cos(d));
                c+=amber*(.33*exp(-st.y*17.)+.15*exp(-light*3.3)*st.y);
                c*=.67+.33*smoothstep(.0,.24,p.y);
                c+=amber*3.*stripe(height-p.y-.019,.016,aa);
                c+=amber*(.34*stripe(p.y-.031,.014,aa)+.053*exp(-p.y*6.));
                c*=1.-.55*stripe(seam(p.z+1.3156,10.12),.024,aa);
                c+=vec3(.20,.33,.51)*pow(1.-abs(normalize(vec3(r,1.)).x),6.)*.42;
            }else if(r.y>0.){
                float gap=seam(p.z,2.25);
                float joint=min(seam(p.x-.42,.84),seam(p.z,1.125));
                float rail=abs(a-1.64);
                float spot=length(vec2(a-2.22,gap))-.041;
                float bulb=min(min(spot,rail-.017),max(a-.65,gap-.076));
                c=vec3(.115,.104,.095)*(.75+.43*exp(-gap*2.));
                c*=1.-.57*stripe(joint,.004,aa);
                c*=1.-.79*stripe(bulb-.028,.022,aa);
                c+=amber*(.19*exp(-max(bulb,0.)*11.)+.32*exp(-abs(a-2.58)*14.));
                c+=vec3(5.,3.15,1.78)*(1.-smoothstep(-aa,aa,bulb));
            }else c=promenade(r,d,h,false);
            return graded(c,r,d);
        }

        vec3 station(vec2 r){
            float h=clamp(eye.y/1.78,1.,1.42);
            float rail=(2.55-sign(r.x)*eye.x)/max(.0001,abs(r.x));
            float floorD=eye.y/max(.0001,-r.y);
            float d=min(floorD,endZ);
            vec2 p=vec2(eye.x,eye.y)+r*d;
            vec3 c;
            if(abs(p.x)<2.55 && floorD<endZ) {
                c=promenade(r,d,h,true);
            }else if(abs(p.x)<3.7 && p.y>=0. && p.y<3.12*h && d==endZ){
                vec2 st=vec2(.5+p.x/7.4,1.-p.y/(3.12*h));
                vec3 lobby=texture(ticketHall,st).rgb;
                c=lobby*lobby*vec3(1.21,1.12,1.02);
            }else if(d>=endZ && abs(p.x)<3.72 && p.y>0. && p.y<(3.91-.053*p.x*p.x)*h){
                c=vec3(.022,.032,.046)+vec3(.054,.047,.035)*stripe(seam(p.x,.44),.018,.01);
            }else c=cityLights(r);
            float y=(eye.y+rail*r.y)/h;
            if(rail<endZ && y>=0. && y<1.086){
                float z=rail+eye.z;
                float edge=seam(z,1.65);
                c=mix(c,vec3(.065,.115,.16),.34);
                c+=vec3(.039,.052,.069)*stripe(y-.61,.029,.012);
                c+=amber*(.20*exp(-abs(y-.99)*18.)+.13*exp(-edge*15.));
                c+=vec3(.066,.094,.13)*pow(max(0.,1.-abs(r.x)),4.);
            }
            float lampZ=(2.32-sign(r.x)*eye.x)/max(.001,abs(r.x));
            float first=floor((lampZ+eye.z)/3.3)*3.3-eye.z;
            vec2 lampPos=vec2(sign(r.x)*2.32-eye.x,2.58*h-eye.y);
            // Add nearby lamps continuously so no Voronoi edge cuts the halo.
            for(int i=-1;i<=2;i++){
                float z=first+float(i)*3.3;
                float delta=abs(lampZ-z);
                if(z>0. && z<endZ-.6 && delta<6.6){
                    float dist=length((r*z-lampPos)*vec2(1.,1.29));
                    c+=amber*(.76*exp(-dist*7.)+.074*exp(-dist*2.65))*(1.-smoothstep(3.3,6.6,delta));
                }
            }
            return graded(c,r,d);
        }
    `;

    function signs(){
        const map=document.createElement('canvas');
        map.width=512;map.height=128*8;
        const g=map.getContext('2d');
        g.textAlign='center';g.textBaseline='middle';
        ['駅入口','人事部','総務部','経理部','営業部','開発部','DX推進部','定時退社駅'].forEach((title,i)=>{
            const y=i*128;
            g.fillStyle=i===0||i===7?'#101e2f':'#082a28';
            g.fillRect(0,y,512,128);
            g.fillStyle=i===0||i===7?'#eaf7ff':'#b1ffdb';
            g.fillRect(25,y+31,8,66);
            g.font='900 73px "Yu Gothic",Meiryo,sans-serif';
            g.fillText(title,264,y+68);
        });
        return map;
    }

    // Build once, then instance the same sections on both sides of the path.
    const bronze=[.31,.233,.16], steel=[.28,.32,.38], frame=[.044,.058,.084];
    const white=[1,1,1];
    function prefab(build) {
        const groups=[[],[],[]];
        const part=(x,y,z,w,h,d,color=steel,material=2,roll=0,cylinder=false)=>{
            groups[cylinder?1:0].push(x,y,z,w,h,d,...color,material,0,roll);
        };
        build(part);
        return groups.map(a=>new Float32Array(a));
    }
    function lampPost(side){
        return prefab(put=>{
            const x=side*2.51;
            for(const shift of [0,1.65]){
                put(x,.54,shift,.056,1.08,.06);
                put(x,.082,shift,.10,.164,.11,frame);
                for(const height of [.18,.93])put(x,height,shift,.069,.055,.19);
            }
            put(x,.069,1.65,.067,.075,3.302);
            put(x,1.086,1.65,.077,.059,3.302);
            put(x-side*.014,1.033,1.65,.068,.014,3.302,white,6);
            put(x,1.31,0,.075,2.62,.092,frame,9);
            put(x+side*.028,1.31,-.046,.006,2.62,.007,bronze);
            put(side*2.34,2.635,0,.424,.087,.27,frame,9);
            put(side*2.34,2.59,0,.41,.016,.252,bronze);
            put(side*2.32,2.581,0,.322,.031,.229,white,6);
        });
    }
    function entrance(){
        return prefab(put=>{
            for(const side of [-1,1]){
                for(const x of [2.43,3.54]) {
                    put(side*x,1.62,-.38,.136,3.24,.21);
                    put(side*x,1.56,-.493,.054,3.06,.023,bronze);
                }
                put(side*2.32,1.39,-.38,.036,2.78,.041,white,6);
            }
            // Faceted, arched steel canopy with a warm recessed edge.
            for(let i=-8;i<=8;i++){
                const x=i*.444, tilt=Math.atan(-x*.106);
                const y=3.94-.053*x*x;
                put(x,y,-.51,.464/Math.cos(tilt),.228,1.52,frame,2,tilt);
                put(x,y-.134,-1.18,.46/Math.cos(tilt),.036,.10,white,6,tilt);
            }
            put(0,3.27,-.08,7.25,.43,.128,frame);
            put(0,3.30,-.194,2.12,.49,.11,[0,0,0],7);
            put(0,3.04,-.2,7.27,.054,.185,steel);
        });
    }
    const turnstiles=prefab(put=>{
        for(const x of [-1.5,-.5,.5,1.5]){
            put(x,.436,0,.176,.872,1.1,steel);
            put(x,.88,0,.184,.077,1.14,frame);
            put(x,.76,-.558,.164,.176,.024,frame);
            put(x,.389,-.554,.132,.54,.014,[.49,.53,.59]);
            put(x,.566,-.566,.081,.025,.014,frame);
            put(x,.149,-.564,.115,.009,.014,bronze);
            for(const side of [-1,1]){
                put(x+side*.089,.42,0,.006,.66,.95,[.175,.222,.315]);
                put(x+side*.09,.74,0,.008,.024,1.05,white,8);
            }
            put(x,.755,-.578,.019,.071,.016,white,8);
            for(const side of [-1,1])put(x+side*.019,.782,-.578,.019,.061,.016,white,8,side*.79);
            put(x,.924,-.219,.124,.012,.196,white,8);
            put(x,.931,-.219,.108,.006,.169,frame);
            put(x,.924,.345,.122,.016,.194,steel);
            put(x,.094,-.56,.15,.112,.024,frame);
        }
    });
    const trim=[-1,1].map(side=>prefab(put=>{
        for(const offset of [.081,.503]){
            for(let i=-2;i<=2;i++){
                put(side*2.557,1.52,(-side*offset-.13)*10.12+i*.037,.048,3.03,.023,bronze);
            }
        }
        for(const offset of [.521,.659,.790,.921]){
            put(side*2.562,1.52,(-side*offset-.13)*10.12,.043,3.03,.034,frame);
        }
    }));
    const bridge=[-1,1].map(lampPost);
    const canopy=entrance();
    const windows=prefab(put=>{
        for(const x of [-2.19,-1.455,-.485,.485,1.455,2.19]){
            put(x,1.525,0,.055,3.05,.09);
        }
        put(0,.139,0,5.15,.245,.26,frame);
        put(0,2.97,0,5.15,.154,.26,frame);
    });
    const panels=[-1,1].map((side,index)=>Array.from({length:6},(_,i)=>prefab(put=>{
        const x=2.45*side;
        put(x,1.877,0,.117,.087,.06,bronze);
        put(side*2.276,1.787,0,.626,.204,.055,frame);
        put(side*2.276,1.787,-.03,.604,.181,.017,[1+(i+index*3)%6,0,0],7);
    })));
    function place(zone,scroll,end,append,plants) {
        if(zone===2){
            for(let z=-scroll%3.3+5.12-6.6;z<end-.6;z+=3.3){
                if(z+3.3<.1)continue;
                for(const pair of bridge)append(pair,z);
            }
            append(canopy,end);
            append(turnstiles,end-2.6);
        }else{
            const start=Math.floor(scroll/5.06);
            for(let i=-1;i<=14;i++){
                const z=5.12+i*5.06-scroll%5.06;
                if(z<1.2 || z>end-.65)continue;
                for(let index=0;index<2;index++){
                    append(plants[index][z<17?1:0],z);
                    append(panels[index][(start+i)%6],z);
                }
            }
            for(let index=0;index<2;index++){
                for(let z=5.12-scroll%10.12-10.12;z<end+11;z+=10.12){
                    append(trim[index],z);
                }
            }
            append(windows,end-.1);
        }
    }
    return {scenery,signs,place};
})();
