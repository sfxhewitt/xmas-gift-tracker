// With sound on, plays a long game up to the end of the music round and checks
// that each music clip is fetched and actually makes sound.
const { chromium } = require('playwright-core');
const BASE = process.env.BASE || 'http://127.0.0.1:18099/quiz/';
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
(async () => {
  const browser = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox', '--autoplay-policy=no-user-gesture-required'] });
  const tv = await (await browser.newContext({ viewport: { width: 960, height: 540 } })).newPage();
  const errors = [];
  tv.on('pageerror', (e) => errors.push(e.message));
  tv.on('response', (r) => { if (r.status() >= 400 && !/favicon/.test(r.url())) errors.push(r.status() + ' ' + r.url()); });
  await tv.addInitScript(() => {
    window.__started = [];
    const st = AudioBufferSourceNode.prototype.start;
    AudioBufferSourceNode.prototype.start = function (...a) { if (this.buffer && this.buffer.duration > 11) window.__started.push([this.buffer.duration.toFixed(1), Date.now()]); return st.apply(this, a); };
  });
  await tv.goto(`${BASE}?broker=ws://127.0.0.1:9001&speed=3#tv=1&names=Danny:reindeer`);
  await tv.waitForSelector('.lobby .qr svg');
  await tv.keyboard.press('a');
  await sleep(2500);
  console.log('lobby music', JSON.stringify(await tv.evaluate(() => window.__started)));
  await tv.evaluate(() => { const h = window.__host; h.handle({ t: 'join', pid: 'f0', name: 'Danny' }); h.handle({ t: 'join', pid: 'f1', name: 'Jo' }); setInterval(() => ['f0', 'f1'].forEach((pid) => h.handle({ t: 'hi', pid })), 800); h.handle({ t: 'ctl', pid: 'f0', act: 'set', len: 'long' }); });
  await sleep(500);
  await tv.evaluate(() => window.__host.handle({ t: 'ctl', pid: 'f0', act: 'start' }));
  let last = 0, clips = 0, inSongs = false, shot = 0;
  const t0 = Date.now();
  while (Date.now() - t0 < 270000) {
    await sleep(80);
    const s = await tv.evaluate(() => { const S = window.__host.S; return { p: S.phase, qn: S.qn, clip: S.cur && S.cur.q.clip, cat: S.cur && S.cur.q.cat, title: (S.cur && S.cur.q.catLabel) || '' }; });
    if (s.p === 'question' && s.qn !== last) {
      last = s.qn;
      if (s.clip) {
        inSongs = true;
        await sleep(700);
        const now = await tv.evaluate(() => { const x = window.__started.at(-1); return x && [x[0], Date.now() - x[1]]; });
        const good = now && now[1] < 1500; clips += good ? 1 : 0;
        console.log('Q' + s.qn, s.cat, s.title, good ? 'played ' + now[0] + 's clip' : 'NO SOUND');
        if (!shot++) await tv.screenshot({ path: __dirname + '/shots/clip-question.png' });
      }
      await tv.evaluate(() => { const h = window.__host, q = h.S.cur.q; ['f0', 'f1'].forEach((pid) => h.handle({ t: 'ans', pid, q: h.S.qn, a: q.type === 'mc' ? q.correct : h.S.cur.vopts[0] })); });
      if (shot === 1 && s.clip) { await sleep(1900); await tv.screenshot({ path: __dirname + '/shots/clip-reveal.png' }); shot++; }
      if (clips >= 4) break;
    }
  }
  console.log(clips, 'clips played;', errors.length ? 'ERRORS ' + [...new Set(errors)].join(' | ') : 'no errors');
  await browser.close();
  process.exit(clips && !errors.length ? 0 : 1);
})();
