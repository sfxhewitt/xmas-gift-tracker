// A phone on bad Wi-Fi: everything reaches it 4 s late, both ways.
import assert from 'node:assert/strict';
import { GameHost } from '../src/js/host.js';
let t = 1e6;
const q = []; // [when, fn]
const LAG = { a: 100, b: 4000 };
const got = { a: -1, b: -1 }, shown = {};
const host = new GameHost({ room: 'BCDF', now: () => t, onState: (s) => {
  s = JSON.parse(JSON.stringify(s));
  for (const pid of ['a', 'b']) q.push([t + LAG[pid], () => {
    if (s.phase !== 'question') return;
    const say = (m) => q.push([t + LAG[pid], () => host.handle({ pid, g: s.qn, ...m })]);
    if (got[pid] !== s.qn) { got[pid] = s.qn; shown[pid] = t; say({ t: 'got' }); }
    if (s.hold) { shown[pid] = t; return; }
    if (!s.ans.includes(pid) && t - shown[pid] >= 2000) say({ t: 'ans', q: s.qn, a: 0, ms: t - shown[pid] });
  }]);
} });
host.handle({ t: 'join', pid: 'a', name: 'a', g: 0 });
host.handle({ t: 'join', pid: 'b', name: 'b', g: 0 });
host.handle({ t: 'ctl', pid: 'a', act: 'start' });
let asked = 0, both = 0, held = 0, last = 0, rows = [];
for (let i = 0; i < 6e4 && asked < 12; i++) {
  t += 100;
  for (const pid of ['a', 'b']) if (i % 30 === 0) q.push([t + LAG[pid], () => host.handle({ t: 'hi', pid, g: got[pid] })]);
  for (let k = 0; k < q.length;) if (q[k][0] <= t) q.splice(k, 1)[0][1](); else k++;
  if (i % 2 === 0) host.tick();
  const S = host.S;
  if (S.phase === 'question' && S.cur.hold) held++;
  if (S.phase === 'reveal' && S.qn !== last) { last = S.qn; asked++; const an = S.cur.answers; if (an.a && an.b) { both++; rows.push([an.a.at, an.b.at]); } }
}
console.log(`slow phone: answered in ${both} of ${asked}; seconds counted (fast, slow): ${rows.slice(0, 4).map((r) => r.map((x) => x / 1000).join('/')).join('  ')}; held ${held / 10}s in all`);
assert.ok(both >= asked - 1, 'the slow phone gets to answer');
assert.ok(rows.filter(([a, b]) => Math.abs(a - b) <= 2500).length >= both - 1, 'the slow phone is not charged for the lag');
