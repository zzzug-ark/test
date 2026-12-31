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

  /* ---------- 1막: 작은 별 (4/4) ---------- */
  const TW_A = 'C5 C5 G5 G5 A5 A5 G5:2 F5 F5 E5 E5 D5 D5 C5:2';
  const TW_B = 'G5 G5 F5 F5 E5 E5 D5:2 G5 G5 F5 F5 E5 E5 D5:2';
  const twMel = line(TW_A + ' ' + TW_B + ' ' + TW_A);
  const TWC_A = 'C:4 F:2 C:2 F:2 C:2 G:2 C:2';
  const TWC_B = 'C:2 F:2 C:2 G:2 C:2 F:2 C:2 G:2';
  const twCh = chords(`${TWC_A} ${TWC_B} ${TWC_A}`);

  // 변주 1: 한 옥타브 위에서 메아리
  const echo = mel => mel.flatMap(n => n.d >= 2
    ? [{ ...n, d: .5 }, { b: n.b + .5, d: .5, m: n.m + 12 }, { b: n.b + 1, d: 1, m: n.m }]
    : [{ ...n, d: .5 }, { b: n.b + .5, d: .5, m: n.m + 12 }]);
  // 변주 2: 화음 구슬 굴리기 (바로 아래 화음 구성음과 번갈아)
  const below = (m, c) => {
    for (let k = m - 1; k > m - 12; k--) if (c.iv.some(i => (c.root + i) % 12 === k % 12)) return k;
    return m - 12;
  };
  const roll = (mel, ch) => mel.flatMap(n => {
    const lo = below(n.m, chordAt(ch, n.b));
    return n.d >= 2
      ? [{ ...n, d: .5 }, { b: n.b + .5, d: .5, m: lo }, { b: n.b + 1, d: 1, m: n.m }]
      : [{ ...n, d: .5 }, { b: n.b + .5, d: .5, m: lo }];
  });
  const twinkle = {
    title: '작은 별', by: '프랑스 민요', style: 'box', bpm: 104, bar: 4,
    len: 144, loop: 48, pass: 48,
    mel: [...twMel, ...shift(echo(twMel), 48), ...shift(roll(twMel, twCh), 96)],
    ch: [...twCh, ...shiftC(twCh, 48), ...shiftC(twCh, 96)],
  };

  /* ---------- 2막: 엘리제를 위하여 (3/8, 1박 = 8분음표) ---------- */
  const EL_H = 'E5 D#5 E5 B4 D5 C5  A4:2 r C4 E4 A4  B4:2 r E4 G#4 B4  C5:2 r E4 E5 D#5 ' +
               'E5 D#5 E5 B4 D5 C5  A4:2 r C4 E4 A4  B4:2 r E4 C5 B4 ';
  const EL_1 = 'A4:4 E5 D#5 ', EL_2 = 'A4:2 r B4 C5 D5 ';
  const EL_B = 'E5:3 G4 F5 E5  D5:3 F4 E5 D5  C5:3 E4 D5 C5  B4:2 r E4 E5:2  r E5 E6:2 r D#5  E5:2 r D#5 E5 D#5 ';
  const elMel = line(EL_H + EL_1 + EL_H + EL_2 + EL_B + EL_H + EL_1, .5);
  const EC_A = '-:3 Am:3 E:3 Am:3 -:3 Am:3 E:3 Am:3';
  const elCh = chords(`${EC_A} ${EC_A} C:3 G:3 Am:3 E:3 -:3 -:3 ${EC_A}`);
  const elPick = line('E5 D#5', .5, -1);
  const elise = {
    title: '엘리제를 위하여', by: '베토벤', style: 'elise', bpm: 150, bar: 3,
    len: 180, loop: 90, pass: 90,
    mel: [...elPick, ...elMel, ...shift(elMel, 90).map((n, i) => (i % 2 ? n : { ...n, oct: 1 }))],
    ch: [...elCh, ...shiftC(elCh, 90)],
  };

  /* ---------- 3막: 산왕의 궁전에서 (4/4, 점점 빠르게) ---------- */
  const MK_A = 'A4 B4 C5 D5 E5 C5 E5:2  Eb5 B4 Eb5:2 D5 Bb4 D5:2  A4 B4 C5 D5 E5 C5 E5 A5  G5 E5 C5 E5 G5:4 ';
  const MK_B = 'E5 F#5 G#5 A5 B5 G#5 B5:2  C6 G#5 C6:2 B5 G#5 B5:2  E5 F#5 G#5 A5 B5 G#5 B5:2  C6 G#5 C6:2 B5:4 ';
  const mkMel = line(MK_A + MK_A + MK_B + MK_B + MK_A + MK_A, .5);
  const mkMel2 = line(MK_A + MK_A + MK_B + MK_B, .5);
  const MC_A = 'Am:4 Eb:2 Bb:2 Am:4 C:4', MC_B = 'E:4 Am:2 E:2 E:4 Am:2 E:2';
  const mkCh = chords([MC_A, MC_A, MC_B, MC_B, MC_A, MC_A, MC_A, MC_A, MC_B, MC_B].join(' '));
  const king = {
    title: '산왕의 궁전에서', by: '그리그', style: 'king', bpm: 120, bar: 4, accel: .16,
    len: 160, loop: 96, pass: 96,
    mel: [...mkMel, ...shift(mkMel2, 96).map(n => ({ ...n, oct: 1 }))],
    ch: mkCh,
  };

  /* ---------- 음악회 · 타이틀 ---------- */
  const twShow = line(TW_A);
  const twinkleShow = {
    title: '작은 별', style: 'box', bpm: 100, bar: 4, len: 16, auto: 1, choir: 1,
    mel: twShow, ch: chords(TWC_A),
  };
  const elShow = line(EL_H + 'A4:6', .5);
  const eliseShow = {
    title: '엘리제를 위하여', style: 'elise', bpm: 138, bar: 3, len: 24, auto: 1, choir: 1,
    mel: elShow, ch: chords(EC_A),
  };
  const OD = 'E5 E5 F5 G5 G5 F5 E5 D5 C5 C5 D5 E5 E5:1.5 D5:.5 D5:2 ' +
             'E5 E5 F5 G5 G5 F5 E5 D5 C5 C5 D5 E5 D5:1.5 C5:.5 C5:2 ';
  const OD_B = 'D5 D5 E5 C5 D5 E5:.5 F5:.5 E5 C5 D5 E5:.5 F5:.5 E5 D5 C5 D5 G4:2 ' +
               'E5 E5 F5 G5 G5 F5 E5 D5 C5 C5 D5 E5 D5:1.5 C5:.5 C5:2 ';
  const odC = 'C:4 G:4 Am:4 G:4 C:4 G:4 Am:4 G:2 C:2';
  const odeShow = {
    title: '환희의 송가', style: 'march', bpm: 132, bar: 4, len: 64, auto: 1, choir: 1,
    mel: line(OD + OD_B), ch: chords(`${odC} G:2 C:2 G:2 C:2 G:2 E:2 Am:2 G:2 C:4 G:4 Am:4 G:2 C:2`),
  };
  // 브람스의 자장가 (3/4) — 타이틀과 엔딩
  const LU = 'A4:.5 A4:.5 C5:1.5 A4:.5 A4 C5:2 A4:.5 C5:.5 F5 E5:1.5 D5:.5 D5 C5 G4:.5 A4:.5 ' +
             'Bb4 G4 G4:.5 A4:.5 Bb4:2 G4:.5 Bb4:.5 E5:.5 D5:.5 C5 E5 F5:2 A4:.5 A4:.5';
  const lullaby = {
    title: '자장가', style: 'lull', bpm: 76, bar: 3, len: 24, auto: 1,
    mel: line(LU, 1, -1), ch: chords('F:3 F:3 F:3 C:3 C:3 C:3 C:3 F:3'),
  };

  return { midi, chordAt, twinkle, elise, king, twinkleShow, eliseShow, odeShow, lullaby };
})();

/* 색깔 음표: 도레미파솔라시를 색으로 익히도록 음마다 색이 정해져 있습니다. */
const NOTE_NAMES = ['도', '도#', '레', '레#', '미', '파', '파#', '솔', '솔#', '라', '라#', '시'];
const NOTE_COLORS = ['#ff5d5d', '#ff7a4d', '#ff9f3d', '#ffbd3d', '#ffdc4a', '#8ddb5a', '#5fd08a',
                     '#3fc7b8', '#4ab0e8', '#7d8cf5', '#a57cf0', '#ff7fc0'];
