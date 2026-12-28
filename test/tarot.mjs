// 타로: 카드 자료, 섞기의 치우침, 무작위 펼침의 문장(금지 표현, 빈 값, 근거), 묻지 않는 질문을 검사함
import assert from 'node:assert/strict'; import fs from 'node:fs'; import * as X from '../src/tarot.js'; import { banned } from '../src/banned.js'; import { KINDS } from '../src/ask.js'; import { LINK } from '../src/tarotlink.js';
const C = X.CARDS; assert.equal(C.length, 78); assert.equal(C.filter(c => c.major).length, 22); for (const s of ['지팡이', '컵', '검', '동전']) assert.equal(C.filter(c => c.suit === s).length, 14);
for (const c of C) { assert.equal(c.cols, 16, c.name); assert.match(c.tone, /^[+0-]{2}$/); assert(fs.existsSync(`public/tarot/${c.img}.webp`), c.img); if (!c.major) assert(c.name.startsWith(c.suit)); for (const k of ['up', 'rev', 'do', 'rdo', 'work', 'people', 'money', 'rwork', 'rpeople', 'rmoney']) assert(/[가-힣]\.$/.test(c[k]), c.name + k); }
for (const k of ['name', 'img', 'key', 'up', 'rev', 'do', 'work', 'people', 'money', 'rwork', 'rpeople', 'rmoney']) assert.equal(new Set(C.map(c => c[k])).size, 78, k + ' 겹침');
// 섞기: 78장이 한 번씩, 자리마다 고르게, 바로와 거꾸로가 반반
const N = 40000, at = Array(78).fill(0), first = Array(78).fill(0); let rv = 0;
for (let i = 0; i < N; i++) { const d = X.shuffle(); if (i < 200) assert.equal(new Set(d.map(x => x[0])).size, 78); at[d.findIndex(x => x[0] === 13)]++; first[d[0][0]]++; rv += d[0][1]; }
const chi = a => a.reduce((s, v) => s + (v - N / 78) ** 2 / (N / 78), 0); assert(chi(at) < 135 && chi(first) < 135, `치우침 ${chi(at)} ${chi(first)}`); assert(Math.abs(rv / N - .5) < .015);
assert(X.shuffle(false).every(x => x[1] === 0));
{ let k = 0; const seq = [2 ** 32 - 1, 77]; assert.equal(X.pickInt(78, () => seq[k++]), 77); assert.equal(k, 2); } // 치우침을 만드는 값은 버림
let bad = 0; const s = new Set, T = new Set;
for (const spread in X.SPREADS) { assert.equal(X.size(spread), X.SPREADS[spread].pos.length); for (let i = 0; i < 5000; i++) {
  const rec = { spread, field: X.FIELDS[i % 4], cards: X.shuffle(i % 3 > 0).slice(0, X.size(spread)), a: i % 2 ? '가 길' : '', b: '', rv: true, kind: i % 6 ? KINDS[i % 6 - 1] : undefined }; if (i % 4 === 1) rec.add = { at: i % X.size(spread), card: X.rest(rec)[0] }; const R = X.read(rec), all = [[R.sum.text, R.sum.basis], ...R.cards.flatMap(x => [[x.see, x.basis], [x.text, x.basis], ...x.extra.map(e => [e[1], x.basis])]), ...[...R.pairs, ...R.link].map(t => [t.text, t.basis]), ...(R.more ? [[R.more.text, R.more.basis], [R.more.link, R.more.basis]] : []), ...R.together.map(t => (T.add(t.title), [t.title + ' ' + t.text, t.basis])), ...R.todo.map(t => [t.text, [t.basis]])];
  assert.equal(R.cards.length, X.size(spread)); assert.equal(R.link.length > 0, !!rec.kind); if (R.more) assert(!rec.cards.some(c => c[0] === rec.add.card[0]));
  for (const x of R.cards) for (const [f, t] of x.extra) assert.equal(t, x.c[(x.r ? 'r' : '') + { '일·배움': 'work', '사람 사이': 'people', '살림·돈': 'money' }[f]]); assert(!JSON.stringify(X.pack(rec)).includes('가 길'));
  for (const [t, b] of all) { s.add(t); const e = [...banned(t), /undefined|NaN|null/.test(t + b) && '빈 값', !b.length && '근거 없음', !/\.$/.test(t) && '끝 점', /\.\./.test(t) && '겹침'].filter(Boolean); if (e.length && bad++ < 8) console.log('!!', e, t); }
} }
// 자리의 말: 모든 카드가 바로·거꾸로 모두 자리의 역할에 맞게 바뀜
for (const c of C) for (const k of ['up', 'rev']) for (const r of ['past', 'next', 'me', 'around', 'other', 'between', 'road']) assert.notEqual(X.fit(c[k], r), c[k], c.name + k + r);
// 문장이 겹쳐 쓰이지 않음, 드문 신호만 알림
{ const all = Object.values(LINK).flatMap(o => Object.values(o)); assert.equal(all.length, 50); assert.equal(new Set(all).size, 50); assert(all.every(t => t.split('~').length === 2)); }
{ let n = 0; for (let i = 0; i < 4000; i++) n += X.together(X.shuffle().slice(0, 3).map(X.cardOf), 'three').some(t => t.title === '안으로 살필 때'); assert(n < 4000 * .16, '거꾸로 신호가 너무 잦음 ' + n); }
console.log('타로 문장 종류', s.size, '함께 보기', [...T].join(', '), '문제', bad); if (bad) process.exit(1);
if (process.argv[2]) for (const p of ['three', 'ten']) { const R = X.read({ spread: p, field: '일·배움', cards: X.shuffle().slice(0, X.size(p)) }); console.log(R.sum.text); for (const x of R.cards) console.log(`[${x.pos}] ${x.c.name} ${x.side} — ${x.see} / ${x.text} / ${x.extra.map(e => e[1])}`); console.log(R.together, R.todo); }
