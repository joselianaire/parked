// ---------- sound: everything is made on the spot with Web Audio, no sound files ----------
const Snd = (function () {
  let ac = null, master = null, eng = null;
  const on = () => !!(ac && S && S.opt.sound);

  // Browsers only let audio start from a tap or key press, so every tap tries to wake it.
  function unlock() {
    try {
      if (!ac) {
        const AC = window.AudioContext || window.webkitAudioContext;
        if (!AC) return;
        ac = new AC();
        master = ac.createGain(); master.gain.value = 0.9; master.connect(ac.destination);
      }
      if (ac.state === 'suspended') { const p = ac.resume(); if (p && p.catch) p.catch(() => {}); }
    } catch (e) { ac = null; }
  }
  function tone(f, d, o) {
    if (!on()) return;
    o = o || {};
    try {
      const t0 = ac.currentTime + (o.at || 0), osc = ac.createOscillator(), g = ac.createGain();
      osc.type = o.type || 'sine';
      osc.frequency.setValueAtTime(f, t0);
      if (o.to) osc.frequency.exponentialRampToValueAtTime(o.to, t0 + d);
      const v = o.vol == null ? 0.2 : o.vol;
      g.gain.setValueAtTime(0.0001, t0);
      g.gain.exponentialRampToValueAtTime(v, t0 + 0.012);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + d);
      osc.connect(g); g.connect(master);
      osc.start(t0); osc.stop(t0 + d + 0.04);
    } catch (e) {}
  }
  function noise(d, o) {
    if (!on()) return;
    o = o || {};
    try {
      const n = Math.floor(ac.sampleRate * d), buf = ac.createBuffer(1, n, ac.sampleRate), data = buf.getChannelData(0);
      for (let i = 0; i < n; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / n);
      const src = ac.createBufferSource(), g = ac.createGain(), f = ac.createBiquadFilter();
      f.type = 'lowpass'; f.frequency.value = o.cut || 900;
      g.gain.value = o.vol == null ? 0.3 : o.vol;
      src.buffer = buf; src.connect(f); f.connect(g); g.connect(master);
      src.start(ac.currentTime + (o.at || 0));
    } catch (e) {}
  }
  const sfx = {
    tap() { tone(660, 0.07, { type: 'triangle', vol: 0.12 }); },
    bump() { noise(0.18, { cut: 500, vol: 0.5 }); tone(90, 0.2, { type: 'sine', vol: 0.35, to: 50 }); },
    cone() { noise(0.08, { cut: 2200, vol: 0.25 }); tone(520, 0.09, { type: 'square', vol: 0.06, to: 300 }); },
    wrong() { tone(330, 0.16, { type: 'triangle', vol: 0.2 }); tone(247, 0.26, { type: 'triangle', vol: 0.2, at: 0.15 }); },
    count(n) { tone(330 * Math.pow(2, Math.min(n, 24) / 12), 0.1, { type: 'triangle', vol: 0.18 }); },
    step() { tone(784, 0.1, { type: 'triangle', vol: 0.2 }); tone(1047, 0.16, { type: 'triangle', vol: 0.2, at: 0.09 }); },
    win() { [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.22, { type: 'triangle', vol: 0.22, at: i * 0.11 })); tone(1319, 0.45, { type: 'sine', vol: 0.18, at: 0.46 }); },
    star(i) { tone(880 + i * 220, 0.25, { type: 'sine', vol: 0.2 }); },
    unlock() { [659, 784, 988, 1319].forEach((f, i) => tone(f, 0.18, { type: 'sine', vol: 0.16, at: i * 0.07 })); },
    horn(kind) {
      if (kind === 'truck') { tone(146, 0.6, { type: 'sawtooth', vol: 0.22 }); tone(185, 0.6, { type: 'sawtooth', vol: 0.18 }); }
      else if (kind === 'toot') { tone(880, 0.12, { type: 'sine', vol: 0.3, to: 700 }); tone(880, 0.14, { type: 'sine', vol: 0.3, to: 700, at: 0.18 }); }
      else if (kind === 'tune') { [523, 659, 784, 659, 1047].forEach((f, i) => tone(f, 0.16, { type: 'square', vol: 0.1, at: i * 0.13 })); }
      else { [0, 0.2].forEach(at => { tone(440, 0.15, { type: 'square', vol: 0.11, at }); tone(554, 0.15, { type: 'square', vol: 0.09, at }); }); }
    }
  };
  function engineStart() {
    engineStop();
    if (!ac) return;
    try {
      const o1 = ac.createOscillator(), o2 = ac.createOscillator(), f = ac.createBiquadFilter(), g = ac.createGain();
      o1.type = 'sawtooth'; o2.type = 'square'; o1.frequency.value = 52; o2.frequency.value = 26;
      f.type = 'lowpass'; f.frequency.value = 260; g.gain.value = 0;
      o1.connect(f); o2.connect(f); f.connect(g); g.connect(master);
      o1.start(); o2.start();
      eng = { o1, o2, g };
    } catch (e) { eng = null; }
  }
  function engineSet(speed) { // 0..1
    if (!eng) return;
    try {
      const t = ac.currentTime, quiet = !S.opt.sound;
      eng.o1.frequency.setTargetAtTime(52 + speed * 68, t, 0.08);
      eng.o2.frequency.setTargetAtTime(26 + speed * 34, t, 0.08);
      eng.g.gain.setTargetAtTime(quiet ? 0 : 0.035 + speed * 0.05, t, 0.1);
    } catch (e) {}
  }
  function engineStop() {
    if (!eng) return;
    try { eng.g.gain.value = 0; eng.o1.stop(); eng.o2.stop(); } catch (e) {}
    eng = null;
  }
  return { unlock, sfx, engineStart, engineSet, engineStop };
})();

// ---------- reading help: the device's own voice reads a question aloud ----------
// The first time has to come from a tap. Once the voice has really spoken (sure), the Coach may also speak by itself.
const Voice = (function () {
  let ok = false, proven = false;
  try { ok = typeof window !== 'undefined' && 'speechSynthesis' in window && typeof window.SpeechSynthesisUtterance === 'function'; } catch (e) { ok = false; }
  // queue: let a sentence that is still being spoken finish first (the answer, then the next question)
  function say(text, onFail, queue) {
    if (!ok || !text) return;
    try {
      if (!queue || !(window.speechSynthesis.speaking || window.speechSynthesis.pending)) window.speechSynthesis.cancel();
      const u = new window.SpeechSynthesisUtterance(String(text).replace(/\*/g, '').replace(/_+/g, ' blank ').replace(/\u2212/g, ' minus ').replace(/\+/g, ' plus ').replace(/=/g, ' equals ').replace(/[\u2190\u2192]/g, ' '));
      u.lang = 'en-US'; u.rate = 0.88; u.pitch = 1.05;
      u.onstart = () => { proven = true; };
      u.onerror = () => { if (!proven) { ok = false; if (onFail) onFail(); } };
      window.speechSynthesis.speak(u);
      // Some viewers accept the call and never speak. If nothing starts, stop offering the button.
      if (!proven) setTimeout(() => { if (!proven && !window.speechSynthesis.speaking && !window.speechSynthesis.pending) { ok = false; if (onFail) onFail(); } }, 2500);
    } catch (e) { ok = false; if (onFail) onFail(); }
  }
  function stop() { try { if (ok) window.speechSynthesis.cancel(); } catch (e) {} }
  return { say, stop, available: () => ok, sure: () => ok && proven };
})();
