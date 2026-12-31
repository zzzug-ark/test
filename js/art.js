'use strict';
/* 캐릭터 그림: 모두 캔버스 도형으로 그립니다. 기준점은 발밑 가운데(0,0). */

const OL = '#2a1a3a';                       // 모든 그림이 함께 쓰는 외곽선 색
let LW = 3.4;
const TAU = Math.PI * 2;
const sin = Math.sin, cos = Math.cos;
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const lerp = (a, b, t) => a + (b - a) * t;
const ease = t => t * t * (3 - 2 * t);

/* 도형 하나: 채우기 + 외곽선 */
function P(c, fill, fn, lw = LW) {
  c.beginPath(); fn(c);
  if (fill) { c.fillStyle = fill; c.fill(); }
  if (lw) { c.lineWidth = lw; c.strokeStyle = OL; c.lineJoin = c.lineCap = 'round'; c.stroke(); }
}
/* 그늘이 있는 도형: 빛은 오른쪽 위에서 */
function PS(c, base, shade, fn, dx = 5, dy = -5, lw = LW) {
  c.save(); c.beginPath(); fn(c); c.fillStyle = shade; c.fill(); c.clip();
  c.translate(dx, dy); c.beginPath(); fn(c); c.fillStyle = base; c.fill(); c.restore();
  if (lw) P(c, null, fn, lw);
}
const ell = (c, x, y, rx, ry = rx, r = 0) => { c.moveTo(x + rx * cos(r), y + rx * sin(r)); c.ellipse(x, y, rx, ry, r, 0, TAU); };
const rr = (c, x, y, w, h, r) => c.roundRect(x, y, w, h, r);
const poly = (c, pts) => { c.moveTo(pts[0], pts[1]); for (let i = 2; i < pts.length; i += 2) c.lineTo(pts[i], pts[i + 1]); c.closePath(); };
const at = (c, x, y, s, fn, r = 0) => { c.save(); c.translate(x, y); if (r) c.rotate(r); if (s !== 1) c.scale(s, s); fn(c); c.restore(); };

/* 표정. mood: grumpy | happy | open | sleep | sad | sing */
function face(c, x, y, s, mood, o = {}) {
  const g = o.gap || 11, col = o.col || OL, t = o.t || 0;
  c.save(); c.translate(x, y); c.scale(s, s);
  c.lineCap = c.lineJoin = 'round'; c.strokeStyle = c.fillStyle = col; c.lineWidth = 3;
  const blink = (t * .37 + (o.seed || 0)) % 1 < .035;
  for (const d of [-1, 1]) {
    if (mood === 'happy' || mood === 'sing') { c.beginPath(); c.arc(d * g, 1, 4.6, Math.PI * 1.08, Math.PI * 1.92); c.stroke(); }
    else if (mood === 'sleep' || blink) { c.beginPath(); c.arc(d * g, -2, 4.6, Math.PI * .1, Math.PI * .9); c.stroke(); }
    else {
      c.fillStyle = col; c.beginPath(); c.ellipse(d * g, 0, 4, 5.2, 0, 0, TAU); c.fill();
      c.fillStyle = '#fff'; c.beginPath(); c.arc(d * g + 1.4, -2, 1.7, 0, TAU); c.fill();
      if (mood === 'grumpy') { c.beginPath(); c.moveTo(d * (g + 6), -10.5); c.lineTo(d * (g - 5), -6.5); c.stroke(); }
      if (mood === 'sad') { c.beginPath(); c.moveTo(d * (g + 5), -6.5); c.lineTo(d * (g - 4), -10); c.stroke(); }
    }
  }
  if (!o.noBlush) { c.fillStyle = o.blush || 'rgba(255,110,120,.5)'; for (const d of [-1, 1]) { c.beginPath(); c.ellipse(d * (g + 6.5), 7, 4.4, 2.8, 0, 0, TAU); c.fill(); } }
  c.beginPath(); c.strokeStyle = col; c.lineWidth = 2.8;
  const my = o.my || 8;
  if (mood === 'grumpy' || mood === 'sad') { c.arc(0, my + 4, 4.5, Math.PI * 1.15, Math.PI * 1.85); c.stroke(); }
  else if (mood === 'happy') { c.arc(0, my - 2, 5.4, 0, Math.PI); c.closePath(); c.fillStyle = '#c93a4b'; c.fill(); c.stroke(); }
  else if (mood === 'sing') { const m = o.sing ?? 1; c.ellipse(0, my + 1, 3 + m, 2 + m * 4, 0, 0, TAU); c.fillStyle = '#c93a4b'; c.fill(); c.stroke(); }
  else if (mood === 'sleep') { c.ellipse(0, my + 1, 2.4, 3, 0, 0, TAU); c.stroke(); }
  else { c.arc(0, my - 3, 4.6, Math.PI * .15, Math.PI * .85); c.stroke(); }
  c.restore();
}

/* ---------- 도레 의상 (숨은 높은음자리표를 모으면 열림) ---------- */
const COSTUMES = [
  { name: '밤 망토', need: 0, cape: '#4b2a6b', lin: '#ef4b4b', tie: '#ef4b4b' },
  { name: '딸기 망토', need: 2, cape: '#f4607a', lin: '#ffe1e6', tie: '#6cc56a', hat: 'berry' },
  { name: '호박 모자', need: 4, cape: '#2f7d73', lin: '#ffb347', tie: '#ff8a2b', hat: 'pumpkin' },
  { name: '별 마법사', need: 6, cape: '#2d4fa8', lin: '#ffd84f', tie: '#ffd84f', hat: 'wizard' },
  { name: '음악 임금님', need: 9, cape: '#c62f46', lin: '#fff3d6', tie: '#ffcb3d', hat: 'crown' },
];
function hat(c, kind) {
  if (kind === 'berry') {
    PS(c, '#ff6b7f', '#d93e5c', c => { c.moveTo(-19, -76); c.quadraticCurveTo(-16, -96, 2, -98); c.quadraticCurveTo(22, -95, 24, -76); c.quadraticCurveTo(2, -84, -19, -76); });
    c.fillStyle = '#ffe9a8'; for (const [x, y] of [[-8, -84], [3, -90], [14, -85], [4, -83]]) { c.beginPath(); c.ellipse(x, y, 1.5, 2.2, 0, 0, TAU); c.fill(); }
    P(c, '#6cc56a', c => { c.moveTo(-8, -97); c.quadraticCurveTo(2, -106, 12, -97); c.quadraticCurveTo(2, -92, -8, -97); c.closePath(); }, 2.6);
  } else if (kind === 'pumpkin') {
    PS(c, '#ff9a3d', '#e0701f', c => ell(c, 2, -86, 21, 13));
    c.strokeStyle = '#c85a14'; c.lineWidth = 2; for (const d of [-9, 0, 9]) { c.beginPath(); c.ellipse(2 + d * .4, -86, Math.abs(d) + 1, 11, 0, d < 0 ? Math.PI / 2 : -Math.PI / 2, d < 0 ? Math.PI * 1.5 : Math.PI / 2); c.stroke(); }
    P(c, '#5aa552', c => rr(c, -1, -105, 7, 9, 3), 2.6);
  } else if (kind === 'wizard') {
    PS(c, '#3f68cf', '#2a478f', c => { c.moveTo(-15, -78); c.quadraticCurveTo(-8, -104, -16, -119); c.quadraticCurveTo(10, -112, 21, -78); c.closePath(); });
    PS(c, '#3f68cf', '#2a478f', c => ell(c, 3, -77, 29, 6), 2, -2);
    star(c, 3, -94, 6, '#ffd84f', 0);
  } else if (kind === 'crown') {
    PS(c, '#ffd24a', '#e39a1f', c => poly(c, [-15, -77, -19, -99, -7, -88, 3, -104, 13, -88, 25, -99, 21, -77]));
    for (const [x, y, k] of [[-7, -82, '#ef4b4b'], [3, -83, '#3fc7b8'], [13, -82, '#7d8cf5']]) { c.fillStyle = k; c.beginPath(); c.arc(x, y, 2.6, 0, TAU); c.fill(); }
  }
}
function star(c, x, y, r, fill, lw = LW, rot = 0) {
  P(c, fill, c => { for (let i = 0; i < 10; i++) { const a = rot - Math.PI / 2 + i * Math.PI / 5, q = i % 2 ? r * .52 : r; c[i ? 'lineTo' : 'moveTo'](x + cos(a) * q, y + sin(a) * q); } c.closePath(); }, lw);
}
function heart(c, x, y, s, fill, lw = LW) {
  P(c, fill, c => { c.moveTo(x, y + 9 * s); c.bezierCurveTo(x - 17 * s, y - 2 * s, x - 9 * s, y - 14 * s, x, y - 5 * s); c.bezierCurveTo(x + 9 * s, y - 14 * s, x + 17 * s, y - 2 * s, x, y + 9 * s); c.closePath(); }, lw);
}

/* 피아노 건반 목도리 */
function scarf(c, x, y, t, vy, n = 7) {
  const pts = []; const lift = clamp(-vy / 900, -.7, .7);
  for (let i = 0; i <= n; i++) pts.push([x - i * 8.5, y + sin(t * 11 - i * .75) * i * .85 - lift * i * 6]);
  const path = () => { c.beginPath(); pts.forEach((p, i) => c[i ? 'lineTo' : 'moveTo'](p[0], p[1])); };
  c.lineCap = 'butt'; c.lineJoin = 'round';
  path(); c.strokeStyle = OL; c.lineWidth = 17; c.stroke();
  c.lineCap = 'butt'; path(); c.strokeStyle = '#fffaf0'; c.lineWidth = 11.5; c.stroke();
  c.strokeStyle = OL;
  for (let i = 1; i < n + 1; i++) {
    const a = pts[i - 1], b = pts[i], mx = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2;
    c.lineWidth = 1.4; c.beginPath(); c.moveTo(b[0], b[1] - 5.5); c.lineTo(b[0], b[1] + 5.5); c.stroke();
    if (i % 7 !== 3 && i % 7 !== 0) { c.lineWidth = 3.8; c.beginPath(); c.moveTo((mx + b[0]) / 2 - 2, my - 5.6); c.lineTo((mx + b[0]) / 2 - 2, my + 1); c.stroke(); }
  }
}

function dracHead(c, o) {
  const t = o.t;
  P(c, '#fdeee3', c => poly(c, [-22, -64, -36, -70, -24, -52]), LW);           // 귀
  PS(c, '#fdeee3', '#ecc9c4', c => ell(c, 2, -57, 27, 24), 4, -3);
  // 머리카락: 가운데 뾰족 앞머리 + 음표처럼 말린 머리
  P(c, '#3a2852', c => {
    c.moveTo(-26, -56); c.quadraticCurveTo(-30, -84, 2, -85); c.quadraticCurveTo(33, -84, 30, -58);
    c.quadraticCurveTo(26, -70, 17, -71); c.quadraticCurveTo(11, -70, 8, -62); c.quadraticCurveTo(4, -71, -8, -71); c.quadraticCurveTo(-20, -70, -26, -56);
  });
  c.strokeStyle = '#6d5290'; c.lineWidth = 3; c.lineCap = 'round'; c.beginPath(); c.arc(4, -62, 19, -1.5, -.75); c.stroke();
  if (!o.hat) P(c, '#3a2852', c => { const w = sin(t * 8) * 2; c.moveTo(-3, -84); c.quadraticCurveTo(-4, -97, 6 + w, -102); c.quadraticCurveTo(8 + w, -95, 17 + w, -96); c.quadraticCurveTo(14, -86, 5, -84); });
  // 얼굴
  const m = o.mood || 'open';
  c.save(); c.translate(9, -54);
  for (const d of [-1, 1]) {
    const x = d * 10.5;
    c.fillStyle = c.strokeStyle = OL; c.lineCap = 'round'; c.lineWidth = 3;
    if (m === 'happy') { c.beginPath(); c.arc(x, 1.5, 5, Math.PI * 1.05, Math.PI * 1.95); c.stroke(); }
    else if (m === 'hurt') { c.beginPath(); c.moveTo(x - 4 * d, -4); c.lineTo(x + 3 * d, 0); c.lineTo(x - 4 * d, 4); c.stroke(); }
    else if (m === 'sleep' || (t * .31) % 1 < .03) { c.beginPath(); c.arc(x, -1, 5, Math.PI * .08, Math.PI * .92); c.stroke(); }
    else {
      c.beginPath(); c.ellipse(x, 0, 5.4, 7.4, 0, 0, TAU); c.fill();
      c.fillStyle = '#b3364f'; c.beginPath(); c.ellipse(x, 2.8, 3.6, 3.6, 0, 0, TAU); c.fill();
      c.fillStyle = '#fff'; c.beginPath(); c.arc(x + 1.8, -3, 2.5, 0, TAU); c.fill(); c.beginPath(); c.arc(x - 1.6, 3, 1.1, 0, TAU); c.fill();
    }
    c.fillStyle = 'rgba(255,120,125,.55)'; c.beginPath(); c.ellipse(d * 17 - (d > 0 ? 1 : 0), 9, 4.4, 2.8, 0, 0, TAU); c.fill();
  }
  c.strokeStyle = OL; c.lineWidth = 2.6; c.beginPath();
  if (m === 'happy') { c.arc(0, 8, 5.5, 0, Math.PI); c.closePath(); c.fillStyle = '#c93a4b'; c.fill(); c.stroke(); }
  else if (m === 'hurt') { c.ellipse(0, 12, 4, 3, 0, 0, TAU); c.fillStyle = '#c93a4b'; c.fill(); c.stroke(); }
  else { c.arc(0, 6.5, 5, Math.PI * .1, Math.PI * .9); c.stroke(); }
  if (m !== 'sleep') { c.fillStyle = '#fff'; c.strokeStyle = OL; c.lineWidth = 1.3; c.beginPath(); c.moveTo(1.5, 11); c.lineTo(5.2, 10); c.lineTo(4, 15); c.closePath(); c.fill(); c.stroke(); }
  c.restore();
  if (o.hat) hat(c, o.hat);
}

const Art = {
  /* 도레. o: t, ph(달리기 위상), air, vy, atk(0~1), mood, cos(의상), glow */
  dore(c, o) {
    const k = COSTUMES[o.cos || 0], t = o.t, run = o.run ?? 1;
    const bob = o.air ? 0 : Math.abs(sin(o.ph)) * -4 * run;
    c.save(); c.translate(0, bob);
    // 망토 뒤
    const fl = o.air ? clamp(-o.vy / 60, -9, 10) : sin(t * 10) * 3;
    PS(c, k.lin, 'rgba(90,20,60,.35)', c => {
      c.moveTo(-6, -40); c.quadraticCurveTo(-26, -34, -37, -12 - fl); c.lineTo(-29, -13 - fl * .6);
      c.lineTo(-24, -3 - fl * .5); c.lineTo(-16, -9); c.lineTo(-8, -2); c.lineTo(10, -20); c.closePath();
    }, 3, 3);
    P(c, k.cape, c => { c.moveTo(-8, -41); c.quadraticCurveTo(-29, -36, -40, -12 - fl); c.lineTo(-33, -15 - fl); c.quadraticCurveTo(-22, -30, -4, -32); c.closePath(); });
    scarf(c, -8, -35, t, o.vy || 0, o.scarf ?? 6);
    c.restore();
    // 다리
    for (const i of [0, 1]) {
      const a = o.ph + i * Math.PI;
      const fx = o.air ? (i ? 7 : -8) : cos(a) * 10 * run + (i ? 3 : -3) * (1 - run), fy = o.air ? (i ? -5 : -1) : -Math.max(0, sin(a)) * 8 * run;
      P(c, '#3a2852', c => { c.moveTo(-4 + i * 6, -16 + bob); c.lineTo(3 + i * 6, -16 + bob); c.lineTo(fx + 3, fy - 5); c.lineTo(fx - 4, fy - 5); c.closePath(); }, 2.8);
      P(c, '#d4495e', c => rr(c, fx - 6, fy - 7, 15, 8, [4, 6, 3, 3]), 2.8);
    }
    c.translate(0, bob);
    // 몸통
    PS(c, '#fffaf2', '#dcc9dc', c => rr(c, -12, -38, 24, 25, 9));
    P(c, '#54407a', c => { c.moveTo(-12, -36); c.lineTo(-3, -36); c.lineTo(0, -15); c.lineTo(-10, -14); c.quadraticCurveTo(-13, -20, -12, -36); }, 2.4);
    P(c, '#54407a', c => { c.moveTo(12, -36); c.lineTo(7, -36); c.lineTo(5, -15); c.lineTo(10, -14); c.quadraticCurveTo(13, -20, 12, -36); }, 2.4);
    // 깃
    P(c, k.lin, c => poly(c, [-8, -36, -25, -56, -18, -34]), 2.8);
    P(c, k.lin, c => poly(c, [14, -35, 31, -50, 21, -32]), 2.8);
    dracHead(c, { ...o, hat: k.hat });
    P(c, k.tie, c => { c.moveTo(4, -33); c.lineTo(-5, -38); c.lineTo(-5, -28); c.lineTo(4, -33); c.lineTo(13, -38); c.lineTo(13, -28); c.closePath(); }, 2.4);
    // 지휘봉 든 팔
    const w = o.atk > 0 ? lerp(-1.5, .5, 1 - o.atk) : -.35 + sin(t * 9) * .12;
    c.save(); c.translate(9, -25); c.rotate(w);
    c.strokeStyle = OL; c.lineCap = 'round'; c.lineWidth = 5; c.beginPath(); c.moveTo(12, 0); c.lineTo(34, -7); c.stroke();
    c.strokeStyle = '#fff6df'; c.lineWidth = 2; c.beginPath(); c.moveTo(12, 0); c.lineTo(34, -7); c.stroke();
    P(c, '#54407a', c => rr(c, -3, -4.5, 13, 9, 4.5), 2.6); P(c, '#fdeee3', c => ell(c, 12, 0, 4.6), 2.6);
    if (o.glow) star(c, 36, -8, 6 + o.glow * 7 + sin(t * 30) * 1.5, o.glow >= 1 ? '#ffe04a' : '#fff6c9', 2.4, t * 5);
    c.restore();
  },

  /* 박쥐로 변신한 도레 */
  bat(c, o) {
    const k = COSTUMES[o.cos || 0], t = o.t, f = sin(t * (o.fast ? 26 : 15));
    scarf(c, -14, -26, t, o.vy || 0, 6);
    for (const d of [-1, 1]) {
      c.save(); c.translate(d * 18 + 2, -34); c.scale(d, 1); c.rotate(-.25 - f * .55);
      PS(c, k.cape, 'rgba(30,10,50,.55)', c => { c.moveTo(-4, 6); c.quadraticCurveTo(8, -22, 36, -20); c.quadraticCurveTo(33, -9, 36, 4); c.quadraticCurveTo(28, -2, 23, 8); c.quadraticCurveTo(14, 1, 8, 12); c.closePath(); }, 0, -5);
      c.restore();
    }
    c.save(); c.translate(0, 26 + f * 2);
    dracHead(c, { ...o, hat: k.hat, mood: o.mood || 'happy' });
    P(c, k.tie, c => { c.moveTo(4, -33); c.lineTo(-5, -38); c.lineTo(-5, -28); c.lineTo(4, -33); c.lineTo(13, -38); c.lineTo(13, -28); c.closePath(); }, 2.4);
    c.restore();
  },

  /* 구조대 아기 박쥐 */
  tinyBat(c, t, col = '#8d6bb8', seed = 0) {
    const f = sin(t * 24 + seed);
    for (const d of [-1, 1]) { c.save(); c.scale(d, 1); c.translate(8, 0); c.rotate(-.2 - f * .6); P(c, col, c => { c.moveTo(-3, 3); c.quadraticCurveTo(4, -12, 19, -10); c.quadraticCurveTo(17, -4, 18, 2); c.quadraticCurveTo(11, 0, 8, 6); c.closePath(); }, 2.6); c.restore(); }
    P(c, col, c => poly(c, [-9, -6, -9, -16, -2, -9]), 2.6); P(c, col, c => poly(c, [9, -6, 9, -16, 2, -9]), 2.6);
    P(c, col, c => ell(c, 0, 0, 11, 10), 2.6);
    face(c, 0, -1, .55, 'happy', { gap: 8 });
  },

  /* ---------- 밤의 친구들 ---------- */
  garlic(c, t, mood, seed = 0) {
    const s = sin(t * 7 + seed) * .05;
    c.save(); c.scale(1 + s, 1 - s);
    for (const d of [-1, 1]) P(c, '#e8d3e6', c => ell(c, d * 9, -3, 7, 4), 2.8);
    P(c, '#7cc36a', c => { c.moveTo(-3, -50); c.quadraticCurveTo(-13, -60, -9, -67); c.quadraticCurveTo(-1, -64, 1, -56); c.quadraticCurveTo(3, -68, 12, -67); c.quadraticCurveTo(13, -57, 5, -49); c.closePath(); }, 2.8);
    PS(c, '#fff6ea', '#d9c0dd', c => { c.moveTo(0, -54); c.quadraticCurveTo(7, -45, 16, -40); c.quadraticCurveTo(31, -30, 25, -13); c.quadraticCurveTo(18, -2, 0, -3); c.quadraticCurveTo(-18, -2, -25, -13); c.quadraticCurveTo(-31, -30, -16, -40); c.quadraticCurveTo(-7, -45, 0, -54); c.closePath(); });
    c.strokeStyle = '#d3b1d8'; c.lineWidth = 2.4; c.beginPath(); c.moveTo(-3, -46); c.quadraticCurveTo(-13, -38, -15, -29); c.moveTo(3, -46); c.quadraticCurveTo(13, -38, 15, -29); c.stroke();
    face(c, 0, -21, 1, mood, { t, seed }); c.restore();
  },
  pumpkin(c, t, mood, seed = 0) {
    const s = sin(t * 7 + seed) * .05;
    c.save(); c.scale(1 + s, 1 - s);
    P(c, '#5a9a55', c => { c.moveTo(-4, -43); c.quadraticCurveTo(-2, -55, 7, -58); c.lineTo(11, -52); c.quadraticCurveTo(5, -50, 5, -42); c.closePath(); }, 2.8);
    PS(c, '#ff9b45', '#d9641e', c => { c.moveTo(0, -44); c.bezierCurveTo(42, -52, 40, 3, 0, -1); c.bezierCurveTo(-40, 3, -42, -52, 0, -44); c.closePath(); });
    c.strokeStyle = '#d9691f'; c.lineWidth = 2.4;
    for (const d of [-1, 1]) { c.beginPath(); c.moveTo(d * 5, -43); c.quadraticCurveTo(d * 19, -24, d * 6, -3); c.stroke(); }
    face(c, 0, -23, 1.05, mood, { t, seed, blush: 'rgba(214,50,40,.4)' }); c.restore();
  },
  ghost(c, t, mood, seed = 0) {
    const w = i => sin(t * 6 + i * 1.6 + seed) * 2.5;
    PS(c, '#f3fbff', '#b9cdea', c => {
      c.moveTo(-23, -22); c.bezierCurveTo(-25, -62, 25, -62, 23, -22); c.lineTo(25, -2 + w(0));
      c.quadraticCurveTo(18, 5 + w(1), 12, -3 + w(1)); c.quadraticCurveTo(6, 6 + w(2), 0, -3 + w(2)); c.quadraticCurveTo(-6, 6 + w(3), -12, -3 + w(3)); c.quadraticCurveTo(-18, 5 + w(4), -25, -2 + w(4)); c.closePath();
    });
    P(c, '#f3fbff', c => ell(c, -25, -19 + w(1), 5.5, 4), 2.8); P(c, '#f3fbff', c => ell(c, 25, -19 + w(3), 5.5, 4), 2.8);
    at(c, 9, -51, 1, c => { P(c, '#e4576a', c => rr(c, -8, -14, 15, 14, 3), 2.6); P(c, '#e4576a', c => rr(c, -13, -3, 25, 5, 2.5), 2.6); }, .25);
    face(c, 0, -30, 1, mood, { t, seed, col: '#3b3560' });
  },
  book(c, t, mood, seed = 0) {
    const f = sin(t * 11 + seed);
    for (const d of [-1, 1]) {
      c.save(); c.translate(0, -24); c.scale(d, 1); c.rotate(-.3 - f * .35);
      P(c, '#3d8f8a', c => poly(c, [2, -14, 36, -19, 36, 15, 2, 20]));
      PS(c, '#fff6df', '#e6cfae', c => { c.moveTo(2, -16); c.quadraticCurveTo(17, -25, 33, -20); c.lineTo(33, 9); c.quadraticCurveTo(17, 5, 2, 15); c.closePath(); }, -4, -3, 2.8);
      c.strokeStyle = '#c9ad8a'; c.lineWidth = 2; for (const y of [-11, -4]) { c.beginPath(); c.moveTo(22, y - 1.5); c.lineTo(29, y - 1.5); c.stroke(); }
      c.restore();
    }
    face(c, 0, -26, 1.05, mood, { t, seed, gap: 10 });
  },
  ink(c, t, mood, seed = 0) {
    const s = sin(t * 7 + seed) * .05;
    c.save(); c.scale(1 + s, 1 - s);
    c.save(); c.translate(7, -46); c.rotate(.35); P(c, '#fff6df', c => { c.moveTo(0, 4); c.quadraticCurveTo(-9, -16, 3, -34); c.quadraticCurveTo(13, -16, 3, 4); c.closePath(); }, 2.6); c.restore();
    P(c, '#d9ecf2', c => rr(c, -11, -50, 22, 12, 4));
    PS(c, '#5a7fe0', '#3a55ab', c => { c.moveTo(-10, -41); c.quadraticCurveTo(-28, -36, -28, -20); c.quadraticCurveTo(-28, -1, -14, -1); c.lineTo(14, -1); c.quadraticCurveTo(28, -1, 28, -20); c.quadraticCurveTo(28, -36, 10, -41); c.closePath(); });
    P(c, '#fff6df', c => rr(c, -19, -31, 38, 24, 8), 2.4);
    face(c, 0, -21, .92, mood, { t, seed }); c.restore();
  },
  clock(c, t, mood, seed = 0) {
    const j = mood === 'grumpy' ? sin(t * 40) * 1.2 : 0;
    c.save(); c.translate(j, 0);
    for (const d of [-1, 1]) { P(c, '#c94f63', c => rr(c, d * 13 - 4, -10, 8, 10, 3), 2.8); at(c, d * 14, -50, 1, c => PS(c, '#ffd24a', '#dd9a27', c => { c.moveTo(-10, 4); c.arc(0, 4, 10, Math.PI, 0); c.closePath(); }, 3, -2, 2.8), d * .5); }
    P(c, '#c94f63', c => rr(c, -2.5, -59, 5, 10, 2), 2.6);
    PS(c, '#f0677b', '#bb3c58', c => ell(c, 0, -28, 25)); P(c, '#fffaf0', c => ell(c, 0, -28, 19), 2.6);
    c.strokeStyle = '#d9c3a6'; c.lineWidth = 2; for (let i = 0; i < 12; i += 3) { const a = i * TAU / 12; c.beginPath(); c.moveTo(cos(a) * 15, -28 + sin(a) * 15); c.lineTo(cos(a) * 17.5, -28 + sin(a) * 17.5); c.stroke(); }
    face(c, 0, -29, .88, mood, { t, seed, gap: 9 }); c.restore();
  },
  sunny(c, t, mood, seed = 0) {
    c.save(); c.translate(0, -26);
    c.save(); c.rotate(t * .7 + seed);
    P(c, '#ffb62e', c => { for (let i = 0; i < 20; i++) { const a = i * TAU / 20, r = i % 2 ? 22 : 33; c[i ? 'lineTo' : 'moveTo'](cos(a) * r, sin(a) * r); } c.closePath(); });
    c.restore(); PS(c, '#ffe262', '#ffbf3a', c => ell(c, 0, 0, 20)); face(c, 0, -2, .95, mood, { t, seed, gap: 9 }); c.restore();
  },
  mouse(c, t, mood, seed = 0) {
    const s = sin(t * 9 + seed);
    c.save(); c.translate(0, -Math.abs(s) * 2);
    c.save(); c.translate(24, -25); c.scale(1, cos(t * 5 + seed)); P(c, '#ffd24a', c => { ell(c, 8, -6, 6); ell(c, 8, 6, 6); c.rect(-2, -2, 7, 4); }, 2.6); c.restore();
    for (const d of [-1, 1]) P(c, '#7c86a8', c => ell(c, d * 11, -3, 7, 4), 2.6);
    PS(c, '#aeb9d9', '#7f8ab3', c => { c.moveTo(-27, -12); c.quadraticCurveTo(-22, -42, 4, -42); c.quadraticCurveTo(28, -40, 27, -16); c.quadraticCurveTo(26, -2, 6, -2); c.lineTo(-14, -2); c.quadraticCurveTo(-27, -2, -27, -12); c.closePath(); });
    for (const [x, y] of [[-14, -42], [9, -45]]) { P(c, '#aeb9d9', c => ell(c, x, y, 9.5), 2.8); c.fillStyle = '#ffb3bd'; c.beginPath(); c.arc(x, y + 1, 5, 0, TAU); c.fill(); }
    face(c, -5, -23, .95, mood, { t, seed }); c.restore();
  },

  /* ---------- 무대마다 다른 뾰족이 (음악을 들으면 꽃이 핀다) ---------- */
  thorn(c, t, kind, bloom) {
    if (kind === 0) {
      PS(c, bloom ? '#63b36a' : '#3f8466', '#2b5f55', c => { for (const [x, y, r] of [[-15, -11, 13], [15, -11, 13], [0, -19, 16]]) ell(c, x, y, r); }, 3, -4, 0);
      P(c, null, c => { c.arc(-15, -11, 13, Math.PI * .6, Math.PI * 1.45); c.arc(0, -19, 16, Math.PI * 1.15, Math.PI * 1.85); c.arc(15, -11, 13, Math.PI * 1.55, Math.PI * .4); c.closePath(); });
      if (!bloom) for (const [x, y, a] of [[-24, -20, -2.3], [-9, -33, -1.9], [9, -34, -1.2], [25, -20, -.7], [0, -20, -1.6]]) at(c, x, y, 1, c => P(c, '#dff0d2', c => poly(c, [-2, -5, 11, 0, -2, 5]), 2.4), a);
      else for (const [x, y] of [[-14, -14], [2, -27], [16, -12]]) rose(c, x, y, 1);
    } else if (kind === 1) {
      P(c, '#d49a3a', c => rr(c, -20, -8, 40, 8, 4)); P(c, '#d49a3a', c => rr(c, -5, -18, 10, 12, 3));
      PS(c, '#fff4df', '#dcc3b0', c => rr(c, -9, -34, 18, 18, 4), 4, -2);
      const h = bloom ? 1 : 1.25 + sin(t * 17) * .12;
      at(c, 0, -34, h, c => { P(c, bloom ? '#ffb0cf' : '#ff7a3d', c => { c.moveTo(0, 1); c.quadraticCurveTo(-13, -5, -7, -15); c.quadraticCurveTo(-3, -13, 0, -25); c.quadraticCurveTo(11, -15, 9, -7); c.quadraticCurveTo(8, 0, 0, 1); }, 2.8); c.fillStyle = bloom ? '#fff' : '#ffe06b'; c.beginPath(); c.ellipse(0, -5, 4, 5.5, 0, 0, TAU); c.fill(); });
      if (bloom) face(c, 0, -26, .5, 'happy');
    } else {
      at(c, 0, -20, 1, c => {
        PS(c, bloom ? '#ffd24a' : '#a9a3c4', bloom ? '#e39f2d' : '#77719a', c => { for (let i = 0; i < 32; i++) { const a = i * TAU / 32, r = (i % 4 < 2) ? 24 : 17; c[i ? 'lineTo' : 'moveTo'](cos(a) * r, sin(a) * r); } c.closePath(); }, 2, -3);
        P(c, bloom ? '#fff3c4' : '#514a73', c => ell(c, 0, 0, 7.5), 2.6);
      }, -t * (bloom ? 1 : 3));
    }
  },

  /* ---------- 대장들 ---------- */
  bossGarlic(c, t, mood, m) {
    const s = sin(t * 4) * .03; LW = 2.2; c.save(); c.scale(2.3 * (1 + s), 2.3 * (1 - s));
    PS(c, '#5f9e6e', '#3c7358', c => { c.moveTo(-14, -42); c.quadraticCurveTo(-42, -20, -36 - sin(t * 5) * 3, 6); c.lineTo(-22, 0); c.lineTo(-10, 7); c.lineTo(4, 0); c.lineTo(18, 7); c.lineTo(28, 0); c.lineTo(38 + sin(t * 5) * 3, 5); c.quadraticCurveTo(40, -20, 14, -42); c.closePath(); }, 3, -3);
    Art.garlic(c, t * .7, mood, 0);
    P(c, '#ffd24a', c => poly(c, [-13, -54, -17, -70, -7, -62, 0, -73, 7, -62, 17, -70, 13, -54]));
    for (const [x, k] of [[-7, '#ef4b4b'], [0, '#3fc7b8'], [7, '#7d8cf5']]) { c.fillStyle = k; c.beginPath(); c.arc(x, -58.5, 1.9, 0, TAU); c.fill(); }
    if (mood === 'grumpy') { c.fillStyle = 'rgba(150,205,120,.55)'; for (const i of [0, 1, 2]) { const q = (t * .5 + i / 3) % 1; c.beginPath(); c.arc(-26 + i * 26, -50 - q * 26, 5 * (1 - q) + 1, 0, TAU); c.fill(); } }
    c.restore(); LW = 3.4;
  },
  bossOwl(c, t, mood) {
    const f = sin(t * 5); LW = 4.2;
    for (const d of [-1, 1]) { c.save(); c.translate(d * 56, -82); c.scale(d, 1); c.rotate(-.15 - f * .28); PS(c, '#8a5a44', '#5f3a35', c => { c.moveTo(-10, -16); c.quadraticCurveTo(38, -34, 58, 6); c.quadraticCurveTo(46, 5, 45, 18); c.quadraticCurveTo(33, 12, 28, 28); c.quadraticCurveTo(14, 18, 4, 34); c.closePath(); }, 0, -9); c.restore(); }
    for (const d of [-1, 1]) P(c, '#f0a33c', c => { ell(c, d * 20 - 9, -3, 7, 6); ell(c, d * 20 + 7, -3, 7, 6); }, 3);
    P(c, '#7a4d3e', c => poly(c, [-52, -118, -62, -166, -20, -142])); P(c, '#7a4d3e', c => poly(c, [52, -118, 62, -166, 20, -142]));
    PS(c, '#a06b4f', '#74463b', c => { c.moveTo(0, -150); c.bezierCurveTo(82, -152, 80, -6, 0, -5); c.bezierCurveTo(-80, -6, -82, -152, 0, -150); c.closePath(); }, 7, -6);
    P(c, '#f7dfb8', c => { c.moveTo(0, -78); c.bezierCurveTo(50, -80, 42, -14, 0, -14); c.bezierCurveTo(-42, -14, -50, -80, 0, -78); c.closePath(); }, 0);
    c.strokeStyle = '#d6ab7a'; c.lineWidth = 3.4; c.lineCap = 'round'; for (const [x, y] of [[-15, -58], [15, -58], [0, -46], [-15, -34], [15, -34]]) { c.beginPath(); c.arc(x, y, 6, .2, Math.PI - .2); c.stroke(); }
    for (const d of [-1, 1]) {
      P(c, '#fff8e8', c => ell(c, d * 26, -106, 26));
      c.strokeStyle = c.fillStyle = OL; c.lineWidth = 5; c.beginPath();
      if (mood === 'happy') { c.arc(d * 26, -101, 11, Math.PI * 1.08, Math.PI * 1.92); c.stroke(); }
      else if (mood === 'sleep') { c.arc(d * 26, -108, 11, Math.PI * .08, Math.PI * .92); c.stroke(); }
      else { c.arc(d * 24, -104, 10.5, 0, TAU); c.fill(); c.fillStyle = '#fff'; c.beginPath(); c.arc(d * 24 + 4, -108, 4, 0, TAU); c.fill(); }
      if (mood === 'grumpy') P(c, '#7a4d3e', c => { c.moveTo(d * 4, -114); c.lineTo(d * 54, -136); c.lineTo(d * 52, -122); c.closePath(); }, 3.4);
    }
    c.strokeStyle = '#e8b53e'; c.lineWidth = 3; for (const d of [-1, 1]) { c.beginPath(); c.arc(d * 26, -106, 29, 0, TAU); c.stroke(); }
    P(c, '#ffb03a', c => { c.moveTo(-10, -96); c.quadraticCurveTo(0, -104, 10, -96); c.quadraticCurveTo(6, -82, 0, -76); c.quadraticCurveTo(-6, -82, -10, -96); c.closePath(); }, 3.2);
    c.fillStyle = 'rgba(255,110,110,.5)'; for (const d of [-1, 1]) { c.beginPath(); c.ellipse(d * 50, -82, 9, 5.5, 0, 0, TAU); c.fill(); }
    P(c, '#d4495e', c => { c.moveTo(0, -66); c.lineTo(-18, -75); c.lineTo(-18, -57); c.lineTo(0, -66); c.lineTo(18, -75); c.lineTo(18, -57); c.closePath(); }, 3.2);
    LW = 3.4;
  },
  bossClock(c, t, mood) {
    const j = mood === 'grumpy' ? sin(t * 46) * 2.4 : 0; LW = 4.4; c.save(); c.translate(j, sin(t * 3) * 2);
    for (const d of [-1, 1]) {
      P(c, '#8e2f52', c => rr(c, d * 36 - 9, -22, 18, 24, 7));
      at(c, d * 42, -152, 1, c => { PS(c, '#ffd24a', '#dd9427', c => { c.moveTo(-28, 10); c.arc(0, 10, 28, Math.PI, 0); c.closePath(); }, 7, -5); P(c, '#ffd24a', c => ell(c, 0, -21, 5), 3.4); }, d * .55 + (mood === 'grumpy' ? sin(t * 46) * .06 : 0));
      at(c, d * 74, -76, 1, c => { P(c, '#fffaf0', c => ell(c, 0, 0, 12), 3.6); }, 0);
    }
    P(c, '#8e2f52', c => rr(c, -5, -176, 10, 26, 4)); P(c, '#8e2f52', c => ell(c, 0, -176, 11, 9));
    PS(c, '#e8506c', '#a92f55', c => ell(c, 0, -80, 71), 8, -7); P(c, '#fff8e6', c => ell(c, 0, -80, 55));
    c.fillStyle = '#c9a77c'; for (let i = 0; i < 12; i++) { const a = i * TAU / 12, r = i % 3 ? 2.6 : 4.6; c.beginPath(); c.arc(cos(a) * 46, -80 + sin(a) * 46, r, 0, TAU); c.fill(); }
    // 수염처럼 생긴 시곗바늘
    const h = mood === 'grumpy' ? sin(t * 8) * .18 : .35;
    for (const d of [-1, 1]) at(c, 0, -66, 1, c => P(c, '#3a2852', c => { c.moveTo(0, -4); c.quadraticCurveTo(20, -10, 34, -1); c.quadraticCurveTo(18, 6, 0, 5); c.closePath(); }, 2.4), d > 0 ? h : Math.PI - h);
    c.save(); c.translate(0, -92); c.scale(1.9, 1.9); face(c, 0, 0, 1, mood === 'happy' ? 'happy' : mood, { t, my: 17, gap: 13 }); c.restore();
    if (mood === 'sleep') P(c, '#5d78d6', c => { c.moveTo(-46, -128); c.quadraticCurveTo(-10, -196, 52, -186); c.quadraticCurveTo(66, -178, 70, -160); c.quadraticCurveTo(48, -168, 46, -128); c.quadraticCurveTo(0, -146, -46, -128); });
    if (mood === 'sleep') P(c, '#fffaf0', c => ell(c, 71, -154, 10));
    c.restore(); LW = 3.4;
  },

  /* 날아다니는 그랜드 피아노 (피버) */
  piano(c, t, o = {}) {
    const f = sin(t * 12), up = o.wings !== 0;
    if (up) for (const d of [0, 1]) { c.save(); c.translate(-8 + d * 14, -34); c.rotate(-.9 - f * .4 + d * .25); P(c, d ? '#a27be0' : '#7d58b8', c => { c.moveTo(-9, 0); c.quadraticCurveTo(-2, -40, 34, -54); c.quadraticCurveTo(31, -38, 38, -29); c.quadraticCurveTo(26, -28, 26, -15); c.quadraticCurveTo(14, -16, 9, 2); c.closePath(); }); c.restore(); }
    for (const x of [-52, 6, 52]) { P(c, '#3a2852', c => poly(c, [x - 5, -12, x + 5, -12, x + 3, 8, x - 3, 8])); P(c, '#ffd24a', c => ell(c, x, 10, 4), 2.6); }
    P(c, '#54387e', c => { c.moveTo(-66, -40); c.quadraticCurveTo(-60, -92, -8, -88); c.quadraticCurveTo(22, -84, 40, -44); c.closePath(); });
    c.strokeStyle = '#ffd24a'; c.lineWidth = 2; for (let i = 0; i < 6; i++) { c.beginPath(); c.moveTo(-52 + i * 13, -43); c.lineTo(-44 + i * 11, -66 - (i < 4 ? i * 4 : 18 - i * 3)); c.stroke(); }
    PS(c, '#6b4a9c', '#442c69', c => { c.moveTo(-72, -40); c.lineTo(64, -40); c.lineTo(68, -14); c.quadraticCurveTo(20, -4, -58, -10); c.quadraticCurveTo(-76, -14, -72, -40); c.closePath(); }, 0, -9);
    P(c, '#6b4a9c', c => rr(c, 48, -34, 38, 14, 4));
    P(c, '#fffaf0', c => rr(c, 50, -42, 38, 10, 3), 2.6);
    for (let i = 0; i < 6; i++) { c.fillStyle = NOTE_COLORS[[0, 2, 4, 5, 7, 9][i]]; if ((t * 9 | 0) % 6 === i || o.play) c.fillRect(52 + i * 6, -40.5, 5, 7); c.fillStyle = OL; c.fillRect(56.5 + i * 6, -41, 1.4, 9); if (i !== 2) c.fillRect(55 + i * 6, -41, 3.6, 5); }
  },
};
function rose(c, x, y, s) {
  at(c, x, y, s, c => { P(c, '#ff7f9a', c => ell(c, 0, 0, 8.5), 2.4); c.strokeStyle = '#c93a5c'; c.lineWidth = 2; c.beginPath(); c.arc(0, 0, 4.4, .4, 4.6); c.stroke(); c.beginPath(); c.arc(1, 0, 1.6, 0, 3.6); c.stroke(); });
}

/* 색깔 음표는 많이 나오므로 미리 그려 둔다 */
const NoteSprite = (() => {
  const cache = {}, R = 2.2;
  return (pc, big) => {
    const key = pc + (big ? 'b' : '');
    if (cache[key]) return cache[key];
    const k = document.createElement('canvas'), W = 60, H = 72; k.width = W * R; k.height = H * R;
    const c = k.getContext('2d'); c.scale(R, R); c.translate(26, 50);
    const col = NOTE_COLORS[pc];
    P(c, col, c => { c.moveTo(10, -4); c.lineTo(10, -39); c.quadraticCurveTo(14, -29, 25, -25); c.quadraticCurveTo(28, -17, 23, -10); c.quadraticCurveTo(23, -19, 15.5, -21); c.lineTo(15.5, 0); c.closePath(); }, 3.4);
    PS(c, col, 'rgba(60,20,80,.32)', c => ell(c, 0, 0, 17, 14, -.25), 3, -3, 3.4);
    c.fillStyle = 'rgba(255,255,255,.75)'; c.beginPath(); c.ellipse(-5, -7, 5, 2.6, -.5, 0, TAU); c.fill();
    c.fillStyle = OL; for (const x of [-5, 5]) { c.beginPath(); c.ellipse(x, 0, 2.1, 2.9, 0, 0, TAU); c.fill(); }
    c.strokeStyle = OL; c.lineWidth = 2; c.lineCap = 'round'; c.beginPath(); c.arc(0, 2.5, 2.8, .2, Math.PI - .2); c.stroke();
    k.ox = 26; k.oy = 50; k.w = W; k.h = H;
    return cache[key] = k;
  };
})();
function drawNote(c, x, y, pc, s = 1, r = 0) {
  const k = NoteSprite(pc); c.save(); c.translate(x, y); if (r) c.rotate(r); c.scale(s, s); c.drawImage(k, -k.ox, -k.oy, k.w, k.h); c.restore();
}

/* 높은음자리표 */
function clef(c, x, y, s, fill = '#ffd24a') {
  at(c, x, y, s, c => {
    const p = c => { c.moveTo(-6, 20); c.bezierCurveTo(-14, 25, -8, 33, 0, 29); c.bezierCurveTo(8, 25, 0, 6, -3, -14); c.bezierCurveTo(-5, -28, 2, -38, 6, -34); c.bezierCurveTo(12, -26, -14, -10, -14, 4); c.bezierCurveTo(-14, 19, 13, 19, 13, 5); c.bezierCurveTo(13, -7, -5, -6, -4, 4); c.bezierCurveTo(-3, 9, 1, 10, 4, 8); };
    c.lineCap = c.lineJoin = 'round';
    c.beginPath(); p(c); c.strokeStyle = OL; c.lineWidth = 11; c.stroke();
    c.beginPath(); p(c); c.strokeStyle = fill; c.lineWidth = 5.6; c.stroke();
    c.beginPath(); p(c); c.strokeStyle = 'rgba(255,255,255,.55)'; c.lineWidth = 1.6; c.stroke();
  });
}
/* 토마토 주스 */
function juice(c, x, y, s = 1) {
  at(c, x, y, s, c => {
    c.strokeStyle = OL; c.lineWidth = 6.5; c.lineCap = 'round'; c.beginPath(); c.moveTo(3, -12); c.lineTo(10, -32); c.lineTo(18, -34); c.stroke(); c.strokeStyle = '#fff'; c.lineWidth = 2.6; c.stroke();
    PS(c, '#ff5a4e', '#c9323c', c => poly(c, [-15, -14, 15, -14, 11, 18, -11, 18]), 4, -3);
    c.fillStyle = 'rgba(255,255,255,.4)'; c.fillRect(-10, -9, 4, 22);
    P(c, '#fff', c => rr(c, -17, -18, 34, 7, 3), 3); heart(c, 2, 2, .62, '#fff', 0);
  });
}
/* 작은북 점프대 */
function drum(c, x, y, sq, t) {
  c.save(); c.translate(x, y); c.scale(1 + sq * .16, 1 - sq * .4);
  PS(c, '#ef5a5f', '#b8354d', c => { c.moveTo(-31, -30); c.lineTo(-31, -4); c.quadraticCurveTo(0, 7, 31, -4); c.lineTo(31, -30); c.closePath(); }, 7, 0);
  c.strokeStyle = '#ffe9a8'; c.lineWidth = 3; c.beginPath(); for (let i = 0; i <= 6; i++) c[i ? 'lineTo' : 'moveTo'](-30 + i * 10, i % 2 ? -3 : -24); c.stroke();
  P(c, '#ffd24a', c => { c.moveTo(-33, -30); c.quadraticCurveTo(0, -20, 33, -30); c.lineTo(33, -24); c.quadraticCurveTo(0, -13, -33, -24); c.closePath(); }, 2.8);
  P(c, '#fff8ea', c => ell(c, 0, -31, 33, 9)); c.restore();
  const b = (t * 1.6) % 1; c.globalAlpha = 1 - b; c.strokeStyle = '#fff'; c.lineWidth = 4; c.lineCap = c.lineJoin = 'round';
  c.beginPath(); c.moveTo(x - 10, y - 52 - b * 14); c.lineTo(x, y - 62 - b * 14); c.lineTo(x + 10, y - 52 - b * 14); c.stroke(); c.globalAlpha = 1;
}
