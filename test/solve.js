// Proves every level can be finished: an automated driver searches for a way to park in every answer stall.
const fs = require('fs'), vm = require('vm'), path = require('path');
const files = ['00-util.js', '30-cars.js', '40-questions.js', '50-levels.js'];
const src = files.map(f => fs.readFileSync(path.join(__dirname, '../src/js', f), 'utf8')).join('\n');
const ctx = { console, Math };
vm.createContext(ctx);
vm.runInContext(src + '\nthis.API = {LEVELS, WORLDS, buildLevel, carSpec, carBox, stepCar, parkCheck, hitStatic, MAX_STEER, WORLD_W, WORLD_H, makeRng, makeQuestion, GEN, CARS, PICS, ALL_WORDS};', ctx);
const A = ctx.API, TAU = Math.PI * 2;

function solve(lv, spec, cell, na) {
  const gw = Math.ceil(A.WORLD_W / cell), gh = Math.ceil(A.WORLD_H / cell);
  const seen = new Uint8Array(gw * gh * na);
  const key = s => {
    const ai = Math.round((((s.a % TAU) + TAU) % TAU) / TAU * na) % na;
    return (Math.floor(s.y / cell) * gw + Math.floor(s.x / cell)) * na + ai;
  };
  const start = { x: lv.start[0], y: lv.start[1], a: lv.start[2] };
  const q = [start]; seen[key(start)] = 1;
  const reached = new Set(), goals = lv.answers;
  let head = 0;
  while (head < q.length && reached.size < goals.length) {
    const s = q[head++], box = A.carBox(s.x, s.y, s.a, spec);
    for (let g = 0; g < goals.length; g++) {
      if (reached.has(g)) continue;
      const pc = A.parkCheck(box, goals[g], lv.tol);
      if (pc.n >= lv.need && pc.aligned) reached.add(g);
    }
    for (const dir of [1, -1]) for (const st of [-1, -0.5, 0, 0.5, 1]) {
      let cur = s, ok = true;
      for (let k = 0; k < 2 && ok; k++) {
        const nx = A.stepCar(cur, dir * 5, st * A.MAX_STEER, spec);
        if (A.hitStatic(A.carBox(nx.x, nx.y, nx.a, spec), lv)) ok = false; else cur = nx;
      }
      if (!ok) continue;
      const kk = key(cur);
      if (seen[kk]) continue;
      seen[kk] = 1; q.push(cur);
    }
  }
  return { reached, states: q.length };
}

const big = A.carSpec(92, 50);
let bad = 0;
const only = process.argv[2] != null ? [Number(process.argv[2])] : A.LEVELS.map((_, i) => i);
for (const i of only) {
  const seeds = A.LEVELS[i].q[0] === 'scene' ? [11, 22, 33, 44, 55, 66] : [11, 22];
  for (const seed of seeds) {
    const lv = A.buildLevel(i, seed, { name: 'Driver' });
    const notes = [];
    if (A.hitStatic(A.carBox(lv.start[0], lv.start[1], lv.start[2], big), lv)) notes.push('START BLOCKED');
    const okCount = lv.answers.filter(s => s.ok).length;
    if (!lv.q.seq && okCount !== 1) notes.push('RIGHT ANSWERS = ' + okCount);
    if (lv.q.seq) {
      const labels = lv.answers.map(s => s.label);
      for (const ch of lv.q.seq) { const k = labels.indexOf(ch); if (k < 0) notes.push('MISSING LETTER ' + ch); else labels.splice(k, 1); }
    }
    lv.answers.forEach((s, g) => {
      if (A.hitStatic(A.carBox(s.x, s.y, s.a, big), lv)) notes.push('stall ' + g + ' blocked when parked');
    });
    let res = solve(lv, big, 8, 48);
    if (res.reached.size < lv.answers.length) res = solve(lv, big, 5, 72);
    if (res.reached.size < lv.answers.length) notes.push('UNREACHABLE stalls: ' + lv.answers.map((_, g) => g).filter(g => !res.reached.has(g)).join(','));
    if (notes.length) bad++;
    console.log(String(i + 1).padStart(2) + ' ' + A.LEVELS[i].name.padEnd(22) + ' seed ' + seed + '  answers ' + lv.answers.length +
      '  reached ' + res.reached.size + '  states ' + res.states + (notes.length ? '   <<< ' + notes.join('; ') : ''));
  }
}
console.log(bad ? 'PROBLEMS: ' + bad : 'ALL LEVELS SOLVABLE');
process.exit(bad ? 1 : 0);
