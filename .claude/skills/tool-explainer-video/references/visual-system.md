# 비주얼 시스템

## 1. 디자인 토큰 (기본값 — 브랜드 지정 시 교체)

| 토큰 | Light 테마 | Dark 테마 |
|---|---|---|
| `--bg` | `#F5F1E8` (크림) | `#16171A` |
| `--dot` | `#D9D3C4` 2px, 24px 간격 | `#2A2C31` |
| `--card` | `#FFFFFF` | `#24262B` |
| `--ink` | `#111111` | `#F2F2F2` |
| `--sub` | `#6B6B6B` | `#9A9A9A` |
| `--accent` (연결선·레드박스) | `#E5484D` | `#FF5A5F` |
| `--ok` | `#30A46C` | `#3DD68C` |
| `--highlight` (형광펜) | `#FFE066` 70% | `#FFD43B` 60% |
| `--chapter-bg` | `#2B2D31` | `#0E0F11` |
| 폰트 | Pretendard (본문 500, 제목 800) | 동일 |
| 카드 반경 / 그림자 | 24px / `0 8px 30px rgba(0,0,0,.08)` | 24px / `0 8px 30px rgba(0,0,0,.4)` |
| 안전 영역 | 좌우 120px, 상하 80px, 하단 자막영역 160px 비움 | 동일 |

## 2. 장면 템플릿 카탈로그

| ID | 이름 | 용도 | 주요 파라미터 |
|---|---|---|---|
| T01 | `title_card` | 오프닝 날짜/로고 카드 | `logo`, `title`, `date` |
| T02 | `presenter` | 진행자 풀샷 / 분할 | `video`, `layout: full\|split-right`, `left_graphic` |
| T03 | `big_text` | 핵심 문장 + 형광펜 스윕 | `text`, `highlight`(부분 문자열), `badge`(예 "WHAT") |
| T04 | `outro` | 구독 유도·감사 카드 | `text`, `channel` |
| T05 | `numbered_pills` | `01—02—03` 필 카드, 빨간 연결선, 마지막 다크 | `items[{icon,label}]`, `dark_last` |
| T06 | `speech_bubble` | 시청자 공감 질문 말풍선 | `text` |
| T07 | `compare_windows` | 좌 ✕ / 우 ✓ 두 창 | `left{title,lines}`, `right{title,lines}` |
| T08 | `screen_window` | 맥OS 창 안 화면녹화 + 레드박스·줌·블러 | `video`(또는 `image`), `video_start`, `video_speed`, `boxes[{t,x,y,w,h}]`(%), `zoom{t,scale,x,y}`, `blur[{x,y,w,h}]`(개인정보), `caption`, `title` |
| T09 | `phone_chat` | 폰 목업: 프롬프트 타이핑 → 응답 | `prompt`, `reply`, `side_cards[]` |
| T10 | `flow_diagram` | A → B → C 흐름/구조도 | `nodes[]`, `edges[]` |
| T11 | `timeline` | 가로/세로 타임라인 | `events[{date,label}]` |
| T12 | `icon_hero` | 3D 아이콘/마스코트 중앙 + 캡션 | `image`, `caption` |
| T13 | `logo_grid` | 파트너/서비스 로고 그리드 | `logos[]`, `columns` |
| T14 | `counter` | 숫자 롤링 0→N | `from`, `to`, `unit`, `label` |
| T15 | `gauge_chart` | 게이지/막대/도넛 | `type`, `values[]` |
| T16 | `chapter_divider` | 다크 `CHAPTER 0N` + CONTENTS 목록(완료 ✓, 현재 빨강) | `index`, `title`, `contents[]` |
| CLIP | `external_clip` | Motion Reel·Remotion 등 외부 도구 완성 클립을 전체 화면으로 (`toolchain.md`) | `clip`, `clip_audio` |

### 진행자 오버레이 (전 템플릿 공통 옵션)
| 모드 | 규칙 |
|---|---|
| `pip` | 지름 260px 원형, 우하단(자막과 겹치면 우상단), 흰 테두리 4px |
| `split` | T02 split-right: 인물 우측 50%, 좌측 그래픽. 그래픽 전용 장면은 우상단 사각 PiP 320×180 |
| `faceless` | 오버레이 없음 |

## 3. 모션 규칙

| 항목 | 값 |
|---|---|
| 카드 등장 | fade + translateY(24px→0), 400ms, `cubic-bezier(.2,.8,.2,1)` |
| 순차 등장 간격 | 250~400ms (나레이션 단어 타이밍에 맞추면 베스트) |
| 연결선 그리기 | stroke-dashoffset 500ms |
| 형광펜 스윕 | 좌→우 width 0→100%, 450ms, 텍스트 등장 300ms 후 |
| 레드박스 | 2px→4px 펄스 1회, 0.5초 유지 후 상주 |
| 줌 | 화면녹화 영역 1.0→1.6, 600ms ease-in-out |
| 장면 전환 | 기본 하드컷. 챕터 카드 앞뒤만 200ms 크로스페이드 |
| 장면 끝 여유 | 나레이션 종료 후 0.3초 홀드 |

## 4. 에셋 생성 가이드

| 에셋 | 방법 | 비고 |
|---|---|---|
| 3D 아이콘(동전·달력·모니터) | `generate_image` 저가 모델, "3D clay icon, soft beige, isolated, transparent bg" → `remove_background` | 채널 공용 세트로 재사용 |
| 마스코트 | 브리프에서 유무 확정 후 1회 생성 → 캐릭터 시트로 고정 | 타 채널/브랜드 마스코트 복제 금지 |
| 서비스 로고 | 공식 프레스킷/아이콘, 설명 목적 최소 크기 | |
| 화면녹화 | 사용자 제공 우선. 웹 서비스는 Playwright `recordVideo` | 개인정보 블러 |
| 진행자 | 사용자 촬영본 / (선택) AI 아바타 | 립싱크 아바타는 사용자 동의 시만 |
