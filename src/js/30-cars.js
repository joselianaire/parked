// ---------- cars: original designs, drawn from above with the nose along +x ----------
const FONT_D = '"Bungee","Arial Black",Impact,sans-serif';
const FONT_R = '"Andika",ui-rounded,"Trebuchet MS","Segoe UI",sans-serif';
const FONT_E = '"Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",sans-serif';

const PAINTS = [
  ['red', 'Red', '#e03a2f'], ['orange', 'Orange', '#f48a1d'], ['yellow', 'Yellow', '#f7c61a'], ['lime', 'Lime', '#8fd13f'],
  ['green', 'Green', '#2fa052'], ['teal', 'Teal', '#17a8a1'], ['sky', 'Sky blue', '#4db4f0'], ['blue', 'Blue', '#2c69e0'],
  ['navy', 'Navy', '#27346f'], ['purple', 'Purple', '#8a45c8'], ['pink', 'Pink', '#ff6eb0'], ['white', 'White', '#f3f5f8'],
  ['silver', 'Silver', '#a9b2be'], ['black', 'Black', '#2a2d33'], ['brown', 'Brown', '#8a5a33'],
  ['gold', 'Gold', '#e9b929', 45], ['rainbow', 'Rainbow', '#ff6eb0', 100]
];
const PAINT_HEX = {};
PAINTS.forEach(p => { PAINT_HEX[p[0]] = p[2]; });
const GLOWS = [['off', 'Off', null], ['blue', 'Blue', '#35c8ff'], ['green', 'Green', '#48ff7a'], ['pink', 'Pink', '#ff5fd2'],
  ['red', 'Red', '#ff4a3d'], ['gold', 'Gold', '#ffd23d'], ['purple', 'Purple', '#b06bff'], ['white', 'White', '#ffffff']];
const GLOW_HEX = {};
GLOWS.forEach(g => { GLOW_HEX[g[0]] = g[2]; });
const DECALS = [['none', 'None'], ['stripes', 'Racing stripes'], ['fat', 'Big stripe'], ['side', 'Side stripes'],
  ['flames', 'Flames'], ['star', 'Star'], ['number', 'Number']];
const TOPPERS = [['none', 'None'], ['surf', 'Surfboard'], ['siren', 'Siren'], ['bags', 'Luggage']];
const HORNS = [['beep', 'Beep beep'], ['truck', 'Big truck'], ['toot', 'Toot toot'], ['tune', 'Tune']];

// need = stars to unlock. cab = [windshield base, roof front, roof rear, rear window base] as fractions of length.
const CARS = {
  hatch: { name: 'Hatchback', need: 0, L: 76, W: 42, tf: 3, tr: 2, rf: 12, rr: 9, cab: [0.20, 0.05, -0.34, -0.43], cin: 4, rin: 7 },
  muscle: { name: 'Muscle Car', need: 0, L: 90, W: 44, tf: 2, tr: 3, rf: 9, rr: 8, cab: [0.07, -0.06, -0.25, -0.36], cin: 4, rin: 8, scoop: 1 },
  pickup: { name: 'Pickup Truck', need: 0, L: 92, W: 44, tf: 2, tr: 1, rf: 9, rr: 5, cab: [0.24, 0.13, -0.02, -0.08], cin: 4, rin: 7, bed: [-0.12, -0.47] },
  suv: { name: 'SUV', need: 6, L: 88, W: 46, tf: 2, tr: 1, rf: 10, rr: 8, cab: [0.21, 0.09, -0.37, -0.45], cin: 4, rin: 7, rails: 1 },
  roadster: { name: 'Convertible', need: 14, L: 82, W: 42, tf: 4, tr: 4, rf: 13, rr: 11, open: 1 },
  van: { name: 'Van', need: 24, L: 92, W: 46, tf: 1, tr: 1, rf: 9, rr: 6, cab: [0.39, 0.28, -0.42, -0.47], cin: 4, rin: 6, ribs: 1 },
  super: { name: 'Supercar', need: 36, L: 88, W: 46, tf: 8, tr: 2, rf: 9, rr: 8, nose: 5, cab: [0.19, 0.06, -0.10, -0.20], cin: 6, rin: 10, louvers: 1 },
  racer: { name: 'Race Car', need: 50, L: 92, W: 46, custom: 'racer' },
  monster: { name: 'Monster Truck', need: 66, L: 88, W: 50, custom: 'monster' },
  hotrod: { name: 'Hot Rod', need: 84, L: 86, W: 46, custom: 'hotrod' },
  sedan: { name: 'Car', npc: 1, L: 80, W: 42, tf: 3, tr: 3, rf: 11, rr: 9, cab: [0.16, 0.03, -0.24, -0.36], cin: 4, rin: 7 }
};
const GARAGE = ['hatch', 'muscle', 'pickup', 'suv', 'roadster', 'van', 'super', 'racer', 'monster', 'hotrod'];
const CAR_DEFAULTS = {
  hatch: { paint: 'red' }, muscle: { paint: 'blue', decal: 'stripes', dc: 'white' }, pickup: { paint: 'green' },
  suv: { paint: 'silver' }, roadster: { paint: 'yellow' }, van: { paint: 'teal', top: 'surf' },
  super: { paint: 'orange', glow: 'blue' }, racer: { paint: 'red', decal: 'number', dc: 'white' },
  monster: { paint: 'purple', decal: 'flames', dc: 'red' }, hotrod: { paint: 'black', decal: 'flames', dc: 'red' }
};
function defaultCfg(id) {
  return Object.assign({ paint: 'red', decal: 'none', dc: 'white', glow: 'off', spoiler: false, top: 'none', num: 5 }, CAR_DEFAULTS[id] || {});
}

function hexRgb(h) { const n = parseInt(h.slice(1), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; }
function shade(h, k) {
  const c = hexRgb(h), f = k < 0 ? 0 : 255, t = Math.abs(k);
  return 'rgb(' + Math.round(c[0] + (f - c[0]) * t) + ',' + Math.round(c[1] + (f - c[1]) * t) + ',' + Math.round(c[2] + (f - c[2]) * t) + ')';
}
function paintHex(p) { return PAINT_HEX[p] || (p && p.charAt(0) === '#' ? p : '#e03a2f'); }
function paintFlat(p, k) { return p === 'rainbow' ? (k < 0 ? '#6d3aa3' : '#ffb0dc') : shade(paintHex(p), k); }
function paintFill(c, p, hl, hw, t) {
  if (p === 'rainbow') {
    const g = c.createLinearGradient(-hl, 0, hl, 0), off = (t || 0) * 50;
    for (let i = 0; i <= 6; i++) g.addColorStop(i / 6, 'hsl(' + Math.round((i * 60 + off) % 360) + ',92%,58%)');
    return g;
  }
  const g = c.createLinearGradient(0, -hw, 0, hw);
  if (p === 'gold') {
    g.addColorStop(0, '#8f6a12'); g.addColorStop(0.22, '#e9b929'); g.addColorStop(0.5, '#fff2ac');
    g.addColorStop(0.78, '#e9b929'); g.addColorStop(1, '#8f6a12');
    return g;
  }
  const h = paintHex(p);
  g.addColorStop(0, shade(h, -0.32)); g.addColorStop(0.2, h); g.addColorStop(0.5, shade(h, 0.24));
  g.addColorStop(0.8, h); g.addColorStop(1, shade(h, -0.32));
  return g;
}

function rr(c, x, y, w, h, r) {
  r = Math.max(0, Math.min(r, w / 2, h / 2));
  c.beginPath();
  c.moveTo(x + r, y);
  c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r);
  c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r);
  c.closePath();
}
function roundPoly(c, pts, r) {
  const n = pts.length, a = pts[n - 1], b = pts[0];
  c.beginPath();
  c.moveTo((a[0] + b[0]) / 2, (a[1] + b[1]) / 2);
  for (let i = 0; i < n; i++) {
    const p = pts[i], q = pts[(i + 1) % n];
    c.arcTo(p[0], p[1], (p[0] + q[0]) / 2, (p[1] + q[1]) / 2, Array.isArray(r) ? r[i] : r);
  }
  c.closePath();
}
function starPath(c, x, y, R) {
  c.beginPath();
  for (let i = 0; i < 10; i++) {
    const rad = i % 2 ? R * 0.45 : R, an = -Math.PI / 2 + (i * Math.PI) / 5;
    c[i ? 'lineTo' : 'moveTo'](x + Math.cos(an) * rad, y + Math.sin(an) * rad);
  }
  c.closePath();
}
function wheel(c, x, y, len, wid, ang) {
  c.save(); c.translate(x, y); if (ang) c.rotate(ang);
  c.fillStyle = '#15171a'; rr(c, -len / 2, -wid / 2, len, wid, Math.min(3.5, wid / 2)); c.fill();
  c.fillStyle = 'rgba(255,255,255,.16)';
  for (let i = -len / 2 + 3; i < len / 2 - 2; i += 4) c.fillRect(i, -wid / 2 + 1, 1.3, wid - 2);
  c.restore();
}

function bodyPath(c, k) {
  const hl = k.hl, hw = k.hw, T = k.T, tf = T.tf || 0, tr = T.tr || 0, nose = T.nose || 0;
  const pts = [[-hl, -(hw - tr)], [-hl * 0.45, -hw], [hl * 0.4, -hw], [hl - nose, -(hw - tf)]];
  const R = [T.rr, 40, 40, T.rf];
  if (nose) { pts.push([hl, 0]); R.push(12); }
  pts.push([hl - nose, hw - tf], [hl * 0.4, hw], [-hl * 0.45, hw], [-hl, hw - tr]);
  R.push(T.rf, 40, 40, T.rr);
  roundPoly(c, pts, R);
}
function drawDecal(c, k, roofOnly) {
  const hl = k.hl, hw = k.hw, d = k.cfg.decal;
  if (!d || d === 'none' || d === 'number') return;
  const col = paintHex(k.cfg.dc || 'white');
  c.fillStyle = col;
  if (d === 'stripes') { c.fillRect(-hl, -8, 2 * hl, 5); c.fillRect(-hl, 3, 2 * hl, 5); }
  else if (d === 'fat') {
    c.fillRect(-hl, -6, 2 * hl, 12);
    c.globalAlpha = 0.65; c.fillRect(-hl, -10, 2 * hl, 2); c.fillRect(-hl, 8, 2 * hl, 2); c.globalAlpha = 1;
  } else if (d === 'side') { c.fillRect(-hl, -hw + 4, 2 * hl, 3.5); c.fillRect(-hl, hw - 7.5, 2 * hl, 3.5); }
  else if (d === 'flames' && !roofOnly) {
    const g = c.createLinearGradient(hl, 0, -hl * 0.2, 0);
    g.addColorStop(0, '#fff3a6'); g.addColorStop(0.35, '#ffb21a'); g.addColorStop(1, col);
    c.fillStyle = g;
    c.beginPath(); c.moveTo(hl, -hw);
    c.quadraticCurveTo(hl * 0.55, -hw * 0.98, hl * 0.05, -hw * 0.82);
    c.quadraticCurveTo(hl * 0.45, -hw * 0.62, hl * 0.5, -hw * 0.42);
    c.quadraticCurveTo(hl * 0.2, -hw * 0.3, -hl * 0.22, -hw * 0.1);
    c.quadraticCurveTo(hl * 0.25, -hw * 0.02, hl * 0.42, 0);
    c.quadraticCurveTo(hl * 0.25, hw * 0.02, -hl * 0.22, hw * 0.1);
    c.quadraticCurveTo(hl * 0.2, hw * 0.3, hl * 0.5, hw * 0.42);
    c.quadraticCurveTo(hl * 0.45, hw * 0.62, hl * 0.05, hw * 0.82);
    c.quadraticCurveTo(hl * 0.55, hw * 0.98, hl, hw);
    c.closePath(); c.fill();
  } else if (d === 'star' && !roofOnly) { starPath(c, hl * 0.6, 0, 8.5); c.fill(); }
}
function numberMark(c, k, x, r) {
  if (k.cfg.decal !== 'number') return;
  c.fillStyle = paintHex(k.cfg.dc || 'white');
  c.beginPath(); c.arc(x, 0, r, 0, TAU); c.fill();
  const dark = (k.cfg.dc === 'black' || k.cfg.dc === 'navy' || k.cfg.dc === 'purple' || k.cfg.dc === 'blue' || k.cfg.dc === 'red' || k.cfg.dc === 'green');
  c.fillStyle = dark ? '#fff' : '#15171a';
  c.save(); c.translate(x, 0); c.rotate(Math.PI / 2);
  c.font = Math.round(r * 1.45) + 'px ' + FONT_D; c.textAlign = 'center'; c.textBaseline = 'middle';
  c.fillText(String(k.cfg.num == null ? 5 : k.cfg.num), 0, r * 0.1);
  c.restore();
}
function topper(c, k, x0, x1, half) {
  const top = k.cfg.top, mx = (x0 + x1) / 2, len = x1 - x0;
  if (!top || top === 'none') return;
  if (top === 'surf') {
    const rx = clamp(len * 0.56, 17, 30);
    c.fillStyle = '#2b2e33'; c.fillRect(mx - 8, -half, 2.5, 2 * half); c.fillRect(mx + 6, -half, 2.5, 2 * half);
    c.fillStyle = '#ffd866'; c.beginPath(); c.ellipse(mx, 2, rx, 6.5, 0, 0, TAU); c.fill();
    c.fillStyle = '#ff5a7a'; c.fillRect(mx - rx + 5, 0.8, 2 * rx - 10, 2.4);
  } else if (top === 'siren') {
    const on = Math.floor(k.t * 5) % 2 === 0;
    c.fillStyle = '#22252a'; rr(c, mx - 4.5, -half + 2, 9, 2 * half - 4, 3); c.fill();
    c.save(); c.shadowBlur = 10 * (k.st.scale || 1);
    c.shadowColor = on ? '#ff3b30' : '#3d8bff';
    c.fillStyle = on ? '#ff3b30' : '#6d1c17'; rr(c, mx - 3, -half + 3.5, 6, half - 5, 2); c.fill();
    c.fillStyle = on ? '#1b3f8f' : '#3d8bff'; rr(c, mx - 3, 1.5, 6, half - 5, 2); c.fill();
    c.restore();
  } else if (top === 'bags') {
    c.fillStyle = '#2b2e33'; c.fillRect(x0 + 2, -half + 1, 2, 2 * half - 2); c.fillRect(x1 - 4, -half + 1, 2, 2 * half - 2);
    c.fillStyle = '#9b5a2e'; rr(c, mx - len * 0.36, -half + 3, len * 0.36, half - 2, 2); c.fill();
    c.fillStyle = '#2c69e0'; rr(c, mx + 2, -half + 4, len * 0.3, half * 1.3, 2); c.fill();
    c.fillStyle = '#e03a2f'; rr(c, mx - len * 0.3, 2.5, len * 0.4, half - 5, 2); c.fill();
    c.fillStyle = 'rgba(0,0,0,.35)'; c.fillRect(mx - len * 0.2, -half + 3, 1.5, half - 2); c.fillRect(mx - len * 0.12, 2.5, 1.5, half - 5);
  }
}
function lights(c, k) {
  const hl = k.hl, hw = k.hw, T = k.T, st = k.st;
  const fy = hw - (T.tf || 0) - 7, ry = hw - (T.tr || 0) - 7, nx = hl - (T.nose || 0) - 4.5;
  c.fillStyle = '#fff4b8'; rr(c, nx, -fy - 4, 4.5, 8, 2); c.fill(); rr(c, nx, fy - 4, 4.5, 8, 2); c.fill();
  c.fillStyle = st.brake ? '#ff5548' : '#a8231b';
  rr(c, -hl + 0.5, -ry - 4.5, 3.5, 9, 1.5); c.fill(); rr(c, -hl + 0.5, ry - 4.5, 3.5, 9, 1.5); c.fill();
  if (st.rev) { c.fillStyle = '#fff'; c.fillRect(-hl + 0.5, -ry + 5.5, 3, 4); c.fillRect(-hl + 0.5, ry - 9.5, 3, 4); }
}
function spoiler(c, k) {
  if (!k.cfg.spoiler) return;
  const hl = k.hl, hw = k.hw;
  c.fillStyle = '#1b1d21'; rr(c, -hl + 2, -hw + 3, 6.5, 2 * hw - 6, 2); c.fill();
  c.fillStyle = paintFlat(k.paint, -0.25); c.fillRect(-hl + 1, -hw + 2, 9.5, 3); c.fillRect(-hl + 1, hw - 5, 9.5, 3);
}

function drawGeneric(c, k) {
  const L = k.L, hl = k.hl, hw = k.hw, T = k.T, sa = (k.st.steer || 0) * MAX_STEER, wy = hw - 2.5;
  wheel(c, L * 0.3, -wy, 17, 8, sa); wheel(c, L * 0.3, wy, 17, 8, sa);
  wheel(c, -L * 0.3, -wy, 17, 8, 0); wheel(c, -L * 0.3, wy, 17, 8, 0);
  bodyPath(c, k); c.fillStyle = k.fill; c.fill(); c.lineWidth = 1.4; c.strokeStyle = k.dark; c.stroke();
  c.save(); bodyPath(c, k); c.clip(); drawDecal(c, k, false); c.restore();

  if (T.scoop) { c.fillStyle = 'rgba(0,0,0,.55)'; rr(c, L * 0.2, -5, L * 0.15, 10, 3); c.fill(); }
  if (T.louvers) {
    c.fillStyle = 'rgba(0,0,0,.5)';
    for (let i = 0; i < 4; i++) c.fillRect(-L * 0.25 - i * 4.4, -9, 2, 18);
    c.beginPath(); c.moveTo(-L * 0.06, -hw + 2); c.lineTo(-L * 0.18, -hw + 2); c.lineTo(-L * 0.16, -hw + 7); c.closePath(); c.fill();
    c.beginPath(); c.moveTo(-L * 0.06, hw - 2); c.lineTo(-L * 0.18, hw - 2); c.lineTo(-L * 0.16, hw - 7); c.closePath(); c.fill();
  }
  if (T.bed) {
    const b0 = T.bed[0] * L, b1 = T.bed[1] * L;
    rr(c, b1, -(hw - 5), b0 - b1, 2 * (hw - 5), 3); c.fillStyle = '#22252a'; c.fill();
    c.fillStyle = 'rgba(255,255,255,.08)';
    for (let x = b1 + 5; x < b0 - 3; x += 6) c.fillRect(x, -(hw - 7), 1.5, 2 * (hw - 7));
  }

  if (T.open) {
    rr(c, -L * 0.3, -(hw - 6), L * 0.4, 2 * (hw - 6), 7); c.fillStyle = '#1e2126'; c.fill();
    c.fillStyle = '#c47a4e';
    rr(c, -L * 0.24, -(hw - 8), L * 0.18, hw - 10, 4); c.fill(); rr(c, -L * 0.24, 2, L * 0.18, hw - 10, 4); c.fill();
    c.fillStyle = '#9c5d38';
    rr(c, -L * 0.27, -(hw - 8), L * 0.07, hw - 10, 3); c.fill(); rr(c, -L * 0.27, 2, L * 0.07, hw - 10, 3); c.fill();
    c.strokeStyle = '#0d0e10'; c.lineWidth = 2;
    c.beginPath(); c.arc(L * 0.02, -(hw - 8) + (hw - 10) / 2, 4, 0, TAU); c.stroke();
    c.strokeStyle = 'rgba(165,215,255,.9)'; c.lineWidth = 3; c.lineCap = 'round';
    c.beginPath(); c.moveTo(L * 0.1, -(hw - 5)); c.quadraticCurveTo(L * 0.18, 0, L * 0.1, hw - 5); c.stroke();
    numberMark(c, k, L * 0.3, 8);
  } else if (T.cab) {
    const f = T.cab[0] * L, ft = T.cab[1] * L, rt = T.cab[2] * L, r = T.cab[3] * L, gi = hw - T.cin, ri = hw - T.rin;
    rr(c, r, -gi, f - r, 2 * gi, 6); c.fillStyle = '#18242f'; c.fill();
    c.fillStyle = 'rgba(150,205,255,.3)'; rr(c, ft, -gi + 1.5, f - ft - 1.5, 2 * gi - 3, 4); c.fill();
    c.fillStyle = paintFlat(k.paint, -0.45);
    rr(c, f - 4, -hw - 2.5, 5, 3.5, 1.5); c.fill(); rr(c, f - 4, hw - 1, 5, 3.5, 1.5); c.fill();
    rr(c, rt, -ri, ft - rt, 2 * ri, 5); c.fillStyle = k.fill; c.fill(); c.lineWidth = 1; c.strokeStyle = k.dark; c.stroke();
    c.save(); rr(c, rt, -ri, ft - rt, 2 * ri, 5); c.clip(); drawDecal(c, k, true); c.restore();
    if (T.rails) { c.fillStyle = 'rgba(0,0,0,.5)'; c.fillRect(rt + 3, -ri + 2, ft - rt - 6, 2); c.fillRect(rt + 3, ri - 4, ft - rt - 6, 2); }
    if (T.ribs) { c.fillStyle = 'rgba(0,0,0,.16)'; for (let x = rt + 10; x < ft - 6; x += 12) c.fillRect(x, -ri + 2, 1.5, 2 * ri - 4); }
    if (ft - rt >= 15) numberMark(c, k, (ft + rt) / 2, Math.min(9, (ft - rt) / 2 - 1));
    else numberMark(c, k, f + (hl - f) * 0.5, 8);
    topper(c, k, rt, ft, ri);
  }
  lights(c, k);
  spoiler(c, k);
}

const CUSTOM = {
  racer(c, k) {
    const L = k.L, W = k.W, hl = k.hl, hw = k.hw, sa = (k.st.steer || 0) * MAX_STEER;
    c.fillStyle = k.fill; rr(c, hl - 9, -hw + 1, 7, W - 2, 2); c.fill();
    c.fillStyle = '#1b1d21'; c.fillRect(hl - 10, -hw, 9, 3); c.fillRect(hl - 10, hw - 3, 9, 3);
    c.strokeStyle = '#2a2d33'; c.lineWidth = 2;
    c.beginPath();
    c.moveTo(L * 0.26, -4); c.lineTo(L * 0.26, -(hw - 9)); c.moveTo(L * 0.26, 4); c.lineTo(L * 0.26, hw - 9);
    c.moveTo(-L * 0.3, -8); c.lineTo(-L * 0.3, -(hw - 10)); c.moveTo(-L * 0.3, 8); c.lineTo(-L * 0.3, hw - 10);
    c.stroke();
    wheel(c, L * 0.26, -(hw - 5.5), 19, 10, sa); wheel(c, L * 0.26, hw - 5.5, 19, 10, sa);
    wheel(c, -L * 0.3, -(hw - 6.5), 23, 12, 0); wheel(c, -L * 0.3, hw - 6.5, 23, 12, 0);
    const pts = [[-hl + 7, -6], [-L * 0.32, -13], [-L * 0.05, -13], [L * 0.08, -8], [hl - 4, -3.5],
      [hl - 4, 3.5], [L * 0.08, 8], [-L * 0.05, 13], [-L * 0.32, 13], [-hl + 7, 6]];
    const R = [3, 6, 6, 8, 2, 2, 8, 6, 6, 3];
    roundPoly(c, pts, R); c.fillStyle = k.fill; c.fill(); c.lineWidth = 1.3; c.strokeStyle = k.dark; c.stroke();
    c.save(); roundPoly(c, pts, R); c.clip(); drawDecal(c, k, true); c.restore();
    c.fillStyle = '#1b1d21'; rr(c, -hl + 1, -hw + 5, 9, W - 10, 2); c.fill();
    c.fillStyle = k.fill; c.fillRect(-hl, -hw + 4, 11, 3); c.fillRect(-hl, hw - 7, 11, 3);
    c.fillStyle = '#121316'; c.beginPath(); c.ellipse(-L * 0.06, 0, 10, 7, 0, 0, TAU); c.fill();
    c.fillStyle = '#f3f5f8'; c.beginPath(); c.arc(-L * 0.07, 0, 4.6, 0, TAU); c.fill();
    c.fillStyle = '#15171a'; c.fillRect(-L * 0.07 + 1.6, -3, 2, 6);
    numberMark(c, k, L * 0.2, 6.5);
    c.fillStyle = k.st.brake ? '#ff5548' : '#a8231b'; c.fillRect(-hl + 9.5, -2.5, 2.5, 5);
  },
  monster(c, k) {
    const L = k.L, hl = k.hl, hw = k.hw, sa = (k.st.steer || 0) * MAX_STEER * 0.8, wy = hw - 7.5, bh = 16;
    c.fillStyle = '#3a3d44'; c.fillRect(L * 0.3 - 2, -wy, 4, 2 * wy); c.fillRect(-L * 0.3 - 2, -wy, 4, 2 * wy);
    wheel(c, L * 0.3, -wy, 29, 15, sa); wheel(c, L * 0.3, wy, 29, 15, sa);
    wheel(c, -L * 0.3, -wy, 29, 15, 0); wheel(c, -L * 0.3, wy, 29, 15, 0);
    rr(c, -hl + 7, -bh, L - 14, 2 * bh, 7); c.fillStyle = k.fill; c.fill(); c.lineWidth = 1.4; c.strokeStyle = k.dark; c.stroke();
    c.save(); rr(c, -hl + 7, -bh, L - 14, 2 * bh, 7); c.clip(); drawDecal(c, k, false); c.restore();
    rr(c, -hl + 10, -bh + 3.5, L * 0.27, 2 * bh - 7, 2); c.fillStyle = '#22252a'; c.fill();
    rr(c, -L * 0.07, -bh + 3, L * 0.27, 2 * bh - 6, 4); c.fillStyle = '#18242f'; c.fill();
    rr(c, -L * 0.03, -bh + 5, L * 0.15, 2 * bh - 10, 3); c.fillStyle = k.fill; c.fill(); c.lineWidth = 1; c.stroke();
    c.fillStyle = '#ffe066';
    for (let i = -1.5; i <= 1.5; i++) { c.beginPath(); c.arc(L * 0.1, i * 5.2, 1.8, 0, TAU); c.fill(); }
    numberMark(c, k, L * 0.3, 7);
    c.fillStyle = '#fff4b8'; c.fillRect(hl - 10, -bh + 2, 3, 6); c.fillRect(hl - 10, bh - 8, 3, 6);
    c.fillStyle = k.st.brake ? '#ff5548' : '#a8231b'; c.fillRect(-hl + 7, -bh + 2, 3, 6); c.fillRect(-hl + 7, bh - 8, 3, 6);
    spoiler(c, { cfg: k.cfg, paint: k.paint, hl: hl - 7, hw: bh });
  },
  hotrod(c, k) {
    const L = k.L, hl = k.hl, hw = k.hw, sa = (k.st.steer || 0) * MAX_STEER;
    c.fillStyle = '#8d949e'; c.fillRect(L * 0.34 - 1.5, -(hw - 5), 3, 2 * (hw - 5));
    wheel(c, L * 0.34, -(hw - 4), 15, 7, sa); wheel(c, L * 0.34, hw - 4, 15, 7, sa);
    wheel(c, -L * 0.28, -(hw - 6), 24, 12, 0); wheel(c, -L * 0.28, hw - 6, 24, 12, 0);
    const pts = [[-hl + 2, -15], [-L * 0.05, -16], [L * 0.12, -11], [hl - 5, -7], [hl - 5, 7], [L * 0.12, 11], [-L * 0.05, 16], [-hl + 2, 15]];
    const R = [9, 10, 10, 3, 3, 10, 10, 9];
    roundPoly(c, pts, R); c.fillStyle = k.fill; c.fill(); c.lineWidth = 1.4; c.strokeStyle = k.dark; c.stroke();
    c.save(); roundPoly(c, pts, R); c.clip(); drawDecal(c, { hl: hl * 0.7, hw: 14, cfg: k.cfg }, false); c.restore();
    c.strokeStyle = '#c9cfd6'; c.lineWidth = 2.4; c.lineCap = 'round';
    c.beginPath(); c.moveTo(L * 0.2, -8.5); c.lineTo(-L * 0.1, -17.5); c.moveTo(L * 0.2, 8.5); c.lineTo(-L * 0.1, 17.5); c.stroke();
    const g = c.createLinearGradient(0, -7, 0, 7);
    g.addColorStop(0, '#7b828c'); g.addColorStop(0.5, '#eef1f4'); g.addColorStop(1, '#7b828c');
    rr(c, L * 0.14, -6.5, L * 0.2, 13, 2); c.fillStyle = g; c.fill();
    c.fillStyle = '#23262b';
    for (let i = 0; i < 3; i++) { c.beginPath(); c.arc(L * 0.18 + i * 5.2, -3, 1.7, 0, TAU); c.arc(L * 0.18 + i * 5.2, 3, 1.7, 0, TAU); c.fill(); }
    rr(c, -L * 0.3, -12, L * 0.3, 24, 5); c.fillStyle = '#18242f'; c.fill();
    rr(c, -L * 0.25, -10, L * 0.19, 20, 4); c.fillStyle = k.fill; c.fill(); c.lineWidth = 1; c.strokeStyle = k.dark; c.stroke();
    numberMark(c, k, -L * 0.155, 7);
    c.fillStyle = '#c9cfd6'; rr(c, hl - 6.5, -6, 3, 12, 1); c.fill();
    c.fillStyle = '#fff4b8'; c.beginPath(); c.arc(hl - 7, -10, 2.4, 0, TAU); c.arc(hl - 7, 10, 2.4, 0, TAU); c.fill();
    c.fillStyle = k.st.brake ? '#ff5548' : '#a8231b'; c.fillRect(-hl + 2, -11, 2.5, 6); c.fillRect(-hl + 2, 5, 2.5, 6);
    spoiler(c, { cfg: k.cfg, paint: k.paint, hl: hl, hw: 16 });
  }
};

// st: {steer, brake, rev, t, a (heading, for the fixed-direction shadow), scale, flat}
function drawCar(c, id, cfg, st) {
  const T = CARS[id] || CARS.sedan;
  st = st || {}; cfg = cfg || {};
  const L = T.L, W = T.W, hl = L / 2, hw = W / 2, t = st.t || 0, a = st.a || 0, paint = cfg.paint || 'red';
  if (!st.flat) {
    const sx = 3 * Math.cos(a) + 5 * Math.sin(a), sy = -3 * Math.sin(a) + 5 * Math.cos(a);
    c.save(); c.globalAlpha = 0.3; c.fillStyle = '#000'; rr(c, -hl + sx, -hw + sy, L, W, 10); c.fill(); c.restore();
  }
  const glow = GLOW_HEX[cfg.glow];
  if (glow) {
    c.save(); c.shadowColor = glow; c.shadowBlur = 20 * (st.scale || 1);
    c.globalAlpha = 0.72 + 0.2 * Math.sin(t * 5); c.fillStyle = glow;
    rr(c, -hl + 3, -hw + 2, L - 6, W - 4, 9); c.fill(); c.fill(); c.restore();
  }
  const k = { L, W, hl, hw, t, a, paint, cfg, st, T, fill: paintFill(c, paint, hl, hw, t), dark: paintFlat(paint, -0.5) };
  (CUSTOM[T.custom] || drawGeneric)(c, k);
}

// The little patrol cart that drives across some lots.
const CART = { L: 60, W: 34 };
function drawCart(c, t, waiting, a) {
  const sx = 3 * Math.cos(a) + 5 * Math.sin(a), sy = -3 * Math.sin(a) + 5 * Math.cos(a);
  c.save(); c.globalAlpha = 0.3; c.fillStyle = '#000'; rr(c, -30 + sx, -17 + sy, 60, 34, 8); c.fill(); c.restore();
  wheel(c, 18, -15, 12, 6, 0); wheel(c, 18, 15, 12, 6, 0); wheel(c, -18, -15, 12, 6, 0); wheel(c, -18, 15, 12, 6, 0);
  rr(c, -30, -15, 60, 30, 7); c.fillStyle = '#f6c31c'; c.fill(); c.lineWidth = 1.4; c.strokeStyle = '#8a6a00'; c.stroke();
  c.save(); rr(c, -30, -15, 60, 30, 7); c.clip(); c.fillStyle = '#15171a';
  for (let i = -20; i < 24; i += 8) {
    c.beginPath(); c.moveTo(24, i); c.lineTo(30, i - 4); c.lineTo(30, i); c.lineTo(24, i + 4); c.closePath(); c.fill();
    c.beginPath(); c.moveTo(-30, i); c.lineTo(-24, i - 4); c.lineTo(-24, i); c.lineTo(-30, i + 4); c.closePath(); c.fill();
  }
  c.restore();
  rr(c, -16, -12, 32, 24, 4); c.fillStyle = '#f4f1e6'; c.fill(); c.lineWidth = 1; c.strokeStyle = '#9aa0a8'; c.stroke();
  const on = Math.floor(t * (waiting ? 8 : 3)) % 2 === 0;
  c.fillStyle = on ? '#ff8a1e' : '#a8560f'; c.beginPath(); c.arc(4, 0, 4.2, 0, TAU); c.fill();
}
