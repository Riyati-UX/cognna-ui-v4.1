// Cognna UI v4.1 — platform walkthrough recorder.
// usage: node rec.cjs [chapterId ...]   (no args = all). One webm per chapter in ./clips + clips/<id>.json (trim offset).
const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');
const U = process.env.U || 'http://localhost:5200';
const W = 1728, H = 1117;
const OUT = path.join(__dirname, 'clips');
fs.mkdirSync(OUT, { recursive: true });

const overlay = () => {
  try { document.documentElement.style.background = '#050913'; } catch (e) {}
  const css = `
  #__cur{position:fixed;left:-60px;top:-60px;width:26px;height:26px;z-index:2147483647;pointer-events:none;transform:translate(-3px,-2px);transition:transform .12s;filter:drop-shadow(0 2px 6px rgba(0,0,0,.55))}
  #__cur.down{transform:translate(-3px,-2px) scale(.86)}
  .__rip{position:fixed;width:14px;height:14px;margin:-7px 0 0 -7px;border-radius:50%;border:2px solid var(--__acc,#fbbf24);z-index:2147483646;pointer-events:none;animation:__rip .6s ease-out forwards}
  @keyframes __rip{to{transform:scale(4.2);opacity:0}}
  #__cap{position:fixed;left:50%;bottom:30px;transform:translateX(-50%);display:flex;align-items:center;gap:14px;padding:10px 22px 10px 10px;border-radius:999px;background:rgba(6,11,26,.86);backdrop-filter:blur(14px);border:1px solid rgba(255,255,255,.12);box-shadow:0 18px 50px rgba(0,0,0,.5);color:#fff;font:500 17px/1.2 "Gotham Pro",system-ui,sans-serif;z-index:2147483640;pointer-events:none;opacity:0;transition:opacity .35s, transform .35s;white-space:nowrap}
  #__cap.on{opacity:1}
  #__cap .tag{font:700 11px/1 "Gotham Pro",sans-serif;letter-spacing:.14em;text-transform:uppercase;padding:8px 12px;border-radius:999px;background:color-mix(in srgb,var(--__acc) 22%,transparent);color:var(--__acc);border:1px solid color-mix(in srgb,var(--__acc) 45%,transparent)}
  #__cap .txt{transition:opacity .25s, transform .25s}
  #__cap .txt.swap{opacity:0;transform:translateY(6px)}
  #__prog{position:fixed;left:0;right:0;bottom:0;height:4px;background:rgba(255,255,255,.06);z-index:2147483641;pointer-events:none;display:flex;gap:3px}
  #__prog i{flex:1;background:rgba(255,255,255,.10);position:relative;overflow:hidden}
  #__prog i.done{background:rgba(255,255,255,.35)}
  #__prog i.cur::after{content:"";position:absolute;inset:0;background:var(--__acc);transform-origin:left;animation:__grow var(--__dur,40s) linear forwards}
  @keyframes __grow{from{transform:scaleX(0)}to{transform:scaleX(1)}}
  #__spot{position:fixed;z-index:2147483630;pointer-events:none;border-radius:14px;box-shadow:0 0 0 9999px rgba(2,6,18,.62);outline:2px solid var(--__acc);outline-offset:4px;opacity:0;transition:all .45s cubic-bezier(.2,.8,.2,1)}
  #__spot.on{opacity:1}
  #__spot b{position:absolute;left:0;top:calc(100% + 14px);font:600 15px "Gotham Pro",sans-serif;color:#fff;background:var(--__acc);color:#0a1122;padding:7px 12px;border-radius:8px;white-space:nowrap}
  #__spot.up b{top:auto;bottom:calc(100% + 14px)}
  #__card{position:fixed;inset:0;z-index:2147483645;display:grid;place-items:center;background:radial-gradient(1200px 700px at 30% 35%,color-mix(in srgb,var(--__acc) 18%,#0a1122),#050913 70%);color:#fff;font-family:"Gotham Pro",system-ui,sans-serif;opacity:1;transition:opacity .7s ease, transform .9s cubic-bezier(.2,.8,.2,1), filter .7s;overflow:hidden}
  #__card.out{opacity:0;transform:scale(1.06);filter:blur(6px)}
  #__card .grid{position:absolute;inset:-50%;background-image:linear-gradient(rgba(255,255,255,.045) 1px,transparent 1px),linear-gradient(90deg,rgba(255,255,255,.045) 1px,transparent 1px);background-size:64px 64px;transform:perspective(900px) rotateX(58deg) translateY(var(--gy,0));animation:__gridmove 6s linear infinite;mask-image:radial-gradient(closest-side,#000,transparent)}
  @keyframes __gridmove{to{--gy:64px;background-position:0 64px}}
  #__card .glow{position:absolute;width:780px;height:780px;border-radius:50%;background:radial-gradient(closest-side,color-mix(in srgb,var(--__acc) 35%,transparent),transparent);filter:blur(30px);animation:__float 7s ease-in-out infinite alternate;left:52%;top:10%}
  @keyframes __float{to{transform:translate(-120px,80px) scale(1.15)}}
  #__card .in{position:relative;width:1280px;display:grid;grid-template-columns:auto 1fr;gap:56px;align-items:center}
  #__card .num{font:700 230px/0.8 "Gotham Pro",sans-serif;color:transparent;-webkit-text-stroke:2px color-mix(in srgb,var(--__acc) 80%,#fff);opacity:.9;animation:__up .9s cubic-bezier(.2,.8,.2,1) both}
  #__card .kick{font:700 14px "Gotham Pro",system-ui,sans-serif;letter-spacing:.3em;text-transform:uppercase;color:var(--__acc);animation:__up .8s .1s cubic-bezier(.2,.8,.2,1) both}
  #__card h1{font:700 96px/1 "Gotham Pro",sans-serif;margin:14px 0 18px;letter-spacing:-.02em;animation:__up .9s .18s cubic-bezier(.2,.8,.2,1) both}
  #__card p{font:400 22px/1.5 "Gotham Pro",system-ui,sans-serif;color:rgba(255,255,255,.72);max-width:820px;margin:0 0 28px;animation:__up .9s .28s cubic-bezier(.2,.8,.2,1) both}
  #__card .line{height:3px;width:0;background:linear-gradient(90deg,var(--__acc),transparent);animation:__line 1.4s .2s cubic-bezier(.2,.8,.2,1) forwards;margin-bottom:28px}
  @keyframes __line{to{width:520px}}
  #__card .chips{display:flex;flex-wrap:wrap;gap:10px}
  #__card .chips span{font:500 15px "Gotham Pro",system-ui,sans-serif;padding:10px 16px;border-radius:999px;border:1px solid rgba(255,255,255,.14);background:rgba(255,255,255,.04);animation:__up .6s cubic-bezier(.2,.8,.2,1) both}
  @keyframes __up{from{opacity:0;transform:translateY(26px)}to{opacity:1;transform:none}}
  #__card .center p{max-width:1100px}
  #__card .center{text-align:center;position:relative;display:flex;flex-direction:column;align-items:center}
  #__card .logo{height:64px;margin-bottom:34px;animation:__up .9s both}
  #__card .logo svg,#__card .logo img{height:64px;width:auto}
  #__card .stats{display:flex;gap:18px;margin-top:40px}
  #__card .stat{min-width:190px;padding:20px 22px;border-radius:20px;border:1px solid rgba(255,255,255,.12);background:rgba(255,255,255,.035);backdrop-filter:blur(6px);animation:__up .8s cubic-bezier(.2,.8,.2,1) both;text-align:left}
  #__card .stat b{display:block;font:700 46px/1 "Gotham Pro",system-ui,sans-serif;color:#fff}
  #__card .stat small{display:block;margin-top:8px;font:500 14px "Gotham Pro",system-ui,sans-serif;color:rgba(255,255,255,.6);letter-spacing:.04em}
  #__card .mods{display:flex;gap:12px;margin-top:34px}
  #__card .mods span{font:600 15px "Gotham Pro",system-ui,sans-serif;padding:10px 18px;border-radius:999px;border:1px solid var(--c);color:var(--c);background:color-mix(in srgb,var(--c) 12%,transparent);animation:__up .6s cubic-bezier(.2,.8,.2,1) both}
  `;
  const add = () => {
    if (document.getElementById('__cur')) return;
    const st = document.createElement('style'); st.textContent = css; document.head.append(st);
    ['GothamPro.woff2', 'GothamPro-Medium.woff2', 'GothamPro-Bold.woff2'].forEach(f => { const l = document.createElement('link'); l.rel = 'preload'; l.as = 'font'; l.type = 'font/woff2'; l.crossOrigin = ''; l.href = '/fonts/' + f; document.head.append(l); });
    const cur = document.createElement('div'); cur.id = '__cur';
    cur.innerHTML = '<svg viewBox="0 0 24 24" width="26" height="26"><path d="M4 2.5l15.5 9.2-6.9 1.4 3.9 7.4-2.9 1.5-3.9-7.4-5.2 4.8z" fill="#fff" stroke="#0a1122" stroke-width="1.4" stroke-linejoin="round"/></svg>';
    const cap = document.createElement('div'); cap.id = '__cap'; cap.innerHTML = '<span class="tag"></span><span class="txt"></span>';
    const prog = document.createElement('div'); prog.id = '__prog';
    const spot = document.createElement('div'); spot.id = '__spot'; spot.innerHTML = '<b></b>';
    document.body.append(spot, cap, prog, cur);
    addEventListener('mousemove', e => { cur.style.left = e.clientX + 'px'; cur.style.top = e.clientY + 'px'; }, true);
    addEventListener('mousedown', e => { cur.classList.add('down'); const r = document.createElement('div'); r.className = '__rip'; r.style.left = e.clientX + 'px'; r.style.top = e.clientY + 'px'; document.body.append(r); setTimeout(() => r.remove(), 700); }, true);
    addEventListener('mouseup', () => cur.classList.remove('down'), true);
    const chap = JSON.parse(sessionStorage.getItem('__chap') || 'null');
    if (chap) window.__setChap(chap, true);
    const c = sessionStorage.getItem('__captxt'); if (c) window.__cap(c, true);
    const card = sessionStorage.getItem('__card'); if (card) window.__card(JSON.parse(card));
    const p = sessionStorage.getItem('__cur'); if (p) { const [x, y] = JSON.parse(p); cur.style.left = x + 'px'; cur.style.top = y + 'px'; }
  };
  window.__setChap = (chap, instant) => {
    sessionStorage.setItem('__chap', JSON.stringify(chap));
    document.documentElement.style.setProperty('--__acc', chap.color);
    const cap = document.getElementById('__cap'); if (!cap) return;
    cap.querySelector('.tag').textContent = String(chap.n).padStart(2, '0') + ' · ' + chap.name;
    const prog = document.getElementById('__prog');
    prog.innerHTML = Array.from({ length: chap.total }, (_, i) => `<i class="${i < chap.n - 1 ? 'done' : i === chap.n - 1 ? 'cur' : ''}"></i>`).join('');
    prog.style.setProperty('--__dur', chap.dur + 's');
    const curBar = prog.querySelector('.cur'); if (curBar && chap.start) { curBar.style.setProperty('animation-delay', -((Date.now() - chap.start) / 1000) + 's'); }
  };
  window.__cap = (t, instant) => {
    sessionStorage.setItem('__captxt', t || '');
    const cap = document.getElementById('__cap'); if (!cap) return;
    const txt = cap.querySelector('.txt');
    if (!t) { cap.classList.remove('on'); return; }
    if (instant || !cap.classList.contains('on')) { txt.textContent = t; cap.classList.add('on'); return; }
    txt.classList.add('swap'); setTimeout(() => { txt.textContent = t; txt.classList.remove('swap'); }, 220);
  };
  window.__spot = (r, label, up) => {
    const s = document.getElementById('__spot'); if (!s) return;
    if (!r) { s.classList.remove('on'); return; }
    Object.assign(s.style, { left: r.x - 8 + 'px', top: r.y - 8 + 'px', width: r.width + 16 + 'px', height: r.height + 16 + 'px' });
    s.querySelector('b').textContent = label || ''; s.querySelector('b').style.display = label ? '' : 'none';
    s.classList.toggle('up', !!up); s.classList.add('on');
  };
  window.__card = (d) => {
    sessionStorage.setItem('__card', JSON.stringify(d));
    document.getElementById('__card')?.remove();
    const el = document.createElement('div'); el.id = '__card';
    if (d.color) el.style.setProperty('--__acc', d.color);
    el.innerHTML = '<div class="grid"></div><div class="glow"></div>' + d.html;
    el.querySelectorAll('[data-d]').forEach(n => n.style.animationDelay = n.dataset.d + 's');
    document.body.append(el);
  };
  window.__cardOut = () => { sessionStorage.removeItem('__card'); const el = document.getElementById('__card'); if (el) { el.classList.add('out'); setTimeout(() => el.remove(), 900); } };
  document.readyState === 'loading' ? addEventListener('DOMContentLoaded', add) : add();
};

const COL = { blue: '#6b86ce', yellow: '#fbbf24', cyan: '#00b8db', green: '#00c950', orange: '#ff7c1a', red: '#f66868', violet: '#a78bfa' };
const CHAPTERS = [];
const chapter = (id, name, color, dur, sub, chips, fn) => CHAPTERS.push({ id, name, color, dur, sub, chips, fn });

function rig(p) {
  let pos = { x: W * 0.62, y: H * 0.55 };
  const wait = ms => p.waitForTimeout(ms);
  const log = [];
  const step = async (name, fn) => { try { await fn(); } catch (e) { log.push(name + ': ' + e.message.split('\n')[0]); console.log('  ! ' + name + ': ' + e.message.split('\n')[0]); } };
  const cap = t => p.evaluate(t => window.__cap && window.__cap(t), t);
  const moveTo = async (x, y, steps) => {
    const d = Math.hypot(x - pos.x, y - pos.y); steps = steps || Math.max(12, Math.min(40, Math.round(d / 22)));
    // ease-in-out path
    const sx = pos.x, sy = pos.y;
    for (let i = 1; i <= steps; i++) { const t = i / steps, e = t < .5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2; await p.mouse.move(sx + (x - sx) * e, sy + (y - sy) * e); await wait(12); }
    pos = { x, y };
    await p.evaluate(([x, y]) => sessionStorage.setItem('__cur', JSON.stringify([x, y])), [x, y]).catch(() => {});
  };
  const box = async (loc) => { await loc.waitFor({ state: 'visible', timeout: 5000 }); await loc.scrollIntoViewIfNeeded({ timeout: 3000 }).catch(() => {}); return loc.boundingBox(); };
  const hover = async (loc, dx = .5, dy = .5) => { const b = await box(loc); await moveTo(b.x + b.width * dx, b.y + b.height * dy); };
  const click = async (loc, opts = {}) => { await hover(loc, opts.dx, opts.dy); await wait(opts.pause ?? 220); await p.mouse.down(); await wait(90); await p.mouse.up(); await wait(opts.after ?? 0); };
  const type = async (loc, text, delay = 45) => { await click(loc); await p.keyboard.type(text, { delay }); };
  const spot = async (loc, label, ms = 1800, up = false) => { const b = await box(loc); await p.evaluate(([r, l, u]) => window.__spot(r, l, u), [b, label, up]); await wait(ms); await p.evaluate(() => window.__spot(null)); await wait(350); };
  const spotAround = async (loc, w, h, label, ms = 1800) => { const b = await box(loc); const cx = b.x + b.width / 2, cy = b.y + b.height / 2; await p.evaluate(([r, l]) => window.__spot(r, l), [{ x: cx - w / 2, y: cy - h / 2, width: w, height: h }, label]); await wait(ms); await p.evaluate(() => window.__spot(null)); await wait(350); };
  // in-app navigation (no reload, no white flash) — the router listens to popstate
  const go = async (url, ms = 0) => { await p.evaluate(u => { history.pushState({}, '', u); dispatchEvent(new PopStateEvent('popstate')); }, url); await wait(ms); };
  const smooth = async (dy, ms = 900) => { const n = 18; for (let i = 0; i < n; i++) { await p.mouse.wheel(0, dy / n); await wait(ms / n); } };
  return { mark: 0, wait, step, cap, go, moveTo, hover, click, type, spot, spotAround, smooth, log, get pos() { return pos; } };
}

const nav = (p, name) => p.locator('header, nav').first().getByRole('link', { name, exact: true }).or(p.locator('header, nav').first().getByRole('button', { name, exact: true })).first();

// ───────────────────────── chapters ─────────────────────────
chapter('intro', 'Intro', COL.yellow, 9, '', [], async (p, r) => {
  await p.goto(U + '/sign-in'); await p.waitForTimeout(600);
  const logo = await p.evaluate(() => (document.querySelector('a[aria-label^="Cognna"]')?.innerHTML || ''));
  await p.evaluate(([logo, COL]) => window.__card({
    color: COL.yellow,
    html: `<div class="center"><div class="logo">${logo}</div>
      <div class="kick" data-d=".2">Cognna UI v4.1 · Product walkthrough</div>
      <h1 data-d=".35" style="font-size:104px">One platform.<br>Every flow.</h1>
      <p data-d=".55" style="text-align:center">Discover, Detect, Investigate and Respond, built from Figma on Cognna DS v4,<br>connected end to end and tested in every state.</p>
      <div class="stats">
        <div class="stat" data-d=".8"><b data-count="5">0</b><small>MODULES</small></div>
        <div class="stat" data-d=".95"><b data-count="133">0</b><small>SCREENS REACHED FROM ONE LINK</small></div>
        <div class="stat" data-d="1.1"><b data-count="3">0</b><small>ROLES · SUPER · MSSP · CLIENT</small></div>
        <div class="stat" data-d="1.25"><b>4</b><small>STATES · DATA · LOADING · EMPTY · ERROR</small></div>
      </div></div>`,
  }), [logo, COL]);
  await p.reload(); r.mark = Date.now(); await p.waitForTimeout(150);
  await p.evaluate(() => document.querySelectorAll('#__card [data-count]').forEach(el => { const n = +el.dataset.count, t0 = performance.now() + 900; const f = now => { const k = Math.min(1, Math.max(0, (now - t0) / 1400)); el.textContent = Math.round(n * (1 - Math.pow(1 - k, 3))); if (k < 1) requestAnimationFrame(f); }; requestAnimationFrame(f); }));
  await r.wait(6200);
  await p.evaluate(([COL]) => window.__card({ color: COL.yellow, html: `<div class="center"><div class="kick">The journey</div><h1 style="font-size:72px">Sign in → Home → Discover → Detect<br>→ Respond → Investigate → Settings</h1>
    <div class="mods"><span style="--c:${COL.blue}" data-d=".1">Getting started</span><span style="--c:${COL.yellow}" data-d=".2">Home & Dashboards</span><span style="--c:${COL.cyan}" data-d=".3">Discover</span><span style="--c:${COL.red}" data-d=".4">Detect</span><span style="--c:${COL.orange}" data-d=".5">Respond</span><span style="--c:${COL.violet}" data-d=".6">Investigate</span><span style="--c:${COL.green}" data-d=".7">Settings & Marketplace</span></div></div>` }), [COL]);
  await r.wait(3600);
});

chapter('signin', 'Getting started', COL.blue, 16, 'Secure sign-in with real validation, then straight into the platform.', ['Sign in', 'Validation', 'Forgot password', 'Activation'], async (p, r, enter) => {
  await enter('/sign-in');
  await r.cap('Sign in — every field validates as you go');
  await r.step('bad login', async () => {
    await r.type(p.getByPlaceholder('Input your registered email'), 'ahmed.s@cognna.com', 35);
    await r.type(p.getByPlaceholder('Input your password account'), 'wrong-pass', 45);
    await r.click(p.getByRole('button', { name: 'Login' }), { after: 1600 });
    await r.cap('Wrong password? A clear, non-revealing error');
    await r.wait(1600);
  });
  await r.step('good login', async () => {
    await r.cap('The right credentials take you straight to Home');
    const pw = p.getByPlaceholder('Input your password account');
    await r.click(pw); await p.keyboard.press('Control+A'); await p.keyboard.type('Cognna@2026', { delay: 50 });
    await r.click(p.getByRole('button', { name: 'Show password' }), { after: 700 });
    await r.click(p.getByRole('button', { name: 'Login' }), { after: 2600 });
  });
});

chapter('home', 'Home', COL.yellow, 35, 'A living overview: KPIs that open their own trend, the Cognna Score and an AI analyst one question away.', ['KPI popovers', 'Cognna Score', 'Date range', 'Ask Cognna AI'], async (p, r, enter) => {
  await enter('/?role=client');
  await r.cap('Numbers count up, charts draw in');
  await r.wait(1800);
  await r.step('kpi', async () => {
    await r.cap('Every KPI opens its own trend popover');
    await r.click(p.getByRole('button', { name: /^New Threats/ }), { after: 2600 });
    await p.keyboard.press('Escape'); await r.wait(400);
    await r.click(p.getByRole('button', { name: /^Assets at Risk/ }), { after: 2400 });
    await p.keyboard.press('Escape'); await r.wait(400);
  });
  await r.step('score', async () => { await r.cap('The Cognna Score explains what moved it'); await r.spotAround(p.getByRole('button', { name: /Score details/ }), 380, 380, 'Cognna Score', 2400); });
  await r.step('range', async () => {
    await r.cap('Change the date range — everything re-animates');
    await r.click(p.getByRole('button', { name: /^Date:/ }), { after: 700 });
    await r.click(p.getByRole('menuitemradio', { name: 'Last 30 days' }), { after: 2200 });
  });
  await r.step('ai', async () => {
    await r.cap('Ask Cognna AI in plain language');
    await r.type(p.getByPlaceholder(/Ask Cognna AI/i).first(), 'What should I fix first this week?', 40);
    await p.keyboard.press('Enter'); await r.wait(6500);
    await r.click(p.getByRole('button', { name: 'Close Cognna AI' }), { after: 800 });
  });
});

chapter('dash', 'Dashboards', COL.yellow, 35, 'The SOC dashboard plus AI Custom Dashboards: describe what you need and Cognna AI builds it.', ['Default dashboard', 'Drill-down', 'AI builder', 'Widget library'], async (p, r, enter) => {
  await enter('/dashboard');
  await r.cap('Dashboard — threats and cases at a glance');
  await r.wait(1500);
  await r.step('spot', async () => { await r.spot(p.getByRole('button', { name: /critical threats — view list/ }), 'Click any segment to drill down', 2000); });
  await r.step('scroll', async () => { await r.smooth(650, 1400); await r.wait(900); await r.smooth(-650, 900); });
  await r.step('builder', async () => {
    await r.cap('AI Custom Dashboards — build one by describing it');
    await r.click(nav(p, 'Home'), { after: 600 });
    const item = p.getByRole('menuitem', { name: /AI Custom Dashboards/ }).first();
    if (await item.isVisible().catch(() => false)) await r.click(item, { after: 1500 }); else await r.go('/dashboards');
    await r.wait(800);
    await r.click(p.getByRole('button', { name: 'Create new dashboard' }).first(), { after: 1200 });
    await r.type(p.getByPlaceholder('Describe the dashboard you want'), 'Critical threats and open cases for my finance servers', 32);
    await r.click(p.getByRole('button', { name: 'Build dashboard' }), { after: 600 });
    await r.cap('Cognna AI drafts the widgets on the canvas…');
    await r.wait(5200);
    await r.cap('…then drag, resize and fine-tune from the widget library');
    await r.hover(p.getByRole('button', { name: /^Add Threats trend/ })); await r.wait(900);
    await r.smooth(400, 900); await r.wait(1200);
  });
});

chapter('discover', 'Discover', COL.cyan, 53, 'Know every asset: inventory, attack surface, data stream and vulnerabilities.', ['Assets', 'Asset page', 'Contain', 'Attack Surface', 'Data Stream', 'Vulnerability Management'], async (p, r, enter) => {
  await enter('/discover/assets');
  await r.cap('Assets — overview and a filterable inventory');
  await r.wait(1500);
  await r.step('filter', async () => {
    await r.click(p.getByRole('button', { name: 'Filter Status' }), { after: 900 });
    await p.keyboard.press('Escape'); await r.wait(300);
    await r.type(p.getByPlaceholder(/Search by \(Name/), 'PROD', 70); await r.wait(1300);
  });
  await r.step('asset page', async () => {
    await r.cap('Open an asset for details, insights and security coverage');
    await r.click(p.getByRole('link', { name: 'PROD-WEB-01' }).first(), { after: 1800 });
    await r.click(p.getByRole('tab', { name: 'Asset Insights' }).or(p.getByRole('button', { name: 'Asset Insights' })).first(), { after: 1700 });
    await r.click(p.getByRole('tab', { name: 'Security Coverage' }).or(p.getByRole('button', { name: 'Security Coverage' })).first(), { after: 1700 });
  });
  await r.step('contain', async () => {
    await r.cap('Contain a host — Cognna recommends the right vendor');
    await r.click(p.getByRole('button', { name: 'Actions' }).first(), { after: 600 });
    await r.click(p.getByRole('menuitem', { name: 'Contain' }), { after: 1200 });
    const sel = p.getByRole('dialog').getByRole('button').filter({ hasText: /Select action/ }).first();
    if (await sel.isVisible().catch(() => false)) { await r.click(sel, { after: 600 }); const opt = p.getByRole('menuitemradio').or(p.getByRole('option')).or(p.getByRole('menuitem')).first(); await r.click(opt, { after: 1600 }); }
    else await r.wait(1500);
    await p.keyboard.press('Escape'); await r.wait(500); await p.keyboard.press('Escape'); await r.wait(400);
  });
  await r.step('asm', async () => {
    await r.cap('Attack Surface — collections, scans and exposed findings');
    await r.go('/discover/attack-surface'); await r.wait(1800);
    await r.click(p.getByRole('link', { name: 'View details' }).first(), { after: 2200 });
  });
  await r.step('ds', async () => {
    await r.cap('Data Stream — spot a broken connector and check it in place');
    await r.go('/discover/data-stream?expand=ds-006'); await r.wait(2200);
    const chk = p.getByRole('button', { name: /Check Connection/ }).first();
    await r.click(chk, { after: 2400 });
  });
  await r.step('vm', async () => {
    await r.cap('Vulnerability Management — findings, scans and reports');
    await r.go('/discover/vulnerability-management/vulnerabilities'); await r.wait(1800);
    await r.click(p.getByRole('button', { name: 'Filter Severity' }), { after: 1100 });
    await p.keyboard.press('Escape');
    await r.click(p.getByRole('tab', { name: 'Agent scan' }).or(p.getByRole('button', { name: 'Agent scan' })).first(), { after: 1800 });
  });
});

chapter('detect', 'Detect', COL.red, 51, 'From signal to story: threats prioritised by AI, a full threat page and MITRE ATT&CK coverage.', ['Overview', 'Threat detections', 'Side panel', 'Threat page', 'Process tree', 'Threat Intelligence'], async (p, r, enter) => {
  await enter('/detect');
  await r.cap('Detect overview — every widget is a doorway');
  await r.wait(1600);
  await r.step('mitre', async () => { await r.hover(p.getByRole('button', { name: /^Credential Access/ })); await r.wait(900); await r.hover(p.getByRole('button', { name: /^Execution/ })); await r.wait(700); });
  await r.step('to list', async () => {
    await r.cap('Click the count — land on the list, already filtered');
    await r.click(p.getByRole('link', { name: /Threats Down/ }).first(), { after: 2000 });
  });
  await r.step('list', async () => {
    await r.go('/detect/threats?severity=critical,high'); await r.wait(1600);
    await r.cap('AI-prioritised threats on top, filters as chips below');
    await r.smooth(560, 1200); await r.wait(600);
    await r.cap('Select threats to open a case or add them to one');
    await r.click(p.getByRole('checkbox', { name: 'Select THR-1001' }).or(p.getByRole('button', { name: 'Select THR-1001' })).first(), { after: 400 });
    await r.click(p.getByRole('checkbox', { name: 'Select THR-1005' }).or(p.getByRole('button', { name: 'Select THR-1005' })).first(), { after: 1600 });
    await r.click(p.getByRole('checkbox', { name: 'Select THR-1005' }).or(p.getByRole('button', { name: 'Select THR-1005' })).first(), { after: 200 });
    await r.click(p.getByRole('checkbox', { name: 'Select THR-1001' }).or(p.getByRole('button', { name: 'Select THR-1001' })).first(), { after: 500 });
  });
  await r.step('panel', async () => {
    await r.cap('Open a row — the side panel keeps your place in the list');
    const row = p.locator('tr', { has: p.getByText('THR-1006') }).first();
    await r.click(row.locator('td').nth(2), { after: 2400 });
    await p.keyboard.press('Escape'); await r.wait(500);
  });
  await r.step('threat page', async () => {
    await r.cap('The threat page — AI summary, highlighted fields, MITRE mapping');
    await r.go('/detect/threats/THR-1001'); await r.wait(2000);
    await r.spot(p.getByRole('heading', { name: 'AI Summary' }).locator('xpath=ancestor::section[1]').or(p.getByRole('heading', { name: 'AI Summary' })).first(), 'AI Summary', 2000);
    await r.click(p.getByRole('tab', { name: 'Process Tree' }).or(p.getByRole('button', { name: 'Process Tree' })).first(), { after: 4200 });
    await r.click(p.getByRole('tab', { name: 'AI Investigation' }).or(p.getByRole('button', { name: 'AI Investigation' })).first(), { after: 2400 });
  });
  await r.step('ti', async () => {
    await r.cap('Threat Intelligence — your coverage across MITRE ATT&CK');
    await r.go('/detect/threat-intelligence'); await r.wait(1800);
    await r.click(p.getByRole('button', { name: /^Abuse Elevation Control Mechanism/ }).first(), { after: 1600 });
    const show = p.getByRole('button', { name: /Show Rules/ }).first();
    if (await show.isVisible().catch(() => false)) await r.click(show, { after: 2200 });
  });
});

chapter('respond', 'Respond', COL.orange, 40, 'Turn threats into cases, track SLAs and close the loop with your team.', ['New case from threats', 'Case management', 'SLA tracking', 'Case details'], async (p, r, enter) => {
  await enter('/respond/cases/new?threats=THR-1001,THR-1002');
  await r.cap('A new case, pre-filled with the threats you selected');
  await r.wait(1500);
  await r.step('generate', async () => {
    const gen = p.getByRole('button', { name: 'Generate' }).first();
    await r.cap('Let Cognna AI write the title and description');
    await r.click(gen, { after: 3000 });
  });
  await r.step('list', async () => {
    await r.cap('Case Management — status, SLA and ownership in one view');
    await r.go('/respond/cases'); await r.wait(1800);
    await r.click(p.getByRole('button', { name: /^Breached/ }), { after: 1800 });
    await r.cap('One click on a KPI filters the list');
    await r.wait(900);
    await r.click(p.getByRole('button', { name: /^All Cases/ }), { after: 1000 });
  });
  await r.step('case', async () => {
    await r.cap('Case details — executive summary, linked threats, assignees');
    await r.click(p.getByRole('link', { name: 'CASE-311' }).first(), { after: 2200 });
    await r.click(p.getByRole('button', { name: /^Status: In progress/ }), { after: 900 });
    await r.click(p.getByRole('menuitem', { name: /ON HOLD/i }).or(p.getByRole('menuitemradio', { name: /ON HOLD/i })).first(), { after: 900 });
    await r.cap('Status changes ask for a reason — kept in the audit trail');
    await r.type(p.getByRole('dialog').getByRole('textbox').first(), 'Waiting for the customer to confirm the maintenance window', 28);
    await r.click(p.getByRole('dialog').getByRole('button', { name: 'Confirm' }), { after: 2400 });
    await r.smooth(600, 1300); await r.wait(1400);
  });
});

chapter('investigate', 'Investigate', COL.violet, 39, 'Query every log, hunt for threats and follow each run to its results.', ['Log Discovery', 'Hunting', 'Hunt builder', 'Scheduled hunts', 'Hunt results'], async (p, r, enter) => {
  await enter('/investigate/log-discovery');
  await r.cap('Log Discovery — query every event in one place');
  await r.wait(1300);
  await r.step('query', async () => {
    const q = p.getByPlaceholder('Log query').or(p.getByRole('textbox', { name: 'Log query' })).first();
    await r.click(q); await p.keyboard.press('Control+A');
    await p.keyboard.type('event.code:4625 AND host.name:SRV-DC-01', { delay: 40 });
    await r.click(p.getByRole('button', { name: 'Run' }), { after: 2000 });
    await r.cap('Click a field value to filter in or out');
    await r.click(p.getByRole('button', { name: 'Filter for event.source Windows Security' }).first(), { after: 1600 });
  });
  await r.step('hunting', async () => {
    await r.cap('Hunting — Cognna hunts and your own, ready to start');
    await r.go('/investigate/hunting'); await r.wait(1800);
    await r.click(p.getByRole('tab', { name: 'Cognna Hunts' }).or(p.getByRole('button', { name: 'Cognna Hunts' })).first(), { after: 1500 });
  });
  await r.step('prefill', async () => {
    await r.cap('Hunt for a MITRE technique — rules come pre-filled');
    await r.go('/investigate/hunting/new?technique=T1548'); await r.wait(1800);
    await r.spot(p.getByText(/Prefilled from MITRE ATT&CK/).first(), 'Pre-filled from Threat Intelligence', 2000);
    await r.smooth(500, 1100); await r.wait(1200);
  });
  await r.step('scheduled', async () => {
    await r.cap('Scheduled hunts on a calendar');
    await r.go('/investigate/scheduled-hunts'); await r.wait(3400);
  });
  await r.step('results', async () => {
    await r.cap('Hunt results — every run, its hits and its status');
    await r.go('/investigate/hunt-results'); await r.wait(1600);
    await r.click(p.getByRole('link', { name: 'HR-201' }).first(), { after: 2600 });
  });
});

chapter('settings', 'Settings & Marketplace', COL.green, 24, 'Notifications, organisations, users, roles, billing and a marketplace of services.', ['Notifications', 'Users & roles', 'Organizations', 'Plan & billing', 'Marketplace'], async (p, r, enter) => {
  await enter('/settings/users');
  await r.step('bell', async () => {
    await r.cap('Notifications — approvals and alerts, right from the bell');
    await r.click(p.getByRole('button', { name: /^Notifications/ }).first(), { after: 2200 });
    await p.keyboard.press('Escape'); await r.wait(400);
  });
  await r.step('users', async () => {
    await r.cap('Settings — users, roles and organizations');
    await r.click(p.getByRole('button', { name: 'New User' }), { after: 1800 });
    await p.keyboard.press('Escape'); await r.wait(500);
    await r.click(p.getByRole('link', { name: 'Manage Organizations' }), { after: 1800 });
    const roles = p.getByRole('link', { name: /Roles/ }).first();
    if (await roles.isVisible().catch(() => false)) await r.click(roles, { after: 1800 });
  });
  await r.step('billing', async () => {
    await r.cap('Plan and billing — usage, add-ons, invoices');
    await r.go('/settings/billing'); await r.wait(2000);
  });
  await r.step('market', async () => {
    await r.cap('Marketplace — request security services in a few clicks');
    await r.go('/marketplace'); await r.wait(1600);
    await r.click(p.getByRole('tab', { name: 'Security Testing' }).or(p.getByRole('button', { name: 'Security Testing' })).first(), { after: 1300 });
    await r.click(p.getByRole('button', { name: /Penetration Testing \(PT\) — view offer details/ }), { after: 2200 });
  });
});

chapter('states', 'Every state', COL.blue, 27, 'Nothing is a happy path only: loading, empty, error and role-aware views, everywhere.', ['Loading', 'Empty', 'Error + retry', 'Super · MSSP · Client'], async (p, r, enter) => {
  await enter('/respond/cases?state=loading');
  const shot = async (url, t, ms = 2300) => { await r.go(url); await r.cap(t); await r.wait(ms); };
  await r.cap('Loading — content-shaped skeletons'); await r.wait(2200);
  await r.step('states', async () => {
    await shot('/detect/threats?state=empty', 'Empty — tells you why, and what to do next');
    await shot('/discover/assets?state=error', 'Error — a clear message and Retry');
    await r.click(p.getByRole('button', { name: /Try again|Retry/ }).first(), { after: 300 });
    await shot('/investigate/hunt-results?state=empty', 'No results — one click to reset filters', 2000);
  });
  const role = async (url, who, line, t, ms) => {
    await p.evaluate(([who, line]) => sessionStorage.setItem('__card', JSON.stringify({ html: `<div class="center"><div class="kick">Signed in as</div><h1 style="font-size:84px">${who}</h1><p style="text-align:center">${line}</p></div>` })), [who, line]);
    await p.goto(U + url); await r.wait(1500);
    await p.evaluate(() => window.__cardOut()); await r.cap(t); await r.wait(ms);
  };
  await r.step('roles', async () => {
    await role('/?role=mssp', 'MSSP', 'Manages many customer organizations', 'MSSP — risk across every managed organization', 3200);
    await role('/?role=client', 'Client', 'Sees only their own organization', 'Client — only their own organization and data', 2800);
    await role('/settings/users?role=super', 'Super admin', 'Runs the whole platform', 'Super admin — the full settings tree', 2600);
  });
});

chapter('outro', 'Outro', COL.yellow, 8, '', [], async (p, r) => {
  await p.goto(U + '/sign-in'); await p.waitForTimeout(500);
  const logo = await p.evaluate(() => (document.querySelector('a[aria-label^="Cognna"]')?.innerHTML || ''));
  await p.evaluate(([logo, COL]) => window.__card({ color: COL.yellow, html: `<div class="center"><div class="logo">${logo}</div>
    <h1 data-d=".2" style="font-size:96px">From one link,<br>the whole platform.</h1>
    <p data-d=".45" style="text-align:center">Home · Dashboards · Discover · Detect · Investigate · Respond · Settings · Marketplace</p>
    <div class="mods"><span style="--c:${COL.green}" data-d=".7">Built on Cognna DS v4</span><span style="--c:${COL.cyan}" data-d=".8">Dark · Desktop 1728</span><span style="--c:${COL.violet}" data-d=".9">Every edge case covered</span></div>
    <div class="kick" data-d="1.2" style="margin-top:44px">Cognna UI v4.1</div></div>` }), [logo, COL]);
  await p.reload(); r.mark = Date.now();
  await r.wait(7500);
});

// ───────────────────────── runner ─────────────────────────
(async () => {
  const want = process.argv.slice(2);
  const list = CHAPTERS.filter(c => !want.length || want.includes(c.id));
  const real = CHAPTERS.filter(c => !['intro', 'outro'].includes(c.id));
  const b = await chromium.launch();
  for (const c of list) {
    const t0 = Date.now();
    console.log('▶ ' + c.id);
    const ctx = await b.newContext({ viewport: { width: W, height: H }, recordVideo: { dir: OUT, size: { width: W, height: H } } });
    await ctx.addInitScript(overlay);
    const p = await ctx.newPage();
    const errs = []; p.on('pageerror', e => errs.push(e.message));
    const r = rig(p);
    let ready = 0;
    const n = real.indexOf(c) + 1;
    const enter = async (url) => {
      // chapter card shows before first paint, then fades to the page
      await p.goto(U + '/sign-in');
      const chap = { n, total: real.length, name: c.name, color: c.color, dur: c.dur, start: 0 };
      const html = `<div class="in"><div class="num">${String(n).padStart(2, '0')}</div><div>
        <div class="kick">Chapter ${n} of ${real.length}</div><h1>${c.name}</h1><div class="line"></div><p>${c.sub}</p>
        <div class="chips">${c.chips.map((x, i) => `<span data-d="${(0.45 + i * 0.09).toFixed(2)}">${x}</span>`).join('')}</div></div></div>`;
      await p.evaluate(([html, color]) => sessionStorage.setItem('__card', JSON.stringify({ html, color })), [html, c.color]);
      ready = Date.now() + 250;
      await p.goto(U + url);
      await p.waitForTimeout(3200);
      chap.start = Date.now();
      await p.evaluate(ch => { window.__setChap(ch); window.__cardOut(); }, chap);
      await p.mouse.move(r.pos.x, r.pos.y);
      await p.waitForTimeout(700);
    };
    if (['intro', 'outro'].includes(c.id)) { await p.goto(U + '/sign-in'); ready = Date.now(); }
    await c.fn(p, r, enter);
    if (r.mark) ready = r.mark + 300;
    await r.cap(''); await p.waitForTimeout(500);
    const v = p.video();
    await ctx.close();
    const vp = await v.path();
    const dst = path.join(OUT, c.id + '.webm');
    fs.renameSync(vp, dst);
    fs.writeFileSync(path.join(OUT, c.id + '.json'), JSON.stringify({ trim: Math.max(0, (ready - t0) / 1000 - 0.2), took: (Date.now() - t0) / 1000, issues: r.log, errs }));
    console.log(`  ✓ ${c.id} ${((Date.now() - t0) / 1000).toFixed(1)}s issues=${r.log.length} pageerrors=${errs.length}`);
  }
  await b.close();
})();
