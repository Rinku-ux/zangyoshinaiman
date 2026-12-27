// Sneak Out 歌入り版の実際の歌い出し・歌い終わり（秒）。間奏とスキャットは空ける。
const vocalLines = [
    [0, 1.10, '18:00'],
    [5.79, 8.55, '静まるオフィスの時報'],
    [8.55, 11.36, '時計の針が重なる'],
    [11.85, 14.57, '一瞬の沈黙破れ'],
    [14.57, 17.13, 'その時が来た'],
    [17.13, 19.94, "3  2  1  Let's go!"],
    [19.94, 21.41, '今だ'],
    [21.41, 25.24, 'ジェットチェアーで'],
    [25.24, 27.73, '飛び出せ'],
    [28.04, 30.30, 'コンクリートを打ち砕いて'],
    [30.30, 31.92, '飛び出せ'],
    [33.45, 35.29, 'この街の真ん中で'],
    [35.29, 36.68, '自由を叫べ'],
    [36.68, 39.57, '怪獣のボスが追ってくる'],
    [42.39, 44.81, '宇宙まで突き進め'],
    [44.81, 47.99, 'もうボスも追いつけないぜ'],
    [53.24, 55.73, '爆速でGo'],
    [56.03, 58.61, 'ジェットはオート'],
    [59.26, 61.60, '空気を切り裂け'],
    [61.60, 64.02, 'ジェットのパート'],
    [64.76, 67.44, '怪獣のボスが追ってくる'],
    [67.44, 70.06, '俺は宇宙へワープする'],
    [70.06, 75.29, 'もう追いつけない'],
    [75.29, 76.53, '18:00']
];

// 主題歌『絶対に残業させないマン』のタイムスタンプ付き歌詞（秒）
const themeLines = [
    [6.5, 9.8, '午後6時00分。'],
    [10.3, 13.8, '一人の男が、退勤ボタンを押した。'],
    [14.2, 18.2, '会社との長い戦いの始まりだった――'],
    [18.3, 20.6, '部長「ちょっといいかな？」'],
    [20.7, 23.4, '俺「よくないです！！」'],
    [23.8, 27.4, '17時59分 すべての仕事が終わった'],
    [27.4, 30.9, '18時00分 なぜか会議が始まった'],
    [31.0, 34.6, '「簡単な修正」と渡された資料'],
    [34.6, 37.6, '開いてみたら全85ページ！'],
    [38.5, 40.4, '帰り支度を悟られるな'],
    [40.4, 42.2, 'パソコン閉じる音すら消せ'],
    [42.2, 44.0, '明日できることをなぜ今日やる'],
    [44.0, 45.8, '明日の俺にも仕事を残せ！'],
    [45.9, 47.7, '課長をかわして 専務を抜いて'],
    [47.7, 49.5, 'コピー機飛び越え 廊下を滑れ'],
    [49.6, 52.9, '背後から聞こえる謎のエンジン音'],
    [53.0, 55.1, 'まさか……部長だ！！'],
    [55.1, 56.9, 'ロケット椅子で追ってくる！'],
    [56.9, 58.7, '「経費で買った」と叫んでる！'],
    [58.7, 60.8, 'その予算で人を雇え！！'],
    [60.8, 64.1, '定時！退勤！絶対退勤！'],
    [64.1, 67.8, '俺には俺の人生がある！'],
    [67.8, 71.6, '承認！決裁！明日でいいじゃん！'],
    [71.6, 75.1, '冷蔵庫にはプリンがある！'],
    [75.2, 79.0, '走れ！走れ！改札まで！'],
    [79.2, 82.7, '昇進よりも 昇給よりも'],
    [82.7, 86.2, '今日は湯船に浸かりたい！'],
    [86.3, 89.9, '絶対！絶対！残業させないマン！'],
    [90.0, 93.8, 'タイムカードは自由への切符！'],
    [93.9, 97.5, '有給申請「有給を使うため」'],
    [97.6, 101.2, 'アットホームなら早く家に帰せ！'],
    [101.3, 104.4, '業務効率を改善したら'],
    [104.6, 108.6, 'AI導入でAIの管理を任された！'],
    [108.7, 110.6, '終わらぬ会議に 終わらぬチャット'],
    [110.6, 112.4, '「確認しました」の確認チャット'],
    [112.4, 115.9, '会議を減らす会議が毎週2時間ある！'],
    [116.0, 117.9, '部長「あと一件だけ！」'],
    [117.9, 119.7, '課長「すぐ終わるから！」'],
    [119.7, 121.6, '専務「飲みに行こう！」'],
    [121.6, 123.6, '俺「全ルート封鎖されている！！」'],
    [123.6, 127.1, '定時！退勤！絶対退勤！'],
    [127.1, 130.7, 'サービス残業 サービス終了！'],
    [130.8, 134.4, 'ジャンプ！スライド！緊急ガード！'],
    [134.4, 138.0, '有給届を撒き散らせ！'],
    [138.1, 141.7, '走れ！走れ！終電まで！'],
    [141.8, 145.4, '追いかけてくる役員たち！'],
    [145.5, 149.0, 'オリンピックで活かしたい！'],
    [149.1, 152.8, '絶対！絶対！残業させないマン！'],
    [152.8, 156.5, '退職届は最終兵器！'],
    [156.6, 158.5, '報告！連絡！相談！'],
    [158.5, 160.4, '根回し！稟議！承認！'],
    [160.4, 162.2, '上司の承認の承認待ち'],
    [162.2, 164.0, '承認した人 今日休み！'],
    [164.1, 165.9, 'KPI！ PDCA！'],
    [165.9, 167.7, 'DXしても印鑑いるじゃん！'],
    [167.7, 169.6, 'ペーパーレスの説明資料'],
    [169.6, 171.4, 'なぜか全員分コピーした！'],
    [171.4, 173.2, '働き方改革！意識改革！'],
    [173.2, 175.1, 'まずは部長の帰宅から！'],
    [175.4, 178.6, '母さん……僕は今日も走っています。'],
    [178.7, 181.7, '学生時代、陸上部に入っておけばよかった。'],
    [181.8, 185.9, '会社員になって自己ベスト更新するとは…'],
    [186.1, 189.7, '定時！退勤！完全退勤！'],
    [189.8, 193.4, 'ついに見えたぞ駅の改札！'],
    [193.5, 197.1, '部長も課長も振り切って'],
    [197.1, 200.7, '今夜はビールで優勝だ！'],
    [200.8, 204.4, '走れ！走れ！自由のため！'],
    [204.5, 208.1, 'どんなに偉い役職よりも'],
    [208.1, 211.7, '布団の中が最高だ！'],
    [211.8, 215.5, '絶対！絶対！残業させないマン！'],
    [215.5, 219.2, '明日もきっと逃げ切るぜ！'],
    [222.2, 224.3, 'ガタンゴトン……。'],
    [224.4, 226.8, '俺「……やっと帰れる。」'],
    [226.8, 228.6, '（スマートフォンの着信音）'],
    [228.6, 230.3, '部長「今、電車？」'],
    [230.3, 231.9, '俺「……。」'],
    [232.0, 234.7, '部長「オンラインなら会議できるよね？」'],
    [234.8, 237.5, 'GAME OVER.']
];

const LYRIC_TRACKS = {
    vocal: vocalLines,
    theme: themeLines
};

// Sneak Out の2ミックスは位置を共有し、主題歌は独立したフル楽曲として再生する。
class GameMusic {
    constructor(onFailure) {
        this.onFailure = onFailure;
        this.files = {
            theme: './audio/zangyo-theme.mp3',
            inst: './audio/sneak-out-inst.mp3',
            vocal: './audio/sneak-out-vocal.mp3'
        };
        const saved = localStorage.getItem('no_overtime_bgm');
        this.mode = (saved === 'auto' || Object.hasOwn(this.files, saved)) ? saved : 'auto';
        this.showLyrics = localStorage.getItem('no_overtime_lyrics') !== 'off';
        this.tracks = {};
        this.active = null;
        this.activeKey = null;
        this.offset = 0;
        this.volume = .52;
    }

    setMode(mode) {
        if (this.mode === mode) return;
        const prev = this.activeKey;
        this.mode = mode;
        localStorage.setItem('no_overtime_bgm', mode);
        if (prev && !this.sameMix(prev, mode)) {
            this.offset = 0;
        }
    }

    sameMix(a, b) {
        return (a === 'inst' || a === 'vocal') && (b === 'inst' || b === 'vocal');
    }

    trackFor(day) {
        if (Object.hasOwn(this.files, this.mode)) return this.mode;
        const rotation = ['theme', 'inst', 'vocal'];
        return rotation[Math.floor((day - 1) / 3) % rotation.length];
    }

    // ゲーム内時間と切り離して、ヒットストップ・途中からの歌入り・ループにも追従。
    get position() {
        if (!this.active) return this.offset;
        if (!this.active.buffer) return this.active.currentTime;
        return Math.max(0, this.ctx.currentTime - this.origin) % this.active.buffer.duration;
    }

    currentLyric() {
        const track = this.active;
        if (!this.showLyrics || !track) return '';
        const key = track.buffer ? track.key : this.activeKey;
        const lines = LYRIC_TRACKS[key];
        if (!lines) return '';
        if (track.buffer) {
            if (track.gain.gain.value < .08 || this.ctx.state !== 'running') return '';
        } else if (track.paused || track.seeking || track.readyState < 2) {
            return '';
        }
        const time = this.position;
        for (const [start, end, line] of lines) {
            if (time < start) break;
            if (time < end) return line;
        }
        return '';
    }

    load(key) {
        if (this.tracks[key]) return this.tracks[key];
        const url = this.files[key];
        // HTMLの直接起動ではローカルMP3をfetchできないため、ブラウザのプレイヤーを使う。
        if (!this.ctx || location.protocol === 'file:') {
            const audio = new Audio(url);
            audio.preload = 'auto';
            audio.loop = true;
            audio.volume = this.volume;
            audio.onerror = () => {
                if (this.active === audio) this.fail(key);
            };
            return this.tracks[key] = audio;
        }
        const track = fetch(url).then(response => {
            if (!response.ok) throw new Error(response.statusText);
            return response.arrayBuffer();
        }).then(bytes => this.ctx.decodeAudioData(bytes)).catch(() => {
            delete this.tracks[key];
            return null;
        });
        return this.tracks[key] = track;
    }

    async play(ctx, day) {
        this.ctx = ctx;
        const key = this.trackFor(day);
        const next = this.trackFor(day + 1);
        if (next !== key) this.load(next); // 交代の1日前にだけ次の曲を先読み
        if (this.request === key) return;
        this.request = key;
        const track = this.load(key);
        if (track instanceof HTMLAudioElement) {
            this.playMedia(key, track);
            return;
        }
        const buffer = await track;
        if (this.request !== key || this.active?.buffer === buffer) return;
        if (!buffer) return this.fail(key);

        const old = this.active;
        const now = ctx.currentTime;
        const when = now + .015;
        const sharePosition = old ? this.sameMix(old.key, key) : (this.activeKey === key || this.sameMix(this.activeKey, key));
        if (!old) {
            this.origin = when - (sharePosition ? this.offset : 0);
        } else if (!sharePosition) {
            this.origin = when;
        }
        const source = ctx.createBufferSource();
        source.buffer = buffer;
        source.loop = true;
        const gain = ctx.createGain();
        source.connect(gain).connect(ctx.destination);
        const fadeSec = old ? (sharePosition ? .7 : 1.0) : .025;
        gain.gain.setValueAtTime(0, when);
        gain.gain.linearRampToValueAtTime(this.volume, when + fadeSec);
        source.start(when, Math.max(0, when - this.origin) % buffer.duration);
        if (old) {
            old.gain.gain.setValueAtTime(this.volume, when);
            old.gain.gain.linearRampToValueAtTime(0, when + fadeSec);
            old.source.stop(when + fadeSec);
            this.fading = old;
            old.source.onended = () => {
                if (this.fading === old) this.fading = null;
            };
        }
        this.active = { key, source, gain, buffer };
        this.activeKey = key;
    }

    playMedia(key, audio) {
        const old = this.active;
        const sharePosition = old ? this.sameMix(this.activeKey, key) : (this.activeKey === key || this.sameMix(this.activeKey, key));
        const position = old ? (sharePosition ? old.currentTime : 0) : (sharePosition ? this.offset : 0);
        if (audio.error) return this.fail(key);
        audio.currentTime = position;
        audio.volume = old ? 0 : this.volume;
        this.active = audio;
        this.activeKey = key;
        this.fading = old;
        const playback = this.playback = audio.play();
        playback.then(() => {
            if (this.playback !== playback || !old) return;
            const start = performance.now();
            const fadeMs = sharePosition ? 140 : 420;
            const fade = () => {
                const t = Math.min(1, (performance.now() - start) / fadeMs);
                old.volume = this.volume * (1 - t);
                audio.volume = this.volume * t;
                if (t < 1) this.frame = requestAnimationFrame(fade);
                else {
                    old.pause();
                    this.fading = null;
                }
            };
            fade();
        }).catch(() => {
            if (this.playback === playback) this.fail(key);
        });
    }

    fail(key) {
        delete this.tracks[key];
        this.pause();
        this.onFailure();
    }

    pause(rewind = false) {
        const active = this.active;
        this.offset = rewind ? 0 : this.position;
        if (rewind) this.activeKey = null;
        cancelAnimationFrame(this.frame);
        for (const track of [active, this.fading]) {
            if (track?.source) track.source.stop();
            else track?.pause();
        }
        this.active = this.fading = this.request = this.playback = null;
    }
}
