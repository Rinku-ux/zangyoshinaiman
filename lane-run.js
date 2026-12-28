// 背後カメラ。進行方向の距離と衝突時刻は横視点と共通。
const laneRun = {
    employee: loadCharacterSheet('./models/employee_rear.webp'),
    boss: loadCharacterSheet('./models/boss_rear.webp'),
    plant: loadCharacterSheet('./models/plant_rear.png'),
    target: 0,
    position: 0,
    camera: 0,
    zoom: 1,
    coins: [],

    reset() {
        this.target = this.position = this.chaser = 0;
        this.camera = 0;
        this.zoom = 1;
        this.coins.length = 0;
        this.row = 0;
        this.chairOffset = -.34;
        this.coinPulse = 0;
    },

    change(direction) {
        if (gameState !== STATE.PLAYING || !rearView) return;
        const dest = Math.max(-1, Math.min(1, this.target + direction));
        if (dest === this.target) return;
        markDodge('lane', dest);
        this.target = dest;
    },

    place(ob, pickups) {
        this.row++;
        const lanes = [-1, 0, 1];
        const other = lanes.filter(lane => Math.abs(this.target - lane) === 1);
        const open = other[Math.floor(Math.random() * other.length)];
        const full = !ob.deflectable && this.row % 4 === 2;
        ob.lanes = full ? lanes : [this.target];
        if (!full && this.row >= 4 && Math.random() < .55) {
            ob.lanes = lanes.filter(lane => lane !== open);
        }
        const path = full ? this.target : open;
        for (const item of pickups) {
            item.lane = item.kind === 'energy' ? this.target : path;
        }
        // コインは空きレーンへ誘導。全幅の障害物では直前の操作を優先する。
        if (!full) {
            for (let i = 0; i < 3; i++) {
                this.coins.push({ lane: path, x: ob.x + ob.vx * (.52 - i * .22), vx: ob.vx, index: i });
            }
        }
    },

    drawRunner(px, feet, lift, unit, step) {
        ctx.save();
        ctx.translate(px, feet);
        ctx.scale(unit, unit);
        for (const ghost of afterimages) {
            if (!characterSheetReady(this.employee)) break;
            ctx.save();
            ctx.globalAlpha = ghost.life * 1.45;
            ctx.translate((ghost.lane - this.position) * step / unit, (playTime - ghost.time) * 180 - ghost.height * .68);
            transformPlayer(ghost.sliding, ghost.angle);
            drawCharacterFrame(this.employee, ghost.frame, 120);
            ctx.restore();
        }
        drawPlayer(0, -lift / unit, 0);
        ctx.restore();
    },

    update(dt) {
        this.position += (this.target - this.position) * (1 - Math.exp(-22 * dt));
        this.camera += (this.position * .19 - this.camera) * (1 - Math.exp(-10 * dt));
        const targetZoom = motionOK.matches ? (feverTimer > 0 ? .914 : boostTimer > 0 ? .953 : 1) : 1;
        this.zoom += (targetZoom - this.zoom) * (1 - Math.exp(-6 * dt));
        this.chaser += (this.position - this.chaser) * (1 - Math.exp(-4 * dt));
        const stagger = this.target < 0 ? .78 : -.78;
        const offset = bossChaser.chairTime > 0 ? stagger : -.34;
        this.chairOffset += (offset - this.chairOffset) * (1 - Math.exp(-9 * dt));
        this.coinPulse = Math.max(0, this.coinPulse - dt);
        for (let i = this.coins.length - 1; i >= 0; i--) {
            const coin = this.coins[i];
            coin.x += coin.vx * dt;
            const gap = coin.x - player.x;
            const magnet = boostTimer > 0 || feverTimer > 0;
            if (gap < (magnet ? 105 : 30) && gap > -38 && (magnet || coin.lane === this.target)) {
                this.coins.splice(i, 1);
                this.coinPulse = .19;
                bonusScore += 25;
                sfx.playCombo(coin.index + 1);
            } else if (gap < -160) {
                antics.miss();
                this.coins.splice(i, 1);
            }
        }
    },

    draw(dx = 0, dy = 0) {
        const tall = H > W * 1.25;
        const horizon = H * (tall ? .268 : .30);
        const feet = H * (tall ? .646 : .72);
        const step = Math.min(W * .283, H * .256) * this.zoom;
        const camera = this.camera;
        const center = W / 2;
        const unit = Math.min(H / 506, W / 259) * this.zoom;
        const depth = z => 1 / (1 + Math.max(-265, z) / 425);
        const x = (lane, p) => center + (lane - camera) * step * p;
        const y = p => horizon + (feet - horizon) * p;
        const scene = { horizon, feet, step, center, unit, depth, x, y, camera, focal: step * 5.12 };
        const rendered = office.render(scene, dx, dy);
        if (rendered) {
            if (boostTimer > 0 || feverTimer > 0 || distance >= 110) drawStreaks(scene);
        } else {
            office.hide();
            drawCorridor(scene);
        }
        antics.air(scene);
        drawBestLine(feet, scene);

        const layers = [];
        for (const ob of obstacles) {
            for (const lane of ob.lanes) layers.push({ z: ob.x - player.x, lane, ob });
        }
        for (const it of items) layers.push({ z: it.x - player.x, lane: it.pulled ? this.position : it.lane, it });
        for (const coin of this.coins) layers.push({ z: coin.x - player.x, lane: coin.lane, coin });
        const gate = (LAP_DISTANCE - distance % LAP_DISTANCE) * PIXELS_PER_METER;
        if (!rendered && gate < 1700) layers.push({ z: gate, lane: 0, gate: true });
        layers.sort((a, b) => b.z - a.z);
        // 先に床へ投影し、キャラクターが重なっても進路を読めるようにする。
        for (const { ob, z, lane } of layers) {
            if (!ob || ob.smashed || ob.cleared || z < 0 || z > 930 || ob.fromBoss) continue;
            const p = depth(z);
            const a = lane - .44;
            const b = lane + .44;
            const paint = ctx.createLinearGradient(0, y(p), 0, feet + 10);
            const danger = feverTimer <= 0 && !ob.feverProtected;
            paint.addColorStop(0, danger ? '#df291974' : '#f279b655');
            paint.addColorStop(.54, danger ? '#cf301136' : '#f279b635');
            paint.addColorStop(1, danger ? '#df391a00' : '#f279b600');
            lanePolygon(paint, x(a,p), y(p), x(b,p), y(p), x(b,1), feet + 10, x(a,1), feet + 10);
        }
        for (const layer of layers) {
            if (layer.z < -190 || layer.z > 2200) continue;
            const p = depth(layer.z);
            ctx.save();
            ctx.translate(x(layer.lane, p), y(p));
            if (layer.ob?.cleared) {
                ctx.globalAlpha = .28;
            } else if (layer.z < -60 && !layer.ob?.fromBoss) {
                ctx.globalAlpha = Math.max(0, (layer.z + 180) / 120);
            }
            if (layer.gate) drawFinishGate(step * p, unit * p);
            else if (layer.coin) drawLaneCoin(unit * p, layer.coin.index);
            else if (layer.it) {
                ctx.scale(unit * p, unit * p);
                lightPool(0,1,16,5,layer.it.kind==='energy'?'#ffb521a8':'#3effc1a8');
                drawItem({ ...layer.it, x: 0, yOffset: layer.it.yOffset * .73 }, 0);
            } else drawLaneObstacle(layer.ob, step * p, unit * p);
            ctx.restore();
        }

        const px = x(this.position, 1);
        const lift = player.y * unit * .68;
        const gap = player.x - bossChaser.x;
        const danger = Math.max(0, Math.min(1, (140 - gap) / 105));
        const motor = Math.min(1, Math.max(0, Math.min(8 - bossChaser.chairTime, bossChaser.chairTime) * 3));
        const retreat = Math.max(0, gap - 150) / 340;
        const chaseY = H * (motor * ((tall ? .836 : .89) - danger * .058)
            + (1 - motor) * ((tall ? .895 : .98) - .145 * danger + retreat));
        const bx = x(this.chaser * .77 + this.chairOffset, 1);
        const scale = unit * (tall ? 1.13 + .15 * motor : 1.16);
        // Large props can cross the player during an audit. Keep the player
        // silhouette and shield in front for these scenes only.
        const auditFirst = antics.auditInProgress();
        if (!auditFirst) this.drawRunner(px, feet, lift, unit, step);
        const leader = pursuit.rear(scene, bx, chaseY, scale, danger, motor, tall);
        antics.paint(scene);
        if (auditFirst) this.drawRunner(px, feet, lift, unit, step);
        drawDecoy(px, feet - lift - 39 * unit, leader.x, leader.y - 70 * unit, unit);

        if (this.coinPulse > 0) {
            ctx.save();
            ctx.globalAlpha = this.coinPulse / .19;
            ctx.strokeStyle = '#ffdf58';
            ctx.lineWidth = 3;
            ctx.beginPath();
            ctx.ellipse(px, feet, unit * (48 - this.coinPulse * 120), 9 * unit, 0, 0, Math.PI * 2);
            ctx.stroke();
            ctx.restore();
        }
        for (const sw of shockwaves) {
            ctx.save();
            ctx.strokeStyle = sw.color;
            ctx.lineWidth = 3;
            ctx.globalAlpha = sw.life / sw.maxLife;
            ctx.beginPath();
            ctx.arc(px, feet - lift - 35 * unit, sw.r * unit, 0, Math.PI * 2);
            ctx.stroke();
            ctx.restore();
        }
        for (const [index, pop] of popups.entries()) {
            const rise = (pop.maxLife - pop.life) * 47;
            laneLabel(pop.text, px, Math.max(H * .25, feet - lift - unit * (108 + rise + index * 27)), '#162034', pop.color, pop.life * 2);
        }
        if (gameState === STATE.PLAYING && feverTimer <= 0) {
            drawLaneCue(scene);
            drawBossThrowCue(feet);
        }
    }
};

function lanePolygon(color, ...coords) {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(coords[0], coords[1]);
    for (let i = 2; i < coords.length; i += 2) ctx.lineTo(coords[i], coords[i + 1]);
    ctx.closePath();
    ctx.fill();
}

function drawCorridor({ horizon, feet, step, center, x, y, depth }) {
    const scene = BACKGROUNDS[currentZone];
    const hall = currentZone === 1;
    const station = currentZone === 2;
    const ceiling = p => horizon - H * .288 * p;
    const wall = 3.12;
    const edge = 1.53;
    const far = .085;
    const near = 1.75;
    const scroll = distance * PIXELS_PER_METER;
    drawSky(scene, H * .54, 0);
    if (!hall) {
        repeatBackground(CITY_LAYERS[1], 0, 0, H * .15, H * .43);
    }
    const floor = ctx.createLinearGradient(0, horizon, 0, H);
    floor.addColorStop(0, hall ? '#d4e4e7' : station ? '#abb3c8' : '#ffe4be');
    floor.addColorStop(.46, scene.floor[0]);
    floor.addColorStop(1, scene.floor[1]);


    function strip(a, b, p, q, color, height = y) {
        lanePolygon(color, x(a,p), height(p), x(b,p), height(p),
            x(b,q), height(q), x(a,q), height(q));
    }

    strip(-wall, wall, far, near, floor);
    const roof = ctx.createLinearGradient(0, 0, 0, horizon);
    roof.addColorStop(0, hall ? '#263444' : '#595057');
    roof.addColorStop(1, hall ? '#7292a6' : '#dbac82');
    if (!station) strip(-wall, wall, far, near, roof, ceiling);
    const inset = p => y(p) - H * .132 * p;
    for (const side of [-1, 1]) {
        const a = wall * side;
        const top = hall ? ceiling : inset;
        lanePolygon(hall ? '#577181' : station ? '#47516a' : '#ab846b',
            x(a,near),top(near), x(a,far),top(far), x(a,far),y(far), x(a,near),y(near));
        strip(a, a - .105 * side, far, near, '#202d3f', top);
        strip(a, a - .045 * side, far, near, '#fff3cc', top);
        strip(edge * side, a, far, near, '#19223240');
        strip(edge * side, (edge + .08) * side, far, near, station ? '#ffca51' : '#ffdf9b');
        strip((edge + .08) * side, (edge + .11) * side, far, near, '#40353688');
        strip(.49 * side, .51 * side, far, near, '#fff9ed55');
        if (!station) {
            strip(side * 1.82, side * 1.91, far, near, '#302d39', ceiling);
            strip(side * 1.85, side * 1.88, far, near, '#ffd494', ceiling);
        }
    }
    const interval = 225;
    const offset = scroll % interval;
    for (let i = 18; i >= -1; i--) {
        const z = i * interval - offset;
        if (z < -205) continue;
        const p = depth(z);
        const q = depth(z + interval);
        const index = Math.floor(scroll / interval) + i;
        strip(-wall, wall, p, depth(z + 1.6), '#19233950');
        if (index % 2 === 0) strip(-edge, edge, p, q, '#fff7e814');
        if (!station) {
            strip(-wall, wall, p, depth(z + 3), '#25263166', ceiling);
            strip(-.62, .62, depth(z + 22), depth(z + 48), '#3e3942', ceiling);
            strip(-.56, .56, depth(z + 25), depth(z + 44), hall ? '#d6fbff' : '#fff5d6', ceiling);
            strip(-.54, .54, depth(z + 25), depth(z + 44), '#fff8dd24');
        }
        for (const side of [-1, 1]) {
            strip(side * .49, side * .51, p, depth(z + 105), '#fffbebd9');
            if (index % 2 === 0) strip(side * 1.43, side * 1.46, p, q, '#fff3cd8c');
            const a = wall * side;
            const left = x(a, p);
            const right = x(a, q);
            const w = step * p;
            const bottom = y(p);
            if (Math.min(left, right) > W + w * 1.9 || Math.max(left, right) < -w * 1.9) continue;
            if (hall) {
                function panel(t1, t2, base, height, color) {
                    const u = depth(z + t1);
                    const v = depth(z + t2);
                    const bottomAt = t => y(t) - H * base * t;
                    const topAt = t => y(t) - H * (base + height) * t;
                    lanePolygon(color, x(a,u), bottomAt(u), x(a,v), bottomAt(v),
                        x(a,v), topAt(v), x(a,u), topAt(u));
                }
                panel(0, 225, 0, .035, '#273a50');
                panel(0, 4, 0, .74, '#283c4e');
                panel(0, 225, .65, .01, '#cbffff');
                if (index % 3 !== 0) {
                    panel(26, 188, 0, .53, '#91abb3');
                    panel(32, 182, 0, .46, '#24374a');
                    panel(37, 106, 0, .45, '#81929e');
                    panel(108, 177, 0, .45, '#9aaeb5');
                    panel(91, 126, .475, .041, '#152233');
                    panel(99, 118, .49, .008, '#ffbe5e');
                    panel(194, 207, .18, .07, '#273a50');
                    panel(198, 203, .215, .01, '#ffa052');
                } else {
                    panel(38, 165, .4, .07, '#164f50');
                    panel(53, 143, .426, .012, '#abffdf');
                }
            } else {
                const top = station ? y(p) - H * .61 * p : ceiling(p);
                ctx.fillStyle = station ? '#283348' : '#534349';
                ctx.fillRect(left - w * .043, top, w * .086, bottom - top);
                ctx.fillStyle = station ? '#8799b6' : '#b69379';
                ctx.fillRect(left - w * .03, top, w * .022, bottom - top);
                if (station) {
                    ctx.fillStyle = '#ffda87';
                    ctx.fillRect(left - w * .15, top, w * .3, w * .09);
                    ctx.fillStyle = '#ffdd7830';
                    ctx.beginPath();
                    ctx.arc(left, top, w * .27, 0, Math.PI * 2);
                    ctx.fill();
                }
            }
            const plant = hall ? index % 3 === 0 : (index + side) % 4 === 0;
            if (station) continue;
            if (!hall && !plant) {
                drawWorkstation(side, z, step, depth, x, y);
            } else if (plant && characterSheetReady(laneRun.plant)) {
                ctx.save();
                ctx.translate(x(side * 2.43, p), bottom);
                ctx.fillStyle = '#1f1c304d';
                ctx.beginPath();
                ctx.ellipse(0, 0, w * .35, w * .09, 0, 0, Math.PI * 2);
                ctx.fill();
                ctx.drawImage(laneRun.plant, -w, -w * 1.62, w * 2, w * 2);
                ctx.restore();
            }
        }
    }

    const light = ctx.createRadialGradient(center, horizon, 0, center, horizon, step * 1.25);
    light.addColorStop(0, station ? '#ffeac3' : '#fff2d8');
    light.addColorStop(.4, hall ? '#b2dbe466' : '#ffc08055');
    light.addColorStop(1, 'transparent');
    ctx.fillStyle = light;
    ctx.fillRect(0, 0, W, H);

    drawStreaks({ x, y });
}

function drawStreaks({x,y}) {
    if (boostTimer > 0 || feverTimer > 0 || distance >= 110) {
        const count = boostTimer > 0 || feverTimer > 0 ? 12 : Math.min(8, Math.floor(distance / 55));
        for (let i = 0; i < count; i++) {
            const side = i % 2 ? 1 : -1;
            const p = .36 + (distance * .095 + i * .141) % 1.2;
            const lane = side * (1.1 + i % 4 * .25);
            const q = p + .23;
            lanePolygon(feverTimer > 0 ? '#ffabd8b3' : '#fff0c6a6',
                x(lane,p), y(p), x(lane+.014,p), y(p), x(lane+.014,q), y(q), x(lane,q), y(q));
        }
    }
}

// Project the desk, chair and their contact shadows onto the same floor as the lanes.
function drawWorkstation(side, z, step, depth, x, y) {
    if (z > 2250) return;
    const far = depth(z + 66);
    if (side * (x(1.64 * side, far) - (side > 0 ? W : 0)) > 0) return;

    function block(inner, outer, front, back, base, top, face, edge, surface) {
        const p = depth(z + front);
        const q = depth(z + back);
        const a = x(side * inner, p);
        const b = x(side * outer, p);
        const c = x(side * outer, q);
        const d = x(side * inner, q);
        const low = y(p) - base * step * p;
        const high = y(p) - top * step * p;
        const lowFar = y(q) - base * step * q;
        const highFar = y(q) - top * step * q;
        if (top > base) {
            lanePolygon(face, a,low, b,low, b,high, a,high);
            lanePolygon(edge, a,low, a,high, d,highFar, d,lowFar);
        }
        if (surface) lanePolygon(surface, a,high, b,high, c,highFar, d,highFar);
    }

    block(1.8, 3.05, -66, 69, 0, 0, null, null, '#281f3038');
    block(2.14, 2.98, -59, 61, 0, 0, null, null, '#251b2840');
    const metal = '#263338';
    const trim = '#4d595b';
    block(2.19, 2.92, 50, 56, 0, .64, metal, trim);
    block(2.18, 2.93, -56, -18, 0, .64, '#635045', '#96765f');
    for (const h of [.14,.33,.52]) {
        block(2.17, 2.18, -55, -19, h-.086, h+.085, '#68554a', '#c39d7b');
        block(2.15, 2.17, -43, -31, h, h+.024, metal, trim);
    }
    block(2.05, 3, -63, 63, .64, .715, '#71442f', '#874e32', '#cb9161');
    block(2.57, 2.83, -9, 20, .715, .742, metal, trim, '#718186');
    block(2.66, 2.71, 3, 9, .74, 1.05, metal, trim);
    block(2.62, 2.71, -14, 30, .86, 1.29, metal, '#1e2a33', '#485961');
    block(2.613, 2.62, -12, 28, .89, 1.26, metal, '#528b97');
    for (let line = 0; line < 3; line++) {
        const h = 1.17 - line * .065;
        block(2.61, 2.613, -6, 19-line*4, h, h+.018, trim, '#bbddda');
    }
    block(2.16, 2.36, -11, 24, .715, .742, metal, trim, '#435058');
    block(2.25, 2.61, -54, -33, .715, .785, '#bcae97', '#d3c6b0', '#fff6dc');
    block(1.69, 2.06, -9, 23, 0, .048, metal, trim, trim);
    block(1.85, 1.92, 4, 10, .04, .35, metal, trim);
    block(1.69, 2.09, -12, 26, .32, .407, '#254348', '#315156', '#538181');
    block(1.66, 1.74, -11, 25, .385, .78, '#294a4e', '#39636a', '#548185');
}

function drawFinishGate(width, unit) {
    for (const lane of [-1.5, -.5, .5, 1.5]) {
        ctx.fillStyle = '#142d41';
        ctx.fillRect(width * lane - 6 * unit, -60 * unit, 12 * unit, 60 * unit);
        ctx.fillStyle = '#5dfcba';
        ctx.fillRect(width * lane - 6 * unit, -55 * unit, 12 * unit, 7 * unit);
    }
    ctx.fillStyle = '#182e42';
    for (const side of [-1, 1]) ctx.fillRect(width * 1.56 * side - 3 * unit, -166 * unit, 6 * unit, 166 * unit);
    ctx.fillRect(-1.65 * width, -168 * unit, 3.3 * width, 34 * unit);
    ctx.fillStyle = '#51dfb2';
    ctx.fillRect(-1.65 * width, -137 * unit, 3.3 * width, 4 * unit);
    ctx.fillStyle = '#fff';
    ctx.textAlign = 'center';
    ctx.font = 'bold ' + 18 * unit + 'px sans-serif';
    ctx.fillText('定時退社駅　↑ 改札', 0, -145 * unit);
}

function drawLaneCoin(unit,index) {
    ctx.scale(unit,unit);
    const turn=.82+.15*Math.sin(gameTime*4.2+index*.48);
    lightPool(0,0,21,5,'#2e180d8c');
    lightPool(0,5,8,14,'#ffb3236d');
    lightPool(0,6,4,14,'#ffaf319c');
    ctx.translate(0,-26+1.65*Math.sin(gameTime*4+index*.63));
    ctx.scale(turn,1);
    if(characterSheetReady(pickupSheet)){
        lightPool(0,0,25,24,'#ffaa20c3');
        ctx.shadowColor='#ffb32f';
        ctx.shadowBlur=5;
        drawPickupModel(0,37);
        ctx.shadowBlur=0;
        const a=gameTime*2.1+index;
        lightPool(Math.cos(a)*14,Math.sin(a)*14,5,5,'#fffbea');
        return;
    }
    const bevel=ctx.createLinearGradient(-10,-14,10,14);
    for(const [y,c] of [[0,'#fff7bd'],[.26,'#ed9c13'],[.43,'#fffabc'],[.62,'#ffb220'],[1,'#803204']])bevel.addColorStop(y,c);
    ctx.fillStyle=bevel;
    ctx.strokeStyle='#9b4809';
    ctx.lineWidth=1.1;
    ctx.beginPath();
    ctx.ellipse(1,0,16.5,16,0,0,Math.PI*2);
    ctx.fill();
    ctx.stroke();
    const gold=ctx.createLinearGradient(0,-14,0,14);
    gold.addColorStop(0,'#fff4a0');
    gold.addColorStop(.56,'#ffcb38');
    gold.addColorStop(1,'#ed8707');
    ctx.fillStyle=gold;
    ctx.beginPath();
    ctx.arc(0,0,12.6,0,Math.PI*2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle='#70300a';
    ctx.font='900 15px Arial';
    ctx.textAlign='center';
    ctx.fillText('18',0,5.3);
    lightPool(-9,-12,6,6,'#fffeed');
}

function drawLaneObstacle(ob, width, unit) {
    if (!ob.smashed && !ob.cleared) {
        ctx.fillStyle = ob.feverProtected ? '#ff69ba7a' : '#bf24195c';
        ctx.fillRect(-width * .44, -unit * 5, width * .88, unit * 9);
        ctx.fillStyle = ob.feverProtected ? '#ffb9ea' : '#ff5335';
        ctx.fillRect(-width * .44, unit * 2, width * .88, unit * 2);
        if(ob.deflectable)lightPool(0,0,width*.68,unit*9,'#ff3425a1');
        if (!ob.yOffset) lightPool(0,0,width*.44,8*unit,'#231119d9');
    }
    const scale = Math.min(unit * 1.17, width / (ob.w + 14));
    ctx.scale(scale, scale);
    drawObstacle({ ...ob, x: 0 }, 0);
}

function laneLabel(text, x, y, background, color, alpha = 1) {
    ctx.save();
    ctx.globalAlpha = Math.min(1, alpha);
    const size = Math.min(18, Math.max(10, 14 / viewScale));
    ctx.font = 'bold ' + size + 'px "Yu Gothic", sans-serif';
    ctx.textAlign = 'center';
    const width = ctx.measureText(text).width + 20;
    x = Math.max(width / 2 + 4, Math.min(W - width / 2 - 4, x));
    ctx.fillStyle = background;
    ctx.beginPath();
    ctx.roundRect(x-width/2,y-size*.86,width,size*1.72,6);
    ctx.shadowColor='#0d162b73';
    ctx.shadowOffsetY=2;
    ctx.shadowBlur=4;
    ctx.fill();
    ctx.shadowColor='transparent';
    const rim=ctx.createLinearGradient(0,y-size,0,y+size);
    rim.addColorStop(0,'#ffffffe6');
    rim.addColorStop(1,'#b4dfff6b');
    ctx.strokeStyle=rim;
    ctx.lineWidth=.85;
    ctx.stroke();
    ctx.fillStyle = color;
    ctx.fillText(text, x, y + size * .36);
    ctx.restore();
}

function drawLaneCue({ x, y, unit, depth }) {
    if (playTime < 1.55) {
        laneLabel('←  左右でレーン移動  →', W / 2, Math.max(H * .298, cueFloor), '#162034', '#fff6df');
        return;
    }
    const threat = nextThreat();
    if (!threat) return;
    const { ob: next, eta, cue } = threat;
    const p = depth(next.x - player.x);
    const text = next.deflectable ? 'ガード' : cue.text;
    const height = next.hasCoffee ? 162 : next.yOffset ? 124 : 102;
    const top = Math.min(H * .435, y(p) - height * p * unit - 18);
    const anchor = x(laneRun.target, p);
    const shift = top < cueFloor && next.hasCoffee ? (anchor > W / 2 ? -1 : 1) * 86 / viewScale : 0;
    laneLabel(text, anchor + shift, Math.max(cueFloor,top), eta <= cue.readyIn ? '#ffcf48' : cue.color,
        eta <= cue.readyIn ? '#162034' : '#fff');
}
