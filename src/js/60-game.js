// ---------- the driving game ----------
const G = { on: false };
const V = { s: 1, k: 1, ox: 0, oy: 0, dpr: 1 };
const inp = { steer: null, go: false, back: false, keys: {} };
const HOLD = 0.7; // seconds to sit still before a park counts
let cv = null, cx = null, bg = null, lastTs = 0, rafId = 0, wheelDeg = 999, toastTimer = 0;

const $ = sel => document.querySelector(sel);
function el(tag, cls, text) {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (text != null) e.textContent = text;
  return e;
}

function isTarget(s) { return G.q.seq ? !s.used && s.label === G.q.seq[G.step] : !!s.ok; }
// How much help this question gets: reading and math are set separately. Practice drives have none.
function qHelp() { return G.q && G.q.sub ? helpOf(G.q.sub) : 1; }
// Stars: a wrong spot or a shown answer costs one, three or more wrong spots cost two; bumps cost stars
// only past an allowance that grows with driving help.
function starsNow() {
  const free = G.dHelp === 3 ? 1e9 : G.dHelp === 2 ? 2 : 0, b = Math.max(0, G.bumps - free), R = G.rounds || 1;
  const pw = G.wrong === 0 && !G.revealed ? 0 : G.wrong <= 2 ? 1 : 2, pb = b <= R ? 0 : b <= 3 * R ? 1 : 2;
  return Math.max(1, 3 - pw - pb);
}

function startLevel(i) {
  const id = carOpen(S.car) ? S.car : 'muscle', T = CARS[id];
  Object.assign(G, { on: true, i, rounds: roundsOf(i), round: 0, lot: 1 + ((Math.random() * 0x7ffffffe) | 0), spec: carSpec(T.L, T.W), carId: id, cfg: cfgOf(id),
    car: { x: 0, y: 0, a: 0, v: 0, steer: 0 }, t: 0, bumps: 0, wrong: 0, revealed: false, firstTry: 0, done: false, paused: false, lv: null, sub: null, lastSkill: null,
    lastBump: -9, fx: [], pops: [], braking: false, stillT: 0, pressT: 0, lastTip: -9, dHelp: helpOf('drive'), spotUntil: -1,
    coachAt: -1, coachNote: '', nextAt: -1, doneAt: -1, result: null });
  inp.steer = null; inp.go = false; inp.back = false; inp.keys = {};
  showScreen('game');
  $('#hud-level').textContent = 'Level ' + (i + 1) + ' · ' + LEVELS[i].name;
  $('#ped-go').classList.toggle('pulse', i === 0);
  $('#wheel').classList.toggle('pulse', i === 1);
  hideToast();
  setRound(1, true);
  $('#game').style.setProperty('--ground', THEMES[G.lv.theme].ground);
  Snd.engineStart();
  cancelAnimationFrame(rafId);
  lastTs = performance.now();
  rafId = requestAnimationFrame(frame);
}
// One question = one round. A level asks a few, each a step harder, and the car starts each from the same place.
function setRound(r, first) {
  const old = first ? null : G.lv;
  const lv = buildLevel(G.i, (Math.random() * 0x7fffffff) | 0, { name: firstName(), stage: r / G.rounds, lot: G.lot }), q = lv.q;
  if (old) { lv.cones = old.cones; lv.movers = old.movers; } // the lot stays the way the last question left it
  Object.assign(G, { round: r, lv, q, step: 0, hold: 0, hint: 0, inSpot: null, flash: null, between: false, roundWrong: 0, roundRevealed: false,
    showTarget: q.gen === 'tutor', coachAt: -1, nextAt: -1 });
  if (q.sub) G.sub = q.sub;
  G.car.x = lv.start[0]; G.car.y = lv.start[1]; G.car.a = lv.start[2]; G.car.v = 0; G.car.steer = 0;
  applyHelp();
  if (first) fit();
  else { bake(); const c = $('#cv'); c.classList.remove('swap'); void c.offsetWidth; c.classList.add('swap'); }
  // Lots of help: the Coach teaches before every level and whenever the kind of question changes.
  // Some help: the Coach teaches the first time a kind of question is ever met.
  const h = qHelp(), changed = q.skill !== G.lastSkill;
  G.lastSkill = q.skill;
  if (q.coach && ((h === 3 && (r === 1 || changed)) || (h === 2 && !S.seen[q.skill]))) { G.coachAt = G.t + 0.35; G.coachNote = ''; }
  else if (q.sub && helpOf('read') === 3 && canSpeak() && (first || Voice.sure())) Voice.say(q.say || q.text || q.eq, null, true);
}
// Help gauges can change in the middle of a drive.
function applyHelp() {
  if (!G.on || !G.lv) return;
  const d = G.dHelp = helpOf('drive');
  G.need = Math.max(9, G.lv.need - (d === 3 ? 2 : d === 2 ? 1 : 0));
  G.tol = G.lv.tol + (d === 3 ? 12 : d === 2 ? 6 : 0);
  drawSign(); drawHud();
}
function stopGame() {
  G.on = false;
  cancelAnimationFrame(rafId);
  Snd.engineStop(); Voice.stop();
}

// ---------- sizing ----------
function fit() {
  if (!cv || !G.lv) return;
  const r = $('#stage').getBoundingClientRect();
  if (r.width < 20 || r.height < 20) return;
  const dpr = Math.min(window.devicePixelRatio || 1, 2), pad = 12;
  const w = Math.round(r.width * dpr), h = Math.round(r.height * dpr);
  if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; }
  const s = Math.min(r.width / (WORLD_W + pad * 2), r.height / (WORLD_H + pad * 2));
  V.s = s; V.dpr = dpr; V.k = s * dpr;
  V.ox = ((r.width - WORLD_W * s) / 2) * dpr; V.oy = ((r.height - WORLD_H * s) / 2) * dpr;
  bake();
}

// ---------- the parts of a lot that never move are painted once ----------
function disc(c, x, y, r) { c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill(); }
function paintTree(c, x, y, R, col) {
  c.fillStyle = 'rgba(0,0,0,.25)'; disc(c, x + 3, y + 4, R);
  c.fillStyle = col; disc(c, x, y, R);
  c.fillStyle = shade(col, 0.16); disc(c, x - R * 0.22, y - R * 0.22, R * 0.6);
  c.fillStyle = shade(col, 0.3); disc(c, x - R * 0.36, y - R * 0.36, R * 0.26);
}
function stallPath(c, s) {
  const hl = s.d / 2, hw = s.w / 2;
  c.beginPath();
  if (s.any) c.rect(-hl, -hw, s.d, s.w);
  else if (s.par) { c.moveTo(-hl, hw); c.lineTo(-hl, -hw); c.lineTo(hl, -hw); c.lineTo(hl, hw); }
  else { c.moveTo(-hl, -hw); c.lineTo(hl, -hw); c.lineTo(hl, hw); c.lineTo(-hl, hw); }
}
function paintStall(c, s, th) {
  c.save(); c.translate(s.x, s.y); c.rotate(s.a);
  const hl = s.d / 2, hw = s.w / 2;
  if (s.role === 'A') {
    if (s.kind === 'color') { c.fillStyle = s.color; c.globalAlpha = 0.93; c.fillRect(-hl + 4, -hw + 4, s.d - 8, s.w - 8); c.globalAlpha = 1; }
    else { c.fillStyle = 'rgba(255,255,255,.075)'; c.fillRect(-hl, -hw, s.d, s.w); }
  }
  c.strokeStyle = th.line; c.lineWidth = 4; c.lineCap = 'round'; c.lineJoin = 'round';
  if (s.any) c.setLineDash([11, 9]);
  stallPath(c, s); c.stroke(); c.setLineDash([]);
  c.restore();
}
function labelBox(s) {
  const ca = Math.abs(Math.cos(s.a)), sa = Math.abs(Math.sin(s.a));
  return [ca * s.d + sa * s.w - 14, sa * s.d + ca * s.w - 14];
}
function paintLabel(c, s) {
  if (s.role !== 'A' || !s.label || s.kind === 'color' || s.kind === 'none') return;
  const box = labelBox(s), maxW = box[0], maxH = box[1];
  let fs, font;
  if (s.kind === 'emoji') { fs = Math.min(54, maxW * 0.78, maxH * 0.6); font = FONT_E; }
  else if (s.kind === 'word') { fs = Math.min(s.label.length === 1 ? 54 : 38, maxH * 0.8); font = '700 ' + 'XXpx ' + FONT_R; }
  else { fs = Math.min(56, maxH * 0.8); font = 'XXpx ' + FONT_D; }
  const setFont = () => { c.font = s.kind === 'emoji' ? fs + 'px ' + font : font.replace('XX', String(Math.round(fs * 10) / 10)); };
  setFont();
  c.textAlign = 'center'; c.textBaseline = 'middle';
  const w = c.measureText(s.label).width;
  if (w > maxW) { fs *= maxW / w; setFont(); }
  if (s.kind !== 'emoji') { c.fillStyle = 'rgba(0,0,0,.35)'; c.fillText(s.label, s.x + 1.5, s.y + 2.5); }
  c.fillStyle = '#f7f4ea';
  c.fillText(s.label, s.x, s.y + (s.kind === 'emoji' ? fs * 0.06 : s.kind === 'word' ? -fs * 0.04 : fs * 0.04));
}
function bake() {
  const lv = G.lv, th = THEMES[lv.theme];
  if (!bg) bg = document.createElement('canvas');
  bg.width = cv.width; bg.height = cv.height;
  const c = bg.getContext('2d'), r = makeRng(lv.i * 977 + 5);
  c.setTransform(1, 0, 0, 1, 0, 0);
  c.fillStyle = th.ground; c.fillRect(0, 0, bg.width, bg.height);
  c.fillStyle = th.tuft;
  for (let k = 0; k < 150; k++) { c.beginPath(); c.ellipse(r() * bg.width, r() * bg.height, (4 + r() * 7) * V.dpr, (2 + r() * 3) * V.dpr, 0, 0, TAU); c.fill(); }
  c.setTransform(V.k, 0, 0, V.k, V.ox, V.oy);
  c.fillStyle = 'rgba(0,0,0,.22)'; rr(c, -3, 1, WORLD_W + 6, WORLD_H + 8, 30); c.fill();
  rr(c, 0, 0, WORLD_W, WORLD_H, 28); c.fillStyle = th.curb; c.fill();
  if (lv.theme === 'track') {
    c.save(); c.setLineDash([24, 24]); c.lineWidth = 12; c.strokeStyle = '#f5f2e8';
    rr(c, 7, 7, WORLD_W - 14, WORLD_H - 14, 22); c.stroke(); c.restore();
  }
  rr(c, 14, 14, WORLD_W - 28, WORLD_H - 28, 16); c.fillStyle = '#343840'; c.fill();
  c.save(); rr(c, 14, 14, WORLD_W - 28, WORLD_H - 28, 16); c.clip();
  for (let k = 0; k < 700; k++) {
    c.fillStyle = r() < 0.5 ? 'rgba(255,255,255,.05)' : 'rgba(0,0,0,.15)';
    c.fillRect(14 + r() * (WORLD_W - 28), 14 + r() * (WORLD_H - 28), 1.6, 1.6);
  }
  c.restore();

  if (lv.guide) {
    const g = lv.guide;
    c.save(); c.strokeStyle = 'rgba(246,195,28,.8)'; c.lineWidth = 6; c.lineCap = 'round'; c.lineJoin = 'round'; c.setLineDash([4, 18]);
    c.beginPath(); c.moveTo(g[0][0], g[0][1]);
    for (let k = 1; k < g.length; k++) c.lineTo(g[k][0], g[k][1]);
    c.stroke(); c.setLineDash([]);
    const a = g[g.length - 2], b = g[g.length - 1], an = Math.atan2(b[1] - a[1], b[0] - a[0]);
    c.translate(b[0], b[1]); c.rotate(an); c.fillStyle = 'rgba(246,195,28,.9)';
    c.beginPath(); c.moveTo(16, 0); c.lineTo(-8, -14); c.lineTo(-8, 14); c.closePath(); c.fill();
    c.restore();
  }
  lv.stalls.forEach(s => paintStall(c, s, th));
  lv.stalls.forEach(s => paintLabel(c, s));
  lv.isl.forEach(o => {
    c.fillStyle = 'rgba(0,0,0,.25)'; rr(c, o.x + 2, o.y + 4, o.w, o.h, 12); c.fill();
    rr(c, o.x, o.y, o.w, o.h, 12); c.fillStyle = th.curb; c.fill();
    rr(c, o.x + 5, o.y + 5, o.w - 10, o.h - 10, 8); c.fillStyle = th.ground; c.fill();
    const n = Math.max(1, Math.round(o.w / 80));
    for (let k = 0; k < n; k++) paintTree(c, o.x + (o.w * (k + 0.5)) / n, o.y + o.h / 2, Math.max(8, Math.min(o.h, o.w / n) / 2 - 9), th.tree);
  });
  lv.bars.forEach(b => {
    c.save(); c.translate(b.x, b.y); c.rotate(b.a);
    c.fillStyle = 'rgba(0,0,0,.3)'; rr(c, -b.len / 2 + 2, -b.th / 2 + 4, b.len, b.th, 5); c.fill();
    rr(c, -b.len / 2, -b.th / 2, b.len, b.th, 5); c.fillStyle = '#f6c31c'; c.fill();
    c.save(); rr(c, -b.len / 2, -b.th / 2, b.len, b.th, 5); c.clip(); c.fillStyle = '#15171a';
    for (let x = -b.len / 2 - 10; x < b.len / 2; x += 26) {
      c.beginPath(); c.moveTo(x, b.th / 2); c.lineTo(x + 12, b.th / 2); c.lineTo(x + 24, -b.th / 2); c.lineTo(x + 12, -b.th / 2); c.closePath(); c.fill();
    }
    c.restore();
    c.lineWidth = 1.5; c.strokeStyle = '#15171a'; rr(c, -b.len / 2, -b.th / 2, b.len, b.th, 5); c.stroke();
    c.restore();
  });
  lv.rounds.forEach(o => paintTree(c, o.x, o.y, o.r, th.tree));
  lv.npcs.forEach(n => { c.save(); c.translate(n.x, n.y); c.rotate(n.a); drawCar(c, n.type, { paint: n.color }, { a: n.a }); c.restore(); });
}

// ---------- every frame ----------
function render() {
  const c = cx, lv = G.lv, car = G.car, t = G.t;
  c.setTransform(1, 0, 0, 1, 0, 0);
  c.drawImage(bg, 0, 0);
  c.setTransform(V.k, 0, 0, V.k, V.ox, V.oy);

  lv.answers.forEach(s => {
    const target = G.showTarget && !G.done && isTarget(s), flash = G.flash && G.flash.s === s ? 1 - (t - G.flash.t) / 0.9 : 0;
    if (!s.used && !s.crossed && !target && flash <= 0 && G.inSpot !== s) return;
    c.save(); c.translate(s.x, s.y); c.rotate(s.a);
    if (s.used) { c.fillStyle = 'rgba(62,200,110,.5)'; c.fillRect(-s.d / 2, -s.w / 2, s.d, s.w); }
    if (s.crossed) { // the Coach ruled this one out
      c.fillStyle = 'rgba(20,22,26,.72)'; c.fillRect(-s.d / 2 + 2, -s.w / 2 + 2, s.d - 4, s.w - 4);
      const m = Math.min(s.d, s.w) / 2 - 12;
      c.strokeStyle = '#ff5a4d'; c.lineWidth = 9; c.lineCap = 'round';
      c.beginPath(); c.moveTo(-m, -m); c.lineTo(m, m); c.moveTo(-m, m); c.lineTo(m, -m); c.stroke();
    }
    if (target) {
      c.strokeStyle = 'rgba(90,255,150,' + (0.55 + 0.4 * Math.sin(t * 6)) + ')'; c.lineWidth = 7; c.lineJoin = 'round';
      c.strokeRect(-s.d / 2 + 5, -s.w / 2 + 5, s.d - 10, s.w - 10);
    }
    if (flash > 0) { c.fillStyle = (G.flash.good ? 'rgba(62,220,120,' : 'rgba(235,60,50,') + flash * 0.6 + ')'; c.fillRect(-s.d / 2, -s.w / 2, s.d, s.w); }
    if (G.inSpot === s && !G.done) { c.strokeStyle = '#fff'; c.lineWidth = 5; c.lineJoin = 'round'; stallPath(c, s); c.stroke(); }
    c.restore();
  });
  // "show me on the lot": a ring around the cars the sentence talks about
  if (t < G.spotUntil && G.q.scene && G.q.scene.keys) {
    G.q.scene.keys.forEach(k => {
      const s = lv.sceneStalls[k];
      if (!s) return;
      c.strokeStyle = 'rgba(246,195,28,' + (0.6 + 0.4 * Math.sin(t * 7)) + ')'; c.lineWidth = 7;
      c.beginPath(); c.arc(s.x, s.y, 58, 0, TAU); c.stroke();
    });
  }

  lv.cones.forEach(o => {
    if (o.up) {
      c.fillStyle = 'rgba(0,0,0,.28)'; disc(c, o.x + 2, o.y + 3, 10);
      c.fillStyle = '#d2560f'; rr(c, o.x - 10, o.y - 10, 20, 20, 4); c.fill();
      c.fillStyle = '#ff7a1a'; disc(c, o.x, o.y, 8);
      c.fillStyle = '#fff'; disc(c, o.x, o.y, 5.2);
      c.fillStyle = '#ff7a1a'; disc(c, o.x, o.y, 2.8);
    } else {
      c.save(); c.translate(o.x, o.y); c.rotate(o.rot);
      c.fillStyle = '#d2560f'; rr(c, -11, -9, 6, 18, 2); c.fill();
      c.fillStyle = '#ff7a1a'; c.beginPath(); c.moveTo(-6, -7); c.lineTo(14, -2.5); c.lineTo(14, 2.5); c.lineTo(-6, 7); c.closePath(); c.fill();
      c.fillStyle = '#fff'; c.beginPath(); c.moveTo(1, -5.5); c.lineTo(6, -4.4); c.lineTo(6, 4.4); c.lineTo(1, 5.5); c.closePath(); c.fill();
      c.restore();
    }
  });
  lv.movers.forEach(m => { const a = m.a + (m.dir < 0 ? Math.PI : 0); c.save(); c.translate(m.x, m.y); c.rotate(a); drawCart(c, t, m.wait > 0, a); c.restore(); });

  c.save(); c.translate(car.x, car.y); c.rotate(car.a);
  drawCar(c, G.carId, G.cfg, { steer: car.steer, brake: G.braking, rev: car.v < -2, t, a: car.a, scale: V.k });
  c.restore();

  G.fx.forEach(p => {
    c.save(); c.translate(p.x, p.y); c.rotate(p.rot); c.globalAlpha = Math.max(0, Math.min(1, p.life * 1.6));
    c.fillStyle = p.col; c.fillRect(-4, -2.5, 8, 5); c.restore();
  });
  G.pops.forEach(p => {
    const age = t - p.t0;
    c.globalAlpha = Math.max(0, 1 - age / 1.1);
    c.font = '22px ' + FONT_D; c.textAlign = 'center'; c.textBaseline = 'middle';
    c.lineWidth = 5; c.strokeStyle = '#15171a'; c.strokeText(p.text, p.x, p.y - age * 46);
    c.fillStyle = p.col; c.fillText(p.text, p.x, p.y - age * 46);
    c.globalAlpha = 1;
  });
  if (G.hold > 0 && !G.done) {
    c.lineCap = 'round'; c.lineWidth = 7;
    c.strokeStyle = 'rgba(21,23,26,.55)'; c.beginPath(); c.arc(car.x, car.y, 31, 0, TAU); c.stroke();
    c.strokeStyle = '#f6c31c'; c.beginPath(); c.arc(car.x, car.y, 31, -Math.PI / 2, -Math.PI / 2 + (TAU * G.hold) / HOLD); c.stroke();
  }
}

function cartBox(m) { return { x: m.x, y: m.y, a: m.a, hl: CART.L / 2, hw: CART.W / 2 }; }
function moveCart(m, h) {
  if (m.pauseT > 0) { m.pauseT -= h; return; }
  let u = m.u + ((m.sp * (G.dHelp === 3 ? 0.7 : 1) * h) / m.len) * m.dir;
  const nx = m.x1 + (m.x2 - m.x1) * u, ny = m.y1 + (m.y2 - m.y1) * u;
  const ahead = { x: nx + Math.cos(m.a) * m.dir * 14, y: ny + Math.sin(m.a) * m.dir * 14, a: m.a, hl: CART.L / 2 + 14, hw: CART.W / 2 + 4 };
  if (obbHit(ahead, carBox(G.car.x, G.car.y, G.car.a, G.spec))) { m.wait += h; return; }
  m.wait = 0;
  if (u >= 1) { u = 1; m.dir = -1; m.pauseT = 0.7; } else if (u <= 0) { u = 0; m.dir = 1; m.pauseT = 0.7; }
  m.u = u; m.x = m.x1 + (m.x2 - m.x1) * u; m.y = m.y1 + (m.y2 - m.y1) * u;
}

function simulate(h) {
  const lv = G.lv, car = G.car, spec = G.spec, k = inp.keys;
  G.t += h;
  lv.movers.forEach(m => moveCart(m, h));
  for (let i = G.fx.length - 1; i >= 0; i--) {
    const p = G.fx[i];
    p.x += p.vx * h; p.y += p.vy * h; p.vx *= 1 - 1.6 * h; p.vy *= 1 - 1.6 * h; p.rot += p.vr * h; p.life -= h;
    if (p.life <= 0) G.fx.splice(i, 1);
  }
  lv.cones.forEach(o => { if (!o.up && o.life > 0) { o.x += o.vx * h; o.y += o.vy * h; o.rot += o.vr * h; o.vx *= 1 - 4 * h; o.vy *= 1 - 4 * h; o.vr *= 1 - 4 * h; o.life -= h; } });
  while (G.pops.length && G.t - G.pops[0].t0 > 1.1) G.pops.shift();

  if (G.done || G.between) {
    const d = 340 * h;
    car.v = Math.abs(car.v) <= d ? 0 : car.v - Math.sign(car.v) * d;
    car.steer += clamp(-car.steer, -4 * h, 4 * h);
    G.braking = true;
    return;
  }
  const st = inp.steer != null ? inp.steer : (k.right ? 1 : 0) - (k.left ? 1 : 0);
  car.steer += clamp(st - car.steer, -5.5 * h, 5.5 * h);
  const gas = (inp.go || k.up ? 1 : 0) - (inp.back || k.down ? 1 : 0);
  // parking assist: the car goes slowly whenever it is in or right beside a stall, so small hands have time to stop
  let slow = false;
  for (let i = 0; i < lv.stalls.length && !slow; i++) slow = pointInObb(spotBox(lv.stalls[i]), car.x, car.y, lv.stalls[i].any ? 14 : 34);
  const easy = G.dHelp === 3, vf = slow ? (easy ? 60 : 70) : easy ? 125 : 150, vr = slow ? 58 : 95;
  G.braking = false;
  if (gas > 0) { if (car.v < 0) { car.v += 520 * h; G.braking = true; } else if (car.v < vf) car.v = Math.min(vf, car.v + 230 * h); }
  else if (gas < 0) { if (car.v > 0) { car.v -= 520 * h; G.braking = true; } else if (car.v > -vr) car.v = Math.max(-vr, car.v - 200 * h); }
  else {
    const d = 340 * h;
    if (Math.abs(car.v) <= d) car.v = 0; else { car.v -= Math.sign(car.v) * d; G.braking = true; }
  }
  if (car.v > vf) { car.v = Math.max(vf, car.v - 380 * h); G.braking = true; } else if (car.v < -vr) car.v = Math.min(-vr, car.v + 380 * h);
  if (car.v !== 0) {
    const nx = stepCar(car, car.v * h, car.steer * MAX_STEER, spec), nb = carBox(nx.x, nx.y, nx.a, spec);
    let hit = hitStatic(nb, lv);
    if (!hit) for (let i = 0; i < lv.movers.length; i++) if (obbHit(nb, cartBox(lv.movers[i]))) { hit = lv.movers[i]; break; }
    if (hit) {
      const sp = Math.abs(car.v);
      car.v = -car.v * 0.3;
      if (sp > 22 && G.t - G.lastBump > 0.55) bump();
    } else { car.x = nx.x; car.y = nx.y; car.a = nx.a; }
  }
  const box = carBox(car.x, car.y, car.a, spec);
  lv.cones.forEach(o => { if (o.up && obbCircleHit(box, o.x, o.y, 9)) knock(o); });
  checkParking(box, h, gas);
}

function bump() {
  G.lastBump = G.t; G.bumps++; S.stat.bumps++;
  Snd.sfx.bump();
  G.pops.push({ x: G.car.x, y: G.car.y - 30, text: 'BUMP!', t0: G.t, col: '#ff6a5c' });
  drawHud();
}
function knock(o) {
  const car = G.car, sp = Math.max(40, Math.abs(car.v)), dir = car.a + (car.v < 0 ? Math.PI : 0) + (Math.random() - 0.5) * 1.2;
  o.up = false; o.vx = Math.cos(dir) * sp * 1.1; o.vy = Math.sin(dir) * sp * 1.1; o.rot = dir; o.vr = (Math.random() - 0.5) * 14; o.life = 0.8;
  G.bumps++; S.stat.cones++;
  Snd.sfx.cone();
  G.pops.push({ x: o.x, y: o.y - 16, text: 'OOPS!', t0: G.t, col: '#ffb347' });
  drawHud();
}

function checkParking(box, h, gas) {
  const lv = G.lv, car = G.car;
  let cand = null, near = null, nearAligned = true, onCrossed = false;
  for (let i = 0; i < lv.answers.length; i++) {
    const s = lv.answers[i];
    if (s.used) continue;
    const pc = parkCheck(box, s, G.tol);
    if (s.crossed) { if (pc.aligned && pc.n >= G.need) onCrossed = true; continue; }
    if (s.cool && pc.n < 6) s.cool = false;
    if (pc.aligned && pc.n >= G.need) { cand = s; break; }
    if (pc.n >= 7 && !s.cool) { near = s; nearAligned = pc.aligned; }
  }
  G.inSpot = cand && !cand.cool ? cand : null;
  const still = Math.abs(car.v) < 5;
  if (G.inSpot && still) {
    G.hold += h;
    if (G.hold >= HOLD) { G.hold = 0; if (isTarget(cand)) rightSpot(cand); else wrongSpot(cand); }
  } else G.hold = 0;
  if (onCrossed && still && G.t - G.lastTip > 5) { G.lastTip = G.t; toast('That one is crossed out. Try another spot.', 2400); }
  if (G.inSpot && !still && gas !== 0) {
    G.pressT += h;
    if (G.pressT > 1.3 && G.t - G.lastTip > 5) { G.lastTip = G.t; toast('Let go to park.', 2200); }
  } else G.pressT = 0;
  // a nudge when the car is nearly in but not quite
  if (!G.inSpot && near && still && gas === 0) {
    G.stillT += h;
    if (G.stillT > 1.1 && G.t - G.lastTip > 5) { G.lastTip = G.t; toast(nearAligned ? 'Pull in all the way.' : 'Straighten the car.', 2200); }
  } else G.stillT = 0;
}
function rightSpot(s) {
  const q = G.q;
  if (q.seq) {
    s.used = true; G.step++; G.flash = { s, t: G.t, good: true };
    G.pops.push({ x: s.x, y: s.y - 20, text: s.label, t0: G.t, col: '#7dffa8' });
    drawSign();
    if (G.step < q.seq.length) { Snd.sfx.step(); return; }
  }
  // this question is answered
  const clean = G.roundWrong === 0 && !G.roundRevealed;
  tally(q.skill, clean);
  if (clean) G.firstTry++;
  G.inSpot = null;
  if (G.round >= G.rounds) { finish(s); return; }
  G.between = true; G.flash = { s, t: G.t, good: true }; G.nextAt = G.t + 1.7; G.coachAt = -1;
  Snd.sfx.step();
  burst(26);
  toast(q.explain, 1800);
  if ((qHelp() === 3 || helpOf('read') === 3) && canSpeak() && Voice.sure()) Voice.say(q.sayDone || q.explain);
}
function wrongSpot(s) {
  const q = G.q, h = qHelp(), why = q.why ? q.why(s.label) : '';
  s.cool = true; G.wrong++; G.roundWrong++; G.hint++; S.stat.wrong++;
  G.flash = { s, t: G.t, good: false };
  Snd.sfx.wrong();
  if (G.hint >= 2) G.showTarget = true;
  drawSign(); drawHud();
  if (h === 3 && q.coach && G.hint < 2) { G.coachAt = G.t + 0.65; G.coachNote = (why ? why + ' ' : '') + q.coach.tip; } // lots of help: stop and look at it together
  else if (G.hint >= 2) toast((why ? why + ' ' : '') + 'Look for the glowing spot.', 3800);
  else if (h === 2 && why) { toast(why + ' Tap the Coach sign for a tip.', 4200); $('#btn-coach').classList.add('pulse'); }
  else { toast(q.seq ? 'Not that letter. Which one comes next?' : q.sub === 'math' ? 'Not that one. Check it again.' : 'Not that one. Read it again.', 2800); if (q.coach) $('#btn-coach').classList.add('pulse'); }
}
function burst(n) {
  const cols = ['#f6c31c', '#ff6a5c', '#4db4f0', '#7dffa8', '#ff6eb0', '#ffffff'];
  for (let i = 0; i < n; i++) {
    const an = Math.random() * TAU, sp = 90 + Math.random() * 260;
    G.fx.push({ x: G.car.x, y: G.car.y, vx: Math.cos(an) * sp, vy: Math.sin(an) * sp, rot: an, vr: (Math.random() - 0.5) * 16, life: 0.9 + Math.random() * 0.9, col: cols[i % cols.length] });
  }
}
function finish(s) {
  G.done = true; G.flash = { s, t: G.t, good: true }; G.inSpot = null;
  const stars = starsNow(), old = S.stars[G.i] || 0, before = totalStars(), sub = G.sub;
  if (stars > old) S.stars[G.i] = stars;
  S.stat.parks++;
  // after a run of clean levels offer less help; after two hard ones offer more
  let suggest = null;
  if (sub) {
    const clean = G.wrong === 0 && !G.revealed;
    S.streak[sub] = clean ? (S.streak[sub] || 0) + 1 : 0;
    S.miss[sub] = G.wrong >= 2 || G.revealed ? (S.miss[sub] || 0) + 1 : 0;
    if (clean && S.streak[sub] >= 4 && S.help[sub] > 1) { suggest = { sub, dir: -1 }; S.streak[sub] = 0; } // ask once, then count again
    else if (S.miss[sub] >= 2 && S.help[sub] < 3) { suggest = { sub, dir: 1 }; S.miss[sub] = 0; }
  }
  persist();
  const after = totalStars(), w = worldOf(G.i);
  const result = { stars, suggest, firstTry: G.firstTry, rounds: G.rounds, newCars: GARAGE.filter(id => CARS[id].need > before && CARS[id].need <= after),
    newPaints: PAINTS.filter(p => p[3] && p[3] > before && p[3] <= after), badge: old === 0 && worldDone(w) ? w : -1 };
  Snd.sfx.win();
  burst(70);
  G.result = result; G.doneAt = G.t + 1.15; G.coachAt = -1;
}
// Things that were set to happen a moment later, on the game clock.
function tick() {
  if (G.between && G.nextAt >= 0 && G.t >= G.nextAt) setRound(G.round + 1, false);
  else if (G.done && G.doneAt >= 0 && G.t >= G.doneAt) { G.doneAt = -1; showComplete(G.result); }
  else if (G.coachAt >= 0 && G.t >= G.coachAt) { const note = G.coachNote; G.coachAt = -1; if (!G.done && !G.between) openCoach(note); }
}

// ---------- help the Coach can give on the lot ----------
function wrongStalls() {
  const rest = G.q.seq ? G.q.seq.slice(G.step) : null;
  return G.lv.answers.filter(s => !s.used && !s.crossed && (rest ? rest.indexOf(s.label) < 0 : !s.ok));
}
function canCross() { return wrongStalls().length > 0 && G.lv.answers.filter(s => !s.used && !s.crossed).length > 2; }
function crossOne() {
  if (!canCross()) return false;
  const w = wrongStalls();
  w[Math.floor(Math.random() * w.length)].crossed = true;
  return true;
}
function revealAnswer() { G.showTarget = true; G.revealed = true; G.roundRevealed = true; drawHud(); }

function frame(ts) {
  if (!G.on) return;
  rafId = requestAnimationFrame(frame);
  let dt = (ts - lastTs) / 1000;
  lastTs = ts;
  if (!(dt > 0)) dt = 0;
  if (dt > 0.1) dt = 0.1;
  if (!G.paused) { let acc = dt; while (acc > 1e-6) { const h = Math.min(acc, 1 / 120); simulate(h); acc -= h; } tick(); }
  render();
  Snd.engineSet(G.paused || G.done || G.between ? 0 : Math.abs(G.car.v) / 150);
  const deg = Math.round(G.car.steer * 105);
  if (deg !== wheelDeg) { wheelDeg = deg; $('#wheel-rim').style.transform = 'rotate(' + deg + 'deg)'; }
}

// ---------- the sign above the lot ----------
function rich(text) {
  const span = el('span', 'sign-text');
  String(text).split('*').forEach((part, j) => { if (part) span.appendChild(j % 2 ? el('b', '', part) : document.createTextNode(part)); });
  return span;
}
function picsEl(p) {
  const w = el('span', 'pics');
  const groups = (n, make) => {
    for (let i = 0; i < n; i += 5) {
      const g = el('span', 'grp');
      for (let j = i; j < Math.min(n, i + 5); j++) g.appendChild(make(j));
      w.appendChild(g);
    }
  };
  if (p.t === 'count') groups(p.n, () => el('span', 'emo', p.e));
  else if (p.t === 'add') { groups(p.a, () => el('i', 'dot a')); w.appendChild(el('span', 'op', '+')); groups(p.b, () => el('i', 'dot b')); }
  else groups(p.a, j => el('i', 'dot a' + (j >= p.a - p.b ? ' gone' : '')));
  return w;
}
function askEl(q, box) { // the question itself, shared by the sign and the Coach card
  if (q.text) box.appendChild(rich(q.text));
  if (q.big) box.appendChild(el('span', 'sign-big', q.big));
  if (q.bigWord) box.appendChild(el('span', 'sign-word', q.bigWord));
  if (q.eq) box.appendChild(el('span', 'sign-eq', q.eq));
}
function drawSign() {
  const q = G.q, box = $('#sign-body'), h = qHelp();
  box.textContent = '';
  askEl(q, box);
  if (q.pics && !q.noPics && (q.showPics || G.hint >= 1 || (q.sub === 'math' && h === 3))) box.appendChild(picsEl(q.pics));
  if (q.seq) {
    const ghost = G.hint >= 1 || h === 3, sl = el('span', 'slots');
    q.seq.forEach((ch, j) => sl.appendChild(el('span', 'slot' + (j < G.step ? ' got' : j === G.step ? ' now' : '') + (j >= G.step && ghost ? ' ghost' : ''), j < G.step || ghost ? ch : '')));
    box.appendChild(sl);
  }
  $('#btn-say').hidden = !(Voice.available() && S.opt.voice);
  const cb = $('#btn-coach');
  cb.hidden = !(q.coach && (h >= 2 || G.hint >= 1));
  if (G.hint === 0) cb.classList.remove('pulse');
}
function drawHud() {
  const n = starsNow(), box = $('#hud-stars'), pips = $('#hud-round');
  box.setAttribute('aria-label', n + ' of 3 stars left');
  for (let i = 0; i < 3; i++) box.children[i].classList.toggle('off', i >= n);
  pips.textContent = '';
  pips.hidden = G.rounds < 2;
  pips.setAttribute('aria-label', 'Question ' + G.round + ' of ' + G.rounds);
  for (let i = 1; i <= G.rounds; i++) pips.appendChild(el('i', i < G.round ? 'done' : i === G.round ? 'now' : ''));
}
function toast(msg, ms) {
  const t = $('#toast');
  t.textContent = msg; t.classList.add('on');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(hideToast, ms || 2000);
}
function hideToast() { clearTimeout(toastTimer); $('#toast').classList.remove('on'); }

// ---------- controls: steering wheel, pedals, horn, keyboard ----------
function bindControls() {
  cv = $('#cv'); cx = cv.getContext('2d');
  const wheelEl = $('#wheel');
  let wheelPtr = null;
  const steerFrom = e => {
    const r = wheelEl.getBoundingClientRect();
    let v = (e.clientX - (r.left + r.width / 2)) / (r.width * 0.4);
    v = clamp(v, -1, 1);
    inp.steer = Math.abs(v) < 0.1 ? 0 : v;
  };
  wheelEl.addEventListener('pointerdown', e => {
    e.preventDefault(); wheelPtr = e.pointerId; wheelEl.classList.remove('pulse');
    try { wheelEl.setPointerCapture(e.pointerId); } catch (err) {}
    steerFrom(e);
  });
  wheelEl.addEventListener('pointermove', e => { if (e.pointerId === wheelPtr) steerFrom(e); });
  ['pointerup', 'pointercancel', 'lostpointercapture'].forEach(ev => wheelEl.addEventListener(ev, e => {
    if (e.pointerId === wheelPtr) { wheelPtr = null; inp.steer = null; }
  }));

  const pedal = (node, key) => {
    let ptr = null;
    const set = on => { inp[key] = on; node.classList.toggle('down', on); };
    node.addEventListener('pointerdown', e => {
      e.preventDefault(); ptr = e.pointerId; node.classList.remove('pulse');
      try { node.setPointerCapture(e.pointerId); } catch (err) {}
      set(true);
    });
    ['pointerup', 'pointercancel', 'lostpointercapture'].forEach(ev => node.addEventListener(ev, e => { if (e.pointerId === ptr) { ptr = null; set(false); } }));
    node.addEventListener('contextmenu', e => e.preventDefault());
  };
  pedal($('#ped-go'), 'go'); pedal($('#ped-back'), 'back');
  $('#btn-horn').addEventListener('pointerdown', e => { e.preventDefault(); Snd.unlock(); Snd.sfx.horn(S.horn); });

  const keymap = { ArrowLeft: 'left', a: 'left', A: 'left', ArrowRight: 'right', d: 'right', D: 'right', ArrowUp: 'up', w: 'up', W: 'up', ArrowDown: 'down', s: 'down', S: 'down' };
  window.addEventListener('keydown', e => {
    if (!G.on || e.target.tagName === 'INPUT') return;
    if (keymap[e.key]) { inp.keys[keymap[e.key]] = true; e.preventDefault(); $('#ped-go').classList.remove('pulse'); $('#wheel').classList.remove('pulse'); }
    else if (e.key === ' ' && !e.repeat && !G.paused && e.target.tagName !== 'BUTTON') { Snd.sfx.horn(S.horn); e.preventDefault(); }
    else if (e.key === 'Escape' && !G.done) { if (G.paused) resumeGame(); else showPause(); }
  });
  window.addEventListener('keyup', e => { if (keymap[e.key]) inp.keys[keymap[e.key]] = false; });
  window.addEventListener('blur', () => { inp.keys = {}; inp.go = false; inp.back = false; inp.steer = null; });

  const stageEl = $('#stage');
  if (typeof ResizeObserver === 'function') new ResizeObserver(() => { if (G.on) fit(); }).observe(stageEl);
  window.addEventListener('resize', () => { if (G.on) fit(); });
  // the game screen must never scroll, zoom or select under small fingers
  $('#game').addEventListener('touchmove', e => { if (!e.target.closest('.card')) e.preventDefault(); }, { passive: false });
  document.addEventListener('gesturestart', e => e.preventDefault());
  document.addEventListener('visibilitychange', () => { if (document.hidden) Snd.engineSet(0); });
}
