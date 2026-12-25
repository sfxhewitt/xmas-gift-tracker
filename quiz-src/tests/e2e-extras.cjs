// The less-travelled paths: a TV with no family list, typing a name, handing
// the family list over from a phone, swapping quizmaster, joining late.
//   NODE_PATH=/opt/npm-tools/node_modules node e2e-extras.cjs
const { chromium } = require('playwright-core');
const BASE = process.env.BASE || 'http://127.0.0.1:18099/quiz/';
const BROKER = '?broker=' + encodeURIComponent('ws://127.0.0.1:9001');
const OUT = __dirname + '/shots';
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const errors = [];
const check = (ok, msg) => { if (!ok) errors.push(msg); };

(async () => {
  const browser = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox'] });
  const watch = (page, who) => {
    page.on('console', (m) => { if (m.type() === 'error' && !/favicon/.test(m.text())) errors.push(`${who}: ${m.text()}`); });
    page.on('pageerror', (e) => errors.push(`${who}: PAGEERROR ${e.message}`));
  };
  const phoneCtx = () => browser.newContext({ viewport: { width: 390, height: 760 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
  const tv = await (await browser.newContext({ viewport: { width: 960, height: 540 }, deviceScaleFactor: 2 })).newPage();
  watch(tv, 'tv');
  await tv.goto(`${BASE}${BROKER}&speed=5`);          // no #tv, no names: a desktop browser is treated as the big screen
  await tv.waitForSelector('.lobby .qr svg');
  await sleep(800);
  await tv.screenshot({ path: `${OUT}/X1-tv-lobby-noroster.png` });
  const room = await tv.evaluate(() => window.__host.S.room);
  check(await tv.evaluate(() => window.__host.S.roster.length) === 0, 'fresh TV should have no roster');

  // Phone A carries the family list in its address, then types the room code.
  const a = await (await phoneCtx()).newPage();
  watch(a, 'A');
  await a.goto(`${BASE}${BROKER}#names=Sam:santa,Alex:elf,Jo`);
  await a.waitForSelector('#codeIn');
  await a.screenshot({ path: `${OUT}/X2-phone-chooser.png` });
  check((await a.url()).indexOf('names') === -1, 'names should be tidied out of the address: ' + a.url());
  await a.fill('#codeIn', room.toLowerCase());
  await a.click('#codeForm button');
  await a.waitForSelector('.namebtn', { timeout: 15000 });
  check(await tv.evaluate(() => window.__host.S.roster.map((r) => r.name + ':' + r.av).join(',')) === 'Sam:santa,Alex:elf,Jo:mrsclaus', 'TV should adopt the phone roster: ' + await tv.evaluate(() => JSON.stringify(window.__host.S.roster)));
  await a.click('.namebtn[data-name="Sam"]');
  await a.waitForSelector('.you');

  // Phone B is a guest who types a name, then takes over as quizmaster.
  const b = await (await phoneCtx()).newPage();
  watch(b, 'B');
  await b.goto(`${BASE}${BROKER}#${room}`);
  await b.waitForSelector('.namebtn');
  await b.click('[data-act="other"]');
  await b.fill('#otherName', '  Uncle   <b>Pete</b> ');
  await b.screenshot({ path: `${OUT}/X3-phone-other.png` });
  await b.click('.other button');
  await b.waitForSelector('.you');
  await sleep(600);
  const names = await tv.evaluate(() => window.__host.S.players.map((p) => p.name).join('|'));
  check(/^Sam\|Uncle b/.test(names) && !/[<>]/.test(names), 'guest name cleaned: ' + names);
  check(await tv.evaluate(() => window.__host.S.qm) === 'sam', 'first on the list is quizmaster');
  check(await b.locator('[data-act="qm"]').count() === 0, 'no way to take over with a family list');
  await sleep(600);
  check(await tv.evaluate(() => window.__host.S.qm) === 'sam', 'still quizmaster');
  await tv.screenshot({ path: `${OUT}/X4-tv-lobby-mixed.png` });
  await a.click('[data-act="len"][data-len="short"]');
  await sleep(300);
  await a.click('[data-act="start"]');
  await tv.waitForFunction(() => window.__host.S.phase === 'question', null, { timeout: 30000 });

  // Phone C arrives late and still gets in.
  const c = await (await phoneCtx()).newPage();
  watch(c, 'C');
  await c.goto(`${BASE}${BROKER}#${room}`);
  await c.waitForSelector('.namebtn');
  await c.screenshot({ path: `${OUT}/X5-phone-late-pick.png` });
  await c.click('.namebtn[data-name="Alex"]');
  await c.waitForFunction(() => !!document.querySelector('.pt-name'), null, { timeout: 15000 });
  await sleep(500);
  check(await tv.evaluate(() => window.__host.S.players.length) === 3, 'late joiner should be in');
  check(await tv.evaluate(() => window.__host.S.players.find((p) => p.key === 'alex').av) === 'elf', 'late joiner keeps their saved character');
  // Everyone answers the next question they see; then the guest ends the game.
  await tv.waitForFunction(() => window.__host.S.phase === 'question' && window.__host.S.qn >= 2, null, { timeout: 60000 });
  for (const p of [a, b, c]) { const btn = await p.waitForSelector('.abtn', { timeout: 15000 }); await btn.click(); }
  await tv.waitForFunction(() => window.__host.S.phase === 'reveal', null, { timeout: 30000 });
  await sleep(700);
  await c.screenshot({ path: `${OUT}/X6-phone-late-reveal.png` });
  check(await tv.evaluate(() => Object.keys(window.__host.S.rv.picks).length) === 3, 'all three answers counted');
  await a.click('[data-act="menu"]');
  await a.click('[data-act="end"]');
  await a.click('[data-act="end"]');
  await tv.waitForFunction(() => window.__host.S.phase === 'lobby', null, { timeout: 10000 });
  console.log(errors.length ? 'ERRORS:\n' + errors.join('\n') : 'extras: no errors');
  await browser.close();
  process.exit(errors.length ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(2); });
