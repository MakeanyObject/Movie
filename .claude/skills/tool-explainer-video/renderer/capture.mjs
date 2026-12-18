#!/usr/bin/env node
/* 웹 화면 자동 녹화 → MP4 (T08 screen_window 에 넣을 소스)
 *
 * 사용법: node capture.mjs <actions.json> <out.mp4>
 *        node capture.mjs --login <profile_dir> <url> [chrome]   // 로그인 1회: 창이 뜨면 사람이 직접 로그인 후 창을 닫는다
 *   actions.json 에 "profile": "<profile_dir>" 를 주면 그 로그인 상태로 녹화한다.
 *   "channel": "chrome" 이면 설치된 Chrome 사용(로그인 차단 회피), "headless": false 면 창을 띄워 녹화.
 *   (--login 은 화면이 있는 사용자 PC에서 실행. 비밀번호는 Claude에게 주지 않는다)
 *
 * actions.json 예:
 * {
 *   "url": "https://example.com",          // 또는 file 경로("demo/app.html")
 *   "viewport": { "width": 1400, "height": 700 },   // T08 창 내부 비율 2:1(기본값)
 *   "storage_state": "auth.json",          // (선택) 로그인 세션
 *   "steps": [
 *     { "wait": 800 },
 *     { "click": "#prompt" },
 *     { "type": "#prompt", "text": "니트 최저가 찾아줘", "delay": 60 },
 *     { "press": "Enter" },
 *     { "waitFor": ".result" },
 *     { "scroll": 400 },
 *     { "hover": ".card:nth-child(2)" },
 *     { "eval": "document.body.classList.add('x')" },
 *     { "shot": "s05_menu" },               // 화면 캡처 PNG → <out폴더>/shots/s05_menu.png
 *     { "shot": "s05_btn", "el": "#send" },  // 특정 요소만 캡처
 *     { "wait": 1500 }
 *   ]
 * }
 * - 녹화와 함께 <out>.steps.json 을 남긴다: 단계별 시각(초)과 대상 요소 위치(뷰포트 %)
 *   → storyboard T08 `boxes[{t,x,y,w,h}]` / `zoom{t,x,y}` 에 그대로 옮겨 쓴다.
 * - 마우스 커서가 녹화에 안 찍히므로 클릭/호버 위치에 가짜 커서를 그려준다.
 * - 개인정보는 녹화 후 storyboard 의 T08 `blur` 박스로 가린다.
 */
import { createRequire } from 'node:module';
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { pathToFileURL } from 'node:url';

const { chromium } = createRequire(import.meta.url)('playwright');
if (process.argv[2] === '--login') {
  const [, , , dir, url] = process.argv;
  const channel = process.argv[5]; // 선택: 'chrome' = 설치된 Chrome 사용
  const c = await chromium.launchPersistentContext(path.resolve(dir), { headless: false, viewport: null, ...(channel ? { channel } : {}) });
  const p = c.pages()[0] || await c.newPage();
  await p.goto(url);
  console.log('브라우저에서 로그인한 뒤 창을 닫으세요. 로그인 상태가 저장됩니다.');
  await new Promise((r) => c.on('close', r));
  process.exit(0);
}
let [specPath, outPath] = process.argv.slice(2);
if (!specPath || !outPath) { console.error('usage: node capture.mjs <actions.json> <out.mp4>'); process.exit(1); }
const spec = JSON.parse(fs.readFileSync(specPath, 'utf8'));
const vp = spec.viewport || { width: 1400, height: 700 };
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'cap-'));

const CURSOR = `(() => { if (document.getElementById('__cur')) return;
  const c = document.createElement('div'); c.id='__cur';
  c.style.cssText='position:fixed;z-index:2147483647;left:-50px;top:-50px;width:26px;height:26px;pointer-events:none;transition:left .35s ease,top .35s ease;';
  c.innerHTML='<svg viewBox="0 0 24 24" width="26" height="26"><path d="M4 2l16 9-7 2-3 7z" fill="#111" stroke="#fff" stroke-width="1.5"/></svg>';
  document.documentElement.appendChild(c);
  window.__moveCursor=(x,y,click)=>{c.style.left=x+'px';c.style.top=y+'px';
    if(click){const r=document.createElement('div');r.style.cssText='position:fixed;z-index:2147483646;pointer-events:none;width:40px;height:40px;margin:-20px 0 0 -20px;border-radius:50%;background:rgba(229,72,77,.35);left:'+x+'px;top:'+y+'px;transition:transform .4s,opacity .4s';
    document.documentElement.appendChild(r);requestAnimationFrame(()=>{r.style.transform='scale(1.8)';r.style.opacity='0'});setTimeout(()=>r.remove(),500);}};
})()`;

const ctxOpts = { viewport: vp, deviceScaleFactor: 1, recordVideo: { dir: tmp, size: vp } };
let browser = null, ctx;
if (spec.profile) {
  ctx = await chromium.launchPersistentContext(path.resolve(path.dirname(specPath), spec.profile), { headless: spec.headless ?? true, ...(spec.channel ? { channel: spec.channel } : {}), ...ctxOpts });
} else {
  browser = await chromium.launch();
  ctx = await browser.newContext({ ...ctxOpts, ...(spec.storage_state ? { storageState: spec.storage_state } : {}) });
}
const page = await ctx.newPage();
const T0 = Date.now();
const log = [];
const shotDir = path.join(path.dirname(path.resolve(outPath)), 'shots');
const pct = (b) => b && { x: +(b.x / vp.width * 100).toFixed(1), y: +(b.y / vp.height * 100).toFixed(1), w: +(b.width / vp.width * 100).toFixed(1), h: +(b.height / vp.height * 100).toFixed(1) };
const url = /^https?:|^file:/.test(spec.url) ? spec.url : pathToFileURL(path.resolve(path.dirname(specPath), spec.url)).href;
await page.goto(url, { waitUntil: 'load' });
await page.evaluate(CURSOR);

const moveTo = async (sel, click) => {
  const box = await page.locator(sel).first().boundingBox();
  if (!box) return;
  await page.evaluate(CURSOR);
  await page.evaluate(([x, y]) => window.__moveCursor(x, y, false), [box.x + box.width / 2, box.y + box.height / 2]);
  await page.waitForTimeout(400);
  if (click) await page.evaluate(([x, y]) => window.__moveCursor(x, y, true), [box.x + box.width / 2, box.y + box.height / 2]);
};

for (const s of spec.steps || []) {
  const sel = s.click || s.hover || s.type || s.el;
  const box = sel ? await page.locator(sel).first().boundingBox().catch(() => null) : null;
  const kind = Object.keys(s).find((k) => !['text', 'delay', 'after', 'timeout', 'el'].includes(k));
  log.push({ t: +((Date.now() - T0) / 1000).toFixed(2), do: kind, target: sel || null, box: pct(box), note: s.note });
  if (s.shot) {
    fs.mkdirSync(shotDir, { recursive: true });
    const f = path.join(shotDir, `${s.shot}.png`);
    if (s.el) await page.locator(s.el).first().screenshot({ path: f }); else await page.screenshot({ path: f });
    console.log(`shot ${f}`);
    continue;
  }
  if (s.wait) await page.waitForTimeout(s.wait);
  else if (s.click) { await moveTo(s.click, true); await page.click(s.click); }
  else if (s.hover) { await moveTo(s.hover, false); await page.hover(s.hover); }
  else if (s.type) { await moveTo(s.type, true); await page.click(s.type); await page.keyboard.type(s.text, { delay: s.delay ?? 50 }); }
  else if (s.press) await page.keyboard.press(s.press);
  else if (s.waitFor) await page.waitForSelector(s.waitFor, { timeout: s.timeout ?? 30000 });
  else if (s.scroll) await page.mouse.wheel(0, s.scroll);
  else if (s.eval) await page.evaluate(s.eval);
  else if (s.goto) { await page.goto(s.goto); await page.evaluate(CURSOR); }
  if (!s.wait && !s.waitFor) await page.waitForTimeout(s.after ?? 250);
}
await page.waitForTimeout(500);
const video = page.video();
await ctx.close();
if (browser) await browser.close();
const webm = await video.path();
const base = path.resolve(outPath).replace(/\.mp4$/, '');
const r = spawnSync('ffmpeg', ['-y', '-loglevel', 'error', '-i', webm, '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '18', '-pix_fmt', 'yuv420p', '-r', '30', path.resolve(outPath)], { stdio: 'inherit' });
if (r.error || r.status !== 0) {
  // ffmpeg 가 없으면(예: Windows 기본 상태) webm 그대로 저장 → 편집 쪽에서 변환
  outPath = path.resolve(outPath).replace(/\.mp4$/, '') + '.webm';
  fs.copyFileSync(webm, outPath);
  console.warn('! ffmpeg 없음 → webm 으로 저장');
}
fs.rmSync(tmp, { recursive: true, force: true });
fs.writeFileSync(base + '.steps.json', JSON.stringify(log, null, 2));
console.log(`✔ ${outPath}`);
