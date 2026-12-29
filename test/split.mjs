// 태어난 시를 나누는 기준(23:00, 23:30)을 확인함. 정답은 손으로 적은 시간표이며 앱 코드로 만들지 않음
import assert from 'node:assert'; import * as C from '../src/core.js';
const run = (d, h, mi, mode, o = {}) => { const q = C.results({ cal: 'solar', y: d[0], m: d[1], d: d[2], h, mi, ...o.b }, { lon: 127, male: true, mode, zi: false, ...o }); assert(!q.error, q.error); return q.list[0].chart; };
const Z = '자축인묘진사오미신유술해', at = (m, cut) => Z[Math.floor(((m - cut + 60 + 1440) % 1440) / 120)];
for (const [mode, cut] of [['none', 0], ['half', 30]]) for (let m = 0; m < 1440; m++) assert.equal(C.kor(run([1990, 4, 17], Math.floor(m / 60), m % 60, mode).pillars[3])[1], at(m, cut), mode + m);
// 경계의 앞뒤 1분
for (const [h, mi, a, b] of [[23, 0, '자', '해'], [23, 29, '자', '해'], [23, 30, '자', '자'], [0, 59, '자', '자'], [1, 0, '축', '자'], [1, 29, '축', '자'], [1, 30, '축', '축'], [11, 29, '오', '사'], [11, 30, '오', '오']])
  assert.deepEqual(['none', 'half'].map(m => C.kor(run([1990, 4, 17], h, mi, m).pillars[3])[1]), [a, b], h + ':' + mi);
// 앞·뒤 절반: 시가 시작된 뒤 지난 분
for (const [h, mi, a, b] of [[23, 0, 0, 90], [23, 30, 30, 0], [23, 59, 59, 29], [0, 0, 60, 30], [0, 30, 90, 60], [1, 0, 0, 90], [1, 30, 30, 0], [11, 59, 59, 29], [12, 30, 90, 60]])
  assert.deepEqual(['none', 'half'].map(m => { const c = run([1990, 4, 17], h, mi, m); return c.methods[m].mid.in; }), [a, b], h + ':' + mi);
// 일주: 23:30 기준은 밤 12시 30분(자정 기준) 또는 밤 11시 30분에 바뀜
const D = (h, mi, mode, zi, d = [1990, 4, 17]) => C.kor(run(d, h, mi, mode, { zi }).pillars[2]), T0 = C.kor(C.gz(C.dayIdx(C.wall(1990, 4, 17)))), Y = C.kor(C.gz(C.dayIdx(C.wall(1990, 4, 16)))), N = C.kor(C.gz(C.dayIdx(C.wall(1990, 4, 18))));
assert.deepEqual([D(0, 0, 'none'), D(0, 29, 'half'), D(0, 30, 'half'), D(23, 59, 'half'), D(23, 0, 'none', true), D(23, 29, 'half', true), D(23, 30, 'half', true), D(0, 10, 'half', true)], [T0, Y, T0, T0, N, T0, N, T0]);
// 자시의 시간은 앞뒤가 이어짐(야자시 천간은 다음 날 기준)
assert.equal(run([1990, 4, 17], 23, 40, 'half').pillars[3], run([1990, 4, 18], 0, 40, 'half').pillars[3]); assert.equal(run([1990, 4, 18], 0, 10, 'half').pillars[3], run([1990, 4, 18], 0, 40, 'half').pillars[3]);
// 127도 30분 표준시(1958년 1월)의 시계는 이미 30분 늦으므로 그때의 23:00에 나눔. 서머타임(1988년 7월)은 1시간을 먼저 뺌
for (let m = 0; m < 1440; m++) { const h = Math.floor(m / 60), i = m % 60; assert.equal(run([1958, 1, 10], h, i, 'half').pillars[3], run([1958, 1, 10], h, i, 'none').pillars[3]); assert.equal(C.kor(run([1988, 7, 10], h, i, 'half').pillars[3])[1], at(m - 60, 30)); }
// 출생지를 몰라도 쓸 수 있고, 연주·월주·대운은 기준과 관계없음. 이미 보정한 시각은 다시 옮기지 않음
assert.equal(run([1990, 4, 17], 1, 10, 'half', { lon: null }).mode, 'half');
{ const L = ['sun', 'none', 'half'].map(m => { const c = run([1990, 4, 17], 1, 10, m); return JSON.stringify([c.pillars.slice(0, 2), c.luck]); }); assert.equal(new Set(L).size, 1); }
assert.equal(new Set(['sun', 'none', 'half'].map(m => run([1990, 4, 17], 1, 10, m, { b: { corrected: true } }).pillars.join())).size, 1);
console.log('통과 시 나누는 기준');
