// Every sound is made here, from a few tones and a little noise. No files.
const Sound = (() => {
  let ac, out, noise;
  function wake() {
    if (!ac) { const C = window.AudioContext || window.webkitAudioContext; if (!C) return false; ac = new C(); out = ac.createGain(); out.gain.value = .5; out.connect(ac.destination); noise = ac.createBuffer(1, ac.sampleRate / 2, ac.sampleRate); const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; }
    if (ac.state === 'suspended') ac.resume();
    return true;
  }
  function tone(f, to, len, vol, type = 'sine', wait = 0) {
    const o = ac.createOscillator(), g = ac.createGain(), t = ac.currentTime + wait;
    o.type = type; o.frequency.setValueAtTime(f, t); if (to !== f) o.frequency.exponentialRampToValueAtTime(to, t + len);
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + .006); g.gain.exponentialRampToValueAtTime(.0008, t + len);
    o.connect(g).connect(out); o.start(t); o.stop(t + len + .02);
  }
  function hiss(f, to, len, vol, q = 1, wait = 0) {
    const s = ac.createBufferSource(), b = ac.createBiquadFilter(), g = ac.createGain(), t = ac.currentTime + wait;
    s.buffer = noise; b.type = 'bandpass'; b.Q.value = q; b.frequency.setValueAtTime(f, t); b.frequency.exponentialRampToValueAtTime(to, t + len);
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.0008, t + len);
    s.connect(b).connect(g).connect(out); s.start(t, Math.random() * .2, len + .02);
  }
  const PLAY = {
    tap: () => tone(620, 620, .06, .16),
    card: () => { hiss(2600, 1400, .055, .5, .8); tone(190, 120, .05, .22); },
    flip: () => hiss(1500, 4200, .085, .38, 1.200),
    no: () => tone(170, 130, .12, .2, 'triangle'),
    win: () => [523, 659, 784, 1047, 1319].forEach((f, i) => tone(f, f, .5, .2, 'triangle', i * .1)),
    flap: () => { hiss(700, 1500, .09, .3, .9); tone(300, 430, .09, .12); },
    point: () => { tone(880, 880, .09, .16, 'triangle'); tone(1319, 1319, .18, .14, 'triangle', .07); },
    gem: () => tone(1175, 1760, .13, .11, 'triangle'),
    lane: () => hiss(900, 1700, .08, .2, .8),
    jump: () => tone(260, 560, .19, .18, 'triangle'),
    slide: () => hiss(1800, 500, .24, .28, .7),
    hit: () => { hiss(420, 110, .28, .9, .6); tone(150, 55, .3, .45); }
  };
  return { play(n) { try { if (wake()) PLAY[n](); } catch (e) { /* no sound is fine */ } }, sleep() { if (ac && ac.state === 'running') ac.suspend(); } };
})();
