// 이름 찾기: 한글을 조합하는 순서대로 넣어도 찾는 이름이 끊기지 않는지. 이름은 모두 가상임
import assert from 'node:assert'; import { findName } from '../src/find.js';
const P = ['가나다', '김가상', '박가온', '이관우', '최길동', 'Hong Test'].map(name => ({ name })), f = q => findName(P, q).map(p => p.name).join();
assert.equal(f(''), ''); assert.equal(f('  '), '');
for (const q of ['ㄱ', '기', '김', '김ㄱ', '김가', '김갓', '김가사', '김가상']) assert(f(q).split(',').includes('김가상'), q);
for (const q of ['ㅇ', '이', '익', '이고', '이과', '이관', '이관ㅇ', '이관우']) assert(f(q).split(',').includes('이관우'), q);
assert.equal(f('가'), '가나다,김가상,박가온'); assert.equal(f('김가상'), '김가상'); assert.equal(f('기상'), ''); assert.equal(f('김나'), '');
assert.equal(f('ㄱㄷ'), '최길동'); assert.equal(f('길동'), '최길동'); assert.equal(f('김 가상'), '김가상'); assert.equal(f('hong'), 'Hong Test'); assert.equal(f('가상'.normalize('NFD')), '김가상');
console.log('통과 이름 찾기');
