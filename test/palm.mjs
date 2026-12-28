// 손금: 손바닥 판단, 자르기와 손가락 끝 가리기, 문장의 금지 표현과 근거. 점은 지어낸 값임
import assert from 'node:assert/strict'; import * as H from '../src/palm.js'; import { BASE, W, H as HT, trace, shape, near, smooth, redraw } from '../src/palmline.js'; import { banned } from '../src/banned.js';
const L = [[300, 700], [200, 640], [130, 560], [80, 490], [40, 430], [210, 350], [195, 230], [190, 160], [185, 90], [290, 330], [290, 200], [290, 120], [290, 50], [365, 345], [375, 220], [380, 150], [385, 85], [430, 385], [455, 290], [470, 235], [480, 180]]; // 왼손 손바닥
const mir = P => P.map(([x, y]) => [600 - x, y]), rot = (P, a) => P.map(([x, y]) => [x * Math.cos(a) - y * Math.sin(a), x * Math.sin(a) + y * Math.cos(a)]);
for (const a of [0, .5, 2, -1.5]) { assert.equal(H.check(rot(L, a), 'Left').hand, 'left'); assert.equal(H.check(rot(mir(L), a), 'Right').hand, 'right'); assert.match(H.check(rot(mir(L), a), 'Left').error, /손등/); assert.match(H.check(rot(L, a), 'Right').error, /손등/); }
assert.match(H.check(L.map(([x, y]) => [x / 4, y / 4]), 'Left').error, /작게/); const F = L.map(p => [...p]); for (const [t, m] of [[8, 5], [12, 9], [16, 13], [20, 17]]) F[t] = [F[m][0], F[m][1] + 40]; assert.match(H.check(F, 'Left').error, /접혀/);
assert.equal(H.check(L, 'Left').warn, false); assert.equal(H.check(L.map(([x, y]) => [300 + (x - 300) * .55, y]), 'Left').warn, true);
for (const a of [0, 1, 3]) { const f = H.frame(rot(L, a)); assert(Math.abs(f.R[9][0] - f.R[0][0]) < 1e-6 && f.R[9][1] < f.R[0][1]); for (const i of [8, 12, 16, 20]) assert(f.R[i][1] < f.y, '손가락 끝이 잘려야 함'); for (const i of [0, 5, 9, 13, 17]) assert(f.R[i][1] > f.y && f.R[i][1] < f.y + f.h && f.R[i][0] > f.x && f.R[i][0] < f.x + f.w); }
assert.equal(H.tips(L).length, 5); 
let n = 0; const T = [H.NONE, H.END, H.LIFE, ...Object.values(H.ABOUT).map(x => x[0])]; for (const [k, o] of Object.entries(H.TEXT)) for (const [v, [t, src]] of Object.entries(o)) { n++; T.push(t); assert(H.label(k, v) && src.length && src.every(x => x.length === 2), k + v); }
for (const [k, o] of Object.entries(H.PICK)) { assert(H.NAME[k] && H.ASK[k]); for (const [v] of o) assert(H.PIC[k][v], k + v); }
for (const t of T) assert.deepEqual(banned(t), [], t);
assert.equal(new Set(H.read({ heart: 'middle', start: 'far', slope: 'steep', life: 'low', fate: 'none' }).map(x => x.text)).size, 1); // 나쁘게 적힌 모양과 보통을 가리지 않음
assert.deepEqual(H.read({ one: 'one', heart: 'index', slope: 'flat', life: 'high' }).map(x => x.k), ['one', 'life']); assert.deepEqual(H.read({ one: 'two' }), []);
// 선 읽기: 그려 넣은 선을 찾고, 민무늬 손바닥에서는 읽지 않음
{
  for (const P of [L, rot(L, 1), rot(mir(L), .5)]) { const [a, b, c, d, e, f] = H.toBase(P); BASE.forEach(([x, y], i) => { const p = P[[0, 5, 9, 13, 17][i]]; assert(Math.hypot(a * p[0] + c * p[1] + e - x, b * p[0] + d * p[1] + f - y) < 45); }); }
  const paint = lines => { const px = new Uint8ClampedArray(W * HT * 4); let s = 7; for (let i = 0; i < W * HT; i++) { s = s * 16807 % 2147483647; const n = s % 9 - 4; px.set([205 + n, 160 + n, 140 + n, 255], i * 4); } for (const q of lines) for (const [x, y] of smooth(q, 1)) for (let b = -1; b < 2; b++) for (let a = -1; a < 2; a++) { const i = ((Math.round(y / 2) + b) * W + Math.round(x / 2) + a) * 4; px[i] = 150; px[i + 1] = 95; px[i + 2] = 80; } return px; };
  const h = [[490, 365], [400, 340], [310, 300], [258, 230]], e = [[172, 300], [230, 320], [310, 360], [400, 420]], l = [[172, 300], [240, 350], [300, 440], [325, 560], [310, 640]], t = trace(paint([h, e, l])), r = shape(t);
  for (const [k, q] of [['heart', h], ['head', e], ['life', l]]) assert(r.ok[k] && near(smooth(q), t[k].path) > .85, k + ' ' + t[k].s);
  assert.deepEqual([r.s.one, r.s.heart, r.s.start, r.s.slope, r.s.life], ['two', 'gap', 'join', 'gentle', 'mid']); assert.deepEqual(shape(trace(paint([]))).s, {});
  { const n = redraw(t.R, 'heart', smooth(h, 5).reverse().map(([x, y], i) => [x + 5, y + 7 + i % 3])); assert(n.path[0][0] > n.path.at(-1)[0] && near(n.path, smooth(h), 7) > .9, '그은 선이 주름에 붙어야 함'); assert.equal(shape({ ...t, heart: n }).s.heart, 'gap'); assert.equal(redraw(t.R, 'heart', [[300, 300], [310, 300]]), null); }
  for (const k of Object.keys(r.s)) assert(H.PICK[k].some(o => o[0] === r.s[k]));
}
console.log('손금 통과. 문장', n);
