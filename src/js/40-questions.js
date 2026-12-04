// ---------- question makers: reading and math, re-rolled every time a level starts (no DOM here) ----------
const NUMW = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve',
  'thirteen', 'fourteen', 'fifteen', 'sixteen', 'seventeen', 'eighteen', 'nineteen', 'twenty'];
const COLOR_WORDS = [['red', '#e03a2f'], ['blue', '#2c69e0'], ['green', '#2fa052'], ['yellow', '#f7c61a'], ['orange', '#f48a1d'],
  ['purple', '#8a45c8'], ['pink', '#ff6eb0'], ['brown', '#8a5a33'], ['white', '#f3f5f8']];

const PICS = [
  ['cat', '🐱'], ['dog', '🐶'], ['pig', '🐷'], ['cow', '🐮'], ['fox', '🦊'], ['bee', '🐝'], ['bat', '🦇'], ['ant', '🐜'],
  ['owl', '🦉'], ['bug', '🐞'], ['sun', '☀️'], ['bus', '🚌'], ['car', '🚗'], ['van', '🚐'], ['hat', '🎩'], ['bed', '🛏️'],
  ['egg', '🥚'], ['key', '🔑'], ['map', '🗺️'], ['pie', '🥧'], ['box', '📦'], ['pen', '🖊️'], ['web', '🕸️'],
  ['fish', '🐟'], ['frog', '🐸'], ['duck', '🦆'], ['bear', '🐻'], ['lion', '🦁'], ['bird', '🐦'], ['star', '⭐'], ['moon', '🌙'],
  ['tree', '🌳'], ['ball', '⚽'], ['boat', '⛵'], ['bike', '🚲'], ['cake', '🎂'], ['milk', '🥛'], ['fire', '🔥'], ['kite', '🪁'],
  ['drum', '🥁'], ['sock', '🧦'], ['corn', '🌽'], ['bell', '🔔'], ['book', '📕'], ['door', '🚪'], ['ring', '💍'], ['shoe', '👟'],
  ['taxi', '🚕'], ['gift', '🎁'], ['lock', '🔒'], ['crab', '🦀'], ['goat', '🐐'], ['wolf', '🐺'], ['deer', '🦌'], ['rain', '🌧️'],
  ['truck', '🚚'], ['train', '🚂'], ['plane', '✈️'], ['apple', '🍎'], ['house', '🏠'], ['horse', '🐴'], ['mouse', '🐭'],
  ['snake', '🐍'], ['whale', '🐳'], ['clock', '⏰'], ['robot', '🤖'], ['pizza', '🍕'], ['tiger', '🐯'], ['zebra', '🦓'],
  ['bread', '🍞'], ['lemon', '🍋'], ['shark', '🦈'], ['sheep', '🐑'], ['snail', '🐌'], ['spoon', '🥄'], ['chair', '🪑'],
  ['heart', '❤️'], ['cloud', '☁️'], ['candy', '🍬'], ['crown', '👑'], ['panda', '🐼'], ['camel', '🐫'],
  ['rocket', '🚀'], ['banana', '🍌'], ['monkey', '🐵'], ['turtle', '🐢'], ['rabbit', '🐰'], ['flower', '🌸'], ['guitar', '🎸'],
  ['cookie', '🍪'], ['carrot', '🥕'], ['pencil', '✏️'], ['dragon', '🐉'], ['parrot', '🦜'], ['tomato', '🍅']
];
// Things that look or mean nearly the same never appear as wrong answers for each other.
const CONFUSE = [['bird', 'duck', 'owl', 'parrot'], ['car', 'taxi', 'van'], ['bug', 'ant', 'bee'], ['mouse', 'rat'],
  ['pig', 'hog'], ['boat', 'ship'], ['cake', 'pie'], ['rain', 'cloud'], ['apple', 'tomato'], ['dog', 'wolf', 'fox'],
  ['goat', 'sheep', 'deer'], ['bear', 'panda'], ['pen', 'pencil'], ['truck', 'van'], ['horse', 'zebra'], ['bat', 'bird'],
  ['lock', 'key'], ['candy', 'cookie'], ['bell', 'ring'], ['box', 'gift'], ['web', 'bug'], ['snake', 'dragon']];
function confusable(a, b) {
  for (let i = 0; i < CONFUSE.length; i++) if (CONFUSE[i].indexOf(a) >= 0 && CONFUSE[i].indexOf(b) >= 0) return true;
  return false;
}
const EXTRA_WORDS = ('cap can cot cut dig dot dug log pin pan peg hot hut hit hen ten men bad bud big bag beg bun run ran sit sat set ' +
  'mop mat man mud net nut nap fan fin fun fog red rug rod lid lip leg vet wet win yes zip jam jet jug kid six mix top tap tip tub ' +
  'ship shop chip chop that this then them with dish wish deck dock sick rock kick flag flat from stop step spot snap slip sled ' +
  'free see soon food look cook bill tall call wall coat road like hike bite lake make bake take silk brain slow show grow tire wire ' +
  'drip drop trick track stuck plate place while click block tower power pocket bark barn born card cart hard far jar ' +
  'best nest rest west jump bump pump king sing wing mail tail nail mice rice nice dice light night right hook luck').split(' ');
const ALL_WORDS = PICS.map(p => p[0]).concat(EXTRA_WORDS).filter((w, i, a) => a.indexOf(w) === i);

const RHYMES = [
  ['cat', 'hat', 'bat', 'mat', 'rat', 'sat'], ['can', 'fan', 'man', 'pan', 'van', 'ran'], ['bug', 'hug', 'mug', 'rug', 'jug'],
  ['dog', 'log', 'frog', 'fog'], ['pig', 'big', 'dig', 'wig'], ['hen', 'pen', 'ten', 'men'], ['sun', 'run', 'fun', 'bun'],
  ['hop', 'mop', 'top', 'stop', 'shop'], ['bed', 'red', 'fed', 'sled'], ['jet', 'net', 'wet', 'pet'], ['ship', 'chip', 'zip', 'lip', 'drip'],
  ['cake', 'lake', 'bake', 'make', 'snake'], ['car', 'star', 'far', 'jar'], ['ball', 'tall', 'wall', 'call', 'fall'],
  ['bee', 'tree', 'see', 'three', 'free'], ['light', 'night', 'right'], ['rain', 'train', 'brain'], ['boat', 'coat', 'goat'],
  ['bike', 'like', 'hike'], ['sock', 'rock', 'clock', 'lock', 'block'], ['ring', 'king', 'sing', 'wing'], ['book', 'look', 'cook', 'hook'],
  ['snow', 'grow', 'slow', 'show'], ['mail', 'snail', 'tail', 'nail'], ['mice', 'rice', 'nice', 'dice'], ['jump', 'bump', 'pump'],
  ['nest', 'best', 'rest', 'west'], ['truck', 'duck', 'stuck', 'luck']
];

const SENTENCES = [
  ['A fish can ___.', 'swim', 'sing', 'read', 'drive'], ['A bird can ___.', 'fly', 'cook', 'read', 'drive'],
  ['The sun is very ___.', 'hot', 'cold', 'wet', 'dark'], ['Ice is very ___.', 'cold', 'hot', 'soft', 'loud'],
  ['A car has four ___.', 'wheels', 'wings', 'legs', 'ears'], ['Red means ___.', 'stop', 'go', 'jump', 'sing'],
  ['Green means ___.', 'go', 'stop', 'sleep', 'sit'], ['I drink ___.', 'milk', 'sand', 'socks', 'rocks'],
  ['At night the sky is ___.', 'dark', 'green', 'loud', 'wet'], ['A dog can ___.', 'bark', 'fly', 'moo', 'read'],
  ['A cow says ___.', 'moo', 'woof', 'quack', 'beep'], ['A duck says ___.', 'quack', 'moo', 'meow', 'vroom'],
  ['I sleep in a ___.', 'bed', 'sink', 'shoe', 'tree'], ['Cars drive on the ___.', 'road', 'lake', 'cloud', 'roof'],
  ['Rain makes the road ___.', 'wet', 'dry', 'hot', 'loud'], ['I like to read a ___.', 'book', 'sock', 'rock', 'duck'],
  ['Put on your seat ___.', 'belt', 'bell', 'bolt', 'boat'], ['A race car is very ___.', 'fast', 'slow', 'sad', 'soft'],
  ['Stop at the red ___.', 'light', 'night', 'kite', 'bite'], ['A tow truck can ___ a car.', 'pull', 'eat', 'read', 'sing'],
  ['The driver holds the ___.', 'wheel', 'whale', 'well', 'wall'], ['We wash the car with ___.', 'water', 'butter', 'paper', 'sand'],
  ['Honk the ___!', 'horn', 'corn', 'barn', 'hand'], ['I can ride a ___.', 'bike', 'cake', 'lake', 'book'],
  ['Two plus two is ___.', 'four', 'five', 'three', 'two'], ['After one comes ___.', 'two', 'ten', 'six', 'zero'],
  ['A truck is ___ than a bike.', 'bigger', 'smaller', 'softer', 'colder'], ['Park the car in the ___.', 'garage', 'fridge', 'bathtub', 'pond'],
  ['A stop sign is ___.', 'red', 'blue', 'green', 'pink'], ['A school bus is ___.', 'yellow', 'purple', 'pink', 'blue'],
  ['I see with my ___.', 'eyes', 'ears', 'toes', 'nose'], ['I hear with my ___.', 'ears', 'eyes', 'toes', 'hair'],
  ['Snow is ___.', 'white', 'black', 'hot', 'red'], ['Grass is ___.', 'green', 'pink', 'blue', 'red'],
  ['Look both ways before you ___ the street.', 'cross', 'eat', 'paint', 'read'], ['A week has seven ___.', 'days', 'cars', 'dogs', 'hats'],
  ['A toy car is small. A real truck is ___.', 'big', 'tiny', 'soft', 'sad']
];

// [word, opposite, group]. Wrong answers come from other groups so there is only one sensible answer.
const OPPOSITES = [
  ['big', 'small', 'size'], ['tall', 'short', 'size'], ['hot', 'cold', 'temp'], ['fast', 'slow', 'speed'], ['up', 'down', 'place'],
  ['in', 'out', 'place'], ['top', 'bottom', 'place'], ['front', 'back', 'place'], ['left', 'right', 'place'], ['near', 'far', 'place'],
  ['wet', 'dry', 'state'], ['open', 'shut', 'state'], ['full', 'empty', 'state'], ['clean', 'dirty', 'state'], ['on', 'off', 'state'],
  ['happy', 'sad', 'feel'], ['hard', 'soft', 'feel'], ['loud', 'quiet', 'feel'], ['day', 'night', 'time'], ['old', 'new', 'time'],
  ['first', 'last', 'time'], ['stop', 'go', 'move'], ['push', 'pull', 'move'], ['win', 'lose', 'move'], ['light', 'dark', 'see'], ['yes', 'no', 'say']
];

const CATEGORIES = [
  { q: 'Which one is an *animal*?', why: 'It is an animal.', yes: ['cat', 'dog', 'pig', 'cow', 'fox', 'duck', 'frog', 'fish', 'bear', 'lion', 'horse', 'mouse', 'tiger', 'zebra'],
    no: ['apple', 'cake', 'milk', 'pizza', 'bread', 'car', 'bus', 'truck', 'train', 'boat', 'hat', 'sock', 'bed', 'tree', 'house', 'ball', 'drum', 'clock'] },
  { q: 'Which one can you *eat*?', why: 'You can eat it.', yes: ['apple', 'cake', 'pizza', 'banana', 'bread', 'egg', 'jam', 'soup', 'rice', 'cookie', 'carrot'],
    no: ['car', 'bus', 'truck', 'hat', 'sock', 'bed', 'tree', 'house', 'ball', 'drum', 'clock', 'rock', 'boat', 'shoe', 'door'] },
  { q: 'Which one has *wheels*?', why: 'It has wheels.', yes: ['car', 'bus', 'van', 'truck', 'bike', 'train', 'taxi'],
    no: ['boat', 'fish', 'tree', 'hat', 'cake', 'dog', 'bed', 'kite', 'sock', 'apple', 'house', 'book'] },
  { q: 'Which word is a *color*?', why: 'It is a color.', yes: ['red', 'blue', 'green', 'pink', 'black', 'white', 'brown', 'yellow', 'purple'],
    no: ['bed', 'run', 'big', 'ten', 'hat', 'road', 'blow', 'grin', 'bread', 'pick', 'while', 'yell', 'block', 'ring'] },
  { q: 'Which word is a *number*?', why: 'It is a number.', yes: ['one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten'],
    no: ['on', 'tree', 'fire', 'sit', 'nice', 'tin', 'fox', 'sun', 'tow', 'net', 'fork', 'fine'] },
  { q: 'Which one can *fly*?', why: 'It can fly.', yes: ['bird', 'bee', 'plane', 'kite', 'bat', 'rocket'],
    no: ['fish', 'pig', 'dog', 'cow', 'car', 'bus', 'truck', 'tree', 'house', 'sock', 'rock', 'bed'] },
  { q: 'Which one do you *wear*?', why: 'You wear it.', yes: ['hat', 'sock', 'shoe', 'coat', 'shirt'],
    no: ['fish', 'pig', 'car', 'bus', 'tree', 'cake', 'milk', 'door', 'rock', 'book', 'drum', 'boat'] }
];

const COUNTABLES = [['🚗', 'cars', 'car'], ['🚚', 'trucks', 'truck'], ['⭐', 'stars', 'star'], ['🍎', 'apples', 'apple'],
  ['🚌', 'buses', 'bus'], ['🐟', 'fish', 'fish'], ['🎈', 'balloons', 'balloon'], ['🚲', 'bikes', 'bike']];

const ADD_STORIES = [
  (a, b) => `${a} cars are in the lot. ${b} more cars drive in. How many cars are there now?`,
  (a, b, n) => `${n} has ${a} toy cars and gets ${b} more. How many toy cars now?`,
  (a, b) => `A truck carries ${a} boxes. Then it picks up ${b} more. How many boxes in all?`,
  (a, b) => `There are ${a} red cars and ${b} blue cars. How many cars in all?`,
  (a, b, n) => `${n} wins ${a} stars, then ${b} more stars. How many stars in all?`,
  (a, b) => `A bus has ${a} kids on it. ${b} more kids get on. How many kids are on the bus?`
];
const SUB_STORIES = [
  (a, b) => `${a} cars are parked. ${b} cars drive away. How many cars are left?`,
  (a, b) => `There are ${a} cones. A truck knocks over ${b}. How many cones are still standing?`,
  (a, b, n) => `${n} has ${a} stickers and gives away ${b}. How many stickers are left?`,
  (a, b) => `A bus has ${a} kids on it. ${b} kids get off. How many kids are still on the bus?`,
  (a, b) => `The garage has ${a} tires. The racers use ${b}. How many tires are left?`
];

function numChoices(r, ans, n, lo, hi, pref) {
  const out = [];
  const add = v => { if (Number.isInteger(v) && v >= lo && v <= hi && v !== ans && out.indexOf(v) < 0 && out.length < n - 1) out.push(v); };
  const p = r.shuffle(pref || []);
  for (let i = 0; i < p.length && out.length < Math.ceil((n - 1) / 2); i++) add(p[i]);
  r.shuffle([ans - 1, ans + 1, ans - 2, ans + 2]).forEach(add);
  for (let g = 0; g < 200 && out.length < n - 1; g++) add(r.int(Math.max(lo, ans - 5), Math.min(hi, ans + 5)));
  for (let g = 0; g < 500 && out.length < n - 1; g++) add(r.int(lo, hi + 6));
  return r.shuffle([ans].concat(out)).map(v => ({ label: String(v), kind: 'num', ok: v === ans }));
}
function wordChoices(r, ans, wrong) {
  return r.shuffle([{ label: ans, kind: 'word', ok: true }].concat(wrong.map(w => ({ label: w, kind: 'word', ok: false }))));
}
function similarWords(r, word, k) {
  const scored = [];
  for (let i = 0; i < ALL_WORDS.length; i++) {
    const w = ALL_WORDS[i];
    if (w === word || confusable(w, word)) continue;
    let s = r() * 1.6;
    if (w[0] === word[0]) s += 3;
    if (w[w.length - 1] === word[word.length - 1]) s += 2;
    if (w.length === word.length) s += 2;
    if (Math.abs(w.length - word.length) > 1) s -= 3;
    for (let j = 1; j < Math.min(w.length, word.length); j++) if (w[j] === word[j]) s += 0.6;
    scored.push([s, w]);
  }
  scored.sort((a, b) => b[0] - a[0]);
  return scored.slice(0, k).map(x => x[1]);
}

// ---------- teaching helpers ----------
// The ending each rhyme family shares, in the same order as RHYMES.
const RIMES = ['at', 'an', 'ug', 'og', 'ig', 'en', 'un', 'op', 'ed', 'et', 'ip', 'ake', 'ar', 'all', 'ee', 'ight', 'ain', 'oat', 'ike', 'ock', 'ing', 'ook', 'ow', 'ail', 'ice', 'ump', 'est', 'uck'];
// [what to say about a wrong pick, the idea] in the same order as CATEGORIES.
const CAT_HELP = [
  ['is not an animal.', 'Animals are alive. They eat, move and grow.'], ['is not food.', 'Food is something you can eat.'],
  ['does not have wheels.', 'Wheels are round. They help things roll along the road.'], ['is not a color.', 'Colors are words like red and blue. Read each word slowly.'],
  ['is not a number.', 'Numbers are for counting: one, two, three.'], ['cannot fly.', 'Things that fly go up in the air.'],
  ['is not something you wear.', 'You wear clothes on your body.']
];
function rimeOf(w) { for (let i = 0; i < RHYMES.length; i++) if (RHYMES[i].indexOf(w) >= 0) return RIMES[i]; return w.slice(-2); }
function picName(emoji) { for (let i = 0; i < PICS.length; i++) if (PICS[i][1] === emoji) return PICS[i][0]; return 'something else'; }
function picFor(word) { for (let i = 0; i < PICS.length; i++) if (PICS[i][0] === word) return PICS[i][1]; return null; }
// Questions start small and grow: stage runs from a fraction up to 1 across the rounds of a level.
function stageTop(lo, hi, env) {
  const st = env && env.stage ? env.stage : 1;
  return Math.max(lo, Math.min(hi, Math.round(lo + (hi - lo) * st)));
}
// The low end rises with the high end, so a later round is not just a wider range but a harder one.
function stageLow(lo, hi, env) { return Math.max(lo, stageTop(lo, hi, env) - Math.ceil((hi - lo) / 3)); }
function lineModel(marks, ask, hop) {
  const all = marks.concat(ask);
  let lo = Math.max(0, Math.min.apply(null, all) - 2), hi = Math.max.apply(null, all) + 2;
  if (hi - lo < 10) hi = lo + 10;
  return { t: 'line', lo, hi, marks, ask, hop: hop || null };
}
const dotsModel = (x, y) => ({ t: 'counters', groups: [{ n: x, cls: 'a' }, { n: y, cls: 'b' }], op: '+' });

// Every question carries: coach {idea, model, tip} for teaching, and why(label) to answer one specific wrong pick.
const GEN = {
  tutor(r, a) {
    return { skill: null, text: a.text, say: a.text, choices: [{ label: 'P', kind: 'p', ok: true }], explain: 'You parked the car!' };
  },
  color(r, a, n) {
    const cs = r.shuffle(COLOR_WORDS).slice(0, n), t = cs[0];
    return { skill: 'read.color', text: `Park on the *${t[0]}* spot.`, say: `Park on the ${t[0]} spot.`,
      choices: r.shuffle(cs.map(c => ({ label: c[0], kind: 'color', color: c[1], ok: c === t }))), explain: `That spot is ${t[0]}.`,
      coach: { idea: 'Sound out the color word, one letter at a time. Then look for a spot painted that color.', model: { t: 'word', text: t[0], say: t[0] }, tip: `The word starts with the letter ${t[0][0]}.` },
      why: l => `That spot is ${l}.` };
  },
  numword(r, a, n, env) {
    const max = a.max || 10, t = r.int(a.min || 0, stageTop(3, max, env)), base = t > 10 ? 11 : 0, rows = [];
    for (let v = base; v <= base + (base ? 9 : 10); v++) rows.push([NUMW[v], String(v)]);
    return { skill: 'read.numword', text: `Park on number *${NUMW[t]}*.`, say: `Park on number ${NUMW[t]}.`,
      choices: numChoices(r, t, n, 0, Math.max(max, 10), [t + 10, t - 10, t === 6 ? 9 : t === 9 ? 6 : -1]), explain: `${cap(NUMW[t])} is ${t}.`,
      coach: { idea: 'Every number has a word. Find the word in the chart to see which number it is.', model: { t: 'chart', rows }, tip: `Sound it out: ${NUMW[t].split('').join(' - ')}.` },
      why: l => `That is ${l}. Its word is ${NUMW[+l] || 'a different one'}.` };
  },
  pic2word(r, a, n, env) {
    const lens = a.len.slice(0, Math.max(1, Math.ceil(a.len.length * (env.stage || 1))));
    const p = r.pick(PICS.filter(x => lens.indexOf(x[0].length) >= 0)), choices = wordChoices(r, p[0], similarWords(r, p[0], n - 1));
    return { skill: 'read.word', text: 'Which word matches the picture?', big: p[1], say: 'Which word matches the picture?',
      choices, explain: `${p[1]} ${p[0]}`, sayDone: `That word is ${p[0]}.`,
      coach: { idea: 'Say the name of the picture out loud. Listen for its first sound, and find the words that start with it. If two start the same, listen for the last sound.',
        model: { t: 'tiles', pic: p[1], items: choices.map(c => ({ text: c.label, head: 1 })) }, tip: `The name of the picture starts with the letter ${p[0][0]}.` },
      why: l => `That word says "${l}".` };
  },
  word2pic(r, a, n, env) {
    const lens = a.len.slice(0, Math.max(1, Math.ceil(a.len.length * (env.stage || 1))));
    const pool = PICS.filter(x => lens.indexOf(x[0].length) >= 0), p = r.pick(pool), wrong = [];
    const cand = r.shuffle(PICS.filter(x => x !== p && !confusable(x[0], p[0])));
    cand.sort((x, y) => (y[0][0] === p[0][0] ? 1 : 0) - (x[0][0] === p[0][0] ? 1 : 0));
    for (let i = 0; i < cand.length && wrong.length < n - 1; i++) {
      if (!wrong.some(w => confusable(w[0], cand[i][0]))) wrong.push(cand[i]);
    }
    return { skill: 'read.word', text: 'Find the picture for this word.', bigWord: p[0], say: 'Find the picture for this word.',
      choices: r.shuffle([p].concat(wrong)).map(x => ({ label: x[1], kind: 'emoji', ok: x === p })), explain: `${p[1]} ${p[0]}`, sayDone: `That word is ${p[0]}.`,
      coach: { idea: 'Sound out each letter. Then blend the sounds together to hear the word.', model: { t: 'word', text: p[0], say: p[0] }, tip: `The word starts with the letter ${p[0][0]}.` },
      why: l => `That picture shows: ${picName(l)}.` };
  },
  rhyme(r, a, n) {
    const fi = r.int(0, RHYMES.length - 1), two = r.shuffle(RHYMES[fi]), cue = two[0], ans = two[1], rime = RIMES[fi];
    let others = [];
    RHYMES.forEach((f, i) => { if (i !== fi) others = others.concat(f); });
    others = r.shuffle(others);
    others.sort((x, y) => (y[0] === ans[0] ? 1 : 0) + (y.length === ans.length ? 1 : 0) - (x[0] === ans[0] ? 1 : 0) - (x.length === ans.length ? 1 : 0));
    const choices = wordChoices(r, ans, others.slice(0, n - 1));
    return { skill: 'read.rhyme', text: `Which word rhymes with *${cue}*?`, say: `Which word rhymes with ${cue}?`,
      choices, explain: `${cap(cue)} rhymes with ${ans}.`,
      coach: { idea: 'Rhyming words sound the same at the end, like cat and hat.',
        model: { t: 'tiles', lead: { text: cue, tail: rime.length }, items: choices.map(c => ({ text: c.label, tail: rimeOf(c.label).length })) }, tip: `"${cue}" ends with -${rime}. Look for the same ending.` },
      why: l => `"${l}" ends with -${rimeOf(l)}.` };
  },
  sentence(r, a, n) {
    const s = r.pick(SENTENCES), choices = wordChoices(r, s[1], r.shuffle(s.slice(2)).slice(0, n - 1));
    return { skill: 'read.sentence', text: s[0], say: s[0].replace('___', 'blank'), choices, explain: s[0].replace('___', s[1]),
      coach: { idea: 'Try each word in the blank. Pick the one that makes sense.', model: { t: 'tries', lines: choices.map(c => s[0].replace('___', c.label)) }, tip: 'Read the whole sentence with your word in it. Does it sound right?' },
      why: l => `"${s[0].replace('___', l)}" That does not sound right.` };
  },
  opposite(r, a, n) {
    const p = r.pick(OPPOSITES), flip = r() < 0.5, w = flip ? p[1] : p[0], o = flip ? p[0] : p[1];
    let pool = [];
    OPPOSITES.forEach(x => { if (x[2] !== p[2]) pool.push(x[0], x[1]); });
    const ex = [['up', 'down', 'place'], ['hot', 'cold', 'temp'], ['day', 'night', 'time']].filter(x => x[2] !== p[2]).slice(0, 2);
    return { skill: 'read.opposite', text: `What is the opposite of *${w}*?`, say: `What is the opposite of ${w}?`,
      choices: wordChoices(r, o, r.shuffle(pool).slice(0, n - 1)), explain: `The opposite of ${w} is ${o}.`,
      coach: { idea: 'Opposites are as different as can be.', model: { t: 'steps', lines: ex.map(x => `${cap(x[0])} and ${x[1]} are opposites.`).concat([`So what is the opposite of ${w}?`]) }, tip: `Think of the word that means not ${w}.` },
      why: l => `"${l}" is not the opposite of "${w}".` };
  },
  category(r, a, n) {
    const ci = r.int(0, CATEGORIES.length - 1), c = CATEGORIES[ci], h = CAT_HELP[ci], ans = r.pick(c.yes);
    const choices = wordChoices(r, ans, r.shuffle(c.no).slice(0, n - 1));
    return { skill: 'read.category', text: c.q, say: c.q.replace(/\*/g, ''), choices, explain: `${cap(ans)}! ${c.why}`,
      coach: { idea: h[1], model: { t: 'tiles', items: choices.map(x => ({ text: x.label, pic: picFor(x.label) })) }, tip: 'Read each word and picture it in your head.' },
      why: l => `${cap(l)} ${h[0]}` };
  },
  words(r, a, n, env) { return GEN[r.pick(['opposite', 'category', 'rhyme'])](r, a, n, env); },
  missing(r, a, n) {
    const p = r.pick(PICS.filter(x => x[0].length >= 3 && x[0].length <= 4)), w = p[0], vowels = 'aeiou';
    const vi = [];
    for (let i = 0; i < w.length; i++) if (vowels.indexOf(w[i]) >= 0) vi.push(i);
    const idx = vi.length && r() < 0.6 ? r.pick(vi) : r.int(0, w.length - 1), ans = w[idx];
    const pat = w.split('').map((ch, i) => (i === idx ? '_' : ch)).join(' ');
    const src = vowels.indexOf(ans) >= 0 ? vowels : 'bcdfghklmnprstw';
    const wrong = r.shuffle(src.split('').filter(ch => ch !== ans)).slice(0, n - 1);
    return { skill: 'read.spell', text: 'Which letter is missing?', big: p[1], bigWord: pat, say: 'Which letter is missing?',
      choices: wordChoices(r, ans, wrong), explain: `${w.split('').join('-')} spells ${w}.`,
      coach: { idea: 'Say the name of the picture slowly. Listen for every sound.', model: { t: 'word', text: pat.replace(/ /g, ''), pic: p[1] },
        tip: idx === 0 ? 'Listen for the first sound.' : idx === w.length - 1 ? 'Listen for the last sound.' : 'Listen for the sound in the middle.' },
      why: l => `With "${l}" it would say "${w.slice(0, idx) + l + w.slice(idx + 1)}".` };
  },
  spell(r, a, n, env) {
    let w, big = null, text, shown;
    if (a.name) {
      w = String(env.name || 'Elliot').toUpperCase().replace(/[^A-Z]/g, '').slice(0, n) || 'ELLIOT';
      shown = cap(w.toLowerCase());
      text = 'Spell your name. Park on each letter in order.';
    } else {
      const p = r.pick(PICS.filter(x => x[0].length === a.len));
      w = p[0].toUpperCase(); big = p[1]; shown = p[0];
      text = 'Spell the word. Park on each letter in order.';
    }
    const seq = w.split(''), extra = [], abc = 'ABCDEFGHIKLMNOPRSTUWY';
    for (let g = 0; g < 300 && seq.length + extra.length < n; g++) {
      const ch = abc[r.int(0, abc.length - 1)];
      if (seq.indexOf(ch) < 0 && extra.indexOf(ch) < 0) extra.push(ch);
    }
    return { skill: 'read.spell', text, big, seq, say: text, choices: r.shuffle(seq.concat(extra)).map(ch => ({ label: ch, kind: 'letter', ok: false })),
      explain: `${seq.join('-')} spells ${shown}.`,
      coach: { idea: 'Say the word slowly. Park on the letter for each sound, one at a time.',
        model: { t: 'steps', lines: [`${a.name ? 'Your name' : 'This word'} has ${seq.length} letters.`, 'Start with the first sound you hear.'] }, tip: 'Say the word again and listen for the next sound.' },
      why: l => `That is the letter ${l}.` };
  },
  scene(r, a, n) {
    const colors = ['red', 'blue', 'green', 'yellow', 'orange', 'purple', 'pink', 'white', 'black'];
    const types = [['sedan', 'car'], ['pickup', 'truck'], ['van', 'van']];
    let kind = a.kind;
    if (kind === 'mix') kind = r.pick(['between', 'left', 'right', 'next']);
    for (let attempt = 0; attempt < 300; attempt++) {
      const occ = new Array(n).fill(0), kc = r.pick(colors), kt = r.pick(types);
      const key = { type: kt[0], color: kc };
      let target, text, explain;
      if (kind === 'between') {
        target = r.int(1, n - 2);
        occ[target - 1] = { type: kt[0], color: kc }; occ[target + 1] = { type: kt[0], color: kc }; occ[target] = null;
        text = `Park *between* the two ${kc} ${kt[1]}s.`; explain = `You parked between the two ${kc} ${kt[1]}s.`;
      } else if (kind === 'left' || kind === 'right') {
        const kp = r.int(1, n - 2);
        occ[kp] = key; occ[kp - 1] = null; occ[kp + 1] = null; target = kind === 'left' ? kp - 1 : kp + 1;
        text = `Park to the *${kind}* of the ${kc} ${kt[1]}.`; explain = `You parked to the ${kind} of the ${kc} ${kt[1]}.`;
      } else {
        const kp = r.int(0, n - 1), side = r() < 0.5 ? -1 : 1;
        target = kp + side;
        if (target < 0 || target >= n) continue;
        occ[kp] = key; occ[target] = null;
        const other = kp - side;
        if (other >= 0 && other < n) occ[other] = 1;
        text = `Park *next to* the ${kc} ${kt[1]}.`; explain = `You parked next to the ${kc} ${kt[1]}.`;
      }
      // other empty spots, placed so there is exactly one right answer
      const free = [];
      for (let i = 0; i < n; i++) if (occ[i] === 0) free.push(i);
      const wantEmpty = kind === 'left' || kind === 'right' ? 1 : 2;
      const empties = [];
      r.shuffle(free).forEach(i => {
        if (empties.length >= wantEmpty) return;
        const nearKey = [i - 1, i + 1].some(j => j >= 0 && j < n && occ[j] && occ[j] !== 1 && occ[j].color === kc && occ[j].type === kt[0]);
        const nearEmpty = [i - 1, i + 1].some(j => j >= 0 && j < n && occ[j] === null);
        if (kind === 'between' ? !nearEmpty : !nearKey) { occ[i] = null; empties.push(i); }
      });
      if (empties.length < wantEmpty) continue;
      // everything else is a near miss: same color or same kind, never both
      for (let i = 0; i < n; i++) {
        if (occ[i] === 0 || occ[i] === 1) {
          const sameColor = r() < 0.5;
          const ot = r.pick(types.filter(t => t !== kt)), oc = r.pick(colors.filter(c => c !== kc));
          occ[i] = sameColor ? { type: ot[0], color: kc } : { type: kt[0], color: oc };
        }
      }
      const keys = [];
      occ.forEach((o, i) => { if (o && o.color === kc && o.type === kt[0]) keys.push(i); });
      const thing = kind === 'between' ? `the two ${kc} ${kt[1]}s` : `the ${kc} ${kt[1]}`;
      const rel = { between: 'Between means in the middle, with one on each side.', left: 'Left is this way: ←', right: 'Right is this way: →', next: 'Next to means right beside it.' }[kind];
      return { skill: 'read.sentence', text, say: text.replace(/\*/g, ''), scene: { occ, target, keys }, choices: [], explain,
        coach: { idea: 'Read the sentence one part at a time.', model: { t: 'steps', lines: [`First find ${thing}.`, rel], spot: true }, tip: `Find ${thing} first.` },
        why: () => (kind === 'between' ? `That spot does not have a ${kc} ${kt[1]} on both sides.` : kind === 'next' ? `That spot is not next to the ${kc} ${kt[1]}.` : `That spot is not on the ${kind} side of the ${kc} ${kt[1]}.`) };
    }
    const occ = [];
    for (let i = 0; i < n; i++) occ.push(i === (n >> 1) ? null : { type: 'sedan', color: colors[i % colors.length] });
    return { skill: 'read.sentence', text: 'Park in the *empty* spot.', say: 'Park in the empty spot.', scene: { occ, target: n >> 1, keys: [] }, choices: [], explain: 'You found the empty spot.',
      coach: { idea: 'Empty means nothing is in it.', model: { t: 'steps', lines: ['Look for the spot with no car in it.'] }, tip: 'Look for the spot with no car.' }, why: () => 'That spot is not empty.' };
  },

  count(r, a, n, env) {
    const k = r.int(stageLow(a.min, a.max, env), stageTop(a.min, a.max, env)), it = r.pick(COUNTABLES);
    return { skill: 'math.count', text: `How many ${it[1]}?`, say: `How many ${it[1]}?`, pics: { t: 'count', n: k, e: it[0] }, showPics: true,
      choices: numChoices(r, k, n, 0, a.max + 2), explain: `There ${k === 1 ? 'is' : 'are'} ${k} ${k === 1 ? it[2] : it[1]}.`,
      coach: { idea: 'Touch each one and say one number for each. The last number you say tells how many.', model: { t: 'counters', groups: [{ n: k, e: it[0] }] }, tip: 'Count again. Tap each one below and say its number.' },
      why: l => `That spot says ${l}.` };
  },
  after(r, a, n, env) {
    const top = stageTop(4, a.max, env), before = r() < 0.4, k = before ? r.int(1, top) : r.int(0, top - 1), ans = before ? k - 1 : k + 1, word = before ? 'before' : 'after';
    return { skill: 'math.order', text: `What number comes just *${word}* ${k}?`, say: `What number comes just ${word} ${k}?`,
      choices: numChoices(r, ans, n, 0, a.max + 2, [k, before ? k + 1 : k - 1]), explain: `${ans} comes ${word} ${k}.`,
      coach: { idea: 'Numbers go in order. After means the next number. Before means the one just behind.', model: lineModel([k], [ans], [k, ans]), tip: `Find ${k} on the number line. Hop one ${before ? 'back' : 'forward'}.` },
      why: l => `${l} does not come just ${word} ${k}.` };
  },
  seq(r, a, n, env) {
    const s = r.int(0, stageTop(5, a.max, env) - 3), i = r.int(0, 3), arr = [s, s + 1, s + 2, s + 3], ans = arr[i];
    return { skill: 'math.order', text: 'What number is missing?', say: 'What number is missing?', eq: arr.map((v, j) => (j === i ? '__' : v)).join(', '),
      choices: numChoices(r, ans, n, 0, a.max + 2, [s - 1, s + 4]), explain: arr.join(', '),
      coach: { idea: 'Count in order. One number is hiding.', model: lineModel(arr.filter(v => v !== ans), [ans]), tip: 'Say the numbers out loud in order and listen for the gap.' },
      why: l => `${l} is not the missing number.` };
  },
  biggest(r, a, n, env) {
    const big = r() < 0.6, set = [], top = stageTop(Math.min(a.max, n + 3), a.max, env);
    for (let g = 0; g < 300 && set.length < n; g++) { const v = r.int(0, top); if (set.indexOf(v) < 0) set.push(v); }
    const t = big ? Math.max.apply(null, set) : Math.min.apply(null, set), word = big ? 'biggest' : 'smallest';
    return { skill: 'math.compare', text: `Park on the *${word}* number.`, say: `Park on the ${word} number.`,
      choices: set.map(v => ({ label: String(v), kind: 'num', ok: v === t })), explain: `${t} is the ${word}.`,
      coach: { idea: 'Numbers get bigger as we count up. A number we say later is bigger. A number we say sooner is smaller.', model: lineModel(set.slice(), []), tip: big ? 'Which yellow number comes last when you count?' : 'Which yellow number comes first when you count?' },
      why: l => `${l} is not the ${word} one.` };
  },
  add(r, a, n, env) {
    const lo = a.min || 2, c = r.int(stageLow(lo, a.max, env), stageTop(lo, a.max, env)), x = r.int(1, c - 1), y = c - x;
    return { skill: 'math.add', eq: `${x} + ${y} = ?`, say: `What is ${x} plus ${y}?`, pics: { t: 'add', a: x, b: y }, showPics: !!a.pics,
      choices: numChoices(r, c, n, 0, a.max + 3, [Math.abs(x - y), x, y]), explain: `${x} + ${y} = ${c}`,
      coach: { idea: 'Adding means putting two groups together. Count them all to find how many.', model: dotsModel(x, y), tip: `Count ${x}. Then keep counting ${y} more.` },
      why: l => (+l < Math.max(x, y) ? `${l} is too small. Adding makes the number bigger.` : `${x} and ${y} more is not ${l}.`) };
  },
  sub(r, a, n, env) {
    const lo = a.min || 2, x = r.int(stageLow(lo, a.max, env), stageTop(lo, a.max, env)), y = r.int(1, a.min ? Math.min(9, x - 1) : x - 1), c = x - y;
    return { skill: 'math.sub', eq: `${x} − ${y} = ?`, say: `What is ${x} minus ${y}?`, pics: { t: 'sub', a: x, b: y }, showPics: !!a.pics,
      choices: numChoices(r, c, n, 0, a.max + 3, [x + y, y, x]), explain: `${x} − ${y} = ${c}`,
      coach: { idea: 'Taking away means some go away. Count the ones that are left.', model: { t: 'takeaway', n: x, take: y }, tip: `Start with ${x}. Cross out ${y}. Count what is left.` },
      why: l => (+l > x ? `${l} is too big. Taking away makes the number smaller.` : `${x} take away ${y} is not ${l}.`) };
  },
  mixed(r, a, n, env) { return GEN[r() < 0.5 ? 'add' : 'sub'](r, a, n, env); },
  doubles(r, a, n, env) {
    const k = r.int(stageLow(1, a.max, env), stageTop(1, a.max, env)), c = 2 * k;
    return { skill: 'math.add', text: 'Double it!', eq: `${k} + ${k} = ?`, say: `What is ${k} plus ${k}?`, pics: { t: 'add', a: k, b: k },
      choices: numChoices(r, c, n, 0, 2 * a.max + 3, [k, c + 2, c - 2]), explain: `${k} + ${k} = ${c}`,
      coach: { idea: 'A double is the same number two times.', model: dotsModel(k, k), tip: `Count ${k}. Then count ${k} more.` },
      why: l => `${k} and ${k} more is not ${l}.` };
  },
  addend(r, a, n, env) {
    const c = a.ten ? 10 : r.int(4, stageTop(6, a.max, env)), x = r.int(1, c - 1), y = c - x;
    return { skill: 'math.missing', text: a.ten ? 'Make ten!' : 'What number is missing?', eq: `${x} + ? = ${c}`, say: `${x} plus what number makes ${c}?`,
      pics: { t: 'add', a: x, b: y }, choices: numChoices(r, y, n, 0, c + 2, [c, x, c + x]), explain: `${x} + ${y} = ${c}`, noPics: true,
      coach: { idea: a.ten ? 'This frame has 10 boxes. Count the empty boxes to see how many more make 10.' : `There are ${c} boxes. ${x} are full. Count the empty ones to find the missing number.`,
        model: { t: 'frame', total: c, filled: x }, tip: 'Tap the empty boxes below to count them.' },
      why: l => `${x} + ${l} makes ${x + (+l)}, not ${c}.` };
  },
  teen(r, a, n) {
    const k = r.int(1, 9), c = 10 + k, words = r() < 0.5;
    return { skill: 'math.place', text: words ? `1 ten and ${k} ${k === 1 ? 'one' : 'ones'} make what number?` : 'Ten and some more.',
      eq: words ? null : `10 + ${k} = ?`, say: words ? `One ten and ${k} ones make what number?` : `What is ten plus ${k}?`,
      choices: numChoices(r, c, n, 0, 99, [k, k * 10 + 1, c + 10]), explain: `10 + ${k} = ${c}`,
      coach: { idea: 'Teen numbers are one ten and some more ones.', model: { t: 'counters', start: 10, groups: [{ n: 10, cls: 'a' }, { n: k, cls: 'b' }] }, tip: `Start at 10. Count ${k} more.` },
      why: l => `${l} is not ten and ${k} more.` };
  },
  skip(r, a, n, env) {
    const order = a.by || [10, 5, 2], by = order[Math.min(order.length - 1, Math.floor((env.stage || 1) * order.length - 0.001))];
    const s = by * r.int(1, by === 10 ? 6 : by === 5 ? 7 : 8), ans = s + 3 * by;
    return { skill: 'math.skip', text: `Count by *${by}s*. What comes next?`, say: `Count by ${by}s. What comes next?`, eq: `${s}, ${s + by}, ${s + 2 * by}, __`,
      choices: numChoices(r, ans, n, 0, 130, [ans + by, s + 2 * by + 1, ans - 1, ans + 1]), explain: `${s}, ${s + by}, ${s + 2 * by}, ${ans}`,
      coach: { idea: `Counting by ${by}s means jumping ${by} each time.`, model: { t: 'chain', items: [String(s), String(s + by), String(s + 2 * by), '?'], by }, tip: `Add ${by} to ${s + 2 * by}.` },
      why: l => `${s + 2 * by} and ${by} more is not ${l}.` };
  },
  story(r, a, n, env) {
    const op = a.op === 'mix' ? r.pick(['add', 'sub']) : a.op, N = env.name || 'Elliot', top = stageTop(5, a.max, env), low = Math.max(4, stageLow(5, a.max, env));
    let x, y, c, text;
    if (op === 'add') { c = r.int(low, top); x = r.int(2, c - 2); y = c - x; text = r.pick(ADD_STORIES)(x, y, N); }
    else { x = r.int(low, top); y = r.int(2, x - 2); c = x - y; text = r.pick(SUB_STORIES)(x, y, N); }
    const eqn = op === 'add' ? `${x} + ${y}` : `${x} − ${y}`;
    return { skill: 'math.story', text, say: text, pics: { t: op, a: x, b: y },
      choices: numChoices(r, c, n, 0, a.max + 3, [op === 'add' ? Math.abs(x - y) : x + y, x, y]), explain: `${eqn} = ${c}`,
      coach: { idea: op === 'add' ? 'This story puts two groups together, so we add.' : 'In this story some go away, so we take away.', eqn,
        model: op === 'add' ? dotsModel(x, y) : { t: 'takeaway', n: x, take: y }, tip: op === 'add' ? `Count ${x}. Then keep counting ${y} more.` : `Start with ${x}. Cross out ${y}. Count what is left.` },
      why: l => (op === 'add' ? `${x} and ${y} more is not ${l}.` : `${x} take away ${y} is not ${l}.`) };
  },
  final(r, a, n, env) {
    const pick = r.pick([['story', { op: 'mix', max: 20 }], ['add', { min: 11, max: 20 }], ['sub', { min: 11, max: 20 }], ['addend', { max: 20 }], ['skip', {}], ['story', { op: 'mix', max: 20 }]]);
    return GEN[pick[0]](r, pick[1], n, env);
  }
};

function makeQuestion(spec, rng, env, n) {
  let g = spec[0], a = spec[1] || {};
  if (g === 'pick') { const s = rng.pick(a); g = s[0]; a = s[1] || {}; }
  const q = GEN[g](rng, a, n, env || {});
  q.gen = g;
  q.sub = q.skill ? q.skill.split('.')[0] : null; // 'read' or 'math'
  return q;
}
