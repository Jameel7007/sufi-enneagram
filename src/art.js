// The engraver. Every surface is drawn three times with the same strokes:
// once for colour, once for material (tarnish, roughness, metalness), once for
// height. A GPU pass (bake.js) then turns those into the maps the metal uses.
import { DEG, polar, point, cross, HEXAD, TRIAD, LEAVES, BALANCE_R, HINGE_R, HINGE_HALF, LEAF_H } from './geometry.js';
import { POINTS, VIRTUES, JUSTICE } from './content.js';

export const PLATE_S = 1.36;              // half-width of the plate map, in figure units
export const LEAF_X = 0.67, LEAF_Y0 = -0.07, LEAF_Y1 = 0.376; // leaf tile bounds
export const RIM = { r0: 1.095, r1: 1.325 };
export const HOLE_R = 0.128;

// colour, [tarnish, roughness, metalness], height
const M = {
  brass:   ['#dcb068', [90, 92, 255], 150],
  polish:  ['#e2b76c', [30, 66, 255], 140],
  bed:     ['#d2a45c', [70, 74, 255], 118],
  field:   ['#a98350', [120, 112, 255], 128],
  matte:   ['#5d4526', [170, 160, 235], 96],
  silver:  ['#ebe8e0', [16, 62, 255], 168],
  copper:  ['#e88e66', [24, 74, 255], 164],
  gold:    ['#f6c75c', [0, 58, 255], 166],
  black:   ['#0d0b0a', [0, 205, 0], 92],
  cut:     ['#4a321a', [255, 170, 200], 40],
  tarnish: ['#8c8478', [255, 118, 255], 150],
  oldcut:  ['#241f1a', [255, 175, 120], 60],
};
const MODES = 3;
const style = (m, mode) => (mode === 0 ? M[m][0] : mode === 1 ? `rgb(${M[m][1].join(',')})` : `rgb(${M[m][2]},${M[m][2]},${M[m][2]})`);

const EN = '"Gentium Book Plus"', FA = '"Reem Kufi"';

class Pen {
  constructor(ctx, mode, ppu) { Object.assign(this, { ctx, mode, ppu }); }
  fill(m) { this.ctx.fillStyle = style(m, this.mode); this.ctx.fill(); }
  stroke(m, w) { this.ctx.strokeStyle = style(m, this.mode); this.ctx.lineWidth = w; this.ctx.stroke(); }
  disc(x, y, r) { this.ctx.beginPath(); this.ctx.arc(x, y, r, 0, 7); }
  ring(r0, r1, m) { const c = this.ctx; c.beginPath(); c.arc(0, 0, r1, 0, Math.PI * 2); c.closePath(); c.moveTo(r0, 0); c.arc(0, 0, r0, Math.PI * 2, 0, true); c.closePath(); this.fill(m); }
  poly(pts, close) { const c = this.ctx; c.beginPath(); pts.forEach((p, i) => (i ? c.lineTo(...p) : c.moveTo(...p))); if (close) c.closePath(); }
  // An inlaid wire: a cut channel of black compound with the metal set in it.
  wire(pts, m, w, { close = false, edge = 0.0065, bed = 'black' } = {}) {
    this.ctx.lineJoin = 'miter'; this.ctx.lineCap = 'butt';
    this.poly(pts, close); this.stroke(bed, w + edge * 2);
    this.poly(pts, close); this.stroke(m, w);
  }
  // Straight text rendered to a scratch canvas, so Persian keeps its joins.
  glyphs(text, font, size, m, weight = 400) {
    const k = this.ppu, pad = size * 0.9;
    const s = document.createElement('canvas'), c = s.getContext('2d');
    const f = `${weight} ${size * k}px ${font}`;
    c.font = f;
    const w = c.measureText(text).width / k;
    s.width = Math.ceil((w + pad * 2) * k); s.height = Math.ceil(size * 2.4 * k);
    c.font = f; c.textAlign = 'center'; c.textBaseline = 'alphabetic';
    c.direction = font === FA ? 'rtl' : 'ltr';
    c.fillStyle = style(m, this.mode);
    c.fillText(text, s.width / 2, s.height * 0.62);
    return { s, w, k };
  }
  // Text along an arc. flip = letters stand toward the centre, for the lower half.
  arcText(text, font, size, m, deg, r, { max = 9, flip = false, weight } = {}) {
    let g = this.glyphs(text, font, size, m, weight);
    if (g.w > max) g = this.glyphs(text, font, size * (max / g.w), m, weight);
    const c = this.ctx, { s, k } = g, base = s.height * 0.62;
    for (let i = 0; i < s.width; i++) {
      const off = (i + 0.5 - s.width / 2) / k;
      const a = (flip ? deg - off / r / DEG : deg + off / r / DEG) * DEG;
      c.save();
      c.rotate(-a);
      c.translate(0, r);
      c.scale(flip ? -1 / k : 1 / k, flip ? 1 / k : -1 / k);
      c.drawImage(s, i, 0, 1, s.height, -0.7, -base, 1.4, s.height);
      c.restore();
    }
  }
  flatText(text, font, size, m, x, y, { max = 9, weight } = {}) {
    let g = this.glyphs(text, font, size, m, weight);
    if (g.w > max) g = this.glyphs(text, font, size * (max / g.w), m, weight);
    const c = this.ctx, { s, k } = g;
    c.save(); c.translate(x, y); c.scale(1 / k, -1 / k);
    c.drawImage(s, -s.width / 2, -s.height * 0.62); c.restore();
  }
  // A split-leaf scroll, the filler of Khorasan inlay.
  scroll(x, y, r, turn, dir, m) {
    const c = this.ctx;
    c.save(); c.translate(x, y); c.rotate(turn); c.scale(dir, 1);
    c.lineCap = 'round';
    c.beginPath();
    for (let i = 0; i <= 60; i++) {
      const t = i / 60, a = t * Math.PI * 3.1, q = r * (1 - t * 0.8);
      const px = q * Math.cos(a), py = q * Math.sin(a);
      i ? c.lineTo(px, py) : c.moveTo(px, py);
    }
    this.stroke(m, r * 0.11);
    for (const [t, side, len] of [[0.1, 1, .5], [0.26, -1, .34], [0.42, 1, .34], [0.6, -1, .24], [0.99, 1, .34]]) {
      const a = t * Math.PI * 3.1, q = r * (1 - t * 0.8);
      c.save(); c.translate(q * Math.cos(a), q * Math.sin(a)); c.rotate(a + Math.PI / 2 + side * -0.75);
      const l = r * len;
      c.beginPath(); c.moveTo(0, 0); c.quadraticCurveTo(l * .45, side * l * .5, l, 0); c.quadraticCurveTo(l * .45, side * -l * .16, 0, 0);
      this.fill(m); c.restore();
    }
    c.restore();
  }
  rosette(x, y, r, n, m, turn = 0) {
    const c = this.ctx;
    c.save(); c.translate(x, y); c.rotate(turn);
    for (let i = 0; i < n; i++) {
      c.save(); c.rotate((i / n) * Math.PI * 2);
      c.beginPath(); c.moveTo(0, r * .22); c.quadraticCurveTo(r * .34, r * .62, 0, r); c.quadraticCurveTo(-r * .34, r * .62, 0, r * .22);
      this.fill(m); c.restore();
    }
    this.disc(0, 0, r * .16); this.fill(m);
    c.restore();
  }
}

function seeded(seed) { return () => ((seed = (seed * 16807) % 2147483647) / 2147483647); }
const FA_NUM = '۰۱۲۳۴۵۶۷۸۹';

function drawPlate(p) {
  const { ctx: c } = p;
  c.beginPath(); c.rect(-2, -2, 4, 4); p.fill('brass');

  // Ground of the figure: ring-matting, tiny circles struck with a hollow punch.
  p.disc(0, 0, 1.052); p.fill('field');
  const rnd = seeded(9), step = 0.0178;
  c.beginPath();
  for (let j = -66; j <= 66; j++) for (let i = -60; i <= 60; i++) {
    const x = (i + (j & 1) / 2) * step + (rnd() - .5) * .003, y = j * step * .87 + (rnd() - .5) * .003;
    const d = Math.hypot(x, y); if (d > 1.036 || d < 0.26) continue;
    c.moveTo(x + .0056, y); c.arc(x, y, .0056, 0, 7);
  }
  p.stroke('matte', 0.0030);

  // The three divisions of the self: brain, heart, gut.
  for (const a of [60, 180, 300]) { p.poly([polar(a, .24), polar(a, 1.05)]); p.stroke('cut', .0085); p.poly([polar(a + .28, .24), polar(a + .28, 1.05)]); p.stroke('brass', .003); }

  // Each leaf's two beds: where it lies missing, and where it lies in balance.
  for (const l of LEAVES) {
    const [a, b] = l.ends.map((n) => point(n)), o = point(l.id), i = polar(l.axis, BALANCE_R);
    p.poly([a, o, b, i], true); p.fill('bed');
    // The straight run of the 3-6-9 line crosses the inner bed, so redraw order matters: beds first.
    p.poly([a, o, b, i], true); p.stroke('cut', .006);
  }

  p.disc(0, 0, 1); p.stroke('black', .021); p.disc(0, 0, 1); p.stroke('silver', .0095);
  p.wire(TRIAD.map((n) => polar(n * 40, BALANCE_R)), 'gold', .0095, { close: true, edge: .004 });
  p.wire(TRIAD.map((n) => point(n)), 'copper', .0185, { close: true });
  p.wire(HEXAD.map((n) => point(n)), 'silver', .0275, { close: true });
  // Weave: the copper line passes over the silver at every second crossing.
  const tri = TRIAD.map((n, k) => [point(n), point(TRIAD[(k + 1) % 3])]);
  for (const [a, b] of tri) {
    const hits = [];
    HEXAD.forEach((n, k) => {
      const u = point(n), v = point(HEXAD[(k + 1) % 6]), q = cross(a, b, u, v);
      const t = ((q[0] - a[0]) * (b[0] - a[0]) + (q[1] - a[1]) * (b[1] - a[1])) / ((b[0] - a[0]) ** 2 + (b[1] - a[1]) ** 2);
      if (Math.hypot(...q) < .999 && t > 0 && t < 1) hits.push(t);
    });
    hits.sort((x, y) => x - y).forEach((t, k) => {
      if (k % 2) return;
      const at = (s) => [a[0] + (b[0] - a[0]) * s, a[1] + (b[1] - a[1]) * s];
      p.wire([at(t - .021), at(t + .021)], 'copper', .0185);
    });
  }
  // Seats for the stone at either end of a leaf's swing.
  for (const l of LEAVES) for (const q of [point(l.id), polar(l.axis, BALANCE_R)]) {
    p.disc(...q, .052); p.fill('polish'); p.disc(...q, .052); p.stroke('cut', .006); p.disc(...q, .036); p.fill('cut');
  }

  // Collar around the centre.
  p.ring(.125, .252, 'polish'); p.ring(.146, .238, 'black');
  for (const r of [.146, .238]) { p.disc(0, 0, r); p.stroke('gold', .0055); }
  p.arcText(JUSTICE.fa, FA, .078, 'gold', 0, .172, { weight: 600 });
  p.arcText(JUSTICE.name, EN, .056, 'gold', 180, .2085, { flip: true, weight: 700 });
  for (const a of [90, 270]) p.rosette(...polar(a, .192), .03, 6, 'gold');

  // The rim.
  p.ring(1.052, 1.4, 'polish');
  p.ring(RIM.r0, RIM.r1, 'black');
  for (const [r, w] of [[RIM.r0, .008], [RIM.r1, .008]]) { p.disc(0, 0, r); p.stroke('silver', w); }
  for (let n = 1; n <= 9; n++) {
    const deg = n * 40 % 360, flip = deg > 100 && deg < 260, pt = POINTS[n];
    const h = 14.6 * DEG, a0 = Math.PI / 2 - deg * DEG, r0 = 1.112, r1 = 1.308, mid = (r0 + r1) / 2;
    c.beginPath(); c.arc(0, 0, r1, a0 - h, a0 + h); c.lineTo(...[mid * Math.cos(a0 + h * 1.14), mid * Math.sin(a0 + h * 1.14)]);
    c.arc(0, 0, r0, a0 + h, a0 - h, true); c.lineTo(...[mid * Math.cos(a0 - h * 1.14), mid * Math.sin(a0 - h * 1.14)]); c.closePath();
    c.lineJoin = 'round'; p.stroke('gold', .007);
    const s = flip ? -1 : 1;
    p.arcText(pt.fa, FA, .098, 'silver', deg, flip ? 1.182 : 1.216, { flip, max: .40, weight: 600 });
    p.arcText(pt.name, EN, .054, 'gold', deg, flip ? 1.289 : 1.132, { flip, max: .47, weight: 700 });
    p.arcText(String(n), EN, .09, 'gold', deg - s * 12.4, flip ? 1.236 : 1.187, { flip, weight: 700 });
    p.arcText(FA_NUM[n], FA, .09, 'gold', deg + s * 12.4, flip ? 1.236 : 1.187, { flip, weight: 600 });
    // Knots between cartouches; the three on the divisions are gold.
    const g = deg + 20, main = g % 120 === 60;
    const q = polar(g, mid);
    p.disc(...q, .058); p.stroke(main ? 'gold' : 'brass', .006);
    p.rosette(...q, .05, main ? 9 : 6, main ? 'gold' : 'silver', -g * DEG);
    for (const e of [-1, 1]) for (const o of [-1, 1]) {
      const z = polar(g + e * 2.55, mid + o * .077);
      p.scroll(...z, .027, -g * DEG + (o > 0 ? 0 : Math.PI), e * o, 'brass');
    }
  }
}

// Local leaf coordinates: x along the hinge, y outward from it.
function drawLeaf(p, leaf, back) {
  const { ctx: c } = p, H = LEAF_H, half = HINGE_HALF;
  c.beginPath(); c.rect(-LEAF_X, LEAF_Y0, LEAF_X * 2, LEAF_Y1 - LEAF_Y0); p.fill(back ? 'polish' : 'tarnish');
  const edge = [[-half, 0], [0, H], [half, 0]];
  const cut = back ? 'cut' : 'oldcut';
  // engraved border, parallel to the edges
  c.save(); p.poly(edge, true); c.clip();
  p.poly(edge, true); p.stroke(back ? 'gold' : 'tarnish', .044); p.poly([[-half * .80, .034], [0, H * .885], [half * .80, .034]]); p.stroke(cut, .004);
  c.restore();
  const w = (1 - HINGE_R) * Math.tan(30 * DEG);
  if (!back) {
    // The corner of the 3-6-9 line that belongs to this leaf.
    p.wire([[-w * 1.3, -LEAF_H * .3], [0, H], [w * 1.3, -LEAF_H * .3]], 'copper', .0185);
    for (const s of [-1, 1]) {
      p.scroll(s * .255, .066, .041, 0, s, 'oldcut'); p.scroll(s * .35, .053, .03, Math.PI, -s, 'oldcut'); p.scroll(s * .43, .042, .02, 0, s, 'oldcut');
      p.scroll(s * .162, .062, .021, Math.PI, -s, 'oldcut');
    }
    p.rosette(0, .075, .044, 9, 'oldcut');
    return;
  }
  // Folded: the copper line runs in under the leaf's edge, meets the hinge and
  // turns back to the stone, as light turns at a mirror.
  const t30 = Math.tan(30 * DEG);
  for (const s of [-1, 1]) p.wire([[s * (w + H * t30), H], [s * w, 0], [0, H]], 'copper', .0185);
  // Text is read from above with the leaf turned over, so y is mirrored.
  const v = VIRTUES[leaf.id], up = leaf.id === 9;
  c.save(); c.scale(1, -1); if (!up) c.rotate(Math.PI);
  const y = up ? -.071 : .035;
  p.flatText(v.name, EN, .064, 'black', -.29, y, { max: .19, weight: 700 });
  p.flatText(v.fa, FA, .078, 'black', .285, y, { max: .17, weight: 600 });
  c.restore();
  p.rosette(0, .07, .04, 9, 'black');
}

export async function loadFonts() {
  const faces = [`400 40px ${EN}`, `700 40px ${EN}`];
  const jobs = faces.map((f) => document.fonts.load(f, 'Perplexity ḥ ṭ ʿ ā ī ∗'));
  jobs.push(document.fonts.load(`600 40px ${FA}`, 'حیرت'), document.fonts.load(`400 40px ${FA}`, 'حیرت'));
  await Promise.all(jobs);
}

const canvas = (w, h) => { const s = document.createElement('canvas'); s.width = w; s.height = h; return s; };

export function plateLayers(size) {
  return Array.from({ length: MODES }, (_, mode) => {
    const s = canvas(size, size), c = s.getContext('2d'), k = size / (2 * PLATE_S);
    c.setTransform(k, 0, 0, -k, size / 2, size / 2);
    drawPlate(new Pen(c, mode, k));
    return s;
  });
}

// Six tiles stacked top to bottom: front 9, front 3, front 6, back 9, back 3, back 6.
export function leafLayers(width) {
  const k = width / (2 * LEAF_X), th = Math.round((LEAF_Y1 - LEAF_Y0) * k), H = width * 2;
  return Array.from({ length: MODES }, (_, mode) => {
    const s = canvas(width, H), c = s.getContext('2d');
    for (let i = 0; i < 6; i++) {
      c.save();
      c.setTransform(1, 0, 0, 1, 0, 0); c.beginPath(); c.rect(0, i * (H / 6), width, H / 6); c.clip();
      c.setTransform(k, 0, 0, -k, width / 2, i * (H / 6) + th + LEAF_Y0 * k);
      drawLeaf(new Pen(c, mode, k), LEAVES[i % 3], i > 2);
      c.restore();
    }
    return s;
  });
}
// uv of a local leaf point in that atlas
export function leafUV(tile, x, y) {
  const k = 1 / (2 * LEAF_X);
  return [(x + LEAF_X) * k, 1 - (tile / 6 + ((LEAF_Y1 - y) * k) / 2)];
}
