'use strict';
/* 소리 엔진: 녹음 파일 없이 모든 소리를 코드로 만듭니다. */

const Snd = (() => {
  let ctx = null, master, musicBus, sfxBus, send, noise;
  let muted = false;
  const piano = [];                       // 미리 만들어 둔 피아노 음 [{m, buf}]
  const hz = m => 440 * 2 ** ((m - 69) / 12);

  /* 배음을 더해서 피아노 음을 만든다 (배음마다 다르게 사라지고, 살짝 어긋난 조율) */
  function makePiano(m) {
    const sr = ctx.sampleRate, f0 = hz(m);
    const len = m < 50 ? 2.6 : m < 70 ? 2.1 : m < 85 ? 1.5 : 1.0;
    const n = sr * len | 0, d = new Float32Array(n);
    const B = .00028 * 2 ** ((m - 60) / 14);
    const kMax = Math.min(18, Math.floor(sr * .42 / f0));
    const tau = .62 * 2 ** ((60 - m) / 20);
    for (let k = 1; k <= kMax; k++) {
      const fk = f0 * k * Math.sqrt(1 + B * k * k);
      const amp = k ** -1.15 * (Math.abs(Math.sin(Math.PI * k / 7.3)) + .12) * Math.exp(-fk / 4200);
      if (amp < .0008) continue;
      const w = 2 * Math.PI * fk / sr, c2 = 2 * Math.cos(w);
      let s1 = 0, s2 = -Math.sin(w);
      let e1 = amp * .72, e2 = amp * .28;
      const r1 = Math.exp(-1 / (sr * tau / (1 + .22 * k))), r2 = Math.exp(-1 / (sr * tau * 3.2 / (1 + .3 * k)));
      for (let i = 0; i < n; i++) {
        const s = c2 * s1 - s2; s2 = s1; s1 = s;
        d[i] += s * (e1 + e2); e1 *= r1; e2 *= r2;
      }
    }
    let lp = 0, pk = 0;                   // 해머가 줄을 때리는 '톡' 소리
    for (let i = 0; i < sr * .025; i++) {
      lp += ((Math.random() * 2 - 1) - lp) * .12;
      d[i] += lp * .5 * Math.exp(-i / (sr * .006));
    }
    const att = sr * .0015, fade = sr * .08;
    for (let i = 0; i < n; i++) {
      if (i < att) d[i] *= i / att;
      if (n - i < fade) d[i] *= (n - i) / fade;
      pk = Math.max(pk, Math.abs(d[i]));
    }
    const buf = ctx.createBuffer(1, n, sr), o = buf.getChannelData(0);
    for (let i = 0; i < n; i++) o[i] = d[i] / pk * .9;
    return buf;
  }

  function build(c) {
    ctx = c;
    master = ctx.createGain(); master.gain.value = muted ? 0 : .58;
    const comp = ctx.createDynamicsCompressor();
    comp.threshold.value = -14; comp.ratio.value = 4; comp.attack.value = .004; comp.release.value = .18;
    master.connect(comp); comp.connect(ctx.destination);
    musicBus = ctx.createGain(); musicBus.gain.value = .9; musicBus.connect(master);
    sfxBus = ctx.createGain(); sfxBus.gain.value = .9; sfxBus.connect(master);
    // 작은 음악당 울림
    const sr = ctx.sampleRate, L = sr * 1.5 | 0, ir = ctx.createBuffer(2, L, sr);
    for (let ch = 0; ch < 2; ch++) {
      const d = ir.getChannelData(ch); let lp = 0;
      for (let i = 0; i < L; i++) { lp += ((Math.random() * 2 - 1) - lp) * .45; d[i] = lp * Math.exp(-i / (sr * .32)); }
    }
    const conv = ctx.createConvolver(); conv.buffer = ir;
    send = ctx.createGain(); send.gain.value = .22; send.connect(conv); conv.connect(master);
    musicBus.connect(send); sfxBus.connect(send);
    noise = ctx.createBuffer(1, sr, sr);
    const nd = noise.getChannelData(0);
    for (let i = 0; i < sr; i++) nd[i] = Math.random() * 2 - 1;
    for (let m = 33; m <= 99; m += 6) piano.push({ m, buf: makePiano(m) });
  }

  function init() {
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      try { build(new AC({ latencyHint: 'interactive' })); } catch (e) { ctx = null; return; }
    }
    if (ctx.state !== 'running') ctx.resume().catch(() => {});
  }

  const env = (t, a, v, d) => {
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(v, t + a);
    g.gain.exponentialRampToValueAtTime(0.0001, t + a + d);
    return g;
  };
  const osc = (type, f, t, d, g, det = 0) => {
    const o = ctx.createOscillator(); o.type = type; o.frequency.setValueAtTime(f, t); o.detune.value = det;
    o.connect(g); o.start(t); o.stop(t + d); return o;
  };
  const hiss = (t, d, v, type, f, q = 1, bus = sfxBus) => {
    const s = ctx.createBufferSource(); s.buffer = noise; s.loop = true;
    const fl = ctx.createBiquadFilter(); fl.type = type; fl.frequency.setValueAtTime(f, t); fl.Q.value = q;
    const g = env(t, .004, v, d); s.connect(fl); fl.connect(g); g.connect(bus);
    s.start(t, Math.random() * .5); s.stop(t + d + .05); return fl;
  };

  const I = {
    piano(m, t, v, d, bus) {
      let p = piano[0];
      for (const q of piano) if (Math.abs(q.m - m) < Math.abs(p.m - m)) p = q;
      const s = ctx.createBufferSource(); s.buffer = p.buf; s.playbackRate.value = 2 ** ((m - p.m) / 12);
      const g = ctx.createGain(); g.gain.setValueAtTime(v, t);
      g.gain.setValueAtTime(v, t + d); g.gain.exponentialRampToValueAtTime(.0001, t + d + .35);
      s.connect(g); g.connect(bus); s.start(t); s.stop(t + d + .4);
    },
    lead(m, t, d) {                       // 먹은 음표의 소리: 또렷한 피아노에 오르골을 살짝
      I.piano(m, t, .76, d, musicBus); I.piano(m + 12, t, .12, d * .6, musicBus); I.bell(m + 12, t, .085, .2, musicBus);
    },
    gloom(m, t, d, k) {                   // 대장전에서 먹은 음: 낮고 먹먹한 피아노에 한숨 같은 목소리. 기분(k)이 풀릴수록 밝아진다
      I.piano(m, t, .5 + k * .2, d, musicBus); I.piano(m - 12, t, .42 - k * .22, d * 1.3, musicBus); I.choir(m - 12, t, .05 * (1 - k), d * 1.2, musicBus); if (k > .5) I.bell(m + 12, t, .07 * k, .2, musicBus);
    },
    pad(m, t, v, d, bus) {                // 반주용 부드러운 현악기
      const g = ctx.createGain(), f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 620; f.Q.value = .4;
      g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(v, t + .09); g.gain.setValueAtTime(v, t + Math.max(.1, d - .1)); g.gain.linearRampToValueAtTime(.0001, t + d + .15);
      for (const det of [-7, 7]) osc('sawtooth', hz(m), t, d + .2, f, det); f.connect(g); g.connect(bus);
    },
    bell(m, t, v, d, bus) {               // 오르골
      const f = hz(m), g = env(t, .002, v, .7 + d * .4);
      osc('sine', f, t, 1.6, g);
      const g2 = env(t, .001, v * .35, .22); osc('sine', f * 4.02, t, .4, g2);
      g.connect(bus); g2.connect(bus);
    },
    pizz(m, t, v, d, bus) {
      const g = env(t, .004, v, .32), f = ctx.createBiquadFilter();
      f.type = 'lowpass'; f.frequency.setValueAtTime(1400, t); f.frequency.exponentialRampToValueAtTime(260, t + .25);
      osc('triangle', hz(m), t, .5, f); osc('sawtooth', hz(m), t, .5, f, 4).detune.value = 6;
      f.connect(g); g.connect(bus);
    },
    choir(m, t, v, d, bus) {              // 친구들의 '우~' 합창
      const g = ctx.createGain(), f = ctx.createBiquadFilter();
      f.type = 'lowpass'; f.frequency.value = 1100; f.Q.value = 1.2;
      g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(v, t + .07);
      g.gain.setValueAtTime(v, t + Math.max(.08, d - .04)); g.gain.linearRampToValueAtTime(.0001, t + d + .12);
      const vib = ctx.createOscillator(), vg = ctx.createGain(); vib.frequency.value = 5.6; vg.gain.value = 14;
      vib.connect(vg); vib.start(t); vib.stop(t + d + .2);
      for (const det of [-9, 0, 8]) { const o = osc(det ? 'triangle' : 'sawtooth', hz(m), t, d + .15, f, det); vg.connect(o.detune); }
      f.connect(g); g.connect(bus);
    },
  };
  const D = {
    kick(t, v) { const g = env(t, .002, v, .16), o = osc('sine', 130, t, .2, g); o.frequency.exponentialRampToValueAtTime(46, t + .1); g.connect(musicBus); },
    hat(t, v) { hiss(t, .035, v, 'highpass', 7500, .7, musicBus); },
    snare(t, v) { hiss(t, .1, v, 'bandpass', 2600, .6, musicBus); },
    clap(t, v) { for (const o of [0, .011, .023]) hiss(t + o, .07, v, 'bandpass', 1500, 1.1, musicBus); },
    deok(t, v) { hiss(t, .045, v, 'bandpass', 1900, 2.2, musicBus); hiss(t, .02, v * .7, 'highpass', 4200, .7, musicBus); },     // 장구 채편
    kung(t, v) { const g = env(t, .003, v, .3), o = osc('sine', 150, t, .36, g); o.frequency.exponentialRampToValueAtTime(92, t + .07); g.connect(musicBus); },   // 장구 북편
    cym(t, v) { hiss(t, .32, v, 'highpass', 6200, .5, musicBus); },
    timp(t, v, m) { const g = env(t, .003, v, .5), o = osc('sine', hz(m) * 1.3, t, .6, g); o.frequency.exponentialRampToValueAtTime(hz(m), t + .06); g.connect(musicBus); },
  };

  const ok = () => ctx && ctx.state === 'running';
  const now = () => ctx.currentTime + .005;
  const safe = fn => (...a) => { if (ok()) fn(...a); };
  const arp = (ms, gap, v, inst = 'bell', d = .2) => ms.forEach((m, i) => I[inst](m, now() + i * gap, v, d, sfxBus));

  const duck = (v, d) => { const g = musicBus.gain, t = now(); g.cancelScheduledValues(t); g.setTargetAtTime(.9 * v, t, .012); g.setTargetAtTime(.9, t + d * .5, d * .25); };   // 잠깐 음악을 낮춰 효과음이 또렷하게

  const fx = {
    jump: safe(() => { const t = now(), g = env(t, .004, .13, .16), o = osc('sine', 330, t, .2, g); o.frequency.exponentialRampToValueAtTime(720, t + .12); g.connect(sfxBus); }),
    flap: safe(() => { const t = now(); hiss(t, .1, .22, 'bandpass', 900, .8); hiss(t + .09, .1, .16, 'bandpass', 700, .8); }),
    land: safe(() => { const t = now(), g = env(t, .002, .14, .07), o = osc('sine', 150, t, .1, g); o.frequency.exponentialRampToValueAtTime(70, t + .06); g.connect(sfxBus); hiss(t, .03, .05, 'bandpass', 700, .8); }),
    shoot: safe(() => { const t = now(); hiss(t, .035, .3, 'bandpass', 2400, 3); hiss(t + .045, .05, .22, 'bandpass', 3000, 3); }),
    charged: safe(() => arp([84, 88, 91], .04, .07)),
    chord: safe(ms => { D.cym(now(), .1); ms.forEach((m, i) => I.piano(m, now() + i * .014, .3, .5, sfxBus)); }),
    pick: safe((m, t, n) => { hiss(t, .05, .05 + Math.min(.05, n * .002), 'highpass', 8200, .7); const g = env(t, .002, .045, .16); osc('sine', hz(m + 24), t, .2, g); g.connect(sfxBus); }),      // 음표를 먹을 때 반짝: 그 음의 두 옥타브 위라 가락을 흐리지 않는다
    friend: safe((ms = [84, 88, 91]) => { const t = now(), g = env(t, .003, .3, .13), o = osc('sine', 210, t, .18, g); o.frequency.exponentialRampToValueAtTime(70, t + .1); g.connect(sfxBus); const g2 = env(t, .004, .16, .13), o2 = osc('sine', 620, t, .2, g2); o2.frequency.exponentialRampToValueAtTime(1700, t + .12); g2.connect(sfxBus); hiss(t, .12, .12, 'highpass', 5200, .6); arp(ms, .045, .075); }),
    toss: safe(high => { const t = now(), f = hiss(t, .28, .2, 'bandpass', high ? 1600 : 700, 1.4); f.frequency.linearRampToValueAtTime(high ? 3200 : 1500, t + .24); const g = env(t, .01, .12, .22), o = osc('triangle', high ? 420 : 240, t, .3, g); o.frequency.exponentialRampToValueAtTime(high ? 800 : 130, t + .22); g.connect(sfxBus); }),
    doom: safe(() => { const t = now(); duck(.25, 1.2); for (let i = 0; i < 9; i++) { const g = env(t + i * .07, .003, .1 + i * .03, .3), o = osc('sine', 74, t + i * .07, .4, g); o.frequency.exponentialRampToValueAtTime(48, t + i * .07 + .1); g.connect(sfxBus); } for (const m of [36, 42, 48, 51]) I.piano(m, t + .66, .4, 1.4, sfxBus); const g = env(t, .3, .09, .9), o = osc('sawtooth', 310, t, 1.3, g); o.frequency.exponentialRampToValueAtTime(70, t + 1.2); g.connect(sfxBus); hiss(t + .66, .9, .16, 'lowpass', 500, .6); }),
    poke: safe(() => { const t = now(), g = env(t, .003, .12, .1), o = osc('triangle', 520, t, .14, g); o.frequency.exponentialRampToValueAtTime(880, t + .06); g.connect(sfxBus); }),
    stomp: safe(() => { const t = now(), g = env(t, .003, .26, .2), o = osc('triangle', 200, t, .26, g); o.frequency.exponentialRampToValueAtTime(620, t + .16); g.connect(sfxBus); }),
    hurt: safe(() => { const t = now(); duck(.35, .45); for (const m of [40, 41, 46, 47]) I.piano(m, t, .4, .25, sfxBus); const g0 = env(t, .002, .5, .2), o0 = osc('sine', 170, t, .26, g0); o0.frequency.exponentialRampToValueAtTime(42, t + .15); g0.connect(sfxBus); hiss(t, .12, .3, 'bandpass', 900, .7); const g = env(t + .05, .01, .17, .34), o = osc('triangle', 640, t + .05, .42, g); o.frequency.exponentialRampToValueAtTime(150, t + .36); g.connect(sfxBus); }),
    heart: safe(() => arp([76, 79, 84, 88], .07, .15)),
    clef: safe(() => arp([72, 76, 79, 84, 88, 91, 96], .06, .15)),
    fever: safe(() => { const w = [0, 2, 4, 5, 7, 9, 11]; for (let i = 0; i < 24; i++) I.piano(60 + 12 * (i / 7 | 0) + w[i % 7], now() + i * .026, .2 + i * .006, .15, sfxBus); }),
    feverEnd: safe(() => { const w = [0, 2, 4, 5, 7, 9, 11]; for (let i = 0; i < 12; i++) { const k = 13 - i; I.piano(60 + 12 * (k / 7 | 0) + w[k % 7], now() + i * .03, .16, .1, sfxBus); } }),
    rescue: safe(() => { for (let i = 0; i < 4; i++) hiss(now() + i * .1, .08, .16, 'bandpass', 800, .8); arp([67, 71, 74], .1, .1); }),
    shh: safe(() => { const f = hiss(now(), .5, .3, 'bandpass', 5200, .7); f.frequency.linearRampToValueAtTime(3600, now() + .5); }),
    ring: safe(() => { for (let i = 0; i < 9; i++) { const t = now() + i * .045, g = env(t, .002, .07, .05); osc('square', i % 2 ? 1480 : 1760, t, .07, g); g.connect(sfxBus); } }),
    boing: safe(() => { const t = now(), g = env(t, .003, .18, .3), o = osc('triangle', 260, t, .4, g); o.frequency.setValueAtTime(260, t); o.frequency.linearRampToValueAtTime(420, t + .08); o.frequency.linearRampToValueAtTime(240, t + .28); g.connect(sfxBus); }),
    ui: safe((m = 76) => { I.piano(m, now(), .3, .15, sfxBus); I.bell(m + 12, now(), .05, .1, sfxBus); }),
    clap: safe(() => { for (let i = 0; i < 26; i++) hiss(now() + i * .06 + Math.random() * .05, .05, .05 + Math.random() * .07, 'bandpass', 1200 + Math.random() * 900, 1.1); }),
    cheer: safe(() => { const t = now(); for (let i = 0; i < 6; i++) { const f = 420 + Math.random() * 380, g = env(t + i * .03, .08, .035, .5), o = osc('triangle', f, t + i * .03, .7, g); o.frequency.linearRampToValueAtTime(f * 1.5, t + .3); g.connect(sfxBus); } }),
    key: safe((m, v = .4) => { I.piano(m, now(), v, .5, sfxBus); }),
  };

  return {
    init, fx, I, D, ok, _build: build,
    get ctx() { return ctx; }, get music() { return musicBus; },
    get muted() { return muted; },
    setMuted(v) { muted = v; if (ctx) master.gain.setTargetAtTime(v ? 0 : .58, ctx.currentTime, .02); },
    suspend() { if (ctx && ctx.state === 'running') ctx.suspend().catch(() => {}); },
    resume() { if (ctx && ctx.state !== 'running') ctx.resume().catch(() => {}); },
  };
})();

/* 반주 연주자: 게임의 '박'을 따라 조금 앞서 반주를 예약합니다. */
const Music = (() => {
  let song = null, intro = 0, next = 0, lat = null, loops = false, heat = 0;

  // 게임 박 -> 곡 안의 박
  const songBeat = b => {
    let s = b - intro;
    if (s >= song.len && loops) s = (s - song.len) % (song.loop || song.len);
    return s;
  };
  const chordNow = b => {
    if (!song) return { root: 0, iv: [0, 4, 7] };
    const s = songBeat(Math.max(b, intro));
    return Songs.chordAt(song.ch, s) || { root: 9, iv: [0, 3, 7] };
  };
  const tones = (b, base, n) => {         // base 위로 화음 구성음 n개
    const c = chordNow(b), out = [];
    for (let m = base; out.length < n; m++) if (c.iv.some(i => (c.root + i) % 12 === m % 12)) out.push(m);
    return out;
  };
  const low = (c, base, k = 0) => { let m = base + ((c.root - base) % 12 + 12) % 12; return m + (c.iv[k] || 0); };

  function step(b, t, spb) {
    const s = songBeat(b), pre = s < 0, bus = Snd.music, { piano, pizz, choir } = Snd.I, D = Snd.D;
    if (!pre && s >= song.len) return;
    const pos = ((b - intro) % song.bar + song.bar) % song.bar, k = Math.round(pos * 2);
    const c = pre ? song.ch.find(x => x.c).c : Songs.chordAt(song.ch, s);
    const hot = heat + (s >= (song.pass || 1e9) ? 1 : 0);
    /* 반주는 낮은 자리에서 뜯는 베이스, 부드러운 현, 북으로만. 가락은 여기서 절대 연주하지 않는다 */
    const { pad } = Snd.I, sb = song.style, far = pre ? 0 : 1;
    const bass = (v = .34, i = 0) => c && pizz(low(c, 33, i), t, v, .3, bus), chop = (v = .085) => c && [0, 1, 2].forEach(i => pizz(low(c, 50, i), t, v, .2, bus));
    const hold = (len, v = .035) => c && far && [0, 1, 2].forEach(i => pad(low(c, 48, i), t, v, len * spb, bus));
    if (sb === 'box') {                                     // 작은 별: 아장아장
      if (k % 4 === 0) bass(.36); else if (k % 4 === 2) { chop(.09); D.snare(t, hot ? .07 : .03); } if (k === 4) bass(.3, 2);
      if (k % 4 === 0) hold(2); D.hat(t, k % 2 ? .03 : .018); if (hot && k % 4 === 0) D.kick(t, .28);
    } else if (sb === 'sema') {                             // 아리랑: 세마치장단 (덩 - 덩 덕 쿵 덕)
      if (k === 0) { bass(.34); hold(3, .04); D.kung(t, .5); D.deok(t, .2); } else if (k === 2) { D.kung(t, .4); D.deok(t, .16); } else if (k === 4) { D.kung(t, .32); bass(.2, 2); } else if (k === 3 || k === 5) D.deok(t, hot ? .22 : .16);
    } else if (sb === 'march' || sb === 'king') {
      if (k % 2 === 0) bass(.34, k % 4 ? 2 : 0); else chop(hot || sb === 'march' ? .1 : .05); if (k % 4 === 0) { D.kick(t, .3); hold(2, hot ? .034 : .022); } if (k === 0) c && D.timp(t, .22, low(c, 36));
      D.hat(t, k % 2 ? .04 : .022); if (k % 4 === 2) hot || sb === 'march' ? D.snare(t, .09) : D.hat(t, .06); if (sb === 'march' && hot && k % 4 === 2) D.clap(t, .08);
    } else if (sb === 'waltz') {                            // 미뉴에트: 사뿐사뿐
      if (k === 0) { bass(.36); hold(3, .026); D.kick(t, hot ? .24 : .14); } else if (k === 2 || k === 4) { chop(.09); D.hat(t, .05); } if (hot && k === 4) D.snare(t, .05);
    } else if (sb === 'swan') {                             // 백조의 호수: 잔물결
      if (k === 0 || k === 4) { hold(2, .05); bass(.3, k ? 2 : 0); } else if (k % 2) c && pizz(low(c, 45, (k >> 1) % 3), t, .085, .2, bus); if (hot && k === 0) c && D.timp(t, .26, low(c, 36)); if (hot && k % 2 === 0) D.hat(t, .035); if (k === 4) D.cym(t, hot ? .035 : .015);
    } else if (sb === 'elise') {
      if (k === 0) { bass(.36); hold(3, .034); D.kick(t, hot ? .3 : .18); } else if (k === 2) chop(.075); else if (k === 4) { chop(.055); if (hot) D.snare(t, .06); } if (k % 2 === 0) D.hat(t, .036);
    } else if (sb === 'galop') {                            // 캉캉: 쿵짝쿵짝
      if (k % 2 === 0) { bass(.38, k ? 2 : 0); D.kick(t, .32); } else { chop(.12); D.snare(t, hot ? .12 : .08); } if (k === 0) hold(2, .02); D.hat(t, .03); if (hot && k === 2) D.clap(t, .08);
    } else if (sb === 'turk') {                             // 터키 행진곡: 큰북과 방울
      if (k === 0) { bass(.4); D.kick(t, .4); D.cym(t, hot ? .07 : .04); } else chop(k === 2 ? .12 : .08); if (k === 2) D.snare(t, .1); D.hat(t, k % 2 ? .05 : .03);
    } else if (sb === 'gloom') {                           // 대장이 망쳐 놓은 노래: 심장 소리, 낮은 현과 한숨. 기분이 풀리면 박자가 살아난다
      if (k === 0 || k === 1) D.kick(t, k ? .2 : .34); if (k === 0) { c && D.timp(t, pre ? .3 : .2, low(c, 33)); D.cym(t, .012); }
      if (!pre) { if (k === 0) { bass(.36); hold(song.bar, .05); c && choir(low(c, 45, 1), t, .03, song.bar * spb, bus); } else if (k % 2 === 0) c && pizz(low(c, 45, (k >> 1) % 3), t, .09, .2, bus); if (heat) { D.hat(t, k % 2 ? .035 : .02); if (k % 4 === 2) D.snare(t, .05); } }
    } else if (sb === 'lull') {
      if (k === 0) piano(low(c, 41), t, .2, spb * 2.5, bus); if (k === 2 || k === 4) for (const i of [1, 2]) piano(low(c, 53, i), t, .1, spb * .8, bus);
    }
    if (song.auto) {                       // 메뉴 음악과 음악회에서만 가락을 저절로 연주한다
      for (const q of song.mel) if (q.b >= s - 1e-6 && q.b < s + .5 - 1e-6) {
        const tn = t + (q.b - s) * spb;
        if (sb === 'lull') { Snd.I.bell(q.m + 12, tn, .13, q.d * spb, bus); piano(q.m, tn, .2, q.d * spb, bus); }
        else { if (!q.miss) Snd.I.lead(q.m, tn, q.d * spb); choir(q.m, tn, q.miss ? .07 : .04, q.d * spb, bus); if (c) choir(low(c, 57, 1), tn, .022, q.d * spb, bus); }
      }
    }
  }

  return {
    chordNow, tones,
    get song() { return song; },
    set heat(v) { heat = v; },
    start(sg, { introBeats = 0, at = 0, loop = false } = {}) { song = sg; intro = introBeats; next = Math.ceil(at * 2 - 1e-6) / 2; loops = loop; lat = null; heat = sg.heat || 0; },
    stop() { song = null; },
    // 앞으로 올 박 b가 울릴 오디오 시각
    timeAt(b, beat, bps) { return Math.max(Snd.ctx.currentTime, performance.now() / 1000 + lat + (b - beat) / bps); },
    update(beat, bps) {
      if (!song) return;
      if (!Snd.ok()) { next = Math.max(next, Math.ceil(beat * 2) / 2); lat = null; return; }
      const raw = Snd.ctx.currentTime - performance.now() / 1000 + .02;
      if (lat === null || Math.abs(raw - lat) > .09) lat = raw; else lat += (raw - lat) * .03;
      while (next < beat + .2 * bps) {
        if (next >= beat - .1) step(next, this.timeAt(next, beat, bps), 1 / bps);
        next += .5;
      }
    },
  };
})();
