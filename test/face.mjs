// 관상: 재는 기준의 경계, 고개 각도 안내, 문장의 금지 표현과 근거. 점은 지어낸 값임
import assert from 'node:assert/strict'; import fs from 'node:fs'; import * as F from '../src/face.js'; import { banned } from '../src/banned.js';
const face = ({ gap = 100, lip = 0 } = {}) => { const P = Array.from({ length: 478 }, () => [0, 0]), s = (i, x, y) => { P[i] = [x, y]; }; s(33, 0, 330); s(133, 100, 330); s(362, 200, 330); s(263, 300, 330); s(107, 150 - gap / 2, 300); s(336, 150 + gap / 2, 300); for (const i of [105, 334, 66, 296]) s(i, 150, 300); s(2, 150, 400); s(152, 150, 500); s(10, 150, 220); s(13, 150, 450); s(14, 150, 450); s(61, 100, 450 - lip); s(291, 200, 450 - lip); return P; };
const sh = (o, h) => F.measure(face(o), h).shape;
assert.equal(sh({}, 200).three, 'even'); assert.equal(sh({}, 175).three, 'top'); assert.equal(sh({}, 191).three, 'even'); assert.equal(sh({}, null).three, undefined); assert.equal(sh({}, 320).three, undefined);
const Q = face(); Q[2] = [150, 420]; assert.equal(F.measure(Q, 210).shape.three, 'mid'); Q[2] = [150, 380]; assert.equal(F.measure(Q, 210).shape.three, 'low');
for (const [g, w] of [[114, 'mid'], [116, 'wide'], [84, 'mid']]) assert.equal(sh({ gap: g }).gap, w); for (const [l, w] of [[4, 'mid'], [6, 'up'], [-6, 'mid']]) assert.equal(sh({ lip: l }).lip, w);
const M = (p, y) => { p *= Math.PI / 180; y *= Math.PI / 180; const [a, b, c, d] = [Math.cos(p), Math.sin(p), Math.cos(y), Math.sin(y)]; return [c, 0, -d, 0, b * d, a, b * c, 0, a * d, -b, a * c, 0, 0, 0, 0, 1]; }; // Rx(p)*Ry(y), 열 우선
for (const [p, y, w] of [[0, 0, ''], [4, 9, ''], [7, 0, 'soft숙여져'], [-7, 0, 'soft젖혀져'], [17, 0, 'hard숙여져'], [-17, 0, 'hard젖혀져'], [0, 12, 'hard옆으로'], [0, -12, 'hard옆으로']]) { const e = F.poseNote(F.pose(M(p, y))); assert(w ? e[w.slice(0, 4)]?.includes(w.slice(4)) : !Object.keys(e).length, `${p} ${y}`); }
// 문장: 금지 표현이 없고, 근거가 있고, 나쁜 말이 없어야 함
let n = 0; const T = [F.END], src = []; const add = (t, s, w) => { n++; T.push(t); assert(t && s.length && s.every(x => x.length === 2 && x[0] && x[1]), w); src.push(...s); };
for (const [k, o] of Object.entries(F.TEXT)) for (const [v, [t, s]] of Object.entries(o)) { add(t, s, k + v); if (F.PICK[k]) assert(F.PICK[k].some(x => x[0] === v), k + v); }
for (const [k, [t, age, s]] of Object.entries(F.ABOUT)) { add(t, s, k); T.push(age); } for (const [, t, s] of F.VIEW) add(t, s, t);
const all = [{ line: 'moon', eye: 'slim' }, { gap: 'wide', brow: 'long' }, { head: 'high', chin: 'round' }, { nose: 'full', chin: 'square' }, { eye: 'small', nose: 'small', mouth: 'small' }, { ear: 'lobe', lip: 'up' }];
for (const s of all) { const p = F.pairs(s); assert(p.length >= 2, JSON.stringify(s)); for (const x of p) add(x.text, x.src, x.name); } assert.equal(F.pairs({}).length, 1);
const BAD = /나쁘|나쁜|불행|가난|외롭|고독|천하|흉|재앙|단명|못 ?살|실패|좋지 않|[貧賤夭孤凶惡災禍奸淫刑剋敗]/;
for (const t of [...T, ...src.map(x => x[0])]) { assert.deepEqual(banned(t), [], t); assert(!BAD.test(t), t); }
// 고를 수 있는 모든 모양에서 보여 줄 말이 있고, 예전 판에 보관한 모양도 열림
for (const [k, o] of Object.entries(F.PICK)) for (const [v] of o) { const [x] = F.read({ [k]: v }); assert(x?.about, k + v); } assert.equal(F.read({ gap: 'narrow', brow: 'same', nose: 'slim', chin: 'slim', lip: 'down' }).length, 4);
for (const [k, o] of Object.entries(F.LIKE)) for (const [v, L] of Object.entries(o)) { assert(F.TEXT[k][v], k + v); for (const w of L) assert(F.WHO[w] && fs.existsSync(`public/p-${w}.jpg`), w); } for (const w of Object.values(F.WHO)) for (const t of w) assert.deepEqual(banned(t), [], t);
console.log('관상 통과. 문장', n, '구절', new Set(src.map(x => x[0])).size, '초상', Object.keys(F.WHO).length);
