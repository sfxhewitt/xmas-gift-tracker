// The phone controller. It joins a room, shows the right buttons for
// whatever the TV is doing, and keeps re-sending an answer until the TV's
// own state shows that it arrived.
import { esc, $, fmt, ordinal, store, cleanName, playerKey } from './util.js';
import { avatarSvg, avatarName, CAST } from './avatars.js';
import { emojiHtml } from './emoji.js';
import { shapeSvg, av } from './tv.js';
import { LENGTHS, planSize } from './questions.js';
import { REACTIONS } from './host.js';

const TICK = '<svg viewBox="0 0 24 24"><path d="M4 12.500l5.500 5.500L20 6.500" fill="none" stroke="currentColor" stroke-width="3.600" stroke-linecap="round" stroke-linejoin="round"/></svg>';
const CROSS = '<svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6L6 18" fill="none" stroke="currentColor" stroke-width="3.600" stroke-linecap="round"/></svg>';
const buzz = (ms) => { try { navigator.vibrate && navigator.vibrate(ms); } catch {} };

export function mountPhone(root, { room, pid, send, onLeaveRoom }) {
  let S = null, key = '', me = null, off = null, epoch = '', lastState = 0;
  let saved = store('qz-me') || {};          // { name, av } remembered on this phone
  let pending = null;                        // answer waiting to be confirmed by the TV
  let jokerArmed = false, otherOpen = false, menuOpen = false, endArmed = false, joining = 0, joinTries = 0, bumped = false, numDraft = '';
  let net = { up: 0 };

  root.innerHTML = `<div class="ph"><header class="ph-top" id="phTop"></header><div class="ph-bar"><i id="phBar"></i></div><main class="ph-main" id="phMain"></main><footer class="ph-foot" id="phFoot"></footer><div id="phSheet"></div></div>`;
  const main = $('#phMain', root), top = $('#phTop', root), foot = $('#phFoot', root), sheet = $('#phSheet', root);

  const byKey = (k) => S.players.find((p) => p.k === k);
  const rankOf = (k) => { const sorted = [...S.players].sort((a, b) => b.s - a.s); const mine = byKey(k); return mine ? sorted.findIndex((p) => p.s === mine.s) + 1 : 0; };
  // Every message says which question this phone has its buttons up for, so
  // the clock can wait for phones on slow Wi-Fi.
  let shownQ = -1, shownAt = 0;
  const act = (m) => send({ pid, g: shownQ, ...m });

  function join(name, avatar) {
    name = cleanName(name);
    if (!name) return;
    saved = { name, av: avatar || (saved.name === name ? saved.av : undefined) };
    store('qz-me', saved);
    joining = Date.now();
    joinTries = 0;
    bumped = false;
    act({ t: 'join', name, av: saved.av });
    render(true);
  }

  // ---- state from the TV -----------------------------------------------
  function update(s) {
    if (s.epoch !== epoch) { epoch = s.epoch; off = null; }
    const o = Date.now() - s.now;
    off = off === null ? o : Math.min(off, o);
    const wasIn = !!me;
    S = s;
    lastState = Date.now();
    me = s.players.find((p) => p.pid === pid) || null;
    if (me) {
      joining = 0;
      if (me.av !== saved.av || me.n !== saved.name) { saved = { name: me.n, av: me.av }; store('qz-me', saved); }
    } else if (wasIn) bumped = true; // someone else took this name, or the quizmaster removed us
    else if (saved.name && !joining && !bumped) join(saved.name, saved.av); // straight back in after a refresh
    if (pending && (s.qn !== pending.q || s.phase !== 'question')) pending = null;
    if (s.phase !== 'question') { jokerArmed = false; numDraft = ''; }
    if (s.phase === 'lobby' || s.phase === 'final') { menuOpen = false; endArmed = false; }
    render();
    if (me && s.phase === 'question') {
      const fresh = shownQ !== s.qn;
      if (fresh) { shownQ = s.qn; shownAt = Date.now(); }
      if (fresh || s.hold) act({ t: 'got' });
      // The count starts when the clock does.
      if (s.hold) shownAt = Date.now();
    } else if (s.phase === 'lobby') shownQ = 0;
  }

  function status(up) { net.up = up; renderTop(); }

  // ---- drawing ---------------------------------------------------------
  function viewKey() {
    const k = baseKey();
    return S && me && S.paused && S.phase !== 'lobby' && S.phase !== 'final' ? 'paused|' + (S.qm === me.k) : k;
  }
  function baseKey() {
    if (!S) return 'wait';
    if (!me) return `pick|${otherOpen}|${joining ? 1 : 0}|${bumped}|${S.roster.map((r) => r.name).join(',')}|${S.players.map((p) => p.k).join(',')}`;
    const mine = (S.ans || []).includes(me.k) || !!pending;
    switch (S.phase) {
      case 'lobby': return `lobby|${S.qm}|${S.set.len}|${S.players.map((p) => p.k + p.av).join(',')}`;
      case 'round': return `round|${S.gameNo}|${S.round.i}`;
      case 'ready': return `ready|${S.qn}`;
      case 'question': return `question|${S.qn}|${mine}|${jokerArmed}|${me.j}`;
      case 'reveal': return `reveal|${S.qn}`;
      case 'scores': return `scores|${S.round.i}`;
      default: return `final|${S.gameNo}|${S.qm}`;
    }
  }

  function render(force) {
    const k = viewKey();
    if (k !== key || force) {
      key = k;
      main.innerHTML = view();
      main.scrollTop = 0;
      const n = $('#numIn', main);
      if (n && numDraft) n.value = numDraft;
    }
    renderTop();
    renderFoot();
    renderSheet();
  }

  function renderTop() {
    const live = net.up > 0 && Date.now() - lastState < 9000;
    const qm = S && me && S.qm === me.k;
    top.innerHTML = me
      ? `${av(me, 'sm')}<div class="pt-name"><b>${esc(me.n)}</b>${qm ? `<i>${emojiHtml('👑')} Quizmaster</i>` : ''}</div><div class="pt-score">${S.phase === 'lobby' ? '' : fmt(me.s)}</div>${qm && S.phase !== 'lobby' && S.phase !== 'final' ? '<button class="pt-menu" data-act="menu" aria-label="Quizmaster controls">☰</button>' : ''}<span class="pt-dot ${live ? 'ok' : 'bad'}"></span>`
      : `<div class="pt-logo">QUIZMAS</div><div class="pt-room">Room ${esc(room)}</div><span class="pt-dot ${live ? 'ok' : 'bad'}"></span>`;
  }

  function renderFoot() {
    const show = S && me && ['lobby', 'round', 'reveal', 'scores', 'final'].includes(S.phase);
    const qmP = S && byKey(S.qm);
    const orphan = !!(show && !S.roster.length && S.phase !== 'lobby' && me.k !== S.qm && (!qmP || !qmP.on));
    const sig = `${!!show}|${orphan}`;
    if (foot.dataset.on === sig) return;
    foot.dataset.on = sig;
    foot.innerHTML = show ? `${orphan ? '<button class="btn ghost small takeover" data-act="qm">The Quizmaster’s phone is asleep. Give me the controls</button>' : ''}<div class="reacts">${REACTIONS.map((x) => `<button data-act="emo" data-x="${x}">${emojiHtml(x)}</button>`).join('')}</div>` : '';
  }

  function renderSheet() {
    const open = menuOpen && S && me && S.qm === me.k;
    const sig = `${open}|${S && S.paused}|${endArmed}`;
    if (sheet.dataset.sig === sig) return;
    sheet.dataset.sig = sig;
    sheet.innerHTML = open ? `<div class="sheet-bg" data-act="menu"></div><div class="sheet"><h3>Quizmaster controls</h3>
      <button class="btn" data-act="${S.paused ? 'resume' : 'pause'}">${S.paused ? 'Carry on' : 'Pause the game'}</button>
      <button class="btn" data-act="next">Skip ahead</button>
      <button class="btn ${endArmed ? 'danger' : 'ghost'}" data-act="end">${endArmed ? 'Tap again to end this game' : 'End this game'}</button>
      <button class="btn ghost" data-act="menu">Close</button></div>` : '';
  }

  function view() {
    if (!S) return `<div class="center"><div class="spinner"></div><h2>Finding the big screen…</h2><p>Room <b>${esc(room)}</b>. Make sure the quiz is open on the TV.</p></div>`;
    if (!me) return viewPick();
    if (S.paused && S.phase !== 'lobby' && S.phase !== 'final') return `<div class="center">${big('⏸️')}<h2>Paused</h2><p>${S.qm === me.k ? 'Tap ☰ at the top to carry on.' : 'Back in a moment.'}</p></div>`;
    switch (S.phase) {
      case 'lobby': return viewLobby();
      case 'round': return viewRound();
      case 'ready': return `<div class="center">${big('👀')}<h2>Eyes on the telly</h2><p class="q-echo">${esc(S.q.text)}</p></div>`;
      case 'question': return viewQuestion();
      case 'reveal': return viewReveal();
      case 'scores': return viewScores();
      default: return viewFinal();
    }
  }
  const big = (x) => `<div class="bigemo">${emojiHtml(x)}</div>`;

  function viewPick() {
    if (joining) return `<div class="center"><div class="spinner"></div><h2>Joining as ${esc(saved.name)}…</h2></div>`;
    const taken = new Map(S.players.map((p) => [p.k, p]));
    const names = S.roster.map((r) => {
      const p = taken.get(playerKey(r.name));
      return `<button class="namebtn ${p ? 'taken' : ''}" data-act="name" data-name="${esc(r.name)}"><span class="av">${avatarSvg(p ? p.av : r.av)}</span><b>${esc(r.name)}</b>${p ? '<i>already in · tap if this is you</i>' : ''}</button>`;
    }).join('');
    return `<div class="pick">
      <h2>${bumped ? 'Someone else is playing under that name' : 'Who are you?'}</h2>
      ${S.roster.length ? `<div class="names">${names}</div>` : ''}
      ${otherOpen || !S.roster.length
        ? `<form class="other" data-form="other"><label for="otherName">${S.roster.length ? 'Your name' : 'Type your name to join'}</label><input id="otherName" maxlength="12" autocomplete="off" autocapitalize="words" enterkeyhint="go" placeholder="Name"><button class="btn primary" type="submit">Join in</button></form>`
        : `<button class="btn ghost" data-act="other">I’m someone else</button>`}
      ${S.phase !== 'lobby' ? '<p class="hint">A game is already under way. You can still jump in.</p>' : ''}
    </div>`;
  }

  function viewLobby() {
    const qm = S.qm === me.k, qmP = byKey(S.qm), len = LENGTHS[S.set.len] || LENGTHS.std;
    const inUse = new Set(S.players.filter((p) => p !== me).map((p) => p.av));
    const held = new Set(S.roster.filter((r) => playerKey(r.name) !== me.k && !byKey(playerKey(r.name))).map((r) => r.av));
    return `<div class="lobby">
      <div class="you">${av(me, 'xl')}<h2>You’re in, ${esc(me.n)}!</h2><p>You’re playing as <b>${esc(avatarName(me.av))}</b></p></div>
      ${qm ? `<div class="qmbox">
        <div class="seg">${Object.entries(LENGTHS).map(([k, l]) => `<button class="${k === S.set.len ? 'on' : ''}" data-act="len" data-len="${k}"><b>${esc(l.label)}</b><i>${planSize(k)} questions</i></button>`).join('')}</div>
        <button class="btn primary huge" data-act="start">Start the quiz</button>
        <p class="hint">${S.players.length} in so far. About ${len.mins} minutes. Start when everyone’s on the TV.</p></div>`
        : `<p class="waiting">Waiting for <b>${esc(qmP ? qmP.n : 'the quizmaster')}</b> to start…</p>`}
      <details class="cast"><summary>Change my character</summary><div class="castgrid">${CAST.map((id) => {
        const no = inUse.has(id) || held.has(id);
        return `<button class="castbtn ${id === me.av ? 'on' : ''}" data-act="av" data-av="${id}" ${no ? 'disabled' : ''}><span class="av">${avatarSvg(id)}</span><i>${esc(avatarName(id))}</i></button>`;
      }).join('')}</div></details>
      <div class="lobby-links">${qm || S.roster.length ? '' : '<button class="btn ghost small" data-act="qm">Make me Quizmaster</button>'}<button class="btn ghost small" data-act="notme">I’m not ${esc(me.n)}</button></div>
    </div>`;
  }

  function viewRound() {
    const r = S.round;
    return `<div class="center">${big(r.icon)}<p class="kicker">Round ${r.i + 1} of ${r.of}</p><h2>${esc(r.title)}</h2><p>${esc(r.blurb)}</p>${r.dbl ? '<p class="goldtag">Double points</p>' : ''}</div>`;
  }

  function viewQuestion() {
    const q = S.q, answered = (S.ans || []).includes(me.k);
    const mine = pending ? pending.a : null;
    if (answered || pending) {
      let what = '';
      if (pending) {
        if (q.type === 'num') what = fmt(mine);
        else if (q.type === 'vote') what = byKey(mine)?.n || '';
        else what = q.opts[mine];
      }
      return `<div class="center locked">${big('✅')}<h2>Locked in</h2>${what ? `<p class="lockval">${esc(what)}</p>` : ''}<p>${answered ? 'Waiting for the others…' : 'Sending…'}</p></div>`;
    }
    const joker = q.type !== 'vote' && me.j
      ? `<button class="joker ${jokerArmed ? 'on' : ''}" data-act="joker">${emojiHtml('🃏')}<span>${jokerArmed ? 'Joker on: double points this question' : 'Play your Joker (double points, once per game)'}</span></button>` : '';
    const head = `<p class="q-echo">${q.quote ? `<span class="q-quote">“${esc(q.quote)}”</span>` : ''}${q.tiles ? `<span class="q-tiles">${esc(q.tiles)}</span>` : ''}${q.emoji ? `<span class="q-emoji">${emojiHtml(q.emoji)}</span>` : ''}${esc(q.text)}</p>`;
    if (q.type === 'mc') return `<div class="answer">${head}<div class="abtns">${q.opts.map((o, i) => `<button class="abtn o${i}" data-act="ans" data-a="${i}"><span class="shape">${shapeSvg(i)}</span><span>${esc(o)}</span></button>`).join('')}</div>${joker}</div>`;
    if (q.type === 'tf') return `<div class="answer">${head}<div class="abtns tf"><button class="abtn o3" data-act="ans" data-a="0"><span class="shape">${TICK}</span><span>True</span></button><button class="abtn o0" data-act="ans" data-a="1"><span class="shape">${CROSS}</span><span>False</span></button></div>${joker}</div>`;
    if (q.type === 'num') return `<div class="answer">${head}<form class="numform" data-form="num"><input id="numIn" inputmode="numeric" pattern="[0-9,. ]*" autocomplete="off" enterkeyhint="send" maxlength="12" placeholder="Your guess"><span class="unit">${esc(q.unit || '')}</span><button class="btn primary huge" type="submit">Lock it in</button></form>${joker}</div>`;
    const cands = q.opts.map(byKey).filter(Boolean);
    return `<div class="answer">${head}<div class="vbtns">${cands.map((p) => `<button class="vbtn" data-act="vote" data-k="${esc(p.k)}">${av(p, 'md')}<b>${esc(p.n)}${p.k === me.k ? ' (you)' : ''}</b></button>`).join('')}</div></div>`;
  }

  function viewReveal() {
    const rv = S.rv, q = S.q, k = me.k, picked = k in rv.picks, pts = rv.pts[k] || 0;
    const place = rankOf(k);
    const standing = S.players.length > 1 ? `<p class="standing">You’re <b>${ordinal(place)}</b> with ${fmt(me.s)}</p>` : `<p class="standing">${fmt(me.s)} points</p>`;
    const usedJoker = (S.jok || []).includes(k);
    let body;
    if (rv.type === 'mc' || rv.type === 'tf') {
      const right = q.opts[rv.correct];
      if (!picked) body = `${big('⏳')}<h2>Too slow!</h2><p>It was <b>${esc(right)}</b></p>`;
      else if (rv.ok[k]) body = `${big('✅')}<h2>Correct!</h2><p>It was <b>${esc(right)}</b></p><p class="pts">+${fmt(pts)}</p>${rv.fastest === k && S.players.length > 1 ? '<p class="tag">Fastest finger</p>' : ''}${rv.strk && rv.strk[k] ? `<p class="tag">${emojiHtml('🔥')} ${rv.strk[k]} in a row</p>` : ''}${usedJoker ? `<p class="tag">${emojiHtml('🃏')} Joker doubled it</p>` : ''}`;
      else body = `${big('❌')}<h2>Not this time</h2><p>It was <b>${esc(right)}</b></p>${usedJoker ? '<p class="tag">That was your Joker, too</p>' : ''}`;
    } else if (rv.type === 'num') {
      const ansText = `${fmt(rv.correct)}${rv.unit ? ' ' + esc(rv.unit) : ''}`;
      if (!picked) body = `${big('⏳')}<h2>No guess</h2><p>The answer was <b>${ansText}</b></p>`;
      else {
        const offBy = Math.abs(rv.picks[k] - rv.correct), pl = rv.place[k];
        body = `${big(pl === 1 ? '🎯' : '👀')}<h2>${offBy === 0 ? 'Spot on!' : pl === 1 ? 'Closest!' : ordinal(pl) + ' closest'}</h2><p>You said ${fmt(rv.picks[k])}. The answer was <b>${ansText}</b></p><p class="pts">+${fmt(pts)}</p>`;
      }
    } else {
      const names = rv.win.map((w) => byKey(w)?.n).filter(Boolean).join(' and ');
      if (!picked) body = `${big('⏳')}<h2>No vote</h2><p>${names ? `The family said <b>${esc(names)}</b>` : ''}</p>`;
      else if (rv.split) body = `${big('👀')}<h2>No agreement!</h2><p>Everyone picked someone different.</p><p class="pts">+${fmt(pts)}</p>`;
      else body = `${big(rv.ok[k] ? '✅' : '👀')}<h2>${rv.ok[k] ? 'With the family' : 'Out on your own'}</h2><p>The family said <b>${esc(names)}</b></p>${pts ? `<p class="pts">+${fmt(pts)}</p>` : ''}`;
    }
    return `<div class="center result ${picked && rv.ok[k] ? 'good' : picked ? 'bad' : 'none'}">${body}${standing}</div>`;
  }

  function viewScores() {
    const row = S.board.find((r) => r.k === me.k);
    const lead = byKey(S.board[0].k);
    if (!row) return `<div class="center">${big('⭐')}<h2>Scores are on the telly</h2></div>`;
    const gap = S.board[0].s - row.s;
    return `<div class="center">${av(me, 'xl')}<h2>${ordinal(row.r)} place</h2><p class="pts">${fmt(row.s)}</p><p>${row.r === 1 ? (S.board.length > 1 ? 'You’re in the lead. Keep it up!' : '') : `${fmt(gap)} behind ${esc(lead.n)}`}</p>${S.next ? `<p class="kicker">Up next: ${esc(S.next.title)}</p>` : ''}</div>`;
  }

  function viewFinal() {
    const row = S.board && S.board.find((r) => r.k === me.k);
    const qm = S.qm === me.k;
    const mine = (S.awards || []).filter((a) => a.k === me.k);
    return `<div class="center final">${row ? `${row.r === 1 ? big('👑') : ''}${av(me, 'xl')}<h2>${row.r === 1 ? 'You won!' : ordinal(row.r) + ' place'}</h2><p class="pts">${fmt(row.s)}</p>` : `${big('⭐')}<h2>That’s the game</h2>`}
      ${mine.map((a) => `<p class="tag">${emojiHtml('⭐')} ${esc(a.t)}: ${esc(a.d)}</p>`).join('')}
      ${qm ? `<button class="btn primary huge" data-act="start">Play again</button><button class="btn ghost" data-act="lobby">Back to the lobby</button>` : '<p>The Quizmaster can start another game.</p>'}</div>`;
  }

  // ---- taps ------------------------------------------------------------
  function answer(a) {
    if (!S || S.phase !== 'question' || S.late || !me || pending || (S.ans || []).includes(me.k)) return;
    pending = { q: S.qn, a, j: jokerArmed && me.j, ms: Date.now() - shownAt };
    buzz(30);
    flush();
    render();
  }
  function flush() {
    if (pending && S && S.phase === 'question' && S.qn === pending.q && me && !(S.ans || []).includes(me.k)) act({ t: 'ans', q: pending.q, a: pending.a, j: pending.j, ms: pending.ms });
  }

  root.addEventListener('click', (e) => {
    const el = e.target.closest('[data-act]');
    if (!el || el.disabled) return;
    const a = el.dataset.act;
    if (a === 'name') join(el.dataset.name);
    else if (a === 'other') { otherOpen = true; render(); setTimeout(() => $('#otherName', main)?.focus(), 50); } else if (a === 'av') act({ t: 'join', name: me.n, av: el.dataset.av });
    else if (a === 'len') act({ t: 'ctl', act: 'set', len: el.dataset.len });
    else if (a === 'start') act({ t: 'ctl', act: 'start' });
    else if (a === 'lobby') act({ t: 'ctl', act: 'lobby' });
    else if (a === 'qm') act({ t: 'ctl', act: 'qm' });
    else if (a === 'ans') answer(+el.dataset.a);
    else if (a === 'vote') answer(el.dataset.k);
    else if (a === 'joker') { jokerArmed = !jokerArmed; buzz(15); render(); } else if (a === 'emo') { act({ t: 'emo', x: el.dataset.x }); el.classList.remove('sent'); void el.offsetWidth; el.classList.add('sent'); } else if (a === 'menu') { menuOpen = !menuOpen; endArmed = false; renderSheet(); } else if (a === 'pause' || a === 'resume' || a === 'next') { act({ t: 'ctl', act: a }); menuOpen = a === 'pause'; renderSheet(); } else if (a === 'end') {
      if (!endArmed) { endArmed = true; renderSheet(); } else { act({ t: 'ctl', act: 'lobby' }); menuOpen = false; endArmed = false; renderSheet(); }
    } else if (a === 'notme') {
      act({ t: 'leave' });
      saved = {};
      store('qz-me', null);
      me = null;
      bumped = false;
      joining = 0;
      render(true);
    }
  });
  root.addEventListener('submit', (e) => {
    e.preventDefault();
    const f = e.target.dataset.form;
    if (f === 'other') join($('#otherName', main).value);
    else if (f === 'num') {
      const v = Number(String($('#numIn', main).value).replace(/[,\s]/g, ''));
      if (String($('#numIn', main).value).trim() && Number.isFinite(v)) answer(v);
    }
  });
  root.addEventListener('input', (e) => { if (e.target.id === 'numIn') numDraft = e.target.value; });

  // ---- housekeeping ----------------------------------------------------
  const beat = setInterval(() => {
    const stale = !S || Date.now() - lastState > 5000;
    const roster = store('qz-roster-phone');
    act({ t: 'hi', need: stale || undefined, roster: S && !S.roster.length && roster ? roster : undefined });
    if (joining && Date.now() - joining > 2500 && saved.name) {
      if (++joinTries > 4) { joining = 0; saved = {}; render(true); } else { joining = Date.now(); act({ t: 'join', name: saved.name, av: saved.av }); }
    }
    renderTop();
  }, 3000);
  const resend = setInterval(flush, 1200);
  const bar = $('#phBar', root);
  let raf = requestAnimationFrame(function tick() {
    raf = requestAnimationFrame(tick);
    if (!S || S.phase !== 'question' || !S.q.dur) { bar.style.width = '0%'; return; }
    const left = S.late ? 0 : S.hold ? S.q.dur : S.paused ? S.left : S.pe + (off || 0) - Date.now();
    bar.style.width = Math.max(0, Math.min(100, (left / S.q.dur) * 100)) + '%';
    bar.classList.toggle('hurry', left < 5000);
  });
  act({ t: 'hi', need: true });
  render(true);

  return { update, status, destroy() { clearInterval(beat); clearInterval(resend); cancelAnimationFrame(raf); onLeaveRoom && onLeaveRoom(); } };
}
