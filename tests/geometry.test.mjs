import test from 'node:test';
import assert from 'node:assert/strict';
import * as G from '../src/geometry.js';
import { POINTS, VIRTUES } from '../src/content.js';
const near = (a, b, e = 1e-12) => assert.ok(Math.abs(a - b) < e, `${a} vs ${b}`);
const P = (n) => G.point(n);

test('hexad order is the repeating decimal of 1/7', () => {
  assert.equal(G.HEXAD.join(''), (1 / 7).toFixed(6).slice(2));
});
test('each virtue sits where two hexad lines meet its axis', () => {
  const c9 = G.cross(P(1), P(7), P(8), P(2));
  near(c9[0], 0); near(c9[1], G.BALANCE_R);
  const c3 = G.cross(P(1), P(4), [0, 0], P(3)), c6 = G.cross(P(8), P(5), [0, 0], P(6));
  near(Math.hypot(...c3), G.BALANCE_R); near(Math.hypot(...c6), G.BALANCE_R);
});
test('folding a leaf over its hinge lands the rim point exactly on the virtue', () => {
  for (const l of G.LEAVES) {
    const m = G.mirror(P(l.id), P(l.ends[0]), P(l.ends[1]));
    const b = G.polar(l.axis, G.BALANCE_R);
    near(m[0], b[0]); near(m[1], b[1]);
  }
});
test('leaf ends are that virtue’s excess and deficiency', () => {
  for (const l of G.LEAVES) {
    for (const n of l.ends) assert.equal(POINTS[n].of, l.id);
    assert.deepEqual(l.ends.map((n) => POINTS[n].sign).sort(), ['+', '−'].sort());
    assert.equal(POINTS[l.id].sign, '∗');
    assert.ok(VIRTUES[l.id]);
  }
});
test('signs match Bakhtiar’s published figure', () => {
  assert.equal([1,2,3,4,5,6,7,8,9].map((n) => POINTS[n].sign).join(''), '+−∗+−∗+−∗');
});
test('folded leaves never overlap', () => {
  const tri = G.LEAVES.map((l) => [P(l.ends[0]), P(l.ends[1]), G.polar(l.axis, G.BALANCE_R)]);
  const inside = (p, t) => { const s = t.map((a, i) => { const b = t[(i + 1) % 3]; return Math.sign((b[0]-a[0])*(p[1]-a[1])-(b[1]-a[1])*(p[0]-a[0])); }); return s.every((v) => v === s[0]); };
  for (let i = 0; i < 3; i++) for (let u = .02; u < 1; u += .02) for (let v = .02; u + v < 1; v += .02) {
    const t = tri[i], w = 1 - u - v, p = [0, 1].map((k) => t[0][k]*u + t[1][k]*v + t[2][k]*w);
    for (let j = 0; j < 3; j++) if (j !== i) assert.ok(!inside(p, tri[j]));
  }
});
test('the walk is continuous, closed and visits the six points in order', () => {
  let prev = G.walkAt(0);
  for (let s = .01; s < G.WALK.total + .02; s += .01) { const q = G.walkAt(s); assert.ok(Math.hypot(q.x-prev.x, q.y-prev.y) < .0101); prev = q; }
  for (const n of G.HEXAD) { const q = G.walkAt(G.walkStart(n)), p = P(n); near(q.x, p[0]); near(q.y, p[1]); }
});
test('dragging the light through a crossing stays on its own line', () => {
  let s = G.walkStart(1) + .1;
  const seg = G.WALK.segs[0];
  for (let t = .1; t < .95; t += .01) { s = G.walkNearest([seg.a[0]+(seg.b[0]-seg.a[0])*t, seg.a[1]+(seg.b[1]-seg.a[1])*t], s); assert.equal(G.walkAt(s).seg.from, 1); }
});
