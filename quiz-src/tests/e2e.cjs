// End-to-end run: a TV the size a Fire TV reports, six phones, a local relay.
//   NODE_PATH=/opt/npm-tools/node_modules node e2e.cjs [len] [speed]
const { chromium } = require('playwright-core');
const fs = require('fs');
const BASE = process.env.BASE || 'http://127.0.0.1:18099/quiz/';
const BROKER = process.env.BROKER === 'public' ? '' : '?broker=' + encodeURIComponent(process.env.BROKER || 'ws://127.0.0.1:9001');
const LEN = process.argv[2] || 'short', SPEED = process.argv[3] || '3';
const NAMES = ['Danny', 'Michelle', 'Josh', 'Dom', 'Ang', 'Clare'];
const AVS = ['reindeer', 'robin', 'penguin', 'santa', 'mrsclaus', 'elf'];
const OUT = __dirname + '/shots';
fs.mkdirSync(OUT, { recursive: true });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const errors = [];

(async () => {
  const browser = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox', '--autoplay-policy=no-user-gesture-required'] });
  const watch = (page, who) => {
    page.on('console', (m) => { if (m.type() === 'error' && !/favicon/.test(m.text())) errors.push(`${who}: ${m.text()}`); });
    page.on('pageerror', (e) => errors.push(`${who}: PAGEERROR ${e.message}`));
  };
  const tvCtx = await browser.newContext({ viewport: { width: 960, height: 540 }, deviceScaleFactor: 2, userAgent: 'Mozilla/5.0 (Linux; Android 9; AFTR) AppleWebKit/537.36 (KHTML, like Gecko) Silk/120.4.1 like Chrome/120.0.0.0 Safari/537.36' });
  const tv = await tvCtx.newPage();
  watch(tv, 'tv');
  const sp = BROKER ? BROKER + '&speed=' + SPEED : '?speed=' + SPEED;
  await tv.goto(`${BASE}${sp}#tv=1&names=${NAMES.map((n, i) => n + ':' + AVS[i]).join(',')}`);
  await tv.waitForSelector('.lobby .qr svg');
  await tv.keyboard.press('a'); // any button switches the sound on, which lets tunes in
  await sleep(1200);
  const shot = async (page, name) => { await page.screenshot({ path: `${OUT}/${name}.png` }); };
  await shot(tv, '01-tv-lobby-empty');
  const room = await tv.evaluate(() => window.__host.S.room);
  console.log('room', room, 'tv url now', tv.url());

  const phones = [];
  for (let i = 0; i < NAMES.length; i++) {
    const ctx = await browser.newContext({ viewport: { width: 390, height: 760 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1' });
    const p = await ctx.newPage();
    watch(p, NAMES[i]);
    await p.goto(`${BASE}${BROKER}#${room}`);
    phones.push(p);
  }
  await phones[0].waitForSelector('.namebtn');
  await shot(phones[0], '02-phone-pick');
  for (let i = 0; i < NAMES.length; i++) {
    await phones[i].waitForSelector('.namebtn');
    await phones[i].click(`.namebtn[data-name="${NAMES[i]}"]`);
    await phones[i].waitForSelector('.you');
    if (i === 2) { await sleep(500); await shot(tv, '03-tv-lobby-half'); }
  }
  await sleep(900);
  await shot(tv, '04-tv-lobby-full');
  await shot(phones[0], '05-phone-lobby-qm');
  await shot(phones[3], '06-phone-lobby-player');
  // a reaction, a character swap and a settings change
  await phones[5].click('summary');
  await sleep(200);
  await shot(phones[5], '07-phone-cast');
  await phones[5].click('.castbtn[data-av="snowman"]');
  await phones[4].click('.reacts button >> nth=0');
  await sleep(400);
  await shot(tv, '08-tv-lobby-reaction');
  await phones[0].click(`.seg button[data-len="${LEN}"]`);
  await sleep(300);
  await phones[0].click('[data-act="start"]');

  const seen = new Set();
  let lastKey = '', answeredQ = 0, paused = false, n = 0;
  const t0 = Date.now();
  for (;;) {
    await sleep(120);
    if (Date.now() - t0 > 12 * 60000) { errors.push('game did not finish in time'); break; }
    const s = await tv.evaluate(() => { const S = window.__host.S; return { phase: S.phase, qn: S.qn, ri: S.ri, type: S.cur ? S.cur.q.type : '', emoji: S.cur ? (S.cur.q.big ? 'flag' : S.cur.q.emoji ? 'emoji' : S.cur.q.quote ? 'quote' : S.cur.q.tiles ? 'tiles' : S.cur.q.tune ? 'tune' : S.cur.q.type === 'mc' && S.cur.q.opts.length === 2 ? 'versus' : '') : '', round: S.plan ? S.plan[S.ri].key : '' }; });
    const key = s.phase + s.qn + s.ri;
    if (key !== lastKey) {
      lastKey = key;
      const tag = `${s.phase}-${s.phase === 'round' || s.phase === 'scores' ? s.round : s.emoji ? s.emoji : s.type}`;
      if (!seen.has(tag) && s.phase !== 'lobby') {
        seen.add(tag);
        const wait = s.phase === 'reveal' ? 1500 : s.phase === 'scores' ? 1900 : s.phase === 'final' ? 3300 : 700;
        await sleep(wait / (s.phase === 'question' ? 1 : 1));
        const idx = String(10 + n++).padStart(2, '0');
        await shot(tv, `${idx}-tv-${tag}`);
        await shot(phones[3], `${idx}-phone-${tag}`);
        if (s.phase === 'question' && s.type === 'mc' && !s.emoji) await shot(phones[0], `${idx}-phone-qm-${tag}`);
      }
      if (s.phase === 'final') break;
    }
    if (s.phase === 'question' && answeredQ !== s.qn) {
      const leaked = await tv.evaluate(() => { const S = window.__host.S; return S.phase === 'question' && document.querySelectorAll('.opt, .cand').length > 0; });
      if (leaked) errors.push('the TV showed the choices during question ' + s.qn);
      answeredQ = s.qn;
      // pause/resume once, mid-game, from the quizmaster's phone
      if (s.qn === 3 && !paused) {
        paused = true;
        await phones[0].click('[data-act="menu"]');
        await sleep(200);
        await shot(phones[0], '09-phone-qm-menu');
        await phones[0].click('[data-act="pause"]');
        await sleep(500);
        await shot(tv, '09-tv-paused');
        await phones[0].click('[data-act="resume"]');
        await sleep(200);
        await phones[0].click('.sheet [data-act="menu"]').catch(() => {});
      }
      for (let i = 0; i < phones.length; i++) {
        if (i === 4 && s.qn % 4 === 2) continue; // Ang is sometimes too slow
        const p = phones[i];
        try {
          if (s.qn === 1 && i === 1) await p.click('.joker').catch(() => {});
          if (s.type === 'mc' || s.type === 'tf') {
            const btns = await p.$$('.abtn');
            if (btns.length) await btns[Math.floor(Math.random() * btns.length)].click();
          } else if (s.type === 'num') {
            const target = await tv.evaluate(() => window.__host.S.cur.q.correct);
            await p.fill('#numIn', String(Math.max(0, Math.round(target * (0.6 + Math.random() * 0.8)))));
            await p.click('.numform button');
          } else {
            const btns = await p.$$('.vbtn');
            if (btns.length) await btns[i < 4 ? 3 : Math.floor(Math.random() * btns.length)].click();
          }
          if (i === 1 && s.qn === 2) await shot(p, '09-phone-locked');
        } catch (e) { errors.push(`${NAMES[i]} could not answer q${s.qn} (${s.type}): ${e.message.split('\n')[0]}`); }
        await sleep(60 + Math.random() * 140);
      }
    }
  }
  await sleep(4500);
  await shot(tv, '90-tv-final-podium');
  await shot(phones[0], '91-phone-final-qm');
  await shot(phones[3], '92-phone-final-player');
  const end = await tv.evaluate(() => { const S = window.__host.S; return { qn: S.qn, total: S.total, board: S.board, awards: S.awards }; });
  console.log('finished', end.qn, 'of', end.total, 'in', Math.round((Date.now() - t0) / 1000) + 's');
  console.log('board', end.board.map((r) => `${r.k}:${r.s}`).join(' '));
  console.log('awards', end.awards.map((a) => `${a.t}:${a.k}`).join(' '));
  // a phone that reloads comes straight back as the same player
  await phones[2].reload();
  const back = await phones[2].waitForFunction(() => { const el = document.querySelector('.pt-name b'); return el && el.textContent === 'Josh'; }, null, { timeout: 20000 }).then(() => 'Josh').catch(() => 'nobody');
  if (back !== 'Josh') errors.push('reloaded phone did not come back as Josh: ' + back);
  // play again → lobby keeps everyone
  await phones[0].click('[data-act="lobby"]');
  await sleep(1200);
  await shot(tv, '93-tv-lobby-again');
  const inLobby = await tv.evaluate(() => window.__host.S.players.length);
  if (inLobby !== 6) errors.push('lobby lost players: ' + inLobby);
  // the TV page reloading keeps the room and the players
  await tv.reload();
  await tv.waitForSelector('.lobby .qr svg');
  await tv.waitForFunction(() => window.__host.S.players.filter((p) => Date.now() - p.seen < 9000).length >= 6, null, { timeout: 20000 }).catch(() => {});
  const after = await tv.evaluate(() => ({ room: window.__host.S.room, n: window.__host.S.players.length, on: window.__host.S.players.filter((p) => Date.now() - p.seen < 9000).length }));
  if (after.room !== room || after.n !== 6 || after.on !== 6) errors.push('TV reload lost the room or the phones: ' + JSON.stringify(after));
  console.log('after TV reload', JSON.stringify(after));
  await shot(tv, '94-tv-after-reload');
  console.log(errors.length ? 'ERRORS:\n' + errors.join('\n') : 'no errors');
  await browser.close();
  process.exit(errors.length ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(2); });
