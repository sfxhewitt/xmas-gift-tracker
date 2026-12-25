// A tiny MQTT 3.1.1 client over WebSocket. QoS 0 only, which is all the game
// needs: the host re-sends full state every couple of seconds, and players
// re-send their answer until the host's state shows it arrived.

const enc = new TextEncoder();
const dec = new TextDecoder();

function lenPrefixed(s) {
  const b = enc.encode(s);
  const out = new Uint8Array(2 + b.length);
  out[0] = b.length >> 8;
  out[1] = b.length & 255;
  out.set(b, 2);
  return out;
}

function concat(parts) {
  let n = 0;
  for (const p of parts) n += p.length;
  const out = new Uint8Array(n);
  let o = 0;
  for (const p of parts) { out.set(p, o); o += p.length; }
  return out;
}

function packet(type, flags, body) {
  const hdr = [(type << 4) | flags];
  let len = body.length;
  do {
    let byte = len % 128;
    len = Math.floor(len / 128);
    if (len > 0) byte |= 128;
    hdr.push(byte);
  } while (len > 0);
  return concat([new Uint8Array(hdr), body]);
}

export class MqttLite {
  constructor(url, opts = {}) {
    this.url = url;
    this.username = opts.username;
    this.password = opts.password;
    this.clientId = opts.clientId || 'p' + Math.random().toString(36).slice(2, 12);
    this.keepalive = opts.keepalive || 30;
    this.onMessage = opts.onMessage || (() => {});
    this.onStatus = opts.onStatus || (() => {});
    this.topics = new Set();
    this.connected = false;
    this.closed = false;
    this.ws = null;
    this.buf = new Uint8Array(0);
    this.pid = 1;
    this.retry = 0;
    this.timers = {};
  }

  connect() {
    if (this.closed) return;
    clearTimeout(this.timers.reconnect);
    try {
      this.ws = new WebSocket(this.url, ['mqtt']);
    } catch (e) {
      this._scheduleReconnect();
      return;
    }
    const ws = this.ws;
    ws.binaryType = 'arraybuffer';
    this.buf = new Uint8Array(0);
    this.timers.connTimeout = setTimeout(() => { if (!this.connected) this._drop(ws); }, 9000);
    ws.onopen = () => {
      if (ws !== this.ws) return;
      let flags = 0x02; // clean session
      const payload = [lenPrefixed(this.clientId)];
      if (this.username != null) { flags |= 0x80; payload.push(lenPrefixed(this.username)); }
      if (this.password != null) { flags |= 0x40; payload.push(lenPrefixed(this.password)); }
      const vh = concat([lenPrefixed('MQTT'), new Uint8Array([4, flags, this.keepalive >> 8, this.keepalive & 255])]);
      this._send(packet(1, 0, concat([vh, ...payload])));
    };
    ws.onmessage = (e) => {
      if (ws !== this.ws) return;
      const chunk = new Uint8Array(e.data);
      this.buf = this.buf.length ? concat([this.buf, chunk]) : chunk;
      this._parse();
    };
    ws.onclose = () => { if (ws === this.ws) this._lost(); };
    ws.onerror = () => {};
  }

  _parse() {
    for (;;) {
      const b = this.buf;
      if (b.length < 2) return;
      let mult = 1, len = 0, i = 1, byte;
      do {
        if (i >= b.length) return;
        byte = b[i++];
        len += (byte & 127) * mult;
        mult *= 128;
        if (i > 5) { this._drop(this.ws); return; }
      } while (byte & 128);
      if (b.length < i + len) return;
      const type = b[0] >> 4;
      const flags = b[0] & 15;
      const body = b.subarray(i, i + len);
      this.buf = b.subarray(i + len);
      this._handle(type, flags, body);
    }
  }

  _handle(type, flags, body) {
    if (type === 2) { // CONNACK
      if (body[1] !== 0) { this.closed = this.closed || body[1] === 4 || body[1] === 5; this._drop(this.ws); return; }
      clearTimeout(this.timers.connTimeout);
      this.connected = true;
      this.retry = 0;
      for (const t of this.topics) this._sendSubscribe(t);
      this._startPing();
      this.onStatus(true);
    } else if (type === 3) { // PUBLISH
      const tlen = (body[0] << 8) | body[1];
      const topic = dec.decode(body.subarray(2, 2 + tlen));
      let o = 2 + tlen;
      if ((flags >> 1) & 3) o += 2; // packet id for QoS > 0
      let text;
      try { text = dec.decode(body.subarray(o)); } catch { return; }
      try { this.onMessage(topic, text); } catch (e) { console.error(e); }
    } else if (type === 13) { // PINGRESP
      this.lastPong = Date.now();
    }
  }

  _startPing() {
    clearInterval(this.timers.ping);
    this.lastPong = Date.now();
    const every = Math.max(5, Math.floor(this.keepalive / 2)) * 1000;
    this.timers.ping = setInterval(() => {
      if (!this.connected) return;
      if (Date.now() - this.lastPong > every * 2 + 5000) { this._drop(this.ws); return; }
      this._send(new Uint8Array([0xc0, 0]));
    }, every);
  }

  _sendSubscribe(topic) {
    const id = this.pid = (this.pid % 65000) + 1;
    this._send(packet(8, 2, concat([new Uint8Array([id >> 8, id & 255]), lenPrefixed(topic), new Uint8Array([0])])));
  }

  _send(bytes) {
    const ws = this.ws;
    if (!ws || ws.readyState !== 1) return false;
    try { ws.send(bytes); return true; } catch { return false; }
  }

  _drop(ws) {
    if (!ws) return;
    try { ws.close(); } catch {}
    if (ws === this.ws) this._lost();
  }

  _lost() {
    const was = this.connected;
    this.connected = false;
    this.ws = null;
    clearInterval(this.timers.ping);
    clearTimeout(this.timers.connTimeout);
    if (was) this.onStatus(false);
    this._scheduleReconnect();
  }

  _scheduleReconnect() {
    if (this.closed) return;
    clearTimeout(this.timers.reconnect);
    const delay = Math.min(10000, 800 * 2 ** this.retry++) + Math.random() * 400;
    this.timers.reconnect = setTimeout(() => this.connect(), delay);
  }

  // Reconnect straight away (e.g. when a phone wakes up or comes back online).
  poke() {
    if (this.closed || this.connected) return;
    if (this.ws && this.ws.readyState === 0) return;
    this.retry = 0;
    this.connect();
  }

  subscribe(topic) {
    this.topics.add(topic);
    if (this.connected) this._sendSubscribe(topic);
  }

  publish(topic, text) {
    if (!this.connected) return false;
    return this._send(packet(3, 0, concat([lenPrefixed(topic), enc.encode(text)])));
  }

  close() {
    this.closed = true;
    clearTimeout(this.timers.reconnect);
    clearInterval(this.timers.ping);
    if (this.connected) this._send(new Uint8Array([0xe0, 0]));
    const ws = this.ws;
    this.ws = null;
    this.connected = false;
    try { ws && ws.close(); } catch {}
  }
}
