// 소개 페이지의 전후 사진을 모두 다시 찍는다
import { spawnSync } from 'node:child_process'; import { GF, FL } from '../src/data.js';
const jobs = ['hero=at=ridge&t=-1.2', 'hero2=at=lake&t=.6']; GF.flatMap(g => g[1]).forEach((r, i) => jobs.push(`g${i + 1}a=at=${r[2]}&${r[3]}`, `g${i + 1}b=at=${r[2]}&${r[4]}`)); FL.forEach((r, i) => jobs.push(`f${i + 1}a=at=${r[2]}&${r[3]}`, `f${i + 1}b=at=${r[2]}&${r[4]}`));
spawnSync(process.execPath, ['tools/look.mjs', '--out=media/', '--size=1280x800', ...jobs], { stdio: 'inherit' });
