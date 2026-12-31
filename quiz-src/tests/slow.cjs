// Real pages: one normal phone, one whose connection is 3.5 s late both ways.
const { chromium } = require('playwright-core');
const BASE = process.env.BASE, sleep = (ms) => new Promise((r) => setTimeout(r, ms));
(async () => {
  const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox', '--autoplay-policy=no-user-gesture-required'] });
  const errs = [];
  const open = async (hash, lag, tvp) => {
    const p = await (await b.newContext({ viewport: tvp ? { width: 1280, height: 720 } : { width: 390, height: 780 } })).newPage();
    p.on('pageerror', (e) => errs.push(e.message));
    if (lag) await p.addInitScript((ms) => {
      const W = window.WebSocket, send = W.prototype.send;
      W.prototype.send = function (d) { setTimeout(() => { try { send.call(this, d); } catch {} }, ms); };
      const d = Object.getOwnPropertyDescriptor(W.prototype, 'onmessage');
      Object.defineProperty(W.prototype, 'onmessage', { set(f) { d.set.call(this, (e) => setTimeout(() => f.call(this, e), ms)); }, get() { return d.get.call(this); } });
      const add = W.prototype.addEventListener;
      W.prototype.addEventListener = function (t, f, o) { return add.call(this, t, t === 'message' ? (e) => setTimeout(() => f.call(this, e), ms) : f, o); };
    }, lag);
    await p.goto(`${BASE}?broker=ws://127.0.0.1:9001${hash}`);
    return p;
  };
  const tv = await open('#tv=1&names=Danny:reindeer,Jo', 0, true);
  await tv.keyboard.press('a');
  await sleep(1500);
  const room = await tv.evaluate(() => window.__host.S.room);
  const fast = await open('#' + room, 0), slow = await open('#' + room, 3500);
  await fast.click('text=Danny'); await slow.waitForSelector('text=Jo', { timeout: 30000 }); await slow.click('text=Jo');
  for (let i = 0; i < 40 && await tv.evaluate(() => window.__host.S.players.length) < 2; i++) await sleep(500);
  await tv.evaluate(() => window.__host.remote('ok'));
  let last = 0, ok = 0, n = 0;
  const t0 = Date.now();
  while (Date.now() - t0 < 200000 && n < 5) {
    for (const p of [fast, slow]) await p.evaluate(() => { const x = document.querySelector('.abtn:not([disabled]), [data-act=vote]:not([disabled])'); if (x) { window.__c = window.__c || Date.now(); if (Date.now() - window.__c > 1500) { x.click(); window.__c = 0; } } }).catch(() => {});
    const s = await tv.evaluate(() => { const S = window.__host.S; return { p: S.phase, q: S.qn, a: S.cur && Object.values(S.cur.answers).map((x) => x.at), hold: S.cur && S.cur.hold, w: S.ps }; });
    if (s.p === 'question' && s.hold && !global.shot) { global.shot = 1; await tv.screenshot({ path: __dirname + '/shots/hold.png' }); }
    if (s.p === 'reveal' && s.q !== last) { last = s.q; n++; if (s.a.length === 2) ok++; console.log('Q' + s.q, 'answers after (ms)', s.a.join(' / ')); }
    await sleep(120);
  }
  console.log(`both answered ${ok} of ${n}; errors: ${errs.join(' | ') || 'none'}`);
  await b.close();
})();
