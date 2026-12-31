// The game itself. It lives on the TV: phones only send joins, answers and
// button presses, and draw whatever state the TV last sent out. No page
// access in this file, so a whole game can be played under Node in tests.
import { buildGame, LENGTHS } from './questions.js';
import { CAST } from './avatars.js';
import { uid, clamp, cleanName, playerKey, has, COLOURS } from './util.js';

const T = { round: 5200, readyMin: 3200, readyMax: 7000, reveal: 9000, revealLong: 11500, scores: 10500, grace: 900, hold: 9000, late: 2500 };
const TIMER = { mc: 20000, tf: 12000, num: 30000, vote: 25000 };
const PACE = { relaxed: 1.5, normal: 1, quick: 0.7 };
const NUM_POINTS = [1000, 750, 550, 400, 300, 250];
const MAX_PLAYERS = 12;
const SESSION_GAP = 5 * 3600e3;
const ONLINE_MS = 11000;
export const REACTIONS = ['😂', '👏', '🔥', '😱', '❤️', '🎉', '😭', '💩'];

const newStats = () => ({ right: 0, wrong: 0, best: 0, fastest: 0, votes: 0, numWins: 0, jokerGain: 0 });

export class GameHost {
  constructor({ room, roster = [], snapshot = null, used = [], now = () => Date.now(), rand = Math.random, speed = 1, onState = () => {}, onSave = () => {}, voiceMs = () => 0, audio = () => false, mediaReady = () => true, month = () => new Date().getMonth() + 1 }) {
    this.now = now;
    this.rand = rand;
    this.speed = speed;
    this.onState = onState;
    this.onSave = onSave;
    this.voiceMs = voiceMs;
    this.audio = audio; // how long this screen will take to read a clip out (0: it can't)
    this.mediaReady = mediaReady; // whether the picture or music for a question has arrived
    this.month = month;
    // When each question was last asked. Saves from before this kept only the
    // ids, so those count as asked just now.
    this.used = new Map((snapshot && snapshot.room === room ? snapshot.used || used : used).map((x) => (Array.isArray(x) ? x : [x, this.now()])));
    this.events = [];
    this.dirty = true;
    this.lastSent = 0;
    this.onSig = '';
    this.emoAt = {};
    this.S = snapshot && snapshot.room === room && snapshot.S ? this._restore(snapshot) : this._fresh(room);
    if (roster.length) this.setRoster(roster);
  }

  _fresh(room) {
    return { room, epoch: uid(6), seq: 0, phase: 'lobby', ps: this.now(), pe: null, dur: 0, paused: false, pausedAt: 0, gameNo: 0, set: { len: 'std', pace: 'normal' }, roster: [], players: [], qm: null, plan: null, ri: 0, qi: -1, qn: 0, total: 0, cur: null, rv: null, board: null, awards: null };
  }

  // Pick a saved game back up after the TV page reloads. Whatever time was
  // left in the current step when it was saved is what is left now.
  _restore(snap) {
    const S = snap.S, d = this.now() - (snap.at || this.now());
    S.epoch = uid(6);
    S.seq = 0;
    // A paused game needs no adjusting: the time left is measured from the
    // moment it was paused, and resuming moves everything on by the gap.
    if (S.pe && !S.paused) {
      S.ps += d;
      S.pe += d;
      if (S.cur && S.cur.startedAt) S.cur.startedAt += d;
    }
    for (const p of S.players) p.seen = 0;
    return S;
  }

  snapshot() { return { at: this.now(), room: this.S.room, S: this.S, used: [...this.used] }; }

  // The family list: names (and a starting character each) that get a seat
  // in the lobby before anybody has scanned in.
  setRoster(list) {
    const seen = new Set(), out = [];
    for (const r of Array.isArray(list) ? list : []) {
      const name = cleanName(r && r.name);
      const key = playerKey(name);
      if (!name || seen.has(key) || out.length >= MAX_PLAYERS) continue;
      seen.add(key);
      out.push({ name, av: CAST.includes(r.av) ? r.av : null });
    }
    // Give anyone without a character the first one nobody else has.
    const taken = new Set(out.map((r) => r.av).filter(Boolean));
    for (const r of out) if (!r.av) { r.av = CAST.find((a) => !taken.has(a)) || CAST[0]; taken.add(r.av); }
    this.S.roster = out;
    this._changed(true);
  }

  _byPid(pid) { return pid ? this.S.players.find((p) => p.pid === pid) : null; }
  _byKey(key) { return this.S.players.find((p) => p.key === key); }
  _on(p) { return !!p.pid && this.now() - p.seen < ONLINE_MS; }
  _changed(save) { this.dirty = true; if (save) this.onSave(this.snapshot()); }

  _avatarFree(av, me) {
    if (!CAST.includes(av)) return false;
    if (this.S.players.some((p) => p !== me && p.av === av)) return false;
    // A character saved for a family member who hasn't joined yet stays theirs.
    const reserved = this.S.roster.find((r) => r.av === av && !this._byKey(playerKey(r.name)));
    return !reserved || playerKey(reserved.name) === me.key;
  }

  // ---- messages from phones -------------------------------------------
  handle(m) {
    if (!m || typeof m !== 'object' || typeof m.pid !== 'string' || m.pid.length > 40) return;
    const p = this._byPid(m.pid);
    if (p) {
      p.seen = this.now();
      // Newer phones say which question they are showing the buttons for.
      if (typeof m.g === 'number') { p.acks = true; p.got = m.g; }
    }
    switch (m.t) {
      case 'hi':
        if (Array.isArray(m.roster) && !this.S.roster.length) this.setRoster(m.roster);
        if (m.need) this.dirty = true;
        break;
      case 'join': this._join(m); break;
      case 'ans': if (p) this._answer(p, m); break;
      case 'ctl': if (p) this._control(p, m); break;
      case 'emo': if (p) this._emote(p, m); break;
      case 'leave': if (p) this._leave(p); break;
    }
  }

  _join(m) {
    const S = this.S, name = cleanName(m.name);
    if (!name) return;
    const key = playerKey(name);
    let p = this._byKey(key);
    const mine = this._byPid(m.pid);
    if (mine && mine !== p) {
      // This phone was playing as someone else.
      if (S.phase === 'lobby') S.players = S.players.filter((x) => x !== mine);
      else mine.pid = null;
      if (S.qm === mine.key) S.qm = null;
    }
    if (!p) {
      if (S.players.length >= MAX_PLAYERS) return;
      const ri = S.roster.findIndex((r) => playerKey(r.name) === key);
      const rost = S.roster[ri];
      p = { key, pid: m.pid, name: rost ? rost.name : name, av: null, col: 0, score: 0, streak: 0, joker: true, seen: this.now(), joined: this.now(), prevScore: 0, prevRank: 0, st: newStats() };
      const want = [m.av, rost && rost.av, ...CAST].find((a) => a && this._avatarFree(a, p));
      p.av = want || CAST[S.players.length % CAST.length];
      const usedCols = new Set(S.players.map((x) => x.col));
      let col = ri >= 0 ? ri : S.roster.length;
      for (let i = 0; i < COLOURS.length && usedCols.has(col % COLOURS.length); i++) col++;
      p.col = col % COLOURS.length;
      S.players.push(p);
      this.events.push({ e: 'join', k: key });
    } else {
      p.pid = m.pid;
      p.seen = this.now();
      if (m.av && m.av !== p.av && this._avatarFree(m.av, p)) p.av = m.av;
    }
    if (this._boss()) this._qmFailover(true);
    else if (!S.qm || !this._byKey(S.qm)) S.qm = p.key;
    this._changed(true);
  }

  _leave(p) {
    const S = this.S;
    if (S.phase === 'lobby') S.players = S.players.filter((x) => x !== p);
    else { p.pid = null; p.seen = 0; }
    if (S.qm === p.key) { S.qm = null; this._qmFailover(true); }
    this._changed(true);
  }

  _answer(p, m) {
    const S = this.S, c = S.cur;
    if (S.phase !== 'question' || S.paused || !c || m.q !== S.qn || c.answers[p.key]) return;
    const q = c.q;
    let a = m.a;
    if (q.type === 'mc' || q.type === 'tf') {
      if (!Number.isInteger(a) || a < 0 || a >= q.opts.length) return;
    } else if (q.type === 'num') {
      a = Number(a);
      if (!Number.isFinite(a) || Math.abs(a) > 1e10) return;
      a = Math.round(a * 100) / 100;
    } else if (!c.vopts.includes(a)) return;
    const j = !!m.j && p.joker && q.type !== 'vote';
    if (j) p.joker = false;
    c.answers[p.key] = { a, at: this._took(c, m), j };
    this.events.push({ e: 'lock', k: p.key, j });
    this._changed(true);
  }

  // How long someone took. A phone on slow Wi-Fi gets the question late and
  // its answer arrives late, so go by the phone's own count of how long the
  // buttons were on show, as long as it makes sense.
  _took(c, m) {
    const here = c.hold ? 0 : Math.max(0, this.now() - c.startedAt);
    return Number.isFinite(m.ms) && m.ms >= 0 && !c.hold ? Math.min(here, m.ms) : here;
  }

  _control(p, m) {
    const S = this.S, qm = p.key === S.qm;
    if (m.act === 'qm') {
      if (this._boss()) return;
      // In the lobby anyone can take the controls; mid-game only if the
      // quizmaster's phone has gone quiet.
      const cur = this._byKey(S.qm);
      if (S.phase === 'lobby' || !cur || !this._on(cur)) { S.qm = p.key; this._changed(true); }
      return;
    }
    if (!qm) return;
    switch (m.act) {
      case 'start': if (S.phase === 'lobby' || S.phase === 'final') this._startGame(); break;
      case 'lobby': if (S.phase !== 'lobby') this._toLobby(); break;
      case 'next': this._skip(); break;
      case 'pause': this._pause(true); break;
      case 'resume': this._pause(false); break;
      case 'set':
        if (S.phase !== 'lobby') break;
        if (has(LENGTHS, m.len)) S.set.len = m.len;
        if (has(PACE, m.pace)) S.set.pace = m.pace;
        this._changed(true);
        break;
      case 'kick': {
        const x = this._byKey(m.k);
        if (x && x !== p && S.phase === 'lobby') { S.players = S.players.filter((y) => y !== x); this._changed(true); }
        break;
      }
    }
  }

  _emote(p, m) {
    if (!REACTIONS.includes(m.x)) return;
    const now = this.now();
    if (now - (this.emoAt[p.key] || 0) < 350) return;
    this.emoAt[p.key] = now;
    this.events.push({ e: 'emo', k: p.key, x: m.x });
    this.dirty = true;
  }

  // Buttons on the TV remote: 'ok' starts the game or moves on, 'pause' pauses.
  remote(key) {
    const S = this.S;
    if (key === 'pause') return this._pause(!S.paused);
    if (key !== 'ok') return;
    if (S.phase === 'lobby') { if (S.players.length) this._startGame(); } else if (S.phase === 'final') this._toLobby();
    else if (S.paused) this._pause(false);
    else if (S.phase !== 'question' && S.phase !== 'ready') this._skip();
  }

  // ---- the running order ----------------------------------------------
  _phase(name, ms) {
    const S = this.S, now = this.now();
    S.phase = name;
    S.ps = now;
    S.dur = ms ? ms / this.speed : 0;
    S.pe = ms ? now + S.dur : null;
    S.paused = false;
    this._changed(true);
  }

  _pause(on) {
    const S = this.S, now = this.now();
    if (!S.pe || on === S.paused) return;
    if (on) { S.paused = true; S.pausedAt = now; } else {
      const d = now - S.pausedAt;
      S.paused = false;
      S.ps += d;
      S.pe += d;
      if (S.cur && S.cur.startedAt) S.cur.startedAt += d;
    }
    this._changed(true);
  }

  _startGame() {
    const S = this.S;
    if (!S.players.length) return;
    // Games played with less than five hours between questions are one session,
    // even if it runs past midnight.
    const times = [...this.used.values()].sort((a, b) => b - a);
    let session = this.now();
    for (const t of times) { if (session - t > SESSION_GAP) break; session = t; }
    const { rounds, total } = buildGame(S.set.len, this.used, this.rand, { month: this.month(), session, audio: this.audio() });
    if (!total) return;
    S.plan = rounds;
    S.total = total;
    S.gameNo++;
    S.ri = 0;
    S.qi = -1;
    S.qn = 0;
    S.cur = S.rv = S.board = S.awards = null;
    for (const p of S.players) Object.assign(p, { score: 0, streak: 0, joker: true, prevScore: 0, prevRank: 0, st: newStats() });
    this.events.push({ e: 'start' });
    this._roundIntro();
  }

  _roundIntro() {
    const voice = this.voiceMs(this.S.plan[this.S.ri].say) * this.speed;
    this._phase('round', Math.max(T.round, voice ? voice + 1500 : 0));
  }

  _toLobby() {
    const S = this.S;
    S.plan = S.cur = S.rv = S.board = S.awards = null;
    // Anyone who dropped out for good loses their seat.
    S.players = S.players.filter((p) => p.pid);
    if (!this._byKey(S.qm)) S.qm = S.players[0] ? S.players[0].key : null;
    this._phase('lobby', 0);
  }

  _skip() {
    const S = this.S;
    if (S.paused) this._pause(false);
    if (S.phase === 'question') this._reveal();
    else if (S.pe) this._advance();
  }

  _advance() {
    switch (this.S.phase) {
      case 'round': this._nextQuestion(); break;
      case 'ready': this._openQuestion(); break;
      case 'question': this._reveal(); break;
      case 'reveal': this._afterReveal(); break;
      case 'scores': this.S.ri++; this.S.qi = -1; this._roundIntro(); break;
    }
  }

  _nextQuestion() {
    const S = this.S, q = S.plan[S.ri].qs[++S.qi];
    S.qn++;
    S.rv = null;
    S.cur = { q, answers: {}, startedAt: 0, dur: 0, closing: false, vopts: null };
    this.used.set(q.id, this.now());
    // Answers open once the question has been read out, or after long enough
    // to read it when there is no voice.
    const voice = this.voiceMs(q.say) * this.speed;
    this._phase('ready', voice ? Math.max(T.readyMin, voice + 900) : clamp(1700 + 48 * (q.text.length + (q.quote || '').length), T.readyMin, T.readyMax));
  }

  _openQuestion() {
    const S = this.S, c = S.cur;
    const ms = TIMER[c.q.type] * (PACE[S.set.pace] || 1);
    if (c.q.type === 'vote') c.vopts = S.players.map((p) => p.key);
    c.startedAt = this.now();
    c.dur = ms / this.speed;
    c.hold = !this._allReady();
    c.late = false;
    this._phase('question', ms);
  }

  // The clock waits until every phone has its buttons up and this screen has
  // the picture or music, so a slow connection doesn't eat into the time.
  _allReady() {
    const S = this.S;
    return this.mediaReady(S.cur.q) && !S.players.some((p) => p.acks && this._on(p) && p.got !== S.qn && !S.cur.answers[p.key]);
  }

  _allAnswered() {
    const on = this.S.players.filter((p) => this._on(p));
    return on.length > 0 && on.every((p) => this.S.cur.answers[p.key]);
  }

  _reveal() {
    const S = this.S, c = S.cur, q = c.q, ans = c.answers;
    const mult = S.plan[S.ri].double ? 2 : 1;
    const rv = { type: q.type, picks: {}, pts: {}, ok: {}, fact: q.fact || '', credit: q.credit || undefined };
    const give = (p, pts, r) => {
      const total = Math.round(pts * mult * (r.j ? 2 : 1));
      if (r.j) p.st.jokerGain += total / 2;
      p.score += total;
      rv.pts[p.key] = total;
    };
    for (const p of S.players) if (ans[p.key]) rv.picks[p.key] = ans[p.key].a;

    if (q.type === 'mc' || q.type === 'tf') {
      rv.correct = q.correct;
      rv.counts = q.opts.map(() => 0);
      rv.strk = {};
      let fastest = null;
      for (const p of S.players) {
        const r = ans[p.key];
        if (!r) { p.streak = 0; continue; }
        rv.counts[r.a]++;
        const ok = r.a === q.correct;
        rv.ok[p.key] = ok;
        if (!ok) { p.streak = 0; p.st.wrong++; rv.pts[p.key] = 0; continue; }
        p.streak++;
        p.st.right++;
        p.st.best = Math.max(p.st.best, p.streak);
        const bonus = p.streak >= 5 ? 200 : p.streak >= 3 ? 100 : 0;
        give(p, 500 + 500 * clamp(1 - r.at / c.dur, 0, 1) + bonus, r);
        if (p.streak >= 3) rv.strk[p.key] = p.streak;
        if (!fastest || r.at < ans[fastest].at) fastest = p.key;
      }
      if (fastest) { rv.fastest = fastest; this._byKey(fastest).st.fastest++; }
    } else if (q.type === 'num') {
      rv.correct = q.correct;
      rv.unit = q.unit || '';
      rv.place = {};
      const rows = S.players.filter((p) => ans[p.key]).map((p) => ({ p, err: Math.abs(ans[p.key].a - q.correct) })).sort((a, b) => a.err - b.err);
      let rank = 0;
      rows.forEach((row, i) => {
        if (i > 0 && row.err > rows[i - 1].err) rank = i;
        rv.place[row.p.key] = rank + 1;
        rv.ok[row.p.key] = rank === 0;
        if (rank === 0) row.p.st.numWins++;
        give(row.p, (NUM_POINTS[rank] ?? 200) + (row.err === 0 ? 250 : 0), ans[row.p.key]);
      });
    } else {
      const tally = {};
      for (const k of Object.keys(rv.picks)) tally[rv.picks[k]] = (tally[rv.picks[k]] || 0) + 1;
      const top = Math.max(0, ...Object.values(tally));
      rv.tally = tally;
      rv.win = Object.keys(tally).filter((k) => tally[k] === top);
      // Everybody picked somebody different: share the points out.
      rv.split = top === 1 && rv.win.length > 1;
      for (const p of S.players) {
        const r = ans[p.key];
        if (!r) continue;
        const hit = rv.win.includes(r.a);
        rv.ok[p.key] = hit;
        give(p, rv.split ? 250 : hit ? 500 : 0, r);
      }
      for (const k of Object.keys(tally)) { const x = this._byKey(k); if (x) x.st.votes += tally[k]; }
    }
    S.rv = rv;
    this._phase('reveal', q.type === 'mc' || q.type === 'tf' ? T.reveal : T.revealLong);
  }

  _afterReveal() {
    const S = this.S, r = S.plan[S.ri];
    if (S.qi + 1 < r.qs.length) return this._nextQuestion();
    this._makeBoard();
    if (S.ri + 1 < S.plan.length) this._phase('scores', T.scores);
    else { this._awards(); this._phase('final', 0); }
  }

  _makeBoard() {
    const S = this.S;
    const sorted = [...S.players].sort((a, b) => b.score - a.score || a.joined - b.joined);
    let rank = 0;
    S.board = sorted.map((p, i) => {
      if (i === 0 || p.score < sorted[i - 1].score) rank = i + 1;
      const row = { k: p.key, s: p.score, d: p.score - p.prevScore, r: rank, pr: p.prevRank };
      p.prevScore = p.score;
      p.prevRank = rank;
      return row;
    });
  }

  _awards() {
    const P = this.S.players, out = [];
    const best = (f) => { const top = Math.max(0, ...P.map(f)); return top > 0 ? P.filter((p) => f(p) === top) : []; };
    const add = (title, list, detail) => { if (list.length === 1) out.push({ t: title, k: list[0].key, d: detail(list[0]) }); };
    if (P.length > 1) {
      add('Quick Draw', best((p) => p.st.fastest), (p) => `Fastest right answer ${p.st.fastest} time${p.st.fastest === 1 ? '' : 's'}`);
      add('On Fire', best((p) => (p.st.best >= 3 ? p.st.best : 0)), (p) => `${p.st.best} right in a row`);
      add('Sharpshooter', best((p) => p.st.numWins), (p) => `Closest guess ${p.st.numWins} time${p.st.numWins === 1 ? '' : 's'}`);
      add('Family Favourite', best((p) => p.st.votes), (p) => `${p.st.votes} vote${p.st.votes === 1 ? '' : 's'} in the Family Vote`);
      add('Joker Jackpot', best((p) => p.st.jokerGain), (p) => `Joker won an extra ${Math.round(p.st.jokerGain).toLocaleString('en-GB')}`);
    }
    this.S.awards = out;
  }

  // With a family list, the first name on it is always the quizmaster.
  _boss() { return this.S.roster.length ? playerKey(this.S.roster[0].name) : null; }

  // Drop the current game and go back to the lobby with everyone still in.
  reset() { if (this.S.phase !== 'lobby') this._toLobby(); this._qmFailover(true); }

  // If the quizmaster's phone disappears, hand the controls to someone who
  // is still here.
  _qmFailover(now) {
    const S = this.S, boss = this._boss();
    if (boss) {
      const want = this._byKey(boss) ? boss : null;
      if (S.qm !== want) { S.qm = want; this._changed(true); }
      return;
    }
    const cur = this._byKey(S.qm);
    if (cur && (this._on(cur) || (!now && this.now() - cur.seen < 25000))) return;
    const next = S.players.filter((p) => this._on(p)).sort((a, b) => a.joined - b.joined)[0];
    if (next && next.key !== S.qm) { S.qm = next.key; this._changed(true); }
  }

  // Called a few times a second by the TV page.
  tick() {
    const S = this.S, now = this.now();
    if (S.phase === 'question' && S.cur.hold && !S.paused) {
      if (this._allReady() || this._allAnswered() || now - S.ps > T.hold / this.speed) {
        S.cur.hold = false;
        S.ps = S.cur.startedAt = now;
        S.pe = now + S.cur.dur;
        this._changed(true);
      } else if (now - this.lastSent > 700) this.dirty = true;
    } else if (S.phase === 'question' && !S.paused && now >= S.pe && !S.cur.closing && !S.cur.late && S.players.some((p) => p.acks && this._on(p) && !S.cur.answers[p.key])) {
      // Time is up: give answers already on their way a moment to land.
      S.cur.late = true;
      S.pe = now + T.late / this.speed;
      this._changed();
    } else if (!S.paused && S.pe && now >= S.pe) this._advance();
    else if (S.phase === 'question' && !S.paused && !S.cur.closing && this._allAnswered()) {
      S.cur.closing = true;
      S.pe = Math.min(S.pe, now + T.grace / this.speed);
      this._changed();
    }
    const sig = S.players.map((p) => (this._on(p) ? 1 : 0)).join('');
    if (sig !== this.onSig) { this.onSig = sig; this.dirty = true; }
    this._qmFailover();
    if (this.dirty || now - this.lastSent > 2000) this.send();
  }

  send() {
    this.dirty = false;
    this.lastSent = this.now();
    this.onState(this.publicState());
  }

  // Everything the screens need, and nothing that gives an answer away early.
  publicState() {
    const S = this.S;
    const pub = {
      t: 'state', room: S.room, epoch: S.epoch, seq: ++S.seq, now: this.now(), phase: S.phase, ps: S.ps, pe: S.pe, paused: S.paused,
      left: S.paused && S.pe ? S.pe - S.pausedAt : undefined, gameNo: S.gameNo, set: S.set, qm: S.qm, roster: S.roster,
      players: S.players.map((p) => ({ k: p.key, pid: p.pid, n: p.name, av: p.av, c: p.col, s: p.score, st: p.streak, j: p.joker, on: this._on(p) })),
    };
    if (this.events.length) pub.ev = this.events.splice(0);
    if (S.plan && S.phase !== 'lobby') {
      const r = S.plan[S.ri];
      pub.round = { i: S.ri, of: S.plan.length, key: r.key, title: r.title, icon: r.icon, blurb: r.blurb, type: r.type, dbl: r.double, n: r.qs.length, secs: Math.round((TIMER[r.type] * (PACE[S.set.pace] || 1)) / 1000) };
      pub.qn = S.qn;
      pub.total = S.total;
    }
    if (S.cur && (S.phase === 'ready' || S.phase === 'question' || S.phase === 'reveal')) {
      const c = S.cur, q = c.q;
      pub.q = { type: q.type, cat: q.catLabel, text: q.text, emoji: q.emoji || undefined, big: q.big || undefined, quote: q.quote || undefined, tiles: q.tiles || undefined, clip: q.clip || undefined, pic: q.pic || undefined, at: q.at || undefined, unit: q.type === 'num' ? q.unit : undefined };
      if (S.phase !== 'ready') {
        pub.q.opts = q.type === 'vote' ? c.vopts : q.opts;
        pub.q.dur = c.dur;
        if (S.phase === 'question' && c.hold) pub.hold = true;
        if (S.phase === 'question' && c.late) pub.late = true;
        pub.ans = Object.keys(c.answers);
        pub.jok = Object.keys(c.answers).filter((k) => c.answers[k].j);
      }
    }
    if (S.phase === 'reveal') pub.rv = S.rv;
    if (S.phase === 'scores' || S.phase === 'final') pub.board = S.board;
    if (S.phase === 'scores' && S.plan[S.ri + 1]) pub.next = { title: S.plan[S.ri + 1].title, icon: S.plan[S.ri + 1].icon };
    if (S.phase === 'final') pub.awards = S.awards;
    return pub;
  }
}
