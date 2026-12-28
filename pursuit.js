// Only the lead boss interacts with the player. New arrivals share the three
// rigs, with their own suits, stride rates and places in the formation.
const pursuit = (() => {
    const team = [
        {role:'部長', rig:0, rate:1, offset:0, size:1},
        {role:'人事', rig:1, rate:1.07, offset:1.8, size:.97, dye:'#1d493e'},
        {role:'総務', rig:2, rate:.96, offset:3.7, size:.94, dye:'#714523'},
        {role:'課長', rig:1, rate:1.03, offset:2.4, size:1},
        {role:'経理', rig:0, rate:.94, offset:4.7, size:.95, dye:'#671b25'},
        {role:'監査', rig:1, rate:1.1, offset:.8, size:.93, dye:'#42526a'},
        {role:'専務', rig:2, rate:.91, offset:5.5, size:1.03}
    ];
    const count = () => gameState===STATE.TITLE ? 1 :
        Math.min(team.length, 1+(currentDay-1)*3+currentZone);
    const entry = index => {
        const t=Math.max(0,Math.min(1,(distance-index*100)/10));
        return motionOK.matches ? t*t*(3-2*t) : 1;
    };
    function rear(scene, leaderX, baseline, scale, danger, motor, tall) {
        const {step,unit,center}=scene;
        const n=count();
        const limit=Math.min(W*.158,step*.70);
        const follow=(leaderX-center)*.78-step*(.13*danger+.11*motor);
        const dx=Math.max(-limit,Math.min(limit,follow));
        // Two staggered ranks behind the leader. Keep the heads clear of the
        // action buttons, including while steering towards the outside lanes.
        const spread=Math.min(W*.255,step*(.85+.11*motor));
        const bias=dx*.13;
        const xs=[dx,bias+spread,bias-spread,bias+spread*.48,bias-spread*.48,
            bias+spread*1.54,bias-spread*1.54];
        const rowGap=Math.min(H*(tall ? .055 : .049),unit*32);
        const retreat=Math.max(0,baseline-H*(tall ? .895 : .98));
        const ranks=(n>1 ? 1.15*entry(1) : 0)+(n>3 ? 1.2*entry(3) : 0);
        const cap=H*(tall ? .955 : 1.012)-rowGap*ranks+retreat;
        const closest=scene.feet+scale*(motor?57:67);
        const y=Math.max(closest,Math.min(cap,baseline-H*(tall ? .052 : .054)*Math.min(1,ranks*.65)));
        for(let i=0;i<n;i++){
            const row=i===0?0:i<=2?1:2;
            const runner=team[i];
            const t=i===0?1:entry(i);
            if(!t)continue;
            const approach=(1-t)*H*.31;
            const sway=i && motionOK.matches ? Math.sin(playTime*2+i*4)*unit*2.8 : 0;
            const x=center+xs[i]+sway;
            const feet=y+rowGap*(row===2?2.29:row)+(i%2?1:-1)*row*unit*3+approach;
            const size=i ? unit*(1.12+row*.082)*runner.size : scale;
            if(feet-size*110>H)continue;
            drawSingleBoss(x,feet,'','',runner.role,size,danger,runner.offset,runner.rig,i);
        }
        return {x:center+dx,y};
    }
    function side(x,y,danger) {
        // Stagger two ranks, behind the leader even at the narrowest viewport.
        const spacing=Math.min(42,Math.max(19,x/3.7));
        // When the camera clips the rear of the pack, let the far rank
        // come into view to the side, keeping it behind the player's lane.
        for(let rank=1;rank>=0;rank--){
            for(let i=count()-1;i>=1;i--){
                if((i-1)%2!==rank)continue;
                const t=entry(i);
                if(!t)continue;
                const a=team[i], column=Math.floor((i-1)/2);
                const start=Math.max(x-spacing,rank ? 65 : 45);
                const left=Math.min(x+rank*23,start+rank*.48*spacing);
                drawSingleBoss(left-column*spacing-100*(1-t),
                    y-7-rank*14,'','',a.role,(.94-rank*.114)*a.size,danger,a.offset,a.rig,i);
            }
        }
    }

    // Tint the baked fabric only. Never apply the grade to the HUD or to the
    // already rendered background. Reuse one surface per output size.
    const surfaces=new Map();
    const lamps=['#ffb44b','#fff3d7','#80beff'];
    function light(sheet,sx,sy,cell,index){
        const side=Math.min(cell,index>0?264:448);
        if(!surfaces.has(side)){
            const surface=document.createElement('canvas');
            surface.width=surface.height=side;
            surfaces.set(side,surface.getContext('2d'));
        }
        const g=surfaces.get(side);
        g.globalCompositeOperation='copy';
        g.drawImage(sheet,sx,sy,cell,cell,0,0,side,side);
        g.globalCompositeOperation='source-atop';
        const dye=team[index]?.dye;
        if(dye){
            const tone=g.createLinearGradient(0,.263*side,0,.84*side);
            tone.addColorStop(0,dye+'00');
            tone.addColorStop(.09,dye+'58');
            tone.addColorStop(.56,dye+'34');
            tone.addColorStop(1,dye+'00');
            g.fillStyle=tone;
            g.fillRect(0,0,side,side);
        }
        if(rearView){
            const color=lamps[currentZone];
            const grad=g.createLinearGradient(side*.33,side*.16,side*.63,side*.76);
            grad.addColorStop(0,color+'33');
            grad.addColorStop(.19,color+'0e');
            grad.addColorStop(.44,color+'00');
            grad.addColorStop(1,currentZone===2?'#090e2c45':'#251b231e');
            g.fillStyle=grad;
            g.fillRect(0,0,side,side);
            // A short moving highlight catches the shoulder as lamps pass.
            if(currentZone && motionOK.matches && office.quality){
                const angle=(distance*PIXELS_PER_METER/83-(index>=0?2:0))*Math.PI*2/(currentZone===2?3.3:2.25);
                g.globalAlpha=.052*(.5+.5*Math.cos(angle));
                g.fillStyle=currentZone===2?'#ffc68e':'#fff6e9';
                g.fillRect(0,0,side,side);
                g.globalAlpha=1;
            }
        }
        return g.canvas;
    }
    // The 8 planted samples are measured in the same 2.45 m cell as the
    // Blender soles. A moving contact point anchors the longer projected shadow.
    const toe=[-.211,-.134,-.019,-.06,.011,.065,.141,.233];
    function sole(frame,size,lift) {
        const t=frame%12;
        if(lift>0 || t>=toe.length)return;
        const side=frame%24<12?-1:1;
        const x=side*.082*size/2.45;
        const y=toe[t]*.238*size/2.45;
        lightPool(x,y+.45,size*.058,size*.021,'#0e0915d9');
    }
    return {rear,side,team,count,light,sole};
})();
