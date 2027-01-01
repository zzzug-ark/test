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
  ring(x, y, col, r = 58, o = {}) { this.add({ kind: 'ring', x, y, col, r1: r, life: .36, ...o }); },
  pow(x, y, text, col, size = 34, o = {}) { this.add({ kind: 'pow', x, y: Math.max(118, y), text, col, size, life: .55, r: (Math.random() - .5) * .3, ...o }); },
  update(dt) { for (const p of this.list) { p.t += dt; if (p.home) { const [X, Y] = p.home(), k = p.t / p.life; p.x = lerp(p.x0, X, k * k); p.y = lerp(p.y0, Y, k) - sin(k * Math.PI) * 60; continue; } p.vy += p.g * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.r += p.vr * dt; } this.list = this.list.filter(p => p.t < p.life); },
  draw(c, back) {              // back: 캐릭터 뒤에 그릴 먼지만
    for (const top of [0, 1]) for (const p of this.list) {      // 글자는 맨 위에
      if (top !== (p.kind === 'pow' || p.kind === 'text' ? 1 : 0) || back !== undefined && back !== (p.kind === 'puff')) continue;
      const k = 1 - p.t / p.life; c.globalAlpha = Math.min(1, k * 2.2);
      if (p.kind === 'heart') heart(c, p.x, p.y, p.s * .8, p.col, 2.4);
      else if (p.kind === 'star') star(c, p.x, p.y, 9 * p.s, p.col, 2.2, p.r);
      else if (p.kind === 'puff') { c.fillStyle = p.col; c.beginPath(); c.arc(p.x, p.y, 9 * p.s * (.4 + k * .7), 0, TAU); c.fill(); }
      else if (p.kind === 'conf') { c.save(); c.translate(p.x, p.y); c.rotate(p.r); c.scale(1, cos(p.r * 1.7)); c.fillStyle = p.col; c.fillRect(-5, -4, 10, 8); c.restore(); }
      else if (p.kind === 'text') txt(c, p.text, p.x, p.y, p.size * (1 + Math.max(0, .12 - p.t) * 4), p.col);
      else if (p.kind === 'note') drawNote(c, p.x, p.y, p.pc, p.s, p.r);
      else if (p.kind === 'ring') { const q = 1 - k * k; for (const [w, col] of [[10 * k + 3, 'rgba(255,255,255,.85)'], [7 * k + 1, p.col]]) { c.strokeStyle = col; c.lineWidth = w; c.beginPath(); c.arc(p.x, p.y, 14 + (p.r1 - 14) * q, 0, TAU); c.stroke(); } }
      else if (p.kind === 'ray') { const a = Math.atan2(p.vy, p.vx), l = 18 * p.s * k; c.strokeStyle = p.col; c.lineWidth = 5 * k + 1; c.lineCap = 'round'; c.beginPath(); c.moveTo(p.x, p.y); c.lineTo(p.x - cos(a) * l, p.y - sin(a) * l); c.stroke(); }
      else if (p.kind === 'half') { c.save(); c.translate(p.x, p.y); c.rotate(p.r); c.beginPath(); p.side > 0 ? c.rect(0, -40, 40, 80) : c.rect(-40, -40, 40, 80); c.clip(); heart(c, 0, 0, p.s, p.col, 3.4); c.restore(); }
      else if (p.kind === 'pow') { const s = Math.min(1, p.t / .09) * (1 + Math.max(0, .16 - p.t) * 2.4), w = p.size * (.62 * p.text.length + .9); c.save(); c.translate(p.x, p.y); c.rotate(p.r); c.scale(s, s); P(c, p.col, c => { for (let i = 0; i < 20; i++) { const a = i / 20 * TAU, q = i % 2 ? .74 : 1.08; c[i ? 'lineTo' : 'moveTo'](cos(a) * w * .62 * q, sin(a) * p.size * 1.02 * q); } c.closePath(); }, 4); txt(c, p.text, 0, 1, p.size, '#fff'); c.restore(); }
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
  const JUMP = 725, FLAP = 665, GLIDE = .7, FEVER = 8;   // 한 번 뛰면 꼭 한 칸(125), 공중에서 한 번 더 뛰면 두 칸
  let L, V, P1, B, beat, x, speed, camX, W, S, shots, bad, pops, dawn, held, shake, costume, wonT, bps, slow, keyGlow, hintNow, lv, gloom = 0, flash = null, comboT = 0, cheer = null, lost = null;

  /* ---------- 시작 / 이어하기 ---------- */
  function start(idx, o) {
    lv = o.lv; costume = o.cos; L = buildLevel(idx, lv); V = L.V;
    S = { notes: 0, seen: 0, friends: new Map(), clefs: [0, 0, 0], falls: 0, noteLog: [], combo: 0, best: 0, cp: 0, rests: 0 };
    begin(0);
  }
  function begin(at, bossAgain) {
    beat = at + .001; slow = 0; bps = L.bpsAt(beat); dawn = 0; wonT = 0;
    P1 = { y: GY, vy: 0, ground: true, flaps: 1, coy: 0, buf: 0, glide: 0, bat: 0, inv: at ? 1.6 : 0, hp: V.hp, max: V.hp, charge: 0, atk: 0, ph: 0, mood: 'open', moodT: 0, mode: 'run', modeT: 0, fb: 0, fe: 0, grace: 0, gauge: P1 && at ? P1.gauge * .5 : 0 };
    if (!bossAgain) B = null;
    flash = null; comboT = 0; cheer = lost = null; if (!B) gloom = 0;
    shots = []; bad = []; pops = []; keyGlow = new Map(); held = { A: 0, B: 0 }; shake = 0; hintNow = null; Fx.list = [];
    if (B) { Music.start(L.dark, { introBeats: L.bossAt, at: beat, loop: true }); Music.heat = B.half; } else Music.start(L.def.song, { introBeats: L.intro, at: beat });
    x = beat * L.ppb;
  }
  function retry() {                       // 쉬고 나서 이어 달리기: 지나온 기록은 그대로
    S.rests++; dropCombo();
    if (B) { begin(beat + .5, true); for (const n of L.notes) if (n.x < x + 60 && !n.got) n.got = 2; B.state = 'fight'; B.mood *= .7; while (B.si < L.slots.length && L.slots[B.si].b < beat + 2.5 * bps) B.si++; return; }
    const b0 = L.checks[S.cp]; L = buildLevel(L.idx, lv);
    for (const n of L.notes) if (n.b < b0) n.got = 2;
    S.noteLog = S.noteLog.filter(i => L.notes[i].b < b0); S.notes = S.noteLog.length; S.seen = L.notes.filter(n => n.b < b0).length;
    L.foes = L.foes.filter(f => f.x > b0 * L.ppb); L.items = L.items.filter(q => q.x > b0 * L.ppb && !(q.kind === 'clef' && S.clefs[q.n]));
    S.stuck = S.stuckAt === S.cp ? S.stuck + 1 : 1; S.stuckAt = S.cp;
    begin(b0);
    if (S.stuck >= 3) { const k1 = (L.checks[S.cp + 1] || L.endBeat) * L.ppb / L.keyW; for (const k of [...L.gaps]) if (k < k1) L.gaps.delete(k); Fx.add({ kind: 'text', text: '아기 박쥐들이 구멍을 메워 줬어요', x: x + W * .3, y: 190, vx: speed, col: '#e2ccff', size: 32, life: 3 }); }   // 같은 자리에서 세 번 쉬면 살짝 도와준다
  }

  /* ---------- 버튼: 음악은 누를 때마다 한 발씩 나간다 ---------- */
  function press(k) {
    held[k] = 1;
    if (k === 'A') P1.buf = .12;
    else { P1.charge = 0.001; shoot(1); }
  }
  function release(k) {
    held[k] = 0;
    if (k === 'B') { if (P1.charge >= .6) shoot(4); P1.charge = 0; }
  }
  const tone = (base, i) => Music.tones(beat, base, 5)[i % 5];
  let shotN = 0;
  function shoot(dmg) {                    // 소리는 짝짝이(캐스터네츠)처럼. 가락은 음표를 먹을 때만 난다
    P1.atk = 1; const y = P1.y - 40;
    if (dmg > 1) { shots.push({ x: x + 40, y, vy: 0, big: 1, dmg: 3, r: 29, t: 0, pc: 4, hit: new Set() }); Snd.fx.chord(Music.tones(beat, 48, 3)); Fx.burst('star', x + 40, y, 10, ['#ffe04a', '#fff'], 190); Fx.ring(x + 44, y, '#ffe04a', 84, { vx: speed }); shake = calm ? 0 : Math.max(shake, .12); }
    else { const pc = [0, 2, 4, 5, 7, 9, 11][shotN++ % 7]; shots.push({ x: x + 36, y, vy: 0, dmg: 1, r: 12, t: 0, pc }); Snd.fx.shoot(); Fx.ring(x + 40, y, NOTE_COLORS[pc], 26, { vx: speed, life: .16 }); Fx.burst('ray', x + 40, y, 3, NOTE_COLORS[pc], 180, { g: 0, life: .16 }); }
  }

  /* ---------- 움직임. 점검 도구도 이 함수를 그대로 쓴다 ---------- */
  function phys(p, dt, X, A) {             // 결과: 1 뜀, 2 날갯짓, 4 착지, 8 구멍에 빠짐
    let ev = 0; p.buf -= dt; p.coy -= dt;
    if (p.buf > 0 && (p.ground || p.coy > 0)) { p.vy = -JUMP; p.ground = false; p.coy = p.buf = 0; ev = 1; }
    else if (p.buf > 0 && p.flaps > 0) { p.vy = -FLAP; p.flaps--; p.buf = 0; ev = 2; }
    const py = p.y; p.vy += GRAV * dt;
    if (A && p.vy > 60 && p.glide < GLIDE) { p.glide += dt; p.vy = Math.min(p.vy, 110); p.soft = 1; } else p.soft = 0;
    p.vy = Math.min(p.vy, 950); p.y += p.vy * dt; if (p.y < 104) { p.y = 104; p.vy = Math.max(0, p.vy); }
    const was = p.ground, from = p.on; p.ground = false; p.on = null;
    const land = y => { p.y = y; if (!was) ev |= 4; p.vy = 0; p.ground = true; p.flaps = 1; p.glide = 0; p.coy = .09; };
    if (p.vy >= 0) {
      for (const q of L.plats) if (X > q.x - 12 && X < q.x + q.w + 12 && py <= GY - q.h + 4 && p.y >= GY - q.h) { land(GY - q.h); p.on = q; break; }
      if (!p.ground && py <= GY + 6 && p.y >= GY && (L.solid(X - 15) || L.solid(X + 15))) land(GY);
    }
    if (was && from && !p.ground && !ev) p.vy = Math.max(p.vy, DROP);   // 위 칸 끝에서는 미적거리지 않고 바로 내려선다
    if (p.y > GY + 90) ev |= 8;
    return ev;
  }
  /* 음표 판정. 발이 그 음표의 층보다 얼마나 위에 있는지로 본다. 아래층에서는 못 먹지만(뛰어올라야 한다),
     위로는 넉넉해서 뛰어넘거나 떨어지면서 스치기만 해도 먹는다 */
  const OVER = 132, UNDER = 54, LEADX = 34, TRAILX = 46;
  const inTier = (p, n, tol) => { const d = GY - p.y - n.t * TIER; return p.ground ? Math.abs(d) < tol : d > -UNDER && d < OVER; };
  const FOE = 46;                          // 적의 가운데 높이. 그림은 키 95에 폭 85쯤이고, 몸이 닿는 판정은 그보다 너그럽다
  const foeY = f => GY - f.h - FOE - (f.air ? sin(Game.t * 3 + f.seed) * 6 : 0);
  const touchFoe = (p, f, X) => { const dx = Math.abs(f.x - X), up = foeY(f) + FOE - p.y; return dx > 46 || up > 82 || up < -60 ? 0 : p.vy > 40 && up > 20 ? 2 : dx < 32 && up < 50 ? 1 : 0; };      // 1 부딪힘, 2 밟음
  const touchThorn = (p, q, X) => Math.abs(q.x - X) < 26 && GY - p.y - q.h < 28 && GY - p.y - q.h > -30;

  /* ---------- 사건 ---------- */
  function say(text, X, y, col = '#fffaf0', size = 34, life = .7) { Fx.add({ kind: 'text', text, x: X, y, vy: -70, vx: speed * .55, col, size, life }); }
  const POW = ['뿅!', '퐁!', '짠!', '통!'];
  function befriend(f, how) {
    if (f.happy) return;
    f.happy = .001; S.friends.set(f.id, f.type); P1.gauge += 2;
    const X = f.x, Y = foeY(f), col = NOTE_COLORS[(f.id * 5) % 12];
    Snd.fx.friend(Music.tones(beat, 84, 3)); if (how === 'stomp') Snd.fx.stomp();
    Fx.burst('puff', X, Y, 12, '#5a1a55', 230, { g: -40, s: 2.1, life: .5 }); Fx.pow(X + 30, Y - 62, POW[f.id % 4], col, 36, { vx: speed * .35, vy: -50 }); Fx.ring(X, Y, col, 92); Fx.burst('ray', X, Y, 10, [col, '#fff'], 330, { g: 0, life: .3 }); Fx.burst('heart', X, Y, 8, ['#ff5d7a', '#ff9db0'], 190);
    shake = calm ? 0 : Math.max(shake, .1);
  }
  function hurt(force) {
    if (!force && (P1.inv > 0 || P1.mode !== 'run') || (B && B.state === 'won')) return;
    P1.hp--; P1.inv = V.inv; P1.mood = 'hurt'; P1.moodT = .8; P1.charge = 0; if (P1.gauge < V.fever) P1.gauge = Math.max(0, P1.gauge - 12); dropCombo(); shake = calm ? 0 : .5; flash = { col: '235,40,70', t: .5, d: .5 };
    Snd.fx.hurt(); Fx.pow(x + 64, P1.y - 124, '아야!', '#e8364f', 42, { vx: speed * .8, vy: -40, life: .8 }); Fx.ring(x, P1.y - 40, '#ff4d5e', 110, { vx: speed }); Fx.burst('star', x, P1.y - 50, 10, ['#ffd24a', '#fff'], 260); Fx.burst('ray', x, P1.y - 44, 10, '#ff6b6b', 340, { g: 0, life: .3, vr: 0 });
    for (const side of [-1, 1]) Fx.add({ kind: 'half', side, x: camX + 32 + P1.hp * 38, y: 32, vx: speed + side * 70, vy: -60, g: 620, vr: side * 4, s: 1.5, col: '#ff5470', life: .9 });      // 쪼개진 하트
    if (B && B.state === 'fight') B.mood = Math.max(0, B.mood - (S.rests > 2 ? 0 : V.hit));   // 여러 번 쉬었으면 봐준다
    if (P1.hp <= 0) Game.rest();
  }
  /* ---------- 피아노 타임 ----------
     게이지가 차면 다음 마디의 첫 박에 맞춰 피아노를 타고, 그동안 음표는 저절로 모이며 반주는 피아노·현·합창·북이 모두 나온다.
     내리는 때도 미리 정한다: 마디가 끝나고, 다음 음표가 있는 칸의 건반 위이고, 바로 앞에 장애물이 없는 자리 */
  function landing(b) {
    const X = b * L.ppb, v = L.ppb * L.bpsAt(b), n = L.notes.find(n => n.x > X - 5), t = n ? n.t : 0, to = Math.max(n ? Math.min(n.x, X + v * .9) : 0, X + v * .35);
    const floor = t ? L.plats.some(q => q.t === t && q.x <= X - 16 && q.x + q.w >= to) : (() => { for (let q = X - 20; q <= to + 20; q += 30) if (!L.solid(q)) return false; return true; })();
    return floor && ![...L.foes, ...L.thorns, ...L.slots].some(q => (q.x0 ?? q.x) > X - 30 && (q.x0 ?? q.x) < X + v * .9) ? { b, t } : null;
  }
  function planFever() {
    const p = P1, bar = L.def.song.bar, up = b => L.intro + Math.ceil((b - L.intro) / bar - 1e-6) * bar, fb = up(Math.max(beat + .55 * bps, B ? L.bossAt : 0)), v = L.bpsAt(fb), last = B ? 1e9 : L.endBeat - bar;
    const want = Math.min(fb + Math.max(2, Math.round(FEVER * v / bar / 2) * 2) * bar, last); if ((want - fb) / v < 4) return;      // 곡이 곧 끝나면 아껴 두었다가 대장전에서 탄다
    if (B) L.extend((want + 5 * bar) * L.ppb);
    const spots = []; for (let b = Math.ceil((fb + 4.5 * v) * 2) / 2; b <= Math.min(last, want + 3 * bar); b += .5) spots.push([Math.abs(b - want) + ((b - fb) % bar ? bar * .75 : 0), b]);
    let end = null; for (const [, b] of spots.sort((a, b) => a[0] - b[0])) if ((end = landing(b))) break;      // 되도록 마디 끝에서
    p.fb = fb; p.fe = end ? end.b : want; p.ft = end ? end.t : 0; Music.grand(fb, p.fe);
    if (Snd.ok()) Snd.fx.swell(Music.timeAt(fb, beat, bps), Music.tones(fb, 48, 15));
  }
  function fever() {
    const p = P1; p.mode = 'fever'; p.gauge = 0; p.vy = -160; p.y = Math.min(p.y, GY - 60); p.charge = 0; flash = { col: '255,214,90', t: .7, d: .7 };
    say('피아노 타임!', camX + Math.max(W * .5, 470), 256, '#ffdc4a', 58, 1.3); Fx.burst('star', x, p.y - 30, 18, NOTE_COLORS, 300); Fx.ring(x, p.y - 40, '#ffdc4a', 190, { vx: speed, life: .55 }); Fx.ring(x, p.y - 40, '#fff', 130, { vx: speed, life: .45 });
  }
  function feverEnd() {
    const p = P1; p.mode = 'run'; p.fb = 0; p.vy = 0; p.inv = Math.max(p.inv, 1.2); p.flaps = 1; p.ground = false; p.on = null; p.glide = 0; p.grace = .6; p.coy = 0; p.buf = 0;
    if (Snd.ok()) Snd.fx.feverEnd(Music.tones(beat, 60, 7)); Fx.burst('star', x, p.y, 12, '#c9a6ff', 220);
  }
  const auto = () => P1.mode === 'fever' || P1.grace > 0;       // 음표가 저절로 모이는 동안

  /* ---------- 연속 음표 ---------- */
  const CHEER = [[5, '좋아!'], [10, '멋져!'], [20, '대단해!'], [30, '신난다!'], [40, '굉장해!'], [50, '환상적이야!'], [70, '최고야!'], [100, '브라보!'], [150, '천재 피아니스트!'], [200, '전설이야!']];
  function dropCombo() { if (S.combo >= 5) lost = { n: S.combo, t: 0 }; S.combo = 0; cheer = null; }
  function addCombo() {
    S.combo++; S.best = Math.max(S.best, S.combo); comboT = .25; lost = null; const n = S.combo, w = CHEER.find(q => q[0] === n) || (n > 200 && n % 50 === 0 ? [n, '브라보!'] : null); if (!w) return;
    cheer = { s: w[1], t: 0 }; const X = camX + comboX() - 60, Y = comboY(); Snd.fx.combo(Music.tones(beat, 84, 4));
    Fx.ring(X, Y, '#ffdc4a', 100, { vx: speed, life: .45 }); for (let i = 0; i < (calm ? 4 : 12); i++) { const a = i / 12 * TAU; Fx.add({ kind: 'star', x: X, y: Y, vx: speed + cos(a) * 190, vy: sin(a) * 150, g: 120, col: NOTE_COLORS[i], s: .8, life: .6, vr: 6 }); }
  }
  function getNote(n) {                    // 여기서만 가락이 울린다
    n.got = 1; addCombo();
    if (n.main) { S.notes++; S.seen++; S.noteLog.push(n.i); }
    if (P1.mode !== 'fever') P1.gauge++;
    const sad = B && B.state === 'fight', big = P1.mode === 'fever';
    if (Snd.ok()) { const at = Music.timeAt(n.b, beat, bps), d = Math.max(.22, n.d / bps); big ? Snd.I.grand(n.m, at, d) : sad ? Snd.I.gloom(n.m, at, d, B.mood / B.max) : Snd.I.lead(n.m, at, d); Snd.fx.pick(n.m, at, S.combo); }
    const on = n.t && L.plats.find(q => q.t === n.t && n.x > q.x - 20 && n.x < q.x + q.w + 20);
    if (on) { on.glow = 1; on.pc = n.pc; on.dip = 1; } else if (!n.t) keyGlow.set(Math.floor(n.x / L.keyW), { t: 1.3, pc: n.pc, name: 1 });
    pops.push({ x: n.x, y: (auto() ? P1.y - 50 : GY - n.h) - 34, pc: n.pc, t: 0 });
    const X = n.x, Y = auto() ? P1.y - 44 : GY - n.h, col = NOTE_COLORS[n.pc];
    Fx.ring(X, Y, col, 46 + Math.min(34, S.combo), { vx: speed * .25 }); Fx.burst('ray', X, Y, 7, [col, '#fff'], 260, { g: 0, life: .26 }); Fx.burst('star', X, Y, S.combo >= 20 ? 4 : 2, [col, '#ffe04a'], 170, { s: .62 });
    const far = P1.y - 40 - Y; if (!auto() && Math.abs(far) > 46) Fx.add({ kind: 'note', x0: X, y0: Y + 8, x: X, y: Y + 8, pc: n.pc, s: .9, life: .2, home: () => [x, P1.y + 10] });      // 스친 음표는 도레에게 빨려 온다
    if (sad) { Fx.add({ kind: 'note', x0: X, y0: Y, x: X, y: Y, pc: n.pc, s: .95, life: .5, home: () => [bossX() - 20, GY - B.h - 90] }); bossHit(1, bossX() - 30, GY - B.h - 90, 1); }      // 먹은 음이 대장에게 날아간다
  }
  const rate = () => S.seen ? Math.floor(S.notes / S.seen * 100) : 100;

  /* ---------- 대장: 이 노래를 망친 범인. 나타나면 곡이 단조로, 느리고 어둡게 바뀐다.
     어두운 가락을 끝까지 들려주면 기분이 풀리고 원래 노래가 돌아온다 ---------- */
  const LEAD = [2.2, 1.8, 1.55];            // 대장이 던진 것이 도착하기까지 (초)
  function bossStart() {
    B = { d: L.def.boss, mood: 0, max: L.bossMax, sx: W + 190, h: 60, t: 0, state: 'enter', said: 0, say: null, si: 0, tele: 0, half: 0, flash: 0 };
    Music.start(L.dark, { introBeats: L.bossAt, at: beat, loop: true }); Snd.fx.doom(); flash = { col: '30,14,70', t: .9, d: .9 }; shake = calm ? 0 : .4;
  }
  const bossX = () => camX + B.sx;
  /* 던진 것은 악보에서 미리 정해 둔 자리(slots)에 도레와 동시에 도착한다. 음표를 먹을 자리나 내려설 자리에는 오지 않는다 */
  function bossThrow(s) {
    const T = (s.b - beat) / bps, high = s.kind === 'high', X = bossX() - 50, Y = GY - B.h - 90;
    for (const dx of s.kind === 'two' ? [0, 62] : [0]) bad.push({ kind: B.d.shot[high ? 1 : 0], x: X, y: Y, x0: X, y0: Y, x1: s.x + 6 + dx, y1: GY - s.h - (high ? 142 : 24), T, t: 0, r: high ? 25 : 20, hop: s.kind === 'lob' ? 1 : 0, h: s.h });
    Snd.fx.toss(high); B.toss = .25;
  }
  function bossHit(d, sx, sy, quiet) {
    if (B.state !== 'fight') return;
    B.mood = Math.min(B.max, B.mood + d); B.flash = .18; if (!quiet) { Snd.fx.poke(); Fx.ring(sx, sy, '#ff9db0', 60, { vx: speed }); }
    Fx.burst('heart', sx, sy, d > 1 ? 6 : 1, ['#ff5d7a', '#ffb0c0'], 160);
    if (!B.half && B.mood >= B.max / 2) { B.half = 1; B.say = { s: B.d.half, t: 3.2 }; Music.heat = 1; }
    if (B.mood >= B.max) {
      B.state = 'won'; B.say = { s: B.d.bye, t: 6 }; wonT = 0; Snd.fx.clef(); Snd.fx.cheer(); Fx.confetti(W, camX, 80); flash = { col: '255,244,190', t: .9, d: .9 };
      for (const q of bad) Fx.burst('note', q.x, q.y, 3, 0, 160, { pc: [0, 4, 7][Math.random() * 3 | 0], life: .9 });
      for (const n of L.notes) if (!n.got && n.x > x && n.x < camX + W) Fx.burst('star', n.x, GY - n.h, 4, NOTE_COLORS[n.pc], 150);
      bad = []; P1.mood = 'happy'; P1.moodT = 12; P1.charge = 0; slow = L.idx === 8 ? 1.27 : L.bps0;
      const bar = L.def.song.bar, at = L.bossAt + Math.ceil((beat + .6 - L.bossAt) / bar) * bar;
      L.idx === 8 ? Music.start(Songs.lullaby, { introBeats: Math.ceil(beat) + 1, at: beat, loop: true }) : Music.start(Songs.reprise(L.def.song), { introBeats: at, at: beat, loop: true });   // 되찾은 노래 (마지막 대장은 자장가)
    }
  }
  function bossUpdate(dt) {
    B.t += dt; B.flash = Math.max(0, B.flash - dt); B.tele = Math.max(0, B.tele - dt); B.toss = Math.max(0, (B.toss || 0) - dt);
    if (B.t > .5) B.sx = lerp(B.sx, W - (W < 800 ? 108 : 140), 1 - Math.exp(-dt * 2.6));
    if (B.state === 'enter' && B.t > 1.2) B.state = 'fight';
    if (!B.said && B.t > 2.3) { B.said = 1; B.say = { s: B.d.hi, t: 3.4 }; }
    if (B.say && (B.say.t -= dt) <= 0) B.say = null;
    const hTo = B.state === 'won' ? 8 : 62 + 54 * sin(B.t * .95); B.h = lerp(B.h, hTo, 1 - Math.exp(-dt * 3));
    if (B.state === 'fight') {
      for (let s; (s = L.slots[B.si]) && (s.b - beat) / bps < LEAD[lv] + .35;) { if ((s.b - beat) / bps > LEAD[lv]) { B.tele = .1; break; } B.si++; if ((s.b - beat) / bps > .9) bossThrow(s); }
      if (P1.hp <= 1 && !L.items.some(q => q.kind === 'juice' && !q.got && q.x > x) && B.t - (B.juice || -99) > 14) { B.juice = B.t; const n = L.notes.find(n => n.x > x + W); L.items.push({ kind: 'juice', x: n ? n.x + 30 : x + W, h: (n ? n.t : 0) * TIER + 64 }); }
    }
    if (B.state === 'won') { wonT += dt; if (wonT > .5 && Math.random() < dt * 5) Fx.add({ kind: 'heart', x: bossX() + (Math.random() - .5) * 120, y: GY - 150 - B.h, vy: -60, vx: speed, col: '#ff7f96', s: 1, life: 1.2 }); if (wonT > (L.idx === 8 ? 7.5 : 7)) Game.concert(L, S, B); }
  }

  /* ---------- 매 순간 ---------- */
  function update(dt, viewW) {
    W = viewW; const s = L.def.song, px = Math.max(140, W * .2), pr = clamp((beat - L.intro) / s.len, 0, 1), target = slow || L.bpsAt(beat);
    bps = slow ? lerp(bps, target, dt * 2) : target;
    beat += dt * bps; x = beat * L.ppb; speed = L.ppb * bps; camX = x - px;
    Music.update(beat, bps);
    L.checks.forEach((b, i) => { if (i > S.cp && beat > b) S.cp = i; });
    if (!B && beat >= L.endBeat) bossStart();
    if (!(B && B.state === 'won')) L.extend(camX + W * 2.5);
    if (B) bossUpdate(dt);
    gloom = lerp(gloom, B && B.state !== 'won' ? 1 - .5 * B.mood / B.max : 0, 1 - Math.exp(-dt * (B && B.state === 'won' ? 2.5 : 1.6)));
    if (flash && (flash.t -= dt) <= 0) flash = null; comboT = Math.max(0, comboT - dt); if (cheer) cheer.t += dt; if (lost && (lost.t += dt) > .9) lost = null;
    dawn = L.idx === 8 ? (B && B.state === 'won' ? Math.max(0, dawn - dt * .35) : B ? Math.max(dawn, .75) : pr * .75) : 0;
    shake = Math.max(0, shake - dt);

    /* 도레 */
    const p = P1; p.inv = Math.max(0, p.inv - dt); p.atk = Math.max(0, p.atk - dt * 6); p.bat = Math.max(0, p.bat - dt); p.modeT -= dt;
    if ((p.moodT -= dt) <= 0) p.mood = 'open';
    if (held.B && p.charge > 0) { const o = p.charge; p.charge += dt; if (o < .6 && p.charge >= .6) Snd.fx.charged(); }
    if (p.mode === 'fever') {
      const left = (p.fe - beat) / bps, n = L.notes.find(n => n.x > x + 60), down = left < .8, ty = down ? GY - p.ft * TIER - 16 : n ? GY - n.h + 10 : GY - 150; p.modeT = left; p.buf = 0;
      if (held.A && !down) p.vy = Math.max(p.vy - 1700 * dt, -360); else p.vy = lerp(p.vy, clamp((ty - p.y) * 5, -330, 330), 1 - Math.exp(-dt * (down ? 14 : 7)));       // 누르면 위로, 놓으면 가락을 따라 오르내린다
      p.y = clamp(p.y + p.vy * dt, 196, GY - 10);
      if (left <= 0) feverEnd();
    } else if (p.mode === 'carry') {       // 아기 박쥐가 바닥까지만 데려다준다. 위 칸은 스스로 뛰어서!
      p.y = lerp(p.y, GY - 44, 1 - Math.exp(-dt * 9)); p.vy = 0; p.buf = 0;
      if (p.modeT < 0 && L.solid(x - 24) && L.solid(x + 34)) { p.mode = 'run'; p.flaps = 1; p.ground = false; p.glide = 0; p.coy = .5; }   // 내려 주자마자 눌러도 제대로 뛴다
    } else {
      const ev = phys(p, dt, x, held.A);
      if (ev & 1) { Snd.fx.jump(); Fx.burst('puff', x, p.y, 5, 'rgba(255,255,255,.8)', 80, { g: 0 }); }
      if (ev & 2) { p.bat = .6; Snd.fx.flap(); Fx.burst('puff', x, p.y - 20, 6, '#c9a6ff', 110, { g: 0 }); }
      if (p.soft) p.bat = Math.max(p.bat, .08);
      if (ev & 4) { Fx.burst('puff', x, p.y, 4, 'rgba(255,255,255,.8)', 70, { g: 0 }); Snd.fx.land(); if (p.on) p.on.dip = 1; }
      if (ev & 8) {                        // 구멍에 빠지면 아기 박쥐들이 구해 준다 (하트 하나)
        S.falls++; Snd.fx.rescue(); if (p.inv <= 0 || lv) hurt(1); if (p.hp <= 0) return;
        p.mode = 'carry'; p.modeT = .45; p.inv = V.inv + .4; say('구해 줄게!', x + 150, GY - 250, '#e2ccff', 30, 1.1);
      }
    }
    p.grace = p.ground ? Math.min(p.grace, .06) - dt : p.grace - dt;
    p.ph += dt * (slow && L.idx === 8 ? 9 : 16); p.gauge = Math.min(p.gauge, V.fever);
    if (p.gauge >= V.fever && !p.fb && p.mode === 'run' && !slow && (!B || B.state === 'fight')) planFever();
    if (p.fb && p.mode !== 'fever' && (slow || beat >= p.fb)) { if (p.mode === 'run' && !slow) fever(); else { p.fb = 0; Music.grand(1e9, 0); } }
    for (const [k, g] of keyGlow) if ((g.t -= dt * 1.7) <= 0) keyGlow.delete(k);
    for (const q of L.plats) { if (q.dip) q.dip = Math.max(0, q.dip - dt * 5); if (q.glow) q.glow = Math.max(0, q.glow - dt * 2.4); }
    const fev = p.mode === 'fever', cy = p.y - (fev ? 30 : 40);

    /* 음표: 같은 층에 있어야 먹을 수 있고, 먹으면 박자에 맞춰 그 음이 난다 */
    if (slow) L.notes = [];
    for (const n of L.notes) {
      if (n.x < x - TRAILX) { if (!n.got) { n.got = 3; if (n.main) S.seen++; if (n.x > L.ppb * L.intro - 50) dropCombo(); if (p.gauge < V.fever) p.gauge = Math.max(0, p.gauge - V.slip); } continue; }
      if (n.x > x + 60) break;
      if (!n.got && p.mode !== 'carry' && n.x - x < LEADX && (auto() || inTier(p, n, V.tol))) getNote(n);
    }
    for (const q of L.items) if (!q.got && Math.abs(q.x - x) < 40 && p.mode !== 'carry' && Math.abs(GY - q.h - cy) < (fev ? 90 : 56)) {
      q.got = 1; const X = q.x, Y = GY - q.h;
      if (q.kind === 'clef') { S.clefs[q.n] = 1; Snd.fx.clef(); say('찾았다!', X + 40, Y - 30, '#ffdc4a', 40, 1); Fx.burst('star', X, Y, 14, ['#ffd24a', '#fff'], 240); }
      else { p.hp = Math.min(p.max, p.hp + 1); Snd.fx.heart(); say('꿀꺽! +1', X + 40, Y - 30, '#ff8f8a', 34, .9); Fx.burst('heart', X, Y, 8, '#ff5d5d', 180); }
    }

    /* 친구들 */
    for (const f of L.foes) {
      if (f.happy) { f.happy += dt; f.x += speed * .5 * dt; f.h += dt * (60 + f.happy * 220); continue; }
      if (f.run && f.x0 > x) f.x = f.x0 + (f.x0 - x) * f.run;       // 마주 달려오는 친구: 제자리에서 딱 만난다
      f.poke = Math.max(0, f.poke - dt * 5);
      if (f.x < camX - 80 || f.x > camX + W + 60) continue;
      if (fev) { if (Math.abs(f.x - x) < 90 && Math.abs(foeY(f) - cy) < 90) befriend(f); continue; }
      const hit = p.mode === 'run' ? touchFoe(p, f, x) : 0;
      if (hit === 2) { befriend(f, 'stomp'); p.vy = held.A ? -JUMP : -560; p.flaps = 1; p.glide = 0; p.ground = false; p.coy = 0; }
      else if (hit) hurt();
    }
    L.foes = L.foes.filter(f => f.h < 700 && f.x > camX - 300);
    for (const q of L.thorns) {
      if (q.bloom) { q.bloom = Math.min(1, q.bloom + dt * 4); continue; }
      if (fev && Math.abs(q.x - x) < 60) { q.bloom = .01; continue; }
      if (p.mode === 'run' && touchThorn(p, q, x)) hurt();
    }

    /* 내가 쏜 음악 */
    for (const s of shots) {
      s.t += dt; s.x += (speed + (s.big ? 520 : 620)) * dt;
      let bestD = 1e9, ty = null; const reach = [66, 52, 44][lv];
      const see = (X, Y) => { const d = X - s.x; if (d > -10 && d < 430 && Math.abs(Y - s.y) < reach && d < bestD) { bestD = d; ty = Y; } };
      for (const f of L.foes) if (!f.happy) see(f.x, foeY(f));
      for (const q of bad) see(q.x, q.y);
      for (const q of L.thorns) if (!q.bloom) see(q.x, GY - q.h - 20);
      if (ty !== null) s.vy = lerp(s.vy, clamp((ty - s.y) / Math.max(.1, bestD / 620), -380, 380), 1 - Math.exp(-dt * 14)); else s.vy *= .96;
      s.y += s.vy * dt; if (s.y > GY - 14) { s.y = GY - 14; s.vy = 0; }
      const gone = () => { if (!s.big) s.dead = 1; };
      for (const f of L.foes) if (!f.happy && !(s.hit && s.hit.has(f)) && Math.hypot(f.x - s.x, (foeY(f) - s.y) * .8) < s.r + 36) {
        f.hp -= s.dmg; if (s.hit) s.hit.add(f); if (f.hp <= 0) befriend(f); else { f.poke = 1; Snd.fx.poke(); Fx.ring(s.x, s.y, '#fff', 54); Fx.burst('star', s.x, s.y, 6, ['#fff', '#ffe04a'], 180); } gone(); break;
      }
      if (!s.dead) for (const q of L.thorns) if (!q.bloom && Math.hypot(q.x - s.x, GY - q.h - 20 - s.y) < s.r + 24) { q.bloom = .01; Snd.fx.friend(Music.tones(beat, 84, 3)); Fx.pow(q.x, GY - q.h - 74, '활짝!', '#ff7f9a', 32, { vx: speed * .3, vy: -40 }); Fx.ring(q.x, GY - q.h - 20, '#ff9db0', 84); Fx.burst('heart', q.x, GY - q.h - 26, 8, ['#ff9db0', '#fff'], 190); gone(); break; }
      if (!s.dead) for (const q of bad) if (!q.dead && Math.hypot(q.x - s.x, q.y - s.y) < s.r + q.r) { q.dead = 1; P1.gauge++; Snd.fx.friend(Music.tones(beat, 84, 3)); Fx.pow(q.x, q.y - 30, '받아쳐!', '#3fa7e8', 32, { vx: speed * .5, vy: -40 }); Fx.ring(q.x, q.y, '#8fd6ff', 90); Fx.burst('ray', q.x, q.y, 9, ['#8fd6ff', '#fff'], 320, { g: 0, life: .3 }); for (const k of [0, 1, 2]) Fx.add({ kind: 'note', x0: q.x, y0: q.y + k * 16 - 16, x: q.x, y: q.y, pc: (s.pc + k * 4) % 12, s: .8, life: .4 + k * .07, home: () => [bossX() - 20, GY - B.h - 90] }); if (B) bossHit(2, bossX() - 30, GY - B.h - 90); gone(); break; }
      /* 연타해도 대장의 기분은 천천히 풀린다: 대장전의 주인공은 음표 */
      if (!s.dead && B && B.state === 'fight' && !(s.hit && s.hit.has(B)) && Math.abs(bossX() - s.x) < s.r + 56 && s.y < GY - B.h + 10 && s.y > GY - B.h - 190) { bossHit(s.big ? 3 : .5 * clamp((B.t - (B.shotT ?? -9)) / .5, .1, 1), s.x, s.y); B.shotT = B.t; if (s.hit) s.hit.add(B); gone(); }
      if (s.t > 1.15 || s.x > camX + W + 60) s.dead = 1;
    }
    shots = shots.filter(s => !s.dead);

    /* 대장이 보낸 것 */
    for (const q of bad) {
      q.t += dt; const u = q.t / q.T; q.x = lerp(q.x0, q.x1, u); q.y = lerp(q.y0, q.y1, ease(clamp(u * 2, 0, 1))) - (q.hop && u > .5 ? Math.abs(sin((u - .5) * 4 * Math.PI)) * 62 : 0);
      if (fev) { if (Math.hypot(q.x - x, q.y - cy) < 90) { q.dead = 1; Fx.burst('star', q.x, q.y, 6, '#fff', 160); } }
      else if (p.mode === 'run' && Math.hypot(q.x - x, q.y - (p.y - 34)) < q.r + 19) { hurt(); q.dead = 1; }
      if (q.x < camX - 60) q.dead = 1;
    }
    bad = bad.filter(q => !q.dead);
    for (const q of pops) q.t += dt; pops = pops.filter(q => q.t < .62);
    hintNow = L.hints.find(q => x > q.x - 120 && x < q.x2 - 60) || null;
    if (L.notes.length > 900) { L.notes = L.notes.filter(n => n.x > camX - 200 || n.main); L.plats = L.plats.filter(q => q.x + q.w > camX - 200); }
  }

  /* ---------- 그리기 ---------- */
  function keys(c, t) {
    const kw = L.keyW, k0 = Math.floor(camX / kw) - 1, k1 = Math.ceil((camX + W) / kw) + 1;
    c.fillStyle = ['#23324f', '#3b1c30', '#352c5e'][L.def.world]; c.fillRect(camX - 5, GY + 3, W + 10, H - GY);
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
  function plat(c, q, t) {                // 위층 검은 건반. 먹은 음의 색으로 물든다
    const y = GY - q.h + (q.dip || 0) * 5, f = sin(t * 9 + q.x), two = q.t === 2;
    for (const d of [0, 1]) { c.save(); c.translate(q.x + (d ? q.w - 4 : 4), y + 12); c.scale(d ? 1 : -1, 1); c.rotate(-.2 - f * .4); P(c, two ? '#e58fb0' : '#a27be0', c => { c.moveTo(-4, 5); c.quadraticCurveTo(8, -18, 27, -15); c.quadraticCurveTo(24, -6, 26, 2); c.quadraticCurveTo(16, 0, 11, 10); c.closePath(); }, 2.8); c.restore(); }
    P(c, two ? '#6e2f5c' : '#43305f', c => rr(c, q.x, y, q.w, 25, [5, 5, 10, 10])); c.fillStyle = two ? '#a8588c' : '#7d66a6'; c.beginPath(); rr(c, q.x + 7, y + 4, q.w - 14, 6, 3); c.fill();
    if (q.glow) { c.globalAlpha = q.glow; c.fillStyle = NOTE_COLORS[q.pc]; c.beginPath(); rr(c, q.x + 3, y + 2, q.w - 6, 20, [3, 3, 8, 8]); c.fill(); c.globalAlpha = 1; }
    if (q.up && (lv === 0 || L.idx < 2)) { const k = (t * 1.5) % 1, X = q.x - 26; c.strokeStyle = OL; c.lineCap = c.lineJoin = 'round'; for (const [w, col] of [[10, OL], [5, '#ffdc4a']]) { c.lineWidth = w; c.strokeStyle = col; c.beginPath(); for (let i = 0; i < q.up; i++) { const Y = y + 62 - k * 16 - i * 20; c.moveTo(X - 13, Y); c.lineTo(X, Y - 13); c.lineTo(X + 13, Y); } c.stroke(); } }
  }
  function balloon(c, y, col) { c.strokeStyle = OL; c.lineWidth = 2.4; c.beginPath(); c.moveTo(0, y + 26); c.quadraticCurveTo(-5, y + 40, 0, y + 58); c.stroke(); PS(c, col, 'rgba(60,20,80,.3)', c => { c.moveTo(0, y + 26); c.bezierCurveTo(-30, y + 8, -24, y - 24, 0, y - 24); c.bezierCurveTo(24, y - 24, 30, y + 8, 0, y + 26); c.closePath(); }, 4, -4, 3); }
  function foe(c, f, t) {                  // 음악을 맞으면 악당 모습이 벗겨지고 귀여운 친구가 풍선을 타고 떠난다
    const y = GY - f.h - (f.air && !f.happy ? sin(t * 3 + f.seed) * 6 : 0), hop = f.air || f.happy ? 0 : Math.abs(sin(beat * Math.PI + (f.seed % 2) * 1.57)) * 6;
    if (f.happy) at(c, f.x, y, 1.15 + Math.max(0, .18 - f.happy) * 3, c => { if (f.happy > .15) balloon(c, -112, NOTE_COLORS[(f.id * 5) % 12]); Art[f.type](c, t, 'happy', f.seed); }, sin(t * 4 + f.seed) * .12);
    else { const near = clamp(1 - Math.abs(f.x - x - 150) / 260, 0, 1); at(c, f.x, y - hop, 1 + near * .06 + f.poke * .14, c => Art.villain(c, f.type, t, { seed: f.seed, hit: f.poke > 0 }), sin(t * 5 + f.seed) * .05); }
  }
  function badThing(c, q, t) {
    c.fillStyle = 'rgba(255,235,190,.3)'; c.beginPath(); c.arc(q.x, q.y, 33 + sin(t * 12) * 3, 0, TAU); c.fill();
    c.save(); c.translate(q.x, q.y); SHOT[q.kind](c, q); c.restore(); LW = 3.4;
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
      const fr = [...new Set([...S.friends.values(), 'ghost', 'garlic', 'mouse'])].slice(0, W < 800 ? 2 : 3), sing = comboT > .05;      // 친구들이 무지개 오선을 타고 따라오며 노래한다
      c.globalAlpha = .26; for (let i = 0; i < 9; i++) { const a = t * .5 + i * TAU / 9; c.fillStyle = i % 3 ? '#fff3b0' : '#ffd24a'; c.beginPath(); c.moveTo(x, p.y - 44); c.lineTo(x + cos(a) * 330, p.y - 44 + sin(a) * 330); c.lineTo(x + cos(a + .24) * 330, p.y - 44 + sin(a + .24) * 330); c.fill(); } c.globalAlpha = 1;
      for (let i = 0; i < 5; i++) { c.strokeStyle = NOTE_COLORS[[0, 3, 5, 8, 10][i]]; c.lineWidth = 6; c.lineCap = 'round'; c.beginPath(); for (let k = 0; k < 12; k++) c[k ? 'lineTo' : 'moveTo'](x - 60 - k * 24, p.y - 52 + i * 11 + sin(t * 8 - k * .55) * k * 1.6); c.stroke(); }
      fr.forEach((n, i) => at(c, x - 112 - i * 50, p.y - 6 + sin(t * 8 - (52 + i * 50) / 24 * .55) * 10 - (sing ? 8 : 0), .66, c => Art[n](c, t, sing ? 'sing' : 'happy', i), sin(t * 6 + i) * .12));
      if (p.modeT < 1 && Math.floor(t * 10) % 2) c.globalAlpha = .7;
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
    const n = 14, kw = 14.5, gx = 16, gy = 58, f = p.mode === 'fever' ? (p.fe - beat) / (p.fe - p.fb) * n : p.gauge / V.fever * n, full = p.gauge >= V.fever && t % .24 < .12;
    P(c, '#6b4a9c', c => rr(c, gx - 4, gy - 4, n * kw + 8, 32, 8), 3.4);
    for (let i = 0; i < n; i++) { c.fillStyle = full ? '#ffe04a' : i < f ? NOTE_COLORS[[0, 2, 4, 5, 7, 9, 11][i % 7]] : '#fffaf0'; c.beginPath(); rr(c, gx + i * kw + .8, gy, kw - 1.6, 24, [2, 2, 4, 4]); c.fill(); }
    c.fillStyle = OL; for (let i = 0; i < n - 1; i++) if (i % 7 !== 2 && i % 7 !== 6) c.fillRect(gx + (i + 1) * kw - 3.6, gy, 7.2, 13);
    const w = Math.min(300, W - 480), cx = W / 2 + 20, x0 = cx - w / 2, pct = rate();
    if (!B) {                              // 가운데: 오선 악보 위의 진행 표시
      c.strokeStyle = 'rgba(255,250,240,.8)'; c.lineWidth = 2; for (let i = 0; i < 5; i++) { c.beginPath(); c.moveTo(x0, 20 + i * 7); c.lineTo(x0 + w, 20 + i * 7); c.stroke(); }
      const pr = clamp(beat / L.endBeat, 0, 1); clef(c, x0 + 6, 32, .68, '#fffaf0');
      L.checks.forEach(b => { if (b) { c.fillStyle = beat > b ? '#ffdc4a' : 'rgba(255,250,240,.9)'; c.fillRect(x0 + w * b / L.endBeat - 2, 18, 4, 32); } });
      at(c, x0 + w, 47, .3, c => Art[L.def.boss.art](c, 0, 'grumpy')); LW = 3.4;
      at(c, x0 + w * pr, 36 + sin(t * 8) * 2, .8, c => Art.tinyBat(c, t, '#a27be0'));
    } else {                               // 대장의 기분
      const m = B.mood / B.max, bw = Math.max(w, 220), bx = cx - bw / 2;
      txt(c, B.d.name, cx, 24, 25);
      P(c, 'rgba(42,26,58,.6)', c => rr(c, bx, 42, bw, 22, 11), 3.6); if (m > .02) { c.fillStyle = m < .5 ? '#ff9f3d' : '#ff6f91'; c.beginPath(); rr(c, bx + 4, 46, Math.max(14, (bw - 8) * m), 14, 7); c.fill(); }
      heart(c, bx + bw * m, 53, 1.05 + B.flash * 1.4, '#ff5470', 3); return;
    }
    drawNote(c, x0 + 12, 76, 4, .62); txt(c, `멜로디 ${pct}%`, x0 + 34, 74, 24, pct >= 92 ? '#ffdc4a' : pct >= 50 ? '#fffaf0' : '#ffb3a8', { align: 'left' });
    [0, 1, 2].forEach(i => { c.globalAlpha = S.clefs[i] ? 1 : .4; clef(c, x0 + 196 + i * 22, 74, .5, S.clefs[i] ? '#ffd24a' : '#cbb8dd'); c.globalAlpha = 1; });
  }
  /* 오른쪽 위: 몇 combo인지, 응원하는 아기 박쥐와 말풍선 */
  const comboY = () => hintNow ? 196 : 122, comboX = () => W - 24 - (B ? ease(clamp(B.t * 1.5, 0, 1)) * (W * .4 - 24) : 0);      // 대장이 오른쪽에서 말할 때는 가운데로 비켜 준다
  function comboText(c, n, X, Y, s, col, r = 0) {
    c.save(); c.translate(X, Y); c.rotate(r); c.scale(s, s); c.font = '30px Jua, sans-serif'; const w = c.measureText('combo').width;
    txt(c, 'combo', 0, 5, 30, col, { align: 'right', sw: 8 }); txt(c, n, -w - 9, 0, 50, col, { align: 'right', sw: 11 }); c.font = '50px Jua, sans-serif'; const all = w + 9 + c.measureText(n).width; c.restore(); return all;
  }
  function combo(c, t) {
    const X = comboX(), Y = comboY(), n = S.combo;
    if (lost) { const k = lost.t / .9; c.globalAlpha = 1 - k * k; comboText(c, lost.n, X, Y + k * k * 90, 1 - k * .2, '#a99bb8', k * .3); c.globalAlpha = 1; if (k < .8) balloonSay(c, '앗!', X - 168, Y, Math.min(1, k * 8)); return; }
    if (n < 3) return;
    const lvl = n >= 100 ? 4 : n >= 50 ? 3 : n >= 20 ? 2 : n >= 10 ? 1 : 0, col = lvl === 4 ? NOTE_COLORS[Math.floor(t * 12) % 12] : ['#fffaf0', '#ffdc4a', '#ffb03a', '#ff86b4'][lvl], s = 1 + comboT * 1.3;
    if (lvl) { const cx = X - 74, g = c.createRadialGradient(cx, Y, 10, cx, Y, 96 + comboT * 90); g.addColorStop(0, `rgba(255,214,90,${.2 + lvl * .07})`); g.addColorStop(1, 'rgba(255,214,90,0)'); c.fillStyle = g; c.fillRect(cx - 130, Y - 110, 260, 220); for (let i = 0; i < lvl * 2; i++) { const a = t * 1.8 + i * TAU / (lvl * 2); star(c, cx + cos(a) * 88, Y + sin(a) * 31, 5.5 + comboT * 12, NOTE_COLORS[(i * 5) % 12], 2, a * 2); } }
    const w = comboText(c, n, X, Y, s, col, -.035), bx = X - w * s - 34;
    at(c, bx, Y + 4 - comboT * 50 + sin(t * 6) * 3, .95, c => Art.tinyBat(c, t, '#a27be0'), sin(t * 6) * .1);
    if (cheer && cheer.t < 2) balloonSay(c, cheer.s, bx - 30, Y - 4, Math.min(1, cheer.t * 9) * (1 + Math.max(0, .22 - cheer.t) * 1.6) * Math.min(1, (2 - cheer.t) * 7));
  }
  function balloonSay(c, s, X, Y, k) {     // 오른쪽에 꼬리가 달린 작은 말풍선
    if (k <= .02) return; c.font = '24px Jua, sans-serif'; const w = c.measureText(s).width + 30;
    c.save(); c.translate(X, Y); c.scale(k, k); P(c, '#fffaf0', c => { rr(c, -w - 12, -21, w, 42, 17); }, 3.4); P(c, '#fffaf0', c => { c.moveTo(-15, -8); c.lineTo(5, 2); c.lineTo(-15, 9); }, 3.4); c.fillStyle = '#fffaf0'; c.fillRect(-22, -8, 9, 17); txt(c, s, -w / 2 - 12, 1, 24, '#8a3f74', { sw: 0 }); c.restore();
  }
  function gloomy(c, t) {                  // 범인이 나타나면 밤이 짙어지고 비가 내린다
    const g = c.createLinearGradient(0, 0, 0, GY + 60); g.addColorStop(0, `rgba(14,8,40,${.86 * gloom})`); g.addColorStop(1, `rgba(34,22,74,${.5 * gloom})`); c.fillStyle = g; c.fillRect(0, 0, W, H);
    if (calm) return; c.strokeStyle = `rgba(150,165,225,${.4 * gloom})`; c.lineWidth = 2; c.beginPath(); for (let i = 0; i < 34; i++) { const X = ((i * 97.3 - camX * .5 - t * 130) % (W + 60) + W + 60) % (W + 60) - 20, Y = (i * 61.7 + t * 620) % (GY + 20) - 20; c.moveTo(X, Y); c.lineTo(X - 5, Y + 20); } c.stroke();
  }
  function screenFlash(c) {
    if (!flash) return; const k = flash.t / flash.d, a = calm ? .5 : 1, g = c.createRadialGradient(W / 2, H / 2, H * .25, W / 2, H / 2, W * .62); g.addColorStop(0, `rgba(${flash.col},${.16 * k * a})`); g.addColorStop(1, `rgba(${flash.col},${.85 * k * a})`); c.fillStyle = g; c.fillRect(0, 0, W, H);
  }
  function culprit(c) {                    // 범인 등장 이름표
    if (!B || B.t > 2.9 || B.state === 'won') return; const q = ease(clamp((B.t - .25) / .35, 0, 1)) * ease(clamp((2.9 - B.t) / .35, 0, 1)), y = 212, X = Math.max(264, Math.min(W / 2, W - 500));
    c.save(); c.translate((1 - q) * W, 0); P(c, '#2b1f52', c => rr(c, X - 250, y - 62, 500, 124, 26), 5); P(c, null, c => rr(c, X - 240, y - 52, 480, 104, 18), 0); c.strokeStyle = '#8f7fd6'; c.lineWidth = 3; c.stroke();
    txt(c, '이 노래를 망친 범인!', X, y - 25, 25, '#c9b8ff', { sw: 5 }); txt(c, B.d.name, X, y + 18, 46, '#fffaf0'); c.restore();
  }
  const HINT = { eat: ['A', '음표를 먹으면 그 음이 연주돼요'], up: ['A', '높은 음은 위 칸에! 점프해서 올라가요'], shoot: ['B', '악당이 나타나면 음악을 쏴요!'] };
  function hint(c, t) {
    if (!hintNow || (!S.cp && beat / bps < 3.1)) return; const [k, s] = HINT[hintNow.kind], y = 132;
    c.font = '29px Jua, sans-serif'; const w = c.measureText(s).width + 112, X = W / 2 - w / 2 + 20;
    P(c, 'rgba(42,26,58,.82)', c => rr(c, X, y - 36, w, 72, 24), 0); keyIcon(c, X + 46, y - 2, .8, k, t % .7 < .3); txt(c, s, X + 86, y, 29, '#fffaf0', { align: 'left', sw: 0 });
  }
  function banner(c) {
    const s = beat / bps; if (S.cp || s > 3.2) return;
    const q = ease(clamp(s / .5, 0, 1)) * ease(clamp((3.2 - s) / .5, 0, 1)), y = 236, X = W / 2;
    c.save(); c.translate((1 - q) * -W, 0); P(c, '#d4495e', c => rr(c, X - 250, y - 66, 500, 132, 26), 5); P(c, null, c => rr(c, X - 240, y - 56, 480, 112, 18), 0); c.strokeStyle = '#ffd24a'; c.lineWidth = 3; c.stroke();
    txt(c, L.def.song.title, X, y - 18, 46, '#fffaf0'); txt(c, `${L.def.song.by}, ${L.def.name}`, X, y + 34, 24, '#ffe6b8', { sw: 5 }); c.restore();
  }
  function draw(c, t) {
    const pr = B ? 1 : clamp(beat / L.endBeat, 0, 1), wake = B && B.state === 'won' ? 1 : clamp(S.notes / Math.max(1, L.total) * 1.5 + pr * .1, 0, 1);
    Scenes.draw(c, L.def.world, camX, W, dawn, wake, t);
    if (L.def.tint) { c.globalAlpha = .2; c.fillStyle = L.def.tint; c.fillRect(0, 0, W, GY); c.globalAlpha = 1; }
    if (gloom > .01) gloomy(c, t);
    c.save(); c.translate(-camX + (shake ? sin(t * 70) * shake * 18 : 0), shake ? cos(t * 60) * shake * 10 : 0);
    keys(c, t); if (gloom > .01) { c.fillStyle = `rgba(24,14,60,${.42 * gloom})`; c.fillRect(camX - 20, GY - 2, W + 40, H - GY + 20); }
    const vis = (X, m = 120) => X > camX - m && X < camX + W + m;
    for (const q of L.plats) if (q.x < camX + W + 60 && q.x + q.w > camX - 60) plat(c, q, t);   // 긴 건반은 왼쪽 끝이 화면 밖이어도 그린다
    for (const q of L.thorns) if (vis(q.x)) at(c, q.x, GY - q.h, q.bloom ? 1 + sin(q.bloom * Math.PI) * .35 : 1, c => Art.thorn(c, t, L.def.world, q.bloom));
    for (const f of L.foes) if (!f.happy && vis(f.x)) foe(c, f, t);        // 음표는 적에게 가리지 않게 그 위에 그린다
    for (const q of L.items) if (!q.got && vis(q.x)) { const y = GY - q.h + sin(t * 4 + q.x) * 6; c.fillStyle = 'rgba(255,240,180,.28)'; c.beginPath(); c.arc(q.x, y, 38 + sin(t * 5) * 4, 0, TAU); c.fill(); q.kind === 'clef' ? clef(c, q.x, y, 1.05) : juice(c, q.x, y, 1.1); }
    for (const n of L.notes) { if (n.got || n.x < camX - 40) continue; if (n.x > camX + W + 40) break; if (gloom > .1) { c.fillStyle = `rgba(255,246,214,${.34 * gloom})`; c.beginPath(); c.arc(n.x, GY - n.h, 30 * n.s, 0, TAU); c.fill(); } let Y = GY - n.h + 8 + sin(t * 5 + n.x * .02) * 3, sc = n.s * (1 + Math.max(0, .25 - (beat % 1)) * .3);
      if (auto() && n.x - x < 340) { const k = ease(clamp(1 - (n.x - x) / 340, 0, 1)); for (let i = 3; i > 0; i--) { c.globalAlpha = .34 - i * .08; c.fillStyle = NOTE_COLORS[n.pc]; c.beginPath(); c.arc(n.x + i * 15 * k, lerp(Y, P1.y - 38, k * (1 - i * .09)), (11 - i * 2) * n.s, 0, TAU); c.fill(); } c.globalAlpha = 1; Y = lerp(Y, P1.y - 36, k); sc *= 1 + k * .25; }      // 피아노로 빨려 들어온다
      drawNote(c, n.x - 2, Y, n.pc, sc); }
    if (B) { const X = bossX(), y = GY - B.h, m = B.state === 'won' ? (L.idx === 8 ? 'sleep' : 'happy') : B.half ? 'open' : 'grumpy', s = 1 + B.flash * .6 + B.toss * .5 + (B.tele > 0 ? sin(t * 40) * .03 : 0); c.fillStyle = 'rgba(40,10,50,.25)'; c.beginPath(); c.ellipse(X, GY + 4, 70 - B.h * .3, 9, 0, 0, TAU); c.fill(); at(c, X, y, s, c => Art[B.d.art](c, t, m), B.state === 'won' ? (L.idx < 8 ? sin(t * 6) * .1 : 0) : -B.toss * .5); LW = 3.4; if (B.tele > 0) txt(c, '!', X - 92, y - 130, 74, '#ffdc4a'); if (m === 'sleep') Scenes.zzz(c, X + 70, y - 150, t); }
    for (const f of L.foes) if (f.happy && vis(f.x)) foe(c, f, t);
    for (const q of bad) badThing(c, q, t);
    Fx.draw(c, true); dore(c, t);
    for (const s of shots) { if (s.big) { star(c, s.x, s.y, 32 + sin(t * 24) * 3, '#ffe04a', 4, t * 7); [0, 4, 7].forEach((pc, i) => drawNote(c, s.x + cos(t * 9 + i * 2.1) * 22 - 3, s.y + sin(t * 9 + i * 2.1) * 22 + 5, pc, .54)); } else { const col = NOTE_COLORS[s.pc]; for (let i = 4; i > 0; i--) { c.globalAlpha = .6 - i * .12; c.fillStyle = i % 2 ? col : '#fff'; c.beginPath(); c.arc(s.x - i * 11, s.y - s.vy * i * .016 + sin(s.t * 30 - i) * 3, 9 - i * 1.5, 0, TAU); c.fill(); } c.globalAlpha = .4; c.fillStyle = col; c.beginPath(); c.arc(s.x, s.y, 21 + sin(t * 30) * 2, 0, TAU); c.fill(); c.globalAlpha = 1; star(c, s.x, s.y, 15, '#fff', 3, s.t * 12); star(c, s.x, s.y, 8, col, 0, s.t * 12); } }
    Fx.draw(c, false);
    for (const q of pops) { const k = q.t / .62; c.globalAlpha = Math.min(1, (1 - k) * 2); txt(c, NOTE_NAMES[q.pc], q.x + speed * q.t * .45, q.y - 18 - ease(k) * 40, (32 + Math.max(0, .14 - q.t) * 110), NOTE_COLORS[q.pc]); } c.globalAlpha = 1;
    if (B && B.say) bubble(c, B.say.s, bossX(), Math.max(150, GY - B.h - 190), Math.min(bossX() - 20, camX + W - 60));
    c.restore();
    if (P1.mode === 'fever' && !calm) { const g = c.createLinearGradient(0, 0, 0, H); g.addColorStop(0, 'rgba(255,200,90,.2)'); g.addColorStop(.3, 'rgba(255,200,90,0)'); c.fillStyle = g; c.fillRect(0, 0, W, H); }
    screenFlash(c); hud(c, t); combo(c, t); hint(c, t); banner(c); culprit(c);
  }

  return {
    start(idx, o) { P1 = null; start(idx, o); }, retry, press, release, update, draw, bubble,
    get state() { return { L, P: P1, B, beat, x, speed, S, bad, shots, camX, held, bps }; },
    phys, inTier, touchFoe, touchThorn,   // 점검용
    drop() { held.A = held.B = 0; P1.charge = 0; },
  };
})();
