// The auditor borrows an existing comedy slot. No extra obstacles, inputs or timers.
const audit = (() => {
    const sheet=loadCharacterSheet('./models/audit.webp');
    const scripts={
        reject:   {who:5,hit:2.05,duration:3.65,points:300},
        punch:    {who:5,hit:.95, duration:4.05,points:0},
        tow:      {who:5,hit:2.21,duration:3.59,points:0},
        overtime: {who:5,hit:2.27,duration:4.22,points:0},
        impound:  {who:6,hit:2.52,duration:4.94,points:300}
    };
    const clamp=x=>Math.min(1,Math.max(0,x));
    const ease=x=>{x=clamp(x);return x*x*(3-2*x);};
    const mix=(a,b,t)=>a+(b-a)*t;
    const ready=()=>characterSheetReady(sheet);

    function pick({debut,previous,first,room,canPlay}){
        const fits=k=>room>=scripts[k].duration;
        if(first==='heli')return; // Establish the expense joke before seizing a flight.
        if(!debut.has('reject') && fits('reject') && (first!=='expenses' || currentDay===2))return 'reject';
        if(first==='expenses')return;
        if(debut.has('reject') && fits('overtime') && Math.random()<.04)return 'overtime';
        const chair=bossChaser.chairTime;
        if(chair>scripts.tow.hit+.25 && chair<7.65 && fits('tow') && previous!=='tow' &&
           (!debut.has('tow') || Math.random()<.22))return 'tow';
        if(!debut.has('punch') && fits('punch'))return 'punch';
        if(previous!=='heli' && canPlay('heli') && fits('impound') && Math.random()<.25){
            return Math.random()<.35?'impound':'heli';
        }
        if(!first && Math.random()<.33){
            const key=previous==='reject'?'punch':previous==='punch'?'reject':Math.random()<.5?'reject':'punch';
            if(fits(key))return key;
        }
    }
    function begin(e,offDuty){
        if(e.key==='punch'){
            e.queue=[];
            for(let i=0;i<pursuit.count();i++)if(i!==5 && !offDuty(i))e.queue.push(i);
        }
    }
    function line(e){
        const t=e.t;
        switch(e.key){
            case 'reject':return t<1.16?['監査','その残業、申請は？']:e.paid?['監査','却下。']:['部長','いや、これは…'];
            case 'punch':return t<1.76?['監査','退勤処理をお願いします。']:['部長','今かよ！'];
            case 'tow':return t<1.09?['監査','これ、何費ですか？']:e.paid?['監査','認めません。']:['部長','…交通費。'];
            case 'overtime':return t<1.46?['通知','あなたも残業時間を超過しています。']:['監査','…私も？'];
            case 'impound':return t<1.29?['専務','ヘリ代は経費で。']:e.paid?['監査','差し押さえます。']:['経理','自腹です。'];
        }
    }
    function click(hz,end,length,volume,type='triangle'){
        const ac=sfx.ctx;
        if(!ac || sfx.muted)return;
        const osc=ac.createOscillator(), amp=ac.createGain(), t=ac.currentTime;
        osc.type=type;
        osc.frequency.setValueAtTime(hz,t);
        osc.frequency.exponentialRampToValueAtTime(end,t+length);
        amp.gain.setValueAtTime(.0001,t);
        amp.gain.linearRampToValueAtTime(volume,t+.003);
        amp.gain.exponentialRampToValueAtTime(.0001,t+length);
        osc.connect(amp).connect(ac.destination);
        osc.start(t);osc.stop(t+length);
    }
    const interval=.41;
    function tick(e,dt){
        const crosses=t=>e.t>=t && e.t-dt<t;
        if(e.key==='punch'){
            for(let i=0;i<e.queue.length;i++){
                const mark=e.hit+interval*i;
                if(crosses(mark))click(1080,96,.09,.095,'square');
                if(crosses(mark+.094))click(342,74,.12,.12);
            }
        }else if(e.key==='overtime' && crosses(.37))click(1390,830,.23,.09);
        else if(e.key==='tow' && (crosses(1.23) || crosses(1.68)))click(195,1480,.175,.055,'sawtooth');
    }
    function apply(e){
        if(e.key==='tow'){
            // Dismantle only the current ride. Its next scheduled appearance stays intact.
            bossChaser.chairTime=0;
            sfx.playMotor(true);
        }else if(e.key==='punch' || e.key==='reject' || e.key==='impound'){
            const seconds=e.key==='punch'?e.queue.length*interval:e.key==='reject'?1.5:.92;
            bossChaser.stunTimer=Math.max(bossChaser.stunTimer,seconds);
            if(e.key!=='punch')bossChaser.bonkAnim=.45;
        }
        if(e.key!=='punch'){
            click(243,39,.255,.23);
            click(1370,114,.073,.09,'square');
        }
    }
    function opacity(e,i){
        const fade=1-ease(e.t/.31)*ease((e.duration-e.t)/.31);
        if(e.key==='punch'||i===5)return fade;
        if(e.key==='impound' && i===6)return fade;
        return 1;
    }
    function frame(i,x,y,size,angle=0,flip=1,anchor=.5,span=1,tint=-1){
        if(size<.001)return;
        const cell=sheet.naturalWidth/5, sx=i%5*cell, sy=Math.floor(i/5)*cell;
        ctx.save();
        ctx.translate(x,y);ctx.rotate(angle);ctx.scale(flip,1);
        if(tint>=0){
            const lit=pursuit.light(sheet,sx,sy,cell,tint);
            ctx.drawImage(lit,-size/2,-anchor*size,size,size);
        }else ctx.drawImage(sheet,sx,sy,cell*span,cell*span,-size/2,-anchor*size,size,size);
        ctx.restore();
    }
    function emptyHeli(){
        const c=sheet.naturalWidth/5;
        ctx.drawImage(sheet,2*c,2*c,2*c,c,-.5,-.25,1,.5);
    }
    function notice(x,y,size,angle){
        ctx.save();
        ctx.shadowColor='#190c0bd9';ctx.shadowBlur=5;
        frame(4,x,y,size,angle);
        ctx.restore();
    }
    function bailout(e,view,x,y,size,sign,hover,height){
        const t=e.t-e.hit;
        if(t<0)return;
        const open=ease(t/.52), land=ease((t-.11)/2.18);
        const s=size*(.16+.55*open);
        const ground=view?view.feet+view.unit*84:getGroundY();
        const edge=view?W*.5+sign*Math.min(.276*W,.93*size):Math.max(.49*size,hover-.28*size);
        const px=mix(hover,edge,open)+.048*size*Math.sin(t*4.3);
        const py=mix(height+.13*size,ground-.47*s,land);
        ctx.save();
        ctx.globalAlpha*=ease((e.duration-e.t)/.4);
        contactShadow(px,ground,s*.154,Math.max(0,ground-py-.47*s));
        frame(10,px,py,s,sign*.15*Math.sin(t*3.5),1,.5,2);
        ctx.restore();
        notice(x+.037*size*sign,y+.033*size,size*(.46+.34*Math.exp(-t*13)),-.19);
    }
    function stamp(x,y,t,u,fx){
        if(t<-.64)return;
        if(t<.21){
            const fall=ease((t+.53)/.53);
            const h=motionOK.matches?65:24;
            const size=67*u*ease((t+.64)/.25)*(1-ease(t/.21));
            frame(0,x,y-u*(h*(1-fall)+25),size,-.32*(1-fall));
        }
        if(t>=0){
            const w=u*(58+18*Math.exp(-t*10));
            ctx.save();ctx.translate(x,y);ctx.rotate(-.18);
            ctx.shadowColor='#281300b3';ctx.shadowBlur=5;
            ctx.fillStyle='#fff2dcf5';ctx.beginPath();ctx.arc(0,0,w*.476,0,Math.PI*2);ctx.fill();
            frame(1,0,0,w);
            ctx.restore();
            fx.impact(x,y,t,u);fx.burst(x,y+18*u,t,u);
        }
    }
    function punch(e,view,u){
        const t=e.t-e.hit;
        const side=view?e.sign:1;
        const n=e.queue.length;
        const span=view?Math.min(W*.63,u*213):Math.min(209,player.x-46);
        const x=view?W/2+side*span*.46:span+12;
        const y=view?Math.min(H*.815,view.feet+u*92):getGroundY()-4;
        const step=span/n;
        const k=Math.min(u,step/23);
        const size=112*k;
        const phase=clamp(t/(n*interval))*n;
        const row=Math.floor(phase);
        const frac=phase-row;
        const shift=row+ease((frac-.36)/.64);
        const enter=ease(e.t/.55);
        ctx.save();
        ctx.globalAlpha*=enter;
        const inspector=view?x+side*29*k:player.x+53;
        const back=y-(view?24:3)*k;
        const supervisor=view?k:1;
        contactShadow(inspector,back,supervisor*16,0);
        frame(5,inspector,back,119*supervisor,0,-side,.914);
        for(let i=n-1;i>=0;i--){
            const age=t-i*interval;
            if(age>interval)continue;
            const leaving=ease((age-.076)/.33);
            const lane=Math.max(0,i-shift);
            const px=x-side*(22*k+step*lane+(1-enter)*47*k+leaving*18*k);
            const py=y+lane*(view?4:1)*k+leaving*39*k;
            const dip=age>-.14 && age<.14?1-Math.abs(age/.14):0;
            const id=e.queue[i];
            ctx.save();ctx.globalAlpha*=1-leaving;
            contactShadow(px,py,k*16,0);
            frame(17+pursuit.team[id].rig,px,py,size,side*.08*dip,side,.909,1,id);
            if(i>row || t<-.31)frame(3,px+side*12*k,py-41*k,16*k,.15*side);
            ctx.restore();
        }
        const machine=75*k;
        contactShadow(x,y,27*k,0);
        frame(2,x,y,machine,0,1,.925);
        if(row<n){
            const insert=ease((t+.31)/.28)*(1-ease((frac-.46)/.3));
            const down=ease((frac-.09)/.3)*(1-ease((frac-.59)/.23));
            const cx=x-side*(1-insert)*16*k;
            const cy=y-k*(71+11*insert-14*down);
            frame(3,cx,cy,32*k,-side*.26*(1-insert));
            if(t>=0)lightPool(x+6*k,y-29*k,17*k,10*k,'#5fffc2c2');
            if(t>=0 && frac<.6){
                ctx.save();ctx.globalAlpha*=1-frac/.6;
                ctx.fillStyle='#cdfff3';ctx.strokeStyle='#112638';ctx.lineWidth=3*k;
                ctx.font='900 '+(14*k)+'px sans-serif';ctx.textAlign='center';
                ctx.strokeText('済',x,y-(98+21*frac)*k);ctx.fillText('済',x,y-(98+21*frac)*k);
                ctx.restore();
            }
        }
        ctx.restore();
    }
    function tow(e,x,y,lead,view,u,fx){
        const t=e.t-e.hit;
        const jump=ease((e.t-.52)/.74);
        const s=e.sign;
        const bx=Math.max(37*u,Math.min(W-37*u,lead.x));
        const by=Math.min(lead.y,view?H*.84:getGroundY());
        const exit=ease(t/.78);
        const px=mix(x,bx+s*21*u,jump*(1-exit));
        const py=mix(y,by-48*u,jump*(1-exit))-u*(41*Math.sin(Math.PI*jump)+67*Math.sin(Math.PI*exit));
        contactShadow(px,mix(y,by,jump*(1-exit)),u*21,Math.max(0,by-py));
        if(t<0){
            frame(jump>0?8:5,px,py,131*u,-.1*s*jump,-s,jump>0?.722:.912);
            for(let i=0;i<2;i++){
                const p=ease((e.t-1.16-i*.45)/.31);
                frame(9,bx,by-u*(40+7*i),89*u*p,i?.32:-.36);
            }
        }else{
            const f=clamp(t/1.05);
            const pieces=[[20,-63,87,61],[21,36,42,72],[22,-41,53,46],[22,75,69,46]];
            ctx.save();ctx.globalAlpha*=1-ease((t-.65)/.4);
            for(const [i,v,h,w] of pieces){
                const cx=bx+v*u*f;
                const cy=by-u*((i===20?45:19)*(1-f)+4*f*(1-f)*h-11*f);
                frame(i,cx,cy,w*u,(v>0?1:-1)*f*5);
            }
            ctx.restore();
            frame(7,px,py,129*u,-s*.21*(1-exit),-s,.914);
            fx.impact(bx,by-37*u,t,u);
            notice(bx,by-u*(49+19*f),74*u,-.16);
        }
    }
    function paint(e,view,actor,lead,fx){
        const t=e.t-e.hit, u=view?view.unit:1;
        const s=e.sign;
        const edge=view ? W/2+s*Math.min(W*.31,view.step*1.33) : Math.min(W-48,player.x+94);
        const k=ease(e.t/.46);
        const x=mix(actor.x,edge,k);
        const y=mix(actor.y,view?Math.min(view.feet+u*97,H*.84):getGroundY()-4,k);
        ctx.imageSmoothingQuality='medium';
        if(e.key==='punch'){
            punch(e,view,u);return;
        }
        if(e.key==='tow'){
            tow(e,x,y,lead,view,u,fx);return;
        }
        if(e.key==='overtime'){
            const out=ease((t-.72)/1.18);
            const px=mix(x,s>0?W+61*u:-61*u,out);
            const py=y+(view?u*88*out:0);
            contactShadow(px,py,19*u,0);
            if(t>.72){
                const step=(t-.72)*16;
                frame(24,px,py-u*2*Math.abs(Math.sin(step)),130*u,.047*Math.cos(step),-s,.892);
            }else frame(e.t<1.46?6:7,px,py,130*u,0,-s,.915);
            if(t<.41){
                const h=ease((e.t-.2)/.23)*(1-ease((t-.08)/.33));
                frame(14,x-37*u*s,y-64*u,63*u*h,-.16*s);
            }
            stamp(px,py-u*93,t,u,fx);
            return;
        }
        contactShadow(x,y,19*u,0);
        frame(e.key==='reject' && t>-.84 && t<0?23:5,x,y,129*u,0,-s,.913);
        if(e.key==='reject'){
            const bx=view ? Math.max(36*u,Math.min(W-36*u,lead.x-s*21*u)) : Math.max(35*u,lead.x);
            const by=Math.min(lead.y-97*lead.u,view?H*.78:y-85*u);
            stamp(bx,by,t,u,fx);
            fx.reward(e,bx+(view?-s:1)*43*u,by-18*u,u);
        }
    }
    return {scripts,ready,pick,begin,apply,tick,line,opacity,paint,emptyHeli,bailout};
})();
