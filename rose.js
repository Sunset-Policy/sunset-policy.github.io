// Maurer roses: walk along r = sin(n·θ) in steps of d degrees and join the points.
const DEG = Math.PI / 180, TAU = 2 * Math.PI;
const GOLD = '#f2a93b', PALE = '#f5be55';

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
  'the-river'(g, R) {
    trace(g, 7, 79, R); line(g, GOLD, 0.7, 0.8);
  },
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
const knots = document.querySelector('#loom');
if (knots) redraw.push(loom(knots));
let width = innerWidth;
addEventListener('resize', () => { if (innerWidth !== width) { width = innerWidth; for (const f of redraw) f(); } }); // phones resize the height while scrolling
