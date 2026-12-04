// ---------- menus: home, level map, garage, license, and the cards that open over them ----------
const UI = { screen: 'home', view: null, tab: 'paint', raf: 0, afterHelp: null, coachSay: '' };
const STAR = on => '<svg class="ic' + (on ? ' on' : ' off') + '" viewBox="0 0 24 24" aria-hidden="true"><use href="#i-star"/></svg>';
const LOCK = '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><use href="#i-lock"/></svg>';

function showScreen(name) {
  if (UI.screen === 'game' && name !== 'game') stopGame();
  UI.screen = name;
  document.querySelectorAll('.screen').forEach(s => s.classList.toggle('on', s.id === name));
  closeModal(true);
  $('#game').classList.toggle('lefty', !!S.opt.lefty);
  cancelAnimationFrame(UI.raf);
  if (name === 'home') drawHome();
  else if (name === 'map') drawMap();
  else if (name === 'garage') drawGarage();
  else if (name === 'profile') drawProfile();
}
function refresh() { if (UI.screen !== 'game') showScreen(UI.screen); }

// Paint one car into a canvas, scaled to fit, nose pointing along `ang`.
function paintCar(cvs, id, cfg, o) {
  o = o || {};
  const r = cvs.getBoundingClientRect();
  if (r.width < 6 || r.height < 6) return;
  const dpr = Math.min(window.devicePixelRatio || 1, 2), w = Math.round(r.width * dpr), h = Math.round(r.height * dpr);
  if (cvs.width !== w || cvs.height !== h) { cvs.width = w; cvs.height = h; }
  const c = cvs.getContext('2d'), T = CARS[id], ang = o.ang == null ? UP : o.ang;
  c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, w, h);
  let k;
  if (o.table) {
    const R = Math.min(w, h) / 2 - 4 * dpr;
    c.fillStyle = '#15171a'; c.beginPath(); c.arc(w / 2, h / 2, R, 0, TAU); c.fill();
    c.strokeStyle = '#f6c31c'; c.lineWidth = 5 * dpr; c.setLineDash([16 * dpr, 12 * dpr]);
    c.beginPath(); c.arc(w / 2, h / 2, R - 6 * dpr, 0, TAU); c.stroke(); c.setLineDash([]);
    c.fillStyle = '#3d424b'; c.beginPath(); c.arc(w / 2, h / 2, R - 13 * dpr, 0, TAU); c.fill();
    k = ((R - 13 * dpr) * 2) / (Math.hypot(T.L, T.W) + 26);
  } else {
    const ex = Math.abs(Math.cos(ang)) * T.L + Math.abs(Math.sin(ang)) * T.W, ey = Math.abs(Math.sin(ang)) * T.L + Math.abs(Math.cos(ang)) * T.W;
    k = Math.min(w / (ex + 36), h / (ey + 36));
  }
  c.translate(w / 2, h / 2); c.scale(k, k); c.rotate(ang);
  drawCar(c, id, cfg, { a: ang, t: o.t || 0, scale: k, steer: o.steer || 0 });
  if (o.veil) {
    c.setTransform(1, 0, 0, 1, 0, 0);
    c.fillStyle = 'rgba(21,23,26,.74)'; c.beginPath(); c.arc(w / 2, h / 2, Math.min(w, h) / 2 - 17 * dpr, 0, TAU); c.fill();
  }
}

// ---------- home ----------
function drawHome() {
  const n = totalStars(), nx = nextLevel(), all = levelsDone() >= LEVELS.length;
  $('#home-chip').textContent = n + (n === 1 ? ' star' : ' stars') + ' · ' + rankOf(n);
  $('#home-next').textContent = all ? 'Every level is done. Pick one to replay.' : 'Level ' + (nx + 1) + ' · ' + LEVELS[nx].name;
  $('#home-save').textContent = saveStatus();
  $('#home-help').textContent = 'Reading ' + helpOf('read') + ' · Math ' + helpOf('math') + ' · Driving ' + helpOf('drive');
  const id = carOpen(S.car) ? S.car : 'muscle';
  requestAnimationFrame(() => paintCar($('#home-car'), id, cfgOf(id), { ang: UP }));
}

// ---------- level map ----------
function drawMap() {
  const list = $('#map-list'), nx = nextLevel();
  list.textContent = '';
  $('#map-stars').textContent = totalStars() + ' of ' + LEVELS.length * 3;
  WORLDS.forEach((w, wi) => {
    const sec = el('section', 'street'), blade = el('div', 'blade'), row = el('div', 'stalls');
    blade.appendChild(el('span', '', w.blade)); blade.appendChild(el('small', '', w.skill));
    for (let k = 0; k < PER_WORLD; k++) {
      const i = wi * PER_WORLD + k, open = levelOpen(i), st = S.stars[i] || 0;
      const b = el('button', 'stall' + (open ? '' : ' locked') + (open && i === nx && !st ? ' next' : ''));
      b.type = 'button'; b.dataset.act = 'level'; b.dataset.i = String(i); b.disabled = !open;
      b.setAttribute('aria-label', 'Level ' + (i + 1) + ', ' + LEVELS[i].name + (open ? ', ' + st + ' of 3 stars' : ', locked'));
      b.appendChild(el('span', 'n', String(i + 1)));
      b.appendChild(el('span', 'nm', LEVELS[i].name));
      const pips = el('span', 'pips');
      pips.innerHTML = open ? STAR(st > 0) + STAR(st > 1) + STAR(st > 2) : LOCK;
      b.appendChild(pips);
      row.appendChild(b);
    }
    sec.appendChild(blade); sec.appendChild(row); list.appendChild(sec);
  });
  const cur = list.querySelector('.stall.next');
  if (cur && cur.scrollIntoView) cur.scrollIntoView({ block: 'center' });
}

// ---------- garage ----------
const TABS = [['paint', 'Paint'], ['decal', 'Decals'], ['glow', 'Glow'], ['extras', 'Extras'], ['horn', 'Horn']];
const DECAL_COLORS = ['white', 'black', 'red', 'orange', 'yellow', 'green', 'blue', 'purple', 'pink'];
function swatchStyle(p) {
  if (p === 'gold') return 'background:linear-gradient(135deg,#8f6a12,#f2c230 40%,#fff2ac 55%,#e9b929 70%,#8f6a12)';
  if (p === 'rainbow') return 'background:conic-gradient(#ff5a5a,#ffb347,#ffe866,#6fdc6f,#4db4f0,#9a6bff,#ff6eb0,#ff5a5a)';
  return 'background:' + PAINT_HEX[p];
}
function pickBtn(cls, act, v, label, pressed) {
  const b = el('button', cls, label);
  b.type = 'button'; b.dataset.act = act; b.dataset.v = String(v); b.setAttribute('aria-pressed', pressed ? 'true' : 'false');
  return b;
}
function drawGarage() {
  if (!UI.view || GARAGE.indexOf(UI.view) < 0) UI.view = carOpen(S.car) ? S.car : 'muscle';
  const id = UI.view, T = CARS[id], open = carOpen(id), left = T.need - totalStars();
  $('#garage-stars').textContent = String(totalStars());
  $('#g-name').textContent = T.name;
  $('#g-status').textContent = open ? 'This is your car now.' : 'Locked. Earn ' + left + ' more ' + (left === 1 ? 'star' : 'stars') + '.';
  $('#g-lock').hidden = open;
  const tabs = $('#g-tabs');
  tabs.textContent = '';
  TABS.forEach(t => {
    const b = el('button', 'tab', t[1]);
    b.type = 'button'; b.dataset.act = 'tab'; b.dataset.v = t[0]; b.setAttribute('role', 'tab'); b.setAttribute('aria-selected', UI.tab === t[0] ? 'true' : 'false');
    tabs.appendChild(b);
  });
  drawOpts();
  cancelAnimationFrame(UI.raf);
  const loop = ts => {
    if (UI.screen !== 'garage') return;
    UI.raf = requestAnimationFrame(loop);
    const t = ts / 1000, vid = UI.view;
    paintCar($('#g-car'), vid, cfgOf(vid), { table: true, ang: UP + Math.sin(t * 0.55) * 0.7, t, veil: !carOpen(vid) });
  };
  UI.raf = requestAnimationFrame(loop);
}
function drawOpts() {
  const box = $('#g-opts'), id = UI.view, T = CARS[id], cfg = cfgOf(id);
  box.textContent = '';
  if (!carOpen(id)) {
    box.appendChild(el('p', 'opt-label', 'Park well to earn stars. The ' + T.name + ' opens at ' + T.need + ' stars.'));
    return;
  }
  const label = (text, strong) => { const p = el('p', 'opt-label', text + ' '); if (strong) p.appendChild(el('b', '', strong)); box.appendChild(p); };
  const paintName = v => { const p = PAINTS.filter(x => x[0] === v)[0]; return p ? p[1] : ''; };
  if (UI.tab === 'paint') {
    label('Paint:', paintName(cfg.paint));
    const g = el('div', 'sw-grid');
    PAINTS.forEach(p => {
      const ok = paintOpen(p), b = pickBtn('sw' + (ok ? '' : ' locked'), 'paint', p[0], '', cfg.paint === p[0]);
      b.setAttribute('style', swatchStyle(p[0])); b.setAttribute('aria-label', p[1] + (ok ? '' : ', opens at ' + p[3] + ' stars'));
      if (!ok) { b.innerHTML = LOCK; b.appendChild(el('span', 'need', p[3] + ' stars')); }
      g.appendChild(b);
    });
    box.appendChild(g);
  } else if (UI.tab === 'decal') {
    label('Decal:', DECALS.filter(d => d[0] === cfg.decal)[0][1]);
    const g = el('div', 'chips');
    DECALS.forEach(d => g.appendChild(pickBtn('pick', 'decal', d[0], d[1], cfg.decal === d[0])));
    box.appendChild(g);
    if (cfg.decal !== 'none') {
      label('Decal color:', paintName(cfg.dc));
      const sg = el('div', 'sw-grid');
      DECAL_COLORS.forEach(v => { const b = pickBtn('sw', 'dc', v, '', cfg.dc === v); b.setAttribute('style', swatchStyle(v)); b.setAttribute('aria-label', paintName(v)); sg.appendChild(b); });
      box.appendChild(sg);
    }
    if (cfg.decal === 'number') {
      label('Number:', String(cfg.num));
      const ng = el('div', 'chips nums');
      for (let n = 0; n <= 9; n++) ng.appendChild(pickBtn('pick', 'num', n, String(n), cfg.num === n));
      box.appendChild(ng);
    }
  } else if (UI.tab === 'glow') {
    label('Glow under the car:', GLOWS.filter(g => g[0] === cfg.glow)[0][1]);
    const g = el('div', 'chips');
    GLOWS.forEach(x => {
      const b = pickBtn('pick', 'glow', x[0], x[1], cfg.glow === x[0]);
      if (x[2]) b.setAttribute('style', 'box-shadow:inset 0 -6px 0 ' + x[2]);
      g.appendChild(b);
    });
    box.appendChild(g);
  } else if (UI.tab === 'extras') {
    if (id !== 'racer') {
      label('Spoiler:', cfg.spoiler ? 'On' : 'Off');
      const g = el('div', 'chips');
      g.appendChild(pickBtn('pick', 'spoiler', 1, 'On', !!cfg.spoiler)); g.appendChild(pickBtn('pick', 'spoiler', 0, 'Off', !cfg.spoiler));
      box.appendChild(g);
    }
    if (T.cab) {
      label('On the roof:', TOPPERS.filter(t => t[0] === cfg.top)[0][1]);
      const g = el('div', 'chips');
      TOPPERS.forEach(t => g.appendChild(pickBtn('pick', 'top', t[0], t[1], cfg.top === t[0])));
      box.appendChild(g);
    } else label('This car has no roof for a roof rack.');
  } else {
    label('Horn:', HORNS.filter(h => h[0] === S.horn)[0][1]);
    const g = el('div', 'chips');
    HORNS.forEach(h => g.appendChild(pickBtn('pick', 'horn', h[0], h[1], S.horn === h[0])));
    box.appendChild(g);
  }
}

// ---------- license ----------
function drawProfile() {
  const n = totalStars(), id = carOpen(S.car) ? S.car : 'muscle';
  $('#lic-tag').textContent = S.profile.tag; $('#lic-name').textContent = S.profile.name; $('#lic-rank').textContent = rankOf(n);
  $('#lic-stars').textContent = n + ' of ' + LEVELS.length * 3; $('#lic-levels').textContent = levelsDone() + ' of ' + LEVELS.length;
  $('#lic-carname').textContent = CARS[id].name; $('#lic-plate').textContent = S.plate;
  const bd = $('#badges');
  bd.textContent = '';
  WORLDS.forEach((w, wi) => {
    const got = worldDone(wi), b = el('div', 'badge' + (got ? ' got' : ''));
    b.setAttribute('role', 'img'); b.setAttribute('aria-label', w.name + (got ? ' badge, earned' : ' badge, not earned yet'));
    b.appendChild(el('i', '', String(wi + 1))); b.appendChild(el('span', '', w.name));
    bd.appendChild(b);
  });
  const rep = $('#report');
  rep.textContent = '';
  let any = false, lastGroup = '';
  SKILL_NAMES.forEach(sk => {
    const v = S.skills[sk[0]];
    if (!v || v[0] + v[1] === 0) return;
    any = true;
    const group = sk[0].indexOf('read') === 0 ? 'Reading' : 'Math';
    if (group !== lastGroup) { rep.appendChild(el('div', 'rep-g', group)); lastGroup = group; }
    const tot = v[0] + v[1], row = el('div', 'rep'), track = el('span', 'track'), fill = el('span', 'fill');
    fill.style.width = Math.round((v[0] / tot) * 100) + '%';
    track.appendChild(fill);
    row.appendChild(el('span', '', sk[1])); row.appendChild(track); row.appendChild(el('span', 'num', v[0] + ' of ' + tot + ' first try'));
    rep.appendChild(row);
  });
  if (!any) rep.appendChild(el('p', 'note', 'Finish a few levels and this shows how many questions were right on the first try, skill by skill.'));
  requestAnimationFrame(() => paintCar($('#lic-car'), id, cfgOf(id), { ang: UP + 0.32 }));
}

// ---------- cards ----------
function openModal(card, label) {
  const m = $('#modal');
  m.textContent = ''; m.appendChild(card); m.classList.add('on'); m.setAttribute('aria-label', label || 'Dialog');
  // Teaching cards take the focus themselves: a ring around the first thing to count would look like it was already counted.
  const own = card.classList.contains('coach') || card.classList.contains('help'), first = own ? card : card.querySelector('button, input');
  if (own) card.tabIndex = -1;
  if (first && first.focus) { try { first.focus({ preventScroll: true }); } catch (e) {} }
}
function closeModal(quiet) {
  const m = $('#modal');
  if (!m.classList.contains('on')) return;
  m.classList.remove('on'); m.textContent = '';
  if (!quiet && G.on && G.paused && !G.done) resumeGame();
}
function btn(text, act, cls, small) {
  const b = el('button', 'btn' + (cls ? ' ' + cls : ''), text);
  b.type = 'button'; b.dataset.act = act;
  if (small) b.appendChild(el('small', '', small));
  return b;
}
function showPause() {
  if (!G.on || G.done) return;
  G.paused = true; Snd.engineSet(0);
  const card = el('div', 'card'), row = el('div', 'row');
  card.appendChild(el('h2', '', 'Paused'));
  card.appendChild(el('p', 'tip', 'Level ' + (G.i + 1) + ' · ' + LEVELS[G.i].name));
  row.appendChild(btn('Keep driving', 'resume')); row.appendChild(btn('Start over', 'restart', 'yellow'));
  row.appendChild(btn('Help level', 'help', 'white')); row.appendChild(btn('Levels', 'map', 'white')); row.appendChild(btn('Garage', 'garage', 'blue'));
  card.appendChild(row);
  openModal(card, 'Paused');
}
function resumeGame() {
  G.paused = false; lastTs = performance.now();
  closeModal(true);
}
function showComplete(r) {
  const q = G.q, card = el('div', 'card'), stars = el('div', 'stars-big'), row = el('div', 'row'), last = G.i + 1 >= LEVELS.length;
  card.appendChild(el('h2', '', ['Parked!', 'Nice parking!', 'Great driving!'][G.i % 3]));
  stars.setAttribute('role', 'img'); stars.setAttribute('aria-label', r.stars + ' of 3 stars');
  stars.innerHTML = STAR(true) + STAR(r.stars > 1) + STAR(r.stars > 2);
  card.appendChild(stars);
  for (let i = 0; i < r.stars; i++) setTimeout(() => Snd.sfx.star(i), 250 + i * 180);
  if (q.explain) card.appendChild(el('div', 'explain', q.explain));
  if (r.rounds > 1) card.appendChild(el('p', 'tip', 'Right on the first try: ' + r.firstTry + ' of ' + r.rounds));
  if (r.stars < 3) card.appendChild(el('p', 'tip', G.wrong ? 'Pick the right spot first for 3 stars.' : G.revealed ? 'Find the spot before the answer is shown for 3 stars.' : 'Fewer bumps for 3 stars.'));
  if (r.suggest) { // the game noticed a run of easy levels, or two hard ones in a row
    const s = r.suggest, name = s.sub === 'read' ? 'Reading' : 'Math', u = el('div', 'unlock suggest'), txt = el('div', '');
    txt.appendChild(el('b', '', s.dir < 0 ? name + ' is going great!' : 'That one was tricky.'));
    txt.appendChild(document.createTextNode(s.dir < 0 ? 'Try it with less help from the Coach?' : 'Want more help from the Coach with ' + name.toLowerCase() + '?'));
    const nb = btn(s.dir < 0 ? 'Less help' : 'More help', 'help-nudge', 'yellow sm');
    nb.dataset.k = s.sub; nb.dataset.d = String(s.dir);
    u.appendChild(txt); u.appendChild(nb); card.appendChild(u);
  }
  r.newCars.forEach(id => {
    const u = el('div', 'unlock'), cvs = document.createElement('canvas'), txt = el('div', '');
    txt.appendChild(el('b', '', 'New car!')); txt.appendChild(document.createTextNode('The ' + CARS[id].name + ' is in your garage.'));
    u.appendChild(cvs); u.appendChild(txt); card.appendChild(u);
    setTimeout(() => paintCar(cvs, id, defaultCfg(id), { ang: 0 }), 60);
  });
  r.newPaints.forEach(p => { const u = el('div', 'unlock'), txt = el('div', ''); txt.appendChild(el('b', '', 'New paint!')); txt.appendChild(document.createTextNode(p[1] + ' paint is in your garage.')); u.appendChild(txt); card.appendChild(u); });
  if (r.badge >= 0) { const u = el('div', 'unlock'), txt = el('div', ''); txt.appendChild(el('b', '', 'Badge earned!')); txt.appendChild(document.createTextNode('You finished ' + WORLDS[r.badge].name + '.')); u.appendChild(txt); card.appendChild(u); }
  if (r.newCars.length || r.newPaints.length || r.badge >= 0) setTimeout(() => Snd.sfx.unlock(), 900);
  if (last) card.appendChild(el('p', 'tip', 'That was the last level. You are a parking champion!'));
  if (!last) row.appendChild(btn('Next', 'next', '', 'Level ' + (G.i + 2)));
  row.appendChild(btn('Again', 'restart', 'yellow', r.rounds > 1 ? 'New questions' : 'New question'));
  row.appendChild(btn('Levels', 'map', 'white'));
  if (r.newCars.length || r.newPaints.length) row.appendChild(btn('Garage', 'garage', 'blue'));
  card.appendChild(row);
  const saved = el('p', 'saved', saveStatus()); saved.id = 'save-line';
  card.appendChild(saved);
  openModal(card, 'Level complete');
}
function setRow(key, label) {
  const b = el('button', 'set');
  b.type = 'button'; b.dataset.act = 'toggle'; b.dataset.v = key; b.setAttribute('aria-pressed', S.opt[key] ? 'true' : 'false');
  b.appendChild(el('span', '', label)); b.appendChild(el('span', 'state', S.opt[key] ? 'On' : 'Off'));
  return b;
}
function showSettings() {
  const card = el('div', 'card'), list = el('div', 'set-list'), row = el('div', 'row');
  card.appendChild(el('h2', '', 'Grown-ups'));
  list.appendChild(setRow('sound', 'Sound'));
  if (Voice.available()) list.appendChild(setRow('voice', 'Let the game read questions aloud'));
  list.appendChild(setRow('lefty', 'Steering wheel on the right side'));
  list.appendChild(setRow('all', 'Open every level and car now'));
  card.appendChild(list);
  card.appendChild(btn('Help level', 'help', 'white sm', 'How much the Coach helps'));
  const saved = el('p', 'saved', saveStatus()); saved.id = 'save-line';
  card.appendChild(saved);
  card.appendChild(el('p', 'saved', 'ParkEd is powered by Adlergic Labs.'));
  const erase = btn('Hold to erase progress', 'noop', 'red sm hold');
  let timer = 0;
  const cancel = () => { clearTimeout(timer); erase.classList.remove('arming'); };
  erase.addEventListener('pointerdown', () => {
    erase.classList.add('arming');
    timer = setTimeout(() => {
      const keep = S;
      S = defaultSave(); S.profile = keep.profile; S.plate = keep.plate; S.opt = keep.opt; S.opt.all = false; S.horn = keep.horn; S.help = keep.help; S.helpSet = keep.helpSet; S.epoch = Date.now();
      UI.view = null; persist(); showScreen('home');
    }, 2000);
  });
  ['pointerup', 'pointerleave', 'pointercancel'].forEach(ev => erase.addEventListener(ev, cancel));
  row.appendChild(erase); row.appendChild(btn('Done', 'close', 'sm'));
  card.appendChild(row);
  openModal(card, 'Settings for grown-ups');
}
function field(id, label, value, max) {
  const w = el('label', 'field', label), i = document.createElement('input');
  i.id = id; i.type = 'text'; i.value = value; i.maxLength = max; i.autocomplete = 'off'; i.setAttribute('autocapitalize', id === 'in-plate' ? 'characters' : 'off'); i.spellcheck = false;
  w.htmlFor = id; w.appendChild(i);
  return w;
}
function showEditProfile() {
  const card = el('form', 'card'), row = el('div', 'row');
  card.setAttribute('novalidate', '');
  card.addEventListener('submit', e => { e.preventDefault(); saveProfile(); });
  card.appendChild(el('h2', '', 'Driver details'));
  card.appendChild(field('in-tag', 'Gamer tag', S.profile.tag, 16));
  card.appendChild(field('in-name', 'Name', S.profile.name, 24));
  card.appendChild(field('in-plate', 'License plate (up to 8 letters or numbers)', S.plate, 8));
  const save = btn('Save', 'save-profile'); save.type = 'submit'; delete save.dataset.act;
  row.appendChild(save); row.appendChild(btn('Cancel', 'close', 'white'));
  card.appendChild(row);
  openModal(card, 'Driver details');
}
function saveProfile() {
  S.profile.tag = cleanText($('#in-tag').value, 16, S.profile.tag);
  S.profile.name = cleanText($('#in-name').value, 24, S.profile.name);
  S.plate = cleanText($('#in-plate').value.replace(/[^a-zA-Z0-9 ]/g, ''), 8, S.plate).toUpperCase();
  persist(); closeModal(true); drawProfile();
}

// ---------- every button ----------
const ACT = {
  home() { showScreen('home'); },
  map() { showScreen('map'); },
  garage() { UI.view = null; showScreen('garage'); },
  profile() { showScreen('profile'); },
  settings() { showSettings(); },
  play() { if (levelsDone() >= LEVELS.length) showScreen('map'); else drive(nextLevel()); },
  level(b) { const i = Number(b.dataset.i); if (levelOpen(i)) drive(i); },
  help() { showHelp({}); },
  'help-set'(b) {
    const k = b.dataset.k, row = b.closest('.g-row');
    setHelp(k, Number(b.dataset.v));
    if (!row) return;
    const fresh = gaugeRow(k, SUBJECTS.filter(s => s[0] === k)[0][1]);
    row.parentNode.replaceChild(fresh, row);
    const on = fresh.querySelector('[aria-pressed="true"]');
    if (on) { try { on.focus({ preventScroll: true }); } catch (e) {} }
  },
  'help-done'() {
    const lv = UI.afterHelp;
    UI.afterHelp = null;
    if (!S.helpSet) { S.helpSet = true; persist(); }
    if (lv != null) startLevel(lv);
    else { closeModal(); if (UI.screen === 'home') drawHome(); }
  },
  'help-nudge'(b) {
    const k = b.dataset.k, v = clamp(helpOf(k) + Number(b.dataset.d), 1, 3), box = b.closest('.unlock');
    setHelp(k, v);
    if (box) { box.textContent = ''; box.appendChild(el('div', '', (k === 'read' ? 'Reading' : 'Math') + ' help is now: ' + HELP_NAMES[v] + '.')); }
  },
  coach() { openCoach(''); },
  'coach-say'() { Voice.say(UI.coachSay); },
  'coach-cross'() { if (crossOne()) { closeModal(); toast('One wrong spot is crossed out.', 2600); } },
  'coach-show'() { revealAnswer(); closeModal(); toast('Park on the glowing spot.', 3000); },
  'coach-spot'() { closeModal(); G.spotUntil = G.t + 5; },
  pause() { showPause(); },
  resume() { resumeGame(); },
  restart() { startLevel(G.i); },
  next() { if (G.i + 1 < LEVELS.length) startLevel(G.i + 1); else showScreen('map'); },
  say() { Voice.say(G.q.say || G.q.text || G.q.eq, () => { $('#btn-say').hidden = true; }); },
  close() { closeModal(); },
  noop() {},
  'edit-profile'() { showEditProfile(); },
  'car-prev'() { stepCarView(-1); },
  'car-next'() { stepCarView(1); },
  tab(b) { UI.tab = b.dataset.v; drawGarage(); },
  paint(b) { const p = PAINTS.filter(x => x[0] === b.dataset.v)[0]; if (p && paintOpen(p)) setCfg('paint', p[0]); },
  decal(b) { setCfg('decal', b.dataset.v); },
  dc(b) { setCfg('dc', b.dataset.v); },
  num(b) { setCfg('num', Number(b.dataset.v)); },
  glow(b) { setCfg('glow', b.dataset.v); },
  spoiler(b) { setCfg('spoiler', b.dataset.v === '1'); },
  top(b) { setCfg('top', b.dataset.v); },
  horn(b) { S.horn = b.dataset.v; Snd.sfx.horn(S.horn); persist(); drawOpts(); },
  toggle(b) {
    const k = b.dataset.v;
    S.opt[k] = !S.opt[k];
    b.setAttribute('aria-pressed', S.opt[k] ? 'true' : 'false'); b.querySelector('.state').textContent = S.opt[k] ? 'On' : 'Off';
    $('#game').classList.toggle('lefty', !!S.opt.lefty);
    persist();
    if (k === 'all') drawHome();
  }
};
// The very first drive starts with the help gauges, so a grown-up sees them once.
function drive(i) { if (S.helpSet) startLevel(i); else showHelp({ first: true, level: i }); }
function setCfg(key, value) {
  if (!carOpen(UI.view)) return;
  cfgOf(UI.view)[key] = value;
  persist(); drawOpts();
}
function stepCarView(d) {
  const i = GARAGE.indexOf(UI.view);
  UI.view = GARAGE[(i + d + GARAGE.length) % GARAGE.length];
  if (carOpen(UI.view) && S.car !== UI.view) { S.car = UI.view; persist(); }
  drawGarage();
}
function bindUI() {
  document.addEventListener('click', e => {
    const b = e.target.closest ? e.target.closest('[data-act]') : null;
    Snd.unlock();
    if (!b || b.disabled) return;
    const fn = ACT[b.dataset.act];
    if (!fn) return;
    if (b.dataset.act !== 'horn' && b.dataset.act !== 'noop') Snd.sfx.tap();
    fn(b);
  });
  ['pointerup', 'touchend', 'keydown'].forEach(ev => document.addEventListener(ev, Snd.unlock, { passive: true }));
  window.addEventListener('resize', () => { if (UI.screen === 'home') drawHome(); else if (UI.screen === 'profile') drawProfile(); });
  onSaveState = () => {
    const a = document.getElementById('save-line'), b = document.getElementById('home-save');
    if (a) a.textContent = saveStatus();
    if (b) b.textContent = saveStatus();
  };
}
