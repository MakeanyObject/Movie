# 제작 파이프라인

## 1. 작업 폴더 규칙

```
explainer/<YYYYMMDD>-<slug>/
├── brief.md          # ① 브리프
├── facts.md          # ② 팩트 + 출처
├── outline.md        # ③ 챕터 아웃라인
├── storyboard.json   # ④ 장면 정의 (schema 준수)
├── audio/sNN.mp3     # ⑤ 장면별 나레이션
├── assets/           # ⑥ 아이콘·로고·화면녹화·진행자
├── scenes/sNN.mp4    # ⑦ 렌더된 장면
├── subs.srt          # 자막
├── final.mp4         # ⑧ 최종본
└── package.md        # ⑨ 제목·썸네일·설명란
```

## 2. 단계별 도구

| 단계 | 도구 | 메모 |
|---|---|---|
| ② 리서치 | WebSearch / web-fetch | 수치마다 출처 URL을 facts.md에 기록 |
| 레퍼런스 분석(선택) | `video_analysis_create`(youtube_url) → `video_analysis_status` | 새 레퍼런스가 오면 format-analysis.md에 추가 |
| ⑤ 나레이션 | `generate_audio_batch`(model `seed_audio`, 동시 8개 제한) — 고정 보이스(`ugc/PREFERENCES.md`) | 결과 URL(cloudfront)을 `audio/sNN.wav`로 다운로드. 1줄 약 0.2크레딧 |
| ⑥ 아이콘/마스코트 | `generate_image` 저가 모델 + `remove_background` | |
| ⑥ 화면녹화 | `renderer/capture.mjs` (Playwright 녹화 + 가짜 커서) | 화면 캡처(`shot`)·단계 위치 로그 포함. 로그인 서비스는 `--login` 프로필(사용자 PC) 또는 사용자 녹화본. 개인정보는 T08 `blur` |
| ⑥ 얼굴 가리기 | `renderer/face_mask.py` (OpenCV YuNet) + `assets/characters/` 곰·고양이 스티커 | 실제 인물 얼굴이 보이는 녹화 클립 → `assets/rec_masked/`. 사용자가 다른 캐릭터를 원하면 `make_characters.cjs`의 SVG만 바꾼다. 처리 후 콘택트시트로 누락 확인 |
| ⑦ 장면 렌더 | HTML 템플릿 + Playwright 프레임 캡처 | 아래 §3 |
| ⑧ 자막 | `renderer/align.py` (faster-whisper small, CPU) → `align.json` | 텍스트는 대본, 시간은 Whisper. 없으면 글자수 비례 추정. 모델 최초 다운로드 약 460MB(Hugging Face 호스트 허용 필요) |
| ⑧ 합성 | ffmpeg | 아래 §4 |

## 3. 장면 렌더 방식 (HTML → MP4) — 구현: `renderer/engine.js`, `renderer/render.mjs`

1. `engine.js`의 `renderScene(scene)`이 템플릿 DOM을 만들고, 움직이는 요소에 `data-fx`(rise·pop·sweep·draw·type·count 등)와 `data-in`(시작초)을 붙인다.
2. `seek(t)`가 시각 t의 상태를 수학적으로 계산해 적용 → CSS 애니메이션 타이머에 의존하지 않아 프레임이 결정적.
3. `render.mjs`가 `t = i / 30`마다 `seek` → JPEG 스크린샷 → ffmpeg stdin 파이프로 `scenes/sNN.mp4` 인코딩.
4. 장면별 오디오 mux → concat → 자막 번인 + loudnorm(-14 LUFS) → `final.mp4`.
5. T08 화면녹화 영상: `render.mjs`가 영상을 1400×700 JPEG 프레임으로 풀고(`vframes/`) 매 프레임 창 안 `<img>`에 넣는다 → 레드박스·줌·블러가 영상 위에 함께 움직임.
6. BGM: `assets/bgm.*` 있으면 볼륨 엔벨로프(기본 0.12, 챕터 0.45 — `meta.bgm_volume`, `meta.bgm_boost_volume`) + 나레이션 사이드체인 덕킹 + 페이드인/아웃.
7. (미구현) T02 진행자 영상은 아직 자리만 렌더.

### 화면 녹화 (`capture.mjs`)
| 항목 | 내용 |
|---|---|
| 입력 | `actions.json`: `url`, `viewport`(기본 1400×700 = T08 창 비율 2:1), `profile`(로그인 프로필 폴더, 선택), `storage_state`(선택), `steps[]` |
| 단계 | `wait`, `click`, `hover`, `type`(+`text`,`delay`), `press`, `waitFor`, `scroll`, `eval`, `goto`, `shot`(화면 캡처, `el`로 요소만), 모든 단계에 `note` 가능 |
| 출력 | `out.mp4` + `out.steps.json`(단계별 시각 초·대상 위치 %) + `shots/*.png` → T08 `boxes`/`zoom` 시각·좌표에 그대로 사용, 캡처는 T08 `image`·T12에 사용 |
| 로그인 | 사용자 PC에서 `node capture.mjs --login profiles/<툴> <로그인URL>` → 직접 로그인 후 창 닫기 → actions.json에 `"profile": "profiles/<툴>"`. 비밀번호는 Claude에게 주지 않음. 강의 전용 계정 권장. 프로필 폴더는 커밋 금지 |
| 연출 | 클릭/호버 위치로 가짜 커서 이동 + 클릭 파동 표시 |
| 제약 | 클라우드 세션은 허용된 사이트만 접속 → 툴마다 도메인을 환경 허용 목록에 추가(사용자 승인). 로그인 필요 툴은 사용자 PC 연결(Remote Control) 후 그 PC에서 실행하거나, 사용자 녹화본(mp4) 사용 |
| 예시 | `explainer/20261216-test-60s/assets/demo/` (가짜 웹앱 + actions.json) |

> 장점: 크레딧 0, 결정적(재렌더 동일), 텍스트 수정이 즉시 반영. 영상 생성 모델은 마스코트 동작 등 꼭 필요한 컷에만.

## 4. ffmpeg 합성 레시피

```bash
# 장면 + 장면 나레이션 묶기 (장면 길이 = 나레이션 + 0.3s)
ffmpeg -i scenes/s01.mp4 -i audio/s01.mp3 -c:v copy -c:a aac -shortest seg/s01.mp4

# 이어붙이기
ffmpeg -f concat -safe 0 -i seg_list.txt -c copy body.mp4

# BGM 덕킹 + 자막 번인
ffmpeg -i body.mp4 -stream_loop -1 -i assets/bgm.mp3 \
  -filter_complex "[1:a]volume=0.12[bg];[bg][0:a]sidechaincompress=threshold=0.03:ratio=8[duck];[0:a][duck]amix=inputs=2:duration=first[a]; \
  [0:v]subtitles=subs.srt:force_style='FontName=Pretendard,FontSize=22,Outline=2,MarginV=60'[v]" \
  -map "[v]" -map "[a]" -c:v libx264 -crf 18 -c:a aac -b:a 192k final.mp4
```

## 5. QA 체크리스트 (사람 검수 · ⑧ 이후)

- [ ] 첫 10초 안에 결과/뉴스가 보이는가
- [ ] 아젠다 카드가 30초 안에 나오는가
- [ ] 모든 수치가 facts.md 출처와 일치
- [ ] 화면 텍스트 ↔ 나레이션 일치 (오탈자, 숫자)
- [ ] 자막이 그래픽/PiP와 겹치지 않음 (하단 160px)
- [ ] 화면녹화 속 개인정보(이메일·전화·결제정보) 블러
- [ ] BGM이 나레이션을 가리지 않음, 챕터 카드에서만 업
- [ ] 한계/주의 비트 1개 이상 포함
- [ ] 무음 구간 0.5초 이상 없음
- [ ] 해결한 문제는 `ugc/PLAYBOOK.md` 형식으로 이 스킬 폴더 `PLAYBOOK.md`에 축적

## 6. ⑨ 패키지 템플릿

| 항목 | 규칙 |
|---|---|
| 제목 3안 | [서비스명] + [시점: 출시/총정리] + [혜택/숫자] (예: "○○ 한국 출시 총정리 | 무료로 이것까지 됩니다") |
| 썸네일 문구 | 6~10자 2줄, 서비스 로고 + 결과 화면 |
| 설명란 | 요약 2줄 → 챕터 타임스탬프 → 사용 프롬프트 전문 → 출처 링크 → 광고/협찬 고지 |
