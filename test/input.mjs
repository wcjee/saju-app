// 양력·음력 입력 기준(쟁점 19~24)과 막아야 할 입력
import * as C from '../src/core.js'; import assert from 'node:assert';
const o = { lon: 127, male: true, mode: 'sun', zi: false }, T = C.dayNo ? C.dayNo(2026, 12, 22) : 0;
const f = (x, op = {}) => C.results({ cal: 'solar', leap: null, noTime: false, h: 12, mi: 0, corrected: false, ...x }, { ...o, ...op }, T);
const D = r => r.list.map(x => C.fmtDate(x.date));
let r = f({ cal: 'unknown', y: 1974, m: 2, d: 4 }); assert.equal(r.list.length, 2); assert.notEqual(...D(r));
r = f({ cal: 'lunar', y: 1990, m: 5, d: 10, leap: 'unknown' }); assert.equal(r.list.length, 2);
r = f({ cal: 'unknown', y: 1990, m: 5, d: 10, leap: 'unknown' }); assert.equal(r.list.length, 3, '달력 모름 + 윤달 모름은 3개');
assert.equal(f({ cal: 'lunar', y: 1990, m: 5, d: 10, leap: 'yes' }).list.length, 1);
assert(f({ y: 2023, m: 2, d: 30 }).error); assert(f({ y: 2027, m: 1, d: 1 }).error, '미래'); assert(f({ y: 1919, m: 12, d: 31 }).error, '범위 밖');
assert(f({ y: NaN, m: 1, d: 1 }).error); assert(f({ cal: '', y: 1980, m: 1, d: 1 }).error); assert(f({ y: 1980, m: 1, d: 1, h: 24 }).error); assert(f({ y: 1980, m: 1, d: 1, h: NaN }).error);
assert(f({ cal: 'lunar', y: 1990, m: 5, d: 10, leap: null }).error, '윤달 여부를 고르지 않음');
let Y = 1980; while (C.lunarToSolar(Y, 2, 30, 0).error) Y++; r = f({ cal: 'unknown', y: Y, m: 2, d: 30 }); console.log('달력 모름, 양력에 없는 날:', r.error || D(r)); assert.equal(r.list.length, 1);
r = f({ y: 1987, m: 7, d: 15, h: 13, mi: 43, corrected: true }); const r2 = f({ y: 1987, m: 7, d: 15, h: 15, mi: 20 }, { lon: 127.33 }); assert.deepEqual(r.list[0].chart.pillars, r2.list[0].chart.pillars, '이미 보정한 시각');
r = f({ y: 1980, m: 5, d: 5, noTime: true }); assert.equal(r.list[0].chart.pillars[3], null);
r = f({ y: 1980, m: 2, d: 5, noTime: true }); console.log('시각 모름·절입일:', r.list.map(x => x.label + ' ' + x.chart.pillars)); 
// 음양력 왕복 전 기간
let n = 0; for (let k = C.dayNo(1920, 2, 20); k <= T; k++) { const p = C.parts(k * 1440).slice(0, 3), l = C.solarToLunar(...p), b = C.lunarToSolar(l.y, l.m, l.d, l.leap).date; assert.deepEqual([...b].slice(0, 3), [...p]); n++; } console.log('음양력 왕복', n, '일 일치');
console.log('입력 시험 통과');
