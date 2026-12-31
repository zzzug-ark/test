'use strict';
/* 배경: 멀리 있는 것부터 가까운 것까지 여러 겹을 미리 그려 두고 다른 속도로 움직입니다. */

const H = 540, GY = 430;                   // 화면 높이, 건반 윗면 높이
const Scenes = (() => {
  let Q = 1.5, cur = -1, layers = [];
  const rng = s => () => (s = (s * 16807) % 2147483647) / 2147483647;
  const layer = (w, par, draw) => {
    const k = document.createElement('canvas'); k.width = w * Q; k.height = H * Q;
    const c = k.getContext('2d'); c.scale(Q, Q); c.lineCap = c.lineJoin = 'round';
    draw(c, w); return { k, w, par };
  };
  const F = (c, col, fn) => { c.beginPath(); fn(c); c.fillStyle = col; c.fill(); };
  const S = (c, col, lw, fn) => { c.beginPath(); fn(c); c.strokeStyle = col; c.lineWidth = lw; c.stroke(); };
  const grad = (c, y0, y1, ...st) => { const g = c.createLinearGradient(0, y0, 0, y1); st.forEach((s, i) => g.addColorStop(i / (st.length - 1), s)); return g; };
  // 이어 붙여도 끊기지 않는 언덕
  const hills = (c, w, y, a, n, col, ph = 0) => F(c, col, c => { c.moveTo(0, H); for (let x = 0; x <= w; x += 10) c.lineTo(x, y + sin(x / w * TAU * n + ph) * a + sin(x / w * TAU * (n * 2 + 1) + ph * 2) * a * .35); c.lineTo(w, H); });

  /* ---------- 1막: 달빛 호박밭 ---------- */
  function house(c, x, y, s, wall, roof, lit) {
    at(c, x, y, s, c => {
      F(c, wall, c => poly(c, [-30, 0, -34, -52, 34, -56, 31, 0]));
      F(c, 'rgba(30,30,80,.18)', c => poly(c, [-30, 0, -34, -52, -12, -53, -10, 0]));
      F(c, roof, c => { c.moveTo(-46, -48); c.quadraticCurveTo(-12, -70, 4, -112); c.quadraticCurveTo(14, -72, 47, -52); c.closePath(); });
      F(c, 'rgba(255,255,255,.12)', c => { c.moveTo(4, -112); c.quadraticCurveTo(14, -72, 47, -52); c.lineTo(20, -51); c.quadraticCurveTo(8, -74, 4, -112); });
      F(c, roof, c => c.rect(20, -98, 10, 26));
      for (const [wx, wy, r] of [[-14, -32, 9], [14, -34, 9], [3, -74, 6.5]]) { F(c, lit, c => rr(c, wx - r, wy - r, r * 2, r * 2.1, [r, r, 3, 3])); S(c, wall, 2.2, c => { c.moveTo(wx, wy - r); c.lineTo(wx, wy + r); c.moveTo(wx - r, wy + 1); c.lineTo(wx + r, wy + 1); }); }
      F(c, roof, c => rr(c, -4, -18, 13, 18, [7, 7, 0, 0]));
    });
  }
  function tree(c, x, y, s, a, b) {
    at(c, x, y, s, c => { F(c, b, c => rr(c, -5, -30, 10, 32, 3)); for (const [ty, r] of [[-26, 30], [-54, 24], [-79, 17]]) { F(c, a, c => { c.moveTo(-r, ty); c.quadraticCurveTo(-r * .3, ty - 12, 0, ty - r * 1.5); c.quadraticCurveTo(r * .3, ty - 12, r, ty); c.quadraticCurveTo(0, ty + 11, -r, ty); }); F(c, 'rgba(255,255,255,.1)', c => { c.moveTo(0, ty - r * 1.5); c.quadraticCurveTo(r * .3, ty - 12, r, ty); c.quadraticCurveTo(r * .5, ty + 6, r * .3, ty + 4); c.quadraticCurveTo(r * .2, ty - 16, 0, ty - r * 1.5); }); } });
  }
  function stage0() {
    const r = rng(7);
    return [
      layer(1500, .06, (c, w) => {
        hills(c, w, 330, 26, 2, '#7f9cc9', 1);
        at(c, 420, 318, 1.15, c => {                                   // 저 멀리 도레의 성
          const k = '#6b87b8';
          for (const [x, h, wd] of [[-62, 92, 30], [-24, 130, 36], [22, 104, 34], [60, 78, 28]]) { F(c, k, c => c.rect(x - wd / 2, -h, wd, h + 30)); F(c, '#5c76a8', c => { c.moveTo(x - wd / 2 - 7, -h + 2); c.quadraticCurveTo(x - 3, -h - 14, x, -h - 54); c.quadraticCurveTo(x + 3, -h - 14, x + wd / 2 + 7, -h + 2); }); F(c, '#ffe9a6', c => rr(c, x - 5, -h + 18, 10, 15, [5, 5, 1, 1])); }
          F(c, k, c => c.rect(-80, -52, 158, 90)); for (let i = 0; i < 9; i++) F(c, k, c => c.rect(-80 + i * 18.5, -61, 10, 12));
          for (const x of [-44, 0, 40]) F(c, '#ffe9a6', c => rr(c, x - 6, -36, 12, 18, [6, 6, 1, 1]));
        });
        for (let i = 0; i < 16; i++) tree(c, r() * w * .94 + 40, 352 + r() * 20, .42 + r() * .2, '#6f90bd', '#5c76a8');
      }),
      layer(1700, .2, (c, w) => {
        hills(c, w, 372, 20, 3, '#5181a0', 2);
        const wl = ['#8aa6c4', '#a395bd', '#7fa8b4'], rf = ['#44608f', '#6a4d86', '#3b6b80'];
        [120, 330, 640, 860, 1130, 1420, 1590].forEach((x, i) => house(c, x, 392 + (i % 3) * 5, .78 + (i % 3) * .14, wl[i % 3], rf[(i + 1) % 3], '#ffe59a'));
        for (let i = 0; i < 13; i++) tree(c, 40 + i * 129 + r() * 40, 398, .6 + r() * .35, '#457a8e', '#375f78');
        hills(c, w, 402, 8, 4, '#457a8e', 0);
      }),
      layer(1400, .5, (c, w) => {
        hills(c, w, 416, 6, 3, '#37677a', 1);
        const k = '#44778a', dk = '#2f5a6d';
        for (let x = 0; x < w; x += 35) { if ((x / 350 | 0) % 2) continue; F(c, k, c => { c.moveTo(x + 4, 432); c.lineTo(x + 4, 388); c.lineTo(x + 12, 378); c.lineTo(x + 20, 388); c.lineTo(x + 20, 432); }); F(c, k, c => c.rect(x, 398, 35, 7)); }
        for (const x of [430, 520, 1120, 1265]) at(c, x, 430, 1, c => { F(c, '#5b8c9c', c => rr(c, -20, -48, 40, 52, [20, 20, 0, 0])); F(c, dk, c => { ell(c, -7, -28, 2.6, 3.4); ell(c, 7, -28, 2.6, 3.4); }); S(c, dk, 2.6, c => c.arc(0, -21, 4, .2, Math.PI - .2)); });
        for (const [x, s] of [[470, .8], [590, 1.1], [650, .7], [1180, 1], [1330, .75]]) at(c, x, 430, s, c => { F(c, '#d98a55', c => { ell(c, -13, -16, 14, 17); ell(c, 13, -16, 14, 17); }); F(c, '#e79a60', c => ell(c, 0, -17, 14, 18)); F(c, dk, c => rr(c, -3, -42, 7, 11, 3)); });
        for (const [x, s] of [[385, 1], [410, .7], [1075, .9]]) at(c, x, 430, s, c => { F(c, '#cfe0dd', c => rr(c, -5, -20, 10, 22, 4)); F(c, '#c9677d', c => { c.moveTo(-19, -18); c.quadraticCurveTo(-15, -42, 0, -42); c.quadraticCurveTo(15, -42, 19, -18); c.quadraticCurveTo(0, -12, -19, -18); }); F(c, '#f3dfe0', c => { ell(c, -7, -28, 3.4); ell(c, 6, -32, 2.8); ell(c, 9, -22, 2.6); }); });
        for (let i = 0; i < 46; i++) { const x = r() * w; S(c, k, 3, c => { c.moveTo(x, 432); c.quadraticCurveTo(x + 2, 420, x + 5 + r() * 5, 414); c.moveTo(x, 432); c.quadraticCurveTo(x - 2, 422, x - 6, 418); }); }
      }),
    ];
  }

  /* ---------- 2막: 쉿! 유령 도서관 ---------- */
  const BOOKS = ['#c9705f', '#d9a05b', '#6f9a8d', '#8a6a9e', '#c98a7a', '#5f82a0', '#b9546a'];
  function shelf(c, x, y, w, h, rows, r, wood, dark, dim) {
    F(c, wood, c => rr(c, x - 9, y - 12, w + 18, h + 12, [12, 12, 0, 0])); F(c, dark, c => c.rect(x, y, w, h));
    const rh = h / rows;
    for (let i = 0; i < rows; i++) {
      let bx = x + 4; const by = y + rh * (i + 1) - 7;
      while (bx < x + w - 16) {
        if (r() < .1) { bx += 14; continue; }
        const bw = 9 + r() * 9, bh = rh * (.55 + r() * .28), k = BOOKS[r() * 7 | 0];
        c.save(); c.translate(bx, by); if (r() < .1) { c.translate(4, 0); c.rotate(-.16); }
        F(c, k, c => rr(c, 0, -bh, bw, bh, 2)); F(c, 'rgba(255,240,200,.5)', c => { c.rect(1.5, -bh + 6, bw - 3, 2.5); c.rect(1.5, -bh + 11, bw - 3, 1.5); }); F(c, 'rgba(50,10,40,.2)', c => c.rect(0, -bh, 3, bh)); c.restore();
        bx += bw + 1.5;
      }
      F(c, wood, c => c.rect(x, by, w, 7)); F(c, 'rgba(0,0,0,.18)', c => c.rect(x, by + 7, w, 4));
    }
    if (dim) F(c, dim, c => rr(c, x - 9, y - 12, w + 18, h + 12, [12, 12, 0, 0]));
  }
  function stage1() {
    const r = rng(31);
    return [
      layer(1440, .08, (c, w) => {
        c.fillStyle = grad(c, 0, 430, '#8d4a5e', '#b4646a', '#c97f70'); c.fillRect(0, 0, w, H);
        for (let x = 0; x < w; x += 80) { F(c, 'rgba(255,220,190,.07)', c => c.rect(x, 0, 40, 430)); }
        for (let i = 0; i < 40; i++) { const x = (i % 18) * 80 + (i / 18 | 0) * 40 + 20, y = 40 + (i / 18 | 0) * 118; at(c, x, y, .62, c => { F(c, 'rgba(255,225,190,.16)', c => { ell(c, 0, 0, 9, 7, -.3); c.rect(6, -30, 3.5, 30); }); F(c, 'rgba(255,225,190,.16)', c => { c.moveTo(6, -30); c.quadraticCurveTo(12, -20, 20, -18); c.lineTo(20, -12); c.quadraticCurveTo(10, -14, 6, -20); }); }); }
        for (const x of [180, 660, 1140]) {                            // 달이 보이는 창문
          F(c, '#6b3550', c => rr(c, x - 74, 48, 148, 262, [74, 74, 6, 6]));
          c.save(); c.beginPath(); rr(c, x - 62, 60, 124, 240, [62, 62, 2, 2]); c.clip();
          c.fillStyle = grad(c, 60, 300, '#33477f', '#6a86bd', '#e9b9a8'); c.fillRect(x - 62, 60, 124, 240);
          F(c, 'rgba(255,240,200,.25)', c => ell(c, x + 14, 130, 48)); F(c, '#fff3cf', c => ell(c, x + 14, 130, 33)); F(c, 'rgba(230,190,150,.35)', c => { ell(c, x + 3, 122, 6); ell(c, x + 24, 142, 8); });
          for (let i = 0; i < 9; i++) F(c, '#fff', c => ell(c, x - 56 + r() * 110, 68 + r() * 130, 1.6));
          F(c, 'rgba(255,255,255,.75)', c => { ell(c, x - 36, 214, 26, 11); ell(c, x - 14, 208, 20, 12); }); c.restore();
          S(c, '#6b3550', 7, c => { c.moveTo(x, 60); c.lineTo(x, 300); c.moveTo(x - 62, 172); c.lineTo(x + 62, 172); });
          for (const d of [-1, 1]) F(c, '#d9565f', c => { c.moveTo(x + d * 88, 34); c.lineTo(x + d * 30, 34); c.quadraticCurveTo(x + d * 42, 150, x + d * 78, 214); c.quadraticCurveTo(x + d * 74, 270, x + d * 86, 326); c.lineTo(x + d * 98, 326); c.closePath(); });
          F(c, '#ffd27a', c => rr(c, x - 98, 26, 196, 10, 5));
        }
        F(c, '#8c4a58', c => c.rect(0, 340, w, 100)); F(c, '#a55c62', c => c.rect(0, 334, w, 9));
      }),
      layer(1500, .24, (c, w) => {
        const wd = '#8a5248', dk = '#5c3340';
        for (const [x, bw, h, n] of [[30, 220, 290, 5], [300, 150, 200, 4], [560, 250, 320, 6], [900, 170, 230, 4], [1180, 230, 300, 5]]) shelf(c, x, 432 - h, bw, h, n, r, wd, dk, 'rgba(158,78,92,.42)');
        for (const x of [250, 1110]) { S(c, '#c98f62', 7, c => { c.moveTo(x, 432); c.lineTo(x - 42, 130); c.moveTo(x + 40, 432); c.lineTo(x - 6, 130); }); S(c, '#c98f62', 5, c => { for (let i = 0; i < 9; i++) { c.moveTo(x - 5 - i * 4.3, 402 - i * 31); c.lineTo(x + 35 - i * 4.7, 402 - i * 31); } }); }
        for (const x of [480, 860, 1450]) at(c, x, 0, 1, c => { S(c, '#6b3550', 4, c => { c.moveTo(0, 0); c.lineTo(0, 70); }); F(c, 'rgba(255,214,120,.16)', c => ell(c, 0, 92, 62)); F(c, '#ffd98a', c => rr(c, -15, 74, 30, 36, 12)); F(c, '#fff3cf', c => ell(c, 0, 94, 7, 11)); F(c, '#6b3550', c => { rr(c, -19, 67, 38, 9, 4); rr(c, -13, 108, 26, 7, 3); }); });
      }),
      layer(1500, .5, (c, w) => {
        const k = '#6e3b4c', l = '#86505a';
        F(c, k, c => c.rect(0, 414, w, 30));
        for (const x of [180, 900]) { F(c, l, c => rr(c, x - 92, 356, 184, 12, 4)); F(c, k, c => { c.rect(x - 80, 368, 14, 60); c.rect(x + 66, 368, 14, 60); }); let y = 356; for (const [bw, h, q] of [[66, 14, 0], [54, 12, 2], [60, 13, 5]]) { F(c, BOOKS[q], c => rr(c, x - 70 + (q % 3) * 3, y - h, bw, h, 3)); y -= h; } at(c, x + 44, 356, 1, c => { F(c, '#6e3b4c', c => { rr(c, -14, -5, 28, 5, 2); c.rect(-2.5, -34, 5, 30); }); F(c, 'rgba(255,220,130,.22)', c => ell(c, 0, -34, 46)); F(c, '#8fd0a8', c => { c.moveTo(-26, -32); c.quadraticCurveTo(-20, -56, 0, -56); c.quadraticCurveTo(20, -56, 26, -32); c.closePath(); }); }); }
        for (const x of [560, 1300]) at(c, x, 428, 1, c => { F(c, k, c => { c.rect(-3, -34, 6, 34); rr(c, -22, -6, 44, 8, 3); }); F(c, '#6f9fae', c => ell(c, 0, -62, 31)); F(c, '#9cc58c', c => { ell(c, -11, -70, 12, 9, .4); ell(c, 12, -54, 11, 8, -.5); }); S(c, '#d9a05b', 5, c => c.arc(0, -62, 37, -1.2, 1.9)); });
        for (const [x, n] of [[420, 5], [700, 3], [1130, 6]]) { let y = 416; for (let i = 0; i < n; i++) { const bw = 52 + r() * 22; F(c, BOOKS[(i * 3 + n) % 7], c => rr(c, x - bw / 2 + r() * 8, y - 13, bw, 13, 3)); F(c, '#f3dfc0', c => c.rect(x - bw / 2 + 12, y - 10, bw - 18, 7)); y -= 13; } }
      }),
    ];
  }

  /* ---------- 3막: 째깍째깍 시계탑 ---------- */
  const gear = (c, x, y, R, n, col, hole) => { F(c, col, c => { for (let i = 0; i < n * 4; i++) { const a = i * TAU / (n * 4), q = i % 4 < 2 ? R : R * .84; c[i ? 'lineTo' : 'moveTo'](x + cos(a) * q, y + sin(a) * q); } c.closePath(); }); F(c, hole, c => ell(c, x, y, R * .55)); F(c, col, c => { for (let i = 0; i < 3; i++) { const a = i * TAU / 3 + .3; c.moveTo(x + cos(a - .14) * R * .6, y + sin(a - .14) * R * .6); c.lineTo(x + cos(a + .14) * R * .6, y + sin(a + .14) * R * .6); c.lineTo(x + cos(a + Math.PI + .5) * R * .16, y + sin(a + Math.PI + .5) * R * .16); c.lineTo(x + cos(a + Math.PI - .5) * R * .16, y + sin(a + Math.PI - .5) * R * .16); } ell(c, x, y, R * .2); }); };
  const dial = (c, x, y, R, rim, fc, ink) => { F(c, rim, c => ell(c, x, y, R)); F(c, fc, c => ell(c, x, y, R * .84)); for (let i = 0; i < 12; i++) { const a = i * TAU / 12; S(c, ink, i % 3 ? 2 : 4, c => { c.moveTo(x + cos(a) * R * .66, y + sin(a) * R * .66); c.lineTo(x + cos(a) * R * .75, y + sin(a) * R * .75); }); } S(c, ink, R * .07, c => { c.moveTo(x - R * .1, y + R * .1); c.lineTo(x + R * .34, y - R * .38); c.moveTo(x, y); c.lineTo(x - R * .38, y - R * .2); }); F(c, ink, c => ell(c, x, y, R * .07)); };
  const puff = (c, x, y, s, col) => F(c, col, c => { ell(c, x - 42 * s, y, 32 * s, 20 * s); ell(c, x, y - 14 * s, 42 * s, 32 * s); ell(c, x + 44 * s, y, 34 * s, 22 * s); c.rect(x - 50 * s, y, 100 * s, 20 * s); });
  function stage2() {
    const r = rng(77);
    return [
      layer(1500, .05, (c, w) => { for (let i = 0; i < 11; i++) puff(c, 90 + i * 128 + r() * 40, 330 + r() * 70, .8 + r() * .7, 'rgba(255,235,240,.35)'); hills(c, w, 402, 10, 5, 'rgba(255,240,245,.4)', 1); }),
      layer(1600, .16, (c, w) => {
        for (const [x, h, wd] of [[170, 300, 92], [560, 220, 76], [880, 330, 104], [1290, 250, 84]]) {
          const k = '#8c85bd', d = '#7771ab';
          F(c, k, c => c.rect(x - wd / 2, 440 - h, wd, h)); F(c, d, c => c.rect(x - wd / 2, 440 - h, wd * .3, h));
          F(c, '#655c9c', c => { c.moveTo(x - wd / 2 - 14, 442 - h); c.quadraticCurveTo(x - 6, 420 - h, x, 340 - h); c.quadraticCurveTo(x + 6, 420 - h, x + wd / 2 + 14, 442 - h); }); F(c, d, c => c.rect(x - wd / 2 - 8, 440 - h, wd + 16, 9));
          dial(c, x, 440 - h + wd * .56, wd * .4, '#655c9c', '#fff2d4', '#655c9c');
          for (let i = 0; i < 3; i++) F(c, '#ffe7a0', c => rr(c, x - 7, 440 - h + wd * 1.15 + i * 44, 14, 22, [7, 7, 1, 1]));
        }
        for (let i = 0; i < 9; i++) puff(c, 60 + i * 180 + r() * 30, 420, .9 + r() * .4, 'rgba(255,240,245,.55)');
      }),
      layer(1500, .42, (c, w) => {
        const k = '#6d64a3', d = '#5a5190';
        gear(c, 200, 392, 78, 11, k, d); gear(c, 318, 420, 52, 8, d, k); gear(c, 760, 404, 92, 12, k, d); gear(c, 902, 424, 58, 9, d, k); gear(c, 1230, 396, 72, 10, k, d);
        F(c, d, c => c.rect(0, 410, w, 40)); for (let x = 0; x < w; x += 50) F(c, d, c => rr(c, x + 6, 398, 30, 18, 3));
        for (const x of [480, 1060, 1400]) { S(c, d, 7, c => { c.moveTo(x, 420); c.lineTo(x, 318); }); S(c, d, 5, c => { c.moveTo(x, 330); c.quadraticCurveTo(x + 24, 316, x + 26, 336); }); F(c, 'rgba(255,225,140,.25)', c => ell(c, x + 26, 352, 34)); F(c, '#ffe08a', c => rr(c, x + 16, 338, 20, 26, 8)); }
      }),
    ];
  }

  /* 하늘은 진행에 따라 색이 변한다 (3막은 새벽이 다가온다) */
  const mix = (a, b, t) => { const p = s => [1, 3, 5].map(i => parseInt(s.substr(i, 2), 16)), x = p(a), y = p(b); return `rgb(${x.map((v, i) => Math.round(lerp(v, y[i], t)))})`; };
  const SKY = [['#26376f', '#5273b0', '#a9b4d6', '#f6c3ab'], null, ['#2c2f6e', '#5d5aa6', '#a78cc4', '#e7b0c4']];
  const DAWN = ['#6f8fd8', '#c79fd2', '#ffb7a6', '#ffe0a0'];
  const stars = (() => { const r = rng(5); return Array.from({ length: 70 }, () => [r(), r() * 280, .7 + r() * 1.5, r() * 6]); })();

  function moon(c, x, y, R, wake, t) {     // 처음엔 졸다가 음악을 들으면 깨어난다
    for (const [k, a] of [[1.75, .10], [1.38, .16]]) { c.fillStyle = `rgba(255,240,196,${a * (.6 + wake * .7)})`; c.beginPath(); c.arc(x, y, R * k, 0, TAU); c.fill(); }
    c.save(); c.beginPath(); c.arc(x, y, R, 0, TAU); c.fillStyle = '#e9c9a4'; c.fill(); c.clip();
    c.fillStyle = '#fff1cb'; c.beginPath(); c.arc(x + R * .1, y - R * .1, R, 0, TAU); c.fill();
    c.fillStyle = 'rgba(224,180,140,.38)'; for (const [a, b, q] of [[-.5, -.42, .16], [.52, .5, .13], [.42, -.6, .1], [-.3, .62, .12]]) { c.beginPath(); c.arc(x + a * R, y + b * R, q * R, 0, TAU); c.fill(); }
    c.restore();
    face(c, x, y - R * .05, R / 27, wake > .75 ? 'happy' : wake > .3 ? 'open' : 'sleep', { t, col: '#7a4a55' });
    if (wake <= .3) zzz(c, x + R * .8, y - R * .7, t, '#fff1cb');
  }
  function zzz(c, x, y, t, col = '#fff') {
    c.strokeStyle = col; c.lineCap = c.lineJoin = 'round';
    for (let i = 0; i < 3; i++) { const q = (t * .35 + i / 3) % 1, s = 5 + q * 8; c.globalAlpha = sin(q * Math.PI); c.lineWidth = 3; c.beginPath(); const X = x + q * 34 + sin(q * 8) * 4, Y = y - q * 40; c.moveTo(X, Y); c.lineTo(X + s, Y); c.lineTo(X, Y + s); c.lineTo(X + s, Y + s); c.stroke(); }
    c.globalAlpha = 1;
  }

  function sky(c, i, W, prog, t) {
    const s = SKY[i], d = i === 2 ? clamp(prog, 0, 1) * .85 : 0;
    const g = c.createLinearGradient(0, 0, 0, GY); s.forEach((k, j) => g.addColorStop([0, .4, .75, 1][j], d ? mix(k, DAWN[j], d) : k));
    c.fillStyle = g; c.fillRect(0, 0, W, H);
    c.fillStyle = '#fff'; for (const [x, y, r, p] of stars) { c.globalAlpha = (.45 + .45 * sin(t * 1.6 + p)) * (1 - d); c.beginPath(); c.arc(x * W, y, r, 0, TAU); c.fill(); } c.globalAlpha = 1;
    if (i === 2 && d > .05) { c.fillStyle = `rgba(255,236,170,${d * .5})`; c.beginPath(); c.arc(W * .28, GY + 40, 150 + d * 70, 0, TAU); c.fill(); }
  }

  /* 음악회장. t: 시간 */
  function hall(c, W, t, tint = 0) {
    const back = ['#5d4a94', '#8a4668', '#35508e'][tint];
    c.fillStyle = back; c.fillRect(0, 0, W, H);
    F(c, 'rgba(255,240,200,.12)', c => ell(c, W / 2, 230, 330, 250)); F(c, 'rgba(255,240,200,.12)', c => ell(c, W / 2, 240, 230, 190));
    for (let i = 0; i < 16; i++) star(c, W / 2 + sin(i * 2.4) * W * .46, 60 + ((i * 53) % 190), 5 + i % 3 * 2, 'rgba(255,235,170,.6)', 0, sin(t + i) * .3);
    c.fillStyle = '#d98f5c'; c.fillRect(0, 404, W, H); c.fillStyle = '#c47a4d'; for (let i = 0; i < 6; i++) c.fillRect(0, 424 + i * 20, W, 3); c.fillStyle = '#eda86f'; c.fillRect(0, 404, W, 6);
  }
  function curtain(c, W, open, t) {       // open 0 = 닫힘, 1 = 열림
    const w = W / 2 * (1 - open * .8) + 14;
    for (const d of [0, 1]) {
      c.save(); if (d) { c.translate(W, 0); c.scale(-1, 1); }
      F(c, '#c6374c', c => { c.moveTo(0, 0); c.lineTo(w, 0); c.quadraticCurveTo(w + 8 + sin(t * 1.5) * 4, 300, w - open * 30, H); c.lineTo(0, H); c.closePath(); });
      const n = 7; for (let i = 0; i < n; i++) { F(c, i % 2 ? 'rgba(255,150,140,.2)' : 'rgba(80,0,40,.2)', c => { const x = w * i / n, q = w / n; c.moveTo(x, 0); c.lineTo(x + q, 0); c.quadraticCurveTo(x + q + sin(t * 1.5 + i) * 3, 300, (x + q) * (1 - open * 30 / w), H); c.lineTo(x * (1 - open * 30 / w), H); c.closePath(); }); }
      c.restore();
    }
    const n = Math.ceil(W / 110), q = W / n;
    for (let i = 0; i < n; i++) { F(c, '#d94558', c => { c.moveTo(i * q, 0); c.lineTo(i * q + q, 0); c.quadraticCurveTo(i * q + q * .95, 62, i * q + q / 2, 66); c.quadraticCurveTo(i * q + q * .05, 62, i * q, 0); }); S(c, '#ffd24a', 5, c => { c.moveTo(i * q + 3, 24); c.quadraticCurveTo(i * q + q * .12, 64, i * q + q / 2, 66); c.quadraticCurveTo(i * q + q * .88, 64, i * q + q - 3, 24); }); F(c, '#ffd24a', c => ell(c, i * q, 20, 7, 9)); }
    F(c, '#a92a44', c => c.rect(0, 0, W, 14)); F(c, '#ffd24a', c => c.rect(0, 14, W, 4));
  }

  return {
    moon, zzz, hall, curtain, sky,
    set quality(q) { const n = clamp(q, 1, 1.75); if (Math.abs(n - Q) > .3) { Q = n; cur = -1; } },
    load(i) { if (cur !== i) { cur = i; layers = [stage0, stage1, stage2][i](); } },
    draw(c, i, camX, W, prog, wake, t) {
      this.load(i);
      if (i !== 1) { sky(c, i, W, prog, t); moon(c, W * .8 - (camX * .004) % 60, i === 2 ? 132 + prog * 60 : 150, 52, i === 2 ? 1 - prog * .6 : wake, t); }
      for (const l of layers) { let x = -((camX * l.par) % l.w); while (x < W) { c.drawImage(l.k, x, 0, l.w, H); x += l.w; } }
    },
  };
})();
