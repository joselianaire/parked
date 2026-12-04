// ---------- streets and levels (no DOM here) ----------
const WORLDS = [
  { name: 'Driving School', blade: 'DRIVING SCHOOL', skill: 'First drives', theme: 'park' },
  { name: 'Word Street', blade: 'WORD ST', skill: 'Reading words', theme: 'city' },
  { name: 'Number Lane', blade: 'NUMBER LN', skill: 'Counting', theme: 'beach' },
  { name: 'Plus Plaza', blade: 'PLUS PLZ', skill: 'Adding', theme: 'fall' },
  { name: 'Story Road', blade: 'STORY RD', skill: 'Reading sentences', theme: 'snow' },
  { name: 'Minus Mountain', blade: 'MINUS MTN', skill: 'Subtracting', theme: 'desert' },
  { name: 'Spelling Speedway', blade: 'SPELLING SPDWY', skill: 'Spelling', theme: 'track' },
  { name: 'Mega Math Mall', blade: 'MEGA MATH MALL', skill: 'Bigger math', theme: 'night' }
];
const PER_WORLD = 5;
const THEMES = {
  park: { ground: '#57a646', tuft: '#4a9340', curb: '#c9ccd1', line: '#f5f2e8', tree: '#2f7d32' },
  city: { ground: '#8f959e', tuft: '#838993', curb: '#d7d9dd', line: '#f5f2e8', tree: '#3d8b40' },
  beach: { ground: '#e6d199', tuft: '#d8c184', curb: '#f1ead2', line: '#f5f2e8', tree: '#3a9a5c' },
  fall: { ground: '#b88437', tuft: '#a4712a', curb: '#d8cdbb', line: '#f5f2e8', tree: '#d9622b' },
  snow: { ground: '#e4edf4', tuft: '#d0deea', curb: '#b9c4cf', line: '#f6c31c', tree: '#2d6e52' },
  desert: { ground: '#d9a066', tuft: '#c98d52', curb: '#e7d3b5', line: '#f5f2e8', tree: '#5c9a4a' },
  track: { ground: '#3f8f3f', tuft: '#357c35', curb: '#e8413a', line: '#f5f2e8', tree: '#2f7d32' },
  night: { ground: '#1c2a44', tuft: '#172339', curb: '#8f98a8', line: '#f6c31c', tree: '#1f5a45' }
};
const NPC_TYPES = ['sedan', 'hatch', 'suv', 'van', 'pickup', 'sedan'];
const NPC_COLORS = ['red', 'blue', 'green', 'yellow', 'orange', 'purple', 'white', 'silver', 'black', 'teal', 'sky'];

const SIDE2 = (w, cy, p) => [{ k: 'left', n: p.length, w, cy, p }, { k: 'right', n: p.length, w, cy, p }];
const PADS8 = [[130, 105], [325, 105], [515, 105], [710, 105], [112, 300], [728, 300], [170, 492], [670, 492]];

// rows: k = top | bot | left | right | par | pads.  p = one letter per stall: A answer, N parked car, _ empty, S set by the sentence.
// need = how many of 15 body points must sit inside the stall.  tol = how many degrees off straight is still fine.
const LEVELS = [
  // 1 Driving School
  { name: 'Roll In', q: ['tutor', { text: 'Press GO. Drive into the box.' }], rows: [{ k: 'top', n: 1, w: 120, d: 136, p: 'A' }], need: 10, tol: 40,
    guide: [[420, 440], [420, 190]] },
  { name: 'First Turn', q: ['tutor', { text: 'Turn the wheel. Park in the box.' }], rows: [{ k: 'left', n: 1, w: 116, d: 136, cy: 250, p: 'A' }], need: 10, tol: 40,
    guide: [[420, 440], [420, 330], [350, 256], [190, 250]] },
  { name: 'Color Stop', q: ['color'], rows: [{ k: 'top', n: 3, w: 108, p: 'AAA' }], need: 10, tol: 40 },
  { name: 'Count the Cars', q: ['count', { min: 1, max: 5 }], rows: [{ k: 'top', n: 3, w: 104, p: 'AAA' }], cones: [[300, 330], [540, 330]], need: 10, tol: 40 },
  { name: 'Picture Words', q: ['pic2word', { len: [3] }], rows: [{ k: 'top', n: 5, w: 96, p: 'ANANA' }], need: 10, tol: 38 },
  // 2 Word Street
  { name: 'Sound It Out', q: ['pic2word', { len: [3, 4] }], rows: [{ k: 'top', n: 5, w: 92, p: 'ANANA' }], cones: [[420, 330], [340, 250], [500, 250]], need: 11, tol: 35 },
  { name: 'Find the Picture', q: ['word2pic', { len: [3, 4] }], rows: [{ k: 'top', n: 4, w: 96, p: 'AAAA' }], isl: [[360, 290, 120, 40]], need: 11, tol: 35 },
  { name: 'Color Words', q: ['color'], rows: SIDE2(92, 230, 'AA'), cones: [[420, 300]], need: 11, tol: 35 },
  { name: 'Number Words', q: ['numword', { max: 10 }], rows: [{ k: 'top', n: 7, w: 84, p: 'ANANANA' }], need: 11, tol: 35 },
  { name: 'Longer Words', q: ['pic2word', { len: [5, 6] }], rows: SIDE2(96, 240, 'AA'), isl: [[370, 200, 100, 100]], need: 11, tol: 35 },
  // 3 Number Lane
  { name: 'Count to Ten', q: ['count', { min: 4, max: 10 }], rows: [{ k: 'top', n: 4, w: 88, p: 'AAAA' }], gate: [340, 620, 230], need: 11, tol: 34 },
  { name: 'What Comes Next', q: ['after', { max: 12 }], rows: [{ k: 'top', n: 4, w: 88, p: 'AAAA' }], cones: [[420, 400], [340, 300], [500, 300], [420, 220]], need: 11, tol: 34 },
  { name: 'Biggest and Smallest', q: ['biggest', { max: 12 }], rows: SIDE2(84, 240, 'AA'), isl: [[330, 190, 180, 110]], need: 11, tol: 34 },
  { name: 'Missing Number', q: ['seq', { max: 15 }], rows: [{ k: 'top', n: 6, w: 80, p: 'ANAANA' }], cones: [[360, 330], [480, 330]], need: 12, tol: 32 },
  { name: 'Count to Twenty', q: ['count', { min: 11, max: 20 }], rows: [{ k: 'top', n: 4, w: 84, p: 'AAAA' }], movers: [[130, 300, 710, 300, 60]], need: 12, tol: 32 },
  // 4 Plus Plaza
  { name: 'Add to Five', q: ['add', { max: 5, pics: 1 }], rows: [{ k: 'top', n: 5, w: 84, p: 'ANANA' }], gate: [340, 230, 230], need: 12, tol: 32 },
  { name: 'Add to Ten', q: ['add', { min: 4, max: 10, pics: 1 }], rows: [{ k: 'top', n: 4, w: 84, p: 'AAAA' }], isl: [[300, 260, 240, 60]], need: 12, tol: 32 },
  { name: 'Plus Signs', q: ['add', { min: 5, max: 10 }], rows: SIDE2(80, 220, 'AA'), cones: [[420, 250], [360, 330], [480, 330]], need: 12, tol: 32 },
  { name: 'Doubles', q: ['doubles', { max: 5 }], rows: [{ k: 'top', n: 6, w: 76, p: 'AANNAA' }], bars: [[420, 245, 170, 16, DOWN]], need: 12, tol: 30 },
  { name: 'Story Sums', q: ['story', { op: 'add', max: 10 }], rows: [{ k: 'top', n: 6, w: 80, p: 'NAAAAN' }], movers: [[150, 330, 690, 330, 62]], need: 12, tol: 30 },
  // 5 Story Road
  { name: 'Rhyme Time', q: ['rhyme'], rows: SIDE2(88, 240, 'AA'), cones: [[420, 330], [420, 250]], need: 12, tol: 30 },
  { name: 'Finish the Sentence', q: ['sentence'], rows: [{ k: 'top', n: 4, w: 100, p: 'AAAA' }], gate: [340, 620, 220], need: 12, tol: 30 },
  { name: 'Next To', q: ['scene', { kind: 'next' }], rows: [{ k: 'top', n: 7, w: 78, p: 'SSSSSSS' }], need: 12, tol: 30 },
  { name: 'Left, Right, Between', q: ['scene', { kind: 'mix' }], rows: [{ k: 'top', n: 7, w: 76, p: 'SSSSSSS' }], cones: [[300, 330], [420, 380], [540, 330]], need: 13, tol: 28 },
  { name: 'Word Detective', q: ['words'], rows: [{ k: 'par', n: 4, len: 176, wid: 62, p: 'AAAA' }], need: 12, tol: 28 },
  // 6 Minus Mountain
  { name: 'Take Away', q: ['sub', { max: 5, pics: 1 }], rows: [{ k: 'top', n: 5, w: 80, p: 'ANANA' }], gate: [330, 210, 210], need: 13, tol: 28 },
  { name: 'Take Away More', q: ['sub', { min: 5, max: 10, pics: 1 }], rows: [{ k: 'top', n: 6, w: 76, p: 'ANAANA' }], isl: [[330, 250, 180, 70]], cones: [[250, 285], [590, 285]], need: 13, tol: 28 },
  { name: 'Minus Signs', q: ['sub', { min: 4, max: 10 }], rows: [{ k: 'top', n: 4, w: 84, cx: 540, p: 'NAAN' }, { k: 'bot', n: 4, w: 84, cx: 540, p: 'NAAN' }],
    start: [90, 300, RIGHT], cones: [[300, 240], [300, 360]], need: 13, tol: 28 },
  { name: 'Plus or Minus', q: ['mixed', { min: 4, max: 10 }], rows: [{ k: 'top', n: 7, w: 72, p: 'ANANANA' }], movers: [[130, 260, 710, 260, 62], [710, 400, 130, 400, 48]], need: 13, tol: 26 },
  { name: 'Story Problems', q: ['story', { op: 'sub', max: 10 }], rows: [{ k: 'par', n: 5, len: 150, wid: 60, p: 'AANAA' }], need: 12, tol: 25 },
  // 7 Spelling Speedway
  { name: 'Missing Letter', q: ['missing'], rows: [{ k: 'top', n: 6, w: 78, p: 'ANAANA' }], gate: [340, 610, 210], need: 13, tol: 26 },
  { name: 'Spell It', q: ['spell', { len: 3 }], rows: [{ k: 'pads', at: [[140, 110], [420, 110], [700, 110], [140, 330], [700, 330]] }], start: [420, 490, UP], cones: [[420, 300]], need: 12, tol: 90 },
  { name: 'Opposite Day', q: ['opposite'], rows: SIDE2(78, 240, 'ANA'), movers: [[160, 410, 680, 410, 58]], need: 13, tol: 26 },
  { name: 'Spell It Again', q: ['spell', { len: 4 }], rows: [{ k: 'pads', at: [[130, 110], [325, 110], [515, 110], [710, 110], [130, 340], [710, 340]] }], start: [420, 490, UP], isl: [[370, 250, 100, 60]], need: 12, tol: 90 },
  { name: 'Spell Your Name', q: ['spell', { name: 1 }], rows: [{ k: 'pads', at: PADS8 }], start: [420, 330, UP], need: 12, tol: 90 },
  // 8 Mega Math Mall
  { name: 'Teen Numbers', q: ['teen'], rows: [{ k: 'top', n: 7, w: 70, p: 'ANANANA' }], cones: [[350, 330], [490, 330], [420, 260]], need: 13, tol: 25 },
  { name: 'Make Ten', q: ['addend', { ten: 1 }], rows: [{ k: 'par', n: 5, len: 146, wid: 58, p: 'AANAA' }], movers: [[150, 300, 690, 300, 58]], need: 13, tol: 22 },
  { name: 'Big Sums', q: ['add', { min: 11, max: 20 }], rows: [{ k: 'top', n: 7, w: 70, p: 'NAAAAAN' }], isl: [[320, 270, 200, 60]], movers: [[160, 420, 680, 420, 58]], need: 13, tol: 24 },
  { name: 'Skip and Subtract', q: ['pick', [['skip', {}], ['sub', { min: 11, max: 20 }], ['addend', { max: 20 }]]], rows: SIDE2(70, 230, 'ANA'),
    gate: [350, 330, 200], movers: [[260, 290, 580, 290, 52]], need: 13, tol: 22 },
  { name: 'Final Exam', q: ['final'], rows: [{ k: 'top', n: 9, w: 66, p: 'ANANANANA' }], movers: [[130, 250, 710, 250, 66], [710, 385, 130, 385, 52]], cones: [[420, 320]], need: 14, tol: 20 }
];
function worldOf(i) { return Math.floor(i / PER_WORLD); }
// How many questions a level asks before it is done. Each one is a little harder than the last.
function roundsOf(i) {
  const def = LEVELS[i], g = def.q[0];
  if (def.rounds) return def.rounds;
  if (g === 'tutor' || g === 'spell') return 1;
  return worldOf(i) === 0 ? 2 : 3;
}

function rowSpots(row) {
  const out = [], d = row.d || 124;
  if (row.k === 'pads') {
    row.at.forEach(p => out.push({ x: p[0], y: p[1], a: 0, w: row.s || 104, d: row.s || 104, any: true }));
    return out;
  }
  for (let i = 0; i < row.n; i++) {
    const off = i - (row.n - 1) / 2;
    if (row.k === 'top') out.push({ x: (row.cx || 420) + off * row.w, y: 24 + d / 2, a: UP, w: row.w, d });
    else if (row.k === 'bot') out.push({ x: (row.cx || 420) + off * row.w, y: WORLD_H - 24 - d / 2, a: DOWN, w: row.w, d });
    else if (row.k === 'left') out.push({ x: 24 + d / 2, y: (row.cy || 300) + off * row.w, a: LEFT, w: row.w, d });
    else if (row.k === 'right') out.push({ x: WORLD_W - 24 - d / 2, y: (row.cy || 300) + off * row.w, a: RIGHT, w: row.w, d });
    else if (row.k === 'par') out.push({ x: (row.cx || 420) + off * row.len, y: 24 + row.wid / 2, a: RIGHT, w: row.wid, d: row.len, par: true });
  }
  return out;
}

function buildLevel(i, seed, env) {
  const def = LEVELS[i], rng = makeRng(seed), spots = [];
  def.rows.forEach(row => {
    const arr = rowSpots(row), p = row.p || '';
    arr.forEach((s, j) => { s.role = p[j] || 'A'; spots.push(s); });
  });
  const scene = spots.filter(s => s.role === 'S');
  const q = makeQuestion(def.q, rng, env, scene.length || spots.filter(s => s.role === 'A').length);
  const lv = { i, def, q, theme: WORLDS[worldOf(i)].theme, start: def.start || [420, 505, UP], need: def.need || 11, tol: def.tol || 32,
    stalls: spots, answers: [], npcs: [], solids: [], rounds: [], cones: [], movers: [], isl: [], bars: [], guide: def.guide || null, sceneStalls: scene.slice() };

  if (scene.length) {
    scene.forEach((s, j) => {
      const o = q.scene.occ[j];
      if (o) { s.role = 'N'; s.npc = o; } else { s.role = 'A'; s.kind = 'none'; s.label = ''; s.ok = j === q.scene.target; }
    });
  } else {
    let j = 0;
    spots.forEach(s => {
      if (s.role !== 'A') return;
      const c = q.choices[j++];
      if (!c) { s.role = '_'; return; }
      s.kind = c.kind; s.label = c.label; s.ok = !!c.ok; s.color = c.color || null;
    });
  }
  lv.answers = spots.filter(s => s.role === 'A');

  const nrng = env && env.lot ? makeRng(env.lot) : rng; // one lot seed per drive keeps the parked cars put between questions
  spots.forEach(s => {
    if (s.role !== 'N') return;
    const o = s.npc || { type: nrng.pick(NPC_TYPES), color: nrng.pick(NPC_COLORS) }, T = CARS[o.type];
    const a = s.a + (nrng() < (s.par ? 0.5 : 0.7) ? 0 : Math.PI);
    lv.npcs.push({ x: s.x, y: s.y, a, type: o.type, color: o.color });
    lv.solids.push({ x: s.x, y: s.y, a, hl: T.L / 2 - 1, hw: T.W / 2 - 1, kind: 'car' });
  });
  (def.isl || []).forEach(r => {
    lv.isl.push({ x: r[0], y: r[1], w: r[2], h: r[3] });
    lv.solids.push({ x: r[0] + r[2] / 2, y: r[1] + r[3] / 2, a: 0, hl: r[2] / 2, hw: r[3] / 2, kind: 'isl' });
  });
  const bars = (def.bars || []).slice();
  if (def.gate) {
    const y = def.gate[0], g0 = def.gate[1] - def.gate[2] / 2, g1 = def.gate[1] + def.gate[2] / 2;
    if (g0 - CURB > 30) bars.push([(CURB + g0) / 2, y, g0 - CURB, 16, 0]);
    if (WORLD_W - CURB - g1 > 30) bars.push([(g1 + WORLD_W - CURB) / 2, y, WORLD_W - CURB - g1, 16, 0]);
  }
  bars.forEach(b => {
    lv.bars.push({ x: b[0], y: b[1], len: b[2], th: b[3], a: b[4] });
    lv.solids.push({ x: b[0], y: b[1], a: b[4], hl: b[2] / 2, hw: b[3] / 2, kind: 'bar' });
  });
  (def.trees || []).forEach(t => lv.rounds.push({ x: t[0], y: t[1], r: t[2], kind: 'tree' }));
  (def.cones || []).forEach(p => lv.cones.push({ x: p[0], y: p[1], up: true, t: 0, vx: 0, vy: 0 }));
  (def.movers || []).forEach(m => {
    lv.movers.push({ x1: m[0], y1: m[1], x2: m[2], y2: m[3], sp: m[4], u: 0, dir: 1, wait: 0, pause: 0.6,
      x: m[0], y: m[1], a: Math.atan2(m[3] - m[1], m[2] - m[0]), len: Math.hypot(m[2] - m[0], m[3] - m[1]) });
  });
  return lv;
}
