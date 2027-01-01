'use strict';
/* 화면 전환, 메뉴, 이야기, 음악회, 입력 */

const Game = (() => {
  const cv = document.getElementById('game'), c = cv.getContext('2d'), app = document.getElementById('app');
  const keyEl = { A: document.getElementById('keyA'), B: document.getElementById('keyB') }, bPause = document.getElementById('bPause'), bMute = document.getElementById('bMute');
  let W = 960, scale = 1, gut = 20, st = null, name = '', menu = null, mb = 0, song = null, fade = 0, fadeTo = null, shakeMenu = 0;
  const G = { t: 0 };

  /* ---------- 저장 (이 브라우저에만) ---------- */
  const KEY = 'dore-piano-v2', N = STAGES.length;
  const read = k => { try { return JSON.parse(localStorage.getItem(k)) || {}; } catch (e) { return {}; } };
  const old = read('dore-piano-v1');
  const save = Object.assign({ lv: 1, cos: 0, stars: Array(N).fill(0), best: Array(N).fill(0), clefs: STAGES.map(() => [0, 0, 0]), seen: old.seen || 0, muted: !!old.muted, end: 0 }, read(KEY));
  const PASS = 50, isOpen = i => i % 3 === 0 || save.best[i - 1] >= PASS;      // 세계마다 첫 곡은 처음부터 열려 있다
  const store = () => { try { localStorage.setItem(KEY, JSON.stringify(save)); } catch (e) { /* 저장이 막혀 있어도 게임은 계속된다 */ } };
  const clefCount = () => save.clefs.flat().filter(Boolean).length;

  /* ---------- 화면 크기 ---------- */
  function resize() {
    const w = innerWidth, h = innerHeight, tall = h > w * 1.02; let cw = w, ch = h;
    app.classList.toggle('tall', tall);
    if (tall) { ch = Math.min(w * .75, h * .58); cw = Math.min(w, ch * 2.3); }
    else if (w / h < 1.4) ch = w / 1.4; else if (w / h > 2.36) cw = h * 2.36;
    cw = Math.round(cw); ch = Math.round(ch);
    const d = Math.min(devicePixelRatio || 1, 2);
    cv.style.width = cw + 'px'; cv.style.height = ch + 'px'; cv.width = cw * d; cv.height = ch * d;
    scale = cv.height / H; W = cv.width / scale; app.style.setProperty('--stage', ch + 'px');
    gut = tall ? 20 : Math.max(20, (keyEl.A.offsetWidth + 26 - (w - cw) / 2) * H / ch);   // 양쪽 버튼에 가리지 않을 너비
    Scenes.quality = scale; NoteSprite(0);
  }

  /* ---------- 버튼 이름표 ---------- */
  const ICON = {
    jump: '<path d="M24 35V9M11 20 24 7l13 13" fill="none" stroke="currentColor" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"/>',
    note: '<ellipse cx="17" cy="30" rx="10" ry="8" transform="rotate(-14 17 30)" fill="currentColor"/><path d="M25 29V4c2 7 12 7 11 16" fill="none" stroke="currentColor" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/>',
    ok: '<path d="M9 21l10 11L39 9" fill="none" stroke="currentColor" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"/>',
    next: '<path d="M8 21h30M27 9l12 12-12 12" fill="none" stroke="currentColor" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"/>',
    clap: '<path d="M24 36C4 22 10 6 24 15c14-9 20 7 0 21z" fill="currentColor"/>',
  };
  function labels(a, ai, b, bi) { for (const [k, l, i] of [['A', a, ai], ['B', b, bi]]) { keyEl[k].querySelector('span').textContent = l; keyEl[k].querySelector('svg').innerHTML = ICON[i]; } }
  const playLabels = () => labels('점프', 'jump', '음악', 'note'), menuLabels = (a = '좋아') => labels(a, 'ok', '다음', 'next');

  /* ---------- 장면 전환 ---------- */
  function go(n, arg, quick) { if (quick) return enter(n, arg); if (fadeTo) return; fadeTo = [n, arg]; }
  function enter(n, arg) { menu = null; name = n; st = SCENES[n]; Fx.list = n === 'pause' || n === 'rest' ? Fx.list : []; bPause.hidden = n !== 'play'; for (const k of 'AB') keyEl[k].classList.remove('on'); st.enter(arg); }
  function play(sg, loop, lead = 1) { song = sg; mb = -lead; Music.start(sg, { introBeats: 0, at: -lead, loop }); }
  function setMenu(items) { menu = { items, sel: 0 }; }

  function pill(it, on, t) {
    const y = it.y + (on ? sin(t * 5) * 2.5 : 0);
    P(c, 'rgba(42,26,58,.35)', c => rr(c, it.x - it.w / 2, it.y - it.h / 2 + 7, it.w, it.h, 20), 0);
    P(c, on ? '#ffdc4a' : '#fffaf0', c => rr(c, it.x - it.w / 2, y - it.h / 2, it.w, it.h, 20), on ? 5 : 3.6);
    txt(c, typeof it.label === 'function' ? it.label() : it.label, it.x, y + 1, it.size || 27, OL, { sw: 0 });
    if (on) at(c, it.x - it.w / 2 + 4, y - it.h / 2 + 2, .72, c => Art.tinyBat(c, t, '#a27be0'), -.2);
  }
  function drawMenu(t) { if (menu) menu.items.forEach((it, i) => it.draw ? it.draw(i === menu.sel, t) : pill(it, i === menu.sel, t)); }
  function row(items, y, w = 210, h = 58, gap = 18) { const n = items.length, get = () => Math.min(w, (W - 2 * gut - gap * (n - 1)) / n); return items.map((it, i) => ({ y, h, ...it, get w() { return get(); }, get x() { return W / 2 + (i - (n - 1) / 2) * (get() + gap); } })); }

  /* ================= 장면들 ================= */
  const SCENES = {};

  /* ---------- 타이틀: 여덟 글자 = 한 옥타브 ---------- */
  const LOGO = [...'도레의달빛피아노'], SCALE = [60, 62, 64, 65, 67, 69, 71, 72];
  SCENES.title = {
    enter() {
      menuLabels('좋아'); this.k = LOGO.map(() => 0); this.pos = 0; this.last = -1; this.d = 1;
      if (song !== Songs.lullaby) play(Songs.lullaby, true, 2);
      if (!COSTUMES[save.cos] || COSTUMES[save.cos].need > clefCount()) save.cos = 0;
      setMenu(row([
        { label: '시작하기', act: () => { Snd.fx.ui(84); go(save.seen ? 'map' : 'story'); } },
        { label: () => '난이도: ' + LEVELS[save.lv].name, size: 25, act: () => { save.lv = (save.lv + 1) % 3; store(); Snd.fx.ui([72, 76, 79][save.lv]); } },
        { label: () => '옷: ' + COSTUMES[save.cos].name, size: 22, act: () => { const n = clefCount(); let k = save.cos; do k = (k + 1) % COSTUMES.length; while (COSTUMES[k].need > n); if (k === save.cos) this.tip = 3; save.cos = k; store(); Snd.fx.ui(76); } },
      ], 484, 236));
    },
    geom() { const kw = Math.min(92, (W - 60) / 8); return { kw, x0: W / 2 - kw * 4, y: 176, h: kw * 1.72 }; },
    update(dt) { this.pos += dt * 1.7; const i = Math.floor(this.pos) % 14, k = i < 8 ? i : 14 - i; if (Math.floor(this.pos) !== this.last) { this.last = Math.floor(this.pos); this.k[k] = 1; } this.k = this.k.map(v => Math.max(0, v - dt * 2.2)); this.tip = Math.max(0, (this.tip || 0) - dt); },
    draw(t) {
      Scenes.draw(c, 0, t * 26, W, 0, .5 + .5 * sin(t * .3), t);
      c.fillStyle = 'rgba(30,34,80,.28)'; c.fillRect(0, 0, W, H);
      const { kw, x0, y, h } = this.geom();
      P(c, '#6b4a9c', c => rr(c, x0 - 20, y - 26, kw * 8 + 40, h + 44, 20), 5); P(c, '#d4495e', c => c.rect(x0 - 6, y - 12, kw * 8 + 12, 12), 3);
      LOGO.forEach((ch, i) => { const v = this.k[i], X = x0 + i * kw, Y = y + v * 7, col = NOTE_COLORS[[0, 2, 4, 5, 7, 9, 11, 0][i]];
        P(c, '#dccbe0', c => rr(c, X + 1, Y, kw - 2, h, [4, 4, 14, 14]), 4); c.fillStyle = v > .02 ? col : '#fffaf0'; c.globalAlpha = 1; c.beginPath(); rr(c, X + 5, Y + 2, kw - 9, h - 14, [3, 3, 11, 11]); c.fill();
        txt(c, ch, X + kw / 2, Y + h * .69, kw * .67, v > .02 ? '#fff' : col, { sw: kw * .15 }); });
      [0, 1, 3, 4, 5].forEach(i => { P(c, '#43305f', c => rr(c, x0 + (i + 1) * kw - kw * .24, y, kw * .48, h * .4, [3, 3, 8, 8]), 4); c.fillStyle = '#7d66a6'; c.fillRect(x0 + (i + 1) * kw - kw * .15, y + 5, 5, h * .28); });
      // 건반 위를 통통 뛰는 도레
      const f = this.pos % 14, i = Math.floor(f), q = f - i, a = i < 8 ? i : 14 - i, b = i < 7 ? i + 1 : 13 - i, X = x0 + (lerp(a, Math.max(0, b), ease(q)) + .5) * kw, hop = sin(q * Math.PI) * 44;
      c.save(); c.translate(X, y - 12 - hop); c.scale(i < 7 ? 1.15 : -1.15, 1.15); Art.dore(c, { t, ph: 0, run: 0, air: q > .12 && q < .88, vy: (q - .5) * 500, atk: 0, cos: save.cos, mood: 'happy' }); c.restore();
      const tipY = y + h + 44; txt(c, this.tip ? '숨은 높은음자리표를 모으면 새 옷이 생겨요!' : '꼬마 드라큘라의 밤 음악회', W / 2, tipY + 2, 27, '#ffe6b8');
      const nc = clefCount(); clef(c, W / 2 - 34, tipY + 38, .56, nc ? '#ffd24a' : '#8d7bb0'); txt(c, `${nc} / ${N * 3}`, W / 2 - 14, tipY + 37, 23, '#fffaf0', { align: 'left' });
    },
    tap(x, y) { const g = this.geom(), i = Math.floor((x - g.x0) / g.kw); if (i >= 0 && i < 8 && y > g.y && y < g.y + g.h) { this.k[i] = 1; Snd.fx.key(SCALE[i] + 12); return true; } },
  };

  /* ---------- 이야기 ---------- */
  const STORY = ['꼬마 드라큘라 도레는\n피아노를 제일 좋아해요.', '음악회 날 밤, 알람시계 대왕이 따르르릉!\n깜짝 놀란 음표들이 모두 달아났어요.', '음악이 사라지자\n밤의 친구들도 뿔이 나 버렸어요.', '음표를 먹으면 그 음이 울려요.\n높은 음은 위 칸에! 곡을 되찾아 주세요.'];
  SCENES.story = {
    enter() { this.i = 0; this.s = 0; labels('다음', 'next', '건너뛰기', 'ok'); },
    A() { if (this.i < 3) { this.i++; this.s = 0; this.i === 1 ? Snd.fx.ring() : Snd.fx.ui([72, 76, 79, 84][this.i]); } else this.B(); },
    B() { save.seen = 1; store(); Snd.fx.ui(84); go('map'); },
    update(dt) { this.s += dt; },
    draw(t) {
      const i = this.i, X = W / 2, s = this.s; Scenes.sky(c, i === 1 ? 2 : 0, W, i === 1 ? .5 : 0, t);
      c.fillStyle = i === 1 ? '#8d7bb8' : '#4d7a99'; c.beginPath(); c.ellipse(X, 470, W * .75, 120, 0, 0, TAU); c.fill();
      if (i === 0) { Scenes.moon(c, X + 230, 120, 58, 1, t); at(c, X - 40, 372, 1.7, c => Art.piano(c, t, { wings: 0, play: 1 })); c.save(); c.translate(X + 158, 388); c.scale(-1.7, 1.7); Art.dore(c, { t, ph: 0, run: 0, vy: 0, atk: (t * 2 % 1), cos: save.cos, mood: 'happy' }); c.restore(); for (let k = 0; k < 7; k++) { const q = (t * .3 + k / 7) % 1; c.globalAlpha = sin(q * Math.PI); drawNote(c, X + 60 - k * 24 + sin(q * 6 + k) * 30, 270 - q * 190, [0, 2, 4, 5, 7, 9, 11][k], .95); } c.globalAlpha = 1; }
      if (i === 1) { at(c, X, 372, 1.35 * (1 + sin(t * 30) * .012), c => Art.bossClock(c, t, 'grumpy')); for (let k = 0; k < 16; k++) { const a = k / 16 * TAU, r = 120 + ((s * 210 + k * 47) % 420); drawNote(c, X + cos(a) * r * 1.2, 230 + sin(a) * r * .8, k * 5 % 12, .95, sin(t * 9 + k) * .4); } for (const d of [-1, 1]) txt(c, '따르릉!', X + d * 215, 120 + sin(t * 20 + d) * 5, 44, '#ffdc4a'); }
      if (i === 2) { Scenes.moon(c, X + 260, 110, 50, 0, t); ['garlic', 'ghost', 'pumpkin', 'book', 'clock', 'ink'].forEach((n, k) => at(c, X + (k - 2.5) * 112, 374 - (k % 2) * 14 - Math.abs(sin(t * 3 + k)) * 6, 1.6, c => Art[n](c, t, 'grumpy', k))); }
      if (i === 3) { Scenes.moon(c, X - 230, 120, 56, .5, t); at(c, X, 386, 2.5, c => Art.dore(c, { t, ph: 0, run: 0, vy: 0, atk: Math.max(0, 1 - (t * 1.4 % 1) * 1.6), cos: save.cos, mood: 'happy' })); for (let k = 0; k < 8; k++) { const q = (t * .4 + k / 8) % 1; c.globalAlpha = Math.min(1, (1 - q) * 3); drawNote(c, X + 90 + q * 340, 300 - sin(q * 5 + k) * 36 - k * 8, [0, 2, 4, 5, 7, 9, 11, 0][k], .8 + q * .5); } c.globalAlpha = 1; }
      P(c, '#fffaf0', c => rr(c, X - 300, 396, 600, 104, 26), 4.5); txt(c, STORY[i], X, 449, 30, OL, { sw: 0 });
      for (let k = 0; k < 4; k++) { c.fillStyle = k === i ? '#ffdc4a' : 'rgba(255,250,240,.5)'; c.beginPath(); c.arc(X + (k - 1.5) * 20, 519, k === i ? 6 : 4.5, 0, TAU); c.fill(); }
    },
  };

  /* ---------- 무대 고르기: 가로줄 하나가 한 세계 ---------- */
  SCENES.map = {
    enter(sel) {
      menuLabels('들어가기'); if (song !== Songs.lullaby) play(Songs.lullaby, true, 2); this.no = 0;
      const cw = () => Math.min(286, (W - 64) / 3);
      const cards = STAGES.map((s, i) => ({ get x() { return W / 2 + (i % 3 - 1) * (cw() + 14); }, y: 128 + (i / 3 | 0) * 118, get w() { return cw(); }, h: 106, act: () => { if (!isOpen(i)) { this.no = 2.4; Snd.fx.boing(); return; } Snd.fx.ui(84); Music.stop(); song = null; go('play', i); }, draw(on, t) { SCENES.map.card(i, this, on, t); } }));
      setMenu([...cards, { label: '처음 화면', get x() { return W / 2; }, y: 486, w: 190, h: 50, size: 24, act: () => { Snd.fx.ui(67); go('title'); } }]);
      const todo = STAGES.findIndex((_, i) => isOpen(i) && !save.stars[i]); menu.sel = clamp(sel ?? (todo < 0 ? 0 : todo), 0, N - 1);
    },
    update(dt) { this.no = Math.max(0, this.no - dt); },
    card(i, it, on, t) {
      const w = it.w, lock = !isOpen(i), X = it.x + (on && this.no > 2 ? sin(t * 60) * 6 : 0), y = it.y + (on ? sin(t * 4) * 3 - 3 : 0), x0 = X - w / 2, wd = i / 3 | 0, s = STAGES[i], slim = w < 240, a = slim ? 76 : 92;
      P(c, on ? '#ffdc4a' : lock ? '#d9cfe0' : '#fffaf0', c => rr(c, x0, y - 53, w, 106, 20), on ? 6 : 3.8);
      c.save(); c.beginPath(); rr(c, x0 + 9, y - 44, a, 88, 13); c.fillStyle = ['#5a7db5', '#a95d68', '#8a78bd'][wd]; c.fill(); c.clip();
      c.fillStyle = 'rgba(255,240,196,.5)'; c.beginPath(); c.arc(x0 + 82, y - 28, 12, 0, TAU); c.fill(); c.fillStyle = ['#3f7284', '#6e3b4c', '#5a5190'][wd]; c.beginPath(); c.ellipse(x0 + 9 + a / 2, y + 48, 76, 24, 0, 0, TAU); c.fill();
      c.globalAlpha = lock ? .4 : 1; const mood = save.stars[i] ? 'happy' : 'grumpy';
      if (s.boss) { at(c, x0 + 9 + a / 2, y + 38, .42, c => Art[WORLDS[wd].bossArt](c, on ? t : 0, mood)); LW = 3.4; } else [WORLDS[wd].foes.a[0], WORLDS[wd].foes[i % 3 ? 'air' : 'b']].forEach((n, k) => at(c, x0 + 9 + a * (.27 + k * .46), y + 34, slim ? .72 : .84, c => Art[n](c, on ? t : 0, mood, k)));
      c.globalAlpha = 1; c.restore(); P(c, null, c => rr(c, x0 + 9, y - 44, a, 88, 13), 3.2);
      if (lock) { P(c, '#ffd24a', c => rr(c, x0 + a / 2 - 9, y - 12, 36, 30, 7), 3.6); P(c, null, c => { c.arc(x0 + 9 + a / 2, y - 13, 11, Math.PI, 0); }, 5.5); }
      const L0 = x0 + a + 18, tw = w - a - 28; let fs = 27; c.font = `${fs}px Jua, sans-serif`; fs = Math.min(fs, fs * tw / c.measureText(s.song.title).width); txt(c, s.song.title, L0, y - 29, fs, OL, { sw: 0, align: 'left' });
      txt(c, save.best[i] ? `멜로디 ${save.best[i]}%` : s.song.by, L0, y - 2, 19, '#8a4d74', { sw: 0, align: 'left' });
      for (let k = 0; k < 3; k++) { star(c, L0 + 9 + k * (slim ? 20 : 23), y + 28, slim ? 9.5 : 10.5, k < save.stars[i] ? '#ffc93a' : lock ? '#c5b9cf' : '#ddcfe2', 2.4); clef(c, L0 + (slim ? 74 + k * 13 : 86 + k * 16), y + 28, .38, save.clefs[i][k] ? '#ffc93a' : lock ? '#c5b9cf' : '#ddcfe2'); }
    },
    draw(t) { Scenes.draw(c, 0, 600 + t * 8, W, 0, .6, t); c.fillStyle = 'rgba(30,34,80,.45)'; c.fillRect(0, 0, W, H); txt(c, this.no ? '바로 앞 곡의 멜로디를 50% 넘게 연주하면 열려요' : '어떤 곡을 연주할까?', W / 2, 40, this.no ? 28 : 38, '#ffe6b8'); },
  };

  /* ---------- 달리기 ---------- */
  let cur = 0;
  SCENES.play = {
    enter(i) { playLabels(); if (i !== undefined) { cur = i; song = null; Scenes.load(STAGES[i].world); Play.start(i, { lv: save.lv, cos: save.cos }); } },
    A() { Play.press('A'); }, B() { Play.press('B'); }, Aup() { Play.release('A'); }, Bup() { Play.release('B'); },
    update(dt) { const n = dt > .02 ? 2 : 1; for (let i = 0; i < n && name === 'play'; i++) Play.update(dt / n, W); },
    draw(t) { Play.draw(c, t); },
  };
  SCENES.pause = {
    enter() { this.at = 0; menuLabels('좋아'); Play.drop(); Snd.suspend(); setMenu(row([{ label: '계속하기', act: () => { Snd.resume(); enter('play'); } }, { label: '처음부터', act: () => { Snd.resume(); Music.stop(); go('play', cur); } }, { label: '곡 고르기', act: () => { Snd.resume(); Music.stop(); go('map', cur); } }], 320, 220, 66)); },
    draw(t) { Play.draw(c, this.at || (this.at = t)); c.fillStyle = 'rgba(30,20,60,.62)'; c.fillRect(0, 0, W, H); txt(c, '잠깐 쉬는 중', W / 2, 190, 56, '#ffe6b8'); },
    leave() { this.at = 0; },
  };
  SCENES.rest = {                          // 하트를 다 쓰면 낮잠 한숨 자고 이어 달린다
    enter() { labels('일어나기', 'ok', '곡 고르기', 'next'); Play.drop(); play(Songs.lullaby, true, 2); this.s = 0; },
    A() { if (this.s < .7) return; Snd.fx.heart(); Music.stop(); song = null; Play.retry(); enter('play'); }, B() { if (this.s < .7) return; go('map', cur); },
    update(dt) { this.s += dt; },
    draw(t) {
      Scenes.sky(c, 0, W, 0, t); Scenes.moon(c, W / 2 + 220, 130, 64, .5, t); c.fillStyle = '#4d7a99'; c.beginPath(); c.ellipse(W / 2, 480, W * .7, 110, 0, 0, TAU); c.fill(); bed(W / 2, 392, t);
      txt(c, '조금만 쉬었다 가자', W / 2, 74, 46, '#ffe6b8'); txt(c, '바로 이 근처에서 다시 출발해요', W / 2, 474, 27);
    },
  };
  function bed(X, y, t, guest) {           // 도레의 포근한 관 침대
    at(c, X, y, 1.7, c => {
      P(c, '#6b3f7f', c => poly(c, [-104, -4, -118, -44, -84, -66, 96, -58, 104, -4]), 3.4); P(c, '#ffe1e6', c => rr(c, -92, -62, 74, 32, 14), 2.8);
      c.save(); c.translate(-44, -20); c.rotate(-1.2); c.scale(.86, .86); dracHead(c, { t: 0, mood: 'sleep', hat: null }); c.restore();
      const b = sin(t * 1.8) * 2; PS(c, '#ef5a6b', '#bd3550', c => { c.moveTo(-26, -8); c.quadraticCurveTo(-34, -56 - b, 10, -56 - b); c.quadraticCurveTo(80, -58 - b, 100, -10); c.closePath(); }, 3, -5);
      c.fillStyle = '#ffd24a'; for (const [a, b2] of [[4, -38], [36, -42], [62, -30], [20, -20], [48, -18]]) { c.beginPath(); c.arc(a, b2 - b * .6, 3.4, 0, TAU); c.fill(); }
      PS(c, '#8a56a0', '#64397a', c => poly(c, [-108, 0, -112, -18, 104, -18, 102, 0]), 0, -6); at(c, 0, -9, .34, c => { clef(c, 0, 0, .7); });
    });
    Scenes.zzz(c, X - 90, y - 130, t);
  }

  /* ---------- 음악회 ---------- */
  SCENES.concert = {
    enter(o) {
      Object.assign(this, o); labels('박수!', 'clap', '박수!', 'clap'); this.i = 0; this.s = 0; this.done = 0; this.open = 0; this.sing = 0; this.shown = 0; this.jump = 0;
      const fr = [...this.S.friends.values()]; if (fr.length < 4) fr.push(...['ghost', 'garlic', 'book', 'mouse'].slice(fr.length)); this.fr = fr.slice(0, 33);
      const pct = this.S.notes / this.L.total, i = this.L.idx; this.pct = Math.floor(pct * 100); this.world = this.L.def.world;
      this.stars = 1 + (this.pct >= 75) + (this.pct >= 92);
      const before = clefCount(); this.S.clefs.forEach((v, k) => { if (v) save.clefs[i][k] = 1; }); const now = clefCount();
      this.gift = COSTUMES.findIndex(k => k.need > before && k.need <= now); if (this.gift > 0) save.cos = COSTUMES.reduce((a, k, n) => k.need <= now ? n : a, 0);
      save.stars[i] = Math.max(save.stars[i], this.stars); save.best[i] = Math.max(save.best[i], this.pct); store();
      const got = new Set(this.S.noteLog.map(k => (this.L.notes0[k] - this.L.intro).toFixed(3)));
      play(Songs.concert(this.L.def.song, got), false, 4);
    },
    A() { if (this.done) return; Snd.fx.clap(); Fx.confetti(W, 0, 22); this.jump = 1; }, B() { this.A(); },
    results() {
      this.done = 1; this.s = 0; menuLabels('좋아'); Snd.fx.clap(); Snd.fx.cheer(); Fx.confetti(W, 0, 90);
      const i = this.L.idx, more = i < N - 1 && isOpen(i + 1), last = i === N - 1, again = { label: '다시 연주하기', act: () => { Snd.fx.ui(76); Music.stop(); go('play', i); } }, pick = { label: '곡 고르기', act: () => { Snd.fx.ui(72); go('map', more ? i + 1 : i); } };
      const next = { label: last ? '집으로 가기' : '다음 곡으로', act: () => { Snd.fx.ui(84); if (last) go('ending'); else { Music.stop(); go('play', i + 1); } } };
      setMenu(row(more || last ? [next, again, pick] : [again, pick], 466, 214, 58));
    },
    update(dt) {
      this.s += dt; this.open = Math.min(1, this.open + dt * .8); this.sing = Math.max(0, this.sing - dt * 2.2); this.jump = Math.max(0, this.jump - dt * 2);
      if (!this.done) { const m = song.mel; while (this.i < m.length && m[this.i].b <= mb) { this.sing = 1; Fx.add({ kind: 'note', x: Math.max(gut + 70, W * .24) + Math.random() * 70, y: 380, vx: (Math.random() - .4) * 90, vy: -120 - Math.random() * 50, pc: m[this.i].m % 12, s: 1, life: 2.4, vr: (Math.random() - .5) * 1.4 }); this.i++; } if (mb > song.len + 1.2) this.results(); }
      else { const n = Math.min(this.stars, Math.floor((this.s - .5) / .5)); if (n > this.shown) { this.shown = n; Snd.fx.clef(); Fx.burst('star', W / 2 + (n - 2) * 92, 150, 14, ['#ffd24a', '#fff'], 260); } }
    },
    draw(t) {
      const i = this.world, boss = this.L.def.boss; Scenes.hall(c, W, t, i); const beat = Math.max(0, mb), hop = k => Math.abs(sin(beat * Math.PI / (song.bar === 3 ? 1.5 : 1) + (k % 2) * 1.57)) * 9 + this.jump * Math.abs(sin(t * 14 + k)) * 22;
      const rows = [[262, .84], [324, .9], [388, .96]], per = 11, sp = Math.min(70, (W - 230) / per), X0 = W * .54, px = Math.max(gut + 96, W * .27);
      if (boss) { at(c, X0, 236 - hop(1) * .5, .78, c => Art[WORLDS[i].bossArt](c, t, i === 2 ? 'sleep' : 'happy')); LW = 3.4; }
      rows.forEach(([y, s], r) => {
        P(c, ['#a86b9c', '#c27f8f', '#dc9b83'][r], c => rr(c, X0 - sp * per / 2 - 14 - r * 16, y - 3, sp * per + 28 + r * 32, 66, [10, 10, 0, 0]), 3.4);
        const list = this.fr.filter((_, k) => k % 3 === 2 - r); list.forEach((n, k) => at(c, X0 + (k - (list.length - 1) / 2) * sp, y - (n === 'book' || n === 'sunny' ? 10 : 0) - hop(k + r), s, c => Art[n](c, t, this.sing > .1 && !this.done ? 'sing' : 'happy', k + r), sin(beat * Math.PI / 2 + k) * .06));
      });
      at(c, px, 496, 1.3, c => Art.piano(c, t, { wings: 0, play: this.sing > .4 }));
      c.save(); c.translate(px + 146, 510 - this.jump * Math.abs(sin(t * 14)) * 14); c.scale(-1.4, 1.4); Art.dore(c, { t, ph: 0, run: 0, vy: 0, atk: this.sing, cos: save.cos, mood: 'happy' }); c.restore();
      Fx.draw(c); Scenes.curtain(c, W, ease(this.open), t);
      if (!this.done) { const q = clamp((4.5 - this.s) * 2, 0, 1); if (q) { c.globalAlpha = q; txt(c, song.title, W / 2, 104, 54, '#ffe6b8'); txt(c, '도레가 가장 잘 연주한 대목', W / 2, 156, 26); c.globalAlpha = 1; } return; }
      const q = ease(clamp(this.s / .45, 0, 1)), y = lerp(-320, 86, q);
      P(c, '#fffaf0', c => rr(c, W / 2 - 250, y, 500, 336, 30), 5.5);
      [0, 1, 2].forEach(k => star(c, W / 2 + (k - 1) * 92, y + 66 + (k === 1 ? -6 : 0), k < this.shown ? 43 : 36, k < this.shown ? '#ffc93a' : '#e6dbe9', 4.5, k < this.shown ? sin(t * 3 + k) * .1 : 0));
      const L1 = W / 2 - 196; drawNote(c, L1 + 4, y + 158, 7, .95); txt(c, `멜로디 ${this.pct}%  (${this.S.notes} / ${this.L.total})`, L1 + 40, y + 150, 30, OL, { align: 'left', sw: 0 });
      heart(c, L1 + 5, y + 200, 1.35, '#ff5d7a', 3); txt(c, `새 친구 ${this.S.friends.size} / ${this.L.foeTotal}`, L1 + 40, y + 201, 30, OL, { align: 'left', sw: 0 });
      clef(c, L1 + 5, y + 252, .68); txt(c, `숨은 높은음자리표 ${this.S.clefs.filter(Boolean).length} / 3`, L1 + 40, y + 252, 30, OL, { align: 'left', sw: 0 });
      txt(c, this.gift > 0 ? `새 옷이 생겼어요: ${COSTUMES[save.cos].name}` : this.stars === 3 ? '완벽한 음악회였어요!' : this.pct < PASS ? '멜로디를 50% 넘게 연주하면 다음 곡이 열려요' : this.pct < 75 ? '멜로디 75%부터 별 두 개!' : '멜로디 92%부터 별 세 개!', W / 2, y + 302, 24, '#8a3f74', { sw: 0 });
    },
  };

  /* ---------- 끝 이야기 ---------- */
  SCENES.ending = {
    enter() { labels('잘 자!', 'ok', '잘 자!', 'ok'); play(Songs.lullaby, true, 2); this.s = 0; save.end = 1; store(); },
    A() { if (this.s > 1.5) go('title'); }, B() { this.A(); }, update(dt) { this.s += dt; },
    draw(t) {
      Scenes.sky(c, 0, W, 0, t); Scenes.moon(c, W / 2 + 250, 122, 62, 1, t); c.fillStyle = '#4d7a99'; c.beginPath(); c.ellipse(W / 2, 480, W * .75, 124, 0, 0, TAU); c.fill();
      at(c, W / 2 - 284, 398, .98, c => Art.bossGarlic(c, t * .5, 'sleep')); at(c, W / 2 + 252, 394, .98, c => Art.bossClock(c, t * .4, 'sleep')); LW = 3.4; at(c, W / 2 + 112, 226, .82, c => Art.bossOwl(c, t * .25, 'sleep')); LW = 3.4; bed(W / 2 - 6, 412, t);
      txt(c, '모두 잘 자요!', W / 2, 62, 52, '#ffe6b8'); txt(c, '오늘 밤 음악회는 여기까지. 내일 밤 또 연주해요.', W / 2, 486, 27);
    },
  };

  /* ================= 입력 ================= */
  const src = { A: new Set(), B: new Set() };
  function down(k, id) {
    Snd.init(); if (src[k].size) { src[k].add(id); return; } src[k].add(id); keyEl[k].classList.add('on');
    if (fadeTo) return;
    if (menu) { if (k === 'B') { menu.sel = (menu.sel + 1) % menu.items.length; Snd.fx.ui([64, 67, 71, 74][menu.sel % 4]); } else menu.items[menu.sel].act(); }
    else if (st[k]) st[k]();
  }
  function up(k, id) { if (!src[k].delete(id) || src[k].size) return; keyEl[k].classList.remove('on'); if (st[k + 'up'] && !menu) st[k + 'up'](); }
  const CODE = { Space: 'A', ArrowUp: 'A', KeyZ: 'A', KeyW: 'A', KeyF: 'A', KeyX: 'B', Enter: 'B', NumpadEnter: 'B', ArrowRight: 'B', KeyD: 'B', KeyJ: 'B', KeyK: 'B' };
  addEventListener('keydown', e => {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    if (e.code === 'Escape' || e.code === 'KeyP') { pauseToggle(); return; } if (e.code === 'KeyM') { if (!e.repeat) mute(); return; }
    let k = CODE[e.code]; if (!k) return; if (e.target.closest && e.target.closest('#tools') && (e.code === 'Space' || e.code === 'Enter')) return;
    e.preventDefault(); if (menu && e.code === 'Enter') k = 'A'; if (!e.repeat) down(k, e.code);
  });
  addEventListener('keyup', e => { up('A', e.code); up('B', e.code); });
  for (const k of 'AB') {
    keyEl[k].addEventListener('pointerdown', e => { e.preventDefault(); try { keyEl[k].setPointerCapture(e.pointerId); } catch (_) { /* 합성 이벤트 */ } cv.focus({ preventScroll: true }); down(k, 'p' + e.pointerId); });
    for (const n of ['pointerup', 'pointercancel', 'lostpointercapture']) keyEl[k].addEventListener(n, e => up(k, 'p' + e.pointerId));
  }
  cv.addEventListener('pointerdown', e => {
    e.preventDefault(); cv.focus({ preventScroll: true }); const r = cv.getBoundingClientRect(), x = (e.clientX - r.left) / r.width * W, y = (e.clientY - r.top) / r.height * H;
    if (menu) {
      Snd.init(); if (fadeTo) return; const i = menu.items.findIndex(it => Math.abs(x - it.x) < it.w / 2 + 6 && Math.abs(y - it.y) < it.h / 2 + 8);
      if (i >= 0) { menu.sel = i; menu.items[i].act(); } else if (st.tap) st.tap(x, y); return;
    }
    const k = e.pointerType === 'mouse' ? (e.button === 2 ? 'B' : 'A') : (name === 'play' && x > W / 2 ? 'B' : 'A'); down(k, 'p' + e.pointerId);
  });
  for (const n of ['pointerup', 'pointercancel']) addEventListener(n, e => { up('A', 'p' + e.pointerId); up('B', 'p' + e.pointerId); });
  addEventListener('contextmenu', e => e.preventDefault());
  // 게임패드: 아무 두 버튼
  let pad = {}; function pads() { const g = navigator.getGamepads ? [...navigator.getGamepads()].find(Boolean) : null; if (!g) return; const now = { A: g.buttons[0]?.pressed || g.buttons[3]?.pressed, B: g.buttons[1]?.pressed || g.buttons[2]?.pressed }; for (const k of 'AB') { if (now[k] && !pad[k]) down(k, 'pad'); if (!now[k] && pad[k]) up(k, 'pad'); } pad = now; }

  function pauseToggle() { if (name === 'play') enter('pause'); else if (name === 'pause') menu.items[0].act(); }
  function muteUi() { bMute.querySelector('.snd').toggleAttribute('hidden', save.muted); bMute.querySelector('.off').toggleAttribute('hidden', !save.muted); bMute.setAttribute('aria-pressed', save.muted); bMute.setAttribute('aria-label', save.muted ? '소리 켜기' : '소리 끄기'); }
  function mute() { save.muted = !save.muted; Snd.setMuted(save.muted); muteUi(); store(); }
  bPause.addEventListener('click', () => { pauseToggle(); cv.focus(); }); bMute.addEventListener('click', () => { Snd.init(); mute(); cv.focus(); });
  addEventListener('blur', () => { for (const k of 'AB') { if (src[k].size) { src[k].clear(); keyEl[k].classList.remove('on'); if (st && st[k + 'up'] && !menu) st[k + 'up'](); } } });
  document.addEventListener('visibilitychange', () => { if (document.hidden) { if (name === 'play') enter('pause'); Snd.suspend(); } else if (name !== 'pause') Snd.resume(); });

  /* ================= 반복 ================= */
  let last = 0;
  function tick(dt) {
    G.t += dt; pads();
    if (song) { const b = song.bpm / 60; mb += dt * b; Music.update(mb, b); }
    if (st.update) st.update(dt); Fx.update(name === 'pause' ? 0 : dt);
    if (fadeTo) { fade += dt * 3.4; if (fade >= 1) { const [n, a] = fadeTo; fadeTo = null; if (st.leave) st.leave(); enter(n, a); fade = 1; } } else fade = Math.max(0, fade - dt * 3);
  }
  function render() {
    c.setTransform(scale, 0, 0, scale, 0, 0); st.draw(G.t); drawMenu(G.t);
    if (fade > 0) {                        // 박쥐 모양 구멍으로 여닫는 장면 전환
      const q = 1 - ease(clamp(fade, 0, 1)), r = q * W * .75; c.fillStyle = OL; c.beginPath(); c.rect(0, 0, W, H);
      if (r > 4) { const X = W / 2, Y = H / 2; c.moveTo(X, Y - r * .5); c.bezierCurveTo(X + r * .2, Y - r * .8, X + r * .9, Y - r * .9, X + r * 1.3, Y - r * .3); c.bezierCurveTo(X + r * .9, Y - r * .1, X + r * .8, Y + r * .6, X, Y + r * .8); c.bezierCurveTo(X - r * .8, Y + r * .6, X - r * .9, Y - r * .1, X - r * 1.3, Y - r * .3); c.bezierCurveTo(X - r * .9, Y - r * .9, X - r * .2, Y - r * .8, X, Y - r * .5); c.closePath(); }
      c.fill('evenodd');
    }
  }
  function frame(ms) { requestAnimationFrame(frame); if (G.manual) return; const dt = Math.min(.05, (ms - last) / 1000 || 0); last = ms; tick(dt); render(); }

  addEventListener('resize', resize);
  function boot() { resize(); Snd.setMuted(save.muted); muteUi(); enter('title'); requestAnimationFrame(frame); }
  Object.assign(G, {
    rest() { enter('rest'); },
    concert(L, S, B) { go('concert', { L, S, B }); },
    // 점검용
    _dbg: { get name() { return name; }, get menu() { return menu; }, get fade() { return !!fadeTo; }, get W() { return W; }, save, tick, render, enter, down, up, get st() { return st; }, set mb(v) { mb = v; } },
  });
  (document.fonts && document.fonts.load ? Promise.race([document.fonts.load('30px Jua', '도레'), new Promise(r => setTimeout(r, 2500))]) : Promise.resolve()).then(boot, boot);
  return G;
})();
