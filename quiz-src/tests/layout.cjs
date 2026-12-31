// Big-screen layout check with pretend players (no phones): drives the game
// engine inside the TV page and photographs each kind of screen.
//   NODE_PATH=/opt/npm-tools/node_modules node layout.cjs <players> [w] [h] [len]
const { chromium } = require('playwright-core');
const fs = require('fs');
const N = +process.argv[2] || 8, W = +process.argv[3] || 960, H = +process.argv[4] || 540, LEN = process.argv[5] || 'short';
const BASE = process.env.BASE || 'http://127.0.0.1:18099/quiz/';
const OUT = __dirname + '/shots';
fs.mkdirSync(OUT, { recursive: true });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const NAMES = ['Danny', 'Michelle', 'Josh', 'Dom', 'Ang', 'Clare', 'Bartholomew', 'Uncle Pete', 'Nan', 'Grandad Joe', 'Auntie Sue', 'Christopher'];

(async () => {
  const browser = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox'] });
  const ctx = await browser.newContext({ viewport: { width: W, height: H }, deviceScaleFactor: 2 });
  const tv = await ctx.newPage();
  const errors = [];
  tv.on('pageerror', (e) => errors.push(e.message));
  tv.on('console', (m) => { if (m.type() === 'error' && !/favicon|WebSocket|ERR_/.test(m.text())) errors.push(m.text()); });
  await tv.goto(`${BASE}?broker=ws://127.0.0.1:9001&speed=4#tv=1&names=Danny:reindeer,Michelle:robin,Josh:penguin,Dom:santa,Ang:mrsclaus,Clare:elf`);
  await tv.waitForSelector('.lobby .qr svg');
  await tv.evaluate(({ names, len }) => {
    const h = window.__host;
    names.forEach((n, i) => h.handle({ t: 'join', pid: 'fake' + i, name: n }));
    window.__beat = setInterval(() => names.forEach((n, i) => h.handle({ t: 'hi', pid: 'fake' + i })), 800);
    h.handle({ t: 'ctl', pid: 'fake0', act: 'set', len });
  }, { names: NAMES.slice(0, N), len: LEN });
  await sleep(900);
  await tv.screenshot({ path: `${OUT}/L${N}-${W}-lobby.png` });
  await tv.evaluate(() => window.__host.handle({ t: 'ctl', pid: 'fake0', act: 'start' }));
  const seen = new Set();
  let last = '', done = 0;
  const t0 = Date.now();
  for (;;) {
    await sleep(100);
    if (Date.now() - t0 > 6 * 60000) { errors.push('timeout'); break; }
    const s = await tv.evaluate(() => { const S = window.__host.S; return { phase: S.phase, qn: S.qn, ri: S.ri, type: S.cur ? S.cur.q.type : '', emoji: S.cur ? (S.cur.q.big ? 'flag' : S.cur.q.emoji ? 'emoji' : S.cur.q.quote ? 'quote' : S.cur.q.tiles ? 'tiles' : S.cur.q.clip ? 'clip' : S.cur.q.pic ? 'pic' : S.cur.q.type === 'mc' && S.cur.q.opts.length === 2 ? 'versus' : '') : '', long: S.cur ? S.cur.q.text.length : 0 }; });
    const key = s.phase + s.qn + s.ri;
    if (key !== last) {
      last = key;
      const tag = `${s.phase}-${s.phase === 'round' ? 'x' : s.phase === 'scores' ? 'x' : s.emoji ? s.emoji : s.type}`;
      if (s.phase === 'question' && done !== s.qn) {
        done = s.qn;
        await sleep(350);
        await tv.evaluate((n) => {
          const h = window.__host, q = h.S.cur.q;
          for (let i = 0; i < n; i++) {
            if (i === n - 1 && h.S.qn % 3 === 0) continue;
            let a;
            if (q.type === 'mc' || q.type === 'tf') a = Math.random() < 0.6 ? q.correct : Math.floor(Math.random() * q.opts.length);
            else if (q.type === 'num') a = Math.round(q.correct * (0.5 + Math.random()));
            else a = h.S.cur.vopts[Math.random() < 0.5 ? 1 : Math.floor(Math.random() * h.S.cur.vopts.length)];
            h.handle({ t: 'ans', pid: 'fake' + i, q: h.S.qn, a, j: i === 2 && h.S.qn === 2 });
          }
        }, N);
      }
      if (!seen.has(tag) && s.phase !== 'lobby') {
        seen.add(tag);
        await sleep(s.phase === 'reveal' ? 1700 : s.phase === 'scores' ? 2400 : s.phase === 'final' ? 9500 : s.phase === 'question' ? 150 : 500);
        await tv.screenshot({ path: `${OUT}/L${N}-${W}-${tag}.png` });
      }
      if (s.phase === 'final') break;
    }
  }
  // Does anything spill outside its box or off the screen?
  console.log(`players ${N} at ${W}x${H}:`, errors.length ? 'ERRORS ' + errors.join(' | ') : 'no errors', '| screens:', [...seen].join(' '));
  await browser.close();
})().catch((e) => { console.error(e); process.exit(2); });
