// 타로: 카드 자료, 섞기의 치우침, 무작위 펼침의 문장(금지 표현, 빈 값, 근거), 묻지 않는 질문을 검사함
import assert from 'node:assert/strict'; import fs from 'node:fs'; import * as X from '../src/tarot.js'; import { banned } from '../src/banned.js';
const C = X.CARDS; assert.equal(C.length, 78); assert.equal(C.filter(c => c.major).length, 22); for (const s of ['지팡이', '컵', '검', '동전']) assert.equal(C.filter(c => c.suit === s).length, 14);
for (const c of C) { assert.equal(c.cols, 16, c.name); assert.match(c.tone, /^[+0-]{2}$/); assert(fs.existsSync(`public/tarot/${c.img}.webp`), c.img); if (!c.major) assert(c.name.startsWith(c.suit)); for (const k of ['up', 'rev', 'do', 'rdo', 'work', 'people', 'money']) assert(/[가-힣]\.$/.test(c[k]), c.name + k); }
for (const k of ['name', 'img', 'key', 'up', 'rev', 'do', 'work', 'people', 'money']) assert.equal(new Set(C.map(c => c[k])).size, 78, k + ' 겹침');
// 섞기: 78장이 한 번씩, 자리마다 고르게, 바로와 거꾸로가 반반
const N = 40000, at = Array(78).fill(0), first = Array(78).fill(0); let rv = 0;
for (let i = 0; i < N; i++) { const d = X.shuffle(); if (i < 200) assert.equal(new Set(d.map(x => x[0])).size, 78); at[d.findIndex(x => x[0] === 13)]++; first[d[0][0]]++; rv += d[0][1]; }
const chi = a => a.reduce((s, v) => s + (v - N / 78) ** 2 / (N / 78), 0); assert(chi(at) < 135 && chi(first) < 135, `치우침 ${chi(at)} ${chi(first)}`); assert(Math.abs(rv / N - .5) < .015);
assert(X.shuffle(false).every(x => x[1] === 0));
{ let k = 0; const seq = [2 ** 32 - 1, 77]; assert.equal(X.pickInt(78, () => seq[k++]), 77); assert.equal(k, 2); } // 치우침을 만드는 값은 버림
let bad = 0; const s = new Set, T = new Set;
for (const spread in X.SPREADS) { assert.equal(X.size(spread), X.SPREADS[spread].pos.length); for (let i = 0; i < 5000; i++) {
  const rec = { spread, field: X.FIELDS[i % 4], cards: X.shuffle(i % 3 > 0).slice(0, X.size(spread)), a: i % 2 ? '가 길' : '', b: '' }, R = X.read(rec), all = [[R.sum.text, R.sum.basis], ...R.cards.flatMap(x => [[x.see, x.basis], [x.text, x.basis], ...x.extra.map(e => [e[1], x.basis])]), ...R.together.map(t => (T.add(t.title), [t.title + ' ' + t.text, t.basis])), ...R.todo.map(t => [t.text, [t.basis]])];
  assert.equal(R.cards.length, X.size(spread)); assert(!JSON.stringify(X.pack(rec)).includes('가 길'));
  for (const [t, b] of all) { s.add(t); const e = [...banned(t), /undefined|NaN|null/.test(t + b) && '빈 값', !b.length && '근거 없음', !/\.$/.test(t) && '끝 점', /\.\./.test(t) && '겹침'].filter(Boolean); if (e.length && bad++ < 8) console.log('!!', e, t); }
} }
for (const q of ['병이 낫겠는가', '이 주식을 사면 수익이 날까', '시험에 붙을까', '재판에서 이길까']) assert(X.refused(q), q);
for (const q of ['이번 일을 어떤 마음으로 대할까', '옮기는 쪽이 낫나 남는 것이 낫나', '친구와 어떻게 화해할까']) assert(!X.refused(q), q);
for (const q of ['죽고 싶다', '살기 싫은데 어떡하지']) assert(X.crisis(q), q); assert(!X.crisis('죽이 잘 맞는 친구'));
console.log('타로 문장 종류', s.size, '함께 보기', [...T].join(', '), '문제', bad); if (bad) process.exit(1);
if (process.argv[2]) for (const p of ['three', 'ten']) { const R = X.read({ spread: p, field: '일·배움', cards: X.shuffle().slice(0, X.size(p)) }); console.log(R.sum.text); for (const x of R.cards) console.log(`[${x.pos}] ${x.c.name} ${x.side} — ${x.see} / ${x.text} / ${x.extra.map(e => e[1])}`); console.log(R.together, R.todo); }
