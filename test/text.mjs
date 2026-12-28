// 무작위 사주의 풀이 문장: 금지 표현, 빈 값, 본문에 남은 전문 용어, 근거 표시를 검사함
import * as T from '../src/text.js'; import * as R from '../src/rules.js'; import * as C from '../src/core.js'; import * as M from '../src/more.js'; import { banned } from '../src/banned.js';
const show = L => { for (const x of L) { console.log(`[${x.title}] ${x.text}  <${x.basis.join(' / ')}>`); for (const [t, v] of x.more || []) console.log(`    - ${t}: ${v}`); } };
if (process.argv[2]) { const P = ['庚午', '戊子', '丁巳', '丙午'], Q = ['庚午', '癸未', '辛巳', '丙申'], J = R.judge(P); show(T.reading(P, J)); console.log('--대운'); show(T.luckText(P, J, '辛卯').paras); console.log('--연운'); show(T.yearText(P, J, '丁未', '辛卯', { ym: '2027-03', gz: '壬辰' }).paras); console.log('--오늘'); show(T.dayText(P, J, '丁亥').paras); console.log('--관계'); for (const k of T.KINDS) { console.log(k); show(T.pairText(R.pairJudge(P, Q), k, '가상 갑', '가상 을')); } }
const HARD = /억부|조후|용신|십신|일간|일지|월지|시지|시주|천간|(?<![가-힣])지지|원국|대운|연운|일진|비견|겁재|식신|상관|편재|정재|편관|정관|편인|정인|비겁|식상|재성|관성|인성|격국|득령|신강|신약|[甲-龥]/;
const NEEDS = /^(한마디|성격과|힘을 쓰는|도움이 되는 일|잘 맞는|가까운|일의 마무리|자기 생각|표현과|살림과|책임과|배움과|어떤|나에게|해 보면|조심하면|두 사람은|서로에게)/, s = new Set; let bad = 0; const N = +process.env.N || 20000, rnd = n => Math.random() * n | 0;
for (let i = 0; i < N; i++) {
  const y = rnd(60), m = rnd(12), d = rnd(60), h = rnd(12), G = C.G, Z = C.Z, P = [C.gz(y), G[((y % 5) * 2 + 2 + m) % 10] + Z[(m + 2) % 12], C.gz(d), rnd(10) ? G[((d % 5) * 2 + h) % 10] + Z[h] : null], J = R.judge(P), p = C.gz(rnd(60));
  for (const x of [{ title: '한마디로 보면', text: T.EASY[J.grade][0] + '.', basis: ['강약'], more: M.grade(P, J) }, ...T.reading(P, J), ...T.luckText(P, J, p).paras, ...T.yearText(P, J, p, C.gz(i), i % 3 ? null : { ym: '2030-01', gz: C.gz(i + 1) }).paras, ...T.dayText(P, J, p).paras, ...T.pairText(R.pairJudge(P, [C.gz(d), C.gz(y), C.gz(m * 5), null]), T.KINDS[i % 5])]) {
    for (const [t, v] of x.more || []) { s.add(t + v); const e = [...banned(v), /undefined|NaN|null/.test(t + v) && '빈 값', HARD.test(t + v) && '전문 용어', !/[.]$/.test(v) && '끝 점', /\.\./.test(v) && '겹침'].filter(Boolean); if (e.length && bad++ < 8) console.log('!! 자세히', e, x.title, t, v); }
    if (!x.more && NEEDS.test(x.title) && bad++ < 8) console.log('!! 자세히 없음', x.title);
    s.add(x.title + x.text); const e = [...banned(x.text), /undefined|NaN|null/.test(x.text + x.basis) && '빈 값', HARD.test(x.title + x.text) && '전문 용어', !x.basis.length && '근거 없음', !/[.]$/.test(x.text) && '끝 점', /\.\.|편으로 봅니다\. 편으로/.test(x.text) && '겹침'].filter(Boolean); if (e.length && bad++ < 8) console.log('!!', e, x);
  }
}
console.log('문장 종류', s.size, '문제', bad); if (bad) process.exit(1);
