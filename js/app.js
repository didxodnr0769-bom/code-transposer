import { MAJOR_CHORDS, MINOR_CHORDS, sortChordLabels, transposeMany } from './transposer.js';
import * as store from './store.js';

// ---------- DOM helpers ----------

const $ = (sel) => document.querySelector(sel);

function el(tag, attrs = {}, ...kids) {
  const node = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs || {})) {
    if (v == null || v === false) continue;
    if (k === 'class') node.className = v;
    else if (k.startsWith('on') && typeof v === 'function') {
      node.addEventListener(k.slice(2).toLowerCase(), v);
    } else {
      node.setAttribute(k, v === true ? '' : v);
    }
  }
  for (const kid of kids) {
    if (kid == null) continue;
    node.append(kid instanceof Node ? kid : document.createTextNode(String(kid)));
  }
  return node;
}

function fmtOffset(n) {
  if (n === 0) return '+0';
  return n > 0 ? `+${n}` : `${n}`;
}

// ---------- 렌더링 ----------

function renderChordPicker() {
  const s = store.getState();
  const selected = new Set(s.selection);
  const draw = (containerId, chords) => {
    const root = document.getElementById(containerId);
    root.innerHTML = '';
    for (const label of chords) {
      const isActive = selected.has(label);
      root.appendChild(el('button', {
        type: 'button',
        class: 'chord-chip' + (isActive ? ' is-active' : ''),
        'data-chord': label,
        'aria-pressed': isActive ? 'true' : 'false',
        onclick: () => store.toggleChord(label),
      }, label));
    }
  };
  draw('chord-grid-major', MAJOR_CHORDS);
  draw('chord-grid-minor', MINOR_CHORDS);
}

function renderControls() {
  const s = store.getState();
  const disp = $('#offset-display');
  disp.textContent = fmtOffset(s.offset);
  disp.classList.toggle('is-zero', s.offset === 0);

  const toggle = $('#toggle-flats');
  toggle.dataset.active = s.useFlats ? 'flat' : 'sharp';
  toggle.setAttribute('title', s.useFlats ? '플랫(♭) 표기 — 클릭해서 ♯로 전환' : '샵(♯) 표기 — 클릭해서 ♭로 전환');
}

function renderResult() {
  const s = store.getState();
  const empty = $('#result-empty');
  const table = $('#result-table');
  const addFav = $('#add-favorite');
  const copyBtn = $('#copy-result');

  if (s.selection.length === 0) {
    empty.classList.remove('is-hidden');
    table.classList.add('is-hidden');
    table.querySelector('tbody').innerHTML = '';
    addFav.disabled = true;
    copyBtn.disabled = true;
    return;
  }

  empty.classList.add('is-hidden');
  table.classList.remove('is-hidden');
  const tbody = table.querySelector('tbody');
  tbody.innerHTML = '';
  const mappings = transposeMany(sortChordLabels(s.selection), s.offset, s.useFlats);
  for (const m of mappings) {
    tbody.appendChild(el('tr', null,
      el('td', { class: 'col-from' }, m.from),
      el('td', { class: 'col-arrow' }, '→'),
      el('td', { class: 'col-to' }, m.to),
    ));
  }
  addFav.disabled = false;
  copyBtn.disabled = false;
}

function renderFavorites() {
  const list = $('#favorites-list');
  list.innerHTML = '';
  const favs = store.getState().favorites;
  if (favs.length === 0) {
    list.appendChild(el('li', { class: 'entry-empty' }, '아직 즐겨찾기가 없어요.'));
    return;
  }
  for (const f of favs) {
    list.appendChild(renderEntryItem({
      entry: f,
      titleText: f.name,
      onRestore: () => store.applyEntry(f),
      onRename: () => {
        const next = prompt('즐겨찾기 이름', f.name);
        if (next == null) return;
        store.renameFavorite(f.id, next.trim());
      },
      onDelete: () => {
        if (confirm(`'${f.name}'을(를) 삭제할까요?`)) store.removeFavorite(f.id);
      },
    }));
  }
}

function renderEntryItem({ entry, titleText, onRestore, onRename, onDelete }) {
  const meta = `${entry.chords.join('·')}  ${fmtOffset(entry.offset)}`;
  const actions = [];
  if (onRename) {
    actions.push(el('button', {
      type: 'button',
      class: 'entry-icon-btn',
      title: '이름 변경',
      onclick: (e) => { e.stopPropagation(); onRename(); },
    }, '✎'));
  }
  actions.push(el('button', {
    type: 'button',
    class: 'entry-icon-btn is-danger',
    title: '삭제',
    onclick: (e) => { e.stopPropagation(); onDelete(); },
  }, '✕'));

  return el('li', { class: 'entry-item' },
    el('button', {
      type: 'button',
      class: 'entry-restore',
      title: '클릭해서 불러오기',
      onclick: onRestore,
    },
      el('span', { class: 'entry-name' }, titleText),
      el('span', { class: 'entry-meta' }, meta),
    ),
    el('div', { class: 'entry-actions' }, ...actions),
  );
}

function renderAll() {
  renderChordPicker();
  renderControls();
  renderResult();
  renderFavorites();
}

// ---------- 이벤트 바인딩 ----------

function bindEvents() {
  $('#key-down').addEventListener('click', () => store.adjustOffset(-1));
  $('#key-up').addEventListener('click', () => store.adjustOffset(+1));
  $('#reset-offset').addEventListener('click', () => store.resetOffset());
  $('#toggle-flats').addEventListener('click', () => store.toggleFlats());
  $('#clear-selection').addEventListener('click', () => store.clearSelection());

  $('#add-favorite').addEventListener('click', () => {
    const s = store.getState();
    if (s.selection.length === 0) return;
    const suggested = `${s.selection.join('·')} ${fmtOffset(s.offset)}`;
    const name = prompt('즐겨찾기 이름', suggested);
    if (name == null) return;
    const trimmed = name.trim();
    if (!trimmed) return;
    store.addFavorite(trimmed);
  });

  $('#copy-result').addEventListener('click', async () => {
    const s = store.getState();
    if (s.selection.length === 0) return;
    const mappings = transposeMany(sortChordLabels(s.selection), s.offset, s.useFlats);
    const text = mappings.map((m) => `${m.from} → ${m.to}`).join('\n');
    try {
      await navigator.clipboard.writeText(text);
      flashCopyStatus('복사됨');
    } catch {
      flashCopyStatus('복사 실패');
    }
  });

  // 키보드 단축키: ↑/↓ 로 키 조정
  document.addEventListener('keydown', (e) => {
    const tag = (e.target && e.target.tagName) || '';
    if (tag === 'INPUT' || tag === 'TEXTAREA') return;
    if (e.key === 'ArrowDown') { e.preventDefault(); store.adjustOffset(-1); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); store.adjustOffset(+1); }
  });
}

let copyStatusTimer = null;
function flashCopyStatus(msg) {
  const node = $('#copy-status');
  node.textContent = msg;
  if (copyStatusTimer) clearTimeout(copyStatusTimer);
  copyStatusTimer = setTimeout(() => { node.textContent = ''; }, 1600);
}

// ---------- 초기화 ----------

bindEvents();
store.subscribe(renderAll);
renderAll();
