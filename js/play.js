'use strict';
/* 달리기 무대: 움직임, 음표 모으기, 친구 만들기, 대장전, 그리고 그 화면 그리기 */

/* 글자 */
function txt(c, s, x, y, size, fill = '#fffaf0', o = {}) {
  c.font = `${size}px Jua, "Apple SD Gothic Neo", "Malgun Gothic", sans-serif`;
  c.textAlign = o.align || 'center'; c.textBaseline = 'middle'; c.lineJoin = 'round';
  String(s).split('\n').forEach((l, i, a) => {
    const Y = y + (i - (o.top ? 0 : (a.length - 1) / 2)) * size * 1.28;
    if (o.sw !== 0) { c.strokeStyle = o.stroke || OL; c.lineWidth = o.sw || size * .26; c.strokeText(l, x, Y); }
    c.fillStyle = fill; c.fillText(l, x, Y);
  });
}
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;

/* 반짝이, 하트, 색종이 */
const Fx = {
  list: [],
  add(p) { if (this.list.length < 260) this.list.push(Object.assign({ vx: 0, vy: 0, g: 0, t: 0, life: .7, s: 1, r: 0, vr: 0 }, p)); },
  burst(kind, x, y, n, col, v = 170, o = {}) { if (calm) n = Math.ceil(n / 3); for (let i = 0; i < n; i++) { const a = i / n * TAU + Math.random() * .5, q = v * (.6 + Math.random() * .6); this.add({ kind, x, y, vx: cos(a) * q, vy: sin(a) * q - 40, g: 260, col: Array.isArray(col) ? col[i % col.length] : col, s: .7 + Math.random() * .6, vr: (Math.random() - .5) * 8, life: .5 + Math.random() * .4, ...o }); } },
  confetti(W, x0 = 0, n = 60) { if (calm) n = 14; for (let i = 0; i < n; i++) this.add({ kind: 'conf', x: x0 + Math.random() * W, y: -20 - Math.random() * 160, vx: (Math.random() - .5) * 60, vy: 90 + Math.random() * 120, g: 20, col: NOTE_COLORS[i % 12], s: 1, vr: 4 + Math.random() * 6, life: 4.5 }); },
  update(dt) { for (const p of this.list) { p.t += dt; p.vy += p.g * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.r += p.vr * dt; } this.list = this.list.filter(p => p.t < p.life); },
  draw(c, back) {              // back: 캐릭터 뒤에 그릴 먼지만
    for (const p of this.list) {
      if (back !== undefined && back !== (p.kind === 'puff')) continue;
      const k = 1 - p.t / p.life; c.globalAlpha = Math.min(1, k * 2.2);
      if (p.kind === 'heart') heart(c, p.x, p.y, p.s * .8, p.col, 2.4);
      else if (p.kind === 'star') star(c, p.x, p.y, 9 * p.s, p.col, 2.2, p.r);
      else if (p.kind === 'puff') { c.fillStyle = p.col; c.beginPath(); c.arc(p.x, p.y, 9 * p.s * (.4 + k * .7), 0, TAU); c.fill(); }
      else if (p.kind === 'conf') { c.save(); c.translate(p.x, p.y); c.rotate(p.r); c.scale(1, cos(p.r * 1.7)); c.fillStyle = p.col; c.fillRect(-5, -4, 10, 8); c.restore(); }
      else if (p.kind === 'text') txt(c, p.text, p.x, p.y, p.size * (1 + Math.max(0, .12 - p.t) * 4), p.col);
      else if (p.kind === 'note') drawNote(c, p.x, p.y, p.pc, p.s, p.r);
      c.globalAlpha = 1;
    }
  },
};

/* 조작 버튼 그림 (도움말 표지판과 화면 버튼이 같은 그림을 쓴다) */
function keyIcon(c, x, y, s, k, on) {
  at(c, x, y + (on ? 5 : 0), s, c => {
    if (k === 'A') { P(c, on ? '#ffdc4a' : '#fffaf0', c => rr(c, -27, -34, 54, 66, [6, 6, 14, 14])); c.strokeStyle = OL; c.lineWidth = 7; c.lineCap = c.lineJoin = 'round'; c.beginPath(); c.moveTo(0, 14); c.lineTo(0, -15); c.moveTo(-13, -3); c.lineTo(0, -17); c.lineTo(13, -3); c.stroke(); }
    else { P(c, on ? '#e8506c' : '#43305f', c => rr(c, -23, -34, 46, 62, [6, 6, 12, 12])); drawNote(c, -4, 9, 4, .82); }
  });
}

const Play = (() => {
  const GRAV = 1700, JUMP = 700;
  let L, P1, B, beat, x, speed, camX, W, hard, S, shots, bad, pops, dawn, held, dist, shake, costume, wonT, bps, slow, keyGlow, hintNow;

  /* ---------- 시작 / 이어하기 ---------- */
  function start(idx, o) {
    hard = o.hard; costume = o.cos; L = buildLevel(idx, hard);
    S = { notes: 0, friends: new Map(), clefs: [0, 0, 0], falls: 0, noteLog: [], combo: 0, best: 0, cp: 0 };
    if (o.clefs) S.old = o.clefs;
    begin(0);
  }
  function begin(chunk, bossAgain) {
    beat = chunk * L.bpc + .001; slow = 0; bps = L.def.song.bpm / 60; dawn = 0; wonT = 0;
    P1 = { y: GY, vy: 0, ground: true, flaps: 1, coy: 0, buf: 0, glide: 0, bat: 0, inv: chunk ? 2 : 0, hp: hard ? 3 : 5, max: hard ? 3 : 5, charge: 0, atk: 0, cool: 0, ph: 0, mood: 'open', moodT: 0, mode: 'run', modeT: 0, gauge: P1 ? Math.min(P1.gauge, 60) : 0, lastKey: -1 };
    if (!bossAgain) B = null;
    shots = []; bad = []; pops = []; keyGlow = new Map(); held = { A: 0, B: 0 }; shake = 0; hintNow = null; dist = 0; Fx.list = [];
    Music.start(L.def.song, { introBeats: L.def.intro, at: beat, loop: true });
    if (B) Music.heat = 1;
    x = beat * L.ppb;
  }
  function retry() {                       // 쉬고 나서 이어 달리기: 지나온 기록은 그대로
    if (B) { begin(L.endBeat / L.bpc, true); B.state = 'fight'; B.next = Math.ceil(beat) + 6; return; }
    const cp = S.cp, idx = L.idx; L = buildLevel(idx, hard);
    const b0 = cp * L.bpc;
    for (const n of L.notes) if (n.b < b0) n.got = 2;
    S.notes = S.noteLog.filter(i => L.notes[i].b < b0).length; S.noteLog = S.noteLog.filter(i => L.notes[i].b < b0);
    L.foes = L.foes.filter(f => f.x > b0 * L.ppb); L.items = L.items.filter(q => q.x > b0 * L.ppb && !(q.kind === 'clef' && S.clefs[q.n]));
    begin(cp);
  }

  /* ---------- 버튼 ---------- */
  function press(k) {
    held[k] = 1;
    if (k === 'A') P1.buf = .13;
    else { P1.charge = 0.001; shoot(1); }
  }
  function release(k) {
    held[k] = 0;
    if (k === 'A') { if (P1.vy < -330 && P1.mode === 'run' && !P1.boost) P1.vy *= .55; }
    else { if (P1.charge >= .6) shoot(4); P1.charge = 0; }
  }
  const tone = (base, i) => Music.tones(beat, base, 5)[i % 5];
  let shotN = 0;
  function shoot(dmg) {
    if (P1.mode === 'carry') return;
    if (dmg === 1 && (P1.cool > 0 || shots.filter(s => !s.big && !s.auto).length >= 3)) return;
    P1.cool = .15; P1.atk = 1; const m = tone(74, shotN++);
    const y = P1.y - 44;
    if (dmg > 1) { shots.push({ x: x + 40, y, vy: 0, big: 1, dmg: 5, r: 34, t: 0, pc: 4, hit: new Set() }); Snd.fx.chord(Music.tones(beat, 60, 4)); Fx.burst('star', x + 40, y, 8, '#ffe04a', 150); }
    else { shots.push({ x: x + 36, y, vy: 0, dmg: 1, r: 15, t: 0, pc: m % 12 }); Snd.fx.shoot(m); }
  }

  /* ---------- 사건 ---------- */
  function say(text, X, y, col = '#fffaf0', size = 34, life = .7) { Fx.add({ kind: 'text', text, x: X, y, vy: -70, vx: speed * .55, col, size, life }); }
  function befriend(f, how) {
    if (f.happy) return;
    f.happy = .001; S.friends.set(f.id, f.type); P1.gauge += 2;
    Snd.fx.friend(Music.tones(beat, 76, 4)); Fx.burst('heart', f.x, GY - f.h - 34, 6, ['#ff5d7a', '#ff9db0'], 150);
    if (how === 'stomp') Snd.fx.stomp();
  }
  function hurt() {
    if (P1.inv > 0 || P1.mode !== 'run' || (B && B.state === 'won')) return;
    P1.hp--; P1.inv = hard ? 1.7 : 2.3; P1.mood = 'hurt'; P1.moodT = .7; P1.charge = 0; S.combo = 0; shake = calm ? 0 : .3;
    Snd.fx.hurt(); Fx.burst('star', x, P1.y - 50, 7, ['#ffd24a', '#fff'], 190);
    if (P1.hp <= 0) Game.rest();
  }
  function fever() {
    P1.mode = 'fever'; P1.modeT = 9; P1.gauge = 0; P1.vy = -200; P1.y = Math.min(P1.y, GY - 60); Snd.fx.fever();
    say('피아노 타임!', x + 150, 210, '#ffdc4a', 54, 1.3); Fx.burst('star', x, P1.y - 30, 14, NOTE_COLORS, 260);
  }
  function getNote(n) {
    n.got = 1; S.combo++; S.best = Math.max(S.best, S.combo);
    if (n.main) { S.notes++; S.noteLog.push(n.i); }
    if (P1.mode !== 'fever') P1.gauge++;
    if (Snd.ok()) {
      const t = Music.timeAt(n.b, beat, bps), v = .5;
      Snd.I.piano(n.m, t, v, Math.max(.25, n.d / bps), Snd.music);
      Snd.I.bell(n.m + 12, t, n.oct ? .1 : .055, .2, Snd.music);
    }
    keyGlow.set(Math.floor(n.x / L.keyW), { t: 1.3, pc: n.pc, name: 1 });
    pops.push({ x: n.x, y: GY - n.h - 34, pc: n.pc, t: 0 });
    Fx.burst('puff', n.x, GY - n.h, 4, NOTE_COLORS[n.pc], 110, { g: 0, life: .35 });
    if (S.combo === 20 || S.combo === 50 || S.combo % 100 === 0) say({ 20: '좋아요!', 50: '멋져요!' }[S.combo] || '브라보!', x + 130, 180, '#ffdc4a', 46, 1.1);
  }

  /* ---------- 대장 ---------- */
  function bossStart() {
    B = { d: L.def.boss, mood: 0, max: L.def.boss.max[hard ? 1 : 0], sx: W + 170, h: 40, t: 0, state: 'enter', say: null, next: 0, i: 0, tele: 0, half: 0, pop: 0, flash: 0 };
    B.next = Math.ceil(beat) + (L.idx === 1 ? 12 : 8); Music.heat = 1;
    if (L.idx === 2) Snd.fx.ring();
  }
  const bossX = () => camX + B.sx;
  function bossMove(kind) {
    const X = bossX() - 60, i = L.idx, lowK = ['clove', 'inkball', 'gear'][i], highK = ['stink', 'shh', 'ray'][i];
    const low = dx => bad.push({ kind: lowK, x: X + dx, y: GY - 22, vx: -105, vy: 0, g: 0, r: 20, t: 0 });
    if (kind === 'low') low(0);
    else if (kind === 'two') { low(0); low(speed * .95); }
    else if (kind === 'high') bad.push({ kind: highK, x: X, y: GY - 132, vx: -120, vy: 0, g: 0, r: 25, t: 0 });
    else if (kind === 'lob') bad.push({ kind: lowK, x: X, y: GY - 150, vx: -40, vy: -460, g: 1150, r: 20, t: 0, land: 1 });
    [Snd.fx.boing, Snd.fx.shh, Snd.fx.ring][i]();
  }
  function bossHit(d, sx, sy) {
    if (B.state !== 'fight') return;
    B.mood = Math.min(B.max, B.mood + d); B.flash = .18; Snd.fx.poke();
    Fx.burst('heart', sx, sy, d > 1 ? 6 : 2, ['#ff5d7a', '#ffb0c0'], 140);
    if (!B.half && B.mood >= B.max / 2) { B.half = 1; B.say = { s: B.d.half, t: 3.4 }; B.next = Math.max(B.next, Math.ceil(beat) + 5); }
    if (B.mood >= B.max) {
      B.state = 'won'; B.say = { s: B.d.bye, t: 6 }; wonT = 0; Snd.fx.clef(); Snd.fx.cheer(); Fx.confetti(W, camX, 70);
      for (const q of bad) Fx.burst('note', q.x, q.y, 3, 0, 160, { pc: [0, 4, 7][Math.random() * 3 | 0], life: .9 });
      bad = []; P1.mood = 'happy'; P1.moodT = 9; P1.charge = 0;
      if (L.idx === 2) { slow = 1; Music.start(Songs.lullaby, { introBeats: Math.ceil(beat) + 1, at: beat, loop: true }); }   // 자장가로 바뀐다
    }
  }
  function bossUpdate(dt) {
    B.t += dt; B.flash = Math.max(0, B.flash - dt); B.tele = Math.max(0, B.tele - dt);
    B.sx = lerp(B.sx, W - (W < 800 ? 118 : 150), 1 - Math.exp(-dt * 2.4));
    if (B.state === 'enter' && B.t > .9) { B.state = 'fight'; B.say = { s: B.d.hi, t: 3.6 }; }
    if (B.say && (B.say.t -= dt) <= 0) B.say = null;
    const hTo = B.state === 'won' ? 8 : 34 + 46 * sin(B.t * .95); B.h = lerp(B.h, hTo, 1 - Math.exp(-dt * 3));
    if (B.state === 'fight') {
      const spb = 1 / bps;
      if (B.next - beat < .9 && B.tele <= 0 && !B.warned) { B.tele = .9 * spb; B.warned = 1; }
      if (beat >= B.next) { bossMove(B.d.moves[B.i++ % B.d.moves.length]); B.warned = 0; B.next += B.d.every[hard ? 1 : 0] * (B.half && hard ? .8 : 1); }
      if (P1.hp <= 2 && !L.items.some(q => q.kind === 'juice' && q.x > x) && B.t % 9 < dt) L.items.push({ kind: 'juice', x: x + W, h: 60 });
    }
    if (B.state === 'won') { wonT += dt; if (wonT > .5 && Math.random() < dt * 5) Fx.add({ kind: 'heart', x: bossX() + (Math.random() - .5) * 120, y: GY - 150 - B.h, vy: -60, vx: speed, col: '#ff7f96', s: 1, life: 1.2 }); if (wonT > (L.idx === 2 ? 7.5 : 5)) Game.concert(L, S, B); }
  }

  /* ---------- 매 순간 ---------- */
  function update(dt, viewW) {
    W = viewW; const s = L.def.song, px = Math.max(150, W * .23);
    const pr = clamp((beat - L.def.intro) / s.len, 0, 1);
    const target = slow ? 1.27 : s.bpm / 60 * (1 + (s.accel || 0) * pr); bps = slow ? lerp(bps, target, dt * 2) : target;
    beat += dt * bps; x = beat * L.ppb; speed = L.ppb * bps; camX = x - px; dist += speed * dt;
    Music.update(beat, bps);
    while (L.built * L.W < camX + W + L.W) L.build(L.built);
    for (const c of L.checks) if (c > S.cp && beat > c * L.bpc) S.cp = c;
    if (!B && beat >= L.endBeat) bossStart();
    if (B) bossUpdate(dt);
    dawn = L.idx === 2 ? (B && B.state === 'won' ? Math.max(0, dawn - dt * .35) : B ? Math.max(dawn, .75) : pr * .75) : 0;
    shake = Math.max(0, shake - dt);

    /* 도레 */
    const p = P1; p.inv = Math.max(0, p.inv - dt); p.cool -= dt; p.atk = Math.max(0, p.atk - dt * 6); p.bat = Math.max(0, p.bat - dt); p.modeT -= dt; p.buf -= dt;
    if ((p.moodT -= dt) <= 0) p.mood = 'open';
    if (held.B && p.charge > 0) { const o = p.charge; p.charge += dt; if (o < .6 && p.charge >= .6) Snd.fx.charged(); }
    if (p.mode === 'fever') {
      p.vy = clamp(p.vy + (held.A ? -1500 : 1050) * dt, -330, 330); p.y += p.vy * dt;
      if (p.y < 168) { p.y = 168; p.vy = Math.max(0, p.vy); } if (p.y > GY - 44) { p.y = GY - 44; p.vy = Math.min(0, p.vy); }
      const half = Math.floor(beat * 2); if (half !== p.half) { p.half = half; if (half % 2 === 0) for (const d of [-90, 0, 90]) shots.push({ x: x + 90, y: p.y - 30, vy: d, dmg: 1, r: 15, t: 0, pc: tone(72, half / 2) % 12, auto: 1 }); }
      if (p.modeT <= 0) { p.mode = 'run'; p.vy = -420; p.inv = 1.3; p.flaps = 1; p.ground = false; p.boost = 1; Snd.fx.feverEnd(); Fx.burst('star', x, p.y, 10, '#c9a6ff', 220); }
    } else if (p.mode === 'carry') {
      p.y = lerp(p.y, GY - 165, 1 - Math.exp(-dt * 7)); p.vy = 0;
      if (p.modeT < 0 && L.solid(x - 24) && L.solid(x + 34)) { p.mode = 'run'; p.flaps = 1; p.ground = false; }
    } else {
      if (p.buf > 0 && (p.ground || p.coy > 0)) { p.vy = -JUMP; p.ground = false; p.coy = p.buf = 0; p.boost = 0; Snd.fx.jump(); Fx.burst('puff', x, p.y, 5, 'rgba(255,255,255,.8)', 80, { g: 0 }); if (!held.A) p.vy *= .8; }
      else if (p.buf > 0 && p.flaps > 0) { p.vy = -JUMP * .86; p.flaps--; p.buf = 0; p.bat = .7; p.boost = 1; Snd.fx.flap(); Fx.burst('puff', x, p.y - 20, 6, '#c9a6ff', 110, { g: 0 }); }
      const py = p.y; p.vy += GRAV * dt;
      if (held.A && p.vy > 60 && p.glide < 1.5) { p.glide += dt; p.vy = Math.min(p.vy, 105); p.bat = Math.max(p.bat, .08); }
      p.vy = Math.min(p.vy, 900); p.y += p.vy * dt; p.coy -= dt;
      const was = p.ground; p.ground = false;
      const land = y => { p.y = y; if (!was) { Fx.burst('puff', x, y, 4, 'rgba(255,255,255,.8)', 70, { g: 0 }); Snd.fx.land(tone(55, 1)); } p.vy = 0; p.ground = true; p.flaps = 1; p.glide = 0; p.boost = 0; p.coy = .11; };
      if (p.vy >= 0) {
        for (const q of L.plats) if (x > q.x - 14 && x < q.x + q.w + 14 && py <= GY - q.h + 4 && p.y >= GY - q.h) { land(GY - q.h); p.plat = q; q.dip = 1; break; }
        if (!p.ground && py <= GY + 6 && p.y >= GY && (L.solid(x - 15) || L.solid(x + 15))) land(GY);
      }
      if (p.y > GY + 95) {                 // 구멍에 빠지면 아기 박쥐들이 구해 준다
        p.mode = 'carry'; p.modeT = .5; S.falls++; Snd.fx.rescue(); p.inv = Math.max(p.inv, 0);
        if (hard) { p.mode = 'run'; p.inv = 0; hurt(); p.mode = 'carry'; } p.inv = 2; p.mood = 'happy'; p.moodT = 1;
        say('구해 줄게!', x + 150, GY - 250, '#e2ccff', 30, 1.1);
      }
    }
    if (p.ground && p.y >= GY - 1) { const k = Math.floor(x / L.keyW); if (k !== p.lastKey) { p.lastKey = k; const g = keyGlow.get(k); if (!g) keyGlow.set(k, { t: .4, pc: [0, 2, 4, 5, 7, 9, 11][((k % 7) + 7) % 7] }); } }
    p.ph += dt * (slow ? 9 : 15); p.gauge = Math.min(p.gauge, 75);
    const roomy = B ? B.state === 'fight' : L.endBeat - beat > 6;
    if (p.gauge >= 75 && p.mode === 'run' && roomy) fever();
    for (const [k, g] of keyGlow) if ((g.t -= dt * 1.7) <= 0) keyGlow.delete(k);
    for (const q of L.plats) if (q.dip) q.dip = Math.max(0, q.dip - dt * 4);
    const cy = p.y - (p.mode === 'fever' ? 30 : 40), fev = p.mode === 'fever';

    /* 음표: 박자에 딱 맞춰 소리가 난다 */
    if (slow) L.notes = [];
    for (const n of L.notes) {
      if (n.x < x - 60) { if (!n.got) { n.got = 3; if (n.main) S.combo = 0; if (Snd.ok()) Snd.I.bell(n.m, Snd.ctx.currentTime, .018, .2, Snd.music); } continue; }
      if (n.x > camX + W + 40) break;
      if (n.got) continue;
      const dx = n.x - x;
      if (fev && dx < 150) n.h = lerp(n.h, GY - cy, dt * 9);
      if (dx < 26 && Math.abs(GY - n.h - cy) < (hard ? 50 : 62)) getNote(n);
    }
    for (const q of L.items) if (!q.got && Math.abs(q.x - x) < 40 && Math.abs(GY - q.h - cy) < (fev ? 150 : 62)) {
      q.got = 1; const X = q.x, Y = GY - q.h;
      if (q.kind === 'clef') { S.clefs[q.n] = 1; Snd.fx.clef(); say('찾았다!', X + 40, Y - 30, '#ffdc4a', 40, 1); Fx.burst('star', X, Y, 14, ['#ffd24a', '#fff'], 240); }
      else { p.hp = Math.min(p.max, p.hp + 1); Snd.fx.heart(); say('꿀꺽! +1', X + 40, Y - 30, '#ff8f8a', 34, .9); Fx.burst('heart', X, Y, 8, '#ff5d5d', 180); }
    }
    for (const d of L.drums) { d.sq = Math.max(0, d.sq - dt * 5); if (p.mode === 'run' && Math.abs(d.x - x) < 26 && p.y > GY - 36 && p.vy >= 0) { p.vy = -985; p.ground = false; p.y = GY - 34; p.flaps = 1; p.boost = 1; p.glide = 0; d.sq = 1; Snd.fx.drum(); Fx.burst('star', d.x, GY - 34, 8, '#ffe9a8', 180); } }

    /* 친구들 */
    for (const f of L.foes) {
      if (f.happy) { f.happy += dt; f.x += speed * .5 * dt; f.h += dt * (60 + f.happy * 220); continue; }
      f.poke = Math.max(0, f.poke - dt * 5);
      if (f.x < camX - 80 || f.x > camX + W + 60) continue;
      const fy = GY - f.h - 26 - (f.air ? sin(Game.t * 3 + f.seed) * 8 : 0), dx = Math.abs(f.x - x), dy = Math.abs(fy - (p.y - 34));
      if (fev ? dx < 80 && Math.abs(fy - cy) < 76 : false) befriend(f);
      else if (p.mode === 'run' && dx < 40 && dy < 50) {
        if (p.vy > 40 && p.y < fy + 8) { befriend(f, 'stomp'); p.vy = held.A ? -640 : -500; p.flaps = 1; p.boost = 1; p.glide = 0; p.ground = false; }
        else if (dx < 32 && dy < 44) hurt();
      }
    }
    L.foes = L.foes.filter(f => f.h < 620);
    for (const q of L.thorns) {
      if (q.bloom) { q.bloom = Math.min(1, q.bloom + dt * 4); continue; }
      const dx = Math.abs(q.x - x);
      if (fev && dx < 60) { q.bloom = .01; continue; }
      if (p.mode === 'run' && dx < 27 && p.y > GY - 30) hurt();
    }

    /* 내가 쏜 음표 */
    for (const s of shots) {
      s.t += dt; s.x += (speed + (s.big ? 520 : 590)) * dt;
      if (!s.auto || s.t > .25) {
        let bestD = 1e9, ty = null; const reach = hard ? 80 : 170;
        const see = (X, Y) => { const d = X - s.x; if (d > -10 && d < 430 && Math.abs(Y - s.y) < reach && d < bestD) { bestD = d; ty = Y; } };
        for (const f of L.foes) if (!f.happy) see(f.x, GY - f.h - 26);
        for (const q of bad) see(q.x, q.y);
        for (const q of L.thorns) if (!q.bloom) see(q.x, GY - 20);
        if (B && B.state === 'fight') see(bossX(), GY - B.h - 80);
        if (ty !== null) s.vy = lerp(s.vy, clamp((ty - s.y) / Math.max(.1, bestD / 590), -420, 420), 1 - Math.exp(-dt * 14)); else s.vy *= .96;
      }
      s.y += s.vy * dt; if (s.y > GY - 14) { s.y = GY - 14; s.vy = 0; }
      const gone = () => { if (!s.big) s.dead = 1; };
      for (const f of L.foes) if (!f.happy && !(s.hit && s.hit.has(f)) && Math.hypot(f.x - s.x, GY - f.h - 26 - s.y) < s.r + 26) {
        f.hp -= s.dmg; if (s.hit) s.hit.add(f); if (f.hp <= 0) befriend(f); else { f.poke = 1; Snd.fx.poke(); Fx.burst('star', s.x, s.y, 4, '#fff', 120); } gone(); break;
      }
      if (!s.dead) for (const q of L.thorns) if (!q.bloom && Math.hypot(q.x - s.x, GY - 20 - s.y) < s.r + 24) { q.bloom = .01; Snd.fx.friend(Music.tones(beat, 79, 3)); Fx.burst('heart', q.x, GY - 26, 5, ['#ff9db0', '#fff'], 130); gone(); break; }
      if (!s.dead) for (const q of bad) if (!q.dead && Math.hypot(q.x - s.x, q.y - s.y) < s.r + q.r) { q.dead = 1; P1.gauge++; Snd.fx.friend(Music.tones(beat, 79, 3)); Fx.burst('note', q.x, q.y, 3, 0, 170, { pc: s.pc, s: .7, life: .8 }); gone(); break; }
      if (!s.dead && B && B.state === 'fight' && !(s.hit && s.hit.has(B)) && Math.hypot(bossX() - s.x, GY - B.h - 78 - s.y) < s.r + 66) { bossHit(s.auto ? .5 : s.dmg, s.x, s.y); if (s.hit) s.hit.add(B); gone(); }
      if (s.t > 1.15 || s.x > camX + W + 60) s.dead = 1;
    }
    shots = shots.filter(s => !s.dead);

    /* 대장이 보낸 것 */
    for (const q of bad) {
      q.t += dt; q.vy += q.g * dt; q.x += q.vx * dt; q.y += q.vy * dt;
      if (q.y > GY - q.r) { q.y = GY - q.r; if (q.land) { q.vy = q.vy > 200 ? -q.vy * .45 : 0; if (!q.vy) q.g = 0; } }
      if (fev) { if (Math.hypot(q.x - x, q.y - cy) < 90) { q.dead = 1; Fx.burst('star', q.x, q.y, 6, '#fff', 160); } }
      else if (p.mode === 'run' && Math.hypot(q.x - x, q.y - (p.y - 34)) < q.r + 19) { hurt(); q.dead = 1; }
      if (q.x < camX - 60) q.dead = 1;
    }
    bad = bad.filter(q => !q.dead);
    for (const q of pops) q.t += dt; pops = pops.filter(q => q.t < .62);
    hintNow = L.hints.find(q => x > q.x - 260 && x < q.x2 - 60) || null;
    if (L.notes.length > 900) L.notes = L.notes.filter(n => n.x > camX - 200 || n.main);
  }

  /* ---------- 그리기 ---------- */
  function keys(c, t) {
    const kw = L.keyW, k0 = Math.floor(camX / kw) - 1, k1 = Math.ceil((camX + W) / kw) + 1;
    c.fillStyle = ['#23324f', '#3b1c30', '#352c5e'][L.idx]; c.fillRect(camX - 5, GY + 3, W + 10, H - GY);
    for (let k = k0; k < k1; k++) if (L.gaps.has(k)) {   // 건반 빠진 자리: 피아노 속 해머
      const X = k * kw, w = sin(t * 3 + k) * 3;
      c.fillStyle = 'rgba(255,240,220,.16)'; c.fillRect(X + kw * .44, GY + 46 + w, kw * .12, 70); c.beginPath(); c.ellipse(X + kw / 2, GY + 44 + w, 15, 11, 0, 0, TAU); c.fill();
    }
    const down = new Map();
    for (let k = k0; k < k1; k++) if (!L.gaps.has(k)) {
      const X = k * kw, g = keyGlow.get(k), stand = P1.ground && P1.y >= GY - 1 && Math.floor(x / kw) === k, d = stand ? 5 : g ? g.t * 4 : 0; down.set(k, d);
      c.fillStyle = OL; c.beginPath(); rr(c, X - 1, GY - 3 + d, kw + 1, H - GY + 14, [5, 5, 12, 12]); c.fill();
      c.fillStyle = '#dccbe0'; c.beginPath(); rr(c, X + 2, GY + d, kw - 5, H - GY - 2, [3, 3, 9, 9]); c.fill();
      c.fillStyle = '#fffaf0'; c.beginPath(); rr(c, X + 6, GY + d, kw - 9, H - GY - 12, [3, 3, 8, 8]); c.fill();
      if (g) { c.globalAlpha = Math.min(1, g.t * 1.25); c.fillStyle = NOTE_COLORS[g.pc]; c.beginPath(); rr(c, X + 2, GY + d, kw - 5, H - GY - 2, [3, 3, 9, 9]); c.fill(); c.globalAlpha = 1; }
      if (g && g.name) { c.globalAlpha = Math.min(1, g.t * 2); txt(c, NOTE_NAMES[g.pc], X + kw / 2, GY + 80 + d, 27, '#fff', { sw: 6 }); c.globalAlpha = 1; }
    }
    for (let k = k0; k < k1; k++) { const n = ((k % 7) + 7) % 7; if (n === 2 || n === 6 || L.gaps.has(k) || L.gaps.has(k + 1)) continue; const X = (k + 1) * kw, w = kw * .5; c.fillStyle = OL; c.beginPath(); rr(c, X - w / 2, GY - 3, w, 62, [3, 3, 8, 8]); c.fill(); c.fillStyle = '#54407a'; c.beginPath(); rr(c, X - w / 2 + 5, GY, w - 10, 50, [2, 2, 6, 6]); c.fill(); c.fillStyle = '#7d66a6'; c.fillRect(X - w / 2 + 8, GY + 4, 4, 36); }
  }
  function plat(c, q, t) {
    const y = GY - q.h + (q.dip || 0) * 5, f = sin(t * 9 + q.x);
    for (const d of [0, 1]) { c.save(); c.translate(q.x + (d ? q.w - 4 : 4), y + 12); c.scale(d ? 1 : -1, 1); c.rotate(-.2 - f * .4); P(c, '#a27be0', c => { c.moveTo(-4, 5); c.quadraticCurveTo(8, -18, 27, -15); c.quadraticCurveTo(24, -6, 26, 2); c.quadraticCurveTo(16, 0, 11, 10); c.closePath(); }, 2.8); c.restore(); }
    P(c, '#43305f', c => rr(c, q.x, y, q.w, 25, [5, 5, 10, 10])); c.fillStyle = '#7d66a6'; c.beginPath(); rr(c, q.x + 7, y + 4, q.w - 14, 6, 3); c.fill();
  }
  function balloon(c, y, col) { c.strokeStyle = OL; c.lineWidth = 2.4; c.beginPath(); c.moveTo(0, y + 26); c.quadraticCurveTo(-5, y + 40, 0, y + 58); c.stroke(); PS(c, col, 'rgba(60,20,80,.3)', c => { c.moveTo(0, y + 26); c.bezierCurveTo(-30, y + 8, -24, y - 24, 0, y - 24); c.bezierCurveTo(24, y - 24, 30, y + 8, 0, y + 26); c.closePath(); }, 4, -4, 3); }
  function foe(c, f, t) {
    const y = GY - f.h - (f.air && !f.happy ? sin(t * 3 + f.seed) * 8 : 0), hop = f.air || f.happy ? 0 : Math.abs(sin(beat * Math.PI + (f.seed % 2) * 1.57)) * 7;
    at(c, f.x, y - hop, 1.05 + f.poke * .16, c => { if (f.happy > .15) balloon(c, -112, NOTE_COLORS[(f.id * 5) % 12]); Art[f.type](c, t, f.happy ? 'happy' : f.poke > 0 ? 'sad' : 'grumpy', f.seed); }, f.happy ? sin(t * 4 + f.seed) * .12 : 0);
  }
  function badThing(c, q, t) {
    if (q.g) { c.fillStyle = 'rgba(40,10,50,.25)'; c.beginPath(); c.ellipse(q.x, GY + 2, 22, 5, 0, 0, TAU); c.fill(); }
    c.save(); c.translate(q.x, q.y);
    if (q.kind === 'clove') { c.rotate(-q.t * 7); PS(c, '#fff6ea', '#d9c0dd', c => { c.moveTo(0, -23); c.quadraticCurveTo(23, -8, 17, 10); c.quadraticCurveTo(0, 25, -17, 10); c.quadraticCurveTo(-23, -8, 0, -23); }); c.rotate(q.t * 7); face(c, 0, 1, .68, 'grumpy'); }
    else if (q.kind === 'inkball') { const s = 1 + sin(q.t * 12) * .08; c.scale(s, 2 - s); PS(c, '#5a7fe0', '#3a55ab', c => { ell(c, 0, 0, 21); }); for (const d of [-1, 1]) P(c, '#5a7fe0', c => ell(c, 21, d * 8 - 2, 5), 2.6); face(c, -2, 0, .72, 'grumpy', { col: '#1d2350' }); }
    else if (q.kind === 'gear') { c.translate(0, 20); Art.thorn(c, q.t * 1.6, 2, 0); }
    else if (q.kind === 'stink') { for (let i = 0; i < 3; i++) P(c, i ? '#a9d67c' : '#c5e79a', c => ell(c, [0, 17, -16][i], [0, 7, 6][i] + sin(q.t * 6 + i) * 3, [21, 14, 13][i]), 3); face(c, 0, -1, .75, 'grumpy'); }
    else if (q.kind === 'shh') { const s = 1 + sin(q.t * 14) * .05; c.scale(s, s); P(c, '#fffaf0', c => { rr(c, -34, -24, 68, 44, 20); }, 3.4); P(c, '#fffaf0', c => { c.moveTo(20, 16); c.lineTo(34, 32); c.lineTo(8, 19); }, 3.4); c.fillStyle = '#fffaf0'; c.fillRect(6, 10, 16, 8); txt(c, '쉿!', 0, -1, 29, '#d4495e', { sw: 0 }); }
    else if (q.kind === 'ray') { c.translate(0, 24); Art.sunny(c, q.t * 5, 'grumpy'); }
    c.restore();
  }
  function bubble(c, s, X, y, tail, o = {}) {
    const lines = s.split('\n'), size = o.size || 25; c.font = `${size}px Jua, sans-serif`;
    const w = Math.max(...lines.map(l => c.measureText(l).width)) + 44, h = lines.length * size * 1.28 + 28, L0 = clamp(X - w * .7, camX + 12, camX + W - w - 12);
    P(c, '#fffaf0', c => { rr(c, L0, y - h, w, h, 20); }, 3.6); P(c, '#fffaf0', c => { c.moveTo(tail - 12, y - 2); c.lineTo(tail + 8, y + 20); c.lineTo(tail + 14, y - 2); }, 3.6); c.fillStyle = '#fffaf0'; c.fillRect(tail - 11, y - 8, 24, 7);
    txt(c, s, L0 + w / 2, y - h / 2 + 1, size, OL, { sw: 0 });
  }
  function dore(c, t) {
    const p = P1, o = { t, ph: p.ph, vy: p.vy, atk: p.atk, mood: p.mood === 'open' && (S.combo > 30 || held.B) ? 'happy' : p.mood, cos: costume, air: !p.ground, glow: p.charge > .15 ? Math.min(1, p.charge / .6) : 0 };
    if (p.inv > 0 && p.mode === 'run' && Math.floor(t * 14) % 2 && p.moodT <= 0) c.globalAlpha = .45;
    if (p.mode === 'fever') {
      for (let i = 0; i < 5; i++) { c.strokeStyle = NOTE_COLORS[[0, 3, 5, 8, 10][i]]; c.lineWidth = 6; c.lineCap = 'round'; c.beginPath(); for (let k = 0; k < 12; k++) c[k ? 'lineTo' : 'moveTo'](x - 60 - k * 24, p.y - 52 + i * 11 + sin(t * 8 - k * .55) * k * 1.6); c.stroke(); }
      if (p.modeT < 1.5 && Math.floor(t * 10) % 2) c.globalAlpha = .6;
      at(c, x, p.y - 4, 1.05, c => { Art.piano(c, t, { play: 0 }); }, clamp(p.vy / 1600, -.2, .2)); at(c, x + 14, p.y - 42, .95, c => Art.dore(c, { ...o, ph: 0, run: 0, air: 0, mood: 'happy', atk: (beat * 2 % 1) < .4 ? .8 : 0 }));
    } else if (p.mode === 'carry') {
      for (const d of [-1, 1]) { c.strokeStyle = OL; c.lineWidth = 2.6; c.beginPath(); c.moveTo(x + d * 24, p.y - 118); c.lineTo(x + d * 10, p.y - 76); c.stroke(); at(c, x + d * 26, p.y - 128, 1.15, c => Art.tinyBat(c, t, d > 0 ? '#e58fb0' : '#8fb4e8', d)); }
      at(c, x, p.y, 1, c => Art.dore(c, { ...o, air: 1, vy: 0 }), sin(t * 6) * .08);
    } else if (p.bat > 0) at(c, x, p.y, 1.05, c => Art.bat(c, { ...o, fast: p.vy < 0 }), clamp(p.vy / 2600, -.2, .25));
    else at(c, x, p.y, 1.05, c => Art.dore(c, o), p.ground ? 0 : clamp(p.vy / 5000, -.1, .12));
    c.globalAlpha = 1;
  }
  function hud(c, t) {
    const p = P1, song = L.def.song;
    for (let i = 0; i < p.max; i++) { const on = i < p.hp; heart(c, 32 + i * 38, 32, on && p.hp === 1 ? 1.35 + sin(t * 9) * .12 : 1.32, on ? '#ff5470' : 'rgba(42,26,58,.45)', 3.4); if (on) { c.fillStyle = 'rgba(255,255,255,.7)'; c.beginPath(); c.ellipse(26 + i * 38, 26, 4, 2.6, -.6, 0, TAU); c.fill(); } }
    // 피버 게이지: 음표를 모으면 색이 차오르는 작은 건반
    const n = 14, kw = 14.5, gx = 16, gy = 58, f = p.mode === 'fever' ? p.modeT / 9 * n : p.gauge / 75 * n;
    P(c, '#6b4a9c', c => rr(c, gx - 4, gy - 4, n * kw + 8, 32, 8), 3.4);
    for (let i = 0; i < n; i++) { c.fillStyle = i < f ? NOTE_COLORS[[0, 2, 4, 5, 7, 9, 11][i % 7]] : '#fffaf0'; c.beginPath(); rr(c, gx + i * kw + .8, gy, kw - 1.6, 24, [2, 2, 4, 4]); c.fill(); }
    c.fillStyle = OL; for (let i = 0; i < n - 1; i++) if (i % 7 !== 2 && i % 7 !== 6) c.fillRect(gx + (i + 1) * kw - 3.6, gy, 7.2, 13);
    // 가운데: 오선 악보 위의 진행 표시 / 대장의 기분
    const w = Math.min(300, W - 480), cx = W / 2 + 20, x0 = cx - w / 2;
    if (!B) {
      c.strokeStyle = 'rgba(255,250,240,.8)'; c.lineWidth = 2; for (let i = 0; i < 5; i++) { c.beginPath(); c.moveTo(x0, 20 + i * 7); c.lineTo(x0 + w, 20 + i * 7); c.stroke(); }
      const pr = clamp(beat / L.endBeat, 0, 1); clef(c, x0 + 6, 32, .68, '#fffaf0');
      L.items.forEach(q => { if (q.kind === 'clef' && !q.got) star(c, x0 + w * q.x / (L.endBeat * L.ppb), 34, 7, '#ffd24a', 2.4); });
      at(c, x0 + w, 47, .3, c => Art[['bossGarlic', 'bossOwl', 'bossClock'][L.idx]](c, 0, 'grumpy')); LW = 3.4;
      at(c, x0 + w * pr, 36 + sin(t * 8) * 2, .8, c => Art.tinyBat(c, t, '#a27be0'));
    } else {
      const m = B.mood / B.max, bw = Math.max(w, 220), bx = cx - bw / 2;
      txt(c, B.d.name, cx, 24, 25);
      P(c, 'rgba(42,26,58,.6)', c => rr(c, bx, 42, bw, 22, 11), 3.6); if (m > .02) { c.fillStyle = m < .5 ? '#ff9f3d' : '#ff6f91'; c.beginPath(); rr(c, bx + 4, 46, Math.max(14, (bw - 8) * m), 14, 7); c.fill(); }
      heart(c, bx + bw * m, 53, 1.05 + B.flash * 2, '#ff5470', 3);
    }
    if (B) return;
    drawNote(c, x0 + 14, 74, 4, .62); txt(c, S.notes, x0 + 32, 72, 23, '#fffaf0', { align: 'left' });
    heart(c, x0 + 98, 71, .82, '#ff7f96', 2.8); txt(c, S.friends.size, x0 + 114, 72, 23, '#fffaf0', { align: 'left' });
    [0, 1, 2].forEach(i => { c.globalAlpha = S.clefs[i] ? 1 : .4; clef(c, x0 + 176 + i * 22, 72, .5, S.clefs[i] ? '#ffd24a' : '#cbb8dd'); c.globalAlpha = 1; });
  }
  const HINT = { jump: ['A', '톡! 점프'], shoot: ['B', '톡! 음악 연주'], hold: ['A', '꾹 누르면 둥실둥실'], stomp: ['A', '점프해서 콩! 밟아도 좋아'], charge: ['B', '꾹 눌렀다 떼면 큰 화음'] };
  function hint(c, t) {
    if (!hintNow) return; const [k, s] = HINT[hintNow.kind], y = 158, hold = hintNow.kind === 'hold' || hintNow.kind === 'charge';
    c.font = '32px Jua, sans-serif'; const w = c.measureText(s).width + 112, X = W / 2 - w / 2 + 20;
    P(c, 'rgba(42,26,58,.82)', c => rr(c, X, y - 40, w, 80, 24), 0); keyIcon(c, X + 46, y - 2, .92, k, hold ? t % 1.6 < 1.1 : t % .7 < .3); txt(c, s, X + 86, y, 32, '#fffaf0', { align: 'left', sw: 0 });
  }
  function banner(c) {
    const s = beat / bps; if (S.cp || s > 4 || beat > 30) return;
    const q = ease(clamp(s / .5, 0, 1)) * ease(clamp((4 - s) / .5, 0, 1)), y = 236, X = W / 2;
    c.save(); c.translate((1 - q) * -W, 0); P(c, '#d4495e', c => rr(c, X - 250, y - 66, 500, 132, 26), 5); P(c, null, c => rr(c, X - 240, y - 56, 480, 112, 18), 0); c.strokeStyle = '#ffd24a'; c.lineWidth = 3; c.stroke();
    txt(c, `${L.idx + 1}막  ${L.def.name}`, X, y - 20, 42, '#fffaf0'); drawNote(c, X - 118, y + 36, 7, .62); txt(c, `${L.def.song.title} (${L.def.song.by})`, X + 14, y + 30, 25, '#ffe6b8', { sw: 5 }); c.restore();
  }
  function draw(c, t) {
    const pr = B ? 1 : clamp(beat / L.endBeat, 0, 1), wake = B && B.state === 'won' ? 1 : clamp(S.notes / Math.max(1, L.total) * 1.5 + pr * .1, 0, 1);
    Scenes.draw(c, L.idx, camX, W, dawn, wake, t);
    c.save(); c.translate(-camX + (shake ? sin(t * 70) * shake * 18 : 0), shake ? cos(t * 60) * shake * 10 : 0);
    keys(c, t);
    const vis = (X, m = 120) => X > camX - m && X < camX + W + m;
    for (const q of L.plats) if (vis(q.x, 420)) plat(c, q, t);
    for (const d of L.drums) if (vis(d.x)) drum(c, d.x, GY, d.sq, t);
    for (const q of L.thorns) if (vis(q.x)) at(c, q.x, GY, q.bloom ? 1 + sin(q.bloom * Math.PI) * .35 : 1, c => Art.thorn(c, t, L.idx, q.bloom));
    for (const q of L.items) if (!q.got && vis(q.x)) { const y = GY - q.h + sin(t * 4 + q.x) * 6; c.fillStyle = 'rgba(255,240,180,.28)'; c.beginPath(); c.arc(q.x, y, 38 + sin(t * 5) * 4, 0, TAU); c.fill(); q.kind === 'clef' ? clef(c, q.x, y, 1.05) : juice(c, q.x, y, 1.1); }
    const ns = L.ppb < 120 ? .84 : 1;
    for (const n of L.notes) { if (n.got || n.x < camX - 40) continue; if (n.x > camX + W + 40) break; drawNote(c, n.x - 2, GY - n.h + 8 + sin(t * 5 + n.x * .02) * 3, n.pc, ns * (1 + Math.max(0, .25 - (beat % 1)) * .3)); }
    if (B) { const X = bossX(), y = GY - B.h, m = B.state === 'won' ? (L.idx === 2 ? 'sleep' : 'happy') : B.half ? 'open' : 'grumpy', s = 1 + B.flash * .5 + (B.tele > 0 ? sin(t * 40) * .03 : 0); c.fillStyle = 'rgba(40,10,50,.25)'; c.beginPath(); c.ellipse(X, GY + 4, 70 - B.h * .3, 9, 0, 0, TAU); c.fill(); at(c, X, y, s, c => Art[['bossGarlic', 'bossOwl', 'bossClock'][L.idx]](c, t, m), B.state === 'won' && L.idx < 2 ? sin(t * 6) * .1 : 0); if (B.tele > 0) txt(c, '!', X - 92, y - 130, 74, '#ffdc4a'); if (m === 'sleep') Scenes.zzz(c, X + 70, y - 150, t); }
    for (const f of L.foes) if (vis(f.x)) foe(c, f, t);
    for (const q of bad) badThing(c, q, t);
    Fx.draw(c, true); dore(c, t);
    for (const s of shots) { if (s.big) { star(c, s.x, s.y, 38 + sin(t * 24) * 4, '#ffe04a', 4, t * 7); [0, 4, 7].forEach((pc, i) => drawNote(c, s.x + cos(t * 9 + i * 2.1) * 26 - 3, s.y + sin(t * 9 + i * 2.1) * 26 + 6, pc, .62)); } else { for (let i = 1; i < 4; i++) { c.fillStyle = `rgba(255,255,255,${.5 - i * .13})`; c.beginPath(); c.arc(s.x - i * 15, s.y - s.vy * i * .02, 9 - i * 2, 0, TAU); c.fill(); } c.fillStyle = 'rgba(255,255,255,.35)'; c.beginPath(); c.arc(s.x, s.y, 23, 0, TAU); c.fill(); star(c, s.x, s.y, 15, '#fff', 3, s.t * 12); star(c, s.x, s.y, 8, NOTE_COLORS[s.pc], 0, s.t * 12); } }
    Fx.draw(c, false);
    for (const q of pops) { const k = q.t / .62; c.globalAlpha = Math.min(1, (1 - k) * 2); txt(c, NOTE_NAMES[q.pc], q.x + speed * q.t * .45, q.y - 16 - ease(k) * 34, 25 + (1 - k) * 7, NOTE_COLORS[q.pc]); } c.globalAlpha = 1;
    if (B && B.say) bubble(c, B.say.s, bossX(), Math.max(150, GY - B.h - 190), Math.min(bossX() - 20, camX + W - 60));
    c.restore();
    if (P1.mode === 'fever' && !calm) { const g = c.createLinearGradient(0, 0, 0, H); g.addColorStop(0, 'rgba(255,200,90,.2)'); g.addColorStop(.3, 'rgba(255,200,90,0)'); c.fillStyle = g; c.fillRect(0, 0, W, H); }
    hud(c, t); hint(c, t); banner(c);
  }

  return {
    start(idx, o) { P1 = null; start(idx, o); }, retry, press, release, update, draw, bubble,
    get state() { return { L, P: P1, B, beat, x, speed, S, bad, shots, camX, held, bps }; },
    drop() { held.A = held.B = 0; P1.charge = 0; },
  };
})();
