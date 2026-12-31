'use strict';
/* 무대 구성. 한 칸(chunk)마다 "무엇:건반번호:옵션"을 적으면 지형과 음표 높이가 만들어집니다.
   음표의 가로 위치 = 멜로디의 박자. 그래서 달리면서 모으면 곡이 됩니다.
     gap:k:n   건반 n개 빠진 구멍      thorn:k    뾰족이 (뛰어넘거나 음악으로 꽃 피우기)
     foe:k:b   바닥 친구 (b = 두 번째 종류)   air:k  공중 친구
     plat:k:w:h 떠 있는 검은 건반      drum:k     작은북 점프대
     clef:k:h  숨은 높은음자리표       juice:k:h  토마토 주스 (하트 +1)
     hint:이름 도움말                  !붙은 것   '보통' 난이도에서만 등장 */

const STAGES = [
  {
    name: '달빛 호박밭', song: Songs.twinkle, show: Songs.twinkleShow, intro: 8,
    keyW: 75, K: 8, foes: { a: ['garlic', 1], b: ['pumpkin', 2], air: ['ghost', 1] },
    boss: {
      name: '마늘 대왕', max: [50, 75], every: [4, 3], moves: ['low', 'low', 'lob', 'low', 'high', 'two'],
      hi: '다들 내 냄새가 싫다고\n도망가 버려... 흥!', half: '어라? 발이\n저절로 까딱까딱...', bye: '내 옆에서 연주해 준 건\n네가 처음이야. 고마워!',
    },
    map: [
      'flat', 'hint:jump', 'hop:3', 'thorn:4', 'gap:4:1', 'hint:shoot foe:5',
      'foe:3 !foe:6', 'plat:3:3:66', 'gap:3:1 foe:7', 'drum:2 clef:4:330',
      'thorn:4', 'foe:3 foe:6', 'air:5 !thorn:2', 'gap:3:2',
      'hint:hold gap:3:3', 'stairs', 'foe:5:b', 'juice:4:60',
      'hint:stomp foe:4 hop:3', 'gap:2:1 gap:6:1', 'plat:2:5:124 foe:4 clef:5:250', 'air:4 !foe:7',
      'drum:3', 'foe:3:b foe:6', 'gap:3:2 !air:7', 'stairs foe:7',
      'thorn:2 thorn:6', 'hint:charge foe:4:b foe:5 foe:6', 'gap:3:3', 'juice:3:60 air:6',
      'foe:3 !air:6', 'gap:2:5 plat:2.4:1.5:44 plat:4.9:1.5:44', 'drum:2 clef:4:335', 'thorn:3 foe:7',
      'gap:3:2', 'foe:3 foe:6:b', 'stairs', 'juice:4:60',
    ],
  },
  {
    name: '쉿! 유령 도서관', song: Songs.elise, show: Songs.eliseShow, intro: 12,
    keyW: 72, K: 9, foes: { a: ['ink', 1], b: ['ghost', 2], air: ['book', 1] },
    boss: {
      name: '부엉이 사서 선생님', max: [65, 95], every: [6, 5], moves: ['low', 'high', 'low', 'two', 'high', 'lob'],
      hi: '쉿! 도서관에서는\n조용히 해야지!', half: '흠... 이 곡은\n조금 마음에 드는구나.', bye: '한 번만 더 들려주겠니?\n이번엔 조용히 들을게.',
    },
    map: [
      'flat', 'flat', 'foe:5', 'thorn:4',
      'gap:4:2', 'air:5', 'stairs', 'foe:3 foe:7',
      'drum:2 clef:4.2:330', 'gap:2:1 gap:6:2', 'foe:5:b', 'juice:4:60 !air:7',
      'plat:2:5:124 foe:4 foe:6', 'thorn:2 thorn:7', 'gap:3:4 plat:4.2:1.6:44', 'air:3 air:6',
      'foe:4 foe:5:b foe:7', 'gap:3:3', 'stairs clef:7:250', 'foe:3 thorn:7',
      'drum:3 air:8', 'gap:2:2 gap:6:2', 'foe:3:b !foe:6', 'juice:4:60',
      'plat:2:2:66 plat:5:3:66 foe:4', 'thorn:4 air:7', 'gap:3:3 !foe:8', 'foe:2 foe:4 foe:6 foe:8',
      'drum:2 clef:4.2:335', 'air:3 thorn:6', 'gap:4:2', 'juice:5:60',
    ],
  },
  {
    name: '째깍째깍 시계탑', song: Songs.king, show: Songs.odeShow, intro: 8,
    keyW: 72.5, K: 8, foes: { a: ['clock', 1], b: ['mouse', 2], air: ['sunny', 1] },
    boss: {
      name: '알람시계 대왕', max: [80, 115], every: [4, 3], moves: ['low', 'high', 'two', 'low', 'lob', 'high', 'low'],
      hi: '따르르릉! 아무도 못 자!\n나도 한 번도 못 잤으니까!', half: '이 소리는... 자꾸만\n눈꺼풀이 무거워...', bye: '하아암... 태어나서 처음으로\n졸린 것 같아... 고마워...',
    },
    map: [
      'flat', 'flat', 'foe:5', 'thorn:4', 'gap:4:2', 'foe:3 foe:6',
      'air:5', 'stairs', 'gap:3:3', 'drum:2 clef:4:330',
      'foe:3:b foe:6', 'thorn:2 thorn:6', 'gap:2:1 gap:5:2', 'juice:4:60',
      'air:3 foe:6', 'gap:2:5 plat:2.4:1.5:44 plat:4.9:1.5:44', 'foe:3 thorn:6', 'plat:2:5:124 foe:3 foe:5 clef:5:250',
      'drum:3', 'gap:3:3', 'foe:3:b !air:6', 'stairs foe:7',
      'thorn:3 air:6', 'gap:3:2 foe:7', 'foe:2 foe:4 foe:6', 'juice:4:60',
      'gap:2:2 gap:6:1', 'air:3 air:6', 'plat:2:2:66 plat:5:2:110 !foe:4', 'thorn:4',
      'drum:2 clef:4:335', 'gap:3:3', 'foe:3 foe:5:b', 'thorn:2 thorn:6',
      'gap:2:5 plat:2.4:1.5:44 plat:4.9:1.5:44', 'air:4 foe:7', 'stairs', 'gap:3:3',
      'foe:3 foe:4 foe:5 foe:6', 'drum:3', 'gap:3:2', 'juice:4:60',
    ],
  },
];

function buildLevel(idx, hard) {
  const def = STAGES[idx], s = def.song, W = def.keyW * def.K;
  const bpc = idx === 1 ? 6 : 4;                       // 한 칸의 박 수
  const L = {
    idx, def, W, bpc, ppb: W / bpc, keyW: def.keyW, gaps: new Set(), plats: [], foes: [], thorns: [], drums: [], items: [], notes: [], hints: [],
    endBeat: def.map.length * bpc, built: 0, total: 0, foeTotal: 0,
    solid(x) { return !this.gaps.has(Math.floor(x / this.keyW)); },
    /* i번째 칸을 만든다. 지도 뒤쪽(대장전)은 곡을 되풀이하며 끝없이 이어진다 */
    build(i) {
      const boss = i >= def.map.length, spec = boss ? ['flat', 'hop:3', 'flat', 'wave'][i % 4] : def.map[i];
      const x0 = i * W, kw = def.keyW, segs = [];
      const arc = (a, b, h, base = 0) => segs.push(k => k > a && k < b ? base + h * 4 * (k - a) * (b - k) / (b - a) ** 2 : 0);
      const flat = (a, b, h) => segs.push(k => k >= a && k <= b ? h : 0);
      const run = (name, a) => {
        const k = +a[0], X = x0 + (k + .5) * kw;
        if (name === 'gap') { const n = +a[1]; for (let j = 0; j < n; j++) this.gaps.add(i * def.K + k + j); if (n < 5) { const m = k + n / 2, w = Math.max(2.7, n + 1); arc(m - w / 2, m + w / 2, n > 2 ? 135 : 112); } }
        else if (name === 'thorn') { this.thorns.push({ x: X, bloom: 0, t: 0 }); arc(k - .95, k + 1.95, 112); }
        else if (name === 'hop') arc(k, k + 2.8, 105);
        else if (name === 'wave') for (const q of [0, 2, 4, 6]) arc(q, q + 2, 22);
        else if (name === 'foe' || name === 'air') {
          const f = def.foes[name === 'air' ? 'air' : a[1] || 'a'], air = name === 'air';
          this.foes.push({ id: this.foes.length, type: f[0], hp: f[1], x: X, h: air ? 104 : f[0] === 'ghost' ? 8 : 0, air, seed: (i * 7 + k * 3) % 6, happy: 0, poke: 0 });
          this.foeTotal++;
        }
        else if (name === 'plat') { const w = +a[1], h = +a[2]; this.plats.push({ x: x0 + k * kw, w: w * kw, h }); flat(k, k + w, h); }
        else if (name === 'stairs') { run('plat', [1.6, 1.6, 62]); run('plat', [3.7, 1.7, 122]); run('plat', [5.9, 1.6, 62]); }
        else if (name === 'drum') { this.drums.push({ x: X, sq: 0 }); arc(k + .4, k + 4.6, 268); }
        else if (name === 'clef') this.items.push({ kind: 'clef', x: x0 + k * kw, h: +a[1], n: this.items.filter(q => q.kind === 'clef').length });
        else if (name === 'juice') this.items.push({ kind: 'juice', x: X, h: +a[1] });
        else if (name === 'hint') this.hints.push({ x: x0 + W * .1, x2: x0 + W * 1.05, kind: a[0] });
      };
      for (const tok of spec.split(' ')) {
        if (tok[0] === '!' && !hard) continue;
        const [n, ...a] = tok.replace('!', '').split(':'); run(n, a);
      }
      // 이 칸에 들어가는 멜로디
      const b0 = i * bpc - def.intro, b1 = b0 + bpc, put = (n, b) => {
        const k = (b - b0) * this.ppb / kw, h = Math.max(0, ...segs.map(f => f(k)));
        const m = n.m;
        this.notes.push({ x: (b + def.intro) * this.ppb, h: h + 46, m, oct: n.oct, d: n.d, b: b + def.intro, pc: m % 12, got: 0, main: !boss, i: this.notes.length });
        if (!boss) this.total++;
      };
      for (const n of s.mel) {
        if (n.b >= b0 && n.b < b1 && n.b < s.len && !boss) put(n, n.b);
        if (boss) for (let q = s.len; q < b1; q += s.loop) if (n.b < s.loop && n.b >= 0 && n.b + q >= b0 && n.b + q < b1) put(n, n.b + q);
      }
      this.notes.sort((p, q) => p.b - q.b);
      this.built = i + 1;
    },
  };
  while (L.built < def.map.length) L.build(L.built);
  L.checks = [0, ...[1 / 3, 2 / 3].map(f => { const i = Math.round((def.map.length - def.intro / bpc) * f) + def.intro / bpc; return i; })];
  return L;
}
