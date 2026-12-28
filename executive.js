// Executive transport and accounting use the same Blender atlas. The helicopter
// and searchlight are composited before the gameplay layer, never over a cue.
const executive = (() => {
    const sheet=loadCharacterSheet('./models/executive.webp');
    const tau=Math.PI*2;
    const clamp=t=>Math.max(0,Math.min(1,t));
    const ease=t=>{ t=clamp(t);return t*t*(3-2*t); };
    const mix=(a,b,t)=>a+(b-a)*t;
    function frame(i,x,y,size,angle=0,width=1){
        const cell=sheet.naturalWidth/3;
        ctx.save();
        ctx.translate(x,y);
        ctx.rotate(angle);
        ctx.scale(width,1);
        ctx.drawImage(sheet,i%3*cell,Math.floor(i/3)*cell,cell,cell,-size/2,-size/2,size,size);
        ctx.restore();
    }

    // Short envelopes keep the motor and key clicks tied to simulation time,
    // including when the game is paused, retried or muted in mid-flight.
    function sound(e,dt){
        const heli=e.key==='heli'||e.key==='impound';
        if(!heli && e.key!=='expenses')return;
        const rate=heli?12:7;
        const n=Math.floor(e.t*rate);
        const ac=sfx.ctx;
        if(sfx.muted || !ac || n===Math.floor((e.t-dt)*rate) || (!heli && e.paid))return;
        const osc=ac.createOscillator(), amp=ac.createGain();
        const start=ac.currentTime;
        const end=start+(heli ? .087 : .038);
        const level=heli ? .065*ease(e.t/.62)*ease((e.duration-e.t)/.58):.043;
        osc.type=heli?'triangle':'square';
        osc.frequency.setValueAtTime(heli?113+17*Math.sin(e.t*1.56):840+80*(n%3),start);
        osc.frequency.exponentialRampToValueAtTime(heli?51:185,end);
        amp.gain.setValueAtTime(0,start);
        amp.gain.linearRampToValueAtTime(level,start+.005);
        amp.gain.exponentialRampToValueAtTime(.0001,end);
        osc.connect(amp).connect(ac.destination);
        osc.start(start);osc.stop(end);
    }

    function rotor(x,y,diameter,time,tail){
        ctx.save();
        ctx.translate(x,y);
        if(tail)ctx.scale(.93,1);
        else ctx.scale(1,.198);
        const spin=time*(tail?-14.1:7.7);
        const alpha=ctx.globalAlpha;
        const samples=office.quality && motionOK.matches ? 5 : 1;
        for(let j=samples-1;j>=0;j--){
            ctx.globalAlpha=alpha*(j===0?1:.14);
            frame(2,0,0,diameter,spin-j*.097);
        }
        ctx.globalAlpha=alpha*.42;
        ctx.lineWidth=diameter*.017;
        ctx.strokeStyle='#ffdc81';
        ctx.beginPath();
        ctx.arc(0,0,.473*diameter,0,tau);
        ctx.stroke();
        ctx.restore();
    }

    function aircraft(e,view,hazard,reward){
        const t=e.t, small=H>W*1.25;
        const reach=ease(t/.88), exit=ease((t-e.duration+.93)/.93);
        const size=Math.min(W*(small ? .66 : .455),H*(small ? .397 : .47));
        const sign=view ? -e.sign : 1;
        const hover=view ? W*.5-sign*Math.min(W*.19,size*.68) : Math.max(W*.264,size*.493);
        const start=sign===1?-size*.6:W+size*.6;
        const stop=sign===1?W+size*.65:-size*.65;
        const bodyX=mix(mix(start,hover,reach),stop,exit);
        const floor=view?view.feet:getGroundY();
        const target=view?W*.5+(laneRun.chaser*.77+laneRun.chairOffset-laneRun.camera)*view.step*.54:bossChaser.x;
        const ground=view?Math.min(H*.824,view.feet+view.unit*87):floor;
        const height=small && view ? H*.353 : floor*.586;
        const bob=motionOK.matches?Math.sin(t*5.2)*.026:0;
        const y=height+size*(bob-.10*(1-reach)-.16*exit);
        const x=bodyX+sign*size*.026*Math.sin(t*2.5);
        const power=reach*(1-exit);
        const sweep=mix(x,target,ease((t-.61)/1.03))+.09*size*Math.sin(t*3.6);
        const pitch=sign*(.067*(1-reach)+.023*Math.sin(t*2.7)-.085*exit);
        ctx.save();
        ctx.imageSmoothingQuality='medium';
        if(hazard)ctx.globalAlpha*=.63;
        if(!motionOK.matches)ctx.globalAlpha*=.83;
        // Sweeping shadow, low-angle spot and downwash.
        lightPool(x,ground,.39*size,.079*size,'#0a071987');
        lightPool(x,ground,.58*size,.021*size,'#17132759');
        const lampX=x+size*.283*sign, lampY=y+size*.144;
        const spread=size*.21;
        ctx.save();
        ctx.globalAlpha*=power;
        const cone=ctx.createLinearGradient(lampX,lampY,sweep,ground);
        cone.addColorStop(0,'#fffacc94');
        cone.addColorStop(.22,'#ffeab532');
        cone.addColorStop(1,'#fff1c108');
        ctx.fillStyle=cone;
        ctx.beginPath();ctx.moveTo(lampX,lampY);
        ctx.lineTo(sweep-spread,ground);ctx.lineTo(sweep+spread,ground);ctx.fill();
        lightPool(sweep,ground,spread,spread*.23,'#ffe9a58c');
        if(motionOK.matches){
            for(let i=0;i<7;i++){
                const k=(i/7+t*1.13)%1;
                ctx.globalAlpha=power*(1-k)*.69;
                const drift=(i%2?1:-1)*(.14+.48*k);
                frame(8,sweep+size*drift,ground-size*(.06+.30*k*Math.abs(Math.sin(i*5.2))),size*.059,i+t*9,.8);
            }
        }
        ctx.restore();
        ctx.save();
        ctx.translate(x,y);
        ctx.rotate(pitch);
        ctx.scale(sign*size,size);
        // Anchors measured on the Blender orthographic camera, in body widths.
        if(e.key==='impound' && e.paid)audit.emptyHeli();
        else ctx.drawImage(sheet,0,0,sheet.naturalWidth*2/3,sheet.naturalHeight/3,-.5,-.25,1,.5);
        rotor(.109,-.173,.863,t,false);
        rotor(-.35,-.057,.11,t,true);
        lightPool(.284,.145,.088,.083,'#ffce68df');
        lightPool(.284,.145,.05,.049,'#fffffff9');
        const beacon=.032+.03*Math.pow(.5+.5*Math.cos(8*t),3);
        lightPool(.005,-.138,beacon,beacon,'#ff382ce9');
        lightPool(-.37,-.19,beacon,beacon,'#f22425d5');
        ctx.restore();
        if(e.key==='impound')audit.bailout(e,view,x,y,size,sign,hover,height);
        reward(e,x,y+size*.352,view?view.unit:1);
        ctx.restore();
    }

    function accounts(e,view,actor,reward){
        const t=e.t, after=t-e.hit;
        const u=view?view.unit:1;
        const k=ease(t/.48);
        const edge=view?W/2+e.sign*Math.min(W*.318,view.step*1.36):Math.min(W-60,player.x+111);
        const x=mix(actor.x,edge,k);
        const y=mix(actor.y,view?view.feet+u*83:getGroundY()-5,k);
        const beat=t*7%1;
        const tap=after<0 && beat<.41;
        const unit=u*(1+.087*k);
        const machineX=x-11*unit, machineY=y-66*unit;
        ctx.save();
        ctx.imageSmoothingQuality='medium';
        contactShadow(x,y,26*unit,0);
        const size=132*unit;
        if(view){
            // Fade the paper shower if a lane change puts the player behind it.
            const gap=Math.abs(view.x(laneRun.position,1)-x)/u;
            ctx.globalAlpha*=.28+.72*ease((gap-15)/38);
        }
        const intensity=motionOK.matches?1:.5;
        // Feed a continuous tape, tear it and let the slips flutter back
        // towards the pursuing group. Avoid the central approach to the player.
        for(let i=0;i<10;i++){
            const age=t-.29-i*.136;
            if(age<0 || age>1.41)continue;
            const f=age/1.41;
            const fly=ease((age-.1)/.83);
            const arc=(i%3)*14+62;
            const direction=view?e.sign:1;
            const drift=direction*(-38+16*(i%6))*ease(age/.49);
            const px=machineX+unit*(drift+8*Math.sin(i+age*7)*fly);
            const py=machineY+unit*(f*f*114-Math.sin(Math.PI*f)*arc*intensity);
            ctx.save();
            ctx.globalAlpha*=1-ease((f-.68)/.32);
            const twist=Math.sin(i+age*6)*.65*fly;
            frame(7+i%2,px,py,unit*29*ease(age/.16),twist+fly*(i%2?1:-1)*f*4*intensity,
                .48+.48*Math.abs(Math.cos(twist*3)));
            ctx.restore();
        }
        frame(after>=0 ? 6 : tap ? 5 : 4,x,y-.41*size+(tap?1.4*u:0),size);
        if(after<0){
            lightPool(machineX,machineY,19*u,9*u,'#62ffd864');
            if(tap)lightPool(machineX,machineY+14*u,7*u,8*u,'#ffe785c8');
        }
        if(after>=0){
            // One oversized bill pauses beside the accountant for the punchline.
            const hold=ease(after/.28)*(1-ease((after-.92)/.46));
            const rx=x-(view?e.sign:1)*unit*39;
            ctx.save();
            ctx.shadowBlur=5;ctx.shadowColor='#211723b0';
            if(hold>.001)frame(7,rx,y-75*unit,61*unit*hold,-.17+.08*Math.sin(t*4));
            ctx.restore();
            reward(e,x,y-112*unit,u);
        }
        ctx.restore();
    }
    return {ready:()=>characterSheetReady(sheet),sound,aircraft,accounts};
})();
