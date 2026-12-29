// 모든 소리를 코드로 만든다. 끝에 눌러 주는 장치를 두어 크게 틀어도 찢어지지 않는다.
let a, out, f, g, hf, hg, lo, lg, want = false;
const live = () => a && a.state === 'running';
function build() { try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch {} // 아이폰 무음 스위치가 켜져 있어도 나게 한다
  a = new (window.AudioContext || window.webkitAudioContext)(); out = a.createDynamicsCompressor(); out.threshold.value = -14; out.ratio.value = 6; out.connect(a.destination);
  const b = a.createBuffer(1, a.sampleRate * 3, a.sampleRate), d = b.getChannelData(0); let l = 0; for (let i = 0; i < d.length; i++) { const w = Math.random() * 2 - 1; l = l * .96 + w * .2; d[i] = l + w * .05; } const s = a.createBufferSource(); s.buffer = b; s.loop = true;
  f = a.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 420; g = a.createGain(); g.gain.value = 0; s.connect(f).connect(g).connect(out);
  // 작은 스피커에서도 들리는 높이의 배기음
  hf = a.createBiquadFilter(); hf.type = 'bandpass'; hf.frequency.value = 900; hf.Q.value = .6; hg = a.createGain(); hg.gain.value = 0; s.connect(hf).connect(hg).connect(out); s.start();
  lo = a.createOscillator(); lo.type = 'sawtooth'; lg = a.createGain(); lg.gain.value = 0; const h = a.createBiquadFilter(); h.type = 'lowpass'; h.frequency.value = 240; lo.connect(h).connect(lg).connect(out); lo.start(); }
export const line = () => live() ? { a, out } : null; // 배경 음악이 같은 출력을 쓴다
export function sound(on) { want = on; if (on && !a) build(); if (a) on ? a.resume() : a.suspend(); }
// 전화나 화면 전환으로 멈춘 소리는 다음에 누를 때 되살린다
for (const e of ['pointerdown', 'pointerup', 'keydown']) addEventListener(e, () => { if (want && a && a.state !== 'running') a.resume(); });
// 기울기로 조종하면 누를 일이 없다. 멈췄거나, 켜졌다고 하면서 시간이 흐르지 않으면(아이폰) 스스로 되살린다. 2초 넘게 안 되면 true.
let next = 0, seen = -1, dead = 0, still = 0; export function revive() { if (!want || !a || document.hidden) return false; const now = performance.now(); if (now < next) return dead > 4; next = now + 500;
  if (!live()) { dead++; still = 0; a.resume().catch(() => {}); return dead > 4; } dead = 0; still = a.currentTime === seen ? still + 1 : 0; seen = a.currentTime;
  if (still > 4) { still = 0; next = now + 4000; a.suspend().then(() => want && a.resume()).catch(() => {}); } return false; }
export function engine(j, playing) { if (!live()) return; const t = a.currentTime, k = playing && j.dead <= 0 ? 1 : .25; f.frequency.setTargetAtTime(420 + j.burn * 1900, t, .1); g.gain.setTargetAtTime((.2 + j.burn * .3) * k, t, .1); hf.frequency.setTargetAtTime(500 + j.v * 1.9 + j.burn * 500, t, .1); hg.gain.setTargetAtTime((.34 + j.burn * .5) * k, t, .1); lo.frequency.setTargetAtTime(38 + j.v * .12, t, .1); lg.gain.setTargetAtTime(.08 * k, t, .1); }
export function beep(hz, len = .09, vol = .16) { if (!live()) return; const t = a.currentTime, o = a.createOscillator(), v = a.createGain(); o.type = 'square'; o.frequency.value = hz; v.gain.setValueAtTime(vol, t); v.gain.exponentialRampToValueAtTime(.001, t + len); o.connect(v).connect(out); o.start(); o.stop(t + len); }
// 미사일 경고음. k는 남은 시간(1 멀다, 0 닿기 직전)
export const alarm = k => { beep(1720 - k * 460, .08, .38); navigator.vibrate?.(35); };
function noise(len, fade, type, f0, f1, vol) { if (!live()) return; const t = a.currentTime, b = a.createBuffer(1, a.sampleRate * len, a.sampleRate), d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * Math.exp(-i / a.sampleRate * fade); const s = a.createBufferSource(), q = a.createBiquadFilter(), v = a.createGain(); s.buffer = b; q.type = type; q.frequency.setValueAtTime(f0, t); q.frequency.exponentialRampToValueAtTime(f1, t + len * .75); v.gain.value = vol; s.connect(q).connect(v).connect(out); s.start(); }
export const boom = () => noise(1.6, 3.2, 'lowpass', 2400, 90, 1.1);
// 대공포: 밑에서 울리는 포성, 가까이서 터지는 소리, 맞는 소리
export const gun = k => { noise(.34, 13, 'lowpass', 1100, 110, .75 * k); noise(.07, 60, 'highpass', 1900, 900, .16 * k); };
export const crack = k => noise(.42, 9, 'bandpass', 1300, 260, .75 * k);
// 편대 요격: 기관포 한 발, 작은 폭발
export const tat = () => noise(.055, 55, 'bandpass', 1500, 620, .2);
export const burst = k => noise(.55, 7, 'lowpass', 2600, 140, k);
export const clang = () => { noise(.22, 18, 'bandpass', 3200, 900, .9); beep(210, .16, .3); };
export const whoosh = (vol = .8) => noise(1.1, 3, 'bandpass', 2600, 420, vol);
export const pop = () => noise(.3, 13, 'bandpass', 1500, 500, .9);
