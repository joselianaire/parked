// ---------- saved progress ----------
// Written to this browser at once, and to the signed-in person's own private record when the page can reach it,
// so stars and cars come back after the page is closed, and on another device with the same sign-in.
const SAVE_KEY = 'park-it-save-v1';
let S = null;
let localOk = true;
const Cloud = { state: 'local', ref: null, busy: false, dirty: false, timer: 0, fail: 0, pending: false };
let onSaveState = function () {};

function defaultSave() {
  return { v: 1, epoch: 0, t: 0, profile: { tag: 'spearcamarus', name: 'Elliot Xyan' }, stars: {}, skills: {}, car: 'muscle', cars: {},
    horn: 'beep', plate: 'ELLIOT', opt: { sound: true, voice: true, lefty: false, all: false }, stat: { parks: 0, bumps: 0, wrong: 0, cones: 0 },
    // help: 3 = lots, 2 = some, 1 = on my own. streak and miss drive the offer to lower or raise it.
    help: { read: 2, math: 2, drive: 2 }, helpSet: false, streak: { read: 0, math: 0 }, miss: { read: 0, math: 0 }, seen: {} };
}
function cleanText(v, max, fallback) {
  v = typeof v === 'string' ? v.replace(/[\u0000-\u001f<>]/g, '').trim().slice(0, max) : '';
  return v || fallback;
}
function cleanCfg(id, c) {
  const d = defaultCfg(id);
  if (typeof c.paint === 'string' && PAINT_HEX[c.paint]) d.paint = c.paint;
  if (DECALS.some(x => x[0] === c.decal)) d.decal = c.decal;
  if (typeof c.dc === 'string' && PAINT_HEX[c.dc]) d.dc = c.dc;
  if (GLOWS.some(x => x[0] === c.glow)) d.glow = c.glow;
  d.spoiler = !!c.spoiler;
  if (TOPPERS.some(x => x[0] === c.top)) d.top = c.top;
  const n = c.num | 0;
  d.num = n >= 0 && n <= 9 ? n : 5;
  return d;
}
function sanitize(raw) {
  const d = defaultSave();
  if (!raw || typeof raw !== 'object') return d;
  d.epoch = +raw.epoch || 0; d.t = +raw.t || 0;
  if (raw.profile && typeof raw.profile === 'object') {
    d.profile.tag = cleanText(raw.profile.tag, 16, d.profile.tag);
    d.profile.name = cleanText(raw.profile.name, 24, d.profile.name);
  }
  if (raw.stars && typeof raw.stars === 'object') {
    for (let i = 0; i < LEVELS.length; i++) { const v = raw.stars[i] | 0; if (v >= 1) d.stars[i] = Math.min(3, v); }
  }
  if (raw.skills && typeof raw.skills === 'object') {
    Object.keys(raw.skills).slice(0, 40).forEach(k => {
      const v = raw.skills[k];
      if (/^[a-z.]{3,20}$/.test(k) && Array.isArray(v)) d.skills[k] = [Math.max(0, v[0] | 0), Math.max(0, v[1] | 0)];
    });
  }
  if (GARAGE.indexOf(raw.car) >= 0) d.car = raw.car;
  if (raw.cars && typeof raw.cars === 'object') {
    GARAGE.forEach(id => { const c = raw.cars[id]; if (c && typeof c === 'object') d.cars[id] = cleanCfg(id, c); });
  }
  if (HORNS.some(h => h[0] === raw.horn)) d.horn = raw.horn;
  d.plate = cleanText(raw.plate, 8, d.plate).toUpperCase();
  if (raw.opt && typeof raw.opt === 'object') ['sound', 'voice', 'lefty', 'all'].forEach(k => { if (typeof raw.opt[k] === 'boolean') d.opt[k] = raw.opt[k]; });
  if (raw.stat && typeof raw.stat === 'object') ['parks', 'bumps', 'wrong', 'cones'].forEach(k => { d.stat[k] = Math.max(0, raw.stat[k] | 0); });
  if (raw.help && typeof raw.help === 'object') ['read', 'math', 'drive'].forEach(k => { const v = raw.help[k] | 0; if (v >= 1 && v <= 3) d.help[k] = v; });
  d.helpSet = raw.helpSet === true;
  ['streak', 'miss'].forEach(f => { if (raw[f] && typeof raw[f] === 'object') ['read', 'math'].forEach(k => { d[f][k] = Math.max(0, Math.min(99, raw[f][k] | 0)); }); });
  if (raw.seen && typeof raw.seen === 'object') Object.keys(raw.seen).slice(0, 40).forEach(k => { if (/^[a-z.]{3,20}$/.test(k)) d.seen[k] = 1; });
  return d;
}
// Two copies of the save (this browser, the account): keep every star either one earned.
// A reset (a newer epoch) wins outright, so "start over" also starts over on the other device.
function mergeSaves(a, b) {
  if (a.epoch !== b.epoch) return a.epoch > b.epoch ? a : b;
  const m = sanitize(a.t >= b.t ? a : b);
  for (let i = 0; i < LEVELS.length; i++) { const v = Math.max(a.stars[i] || 0, b.stars[i] || 0); if (v) m.stars[i] = v; }
  const keys = {};
  Object.keys(a.skills).concat(Object.keys(b.skills)).forEach(k => { keys[k] = 1; });
  Object.keys(keys).forEach(k => {
    const x = a.skills[k] || [0, 0], y = b.skills[k] || [0, 0];
    m.skills[k] = [Math.max(x[0], y[0]), Math.max(x[1], y[1])];
  });
  ['parks', 'bumps', 'wrong', 'cones'].forEach(k => { m.stat[k] = Math.max(a.stat[k], b.stat[k]); });
  Object.keys(a.seen).concat(Object.keys(b.seen)).forEach(k => { m.seen[k] = 1; });
  m.helpSet = a.helpSet || b.helpSet;
  m.t = Math.max(a.t, b.t);
  return m;
}

// Compare two saves by content, whatever order their keys were added in.
function canon(v) {
  if (Array.isArray(v)) return '[' + v.map(canon).join(',') + ']';
  if (v && typeof v === 'object') return '{' + Object.keys(v).sort().map(k => JSON.stringify(k) + ':' + canon(v[k])).join(',') + '}';
  return JSON.stringify(v);
}

function loadLocal() {
  try { const raw = localStorage.getItem(SAVE_KEY); if (raw) return sanitize(JSON.parse(raw)); } catch (e) { localOk = false; }
  return defaultSave();
}
function saveLocal() {
  try { localStorage.setItem(SAVE_KEY, JSON.stringify(S)); localOk = true; } catch (e) { localOk = false; }
}
function persist() {
  S.t = Date.now();
  saveLocal();
  cloudPush();
  onSaveState();
}
function cloudPush() {
  if (Cloud.state !== 'account' || !Cloud.ref) return;
  Cloud.dirty = true;
  clearTimeout(Cloud.timer);
  Cloud.timer = setTimeout(cloudFlush, 900);
}
async function cloudFlush() {
  if (Cloud.busy || !Cloud.dirty || !Cloud.ref) return;
  Cloud.busy = true; Cloud.dirty = false;
  try {
    // read first, then write: stars earned on another device since this page opened are kept
    const snap = await Cloud.ref.get();
    if (snap && snap.exists) {
      const merged = mergeSaves(S, sanitize(JSON.parse(JSON.stringify(snap.data() || {}))));
      if (canon(merged) !== canon(S) && Cloud.adopt) Cloud.adopt(merged);
    }
    await Cloud.ref.set(JSON.parse(JSON.stringify(S)));
    Cloud.fail = 0; Cloud.pending = false;
  } catch (e) {
    const code = e && e.code;
    if (code === 'unavailable' || code === 'resource_exhausted' || !code) {
      Cloud.dirty = true; Cloud.pending = true; Cloud.fail++;
      if (Cloud.fail > 1) { Cloud.busy = false; onSaveState(); return; } // stop for now; the next change tries again
      await new Promise(res => setTimeout(res, 700 + Math.random() * 900));
    } else { Cloud.state = 'local'; Cloud.ref = null; }
  }
  Cloud.busy = false;
  if (Cloud.dirty && Cloud.ref) { clearTimeout(Cloud.timer); Cloud.timer = setTimeout(cloudFlush, 900); }
  onSaveState();
}
async function cloudInit(adopt) {
  let slow = 0;
  try {
    if (!window.claude || typeof window.claude.use !== 'function') return;
    Cloud.state = 'checking'; onSaveState();
    slow = setTimeout(() => { if (Cloud.state === 'checking') { Cloud.state = 'local'; onSaveState(); } }, 10000);
    const got = await Promise.all([window.claude.use('db'), window.claude.use('user')]);
    const db = got[0], user = got[1];
    if (!db || !user) { clearTimeout(slow); Cloud.state = 'local'; onSaveState(); return; }
    const uid = await user.id();
    if (!uid) { clearTimeout(slow); Cloud.state = 'local'; onSaveState(); return; }
    const ref = db.doc('data/users/' + uid + '/save');
    const snap = await ref.get();
    clearTimeout(slow);
    Cloud.ref = ref; Cloud.state = 'account'; Cloud.adopt = adopt;
    if (snap && snap.exists) {
      const remote = sanitize(JSON.parse(JSON.stringify(snap.data() || {})));
      const merged = mergeSaves(S, remote);
      if (canon(merged) !== canon(S)) adopt(merged);
      if (canon(S) !== canon(remote)) cloudPush();
    } else if (S.t > 0) cloudPush();
  } catch (e) {
    clearTimeout(slow);
    Cloud.state = 'local'; Cloud.ref = null;
  }
  onSaveState();
}
function saveStatus() {
  if (Cloud.state === 'account') return Cloud.pending ? 'Saved on this device. The account copy will catch up.' : 'Progress is saved to your Claude account.';
  if (Cloud.state === 'checking') return 'Checking for saved progress…';
  return localOk ? 'Progress is saved on this device.' : 'Progress cannot be saved here. It lasts until this page closes.';
}

// ---------- what the save unlocks ----------
function totalStars() { let n = 0; for (const k in S.stars) n += S.stars[k]; return n; }
function levelsDone() { return Object.keys(S.stars).length; }
function levelOpen(i) { return S.opt.all || i === 0 || (S.stars[i - 1] || 0) >= 1; }
function nextLevel() { for (let i = 0; i < LEVELS.length; i++) if (!S.stars[i]) return i; return LEVELS.length - 1; }
function carOpen(id) { return S.opt.all || totalStars() >= CARS[id].need; }
function paintOpen(p) { return S.opt.all || totalStars() >= (p[3] || 0); }
function cfgOf(id) { return S.cars[id] || (S.cars[id] = defaultCfg(id)); }
function helpOf(k) { return (S.help && S.help[k]) || 2; }
const HELP_NAMES = ['', 'On my own', 'Some help', 'Lots of help'];
function firstName() { return String(S.profile.name || 'Elliot').trim().split(/\s+/)[0] || 'Elliot'; }
function worldDone(w) { for (let i = w * PER_WORLD; i < (w + 1) * PER_WORLD; i++) if (!S.stars[i]) return false; return true; }
const RANKS = [[0, 'Rookie Driver'], [10, 'Careful Driver'], [25, 'Parking Pro'], [45, 'Road Scholar'], [70, 'Parking Master'], [100, 'Parking Legend']];
function rankOf(n) { let r = RANKS[0][1]; RANKS.forEach(x => { if (n >= x[0]) r = x[1]; }); return r; }
function tally(skill, right) {
  if (!skill) return;
  const v = S.skills[skill] || (S.skills[skill] = [0, 0]);
  v[right ? 0 : 1]++;
}
const SKILL_NAMES = [
  ['read.word', 'Reading words'], ['read.color', 'Color words'], ['read.numword', 'Number words'], ['read.rhyme', 'Rhymes'],
  ['read.sentence', 'Sentences'], ['read.opposite', 'Opposites'], ['read.category', 'Word groups'], ['read.spell', 'Spelling'],
  ['math.count', 'Counting'], ['math.order', 'Number order'], ['math.compare', 'Bigger and smaller'], ['math.add', 'Adding'],
  ['math.sub', 'Subtracting'], ['math.missing', 'Missing numbers'], ['math.place', 'Tens and ones'], ['math.skip', 'Skip counting'],
  ['math.story', 'Story problems']
];
