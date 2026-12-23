// The figure, as pure numbers. Nothing here knows about Three.js.
//
// Art coordinates: x to the right, y away from the viewer, circle radius 1.
// Point 9 is at the top and the points run clockwise, 40 degrees apart.

export const DEG = Math.PI / 180;
export const polar = (deg, r = 1) => [r * Math.sin(deg * DEG), r * Math.cos(deg * DEG)];
export const angleOf = (n) => (n % 9) * 40;
export const point = (n, r = 1) => polar(angleOf(n), r);

// 1/7 = 0.142857..., the order in which the six-pointed line is drawn.
export const HEXAD = [1, 4, 2, 8, 5, 7];
export const TRIAD = [9, 3, 6];

// Where the hexad's lines cross each virtue's axis: 1 / (2 cos 20°).
export const BALANCE_R = 1 / (2 * Math.cos(20 * DEG));
// Distance from the centre to the chord joining a virtue's excess and deficiency.
export const HINGE_R = Math.cos(40 * DEG);
export const HINGE_HALF = Math.sin(40 * DEG);
// Height of a leaf above its hinge. Equal on both sides, which is why it folds true.
export const LEAF_H = 1 - HINGE_R;

export const LEAVES = [
  { id: 9, axis: 0, ends: [8, 1] },
  { id: 3, axis: 120, ends: [2, 4] },
  { id: 6, axis: 240, ends: [5, 7] },
];

export function cross(a, b, c, d) {
  const den = (a[0] - b[0]) * (c[1] - d[1]) - (a[1] - b[1]) * (c[0] - d[0]);
  const p = a[0] * b[1] - a[1] * b[0];
  const q = c[0] * d[1] - c[1] * d[0];
  return [(p * (c[0] - d[0]) - (a[0] - b[0]) * q) / den, (p * (c[1] - d[1]) - (a[1] - b[1]) * q) / den];
}

export function mirror(p, a, b) {
  const dx = b[0] - a[0], dy = b[1] - a[1];
  const t = ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / (dx * dx + dy * dy);
  return [2 * (a[0] + t * dx) - p[0], 2 * (a[1] + t * dy) - p[1]];
}

// The hexad as one closed walk, addressed by distance travelled.
export const WALK = (() => {
  const nodes = HEXAD.map((n) => ({ n, p: point(n) }));
  let s = 0;
  const segs = nodes.map((a, i) => {
    const b = nodes[(i + 1) % nodes.length];
    const len = Math.hypot(b.p[0] - a.p[0], b.p[1] - a.p[1]);
    const seg = { from: a.n, to: b.n, a: a.p, b: b.p, len, start: s };
    s += len;
    return seg;
  });
  return { segs, total: s };
})();

export const wrap = (s) => ((s % WALK.total) + WALK.total) % WALK.total;

export function walkAt(s) {
  s = wrap(s);
  const seg = WALK.segs.find((g) => s < g.start + g.len) ?? WALK.segs.at(-1);
  const t = (s - seg.start) / seg.len;
  return { x: seg.a[0] + (seg.b[0] - seg.a[0]) * t, y: seg.a[1] + (seg.b[1] - seg.a[1]) * t, seg, t };
}

export const walkStart = (n) => WALK.segs.find((g) => g.from === n).start;

// The nearest place on the walk to p, looking only a short way either side of s
// so that a dragged light never jumps lines where two of them cross.
export function walkNearest(p, s, reach = 0.22) {
  let best = s, bd = Infinity;
  for (let i = -40; i <= 40; i++) {
    const c = s + (i / 40) * reach;
    const q = walkAt(c);
    const d = (q.x - p[0]) ** 2 + (q.y - p[1]) ** 2;
    if (d < bd - 1e-12) { bd = d; best = c; }
  }
  return wrap(best);
}
