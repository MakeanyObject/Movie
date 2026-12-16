#!/usr/bin/env node
/* 웹 화면 자동 녹화 → MP4 (T08 screen_window 에 넣을 소스)
 *
 * 사용법: node capture.mjs <actions.json> <out.mp4>
 *
 * actions.json 예:
 * {
 *   "url": "https://example.com",          // 또는 file 경로("demo/app.html")
 *   "viewport": { "width": 1500, "height": 696 },   // T08 창 내부 비율(기본값)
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
 *     { "wait": 1500 }
 *   ]
 * }
 * - 마우스 커서가 녹화에 안 찍히므로 클릭/호버 위치에 가짜 커서를 그려준다.
 * - 개인정보는 녹화 후 storyboard 의 T08 `blur` 박스로 가린다.
 */
import { createRequire } from 'node:module';
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';

const { chromium } = createRequire(import.meta.url)('playwright');
const [specPath, outPath] = process.argv.slice(2);
if (!specPath || !outPath) { console.error('usage: node capture.mjs <actions.json> <out.mp4>'); process.exit(1); }
const spec = JSON.parse(fs.readFileSync(specPath, 'utf8'));
const vp = spec.viewport || { width: 1500, height: 696 };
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

const browser = await chromium.launch();
const ctx = await browser.newContext({
  viewport: vp, deviceScaleFactor: 1,
  recordVideo: { dir: tmp, size: vp },
  ...(spec.storage_state ? { storageState: spec.storage_state } : {}),
});
const page = await ctx.newPage();
const url = /^https?:|^file:/.test(spec.url) ? spec.url : 'file://' + path.resolve(path.dirname(specPath), spec.url);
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
await browser.close();
const webm = await video.path();
const r = spawnSync('ffmpeg', ['-y', '-loglevel', 'error', '-i', webm, '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '18', '-pix_fmt', 'yuv420p', '-r', '30', path.resolve(outPath)], { stdio: 'inherit' });
fs.rmSync(tmp, { recursive: true, force: true });
if (r.status !== 0) process.exit(r.status);
console.log(`✔ ${outPath}`);
