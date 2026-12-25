// Falling snow and confetti, drawn on canvases. Kept light so a Fire TV can
// manage it.
const reduced = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;

export function startSnow(canvas, count = 60) {
  if (reduced || !canvas) return;
  const g = canvas.getContext('2d');
  let w, h, dpr;
  const size = () => {
    dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    w = canvas.width = Math.floor(innerWidth * dpr);
    h = canvas.height = Math.floor(innerHeight * dpr);
  };
  size();
  addEventListener('resize', size);
  const flakes = Array.from({ length: count }, () => ({ x: Math.random(), y: Math.random(), r: Math.random() * 2 + 0.7, v: Math.random() * 0.00006 + 0.00003, p: Math.random() * 6.28, a: Math.random() * 0.45 + 0.25 }));
  let last = 0;
  const frame = (t) => {
    requestAnimationFrame(frame);
    if (t - last < 40 || document.hidden) return;
    const dt = Math.min(t - last, 120);
    last = t;
    g.clearRect(0, 0, w, h);
    g.fillStyle = '#fff';
    const unit = Math.max(w, h) / 1100;
    for (const f of flakes) {
      f.y += f.v * dt * (0.6 + f.r * 0.5);
      f.p += dt * 0.0011;
      if (f.y > 1.02) { f.y = -0.02; f.x = Math.random(); }
      g.globalAlpha = f.a;
      g.beginPath();
      g.arc((f.x + Math.sin(f.p) * 0.012) * w, f.y * h, f.r * unit * 1.5, 0, 6.283);
      g.fill();
    }
  };
  requestAnimationFrame(frame);
}

let confettiCanvas = null, pieces = [], running = false;
export function confetti(amount = 160) {
  if (reduced) return;
  if (!confettiCanvas) {
    confettiCanvas = document.createElement('canvas');
    confettiCanvas.id = 'confetti';
    document.body.appendChild(confettiCanvas);
  }
  const c = confettiCanvas, g = c.getContext('2d');
  const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
  c.width = innerWidth * dpr;
  c.height = innerHeight * dpr;
  const k = Math.max(c.width, c.height) / 1300;
  const cols = ['#ef476f', '#ffd166', '#2ec4b6', '#ffffff', '#7ae582', '#4cc9f0'];
  for (let i = 0; i < amount; i++) {
    const fromLeft = i % 2 === 0;
    pieces.push({
      x: fromLeft ? 0 : c.width, y: c.height * 0.8,
      vx: (fromLeft ? 1 : -1) * (Math.random() * 16 + 6) * k, vy: -(Math.random() * 24 + 14) * k,
      w: (Math.random() * 9 + 7) * k, h: (Math.random() * 6 + 5) * k,
      r: Math.random() * 6.28, vr: (Math.random() - 0.5) * 0.4, c: cols[i % cols.length], life: 0,
    });
  }
  if (running) return;
  running = true;
  let last = performance.now();
  const frame = (t) => {
    const dt = Math.min((t - last) / 16.67, 3);
    last = t;
    g.clearRect(0, 0, c.width, c.height);
    pieces = pieces.filter((p) => p.y < c.height + 40 && p.life < 420);
    for (const p of pieces) {
      p.life += dt;
      p.vy += 0.5 * k * dt;
      p.vx *= 0.985;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.r += p.vr * dt;
      g.save();
      g.translate(p.x, p.y);
      g.rotate(p.r);
      g.fillStyle = p.c;
      g.fillRect(-p.w / 2, -p.h / 2, p.w, p.h * Math.abs(Math.cos(p.r * 2)));
      g.restore();
    }
    if (pieces.length) requestAnimationFrame(frame);
    else { running = false; g.clearRect(0, 0, c.width, c.height); }
  };
  requestAnimationFrame(frame);
}

// Count a number up on screen.
export function countUp(el, from, to, ms = 1200, fmt = (n) => n) {
  if (!el) return;
  if (reduced || from === to) { el.textContent = fmt(to); return; }
  const t0 = performance.now();
  const step = (t) => {
    if (!el.isConnected) return;
    const k = Math.min(1, (t - t0) / ms), e = 1 - (1 - k) ** 3;
    el.textContent = fmt(Math.round(from + (to - from) * e));
    if (k < 1) requestAnimationFrame(step);
  };
  requestAnimationFrame(step);
}
