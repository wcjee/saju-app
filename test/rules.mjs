// 해석·궁합·주역 기준서의 검산 프로그램(파이썬)과 앱 규칙을 대조함
import fs from 'node:fs'; import * as R from '../src/rules.js';
const [o, C] = JSON.parse(fs.readFileSync('/tmp/ref.json')); let bad = 0; const J = JSON.stringify, b2 = x => x ? 1 : 0;
for (const x of o) {
  const [P, gr, sp, e, jo, f, cnt, gy, Q, U, H] = x, r = R.judge(P), u = R.pairJudge(P, Q), s = a => a.map(t => [t.how, R.E[t.y], t.k, t.n, t.lv]);
  const mine = [r.grade, r.sp, [...r.eok].sort(), r.jo, [r.a, r.b, r.c].map(b2).concat(r.adj), r.cnt, R.gyeok(P).map(g => g.god), [u.gan, u.ab, u.ba, u.ji, s(u.s1), s(u.s2), u.list.length]];
  const want = [gr, sp, e, jo, f.map(Number), cnt, gy, U];
  if (H) { const h = R.heluo(P, H[0], H[1], H[2], H[3]); mine.push([h.t, h.d, h.h, h.pos, h.h2, h.pos2, h.run.map(q => [q.nm, q.line, q.from, q.to])]); want.push(H.slice(4)); }
  if (J(mine) !== J(want) && bad++ < 3) console.log(J(P), '\n', J(mine), '\n', J(want));
}
for (const [v, a, b, mv, p] of C) { const r = R.castRead(v), q = p.map(([w, k]) => [w, k === '괘사' ? 0 : typeof k === 'string' ? 7 : k]); const srt = z => J([...z].sort()); if (r.a !== a || r.b !== b || J(r.mv) !== J(mv) || (r.n === 3 ? srt(r.p) !== srt(q) : J(r.p) !== J(q))) bad++ < 3 && console.log(v, r, p); }
console.log(`규칙 대조 ${o.length + C.length}건 중 불일치 ${bad}`); process.exitCode = bad ? 1 : 0;
