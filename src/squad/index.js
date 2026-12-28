// 편대 요격 모드의 진행: 입력을 받아 규칙을 한 걸음씩 돌리고, 일어난 일을 그림과 소리로 넘긴다. 주소에 ?mode=squad 를 붙이면 열린다.
import { jets, reset } from '../sim.js'; import { syncFx, clearFx, stepFx } from '../fx.js'; import { stepSwarm, syncSwarm } from '../swarm.js'; import { syncSites } from '../sites.js'; import { syncCity } from '../city.js'; import { syncItems } from '../combat.js'; import { on, query, E } from '../switches.js'; import { L } from '../course.js';
import { S, S0, SCROLL, INTRO, start, step } from './core.js'; import { build, show, pose, stepView, clearView, burst, spark, wreck, jolt, halfOf } from './view.js'; import { hud } from './hud.js';
export { build };
const DT = 1 / 60, KEYS = { KeyW: 'up', ArrowUp: 'up', KeyS: 'down', ArrowDown: 'down', KeyA: 'left', ArrowLeft: 'left', KeyD: 'right', ArrowRight: 'right', Space: 'roll' }, down = {}, inp = { x: 0, y: 0, du: 0, dw: 0, roll: false };
// 한낮의 해: 뒤에서 비춰 물에 비친 반짝임이 놀이판에 들어오지 않는 각도
const az = -2.35, el = .74, SUN = { dir: [Math.sin(az) * Math.cos(el), Math.sin(el), -Math.cos(az) * Math.cos(el)], exposure: 1, dusk: 0, mist: .25 };
const idle = { u: 0, w: 0, vu: 0, vw: 0, bank: 0, spin: 0, dead: 0, safe: 0 };
export function run({ r, cam, ctx, light, world, BLUR }) { let t = 0, playing = false, top = 0, acc = 0, base0 = -1, calm = matchMedia('(prefers-reduced-motion: reduce)').matches, tail = 0;
  const cv = document.querySelector('canvas'), wipe = () => { clearFx(); clearView(); jets[0].hist.length = 0; };
  reset(S0); for (const j of jets) if (j.i) { j.out = true; j.hist.length = 0; } S.s = S0; S.on = false;
  const ui = hud({ start() { start(halfOf(cam.aspect)); wipe(); playing = true; tail = 0; acc = 0; release(); pose(S.me); pose(S.me); }, quit() { playing = false; S.on = false; S.me = null; S.foes = []; S.foe = []; S.mine = []; S.s = S0; wipe(); top = 0; pose(idle); pose(idle); }, roll() { inp.roll = true; } });
  const release = () => { for (const k in down) down[k] = 0; inp.du = inp.dw = 0; inp.roll = false; };
  addEventListener('keydown', e => { if (e.ctrlKey || e.metaKey || e.altKey) return; if (!playing || ui.paused()) return; if (e.code === 'Escape' || e.code === 'KeyP') { e.preventDefault(); release(); ui.pause(); return; } const a = KEYS[e.code]; if (!a) return; e.preventDefault(); if (!e.repeat && a === 'roll') inp.roll = true; down[e.code] = 1; });
  addEventListener('keyup', e => { down[e.code] = 0; }); addEventListener('blur', release); document.addEventListener('visibilitychange', () => { if (document.hidden && playing) { release(); ui.pause(); } });
  // 손가락으로 끄는 만큼만 움직인다. 화면의 어디를 끌어도 된다.
  let id = null, px = 0, py = 0; cv.addEventListener('pointerdown', e => { if (e.pointerType === 'mouse' || id !== null) return; id = e.pointerId; px = e.clientX; py = e.clientY; cv.setPointerCapture?.(id); }); cv.addEventListener('pointermove', e => { if (e.pointerId !== id || !playing) return; const z = S.half * 2.35 / Math.min(innerWidth, innerHeight * 1.5); inp.du += (e.clientX - px) * z; inp.dw -= (e.clientY - py) * z; px = e.clientX; py = e.clientY; }); for (const k of ['pointerup', 'pointercancel']) addEventListener(k, e => { if (e.pointerId === id) id = null; });
  const h = a => { for (const k in KEYS) if (KEYS[k] === a && down[k]) return 1; return 0; };
  function tick(o) { t += DT; if (S.on) { if (!o) { inp.x = h('right') - h('left'); inp.y = h('up') - h('down'); } step(DT, o || inp); if (!o) { inp.du = inp.dw = 0; inp.roll = false; } }
    else { S.s += SCROLL * DT; if (!playing && S.s > 14700) { S.s = S0; wipe(); pose(idle); pose(idle); } }
    for (const e of S.ev.splice(0)) { const [k, u, w, f] = e; if (k === 'hit') spark(u, w); if (k === 'kill') { burst(u, w, f.kind === 'scout' ? 1 : 1.5); wreck(f); if (!calm) jolt(f.kind === 'scout' ? .1 : .22); } if (k === 'hurt') { burst(u, w, .7); if (!calm) jolt(.6); } if (k === 'dead') { burst(u, w, 2.4); if (!calm) jolt(1); } if (k === 'over') tail = u === 'lost' ? .4 : .9; ui.say(...e); }
    if (tail > 0 && (tail -= DT) <= 0) { playing = false; ui.finish(); S.me = null; S.foes = []; S.foe = []; S.mine = []; pose(idle); pose(idle); }
    pose(S.me || idle); stepFx(DT, t, () => false); stepView(DT); stepSwarm(DT); top = Math.max(0, Math.min(1, top + (playing ? DT / INTRO : -DT / 1.4))); if (calm) top = playing ? 1 : 0; }
  function draw(k = 1) { light(SUN, t - (1 - k) * DT); const b = Math.floor(S.s / L) * L; ctx.fresh = b !== base0; base0 = b; BLUR.uBl.value = 0; BLUR.uDim.value = top; const c = show(cam, k, top, t); ctx.fresh ||= c !== b; syncSites(c); syncItems(c, false); syncFx(c, t, E, k); syncSwarm(c, t, k); syncCity(S.s); world(c); }
  pose(idle); pose(idle); burst(0, -60, 1); draw(); clearView(); // 첫 폭발에서 멈칫하지 않게 미리 한 번 그려 둔다
  let last = performance.now();
  const loop = now => { requestAnimationFrame(loop); const d = Math.min(.1, (now - last) / 1000); last = now; if (window.__hold) return; if (!ui.paused()) { acc += d; let n = 0; while (acc >= DT - 1e-6 && n++ < 6) { tick(); acc -= DT; } if (acc > DT) acc = 0; } draw(Math.max(0, acc / DT)); ui.update(d, playing); ctx.governor?.(d); }; requestAnimationFrame(loop);
  // 시험용 손잡이: 화면을 멈추고 원하는 만큼 돌린다
  window.__squad = { S, ui, cam, ctx, step(n, f) { while (n--) tick(f ? f(S) : {}); draw(); ui.update(1 / 60, playing); }, stats: () => ({ fps: ui.fps, calls: r.info.render.calls, tris: r.info.render.triangles }) };
  window.__bench = (n = 40) => { const gl = r.getContext(), px = new Uint8Array(4), w = () => { r.setRenderTarget(null); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); }; window.__hold = 1; draw(); w(); const a = performance.now(); for (let i = 0; i < n; i++) { tick({}); draw(); } w(); window.__hold = 0; return { ms: +((performance.now() - a) / n).toFixed(2), calls: r.info.render.calls, tris: r.info.render.triangles, w: innerWidth, h: innerHeight }; };
  window.__ready = true; }
