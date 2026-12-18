/* 장면 템플릿 엔진 — 시간 t(초)를 넣으면 그 순간의 화면을 결정적으로 그린다.
 * window.renderScene(scene, opts) → DOM 생성
 * window.seek(t)                  → 모든 [data-fx] 요소를 시각 t 상태로 설정
 *
 * data-fx 종류: rise | pop | fade | sweep | draw | drawv | type | count | grow | zoom | blink
 * data-in(시작초), data-dur(지속초) */
(function () {
  const ICONS = {
    coin: '<circle cx="12" cy="12" r="9"/><path d="M14.5 9a2.5 2.5 0 0 0-2.5-1.5c-1.4 0-2.5.8-2.5 2s1.1 1.7 2.5 2 2.5.8 2.5 2-1.1 2-2.5 2a2.5 2.5 0 0 1-2.5-1.5M12 6v1.5M12 16.5V18"/>',
    plane: '<path d="M17.8 19.2 16 11l3.5-3.5C21 6 21.5 4 21 3c-1-.5-3 0-4.5 1.5L13 8 4.8 6.2c-.5-.1-.9.1-1.1.5l-.3.5c-.2.5-.1 1 .3 1.3L9 12l-2 3H4l-1 1 3 2 2 3 1-1v-3l3-2 3.5 5.3c.3.4.8.5 1.3.3l.5-.2c.4-.3.6-.7.5-1.2z"/>',
    mail: '<rect x="2" y="4" width="20" height="16" rx="2"/><path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7"/>',
    bell: '<path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9"/><path d="M10.3 21a1.94 1.94 0 0 0 3.4 0"/>',
    calendar: '<rect x="3" y="4" width="18" height="18" rx="2"/><path d="M16 2v4M8 2v4M3 10h18"/>',
    search: '<circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/>',
    doc: '<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><path d="M14 2v6h6M16 13H8M16 17H8"/>',
    phone: '<rect x="5" y="2" width="14" height="20" rx="2"/><path d="M12 18h.01"/>',
    monitor: '<rect x="2" y="3" width="20" height="14" rx="2"/><path d="M8 21h8M12 17v4"/>',
    cloud: '<path d="M17.5 19H9a7 7 0 1 1 6.71-9h1.79a4.5 4.5 0 1 1 0 9Z"/>',
    chart: '<path d="M3 3v18h18"/><path d="M18 17V9M13 17V5M8 17v-3"/>',
    spark: '<path d="M12 3l1.9 5.8L20 10l-6.1 1.2L12 17l-1.9-5.8L4 10l6.1-1.2z"/>',
    clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
    shirt: '<path d="M20.38 3.46 16 2a4 4 0 0 1-8 0L3.62 3.46a2 2 0 0 0-1.34 2.23l.58 3.47a1 1 0 0 0 .99.84H6v10c0 1.1.9 2 2 2h8a2 2 0 0 0 2-2V10h2.15a1 1 0 0 0 .99-.84l.58-3.47a2 2 0 0 0-1.34-2.23z"/>',
    user: '<circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/>',
    check: '<path d="M20 6 9 17l-5-5"/>',
    x: '<path d="M18 6 6 18M6 6l12 12"/>',
    bolt: '<path d="M13 2 3 14h9l-1 8 10-12h-9z"/>',
    gift: '<rect x="3" y="8" width="18" height="4" rx="1"/><path d="M12 8v13M19 12v7a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2v-7M7.5 8a2.5 2.5 0 0 1 0-5C10 3 12 8 12 8s2-5 4.5-5a2.5 2.5 0 0 1 0 5"/>',
    play: '<circle cx="12" cy="12" r="9"/><path d="m10 8 6 4-6 4z"/>',
    pin: '<path d="M12 17v5M9 10.8V4h6v6.8l3 3.2H6z"/>',
    heart: '<path d="M19 14c1.5-1.5 3-3.2 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.8 0-3 .5-4.5 2-1.5-1.5-2.7-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4 3 5.5l7 7z"/>',
  };
  const icon = (name) => `<span class="ico"><svg viewBox="0 0 24 24">${ICONS[name] || ICONS.spark}</svg></span>`;
  const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const fx = (kind, t, dur) => `data-fx="${kind}" data-in="${(+t).toFixed(3)}"${dur ? ` data-dur="${dur}"` : ''}`;

  // 등장 간격: 장면 길이(D)의 앞 55% 안에 n개를 분산
  let D = 5;
  const stag = (i, n, start = 0.25) => start + i * Math.min(1.2, Math.max(0.3, (D * 0.55) / Math.max(n, 1)));

  function withHighlight(text, hl, t) {
    const s = esc(text);
    if (!hl || !text.includes(hl)) return s;
    return s.replace(esc(hl), `<span class="hlt" ${fx('sweep', t, 0.45)}>${esc(hl)}</span>`);
  }

  function macWin(title, body, cls = '', attrs = '') {
    return `<div class="win ${cls}" ${attrs}><div class="win-bar"><span class="dotc" style="background:#FF5F57"></span><span class="dotc" style="background:#FEBC2E"></span><span class="dotc" style="background:#28C840"></span><span class="win-title">${esc(title || '')}</span></div>${body}</div>`;
  }

  const T = {
    T01(p) {
      const logo = p.logo_image ? `<img src="${esc(p.logo_image)}">` : esc(p.logo_text || (p.title || 'A')[0]);
      return `<div class="layer"><div class="col">
        <div class="t01-logo" ${fx('pop', 0.1)}>${logo}</div>
        <div class="t01-title" ${fx('rise', 0.45)}>${esc(p.title)}</div>
        ${p.date ? `<div class="pill" ${fx('rise', 0.8)}>${icon('calendar')} ${esc(p.date)}</div>` : ''}
      </div></div>`;
    },
    T02(p) {
      return `<div class="layer"><div class="t02-ph" ${fx('fade', 0)}>${p.image ? `<img src="${esc(p.image)}" style="width:100%;height:100%;object-fit:cover;border-radius:28px">` : '진행자 영상 자리 (ffmpeg overlay)'}</div></div>`;
    },
    T03(p) {
      return `<div class="layer"><div class="col">
        ${p.badge ? `<div class="badge" ${fx('rise', 0.1)}>${esc(p.badge)}</div>` : ''}
        <div class="t03-text" ${fx('rise', 0.25)}>${withHighlight(p.text, p.highlight, 0.75)}</div>
      </div></div>`;
    },
    T04(p) {
      return `<div class="layer"><div class="col">
        <div class="t04-text" ${fx('rise', 0.2)}>${esc(p.text)}</div>
        <div class="t04-btns">
          <div class="pill t04-sub" ${fx('pop', 0.9)}>${icon('play')} 구독</div>
          <div class="pill" ${fx('pop', 1.2)}>${icon('heart')} 좋아요</div>
        </div>
        ${p.channel ? `<div class="t04-ch" ${fx('fade', 1.5)}>${esc(p.channel)}</div>` : ''}
      </div></div>`;
    },
    T05(p) {
      const items = p.items || [];
      const n = items.length;
      const W = 400, G = 90;
      let html = '';
      items.forEach((it, i) => {
        const t = stag(i, n);
        const dark = p.dark_last && i === n - 1 ? 'dark' : '';
        html += `<div class="t05-item ${dark}" ${fx('rise', t)}>
          <div class="t05-num">${String(i + 1).padStart(2, '0')}</div>
          <div class="t05-ico">${icon(it.icon)}</div>
          <div class="t05-label">${esc(it.label)}</div></div>`;
        if (i < n - 1) {
          const left = i * (W + G) + W - 10;
          html += `<div class="t05-line" style="left:${left}px;width:${G + 20}px" ${fx('draw', t + 0.25, 0.4)}></div>`;
        }
      });
      return `<div class="layer"><div class="t05-wrap">${html}</div></div>`;
    },
    T06(p) {
      return `<div class="layer"><div class="col" style="gap:70px">
        <div class="t06-bubble" ${fx('pop', 0.15)}>${withHighlight(p.text, p.highlight, 0.7)}</div>
        <div class="t06-who" ${fx('fade', 0.4)}><div class="t06-avatar">${icon('user')}</div>${esc(p.who || '')}</div>
      </div></div>`;
    },
    T07(p) {
      const side = (s, ok, t) => macWin(s.title, `<div class="t07-body">
          <div class="t07-mark" style="background:${ok ? 'var(--ok)' : 'var(--accent)'}" ${fx('pop', t + 0.35)}>${icon(ok ? 'check' : 'x')}</div>
          <div class="t07-h">${esc(s.title)}</div>
          ${(s.lines || []).map((l, k) => `<div class="t07-line" ${fx('rise', t + 0.5 + k * 0.25)}>${esc(l)}</div>`).join('')}
        </div>`, 't07-win', fx('rise', t));
      const t2 = Math.max(1.0, D * 0.4);
      return `<div class="layer"><div class="row" style="gap:90px">${side(p.left || {}, false, 0.15)}${side(p.right || {}, true, t2)}</div></div>`;
    },
    T08(p) {
      const boxes = (p.boxes || []).map((b) => `<div class="rbox" style="left:${b.x}%;top:${b.y}%;width:${b.w}%;height:${b.h}%" ${fx('pop', b.t ?? 1)}></div>`).join('');
      const z = p.zoom ? `data-zoom='${JSON.stringify(p.zoom)}'` : '';
      // video: render.mjs 가 프레임마다 #t08img 의 src 를 교체
      const src = p.video ? '' : esc(p.image || '');
      const view = (p.image || p.video) ? `<img id="t08img" src="${src}" ${z} ${p.zoom ? fx('zoom', p.zoom.t ?? 1.5, 0.6) : ''}>` : `<div class="t08-ph">${esc(p.placeholder || '화면 녹화 영역')}</div>`;
      // blur: 개인정보 가림 박스 (항상 표시, 좌표는 %)
      const blurs = (p.blur || []).map((b) => `<div class="blurbox" style="left:${b.x}%;top:${b.y}%;width:${b.w}%;height:${b.h}%"></div>`).join('');
      const cap = p.caption ? `<div class="t08-cap" ${fx('rise', p.caption_t ?? 0.6)}>${withHighlight(p.caption, p.highlight, (p.caption_t ?? 0.6) + 0.4)}</div>` : '';
      // 캡션은 창 위에 둔다: 하단은 번인 자막 자리
      return `<div class="layer t08-layer"><div class="col" style="gap:22px">${cap}${macWin(p.title || '', `<div class="t08-view"><div class="t08-zoomwrap">${view}${blurs}${boxes}</div></div>`, 't08-win', fx('rise', 0.1))}</div></div>`;
    },
    T09(p) {
      const typeStart = 0.5;
      const typeDur = Math.min(Math.max(1.2, (p.prompt || '').length * 0.06), D * 0.45);
      const sendT = typeStart + typeDur + 0.25;
      const replyT = sendT + 0.7;
      const side = (p.side_cards || []).map((c, i) => `<div class="card side-card" ${fx('rise', replyT + 0.3 + i * 0.35)}>${icon(c.icon)}${esc(c.label)}</div>`).join('');
      return `<div class="layer"><div class="row" style="gap:110px">
        <div class="t09-phone" ${fx('rise', 0.05)}><div class="t09-screen">
          <div class="t09-head">${esc(p.app || 'AI Agent')}</div>
          <div class="t09-chat">
            <div class="msg me" ${fx('pop', sendT)}>${esc(p.prompt)}</div>
            <div class="msg ai" ${fx('pop', replyT)}>${esc(p.reply)}</div>
          </div>
          <div class="t09-input"><span data-fx="type" data-in="${typeStart}" data-dur="${typeDur.toFixed(2)}" data-until="${sendT}" data-text="${esc(p.prompt)}"></span><span class="caret" data-fx="blink" data-in="0"></span></div>
        </div></div>
        ${side ? `<div class="col" style="gap:30px;align-items:flex-start">${side}</div>` : ''}
      </div></div>`;
    },
    T10(p) {
      const nodes = p.nodes || [];
      let html = '';
      nodes.forEach((nd, i) => {
        const t = stag(i, nodes.length);
        html += `<div class="card t10-node" ${fx('rise', t)}>${nd.icon ? icon(nd.icon) : ''}${esc(nd.label)}</div>`;
        if (i < nodes.length - 1) html += `<div class="t10-arrow" ${fx('fade', t + 0.3)}>→</div>`;
      });
      return `<div class="layer"><div class="row" style="gap:40px">${html}</div></div>`;
    },
    T11(p) {
      const ev = p.events || [];
      const html = ev.map((e, i) => {
        const left = ev.length === 1 ? 50 : 8 + (84 * i) / (ev.length - 1);
        return `<div class="t11-ev" style="left:${left}%" ${fx('rise', 0.5 + stag(i, ev.length, 0))}>
          <div class="t11-date">${esc(e.date)}</div><div class="t11-dot"></div><div class="t11-label">${esc(e.label)}</div></div>`;
      }).join('');
      return `<div class="layer"><div class="t11"><div class="t11-axis" ${fx('draw', 0.1, 0.8)}></div>${html}</div></div>`;
    },
    T12(p) {
      const inner = p.image ? `<img src="${esc(p.image)}">` : icon(p.icon);
      return `<div class="layer"><div class="col" style="gap:50px">
        <div class="t12-circle" ${fx('pop', 0.1)}>${inner}</div>
        <div class="t12-cap" ${fx('rise', 0.5)}>${withHighlight(p.caption, p.highlight, 0.9)}</div></div></div>`;
    },
    T13(p) {
      const logos = p.logos || [];
      const cols = p.columns || Math.min(5, logos.length);
      const html = logos.map((l, i) => `<div class="card t13-tile" ${fx('pop', 0.2 + i * Math.min(0.2, (D * 0.5) / logos.length))}>${l.image ? `<img src="${esc(l.image)}" style="max-width:80%;max-height:80%">` : esc(l.label || l)}</div>`).join('');
      return `<div class="layer"><div class="col">${p.title ? `<div class="t12-cap" style="font-size:60px" ${fx('rise', 0)}>${esc(p.title)}</div>` : ''}<div class="t13" style="grid-template-columns:repeat(${cols},280px)">${html}</div></div></div>`;
    },
    T14(p) {
      return `<div class="layer"><div class="col">
        ${p.label ? `<div class="t14-label" ${fx('rise', 0.1)}>${esc(p.label)}</div>` : ''}
        <div ${fx('pop', 0.2)}><span class="t14-num" data-fx="count" data-in="0.4" data-dur="${p.count_dur || 1.6}" data-from="${p.from || 0}" data-to="${p.to}"></span><span class="t14-unit">${esc(p.unit || '')}</span></div>
      </div></div>`;
    },
    T15(p) {
      const vals = p.values || [];
      const max = Math.max(...vals.map((v) => v.value), 1);
      const html = vals.map((v, i) => `<div class="t15-bar">
        <div class="t15-val" ${fx('fade', 0.6 + i * 0.3)}>${esc(v.display ?? v.value)}</div>
        <div class="t15-fill ${v.accent ? 'accent' : ''}" style="height:${(v.value / max) * 400}px" ${fx('grow', 0.3 + i * 0.3, 0.6)}></div>
        <div class="t15-lab">${esc(v.label)}</div></div>`).join('');
      return `<div class="layer"><div class="col">${p.title ? `<div class="t12-cap" style="font-size:60px" ${fx('rise', 0)}>${esc(p.title)}</div>` : ''}<div class="t15">${html}</div></div></div>`;
    },
    T16(p) {
      const idx = p.index || 1;
      const items = (p.contents || []).map((c, i) => {
        const n = i + 1;
        const st = n < idx ? 'done' : n === idx ? 'cur' : '';
        return `<div class="t16-item ${st}"><span class="n">${String(n).padStart(2, '0')}</span>${esc(c)}${st === 'done' ? `<span class="ck">${icon('check')}</span>` : ''}</div>`;
      }).join('');
      return `<div class="layer"><div class="t16">
        <div class="t16-left"><div class="t16-chap" ${fx('rise', 0.1)}>CHAPTER ${String(idx).padStart(2, '0')}</div>
        <div class="t16-title" ${fx('rise', 0.3)}>${esc(p.title)}</div></div>
        <div class="t16-card" ${fx('rise', 0.5)}><h4>CONTENTS</h4>${items}</div>
      </div></div>`;
    },
  };

  window.renderScene = function (scene, opts = {}) {
    D = opts.duration || 5;
    document.body.classList.toggle('dark', opts.theme === 'dark');
    const stage = document.getElementById('stage');
    stage.className = scene.template === 'T16' ? 'chapter' : '';
    const fn = T[scene.template];
    if (!fn) throw new Error('unknown template ' + scene.template);
    let html = fn(scene.on_screen || {});
    if (opts.presenter_mode === 'pip' && scene.presenter_overlay !== false && !['T02', 'T16'].includes(scene.template)) {
      html += `<div class="pip">${opts.pip_image ? `<img src="${esc(opts.pip_image)}">` : ''}</div>`;
    }
    stage.innerHTML = html;
    window.seek(0);
  };

  const clamp = (x) => Math.max(0, Math.min(1, x));
  const easeOut = (x) => 1 - Math.pow(1 - x, 3);
  const easeBack = (x) => { const c1 = 1.70158, c3 = c1 + 1; return 1 + c3 * Math.pow(x - 1, 3) + c1 * Math.pow(x - 1, 2); };
  const easeInOut = (x) => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2);

  window.seek = function (t) {
    document.querySelectorAll('[data-fx]').forEach((el) => {
      const kind = el.dataset.fx;
      const t0 = parseFloat(el.dataset.in || 0);
      const dur = parseFloat(el.dataset.dur || (kind === 'pop' ? 0.45 : 0.4));
      const raw = clamp((t - t0) / dur);
      const p = easeOut(raw);
      switch (kind) {
        case 'rise': el.style.opacity = p; el.style.transform = `translateY(${(1 - p) * 28}px)`; break;
        case 'fade': el.style.opacity = p; break;
        case 'pop': { const b = raw <= 0 ? 0 : easeBack(raw); el.style.opacity = clamp(raw * 2.5); el.style.transform = `scale(${0.6 + 0.4 * b})`; break; }
        case 'sweep': el.style.backgroundSize = `${p * 100}% 42%`; break;
        case 'draw': el.style.transform = `scaleX(${p})`; break;
        case 'grow': el.style.transform = `scaleY(${p})`; break;
        case 'zoom': { const z = JSON.parse(el.dataset.zoom || '{}'); const s = 1 + ((z.scale || 1.6) - 1) * easeInOut(raw); const tgt = el.closest('.t08-zoomwrap') || el; tgt.style.transformOrigin = `${z.x ?? 50}% ${z.y ?? 50}%`; tgt.style.transform = `scale(${s})`; break; }
        case 'type': {
          const txt = el.dataset.text || '';
          const until = parseFloat(el.dataset.until || 1e9);
          el.textContent = t >= until ? '' : txt.slice(0, Math.round(txt.length * clamp((t - t0) / dur)));
          break;
        }
        case 'blink': el.style.opacity = Math.floor(t * 2) % 2 === 0 ? 1 : 0; break;
        case 'count': {
          const from = parseFloat(el.dataset.from || 0), to = parseFloat(el.dataset.to || 0);
          el.textContent = Math.round(from + (to - from) * easeInOut(raw)).toLocaleString('ko-KR');
          break;
        }
      }
    });
  };
})();
