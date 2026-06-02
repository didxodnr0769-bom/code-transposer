// 코드 선택/오프셋/즐겨찾기 상태 관리 (localStorage 영속화)
//
// 상태 형태:
//   {
//     selection: string[],          // 선택된 코드 라벨 (예: ["C", "Am", "F", "G"])
//     offset: number,               // -11 ~ +11 정수 (반음)
//     useFlats: boolean,            // ♯/♭ 표기 선호
//     favorites: [{ id, ts, name, chords, offset, useFlats }],
//   }

const STORAGE_KEY = 'chord-transposer:v1';
const OFFSET_MIN = -11;
const OFFSET_MAX = 11;

const makeId = () => Math.random().toString(36).slice(2, 10);

function defaultState() {
  return {
    selection: [],
    offset: 0,
    useFlats: false,
    favorites: [],
  };
}

let state = load();
const listeners = new Set();

function load() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return defaultState();
    const data = JSON.parse(raw);
    if (!data || typeof data !== 'object') return defaultState();
    const fresh = defaultState();
    return {
      selection: Array.isArray(data.selection) ? data.selection.filter((s) => typeof s === 'string') : fresh.selection,
      offset: Number.isInteger(data.offset) ? clampOffset(data.offset) : fresh.offset,
      useFlats: typeof data.useFlats === 'boolean' ? data.useFlats : fresh.useFlats,
      favorites: Array.isArray(data.favorites) ? data.favorites.filter(isValidFavorite) : fresh.favorites,
    };
  } catch {
    return defaultState();
  }
}

function isValidFavorite(e) {
  return e && typeof e === 'object'
    && typeof e.id === 'string'
    && typeof e.name === 'string'
    && Array.isArray(e.chords)
    && Number.isInteger(e.offset);
}

function clampOffset(n) {
  return Math.max(OFFSET_MIN, Math.min(OFFSET_MAX, n | 0));
}

function persist() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // 용량 초과 등 — 무시
  }
}

function emit() {
  for (const fn of listeners) {
    try { fn(state); } catch { /* listener errors must not break others */ }
  }
}

export function subscribe(fn) {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

export function getState() { return state; }

/** 변경 없이 저장만 (이름 인라인 편집 등 caret 보호용) */
export function persistNow() { persist(); }

// ---------- selection ----------

export function toggleChord(label) {
  const idx = state.selection.indexOf(label);
  if (idx >= 0) state.selection.splice(idx, 1);
  else state.selection.push(label);
  persist(); emit();
}

export function clearSelection() {
  state.selection = [];
  persist(); emit();
}

// ---------- offset ----------

export function adjustOffset(delta) {
  state.offset = clampOffset(state.offset + (delta | 0));
  persist(); emit();
}

export function setOffset(n) {
  state.offset = clampOffset(n);
  persist(); emit();
}

export function resetOffset() {
  if (state.offset === 0) return;
  state.offset = 0;
  persist(); emit();
}

// ---------- 표기 ----------

export function toggleFlats() {
  state.useFlats = !state.useFlats;
  persist(); emit();
}

// ---------- 즐겨찾기 ----------

export function addFavorite(name) {
  const trimmed = String(name || '').trim();
  if (!trimmed) return null;
  if (state.selection.length === 0) return null;
  const entry = {
    id: makeId(),
    ts: Date.now(),
    name: trimmed,
    chords: state.selection.slice(),
    offset: state.offset,
    useFlats: state.useFlats,
  };
  state.favorites.unshift(entry);
  persist(); emit();
  return entry.id;
}

export function renameFavorite(id, name) {
  const f = state.favorites.find((x) => x.id === id);
  if (!f) return;
  const trimmed = String(name || '').trim();
  if (!trimmed) return;
  f.name = trimmed;
  persist(); emit();
}

export function removeFavorite(id) {
  const idx = state.favorites.findIndex((f) => f.id === id);
  if (idx < 0) return;
  state.favorites.splice(idx, 1);
  persist(); emit();
}

// ---------- 항목 복원 ----------

export function applyEntry(entry) {
  if (!entry || !Array.isArray(entry.chords)) return;
  state.selection = entry.chords.slice();
  state.offset = clampOffset(entry.offset || 0);
  state.useFlats = !!entry.useFlats;
  persist(); emit();
}
