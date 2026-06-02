# CLAUDE.md

이 프로젝트에서 변경 작업을 시작하기 전에 읽어두세요. 사용자용 안내는 `README.md`.

## 프로젝트 개요

악보 코드 이조(transpose)를 빠르게 확인하는 정적 웹 도구. 사용자가 화면에서 코드 칩을 골라 선택하고 ▼/▲ 버튼으로 키를 조정하면 `원본 → 이조` 매핑이 표로 즉시 표시된다. 자주 쓰는 변환은 즐겨찾기에 이름을 붙여 저장한다.

Vanilla JS(ESM) + HTML + CSS, 빌드 도구 없음, 의존성 0개, GitHub Pages 배포 호환. `07_curl_parser` 와 같은 패턴.

## 모듈 구조 & 책임

| 파일 | 역할 |
|---|---|
| `index.html` | 정적 골격. 코드 칩 영역·컨트롤·결과 표·즐겨찾기 사이드바 컨테이너만. 리스트는 JS 가 채움. |
| `styles.css` | 미니멈 라이트 테마. `:root` CSS 변수로 색/여백/모노폰트 정의. `07_curl_parser` 와 톤 일치. |
| `js/transposer.js` | **DOM 의존 없는 순수 모듈.** `NOTES_SHARP/FLAT`, `MAJOR_CHORDS`, `MINOR_CHORDS`, `ALL_CHORDS`, `parseChord`, `transposeChord`, `transposeMany` export. Node 에서 그대로 import 가능 → 단위 테스트 대상. |
| `js/store.js` | 상태(selection/offset/useFlats/favorites)와 `localStorage` 영속화. 변경 알림은 `subscribe(fn)`. 키: `chord-transposer:v1`. |
| `js/app.js` | DOM 렌더링 + 이벤트 바인딩. store 구독, transposer 호출. 영역별 부분 렌더 함수 (`renderChordPicker`, `renderControls`, `renderResult`, `renderFavorites`, `renderAll`). |
| `tests/transposer.test.mjs` | transposer 모듈 단위 테스트. `node tests/transposer.test.mjs`. |

## 데이터 흐름

```
[코드 칩 클릭]      → store.toggleChord()    → emit → renderAll
[▼/▲ 클릭, ↑/↓]    → store.adjustOffset(±1) → emit → renderAll
[♯/♭ 토글]         → store.toggleFlats()    → emit → renderAll
[리셋]             → store.resetOffset()    → emit → renderAll
[즐겨찾기 추가]    → prompt → store.addFavorite(name)
[즐겨찾기 불러오기]→ store.applyEntry(entry) → emit → renderAll
[이름 변경/삭제]   → store.renameFavorite() / removeFavorite()
```

핵심 상태 객체 (localStorage 키 `chord-transposer:v1`):

```
{
  selection: string[],     // ["C", "Am", "F", "G"]
  offset: number,          // -11 ~ +11
  useFlats: boolean,       // ♯ vs ♭ 표기 선호
  favorites: [
    { id, ts, name, chords, offset, useFlats }  // 명시적, 무제한
  ]
}
```

## 핵심 디자인 결정 (변경 전 반드시 읽기)

### 1. `useFlats` 토글은 본질적 이조 동작이 아니라 표기 선호

♯/♭ 토글은 같은 음을 다른 라벨로 표시할 뿐 매핑 자체를 바꾸지 않는다. 단, 즐겨찾기 항목에는 그 때의 useFlats 도 함께 저장해서 불러올 때 사용자가 봤던 그 상태를 그대로 재현한다.

### 2. `parseChord` 실패 시 `transposeChord` 는 원본을 그대로 반환

UI 상에서 매핑 표시는 항상 `from → to` 두 칸으로 나타나므로, 파싱 실패 시 빈 칸이 생기지 않도록 원본을 돌려준다. 현재 UI 에서는 24 개 라벨만 클릭으로 추가 가능해서 실제로는 발생하지 않지만, 향후 텍스트 입력이 추가될 때를 대비한 방어 코드.

### 3. 코드 범위 한정 — 메이저/마이너 24 개만

`CHORD_RE = /^([A-G](?:#|b)?)(m)?$/`. 7th, sus, dim, 슬래시 코드는 의도적으로 범위 밖. 사양이 단순하면 파싱·이조·UI 모두 단순해진다.

### 4. localStorage 로드 시 누락/오염 데이터 방어

`store.js` 의 `load()` 는 각 필드를 개별 검증한다. 오래된 형식이나 손상된 JSON 이 와도 기본값으로 폴백한다. `isValidFavorite` 가 즐겨찾기 항목 한 개씩 형태를 검사. 이전 버전이 저장한 `history` 필드가 남아있어도 무시하고 새 스키마로 다시 쓴다.

### 5. `el(tag, attrs, ...kids)` 의 attrs null 가드

`el('tr', null, ...)` 처럼 명시적으로 null 을 넘기는 호출도 안전하도록 `Object.entries(attrs || {})` 로 처리한다. JS 의 default parameter 는 `undefined` 일 때만 적용되므로 null 가드는 별도로 필요하다.

## 향후 확장 후보

- 7th, sus4, dim 등 확장 코드 퀄리티
- 슬래시 코드 (`C/G`)
- 직접 입력 텍스트박스로 임의 코드 추가
- 즐겨찾기 그룹/태그/정렬
- 카포 위치 자동 계산
- 결과를 이미지/PDF 로 내보내기
