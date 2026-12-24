// The front page sun, drawn on the graphics card. Nothing is drawn while nothing moves.
import * as THREE from '/vendor/three.js';

THREE.ColorManagement.enabled = false; // plain sRGB, to match the CSS colours
const DEG = Math.PI / 180, TAU = 2 * Math.PI, STEPS = 720, WEAVE_MS = 5000;
const N = 99.076524, D = 99.0757, CORE = 0.38, RAYS = 0.3; // from the logo
const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
const canvas = document.querySelector('#dawn'), slider = document.querySelector('#angle'), out = document.querySelector('#angle-out');

// All sizes are in CSS pixels, y pointing down.
const above = new THREE.Scene(), scene = new THREE.Scene();
const camera = new THREE.OrthographicCamera(0, 1, 0, 1, -1, 1);
let renderer, target, view, start, woven = still ? 1 : 0, queued = false;

const picture = map => new THREE.ShaderMaterial({
  uniforms: { map: { value: map } }, transparent: true, depthTest: false, side: THREE.DoubleSide,
  vertexShader: 'attribute float alpha; varying vec2 at; varying float a; void main() { at = uv; a = alpha; gl_Position = projectionMatrix * vec4(position, 1.0); }',
  fragmentShader: 'uniform sampler2D map; varying vec2 at; varying float a; void main() { gl_FragColor = vec4(texture2D(map, at).rgb, a); }',
});

// Rows of [x, y, width, height, v at the top, v at the bottom, alpha].
function strips(rows) {
  const position = [], uv = [], alpha = [], index = [];
  rows.forEach(([x, y, w, h, top, bottom, a], i) => {
    position.push(x, y, 0, x + w, y, 0, x, y + h, 0, x + w, y + h, 0);
    uv.push(0, top, 1, top, 0, bottom, 1, bottom);
    alpha.push(a, a, a, a);
    index.push(...[0, 1, 2, 2, 1, 3].map(k => k + i * 4));
  });
  const geometry = new THREE.BufferGeometry().setIndex(index);
  for (const [name, values, size] of [['position', position, 3], ['uv', uv, 2], ['alpha', alpha, 1]]) geometry.setAttribute(name, new THREE.BufferAttribute(new Float32Array(values), size));
  return geometry;
}

const sky = new THREE.Mesh(new THREE.BufferGeometry(), picture(null));
const strands = [[0, 0xf2a93b], [1, 0xf5be55]].map(([off, color]) => {
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(new Float32Array((STEPS + 1) * 3), 3).setUsage(THREE.DynamicDrawUsage));
  const line = new THREE.Line(geometry, new THREE.ShaderMaterial({
    uniforms: { color: { value: new THREE.Color(color) }, centre: { value: [0, 0] }, reach: { value: 1 }, ink: { value: 1 } },
    transparent: true, depthTest: false,
    vertexShader: 'varying vec2 at; void main() { at = position.xy; gl_Position = projectionMatrix * vec4(position, 1.0); }',
    fragmentShader: `uniform vec3 color; uniform vec2 centre; uniform float reach, ink; varying vec2 at;
      void main() {
        float r = distance(at, centre) / reach;
        float a = r < ${CORE} ? 1.0 : r < ${CORE + 0.05} ? mix(1.0, ${RAYS}, (r - ${CORE}) / 0.05) : ${RAYS} * max(0.0, (1.0 - r) / ${(1 - CORE - 0.05).toFixed(2)});
        gl_FragColor = vec4(color, a * ink);
      }`,
  }));
  line.frustumCulled = false;
  line.userData = { off };
  return line;
});
above.add(sky, ...strands);

const flat = (color, opacity = 1) => new THREE.MeshBasicMaterial({ color, opacity, transparent: true, depthTest: false, side: THREE.DoubleSide });
const water = new THREE.Mesh(new THREE.BufferGeometry(), picture(null));
const horizon = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), flat(0xffc46b, 0.8));
const pine = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), flat(0xffffff));
const dot = new THREE.Mesh(new THREE.CircleGeometry(1, 48), flat(0xe0261b));
pine.visible = false;
[water, horizon, pine, dot].forEach((mesh, i) => { mesh.renderOrder = i; mesh.frustumCulled = false; scene.add(mesh); });

function paintSky({ w, hy, cx, sun, ratio }) {
  const c = Object.assign(document.createElement('canvas'), { width: Math.round(w * ratio), height: Math.round(hy * ratio) });
  const g = c.getContext('2d');
  g.scale(ratio, ratio);
  const air = g.createLinearGradient(0, 0, 0, hy);
  for (const [at, colour] of [[0, '#120a24'], [0.55, '#1e1236'], [0.9, '#5a2a55'], [1, '#c8665e']]) air.addColorStop(at, colour);
  g.fillStyle = air; g.fillRect(0, 0, w, hy);
  let seed = 0x2f6b;
  const rnd = () => (seed = (seed * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff;
  g.fillStyle = '#fff3dc';
  for (let i = 0; i < (w * hy) / 5500; i++) {
    const x = rnd() * w, y = rnd() * rnd() * hy * 0.85, size = 0.4 + rnd() ** 3 * 1.2;
    g.globalAlpha = (0.35 + 0.6 * rnd()) * (1 - y / hy); g.beginPath(); g.arc(x, y, size, 0, TAU); g.fill();
  }
  g.globalAlpha = 1;
  const glow = g.createRadialGradient(cx, hy, 0, cx, hy, sun * 1.45);
  for (const [at, colour] of [[0, '#ffd08a8c'], [0.5, '#ff8a3d2e'], [1, '#ff8a3d00']]) glow.addColorStop(at, colour);
  g.fillStyle = glow; g.fillRect(0, 0, w, hy);
  return c;
}

function layout() {
  const { width: w, height: h } = canvas.getBoundingClientRect(), ratio = Math.min(devicePixelRatio || 1, 2), wide = w >= 800;
  const hy = Math.round(h * (wide ? 0.6 : 0.46)), cx = wide ? w * 0.3 : w / 2;
  const sun = Math.min(wide ? w * 0.22 : w * 0.38, hy * (wide ? 0.68 : 0.72));
  view = { w, h, hy, cx, sun, ratio };
  renderer.setPixelRatio(ratio);
  renderer.setSize(w, h, false);

  sky.material.uniforms.map.value?.dispose();
  const map = new THREE.CanvasTexture(paintSky(view));
  map.generateMipmaps = false; map.minFilter = THREE.LinearFilter;
  sky.material.uniforms.map.value = map;
  sky.geometry.dispose(); sky.geometry = strips([[0, 0, w, hy, 1, 0, 1]]);

  target?.dispose();
  target = new THREE.WebGLRenderTarget(Math.round(w * ratio), Math.round(hy * ratio), { samples: 4, depthBuffer: false });
  water.material.uniforms.map.value = target.texture;
  const rows = [[0, 0, w, hy, 1, 0, 1]];
  for (let y = hy + 3; y < h;) {
    const p = (y - hy) / (h - hy), band = 3.2 * (1 - 0.6 * p), from = hy - (y - hy) / 1.3 - band;
    if (from < 0) break;
    rows.push([Math.sin(y * 1.7) * (2 + 9 * p) - 12, y, w + 24, band, 1 - from / hy, 1 - (from + band) / hy, 0.5 * (1 - p) ** 0.8]);
    y += band + 0.8 + 3.4 * p;
  }
  water.geometry.dispose(); water.geometry = strips(rows);

  horizon.position.set(w / 2, hy + 0.75, 0); horizon.scale.set(w, 1.5, 1);
  const tall = sun * 1.22;
  pine.position.set(cx + sun * 0.53, hy - tall / 2 + 0.5, 0); pine.scale.set((tall * 28) / 95, -tall, 1);
  dot.position.set(w - (wide ? 72 : 48), wide ? h - 72 : hy + 72, 0); dot.scale.setScalar(wide ? 20 : 14);

  // The card draws lines one screen pixel wide, so thinner or wider ones become fainter or stronger.
  const ink = Math.min(0.95, 0.68 * Math.max(0.55, sun / 540) * ratio);
  for (const { material: { uniforms }, userData: { off } } of strands) {
    uniforms.centre.value = [cx, hy]; uniforms.reach.value = sun / CORE; uniforms.ink.value = ink;
    uniforms.reach.value *= 1 + off / 50;
  }
  thread();
}

// Worked out here and not on the card, whose numbers are too coarse for these angles.
function thread() {
  const d = Number(slider.value), { cx, hy, sun } = view;
  for (const { geometry, userData: { off } } of strands) {
    const { array } = geometry.attributes.position, R = (sun / CORE) * (1 + off / 50);
    for (let j = 0; j <= STEPS; j++) {
      const t = ((j / 2) * d + off) * DEG, r = Math.sin(N * t) * R;
      array[j * 3] = cx + r * Math.cos(t); array[j * 3 + 1] = hy + r * Math.sin(t);
    }
    geometry.attributes.position.needsUpdate = true;
  }
  out.textContent = `${d.toFixed(4)}°`;
}

function draw(now) {
  queued = false;
  if (woven < 1) {
    start ??= now;
    const p = Math.min(1, (now - start) / WEAVE_MS);
    woven = p * (2 - p);
  }
  for (const { geometry } of strands) geometry.setDrawRange(0, Math.round(STEPS * woven) + 1);
  camera.right = view.w; camera.bottom = view.hy; camera.updateProjectionMatrix();
  renderer.setRenderTarget(target); renderer.render(above, camera);
  camera.bottom = view.h; camera.updateProjectionMatrix();
  renderer.setRenderTarget(null); renderer.render(scene, camera);
  if (woven < 1) ask();
}
function ask() { if (!queued) { queued = true; requestAnimationFrame(draw); } }

try {
  renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'low-power' });
} catch {
  document.querySelector('.dawn').classList.add('flat'); // no WebGL: show the still picture
}
if (renderer) {
  renderer.outputColorSpace = THREE.LinearSRGBColorSpace;
  renderer.setClearColor(0x120a24);
  slider.addEventListener('input', () => { woven = 1; thread(); ask(); });
  document.querySelector('#angle-reset').addEventListener('click', () => { slider.value = D; start = undefined; woven = still ? 1 : 0; thread(); ask(); });
  canvas.addEventListener('webglcontextrestored', () => { layout(); ask(); });
  let width = innerWidth;
  addEventListener('resize', () => { if (innerWidth !== width) { width = innerWidth; layout(); ask(); } }); // phones resize the height while scrolling
  new THREE.TextureLoader().load('/img/pine.png', map => { pine.material.map = map; pine.material.needsUpdate = true; pine.visible = true; ask(); });
  layout();
  ask();
}
