// 관상: 재는 기준의 경계, 고개 각도 안내, 문장의 금지 표현과 근거. 점은 지어낸 값임
import assert from 'node:assert/strict'; import * as F from '../src/face.js'; import { banned } from '../src/banned.js';
const face = ({ gap = 100, lip = 0 } = {}) => { const P = Array.from({ length: 478 }, () => [0, 0]), s = (i, x, y) => { P[i] = [x, y]; }; s(33, 0, 330); s(133, 100, 330); s(362, 200, 330); s(263, 300, 330); s(107, 150 - gap / 2, 300); s(336, 150 + gap / 2, 300); for (const i of [105, 334, 66, 296]) s(i, 150, 300); s(2, 150, 400); s(152, 150, 500); s(10, 150, 220); s(13, 150, 450); s(14, 150, 450); s(61, 100, 450 - lip); s(291, 200, 450 - lip); return P; };
const sh = (o, h) => F.measure(face(o), h).shape;
assert.equal(sh({}, 200).three, 'even'); assert.equal(sh({}, 175).three, 'top'); assert.equal(sh({}, 191).three, 'even'); assert.equal(sh({}, null).three, undefined); assert.equal(sh({}, 320).three, undefined);
const Q = face(); Q[2] = [150, 420]; assert.equal(F.measure(Q, 210).shape.three, 'mid'); Q[2] = [150, 380]; assert.equal(F.measure(Q, 210).shape.three, 'low');
for (const [g, w] of [[114, 'mid'], [116, 'wide'], [86, 'mid'], [84, 'narrow']]) assert.equal(sh({ gap: g }).gap, w); for (const [l, w] of [[4, 'flat'], [6, 'up'], [-4, 'flat'], [-6, 'down']]) assert.equal(sh({ lip: l }).lip, w);
const M = (p, y) => { p *= Math.PI / 180; y *= Math.PI / 180; const [a, b, c, d] = [Math.cos(p), Math.sin(p), Math.cos(y), Math.sin(y)]; return [c, 0, -d, 0, b * d, a, b * c, 0, a * d, -b, a * c, 0, 0, 0, 0, 1]; }; // Rx(p)*Ry(y), 열 우선
for (const [p, y, w] of [[0, 0, ''], [4, 9, ''], [7, 0, 'soft숙여져'], [-7, 0, 'soft젖혀져'], [17, 0, 'hard숙여져'], [-17, 0, 'hard젖혀져'], [0, 12, 'hard옆으로'], [0, -12, 'hard옆으로']]) { const e = F.poseNote(F.pose(M(p, y))); assert(w ? e[w.slice(0, 4)]?.includes(w.slice(4)) : !Object.keys(e).length, `${p} ${y}`); }
let n = 0; const T = [F.NONE, F.END]; for (const [k, o] of Object.entries(F.TEXT)) for (const [v, [t, src]] of Object.entries(o)) { n++; T.push(t); assert(src.length && src.every(x => x.length === 2), k + v); if (F.PICK[k]) assert(F.PICK[k].some(x => x[0] === v), k + v); }
for (const t of T) assert.deepEqual(banned(t), [], t);
assert.equal(new Set(F.read({ gap: 'narrow', brow: 'short', eye: 'mid', lip: 'down', chin: 'slim' }).map(x => x.text)).size, 1); // 나쁘게 적힌 모양과 보통을 가리지 않음
console.log('관상 통과. 문장', n);
