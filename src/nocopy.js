// 글자 선택과 복사를 막는다. 개발자 도구까지 막지는 못한다.
const s = document.createElement('style'); s.textContent = '*{-webkit-user-select:none!important;user-select:none!important;-webkit-touch-callout:none!important}'; document.head.append(s);
for (const e of ['copy', 'cut', 'selectstart']) document.addEventListener(e, v => v.preventDefault(), true);
if (document.querySelector('#go')) document.addEventListener('contextmenu', v => v.preventDefault());
