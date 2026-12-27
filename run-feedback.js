// ジャスト判定・操作ガイドは両視点とも当たり判定の手前の端を基準にする。
const pass = { usedAt: -10, punches: 0 };
const meter = document.getElementById('pass-meter');
const controls = document.getElementById('controls');
const motionOK = window.matchMedia('(prefers-reduced-motion: no-preference)');

function resetRunFeedback() {
    Object.assign(pass, {
        punches: 0, saves: 0, just: 0, usedAt: -10,
        best: bestRecords[recordKey()]?.bestDist || 0, recordUntil: 0
    });
    renderPunches();
}

function nextThreat() {
    if (feverTimer > 0) return null;
    const leadTime = rearView ? 1.3 : 1.45;
    let threat = null;
    for (const ob of obstacles) {
        if (ob.smashed || ob.cleared || ob.fromBoss || ob.feverProtected || ob.vx >= 0) continue;
        if (rearView && !ob.lanes.includes(laneRun.target)) continue;
        const eta = (ob.x - player.x - 8 - ob.w / 2) / -ob.vx;
        if (eta < 0 || eta > leadTime || (threat && threat.eta <= eta)) continue;
        const action = ob.deflectable ? 'guard' : ob.yOffset ? 'slide' : 'jump';
        threat = { ob, eta, action, cue: OBSTACLE_CUES[action], leadTime };
    }
    return threat;
}

function markDodge(action, destination) {
    const next = nextThreat();
    if (!next || player.invulnTimer > 0) return;
    if (action === 'lane') {
        if (next.eta > .34 || next.ob.lanes.includes(destination)) return;
    } else if (next.action !== action || next.eta > next.cue.readyIn) return;
    next.ob.justAction = action;
}

function updateRunFeedback() {
    const next = nextThreat();
    const preview = next?.action || '';
    if (controls.dataset.preview !== preview) controls.dataset.preview = preview;
    if (next) {
        const progress = Math.min(1, (next.leadTime - next.eta) / (next.leadTime - next.cue.readyIn));
        controls.style.setProperty('--approach', progress.toFixed(3));
    }
    const prompt = next && next.eta <= next.cue.readyIn ? next.action : '';
    if (controls.dataset.now !== prompt) controls.dataset.now = prompt;
    if (pass.best && !pass.recordUntil && distance >= pass.best + 1) {
        pass.recordUntil = playTime + 1.65;
        if (motionOK.matches) spawnConfetti(18);
        sfx.playZoneUp();
    }
}

function renderPunches() {
    meter.classList.toggle('ready', pass.punches === 3);
    meter.setAttribute('aria-label', '身代わり社員証 ' + pass.punches + ' / 3');
    document.getElementById('pass-label').textContent = pass.punches === 3 ? '身代わりOK' : '身代わり';
    meter.querySelectorAll('i').forEach((mark, i) => mark.classList.toggle('inked', i < pass.punches));
}

function punchPass() {
    pass.just++;
    if (pass.punches === 3) return;
    pass.punches++;
    renderPunches();
    if (pass.punches === 3) {
        sfx.playItem(true);
        spawnShockwave(player.x, getGroundY() - player.y - 40, '#70ffda', 84);
        showZoneCutIn('身代わり社員証 ＋1', false);
    } else {
        sfx.playCombo(pass.punches + 2);
    }
}

function spendPass(ob, bottom) {
    pass.punches = 0;
    pass.saves++;
    pass.usedAt = playTime;
    renderPunches();
    ob.smashed = true;
    ob.vy = -395;
    ob.vx = ob.fromBoss ? 410 : -410;
    player.invulnTimer = 1;
    bossChaser.stunTimer = .95;
    bossChaser.shoutText = '本人は？';
    bossChaser.shoutTimer = 6;
    hitstopTimer = .055;
    sfx.playDeflect(false);
    spawnShockwave(player.x, bottom - 34, '#74ffdc', 105);
    spawnBurst(player.x, bottom - 34, '#74ffdc', 14);
    addPopup(player.x, bottom - 99, '身代わり！', '#74ffdc', 18);
}

// 写真つき社員証が部長の手元まで飛ぶ。
function drawDecoy(x, y, bx, by, unit) {
    const t = (playTime - pass.usedAt) / .78;
    if (t < 0 || t > 1) return;
    const travel = Math.min(1, t * 1.45);
    const arc = Math.sin(travel * Math.PI);
    ctx.save();
    ctx.translate(x + (bx - x) * travel, y + (by - y) * travel - arc * 95 * unit);
    ctx.rotate(motionOK.matches ? travel * 2 * Math.PI - .2 : -.2);
    ctx.scale(unit * (1 + arc * .44), unit * (1 + arc * .44));
    ctx.globalAlpha = Math.min(1, (1 - t) * 6);
    ctx.fillStyle = '#fffdf1';
    ctx.strokeStyle = '#162034';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(-28, -17, 56, 34, 3);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#0c997e';
    ctx.fillRect(-27, -14, 54, 5);
    ctx.fillStyle = '#94d9d8';
    ctx.fillRect(-24, -6, 17, 19);
    if (characterSheetReady(employeeSheet)) {
        ctx.save();
        ctx.beginPath();
        ctx.rect(-24, -6, 17, 19);
        ctx.clip();
        ctx.translate(-22, 77);
        drawCharacterFrame(employeeSheet, 0, 120);
        ctx.restore();
    }
    ctx.fillStyle = '#162034';
    ctx.font = 'bold 8px sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText('社員証', -3, 2);
    ctx.fillRect(-3, 6, 24, 2);
    ctx.fillRect(-3, 10, 16, 1);
    ctx.restore();
}

function drawBestLine(ground, lane) {
    const z = (pass.best + 1 - distance) * PIXELS_PER_METER;
    if (!pass.best || z < -95 || z > (lane ? 1100 : W - player.x + 60)) return;
    ctx.save();
    const p = lane ? lane.depth(z) : 1;
    const left = lane ? lane.x(-1.5, p) : player.x + z;
    const right = lane ? lane.x(1.5, p) : left;
    const y = lane ? lane.y(p) : ground;
    ctx.globalAlpha = .82;
    ctx.strokeStyle = '#fff4b5';
    ctx.lineWidth = 6 * p;
    ctx.beginPath();
    ctx.moveTo(left, y);
    ctx.lineTo(right, lane ? y : ground + 82);
    ctx.stroke();
    ctx.strokeStyle = '#bf6200';
    ctx.setLineDash([8 * p, 8 * p]);
    ctx.stroke();
    ctx.setLineDash([]);
    const marker = lane ? lane.x(laneRun.position < 0 ? 1 : -1, p) : left;
    ctx.translate(marker, y + (lane ? 12 * p : 23));
    const size = lane ? Math.max(.75, p) : 1;
    ctx.scale(size, size);
    ctx.fillStyle = '#162034';
    ctx.fillRect(-21, -8, 42, 16);
    ctx.fillStyle = '#ffe396';
    ctx.font = 'bold 11px Arial';
    ctx.textAlign = 'center';
    ctx.fillText('BEST', 0, 4);
    ctx.restore();
}

function showRunGoals(unlocked) {
    document.getElementById('stat-just').textContent = pass.just + '回';
    document.getElementById('stat-saves').textContent = pass.saves + '回';
    const next = RUN_FORMS.find(form => form.reqPts > totalAccumulatedPts);
    const goal = document.getElementById('next-goal');
    goal.hidden = unlocked.length > 0;
    if (goal.hidden) return;
    const target = next ? next.reqPts : (gatesCleared + 1) * LAP_DISTANCE;
    const value = next ? totalAccumulatedPts : Math.floor(distance);
    const start = next ? RUN_FORMS[RUN_FORMS.indexOf(next) - 1].reqPts : gatesCleared * LAP_DISTANCE;
    document.getElementById('goal-label').textContent = next ? next.name + ' 解放' : '次の改札';
    document.getElementById('goal-left').textContent = 'あと ' + (target - value).toLocaleString() + (next ? ' pts' : ' m');
    document.getElementById('goal-progress').style.width = ((value - start) / (target - start) * 100) + '%';
}
