// 출생지 찾기. 시·도 이름을 줄여 쓰거나 정식으로 쓰거나 옛 이름으로 써도 지금의 시·군·구를 찾음
import { OLD } from './oldplaces.js';
const GWANGJU = /^(동구|서구|남구|북구|광산구|광주 구 모름)$/, sd = (...a) => p => a.includes(p[0]), jn = p => p[0] === '전남광주' && !GWANGJU.test(p[1]), gj = p => p[0] === '전남광주' && GWANGJU.test(p[1]);
const CITY = '(?:특별시|직할시|광역시|시)?', or = (...f) => p => f.some(g => g(p));
// [넣은 글의 앞부분, 해당하는 곳, 이어서 나올 수 있는 광역시(직할시가 되기 전의 이름)]
const DO = [
  ['전남광주(?:통합)?(?:특별시|시)?', or(jn, gj), ['광주']], [`(?:서울${CITY}|경성부?)`, sd('서울')],
  ...['부산', '대구', '인천', '대전', '울산'].map(c => [c + CITY, sd(c)]), ['광주' + CITY, gj], ['세종(?:특별자치시|시)?', sd('세종')],
  ['(?:충청북도|충북)', sd('충북')], ['(?:충청남도|충남)', sd('충남'), ['대전', '세종']], ['충청도?', sd('충북', '충남', '대전', '세종'), ['대전', '세종']],
  ['(?:전라북도|전북특별자치도|전북)', sd('전북')], ['(?:전라남도|전남)', jn, ['광주']], ['전라도?', or(sd('전북'), jn, gj), ['광주']],
  ['(?:경상북도|경북)', sd('경북'), ['대구']], ['(?:경상남도|경남)', sd('경남'), ['부산', '울산']], ['경상도?', sd('경북', '경남', '대구', '부산', '울산'), ['대구', '부산', '울산']],
  ['경기도?', sd('경기'), ['인천']], ['강원(?:특별자치도|도)?', sd('강원')], ['제주(?:특별자치도|도)?', sd('제주')],
].map(([r, f, n]) => ({ r: new RegExp('^' + r), f, n, id: r }));
const clean = s => String(s).replace(/대한민국|구\s*모름|[\s,.·()]/g, '');
const bare = w => w.length > 2 ? w.replace(/[시군구]$/, '') : w; // 도봉구 → 도봉. 두 글자 이름(중구, 북구)은 그대로 둠
const keys = name => { const w = name.split(' '); if (/모름/.test(name)) return []; const last = w[w.length - 1]; return [...new Set([w.join(''), last, bare(last), ...(w[1] ? [bare(w[0]) + w[1], bare(w[0]) + bare(w[1])] : [])])].filter(k => k.length > 1); };
// 넣은 글에서 시·도를 떼는 모든 방법. 광주시처럼 시·도로도 시로도 읽히는 이름이 있어 떼지 않은 것도 함께 봄
function heads(q) {
  const out = [{ rest: q, used: 0, f: null }];
  for (const d of DO) {
    const m = q.match(d.r); if (!m) continue; out.push({ rest: q.slice(m[0].length), used: m[0].length, f: d.f, id: d.id });
    for (const c of d.n || []) { const e = DO.find(x => x.id.startsWith(c)), k = q.slice(m[0].length).match(e.r); if (k) out.push({ rest: q.slice(m[0].length + k[0].length), used: m[0].length + k[0].length, f: e.f, id: e.id }); }
  }
  return out;
}
// 옛 이름이 속한 시·도와 지금의 시·도 가운데 하나라도 맞으면 됨(옛 경남 울산군 → 지금 울산)
const oldIn = (o, f) => !f || f([o[0], '']) || f([o[2], o[3].split(',')[0]]) || (o[0] === '전남' && f(['전남광주', '']));
/** 돌려주는 값 { list: [{ i, p, old }], sure, miss }. sure는 고르지 않아도 되는 곳의 번호, miss는 시·군·구를 알아보지 못함 */
export function findPlaces(text, places) {
  const q = clean(text), none = { list: [], sure: null, miss: true }; if (!q) return none;
  const H = heads(q), hit = [], at = (s, n) => places.findIndex(p => p[0] === s && p[1] === n);
  const seek = (h, f, off) => {
    places.forEach((p, i) => { if (f && !f(p)) return; for (const k of keys(p[1])) if (h.rest.startsWith(k)) hit.push({ i, n: h.used + k.length, off }); });
    for (const o of OLD) if (oldIn(o, f)) for (const k of keys(o[1])) if (h.rest.startsWith(k)) {
      const more = h.rest.slice(k.length).replace(/^[시군구]/, ''), T = Object.entries(o[4] || {}).find(([, v]) => v.split(' ').some(d => more.startsWith(d)));
      (T ? [T[0]] : o[3].split(',')).forEach(n => hit.push({ i: at(o[2], n), n: h.used + k.length + (T ? 1 : 0), off, old: `옛 ${o[0]} ${o[1]}` }));
    }
  };
  for (const h of H) { if (h.f && !h.rest) places.forEach((p, i) => { if (h.f(p)) hit.push({ i, n: h.used, all: true }); }); else seek(h, h.f, false); }
  if (!hit.length) for (const h of H) if (h.f) seek({ ...h, used: 0 }, null, true); // 시·도를 잘못 넣었거나 그 뒤 시·도가 바뀐 곳
  const top = Math.max(0, ...hit.map(x => x.n)), L = new Map(), add = x => { const o = L.get(x.i); if (!o) L.set(x.i, x); else if (o.old && !x.old) o.old = undefined; };
  hit.filter(x => x.n === top).forEach(add); const best = [...L.values()].sort((a, b) => a.i - b.i); L.clear(); best.forEach(add);
  // 아직 다 넣지 않은 이름과, 시 이름만 넣었을 때 그 안의 구도 함께 보여 줌
  for (const h of H) if (h.rest) places.forEach((p, i) => { if ((!h.f || h.f(p)) && keys(p[1]).some(k => k.startsWith(h.rest))) add({ i, more: true }); });
  if (!L.size) for (const h of H) if (h.rest) places.forEach((p, i) => { if ((!h.f || h.f(p)) && p[1].replace(/\s/g, '').includes(h.rest)) add({ i, more: true }); });
  const list = [...L.values()].map(({ i, old }) => ({ i, p: places[i], old }));
  if (!list.length) { const h = H.filter(x => x.f).sort((a, b) => b.used - a.used)[0]; return h ? { ...none, list: places.flatMap((p, i) => h.f(p) ? [{ i, p }] : []) } : none; }
  let sure = null;
  if (best.length === 1 && !best[0].off) sure = best[0].i;
  else if (best.length && best.every(x => x.all)) sure = best.find(x => /모름/.test(places[x.i][1]))?.i ?? null; // 서울만 넣음 → 서울 구 모름
  else if (best.length && !best[0].off && best.every(x => places[x.i][0] === places[best[0].i][0] && (places[x.i][1] + ' ').startsWith(places[best[0].i][1] + ' '))) sure = best[0].i; // 청원군 → 청주시
  return { list, sure, miss: false };
}
/** 전에 저장한 이름을 지금의 이름으로 보여 줌. 두 곳으로 나뉘어 하나로 정할 수 없으면 그대로 둠 */
export const nowName = n => !n ? n : n === '광주 구 모름' ? '전남광주 광주 구 모름' : n === '인천 동구' ? '인천 제물포구' : n.replace('(옛 남구)', '').replace(/^(광주|전남) /, '전남광주 ');
