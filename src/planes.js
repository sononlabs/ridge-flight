// 고를 수 있는 기체와 성능표. 뜻과 이유는 docs/기체_기획.md에 적는다.
// v 순항, burn 가속(m/s) · turn 도는 빠르기(rad/s) · climb 오르내리는 각도(rad) · fuel 가속 연료(초) · missile 시작 미사일 · hp 장갑 칸(구름바다) · lock 조준 시간(초) · hit 날개 판정 반폭(m)
import { player, forward, needle, flying, heavy, boom } from './jetmodel.js';
export const PLANES = [
  { name: '솔개', kind: '균형형', say: '모든 성능이 고르다', v: 222, burn: 335, turn: .95, climb: .6, fuel: 9, missile: 2, hp: 3, lock: 1.3, hit: 7.5, build: player },
  { name: '제비', kind: '선회형', say: '작고 날렵하지만 느리다', v: 218, burn: 320, turn: 1.12, climb: .68, fuel: 8, missile: 2, hp: 3, lock: 1.3, hit: 5.2, build: forward },
  { name: '송골매', kind: '속도형', say: '가장 빠르지만 크게 돌고 약하다', v: 226, burn: 356, turn: .88, climb: .56, fuel: 8, missile: 2, hp: 2, lock: 1.3, hit: 4.6, build: needle },
  { name: '올빼미', kind: '사냥형', say: '미사일이 많고 조준이 빠르다', v: 220, burn: 326, turn: .92, climb: .58, fuel: 8, missile: 4, hp: 3, lock: .8, hit: 6.8, build: flying },
  { name: '독수리', kind: '중장갑형', say: '느리지만 단단하고 무장이 많다', v: 214, burn: 312, turn: .9, climb: .54, fuel: 9, missile: 4, hp: 5, lock: 1.3, hit: 6.8, build: heavy },
  { name: '두루미', kind: '장거리형', say: '오래 가속하고 가파르게 오른다', v: 220, burn: 324, turn: .9, climb: .74, fuel: 12, missile: 2, hp: 3, lock: 1.3, hit: 7, build: boom }];
// 로비 성능판: [이름, 값, 단위, 막대 최소, 최대]
export const SPEC = [['최고 속도', p => Math.round(p.burn * 1.9438), '노트', 590, 692], ['선회', p => Math.round(p.turn * 57.3), '도/초', 47, 64], ['상승각', p => Math.round(p.climb * 57.3), '도', 28, 42], ['가속 연료', p => p.fuel, '초', 5, 12], ['미사일', p => p.missile, '발', 0, 4], ['장갑', p => p.hp, '칸', 0, 5]];
const KEY = 'ridge-plane', subs = [], ok = i => Number.isInteger(i) && i >= 0 && i < PLANES.length; let i0 = +(new URLSearchParams(location.search).get('plane') || 0) - 1;
if (!ok(i0)) try { i0 = +(localStorage.getItem(KEY) || 0); } catch {}
export const ME = { i: 0 }, full = () => ME.hp * 34 - 2, model = i => PLANES[i].m ||= PLANES[i].build(), onPick = f => { subs.push(f); };
Object.assign(ME, PLANES[ok(i0) ? i0 : 0], { i: ok(i0) ? i0 : 0 });
export function choose(i) { if (!ok(i) || i === ME.i) return; Object.assign(ME, PLANES[i], { i }); try { localStorage.setItem(KEY, i); } catch {} for (const f of subs) f(); }
