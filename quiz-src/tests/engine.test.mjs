// Plays whole games through the engine with a fake clock and checks the
// rules hold. Run: node engine.test.mjs
import { existsSync } from 'node:fs';
import assert from 'node:assert/strict';
import { GameHost } from '../src/js/host.js';
import { POOLS, LENGTHS, planSize, buildGame } from '../src/js/questions.js';
import { CAST } from '../src/js/avatars.js';

// ---- the bank itself ----
const ids = new Set();
for (const [name, pool] of Object.entries(POOLS)) {
  for (const q of pool) {
    assert.ok(!ids.has(q.id), `duplicate question id in ${name}: ${q.text}`);
    ids.add(q.id);
    assert.ok(q.text && q.text.length > 8, 'question has text');
    if (q.type === 'mc') {
      const all = [q.answer, ...q.wrong];
      const want = q.cat === 'versus' ? 2 : 4;
      assert.equal(all.length, want, `right number of options: ${q.text}`);
      assert.equal(new Set(all.map((s) => s.toLowerCase())).size, want, `options differ: ${q.text}`);
      for (const o of all) assert.ok(o && o.length <= 40, `option length ok: ${q.text} / ${o}`);
    }
    if (q.pic || q.clip) {
      const file = q.pic ? `pictures/${q.pic}.jpg` : `music/${q.clip}.mp3`;
      assert.ok(existsSync(new URL('../../quiz/' + file, import.meta.url)), `has its file: ${q.answer} ${file}`);
    }
  }
}
console.log('bank:', Object.fromEntries(Object.entries(POOLS).map(([k, v]) => [k, v.length])), 'total', ids.size);
for (const len of Object.keys(LENGTHS)) {
  const used = new Map();
  for (let g = 0; g < 6; g++) {
    const { rounds, total } = buildGame(len, used, Math.random, { month: g < 3 ? 12 : 6, session: 0, audio: g % 2 === 0 });
    if (g >= 3) assert.ok(!rounds.some((r) => r.key === 'xmas'), 'no Christmas round in June');
    for (const r of rounds) for (const q of r.qs) {
      if (q.type === 'mc') { assert.equal(new Set(q.opts).size, q.opts.length); assert.ok(q.correct >= 0 && q.opts.length >= 2); }
      assert.ok(!used.has(q.id), 'no repeat between games');
    }
    assert.equal(total, planSize(len));
    assert.ok(!rounds.some((r) => r.key === 'tf' || r.key === 'num'), 'no True or False or Closest Wins');
    assert.equal(rounds.some((r) => r.qs.some((q) => q.clip)), g % 2 === 0, 'music is played only when the TV has sound');
    const seen = new Set();
    for (const r of rounds) for (const q of r.qs) { assert.ok(!seen.has(q.id), 'no repeat inside a game'); seen.add(q.id); used.set(q.id, g + 1); }
  }
}

// ---- a full game ----
function play({ len = 'std', names = ['Danny', 'Michelle', 'Josh', 'Dom', 'Ang', 'Clare'], skill = [0.9, 0.7, 0.6, 0.5, 0.5, 0.3] }) {
  let now = 1_000_000, seedN = 7;
  const rand = () => { seedN = (seedN * 16807) % 2147483647; return seedN / 2147483647; };
  const states = [];
  const roster = names.map((n, i) => ({ name: n, av: CAST[i] }));
  const host = new GameHost({ room: 'TEST', roster, now: () => now, rand, onState: (s) => states.push(JSON.parse(JSON.stringify(s))) });
  const step = (ms = 100) => { now += ms; names.forEach((n, i) => host.handle({ t: 'hi', pid: 'pid' + i })); host.tick(); };
  names.forEach((n, i) => host.handle({ t: 'join', pid: 'pid' + i, name: n }));
  step();
  let s = states.at(-1);
  assert.equal(s.players.length, names.length);
  assert.equal(s.qm, 'danny');
  assert.deepEqual(s.players.map((p) => p.av), CAST.slice(0, names.length), 'everyone gets their own character');
  assert.equal(new Set(s.players.map((p) => p.c)).size, names.length, 'everyone gets their own colour');
  // only the quizmaster can start
  host.handle({ t: 'ctl', pid: 'pid2', act: 'start' }); step();
  assert.equal(states.at(-1).phase, 'lobby');
  host.handle({ t: 'ctl', pid: 'pid0', act: 'set', len }); host.handle({ t: 'ctl', pid: 'pid0', act: 'start' }); step();
  assert.equal(states.at(-1).phase, 'round');

  const answered = new Set(), phases = [];
  let guard = 0, jokers = 0, lastQ = 0;
  while (states.at(-1).phase !== 'final') {
    assert.ok(++guard < 200000, 'game finishes');
    step(100);
    s = states.at(-1);
    if (phases.at(-1) !== s.phase + s.qn) phases.push(s.phase + s.qn);
    if (s.phase === 'ready') { assert.ok(!s.q.opts, 'no options during the read-through'); assert.ok(!s.rv); }
    if (s.phase === 'question') {
      assert.ok(!s.rv, 'no reveal data while answering');
      assert.ok(!('correct' in s.q), 'answer never sent with the question');
      const full = host.S.cur.q;
      names.forEach((n, i) => {
        const tag = s.qn + ':' + i;
        if (answered.has(tag) || rand() > 0.12) return;
        answered.add(tag);
        let a;
        if (full.type === 'mc' || full.type === 'tf') a = rand() < skill[i] ? full.correct : (full.correct + 1) % full.opts.length;
        else if (full.type === 'num') a = Math.round(full.correct * (1 + (rand() - 0.5) * (1 - skill[i])));
        else a = s.q.opts[Math.floor(rand() * s.q.opts.length)];
        const j = full.type !== 'vote' && rand() < 0.08;
        if (j && host.S.players[i].joker) jokers++;
        host.handle({ t: 'ans', pid: 'pid' + i, q: s.qn, a, j });
        host.handle({ t: 'ans', pid: 'pid' + i, q: s.qn, a: 0, j: false }); // a second go is ignored
      });
    }
    if (s.phase === 'reveal' && s.qn !== lastQ) {
      lastQ = s.qn;
      const full = host.S.cur.q, rv = s.rv;
      for (const [k, pts] of Object.entries(rv.pts)) {
        assert.ok(pts >= 0 && pts <= 5000, 'sane points');
        if (full.type === 'mc' || full.type === 'tf') assert.equal(pts > 0, rv.picks[k] === full.correct, 'points only for right answers');
      }
    }
  }
  s = states.at(-1);
  assert.equal(s.qn, planSize(len), 'every question asked');
  assert.equal(s.board.length, names.length);
  assert.ok(s.board[0].s >= s.board.at(-1).s);
  assert.equal(s.board[0].r, 1);
  const total = s.players.reduce((n, p) => n + p.s, 0);
  assert.ok(total > 0);
  return { s, host, mins: (now - 1_000_000) / 60000, jokers, phases };
}

for (const len of ['short', 'std', 'long']) {
  const { s, mins, jokers } = play({ len });
  console.log(`${len}: ${s.qn} questions in ${mins.toFixed(1)} min (fake clock), jokers ${jokers}, board ${s.board.map((r) => r.k + ' ' + r.s).join(', ')}`);
  console.log('   awards:', s.awards.map((a) => `${a.t} → ${a.k} (${a.d})`).join(' | '));
}

// ---- odds and ends ----
{
  let now = 5_000_000;
  const out = [];
  const host = new GameHost({ room: 'ODDS', roster: [{ name: 'Dom', av: 'santa' }, { name: 'Ang', av: 'mrsclaus' }], now: () => now, onState: (s) => out.push(s) });
  host.handle({ t: 'join', pid: 'a', name: 'Guest', av: 'santa' });      // santa is saved for Dom
  host.handle({ t: 'join', pid: 'b', name: 'dom' });                    // roster name, any case
  host.tick();
  let s = out.at(-1);
  assert.equal(s.players.find((p) => p.k === 'guest').av !== 'santa', true, 'reserved character stays reserved');
  assert.equal(s.players.find((p) => p.k === 'dom').av, 'santa');
  assert.equal(s.players.find((p) => p.k === 'dom').n, 'Dom', 'roster spelling wins');
  host.handle({ t: 'join', pid: 'c', name: 'Dom' });                    // Dom's phone reloaded with a new id
  host.tick();
  s = out.at(-1);
  assert.equal(s.players.filter((p) => p.k === 'dom').length, 1, 'same name is the same player');
  assert.equal(s.players.find((p) => p.k === 'dom').pid, 'c');
  host.handle({ t: 'join', pid: 'a', name: 'Guest', av: 'penguin' });   // character swap
  host.tick();
  assert.equal(out.at(-1).players.find((p) => p.k === 'guest').av, 'penguin');
  // quizmaster hand-over when their phone goes quiet
  assert.equal(out.at(-1).qm, 'dom', 'first on the family list is quizmaster, whoever joined first');
  host.handle({ t: 'ctl', pid: 'a', act: 'qm' }); host.tick();
  assert.equal(out.at(-1).qm, 'dom', 'and nobody can take it off them');
  for (let i = 0; i < 400; i++) { now += 100; host.handle({ t: 'hi', pid: 'c' }); host.tick(); }
  assert.equal(out.at(-1).qm, 'dom', 'controls pass to someone still here');
  // pause holds the clock
  host.handle({ t: 'ctl', pid: 'c', act: 'start' }); host.tick();
  assert.equal(out.at(-1).phase, 'round');
  host.handle({ t: 'ctl', pid: 'c', act: 'pause' });
  for (let i = 0; i < 300; i++) { now += 100; host.handle({ t: 'hi', pid: 'c' }); host.tick(); }
  assert.equal(out.at(-1).phase, 'round', 'paused game does not move on');
  assert.equal(out.at(-1).paused, true);
  host.handle({ t: 'ctl', pid: 'c', act: 'resume' });
  for (let i = 0; i < 80; i++) { now += 100; host.handle({ t: 'hi', pid: 'c' }); host.tick(); }
  assert.equal(out.at(-1).phase, 'ready');
  {
    const snap = JSON.parse(JSON.stringify(host.snapshot())), o = [];
    const h = new GameHost({ room: 'ODDS', snapshot: snap, now: () => now, onState: (s) => o.push(s) });
    h.reset(); h.tick();
    assert.equal(o.at(-1).phase, 'lobby', 'reset goes back to the lobby');
    assert.equal(o.at(-1).players.length, 2, 'with everyone still in');
    assert.equal(o.at(-1).qm, 'dom');
  }
  // save and restore mid-game keeps going
  const snap = JSON.parse(JSON.stringify(host.snapshot()));
  const oldEpoch = snap.S.epoch;
  now += 60_000;
  const out2 = [];
  const host2 = new GameHost({ room: 'ODDS', snapshot: snap, now: () => now, onState: (s) => out2.push(s) });
  host2.tick();
  assert.equal(out2.at(-1).phase, 'ready');
  assert.notEqual(out2.at(-1).epoch, oldEpoch);
  for (let i = 0; i < 100; i++) { now += 100; host2.handle({ t: 'hi', pid: 'c' }); host2.tick(); }
  assert.equal(out2.at(-1).phase, 'question');
  // junk is ignored
  for (const junk of [null, 5, {}, { t: 'ans' }, { t: 'ans', pid: 'c', q: 1, a: 99 }, { t: 'ans', pid: 'zzz', q: 1, a: 0 }, { t: 'join', pid: 'x', name: '<b>' }, { t: 'emo', pid: 'c', x: '<script>' }]) host2.handle(junk);
  host2.tick();
  assert.equal(out2.at(-1).ans.length, 0);
}
console.log('engine: all checks passed');

// ---- names that collide with things every object has ----
{
  let now = 9_000_000;
  const out = [];
  const host = new GameHost({ room: 'ODD2', now: () => now, onState: (s) => out.push(JSON.parse(JSON.stringify(s))) });
  const pids = { a: 'Constructor', b: '__proto__', c: 'Sam' };
  for (const [pid, name] of Object.entries(pids)) host.handle({ t: 'join', pid, name });
  const beat = () => { now += 100; for (const pid of Object.keys(pids)) host.handle({ t: 'hi', pid }); host.tick(); };
  beat();
  assert.equal(out.at(-1).players.length, 3, 'odd names can still join');
  assert.deepEqual(out.at(-1).players.map((p) => p.n), ['Constructor', '__proto__', 'Sam'], 'and keep the name they typed');
  for (const p of out.at(-1).players) assert.ok(!(p.k in {}), `player key "${p.k}" must not be a built-in property name`);
  host.handle({ t: 'ctl', pid: 'a', act: 'set', len: 'constructor' });   // not a real game length
  host.handle({ t: 'ctl', pid: 'a', act: 'set', pace: '__proto__' });
  assert.equal(host.S.set.len, 'std');
  assert.equal(host.S.set.pace, 'normal');
  host.handle({ t: 'ctl', pid: 'a', act: 'set', len: 'short' });
  host.handle({ t: 'ctl', pid: 'a', act: 'start' });
  let guard = 0;
  while (out.at(-1).phase !== 'question') { assert.ok(++guard < 5000); beat(); }
  assert.deepEqual(out.at(-1).ans, [], 'nobody has answered before anyone answers');
  const q = host.S.cur.q;
  host.handle({ t: 'ans', pid: 'a', q: 1, a: q.correct });
  host.handle({ t: 'ans', pid: 'b', q: 1, a: (q.correct + 1) % q.opts.length });
  beat();
  assert.equal(out.at(-1).phase, 'question', 'still waiting for the third player');
  assert.equal(out.at(-1).ans.length, 2);
  host.handle({ t: 'ans', pid: 'c', q: 1, a: q.correct });
  while (out.at(-1).phase !== 'reveal') { assert.ok(++guard < 5000); beat(); }
  const rv = out.at(-1).rv, P = out.at(-1).players;
  assert.equal(Object.keys(rv.picks).length, 3);
  assert.ok(rv.pts[P[0].k] > 0 && rv.pts[P[2].k] > 0, 'right answers score');
  assert.equal(rv.pts[P[1].k], 0, 'the wrong one does not');
  assert.equal(rv.ok[P[0].k], true);
}

// ---- a paused game keeps its time when the TV page reloads ----
{
  let now = 20_000_000;
  const out = [];
  const host = new GameHost({ room: 'PAUS', now: () => now, onState: (s) => out.push(s) });
  host.handle({ t: 'join', pid: 'a', name: 'Sam' });
  host.handle({ t: 'join', pid: 'b', name: 'Alex' });
  const beat = (h, o) => { now += 100; h.handle({ t: 'hi', pid: 'a' }); h.handle({ t: 'hi', pid: 'b' }); h.tick(); };
  host.handle({ t: 'ctl', pid: 'a', act: 'start' });
  let guard = 0;
  while (out.at(-1)?.phase !== 'question') { assert.ok(++guard < 5000); beat(host); }
  for (let i = 0; i < 10; i++) beat(host);            // one second into a 20 second question
  host.handle({ t: 'ctl', pid: 'a', act: 'pause' });
  host.tick();
  const leftAtPause = out.at(-1).left;
  assert.ok(leftAtPause > 18000 && leftAtPause < 19500, 'about 19 seconds left: ' + leftAtPause);
  const snap = JSON.parse(JSON.stringify(host.snapshot()));
  now += 60_000;                                      // the TV page is gone for a minute
  const out2 = [];
  const host2 = new GameHost({ room: 'PAUS', snapshot: snap, now: () => now, onState: (s) => out2.push(s) });
  host2.tick();
  assert.equal(out2.at(-1).paused, true, 'still paused after the reload');
  assert.equal(out2.at(-1).left, leftAtPause, 'same time left after the reload');
  for (let i = 0; i < 50; i++) beat(host2);
  assert.equal(out2.at(-1).phase, 'question', 'a paused question waits');
  host2.handle({ t: 'ctl', pid: 'a', act: 'resume' });
  host2.tick();
  const s = out2.at(-1);
  assert.equal(s.paused, false);
  assert.ok(Math.abs(s.pe - now - leftAtPause) < 300, 'resuming gives the remaining time back: ' + (s.pe - now));
  for (let i = 0; i < 50; i++) beat(host2);
  assert.equal(out2.at(-1).phase, 'question', 'and the question is still open five seconds later');
}
console.log('engine: review cases passed');

// ---- one session never repeats a question, however long it runs ----
{
  let now = Date.UTC(2026, 11, 25, 19), out = null;
  const h = new GameHost({ room: 'SESS', now: () => now, speed: 1, month: () => 12, onState: (s) => { out = s; } });
  h.handle({ t: 'join', pid: 'p', name: 'Sam' });
  const asked = [];
  const game = () => {
    h.handle({ t: 'ctl', pid: 'p', act: out && out.phase === 'final' ? 'start' : 'start' }); h.tick();
    for (let i = 0; i < 4000 && out.phase !== 'final'; i++) {
      now += 4000; h.handle({ t: 'hi', pid: 'p' });
      if (h.S.phase === 'ready' && asked.at(-1) !== h.S.cur.q.id) asked.push(h.S.cur.q.id);
      h.tick();
      if (h.S.phase === 'ready' && asked.at(-1) !== h.S.cur.q.id) asked.push(h.S.cur.q.id);
    }
    assert.equal(out.phase, 'final');
  };
  h.handle({ t: 'ctl', pid: 'p', act: 'set', len: 'long' });
  for (let g = 0; g < 14; g++) game(); // well past midnight
  assert.equal(new Set(asked).size, asked.length, 'no question twice in one session');
  const first = asked.length;
  now += 24 * 3600e3;
  for (let g = 0; g < 2; g++) game();
  assert.ok(asked.length > first + 60, 'the next day there is still a full game to play');
  console.log('session: ' + first + ' questions in a row without a repeat');
}
