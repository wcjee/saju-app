// 판정 규칙(사주해석기준서 2612221635, 궁합기준서 초안 2612221646, 주역해석기준서 2612221615)
import { G, Z } from './core.js';
export const E = '목화토금수', EK = ['목', '화', '토', '금', '수'];
const HV = ['癸', '己癸辛', '甲丙戊', '乙', '戊乙癸', '丙庚戊', '丁己', '己丁乙', '庚壬戊', '辛', '戊辛丁', '壬甲'];
export const H = Object.fromEntries([...Z].map((z, i) => [z, HV[i]]));
export const el = g => Math.floor(G.indexOf(g) / 2);
export const elOf = c => G.includes(c) ? el(c) : el(H[c][0]);
const yy = g => G.indexOf(g) % 2;
const GOD = [['비견', '겁재'], ['식신', '상관'], ['편재', '정재'], ['편관', '정관'], ['편인', '정인']];
export const REL = ['비겁', '식상', '재성', '관성', '인성'];
export const rel = (d, g) => (el(g) - el(d) + 5) % 5;
export const god = (d, g) => GOD[rel(d, g)][yy(d) === yy(g) ? 0 : 1];
export const godZ = (d, z) => god(d, H[z][0]);
export const groupOf = n => REL[GOD.findIndex(p => p.includes(n))];

const LONG = ['亥', '寅', '寅巳午', '巳', '申'];
export function root(d, z) { // 2 무거운 뿌리, 1 가벼운 뿌리, 0 없음
  if (![...H[z]].some(x => rel(d, x) === 0)) return 0;
  return rel(d, H[z][0]) === 0 || LONG[el(d)].includes(z) ? 2 : 1;
}
export const GRADES = ['신약', '약간 약함', '약간 강함', '신강'];
export function judge(P) { // P: [연,월,일,시|null]
  const Q = P.filter(Boolean), n = Q.length, gan = Q.map(p => p[0]), ji = Q.map(p => p[1]), d = gan[2], mb = H[ji[1]][0];
  const help = g => [0, 4].includes(rel(d, g)), oj = ji.filter((_, i) => i !== 1);
  const a = help(mb), rs = oj.map(z => root(d, z)), main = rs.filter(x => x === 2).length, sub = rs.filter(x => x === 1).length;
  const b = main >= 1 || sub >= 2, chars = [...gan.filter((_, i) => i !== 2), ...oj.map(z => H[z][0])], k = chars.filter(help).length, c = k * 2 >= chars.length;
  const adj = k * 5 <= chars.length ? -1 : k * 5 >= chars.length * 4 ? 1 : 0, sum = a + b + c + adj, s = Math.min(3, Math.max(0, sum));
  const cnt = [0, 0, 0, 0, 0]; for (const x of [...chars, mb, mb]) cnt[rel(d, x)]++;
  let sp = null;
  if (n === 4) {
    if (!ji.some(z => root(d, z)) && ![...chars, mb].some(help)) sp = '종격 후보';
    else if (a && cnt[3] === 0 && cnt[0] + cnt[4] >= 6) sp = '전왕격 후보';
  }
  const D = el(d), top = ks => { const m = Math.max(...ks.map(x => cnt[x])); return ks.filter(x => cnt[x] === m); };
  const why = s >= 2 ? top([0, 4]) : top([1, 2, 3]);
  const ek = [...new Set(why.map(x => (s >= 2 ? { 0: 3, 4: 2 } : { 1: 4, 2: 0, 3: 4 })[x]))].sort();
  const m = ji[1], jo = '亥子丑'.includes(m) ? [1] : '巳午未'.includes(m) ? [4] : [];
  const eok = ek.map(x => (D + x) % 5);
  let cmp = '';
  if (jo.length) cmp = eok.some(x => jo.includes(x)) ? '일치' : eok.some(x => jo.some(y => (x + 2) % 5 === y || (y + 2) % 5 === x)) ? '상충' : '다름';
  return { d, n, a, b, c, main, sub, k, total: chars.length, adj, sum, s, grade: GRADES[s], sp, cnt, why, ek, eok, jo, cmp };
}
/** 고른 오행이 원국 어디에 있는지 */
export function where(P, e) {
  const nm = ['연', '월', '일', '시'], o = [];
  P.forEach((p, i) => { if (!p) return; if (el(p[0]) === e) o.push(`${nm[i]}간 ${p[0]}`); if (el(H[p[1]][0]) === e) o.push(`${nm[i]}지 ${p[1]}`); });
  if (o.length) return o.join(', ');
  P.forEach((p, i) => { if (p && [...H[p[1]]].slice(1).some(x => el(x) === e)) o.push(`${nm[i]}지 ${p[1]} 속`); });
  return o.length ? '지장간에만 있음(' + o.join(', ') + ')' : '원국에 없음';
}
const PAIR = { 정관: ['재성', '인성'], 편관: ['식상'], 편재: ['관성'], 정재: ['관성'], 정인: ['관성'], 편인: ['관성'], 식신: ['재성'], 상관: ['인성'] };
export function gyeok(P) {
  const Q = P.filter(Boolean), d = Q[2][0], hs = [...H[Q[1][1]]], out = Q.map(p => p[0]).filter((_, i) => i !== 2);
  let pick = out.includes(hs[0]) ? [hs[0]] : hs.slice(1).filter(x => out.includes(x));
  const shown = pick.length > 0; if (!shown) pick = [hs[0]];
  return pick.map(x => {
    const n = god(d, x), z = Q[1][1], same = rel(d, x) === 0;
    // 월지 본기로 정한 경우에만 건록·월겁·양인으로 나눔
    const name = same ? (n === '비견' ? '건록격' : yy(d) === 0 ? '양인격' : '월겁격') : n === '편관' ? '칠살격(편관격)' : ['정인', '편인'].includes(n) ? `인수격(${n})` : ['정재', '편재'].includes(n) ? `재격(${n})` : n + '격';
    return { stem: x, god: n, name, shown, way: same ? '월지 밖에서 찾음' : ['상관', '편관'].includes(n) ? '역용' : '순용', sang: same ? [] : PAIR[n].map(r => ({ rel: r, e: (el(d) + REL.indexOf(r)) % 5 })) };
  });
}
/** 운 간지를 용신 오행 하나와 대조 */
export const luckJudge = (p, y) => [p[0], H[p[1]][0]].map(x => { const f = el(x); return f === y || (f + 1) % 5 === y ? '도움' : (f + 2) % 5 === y ? '부담' : '중립'; });
export function luckTotal(p, J) {
  const r = [...J.eok.map(y => ['억부', y]), ...J.jo.map(y => ['조후', y])].map(([how, y]) => ({ how, y, v: luckJudge(p, y) }));
  const f = r.flatMap(x => x.v), h = f.includes('도움'), b = f.includes('부담');
  return { rows: r, total: h && !b ? '도움이 많은 시기' : b && !h ? '부담이 많은 시기' : '섞인 시기' };
}
// ---------- 합과 충 ----------
const key = (a, b) => [a, b].sort().join('');
const GH = new Set(['甲己', '乙庚', '丙辛', '丁壬', '戊癸'].map(s => key(...s))), YH = new Set(['子丑', '寅亥', '卯戌', '辰酉', '巳申', '午未'].map(s => key(...s)));
const SAM = [['申子辰', '子'], ['亥卯未', '卯'], ['寅午戌', '午'], ['巳酉丑', '酉']], BANG = ['寅卯辰', '巳午未', '申酉戌', '亥子丑'];
export const isGH = (a, b) => GH.has(key(a, b));
export const isCH = (a, b) => Math.abs(Z.indexOf(a) - Z.indexOf(b)) === 6;
export function ziRel(a, b) {
  if (a === b) return '같은 지지';
  if (YH.has(key(a, b))) return '육합';
  if (isCH(a, b)) return '충';
  return SAM.some(([s, w]) => s.includes(a) && s.includes(b) && (a === w || b === w)) ? '반합' : '';
}
const NM = ['연', '월', '일', '시'];
export function inner(P) { // 원국 안의 합·충
  const o = [], warn = []; const q = P.map((p, i) => p && [p[0], p[1], i]).filter(Boolean);
  for (let i = 0; i < q.length; i++) for (let j = i + 1; j < q.length; j++) {
    const [a, b] = [q[i], q[j]];
    if (isGH(a[0], b[0])) o.push(['천간합', `${NM[a[2]]}간 ${a[0]} · ${NM[b[2]]}간 ${b[0]}`]);
    const r = ziRel(a[1], b[1]); if (r === '육합' || r === '충') o.push([r, `${NM[a[2]]}지 ${a[1]} · ${NM[b[2]]}지 ${b[1]}`]);
    if (r === '충' && [a, b].some(x => x[2] === 1 || root(P[2][0], x[1]))) warn.push('충');
  }
  const zs = q.map(x => x[1]);
  for (const [s, nm] of [...SAM.map(x => [x[0], '삼합']), ...BANG.map(x => [x, '방합'])]) if ([...s].every(z => zs.includes(z))) { o.push([nm, [...s].join('·')]); if ([...s].some(z => z === P[1][1] || root(P[2][0], z))) warn.push(nm); }
  return { list: o, warn: [...new Set(warn)] };
}
export function against(P, p, name) { // 운과 원국
  const o = [];
  P.forEach((q, i) => { if (!q) return; if (isGH(q[0], p[0])) o.push(['천간합', `${NM[i]}간 ${q[0]} · ${name} ${p[0]}`]); const r = ziRel(q[1], p[1]); if (r === '육합' || r === '충') o.push([r, `${NM[i]}지 ${q[1]} · ${name} ${p[1]}`]); });
  return o;
}
export function power(P, r) { // 십신 묶음의 힘
  const d = P[2][0], gs = P.filter(Boolean), stem = gs.some((p, i) => i !== 2 && rel(d, p[0]) === r), main = gs.some(p => rel(d, H[p[1]][0]) === r), hid = gs.some(p => [...H[p[1]]].some(x => rel(d, x) === r));
  return stem && hid ? '뚜렷함' : stem || main ? '보통' : hid ? '잠재' : '드러나지 않음';
}
// ---------- 궁합 ----------
export function pairJudge(A, B) {
  const a = A[2][0], b = B[2][0], r = rel(a, b);
  const list = []; A.forEach((x, i) => x && B.forEach((y, j) => { if (!y) return; if (isGH(x[0], y[0])) list.push(['천간합', `${NM[i]}간 ${x[0]} · ${NM[j]}간 ${y[0]}`]); }));
  A.forEach((x, i) => x && B.forEach((y, j) => { if (!y) return; const t = ziRel(x[1], y[1]); if (['육합', '반합', '충'].includes(t)) list.push([t, `${NM[i]}지 ${x[1]} · ${NM[j]}지 ${y[1]}`]); }));
  const supply = (me, you) => {
    const c = [0, 0, 0, 0, 0]; you.forEach((p, i) => { if (!p) return; c[el(p[0])]++; c[el(H[p[1]][0])] += i === 1 ? 2 : 1; });
    const n = c.reduce((x, y) => x + y), J = judge(me);
    return [...[...J.eok].sort().map(y => ['억부', y]), ...J.jo.map(y => ['조후', y])].map(([how, y]) => ({ how, y, k: c[y], n, lv: c[y] * 3 >= n ? '많음' : c[y] ? '있음' : '없음' }));
  };
  return { gan: isGH(a, b) ? '천간합' : ['같은 오행', '상생', '상극', '상극', '상생'][r], a, b, r, ab: god(a, b), ba: god(b, a), ji: ziRel(A[2][1], B[2][1]) || '없음', s1: supply(A, B), s2: supply(B, A), list };
}
// ---------- 주역 ----------
export const TRI = { 乾: '111', 兌: '110', 離: '101', 震: '100', 巽: '011', 坎: '010', 艮: '001', 坤: '000' };
export const TRIK = { 乾: '건', 兌: '태', 離: '리', 震: '진', 巽: '손', 坎: '감', 艮: '간', 坤: '곤' };
export const triOf = b => Object.keys(TRI).find(k => TRI[k] === b);
export function castRead(v) { // 6~9 여섯 개 -> 본괘, 지괘, 변효, 읽을 구절. at: 0 괘사, 1~6 효사, 7 용구·용육
  const a = v.map(x => x % 2).join(''), mv = v.map((x, i) => x === 6 || x === 9 ? i : -1).filter(i => i >= 0), st = [0, 1, 2, 3, 4, 5].filter(i => !mv.includes(i));
  const b = [...a].map((c, i) => mv.includes(i) ? 1 - c : c).join(''), n = mv.length; let p;
  if (n === 0) p = [['본괘', 0]];
  else if (n <= 2) p = [...mv].reverse().map(i => ['본괘', i + 1]);
  else if (n === 3) p = mv[0] === 0 ? [['본괘', 0], ['지괘', 0]] : [['지괘', 0], ['본괘', 0]]; // 앞의 것이 중심
  else if (n <= 5) p = st.map(i => ['지괘', i + 1]);
  else p = a === '111111' || a === '000000' ? [['본괘', 7]] : [['지괘', 0]];
  return { a, b, mv: mv.map(i => i + 1), n, p };
}
const SN = Object.fromEntries([...G].map((g, i) => [g, [6, 2, 8, 7, 1, 9, 3, 4, 6, 2][i]]));
const ZN = Object.fromEntries([...Z].map((z, i) => [z, [[1, 6], [5, 10], [3, 8], [3, 8], [5, 10], [2, 7], [2, 7], [5, 10], [4, 9], [4, 9], [5, 10], [1, 6]][i]]));
const T8 = { 1: '坎', 2: '坤', 3: '震', 4: '巽', 6: '乾', 7: '兌', 8: '艮', 9: '離' };
export const yuan = y => ['상원', '중원', '하원'][Math.floor((((y - 1864) % 180) + 180) % 180 / 60)];
/** 하락이수. winter: 동지~하지 출생, oddMonth: 음력 홀수 달 */
export function heluo(P, male, y, winter, oddMonth) {
  const ns = [...P.map(p => SN[p[0]]), ...P.flatMap(p => ZN[p[1]])], sum = f => ns.filter(f).reduce((a, b) => a + b, 0);
  const t = sum(n => n % 2), d = sum(n => n % 2 === 0), yang = G.indexOf(P[0][0]) % 2 === 0, u = yuan(y);
  const dig = (n, b) => { while (n > b) n -= b; return [n, n % 10 === 0 ? n / 10 : n % 10]; };
  const lodge = () => (({ 상원: '艮坤', 하원: '離兌' })[u] || (yang ? '艮坤' : '坤艮'))[male ? 0 : 1];
  const [t1, tn] = dig(t, 25), [d1, dn] = dig(d, 30), tt = tn === 5 ? lodge() : T8[tn], dd = dn === 5 ? lodge() : T8[dn];
  const [up, lo] = male === yang ? [tt, dd] : [dd, tt], h = TRI[lo] + TRI[up], k = Z.indexOf(P[3][1]), day = k < 6, i = k % 6;
  const same = [0, 1, 2, 3, 4, 5].filter(j => (h[j] === '1') === day), oth = [0, 1, 2, 3, 4, 5].filter(j => !same.includes(j));
  let pos, special = '';
  if (h === '111111' || h === '000000') {
    const rev = (h === '111111' && !male && winter) || (h === '000000' && male && !winter);
    pos = (rev ? [5, 4, 3, 5, 4, 3, 2, 1, 0, 2, 1, 0] : [0, 1, 2, 0, 1, 2, 3, 4, 5, 3, 4, 5])[k]; special = '건괘·곤괘 특례';
  } else pos = [...(same.length <= 3 ? [...same, ...same] : same), ...oth][i];
  const f = h.slice(0, pos) + (1 - h[pos]) + h.slice(pos + 1);
  const no = ['010010', '100010', '001010'].includes(h) && ((pos === 4 && !oddMonth) || (pos === 5 && oddMonth));
  if (no) special = '감·둔·건(蹇)괘 특례';
  const h2 = no ? f : f.slice(3) + f.slice(0, 3), pos2 = no ? pos : (pos + 3) % 6, run = []; let age = 1;
  for (const [nm, x, s] of [['선천', h, pos], ['후천', h2, pos2]]) for (let q = 0; q < 6; q++) { const j = (s + q) % 6, l = x[j] === '1' ? 9 : 6; run.push({ nm, line: j + 1, from: age, to: age + l - 1 }); age += l; }
  return { t, d, t1, d1, tn, dn, tt, dd, yang, u, h, pos: pos + 1, h2, pos2: pos2 + 1, run, special, five: tn === 5 || dn === 5, up, lo, hour: P[3][1], day };
}
