// Rolls every level's questions many times, at every stage of a level, and checks each one:
// well formed, exactly one right answer, and Coach teaching that is true for that exact question.
const fs = require('fs'), vm = require('vm'), path = require('path');
const files = ['00-util.js', '30-cars.js', '40-questions.js', '50-levels.js'];
const src = files.map(f => fs.readFileSync(path.join(__dirname, '../src/js', f), 'utf8')).join('\n');
const ctx = { console, Math };
vm.createContext(ctx);
vm.runInContext(src + '\nthis.API = {LEVELS, buildLevel, roundsOf, PICS, ALL_WORDS, RHYMES, RIMES, SENTENCES, OPPOSITES, CATEGORIES, NUMW};', ctx);
const A = ctx.API;
let bad = 0, total = 0;
const samples = {}, ranges = {};
const fail = (i, seed, msg, lv) => { bad++; if (bad < 40) console.log('LEVEL ' + (i + 1) + ' seed ' + seed + ': ' + msg + '  ' + JSON.stringify({ t: lv.q.text, eq: lv.q.eq, c: lv.answers.map(s => s.label + (s.ok ? '*' : '')) })); };
const num = s => Number(s);

// What the Coach shows must agree with the question it is shown for.
function checkCoach(i, seed, lv) {
  const q = lv.q, co = q.coach, right = lv.answers.filter(s => s.ok)[0];
  if (q.gen === 'tutor') { if (co) fail(i, seed, 'practice drive has a coach', lv); return; }
  if (!co || !co.idea || !co.tip || !co.model || typeof q.why !== 'function') { fail(i, seed, 'no coach', lv); return; }
  if (q.sub !== 'read' && q.sub !== 'math') fail(i, seed, 'no subject', lv);
  if (/undefined|NaN|\[object/.test(JSON.stringify(co))) fail(i, seed, 'bad coach text ' + JSON.stringify(co), lv);
  lv.answers.forEach(s => {
    const w = q.why(s.label);
    if (typeof w !== 'string' || !w || /undefined|NaN|\[object/.test(w)) fail(i, seed, 'bad why: ' + w, lv);
    // what is said about a wrong word may never contain the right word
    if (!s.ok && right && right.kind === 'word' && /^[a-z]{3,}$/.test(right.label) && new RegExp('\\b' + right.label + '\\b', 'i').test(w)) fail(i, seed, 'why names the answer: ' + w, lv);
  });
  const m = co.model, ans = right ? num(right.label) : NaN, p = q.pics;
  if (m.t === 'counters') {
    const n = m.groups.reduce((a, g) => a + g.n, 0);
    if (q.sub === 'math' && n !== ans) fail(i, seed, 'counters show ' + n + ' but the answer is ' + ans, lv);
    if (m.start && m.groups[0].n !== m.start) fail(i, seed, 'pre-counted group is not ' + m.start, lv);
  } else if (m.t === 'takeaway') {
    if (m.n - m.take !== ans || m.take < 1 || m.take >= m.n + 1) fail(i, seed, 'takeaway ' + m.n + '-' + m.take + ' vs ' + ans, lv);
  } else if (m.t === 'frame') {
    if (m.total - m.filled !== ans || m.filled < 1) fail(i, seed, 'frame ' + m.total + '/' + m.filled + ' vs ' + ans, lv);
  } else if (m.t === 'line') {
    m.marks.concat(m.ask).forEach(v => { if (v < m.lo || v > m.hi) fail(i, seed, 'number ' + v + ' is off the line ' + m.lo + '..' + m.hi, lv); });
    if (m.ask.length && m.ask[0] !== ans) fail(i, seed, 'line asks for ' + m.ask[0] + ' but the answer is ' + ans, lv);
    if (m.ask.some(v => m.marks.indexOf(v) >= 0)) fail(i, seed, 'asked number is also marked', lv);
    if (!m.ask.length && lv.answers.some(s => m.marks.indexOf(num(s.label)) < 0)) fail(i, seed, 'a choice is missing from the line', lv);
    if (m.hi - m.lo > 29) fail(i, seed, 'line too long', lv);
  } else if (m.t === 'chain') {
    const a = num(m.items[0]), b = num(m.items[1]), c = num(m.items[2]);
    if (b - a !== m.by || c - b !== m.by || c + m.by !== ans || m.items[3] !== '?') fail(i, seed, 'chain is wrong ' + m.items.join(','), lv);
  } else if (m.t === 'tiles') {
    if (m.items.length !== lv.answers.length) fail(i, seed, 'tiles do not match the choices', lv);
    m.items.forEach(it => { if (lv.answers.every(s => s.label !== it.text)) fail(i, seed, 'tile ' + it.text + ' is not a choice', lv); });
    if (m.lead) { // rhymes: the marked ending of the answer must be the cue's ending, and of no other choice
      const end = w => w.text.slice(w.text.length - w.tail), cue = end(m.lead);
      m.items.forEach(it => { const same = end(it) === cue, ok = it.text === right.label; if (same !== ok) fail(i, seed, 'rhyme ending: ' + it.text + ' vs ' + m.lead.text, lv); });
    }
  } else if (m.t === 'tries') {
    if (m.lines.length !== lv.answers.length || m.lines.some(l => l.indexOf('___') >= 0)) fail(i, seed, 'tries not filled in', lv);
  } else if (m.t === 'chart') {
    const row = m.rows.filter(r => r[1] === right.label)[0];
    if (!row || q.text.indexOf('*' + row[0] + '*') < 0) fail(i, seed, 'chart lacks the asked word', lv);
  } else if (m.t === 'word') {
    if (!m.text || (m.say && m.say !== m.text)) fail(i, seed, 'word model', lv);
  } else if (m.t === 'steps') {
    if (!m.lines.length) fail(i, seed, 'no steps', lv);
    if (m.spot && (!q.scene || !Array.isArray(q.scene.keys))) fail(i, seed, 'nothing to show on the lot', lv);
  } else fail(i, seed, 'unknown model ' + m.t, lv);
  if (q.scene && q.scene.keys) q.scene.keys.forEach(k => { const o = q.scene.occ[k]; if (!o || !o.color) fail(i, seed, 'ring is on an empty stall', lv); });
}

for (let i = 0; i < A.LEVELS.length; i++) {
  const R = A.roundsOf(i);
  for (let r = 1; r <= R; r++) {
    for (let seed = 1; seed <= 400; seed++) {
      const lv = A.buildLevel(i, seed * 7919 + i + r * 131, { name: 'Driver', stage: r / R, lot: 77 + seed }), q = lv.q;
      total++;
      const str = JSON.stringify([q.text, q.eq, q.explain, q.say, q.big, q.bigWord]);
      if (/undefined|NaN/.test(str)) fail(i, seed, 'bad text ' + str, lv);
      if (!q.explain) fail(i, seed, 'no explain', lv);
      if (!q.text && !q.eq) fail(i, seed, 'no prompt', lv);
      const labels = lv.answers.map(s => s.label);
      if (q.seq) {
        const pool = labels.slice();
        for (const ch of q.seq) { const k = pool.indexOf(ch); if (k < 0) fail(i, seed, 'missing letter ' + ch, lv); else pool.splice(k, 1); }
        if (pool.some(ch => q.seq.indexOf(ch) >= 0)) fail(i, seed, 'extra letter is in the word', lv);
      } else {
        if (lv.answers.filter(s => s.ok).length !== 1) fail(i, seed, 'right answers != 1', lv);
        if (!q.scene) {
          if (new Set(labels).size !== labels.length) fail(i, seed, 'duplicate choices', lv);
          if (labels.some(l => l === '' || l == null)) fail(i, seed, 'empty label', lv);
          if (lv.stalls.some(s => s.role === '_') && lv.def.rows.every(r => (r.p || '').indexOf('_') < 0)) fail(i, seed, 'fewer choices than answer stalls', lv);
        } else {
          // sentence scenes: check the sentence is true for the target and false for the other empty stalls
          const occ = q.scene.occ, t = q.scene.target, m = /(between|left|right|next to)\*? (?:of )?the (?:two )?(\w+) (\w+?)s?\.$/.exec(q.text.replace(/\*/g, '*'));
          const kindOf = { car: 'sedan', truck: 'pickup', van: 'van' };
          if (!m) { fail(i, seed, 'sentence not understood: ' + q.text, lv); continue; }
          const rel = m[1], col = m[2], typ = kindOf[m[3]];
          const isKey = j => !!(j >= 0 && j < occ.length && occ[j] && occ[j].color === col && occ[j].type === typ);
          const truth = j => rel === 'between' ? isKey(j - 1) && isKey(j + 1) : rel === 'left' ? isKey(j + 1) : rel === 'right' ? isKey(j - 1) : isKey(j - 1) || isKey(j + 1);
          occ.forEach((o, j) => { if (o === null && truth(j) !== (j === t)) fail(i, seed, 'sentence wrong for stall ' + j + ' ' + q.text + ' ' + JSON.stringify(occ), lv); });
          if (occ.filter(o => o === null).length < 2) fail(i, seed, 'only one empty stall', lv);
          if (!q.scene.keys.every(isKey) || q.scene.keys.length !== occ.filter((o, j) => isKey(j)).length) fail(i, seed, 'ring does not match the sentence', lv);
        }
      }
      checkCoach(i, seed, lv);
      // how big the right answer gets at each stage of a level
      const right = lv.answers.filter(s => s.ok)[0];
      if (q.sub === 'math' && right && isFinite(Number(right.label))) {
        const key = i + ':' + r, v = Number(right.label), g = ranges[key] || (ranges[key] = [v, v]);
        g[0] = Math.min(g[0], v); g[1] = Math.max(g[1], v);
      }
      if (seed <= 2) (samples[i] = samples[i] || []).push('q' + r + '  ' + (q.text || '') + (q.bigWord ? ' [' + q.bigWord + ']' : '') + (q.big ? ' ' + q.big : '') + (q.eq ? '  ' + q.eq : '') + '  ->  ' + (q.seq ? q.seq.join('') + ' from ' + labels.join('') : labels.map((l, k) => l + (lv.answers[k].ok ? '*' : '')).join(' | ')) + '   (' + q.explain + ')');
    }
  }
}
if (process.argv[2] === 'show') Object.keys(samples).forEach(i => { console.log('\n' + (Number(i) + 1) + ' ' + A.LEVELS[i].name); samples[i].forEach(s => console.log('   ' + s)); });
if (process.argv[2] === 'ramp') {
  console.log('\nRight answers by question (smallest to largest), math levels:');
  for (let i = 0; i < A.LEVELS.length; i++) {
    const R = A.roundsOf(i), parts = [];
    for (let r = 1; r <= R; r++) if (ranges[i + ':' + r]) parts.push('q' + r + ' ' + ranges[i + ':' + r].join('-'));
    if (parts.length) console.log(String(i + 1).padStart(2) + ' ' + A.LEVELS[i].name.padEnd(22) + parts.join('   '));
  }
}
console.log('\n' + total + ' questions checked, ' + bad + ' problems');
process.exit(bad ? 1 : 0);
