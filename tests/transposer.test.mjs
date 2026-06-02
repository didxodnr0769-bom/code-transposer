// transposer.js 단위 테스트 — Node 18+ 에서 직접 실행
//   node tests/transposer.test.mjs
//
// transposer.js 는 DOM 의존이 없는 순수 모듈이므로 Node 에서 그대로 import 가능.

import {
  ALL_CHORDS,
  MAJOR_CHORDS,
  MINOR_CHORDS,
  parseChord,
  sortChordLabels,
  transposeChord,
  transposeMany,
} from '../js/transposer.js';

let pass = 0, fail = 0;
function eq(label, got, want) {
  const ok = JSON.stringify(got) === JSON.stringify(want);
  if (ok) { pass++; console.log('  ok :', label); }
  else { fail++; console.log('FAIL :', label); console.log('  got :', got); console.log('  want:', want); }
}

// ---------- 1. ALL_CHORDS
console.log('# ALL_CHORDS');
eq('length is 24', ALL_CHORDS.length, 24);
eq('major count 12', MAJOR_CHORDS.length, 12);
eq('minor count 12', MINOR_CHORDS.length, 12);
eq('first major is C', MAJOR_CHORDS[0], 'C');
eq('first minor is Cm', MINOR_CHORDS[0], 'Cm');

// ---------- 2. parseChord
console.log('\n# parseChord');
eq('C', parseChord('C'), { root: 'C', isMinor: false });
eq('Cm', parseChord('Cm'), { root: 'C', isMinor: true });
eq('C#', parseChord('C#'), { root: 'C#', isMinor: false });
eq('C#m', parseChord('C#m'), { root: 'C#', isMinor: true });
eq('Bb (플랫 입력)', parseChord('Bb'), { root: 'Bb', isMinor: false });
eq('whitespace trim', parseChord(' Am '), { root: 'A', isMinor: true });
eq('invalid empty', parseChord(''), null);
eq('invalid letter', parseChord('H'), null);
eq('invalid extra qualif (m7)', parseChord('Cm7'), null);
eq('invalid slash chord', parseChord('C/G'), null);
eq('non-string', parseChord(null), null);

// ---------- 3. transposeChord
console.log('\n# transposeChord');
eq('C +4 = E', transposeChord('C', 4), 'E');
eq('C -4 = G# (샵 기본)', transposeChord('C', -4), 'G#');
eq('C -4 = Ab (플랫 모드)', transposeChord('C', -4, true), 'Ab');
eq('Am -4 = Fm', transposeChord('Am', -4), 'Fm');
eq('B +1 = C (랩어라운드)', transposeChord('B', 1), 'C');
eq('C -1 = B', transposeChord('C', -1), 'B');
eq('C 0 = C', transposeChord('C', 0), 'C');
eq('C +12 = C (모듈로)', transposeChord('C', 12), 'C');
eq('C -12 = C (음수 모듈로)', transposeChord('C', -12), 'C');
eq('C +13 = C# (+1과 동일)', transposeChord('C', 13), 'C#');
eq('F#m -2 = Em', transposeChord('F#m', -2), 'Em');
eq('Bb +2 = C (플랫 입력도 변환)', transposeChord('Bb', 2), 'C');
eq('Bb +2 플랫모드 = C', transposeChord('Bb', 2, true), 'C');
eq('파싱 불가는 원본 유지', transposeChord('Xyz', 3), 'Xyz');

// ---------- 4. transposeMany
console.log('\n# transposeMany');
eq('C·Am·F·G -4', transposeMany(['C', 'Am', 'F', 'G'], -4), [
  { from: 'C',  to: 'G#' },
  { from: 'Am', to: 'Fm' },
  { from: 'F',  to: 'C#' },
  { from: 'G',  to: 'D#' },
]);
eq('빈 배열', transposeMany([], 3), []);
eq('offset 0 = from === to', transposeMany(['C', 'Am'], 0), [
  { from: 'C',  to: 'C'  },
  { from: 'Am', to: 'Am' },
]);
eq('플랫 모드', transposeMany(['C', 'Am'], -4, true), [
  { from: 'C',  to: 'Ab' },
  { from: 'Am', to: 'Fm' },
]);

// ---------- 5. sortChordLabels
console.log('\n# sortChordLabels');
eq('선택 순서와 무관하게 음계순 정렬', sortChordLabels(['E', 'C', 'D']), ['C', 'D', 'E']);
eq('마이너는 같은 루트의 메이저 뒤', sortChordLabels(['Dm', 'C#m', 'D', 'C']), ['C', 'C#m', 'D', 'Dm']);
eq('플랫 입력도 동일 인덱스로 정렬', sortChordLabels(['Bb', 'F', 'Abm']), ['F', 'Abm', 'Bb']);
eq('파싱 불가 라벨은 뒤로 유지', sortChordLabels(['E', 'Xyz', 'C']), ['C', 'E', 'Xyz']);

// ---------- 결과
console.log(`\n# 결과: ${pass} passed, ${fail} failed`);
if (fail > 0) process.exit(1);
