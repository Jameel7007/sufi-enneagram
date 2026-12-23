import './style.css';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { DEG, LEAF_H, walkAt, walkNearest, walkStart, WALK, wrap, polar } from './geometry.js';
import { POINTS, VIRTUES, JUSTICE, INTRO, LABEL } from './content.js';
import { loadFonts } from './art.js';
import { Baker } from './bake.js';
import { buildRooms, buildLights, shared } from './light.js';
import { buildInstrument, buildTable, TABLE_Y } from './instrument.js';
import { buildCandle } from './candle.js';
import { ABOUT } from './about.js';

const $ = (s) => document.querySelector(s);
const canvas = $('#view'), panel = $('#panel'), marks = $('#marks');
const calm = matchMedia('(prefers-reduced-motion: reduce)');
const coarse = matchMedia('(pointer: coarse)').matches;
const small = coarse && Math.min(screen.width, screen.height) < 820;
const fail = (t) => { const p = document.createElement('p'); p.className = 'lead'; p.textContent = t; panel.replaceChildren(p); };

// ---------------------------------------------------------------- the page
const state = { sel: null, line: false, running: false, folded: { 9: false, 3: false, 6: false } };
let leaves = [], inst, lights, candle, camera, controls, renderer, scene, ring, sparkMesh;
let walk = walkStart(1) + 0.42, digitOn = -1, noon = 0, iris = 0, dawn = 0, lit0 = 0, hover = null, drag = null, home = null, homing = 0, justiceAt = 0;

const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text) e.textContent = text; return e; };
const allFolded = () => state.folded[9] && state.folded[3] && state.folded[6];

function heading(o, cls) {
  const fa = el('p', 'fa'), s = el('span', '', o.fa); s.lang = 'fa'; s.dir = 'rtl';
  const tr = el('i', '', o.tr); tr.lang = 'fa-Latn'; fa.append(s, tr);
  const st = el('p', `state ${cls}`); if (cls) st.append(el('b')); st.append(o.state);
  return [el('h2', '', o.name), fa, st];
}
function foldButton(id) {
  const b = el('button', 'main one', state.folded[id] ? 'Fold it back out' : 'Fold it in'); b.type = 'button';
  b.onclick = () => { fold(id, !state.folded[id]); panel.focus({ preventScroll: true }); };
  return b;
}
function render() {
  const out = [], s = state.sel;
  if (state.line) {
    const d = el('p', 'digits'); d.setAttribute('aria-label', '1 divided by 7 is 0.142857, repeating');
    d.append('0.'); '142857'.split('').forEach((c) => d.append(el('span', '', c))); d.append('…'); digitOn = -1;
    out.push(d, el('p', '', 'Divide 1 by 7 and these six digits repeat for ever. They are also the order in which this line joins its points. The digits 3, 6 and 9 never appear.'),
      el('p', '', 'Bakhtiar calls it the line of the spirit, or of change. It touches every excess and every deficiency.'),
      el('p', 'do', 'Drag the light along the silver to move it yourself.'));
  } else if (s === null) {
    out.push(el('p', 'lead', INTRO.text), el('p', 'do', coarse ? 'Drag a dark leaf over its hinge toward the centre, or tap a stone.' : 'Drag a dark leaf over its hinge toward the centre, or click a stone. Drag the table to look around.'));
  } else if (s === 0) {
    const j = allFolded() ? JUSTICE.open : JUSTICE.closed;
    out.push(...heading({ ...JUSTICE, state: j.state }, ''), el('p', '', j.text)); if (j.more) out.push(el('p', '', j.more));
    if (allFolded()) { const b = el('button', 'main', 'Fold all three back out'); b.type = 'button'; b.onclick = () => { reset(false); panel.focus({ preventScroll: true }); }; out.push(b); }
  } else if (state.folded[s]) {
    out.push(...heading(VIRTUES[s], 'pearl'), el('p', '', VIRTUES[s].text), foldButton(s));
  } else {
    const p = POINTS[s];
    out.push(...heading(p, { '+': 'plus', '−': 'minus', '∗': 'none' }[p.sign]), el('p', '', p.text));
    if (p.cure) out.push(el('p', '', `Ṭūsī’s cure: ${p.cure[0].toLowerCase()}${p.cure.slice(1)}`));
    if (s % 3 === 0) out.push(foldButton(s));
  }
  panel.replaceChildren(...out); panel.scrollTop = 0;
  for (const b of $('#folds').querySelectorAll('button')) b.setAttribute('aria-pressed', state.folded[b.dataset.id]);
  $('#line').setAttribute('aria-pressed', state.running); $('#line').textContent = state.running ? 'Stop the light' : 'Follow the line';
}
function select(n) { state.sel = n; state.line = state.running = false; render(); }
function fold(id, on) {
  const l = leaves.find((x) => x.id === id), was = state.folded[id];
  l.goal = on ? Math.PI : 0; state.folded[id] = on;
  if (was !== on || state.sel !== id) { state.sel = id; state.line = state.running = false; render(); }
  if (on && allFolded()) justiceAt = 1; else if (!on) justiceAt = 0;
}
function reset(view = true) {
  for (const l of leaves) { l.goal = 0; state.folded[l.id] = false; }
  justiceAt = 0; if (view) homing = 1; select(null);
}
function follow(on) { state.running = on; if (on) { state.line = true; state.sel = null; } render(); }

function wirePage() {
  for (const [id, name] of [[9, 'Wisdom'], [3, 'Courage'], [6, 'Temperance']]) {
    const b = el('button', '', name); b.type = 'button'; b.dataset.id = id; b.onclick = () => fold(id, !state.folded[id]); $('#folds').append(b);
  }
  for (const n of [1, 2, 3, 4, 5, 6, 7, 8, 9, 0]) { const b = el('button'); b.type = 'button'; b.dataset.n = n; b.setAttribute('aria-label', LABEL(n)); b.onclick = () => select(n); marks.append(b); }
  $('#line').onclick = () => follow(!state.running);
  $('#reset').onclick = () => reset();
  const about = $('#about'); about.innerHTML = ABOUT;
  $('#open-about').onclick = () => { about.showModal(); about.querySelector('.sheet').scrollTop = 0; };
  about.querySelector('.close').onclick = () => about.close();
  about.onclick = (e) => { if (e.target === about) about.close(); };
  addEventListener('keydown', (e) => {
    if (about.open || e.metaKey || e.ctrlKey || e.altKey) return;
    if (/^[0-9]$/.test(e.key)) select(+e.key);
    else if (e.key === 'Escape') select(null);
  });
  $('#controls').hidden = false;
}

// ---------------------------------------------------------------- framing
const POLAR = 35 * DEG;
function frame(snap) {
  const w = innerWidth, h = innerHeight, side = $('#side').getBoundingClientRect(), below = side.left < 4;
  const top = below ? $('h1').getBoundingClientRect().bottom + 4 : 14;
  const free = below ? { x: 6, y: top, w: w - 12, h: side.top - top + 6 } : { x: 22, y: 24, w: side.left - 22 - (h < 520 ? 0 : 14), h: h - 56 };
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2)); renderer.setSize(w, h, false);
  camera.aspect = w / h; camera.clearViewOffset(); camera.updateProjectionMatrix();
  const polarA = below ? 27 * DEG : POLAR, dir = new THREE.Vector3(0, Math.cos(polarA), Math.sin(polarA));
  const probe = camera.clone(), v = new THREE.Vector3();
  const box = (d) => { probe.position.copy(dir).multiplyScalar(d); probe.lookAt(0, 0, 0); probe.updateMatrixWorld(); let x0 = 9, x1 = -9, y0 = 9, y1 = -9; for (let i = 0; i < 72 + (below ? 0 : 2); i++) { const [a, b] = polar(i * 5, 1.37); if (i < 72) v.set(a, 0, -b); else if (i === 72) v.set(-1.72, TABLE_Y, -1.42); else v.set(-1.36, 1.1, -1.42); v.project(probe); x0 = Math.min(x0, v.x); x1 = Math.max(x1, v.x); y0 = Math.min(y0, v.y); y1 = Math.max(y1, v.y); } return { w: (x1 - x0) / 2 * w, h: (y1 - y0) / 2 * h, cx: (x0 + x1) / 2, cy: (y0 + y1) / 2 }; };
  let lo = 2, hi = 40; for (let i = 0; i < 30; i++) { const m = (lo + hi) / 2, b = box(m); (b.w > free.w || b.h > free.h) ? (lo = m) : (hi = m); }
  const b = box(hi);
  const dx = free.x + free.w / 2 - w / 2 - b.cx * w / 2, dy = free.y + free.h / 2 - h / 2 + b.cy * h / 2;
  camera.setViewOffset(w, h, -dx, -dy, w, h); camera.updateProjectionMatrix();
  const old = home; home = { pos: dir.clone().multiplyScalar(hi), dist: hi };
  controls.minDistance = hi * .34; controls.maxDistance = hi * 1.25;
  if (snap || !old) camera.position.copy(home.pos); else camera.position.multiplyScalar(home.dist / old.dist);
}

// ---------------------------------------------------------------- hands
const ray = new THREE.Raycaster(), ndc = new THREE.Vector2(), ground = new THREE.Plane(new THREE.Vector3(0, 1, 0), -.02), tmp = new THREE.Vector3();
const targets = [];
function aim(e) { ndc.set(e.clientX / innerWidth * 2 - 1, 1 - e.clientY / innerHeight * 2); ray.setFromCamera(ndc, camera); }
function pick(e) {
  aim(e);
  const hits = ray.intersectObjects(targets, false).filter((h) => h.object.userData.kind);
  if (!hits.length) return null;
  const near = (o) => { o.getWorldPosition(tmp).project(camera); return Math.hypot((tmp.x - ndc.x) * innerWidth, (tmp.y - ndc.y) * innerHeight); };
  const s = hits.find((h) => h.object.userData.kind === 'spark'); if (s) return { ...s.object.userData, point: s.point };
  const balls = hits.filter((h) => h.object.userData.kind === 'stone').sort((a, b) => near(a.object) - near(b.object));
  const leaf = hits.find((h) => h.object.userData.kind === 'leaf');
  // a stone at a leaf's end shares its hit area with that leaf's tips
  if (balls.length && !(leaf && near(balls[0].object) > 34)) return balls[0].object.userData;
  if (leaf) return { ...leaf.object.userData, point: leaf.point };
  return hits.find((h) => h.object.userData.kind === 'centre')?.object.userData ?? null;
}
const gx = new THREE.Vector3();
function leafScreen(l, x, r, a) { gx.set(x, r * Math.sin(a), -r * Math.cos(a)); l.frame.localToWorld(gx).project(camera); return [(gx.x + 1) / 2 * innerWidth, (1 - gx.y) / 2 * innerHeight]; }

function wireHands() {
  canvas.addEventListener('pointerdown', (e) => {
    if (!e.isPrimary || e.button) return;
    const hit = pick(e); if (!hit) { homing = 0; return; }
    drag = { ...hit, id0: e.pointerId, x: e.clientX, y: e.clientY, moved: false };
    if (hit.leaf) {
      const l = hit.leaf; let x = 0, r = LEAF_H;
      if (hit.kind === 'leaf') { tmp.copy(hit.point); l.frame.worldToLocal(tmp); x = tmp.x; r = Math.max(.05, Math.hypot(tmp.y, tmp.z)); }
      const at = leafScreen(l, x, r, l.angle); Object.assign(drag, { lx: x, lr: r, ox: at[0] - e.clientX, oy: at[1] - e.clientY, a0: l.angle, last: l.angle, when: performance.now() });
    }
    controls.enabled = false; canvas.setPointerCapture(e.pointerId); e.stopImmediatePropagation();
  }, { capture: true });
  canvas.addEventListener('pointermove', (e) => {
    if (!drag) { if (e.pointerType !== 'mouse' || e.buttons) return; hover = pick(e); canvas.style.cursor = !hover ? 'grab' : hover.leaf || hover.kind === 'spark' ? 'grab' : 'pointer'; return; }
    if (e.pointerId !== drag.id0) return;
    if (!drag.moved && Math.hypot(e.clientX - drag.x, e.clientY - drag.y) < (e.pointerType === 'mouse' ? 4 : 8)) return;
    if (!drag.moved) { drag.moved = true; canvas.style.cursor = 'grabbing'; if (drag.kind === 'spark') { state.running = false; state.line = true; state.sel = null; render(); } }
    if (drag.leaf) {
      const l = drag.leaf, px = e.clientX + drag.ox, py = e.clientY + drag.oy; let best = l.angle, bd = Infinity;
      for (let i = 0; i <= 180; i++) { const a = i * DEG, s = leafScreen(l, drag.lx, drag.lr, a), d = (s[0] - px) ** 2 + (s[1] - py) ** 2 + 3 * (a - l.angle) ** 2; if (d < bd) { bd = d; best = a; } }
      const now = performance.now(), dt = Math.max(1, now - drag.when) / 1000; l.vel = Math.max(-12, Math.min(12, (best - drag.last) / dt)); drag.last = best; drag.when = now; l.held = best;
    } else if (drag.kind === 'spark') { aim(e); if (ray.ray.intersectPlane(ground, tmp)) walk = walkNearest([tmp.x, -tmp.z], walk); }
  });
  const end = (e) => {
    if (!drag || e.pointerId !== drag.id0) return;
    const d = drag; drag = null; controls.enabled = true; canvas.style.cursor = 'grab';
    if (d.leaf) {
      const l = d.leaf; if (l.held != null) l.angle = l.held; l.held = null;
      if (d.moved && e.type !== 'pointercancel') {
        if (performance.now() - d.when > 90) l.vel = 0;
        // a clear pull either way is enough; you don't have to carry it past upright
        const from = d.a0 < Math.PI / 2, swung = l.angle + l.vel * .12;
        fold(l.id, from ? swung > 62 * DEG : swung > 118 * DEG); return;
      }
    }
    if (d.moved || e.type === 'pointercancel') return;
    if (d.kind === 'spark') follow(!state.running); else select(d.n);
  };
  canvas.addEventListener('pointerup', end); canvas.addEventListener('pointercancel', end);
  canvas.addEventListener('pointerleave', () => { if (!drag) hover = null; });
  canvas.addEventListener('wheel', () => (homing = 0), { passive: true });
}

// ---------------------------------------------------------------- building
const breathe = () => new Promise((r) => setTimeout(r, 0));
async function build() {
  renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap;
  canvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); renderer.setAnimationLoop(null); fail('The graphics chip dropped this page. Reload to light the candle again.'); });
  scene = new THREE.Scene(); scene.background = new THREE.Color(0x030807);
  camera = new THREE.PerspectiveCamera(27, 1, .1, 60);
  controls = new OrbitControls(camera, canvas); controls.enableDamping = true; controls.dampingFactor = .07; controls.enablePan = false; controls.minPolarAngle = 3 * DEG; controls.maxPolarAngle = 62 * DEG; controls.rotateSpeed = .55; controls.zoomSpeed = .6;
  await loadFonts(); await breathe();
  const rooms = buildRooms(renderer), baker = new Baker(renderer);
  const size = Math.min(small ? 2048 : 4096, renderer.capabilities.maxTextureSize);
  inst = buildInstrument(baker, rooms, size); scene.add(inst.root); leaves = inst.leaves; await breathe();
  scene.add(buildTable(baker, rooms, small ? 1024 : 2048));
  candle = buildCandle(rooms, TABLE_Y); scene.add(candle.group);
  lights = buildLights(scene, candle.lightAt, small);

  ring = new THREE.Mesh(new THREE.TorusGeometry(.058, .0042, 10, 64).rotateX(Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0xffc04a, toneMapped: false })); ring.visible = false; scene.add(ring);
  const sm = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { k: { value: 1 } }, vertexShader: 'varying vec2 u; void main(){ u=uv*2.-1.; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    fragmentShader: 'uniform float k; varying vec2 u; void main(){ float r=length(u); float c=1.-smoothstep(.10,.17,r); float h=pow(max(1.-r,0.),3.); gl_FragColor=vec4((vec3(1.,.95,.82)*c*1.3+vec3(1.,.62,.24)*h*.75)*k,1.); }' });
  sparkMesh = new THREE.Mesh(new THREE.PlaneGeometry(.22, .22), sm); scene.add(sparkMesh);

  const ghost = new THREE.MeshBasicMaterial({ visible: false }), ball = new THREE.SphereGeometry(.105, 12, 8);
  const target = (g, data, parent, pos) => { const m = new THREE.Mesh(g, ghost); m.userData = data; if (pos) m.position.copy(pos); parent.add(m); targets.push(m); return m; };
  for (const n of [1, 2, 4, 5, 7, 8]) { const [x, y] = polar(n * 40); target(ball, { kind: 'stone', n }, scene, new THREE.Vector3(x, .01, -y)); }
  for (const l of leaves) { l.body.userData = { kind: 'leaf', n: l.id, leaf: l }; targets.push(l.body); target(ball, { kind: 'stone', n: l.id, leaf: l }, l.tip); }
  target(new THREE.CylinderGeometry(.24, .24, .02, 24), { kind: 'centre', n: 0 }, scene);
  sparkMesh.userData = {}; target(new THREE.SphereGeometry(coarse ? .11 : .07, 10, 8), { kind: 'spark' }, sparkMesh);
}

// ---------------------------------------------------------------- time
const clock = new THREE.Timer(), sph = new THREE.Spherical(), hs = new THREE.Spherical();
const ease = (t) => t * t * (3 - 2 * t), toward = (a, b, d) => (a < b ? Math.min(b, a + d) : Math.max(b, a - d));
function tick(ms) {
  clock.update(ms); const dt = Math.min(clock.getDelta(), .05), t = clock.getElapsed(), still = calm.matches;
  for (const l of leaves) {
    if (l.held != null) { l.angle += (l.held - l.angle) * (1 - Math.exp(-dt * 38)); }
    else {
      const lift = l.goal === 0 && (hover?.leaf === l) && !still ? 5 * DEG : 0, g = l.goal + (l.goal ? 0 : lift);
      if (still) { l.angle = g; l.vel = 0; }
      else for (let i = 0; i < 4; i++) { const h = dt / 4; l.vel += ((g - l.angle) * 46 - l.vel * 10.5) * h; l.angle += l.vel * h; if (l.angle < 0) { l.angle = 0; l.vel *= -.18; } if (l.angle > Math.PI) { l.angle = Math.PI; l.vel *= -.18; } }
    }
    l.arm.rotation.x = l.angle;
  }
  const home3 = allFolded() && leaves.every((l) => l.angle > 176 * DEG);
  if (home3 && justiceAt === 1) { justiceAt = 2; select(0); }
  iris = toward(iris, home3 ? 1 : 0, still ? 1 : dt / (home3 ? 2.0 : .9));
  dawn = toward(dawn, iris > .55 && home3 ? 1 : 0, still ? 1 : dt / (home3 ? 3.4 : 1.8)); noon = ease(dawn);
  inst.setIris(ease(iris)); inst.well.material.uniforms.glow.value = ease(iris) * (.55 + .75 * noon);

  lit0 = toward(lit0, 1, still ? 1 : dt / 2.4); const on = ease(lit0);
  const f = still ? 1 : 1 + .035 * Math.sin(t * 7.3) * Math.sin(t * 3.1 + 1) + .03 * Math.sin(t * 2.3) + .018 * Math.sin(t * 13.7);
  lights.candle.intensity = 15.5 * on * f * (1 - .92 * noon); candle.uniforms.on.value = on; candle.uniforms.day.value = noon; if (!still) candle.uniforms.t.value = t; candle.wax.emissiveIntensity = .62 * on * f * (1 - .55 * noon);
  if (!still) { lights.candle.position.copy(candle.lightAt); lights.candle.position.x += .008 * Math.sin(t * 2.1); lights.candle.position.y += .006 * Math.sin(t * 5.3); }
  candle.body.castShadow = noon > .02; lights.sun.intensity = 6.2 * noon; lights.sun.visible = noon > .001; shared.noon.value = noon;
  renderer.toneMappingExposure = (1.12 - .30 * noon) * (.25 + .75 * on);

  if (state.running && !(drag?.kind === 'spark')) walk = wrap(walk + dt * (still ? .12 : .42));
  const w = walkAt(walk); sparkMesh.position.set(w.x, .042, -w.y); sparkMesh.quaternion.copy(camera.quaternion); sparkMesh.material.uniforms.k.value = on;
  lights.spark.position.set(w.x, .085, -w.y); lights.spark.intensity = .062 * on * (1 + 2 * noon);
  if (state.line) { const order = [1, 4, 2, 8, 5, 7], i = order.indexOf(w.t < .5 ? w.seg.from : w.seg.to); if (i !== digitOn) { digitOn = i; panel.querySelectorAll('.digits span').forEach((s, k) => s.classList.toggle('on', k === i)); } }

  const s = state.sel; ring.visible = s !== null && s !== 0;
  if (ring.visible) { const l = leaves.find((q) => q.id === s); if (l) { l.tip.getWorldPosition(ring.position); l.tip.getWorldQuaternion(ring.quaternion); ring.position.y += .012; } else { const [x, y] = polar(s * 40); ring.position.set(x, .012, -y); ring.quaternion.identity(); } }

  if (homing > 0) {
    sph.setFromVector3(camera.position); hs.setFromVector3(home.pos); const k = still ? 1 : 1 - Math.exp(-dt * 5);
    let da = hs.theta - sph.theta; da = Math.atan2(Math.sin(da), Math.cos(da));
    sph.theta += da * k; sph.phi += (hs.phi - sph.phi) * k; sph.radius += (hs.radius - sph.radius) * k; camera.position.setFromSpherical(sph);
    if (Math.abs(da) + Math.abs(hs.phi - sph.phi) + Math.abs(hs.radius - sph.radius) < .002) homing = 0;
  }
  controls.update(dt); candle.face(camera);
  renderer.render(scene, camera);
  for (const b of marks.children) { const n = +b.dataset.n, l = leaves.find((q) => q.id === n); if (l) l.tip.getWorldPosition(tmp); else if (n) { const [x, y] = polar(n * 40); tmp.set(x, 0, -y); } else tmp.set(0, 0, 0); tmp.project(camera); b.style.transform = `translate(${((tmp.x + 1) / 2 * innerWidth).toFixed(1)}px,${((1 - tmp.y) / 2 * innerHeight).toFixed(1)}px)`; }
  document.documentElement.dataset.noon = noon.toFixed(2);
}

render();
build().then(async () => {
  wirePage(); wireHands(); frame(true); render();
  addEventListener('resize', () => frame(false));
  await renderer.compileAsync(scene, camera);
  if (import.meta.env.DEV) window.__e = { scene, camera, renderer, inst, lights, state, leaves, controls, THREE, get walk() { return walk; }, set walk(v) { walk = v; } };
  document.documentElement.classList.add('ready'); renderer.setAnimationLoop(tick);
}).catch((e) => { console.error(e); fail('This piece needs WebGL 2, which this browser has turned off or doesn’t support. Try a current version of Chrome, Safari or Firefox.'); });
