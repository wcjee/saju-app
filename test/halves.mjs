// 태어난 시의 앞·뒤 절반: 12시 × 앞뒤 × 일간 10의 모든 문장에서 금지 표현, 전문 용어, 빈 값, 시간 범위를 봄
import assert from 'node:assert'; import * as C from '../src/core.js'; import { halves, BOOK } from '../src/halves.js'; import { banned } from '../src/banned.js';
const HARD = /억부|조후|용신|십신|일간|일지|월지|시지|시주|천간|지지|원국|대운|연운|일진|비견|겁재|식신|상관|편재|정재|편관|정관|편인|정인|비겁|식상|재성|관성|인성|[甲-龥]/, S = new Set;
for (let n = 0; n < 12; n++) for (const m of [0, 25, 59, 60, 119]) for (const d of C.G) for (const late of [0, 30]) {
  const H = halves({ hour: '甲' + C.Z[n], in: m }, d, late); assert.equal(H.first, m < 60);
  for (const t of [BOOK, H.diff, H.you, H.self]) { S.add(t); assert(!banned(t).length && !HARD.test(t) && /[.]$/.test(t) && !/undefined|null|NaN|\.\./.test(t), t); }
}
const R = (z, m, l) => halves({ hour: '甲' + z, in: m }, '甲', l).range;
assert.deepEqual([R('子', 0, 0), R('子', 60, 0), R('子', 0, 30), R('子', 60, 30), R('丑', 0, 30), R('亥', 60, 0), R('亥', 60, 30), R('午', 0, 0)], ['23:00~00:00', '00:00~01:00', '23:30~00:30', '00:30~01:30', '01:30~02:30', '22:00~23:00', '22:30~23:30', '11:00~12:00']);
console.log('통과 앞·뒤 절반. 문장 종류', S.size);
