'use strict';
/* 곡 데이터. 모두 저작권이 끝난 곡입니다.
   음 하나 = { b: 시작 박, d: 길이(박), m: MIDI 번호 }  */

const Songs = (() => {
  const PC = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
  const midi = s => {
    const m = /^([A-G])([#b]?)(\d)$/.exec(s);
    return (+m[3] + 1) * 12 + PC[m[1]] + (m[2] === '#' ? 1 : m[2] === 'b' ? -1 : 0);
  };

  // "C5:2 r:1 G5" -> 음 목록. unit = 숫자 1이 몇 박인지
  const line = (str, unit = 1, start = 0) => {
    const out = [];
    let b = start;
    for (const tok of str.trim().split(/\s+/)) {
      const [n, len] = tok.split(':');
      const d = (len ? +len : 1) * unit;
      if (n !== 'r') out.push({ b, d, m: midi(n) });
      b += d;
    }
    out.end = b;
    return out;
  };

  const QUAL = { '': [0, 4, 7], m: [0, 3, 7], dim: [0, 3, 6], aug: [0, 4, 8] };
  const chord = s => {
    if (s === '-') return null;
    const m = /^([A-G])([#b]?)(m|dim|aug|)$/.exec(s);
    const root = (PC[m[1]] + (m[2] === '#' ? 1 : m[2] === 'b' ? 11 : 0)) % 12;
    return { root, iv: QUAL[m[3]] };
  };
  const chords = (str, start = 0) => {
    const out = [];
    let b = start;
    for (const tok of str.trim().split(/\s+/)) {
      const [n, len] = tok.split(':');
      out.push({ b, d: +len, c: chord(n) });
      b += +len;
    }
    out.end = b;
    return out;
  };

  const shift = (list, db, dm = 0) => list.map(n => ({ ...n, b: n.b + db, m: n.m + dm }));
  const shiftC = (list, db) => list.map(n => ({ ...n, b: n.b + db }));
  const chordAt = (list, b) => {
    for (let i = list.length - 1; i >= 0; i--) if (list[i].b <= b + 1e-6) return list[i].c;
    return list.length ? list[0].c : null;
  };

  const rep = (mel, len, n, f = (q, i) => q) => Array.from({ length: n }, (_, i) => shift(mel, len * i).map(q => f(q, i))).flat();
  const repC = (ch, len, n) => Array.from({ length: n }, (_, i) => shiftC(ch, len * i)).flat();

  /* mel = 플레이어가 음표를 먹어야만 나는 소리, ch = 저절로 흐르는 반주의 화음.
     len 전체 박, loop 대장전에서 되풀이할 박, show 음악회에서 들려줄 길이와 시작할 수 있는 자리 */

  /* ---------- 1. 작은 별 (4/4). 두 번째는 한 음을 두 번씩 ---------- */
  const TW_A = 'C5 C5 G5 G5 A5 A5 G5:2 F5 F5 E5 E5 D5 D5 C5:2';
  const TW_B = 'G5 G5 F5 F5 E5 E5 D5:2 G5 G5 F5 F5 E5 E5 D5:2';
  const twMel = line(TW_A + ' ' + TW_B + ' ' + TW_A);
  const TWC_A = 'C:4 F:2 C:2 F:2 C:2 G:2 C:2';
  const TWC_B = 'C:2 F:2 C:2 G:2 C:2 F:2 C:2 G:2';
  const twCh = chords(`${TWC_A} ${TWC_B} ${TWC_A}`);
  const twice = mel => mel.flatMap(n => n.d >= 2 ? [n] : [{ ...n, d: .5 }, { ...n, b: n.b + .5, d: .5 }]);
  const twinkle = {
    title: '작은 별', key: 0, by: '프랑스 민요', style: 'box', bpm: 108, bar: 4, len: 96, pass: 48, show: { len: 16, at: [0, 32, 48, 80] },
    mel: [...twMel, ...shift(twice(twMel), 48)], ch: repC(twCh, 48, 2),
  };

  /* ---------- 2. 아리랑 (3/4 세마치) ---------- */
  const AR_1 = 'C5:1.5 D5:.5 C5:.5 D5:.5  F5:1.5 G5:.5 F5:.5 G5:.5 ', AR_2 = 'A5:.5 G5:.5 F5:.5 D5:.5 C5:.5 D5:.5  F5:1.5 G5:.5 F5  F5:3 ';
  const arMel = line(AR_1 + 'A5 G5:.5 A5:.5 F5:.5 D5:.5 ' + AR_1 + AR_2 + 'C6:2 C6  C6 A5 G5  A5 G5:.5 A5:.5 F5:.5 D5:.5 ' + AR_1 + AR_2);
  const arCh = chords('F:3 F:3 Dm:3 C:3 F:3 Dm:3 F:3 F:3  F:3 F:3 Dm:3 C:3 F:3 Dm:3 F:3 F:3');
  const arirang = {
    title: '아리랑', key: 5, by: '우리 민요', style: 'sema', bpm: 100, bar: 3, len: 96, pass: 48, show: { len: 24, at: [0, 24, 48, 72] },
    mel: rep(arMel, 48, 2), ch: repC(arCh, 48, 2),
  };

  /* ---------- 3. 환희의 송가 (4/4) ---------- */
  const OD_A = 'E5 E5 F5 G5 G5 F5 E5 D5 C5 C5 D5 E5 E5:1.5 D5:.5 D5:2 ', OD_Z = 'E5 E5 F5 G5 G5 F5 E5 D5 C5 C5 D5 E5 D5:1.5 C5:.5 C5:2 ';
  const odMel = line(OD_A + OD_Z + 'D5 D5 E5 C5 D5 E5:.5 F5:.5 E5 C5 D5 E5:.5 F5:.5 E5 D5 C5 D5 G4:2 ' + OD_Z);
  const odCh = chords('C:4 G:4 Am:4 G:4 C:4 G:4 Am:4 G:2 C:2  G:2 C:2 G:2 C:2 G:2 E:2 Am:2 G:2 C:4 G:4 Am:4 G:2 C:2');
  const ode = {
    title: '환희의 송가', key: 0, by: '베토벤', style: 'march', bpm: 138, bar: 4, len: 128, loop: 64, pass: 64, show: { len: 32, at: [0, 32, 64, 96] },
    mel: rep(odMel, 64, 2), ch: repC(odCh, 64, 2),
  };

  /* ---------- 4. 미뉴에트 사장조 (3/4) ---------- */
  const MI_1 = 'D5 G4:.5 A4:.5 B4:.5 C5:.5  D5 G4 G4  E5 C5:.5 D5:.5 E5:.5 F#5:.5  G5 G4 G4  C5 D5:.5 C5:.5 B4:.5 A4:.5  B4 C5:.5 B4:.5 A4:.5 G4:.5 ';
  const MI_A = MI_1 + 'F#4 G4:.5 A4:.5 B4:.5 G4:.5  A4:3 ' + MI_1 + 'A4 B4:.5 A4:.5 G4:.5 F#4:.5  G4:3 ';
  const MI_B = 'B5 G5:.5 A5:.5 B5:.5 G5:.5  A5 D5:.5 E5:.5 F#5:.5 D5:.5  G5 E5:.5 F#5:.5 G5:.5 D5:.5  C#5 B4:.5 C#5:.5 A4  ' +
               'A4:.5 B4:.5 C#5:.5 D5:.5 E5:.5 F#5:.5  G5 F#5 E5  F#5 A4 C#5  D5:3  D5 G4:.5 F#4:.5 G4  E5 G4:.5 F#4:.5 G4  D5 C5 B4  ' +
               'A4:.5 G4:.5 F#4:.5 G4:.5 A4  D4:.5 E4:.5 F#4:.5 G4:.5 A4:.5 B4:.5  C5 B4 A4  B4:.5 D5:.5 G4 F#4  G4:3 ';
  const MIC_A = 'G:3 G:3 C:3 G:3 Am:3 G:3 D:3 D:3 G:3 G:3 C:3 G:3 Am:3 G:3 D:3 G:3';
  const MIC_B = 'G:3 D:3 Em:3 A:3 A:3 Em:3 D:1 A:2 D:3 G:3 C:3 G:3 D:3 D:3 C:1 G:1 D:1 G:1 D:2 G:3';
  const minuet = {
    title: '미뉴에트', key: 7, by: '페촐트', style: 'waltz', bpm: 132, bar: 3, len: 144, pass: 48, show: { len: 24, at: [0, 24, 48, 72, 96, 120] },
    mel: line(MI_A + MI_B + MI_A), ch: chords(`${MIC_A} ${MIC_B} ${MIC_A}`),
  };

  /* ---------- 5. 백조의 호수 (4/4, 가단조로 옮김) ---------- */
  const SW_1 = 'E5:2 A4:.5 B4:.5 C5:.5 D5:.5  E5:1.5 C5:.5 E5:1.5 C5:.5  E5:1.5 A4:.5 C5:.5 A4:.5 F4:.5 C5:.5 ';
  const SW_A = SW_1 + 'A4:2.5 D5:.5 C5:.5 B4:.5 ' + SW_1 + 'A4:4 ';
  const SW_B = 'B4:2 C5:.5 D5:.5 E5:.5 F5:.5  G5:2 F5:.5 E5:.5 F5:.5 G5:.5  A5:2 G5:.5 F5:.5 G5:.5 A5:.5 ';
  const swan = {
    title: '백조의 호수', key: 9, minor: 1, by: '차이콥스키', style: 'swan', bpm: 104, bar: 4, len: 96, pass: 64, show: { len: 16, at: [0, 16, 32, 48, 64, 80] },
    mel: line(SW_A + SW_B + 'B5:1.5 A5:.5 E5:.5 C5:.5 B4:.5 A4:.5 ' + SW_B + 'B5:2 A5 E5 ' + SW_A),
    ch: chords('Am:4 Am:4 F:4 Am:2 E:2 Am:4 Am:4 F:4 Am:4  G:4 C:4 F:4 E:4 G:4 C:4 F:4 E:4  Am:4 Am:4 F:4 Am:2 E:2 Am:4 Am:4 F:4 Am:4'),
  };

  /* ---------- 6. 엘리제를 위하여 (3/8, 1박 = 8분음표) ---------- */
  const EL_H = 'E5 D#5 E5 B4 D5 C5  A4:2 r C4 E4 A4  B4:2 r E4 G#4 B4  C5:2 r E4 E5 D#5 ' +
               'E5 D#5 E5 B4 D5 C5  A4:2 r C4 E4 A4  B4:2 r E4 C5 B4 ';
  const EL_1 = 'A4:4 E5 D#5 ', EL_2 = 'A4:2 r B4 C5 D5 ';
  const EL_B = 'E5:3 G4 F5 E5  D5:3 F4 E5 D5  C5:3 E4 D5 C5  B4:2 r E4 E5:2  r E5 E6:2 r D#5  E5:2 r D#5 E5 D#5 ';
  const elMel = line(EL_H + EL_1 + EL_H + EL_2 + EL_B + EL_H + EL_1, .5);
  const EC_A = '-:3 Am:3 E:3 Am:3 -:3 Am:3 E:3 Am:3';
  const elCh = chords(`${EC_A} ${EC_A} C:3 G:3 Am:3 E:3 -:3 -:3 ${EC_A}`);
  const elise = {
    title: '엘리제를 위하여', key: 9, minor: 1, by: '베토벤', style: 'elise', bpm: 144, bar: 3, len: 180, loop: 90, pass: 90, show: { len: 24, at: [0, 24, 66, 90, 114, 156] },
    mel: [...line('E5 D#5', .5, -1), ...rep(elMel, 90, 2)], ch: repC(elCh, 90, 2),
  };

  /* ---------- 7. 캉캉 (2/4, 점점 빠르게) ---------- */
  const CC_1 = 'C5:4  D5 F5 E5 D5  G5:2 G5:2  G5 A5 E5 F5  D5:2 D5:2  D5 F5 E5 D5 ';
  const ccMel = line(CC_1 + 'C5 C6 B5 A5  G5 F5 E5 D5 ' + CC_1 + 'C5 G5 D5 E5  C5:4 ', .5);
  const ccCh = chords('C:2 G:2 C:2 C:2 G:2 G:2 C:2 G:2  C:2 G:2 C:2 C:2 G:2 G:2 C:1 G:1 C:2');
  const cancan = {
    title: '캉캉', key: 0, by: '오펜바흐', style: 'galop', bpm: 128, bar: 2, accel: .16, len: 160, pass: 64, show: { len: 32, at: [0, 32, 64, 96, 128] },
    mel: rep(ccMel, 32, 5), ch: repC(ccCh, 32, 5),
  };

  /* ---------- 8. 터키 행진곡 (2/4) ---------- */
  const TK_C = 'B4:.25 A4:.25 G#4:.25 A4:.25 ';
  const TK_1 = 'C5:.5 r:.5 D5:.25 C5:.25 B4:.25 C5:.25  E5:.5 r:.5 F5:.25 E5:.25 D#5:.25 E5:.25  B5:.25 A5:.25 G#5:.25 A5:.25 B5:.25 A5:.25 G#5:.25 A5:.25 ';
  const TK_2 = 'C6 A5:.5 C6:.5  B5:.5 A5:.5 G5:.5 A5:.5  B5:.5 A5:.5 G5:.5 A5:.5  B5:.5 A5:.5 G5:.5 F#5:.5  E5 ';
  const TK_3 = 'G5:.5 G5:.5 A5:.25 G5:.25 F5:.25 E5:.25  D5 ', TK_4 = 'E5:.5 E5:.5 F5:.25 E5:.25 D5:.25 C5:.25  B4 ';
  const tkMel = line(TK_C + TK_1 + TK_2 + TK_C + TK_1 + TK_2 + 'E5:.5 F5:.5 ' + TK_3 + 'E5:.5 F5:.5 ' + TK_3 + 'C5:.5 D5:.5 ' + TK_4 + 'C5:.5 D5:.5 ' + TK_4 + TK_C +
    TK_1 + 'C6 A5:.5 B5:.5  C6:.5 B5:.5 A5:.5 G#5:.5  A5:.5 E5:.5 F5:.5 D5:.5  C5 B4  A4 ', 1, -1);
  const TKC_1 = 'Am:8 Em:4 B:2 Em:2';
  const tkCh = chords(`${TKC_1} ${TKC_1} C:2 G:2 C:2 G:2 Am:2 E:2 Am:2 E:2 Am:6 F:2 E:2 Am:1 Dm:1 Am:1 E:1 Am:2`);
  const turca = {
    title: '터키 행진곡', key: 9, minor: 1, by: '모차르트', style: 'turk', wide: 1.14, bpm: 108, bar: 2, len: 128, pass: 64, show: { len: 32, at: [0, 32, 64, 96] },
    mel: rep(tkMel, 64, 2), ch: repC(tkCh, 64, 2),
  };

  /* ---------- 9. 산왕의 궁전에서 (4/4, 점점 빠르게) ---------- */
  const MK_A = 'A4 B4 C5 D5 E5 C5 E5:2  Eb5 B4 Eb5:2 D5 Bb4 D5:2  A4 B4 C5 D5 E5 C5 E5 A5  G5 E5 C5 E5 G5:4 ';
  const MK_B = 'E5 F#5 G#5 A5 B5 G#5 B5:2  C6 G#5 C6:2 B5 G#5 B5:2  E5 F#5 G#5 A5 B5 G#5 B5:2  C6 G#5 C6:2 B5:4 ';
  const MC_A = 'Am:4 Eb:2 Bb:2 Am:4 C:4', MC_B = 'E:4 Am:2 E:2 E:4 Am:2 E:2';
  const king = {
    title: '산왕의 궁전에서', key: 9, minor: 1, by: '그리그', style: 'king', bpm: 120, bar: 4, accel: .2, len: 160, loop: 96, pass: 96, show: { len: 32, at: [0, 32, 64, 96, 128] },
    mel: line(MK_A + MK_A + MK_B + MK_B + MK_A + MK_A + MK_A + MK_A + MK_B + MK_B, .5),
    ch: chords([MC_A, MC_A, MC_B, MC_B, MC_A, MC_A, MC_A, MC_A, MC_B, MC_B].join(' ')),
  };

  /* ---------- 대장이 망쳐 놓은 노래: 으뜸음은 그대로 두고 밝은 음만 반음씩 내려 단조로 만들고, 느리게 ----------
     장조는 3·6·7음을, 이미 단조인 곡은 2·7음을 내려 더 어둡게 한다 */
  const gloom = song => {
    const key = song.key || 0, low = song.minor ? { 2: 1, 4: 3, 9: 8, 11: 10 } : { 4: 3, 9: 8, 11: 10 }, len = song.loop || song.pass;
    const dim = m => { const d = ((m - key) % 12 + 12) % 12; return m - d + (low[d] ?? d); };
    const ch = c => { if (!c) return c; const root = dim(c.root + 12), iv = c.iv.map(i => ((dim(c.root + 12 + i) - root) % 12 + 12) % 12).sort((a, b) => a - b); return { ...c, root: root % 12, iv }; };
    return { title: song.title, style: 'gloom', bar: song.bar, len, loop: len, slow: .88, mel: song.mel.filter(n => n.b >= 0 && n.b < len).map(n => ({ ...n, m: dim(n.m) })), ch: song.ch.filter(q => q.b < len).map(q => ({ ...q, c: ch(q.c) })) };
  };
  /* 되찾은 노래: 대장의 기분이 풀리면 원래의 밝은 곡이 합창과 함께 터져 나온다 */
  const reprise = song => ({ ...song, auto: 1, choir: 1, grand: 1, heat: 1, len: song.loop || song.pass, loop: song.loop || song.pass, pass: 1e9, mel: song.mel.filter(n => n.b >= 0 && n.b < (song.loop || song.pass)) });

  /* ---------- 음악회: 먹은 음표는 피아노로, 놓친 음표는 친구들의 콧노래로 ---------- */
  const concert = (song, got) => {              // got = 먹은 음표의 곡 안 박자(Set). 가장 잘한 대목을 고른다
    const { len, at } = song.show, key = n => n.b.toFixed(3);
    let best = at[0], top = -1;
    for (const a of at) { const q = song.mel.filter(n => n.b >= a && n.b < a + len), r = q.filter(n => got.has(key(n))).length / q.length; if (r > top + .001) { top = r; best = a; } }
    return {
      title: song.title, style: song.style, bar: song.bar, len, auto: 1, choir: 1, grand: 1, bpm: song.bpm * .96, heat: 1,
      mel: song.mel.filter(n => n.b >= best && n.b < best + len).map(n => ({ ...n, b: n.b - best, miss: !got.has(key(n)) })),
      ch: [{ b: 0, c: chordAt(song.ch, best) }, ...song.ch.filter(q => q.b > best && q.b < best + len).map(q => ({ ...q, b: q.b - best }))],
    };
  };
  // 브람스의 자장가 (3/4) — 타이틀과 엔딩
  const LU = 'A4:.5 A4:.5 C5:1.5 A4:.5 A4 C5:2 A4:.5 C5:.5 F5 E5:1.5 D5:.5 D5 C5 G4:.5 A4:.5 ' +
             'Bb4 G4 G4:.5 A4:.5 Bb4:2 G4:.5 Bb4:.5 E5:.5 D5:.5 C5 E5 F5:2 A4:.5 A4:.5';
  const lullaby = {
    title: '자장가', style: 'lull', bpm: 76, bar: 3, len: 24, auto: 1,
    mel: line(LU, 1, -1), ch: chords('F:3 F:3 F:3 C:3 C:3 C:3 C:3 F:3'),
  };

  return { midi, chordAt, concert, gloom, reprise, lullaby, all: [twinkle, arirang, ode, minuet, swan, elise, cancan, turca, king] };
})();

/* 색깔 음표: 도레미파솔라시를 색으로 익히도록 음마다 색이 정해져 있습니다. */
const NOTE_NAMES = ['도', '도#', '레', '레#', '미', '파', '파#', '솔', '솔#', '라', '라#', '시'];
const NOTE_COLORS = ['#ff5d5d', '#ff7a4d', '#ff9f3d', '#ffbd3d', '#ffdc4a', '#8ddb5a', '#5fd08a',
                     '#3fc7b8', '#4ab0e8', '#7d8cf5', '#a57cf0', '#ff7fc0'];
