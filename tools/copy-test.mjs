// 글자 선택·복사 막기: node tools/look.mjs --noshot=1 --script=./copy-test.mjs p= i=/index.html
export default async ({ send, S, ex, name, W, H }) => {
  const m = (type, x, y, n = 1) => send('Input.dispatchMouseEvent', { type, x, y, button: 'left', buttons: type === 'mouseReleased' ? 0 : 1, clickCount: n }, S), sel = () => ex('getSelection().toString().length');
  const box = await ex(`(()=>{const r=[...document.querySelectorAll('h1,h2,p')].map(e=>e.getBoundingClientRect()).find(r=>r.width>60&&r.top>=0&&r.bottom<innerHeight);return [r.left+4,r.top+r.height/2]})()`);
  await m('mousePressed', ...box); await m('mouseMoved', W - 20, H - 20); await m('mouseReleased', W - 20, H - 20); const drag = await sel();
  for (const n of [1, 2, 3]) { await m('mousePressed', ...box, n); await m('mouseReleased', ...box, n); } const triple = await sel();
  await send('Input.dispatchKeyEvent', { type: 'keyDown', key: 'a', code: 'KeyA', windowsVirtualKeyCode: 65, modifiers: 2, commands: ['selectAll'] }, S); await send('Input.dispatchKeyEvent', { type: 'keyUp', key: 'a', code: 'KeyA', windowsVirtualKeyCode: 65, modifiers: 2 }, S); const all = await sel();
  const ev = await ex(`!document.body.dispatchEvent(new ClipboardEvent('copy',{bubbles:true,cancelable:true}))`);
  console.log(name, !drag && !triple && !all && ev ? '모두 통과' : '실패', JSON.stringify({ 끌기: drag, 세번누름: triple, 전체선택: all, 복사막힘: ev })); };
