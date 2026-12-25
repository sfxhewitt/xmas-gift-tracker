// Room messaging over free public MQTT relays. Every device connects to all
// of them at once and sends each message through every relay that is up, so
// one relay being down, slow or blocked on someone's network doesn't matter.
// The TV holds the game; nothing is stored on any server.
import { MqttLite } from './mqtt-lite.js';

export const DEFAULT_BROKERS = [
  { name: 'shiftr', url: 'wss://public.cloud.shiftr.io', username: 'public', password: 'public' },
  { name: 'emqx', url: 'wss://broker.emqx.io:8084/mqtt' },
  { name: 'hivemq', url: 'wss://broker.hivemq.com:8884/mqtt' },
];

const PREFIX = 'quizmas-9t4v/v1';

// ?broker=ws://localhost:9001 (comma-separated) replaces the public relays,
// for local testing or if you run your own.
export function brokerList() {
  try {
    const p = new URLSearchParams(location.search).get('broker');
    if (p) {
      return p.split(',').filter(Boolean).map((raw, i) => {
        const u = new URL(raw);
        const b = { name: 'custom' + i, username: u.username ? decodeURIComponent(u.username) : undefined, password: u.password ? decodeURIComponent(u.password) : undefined };
        u.username = '';
        u.password = '';
        b.url = u.toString();
        return b;
      });
    }
  } catch {}
  return DEFAULT_BROKERS;
}

export class RoomLink {
  // role 'host' listens to players and talks to everyone; a 'player' listens
  // to the host and talks to the host.
  constructor({ room, role, onMessage, onStatus, brokers }) {
    this.room = room;
    this.role = role;
    this.onMessage = onMessage || (() => {});
    this.onStatus = onStatus || (() => {});
    this.seen = new Map();
    this.up = new Set();
    this.hostTopic = `${PREFIX}/${room}/h`;
    this.clientTopic = `${PREFIX}/${room}/c`;
    const listen = role === 'host' ? this.clientTopic : this.hostTopic;
    this.clients = (brokers || brokerList()).map((b) => {
      const c = new MqttLite(b.url, {
        username: b.username,
        password: b.password,
        onMessage: (topic, text) => this._recv(topic, text),
        onStatus: (ok) => {
          if (ok) this.up.add(b.name); else this.up.delete(b.name);
          this.onStatus(this.up.size, this.clients.length);
        },
      });
      c.subscribe(listen);
      return c;
    });
    this._wake = () => this.clients.forEach((c) => c.poke());
    window.addEventListener('online', this._wake);
    document.addEventListener('visibilitychange', this._wake);
    this.clients.forEach((c) => c.connect());
  }

  get connected() { return this.up.size > 0; }

  _recv(topic, text) {
    let msg;
    try { msg = JSON.parse(text); } catch { return; }
    if (!msg || typeof msg !== 'object') return;
    if (msg.mid) {
      if (this.seen.has(msg.mid)) return;
      this.seen.set(msg.mid, 1);
      if (this.seen.size > 600) this.seen.delete(this.seen.keys().next().value);
    }
    this.onMessage(msg);
  }

  send(obj) {
    const topic = this.role === 'host' ? this.hostTopic : this.clientTopic;
    const text = JSON.stringify({ ...obj, mid: Math.random().toString(36).slice(2, 11) });
    let sent = false;
    for (const c of this.clients) sent = c.publish(topic, text) || sent;
    return sent;
  }

  close() {
    window.removeEventListener('online', this._wake);
    document.removeEventListener('visibilitychange', this._wake);
    this.clients.forEach((c) => c.close());
  }
}

// Room codes avoid vowels (no accidental words) and look-alike letters.
const CODE_LETTERS = 'BCDFGHJKLMNPRSTVWXZ';
export function makeRoomCode() {
  let s = '';
  for (let i = 0; i < 4; i++) s += CODE_LETTERS[Math.floor(Math.random() * CODE_LETTERS.length)];
  return s;
}
export function cleanCode(s) {
  const c = String(s || '').toUpperCase().replace(/[^A-Z]/g, '');
  return c.length === 4 ? c : '';
}
