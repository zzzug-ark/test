'use strict';
/* 무대 구성. 악보가 곧 지형입니다.
   음표의 가로 위치 = 멜로디의 박자, 음표의 층 = 음의 높낮이. 높은 음은 위층 검은 건반에 있어서
   그 층까지 올라가야 먹을 수 있고, 먹어야 그 음이 납니다. 구멍과 친구들은 음표 사이의 쉼에 놓입니다. */

const TIER = 104, KW = 72;                       // 한 층의 높이, 흰 건반 너비

/* 난이도. 아래 숫자만 바꾸면 전체 난이도가 바뀝니다. 시간은 모두 초
   tempo 곡의 빠르기     run 1초에 달리는 거리     tol 발 높이가 그 층에서 이만큼 벗어나면 못 먹음     hop 올랐다 바로 내려올 때 주는 최소 시간
   up 1·2칸 올라갈 때 주는 최소 시간     land 위 칸에서 그냥 떨어졌을 때, 다음 음표보다 이만큼 먼저 착지한다     move 층을 자주 바꾸는 정도
   enter/leave 층을 옮긴 뒤·옮기기 전에 장애물을 두지 않는 시간     rest 장애물 사이 최소 시간     clear 뛰어넘을 장애물을 둘 수 있는 음표 간격
   pit/span/solid 위층 아래 구멍 비율·이어지는 수·디딤 건반 수     miss 위층에 못 올라갔을 때 첫 구멍까지의 여유
   two 두 번 들려줘야 하는 친구     dash 달려오는 친구     pair 둘씩 선 친구     bossT 대장 기분을 다 풀려면 완벽하게 연주해야 하는 시간     hit 다치면 기분이 내려가는 정도 */
const LEVELS = [
  { name: '쉬움', hp: 5, tempo: .88, run: 285, tol: 46, up: [.44, .95], land: .185, hop: 1.1, move: 0, enter: 1, leave: .6, rest: 2.1, clear: .8, pit: .35, span: 2, solid: 3, miss: .9, two: 0, dash: 0, pair: 0, inv: 2.1, fever: 60, slip: 0, bossT: 25, bossRest: 3, hit: 0 },
  { name: '보통', hp: 4, tempo: 1, run: 340, tol: 42, up: [.34, .68], land: .14, hop: .9, move: .3, enter: .54, leave: .38, rest: .85, clear: .62, pit: .75, span: 4, solid: 3, miss: .5, two: .28, dash: .4, pair: .5, inv: 1.5, fever: 90, slip: 1, bossT: 40, bossRest: 1.8, hit: 3 },
  { name: '어려움', hp: 3, tempo: 1, run: 385, tol: 40, up: [.28, .55], land: .09, hop: .78, move: .45, enter: .44, leave: .3, rest: .68, clear: .54, pit: .9, span: 5, solid: 3, miss: .34, two: .4, dash: .55, pair: .7, inv: 1.2, fever: 120, slip: 2, bossT: 50, bossRest: 1.35, hit: 6 },
];
const GRAV = 2100, DROP = 240;                            // 떨어지는 힘, 위 칸 끝에서 걸어 내려올 때의 첫 속도
const FALL = h => (Math.sqrt(DROP * DROP + 2 * GRAV * h) - DROP) / GRAV;   // 높이 h를 걸어 내려오는 시간

const WORLDS = [
  { name: '달빛 호박밭', foes: { a: ['garlic', 'mouse'], b: 'pumpkin', air: 'ghost' } },
  { name: '유령 도서관', foes: { a: ['ink', 'mouse'], b: 'ghost', air: 'book' } },
  { name: '째깍째깍 시계탑', foes: { a: ['clock', 'ink'], b: 'mouse', air: 'sunny' } },
];
/* 곡마다 그 노래를 망친 범인이 있다. shot = [굴러오는 것, 머리 위로 지나가는 것] */
const BOSSES = [
  { name: '먹구름 대장', art: 'bossCloud', shot: ['puff', 'zap'], hi: '별빛 노래? 내가 몽땅 덮었지!\n이제부터 깜깜한 노래야.', half: '어... 구름 사이로\n별빛이 새어 나오잖아?', bye: '사실은 나도\n반짝여 보고 싶었어...' },
  { name: '심술 도깨비', art: 'bossGoblin', shot: ['club', 'wisp'], hi: '고갯길 노래는 내가 훔쳤다!\n슬퍼서 못 넘어갈걸?', half: '어라, 어깨가 왜\n들썩들썩하지?', bye: '얼쑤! 다음엔 그 고개\n나도 같이 넘자!' },
  { name: '마늘 대왕', art: 'bossGarlic', shot: ['clove', 'stink'], hi: '다들 날 싫어하니까\n기쁜 노래도 없애 버렸어. 흥!', half: '어라? 발이\n저절로 까딱까딱...', bye: '내 옆에서 연주해 준 건\n네가 처음이야. 고마워!' },
  { name: '책벌레 백작', art: 'bossWorm', shot: ['wad', 'plane'], hi: '냠냠, 춤추는 악보는\n내가 다 갉아 먹었지!', half: '음표는 먹는 것보다\n듣는 게 더 맛있네?', bye: '악보는 돌려줄게.\n대신 또 들려줘야 해!' },
  { name: '검은 백조', art: 'bossSwan', shot: ['plume', 'tear'], hi: '호수의 노래는 이제\n영원히 밤이야.', half: '물결이...\n다시 반짝이고 있어.', bye: '저주가 풀렸어!\n우리 같이 춤출래?' },
  { name: '부엉이 사서 선생님', art: 'bossOwl', shot: ['inkball', 'shh'], hi: '쉿! 시끄러운 노래는\n내가 잠가 버렸단다.', half: '흠... 이 곡은\n조금 마음에 드는구나.', bye: '한 번만 더 들려주겠니?\n이번엔 조용히 들을게.' },
  { name: '태엽 로봇', art: 'bossRobot', shot: ['nut', 'coil'], hi: '삐빅. 춤곡의 나사를\n모두 풀어 놓았다.', half: '삐... 다리가\n저절로 올라간다?', bye: '삐빅! 다시 감아 줘서\n고마워. 춤추자!' },
  { name: '메트로놈 장군', art: 'bossMetro', shot: ['weight', 'tick'], hi: '행진곡의 박자는\n내가 엉망으로 만들었다!', half: '하나 둘, 하나 둘...\n어, 박자가 맞잖아?', bye: '박자가 딱 맞으니\n기분이 좋군. 경례!' },
  { name: '알람시계 대왕', art: 'bossClock', shot: ['gear', 'ray'], hi: '따르르릉! 마지막 노래도\n내가 망쳤다! 아무도 못 자!', half: '이 소리는... 자꾸만\n눈꺼풀이 무거워...', bye: '하아암... 태어나서 처음으로\n졸린 것 같아... 고마워...' },
];
const STAGES = [
  ['달빛 호박밭', null], ['달맞이 고갯길', '#ff9f6b'], ['마늘 대왕의 언덕', '#3a2a8c'],
  ['춤추는 책장', null], ['잠든 호수 책방', '#3d7bd6'], ['부엉이 선생님 방', '#7a2a5c'],
  ['들썩들썩 톱니바퀴', null], ['뒤죽박죽 시계 공방', '#d6643d'], ['대왕의 종탑', '#2a2a78'],
].map(([name, tint], i) => ({ name, tint, song: Songs.all[i], world: i / 3 | 0, boss: BOSSES[i] }));

function buildLevel(idx, lv) {
  const def = STAGES[idx], s = def.song, V = LEVELS[lv], W = WORLDS[def.world], dark = Songs.gloom(s);
  const bps0 = s.bpm / 60 * V.tempo, ppb = V.run * (1 + idx * .01) * (s.wide || 1) / bps0;
  const intro = Math.ceil(3.2 * bps0 / s.bar) * s.bar, endBeat = intro + s.len, bossAt = endBeat + Math.ceil(4.2 * bps0 / s.bar) * s.bar;
  const bpsAt = b => { const q = bps0 * (1 + (s.accel || 0) * clamp((b - intro) / s.len, 0, 1)); return b > endBeat ? q + (bps0 * dark.slow - q) * clamp((b - endBeat) / 2, 0, 1) : q; };   // 대장이 나오면 느려진다
  let seed = 7919 * (idx + 1) + 104729 * (lv + 1); const R = () => (seed = seed * 48271 % 2147483647) / 2147483647;
  const L = {
    idx, lv, def, V, ppb, intro, dark, endBeat, bossAt, bps0, bpsAt, keyW: KW, gaps: new Set(), plats: [], foes: [], thorns: [], items: [], notes: [], hints: [], checks: [0], slots: [],
    total: 0, foeTotal: 0, loops: 0,
    solid(x) { return !this.gaps.has(Math.floor(x / KW)); },
    extend(x) { while (bossAt * ppb < x && (!this.loops || this.notes[this.notes.length - 1].x < x)) lay(dark.mel.map(n => ({ ...n, b: n.b + bossAt + this.loops * dark.len })), ++this.loops); },   // 대장전: 어두워진 곡을 되풀이
  };

  /* 음 높이 -> 0~2층. 층을 옮길 틈이 없이 이어지는 음들은 한 덩어리로 묶고, 덩어리끼리 높낮이를 견준다 */
  const sec = (a, b) => (b.b - a.b) / bpsAt(a.b), spd = b => ppb * bpsAt(b), down = (d, b) => FALL(d * TIER) + 22 / spd(b) + V.land, cut = Math.min(V.up[0], down(1, intro));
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
          if (dt < (d > 0 ? V.up[d - 1] : d < 0 ? down(-d, g[0].b) : 0)) c += 50;
          if (i > 1 && d < 0 && back[i - 1][p] < p && sec(gs[i - 2][gs[i - 2].length - 1], g[0]) < V.hop) c += 50;   // 오르자마자 내려오기
          if (dm * d < 0) c += .6; else if (!d && Math.abs(dm) > 1.5) c += V.move; else if (!V.move) c += Math.abs(d) * .4;
          if (c < best - 1e-9) { best = c; bi = p; }
        }
        cost[i][t] = best + (lv - t) ** 2; back[i][t] = bi;
      }
    });
    let t = cost[cost.length - 1].indexOf(Math.min(...cost[cost.length - 1]));
    for (let i = gs.length - 1; i >= 0; i--) { for (const n of gs[i]) n.t = t; t = back[i][t]; }
  }

  function lay(mel, boss) {
    const before = L.notes[L.notes.length - 1], near = before && boss !== 1 ? before : null;
    const ns = mel.map(n => ({ x: n.b * ppb, b: n.b, d: n.d, m: n.m, pc: n.m % 12, got: 0, main: !boss })), N = ns.length;
    tiers(ns, near ? near.t : 0);
    for (const n of ns) { n.h = n.t * TIER + 42 + clamp((n.m - mid) * .9, -8, 8); n.i = L.notes.length; L.notes.push(n); if (!boss) L.total++; }
    ns.forEach((n, i) => { n.s = clamp(Math.min(i ? n.x - ns[i - 1].x : 99, ns[i + 1] ? ns[i + 1].x - n.x : 99) / 72, .68, 1); });   // 빠른 음표는 작게

    /* 같은 층이 이어지는 구간마다 위층 건반 하나.
       끝나는 곳은 "아무것도 안 누르고 떨어져도 다음 음표보다 먼저 착지하는" 자리로 계산한다 */
    const runs = [], mine = [];
    for (let i = 0, j; i < N; i = j + 1) {
      j = i; const t = ns[i].t; while (j + 1 < N && ns[j + 1].t === t) j++;
      const a = ns[i], z = ns[j], p = ns[i - 1] || near, q = ns[j + 1], run = { i, j, t, fresh: !p || p.t === t, last: !q, q: null, next: q ? q.t : 0 }; runs.push(run);
      if (!t) continue;
      const v = spd(z.b), gl = p ? a.x - p.x : 300;
      const x0 = a.x - (p && p.t > t ? gl - 20 : p && p.t === t ? gl - 30 : clamp(gl - spd(a.b) * .3, 30, 420));
      const x1 = !q ? z.x + 70 : q.t > t ? Math.max(z.x + 20, q.x - 8) : clamp(q.x - v * (FALL((t - q.t) * TIER) + V.land) - 12, z.x + 10, z.x + 110);
      run.q = { x: x0, w: Math.max(54, x1 - x0), h: t * TIER, t, up: p && p.t < t ? t - p.t : !p ? t : 0 }; L.plats.push(run.q); mine.push(run.q);
    }

    /* 이어 달릴 자리: 곡을 4등분한 곳 가까이의 긴 쉼 */
    if (!boss) for (const f of [.25, .5, .75]) {
      let bi = 0, bv = -1e9;
      ns.forEach((n, i) => { if (!i) return; const v = Math.min(1.5, sec(ns[i - 1], n)) - Math.abs((n.b - intro) / s.len - f) * 12; if (v > bv) { bv = v; bi = i; } });
      L.checks.push(ns[bi].b - 1.1 * bpsAt(ns[bi].b));
    }
    const safe = (x0, x1) => L.checks.some(b => x1 > b * ppb - 60 && x0 < (b + 1.3 * bps0) * ppb);
    const under = (x, t) => L.plats.some(q => q.t === t + 1 && q.x < x + 250 && q.x + q.w > x - 190);   // 뛰면 위층에 걸리는 자리

    /* 장애물. 층을 옮기는 앞뒤(enter, leave)에는 절대 두지 않고, 한 층을 쭉 달리는 동안 음표와 음표 사이에만 둔다.
       간격이 넓으면 뛰어넘는 것, 좁으면 음악으로 비키게 하는 것 */
    const foe = (x, h, kind, run = 0) => { L.foes.push({ id: L.foes.length, type: kind === 'a' ? W.foes.a[R() * 1.6 | 0] : W.foes[kind], hp: kind === 'b' ? 2 : 1, x, x0: x, run, h: h + (kind === 'air' ? 8 : 0), air: kind === 'air', seed: L.foes.length % 6, happy: 0, poke: 0 }); L.foeTotal++; };
    const T = n => (n.b - ns[0].b) / bpsAt(n.b), cutUp = []; let last = -9, prev = '';
    for (const r of runs) for (let i = r.i; i < r.j; i++) {
      const a = ns[i], b = ns[i + 1], v = spd(a.b), dt = sec(a, b), mid = (a.x + b.x) / 2, h = r.t * TIER, tm = T(a) + dt / 2;
      const since = (mid - ns[r.i].x) / v, left = r.last ? 9 : (ns[r.j].x - mid) / v, wide = dt >= V.clear && !under(mid, r.t);
      if (dt < .2 || tm - last < (boss ? V.bossRest : V.rest) || (!boss && safe(a.x, b.x)) || (!r.fresh && since < V.enter) || (r.fresh && !boss && i < 2) || left < V.leave + (wide ? .22 : 0)) continue;
      last = tm;
      if (boss) { const k = R(); L.slots.push({ b: mid / ppb, x: mid, h, kind: k < .24 ? 'high' : wide && k < .5 ? 'lob' : wide && dt > .95 && k < .5 + V.pair * .4 ? 'two' : 'low' }); continue; }
      let pick = ''; const pool = wide ? (r.t ? ['hole', 'thorn', 'foe', 'foe', 'air'] : ['pit', 'pit', 'thorn', 'foe', 'foe', 'air']) : ['foe', 'foe', 'air', 'thorn'];
      do pick = pool[R() * pool.length | 0]; while (pick === prev && pick !== 'foe'); prev = pick;
      if (pick === 'pit') { const k0 = Math.ceil((a.x + 24) / KW), k1 = Math.floor((b.x - 36) / KW) - 1, n = Math.min(k1 - k0 + 1, lv && dt > .8 ? 2 : 1); if (n > 0) { const k = k0 + ((k1 - k0 + 1 - n) >> 1); for (let q = 0; q < n; q++) L.gaps.add(k + q); continue; } pick = 'foe'; }
      if (pick === 'hole') { const w = Math.min(v * .27, b.x - a.x - 90); if (w > 50) { cutUp.push([r.q, mid - w / 2, mid + w / 2]); continue; } pick = 'foe'; }
      if (pick === 'thorn') L.thorns.push({ x: mid, h, bloom: 0 });
      else if (pick === 'air') foe(mid, h, 'air');
      else { const two = R() < V.two && since > .9; foe(mid, h, two ? 'b' : 'a', !two && R() < V.dash ? .45 : 0); if (!two && wide && dt > 1 && R() < V.pair) foe(mid + 62, h, 'a'); }
    }
    for (const [q, x0, x1] of cutUp) { const o = L.plats.filter(k => k.t === q.t && k.x < x0 && k.x + k.w > x1)[0]; if (!o) continue; const r = { x: x1, w: o.x + o.w - x1, h: o.h, t: o.t, up: 0 }; o.w = x0 - o.x; L.plats.push(r); }
    L.plats.sort((a, b) => a.x - b.x);
    if (boss) return;

    /* 위층을 달리는 동안 아래는 구멍. 못 올라갔을 때를 위한 여유(miss)와 디딤 건반을 남기고, 착지할 자리는 비워 둔다 */
    for (let i = 0; i < mine.length;) {
      let j = i; while (j + 1 < mine.length && mine[j + 1].x - (mine[j].x + mine[j].w) < (lv ? 150 : 20) && !ns.some(n => !n.t && n.x > mine[i].x && n.x < mine[j + 1].x + 40)) j++;
      const first = ns.find(n => n.t && n.x >= mine[i].x), k0 = Math.ceil((first.x + V.miss * spd(first.b)) / KW), k1 = Math.floor((mine[j].x + mine[j].w - 20) / KW) - 1;
      if (k1 >= k0 && R() < V.pit) for (let k = k0, c = 0; k <= k1; k++) { if (c >= V.span) { c = 0; k += V.solid - 1; continue; } if (!safe(k * KW, k * KW + KW)) { L.gaps.add(k); c++; } }
      i = j + 1;
    }

    /* 숨은 높은음자리표: 쉼이 긴 곳, 머리 위 높은 곳 */
    for (let n = 0; n < 3; n++) {
      let best = null, bv = -1e9;
      for (let i = 2; i < N - 1; i++) { const f = (ns[i].b - intro) / s.len, dt = sec(ns[i], ns[i + 1]), v = Math.min(dt, 1.3) * 3 - Math.abs(f - (.2 + n * .3)) * 9 - (ns[i].t === 2 ? 4 : 0) - (ns[i].t !== ns[i + 1].t ? 1 : 0); if (v > bv) { bv = v; best = i; } }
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
  L.bossMax = Math.max(14, Math.round(dark.mel.length / (dark.len / (bps0 * dark.slow)) * V.bossT));
  return L;
}
