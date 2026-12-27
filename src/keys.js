// 키 설정: 동작마다 키 두 개. 글자가 아니라 자판 위치(code)로 기억해 한글 입력 상태에서도 된다. 이 브라우저에만 저장한다.
export const ACTS = [['up', '상승'], ['down', '하강'], ['left', '왼쪽으로 돌기'], ['right', '오른쪽으로 돌기'], ['burn', '애프터버너'], ['roll', '기체 세우기'], ['fire', '유도미사일'], ['flare', '플레어'], ['blur', '속도 흐림']];
const BASE = { up: ['KeyS', 'ArrowDown'], down: ['KeyW', 'ArrowUp'], left: ['KeyA', 'ArrowLeft'], right: ['KeyD', 'ArrowRight'], burn: ['Space', ''], roll: ['KeyR', ''], fire: ['KeyF', ''], flare: ['KeyG', ''], blur: ['KeyB', ''] }, STORE = 'ridge-keys-1';
const fresh = () => ({ map: structuredClone(BASE), flipY: false, flipX: false }); export let set = fresh();
try { const o = JSON.parse(localStorage.getItem(STORE) || 'null'); if (o) { for (const k in BASE) if (Array.isArray(o.map?.[k])) set.map[k] = [0, 1].map(i => typeof o.map[k][i] === 'string' ? o.map[k][i] : ''); set.flipY = !!o.flipY; set.flipX = !!o.flipX; } } catch {}
const subs = []; export const onKeys = f => { subs.push(f); f(); }; const save = () => { try { localStorage.setItem(STORE, JSON.stringify(set)); } catch {} for (const f of subs) f(); };
export const reset = () => { set = fresh(); save(); };
export const flip = k => { set[k] = !set[k]; save(); };
// 반전하면 위아래(좌우) 키가 서로 바뀐다. 화면에는 늘 실제로 일어나는 동작 기준으로 보여 준다.
const PAIR = { up: 'down', down: 'up', left: 'right', right: 'left' }, real = a => PAIR[a] && set[a === 'up' || a === 'down' ? 'flipY' : 'flipX'] ? PAIR[a] : a;
export const codes = a => set.map[real(a)];
export const actOf = c => ACTS.find(([a]) => codes(a).includes(c))?.[0];
// 이미 다른 동작이 쓰는 키면 그쪽에서 떼어 온다. 떼어 온 동작을 돌려준다.
export function bind(a, i, c) { const from = actOf(c), mine = codes(a); let lost = ''; if (from) { const o = codes(from), k = o.indexOf(c); if (from === a) o[k] = mine[i]; else { o[k] = ''; lost = from; } } mine[i] = c; save(); return lost; }
const NAME = { Space: '스페이스', ArrowUp: '↑', ArrowDown: '↓', ArrowLeft: '←', ArrowRight: '→', ShiftLeft: '왼쪽 Shift', ShiftRight: '오른쪽 Shift', ControlLeft: '왼쪽 Ctrl', ControlRight: '오른쪽 Ctrl', AltLeft: '왼쪽 Alt', AltRight: '한/영', Lang1: '한/영', Lang2: '한자', Enter: 'Enter', NumpadEnter: '숫자판 Enter', Backspace: '백스페이스', CapsLock: 'Caps Lock', Comma: ',', Period: '.', Slash: '/', Semicolon: ';', Quote: "'", BracketLeft: '[', BracketRight: ']', Backslash: '\\', Minus: '-', Equal: '=', Backquote: '`', NumpadAdd: '숫자판 +', NumpadSubtract: '숫자판 -', NumpadMultiply: '숫자판 *', NumpadDivide: '숫자판 /', NumpadDecimal: '숫자판 .' };
export const nameOf = c => !c ? '' : NAME[c] || c.replace(/^Key|^Digit/, '').replace(/^Numpad/, '숫자판 ');
export const keyName = a => nameOf(codes(a).find(Boolean)) || '미지정';
// 브라우저가 쓰는 키는 받지 않는다
export const allowed = c => !!c && !/^(Escape|Tab|Meta|F\d+|ContextMenu|OS)/.test(c);
export const down = {}, touch = {}; export const held = a => touch[a] || codes(a).some(c => c && down[c]) ? 1 : 0; export const release = () => { for (const k in down) down[k] = 0; for (const k in touch) touch[k] = 0; };
