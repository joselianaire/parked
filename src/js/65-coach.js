// ---------- the Coach: teaches the idea behind a question and gives small hands something to count ----------
// Three gauges set how much it does: 1 = on my own, 2 = some help, 3 = lots of help, separately for reading, math and driving.
const SUBJECTS = [['read', 'Reading'], ['math', 'Math'], ['drive', 'Driving']];
function canSpeak() { return Voice.available() && !!S.opt.voice; }
function skillName(k) { for (let i = 0; i < SKILL_NAMES.length; i++) if (SKILL_NAMES[i][0] === k) return SKILL_NAMES[i][1]; return ''; }
function helpText(k, v) {
  if (k === 'drive') return ['', 'Park straight and all the way in. Bumps cost stars.', 'A little extra room to park, and two free bumps.', 'A slower car, lots of room to park, and bumps never cost stars.'][v];
  if (v === 1) return 'No hints until a miss.';
  if (v === 2) return 'The Coach explains each new kind of question once. Tap the yellow Coach sign for a hint.';
  return 'The Coach teaches first on every level and comes back after a miss.' +
    (k === 'math' ? ' Counting pictures are always shown.' : canSpeak() ? ' Questions are read aloud, and words can be tapped to hear them.' : '');
}

// ---------- things to touch ----------
function tapBtn(cls, text) { const b = el('button', cls, text); b.type = 'button'; return b; }
// Tapping one gives it the next number. auto() does the tapping, one at a time.
function countable(items, out, from) {
  let n = from || 0, timer = 0;
  const hit = b => {
    if (b.classList.contains('on')) return;
    n++; b.classList.add('on'); b.dataset.n = String(n); b.disabled = true;
    Snd.sfx.count(n);
    out.textContent = String(n); out.classList.add('num');
  };
  items.forEach(b => b.addEventListener('click', () => hit(b)));
  return {
    auto() {
      clearInterval(timer);
      timer = setInterval(() => {
        const b = items.filter(x => !x.classList.contains('on'))[0];
        if (!b || !document.body.contains(b)) { clearInterval(timer); return; }
        hit(b);
      }, 430);
    }
  };
}
function autoBtn(text, run) {
  const b = tapBtn('btn white sm', text);
  b.addEventListener('click', () => { b.disabled = true; b.classList.add('used'); run(); });
  return b;
}
function mCounters(m, o) {
  const box = el('div', 'model'), row = el('div', 'm-row'), out = el('div', 'm-out', m.start ? 'The yellow box holds ' + m.start + '. Tap the rest to keep counting.' : 'Tap each one to count.'), items = [];
  m.groups.forEach((g, gi) => {
    const pre = !!m.start && gi === 0, grp = el('div', 'm-grp' + (pre ? ' ten' : '')), part = el('div', 'm-part');
    if (gi && m.op) part.appendChild(el('span', 'm-op', m.op));
    for (let i = 0; i < g.n; i++) {
      const b = tapBtn('m-it ' + (g.e ? 'emo' : g.cls || 'a'), g.e || '');
      b.setAttribute('aria-label', pre ? 'Already counted' : 'Count this one');
      if (pre) b.disabled = true; else items.push(b);
      grp.appendChild(b);
    }
    if (pre) grp.dataset.n = String(m.start);
    part.appendChild(grp); row.appendChild(part);
  });
  const c = countable(items, out, m.start || 0);
  box.appendChild(row); box.appendChild(out);
  if (o.lots) box.appendChild(autoBtn('Count for me', c.auto));
  return box;
}
function mTakeaway(m, o) {
  const box = el('div', 'model'), grp = el('div', 'm-grp'), out = el('div', 'm-out', 'Tap ' + m.take + ' to take ' + (m.take === 1 ? 'it' : 'them') + ' away.'), dots = [];
  let gone = 0, c = null, timer = 0;
  const take = b => {
    if (gone >= m.take || b.classList.contains('gone')) return;
    gone++; b.classList.add('gone'); b.disabled = true;
    Snd.sfx.cone();
    if (gone < m.take) { out.textContent = 'Take away ' + (m.take - gone) + ' more.'; return; }
    // step two: count what is left
    const rest = dots.filter(d => !d.classList.contains('gone'));
    out.textContent = rest.length ? 'Now tap the ones that are left to count them.' : 'None are left. That is zero.';
    rest.forEach(d => d.setAttribute('aria-label', 'Count this one'));
    c = countable(rest, out, 0);
  };
  for (let i = 0; i < m.n; i++) {
    const b = tapBtn('m-it a', '');
    b.setAttribute('aria-label', 'Take this one away');
    b.addEventListener('click', () => take(b));
    dots.push(b); grp.appendChild(b);
  }
  box.appendChild(grp); box.appendChild(out);
  if (o.lots) box.appendChild(autoBtn('Do it for me', () => {
    timer = setInterval(() => {
      if (!document.body.contains(grp)) { clearInterval(timer); return; }
      if (gone < m.take) { const rest = dots.filter(d => !d.classList.contains('gone')); take(rest[rest.length - 1]); }
      else { clearInterval(timer); if (c) c.auto(); }
    }, 430);
  }));
  return box;
}
function mFrame(m, o) {
  const box = el('div', 'model'), grid = el('div', 'm-frame'), out = el('div', 'm-out', 'Tap each empty box to count it.'), empties = [];
  for (let i = 0; i < m.total; i++) {
    const full = i < m.filled, b = tapBtn('m-cell' + (full ? ' full' : ''), '');
    b.setAttribute('aria-label', full ? 'Full box' : 'Count this empty box');
    if (full) b.disabled = true; else empties.push(b);
    grid.appendChild(b);
  }
  const c = countable(empties, out, 0);
  box.appendChild(grid); box.appendChild(out);
  if (o.lots) box.appendChild(autoBtn('Count for me', c.auto));
  return box;
}
// Numbers in counting order. Short runs are one line; long runs wrap in rows of ten like a number chart.
function mLine(m) {
  const box = el('div', 'model'), track = el('div', 'm-track');
  let lo = m.lo, cols = m.hi - m.lo + 1;
  if (cols > 11) { lo = Math.floor(lo / 10) * 10; cols = 10; }
  track.style.gridTemplateColumns = 'repeat(' + cols + ',minmax(0,1fr))';
  for (let v = lo; v <= m.hi; v++) {
    const ask = m.ask.indexOf(v) >= 0;
    track.appendChild(el('span', 'm-tile' + (ask ? ' ask' : m.marks.indexOf(v) >= 0 ? ' mark' : ''), ask ? '?' : String(v)));
  }
  box.appendChild(track);
  if (m.hop) box.appendChild(el('div', 'm-out', m.hop[1] > m.hop[0] ? 'One hop forward →' : '← One hop back'));
  return box;
}
function mChain(m) {
  const box = el('div', 'model'), row = el('div', 'm-chain');
  m.items.forEach((t, i) => {
    if (i) row.appendChild(el('span', 'm-hop', '+' + m.by + ' →'));
    row.appendChild(el('span', 'm-tile' + (t === '?' ? ' ask' : ' mark'), t));
  });
  box.appendChild(row);
  return box;
}
// A word with its first letters or its ending marked.
function wordEl(text, head, tail) {
  const w = el('span', 'm-word'), h = head || 0, t = Math.min(tail || 0, text.length - h);
  if (h) w.appendChild(el('b', '', text.slice(0, h)));
  w.appendChild(document.createTextNode(text.slice(h, text.length - t)));
  if (t) w.appendChild(el('b', '', text.slice(text.length - t)));
  return w;
}
function hearable(node, text) {
  node.classList.add('hear');
  node.setAttribute('aria-label', 'Hear: ' + text);
  node.addEventListener('click', () => Voice.say(text));
  return node;
}
function mTiles(m, o) {
  const box = el('div', 'model'), row = el('div', 'm-words');
  if (m.pic) box.appendChild(el('div', 'm-pic', m.pic));
  if (m.lead) { const l = el('div', 'm-lead'); l.appendChild(wordEl(m.lead.text, 0, m.lead.tail)); box.appendChild(l); }
  m.items.forEach(it => {
    const t = o.hear ? hearable(tapBtn('m-wtile', ''), it.text) : el('span', 'm-wtile');
    if (it.pic && o.lots) t.appendChild(el('span', 'emo', it.pic));
    t.appendChild(wordEl(it.text, it.head, it.tail));
    row.appendChild(t);
  });
  box.appendChild(row);
  if (o.hear) box.appendChild(el('div', 'm-out', 'Tap a word to hear it.'));
  return box;
}
function mTries(m, o) {
  const box = el('div', 'model'), list = el('div', 'm-lines');
  m.lines.forEach(t => list.appendChild(o.hear ? hearable(tapBtn('m-line', t), t) : el('div', 'm-line', t)));
  box.appendChild(list);
  if (o.hear) box.appendChild(el('div', 'm-out', 'Tap a sentence to hear it.'));
  return box;
}
function mChart(m) {
  const box = el('div', 'model'), g = el('div', 'm-chart');
  m.rows.forEach(r => { const c = el('span', 'm-pair'); c.appendChild(el('b', '', r[1])); c.appendChild(document.createTextNode(r[0])); g.appendChild(c); });
  box.appendChild(g);
  return box;
}
function mWord(m, o) {
  const box = el('div', 'model'), row = el('div', 'm-letters');
  if (m.pic) box.appendChild(el('div', 'm-pic', m.pic));
  m.text.split('').forEach(ch => row.appendChild(el('span', 'm-letter' + (ch === '_' ? ' gap' : ''), ch === '_' ? '' : ch)));
  box.appendChild(row);
  if (o.hear && m.say) { const b = tapBtn('btn white sm', 'Hear the word'); b.addEventListener('click', () => Voice.say(m.say)); box.appendChild(b); }
  return box;
}
function mSteps(m) {
  const box = el('div', 'model'), ol = el('ol', 'm-steps');
  m.lines.forEach(t => ol.appendChild(el('li', '', t)));
  box.appendChild(ol);
  if (m.spot && G.q.scene && G.q.scene.keys && G.q.scene.keys.length) box.appendChild(btn('Show me on the lot', 'coach-spot', 'white sm'));
  return box;
}
const MODELS = { counters: mCounters, takeaway: mTakeaway, frame: mFrame, line: mLine, chain: mChain, tiles: mTiles, tries: mTries, chart: mChart, word: mWord, steps: mSteps };

// ---------- the Coach card ----------
function openCoach(note) {
  if (!G.on || G.done || G.between || !G.q.coach) return;
  const q = G.q, co = q.coach, lots = qHelp() === 3, readLots = helpOf('read') === 3 && canSpeak(); // reading help also reads math questions aloud
  G.paused = true; G.coachAt = -1; Snd.engineSet(0);
  inp.go = false; inp.back = false; inp.steer = null; inp.keys = {};
  hideToast(); $('#btn-coach').classList.remove('pulse');
  if (q.skill) S.seen[q.skill] = 1;
  const card = el('div', 'card coach'), head = el('h2', 'coach-h'), dia = el('span', 'dia'), ask = el('div', 'coach-q'), row = el('div', 'row');
  dia.appendChild(el('span', '', '?')); dia.setAttribute('aria-hidden', 'true');
  head.appendChild(dia); head.appendChild(document.createTextNode('Coach'));
  card.appendChild(head);
  card.appendChild(el('p', 'coach-skill', skillName(q.skill)));
  if (note) card.appendChild(el('p', 'coach-note', note));
  askEl(q, ask); card.appendChild(ask);
  card.appendChild(el('p', 'coach-idea', co.idea));
  if (co.eqn) card.appendChild(el('p', 'coach-eqn', 'The story says: ' + co.eqn + ' = ?'));
  const make = MODELS[co.model && co.model.t];
  if (make) card.appendChild(make(co.model, { lots, hear: readLots }));
  UI.coachSay = [note, co.idea, q.say || q.text || q.eq].filter(Boolean).join(' ');
  if (canSpeak()) row.appendChild(btn('Read it to me', 'coach-say', 'white sm'));
  if (canCross()) row.appendChild(btn('Cross out one', 'coach-cross', 'yellow sm'));
  if (!G.showTarget && (G.hint >= 1 || G.lv.answers.some(s => s.crossed))) row.appendChild(btn('Show me the answer', 'coach-show', 'blue sm'));
  if (row.children.length) card.appendChild(row);
  card.appendChild(btn('OK, drive!', 'close'));
  openModal(card, 'Coach');
  if (readLots && Voice.sure()) Voice.say(UI.coachSay, null, true);
}

// ---------- the help gauges ----------
function dialSvg(v) {
  const pt = (r, a) => (60 + r * Math.cos((a * Math.PI) / 180)).toFixed(1) + ' ' + (62 - r * Math.sin((a * Math.PI) / 180)).toFixed(1);
  const wedge = (a0, a1) => 'M' + pt(54, a0) + 'A54 54 0 0 1 ' + pt(54, a1) + 'L' + pt(34, a1) + 'A34 34 0 0 0 ' + pt(34, a0) + 'Z';
  let s = '<svg viewBox="0 0 120 72" aria-hidden="true">';
  [[178, 122], [118, 62], [58, 2]].forEach((w, i) => { s += '<path d="' + wedge(w[0], w[1]) + '" fill="' + (i < v ? '#f6c31c' : 'rgba(255,255,255,.16)') + '"/>'; });
  s += '<g transform="rotate(' + (v - 2) * 60 + ' 60 62)"><path d="M56.5 62L60 16l3.5 46z" fill="#f5f2e8"/></g><circle cx="60" cy="62" r="7" fill="#f5f2e8"/><circle cx="60" cy="62" r="3" fill="#14161a"/></svg>';
  return s;
}
function gaugeRow(k, name) {
  const v = helpOf(k), row = el('div', 'g-row'), dial = el('div', 'g-dial'), seg = el('div', 'g-seg');
  row.dataset.k = k;
  dial.innerHTML = dialSvg(v);
  dial.appendChild(el('span', '', name));
  seg.setAttribute('role', 'group'); seg.setAttribute('aria-label', name + ' help');
  for (let n = 1; n <= 3; n++) {
    const b = pickBtn('pick', 'help-set', n, HELP_NAMES[n], v === n);
    b.dataset.k = k;
    seg.appendChild(b);
  }
  row.appendChild(dial); row.appendChild(seg); row.appendChild(el('p', 'g-desc', helpText(k, v)));
  return row;
}
// first: shown once before the first drive. level: the level to start when the card is done.
function showHelp(o) {
  o = o || {};
  if (G.on && !G.done) { G.paused = true; Snd.engineSet(0); }
  UI.afterHelp = o.level == null ? null : o.level;
  const card = el('div', 'card help');
  card.appendChild(el('h2', '', 'How much help?'));
  card.appendChild(el('p', 'tip', o.first ? 'Grown-ups: set how much the Coach helps. You can change it any time from Home or the pause sign.' : 'Set how much the Coach helps with each part of the game.'));
  SUBJECTS.forEach(s => card.appendChild(gaugeRow(s[0], s[1])));
  card.appendChild(btn(o.level != null ? 'Start driving' : 'Done', 'help-done'));
  openModal(card, 'How much help');
}
function setHelp(k, v) {
  if (!S.help[k] || v < 1 || v > 3) return;
  S.help[k] = v; S.helpSet = true;
  if (S.streak[k] != null) { S.streak[k] = 0; S.miss[k] = 0; }
  persist();
  applyHelp();
}
