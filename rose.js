// Maurer roses: walk along r = sin(n·θ) in steps of d degrees and join the points.
const DEG = Math.PI / 180, TAU = 2 * Math.PI;
const GOLD = '#f2a93b', PALE = '#f5be55';
const still = matchMedia('(prefers-reduced-motion: reduce)').matches;

function trace(g, n, d, R, { steps = 360, half = false, off = 0, squash = 1, radius } = {}) {
  g.beginPath();
  for (let j = 0; j <= steps; j++) {
    const t = ((half ? j / 2 : j) * d + off) * DEG, s = Math.sin(n * t), r = radius ? radius(s) : s * R;
    g[j ? 'lineTo' : 'moveTo'](r * Math.cos(t), r * Math.sin(t) * squash);
  }
}
const line = (g, color, width, alpha) => { g.strokeStyle = color; g.lineWidth = width; g.globalAlpha = alpha; g.stroke(); };

function petals(g, n, R, from, to, steps) {
  g.beginPath();
  for (let j = 0; j <= steps; j++) {
    const t = from + ((to - from) * j) / steps, r = Math.sin(n * t) * R;
    g[j ? 'lineTo' : 'moveTo'](r * Math.cos(t), r * Math.sin(t));
  }
}

const HALO = { steps: 720, half: true };
const dense = R => (R < 60 ? 0.38 : 0.5); // 1,440 lines in a small circle turn solid otherwise
const EMBLEMS = {
  'the-halo'(g, R) {
    for (const off of [0, 1]) { trace(g, 99.076524, 99.07273, R, { ...HALO, off }); line(g, off ? PALE : GOLD, 0.5, dense(R)); }
  },
  'hidden-layers'(g, R) {
    for (let l = 4; l >= 0; l--) {
      const hidden = l > 0 && l < 4;
      g.save(); g.translate(0, R * (0.62 - l * 0.32));
      trace(g, 99.076524 + l * 0.0009, 99.07273, R * (0.95 - l * 0.12), { ...HALO, off: l * 3, squash: 0.34 });
      line(g, hidden ? '#8fa8dc' : GOLD, 0.5, dense(R) * (hidden ? 0.7 : 1.3)); g.restore();
    }
  },
  'mixture-of-experts'(g, R) {
    trace(g, 8, 71, R); line(g, '#a9b4e6', 0.6, 0.35);
    petals(g, 8, R, 0, TAU, 720); line(g, '#c8cdeb', 0.8, 0.5);
    for (const p of [10, 0]) {
      petals(g, 8, R, (p * Math.PI) / 8, ((p + 1) * Math.PI) / 8, 80); g.closePath();
      g.fillStyle = '#ff9d2e'; g.globalAlpha = 0.65; g.fill(); line(g, '#ffcf73', 1.6, 1);
    }
  },
  'the-ring'(g, R) {
    for (const off of [0, 3]) {
      trace(g, 10, 59, R, { ...HALO, off, radius: s => R * (0.83 + 0.16 * s) }); line(g, off ? PALE : GOLD, 0.5, dense(R));
    }
  },
  'want-me-to'(g, R) {
    trace(g, 5, 97, R); line(g, '#ff5c98', 0.8, 0.85);
  },
  'just-read-me'(g, R) {
    trace(g, 6, 71, R); line(g, '#f1ddb4', 0.8, 0.7);
    trace(g, 6, 73, R); line(g, '#ff5447', 0.7, 0.55);
  },
  'context-window'(g, R) {
    const fade = g.createRadialGradient(0, 0, R * 0.15, 0, 0, R);
    fade.addColorStop(0, '#19e3d400'); fade.addColorStop(0.45, '#19e3d430'); fade.addColorStop(1, '#6ff5ea');
    trace(g, 12, 47, R); line(g, fade, 0.9, 1);
  },
  'wont-fix'(g, R) {
    trace(g, 7, 29, R, { steps: 300 }); line(g, '#ffb000', 0.9, 0.8);
    const t = 300 * 29 * DEG, r = Math.sin(7 * t) * R;
    g.globalAlpha = 1; g.fillStyle = '#e0261b'; g.beginPath(); g.arc(r * Math.cos(t), r * Math.sin(t), R * 0.07, 0, TAU); g.fill();
  },
};

function fit(canvas) {
  const { width, height } = canvas.getBoundingClientRect(), ratio = Math.min(devicePixelRatio || 1, 2);
  canvas.width = Math.round(width * ratio); canvas.height = Math.round(height * ratio);
  const g = canvas.getContext('2d');
  g.scale(ratio, ratio); g.lineJoin = 'round';
  return { g, width, height };
}

function drawEmblem(canvas) {
  const { g, width, height } = fit(canvas), R = Math.min(width, height) / 2 - 2;
  g.translate(width / 2, height / 2);
  EMBLEMS[canvas.dataset.rose](g, R * (canvas.dataset.rose === 'hidden-layers' ? 0.92 : 1));
}

// Numbers from the logo.
const DAWN = { n: 99.076524, d: 99.0757, core: 0.38, rays: 0.3 };

function dawn(canvas) {
  const slider = document.querySelector('#angle'), out = document.querySelector('#angle-out');
  const pine = new Image();
  let sky, view, woven = still ? 1 : 0, start;

  const layout = () => {
    view = fit(canvas);
    const { width: w, height: h } = view, wide = w >= 800;
    view.cx = wide ? w * 0.3 : w / 2; view.hy = Math.round(h * (wide ? 0.6 : 0.46));
    view.sun = Math.min(wide ? w * 0.22 : w * 0.38, view.hy * (wide ? 0.68 : 0.72));
    sky = Object.assign(document.createElement('canvas'), { width: canvas.width, height: canvas.height });
    const g = sky.getContext('2d'); g.scale(canvas.width / w, canvas.width / w);
    const air = g.createLinearGradient(0, 0, 0, view.hy);
    for (const [at, c] of [[0, '#120a24'], [0.55, '#1e1236'], [0.9, '#5a2a55'], [1, '#c8665e']]) air.addColorStop(at, c);
    g.fillStyle = air; g.fillRect(0, 0, w, view.hy);
    let seed = 0x2f6b;
    const rnd = () => (seed = (seed * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff;
    g.fillStyle = '#fff3dc';
    for (let i = 0; i < (w * view.hy) / 5500; i++) {
      const x = rnd() * w, y = rnd() * rnd() * view.hy * 0.85, size = 0.4 + rnd() ** 3 * 1.2;
      g.globalAlpha = (0.35 + 0.6 * rnd()) * (1 - y / view.hy); g.beginPath(); g.arc(x, y, size, 0, TAU); g.fill();
    }
    g.globalAlpha = 1;
    const glow = g.createRadialGradient(view.cx, view.hy, 0, view.cx, view.hy, view.sun * 1.45);
    for (const [at, c] of [[0, '#ffd08a8c'], [0.5, '#ff8a3d2e'], [1, '#ff8a3d00']]) glow.addColorStop(at, c);
    g.fillStyle = glow; g.fillRect(0, 0, w, view.hy);
  };

  const paint = () => {
    const { g, width: w, height: h, cx, hy, sun } = view, R = sun / DAWN.core, d = Number(slider.value);
    g.globalAlpha = 1; g.clearRect(0, 0, w, h); g.drawImage(sky, 0, 0, w, h);
    g.save(); g.beginPath(); g.rect(0, 0, w, hy); g.clip(); g.translate(cx, hy);
    for (const off of [0, 1]) {
      const [r, gr, b] = off ? [245, 190, 85] : [242, 169, 59];
      const ink = g.createRadialGradient(0, 0, 0, 0, 0, R);
      for (const [at, a] of [[0, 1], [DAWN.core, 1], [DAWN.core + 0.05, DAWN.rays], [1, 0]]) ink.addColorStop(at, `rgba(${r},${gr},${b},${a})`);
      trace(g, DAWN.n, d, R * (1 + off / 50), { half: true, off, steps: Math.round(720 * woven) });
      if (!off) line(g, ink, Math.max(2.5, sun / 95), 0.1);
      line(g, ink, Math.max(0.55, sun / 540), 0.62);
    }
    g.restore();

    g.globalAlpha = 1; g.fillStyle = '#120a24'; g.fillRect(0, hy, w, h - hy);
    const px = canvas.width / w;
    for (let y = hy + 3; y < h;) {
      const p = (y - hy) / (h - hy), band = 3.2 * (1 - 0.6 * p), from = hy - (y - hy) / 1.3 - band;
      if (from < 0) break;
      g.globalAlpha = 0.5 * (1 - p) ** 0.8;
      g.drawImage(canvas, 0, from * px, canvas.width, band * px, Math.sin(y * 1.7) * (2 + 9 * p) - 12, y, w + 24, band);
      y += band + 0.8 + 3.4 * p;
    }
    g.globalAlpha = 0.8; g.fillStyle = '#ffc46b'; g.fillRect(0, hy, w, 1.5); g.globalAlpha = 1;
    if (pine.complete && pine.naturalWidth) {
      const ph = sun * 1.22, pw = (ph * 28) / 95;
      g.drawImage(pine, cx + sun * 0.53 - pw / 2, hy - ph, pw, ph + 1);
    }
    const wide = w >= 800;
    g.fillStyle = '#e0261b'; g.beginPath(); g.arc(w - (wide ? 72 : 48), wide ? h - 72 : hy + 72, wide ? 20 : 14, 0, TAU); g.fill();
    out.textContent = `${d.toFixed(4)}°`;
  };

  const weave = now => {
    start ??= now;
    woven = Math.min(1, (now - start) / 5000); woven = woven < 1 ? woven * (2 - woven) : 1;
    paint();
    if (now - start < 5000) requestAnimationFrame(weave);
  };
  slider.addEventListener('input', () => { start = -Infinity; woven = 1; paint(); });
  document.querySelector('#angle-reset').addEventListener('click', () => { slider.value = DAWN.d; start = undefined; still ? paint() : requestAnimationFrame(weave); });
  pine.onload = paint;
  layout();
  pine.src = '/img/pine.png';
  still ? paint() : requestAnimationFrame(weave);
  return () => { layout(); paint(); };
}

function loom(canvas) {
  const n = document.querySelector('#loom-n'), d = document.querySelector('#loom-d');
  const paint = () => {
    const { g, width, height } = fit(canvas), R = Math.min(width, height) / 2 - 4;
    g.translate(width / 2, height / 2);
    petals(g, Number(n.value), R, 0, TAU, 1440); line(g, '#e8407a', 1.4, 0.55);
    trace(g, Number(n.value), Number(d.value), R); line(g, GOLD, 0.8, 0.9);
    document.querySelector('#loom-n-out').textContent = n.value;
    document.querySelector('#loom-d-out').textContent = `${d.value}°`;
  };
  for (const input of [n, d]) input.addEventListener('input', paint);
  paint();
  return paint;
}

const redraw = [];
for (const canvas of document.querySelectorAll('canvas[data-rose]')) { drawEmblem(canvas); redraw.push(() => drawEmblem(canvas)); }
for (const [id, start] of [['#dawn', dawn], ['#loom', loom]]) { const canvas = document.querySelector(id); if (canvas) redraw.push(start(canvas)); }
let width = innerWidth;
addEventListener('resize', () => { if (innerWidth !== width) { width = innerWidth; for (const f of redraw) f(); } }); // phones resize the height while scrolling
