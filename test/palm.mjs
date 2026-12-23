// 손금: 손바닥 판단, 자르기와 손가락 끝 가리기, 문장의 금지 표현과 근거. 점은 지어낸 값임
import assert from 'node:assert/strict'; import * as H from '../src/palm.js'; import { banned } from '../src/banned.js';
const L = [[300, 700], [200, 640], [130, 560], [80, 490], [40, 430], [210, 350], [195, 230], [190, 160], [185, 90], [290, 330], [290, 200], [290, 120], [290, 50], [365, 345], [375, 220], [380, 150], [385, 85], [430, 385], [455, 290], [470, 235], [480, 180]]; // 왼손 손바닥
const mir = P => P.map(([x, y]) => [600 - x, y]), rot = (P, a) => P.map(([x, y]) => [x * Math.cos(a) - y * Math.sin(a), x * Math.sin(a) + y * Math.cos(a)]);
for (const a of [0, .5, 2, -1.5]) { assert.equal(H.check(rot(L, a), 'Left').hand, 'left'); assert.equal(H.check(rot(mir(L), a), 'Right').hand, 'right'); assert.match(H.check(rot(mir(L), a), 'Left').error, /손등/); assert.match(H.check(rot(L, a), 'Right').error, /손등/); }
assert.match(H.check(L.map(([x, y]) => [x / 4, y / 4]), 'Left').error, /작게/); const F = L.map(p => [...p]); for (const [t, m] of [[8, 5], [12, 9], [16, 13], [20, 17]]) F[t] = [F[m][0], F[m][1] + 40]; assert.match(H.check(F, 'Left').error, /접혀/);
assert.equal(H.check(L, 'Left').warn, false); assert.equal(H.check(L.map(([x, y]) => [300 + (x - 300) * .55, y]), 'Left').warn, true);
for (const a of [0, 1, 3]) { const f = H.frame(rot(L, a)); assert(Math.abs(f.R[9][0] - f.R[0][0]) < 1e-6 && f.R[9][1] < f.R[0][1]); for (const i of [8, 12, 16, 20]) assert(f.R[i][1] < f.y, '손가락 끝이 잘려야 함'); for (const i of [0, 5, 9, 13, 17]) assert(f.R[i][1] > f.y && f.R[i][1] < f.y + f.h && f.R[i][0] > f.x && f.R[i][0] < f.x + f.w); }
assert.equal(H.tips(L).length, 5); for (const [, L4] of Object.entries(H.guide(L))) for (const [x, y] of L4) assert(x > 60 && x < 470 && y > 300 && y < 700);
let n = 0; const T = [H.NONE, H.END, H.LIFE]; for (const [k, o] of Object.entries(H.TEXT)) for (const [v, [t, src]] of Object.entries(o)) { n++; T.push(t); assert(H.label(k, v) && src.length && src.every(x => x.length === 2), k + v); }
for (const [k, o] of Object.entries(H.PICK)) { assert(H.NAME[k] && H.ASK[k]); for (const [v] of o) assert(H.PIC[k][v], k + v); }
for (const t of T) assert.deepEqual(banned(t), [], t);
assert.equal(new Set(H.read({ heart: 'middle', start: 'far', slope: 'steep', life: 'low', fate: 'none' }).map(x => x.text)).size, 1); // 나쁘게 적힌 모양과 보통을 가리지 않음
assert.deepEqual(H.read({ one: 'one', heart: 'index', slope: 'flat', life: 'high' }).map(x => x.k), ['one', 'life']); assert.deepEqual(H.read({ one: 'two' }), []);
console.log('손금 통과. 문장', n);
