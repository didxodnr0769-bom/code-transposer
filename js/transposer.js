// 코드 이조(transpose) 순수 모듈. DOM 의존 없음 — Node 에서 그대로 import 가능.
//
// 범위: 메이저/마이너 24개 코드만 다룬다 (C, C#, ..., B / Cm, C#m, ..., Bm).
// 슬래시 코드, 7th, sus 등은 범위 밖.

export const NOTES_SHARP = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];
export const NOTES_FLAT  = ['C', 'Db', 'D', 'Eb', 'E', 'F', 'Gb', 'G', 'Ab', 'A', 'Bb', 'B'];

// 입력 정규화용: 플랫/샵을 동일 인덱스로 매핑
const NOTE_INDEX = {
  'C': 0, 'B#': 0,
  'C#': 1, 'Db': 1,
  'D': 2,
  'D#': 3, 'Eb': 3,
  'E': 4, 'Fb': 4,
  'F': 5, 'E#': 5,
  'F#': 6, 'Gb': 6,
  'G': 7,
  'G#': 8, 'Ab': 8,
  'A': 9,
  'A#': 10, 'Bb': 10,
  'B': 11, 'Cb': 11,
};

// UI 칩 렌더용 — 메이저 12 + 마이너 12 = 24개
export const MAJOR_CHORDS = NOTES_SHARP.slice();
export const MINOR_CHORDS = NOTES_SHARP.map((n) => n + 'm');
export const ALL_CHORDS = [...MAJOR_CHORDS, ...MINOR_CHORDS];

const CHORD_RE = /^([A-G](?:#|b)?)(m)?$/;

/** 코드 라벨을 파싱. 형식이 맞지 않으면 null. */
export function parseChord(label) {
  if (typeof label !== 'string') return null;
  const m = label.trim().match(CHORD_RE);
  if (!m) return null;
  const root = m[1];
  if (!(root in NOTE_INDEX)) return null;
  return { root, isMinor: m[2] === 'm' };
}

function mod12(n) {
  return ((n % 12) + 12) % 12;
}

/** 단일 코드 라벨을 semitones 만큼 이조해서 새 라벨로 반환.
 *  파싱 불가하면 원본을 그대로 반환 (UI 상에서 항상 매핑이 표시되도록). */
export function transposeChord(label, semitones, useFlats = false) {
  const parsed = parseChord(label);
  if (!parsed) return label;
  const idx = mod12(NOTE_INDEX[parsed.root] + semitones);
  const scale = useFlats ? NOTES_FLAT : NOTES_SHARP;
  return scale[idx] + (parsed.isMinor ? 'm' : '');
}

/** 코드 라벨을 C, C#m, D... 순으로 비교. 파싱 불가 라벨은 뒤로 보낸다. */
export function compareChordLabels(a, b) {
  const pa = parseChord(a);
  const pb = parseChord(b);
  if (!pa && !pb) return 0;
  if (!pa) return 1;
  if (!pb) return -1;

  const rootDiff = NOTE_INDEX[pa.root] - NOTE_INDEX[pb.root];
  if (rootDiff !== 0) return rootDiff;
  return Number(pa.isMinor) - Number(pb.isMinor);
}

/** 선택 순서와 무관하게 코드 라벨 배열을 음계 순으로 정렬한 복사본을 반환. */
export function sortChordLabels(labels) {
  return labels.slice().sort(compareChordLabels);
}

/** 코드 라벨 배열을 일괄 이조. {from, to} 매핑 배열을 반환. */
export function transposeMany(labels, semitones, useFlats = false) {
  return labels.map((label) => ({
    from: label,
    to: transposeChord(label, semitones, useFlats),
  }));
}
