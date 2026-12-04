// ---------- shared constants and pure helpers (no DOM here) ----------
const TAU = Math.PI * 2;
const WORLD_W = 840, WORLD_H = 600, CURB = 16;
const UP = -Math.PI / 2, DOWN = Math.PI / 2, LEFT = Math.PI, RIGHT = 0;
const MAX_STEER = 0.6; // front wheel angle at full lock, radians

const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const cap = s => (s ? s.charAt(0).toUpperCase() + s.slice(1) : s);

function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
function makeRng(seed) {
  const r = mulberry32(seed);
  r.int = (a, b) => a + Math.floor(r() * (b - a + 1));
  r.pick = arr => arr[Math.floor(r() * arr.length)];
  r.shuffle = arr => {
    const a = arr.slice();
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(r() * (i + 1));
      const t = a[i]; a[i] = a[j]; a[j] = t;
    }
    return a;
  };
  return r;
}

// ---------- geometry: oriented boxes {x, y, a, hl, hw} ----------
function obbCorners(o) {
  const c = Math.cos(o.a), s = Math.sin(o.a);
  const ax = c * o.hl, ay = s * o.hl, bx = -s * o.hw, by = c * o.hw;
  return [
    [o.x + ax + bx, o.y + ay + by], [o.x + ax - bx, o.y + ay - by],
    [o.x - ax - bx, o.y - ay - by], [o.x - ax + bx, o.y - ay + by]
  ];
}
function obbHit(A, B) {
  const dx = B.x - A.x, dy = B.y - A.y;
  const reach = A.hl + A.hw + B.hl + B.hw;
  if (dx * dx + dy * dy > reach * reach) return false;
  const ca = Math.cos(A.a), sa = Math.sin(A.a), cb = Math.cos(B.a), sb = Math.sin(B.a);
  const axes = [[ca, sa], [-sa, ca], [cb, sb], [-sb, cb]];
  for (let i = 0; i < 4; i++) {
    const ux = axes[i][0], uy = axes[i][1];
    const d = Math.abs(dx * ux + dy * uy);
    const ra = A.hl * Math.abs(ca * ux + sa * uy) + A.hw * Math.abs(-sa * ux + ca * uy);
    const rb = B.hl * Math.abs(cb * ux + sb * uy) + B.hw * Math.abs(-sb * ux + cb * uy);
    if (d > ra + rb) return false;
  }
  return true;
}
function obbCircleHit(O, cx, cy, r) {
  const c = Math.cos(O.a), s = Math.sin(O.a);
  const dx = cx - O.x, dy = cy - O.y;
  const lx = dx * c + dy * s, ly = -dx * s + dy * c;
  const ex = lx - clamp(lx, -O.hl, O.hl), ey = ly - clamp(ly, -O.hw, O.hw);
  return ex * ex + ey * ey < r * r;
}
function pointInObb(O, px, py, pad) {
  const c = Math.cos(O.a), s = Math.sin(O.a);
  const dx = px - O.x, dy = py - O.y;
  return Math.abs(dx * c + dy * s) <= O.hl + pad && Math.abs(-dx * s + dy * c) <= O.hw + pad;
}

// ---------- car model ----------
// The car pivots around its rear axle, like a real one. Position is the body centre.
function carSpec(L, W) { return { L, W, wb: L * 0.6, ro: L * 0.3, hl: L / 2 - 2, hw: W / 2 - 2 }; }
function carBox(x, y, a, spec) { return { x, y, a, hl: spec.hl, hw: spec.hw }; }
function stepCar(car, dist, steerAngle, spec) {
  const c = Math.cos(car.a), s = Math.sin(car.a);
  const rx = car.x - c * spec.ro + c * dist, ry = car.y - s * spec.ro + s * dist;
  const na = car.a + (dist / spec.wb) * Math.tan(steerAngle);
  return { x: rx + Math.cos(na) * spec.ro, y: ry + Math.sin(na) * spec.ro, a: na };
}

// How well a car box sits in a spot: n of 15 sample points inside, and whether it lines up.
function spotBox(s) { return s.box || (s.box = { x: s.x, y: s.y, a: s.a, hl: s.d / 2, hw: s.w / 2 }); }
function parkCheck(box, s, tolDeg) {
  const so = spotBox(s), c = Math.cos(box.a), sn = Math.sin(box.a);
  let n = 0;
  for (let i = -2; i <= 2; i++) {
    for (let j = -1; j <= 1; j++) {
      const lx = (box.hl * i) / 2, ly = box.hw * j;
      if (pointInObb(so, box.x + lx * c - ly * sn, box.y + lx * sn + ly * c, 4)) n++;
    }
  }
  const aligned = s.any ? true : Math.abs(Math.sin(box.a - s.a)) < Math.sin((tolDeg * Math.PI) / 180);
  return { n, aligned };
}

// Static collision: lot edge, solid boxes, round planters. Returns what was hit, or null.
const WALL = { kind: 'wall' };
function hitStatic(box, lv) {
  const cs = obbCorners(box);
  for (let i = 0; i < 4; i++) {
    const x = cs[i][0], y = cs[i][1];
    if (x < CURB || x > WORLD_W - CURB || y < CURB || y > WORLD_H - CURB) return WALL;
  }
  for (let i = 0; i < lv.solids.length; i++) if (obbHit(box, lv.solids[i])) return lv.solids[i];
  for (let i = 0; i < lv.rounds.length; i++) {
    const r = lv.rounds[i];
    if (obbCircleHit(box, r.x, r.y, r.r)) return r;
  }
  return null;
}
