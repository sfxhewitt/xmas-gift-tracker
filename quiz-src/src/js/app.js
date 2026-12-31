// Entry point. One address does everything:
//   …/quiz/            on a TV or computer  → the big screen (it runs the game)
//   …/quiz/#BCDF       on a phone           → join room BCDF
//   …/quiz/            on a phone           → type a room code
// The family list can be handed to the big screen once in the address
// (#tv=1&names=Sam:santa,Alex:elf). It is kept on that device and the
// address is tidied straight away, so no names are stored in this code.
import NoSleep from '../vendor/nosleep.min.cjs';
import { RoomLink, makeRoomCode, cleanCode } from './net.js';
import { GameHost } from './host.js';
import { mountTV } from './tv.js';
import { mountPhone } from './phone.js';
import { startSnow } from './fx.js';
import { unlockAudio, audioReady, music, isMuted, loadVoice, voiceMs, preloadVoice, preloadClip } from './audio.js';
import { CAST } from './avatars.js';
import { $, store, uid, cleanName, esc } from './util.js';

const app = $('#app');
const params = new URLSearchParams(location.search);
const rawHash = decodeURIComponent(location.hash.slice(1));
const hp = new URLSearchParams(rawHash.includes('=') ? rawHash : '');
const base = location.origin + location.pathname.replace(/index\.html$/, '');
const keep = params.get('broker') ? `?broker=${encodeURIComponent(params.get('broker'))}` : '';
const isTV = /AFT|SMART-?TV|Tizen|Web0S|webOS|BRAVIA|CrKey|GoogleTV|Android TV|HbbTV|Silk/i.test(navigator.userAgent);
const touch = matchMedia('(pointer: coarse)').matches;
const HOUR = 3600e3;

function parseRoster(text) {
  return String(text || '').split(',').map((part) => {
    const [name, avatar] = part.split(':');
    return { name: cleanName(name), av: CAST.includes(avatar) ? avatar : null };
  }).filter((r) => r.name).slice(0, 12);
}

function wakeLock() {
  let wake = null;
  const req = async () => {
    try {
      if (navigator.wakeLock && document.visibilityState === 'visible' && (!wake || wake.released)) wake = await navigator.wakeLock.request('screen');
    } catch {}
  };
  req();
  document.addEventListener('visibilitychange', req);
}

// ---- the big screen --------------------------------------------------------
function startTV() {
  document.body.classList.add('is-tv');
  startSnow($('#snow'), 46);
  let room = store('qz-room3');
  if (!cleanCode(room)) { room = makeRoomCode(); store('qz-room3', room); }
  const given = parseRoster(hp.get('names'));
  if (given.length) store('qz-roster', given);
  if (hp.toString()) { try { history.replaceState(null, '', location.pathname + location.search); } catch {} }
  const roster = given.length ? given : store('qz-roster') || [];
  const snap = store('qz-host3');
  const fresh = snap && snap.room === room && Date.now() - snap.at < 3 * HOUR ? snap : null;
  const reset = hp.get('reset') === '1';
  const speed = Math.max(0.2, Number(params.get('speed')) || 1);

  const joinUrl = `${base}${keep}#${room}`;
  const displayUrl = (location.host + location.pathname.replace(/index\.html$/, '')).replace(/\/$/, '');
  const tv = mountTV(app, { joinUrl, displayUrl, room });
  let link = null, lastSave = 0, saveTimer = 0;
  const save = (s) => {
    // Phase changes arrive in bursts; write at most a couple of times a second.
    clearTimeout(saveTimer);
    const write = () => { lastSave = Date.now(); store('qz-host3', s); store('qz-used', s.used); };
    if (Date.now() - lastSave > 500) write(); else saveTimer = setTimeout(write, 500);
  };
  // Pictures and music are fetched one question ahead. The clock waits for them.
  const media = new Map();
  const fetchMedia = (q) => {
    if (!q || (!q.clip && !q.pic)) return true;
    const id = q.clip || q.pic;
    if (!media.has(id)) {
      const got = (ok) => { if (ok) media.set(id, true); else media.delete(id); };
      media.set(id, false);
      if (q.clip) Promise.resolve(preloadClip(q.clip)).then(got, () => got(false));
      else { const im = new Image(); im.onload = () => got(true); im.onerror = () => got(false); im.src = `pictures/${q.pic}.jpg`; }
    }
    return media.get(id) === true;
  };
  // The clip to read out now, with the next one fetched ahead of time.
  const voiceNow = () => {
    const S = host.S, r = S.plan && S.plan[S.ri];
    if (!r) return null;
    const next = r.qs[S.qi + 1] || (S.plan[S.ri + 1] && S.plan[S.ri + 1]);
    if (next) preloadVoice(next.say);
    if (next) fetchMedia(next);
    return S.phase === 'round' ? r.say : S.phase === 'ready' && S.cur ? S.cur.q.say : null;
  };
  loadVoice();
  const host = new GameHost({
    room, roster, snapshot: fresh, used: store('qz-used') || [], speed,
    onState: (pub) => { tv.update(pub, voiceNow()); if (link) link.send(pub); },
    onSave: save,
    voiceMs,
    audio: () => audioReady() && !isMuted(),
    mediaReady: fetchMedia,
  });
  if (!fresh && roster.length) host.setRoster(roster);
  if (reset) host.reset();
  link = new RoomLink({ room, role: 'host', onMessage: (m) => host.handle(m), onStatus: (up, total) => tv.status(up, total) });
  window.__host = host;
  host.send();
  setInterval(() => host.tick(), 200);
  addEventListener('pagehide', () => store('qz-host3', host.snapshot()));

  // The TV app allows sound straight away. Browsers wait for a button press.
  unlockAudio();
  setTimeout(() => { if (audioReady()) { music(host.S.phase === 'lobby' ? 'lobby' : null); host.dirty = true; } }, 400);

  // Keep the TV awake, and switch the sound on at the first press of anything.
  wakeLock();
  const noSleep = new NoSleep();
  const firstPress = () => {
    unlockAudio();
    try { noSleep.enable().catch(() => {}); } catch {}
    try { if (isTV && document.documentElement.requestFullscreen && !document.fullscreenElement) document.documentElement.requestFullscreen().catch(() => {}); } catch {}
    setTimeout(() => { if (audioReady()) { music(host.S.phase === 'lobby' ? 'lobby' : null); host.dirty = true; } }, 150);
  };
  addEventListener('pointerdown', firstPress);
  addEventListener('keydown', (e) => {
    const first = !audioReady();
    firstPress();
    if (e.repeat) return;
    if (e.key === 'MediaPlayPause' || e.key === 'p' || e.key === 'P') host.remote('pause');
    else if ((e.key === 'Enter' || e.key === ' ') && !(first && host.S.phase === 'lobby')) host.remote('ok');
  });
}

// ---- a phone ---------------------------------------------------------------
function startPhone(room) {
  document.body.classList.add('is-phone');
  startSnow($('#snow'), 22);
  wakeLock();
  let pid = store('qz-pid');
  if (!pid) { pid = uid(14); store('qz-pid', pid); }
  const tracker = { epoch: '', seq: 0 };
  let phone = null;
  const link = new RoomLink({
    room, role: 'player',
    onMessage: (m) => {
      if (m.t !== 'state' || m.room !== room || typeof m.seq !== 'number') return;
      // Three relays deliver in any order: only ever move forwards.
      if (m.epoch !== tracker.epoch) { tracker.epoch = m.epoch; tracker.seq = m.seq; } else if (m.seq <= tracker.seq) return; else tracker.seq = m.seq;
      phone.update(m);
    },
    onStatus: (up) => { if (phone) phone.status(up); if (up) link.send({ t: 'hi', pid, need: true }); },
  });
  phone = mountPhone(app, { room, pid, send: (m) => link.send(m) });
}

// ---- a phone with no room code yet ----------------------------------------
function startChooser(note) {
  document.body.classList.add('is-phone');
  startSnow($('#snow'), 22);
  app.innerHTML = `<div class="ph"><main class="ph-main"><div class="center chooser">
    <div class="pt-logo big">QUIZMAS</div>
    ${note ? `<p class="goldtag">${esc(note)}</p>` : ''}
    <p>Scan the code on the TV with your camera, or type the four letters shown under it.</p>
    <form id="codeForm"><input id="codeIn" maxlength="4" autocomplete="off" autocapitalize="characters" spellcheck="false" placeholder="CODE" enterkeyhint="go"><button class="btn primary huge" type="submit">Join</button></form>
    <button class="btn ghost small" id="asTV">Use this screen as the big screen</button>
  </div></main></div>`;
  $('#codeForm').addEventListener('submit', (e) => {
    e.preventDefault();
    const code = cleanCode($('#codeIn').value);
    if (!code) { $('#codeIn').focus(); return; }
    location.hash = code;
    location.reload();
  });
  $('#asTV').addEventListener('click', () => { location.hash = 'tv=1'; location.reload(); });
}

addEventListener('hashchange', () => location.reload());
addEventListener('pageshow', (e) => { if (e.persisted) location.reload(); });

const code = cleanCode(rawHash.includes('=') ? hp.get('r') : rawHash);
if (code) startPhone(code);
else if (hp.get('tv') === '1' || params.has('tv') || isTV || !touch) startTV();
else {
  // A phone opened with a family list in the address keeps it, and hands it
  // to the big screen the first time it joins a room that has none.
  const given = parseRoster(hp.get('names'));
  if (given.length) {
    store('qz-roster-phone', given);
    try { history.replaceState(null, '', location.pathname + location.search); } catch {}
  }
  startChooser(given.length ? `Family list saved: ${given.map((r) => r.name).join(', ')}` : '');
}
