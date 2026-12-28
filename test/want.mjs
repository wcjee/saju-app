// 관심 운세: 나이 경계와 순서, 저장 방식, 무작위 사주의 문장(금지 표현, 빈 값, 전문 용어, 근거)을 검사함
import assert from 'node:assert/strict'; import * as W from '../src/want.js'; import * as R from '../src/rules.js'; import * as C from '../src/core.js'; import { banned } from '../src/banned.js';
const Y = ['love', 'money', 'work', 'study', 'health'], A = ['money', 'health', 'year', 'invest', 'child'], eq = assert.deepEqual;
eq(W.ageOf([1987, 6, 15], [2027, 6, 14]), 39); eq(W.ageOf([1987, 6, 15], [2027, 6, 15]), 40);
eq(W.picked(39), Y); eq(W.picked(40), A); eq(W.picked(75, {}), A);
eq(W.picked(39, { child: true, year: true }), [...Y, 'child', 'year']); eq(W.picked(40, { work: true, health: false }), ['money', 'year', 'invest', 'child', 'work']);
eq(W.tidy(39, { money: true, invest: true, love: false, 없음: true }), { invest: true, love: false }); // 기본값과 같은 것은 저장하지 않음
eq(W.picked(40, { invest: true }), A); // 40세가 되면 기본 다섯 가지가 바뀜
const HARD = /억부|조후|용신|십신|일간|일지|월지|시지|시주|천간|(?<![가-힣])지지(?!기)|원국|대운|연운|일진|비견|겁재|식신|상관|편재|정재|편관|정관|편인|정인|비겁|식상|재성|관성|인성|격국|득령|신강|신약|[甲-龥]/;
const K = Object.keys(W.ITEMS), s = new Set, rnd = n => Math.random() * n | 0; let bad = 0;
if (process.argv[2]) { const P = ['庚午', '戊子', '丁巳', '丙午']; for (const a of [36, 12]) for (const w of W.compose(P, R.judge(P), K, a, { y: 2027, year: '丁未', luck: '辛卯', yearLuck: '辛卯' })) { console.log('## ' + w.title); for (const x of w.paras) console.log(`[${x.title}] ${x.text}  <${x.basis.join(' / ')}>`); } }
for (let i = 0; i < (+process.env.N || 20000); i++) {
  const y = rnd(60), m = rnd(12), d = rnd(60), h = rnd(12), G = C.G, Z = C.Z, P = [C.gz(y), G[((y % 5) * 2 + 2 + m) % 10] + Z[(m + 2) % 12], C.gz(d), rnd(10) ? G[((d % 5) * 2 + h) % 10] + Z[h] : null];
  const L = W.compose(P, R.judge(P), K, rnd(90), { y: 2027, year: rnd(20) ? C.gz(rnd(60)) : null, luck: rnd(8) ? C.gz(rnd(60)) : null, yearLuck: rnd(8) ? C.gz(rnd(60)) : null }); eq(L.map(w => w.k), K);
  for (const w of L) for (const x of w.paras) { s.add(w.k + x.text); const e = [...banned(x.text), /undefined|NaN|null|없음에/.test(x.text + x.basis) && '빈 값', HARD.test(w.title + x.title + x.text) && '전문 용어', !x.basis.length && '근거 없음', !/\.$/.test(x.text) && '끝 점', /\.\./.test(x.text) && '겹침'].filter(Boolean); if (e.length && bad++ < 8) console.log('!!', e, w.k, x); }
}
console.log('관심 운세 문장 종류', s.size, '문제', bad); if (bad) process.exit(1);
