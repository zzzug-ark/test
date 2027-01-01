'use strict';
/* 무대 구성. 악보가 곧 지형입니다.
   음표의 가로 위치 = 멜로디의 박자, 음표의 층 = 음의 높낮이. 높은 음은 위층 검은 건반에 있어서
   그 층까지 올라가야 먹을 수 있고, 먹어야 그 음이 납니다. 구멍과 친구들은 음표 사이의 쉼에 놓입니다. */

const TIER = 104, KW = 72;                       // 한 층의 높이, 흰 건반 너비

/* 난이도. 아래 숫자만 바꾸면 전체 난이도가 바뀝니다.
   run 1초에 달리는 거리     tol 발 높이가 그 층에서 이만큼 벗어나면 못 먹음
   up/dn/hop 층을 1·2칸 올라갈 때/내려갈 때/올랐다 바로 내려올 때 주는 최소 시간(초)     move 층을 자주 바꾸는 정도
   rest 장애물 사이 최소 시간(초)   clear 장애물을 놓을 수 있는 음표 간격(초)   pit 위층 아래 구멍 비율   span 이어지는 구멍 수   thorn 뾰족이 비율
   two 두 번 들려줘야 하는 친구 비율   dash 달려오는 친구 비율   split 위층 건반이 끊기는 비율   boss 대장 기분 칸   hit 다치면 대장 기분이 내려가는 정도 */
const LEVELS = [
  { name: '쉬움', hp: 5, run: 285, tol: 46, up: [.42, .9], dn: [.48, .85], hop: 1, move: 0, rest: 2.4, clear: .8, pit: .35, span: 2, solid: 3, thorn: .25, two: 0, dash: 0, split: 0, inv: 2.1, fever: 60, slip: 0, boss: .5, hit: 0, every: 1.5 },
  { name: '보통', hp: 4, run: 335, tol: 42, up: [.3, .62], dn: [.36, .62], hop: .72, move: .3, rest: 1.1, clear: .62, pit: .75, span: 4, solid: 3, thorn: .4, two: .2, dash: .3, split: .2, inv: 1.5, fever: 85, slip: 1, boss: .8, hit: 3, every: 1 },
  { name: '어려움', hp: 3, run: 378, tol: 40, up: [.24, .48], dn: [.31, .5], hop: .6, move: .5, rest: .75, clear: .54, pit: .9, span: 5, solid: 3, thorn: .55, two: .4, dash: .6, split: .45, inv: 1.2, fever: 110, slip: 2, boss: 1.1, hit: 6, every: .75 },
];

const WORLDS = [
  { name: '달빛 호박밭', foes: { a: ['garlic', 'mouse'], b: 'pumpkin', air: 'ghost' }, bossArt: 'bossGarlic' },
  { name: '유령 도서관', foes: { a: ['ink', 'mouse'], b: 'ghost', air: 'book' }, bossArt: 'bossOwl' },
  { name: '째깍째깍 시계탑', foes: { a: ['clock', 'ink'], b: 'mouse', air: 'sunny' }, bossArt: 'bossClock' },
];
const BOSSES = [
  { name: '마늘 대왕', every: 4, hi: '다들 내 냄새가 싫다고\n도망가 버려... 흥!', half: '어라? 발이\n저절로 까딱까딱...', bye: '내 옆에서 연주해 준 건\n네가 처음이야. 고마워!' },
  { name: '부엉이 사서 선생님', every: 6, hi: '쉿! 도서관에서는\n조용히 해야지!', half: '흠... 이 곡은\n조금 마음에 드는구나.', bye: '한 번만 더 들려주겠니?\n이번엔 조용히 들을게.' },
  { name: '알람시계 대왕', every: 4, hi: '따르르릉! 아무도 못 자!\n나도 한 번도 못 잤으니까!', half: '이 소리는... 자꾸만\n눈꺼풀이 무거워...', bye: '하아암... 태어나서 처음으로\n졸린 것 같아... 고마워...' },
];
const STAGES = [
  ['달빛 호박밭', null], ['달맞이 고갯길', '#ff9f6b'], ['마늘 대왕의 언덕', '#3a2a8c'],
  ['춤추는 책장', null], ['잠든 호수 책방', '#3d7bd6'], ['부엉이 선생님 방', '#7a2a5c'],
  ['들썩들썩 톱니바퀴', null], ['뒤죽박죽 시계 공방', '#d6643d'], ['대왕의 종탑', '#2a2a78'],
].map(([name, tint], i) => ({ name, tint, song: Songs.all[i], world: i / 3 | 0, boss: i % 3 === 2 ? BOSSES[i / 3 | 0] : null }));

function buildLevel(idx, lv) {
  const def = STAGES[idx], s = def.song, V = LEVELS[lv], W = WORLDS[def.world];
  const bps0 = s.bpm / 60, run = V.run * (1 + idx * .012) * (s.wide || 1), ppb = run / bps0;
  const intro = Math.ceil(3.2 * bps0 / s.bar) * s.bar;
  const bpsAt = b => bps0 * (1 + (s.accel || 0) * clamp((b - intro) / s.len, 0, 1));
  let seed = 7919 * (idx + 1) + 104729 * (lv + 1); const R = () => (seed = seed * 48271 % 2147483647) / 2147483647;
  const L = {
    idx, lv, def, V, ppb, intro, keyW: KW, gaps: new Set(), plats: [], foes: [], thorns: [], items: [], notes: [], hints: [], checks: [0],
    endBeat: intro + s.len + (def.boss ? 0 : s.bar), total: 0, foeTotal: 0, loops: 0, bpsAt,
    solid(x) { return !this.gaps.has(Math.floor(x / KW)); },
    extend(x) { while (def.boss && this.notes.length && this.notes[this.notes.length - 1].x < x) this.loop(); },   // 대장전: 곡을 되풀이
    loop() { const at = intro + s.len + this.loops++ * s.loop; lay(s.mel.filter(n => n.b >= 0 && n.b < s.loop).map(n => ({ ...n, b: n.b + at })), true); },
  };

  /* 음 높이 -> 0~2층. 층을 옮길 틈이 없이 이어지는 음들은 한 덩어리로 묶고, 덩어리끼리 높낮이를 견준다 */
  const sec = (a, b) => (b.b - a.b) / bpsAt(a.b), cut = Math.min(V.up[0], V.dn[0]);
  const group = ns => { const gs = []; ns.forEach((n, i) => { if (!i || sec(ns[i - 1], n) >= cut) gs.push([n]); else gs[gs.length - 1].push(n); }); return gs; };
  const mean = g => g.reduce((a, n) => a + n.m, 0) / g.length;
  const all = group(s.mel.map(n => ({ ...n, b: n.b + intro }))).map(mean).sort((a, b) => a - b);
  const level = m => { let a = 0, b = 0; for (const q of all) { if (q < m - .01) a++; if (q <= m + .01) b++; } return clamp((a + b) / 2 / all.length * 3 - .5, 0, 2); };
  const ms = s.mel.map(n => n.m), mid = (Math.min(...ms) + Math.max(...ms)) / 2;

  /* 층 정하기: 음높이를 따라가면서, 사람이 옮겨 갈 수 있는 길을 찾는다 */
  function tiers(ns, from) {
    const gs = group(ns), cost = [], back = [];
    gs.forEach((g, i) => {
      const m = mean(g), lv = level(m), pg = gs[i - 1], dt = i ? sec(pg[pg.length - 1], g[0]) : 9, dm = i ? m - mean(pg) : 0;
      cost.push([]); back.push([]);
      for (const t of [0, 1, 2]) {
        let best = 1e9, bi = 0;
        for (const p of [0, 1, 2]) {
          const d = t - p; let c = i ? cost[i - 1][p] : Math.abs(p - from) * .5;
          if (dt < (d > 0 ? V.up[d - 1] : d < 0 ? V.dn[-d - 1] : 0)) c += 50;
          if (i > 1 && d < 0 && back[i - 1][p] < p && sec(gs[i - 2][gs[i - 2].length - 1], g[0]) < V.hop) c += 50;   // 오르자마자 내려오기
          if (dm * d < 0) c += .6; else if (!d && Math.abs(dm) > 1.5) c += V.move; else if (!V.move) c += Math.abs(d) * .15;
          if (c < best - 1e-9) { best = c; bi = p; }
        }
        cost[i][t] = best + (lv - t) ** 2; back[i][t] = bi;
      }
    });
    let t = cost[cost.length - 1].indexOf(Math.min(...cost[cost.length - 1]));
    for (let i = gs.length - 1; i >= 0; i--) { for (const n of gs[i]) n.t = t; t = back[i][t]; }
  }

  function lay(mel, boss) {
    const ns = mel.map(n => ({ x: n.b * ppb, b: n.b, d: n.d, m: n.m, pc: n.m % 12, got: 0, main: !boss })), before = L.notes[L.notes.length - 1];
    tiers(ns, before ? before.t : 0);
    for (const n of ns) { n.h = n.t * TIER + 42 + clamp((n.m - mid) * .9, -8, 8); n.i = L.notes.length; L.notes.push(n); if (!boss) L.total++; }
    ns.forEach((n, i) => { n.s = clamp(Math.min(i ? n.x - ns[i - 1].x : 99, ns[i + 1] ? ns[i + 1].x - n.x : 99) / 72, .68, 1); });   // 빠른 음표는 작게

    /* 위층 건반: 같은 층 음표가 이어지는 만큼 놓는다 */
    const plat = (x0, x1, t) => { const q = { x: x0, w: Math.max(54, x1 - x0), h: t * TIER, t }; L.plats.push(q); return q; };
    const mine = [];
    for (let i = 0; i < ns.length;) {
      let j = i; const t = ns[i].t, px = k => ns[k + 1].x - ns[k].x;
      while (j + 1 < ns.length && ns[j + 1].t === t && sec(ns[j], ns[j + 1]) < 1.2 && !(t && !boss && px(j) > 150 && R() < V.split)) j++;
      if (t) {
        const p = ns[i - 1] || before, q = ns[j + 1], v = bpsAt(ns[j].b) * ppb;
        const gl = p ? ns[i].x - p.x : 260, gr = q ? q.x - ns[j].x : 220;
        const lead = p && p.t > t ? clamp(gl - 20, 30, 240) : p && p.t === t ? clamp(gl * .38, 24, 90) : clamp(gl * .5, 30, 84);
        const tail = !q ? 60 : q.t > t ? clamp(gr - 8, 20, 240) : q.t === t ? clamp(gr * .32, 20, 130) : clamp(gr - v * (t - q.t > 1 ? .46 : .33) - 20, 12, 90);
        mine.push(plat(ns[i].x - lead, ns[j].x + tail, t)); mine[mine.length - 1].up = p && p.t < t ? t - p.t : 0;
      }
      i = j + 1;
    }
    L.plats.sort((a, b) => a.x - b.x);
    if (boss) return;

    /* 이어 달릴 자리: 곡을 4등분한 곳 가까이의 긴 쉼 */
    for (const f of [.25, .5, .75]) {
      let bi = 0, bv = -1e9;
      ns.forEach((n, i) => { if (!i) return; const v = Math.min(1.5, sec(ns[i - 1], n)) - Math.abs((n.b - intro) / s.len - f) * 12; if (v > bv) { bv = v; bi = i; } });
      L.checks.push(ns[bi].b - 1.1 * bpsAt(ns[bi].b));
    }
    const under = (x, t) => L.plats.some(q => q.t === t + 1 && q.x < x + 230 && q.x + q.w > x - 190);   // 뛰면 위층에 걸리는 자리
    const safe = (x0, x1) => L.checks.some(b => x1 > b * ppb - 60 && x0 < (b + 1.3 * bps0) * ppb);

    /* 위층을 달리는 동안 아래는 구멍. 길면 중간에 디딤 건반을 남긴다 */
    for (let i = 0; i < mine.length;) {
      let j = i; while (j + 1 < mine.length && mine[j + 1].x - (mine[j].x + mine[j].w) < (lv ? 150 : 20) && !ns.some(n => !n.t && n.x > mine[i].x && n.x < mine[j + 1].x + 40)) j++;
      const first = ns.find(n => n.t && n.x >= mine[i].x), k0 = Math.ceil((first.x + 46) / KW), k1 = Math.floor((mine[j].x + mine[j].w - 6) / KW) - 1;
      if (k1 >= k0 && R() < V.pit) for (let k = k0, c = 0; k <= k1; k++) { if (c >= V.span) { c = 0; k += V.solid - 1; continue; } if (!safe(k * KW, k * KW + KW)) { L.gaps.add(k); c++; } }
      i = j + 1;
    }

    /* 음표 사이의 쉼: 구멍, 뾰족이, 친구들 */
    let last = -9; const foe = (x, h, kind, run) => { const two = kind === 'b'; L.foes.push({ id: L.foes.length, type: kind === 'a' ? W.foes.a[R() * 1.6 | 0] : W.foes[kind], hp: two ? 2 : 1, x, x0: x, run, h, base: h, air: kind === 'air', seed: L.foes.length % 6, happy: 0, poke: 0 }); L.foeTotal++; };
    const time = n => n.b / bps0;
    for (let i = 0; i < ns.length - 1; i++) {
      const a = ns[i], b = ns[i + 1], dt = sec(a, b), gap = b.x - a.x, mid = (a.x + b.x) / 2;
      if (time(a) - last < V.rest || safe(a.x, b.x) || a.b < intro + 2) continue;
      const room = dt >= V.clear; let put = 0;
      if (!a.t && !b.t && room && !under(mid, 0)) {
        const k0 = Math.ceil((a.x + 26) / KW), k1 = Math.floor((b.x - 40) / KW) - 1, n = Math.min(k1 - k0 + 1, lv ? 2 : 1);
        const dirty = L.gaps.has(Math.floor(mid / KW)) || L.gaps.has(Math.floor((mid - 40) / KW)) || L.gaps.has(Math.floor((mid + 40) / KW)), r = R();
        if (!dirty && n > 0 && r < .4) { for (let k = 0; k < n; k++) L.gaps.add(k0 + k); put = 1; }
        else if (!dirty && r < .4 + V.thorn * .6) { L.thorns.push({ x: mid, h: 0, bloom: 0 }); put = 1; }
        else if (!dirty) { foe(mid, 0, R() < V.two ? 'b' : 'a', R() < V.dash ? .4 : 0); put = 1; if (lv && dt > 1.05) foe(mid + 66, 0, 'a', 0); }
      } else if (a.t && a.t === b.t && room && !under(mid, a.t)) {
        const on = mine.some(q => q.t === a.t && q.x < a.x && q.x + q.w > b.x - 4); if (!on) continue;
        if (lv && R() < V.thorn * .6) L.thorns.push({ x: mid, h: a.t * TIER, bloom: 0 }); else foe(mid, a.t * TIER, R() < V.two ? 'b' : 'a', 0); put = 1;
      } else if (a.t !== b.t && dt > [1.2, .85, .68][lv]) { foe(mid, Math.min(a.t, b.t) * TIER + 52, 'air', 0); put = 1; }
      if (!put && a.t === b.t && dt >= .2 && time(a) - last > V.rest * 1.15 && R() < .6 && !L.gaps.has(Math.floor(mid / KW)) && i && sec(ns[i - 1], a) < 1.2 && (!a.t || mine.some(q => q.t === a.t && q.x < a.x - 20 && q.x + q.w > b.x - 4))) { if (lv && R() < V.thorn * .7) L.thorns.push({ x: mid, h: a.t * TIER, bloom: 0 }); else foe(mid, a.t * TIER, 'a', 0); put = 1; }   // 음표가 이어지는 길목: 뛰지 말고 음악으로
      if (put) last = time(a) + dt / 2;
    }

    /* 숨은 높은음자리표: 쉼이 긴 곳, 머리 위 높은 곳 */
    for (let n = 0; n < 3; n++) {
      let best = null, bv = -1e9;
      for (let i = 2; i < ns.length - 1; i++) { const f = (ns[i].b - intro) / s.len, dt = sec(ns[i], ns[i + 1]), v = Math.min(dt, 1.3) * 3 - Math.abs(f - (.2 + n * .3)) * 9 - (ns[i].t === 2 ? 4 : 0); if (v > bv) { bv = v; best = i; } }
      const a = ns[best], b = ns[best + 1]; L.items.push({ kind: 'clef', n, x: (a.x + b.x) / 2, h: a.t * TIER + 184 });
    }
    /* 토마토 주스 */
    for (const f of [[.3, .55, .8], [.45, .8], [.6]][lv]) { const n = ns.find(q => (q.b - intro) / s.len > f); L.items.push({ kind: 'juice', x: n.x + 30, h: n.t * TIER + 64 }); }
  }

  lay(s.mel.filter(n => n.b < s.len).map(n => ({ ...n, b: n.b + intro })), false);
  L.checks.sort((a, b) => a - b); L.notes0 = L.notes.map(n => n.b);
  const first = L.notes[0], up = L.notes.find(n => n.t), f0 = L.foes[0];
  if (idx < 2 && lv < 2) {
    L.hints.push({ x: 60, x2: Math.min(first.x + 800, up ? up.x - 300 : 1e9), kind: 'eat' });
    if (up) L.hints.push({ x: Math.max(first.x, up.x - 420), x2: up.x + 160, kind: 'up' });
    if (f0) L.hints.push({ x: Math.max(up ? up.x + 180 : 0, f0.x - 460), x2: f0.x + 20, kind: 'shoot' });
  }
  L.loopNotes = s.loop ? s.mel.filter(n => n.b >= 0 && n.b < s.loop).length : 0;
  return L;
}
