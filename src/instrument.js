// The object: a round plate, three hinged leaves, nine stones and a nine-bladed
// iris. One unit is the radius of the figure's circle.
import * as THREE from 'three';
import { LEAVES, HINGE_R, HINGE_HALF, LEAF_H, polar, point, DEG } from './geometry.js';
import { plateLayers, leafLayers, leafUV, PLATE_S, HOLE_R } from './art.js';
import { POINTS } from './content.js';
import { lit } from './light.js';

export const LEAF_T = 0.016, AXIS_Y = 0.0102;
export const TABLE_Y = -0.105;
const at = ([x, y], h = 0) => new THREE.Vector3(x, h, -y);

function metal(maps, rooms, extra) {
  return lit(new THREE.MeshStandardMaterial({ map: maps.map, metalnessMap: maps.orm, roughnessMap: maps.orm, aoMap: maps.orm, normalMap: maps.normal, metalness: 1, roughness: 1, aoMapIntensity: 1, ...extra }), rooms);
}

function plateGeometry() {
  // Turned profile, from the lip of the centre hole out over the rim and under.
  const prof = [[HOLE_R, -.07], [HOLE_R, -.006], [HOLE_R + .002, -.002], [HOLE_R + .006, 0], [.6, 0], [1.056, 0], [1.060, .001], [1.069, .0155], [1.074, .018], [1.336, .018], [1.345, .0165], [1.352, .012], [1.356, .004], [1.357, -.004], [1.357, -.05], [1.354, -.060], [1.345, -.068], [1.33, -.07], [HOLE_R, -.07]];
  const N = 256, pos = [], nor = [], uv = [], idx = [];
  let row = 0;
  for (let i = 0; i < prof.length - 1; i++) {
    const [r0, y0] = prof[i], [r1, y1] = prof[i + 1], l = Math.hypot(r1 - r0, y1 - y0);
    const n = [-(y1 - y0) / l, (r1 - r0) / l];
    const nn = (k) => { // smooth across small bevel segments, crisp across long ones
      const j = k + 1; if (j < 0 || j > prof.length - 2) return n;
      const a = prof[Math.min(i, j)], b = prof[Math.min(i, j) + 1], c = prof[Math.max(i, j) + 1];
      const la = Math.hypot(b[0] - a[0], b[1] - a[1]), lc = Math.hypot(c[0] - b[0], c[1] - b[1]);
      if (la > .03 && lc > .03) return n;
      const n1 = [-(b[1] - a[1]) / la, (b[0] - a[0]) / la], n2 = [-(c[1] - b[1]) / lc, (c[0] - b[0]) / lc];
      if (la > .03) return n1; if (lc > .03) return n2;
      const s = [n1[0] + n2[0], n1[1] + n2[1]], q = Math.hypot(...s) || 1; return [s[0] / q, s[1] / q];
    };
    for (const [r, y, q] of [[r0, y0, nn(i - 2)], [r1, y1, nn(i)]]) for (let k = 0; k <= N; k++) {
      const a = k / N * Math.PI * 2, c = Math.cos(a), s = Math.sin(a);
      pos.push(r * c, y, r * s); nor.push(q[0] * c, q[1], q[0] * s); uv.push((r * c / PLATE_S + 1) / 2, (-r * s / PLATE_S + 1) / 2);
    }
    for (let k = 0; k < N; k++) { const a = row + k, b = a + N + 1; idx.push(a, a + 1, b, a + 1, b + 1, b); }
    row += 2 * (N + 1);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx);
  return g;
}

function leafGeometry(i) {
  const base = .0175, inset = .0165, R = .05, cutX = .088;
  // right-hand edge from (HALF,0) to (0,H), moved inward
  const L = Math.hypot(HINGE_HALF, LEAF_H), ex = -HINGE_HALF / L, ey = LEAF_H / L, nx = -ey, ny = ex;
  const o = [HINGE_HALF + nx * inset, ny * inset];
  const pt = (t) => [o[0] + ex * t, o[1] + ey * t];
  // where that edge meets the round lug that holds the stone
  const f = [o[0], o[1] - LEAF_H], b = f[0] * ex + f[1] * ey, c = f[0] ** 2 + f[1] ** 2 - R * R, tHit = -b - Math.sqrt(b * b - c);
  const hit = pt(tHit), a0 = Math.atan2(hit[1] - LEAF_H, hit[0]);
  const x0 = HINGE_HALF - cutX, tCut = (x0 - o[0]) / ex, cut = pt(tCut);
  const s = new THREE.Shape();
  s.moveTo(-x0, base); s.lineTo(x0, base); s.lineTo(...cut); s.lineTo(...hit);
  s.absarc(0, LEAF_H, R, a0, Math.PI - a0, false);
  s.lineTo(-cut[0], cut[1]); s.closePath();
  const h = new THREE.Path(); h.absarc(0, LEAF_H, .0325, 0, Math.PI * 2, true); s.holes.push(h);
  const bv = .0028;
  const g = new THREE.ExtrudeGeometry(s, { depth: LEAF_T - 2 * bv, bevelEnabled: true, bevelThickness: bv, bevelSize: bv, bevelOffset: -bv, bevelSegments: 3, curveSegments: 40 });
  g.translate(0, 0, -LEAF_T / 2 + bv);
  const p = g.attributes.position, n = g.attributes.normal, uv = g.attributes.uv;
  for (let k = 0; k < p.count; k += 3) {
    const nz = (n.getZ(k) + n.getZ(k + 1) + n.getZ(k + 2)) / 3, tile = nz < -.05 ? i + 3 : i;
    for (let j = k; j < k + 3; j++) uv.setXY(j, ...leafUV(tile, p.getX(j), p.getY(j)));
  }
  g.rotateX(-Math.PI / 2);
  return g;
}

function cabochon(r, h) {
  const pts = []; for (let i = 0; i <= 18; i++) { const a = i / 18 * Math.PI / 2; pts.push(new THREE.Vector2(r * Math.cos(a), h * Math.sin(a))); }
  pts[18].x = 0;
  return new THREE.LatheGeometry(pts, 40);
}

export function buildInstrument(baker, rooms, size) {
  const root = new THREE.Group(), k = size / 4096;
  const pm = baker.metal(plateLayers(size), [2 * PLATE_S, 2 * PLATE_S], 5.2 * k);
  const lm = baker.metal(leafLayers(size / 2), [1.34, 2.68], 5.2 * k);
  const plateMat = metal(pm, rooms), leafMat = metal(lm, rooms);
  const brass = lit(new THREE.MeshStandardMaterial({ color: 0xdcae62, metalness: 1, roughness: .3 }), rooms);
  const gold = lit(new THREE.MeshStandardMaterial({ color: 0xf3c566, metalness: 1, roughness: .24 }), rooms);
  const steel = lit(new THREE.MeshStandardMaterial({ color: 0xa89f92, metalness: 1, roughness: .34, side: THREE.DoubleSide }), rooms);
  const gem = (color, extra) => lit(new THREE.MeshPhysicalMaterial({ color, roughness: .22, clearcoat: 1, clearcoatRoughness: .05, ...extra }), rooms, 1.2);
  const stones = {
    '+': gem(0x9c1d10, { emissive: 0x3a0400, emissiveIntensity: .25 }),   // carnelian
    '−': gem(0x163f94, {}),                                             // lapis
    '∗': gem(0x0b0a0c, {}),                                             // onyx
    pearl: gem(0xe9e1d2, { roughness: .32, sheen: .6, sheenColor: new THREE.Color(0xffd9d0) }),
  };
  const mesh = (g, m, parent = root, cast = true) => { const o = new THREE.Mesh(g, m); o.castShadow = cast; o.receiveShadow = true; parent.add(o); return o; };

  mesh(plateGeometry(), plateMat);
  for (const a of [0, 90, 180, 270]) mesh(new THREE.CylinderGeometry(.06, .05, -TABLE_Y - .068, 24), brass).position.copy(at(polar(a + 45, 1.12), (TABLE_Y - .068) / 2));

  const cab = cabochon(.0315, .024), bez = new THREE.TorusGeometry(.036, .0062, 12, 48).rotateX(Math.PI / 2);
  for (const n of [1, 2, 4, 5, 7, 8]) {
    const g = new THREE.Group(); g.position.copy(at(point(n), .002)); root.add(g);
    mesh(cab, stones[POINTS[n].sign], g); mesh(bez, gold, g).position.y = .003;
  }

  const barrel = new THREE.CylinderGeometry(.0122, .0122, .0415, 20).rotateZ(Math.PI / 2);
  const pin = new THREE.CylinderGeometry(.0045, .0045, .146, 12).rotateZ(Math.PI / 2);
  const tab = new THREE.BoxGeometry(.0405, .012, .02);
  const lug = new THREE.TorusGeometry(.0335, .0045, 10, 48).rotateX(Math.PI / 2);
  const leaves = LEAVES.map((l, i) => {
    const frame = new THREE.Group(); frame.position.copy(at(polar(l.axis, HINGE_R), AXIS_Y)); frame.rotation.y = -l.axis * DEG; root.add(frame);
    const arm = new THREE.Group(); frame.add(arm);
    const body = mesh(leafGeometry(i), leafMat, arm);
    const tip = new THREE.Group(); tip.position.z = -LEAF_H; arm.add(tip);
    mesh(cab, stones['∗'], tip); mesh(cab, stones.pearl, tip).rotation.x = Math.PI;
    for (const s of [-1, 1]) mesh(lug, gold, tip).position.y = s * LEAF_T / 2;
    for (const x of [-.475, .475]) {
      mesh(pin, steel, frame).position.x = x;
      for (const d of [-1, 0, 1]) { const b = mesh(barrel, brass, d ? frame : arm); b.position.x = x + d * .0425; if (!d) mesh(tab, brass, arm).position.set(x, 0, -.0165); }
    }
    return { ...l, i, frame, arm, body, tip, angle: 0, vel: 0, goal: 0 };
  });

  // Iris: nine crescents, each turning on its own pin.
  const iris = new THREE.Group(); iris.position.y = -.026; root.add(iris);
  const rho = .137, out = .205, rp = .172, span = 158 * DEG;
  const sh = new THREE.Shape(); sh.absarc(0, 0, out, -.12, span, false); sh.absarc(0, 0, rho, span, -.12, true); sh.closePath();
  const bg = new THREE.ExtrudeGeometry(sh, { depth: .0012, bevelEnabled: true, bevelThickness: .0006, bevelSize: .0008, bevelSegments: 1, curveSegments: 48 }).translate(-rp, 0, 0).rotateX(-Math.PI / 2);
  const blades = Array.from({ length: 9 }, (_, i) => {
    const g = new THREE.Group(); g.rotation.y = -i * 40 * DEG; iris.add(g);
    const tilt = new THREE.Group(); tilt.position.x = rp; tilt.rotation.x = .052; g.add(tilt);
    return mesh(bg, steel, tilt, false);
  });
  const shut = 2 * Math.asin(rho / (2 * rp)) + .05;

  // What the open centre holds: nothing but light.
  const well = new THREE.Mesh(new THREE.CircleGeometry(.14, 64).rotateX(-Math.PI / 2), new THREE.ShaderMaterial({
    uniforms: { glow: { value: 0 } },
    vertexShader: 'varying vec2 u; void main(){ u=uv*2.-1.; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    fragmentShader: `uniform float glow; varying vec2 u; void main(){ float r=length(u); vec3 c=mix(vec3(1.,.93,.78),vec3(1.,.62,.24),smoothstep(.45,1.,r)); gl_FragColor=vec4(c*glow*(1.35-.8*r*r),1.);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }` }));
  well.position.y = -.062; root.add(well);

  return { root, leaves, well, setIris(o) { blades.forEach((b) => (b.rotation.y = shut * (1 - o))); } };
}

export function buildTable(baker, rooms, size) {
  const m = baker.stone(size);
  for (const t of Object.values(m)) t.repeat.set(1, 1);
  const g = new THREE.PlaneGeometry(30, 30).rotateX(-Math.PI / 2), uv = g.attributes.uv, p = g.attributes.position;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, p.getX(i) / 5.2 + .37, -p.getZ(i) / 5.2 + .61);
  const t = new THREE.Mesh(g, lit(new THREE.MeshStandardMaterial({ map: m.map, roughnessMap: m.orm, normalMap: m.normal, metalness: 0, roughness: 1 }), rooms, .8));
  t.position.y = TABLE_Y; t.receiveShadow = true;
  return t;
}
