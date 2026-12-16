#!/usr/bin/env python3
"""Whisper로 장면별 나레이션의 실제 말하기 타이밍을 잰다 → <workdir>/align.json

사용법: python3 -I align.py <storyboard.json> <workdir> [--model small]

출력 형식: { "s05": [ {"text": "대본 문장", "start": 0.0, "end": 5.42}, ... ], ... }
- 화면 자막 텍스트는 항상 '대본'을 쓴다(인식 오타 방지). Whisper는 시간만 제공.
- 대본 문장 수와 인식 구간 수가 다르면 단어 타임스탬프로 문장 경계를 찾는다.
- render.mjs 는 align.json 이 있으면 그 타이밍으로 SRT를 만든다.
필요: pip install faster-whisper (모델은 최초 1회 Hugging Face에서 다운로드)
"""
import json, re, subprocess, sys, os
import numpy as np
from faster_whisper import WhisperModel

args = sys.argv[1:]
sb_path, work = args[0], args[1]
model_name = args[args.index('--model') + 1] if '--model' in args else 'small'
sb = json.load(open(sb_path, encoding='utf-8'))

def load(path):
    raw = subprocess.run(['ffmpeg', '-nostdin', '-loglevel', 'error', '-i', path, '-ac', '1', '-ar', '16000', '-f', 'f32le', '-'],
                         capture_output=True, check=True).stdout
    return np.frombuffer(raw, np.float32)

def split_sentences(text):
    return [p.strip() for p in re.split(r'(?<=[.?!。])\s+', text) if p.strip()]

norm = lambda s: re.sub(r'[\s.,?!·…~"\'()]', '', s)

model = WhisperModel(model_name, device='cpu', compute_type='int8')
out = {}
for s in sb['scenes']:
    if not s.get('narration'):
        continue
    audio = next((os.path.join(work, 'audio', f"{s['id']}.{e}") for e in ('wav', 'mp3', 'm4a')
                  if os.path.exists(os.path.join(work, 'audio', f"{s['id']}.{e}"))), None)
    if not audio:
        continue
    segs, _ = model.transcribe(load(audio), language='ko', word_timestamps=True, vad_filter=False)
    segs = list(segs)
    words = [w for sg in segs for w in sg.words]
    sents = split_sentences(s['narration'])
    res = []
    if len(segs) == len(sents):
        res = [{'text': t, 'start': round(sg.start, 3), 'end': round(sg.end, 3)} for t, sg in zip(sents, segs)]
    elif words:
        # 대본 문장 글자수 누적치로 인식 단어열에서 경계를 찾는다
        wchars = np.cumsum([len(norm(w.word)) for w in words])
        total_w = wchars[-1] or 1
        total_s = sum(len(norm(t)) for t in sents) or 1
        acc, i0 = 0, 0
        for t in sents:
            acc += len(norm(t))
            target = acc / total_s * total_w
            i1 = int(np.searchsorted(wchars, target - 0.5)) if t is not sents[-1] else len(words) - 1
            i1 = max(i0, min(i1, len(words) - 1))
            res.append({'text': t, 'start': round(words[i0].start, 3), 'end': round(words[i1].end, 3)})
            i0 = min(i1 + 1, len(words) - 1)
    out[s['id']] = res
    print(s['id'], [(r['start'], r['end']) for r in res], flush=True)

json.dump(out, open(os.path.join(work, 'align.json'), 'w', encoding='utf-8'), ensure_ascii=False, indent=2)
print('✔ align.json')
