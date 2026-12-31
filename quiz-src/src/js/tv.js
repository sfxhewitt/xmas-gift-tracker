// The big screen. It only draws what the game engine tells it; every size is
// relative to the screen so it looks the same at 960×540 (how a Fire TV's
// browser sees a 1080p telly) as on a 4K set.
import qrcode from '../vendor/qrcode.js';
import { esc, $, $$, fmt, ordinal, playerKey, COLOURS } from './util.js';
import { avatarSvg } from './avatars.js';
import { emojiHtml } from './emoji.js';
import { sfx, music, audioReady, playVoice, stopVoice, playClip, stopClip } from './audio.js';
import { confetti, countUp } from './fx.js';
import { LENGTHS, planSize } from './questions.js';

export function qrSvg(text) {
  const qr = qrcode(0, 'M');
  qr.addData(text);
  qr.make();
  const n = qr.getModuleCount();
  let d = '';
  for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) if (qr.isDark(r, c)) d += `M${c},${r}h1v1h-1z`;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="-2 -2 ${n + 4} ${n + 4}" shape-rendering="crispEdges"><rect x="-2" y="-2" width="${n + 4}" height="${n + 4}" fill="#fff"/><path d="${d}" fill="#0b1d2a"/></svg>`;
}

// One shape per answer, so nobody has to rely on colour alone.
const SHAPES = [
  '<svg viewBox="0 0 24 24"><path d="M12 3l10 18H2z"/></svg>',
  '<svg viewBox="0 0 24 24"><path d="M12 1l10 11-10 11L2 12z"/></svg>',
  '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="10"/></svg>',
  '<svg viewBox="0 0 24 24"><rect x="3" y="3" width="18" height="18" rx="2"/></svg>',
];
export const shapeSvg = (i) => SHAPES[i % SHAPES.length];
const TICK = '<svg viewBox="0 0 24 24"><path d="M4 12.500l5.500 5.500L20 6.500" fill="none" stroke="currentColor" stroke-width="3.600" stroke-linecap="round" stroke-linejoin="round"/></svg>';
const CROSS = '<svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6L6 18" fill="none" stroke="currentColor" stroke-width="3.600" stroke-linecap="round"/></svg>';

export const av = (p, cls = '') => `<span class="av ${cls}" style="--c:${COLOURS[p.c % COLOURS.length]}">${avatarSvg(p.av)}</span>`;
const sizeClass = (len, steps) => 's' + steps.findIndex((n) => len <= n);
const plural = (n, w) => `${n} ${w}${n === 1 ? '' : 's'}`;

export function mountTV(root, { joinUrl, displayUrl, room }) {
  let say = null, S = null, scene = '', sub = '', raf = 0, lastSec = -1, stripSig = '', seatSig = '', timers = [];
  let net = { up: 0, total: 0 }, opened = false;
  const later = (fn, ms) => { const id = setTimeout(fn, ms); timers.push(id); return id; };
  const clearLater = () => { timers.forEach(clearTimeout); timers = []; };
  const byKey = (k) => S.players.find((p) => p.k === k);
  const qr = qrSvg(joinUrl);

  root.innerHTML = `<div class="tv"><div id="stage"></div>
    <div class="pausebar" id="pausebar" hidden>${emojiHtml('⏸️')}<b>Paused</b><span>The quizmaster can carry on from their phone</span></div>
    <div class="netpill" id="netpill"></div><div id="floats"></div></div>`;
  const stage = $('#stage', root);

  function sceneKey(s) {
    if (s.phase === 'lobby') return 'lobby' + s.gameNo;
    if (s.phase === 'round') return `round${s.gameNo}-${s.round.i}`;
    if (s.phase === 'scores') return `scores${s.gameNo}-${s.round.i}`;
    if (s.phase === 'final') return 'final' + s.gameNo;
    return `q${s.gameNo}-${s.qn}`;
  }

  function update(s, clip) {
    S = s;
    say = clip;
    const key = sceneKey(s);
    if (key !== scene) {
      scene = key;
      sub = '';
      stripSig = seatSig = '';
      clearLater();
      stopVoice();
      stopClip();
      build(s);
    }
    patch(s);
    $('#pausebar', root).hidden = !s.paused;
    for (const e of s.ev || []) onEvent(e);
    if (!raf) raf = requestAnimationFrame(frame);
  }

  function status(up, total) {
    net = { up, total };
    const el = $('#netpill', root);
    el.className = 'netpill ' + (up ? 'ok' : 'bad');
    el.textContent = up ? '' : 'No connection. Check the Wi-Fi on this TV.';
  }

  function onEvent(e) {
    if (e.e === 'join') sfx.join();
    else if (e.e === 'lock') { if (e.j) sfx.joker(); else sfx.lock(); } else if (e.e === 'emo') floatEmoji(e);
  }

  function floatEmoji(e) {
    const p = byKey(e.k);
    if (!p) return;
    const el = document.createElement('div');
    el.className = 'float';
    el.style.left = 6 + Math.random() * 84 + '%';
    el.innerHTML = `${emojiHtml(e.x)}${av(p, 'xs')}`;
    const box = $('#floats', root);
    if (box.children.length > 24) box.firstChild.remove();
    box.appendChild(el);
    sfx.pop();
    setTimeout(() => el.remove(), 3600);
  }

  // ---- build a scene from scratch -------------------------------------
  function build(s) {
    if (s.phase === 'lobby') return buildLobby(s);
    if (s.phase === 'round') return buildRound(s);
    if (s.phase === 'scores') return buildScores(s);
    if (s.phase === 'final') return buildFinal(s);
    buildQuestion(s);
  }

  function patch(s) {
    if (s.phase === 'lobby') return patchLobby(s);
    if (s.phase === 'ready' || s.phase === 'question' || s.phase === 'reveal') patchQuestion(s);
  }

  // ---- lobby -----------------------------------------------------------
  function buildLobby() {
    music('lobby');
    stage.innerHTML = `<section class="scene lobby">
      <header class="logo"><div class="logo-word">${'QUIZMAS'.split('').map((ch, i) => `<span style="--i:${i}">${ch}</span>`).join('')}</div><div class="logo-tag">The big family quiz</div><span class="grow"></span><span id="soundHint"></span></header>
      <div class="lobby-main">
        <div class="seats" id="seats"></div>
        <aside class="joincard">
          <div class="join-title">${emojiHtml('📱')} Scan to play</div>
          <div class="qr">${qr}</div>
          <div class="join-alt">No camera? Go to <b class="url">${esc(displayUrl)}</b><br>and type the code <b class="code">${esc(room)}</b></div>
        </aside>
      </div>
      <footer class="lobby-foot" id="lobbyFoot"></footer>
    </section>`;
  }

  function patchLobby(s) {
    const joined = new Map(s.players.map((p) => [p.k, p]));
    const seats = s.roster.map((r) => joined.get(playerKey(r.name)) || { off: true, n: r.name, av: r.av, c: 0, k: playerKey(r.name) });
    for (const p of s.players) if (!s.roster.some((r) => playerKey(r.name) === p.k)) seats.push(p);
    const sig = seats.map((p) => `${p.k}:${p.off ? 0 : 1}:${p.av}:${p.on ? 1 : 0}`).join('|') + s.qm;
    if (sig !== seatSig) {
      const before = new Set($$('.seat.on', root).map((el) => el.dataset.k));
      seatSig = sig;
      const n = seats.length;
      const box = $('#seats', root);
      box.className = 'seats ' + (n <= 6 ? 'c3' : n <= 8 ? 'c4' : 'c4 small');
      box.innerHTML = n ? seats.map((p) => p.off
        ? `<div class="seat off" data-k="${esc(p.k)}"><span class="av">${avatarSvg(p.av)}</span><b>${esc(p.n)}</b><i>scan to join</i></div>`
        : `<div class="seat on ${before.has(p.k) ? '' : 'pop'} ${p.on ? '' : 'away'}" data-k="${esc(p.k)}">${av(p)}${p.k === s.qm ? `<span class="crown" title="Quizmaster">${emojiHtml('👑')}</span>` : ''}<b>${esc(p.n)}</b><i>${p.on ? 'ready' : 'phone asleep'}</i></div>`).join('')
        : `<div class="seats-empty">${emojiHtml('🎅')}<p>Grab your phone and scan the code.<br>First one in is the Quizmaster.</p></div>`;
    }
    const qm = byKey(s.qm), len = LENGTHS[s.set.len] || LENGTHS.std;
    const hint = audioReady() ? '' : `<span class="soundhint">${emojiHtml('🔇')} Press OK for sound</span>`;
    const hintEl = $('#soundHint', root);
    if (hintEl.dataset.on !== String(!hint)) { hintEl.dataset.on = String(!hint); hintEl.innerHTML = hint; }
    $('#lobbyFoot', root).innerHTML = (qm
      ? `<span><b>${esc(qm.n)}</b> is Quizmaster: press <b>Start</b> on your phone when everyone’s in</span>`
      : s.roster.length ? `<span>Waiting for <b>${esc(s.roster[0].n || s.roster[0].name)}</b>, the Quizmaster</span>`
      : `<span>Waiting for the first player. Whoever joins first is Quizmaster.</span>`) + `<span class="grow"></span><span class="chip">${esc(len.label)} game · ${planSize(s.set.len)} questions · about ${len.mins} min</span>`;
  }

  // ---- round intro -----------------------------------------------------
  function buildRound(s) {
    const r = s.round;
    music('lobby');
    sfx.round();
    later(() => playVoice(say), 900);
    stage.innerHTML = `<section class="scene round ${r.dbl ? 'dbl' : ''}">
      <div class="round-no">Round ${r.i + 1} <i>of ${r.of}</i></div>
      <div class="round-ico">${emojiHtml(r.icon)}</div>
      <h1 class="round-title">${esc(r.title)}</h1>
      <p class="round-blurb">${esc(r.blurb)}</p>
      <div class="round-chips"><span class="chip">${plural(r.n, 'question')}</span><span class="chip">${r.secs} seconds each</span>${r.dbl ? '<span class="chip gold">Double points</span>' : ''}</div>
      <div class="sweep"><i style="animation-duration:${Math.max(500, s.pe - s.ps)}ms"></i></div>
    </section>`;
  }

  // ---- question --------------------------------------------------------
  function buildQuestion(s) {
    const q = s.q, r = s.round;
    stage.innerHTML = `<section class="scene q t-${q.type} ${q.pic ? 'haspic' : ''} ${r.dbl ? 'dbl' : ''}">
      <header class="qtop">
        <span class="chip">${emojiHtml(r.icon)} ${esc(r.title)}</span>
        ${q.cat && q.cat !== r.title && ['gk', 'finale'].includes(r.key) ? `<span class="chip soft">${esc(q.cat)}</span>` : ''}
        ${r.dbl ? '<span class="chip gold">Double points</span>' : ''}
        <span class="grow"></span>
        <span class="qcount">Question <b>${s.qn}</b> of ${s.total}</span>
        <div class="timer" id="timer"><svg viewBox="0 0 44 44"><circle class="trk" cx="22" cy="22" r="19"/><circle class="arc" id="tarc" cx="22" cy="22" r="19" pathLength="100"/></svg><b id="tnum"></b></div>
      </header>
      <div class="qmain">
        ${q.pic ? `<div class="picbox"><img src="pictures/${esc(q.pic)}.jpg" alt="" style="transform-origin:${esc(q.at)}"></div>` : ''}
        ${q.clip ? `<div class="listen"><i></i><i></i><i></i><i></i><i></i><i></i><i></i></div>` : ''}
        ${q.emoji ? `<div class="qemoji ${q.big ? 'big' : ''}">${emojiHtml(q.emoji)}</div>` : ''}
        ${q.quote ? `<div class="qquote ${q.quote.length > 45 ? 'long' : ''}">“${esc(q.quote)}”</div>` : ''}${q.tiles ? `<div class="tiles ${q.tiles.length > 11 ? 'many' : ''}">${q.tiles.split('').map((ch) => (ch === ' ' ? '<i></i>' : `<span>${esc(ch)}</span>`)).join('')}</div>` : ''}
        <h1 class="qtext ${sizeClass(q.text.length, [50, 85, 125, 999])}">${esc(q.text)}</h1>
      </div>
      <div class="ansbar" id="ansbar"></div>
      <div class="qopts" id="qopts"></div>
      <div class="fact" id="fact"></div>
      <footer class="strip" id="strip"></footer>
    </section>`;
  }

  function patchQuestion(s) {
    if (sub !== s.phase) {
      sub = s.phase;
      opened = false;
      if (s.phase === 'ready') showReady(s);
      else if (s.phase === 'question') showWaiting(s);
      else {
        showOptions(s);
        showReveal(s);
      }
    }
    if (s.phase === 'question' && !s.hold && !opened) { opened = true; startClock(s); }
    const wait = $('.asknow', root);
    if (wait) wait.classList.toggle('hold', !!s.hold);
    renderStrip(s);
  }

  function showReady(s) {
    music(s.q.clip ? null : 'think');
    playVoice(say);
    $('#qopts', root).innerHTML = `<div class="getready"><span>Get ready…</span><div class="sweep"><i style="animation-duration:${Math.max(500, s.pe - Date.now())}ms"></i></div></div>`;
  }

  // While people are answering, the choices are on the phones only.
  function showWaiting(s) {
    const what = { num: 'Type your best guess on your phone. <b>Closest wins.</b>', vote: 'Vote on your phone' }[s.q.type] || 'Answer on your phone';
    $('.scene.q', root).classList.add('asking');
    $('#qopts', root).innerHTML = `<div class="asknow">${emojiHtml('📱')}<div><p>${what}</p><span id="lockedIn"></span></div></div>`;
  }

  // Once every phone has its buttons up.
  function startClock(s) {
    sfx.open();
    if (s.q.clip) { music(null); playClip(s.q.clip); $('.listen', root).classList.add('on'); } else music('think');
    // The picture pulls back over most of the time allowed. A TV that joins
    // part-way through picks it up from where it should be.
    const img = $('.picbox img', root);
    if (img) { img.style.animation = `pullback ${s.q.dur * 0.88}ms linear both`; img.style.animationDelay = `${Math.min(0, s.ps - Date.now())}ms`; }
  }

  function showOptions(s) {
    const q = s.q, box = $('#qopts', root);
    $('.scene.q', root).classList.remove('asking');
    if (q.type === 'mc' || q.type === 'tf') {
      const longest = Math.max(...q.opts.map((o) => o.length));
      box.innerHTML = `<div class="opts n${q.opts.length} ${sizeClass(longest, [14, 24, 99])}">${q.opts.map((o, i) => `<div class="opt o${q.type === 'tf' ? (i ? 0 : 3) : i}" data-i="${i}" style="--d:${i * 90}ms"><span class="shape">${q.type === 'tf' ? (i ? CROSS : TICK) : shapeSvg(i)}</span><span class="otext">${esc(o)}</span><span class="pickers"></span></div>`).join('')}</div>`;
    } else if (q.type === 'vote') {
      const cands = q.opts.map(byKey).filter(Boolean);
      box.innerHTML = `<div class="cands ${cands.length > 8 ? 'tiny' : cands.length > 6 ? 'small' : ''}">${cands.map((p, i) => `<div class="cand" data-k="${esc(p.k)}" style="--d:${i * 70}ms">${av(p)}<b>${esc(p.n)}</b><div class="vbar"><i></i></div><div class="voters"></div></div>`).join('')}</div>`;
    }
  }

  function showReveal(s) {
    const q = s.q, rv = s.rv, box = $('#qopts', root);
    music(null);
    stopVoice();
    const pic = $('.picbox img', root);
    if (pic) pic.style.animation = 'none';
    const anyRight = Object.values(rv.ok).some(Boolean);
    if (rv.type === 'mc' || rv.type === 'tf') {
      $$('.opt', box).forEach((el) => {
        const i = +el.dataset.i;
        el.classList.add(i === rv.correct ? 'right' : 'dim');
        const who = s.players.filter((p) => rv.picks[p.k] === i);
        $('.pickers', el).innerHTML = who.map((p) => av(p, 'xs')).join('');
      });
      if (anyRight) sfx.reveal(); else sfx.nobody();
    } else if (rv.type === 'num') {
      const rows = s.players.filter((p) => p.k in rv.picks).sort((a, b) => rv.place[a.k] - rv.place[b.k]);
      box.innerHTML = `<div class="numrev">
        <div class="numans"><span>The answer</span><b id="numans">0</b><i>${esc(rv.unit)}</i></div>
        <div class="guesses ${rows.length > 8 ? 'three' : rows.length > 3 ? 'two' : ''}">${rows.map((p, i) => {
          const off = Math.abs(rv.picks[p.k] - rv.correct);
          return `<div class="guess ${rv.place[p.k] === 1 ? 'best' : ''}" style="--d:${900 + i * 160}ms">${av(p, 'sm')}<b>${esc(p.n)}</b><span class="gval">${fmt(rv.picks[p.k])}</span><span class="goff">${off === 0 ? 'Spot on!' : fmt(off) + ' out'}</span><span class="gpts">+${fmt(rv.pts[p.k] || 0)}</span></div>`;
        }).join('') || '<div class="nobody">Nobody had a guess!</div>'}</div></div>`;
      countUp($('#numans', root), 0, rv.correct, 900, (n) => (rv.unit ? fmt(n) : String(n)));
      sfx.reveal();
    } else {
      const top = Math.max(1, ...Object.values(rv.tally));
      $$('.cand', box).forEach((el) => {
        const k = el.dataset.k, n = rv.tally[k] || 0;
        el.classList.add(n && rv.win.includes(k) && !rv.split ? 'win' : n ? 'some' : 'none');
        $('.vbar i', el).style.width = (n / top) * 100 + '%';
        $('.voters', el).innerHTML = s.players.filter((p) => rv.picks[p.k] === k).map((p) => av(p, 'xs')).join('') + (n ? `<span class="vn">${n}</span>` : '');
      });
      sfx.reveal();
    }
    // The answer in big green letters, on every kind of question.
    const said = rv.type === 'num' ? `${rv.unit ? fmt(rv.correct) : rv.correct} ${rv.unit}` : rv.type === 'vote' ? (rv.split ? 'Nobody could agree' : rv.win.map((k) => byKey(k)?.n).filter(Boolean).join(' and ') || 'Nobody voted') : q.opts[rv.correct];
    const bar = $('#ansbar', root);
    bar.innerHTML = `<span class="ans-tick">${TICK}</span><i>${rv.type === 'vote' ? 'The family says' : 'The answer is'}</i><b>${esc(said)}</b>`;
    bar.classList.add('show');
    $('.scene.q', root).classList.add('told');
    const fact = $('#fact', root);
    let line = '';
    if (rv.type === 'vote') {
      const names = rv.win.map((k) => byKey(k)?.n).filter(Boolean);
      line = !names.length ? 'Nobody voted!' : rv.split ? 'No agreement at all, so everyone who voted gets a share.' : `The family has spoken: <b>${names.map(esc).join(' and ')}</b>.`;
    } else {
      const fast = rv.fastest && byKey(rv.fastest);
      const bits = [];
      if ((rv.type === 'mc' || rv.type === 'tf') && !anyRight) bits.push('Nobody got that one.');
      if (rv.fact) bits.push(esc(rv.fact));
      if (rv.credit) bits.push(`<small>${esc(rv.credit)}</small>`);
      if (fast && s.players.length > 1) bits.push(`Fastest finger: <b>${esc(fast.n)}</b>`);
      line = bits.join(' <span class="sep">·</span> ');
    }
    fact.innerHTML = line;
    fact.classList.toggle('show', !!line);
  }

  function renderStrip(s) {
    const li = $('#lockedIn', root);
    if (li) li.textContent = `${(s.ans || []).length} of ${s.players.length} locked in`;
    const rv = s.phase === 'reveal' ? s.rv : null, ans = new Set(s.ans || []), jok = new Set(s.jok || []);
    const sig = s.phase + '|' + s.players.map((p) => `${p.k}${ans.has(p.k) ? 'a' : ''}${jok.has(p.k) ? 'j' : ''}${p.on ? '' : 'x'}${p.s}`).join(',');
    if (sig === stripSig) return;
    stripSig = sig;
    const el = $('#strip', root);
    if (!el) return;
    el.className = 'strip ' + (s.players.length > 8 ? 'mini' : s.players.length > 6 ? 'tight' : '');
    el.innerHTML = s.players.map((p) => {
      let cls = p.on ? '' : ' away', badge = '', gain = '';
      if (rv) {
        const pts = rv.pts[p.k];
        if (p.k in rv.picks) { cls += rv.ok[p.k] ? ' ok' : ' no'; if (pts) gain = `<span class="gain">+${fmt(pts)}</span>`; } else cls += ' none';
        if (rv.strk && rv.strk[p.k]) badge = `<span class="badge fire">${emojiHtml('🔥')}${rv.strk[p.k]}</span>`;
      } else if (ans.has(p.k)) { cls += ' ans'; badge = `<span class="badge tick">${TICK}</span>`; }
      if (jok.has(p.k)) badge += `<span class="badge jk">${emojiHtml('🃏')}</span>`;
      return `<div class="pl${cls}">${av(p, 'sm')}${badge}<span class="pinfo"><span class="pn">${esc(p.n)}</span><span class="ps">${fmt(p.s)}</span></span>${gain}</div>`;
    }).join('');
  }

  // ---- scoreboard ------------------------------------------------------
  function buildScores(s) {
    music('lobby');
    sfx.drumroll(1.2);
    const rows = s.board.map((r, i) => ({ ...r, i, p: byKey(r.k) })).filter((r) => r.p);
    const n = rows.length;
    // Start in the order they were in before, then shuffle into the new one.
    const hadOrder = rows.some((r) => r.pr);
    const start = [...rows].sort((a, b) => (hadOrder ? (a.pr || 99) - (b.pr || 99) || a.i - b.i : a.i - b.i));
    stage.innerHTML = `<section class="scene scores">
      <h1 class="sc-title">Scores after ${emojiHtml(s.round.icon)} ${esc(s.round.title)}</h1>
      <div class="board n${Math.min(n, 12)}" id="board" style="--n:${n}">${rows.map((r) => {
        const move = r.pr ? r.pr - r.r : 0;
        return `<div class="row ${r.r === 1 ? 'lead' : ''}" data-k="${esc(r.k)}" style="--i:${start.indexOf(r)}"><span class="rk">${ordinal(r.r)}</span>${av(r.p, 'md')}<b class="rn">${esc(r.p.n)}</b>${r.p.st >= 3 ? `<span class="rfire">${emojiHtml('🔥')}${r.p.st}</span>` : ''}<span class="rmove ${move > 0 ? 'up' : move < 0 ? 'down' : ''}">${move > 0 ? '▲' + move : move < 0 ? '▼' + -move : ''}</span><span class="rd">${r.d ? '+' + fmt(r.d) : ''}</span><span class="rs" data-from="${r.s - r.d}" data-to="${r.s}">${fmt(r.s - r.d)}</span></div>`;
      }).join('')}</div>
      <div class="sc-next">${s.next ? `Up next: ${emojiHtml(s.next.icon)} <b>${esc(s.next.title)}</b>` : ''}</div>
    </section>`;
    later(() => {
      sfx.climb();
      $$('.row', root).forEach((el) => {
        const r = rows.find((x) => x.k === el.dataset.k);
        el.style.setProperty('--i', r.i);
        el.classList.add('moved');
        const sc = $('.rs', el);
        countUp(sc, +sc.dataset.from, +sc.dataset.to, 1300, fmt);
      });
    }, 1300);
  }

  // ---- podium ----------------------------------------------------------
  function buildFinal(s) {
    music(null);
    const rows = s.board.map((r) => ({ ...r, p: byKey(r.k) })).filter((r) => r.p);
    const top = rows.slice(0, 3), rest = rows.slice(3);
    const winners = rows.filter((r) => r.r === 1).map((r) => r.p.n);
    const spot = (r, place) => (r ? `<div class="pod p${place}"><div class="pod-who">${place === 1 ? `<span class="pod-crown">${emojiHtml('👑')}</span>` : ''}${av(r.p, 'xl')}<b>${esc(r.p.n)}</b><i>${fmt(r.s)}</i></div><div class="pod-block"><span>${emojiHtml(['🥇', '🥈', '🥉'][place - 1])}</span></div></div>` : `<div class="pod p${place} empty"></div>`);
    stage.innerHTML = `<section class="scene final">
      <h1 class="f-title" id="ftitle">And the winner is…</h1>
      <div class="podium">${spot(top[1], 2)}${spot(top[0], 1)}${spot(top[2], 3)}</div>
      <div class="f-rest">${rest.map((r) => `<span class="restrow">${ordinal(r.r)} ${av(r.p, 'xs')} <b>${esc(r.p.n)}</b> ${fmt(r.s)}</span>`).join('')}</div>
      <div class="awards">${(s.awards || []).map((a, i) => { const p = byKey(a.k); return p ? `<div class="award" style="--d:${i * 350}ms">${av(p, 'sm')}<div><b>${esc(a.t)}: ${esc(p.n)}</b><i>${esc(a.d)}</i></div></div>` : ''; }).join('')}</div>
      <footer class="f-foot">Quizmaster: tap <b>Play again</b> on your phone</footer>
    </section>`;
    const sec = $('.final', root);
    sfx.drumroll(4.6);
    later(() => { sec.classList.add('show3'); sfx.place(); }, 1400);
    later(() => { sec.classList.add('show2'); sfx.place(); }, 3000);
    later(() => {
      sec.classList.add('show1');
      $('#ftitle', root).innerHTML = winners.length > 1 ? `It’s a tie! ${winners.map(esc).join(' and ')}` : `${esc(winners[0] || 'Nobody')} wins Quizmas!`;
      sfx.fanfare();
      confetti(220);
    }, 4700);
    later(() => confetti(160), 6200);
    later(() => music('winner'), 5900);
    later(() => sec.classList.add('showrest'), 7200);
  }

  // ---- the clock -------------------------------------------------------
  function frame() {
    raf = requestAnimationFrame(frame);
    if (!S) return;
    const timer = $('#timer', root);
    if (!timer) return;
    const live = S.phase === 'question';
    timer.classList.toggle('on', live);
    if (!live) { lastSec = -1; return; }
    const left = S.hold ? S.q.dur : S.late ? 0 : Math.max(0, S.paused ? S.left : S.pe - Date.now());
    const frac = S.q.dur ? Math.min(1, left / S.q.dur) : 0;
    $('#tarc', root).style.strokeDashoffset = String(100 - frac * 100);
    const sec = Math.ceil(left / 1000);
    if (sec !== lastSec) {
      $('#tnum', root).textContent = String(sec);
      timer.classList.toggle('hurry', sec <= 5);
      if (lastSec !== -1 && !S.paused) { if (sec === 0) sfx.timeup(); else if (sec <= 5) sfx.tick(true); }
      lastSec = sec;
    }
  }

  return { update, status };
}
