// 사주, 관상, 손금을 하나의 이야기로 엮음(총괄풀이기준서). 화면을 모르며 읽을 글의 목록만 만듦. 점수나 등급은 만들지 않음
import * as R from './rules.js';
import * as T from './text.js';
import * as X from './totaltext.js';
import { FORM, TOPIC, TRAIT, SELF } from './facetext.js';
import { hits, WHEN, J, join } from './faceread.js';
import { clean, read, label, NAME as PN } from './palm.js';
export const STD = '2612231523', END = X.END;

const { EN } = X, G = X.GRAIN, uniq = L => [...new Set(L)];
const season = z => ({ 寅: '봄', 卯: '봄', 辰: '봄', 巳: '여름', 午: '여름', 未: '여름', 申: '가을', 酉: '가을', 戌: '가을' })[z] || '겨울';
/** 결을 모음: { 결: { v 무게, why 까닭 목록 } }. 앞에 적은 결이 조금 더 무거움 */
const gather = L => { const o = {}; for (const { t, why, w = 1 } of L) t.forEach((k, i) => { const x = o[k] ||= { v: 0, why: [] }; x.v += w - i * .1; if (!x.why.includes(why)) x.why.push(why); }); return o; };
const rank = o => Object.keys(o).sort((a, b) => o[b].v - o[a].v);

/** 사주에서 읽는 결: 태어난 달, 태어난 날, 가장 많은 기운 */
export function sajuGrain(P, J0) {
  const m = R.godZ(J0.d, P[1][1]), d = R.godZ(J0.d, P[2][1]), top = J0.cnt.indexOf(Math.max(...J0.cnt)), [tt, tw] = X.TOPT[top];
  return gather([{ t: X.GODT[m][0], why: `태어난 달에 놓인 ${X.GODT[m][1]}` }, { t: X.GODT[d][0], why: `태어난 날에 놓인 ${X.GODT[d][1]}` }, { t: [tt], why: `여덟 글자에 가장 많은 ${tw}`.replace('여덟', P[3] ? '여덟' : '여섯') }]);
}
const faceGrain = H => gather(H.map(h => ({ t: h.tr, why: h.n })));
/** 두 손을 모두 보관했으면 함께 읽음. 옛 책의 뜻이 있는 모양만 남김 */
export function palmHits(palms) {
  const o = [];
  for (const p of palms) { const s = clean(p.shape), Q = read(s); for (const [k, m] of Object.entries(X.PALM)) if (m[s[k]]) { const e = o.find(x => x.k === k && x.v === s[k]); if (e) e.hands.push(p.hand); else o.push({ k, v: s[k], ...m[s[k]], hands: [p.hand], ...Q.find(x => x.k === k) }); } }
  return o;
}
const hand = h => h.hands.length > 1 ? '두 손' : h.hands[0] === 'left' ? '왼손' : '오른손';

/** x: { P 네 기둥, face 관상에서 고른 모양|null, palms [{hand, shape}], now { luck 지금 대운 간지, yearLuck 그 해 입춘의 대운 간지, next 다음 대운 {gz, ym}, year 올해 간지, y 올해, age 세는나이 } }
 *  돌려주는 값은 관상 종합 풀이와 같은 꼴이며, {c: [...]}는 근거로 적는 전문 용어임 */
export function compose({ P, face, palms = [], now = {} }) {
  const J0 = R.judge(P), d = J0.d, me = R.el(d), gan = X.GAN[d], V = X.VIRTUE[me], F = face && FORM[face.form], fe = F ? X.FE[face.form] : -1, H = face ? hits(face) : [], hs = palmHits(palms);
  const S = [], add = (t, s, L, fold) => { L = L.filter(Boolean); if (L.length) S.push({ t, s, L, fold }); };
  const A = sajuGrain(P, J0), B = faceGrain(H), C = gather(hs.map(h => ({ t: h.t, why: h.w })));
  const g = i => P[i] && R.godZ(d, P[i][1]), grp = i => R.REL.indexOf(R.groupOf(g(i))), who = [F && '얼굴', hs.length && '손'].filter(Boolean);
  // 여러 곳이 함께 가리키는 결
  const src = k => [A[k] && ['사주', A[k]], B[k] && ['얼굴', B[k]], C[k] && ['손', C[k]]].filter(Boolean), all = uniq([...rank(A), ...rank(B), ...rank(C)]);
  const both = all.filter(k => src(k).length > 1).sort((a, b) => src(b).length - src(a).length || src(b).reduce((s, x) => s + x[1].v, 0) - src(a).reduce((s, x) => s + x[1].v, 0)).slice(0, 3);
  const words = uniq([V.word, ...(F ? [F.word] : []), ...(both.length ? both : rank(A))]).slice(0, F ? 5 : 3), rel = F ? (fe - me + 5) % 5 : -1;
  const whyOf = k => src(k).map(([n, x]) => `${n}에서는 ${J(join(x.why.slice(0, 2)), '이', '가')}`).join(', ');

  add('한마디로 보면', '', [
    { h: F ? `${gan.who}의 마음을 ${F.who}의 얼굴에 담은 사람으로 읽습니다.` : `${gan.who}의 마음으로 태어난 사람으로 읽습니다.`, big: true },
    { h: `먼저 풍경을 그려 봅니다. ${X.SEASON[season(P[1][1])]} ${gan.scene}. 여기까지가 태어난 날과 달이 그린 그림입니다.${F ? ` 그 곁에 얼굴이 그림을 하나 더합니다. ${F.who}입니다. ${X.PAIR[[me, fe].sort().join('')]}` : ''}${hs.length ? ` 그리고 손에는 ${J(join(hs.slice(0, 3).map(h => h.w)), '이', '가')} 놓여 있습니다. 앞의 풍경 속을 걸어가는 사람의 발자국으로 읽습니다.` : ''}` },
    { h: `이 글을 끝까지 꿰는 말은 ${words.map(w => `"${w}"`).join(', ')}입니다. ${both.length ? `그 가운데 ${both.map(k => `"${k}"`).join(', ')}${J(both.at(-1), '은', '는').slice(both.at(-1).length)} ${both.some(k => src(k).length > 2) ? '사주와 얼굴과 손' : '서로 다른 두 곳'}에서 같이 나온 말이라 더 눈여겨보았습니다.` : who.length ? '풀이마다 다른 말을 하고 있어, 서로를 채워 주는 쪽으로 읽었습니다.' : ''}` },
    { h: '운명이라는 말은 이미 적혀 있는 결말이 아니라, 어떤 씨앗을 받아 어떤 땅에 서 있는가로 새깁니다. 씨앗과 땅은 받은 것이지만 무엇을 심고 어떻게 가꿀지는 본인의 몫입니다.' },
    { c: [`일간 ${d} ${R.EK[me]}`, `월지 ${P[1][1]}`, F && `얼굴형 ${F.el}`].filter(Boolean) }]);

  add('타고난 바탕', '태어난 날의 글자', [gan.q, { h: gan.h }, { l: '생활에서는', h: gan.life }, { t: `${EN[me]}의 덕, ${V.word}` }, X.OPEN, V.q,
    { h: `옛 사주 책은 다섯 기운에 마음의 덕을 하나씩 짝지었습니다. ${EN[me]}에는 ${J(V.word, '을', '를')} 맡겼습니다. ${T.EASY[J0.grade][1]}.` }, V.be, { c: [`일간 ${d}`, `강약 ${J0.grade}`] }]);

  if (F) {
    const q = rel === 1 ? F.help[1] : rel === 4 ? FORM[Object.keys(X.FE).find(k => X.FE[k] === me)].help[1] : rel === 2 ? [X.SHAPE[fe]] : rel === 3 ? [X.SHAPE[me]] : [];
    add('마음과 얼굴이 만나는 자리', X.BOND[rel][0], [{ h: `${rel ? `사주의 바탕은 ${EN[me]}이고, 얼굴의 바탕은 ${F.el}입니다` : `사주의 바탕도 얼굴의 바탕도 ${F.el}입니다`}. 옛 사주 책과 옛 관상 책은 같은 다섯 기운으로 사람을 읽었습니다. 사주 책인 삼명통회는 여덟 글자를 풀면서 그 사람의 얼굴 모습까지 함께 적어 두었습니다. 그래서 두 풀이는 한 자리에서 만날 수 있습니다.` },
      V.look, { h: `사주 책이 ${EN[me]}의 사람에게서 그린 것은 ${V.lt}입니다. ${rel ? `지금 이 얼굴은 ${F.el}의 얼굴이라 그 그림과는 다릅니다. 다르다고 해서 어느 한쪽이 틀린 것은 아닙니다. 두 기운이 한 사람 안에서 어떤 사이인지를 읽습니다.` : `관상 책이 읽은 이 얼굴의 기운도 ${F.el}이니, 두 책이 같은 기운을 가리킨 셈입니다.`}` },
      { t: X.BOND[rel][0] }, ...q, { h: X.BOND[rel][1] }, { h: `${rel ? `${J(V.word, '과', '와')} ${J(F.word, '이', '가')} 한 사람 안에 함께 있습니다. ${J(F.word, '은', '는')} ${F.mean}입니다. 속에는 ${J(V.word, '을', '를')} 두고, 사람을 만나는 자리에서는 ${F.word}${F.word === '믿음' || F.word === '어짊' || F.word === '의로움' ? '으로' : '로'} 드러나는 모습으로 이어 읽습니다.` : `${F.word}, 이 한 낱말이 안팎에 겹쳐 있습니다. ${J(F.word, '은', '는')} ${F.mean}입니다.`}` }, { l: '해 볼 만한 것', h: X.BOND[rel][2] },
      { c: [`일간 ${R.EK[me]}`, `얼굴형 ${R.EK[fe]}`, rel === 0 ? '같은 오행' : rel === 1 ? `${R.EK[me]}생${R.EK[fe]}` : rel === 4 ? `${R.EK[fe]}생${R.EK[me]}` : rel === 2 ? `${R.EK[me]}극${R.EK[fe]}` : `${R.EK[fe]}극${R.EK[me]}`] }]);
  }

  if (both.length) add('여러 곳이 함께 가리키는 것', '', [{ h: '서로 다른 길로 읽었는데 같은 말이 나온 것들입니다. 사주는 태어난 때를, 관상은 얼굴의 모양을, 손금은 손의 선을 보았습니다. 같은 말이 나왔다고 해서 사실로 밝혀진 것은 아니며, 이 글을 읽을 때 중심에 둘 말이라는 뜻입니다.' },
    ...both.flatMap(k => [{ t: k }, { h: `${J(k, '은', '는')} ${TRAIT[k]}입니다. ${whyOf(k)} 이 결을 가리킵니다.` }, { h: G[k].one }])]);
  if (F || H.length) {
    const inn = rank(A).filter(k => !B[k] && !C[k])[0], out = rank(B).filter(k => !A[k] && !C[k])[0], L = [];
    if (inn) L.push({ t: `사주에만 보이는 ${inn}` }, { h: `${J(A[inn].why[0], '은', '는')} ${J(inn, '을', '를')} 말하지만 얼굴에서는 같은 말을 찾지 못했습니다. ${G[inn].inn}` });
    if (out) L.push({ t: `얼굴에만 보이는 ${out}` }, { h: `${J(join(B[out].why.slice(0, 2)), '은', '는')} ${J(out, '을', '를')} 말하지만 사주에서는 같은 말이 앞에 나오지 않았습니다. ${G[out].out}` });
    if (L.length) add('서로 다르게 말하는 것', '속과 겉의 사이', [{ h: '두 풀이가 다를 때는 어느 쪽이 맞는지 정하지 않습니다. 사주는 속에 품은 것으로, 얼굴은 사람들이 먼저 보는 것으로 나누어 읽습니다. 이렇게 나누는 것은 옛 책의 말이 아니라 이 앱이 정한 읽는 법입니다.' }, ...L]);
  }

  // 힘이 되는 기운
  const els = uniq([...J0.eok, ...J0.jo]), way = e => J0.eok.includes(e) && J0.jo.includes(e) ? '타고난 힘의 세기로 보아도 태어난 계절로 보아도' : J0.eok.includes(e) ? '타고난 힘의 세기로 보면' : '태어난 계절로 보면';
  add('힘이 되는 기운', els.map(e => EN[e]).join(', '), [{ h: `사주에서는 균형을 잡아 주는 기운을 따로 찾습니다. ${els.length > 1 ? '보는 방법에 따라 답이 나뉘므로 하나로 정하지 않고 나란히 적습니다.' : '한 가지 기운이 나왔습니다.'}` },
    ...els.flatMap((e, n) => { const own = H.filter(h => h.el === EN[e]).map(h => h.n), f = fe === e; return [{ t: `${EN[e]}의 기운` }, { h: `${way(e)} ${EN[e]}의 기운이 힘이 되는 것으로 봅니다. ${!face ? '' : f || own.length ? `얼굴을 보면 ${f ? `바탕이 바로 ${EN[e]}입니다.` : ''}${own.length ? `${f ? ' ' : ''}${J(join(own.slice(0, 3)), '이', '가')} ${f ? '여기에 더해 ' : ''}${EN[e]}의 모양입니다.` : ''} ${n ? '이 기운도 얼굴에서 짝을 찾은 셈입니다.' : '사주가 반기는 기운이 이미 얼굴에 놓여 있는 풍경입니다. 거울을 볼 때마다 떠올릴 수 있는 든든한 짝으로 읽습니다.'}` : `얼굴에서는 ${n ? `${EN[e]}의` : '이 기운의'} 모양을 따로 찾지 못했습니다. ${n ? '이 기운도 생활에서 채우는 쪽으로 읽습니다.' : '모자란다는 뜻이 아니라, 얼굴보다 생활에서 채우는 기운으로 읽습니다.'}`}`.trim() }, { l: '생활에서는', h: X.BRING[e] }]; }),
    { c: [...J0.eok.map((e, i) => `억부 ${R.EK[e]}(${R.REL[J0.ek[i]]})`), ...J0.jo.map(e => `조후 ${R.EK[e]}`), ...(J0.sp ? [J0.sp] : [])] }, J0.sp && { h: '드문 구성의 사주라 가장 센 기운을 그대로 따라가는 편이 낫다고 보는 견해도 있습니다. 그렇게 보면 힘이 되는 기운이 달라지므로 하나로 정하지 않습니다.' }]);

  // 삶의 여섯 분야
  const gy = R.gyeok(P), lv = r => R.power(P, r), strong = r => ['뚜렷함', '보통'].includes(lv(r)), rx = { speak: 1, living: 2, work: 3, learn: 4 };
  const SAJU = {
    mind: [`${J(V.word, '을', '를')} 바탕에 두고, ${T.LV[lv(0)][0]}.`, [`비겁 ${lv(0)}`]], learn: [`${T.LV[lv(4)][4]}.`, [`인성 ${lv(4)}`]],
    work: [`${uniq(gy.map(q => T.ROLE[q.god])).join(', 또는 ')}이 잘 맞는 편으로 봅니다. ${T.LV[lv(3)][3]}.`, [...gy.map(q => q.name), `관성 ${lv(3)}`]],
    living: [`${T.LV[lv(2)][2]}.`, [`재성 ${lv(2)}`]], people: [`${T.DAYZ[g(2)]}.`, [`일지 ${P[2][1]} ${g(2)}`]], speak: [`${T.LV[lv(1)][1]}.`, [`식상 ${lv(1)}`]] };
  const own = FORM[Object.keys(X.FE).find(k => X.FE[k] === me)].topic; // 태어난 날의 기운에서 이어 읽는 말. 얼굴형과 같은 기운이면 한 번만 적음
  for (const [k, [t, q, qh]] of Object.entries(TOPIC)) {
    const L = H.filter(h => h.topic?.[k]).slice(0, 2), p = hs.filter(h => h.to === k), s = k === 'people' ? true : k === 'mind' ? J0.s >= 2 : strong(rx[k]), b = BOTHOF(k, s, L.length > 0);
    add(t, '', [q, { h: qh }, { l: '사주로 보면', h: SAJU[k][0] }, fe !== me && !own[k][0].includes('얼굴') && { l: `태어난 날의 ${EN[me]}로 보면`.replace(/(흙)로/, '$1으로'), h: own[k][0] }, F && { l: '얼굴로 보면', h: F.topic[k][0] }, ...L.map(h => ({ l: h.n, h: h.topic[k] })), ...p.map(h => ({ l: `손으로 보면(${hand(h)})`, h: h.text })), face && b && { l: '함께 보면', h: b },
      { l: '해 볼 만한 것', h: (F?.topic || own)[k][1] }, { c: SAJU[k][1] }]);
  }

  // 삶의 흐름: 사주의 뿌리·싹·꽃·열매와 얼굴의 위·가운데·아래
  const when = (...K) => H.filter(h => K.includes(h.k)).map(h => WHEN[h.k]?.[h.v]).filter(Boolean).slice(0, 2).join(' ');
  add('삶의 흐름', '뿌리에서 열매까지', [X.ROOTQ, face && ['이마는 처음을, 코는 가운데를, 턱과 입은 마지막을 맡는다.', '額主初運 鼻管中年 地閣水星 是為末主', 631],
    { h: face ? '사주 책은 삶을 한 그루 나무로 그렸고, 관상 책은 얼굴을 위에서 아래로 흐르는 시간으로 그렸습니다. 둘을 나란히 놓으면 뿌리와 싹의 때에 이마가, 꽃의 때에 눈썹과 눈과 코가, 열매의 때에 입과 턱이 옵니다. 그때 어떤 일이 생긴다는 뜻이 아니라, 때마다 무엇을 소중히 할지를 읽는 것입니다.' : '사주 책은 삶을 한 그루 나무로 그렸습니다. 그때 어떤 일이 생긴다는 뜻이 아니라, 때마다 무엇을 소중히 할지를 읽는 것입니다.' },
    { t: '뿌리와 싹의 때' }, { h: `${X.ROOT[grp(0)]} 싹이 튼 자리는 태어난 달입니다. ${T.MONTH[g(1)]}으로 봅니다.` }, when('head', 'ear') && { l: '얼굴에서는', h: when('head', 'ear') },
    { t: '꽃의 때' }, { h: X.BLOOM[grp(2)] }, when('line', 'eye', 'nose') && { l: '얼굴에서는', h: when('line', 'eye', 'nose') },
    { t: '열매의 때' }, { h: P[3] ? `일을 마칠 때나 나이가 들수록 ${T.LEAVE[grp(3)]}에 마음이 가는 편으로 봅니다. 나무가 마지막에 남기는 것은 다음 해의 씨앗이니, 무엇을 남기고 싶은지가 곧 지금의 방향이 됩니다.` : '태어난 시각을 몰라 열매의 자리는 비워 둡니다. 빈자리를 짐작으로 채우지 않았습니다.' }, when('mouth', 'lips', 'chin') && { l: '얼굴에서는', h: when('mouth', 'lips', 'chin') },
    { c: ['연', '월', '일', '시'].map((n, i) => P[i] ? `${n}지 ${P[i][1]} ${g(i)}` : `${n}주 모름`) }]);

  // 지금
  const said = new Set(), once = L => L.filter(t => !said.has(t) && said.add(t)); // 10년과 한 해에 같은 말을 되풀이하지 않음
  const NOW = [], pl = now.age > 0 && X.PLACE.find(x => now.age <= x[0]), tx = (o, ...K) => K.map(k => o.paras.find(x => x.title === k)?.text).filter(Boolean);
  if (now.luck) {
    const o = T.luckText(P, J0, now.luck), e = R.REL.indexOf(R.groupOf(R.god(d, now.luck[0]))), k = X.AXIS[e], h = H.find(x => x.topic?.[k]), pa = hs.find(x => x.to === k);
    NOW.push({ t: '지금 지나는 10년' }, { h: tx(o, '어떤 10년인가', '나에게 도움이 되는가').join(' ') });
    if (h || pa) NOW.push({ l: '얼굴과 손에서 찾은 짝', h: `이 10년에 커지는 것은 ${X.AXN[e]}입니다. ${h ? `얼굴에서 이 일과 이어지는 자리는 ${h.n}입니다. ${h.life}` : ''}${pa ? `${h ? ' ' : ''}손에서는 ${J(pa.w, '이', '가')} 이어집니다.` : ''} 때가 부르는 일에 이미 가진 것이 응하는 모습으로 읽습니다.` });
    const ad = once(tx(o, '해 보면 좋은 일', '스스로 서는 힘', '달라지기 쉬운 것', '조심하면 좋은 일')); if (ad.length) NOW.push({ l: '해 볼 만한 것', h: ad.join(' ') });
    NOW.push({ c: [`대운 ${now.luck}`, `천간 ${R.god(d, now.luck[0])}`, `지지 ${R.godZ(d, now.luck[1])}`] });
  } else NOW.push({ h: '지금 지나는 10년은 아직 시작되지 않았거나 계산하지 못해 적지 않습니다.' });
  if (pl && face) { const h = pl[2].map(k => H.find(x => x.k === k)).find(Boolean), ok = h && WHEN[h.k]?.[h.v]; NOW.push({ t: '얼굴의 길에서 지금 선 자리' }, { h: `옛 관상 책의 나이 노래로 보면 세는나이 ${now.age}세는 ${pl[1]}의 자리를 지나고 있습니다. ${pl[3]}입니다. ${ok ? `이 얼굴에서 그 자리에 있는 것은 ${h.n}입니다. ` : ''}그 자리에 어울리는 물음은 이것입니다. "${pl[4]}"` }); }
  if (now.year) { const o = T.yearText(P, J0, now.year, now.yearLuck, null), ad = once(tx(o, '해 보면 좋은 일', '달라지기 쉬운 것', '조심하면 좋은 일')); NOW.push({ t: `${now.y}년` }, { h: tx(o, '어떤 해인가', '10년 흐름과 함께 보면').join(' ') }, ...(ad.length ? [{ l: '해 볼 만한 것', h: ad.join(' ') }] : []), { c: [`연운 ${now.year}`, `천간 ${R.god(d, now.year[0])}`, `지지 ${R.godZ(d, now.year[1])}`] }); }
  if (now.next) { const n = now.next.gz, a = R.REL.indexOf(R.groupOf(R.god(d, n[0]))), z = R.REL.indexOf(R.groupOf(R.godZ(d, n[1]))); NOW.push({ t: '다음에 오는 10년' }, { h: `${+now.next.ym.slice(0, 4)}년 ${+now.next.ym.slice(5)}월부터 새로운 10년이 이어집니다. ${a === z ? X.AXN[a] : `${X.AXN[a]}, 그리고 ${X.AXN[z]}`}이 앞으로 나오는 때로 봅니다. 지금부터 조금씩 손에 익혀 두면 새 길이 낯설지 않습니다.` }, { c: [`대운 ${n}`] }); }
  add('지금 어디쯤 와 있는가', '', NOW);

  // 가꾸는 길과 맺는말
  const asks = uniq([...both, ...rank(A), ...rank(B)]).slice(0, 3);
  add('스스로 돌아볼 물음', '', [{ h: '맞고 틀림을 가리는 물음이 아닙니다. 답을 한 줄로 적어 두고 한 해 뒤에 다시 읽어 보면, 그 사이에 스스로 가꾼 것이 보입니다.' }, ...asks.map(k => ({ l: k, h: G[k].ask })), ...(F ? F.self.slice(0, 2).flatMap(k => [[SELF[k][0], SELF[k][1], 634], { h: SELF[k][2] }]) : [])]);
  add('맺는말', '', [{ h: `처음의 풍경으로 돌아옵니다. ${gan.scene}. ${F ? `그 마음이 ${F.who}의 얼굴을 하고 사람들 사이를 걷습니다. ` : ''}${both.length ? `걸음마다 되풀이되는 말은 ${both.map(k => `"${k}"`).join(', ')}입니다. ` : ''}${F ? `이 사람의 이야기를 한 줄로 줄이면 "${gan.who}, 그리고 ${F.end}"입니다.` : ''}`.trim() }, X.LASTQ,
    { h: '사주를 다룬 옛 책이 스스로 남긴 말입니다. 명을 안다는 것은 앞날을 맞히는 일이 아니라, 받은 것을 알고 그것을 닦아 가는 일이라는 뜻으로 새깁니다. 이 글도 그 닦는 일에 쓰는 거울 하나로 두면 좋겠습니다.' }]);

  add('어떻게 합쳤는가', '', [{ h: '사주와 관상은 옛 책이 같은 다섯 기운으로 사람을 읽었으므로 기운으로 이었습니다. 손금은 서양 책에서 온 것이라 다섯 기운을 말하지 않습니다. 그래서 기운으로 잇지 않고 마음, 배움, 일, 사람처럼 뜻이 닿는 곳에만 이었습니다.' },
    { h: '세 가지를 하나로 합치는 규칙은 옛 책에서 찾지 못했습니다. 기운과 결을 짝짓고, 사주를 속으로 얼굴을 겉으로 나누어 읽는 법은 이 앱이 정한 것입니다. 옛 책의 말은 굵은 선으로 표시했고 나머지는 AI가 이어 쓴 해설입니다.' },
    { H: ['본 것', '쓴 자료'], R: [['사주', `${P.map((p, i) => p ? `${'연월일시'[i]}주 ${p}` : '시주 모름').join(', ')}`], ['관상', face ? [F && `${F.el}의 얼굴형`, ...H.map(h => h.n)].filter(Boolean).join(', ') || '모양이 모두 보통' : '기록 없음'], ['손금', palms.length ? hs.map(h => `${PN[h.k]} ${label(h.k, h.v)}(${hand(h)})`).join(', ') || '옛 책의 뜻이 있는 모양이 없음' : '기록 없음'], ['여러 곳이 가리킨 결', both.join(', ') || '없음']] },
    palms.length > 0 && { h: '서양 손금책 두 권은 왼손을 타고난 면, 오른손을 길러 온 면으로 적었습니다. 인도 손금책은 남자는 오른손, 여자는 왼손을 본다고 적어 서로 다르므로, 어느 손인지만 밝히고 한쪽으로 정하지 않았습니다.' }], true);
  return S;
}
const BOTHOF = (k, s, f) => X.BOTH[k][s ? (f ? 0 : 1) : (f ? 2 : 3)];
