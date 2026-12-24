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
    slip: () => hiss(1300, 900, .05, .16, .8),
    merge: (n = 0) => { const f = 330 * 2 ** (([0, 2, 4, 7, 9][n % 5] + 12 * Math.floor(n / 5)) / 12); tone(f, f * 1.200, .1, .15, 'triangle'); /* a bigger tile rings higher */ hiss(1300, 900, .05, .14, .8); },
    turn: () => tone(520, 600, .05, .1, 'triangle'),
    place: () => { tone(200, 130, .07, .24); hiss(900, 500, .04, .18, .8); },
    clear: (n = 1) => [659, 880, 1175, 1568, 1760].slice(0, n > 3 ? 5 : 3).forEach((f, i) => tone(f, f, .22, .14, 'triangle', i * .06)),
    mark: () => tone(740, 740, .045, .1, 'triangle'),
    dig: () => hiss(700, 420, .07, .3, .8),
    slap: () => { hiss(1900, 500, .09, .9, .5); tone(230, 90, .1, .4); },
    meow: ([, pitch, len]) => { const t = ac.currentTime, o = ac.createOscillator(), b = ac.createBiquadFilter(), g = ac.createGain(), f = 560 * pitch; // up, a little hold, and down again, through a mouth that opens and closes
      o.type = 'sawtooth'; o.frequency.setValueAtTime(f * .8, t); o.frequency.exponentialRampToValueAtTime(f * 1.250, t + len * .3); o.frequency.exponentialRampToValueAtTime(f * .72, t + len);
      b.type = 'bandpass'; b.Q.value = 2.500; b.frequency.setValueAtTime(700, t); b.frequency.exponentialRampToValueAtTime(1900 * pitch, t + len * .35); b.frequency.exponentialRampToValueAtTime(650, t + len);
      g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.2, t + len * .2); g.gain.exponentialRampToValueAtTime(.0008, t + len); o.connect(b).connect(g).connect(out); o.start(t); o.stop(t + len + .02); },
    hit: () => { hiss(420, 110, .28, .9, .6); tone(150, 55, .3, .45); }
  };
  return { play(n, x) { try { if (wake()) PLAY[n](x); } catch (e) { /* no sound is fine */ } }, sleep() { if (ac && ac.state === 'running') ac.suspend(); } };
})();
