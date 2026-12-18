const { chromium } = require('playwright');
const bear = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512">
<circle cx="120" cy="120" r="78" fill="#fff"/><circle cx="392" cy="120" r="78" fill="#fff"/>
<circle cx="120" cy="120" r="64" fill="#B9825A"/><circle cx="392" cy="120" r="64" fill="#B9825A"/>
<circle cx="120" cy="120" r="34" fill="#F2C7A5"/><circle cx="392" cy="120" r="34" fill="#F2C7A5"/>
<circle cx="256" cy="280" r="214" fill="#fff"/><circle cx="256" cy="280" r="200" fill="#C98F63"/>
<ellipse cx="256" cy="340" rx="96" ry="74" fill="#F6DCC4"/>
<ellipse cx="256" cy="310" rx="30" ry="22" fill="#3B2A20"/>
<path d="M226 352 Q256 380 286 352" stroke="#3B2A20" stroke-width="10" fill="none" stroke-linecap="round"/>
<circle cx="178" cy="250" r="22" fill="#2B2B2B"/><circle cx="334" cy="250" r="22" fill="#2B2B2B"/>
<circle cx="185" cy="242" r="7" fill="#fff"/><circle cx="341" cy="242" r="7" fill="#fff"/>
<ellipse cx="140" cy="320" rx="26" ry="16" fill="#F59A8B" opacity=".7"/><ellipse cx="372" cy="320" rx="26" ry="16" fill="#F59A8B" opacity=".7"/>
</svg>`;
const cat = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512">
<path d="M70 230 L96 40 L230 120 Z" fill="#fff" stroke="#fff" stroke-width="28" stroke-linejoin="round"/>
<path d="M442 230 L416 40 L282 120 Z" fill="#fff" stroke="#fff" stroke-width="28" stroke-linejoin="round"/>
<path d="M80 220 L100 60 L220 128 Z" fill="#F5B83D" stroke="#F5B83D" stroke-width="12" stroke-linejoin="round"/>
<path d="M432 220 L412 60 L292 128 Z" fill="#F5B83D" stroke="#F5B83D" stroke-width="12" stroke-linejoin="round"/>
<path d="M112 190 L118 100 L182 138 Z" fill="#FBD9A0"/><path d="M400 190 L394 100 L330 138 Z" fill="#FBD9A0"/>
<circle cx="256" cy="285" r="210" fill="#fff"/><circle cx="256" cy="285" r="196" fill="#F7C04A"/>
<path d="M226 120 q30 40 60 0" stroke="#E39A1E" stroke-width="14" fill="none" stroke-linecap="round"/>
<ellipse cx="256" cy="345" rx="88" ry="62" fill="#FFF1D6"/>
<path d="M240 316 L272 316 L256 334 Z" fill="#E8756A" stroke="#E8756A" stroke-width="8" stroke-linejoin="round"/>
<path d="M256 334 Q240 360 222 350 M256 334 Q272 360 290 350" stroke="#3B2A20" stroke-width="8" fill="none" stroke-linecap="round"/>
<path d="M150 262 Q178 236 206 262" stroke="#2B2B2B" stroke-width="14" fill="none" stroke-linecap="round"/>
<path d="M306 262 Q334 236 362 262" stroke="#2B2B2B" stroke-width="14" fill="none" stroke-linecap="round"/>
<path d="M120 330 L60 320 M120 350 L62 360 M392 330 L452 320 M392 350 L450 360" stroke="#fff" stroke-width="8" stroke-linecap="round"/>
<ellipse cx="150" cy="310" rx="24" ry="14" fill="#F59A8B" opacity=".7"/><ellipse cx="362" cy="310" rx="24" ry="14" fill="#F59A8B" opacity=".7"/>
</svg>`;
(async () => {
  const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 512, height: 512 } });
  for (const [n, s] of [['bear', bear], ['cat', cat]]) {
    await p.setContent(`<html><body style="margin:0;background:transparent">${s.replace('<svg ', '<svg width="512" height="512" style="filter:drop-shadow(0 6px 10px rgba(0,0,0,.25))" ')}</body></html>`);
    await p.screenshot({ path: `${process.argv[2]}/${n}.png`, omitBackground: true });
  }
  await b.close();
})();
