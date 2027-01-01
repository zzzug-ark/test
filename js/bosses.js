'use strict';
/* 노래를 망친 범인들: 새 대장 여섯과, 대장마다 다른 던지는 것들 그림 */

Object.assign(Art, {
  /* 먹구름 대장: 기분이 풀리면 하얀 뭉게구름이 된다 */
  bossCloud(c, t, mood) {
    const ok = mood === 'happy' || mood === 'sleep', f = sin(t * 2.2) * 5, base = ok ? '#ffffff' : mood === 'open' ? '#9aa0c4' : '#6d6f98', dark = ok ? '#cfd8f2' : mood === 'open' ? '#6f74a0' : '#45466e';
    LW = 4.2; c.save(); c.translate(0, f);
    for (let i = 0; i < 6; i++) { const q = (t * 1.3 + i * .37) % 1, X = -52 + i * 21; if (ok) star(c, X, -20 + sin(t * 3 + i) * 5, 6, '#ffe04a', 2); else { c.globalAlpha = 1 - q; P(c, '#7fb4ee', c => { const Y = -26 + q * 34; c.moveTo(X, Y - 9); c.quadraticCurveTo(X + 6, Y + 2, X, Y + 5); c.quadraticCurveTo(X - 6, Y + 2, X, Y - 9); }, 2.4); c.globalAlpha = 1; } }
    if (!ok) for (const d of [-1, 1]) P(c, '#ffd24a', c => poly(c, [d * 20, -148, d * 40, -186, d * 36, -164, d * 54, -168, d * 34, -132]), 3.4);     // 번개 뿔
    const body = c => { c.moveTo(-58, -32); c.bezierCurveTo(-96, -34, -98, -82, -66, -88); c.bezierCurveTo(-70, -130, -24, -146, -6, -124); c.bezierCurveTo(14, -154, 66, -140, 62, -98); c.bezierCurveTo(98, -94, 98, -38, 62, -32); c.bezierCurveTo(44, -20, 24, -22, 14, -30); c.bezierCurveTo(-6, -18, -40, -18, -58, -32); c.closePath(); };
    PS(c, base, dark, body, 7, -8);
    c.fillStyle = ok ? 'rgba(160,180,230,.3)' : 'rgba(255,255,255,.16)'; for (const [x, y, r] of [[-54, -102, 11], [30, -124, 13]]) { c.beginPath(); c.ellipse(x, y, r, r * .6, -.5, 0, TAU); c.fill(); }
    for (const d of [-1, 1]) at(c, d * 84, -58 + sin(t * 4 + d) * 5, 1, c => PS(c, base, dark, c => ell(c, 0, 0, 17, 14), 3, -4, 3.6));                 // 뭉게 주먹
    face(c, 0, -78, 1.9, mood, { t, col: OL, gap: 13 }); c.restore(); LW = 3.4;
  },

  /* 심술 도깨비: 울퉁불퉁 방망이 */
  bossGoblin(c, t, mood) {
    const b = Math.abs(sin(t * 3.4)) * 5, mad = mood === 'grumpy'; LW = 4.2; c.save(); c.translate(0, -b * .5);
    for (const d of [-1, 1]) { P(c, '#3d7f8f', c => rr(c, d * 24 - 13, -24, 26, 24, 8)); P(c, '#fff3d8', c => rr(c, d * 24 - 16, -9, 36, 13, 7), 3.4); }
    at(c, 62, -64, 1, c => { P(c, '#5aa7b0', c => ell(c, 2, 4, 15, 13));                                                                                   // 방망이
      c.rotate(mad ? -.3 + sin(t * 7) * .28 : .1 + sin(t * 3) * .1); PS(c, '#c98a4b', '#93592f', c => { c.moveTo(-6, 8); c.lineTo(-17, -76); c.quadraticCurveTo(0, -98, 17, -76); c.lineTo(6, 8); c.closePath(); }, 4, -3);
      for (const [x, y] of [[-7, -72], [7, -66], [-4, -52], [6, -42], [0, -84]]) P(c, '#ffd24a', c => ell(c, x, y, 4.6), 2.4); });
    PS(c, '#62b5bd', '#3d7f8f', c => { c.moveTo(-50, -20); c.bezierCurveTo(-66, -86, 66, -86, 50, -20); c.quadraticCurveTo(0, -8, -50, -20); c.closePath(); }, 6, -5);
    P(c, '#e0525f', c => { c.moveTo(-49, -44); c.quadraticCurveTo(0, -30, 49, -44); c.lineTo(51, -18); c.quadraticCurveTo(0, -6, -51, -18); c.closePath(); }); P(c, '#ffd24a', c => ell(c, 0, -28, 8), 3);      // 허리띠
    at(c, -60, -56, 1, c => P(c, '#62b5bd', c => ell(c, 0, 0, 15, 13)), 0);
    PS(c, '#7cc8cc', '#4a93a0', c => { c.moveTo(0, -168); c.bezierCurveTo(74, -168, 74, -68, 0, -68); c.bezierCurveTo(-74, -68, -74, -168, 0, -168); c.closePath(); }, 7, -6);
    P(c, '#2f2a4e', c => { c.moveTo(-56, -122); c.quadraticCurveTo(-66, -164, -34, -172); c.lineTo(-30, -186); c.lineTo(-12, -174); c.lineTo(2, -192); c.lineTo(14, -174); c.lineTo(34, -184); c.lineTo(36, -170); c.quadraticCurveTo(66, -162, 56, -122); c.quadraticCurveTo(44, -144, 26, -142); c.quadraticCurveTo(0, -150, -26, -142); c.quadraticCurveTo(-44, -144, -56, -122); c.closePath(); });
    P(c, '#fff0c9', c => { c.moveTo(-12, -170); c.quadraticCurveTo(-8, -202, 7, -214); c.quadraticCurveTo(14, -190, 13, -170); c.closePath(); }); c.strokeStyle = '#d3b06c'; c.lineWidth = 3; c.beginPath(); c.moveTo(-8, -182); c.lineTo(12, -184); c.moveTo(-4, -194); c.lineTo(11, -196); c.stroke();    // 뿔
    face(c, 0, -112, 2, mood, { t, gap: 13, my: 9 });
    for (const d of [-1, 1]) P(c, '#fffaf0', c => poly(c, [d * 15 - 5, -88, d * 15 + 5, -88, d * 15, mad ? -102 : -98]), 2.8);                       // 송곳니
    c.restore(); LW = 3.4;
  },

  /* 책벌레 백작: 악보를 갉아 먹는 외알 안경 신사 */
  bossWorm(c, t, mood) {
    const w = k => sin(t * 2.6 - k * .7) * 6; LW = 4.2;
    PS(c, '#b4566a', '#7f3350', c => rr(c, -74, -24, 148, 24, 7), 0, -7); P(c, '#fff3d8', c => rr(c, -68, -32, 136, 14, 4), 3.4); c.strokeStyle = '#cdb48c'; c.lineWidth = 2; for (const y of [-28, -24]) { c.beginPath(); c.moveTo(-62, y); c.lineTo(62, y); c.stroke(); }
    [[34, -44, 26], [14, -64, 27], [-4, -84, 27]].forEach(([x, y, r], k) => { PS(c, k % 2 ? '#a5d977' : '#8ccb62', '#5a9a4b', c => ell(c, x + w(k) * .5, y, r, r * .9), 5, -5); for (const d of [-1, 1]) P(c, '#f0a33c', c => ell(c, x + w(k) * .5 + d * (r - 2), y + 9, 6, 5), 2.8); });
    const X = -6 + w(3);
    at(c, X - 44, -96, 1, c => { P(c, '#fffaf0', c => { c.moveTo(-30, -22); c.lineTo(14, -28); c.lineTo(20, 18); c.quadraticCurveTo(8, 12, 4, 22); c.quadraticCurveTo(-6, 14, -12, 26); c.quadraticCurveTo(-18, 16, -26, 24); c.closePath(); }, 3.2); c.strokeStyle = '#b9a6c9'; c.lineWidth = 2; for (let i = 0; i < 4; i++) { c.beginPath(); c.moveTo(-25, -14 + i * 8); c.lineTo(12, -19 + i * 8); c.stroke(); } drawNote(c, -12, 4, 9, .5); drawNote(c, 4, -2, 0, .5); }, -.12 + sin(t * 8) * .05);   // 갉아 먹은 악보
    PS(c, '#b5e486', '#6fae55', c => ell(c, X, -122, 42, 38), 6, -5);
    for (const d of [-1, 1]) { c.strokeStyle = OL; c.lineWidth = 4; c.beginPath(); c.moveTo(X + d * 14, -154); c.quadraticCurveTo(X + d * 22, -176, X + d * 36, -178 + w(d) * .6); if (d > 0) c.stroke(); }
    P(c, '#ffd24a', c => ell(c, X + 38, -180 + w(1) * .6, 6.5), 3);
    at(c, X - 10, -156, 1, c => { P(c, '#43305f', c => rr(c, -28, -44, 50, 44, [7, 7, 2, 2])); P(c, '#d4495e', c => c.rect(-28, -15, 50, 10), 3); P(c, '#43305f', c => rr(c, -40, -6, 74, 11, 6)); }, -.14);                     // 실크해트
    face(c, X, -116, 1.7, mood, { t, gap: 12, my: 9 });
    P(c, null, c => ell(c, X + 21, -117, 15), 6); c.strokeStyle = '#ffd24a'; c.lineWidth = 3; c.beginPath(); c.arc(X + 21, -117, 15, 0, TAU); c.stroke(); c.beginPath(); c.moveTo(X + 35, -111); c.quadraticCurveTo(X + 48, -94, X + 36, -78); c.stroke();
    P(c, '#d4495e', c => { c.moveTo(X, -82); c.lineTo(X - 17, -91); c.lineTo(X - 17, -73); c.lineTo(X, -82); c.lineTo(X + 17, -91); c.lineTo(X + 17, -73); c.closePath(); }, 3.2); LW = 3.4;
  },

  /* 검은 백조: 저주가 풀리면 새하얘진다 */
  bossSwan(c, t, mood) {
    const ok = mood === 'happy' || mood === 'sleep', base = ok ? '#ffffff' : '#473b6b', dark = ok ? '#cfd6ee' : '#2b2247', f = sin(t * 2.4), fl = sin(t * 4.2); LW = 4.2; c.save(); c.translate(0, f * 3);
    c.strokeStyle = ok ? 'rgba(190,225,255,.9)' : 'rgba(150,140,220,.7)'; c.lineWidth = 4; c.lineCap = 'round'; for (const [w, y] of [[86, -2], [60, 7]]) { c.beginPath(); c.moveTo(-w, y); c.quadraticCurveTo(0, y + 9 + f * 2, w, y); c.stroke(); }
    c.save(); c.translate(30, -48); c.rotate(-.25 - fl * .16); PS(c, dark, dark, c => { c.moveTo(-22, 20); c.quadraticCurveTo(-14, -56, 54, -84); c.quadraticCurveTo(50, -62, 66, -58); c.quadraticCurveTo(56, -42, 70, -34); c.quadraticCurveTo(54, -22, 62, -8); c.quadraticCurveTo(30, 18, -22, 20); c.closePath(); }, 0, 0); c.restore();
    PS(c, base, dark, c => { c.moveTo(-58, -36); c.bezierCurveTo(-62, 2, 50, 8, 74, -22); c.quadraticCurveTo(90, -44, 96, -60); c.quadraticCurveTo(66, -54, 46, -62); c.bezierCurveTo(10, -72, -40, -66, -58, -36); c.closePath(); }, 5, -7);
    c.save(); c.translate(12, -42); c.rotate(-.1 - fl * .1); PS(c, ok ? '#f2f5ff' : '#5b4d86', dark, c => { c.moveTo(-30, 8); c.quadraticCurveTo(-26, -34, 30, -48); c.quadraticCurveTo(30, -32, 48, -32); c.quadraticCurveTo(42, -18, 54, -10); c.quadraticCurveTo(20, 22, -30, 8); c.closePath(); }, 0, -6); c.restore();
    const neck = c => { c.moveTo(-58, -28); c.bezierCurveTo(-82, -70, -20, -94, -40, -128); c.bezierCurveTo(-46, -140, -58, -138, -62, -128); c.lineTo(-26, -150); c.bezierCurveTo(6, -120, -46, -84, -22, -44); c.closePath(); };
    PS(c, base, dark, neck, 4, 0); PS(c, base, dark, c => ell(c, -44, -136, 31, 28), 5, -5);
    P(c, ok ? '#ffb03a' : '#e0455a', c => { c.moveTo(-68, -138); c.quadraticCurveTo(-96, -136, -104, -124); c.quadraticCurveTo(-88, -116, -66, -120); c.closePath(); }, 3.4); c.strokeStyle = OL; c.lineWidth = 2.6; c.beginPath(); c.moveTo(-100, -125); c.lineTo(-74, -128); c.stroke();
    P(c, '#ffd24a', c => poly(c, [-66, -158, -72, -182, -56, -170, -46, -190, -36, -171, -20, -182, -26, -157]), 3.4); c.fillStyle = '#e0455a'; c.beginPath(); c.arc(-46, -166, 3.4, 0, TAU); c.fill();
    c.save(); c.translate(-44, -138); c.scale(1.45, 1.45); const e = ok ? OL : '#fff';                                                                           // 옆얼굴이라 눈만
    for (const d of [-1, 1]) { const X = d * 8 - 2; c.strokeStyle = c.fillStyle = e; c.lineWidth = 3; c.lineCap = 'round'; c.beginPath(); if (ok) { c.arc(X, 1, 4, Math.PI * (mood === 'sleep' ? .1 : 1.08), Math.PI * (mood === 'sleep' ? .9 : 1.92)); c.stroke(); } else { c.ellipse(X, 0, 4, 5, 0, 0, TAU); c.fill(); c.fillStyle = '#e0455a'; c.beginPath(); c.arc(X - .6, .6, 2.3, 0, TAU); c.fill(); if (mood === 'grumpy') { c.strokeStyle = '#fff'; c.beginPath(); c.moveTo(X + d * 5, -10); c.lineTo(X - d * 4, -6); c.stroke(); } } }
    c.fillStyle = 'rgba(255,110,130,.55)'; c.beginPath(); c.ellipse(11, 9, 5, 3, 0, 0, TAU); c.fill(); c.restore(); c.restore(); LW = 3.4;
  },

  /* 태엽 로봇: 등에 커다란 태엽 */
  bossRobot(c, t, mood) {
    const mad = mood === 'grumpy', j = mad ? sin(t * 38) * 1.4 : 0, step = Math.round(sin(t * 5)) * 3; LW = 4.2; c.save(); c.translate(j, 0);
    at(c, 62, -74, 1, c => { P(c, '#c2c9dd', c => c.rect(-14, -5, 22, 10), 3.4); c.scale(1, cos(t * 3)); P(c, '#ffd24a', c => { ell(c, 18, -17, 15, 16); ell(c, 18, 17, 15, 16); }, 4); P(c, '#8a78bd', c => { ell(c, 18, -17, 6, 7); ell(c, 18, 17, 6, 7); }, 3); });
    for (const d of [-1, 1]) { P(c, '#8d95b5', c => c.rect(d * 24 - 8, -30, 16, 22)); P(c, '#e2694f', c => rr(c, d * 24 - 19, -13 + (d * step > 0 ? -4 : 0), 38, 15, [8, 8, 3, 3])); }
    for (const d of [-1, 1]) at(c, d * 56, -84, 1, c => { P(c, '#8d95b5', c => rr(c, -7, 0, 14, 34, 6), 3.6); P(c, '#e2694f', c => { c.arc(0, 42, 14, Math.PI * .75, Math.PI * 2.25); c.lineTo(0, 42); c.closePath(); }, 3.6); }, d * (-.35 + sin(t * 5 + d) * .3));
    PS(c, '#7fb6cf', '#4c7f9f', c => rr(c, -50, -104, 100, 78, 14), 7, -6);
    P(c, '#fff8e6', c => ell(c, 0, -64, 22), 3.6); const a = mood === 'happy' ? .9 : mood === 'open' ? 0 : -.9 + sin(t * 20) * .12; c.strokeStyle = '#6fc07a'; c.lineWidth = 5; c.beginPath(); c.arc(0, -60, 14, -Math.PI * .45, -Math.PI * .05); c.stroke(); c.strokeStyle = '#e0525f'; c.beginPath(); c.arc(0, -60, 14, -Math.PI * .95, -Math.PI * .55); c.stroke(); c.strokeStyle = OL; c.lineWidth = 4; c.beginPath(); c.moveTo(0, -58); c.lineTo(sin(a) * 14, -58 - cos(a) * 14); c.stroke();
    c.fillStyle = '#ffd24a'; for (const [x, y] of [[-40, -94], [40, -94], [-40, -36], [40, -36]]) { c.beginPath(); c.arc(x, y, 3.6, 0, TAU); c.fill(); }
    P(c, '#8d95b5', c => c.rect(-14, -114, 28, 12));
    PS(c, '#a9d3e2', '#6b9fbb', c => rr(c, -48, -176, 96, 66, 18), 7, -6); for (const d of [-1, 1]) P(c, '#e2694f', c => rr(c, d * 52 - 7, -156, 14, 26, 6), 3.6);
    P(c, '#8d95b5', c => c.rect(-3, -194, 6, 18), 3); P(c, mad && sin(t * 12) > 0 ? '#ff6b5e' : '#ffd24a', c => ell(c, 0, -198, 9), 3.6);
    P(c, '#fffaf0', c => rr(c, -38, -164, 76, 44, 13), 3.4); face(c, 0, -146, 1.55, mood, { t, gap: 12, my: 9 }); c.restore(); LW = 3.4;
  },

  /* 메트로놈 장군: 몸통이 메트로놈, 추가 똑딱똑딱 */
  bossMetro(c, t, mood) {
    const mad = mood === 'grumpy', a = sin(t * (mad ? 7.5 : 4)) * (mad ? .62 : .4); LW = 4.2;
    for (const d of [-1, 1]) P(c, '#3a2852', c => rr(c, d * 30 - 15, -14, 34, 16, [9, 9, 3, 3]));
    PS(c, '#c47a4a', '#8a4a38', c => { c.moveTo(-62, -12); c.lineTo(-34, -140); c.quadraticCurveTo(0, -152, 34, -140); c.lineTo(62, -12); c.quadraticCurveTo(0, -4, -62, -12); c.closePath(); }, 7, -5);
    P(c, '#fff0cf', c => { c.moveTo(-42, -24); c.lineTo(-24, -84); c.lineTo(24, -84); c.lineTo(42, -24); c.closePath(); }, 3.4);
    c.strokeStyle = '#c9a77c'; c.lineWidth = 2.6; for (let i = 0; i < 4; i++) { const y = -36 - i * 13; c.beginPath(); c.moveTo(-9, y); c.lineTo(9, y); c.stroke(); }
    at(c, 0, -26, 1, c => { c.strokeStyle = OL; c.lineWidth = 9; c.lineCap = 'round'; c.beginPath(); c.moveTo(0, 0); c.lineTo(0, -60); c.stroke(); c.strokeStyle = '#d7dcec'; c.lineWidth = 4; c.stroke(); P(c, '#ffd24a', c => poly(c, [-13, -52, 13, -52, 8, -32, -8, -32]), 3.4); }, a);
    P(c, '#e0525f', c => ell(c, 0, -25, 7), 3);
    for (const d of [-1, 1]) at(c, d * 53, -78, 1, c => { P(c, '#ffd24a', c => rr(c, -15, -8, 30, 12, 6), 3); P(c, '#4a6bb5', c => rr(c, -8, 3, 16, 28, 7), 3.6); P(c, '#fffaf0', c => ell(c, 0, 36, 10), 3.4); }, d > 0 ? (mad ? -2.3 : -.35) : .35);
    face(c, 0, -112, 1.75, mood, { t, gap: 12, my: 12 });
    P(c, '#3a2852', c => { c.moveTo(0, -103); c.quadraticCurveTo(14, -112, 31, -99); c.quadraticCurveTo(36, -106, 37, -112); c.quadraticCurveTo(42, -92, 24, -92); c.quadraticCurveTo(8, -92, 0, -98); c.quadraticCurveTo(-8, -92, -24, -92); c.quadraticCurveTo(-42, -92, -37, -112); c.quadraticCurveTo(-36, -106, -31, -99); c.quadraticCurveTo(-14, -112, 0, -103); }, 2.4);       // 콧수염
    at(c, 0, -142, 1, c => { PS(c, '#4a6bb5', '#2f4787', c => { c.moveTo(-60, 2); c.quadraticCurveTo(-46, -44, 0, -50); c.quadraticCurveTo(46, -44, 60, 2); c.quadraticCurveTo(0, -18, -60, 2); c.closePath(); }, 4, -4); c.strokeStyle = '#ffd24a'; c.lineWidth = 4.5; c.beginPath(); c.moveTo(-53, -3); c.quadraticCurveTo(0, -23, 53, -3); c.stroke(); star(c, 0, -28, 11, '#ffd24a', 3); P(c, '#e0525f', c => { c.moveTo(-5, -48); c.quadraticCurveTo(-16, -72, 2, -80); c.quadraticCurveTo(18, -68, 6, -48); c.closePath(); }, 3.4); }, mad ? sin(t * 15) * .03 : 0);
    LW = 3.4;
  },
});

/* 대장이 던지는 것들. 첫 번째 것은 길을 따라 굴러오고(뛰거나 쏘기), 두 번째 것은 머리 위로 지나간다(뛰지 않기) */
const SHOT = {
  puff(c, q) { const s = 1 + sin(q.t * 9) * .06; c.scale(s, 2 - s); PS(c, '#6d6f98', '#45466e', c => { c.moveTo(-18, 14); c.bezierCurveTo(-34, 12, -28, -10, -14, -8); c.bezierCurveTo(-10, -26, 16, -24, 15, -7); c.bezierCurveTo(32, -8, 32, 14, 16, 14); c.closePath(); }, 3, -4, 3.2); face(c, 0, 1, .66, 'grumpy'); },
  zap(c, q) { c.rotate(sin(q.t * 16) * .14); P(c, '#ffe04a', c => poly(c, [8, -30, -20, 4, -4, 4, -12, 30, 20, -8, 3, -7]), 3.4); },
  club(c, q) { c.rotate(-q.t * 9); PS(c, '#c98a4b', '#93592f', c => { c.moveTo(-5, 26); c.lineTo(-13, -16); c.quadraticCurveTo(0, -32, 13, -16); c.lineTo(5, 26); c.closePath(); }, 3, -2, 3.2); for (const [x, y] of [[-5, -14], [5, -8], [0, 2]]) P(c, '#ffd24a', c => ell(c, x, y, 3.6), 2); },
  wisp(c, q) { const f = sin(q.t * 13) * 4; PS(c, '#7fe0ff', '#4a8ff0', c => { c.moveTo(0, 22); c.bezierCurveTo(-28, 22, -24, -6, -10, -12); c.quadraticCurveTo(-8, -26, 6 + f, -36); c.quadraticCurveTo(6, -20, 16, -12); c.bezierCurveTo(28, 2, 24, 22, 0, 22); c.closePath(); }, 2, 5, 3.2); face(c, 0, 5, .66, 'grumpy'); },
  clove(c, q) { c.rotate(-q.t * 7); PS(c, '#fff6ea', '#d9c0dd', c => { c.moveTo(0, -23); c.quadraticCurveTo(23, -8, 17, 10); c.quadraticCurveTo(0, 25, -17, 10); c.quadraticCurveTo(-23, -8, 0, -23); }); c.rotate(q.t * 7); face(c, 0, 1, .68, 'grumpy'); },
  stink(c, q) { for (let i = 0; i < 3; i++) P(c, i ? '#a9d67c' : '#c5e79a', c => ell(c, [0, 17, -16][i], [0, 7, 6][i] + sin(q.t * 6 + i) * 3, [21, 14, 13][i]), 3); face(c, 0, -1, .75, 'grumpy'); },
  wad(c, q) { c.rotate(-q.t * 6); P(c, '#fffaf0', c => poly(c, [-20, -8, -9, -21, 4, -17, 16, -19, 22, -3, 16, 9, 18, 18, 3, 21, -10, 18, -21, 9]), 3.2); c.strokeStyle = '#b9a6c9'; c.lineWidth = 2; c.beginPath(); c.moveTo(-14, -6); c.lineTo(0, -9); c.lineTo(14, -2); c.moveTo(-13, 5); c.lineTo(3, 3); c.lineTo(12, 11); c.stroke(); drawNote(c, -2, 7, 0, .5); },
  plane(c, q) { c.rotate(sin(q.t * 5) * .12); P(c, '#fffaf0', c => poly(c, [-34, 6, 28, -22, 10, 20, -4, 9]), 3.2); P(c, '#dccbe0', c => poly(c, [-34, 6, 28, -22, -4, 9, -6, 22]), 3); },
  plume(c, q) { c.rotate(-q.t * 5); PS(c, '#5b4d86', '#2b2247', c => { c.moveTo(0, -28); c.quadraticCurveTo(21, -6, 5, 18); c.lineTo(0, 29); c.lineTo(-5, 18); c.quadraticCurveTo(-21, -6, 0, -28); }, 3, -3, 3.2); c.strokeStyle = '#a79bd6'; c.lineWidth = 2.4; c.beginPath(); c.moveTo(0, -18); c.lineTo(0, 24); c.stroke(); },
  tear(c, q) { const s = 1 + sin(q.t * 10) * .06; c.scale(s, 2 - s); PS(c, '#8fc6ff', '#5b84e0', c => { c.moveTo(0, -30); c.bezierCurveTo(28, 2, 20, 24, 0, 24); c.bezierCurveTo(-20, 24, -28, 2, 0, -30); }, 3, -4, 3.2); face(c, 0, 5, .66, 'sad'); },
  inkball(c, q) { const s = 1 + sin(q.t * 12) * .08; c.scale(s, 2 - s); PS(c, '#5a7fe0', '#3a55ab', c => { ell(c, 0, 0, 21); }); for (const d of [-1, 1]) P(c, '#5a7fe0', c => ell(c, 21, d * 8 - 2, 5), 2.6); face(c, -2, 0, .72, 'grumpy', { col: '#1d2350' }); },
  shh(c, q) { const s = 1 + sin(q.t * 14) * .05; c.scale(s, s); this.talk(c, '쉿!', '#d4495e'); },
  nut(c, q) { c.rotate(-q.t * 6); PS(c, '#c2c9dd', '#8087a8', c => { for (let i = 0; i < 6; i++) c[i ? 'lineTo' : 'moveTo'](cos(i * TAU / 6) * 23, sin(i * TAU / 6) * 23); c.closePath(); }, 3, -3, 3.2); P(c, '#54407a', c => ell(c, 0, 0, 9), 3); },
  coil(c, q) { const k = 1 + sin(q.t * 12) * .25; c.strokeStyle = OL; c.lineCap = 'round'; for (const [w, col] of [[10, OL], [5, '#ffd24a']]) { c.lineWidth = w; c.strokeStyle = col; c.beginPath(); for (let i = 0; i <= 30; i++) { const u = i / 30; c[i ? 'lineTo' : 'moveTo'](sin(u * 25) * 17, (u - .5) * 46 * k); } c.stroke(); } P(c, '#e2694f', c => rr(c, -20, -30 * k - 4, 40, 10, 5), 3); P(c, '#e2694f', c => rr(c, -20, 26 * k - 4, 40, 10, 5), 3); },
  weight(c, q) { c.rotate(sin(q.t * 9) * .3); PS(c, '#ffd24a', '#d59a2c', c => poly(c, [-22, -19, 22, -19, 14, 21, -14, 21]), 3, -3, 3.2); face(c, 0, -2, .68, 'grumpy'); },
  tick(c, q) { const s = 1 + sin(q.t * 14) * .05; c.scale(s, s); this.talk(c, q.t * 2.4 % 1 < .5 ? '똑!' : '딱!', '#3d5fae'); },
  gear(c, q) { c.translate(0, 20); Art.thorn(c, q.t * 1.6, 2, 0); },
  ray(c, q) { c.translate(0, 24); Art.sunny(c, q.t * 5, 'grumpy'); },
  talk(c, s, col) { P(c, '#fffaf0', c => { rr(c, -34, -24, 68, 44, 20); }, 3.4); P(c, '#fffaf0', c => { c.moveTo(20, 16); c.lineTo(34, 32); c.lineTo(8, 19); }, 3.4); c.fillStyle = '#fffaf0'; c.fillRect(6, 10, 16, 8); txt(c, s, 0, -1, 29, col, { sw: 0 }); },
};
