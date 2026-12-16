#!/usr/bin/env node
/* 스토리보드 → 최종 MP4
 *
 * 사용법:
 *   node render.mjs <storyboard.json> <workdir> [--only s03] [--preview] [--fps 30]
 *
 * workdir 구조:
 *   audio/sNN.(mp3|wav)  장면 나레이션 (없으면 무음 + min_duration)
 *   assets/bgm.mp3       (선택) BGM — 있으면 나레이션 아래로 덕킹
 *   → scenes/sNN.mp4, subs.srt, timeline.json, final.mp4 생성
 *   --preview : 장면별 중간 프레임 PNG만 뽑음 (preview/sNN.png)
 */
import { createRequire } from 'node:module';
import { spawn, execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
// 전역 설치된 playwright도 찾도록 CommonJS require 사용
const { chromium } = createRequire(import.meta.url)('playwright');
const args = process.argv.slice(2);
const flag = (k) => { const i = args.indexOf(k); return i >= 0 ? args[i + 1] : undefined; };
const sbPath = path.resolve(args[0]);
const work = path.resolve(args[1] || path.dirname(sbPath));
const FPS = parseInt(flag('--fps') || '30', 10);
const ONLY = flag('--only');
const PREVIEW = args.includes('--preview');
const REUSE = args.includes('--reuse'); // 이미 렌더된 scenes/sNN.mp4 는 건너뜀
const TAIL = 0.35; // 나레이션 뒤 여유
const HEAD = 0.15; // 나레이션 앞 여유

const sb = JSON.parse(fs.readFileSync(sbPath, 'utf8'));
const meta = sb.meta || {};
for (const d of ['scenes', 'seg', 'preview']) fs.mkdirSync(path.join(work, d), { recursive: true });

const probe = (f) => parseFloat(execFileSync('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', f]).toString().trim());
const findAudio = (id) => ['mp3', 'wav', 'm4a'].map((e) => path.join(work, 'audio', `${id}.${e}`)).find((f) => fs.existsSync(f));
const run = (cmd, a) => new Promise((res, rej) => { const p = spawn(cmd, a, { stdio: ['ignore', 'ignore', 'inherit'] }); p.on('close', (c) => (c === 0 ? res() : rej(new Error(`${cmd} exit ${c}`)))); });

// 1) 타임라인: 장면 길이 = 나레이션 + 여유 (or min_duration)
let cursor = 0;
const timeline = sb.scenes.map((s) => {
  const audio = s.narration ? findAudio(s.id) : null;
  const adur = audio ? probe(audio) : 0;
  if (s.narration && !audio) console.warn(`! ${s.id}: 나레이션 오디오 없음 → 글자수로 추정`);
  const est = s.narration ? s.narration.length * 0.11 : 0;
  // CLIP: 외부 도구(Motion Reel·Remotion·HyperFrames)가 만든 완성 클립을 전체 화면으로 그대로 씀
  const clip = s.template === 'CLIP' ? path.resolve(work, s.clip) : null;
  if (clip && !fs.existsSync(clip)) throw new Error(`${s.id}: 클립 없음 ${s.clip}`);
  const cdur = clip ? probe(clip) : 0;
  const dur = Math.max(s.min_duration || 0, cdur, (audio ? adur : est) + (s.narration ? HEAD + TAIL : 0), 1.5);
  const item = { id: s.id, start: cursor, dur: +dur.toFixed(3), audio, adur, clip, clip_audio: !!(clip && s.clip_audio) };
  cursor += dur;
  return item;
});
fs.writeFileSync(path.join(work, 'timeline.json'), JSON.stringify(timeline, null, 2));
console.log(`총 길이 ${cursor.toFixed(1)}s, 장면 ${timeline.length}개`);

// 2) 장면 렌더
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1920, height: 1080 }, deviceScaleFactor: 1 });
// assets 상대경로를 쓰기 위해 stage를 file:// 로 열고 workdir 자산은 절대경로로 치환
await page.goto('file://' + path.join(HERE, 'stage.html'));
await page.evaluate(() => document.fonts.ready);

const absAssets = (obj) => JSON.parse(JSON.stringify(obj), (k, v) =>
  typeof v === 'string' && /^assets\//.test(v) ? 'file://' + path.join(work, v) : v);

for (const [i, s] of sb.scenes.entries()) {
  if (ONLY && s.id !== ONLY) continue;
  const tl = timeline[i];
  if (tl.clip) {
    const fit = 'scale=1920:1080:force_original_aspect_ratio=decrease,pad=1920:1080:(ow-iw)/2:(oh-ih)/2:color=black,setsar=1';
    if (PREVIEW) {
      const pt = Math.min(tl.dur - 0.1, Math.max(1, tl.dur * 0.5));
      await run('ffmpeg', ['-y', '-loglevel', 'error', '-ss', String(pt), '-i', tl.clip, '-frames:v', '1', '-vf', fit, path.join(work, 'preview', `${s.id}.png`)]);
      console.log(`preview ${s.id} (clip)`);
      continue;
    }
    const out = path.join(work, 'scenes', `${s.id}.mp4`);
    if (REUSE && fs.existsSync(out)) { console.log(`reuse ${s.id}`); continue; }
    await run('ffmpeg', ['-y', '-loglevel', 'error', '-i', tl.clip, '-an', '-vf', `${fit},fps=${FPS},tpad=stop_mode=clone:stop_duration=${tl.dur}`,
      '-t', String(tl.dur), '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '18', '-pix_fmt', 'yuv420p', out]);
    console.log(`scene ${s.id} ${tl.dur.toFixed(2)}s (clip)`);
    continue;
  }
  await page.evaluate(([scene, opts]) => window.renderScene(scene, opts), [absAssets(s), {
    duration: tl.dur, theme: meta.theme, presenter_mode: meta.presenter_mode,
    pip_image: meta.pip_image ? 'file://' + path.join(work, meta.pip_image) : undefined,
  }]);
  await page.evaluate(() => document.fonts.ready);

  if (PREVIEW) {
    const pt = Math.min(tl.dur - 0.1, Math.max(2.5, tl.dur * 0.7));
    if (s.on_screen?.video) {
      const shot = path.join(work, 'preview', `${s.id}_v.jpg`);
      await run('ffmpeg', ['-y', '-loglevel', 'error', '-ss', String((s.on_screen.video_start || 0) + pt * (s.on_screen.video_speed || 1)), '-i', path.resolve(work, s.on_screen.video), '-frames:v', '1', shot]);
      await page.evaluate(async (src) => { const im = document.getElementById('t08img'); im.src = src; await im.decode(); }, 'file://' + shot);
    }
    await page.evaluate((t) => window.seek(t), pt);
    await page.screenshot({ path: path.join(work, 'preview', `${s.id}.png`) });
    console.log(`preview ${s.id}`);
    continue;
  }

  const out = path.join(work, 'scenes', `${s.id}.mp4`);
  if (REUSE && fs.existsSync(out)) { console.log(`reuse ${s.id}`); continue; }
  const frames = Math.round(tl.dur * FPS);

  // T08 화면녹화 영상: 프레임을 JPEG로 풀어 두고 매 프레임 <img>에 꽂는다
  let vframes = 0, vdir = null;
  const vsrc = s.on_screen?.video;
  if (vsrc) {
    vdir = path.join(work, 'vframes', s.id);
    fs.rmSync(vdir, { recursive: true, force: true });
    fs.mkdirSync(vdir, { recursive: true });
    const vs = s.on_screen.video_start || 0;
    const rate = s.on_screen.video_speed || 1;
    await run('ffmpeg', ['-y', '-loglevel', 'error', '-ss', String(vs), '-i', path.resolve(work, vsrc),
      '-vf', `setpts=PTS/${rate},fps=${FPS},scale=1500:696:force_original_aspect_ratio=increase,crop=1500:696`,
      '-t', String(tl.dur + 0.5), '-q:v', '3', path.join(vdir, '%05d.jpg')]);
    vframes = fs.readdirSync(vdir).length;
  }

  const ff = spawn('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'image2pipe', '-framerate', String(FPS), '-c:v', 'mjpeg', '-i', '-',
    '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '18', '-pix_fmt', 'yuv420p', '-r', String(FPS), out], { stdio: ['pipe', 'inherit', 'inherit'] });
  const done = new Promise((res, rej) => ff.on('close', (c) => (c === 0 ? res() : rej(new Error('ffmpeg ' + c)))));
  for (let f = 0; f < frames; f++) {
    if (vframes) {
      const fp = 'file://' + path.join(vdir, String(Math.min(f + 1, vframes)).padStart(5, '0') + '.jpg');
      await page.evaluate(async (src) => { const im = document.getElementById('t08img'); im.src = src; await im.decode(); }, fp);
    }
    await page.evaluate((t) => window.seek(t), f / FPS);
    const buf = await page.screenshot({ type: 'jpeg', quality: 92 });
    if (!ff.stdin.write(buf)) await new Promise((r) => ff.stdin.once('drain', r));
  }
  ff.stdin.end();
  await done;
  console.log(`scene ${s.id} ${tl.dur.toFixed(2)}s (${frames}f)`);
}
await browser.close();
if (PREVIEW || ONLY) process.exit(0);

// 3) 장면별 오디오 붙이기 (앞 HEAD 지연, 길이 맞춤)
const segs = [];
for (const tl of timeline) {
  const seg = path.join(work, 'seg', `${tl.id}.mp4`);
  const v = path.join(work, 'scenes', `${tl.id}.mp4`);
  const narr = `aresample=48000,adelay=${Math.round(HEAD * 1000)}:all=1,apad,atrim=0:${tl.dur}`;
  const a = tl.clip_audio && tl.audio
    ? ['-i', tl.audio, '-i', tl.clip, '-filter_complex', `[1:a]${narr}[n];[2:a]aresample=48000,apad,atrim=0:${tl.dur}[c];[n][c]amix=inputs=2:duration=first:normalize=0[a]`]
    : tl.clip_audio
    ? ['-i', tl.clip, '-filter_complex', `[1:a]aresample=48000,apad,atrim=0:${tl.dur}[a]`]
    : tl.audio
    ? ['-i', tl.audio, '-filter_complex', `[1:a]aresample=48000,adelay=${Math.round(HEAD * 1000)}:all=1,apad,atrim=0:${tl.dur}[a]`]
    : ['-f', 'lavfi', '-t', String(tl.dur), '-i', 'anullsrc=r=48000:cl=stereo', '-filter_complex', '[1:a]anull[a]'];
  await run('ffmpeg', ['-y', '-loglevel', 'error', '-i', v, ...a, '-map', '0:v', '-map', '[a]', '-c:v', 'copy', '-c:a', 'aac', '-ar', '48000', '-ac', '2', '-b:a', '192k', '-t', String(tl.dur), seg]);
  segs.push(seg);
}
fs.writeFileSync(path.join(work, 'seg', 'list.txt'), segs.map((s) => `file '${s}'`).join('\n'));
const body = path.join(work, 'body.mp4');
await run('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'concat', '-safe', '0', '-i', path.join(work, 'seg', 'list.txt'), '-c', 'copy', body]);

// 4) 자막(SRT): 문장 단위로 쪼개 나레이션 길이에 글자수 비례 배분
const ts = (x) => { const ms = Math.round(x * 1000); const h = Math.floor(ms / 3600000), m = Math.floor(ms / 60000) % 60, s = Math.floor(ms / 1000) % 60; return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')},${String(ms % 1000).padStart(3, '0')}`; };
let srt = '', n = 1;
// align.py(Whisper) 결과가 있으면 실제 말하기 타이밍 사용, 없으면 글자수 비례 추정
const alignPath = path.join(work, 'align.json');
const align = fs.existsSync(alignPath) ? JSON.parse(fs.readFileSync(alignPath, 'utf8')) : {};
if (Object.keys(align).length) console.log('자막 타이밍: Whisper align.json');
sb.scenes.forEach((s, i) => {
  if (!s.narration) return;
  const tl = timeline[i];
  if (align[s.id]?.length) {
    const base = tl.start + HEAD;
    align[s.id].forEach((a, k) => {
      const next = align[s.id][k + 1];
      const end = Math.min(next ? next.start : a.end + 0.25, tl.dur - 0.05 - HEAD); // 다음 문장 전까지 유지
      srt += `${n++}\n${ts(base + a.start)} --> ${ts(base + Math.max(end, a.end))}\n${a.text}\n\n`;
    });
    return;
  }
  const speak = tl.adur || tl.dur - HEAD - TAIL;
  const parts = s.narration.split(/(?<=[.?!。])\s+|(?<=,)\s+(?=\S{8,})/).filter(Boolean);
  const total = parts.reduce((a, p) => a + p.length, 0);
  let t = tl.start + HEAD;
  for (const p of parts) {
    const d = speak * (p.length / total);
    srt += `${n++}\n${ts(t)} --> ${ts(t + d)}\n${p.trim()}\n\n`;
    t += d;
  }
});
fs.writeFileSync(path.join(work, 'subs.srt'), srt);

// 5) 최종: (BGM 덕킹) + 자막 번인
const fontsdir = path.join(HERE, 'fonts');
const subsFilter = !srt ? 'null' : `subtitles=${path.join(work, 'subs.srt')}:fontsdir=${fontsdir}:force_style='FontName=Pretendard,Bold=1,FontSize=17,PrimaryColour=&H00FFFFFF,OutlineColour=&H00000000,BorderStyle=3,Outline=1,Shadow=0,BackColour=&H99000000,MarginV=40'`;
const bgm = ['mp3', 'wav', 'm4a'].map((e) => path.join(work, 'assets', `bgm.${e}`)).find((f) => fs.existsSync(f));
const BGV = meta.bgm_volume ?? 0.12;          // 나레이션 구간 BGM 크기
const BOOST = meta.bgm_boost_volume ?? 0.45;  // 챕터 카드(bgm_boost) 구간 크기
const boosts = sb.scenes.map((s, i) => (s.bgm_boost ? `between(t,${timeline[i].start.toFixed(2)},${(timeline[i].start + timeline[i].dur).toFixed(2)})` : null)).filter(Boolean);
const volExpr = boosts.length ? `if(${boosts.join('+')},${BOOST},${BGV})` : String(BGV);
const final = path.join(work, 'final.mp4');
const fargs = ['-y', '-loglevel', 'error', '-i', body];
if (bgm) {
  fargs.push('-stream_loop', '-1', '-i', bgm, '-filter_complex',
    `[1:a]aresample=48000,atrim=0:${cursor.toFixed(2)},volume='${volExpr}':eval=frame,afade=t=in:d=1,afade=t=out:st=${Math.max(0, cursor - 2.5).toFixed(2)}:d=2.5[bg];[bg][0:a]sidechaincompress=threshold=0.03:ratio=8:release=400[duck];[0:a][duck]amix=inputs=2:duration=first:normalize=0,loudnorm=I=-14:TP=-1.5:LRA=11[a];[0:v]${subsFilter}[v]`,
    '-map', '[v]', '-map', '[a]');
} else {
  fargs.push('-vf', subsFilter, '-af', 'loudnorm=I=-14:TP=-1.5:LRA=11', '-map', '0:v', '-map', '0:a');
}
fargs.push('-c:v', 'libx264', '-preset', 'medium', '-crf', '18', '-pix_fmt', 'yuv420p', '-c:a', 'aac', '-ar', '48000', '-b:a', '192k', '-movflags', '+faststart', final);
await run('ffmpeg', fargs);
console.log(`✔ ${final} (${probe(final).toFixed(1)}s)`);
