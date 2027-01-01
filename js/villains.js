'use strict';
/* 심술에 물든 친구들. 길에서 만날 때는 악당 모습이고, 음악을 맞으면 원래의 귀여운 친구(art.js)로 돌아온다.
   발밑이 (0, 0), 키는 95쯤. 붉은 기운과 노란 눈이 '적'이라는 표시라서 모두 똑같이 쓴다 */

/* 붉은 기운: 어떤 배경에서도 눈에 띄게 */
function menace(c, t, seed, y = -46, r = 58) {
  const g = c.createRadialGradient(0, y, 14, 0, y, r + 26); g.addColorStop(0, 'rgba(255,50,90,.75)'); g.addColorStop(.6, 'rgba(255,40,100,.42)'); g.addColorStop(1, 'rgba(255,40,100,0)');
  c.fillStyle = g; c.beginPath(); c.arc(0, y, r + 26, 0, TAU); c.fill();
  for (const [k, col] of [[1.12, '#ff3d63'], [.98, '#4a1240']]) {           // 넘실거리는 불꽃 테두리
    c.fillStyle = col; c.beginPath();
    for (let i = 0; i < 26; i++) { const a = i / 26 * TAU - Math.PI / 2, q = (i % 2 ? .83 : 1.03 + sin(t * 9 + i * 2.3 + seed) * .07) * r * k; c[i ? 'lineTo' : 'moveTo'](cos(a) * q * .93, y + sin(a) * q); }
    c.closePath(); c.fill();
  }
}
/* 치켜뜬 노란 눈. 맞으면 > < */
function evilEyes(c, x, y, s, o = {}) {
  const g = o.gap || 4, look = sin((o.t || 0) * 2.2 + (o.seed || 0)) * 1.6;
  at(c, x, y, s, c => {
    c.lineCap = c.lineJoin = 'round';
    for (const d of [-1, 1]) {
      if (o.hit) { c.strokeStyle = o.line || '#ffe23b'; c.lineWidth = 4.5; c.beginPath(); c.moveTo(d * (g + 17), -8); c.lineTo(d * (g + 4), -1); c.lineTo(d * (g + 17), 6); c.stroke(); continue; }
      P(c, '#ffe23b', c => { c.moveTo(d * g, 1); c.lineTo(d * (g + 20), -12); c.quadraticCurveTo(d * (g + 23), 5, d * (g + 11), 7); c.quadraticCurveTo(d * (g + 4), 7, d * g, 1); }, 3);
      c.fillStyle = '#d3123f'; c.beginPath(); c.ellipse(d * (g + 11) + look - 2, -.5, 3, 5.4, 0, 0, TAU); c.fill();
      c.strokeStyle = OL; c.lineWidth = 5.5; c.beginPath(); c.moveTo(d * (g - 3), -1); c.lineTo(d * (g + 22), -16); c.stroke();
    }
  });
}
/* 뾰족니가 드러난 웃음 */
function evilGrin(c, x, y, w, h, o = {}) {
  at(c, x, y, 1, c => {
    const mouth = c => { c.moveTo(-w, -h * .55); c.quadraticCurveTo(0, h * .3, w, -h * .55); c.quadraticCurveTo(w * .72, h * 1.05, 0, h); c.quadraticCurveTo(-w * .72, h * 1.05, -w, -h * .55); c.closePath(); };
    c.save(); c.beginPath(); mouth(c); c.fillStyle = o.fill || '#7d1030'; c.fill(); c.clip(); c.fillStyle = o.teeth || '#fff';
    const n = o.n || 6; c.beginPath(); for (let i = 0; i < n; i++) { const a = -w + i * 2 * w / n, m = a + w / n, top = X => -h * .55 + (1 - (X / w) ** 2) * h * .43 - 2; c.moveTo(a, top(a) - 3); c.lineTo(m, top(m) + h * (i === 1 || i === n - 2 ? .85 : .5)); c.lineTo(a + 2 * w / n, top(a + 2 * w / n) - 3); } c.fill(); c.restore();
    P(c, null, mouth, 3.2);
  });
}
const claw = (c, x, y, s, r, col) => at(c, x, y, s, c => { P(c, col, c => ell(c, 0, 0, 9, 8), 3); for (const a of [-.7, 0, .7]) at(c, cos(a) * 8, sin(a) * 8, 1, c => P(c, '#fff', c => poly(c, [0, -3, 9, 0, 0, 3]), 2.2), a); }, r);

const VILLAIN = {
  /* 마늘 건달: 복면과 붉은 망토, 가시 머리 */
  garlic(c, t, o) {
    const s = sin(t * 8 + o.seed) * .04, w = sin(t * 6 + o.seed) * 4; c.save(); c.scale(1 + s, 1 - s);
    P(c, '#c2183f', c => { c.moveTo(-18, -60); c.lineTo(-44, -72); c.lineTo(-36, -48); c.quadraticCurveTo(-52, -20, -50 - w, -2); c.lineTo(-34, -9); c.lineTo(-22, 0); c.lineTo(22, 0); c.lineTo(34, -9); c.lineTo(50 - w, -2); c.quadraticCurveTo(52, -20, 36, -48); c.lineTo(44, -72); c.lineTo(18, -60); c.closePath(); });
    for (const d of [-1, 1]) P(c, '#3a1d4d', c => ell(c, d * 14, -3, 11, 6), 3);
    P(c, '#46b257', c => poly(c, [-15, -66, -25, -86, -10, -80, -7, -102, 2, -84, 13, -100, 12, -80, 26, -84, 15, -66]), 3.2);
    PS(c, '#fff3dc', '#cf9fc4', c => { c.moveTo(0, -78); c.quadraticCurveTo(10, -66, 22, -58); c.quadraticCurveTo(44, -42, 36, -18); c.quadraticCurveTo(26, -3, 0, -4); c.quadraticCurveTo(-26, -3, -36, -18); c.quadraticCurveTo(-44, -42, -22, -58); c.quadraticCurveTo(-10, -66, 0, -78); c.closePath(); }, 6, -5);
    P(c, '#2a1a3a', c => { c.moveTo(-36, -52); c.quadraticCurveTo(0, -40, 36, -52); c.lineTo(39, -33); c.quadraticCurveTo(0, -24, -39, -33); c.closePath(); }, 2.6);
    evilEyes(c, 0, -37, 1.02, o); evilGrin(c, 0, -17, 17, 11, { n: 6 }); c.restore();
  },
  /* 도둑 쥐: 훔친 음표 자루를 멘 쥐 */
  mouse(c, t, o) {
    const b = Math.abs(sin(t * 9 + o.seed)) * 3; c.save(); c.translate(0, -b);
    c.strokeStyle = OL; c.lineCap = 'round'; for (const [w, col] of [[10, OL], [5, '#ff8fa5']]) { c.strokeStyle = col; c.lineWidth = w; c.beginPath(); c.moveTo(26, -10); c.quadraticCurveTo(52, -4, 50, -26 + sin(t * 7) * 5); c.stroke(); }
    at(c, 27, -56, 1, c => { PS(c, '#d9a35c', '#a06a35', c => { c.moveTo(-10, -20); c.quadraticCurveTo(26, -28, 26, 4); c.quadraticCurveTo(22, 28, -6, 22); c.quadraticCurveTo(-24, 8, -10, -20); c.closePath(); }, 4, -4); drawNote(c, 5, 10, 4, .62); }, sin(t * 9 + o.seed) * .07);
    for (const d of [-1, 1]) P(c, '#4a3778', c => ell(c, d * 15, -3, 11, 6), 3);
    for (const d of [-1, 1]) { P(c, '#8a73c9', c => { c.moveTo(d * 8, -62); c.lineTo(d * 20, -98); c.lineTo(d * 28, -84); c.lineTo(d * 37, -86); c.quadraticCurveTo(d * 42, -62, d * 26, -52); c.closePath(); }); c.fillStyle = '#ff8fa5'; c.beginPath(); poly(c, [d * 17, -62, d * 22, -84, d * 31, -76, d * 27, -58]); c.fill(); }
    PS(c, '#8a73c9', '#54409a', c => { c.moveTo(0, -74); c.bezierCurveTo(40, -74, 44, -4, 18, -3); c.lineTo(-18, -3); c.bezierCurveTo(-44, -4, -40, -74, 0, -74); c.closePath(); }, 6, -5);
    P(c, '#2a1a3a', c => { c.moveTo(-32, -56); c.quadraticCurveTo(0, -46, 32, -56); c.lineTo(35, -36); c.quadraticCurveTo(0, -28, -35, -36); c.closePath(); }, 2.6);
    evilEyes(c, 0, -41, .98, o); P(c, '#ff6f8f', c => ell(c, 0, -29, 5, 4), 2.6); evilGrin(c, 0, -16, 16, 10, { n: 5 }); claw(c, -36, -24, .8, Math.PI + .4, '#8a73c9'); c.restore();
  },
  /* 불타는 호박: 속에서 불이 타오른다 */
  pumpkin(c, t, o) {
    const s = sin(t * 7 + o.seed) * .04, f = .8 + sin(t * 17 + o.seed) * .2; c.save(); c.scale(1 + s, 1 - s);
    for (const d of [-1, 1]) { c.lineCap = 'round'; for (const [w, col] of [[9, OL], [4.5, '#3f8a45']]) { c.strokeStyle = col; c.lineWidth = w; c.beginPath(); c.moveTo(d * 34, -34); c.quadraticCurveTo(d * 52, -36, d * 50, -54 + sin(t * 8 + d) * 4); c.stroke(); } claw(c, d * 50, -58 + sin(t * 8 + d) * 4, .78, -Math.PI / 2, '#3f8a45'); }
    for (const d of [-1, 1]) P(c, '#57306b', c => { c.moveTo(d * 10, -66); c.quadraticCurveTo(d * 34, -74, d * 36, -100); c.quadraticCurveTo(d * 12, -92, d * 2, -70); c.closePath(); }, 3.2);      // 뿔
    PS(c, '#ff8a2b', '#c2410f', c => { c.moveTo(0, -74); c.bezierCurveTo(58, -86, 58, 4, 0, -1); c.bezierCurveTo(-58, 4, -58, -86, 0, -74); c.closePath(); }, 6, -5);
    c.strokeStyle = '#b8400c'; c.lineWidth = 3; for (const d of [-1, 1]) { c.beginPath(); c.moveTo(d * 8, -72); c.quadraticCurveTo(d * 32, -40, d * 10, -4); c.stroke(); }
    const glow = `rgb(255,${190 + f * 50 | 0},${40 + f * 50 | 0})`;
    if (o.hit) evilEyes(c, 0, -44, 1.15, { ...o, line: OL }); else for (const d of [-1, 1]) { P(c, glow, c => poly(c, [d * 5, -38, d * 32, -60, d * 27, -34]), 3.4); c.fillStyle = '#d3123f'; c.beginPath(); c.ellipse(d * 21, -43, 3, 5, 0, 0, TAU); c.fill(); }
    P(c, glow, c => poly(c, [-32, -30, -21, -23, -15, -29, -7, -20, 0, -27, 7, -20, 15, -29, 21, -23, 32, -30, 24, -12, 14, -15, 8, -7, 0, -13, -8, -7, -14, -15, -24, -12]), 3.2); c.restore();
  },
  /* 누더기 유령: 두건을 쓰고 손톱을 세운다 */
  ghost(c, t, o) {
    const w = i => sin(t * 7 + i * 1.7 + o.seed) * 4;
    for (const d of [-1, 1]) { P(c, '#6a35a8', c => { c.moveTo(d * 20, -50); c.quadraticCurveTo(d * 44, -58, d * 46, -74 + w(d)); c.lineTo(d * 54, -60 + w(d)); c.quadraticCurveTo(d * 48, -36, d * 24, -30); c.closePath(); }); claw(c, d * 47, -72 + w(d), .9, -Math.PI / 2 + d * .2, '#d9f4ff'); }
    PS(c, '#7b3fc0', '#48207a', c => { c.moveTo(0, -102); c.bezierCurveTo(44, -96, 40, -50, 42, -8 + w(0)); c.lineTo(30, -15 + w(1)); c.lineTo(23, 2 + w(1)); c.lineTo(11, -12 + w(2)); c.lineTo(1, 4 + w(3)); c.lineTo(-10, -12 + w(3)); c.lineTo(-22, 2 + w(4)); c.lineTo(-30, -15 + w(4)); c.lineTo(-42, -8 + w(5)); c.bezierCurveTo(-40, -50, -44, -96, 0, -102); c.closePath(); }, 6, -5);
    P(c, '#d9f4ff', c => { c.moveTo(0, -84); c.bezierCurveTo(34, -82, 34, -26, 0, -24); c.bezierCurveTo(-34, -26, -34, -82, 0, -84); c.closePath(); }, 3);
    evilEyes(c, 0, -57, .92, o.hit ? { ...o, line: OL } : o); evilGrin(c, 0, -37, 15, 11, { n: 5, fill: '#34104f' });
  },
  /* 깨무는 마법책 */
  book(c, t, o) {
    const j = .2 + Math.abs(sin(t * 7 + o.seed)) * .24, f = sin(t * 12 + o.seed); c.save(); c.translate(0, -42);
    for (const d of [-1, 1]) at(c, d * 34, -12, 1, c => { c.scale(d, 1); c.rotate(-.3 - f * .4); P(c, '#57206e', c => { c.moveTo(-4, 8); c.lineTo(10, -22); c.lineTo(34, -30); c.lineTo(28, -14); c.lineTo(36, -4); c.lineTo(24, 0); c.lineTo(22, 12); c.closePath(); }, 3); });      // 박쥐 날개
    const half = (up, c) => { const k = up ? -1 : 1; P(c, '#fff1cf', c => { c.moveTo(-34, 0); c.lineTo(36, 0); c.lineTo(36, k * 13); c.lineTo(-34, k * 13); c.closePath(); }, 3); c.fillStyle = '#fff'; c.strokeStyle = OL; c.lineWidth = 2.4; c.beginPath(); for (let i = 0; i < 6; i++) { const a = -32 + i * 11.4; c.moveTo(a, 0); c.lineTo(a + 5.7, -k * (i % 5 ? 11 : 15)); c.lineTo(a + 11.4, 0); } c.fill(); c.stroke(); };
    c.save(); c.translate(-34, 2); c.rotate(j * .8); c.translate(34, 0); P(c, '#ff5d7d', c => { c.moveTo(-8, 2); c.quadraticCurveTo(18, -8, 42, 4 + f * 3); c.quadraticCurveTo(20, 12, -8, 10); c.closePath(); }, 2.8); half(0, c); PS(c, '#a51c4b', '#6b0f38', c => rr(c, -40, 11, 80, 15, 6), 0, -4); c.restore();
    c.save(); c.translate(-34, -2); c.rotate(-j); c.translate(34, 0); half(1, c); PS(c, '#d32658', '#8d1443', c => rr(c, -42, -48, 84, 37, 8), 5, -5); c.strokeStyle = '#ffc23d'; c.lineWidth = 3; c.beginPath(); rr(c, -36, -43, 72, 27, 5); c.stroke(); evilEyes(c, 0, -28, 1, o); c.restore();
    c.restore();
  },
  /* 먹물 괴물: 뚝뚝 흘러내린다 */
  ink(c, t, o) {
    const s = sin(t * 7 + o.seed) * .05, d1 = (t * .9 + o.seed * .3) % 1; c.save(); c.scale(1 + s, 1 - s);
    for (const d of [-1, 1]) { const u = sin(t * 7 + d + o.seed) * 5; P(c, '#2f4fd0', c => { c.moveTo(d * 24, -40); c.quadraticCurveTo(d * 50, -50, d * 46, -72 + u); c.quadraticCurveTo(d * 62, -46, d * 28, -20); c.closePath(); }); claw(c, d * 46, -70 + u, .85, -Math.PI / 2, '#2f4fd0'); }
    P(c, '#bfe6f5', c => { c.moveTo(-18, -74); c.lineTo(-20, -96); c.lineTo(-10, -88); c.lineTo(-3, -101); c.lineTo(6, -89); c.lineTo(17, -99); c.lineTo(18, -74); c.closePath(); }, 3);      // 깨진 병목
    PS(c, '#3f66f0', '#1d2f8f', c => { c.moveTo(-20, -76); c.lineTo(20, -76); c.bezierCurveTo(46, -62, 42, -28, 48, -3); c.quadraticCurveTo(36, -12, 28, -1); c.quadraticCurveTo(18, -12, 8, -1); c.quadraticCurveTo(-2, -12, -12, -1); c.quadraticCurveTo(-22, -12, -32, -1); c.quadraticCurveTo(-40, -10, -48, -3); c.bezierCurveTo(-42, -28, -46, -62, -20, -76); c.closePath(); }, 6, -5);
    c.fillStyle = 'rgba(255,255,255,.45)'; c.beginPath(); c.ellipse(24, -60, 8, 4.5, .7, 0, TAU); c.fill();
    evilEyes(c, 0, -50, 1.05, o); evilGrin(c, 0, -25, 23, 15, { n: 7, fill: '#0e1446' }); c.globalAlpha = 1 - d1; P(c, '#3f66f0', c => ell(c, 13, -10 + d1 * 12, 3.5, 5), 2); c.globalAlpha = 1; c.restore();
  },
  /* 시한폭탄 시계: 시곗바늘이 눈썹이고 뿔이 달린 종 */
  clock(c, t, o) {
    const j = sin(t * 44) * 1.6; c.save(); c.translate(j, 0);
    for (const d of [-1, 1]) {
      P(c, '#3a1d4d', c => poly(c, [d * 12, -14, d * 26, -14, d * 32, 0, d * 12, 0]), 3.2);
      at(c, d * 24, -80, 1, c => { PS(c, '#ffc02e', '#c9791b', c => { c.moveTo(-15, 6); c.arc(0, 6, 15, Math.PI, 0); c.closePath(); }, 4, -3, 3.2); P(c, '#fff', c => poly(c, [-5, -8, 0, -25, 5, -8]), 2.8); }, d * .5 + sin(t * 44) * .06);
    }
    PS(c, '#e0263f', '#8e1233', c => ell(c, 0, -44, 39)); P(c, '#ffe7c4', c => ell(c, 0, -44, 31), 3);
    c.strokeStyle = '#8e1233'; c.lineWidth = 3; for (let i = 0; i < 12; i++) { const a = i * TAU / 12; c.beginPath(); c.moveTo(cos(a) * 25.5, -44 + sin(a) * 25.5); c.lineTo(cos(a) * 29, -44 + sin(a) * 29); c.stroke(); }
    evilEyes(c, 0, -48, .95, o);
    if (!o.hit) for (const d of [-1, 1]) P(c, '#ffc02e', c => poly(c, [d * 2, -50, d * 21, -64, d * 18, -68, d * 29, -70, d * 28, -58, d * 24, -61, d * 4, -46]), 2.4);      // 바늘 눈썹
    evilGrin(c, 0, -28, 18, 11, { n: 6 }); c.restore();
  },
  /* 성난 해: 이글이글 */
  sunny(c, t, o) {
    c.save(); c.translate(0, -48);
    for (const [r, k, col] of [[52, 1, '#e02a2a'], [44, -1, '#ff8a1f']]) { c.save(); c.rotate(t * .9 * k + o.seed); P(c, col, c => { for (let i = 0; i < 12; i++) { const a = i * TAU / 12, q = r + sin(t * 11 + i * 1.9) * 3; c.moveTo(cos(a - .24) * 30, sin(a - .24) * 30); c.quadraticCurveTo(cos(a - .1) * q * .8, sin(a - .1) * q * .8, cos(a + .16) * q, sin(a + .16) * q); c.quadraticCurveTo(cos(a + .2) * q * .7, sin(a + .2) * q * .7, cos(a + .28) * 30, sin(a + .28) * 30); } }, 3); c.restore(); }
    PS(c, '#ff5a2b', '#b81c2c', c => ell(c, 0, 0, 32), 5, -5); evilEyes(c, 0, -5, 1.02, o); evilGrin(c, 0, 15, 18, 11, { n: 6 }); c.restore();
  },
};

/* 악당 한 명 그리기. hit: 아직 버티는 중(두 번 맞아야 하는 친구) */
Art.villain = (c, type, t, o) => { const q = { seed: 0, hit: false, ...o, t }; c.save(); menace(c, t, q.seed, type === 'sunny' ? -48 : -46, 52); VILLAIN[type](c, t, q); c.restore(); LW = 3.4; };
