---
name: tool-explainer-video
description: 한국어 "AI 툴/서비스 출시 해설·사용법 가이드" 유튜브 롱폼(16:9, 5~18분)을 만든다. 모션그래픽 카드(점 패턴 배경·흰 카드·맥OS 창·번호 필 카드·챕터 구분 카드) + 화면 녹화 데모 + 나레이션(TTS) + 자막 + 선택적 진행자 PiP 포맷. "툴 소개 영상", "출시 해설 영상", "사용법 가이드 영상", "AI 서비스 리뷰 롱폼", "이런 형식으로 영상 만들어줘(유튜브 IT 해설)" 요청 시 사용. 15초 세로 UGC 광고는 이 스킬이 아니라 ugc/ 플레이북을 쓴다.
---

# 툴 해설 영상 제작 스킬 (tool-explainer-video)

레퍼런스 3편(모두 'Meta Muse 한국 출시' 주제)을 장면 단위로 분석해 뽑은 **공통 포맷**을 재현한다.
상세 분석은 `references/format-analysis.md` 참고.

## 0. 한눈에 보기

| 항목 | 표준값 |
|---|---|
| 화면비 / 해상도 | 16:9 · 1920×1080 · 30fps |
| 길이 | 숏 5분 / 표준 10분 / 딥다이브 15~18분 |
| 장면 길이 | 평균 12~15초 (텍스트 카드 2~6초, 데모 20~50초) |
| 장면 수 | 분당 약 4~5개 |
| 오디오 | 나레이션(TTS `seed_audio` · 보이스 **Luna** preset `375a3398-e3b4-4f91-845d-42181e352899` — `ugc/PREFERENCES.md`) + 저볼륨 BGM(-24 LUFS 근처, 챕터 카드에서만 볼륨업) |
| 자막 | 하단 번인(whisper 타이밍) |
| 진행자 모드 | `pip`(원형 PiP) · `split`(좌 그래픽/우 인물) · `faceless`(진행자 없음) 중 택1 |
| 렌더 방식 | HTML/CSS 장면 템플릿 → Playwright 프레임 캡처 → ffmpeg 합성 (무료·결정적) — `renderer/` |
| 음량 | 최종 loudnorm -14 LUFS (유튜브 기준) |

## 1. 워크플로우 (체크포인트 포함)

| 단계 | 산출물 | 사용자 확인 |
|---|---|---|
| ① 브리프 수집 | `brief` (주제·타깃·길이·진행자 모드·데모 자료) | ✅ 질문으로 확정 |
| ② 리서치·팩트 정리 | `facts.md` (출처 URL 포함, 수치는 출처 필수) | — |
| ③ 구성안(챕터 아웃라인) | `outline.md` — `references/script-formula.md` 골격 적용 | ✅ |
| ④ 대본 + 스토리보드 | `storyboard.json` (스키마: `templates/storyboard.schema.json`) | ✅ |
| ⑤ 나레이션 생성 | 장면별 `audio/sNN.mp3` → 실제 길이로 장면 duration 확정 | — |
| ⑥ 비주얼 자산 | 화면녹화(사용자 제공 또는 Playwright 캡처), 3D 아이콘/마스코트(이미지 생성), 진행자 영상 | ✅ 마스코트/아바타 시안 |
| ⑦ 장면 렌더 | `scenes/sNN.mp4` (템플릿별 HTML 렌더) | — |
| ⑧ 합성 | 장면 concat + 나레이션 + BGM 덕킹 + 자막 번인 → `final.mp4` | ✅ 사람 검수 |
| ⑨ 패키지 | 제목 3안, 썸네일 문구, 설명란(챕터 타임스탬프·프롬프트 모음·출처) | — |

상세 명령·도구는 `references/pipeline.md`.

## 2. ① 브리프 — 반드시 물어볼 것

- [ ] 주제(툴/서비스명)와 **핵심 메시지 1문장** (예: "무료로 써볼 수 있는 첫 AI 에이전트")
- [ ] 타깃: 입문자 / 중급자 / 실무자
- [ ] 길이: 5 / 10 / 15분+
- [ ] 구성 타입 (아래 4종 중, **기본 `lecture`**) — `references/script-formula.md`
  - `lecture` 따라하기 강의형 (학습목표→준비물→STEP 따라하기+체크포인트→실수 해결→정리→과제) ← **사용자 주력**
  - `overview` 전방위 정리형 (설정→기능→팁→비교→결론) ← 레퍼런스 1
  - `roadmap` 단계형 (입문→중급, 1·2·3 로드맵) ← 레퍼런스 2
  - `usecase` 활용 N가지형 (챕터 01~0N 데모 중심, 프롬프트 공유) ← 레퍼런스 3
- [ ] 진행자 모드: `pip` / `split` / `faceless` (진행자 영상이 없으면 `faceless` 기본)
- [ ] 데모 화면녹화 보유 여부 (없으면: 웹 서비스면 Playwright로 캡처 / 불가하면 목업 UI 카드로 대체)
- [ ] 브랜드 컬러·채널명·마스코트 유무 (없으면 `references/visual-system.md` 기본 토큰)

## 3. 핵심 규칙

1. **첫 3~10초 훅 = 결과 먼저**: 데모 결과 화면 or "오늘 ○○가 출시됐다(날짜)" + 혜택 3개 나열. 인사·자기소개는 훅 뒤(30초~1분 30초)로.
2. **아젠다 고지**: 훅 직후 "오늘 N가지/1·2·3단계" 카드로 시청 지도를 보여준다.
3. **장면 1개 = 메시지 1개**. 나레이션 1~3문장, 화면 텍스트는 핵심어 7자~20자.
4. **문제 → 해결(제품) → 데모 → 팁/주의** 의 미니 루프를 챕터마다 반복.
5. **비교는 항상 좌(✕ 빨강) vs 우(✓ 초록)** 두 창 레이아웃.
6. **수치·주장은 출처 확인된 것만**. 불확실하면 "발표 기준", "오늘 기준" 등 시점 한정.
7. **한계/주의 1개 이상** 반드시 포함(신뢰도). 결제·전송·삭제 같은 비가역 작업은 "사람이 최종 확인" 메시지.
8. 결말: 개인 결론(추천 대상) → 참여 유도(댓글 질문) → 구독/좋아요 → 아웃트로 카드.
9. 실존 브랜드 로고/UI는 **설명 목적의 화면녹화·아이콘 수준**에서만 사용. 타 채널의 캐릭터·인트로·고유 디자인을 복제하지 않는다(포맷만 차용).

## 4. 렌더러 빠른 사용법

```bash
bash .claude/skills/tool-explainer-video/renderer/fetch-fonts.sh   # 최초 1회 (Pretendard)
node .claude/skills/tool-explainer-video/renderer/render.mjs <workdir>/storyboard.json <workdir> --preview   # 장면별 PNG 미리보기
python3 -I .claude/skills/tool-explainer-video/renderer/align.py <workdir>/storyboard.json <workdir>       # Whisper 자막 타이밍 (pip install faster-whisper)
node .claude/skills/tool-explainer-video/renderer/render.mjs <workdir>/storyboard.json <workdir>             # 최종 MP4
node .claude/skills/tool-explainer-video/renderer/render.mjs <workdir>/storyboard.json <workdir> --reuse     # 지운 장면만 재렌더
node .claude/skills/tool-explainer-video/renderer/capture.mjs <actions.json> <workdir>/assets/demo.mp4    # 웹 화면 자동 녹화
cp .claude/skills/tool-explainer-video/assets/bgm_light_electronic.mp3 <workdir>/assets/bgm.mp3          # 기본 BGM
```

| 입력 | 위치 |
|---|---|
| 장면 나레이션 | `<workdir>/audio/sNN.wav\|mp3` (seed_audio로 생성 → 다운로드) |
| BGM(선택) | `<workdir>/assets/bgm.mp3` — 있으면 나레이션 아래 자동 덕킹, `bgm_boost` 장면(챕터 카드)에서 볼륨업, 끝 2.5초 페이드아웃. 기본곡: `assets/bgm_light_electronic.mp3`(120초, 밝은 일렉트로닉) |
| 화면 녹화 | `capture.mjs`로 녹화하거나 사용자 녹화본을 `<workdir>/assets/`에 → T08 `video` |
| 이미지 자산 | storyboard에서 `assets/...` 상대경로로 지정 |

- 화면 텍스트에 **이모지 금지**(렌더 폰트에 없음) → 아이콘은 `icon` 필드 사용. 지원 아이콘: coin, plane, mail, bell, calendar, search, doc, phone, monitor, cloud, chart, spark, clock, shirt, user, check, x, bolt, gift, play, pin, heart
- 나레이션에 `○○` 같은 기호 금지(TTS가 이상하게 읽음) → 실제 이름 사용
- 60초 기준 렌더 약 2분(1920×1080, 30fps)
- 검증 이력: `explainer/20261216-test-60s/` (60.5초 시험 영상)

### 도구 역할 분담 (상세: `references/toolchain.md`)

| 층 | 도구 | 맡는 것 | 분량 |
|---|---|---|---|
| 뼈대 | 자체 렌더러 (`renderer/`) | 나레이션 맞춤 본편 카드 T01~T16, 데모, 챕터 카드 | 80~90% |
| 브랜드 순간 | Motion Reel (`/motion-reel:motion-reel`) | 콜드오픈 훅 · 타이틀 스팅 · 엔딩 스팅 (3D·비트) | 3개 이하 · 25초 이하 |
| 정보 강조 | Remotion (`/remotion:*`) | 데이터 차트 · 비교 애니메이션 · 지도 · 인용 키네틱 타이포 | 4개 이하 · 각 5~15초 |
| 예비 | HyperFrames (`/hyperframes`) | Remotion이 막힐 때만 | 기본 0 |
| 합성 | ffmpeg + Whisper | 이어붙이기 · BGM 덕킹 · 자막 싱크/번인 · -14 LUFS | 1회 |

- 외부 클립은 스토리보드에 `"template": "CLIP", "clip": "assets/clips/…mp4"`로 넣는다 (전체 화면, 나레이션 얹기 가능).
- 외부 클립에는 음악을 넣지 않는다(BGM은 본편 한 곡). 디자인 토큰은 `visual-system.md` §1을 그대로 넘긴다.

## 5. 참고 파일

| 파일 | 내용 |
|---|---|
| `references/format-analysis.md` | 레퍼런스 3편 장면 분석 · 공통점/차이점 |
| `references/script-formula.md` | 구성 타입 4종 골격(기본 lecture), 비트별 대본 공식, 훅/전환 문구 뱅크 |
| `references/visual-system.md` | 디자인 토큰, 장면 템플릿 카탈로그(T01~T16), 모션 규칙 |
| `references/toolchain.md` | 도구 역할 분담, 외부 클립 규격, 10분 에피소드 구성표 |
| `references/pipeline.md` | 도구·명령어(TTS, Playwright 렌더, ffmpeg), QA 체크리스트 |
| `templates/storyboard.schema.json` | 스토리보드 JSON 스키마 |
| `templates/storyboard.example.json` | 60초 데모 스토리보드 예시 |
