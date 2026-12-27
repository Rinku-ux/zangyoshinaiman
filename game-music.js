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

// Sneak Out の2つのミックスは曲頭・テンポ・長さが同じ。再生位置を共有する。
class GameMusic {
    constructor(onFailure) {
        this.onFailure = onFailure;
        this.files = {
            inst: './audio/sneak-out-inst.mp3',
            vocal: './audio/sneak-out-vocal.mp3'
        };
        const saved = localStorage.getItem('no_overtime_bgm');
        this.mode = Object.hasOwn(this.files, saved) ? saved : 'auto';
        this.showLyrics = localStorage.getItem('no_overtime_lyrics') !== 'off';
        this.tracks = {};
        this.active = null;
        this.offset = 0;
        this.volume = .52;
    }

    trackFor(day) {
        if (this.mode === 'vocal' || this.mode === 'inst') return this.mode;
        return Math.floor((day - 1) / 3) % 2 ? 'vocal' : 'inst';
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
        if (track.buffer) {
            if (track.key !== 'vocal' || track.gain.gain.value < .08 || this.ctx.state !== 'running') return '';
        } else if (track !== this.tracks.vocal || track.paused || track.seeking || track.readyState < 2) {
            return '';
        }
        const time = this.position;
        for (const [start, end, line] of vocalLines) {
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
        if (next !== key) this.load(next); // 交代の1日前にだけ次のミックスを先読み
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
        // 同じ伴奏をサンプル単位で揃え、改札音に合わせて約2拍で歌を出し入れする。
        if (!old) this.origin = when - this.offset;
        const source = ctx.createBufferSource();
        source.buffer = buffer;
        source.loop = true;
        const gain = ctx.createGain();
        source.connect(gain).connect(ctx.destination);
        gain.gain.setValueAtTime(0, when);
        gain.gain.linearRampToValueAtTime(this.volume, when + (old ? .7 : .025));
        source.start(when, (when - this.origin) % buffer.duration);
        if (old) {
            old.gain.gain.setValueAtTime(this.volume, when);
            old.gain.gain.linearRampToValueAtTime(0, when + .7);
            old.source.stop(when + .7);
            this.fading = old;
            old.source.onended = () => {
                if (this.fading === old) this.fading = null;
            };
        }
        this.active = { key, source, gain, buffer };
    }

    playMedia(key, audio) {
        const old = this.active;
        const position = old ? old.currentTime : this.offset;
        if (audio.error) return this.fail(key);
        audio.currentTime = position;
        audio.volume = old ? 0 : this.volume;
        this.active = audio;
        this.fading = old;
        const playback = this.playback = audio.play();
        playback.then(() => {
            if (this.playback !== playback || !old) return;
            // HTMLAudioの出力クロックは独立しているので、重なりを短くする。
            const start = performance.now();
            const fade = () => {
                const t = Math.min(1, (performance.now() - start) / 140);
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
        cancelAnimationFrame(this.frame);
        for (const track of [active, this.fading]) {
            if (track?.source) track.source.stop();
            else track?.pause();
        }
        this.active = this.fading = this.request = this.playback = null;
    }
}
