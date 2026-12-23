// 총괄 풀이: 무작위 사주에 관상·손금이 있거나 없는 경우를 모두 섞어 문장, 근거, 빠진 자료를 짐작으로 채우지 않는지 봄
import assert from 'node:assert/strict'; import fs from 'node:fs';
import * as C from '../src/core.js'; import * as F from '../src/face.js'; import * as H from '../src/palm.js'; import * as X from '../src/totaltext.js'; import { compose, END } from '../src/total.js'; import { banned } from '../src/banned.js';
const BAD = /나쁘|나쁜|불행|가난|외롭습|외로운|고독|흉|재앙|단명|못 ?살|실패|undefined|null|NaN|\[object|  |\.\.|을를/, BADQ = /[貧賤夭孤凶惡災禍奸淫刑剋敗煞]/, HARD = /억부|조후|용신|십신|일간|일지|월지|시지|시주|천간|원국|대운|연운|비견|겁재|식신|상관|편재|정재|편관|정관|편인|정인|비겁|식상|재성|관성|인성|격국|신강|신약|[甲-龥]/, OKQ = ['和不弱 … 剛不孤', '不念人舊惡', '不嫌惡衣食'];
let seed = 11; const rnd = n => (seed = seed * 48271 % 2147483647) % n, texts = new Map(), QT = new Map();
const pick = (o, none) => { const s = {}; for (const [k, L] of Object.entries(o)) { const v = [...L.map(x => x[0]), ...(none ? [undefined] : [])]; s[k] = v[rnd(v.length)]; } return s; };
const walk = (S, w) => { for (const x of S) { assert(x.t && x.L.length, w); const T = [x.t, x.s]; for (const i of x.L) { if (Array.isArray(i)) { assert(i[0] && i[1] && i[2], w + JSON.stringify(i)); QT.set(i[1], i[2]); T.push(i[0]); } else if (i.H) i.R.flat().forEach(t => assert(!/undefined|null/.test(t), w)); else if (i.c) assert(i.c.length && !/undefined|null|NaN/.test(i.c.join()), w + i.c); else { assert(i.t || i.h, w + JSON.stringify(i)); T.push(i.t, i.l, i.h); } } for (const t of T) if (t && !texts.has(t)) texts.set(t, w); } };
const len = S => S.reduce((n, x) => n + x.L.reduce((m, i) => m + (Array.isArray(i) ? i[0] : i.h || '').length, 0), 0); let lo = 1e9, hi = 0;
for (let i = 0; i < 12000; i++) {
  const y = rnd(60), m = rnd(12), d = rnd(60), h = rnd(12), G = C.G, Z = C.Z, P = [C.gz(y), G[((y % 5) * 2 + 2 + m) % 10] + Z[(m + 2) % 12], C.gz(d), rnd(6) ? G[((d % 5) * 2 + h) % 10] + Z[h] : null];
  const face = rnd(4) ? { ...pick(F.PICK, true), three: ['even', 'top', 'mid', 'low', undefined][rnd(5)], gap: ['wide', 'mid'][rnd(2)], lip: ['up', 'mid'][rnd(2)] } : null, palms = ['left', 'right'].filter(() => rnd(2)).map(hand => ({ hand, shape: pick(H.PICK, true) }));
  const now = rnd(8) ? { luck: C.gz(rnd(60)), yearLuck: C.gz(rnd(60)), next: rnd(5) ? { gz: C.gz(rnd(60)), ym: '2031-0' + (1 + rnd(9)) } : null, y: 2027, year: C.gz(rnd(60)), age: 1 + rnd(105) } : { y: 2027, year: C.gz(rnd(60)), age: rnd(20) - 3 };
  const w = JSON.stringify({ P, face, palms, now }), S = compose({ P, face, palms, now }), all = S.map(x => JSON.stringify(x.L)).join(); walk(S, w); const n = len(S); lo = Math.min(lo, n); hi = Math.max(hi, n);
  const body = S.filter(x => !x.fold).map(x => JSON.stringify(x.L)).join();
  if (!face) assert(!/얼굴로 보면|얼굴에서는|이 얼굴/.test(body), w); if (!palms.length) assert(!/손으로 보면|손에는|손에서는/.test(body), w); if (!P[3]) assert(all.includes('태어난 시각을 몰라') && all.includes('시주 모름') && !body.includes('여덟 글자에 가장'), w);
  for (const t of ['한마디로 보면', '타고난 바탕', '힘이 되는 기운', '마음', '배움', '일', '살림', '사람 사이', '말', '삶의 흐름', '지금 어디쯤 와 있는가', '맺는말', '어떻게 합쳤는가']) assert(S.some(x => x.t === t), t + w); assert(!/[0-9]+ ?점/.test(body), w);
}
const wrong = [...texts].filter(([t]) => banned(t).length || BAD.test(t) || HARD.test(t)).map(([t, w]) => [t.slice(0, 200), (t.match(BAD) || t.match(HARD) || banned(t))[0]]);
const seen = new Set(), show = wrong.filter(([, k]) => !seen.has(k) && seen.add(k)); assert.deepEqual(show, []); assert.deepEqual(banned(END), []);
assert.deepEqual([...QT.keys()].filter(q => BADQ.test(q) && !OKQ.includes(q)), []);
// 같은 자료면 늘 같은 글, 모든 오행의 짝과 천간이 갖추어짐
for (let a = 0; a < 5; a++) for (let b = 0; b < 5; b++) assert(X.PAIR[[a, b].sort().join('')]); assert.equal(Object.keys(X.GAN).length, 10); for (const [k, o] of Object.entries(X.PALM)) for (const v of Object.keys(o)) assert(H.TEXT[k][v], k + v);
if (process.env.QUOTES) fs.writeFileSync(process.env.QUOTES, JSON.stringify([...QT].filter(([, b]) => typeof b === 'string')));
console.log('총괄 통과. 문장', texts.size, '구절', QT.size, '한 사람의 글자 수', lo, '~', hi);
