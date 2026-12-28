// Keys and captured pointers share the same action state. Releasing one finger
// must not cancel a guard or a slide still held by another input.
const heldInputs = new Map();
const swipes = new Map();
const pads = Object.fromEntries([...controls.querySelectorAll('button')].map(b => [b.id.slice(4), b]));
const lyricCaption = document.getElementById('lyrics');
const lyricText = lyricCaption.querySelector('span');
function paintLyric() {
    const line = sfx.music.currentLyric();
    if (lyricText.textContent === line) return;
    lyricText.textContent = line;
    lyricCaption.hidden = !line;
}

const guardFX = { start: -5, end: -5, impact: -5 };
let cueFloor = 0;
function measureControls() {
    // Layout reads only on start and rotation, never inside the render loop.
    controlInset = Math.min(innerHeight * .33, innerHeight - btnGuard.getBoundingClientRect().top + 6);
    cueFloor = (document.querySelector('.chase').getBoundingClientRect().bottom + 48) / viewScale;
}

function lightPool(x,y,width,height,color) {
    ctx.save();
    ctx.translate(x,y);
    ctx.scale(width,height);
    const fade = ctx.createRadialGradient(0,0,0,0,0,1);
    fade.addColorStop(0,color);
    fade.addColorStop(1,color.slice(0,7)+'00');
    ctx.fillStyle = fade;
    ctx.fillRect(-1,-1,2,2);
    ctx.restore();
}
// Reuse low-resolution silhouettes. The same animation frame casts the shadow
// toward the camera, away from the setting sun.
const shadowSheets = new WeakMap();
function castShadow(sheet, frame, size, lift, columns = 6) {
    if (!office.quality || !characterSheetReady(sheet)) return;
    let mask = shadowSheets.get(sheet);
    const cell = 96;
    if (!mask) {
        mask = document.createElement('canvas');
        mask.width = cell * columns;
        mask.height = Math.round(mask.width * sheet.naturalHeight / sheet.naturalWidth);
        const pen = mask.getContext('2d');
        pen.filter = 'blur(1.35px)';
        pen.drawImage(sheet, 0, 0, mask.width, mask.height);
        pen.filter = 'none';
        pen.globalCompositeOperation = 'source-in';
        pen.fillStyle = '#160f23';
        pen.fillRect(0,0,mask.width,mask.height);
        shadowSheets.set(sheet,mask);
    }
    const sx = (frame % columns)*cell, sy = Math.floor(frame/columns)*cell;
    const anchor = columns===4 ? .91 : .5+.96/2.45;
    // Keep a faint image of the legs in the polished floor below the contact
    // point. Limit the mirrored region so arms never ghost over the next row.
    if(office.quality===2 && lift<18) {
        const cellSize=sheet.naturalWidth/columns;
        const bottom=anchor-.22;
        ctx.save();
        ctx.globalAlpha*=(currentZone===2 ? .17 : .105)*(1-lift/18);
        ctx.translate(0,lift*1.34);
        ctx.scale(1,-.79);
        ctx.drawImage(sheet,frame%columns*cellSize,(Math.floor(frame/columns)+bottom)*cellSize,
            cellSize,cellSize*.25,-size/2,-size*.22,size,size*.25);
        ctx.restore();
    }
    ctx.save();
    const sun=currentZone===0, night=currentZone===2;
    const strength=sun ? .44 : night ? .35 : .29;
    ctx.globalAlpha *= Math.max(.06,strength-lift*.0026);
    // Short shadows under the atrium lights, long ones at sunset. At night the
    // direction follows the nearest lamp above the bridge.
    const lean=sun?-.26:night?Math.sin(distance*.55)*.14:-.047;
    ctx.transform(1.02,0,lean,sun ? -.68 : night ? -.42 : -.30,0,lift*1.16);
    ctx.drawImage(mask,sx,sy,cell,cell,-size/2,-size*anchor,size,size);
    ctx.restore();
}
function contactShadow(x,y,width,lift) {
    ctx.save();
    ctx.globalAlpha *= Math.max(.25,1-lift/145);
    lightPool(x,y,width*1.37,width*.38,'#18122196');
    lightPool(x,y,width*.86,.18*width,'#1d112478');
    ctx.restore();
}
function rocketGlow(shake,side) {
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    if (rearView) {
        lightPool(0,27,12,4,'#ff7317bb');
        lightPool(0,30,6,23,'#ff832484');
        lightPool(0,29,1.6,17,'#ffbc5c9c');
    }
    lightPool(0,11,15,25,'#ff6e16ad');
    if (office.quality && motionOK.matches) {
        for(let i=0;i<11;i++) {
            const t=(playTime*3.25+i*.167)%1;
            const offset=Math.sin(17*i+side+shake)*t*9;
            ctx.fillStyle = '#ffe5a1';
            ctx.globalAlpha = 1-t;
            ctx.fillRect(offset,14+t*23,.62,1.5);
        }
    }
    ctx.restore();
}

function drawShield(sliding) {
    const t = playTime - guardFX.start;
    const off = playTime - guardFX.end;
    const hit = playTime - guardFX.impact;
    const active = player.isGuarding;
    if (!active && pass.punches !== 3 && off > .27 && hit > .32) return;
    const motion = motionOK.matches;
    ctx.save();
    ctx.translate(0,sliding ? -18 : -41);
    ctx.scale(sliding ? 54 : 38,sliding ? 27 : 51);
    if (active || pass.punches === 3) {
        const halo = ctx.createRadialGradient(0,0,.24,0,0,1);
        halo.addColorStop(0,'#5bffd50a');
        halo.addColorStop(.72,'#adffc413');
        halo.addColorStop(.95,active ? '#55ffcfad' : '#87ffd35a');
        halo.addColorStop(1,'#b6ffeda6');
        ctx.fillStyle = halo;
        ctx.strokeStyle = '#bbffedc4';
        ctx.lineWidth = .019;
        ctx.beginPath();
        ctx.arc(0,0,1,0,2*Math.PI);
        ctx.fill();
        ctx.stroke();
        ctx.save();
        ctx.clip();
        if (office.quality) {
            for (const a of [-2.0,-.64,.37,2.54]) {
                const glint = motion ? a+.048*Math.sin(playTime*2+a) : a;
                lightPool(Math.cos(glint)*.944, Math.sin(glint)*.944, .125, .087, '#fffdc5ea');
                ctx.strokeStyle='#fffbddcb';
                ctx.lineWidth=.012;
                ctx.beginPath();
                ctx.arc(0,0,.90,glint-.12,glint+.11);
                ctx.stroke();
            }
        }
        if (motion && office.quality) {
            const y = (playTime*.73)%2.6-1.3;
            const sheen = ctx.createLinearGradient(0,y-.24,.11,y+.24);
            sheen.addColorStop(0,'transparent');
            sheen.addColorStop(.5,'#c6fff533');
            sheen.addColorStop(1,'transparent');
            ctx.fillStyle=sheen;
            ctx.fillRect(-1,-1,2,2);
        }
        ctx.restore();
        ctx.save();
        ctx.rotate(motion ? playTime*.67 : 0);
        ctx.strokeStyle='#fafffb';
        ctx.lineCap='round';
        ctx.lineWidth=.025;
        for(let i=0;i<3;i++){
            ctx.beginPath();
            ctx.arc(0,0,1,0,.19);
            ctx.stroke();
            ctx.rotate(2*Math.PI/3);
        }
        ctx.restore();
    }
    if (motion && (t<.25 || hit<.32)) {
        const wave=Math.min(t/.25,hit/.32);
        ctx.globalAlpha=1-wave;
        ctx.lineWidth=.047;
        ctx.strokeStyle='#befff4';
        ctx.beginPath();
        ctx.arc(0,0,.82+.52*wave,0,2*Math.PI);
        ctx.stroke();
    }
    if (!active && off<.27 && motion && office.quality) {
        ctx.globalAlpha=1-off/.27;
        ctx.fillStyle='#baffed';
        for(let i=0;i<19;i++){
            const r=1+off*(.42+i%3);
            ctx.fillRect(Math.sin(i*2.4)*r,Math.cos(i*2.4)*r-off,.054,.04);
        }
    }
    ctx.restore();
}

function keyAction(code) {
    if (['ArrowUp','KeyW','Space'].includes(code)) return 'jump';
    if (['ArrowDown','KeyS'].includes(code)) return 'slide';
    if (['ArrowLeft','KeyA'].includes(code) && rearView) return 'left';
    if (['ArrowRight','KeyD'].includes(code)) return rearView ? 'right' : 'guard';
    if (code === 'ShiftLeft' || code === 'ShiftRight') return 'guard';
}
function holding(action) {
    for (const value of heldInputs.values()) if (value === action) return true;
    return false;
}
function pressControl(id, action) {
    if (gameState !== STATE.PLAYING || heldInputs.has(id)) return;
    const duplicate = holding(action);
    heldInputs.set(id, action);
    if (duplicate) return;
    pads[action].classList.add('pressed');
    if (action === 'guard') setGuard(true);
    else if (action === 'jump') triggerJump();
    else if (action === 'slide') {
        slideHeld = true;
        startSlide();
    } else laneRun.change(action === 'left' ? -1 : 1);
}
function releaseControl(id, cancel) {
    const action = heldInputs.get(id);
    if (!action) return;
    heldInputs.delete(id);
    if (holding(action)) return;
    if (action === 'guard') {
        if (cancel) setGuard(false);
        else releaseGuard();
    } else {
        pads[action].classList.remove('pressed');
        if (action === 'slide') {
            slideHeld = false;
            if (cancel) stopSlide();
        }
    }
}
function clearInputs() {
    swipes.clear();
    heldInputs.clear();
    slideHeld = false;
    for (const pad of Object.values(pads)) pad.classList.remove('pressed');
}
function trackPointer(e) {
    if (gameState !== STATE.PLAYING || e.button !== 0) return;
    e.preventDefault();
    const id = e.pointerId;
    e.currentTarget.setPointerCapture(id);
    if (e.currentTarget !== canvas) return pressControl(id, e.currentTarget.id.slice(4));
    swipes.set(id, {x:e.clientX, y:e.clientY});
    if (!rearView && e.clientX > canvas.clientWidth * .55) pressControl(id, 'guard');
}
function swipePointer(e) {
    const origin = swipes.get(e.pointerId);
    if (!origin || gameState !== STATE.PLAYING) return;
    const dx = e.clientX - origin.x;
    const dy = e.clientY - origin.y;
    if (rearView ? Math.max(Math.abs(dx), Math.abs(dy)) < 22 : Math.abs(dy) < 26) return;
    swipes.delete(e.pointerId);
    releaseControl(e.pointerId, true);
    if (rearView && Math.abs(dx) > Math.abs(dy)) laneRun.change(Math.sign(dx));
    else if (dy < 0) triggerJump();
    else startSlide();
}
function finishPointer(e) {
    const id = e.pointerId;
    const cancel = e.type !== 'pointerup';
    if (!cancel) {
        swipePointer(e);
        if (rearView && swipes.has(id)) pressControl(id, 'guard');
    }
    swipes.delete(id);
    releaseControl(id, cancel);
}
canvas.addEventListener('pointermove', swipePointer);
for (const target of [canvas, ...Object.values(pads)]) {
    target.addEventListener('pointerdown', trackPointer);
    for (const name of ['pointerup','pointercancel','lostpointercapture']) target.addEventListener(name, finishPointer);
    target.addEventListener('contextmenu', e => e.preventDefault());
}
// Native activation from an assistive device has no preceding pointerdown.
for (const [action, pad] of Object.entries(pads)) {
    pad.addEventListener('click', e => {
        if (e.detail !== 0) return;
        pressControl('accessible', action);
        releaseControl('accessible', false);
    });
}
window.addEventListener('blur', () => {
    if (gameState === STATE.PLAYING) {
        clearInputs();
        setGuard(false);
    }
});

const hudParts = Object.fromEntries([...document.querySelectorAll('#hud [id]')].map(el => [el.id, el]));
const readouts = {};
function hudText(key, value) {
    if (readouts[key] === value) return;
    readouts[key] = value;
    hudParts[key].textContent = value;
}
function hudFill(key, pct) {
    const quantized = Math.round(pct * 4);
    if (readouts[key] === quantized) return;
    readouts[key] = quantized;
    hudParts[key].style.transform = 'scaleX(' + quantized / 400 + ')';
}
function paintStatus(meters, lap, toGate, cfg) {
    if (!rearView && innerHeight < 440) {
        const crowded = items.some(item => item.yOffset > 95 && Math.abs(item.x - W/2) * viewScale < 96);
        hudParts['hud-combo-wrap'].classList.toggle('obscures-pickup', crowded);
    }
    if (readouts.dist !== meters) {
        if ((readouts.dist >= 1000) !== (meters >= 1000)) {
            hudParts['hud-zone'].closest('.route').classList.toggle('long', meters >= 1000);
        }
        readouts.dist = meters;
        hudParts['hud-dist'].innerHTML = meters.toLocaleString() + ' <span>m</span>';
    }
    hudFill('hud-progress', 100 * lap / LAP_DISTANCE);
    const left = pass.best + 1 - meters;
    const chasing = pass.best > 0 && left > 0 && left <= 24;
    const record = playTime < pass.recordUntil;
    hudParts['hud-next-gate'].classList.toggle('record', chasing || record);
    hudText('hud-next-gate', chasing ? '新記録まで ' + left + 'm' : record ? '自己ベスト更新！' : '改札まで ' + toGate + 'm');
    hudText('hud-day', 'DAY ' + currentDay);
    hudText('hud-stage', ['オフィス','廊下','駅前'][currentZone]);
    const score = Math.round((meters * 10 + bonusScore) * cfg.scoreMult);
    if (score !== readouts.score) {
        readouts.score = score;
        hudText('hud-score', score.toLocaleString() + ' pts');
    }
    const row = hudParts['hud-hearts'];
    if (row.childElementCount !== maxHearts) {
        row.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 22C10 20 1 13 1 7.4A5.85 5.85 0 0 1 12 4.8a5.85 5.85 0 0 1 11 2.6C23 13 14 20 12 22Z"/></svg>'.repeat(maxHearts);
        readouts.life = -1;
    }
    if (readouts.life !== hearts) {
        readouts.life = hearts;
        row.setAttribute('aria-label', '残りライフ ' + hearts);
        [...row.children].forEach((heart,i) => heart.classList.toggle('lost', i >= hearts));
    }
    hudFill('hud-fever-bar', feverTimer > 0 ? 100 * feverTimer / 6.2 : feverGauge);
    hudText('fever-label', feverTimer > 0 ? '無敵' : '有給');
    pads.left.classList.toggle('limit', laneRun.target === -1);
    pads.right.classList.toggle('limit', laneRun.target === 1);
    pads.jump.classList.toggle('limit', player.jumpCount >= 2);
}
function paintChase(gap, pct, pixels) {
    hudFill('hud-boss-bar', pct);
    hudText('hud-boss-dist', gap.toFixed(1) + 'm');
    const heat = Math.round(Math.min(1, pixels / 135) * 29);
    const bar = hudParts['hud-boss-bar'];
    if (readouts.heat !== heat) {
        readouts.heat = heat;
        bar.style.backgroundColor = 'hsl(' + heat + ' 95% 55%)';
    }
    bar.closest('.chase').classList.toggle('danger', pixels < 55 && feverTimer <= 0);
}
