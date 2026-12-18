#!/usr/bin/env python3
"""화면 녹화 속 사람 얼굴을 캐릭터 스티커(곰/고양이)로 덮는다.

사용법: python3 face_mask.py <in.mp4> <out.mp4> <캐릭터폴더> [x1,y1,x2,y2 ...무시할 영역]
- 캐릭터폴더: bear.png, cat.png (512x512, 얼굴 원 중심 256,285 반지름 210) → assets/characters/
- 검출: OpenCV YuNet (원본 + 2배 확대로 작은 썸네일 얼굴까지). 모델 1회 받기:
    curl -L -o renderer/models/yunet.onnx https://huggingface.co/opencv/face_detection_yunet/resolve/main/face_detection_yunet_2023mar.onnx
- 추적: 놓쳐도 0.6초 유지(HOLD 환경변수), 장면 전환 시 초기화, 겹친 트랙 제거. 새 얼굴은 왼쪽부터 곰→고양이.
- 필요: pip install opencv-python-headless. 1850x926 기준 약 4fps (3개 병렬 권장).
- 한계: 옆얼굴·가려진 얼굴은 몇 프레임 놓칠 수 있다 → 결과를 반드시 콘택트시트로 확인.
"""
import cv2, sys, os, subprocess, numpy as np
src, dst, chardir = sys.argv[1], sys.argv[2], sys.argv[3]
exclude = [tuple(map(int, e.split(','))) for e in sys.argv[4:]]  # x1,y1,x2,y2 무시 영역
MODEL = os.environ.get('YUNET', os.path.join(os.path.dirname(os.path.abspath(__file__)), 'models', 'yunet.onnx'))
det = cv2.FaceDetectorYN.create(MODEL, '', (320,320), 0.55)
CH = [cv2.imread(f'{chardir}/{n}.png', cv2.IMREAD_UNCHANGED) for n in ('bear', 'cat')]
cap = cv2.VideoCapture(src); fps = cap.get(5); W = int(cap.get(3)); H = int(cap.get(4))
ff = subprocess.Popen(['ffmpeg','-y','-loglevel','error','-f','rawvideo','-pix_fmt','bgr24','-s',f'{W}x{H}','-r',str(fps),'-i','-',
     '-c:v','libx264','-preset','veryfast','-crf','16','-pix_fmt','yuv420p',dst], stdin=subprocess.PIPE)
det.setInputSize((W, H))
tracks = []  # dict(cx,cy,s,miss,ch)
def detect(fr):
    out = []
    for scale in (1, 2):
        img = fr if scale == 1 else cv2.resize(fr, None, fx=2, fy=2, interpolation=cv2.INTER_CUBIC)
        det.setInputSize((img.shape[1], img.shape[0])); _, f = det.detect(img)
        if f is None: continue
        for x in f:
            x0, y0, w, h, sc = [float(v) / scale for v in x[:4]] + [float(x[14])]
            if sc < 0.7 or max(w, h) < 9: continue
            cx, cy = x0 + w/2, y0 + h/2
            if any(a <= cx <= c and b <= cy <= d for a, b, c, d in exclude): continue
            if any(abs(cx-o[0]) < max(w,o[2])*.6 and abs(cy-o[1]) < max(h,o[2])*.6 for o in out): continue
            out.append((cx, cy, max(w, h)))
    # 큰 얼굴 근처의 작은 오검출(머리카락 등) 제거
    return [d for d in out if not any(e[2] > 2*d[2] and np.hypot(d[0]-e[0], d[1]-e[1]) < e[2]*1.3 for e in out)]
def paste(fr, cx, cy, s, ch):
    r = s * 0.85; k = r / 210.0; sz = max(8, int(512 * k))
    im = cv2.resize(ch, (sz, sz), interpolation=cv2.INTER_AREA)
    x0 = int(cx - 256 * k); y0 = int(cy - 285 * k)
    xa, ya, xb, yb = max(0, x0), max(0, y0), min(W, x0 + sz), min(H, y0 + sz)
    if xa >= xb or ya >= yb: return
    patch = im[ya-y0:yb-y0, xa-x0:xb-x0]; a = patch[:, :, 3:4] / 255.0
    fr[ya:yb, xa:xb] = (patch[:, :, :3] * a + fr[ya:yb, xa:xb] * (1 - a)).astype(np.uint8)
i = 0; HOLD = int(fps * float(os.environ.get('HOLD', '0.6'))); prev = None
while True:
    ok, fr = cap.read()
    if not ok: break
    g = cv2.resize(cv2.cvtColor(fr, cv2.COLOR_BGR2GRAY), (160, 80)).astype(np.float32)
    if prev is not None and np.mean(np.abs(g - prev)) > 15: tracks = []  # 장면 전환: 이전 스티커 폐기
    prev = g
    dets = detect(fr); used = set()
    for t in tracks:
        best = None
        for j, d in enumerate(dets):
            if j in used: continue
            dist = np.hypot(d[0]-t['cx'], d[1]-t['cy'])
            if dist < max(t['s'], d[2]) * 1.2 and (best is None or dist < best[0]): best = (dist, j)
        if best:
            d = dets[best[1]]; used.add(best[1]); a = 0.6
            t['cx'] += a*(d[0]-t['cx']); t['cy'] += a*(d[1]-t['cy']); t['s'] += a*(d[2]-t['s']); t['miss'] = 0
        else: t['miss'] += 1
    tracks = [t for t in tracks if t['miss'] <= HOLD]
    live = [t for t in tracks if t['miss'] == 0] + [{'s': d[2]} for j, d in enumerate(dets) if j not in used]
    def stale(t):  # 놓친 트랙: 화면 배율이 바뀌었거나(컷/줌) 그 자리가 빈 배경이면 버림
        if t['miss'] == 0: return False
        if any(max(t['s'], l['s']) / max(1, min(t['s'], l['s'])) > 1.8 for l in live): return True
        x0, y0, r = int(t['cx'] - t['s']/2), int(t['cy'] - t['s']/2), int(t['s'])
        patch = fr[max(0, y0):y0 + r, max(0, x0):x0 + r]
        return patch.size == 0 or float(patch.std()) < 6
    tracks = [t for t in tracks if not stale(t)]
    # 겹친 트랙 정리: 가까운 두 트랙 중 놓친 쪽을 버림
    tracks.sort(key=lambda t: t['miss']); keep = []
    for t in tracks:
        if not any(np.hypot(t['cx']-k['cx'], t['cy']-k['cy']) < max(t['s'], k['s']) * 0.8 for k in keep): keep.append(t)
    tracks = keep
    new = sorted([d for j, d in enumerate(dets) if j not in used], key=lambda d: d[0])
    for n, d in enumerate(new):
        taken = {t['ch'] for t in tracks if t['s'] > d[2] * 0.5}
        ch = n % 2
        if ch in taken and len(taken) < 2: ch = 1 - ch
        tracks.append(dict(cx=d[0], cy=d[1], s=d[2], miss=0, ch=ch))
    for t in tracks: paste(fr, t['cx'], t['cy'], t['s'], CH[t['ch']])
    ff.stdin.write(fr.tobytes()); i += 1
ff.stdin.close(); ff.wait(); print(src.split('/')[-1], i, 'frames')
