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
    master = ctx.createGain(); master.gain.value = muted ? 0 : .74;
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
    timp(t, v, m) { const g = env(t, .003, v, .5), o = osc('sine', hz(m) * 1.3, t, .6, g); o.frequency.exponentialRampToValueAtTime(hz(m), t + .06); g.connect(musicBus); },
  };

  const ok = () => ctx && ctx.state === 'running';
  const now = () => ctx.currentTime + .005;
  const safe = fn => (...a) => { if (ok()) fn(...a); };
  const arp = (ms, gap, v, inst = 'bell', d = .2) => ms.forEach((m, i) => I[inst](m, now() + i * gap, v, d, sfxBus));

  const fx = {
    jump: safe(() => { const t = now(), g = env(t, .004, .13, .16), o = osc('sine', 330, t, .2, g); o.frequency.exponentialRampToValueAtTime(720, t + .12); g.connect(sfxBus); }),
    flap: safe(() => { const t = now(); hiss(t, .1, .22, 'bandpass', 900, .8); hiss(t + .09, .1, .16, 'bandpass', 700, .8); }),
    land: safe(m => { I.piano(m, now(), .16, .1, sfxBus); }),
    shoot: safe(m => { I.bell(m, now(), .13, .1, sfxBus); I.piano(m, now(), .14, .1, sfxBus); }),
    charged: safe(() => arp([84, 88, 91], .04, .07)),
    chord: safe(ms => { ms.forEach((m, i) => { I.piano(m, now() + i * .018, .34, .7, sfxBus); I.bell(m + 12, now() + i * .018, .07, .5, sfxBus); }); }),
    friend: safe(ms => arp(ms, .055, .14)),
    poke: safe(() => { const t = now(), g = env(t, .003, .12, .1), o = osc('triangle', 520, t, .14, g); o.frequency.exponentialRampToValueAtTime(880, t + .06); g.connect(sfxBus); }),
    stomp: safe(() => { const t = now(), g = env(t, .003, .26, .2), o = osc('triangle', 200, t, .26, g); o.frequency.exponentialRampToValueAtTime(620, t + .16); g.connect(sfxBus); }),
    drum: safe(() => { const t = now(), g = env(t, .003, .3, .34), o = osc('sine', 140, t, .4, g); o.frequency.exponentialRampToValueAtTime(860, t + .3); g.connect(sfxBus); hiss(t, .12, .26, 'bandpass', 2200, .6); }),
    hurt: safe(() => { for (const m of [40, 41, 46]) I.piano(m, now(), .32, .2, sfxBus); const t = now() + .05, g = env(t, .01, .1, .3), o = osc('triangle', 500, t, .36, g); o.frequency.exponentialRampToValueAtTime(190, t + .3); g.connect(sfxBus); }),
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
    setMuted(v) { muted = v; if (ctx) master.gain.setTargetAtTime(v ? 0 : .74, ctx.currentTime, .02); },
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
    if (song.style === 'box') {
      piano([low(c, 48), low(c, 48, 2), low(c, 48, 1) + 12, low(c, 48, 2)][k % 4], t, .2, spb * .5, bus);
      if (k % 4 === 0) pizz(low(c, 36), t, .3, .3, bus);
      if (k % 2) D.hat(t, .035);
      if (hot && k % 4 === 0) D.kick(t, .3);
      if (hot && k % 4 === 2) D.snare(t, .07);
    } else if (song.style === 'elise') {
      if (c) {
        if (k < 3) piano([low(c, 45), low(c, 45, 2), low(c, 45) + 12][k], t, .26, spb * .8, bus);
        if (k === 0) pizz(low(c, 33), t, .26, .3, bus);
        if (hot && (k === 2 || k === 4)) pizz(low(c, 57, k === 2 ? 1 : 2), t, .12, .2, bus);
      }
      if (k === 0) D.kick(t, hot ? .3 : .16);
      if (k === 2 || k === 4) D.hat(t, .04);
      if (hot && k === 4) D.snare(t, .06);
    } else if (song.style === 'king' || song.style === 'march') {
      if (k % 2 === 0) pizz(low(c, 33, k % 4 ? 2 : 0), t, .34, .3, bus);
      else if (hot || song.style === 'march') for (const i of [0, 1, 2]) piano(low(c, 55, i), t, .1, .1, bus);
      if (k === 0) D.timp(t, .22, low(c, 36));
      D.hat(t, k % 2 ? .045 : .025);
      if (k % 4 === 0) D.kick(t, .3);
      if (hot && k % 4 === 2) D.snare(t, .1);
      if (song.style === 'march' && k % 4 === 2) D.clap(t, .1);
    } else if (song.style === 'lull') {
      if (k === 0) piano(low(c, 41), t, .2, spb * 2.5, bus);
      if (k === 2 || k === 4) for (const i of [1, 2]) piano(low(c, 53, i), t, .1, spb * .8, bus);
    }
    if (song.auto) {
      for (const n of song.mel) if (n.b >= s - 1e-6 && n.b < s + .5 - 1e-6) {
        const tn = t + (n.b - s) * spb, box = song.style === 'lull';
        if (box) Snd.I.bell(n.m + 12, tn, .13, n.d * spb, bus);
        piano(n.m, tn, box ? .2 : .42, n.d * spb, bus);
        if (song.choir) { choir(n.m, tn, .05, n.d * spb, bus); if (c) choir(low(c, 60, 1), tn, .03, n.d * spb, bus); }
      }
    }
  }

  return {
    chordNow, tones,
    get song() { return song; },
    set heat(v) { heat = v; },
    start(sg, { introBeats = 0, at = 0, loop = false } = {}) { song = sg; intro = introBeats; next = Math.ceil(at * 2 - 1e-6) / 2; loops = loop; lat = null; heat = 0; },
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
