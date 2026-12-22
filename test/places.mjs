import fs from 'node:fs'; import assert from 'node:assert'; import { findPlaces } from '../src/places.js';
const P = JSON.parse(fs.readFileSync('data/places.json')), f = q => findPlaces(q, P).map(([p]) => p[0] + ' ' + p[1]);
for (const [q, w] of [['서울 강남구 역삼동', '서울 강남구'], ['서울특별시 강남구 역삼동', '서울 강남구'], ['서울시강남구', '서울 강남구'], ['부산 중구 남포동', '부산 중구'], ['대전광역시 유성구 봉명동', '대전 유성구'], ['강릉시 교동', '강원 강릉시'], ['경기도 수원시 장안구 파장동', '경기 수원시 장안구'], ['충청남도 공주시', '충남 공주시'], ['유성구', '대전 유성구']]) assert.equal(f(q)[0], w, q + ' → ' + f(q));
assert(f('중구').length > 3); assert(f('서울').length > 20); assert.equal(f('없는곳').length, 0); assert(f('광주시').includes('경기 광주시'), '' + f('광주시'));
for (const [i, p] of P.entries()) assert(findPlaces(p[0] + ' ' + p[1], P).some(x => x[1] === i), p.join());
console.log('출생지 찾기 시험 통과');
