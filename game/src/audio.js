// audio.js — tiny WebAudio synth: plucks, chimes and a low tide drone.
// No audio files, no network; starts only after a user gesture.
let ctx = null, master = null;
export function initAudio() {
  if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return; }
  try {
    ctx = new (window.AudioContext || window.webkitAudioContext)();
    master = ctx.createGain(); master.gain.value = 0.16; master.connect(ctx.destination);
    drone();
  } catch (e) { ctx = null; }
}
function tone(freq, dur, type = 'sine', vol = 1, slide = 0) {
  if (!ctx) return;
  const o = ctx.createOscillator(), g = ctx.createGain(), t = ctx.currentTime;
  o.type = type; o.frequency.setValueAtTime(freq, t);
  if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(30, freq + slide), t + dur);
  g.gain.setValueAtTime(vol, t);
  g.gain.exponentialRampToValueAtTime(0.001, t + dur);
  o.connect(g); g.connect(master); o.start(t); o.stop(t + dur);
}
function drone() {
  const o = ctx.createOscillator(), g = ctx.createGain(), f = ctx.createBiquadFilter();
  o.type = 'triangle'; o.frequency.value = 73.4; f.type = 'lowpass'; f.frequency.value = 240;
  g.gain.value = 0.05; o.connect(f); f.connect(g); g.connect(master); o.start();
}
export const sfx = {
  play()  { tone(523, .18, 'triangle', .8); tone(784, .22, 'sine', .5); },
  combo() { [523, 659, 784, 1046].forEach((f, i) => setTimeout(() => tone(f, .25, 'triangle', .7), i * 70)); },
  hit()   { tone(140, .2, 'square', .5, -70); },
  heart() { tone(98, .45, 'sawtooth', .6, -40); tone(196, .4, 'triangle', .5); },
  draw()  { tone(880, .1, 'sine', .35, 220); },
  win()   { [392, 523, 659, 784, 1046].forEach((f, i) => setTimeout(() => tone(f, .5, 'triangle', .8), i * 130)); },
  lose()  { [392, 330, 262, 196].forEach((f, i) => setTimeout(() => tone(f, .55, 'triangle', .7), i * 160)); },
  click() { tone(660, .07, 'sine', .4); },
};
