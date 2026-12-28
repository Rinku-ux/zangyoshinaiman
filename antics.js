// The comedy beats use the race clock, never wall time. They never add an
// obstacle or change the lanes eligible for a pickup or a deflection.
const antics = (() => {
    const art = loadCharacterSheet('./models/antics.webp');
    const scripts = {
        heli: {who:6, hit:1.92, duration:3.62, points:300},
        expenses: {who:4, hit:1.26, duration:2.86, points:180},
        feud: {who:1, hit:1.02, duration:2.44, points:120},
        vacuum: {who:2, hit:1.44, duration:2.76},
        scooter: {who:3, hit:1.27, duration:2.73, points:200},
        home: {who:1, hit:1.15, duration:2.63, points:0}
    };
    const order = Object.keys(scripts);
    Object.assign(scripts, audit.scripts);
    const clamp = v => Math.max(0, Math.min(1,v));
    const mix = (a,b,v) => a+(b-a)*v;
    const ease = v => {v=clamp(v);return v*v*(3-2*v);};
    const tau = Math.PI*2, sin = Math.sin;
    let event, readyAt, awayDay, auditorAway, missed, previous, debut, actor, lead;
    function reset(){
        event=actor=lead=null;
        readyAt=6;
        awayDay=auditorAway=missed=0;
        previous='';
        debut=new Set();
    }
    reset();
    function offDuty(i){return (i===1 && currentDay===awayDay) || (i===5 && currentDay===auditorAway);}
    function canPlay(key){
        if((key==='heli'||key==='expenses') && !executive.ready())return false;
        const i=scripts[key].who;
        return pursuit.count()>i && distance>=i*100+10 && (!offDuty(i) || (key==='feud' && pursuit.count()===7));
    }
    function choose(room){
        // Give each new arrival a turn before drawing repeats.
        const pool=order.filter(canPlay);
        const first=pool.find(key=>!debut.has(key));
        // One slot for the whole scene, including both sides of a crossover.
        if (canPlay('reject') && audit.ready()) {
            const pick=audit.pick({debut, previous, first, room, canPlay});
            if(pick)return pick;
        }
        if(first)return first;
        const others=pool.filter(key=>key!==previous && (key!=='home'||Math.random()<.24));
        return others[Math.floor(Math.random()*others.length)];
    }
    function inDanger(seconds){
        return obstacles.some(ob=>{
            if(ob.cleared || ob.smashed || ob.vx>=0 || ob.fromBoss)return false;
            if(rearView && !ob.lanes.includes(laneRun.target))return false;
            const eta=(ob.x-player.x-8-ob.w/2)/-ob.vx;
            return eta>-.2 && eta<seconds;
        });
    }
    function start(key){
        const who=key==='feud' && pursuit.count()===7 ? 6 : scripts[key].who;
        event={...scripts[key],key,who,t:0,paid:false,sign:rearView && laneRun.position>.1 ? -1 : 1,
            coins:key==='vacuum'?4+missed:0};
        if(audit.scripts[key])audit.begin(event,offDuty);
        previous=key==='impound'?'heli':key;
        debut.add(key);
        readyAt=playTime+(distance>=510 ? 7+Math.random()*3 : 8+Math.random()*5);
        if(key==='scooter')sfx.playMotor();
        if(key==='vacuum')sfx.playSlide();
    }
    // A coin is eligible only after passing the entire player pickup window.
    function miss(){
        if(event?.key==='vacuum' && !event.paid){
            event.coins=Math.min(10,event.coins+1);
        }else missed=Math.min(6,missed+1);
    }
    function payoff(e){
        e.paid=true;
        if(e.key==='home'){
            awayDay=currentDay;
            sfx.playItem(false);
            return;
        }
        if(audit.scripts[e.key]){
            audit.apply(e);
            if(e.key==='overtime')auditorAway=currentDay;
        }else if(e.key==='expenses'){
            sfx.playCombo(5);
        }else if(e.key==='heli'){
            bossChaser.stunTimer=Math.max(bossChaser.stunTimer,.92);
            bossChaser.bonkAnim=.45;
            sfx.playBossBonk();
        }else if(e.key==='vacuum'){
            e.points=e.coins*25;
            missed=0;
            sfx.playCombo(4);
        }else{
            // Give the player breathing room. No extra projectile.
            bossChaser.stunTimer=Math.max(bossChaser.stunTimer,e.key==='scooter'?1.2:.82);
            bossChaser.bonkAnim=.48;
            sfx.playBossBonk();
        }
        bonusScore+=e.points;
    }
    function tick(dt){
        if(event){
            event.t+=dt;
            if(audit.scripts[event.key])audit.tick(event,dt);
            if(event.key==='heli' || event.key==='impound' || event.key==='expenses')executive.sound(event,dt);
            if(!event.paid && event.t>=event.hit)payoff(event);
            if(event.t>=event.duration)event=null;
            return;
        }
        if(playTime<readyAt || pursuit.count()<2 || !characterSheetReady(art))return;
        if(feverTimer>0 || bossChaser.throwWindup || bossChaser.throwRelease ||
           bossChaser.stunTimer>0 || activeBossPaper() || player.x-bossChaser.x<53)return;
        const section=distance%100;
        const speed=DIFFICULTIES[selectedDifficulty].baseSpeed*getDaySpeedMult();
        if(section<10 || (300-distance%300)<speed*3.1 || inDanger(1.55))return;
        const key=choose((300-distance%300)/speed-.17);
        if(key && (300-distance%300)>speed*(scripts[key].duration+.17))start(key);
        else readyAt=playTime+1.2;
    }
    function line(){
        const e=event;
        if(!e || e.t<.07 || e.t>e.duration-.19 || inDanger(.82))return null;
        if(audit.scripts[e.key])return audit.line(e);
        const role=pursuit.team[e.who].role;
        switch(e.key){
            case 'heli': return e.paid?['経理','自腹です。']:[role,'ヘリ代は経費で。'];
            case 'expenses': return [role,e.paid?'ヘリ代、180万!?':'領収書、出して！'];
            case 'scooter': return e.paid?['部長','それ、リースだぞ！']:[role,'私が止めます！'];
            case 'vacuum': return [role,e.paid?'全部出た。':'備品、回収します。'];
            case 'home': return [role,e.paid?'…俺も帰るわ。':'もう18時か。'];
            case 'feud': return e.paid?[role,e.who===6?'君、明日社長室。':'これ、労災です。']:['部長','これも頼む！'];
        }
    }
    function opacity(i,x,y,u){
        if(!i)lead={x,y,u};
        if(event && audit.scripts[event.key]){
            if(i===5)actor={x,y,u};
            if(event.key==='overtime' && i===5)return 0;
            if(offDuty(i))return 0;
            return audit.opacity(event,i);
        }
        if(event && i===event.who){
            actor={x,y,u};
            if(event.key==='heli')return 1-ease(event.t/.48)*ease((event.duration-event.t)/.59);
            if(event.key==='feud' && !event.paid)return 1;
            if(event.key==='home')return 0;
            return 1-ease((event.duration-event.t)/.28);
        }
        return offDuty(i)?0:1;
    }
    function throwFrame(){
        if(event?.key!=='feud'||event.paid)return -1;
        return event.t<.41?BOSS_POSE.windup:event.t<.77?BOSS_POSE.release:-1;
    }
    function sprite(i,x,y,w,angle=0,flip=1,anchor=.864){
        const c=art.naturalWidth/6;
        ctx.save();ctx.translate(x,y);ctx.rotate(angle);ctx.scale(flip,1);
        ctx.imageSmoothingQuality='medium';
        ctx.drawImage(art,(i%6)*c,Math.floor(i/6)*c,c,c,-w/2,-w*anchor,w,w);
        ctx.restore();
    }
    function burst(x,y,t,u,coins=0){
        if(t<0 || t>1.04)return;
        const n=coins || 6;
        ctx.save();
        ctx.globalAlpha*=1-ease((t-.64)/.4);
        for(let i=0;i<n;i++){
            const a=i*2.4;
            const k=clamp(t*(1+.16*(i%3)));
            const px=x+u*Math.cos(a)*(6+k*54);
            const py=y-u*((35+14*(i%4))*4*k*(1-k)-k*21);
            if(coins){
                coin(px,py,u*(.84+.21*sin(a+k*6)));
            }else sprite(43,px,py,19*u,a+k*5,1,.5);
        }
        ctx.restore();
    }
    function coin(x,y,u){
        if(!characterSheetReady(pickupSheet))return;
        ctx.save();ctx.translate(x,y);ctx.scale(u,u);
        lightPool(0,0,15,15,'#ffbf27e0');
        drawPickupModel(0,18);ctx.restore();
    }
    function impact(x,y,t,u){
        if(t<0 || t>.45)return;
        ctx.save();ctx.globalAlpha*=1-t/.45;
        ctx.strokeStyle='#ffe3a1';ctx.lineWidth=2.3*u;
        ctx.translate(x,y);ctx.beginPath();
        for(let i=0;i<11;i++){
            const a=tau*i/11;
            const r=u*(9+t*74);
            ctx.moveTo(Math.cos(a)*r,sin(a)*r);
            ctx.lineTo(Math.cos(a)*(r+u*10),sin(a)*(r+u*10));
        }
        ctx.stroke();ctx.restore();
    }
    function reward(e,x,y,u){
        const t=e.t-e.hit;
        if(!e.points || t<0 || t>1.06)return;
        ctx.save();
        ctx.globalAlpha*=1-ease((t-.68)/.38);
        const amount=Math.round(e.points*DIFFICULTIES[selectedDifficulty].scoreMult);
        const font=Math.max(12/viewScale,Math.min(18/viewScale,u*13));
        const px=Math.max(2.2*font,Math.min(W-2.2*font,x));
        ctx.textAlign='center';ctx.font='900 '+font+'px sans-serif';
        ctx.lineJoin='round';ctx.lineWidth=font*.29;ctx.strokeStyle='#241725';
        ctx.fillStyle='#ffe390';ctx.strokeText('+'+amount,px,y-t*19*u);
        ctx.fillText('+'+amount,px,y-t*19*u);ctx.restore();
    }
    function ride(e,view){
        const t=e.t-e.hit;
        const sign=e.sign;
        const run=ease(e.t/e.hit);
        const u=view?view.unit:1;
        const edge=view?W/2+sign*Math.min(W*.294,view.step*1.26):Math.min(W-73,player.x+139);
        const finish=view?view.feet-u*26:getGroundY()-9;
        const s=u*(view ? .82 : .94);
        const arrival=ease((e.t-.36)/.91);
        const printerX=edge+sign*13*s+(view?-sign*28:103)*s*(1-arrival);
        const printerY=finish-(view?56:0)*s*(1-arrival)+s*clamp(t)*29;
        const riderX=edge-sign*13*s;
        const x=view?mix(actor.x,edge-sign*28*s,ease(e.t/.42))+sign*15*s*run:mix(actor.x,riderX,run);
        const y=mix(actor.y,finish,run);
        const size=mix(actor.u,s,run);
        if(view)ctx.globalAlpha*=.36+.64*ease((Math.abs(view.x(laneRun.position,1)-edge)/u-26)/33);
        const flip=sign;
        // The office equipment is scenery only. Keep the player's lane visible.
        ctx.save();
        ctx.globalAlpha*=ease((e.t-.42)/.4)*(1-ease((t-.54)/.56));
        contactShadow(printerX,printerY,27*s,0);
        sprite(45,printerX+sign*8*s*clamp(t*4),printerY,65*s*(view ? .75+.25*arrival : 1),clamp(t*3)*sign*.23,flip,.95);
        ctx.restore();
        if(t<0){
            contactShadow(x,y,26*size,0);
            for(let i=0;i<4;i++){
                const length=(9+22*((i*.21+e.t*3)%1))*size;
                ctx.fillStyle=i%2?'#94fffad4':'#ffcd559a';
                if(view)ctx.fillRect(x+(i-1.5)*size*6,y+2*size,size*1.2,length);
                else ctx.fillRect(x-size*25-length,y-(7+i*5)*size,length,size);
            }
            sprite(view?0:1,x,y,137*size,-sign*.048*sin(e.t*7),flip,.875);
        }else{
            const k=clamp(t/.73);
            const tx=riderX+sign*23*s*k;
            const lift=4*k*(1-k)*46*s;
            const ty=finish+t*27*s;
            contactShadow(tx,ty,26*s,lift);
            sprite(7,riderX-sign*14*s*k,ty-15*s,85*s,-sign*k*1.33,flip,.6);
            if(k<1)sprite(38,tx,ty-lift-34*s,123*s,sign*k*1.16,flip,.57);
            else sprite(39,tx,ty,120*s,0,flip,.87);
            impact(edge,finish-29*s,t,s);
            burst(edge,finish-36*s,t,s);
            reward(e,edge-sign*30*s,finish-103*s,s);
        }
    }
    function clean(e,view){
        const t=e.t-e.hit;
        const u=view?view.unit:1;
        const k=ease(e.t/.52);
        const x=mix(actor.x,view?W/2-Math.min(W*.29,view.step*1.2):Math.min(W-70,player.x+104),k);
        const y=mix(actor.y,view?view.feet+83*u:getGroundY()-7,k);
        const nozzle=x+40*u;
        contactShadow(x,y,34*u,0);
        if(t<0){
            const step=Math.floor(e.t*21)%12;
            const frame=(step%2?48:12)+(view?0:6)+Math.floor(step/2);
            sprite(frame,x,y,143*u,0,1,.843);
            for(let i=0;i<5;i++){
                const a=(i*.2+e.t*1.85)%1;
                coin(nozzle+(1-a)*u*(view?sin(i*2.24)*30:52),
                    y-u*(9+(1-a)*(view?42:25)+sin(a*6)*6),u*(1-a*.67));
            }
            lightPool(nozzle,y-6*u,15*u,6*u,'#73fff7cf');
        }else{
            const f=ease(t/.51);
            sprite(41,x+u*19*f,y-(32+11*sin(f*Math.PI)-15*f)*u,116*u,1.34*f,1,.56);
            sprite(44,x-9*u,y-11*u,68*u,-f*.77,1,.61);
            burst(x,y-28*u,t,u,e.coins);
            reward(e,x,y-91*u,u);
        }
    }
    function squabble(e){
        const {y,u}=actor;
        const x=Math.max(31*u,Math.min(W-31*u,actor.x));
        const t=e.t-e.hit;
        if(t<0){
            const p=clamp((e.t-.4)/.62);
            const px=mix(lead.x,x,p);
            const py=mix(lead.y-64*lead.u,y-77*u,p)-u*34*sin(p*Math.PI);
            sprite(43,px,py,u*(18+12*p),p*5.7,1,.5);
        }else{
            contactShadow(x,y,20*u,0);
            sprite(e.who===6?40:46,x,y,135*u,.24*sin(t*16)*Math.exp(-4*t));
            sprite(43,x+sin(t*11)*u*5,y-u*77+u*88*ease((t-.49)/.86),23*u,t*2,1,.5);
            impact(x,y-u*76,t,u);
            burst(x,y-63*u,t,u);
            reward(e,x,y-u*98,u);
        }
    }
    function leave(e,view){
        const {x,y,u}=actor;
        const t=e.t-e.hit;
        const k=ease(e.t/.46);
        const startX=view?W/2+Math.min(W*.302,view.step*1.24):Math.max(80,player.x-33);
        const startY=view?Math.min(view.feet+u*76,y):getGroundY()-9;
        if(t<0){
            const px=mix(x,startX,k),py=mix(y,startY,k);
            contactShadow(px,py,20*u,0);
            sprite(view?36:37,px,py,134*u);
            const dial=u*55*ease(e.t/.25);
            sprite(42,px-21*u,py-80*u,dial,-.11,1,.5);
        }else{
            const p=clamp(t/1.35);
            const px=mix(startX,view?W+56*u:-65,p*p);
            const py=mix(startY,view?H+186*u:startY,p*p);
            const s=u*(view?1+.49*p:1);
            contactShadow(px,py,21*s,0);
            if(view)sprite(24+Math.floor(t*22)%12,px,py,134*s);
            else {
                ctx.save();ctx.translate(px,py);ctx.scale(-s,s);
                drawCharacterFrame(bossSheet,24+runFrame(t*11),125,1);
                ctx.restore();
            }
        }
    }
    function air(view){
        if(event?.key==='heli' || event?.key==='impound')executive.aircraft(event,view,inDanger(.86)||feverTimer>0,reward);
    }
    function paint(view){
        const e=event;
        if(!e || !characterSheetReady(art))return;
        // Side camera and a long stun may cull the actual pursuers.
        if(audit.scripts[e.key]){
            const u=view?view.unit:1;
            lead??={x:view?W*.41:bossChaser.x,y:view?H*.91:getGroundY(),u};
            actor??={x:view?W*.9:0,y:view?H:getGroundY(),u};
        }
        if(!actor || !lead)return;
        ctx.save();
        // Keep the foreground quiet when a button cue or a real attack appears.
        if(inDanger(.64) || activeBossPaper() || feverTimer>0)ctx.globalAlpha*=.42;
        if(!motionOK.matches)ctx.globalAlpha*=.82;
        if(e.key!=='home')ctx.globalAlpha*=1-ease((e.t-e.duration+.28)/.28);
        if(audit.scripts[e.key])audit.paint(e,view,actor,lead,{burst,impact,reward});
        if(e.key==='expenses')executive.accounts(e,view,actor,reward);
        if(e.key==='scooter')ride(e,view);
        if(e.key==='vacuum')clean(e,view);
        if(e.key==='feud')squabble(e);
        if(e.key==='home')leave(e,view);
        ctx.restore();
        actor=lead=null;
    }
    return {reset,tick,opacity,air,paint,miss,line,throwFrame,busy:()=>!!event,
        auditInProgress:()=>!!event && !!audit.scripts[event.key]};
})();
