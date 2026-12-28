// 타로: 섞기, 펼침법, 고른 카드로 풀이를 엮는 규칙. 화면은 tarotui.js, 카드 문장은 tarotdata.js
import { CARDS } from './tarotdata.js';
import { ROLE, LEAD, LINK, CLOSE, PAIRS, MORE, combo, meet } from './tarotlink.js';
export { CARDS };
export const STD = '2612281505';
export const FIELDS = ['전체', '일·배움', '사람 사이', '살림·돈'];
const FK = { '일·배움': 'work', '사람 사이': 'people', '살림·돈': 'money' };
/** 자리마다 [이름, 이 자리에서 보는 것, 자리의 역할] */
export const SPREADS = {
  one: { name: '한 장', sub: '한 가지를 짧게', pos: [['지금 새길 말', '이 물음에서 가장 먼저 볼 점입니다.', 'now']] },
  three: { name: '세 장', sub: '지난 흐름·지금·이어질 흐름', pos: [['지나온 흐름', '지금의 바탕이 된 지난 흐름입니다.', 'past'], ['지금의 모습', '지금 가장 두드러진 모습입니다.', 'now'], ['이어질 흐름', '지금 그대로 가면 이어지기 쉬운 모습이며, 정해진 앞날은 아닙니다.', 'next']] },
  two: { name: '두 갈래', sub: '두 가지 가운데 고민될 때, 다섯 장', pos: [['지금의 자리', '고르기 전에 내가 서 있는 자리입니다.', 'me'], ['첫째 길의 모습', '첫째 길에서 만나기 쉬운 모습입니다.', 'road'], ['둘째 길의 모습', '둘째 길에서 만나기 쉬운 모습입니다.', 'road'], ['첫째 길에서 챙길 것', '첫째 길로 간다면 마음에 둘 점입니다.', 'todo'], ['둘째 길에서 챙길 것', '둘째 길로 간다면 마음에 둘 점입니다.', 'todo']] },
  rel: { name: '두 사람 사이', sub: '가까운 사람과의 일, 다섯 장', pos: [['나의 모습', '이 사이에서 내가 지닌 모습입니다.', 'me'], ['드러난 상대의 모습', '상대가 말과 행동으로 보여 준 모습입니다. 속마음은 카드로 알 수 없습니다.', 'other'], ['둘 사이', '두 사람이 함께 만든 분위기입니다.', 'between'], ['걸림돌', '사이를 어렵게 하거나 함께 다루어야 할 것입니다.', 'block'], ['내가 할 일', '이 사이를 위해 내가 해 볼 수 있는 일입니다.', 'todo']] },
  ten: { name: '열 장', sub: '켈트 십자, 여러 각도로 깊게', pos: [['지금의 모습', '이 물음을 둘러싼 전체 분위기입니다.', 'now'], ['걸림돌', '가로막거나 함께 다루어야 할 것입니다.', 'block'], ['바라는 모습', '이루고 싶은 것, 또는 지금 바랄 수 있는 가장 좋은 모습입니다.', 'wish'], ['바탕', '이미 내 것이 된 밑바탕입니다.', 'past'], ['지나가는 흐름', '방금 지났거나 지금 지나가고 있는 힘입니다.', 'past'], ['다가오는 흐름', '가까운 때에 다가오기 쉬운 모습이며, 정해진 일은 아닙니다.', 'next'], ['나의 태도', '이 물음을 대하는 나의 모습입니다.', 'me'], ['둘레의 모습', '집과 가까운 사람, 둘러싼 형편입니다.', 'around'], ['바람과 걱정', '속으로 바라거나 걱정하는 것입니다.', 'fear'], ['이어질 흐름', '앞의 아홉 장을 모아 본 흐름이며, 정해진 앞날은 아닙니다.', 'next']] },
};
// ---------- 섞기 ----------
/** 0~n-1 가운데 하나를 치우침 없이 고름(기기의 암호용 난수. 나머지로 생기는 치우침은 버리고 다시 뽑음) */
export function pickInt(n, rnd = () => crypto.getRandomValues(new Uint32Array(1))[0]) { const lim = Math.floor(2 ** 32 / n) * n; let v; do v = rnd(); while (v >= lim); return v % n; }
/** 78장을 섞음. 고르기 전에 순서와 방향이 모두 정해지고, 고르는 동안 바뀌지 않음 */
export function shuffle(rv = true, int = pickInt) { const a = CARDS.map(c => c.n); for (let i = a.length - 1; i > 0; i--) { const j = int(i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a.map(n => [n, rv ? int(2) : 0]); }
/** 이미 놓인 카드를 뺀 나머지. 한 장을 더 뽑을 때 씀 */
export const rest = (rec, int = pickInt) => shuffle(rec.rv, int).filter(([n]) => !rec.cards.some(c => c[0] === n));
// ---------- 풀이 ----------
const side = r => r ? '거꾸로' : '바로';
export const cardOf = ([n, r]) => { const c = CARDS[n]; return { c, r, side: side(r), tone: c.tone[r], life: f => c[(r ? 'r' : '') + FK[f]], key: r ? c.rkey : c.key, text: r ? c.rev : c.up, todo: r ? c.rdo : c.do, src: r ? c.rsrc : c.src }; };
/** 자리의 역할에 맞추어 첫 문장의 끝을 바꿈(지난 일은 지난 말로, 둘레의 일은 둘레의 말로) */
export const fit = (text, role) => ROLE[role] ? text.replace(/(때로|모습으로) 봅니다/, (m, w) => ROLE[role][w === '때로' ? 0 : 1]) : text;
const LEN = { one: 1, three: 3, two: 5, rel: 5, ten: 10 };
const SUIT = { 지팡이: ['하고 싶은 뜻과 움직임', '무엇을 하고 싶은지가 물음의 중심인'], 컵: ['마음과 정', '무엇을 느끼는지가 물음의 중심인'], 검: ['생각과 말', '어떻게 생각하고 말하는지가 물음의 중심인'], 동전: ['살림과 손에 잡히는 일', '실제로 무엇을 갖추는지가 물음의 중심인'] };
const NUM = ['', '새로 시작함', '둘 사이의 균형', '함께 만들어 감', '멈추어 다짐', '흔들리며 바뀜', '주고받으며 나아짐', '살피고 따져 봄', '움직이며 익힘', '거의 다 찬 때', '한 바퀴를 마침'];
/** 여러 장을 함께 볼 때 드러나는 점 */
export function together(L, spread) {
  const n = L.length, out = [], add = (title, text, ...basis) => out.push({ title, text, basis }); if (n < 3) return out;
  const big = L.filter(x => x.c.major).length, need = n === 3 ? 2 : n === 5 ? 3 : 4, rv = L.filter(x => x.r).length, court = L.filter(x => !x.c.major && x.c.rank > 10);
  if (big >= (n === 10 ? 5 : need)) add('큰 흐름이 두드러짐', '하루 이틀의 일이라기보다 삶의 방향과 이어진 물음으로 봅니다. 서둘러 답을 내기보다 길게 두고 살피는 편이 낫습니다.', `큰 카드 ${big}장(모두 ${n}장)`);
  else if (!big && n > 3) add('날마다의 일이 중심', '거창한 뜻보다 일상의 작은 선택으로 달라질 수 있는 물음으로 봅니다. 오늘 할 수 있는 것부터 손대면 됩니다.', '큰 카드 없음');
  for (const s in SUIT) { const k = L.filter(x => x.c.suit === s).length; if (k >= (n === 3 ? 3 : need)) add(`${SUIT[s][0]}에 힘이 모임`, `${SUIT[s][1]} 때로 봅니다. 다른 쪽도 함께 살피면 치우침이 줄어듭니다.`, `${s} ${k}장(모두 ${n}장)`); }
  if (n === 10) { const no = Object.keys(SUIT).filter(s => !L.some(x => x.c.suit === s)); if (no.length === 1) add(`${SUIT[no[0]][0]}이 비어 있음`, `이 물음에서 ${SUIT[no[0]][0]}을 빠뜨리고 있지 않은지 한 번 살펴볼 만합니다.`, `${no[0]} 카드 없음`); }
  for (let k = 1; k <= 10; k++) { const h = L.filter(x => !x.c.major && x.c.rank === k); if (h.length >= (n === 10 ? 3 : 2)) add('같은 숫자가 거듭 나옴', `'${NUM[k]}'의 뜻이 여러 곳에서 되풀이되는 것으로 봅니다.`, h.map(x => x.c.name).join(', ')); }
  if (court.length >= (n === 10 ? 3 : 2)) add('사람이 여럿 보임', '여러 사람의 뜻이 얽혀 있거나, 내 안의 여러 모습이 함께 나오는 것으로 봅니다. 누구의 생각인지 나누어 보면 편해집니다.', court.map(x => x.c.name).join(', '));
  if (rv >= (n === 10 ? 8 : n === 5 ? 4 : 3)) add('안으로 살필 때', '밖으로 밀고 나가기보다 막힌 곳과 지친 곳을 먼저 살피는 때로 봅니다. 나쁜 결과를 뜻하는 것이 아닙니다.', `거꾸로 ${rv}장(모두 ${n}장)`);
  if (spread === 'three') { const [a, , c] = L.map(x => ({ '+': 1, 0: 0, '-': -1 })[x.tone]); if (c > a) add('가벼워지는 쪽', '뒤로 갈수록 짐이 덜어지는 모습으로 봅니다. 지금 하는 애씀을 이어 가면 좋습니다.', `${L[0].c.name} → ${L[2].c.name}`); if (c < a) add('살피며 갈 쪽', '뒤로 갈수록 살필 것이 늘어나는 모습으로 봅니다. 아래의 해 볼 일을 먼저 챙기면 흐름을 바꿀 수 있습니다.', `${L[0].c.name} → ${L[2].c.name}`); }
  return out;
}
/** 마주 보는 두 자리를 함께 읽음 */
export const pairs = (L, spread) => (PAIRS[spread] || []).map(([a, b, title, T]) => { const m = meet(L[a].c, L[b].c); return { title, text: T[combo(L[a].tone, L[b].tone)] + (m ? ' ' + m.text : ''), basis: [a, b].map(i => `${SPREADS[spread].pos[i][0]}: ${L[i].c.name} ${L[i].side}`).concat(m ? m.basis : []) }; });
/** 물음에 잇는 자리와, 마무리 말을 정하는 자리 */
const LIX = { one: [0], three: [0, 1, 2], two: [0, 1, 2], rel: [0, 1, 2, 3, 4], ten: [0, 1, 6, 7, 9] }, CIX = { one: 0, three: 2, two: 0, rel: 4, ten: 9 };
const q = s => `'${s}'`;
/** 기록 하나를 풀이로 바꿈 */
export function read(rec) {
  const sp = SPREADS[rec.spread], L = rec.cards.map(cardOf), one = L.length === 1, nm = k => k === 1 ? rec.a : rec.b;
  const cards = L.map((x, i) => {
    let [pos, see, role] = sp.pos[i]; const lead = LEAD[role]?.[x.tone];
    if (rec.spread === 'two' && i) pos = pos.replace(/첫째 길|둘째 길/, m => { const v = nm(m === '첫째 길' ? 1 : 2); return v ? `${m}(${v})` : m; });
    const extra = role === 'other' ? [] : rec.field === '전체' ? (one ? ['일·배움', '사람 사이', '살림·돈'] : []) : [rec.field];
    return { ...x, text: fit(x.text, role), i, pos, see: lead ? `${see} ${lead}` : see, extra: extra.map(f => [f, x.life(f)]), basis: [`${x.c.name} ${x.side}`, `${i + 1}번째 자리: ${sp.pos[i][0]}`, `원전의 뜻: ${x.src}`] };
  });
  const K = L.map(x => q(x.key)), bs = ix => ix.map(i => `${sp.pos[i][0]}: ${L[i].c.name} ${L[i].side}`); let sum;
  if (one) sum = { text: `지금 먼저 새길 말은 ${K[0]}입니다.`, basis: bs([0]) };
  if (rec.spread === 'three') sum = { text: `지나온 흐름에는 ${K[0]}, 지금은 ${K[1]}, 이어질 흐름에는 ${K[2]}의 뜻이 놓인 것으로 봅니다.`, basis: bs([0, 1, 2]) };
  if (rec.spread === 'two') sum = { text: `지금은 ${K[0]}의 자리에 있는 것으로 봅니다. 첫째 길에는 ${K[1]}, 둘째 길에는 ${K[2]}의 뜻이 놓였습니다. 어느 길이 낫다고 카드가 정해 주지는 않으며, 어느 쪽의 모습을 감당하고 싶은지 스스로 견주어 보는 자료로 봅니다.`, basis: bs([0, 1, 2]) };
  if (rec.spread === 'ten') sum = { text: `지금은 ${K[0]}의 모습이고, 함께 다룰 것은 ${K[1]}입니다. 나는 ${K[6]}의 태도로 서 있으며, 이대로 가면 ${K[9]} 쪽으로 이어지기 쉬운 것으로 봅니다.`, basis: bs([0, 1, 6, 9]) };
  if (rec.spread === 'rel') sum = { text: `나에게는 ${K[0]}, 드러난 상대의 모습에는 ${K[1]}, 두 사람 사이에는 ${K[2]}의 뜻이 놓인 것으로 봅니다. 내가 해 볼 일은 ${K[4]}에서 찾습니다.`, basis: bs([0, 1, 2, 4]) };
  const W = LINK[rec.kind], ci = CIX[rec.spread];
  const link = W ? [...LIX[rec.spread].map(i => ({ pos: cards[i].pos, text: W[sp.pos[i][2]].replace('~', K[i]), basis: bs([i]) })), { pos: '모아 보면', text: CLOSE[rec.kind][L[ci].tone], basis: [`물음의 종류: ${rec.kind}`, ...bs([ci])] }] : [];
  let more = null; if (rec.add) { const x = cardOf(rec.add.card), o = L[rec.add.at], role = sp.pos[rec.add.at][2]; more = { ...x, pos: cards[rec.add.at].pos, text: fit(x.text, role), link: MORE[combo(o.tone, x.tone)], basis: [`${x.c.name} ${x.side}`, `더 알아본 자리: ${sp.pos[rec.add.at][0]}(${o.c.name} ${o.side})`] }; }
  const tix = { one: [0], three: [1, 2], two: [0, 3, 4], rel: [0, 3, 4], ten: [0, 1, 6, 9] }[rec.spread];
  return { sp, cards, sum, link, more, pairs: pairs(L, rec.spread), together: together(L, rec.spread), todo: tix.map(i => ({ text: L[i].todo, basis: `${sp.pos[i][0]}: ${L[i].c.name}` })) };
}
export const size = s => LEN[s];
/** AI에 보내는 자료. 질문 원문과 두 갈래의 이름은 넣지 않음 */
export const pack = rec => ({ 질문분야: rec.field, 물음의종류: rec.kind || '정하지 않음', 펼침법: SPREADS[rec.spread].name, 카드: rec.cards.map(cardOf).map((x, i) => ({ 자리: SPREADS[rec.spread].pos[i][0], 카드: x.c.name, 방향: x.side, 열쇠말: x.key, 뜻: x.text, 원전: x.src })), 마주보는자리: pairs(rec.cards.map(cardOf), rec.spread).map(t => `${t.title}: ${t.text}`), 함께볼점: together(rec.cards.map(cardOf), rec.spread).map(t => t.title), ...(rec.add && { 더뽑은카드: (x => ({ 자리: SPREADS[rec.spread].pos[rec.add.at][0], 카드: x.c.name, 방향: x.side, 열쇠말: x.key, 뜻: x.text }))(cardOf(rec.add.card)) }) });
