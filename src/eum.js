// 한자에 한글 음을 작은 글씨로 닮. 화면은 다 그린 뒤 글자를 훑어 붙이고(watch), PDF는 marks로 음만 받아 그림
import DATA from './eumdata.js';
const BASE = new Map(); for (const g of DATA.split(' ')) for (const c of [...g].slice(1)) BASE.set(c, g[0]);
const HAN = /\p{Script=Han}/u, RUN = /\p{Script=Han}+/gu, KO = /[가-힣]/;
/** 글자는 같아도 구절에 따라 음이 달라지는 곳. 주역은 전통 독음을 따름 */
const PHRASE = Object.entries({
  次且: '자저', 用亨: '용향', 王假: '왕격', 莫夜: '모야', 日中見沫: '일중견매', 啞啞: '액액', 乾胏: '간자', 乾肉: '간육', 畜牝牛: '휵빈우', 畜臣妾: '휵신첩', 索索: '삭삭', 行塞: '행색',
  用說: '용탈', 輿說: '여탈', 勝說: '승탈', 後說: '후탈', 有說: '유열', 大車: '대거', 舍車: '사거', 一車: '일거', 金車: '금거', 帥師: '솔사', 于易: '우이', 音易: '음이', 暴其: '포기',
  否之: '비지', 大人否: '대인비', 休否: '휴비', 傾否: '경비', 先否: '선비', 出否: '출비', 鄰利用: '린이용', 則利有: '즉이유', 匪其彭: '비기방', 喜怒: '희로', 流動: '유동', 流通: '유통', 流音: '유음', 兩目: '양목', 兩相: '양상', 略仰: '약앙', 離宮: '이궁', 離火: '이화', 隆滿: '융만', 路遠: '노원', 老吉: '노길', 輪於面: '윤어면', 連印: '연인', 更來: '갱래', 更脩: '갱수', 更有: '갱유', 更相: '갱상', 便為: '변위', 祇為: '지위', 規則: '규칙', 法則: '법칙', 原則: '원칙',
}).map(([h, k]) => [h, [...k]]);
/** 음의 첫소리: 0 ㄱ … 2 ㄴ 3 ㄷ 5 ㄹ 11 ㅇ 12 ㅈ */
const cho = s => (s.charCodeAt(0) - 44032) / 588 | 0, jung = s => ((s.charCodeAt(0) - 44032) / 28 | 0) % 21, put = (s, c) => String.fromCharCode(s.charCodeAt(0) + (c - cho(s)) * 588);
const YA = new Set([2, 3, 6, 7, 12, 17, 20]); // ㅑㅒㅕㅖㅛㅠㅣ
/** 두음법칙 */
const front = s => { const c = cho(s), y = YA.has(jung(s)); return c === 5 ? put(s, y ? 11 : 2) : c === 2 && y ? put(s, 11) : s; };
/** 이어진 한자 한 덩어리의 음. 모르는 글자는 '' */
function run(z) {
  const h = [...z]; if (z === '否') return ['비']; // 홀로 쓰면 괘 이름. 그 밖은 구절에 적음
  const out = h.map(c => BASE.get(c) || '');
  for (const [k, v] of PHRASE) for (let i = z.indexOf(k); i >= 0; i = z.indexOf(k, i + 1)) { const n = [...z.slice(0, i)].length; v.forEach((s, j) => { out[n + j] = s; }); }
  h.forEach((c, i) => { if (c === '不' && out[i + 1] && [3, 12].includes(cho(out[i + 1]))) out[i] = '부'; });
  if (out[0]) out[0] = front(out[0]); return out;
}
/** 바로 앞이나 뒤에 같은 음이 이미 적혀 있는지. 예: 갑자(甲子), 甲子(갑자), 頤 이괘 */
function told(e, before, after, raw) {
  return [e.join(''), raw].some(k => { const n = k.length, b = before.replace(/[\s(]+$/, ''), a = after.replace(/^[\s(]+/, ''); return k && (b.endsWith(k) && !KO.test(b.at(-n - 1) || '') || a.startsWith(k) && !/[가-힣]/.test(a.slice(n).replace(/^괘/, '')[0] || '')); });
}
/** 글 속의 한자 덩어리: [자리, 덩어리, 음들]. 이미 음이 적힌 곳은 뺌 */
export function find(t, before = '', after = '') {
  const out = []; if (!HAN.test(t)) return out;
  for (const m of t.matchAll(RUN)) { const e = run(m[0]); if (e.some(Boolean) && !told(e, before + t.slice(0, m.index), t.slice(m.index + m[0].length) + after, [...m[0]].map(c => BASE.get(c) || '').join(''))) out.push([m.index, m[0], e]); }
  return out;
}
/** 글의 한자 순서대로 음(없으면 ''). PDF가 줄을 나눈 뒤에도 순서로 찾음 */
export function marks(t) { const at = new Map(); for (const [i, z, e] of find(t)) { let p = i; [...z].forEach((c, k) => { at.set(p, e[k]); p += c.length; }); } return [...t.matchAll(/\p{Script=Han}/gu)].map(m => at.get(m.index) || ''); }
export const isHan = c => HAN.test(c);

const SKIP = 'ruby,svg,textarea,select,script,style,title,[data-noeum]';
const near = (n, d) => { // 같은 덩어리 안에서 바로 이웃한 글
  let s = ''; for (let e = n; s.trim().length < 8; ) { let q = d ? e.nextSibling : e.previousSibling; while (!q) { e = e.parentElement; if (!e || !/^(SPAN|B|I|SMALL|EM|A)$/.test(e.tagName) || e.parentElement?.matches('.chips,.h2')) return s; q = d ? e.nextSibling : e.previousSibling; } const x = q.nodeType === 1 && q.matches('div,p,section,rt') ? null : q.textContent; if (x === null) return s; s = d ? s + x : x + s; e = q; if (q.nodeName === 'BR') s = d ? s + ' ' : ' ' + s; } return s; };
/** 화면의 한자에 음을 붙임. 이미 붙은 곳은 건너뜀 */
export function dress(root) {
  if (!root?.isConnected || root.nodeType === 1 && root.closest(SKIP)) return;
  const L = [], w = document.createTreeWalker(root, 4); if (root.nodeType === 3) L.push(root); else while (w.nextNode()) if (HAN.test(w.currentNode.data)) L.push(w.currentNode);
  const jobs = L.filter(n => HAN.test(n.data) && !n.parentElement.closest(SKIP)).map(n => [n, find(n.data, near(n, 0), near(n, 1)), /flex|grid/.test(getComputedStyle(n.parentElement).display)]);
  for (const [n, F, flex] of jobs) {
    if (!F.length) continue; const box = flex ? document.createElement('span') : document.createDocumentFragment(); let p = 0;
    for (const [i, z, e] of F) {
      if (i > p) box.append(n.data.slice(p, i)); const h = [...z], one = document.createElement('span'); if (h.length < 5) one.className = 'eu';
      h.forEach((c, k) => { if (!e[k]) return one.append(c); const r = document.createElement('ruby'), t = document.createElement('rt'); t.textContent = e[k]; t.setAttribute('aria-hidden', 'true'); r.append(c, t); one.append(r); }); box.append(one); p = i + z.length;
    }
    if (p < n.data.length) box.append(n.data.slice(p)); n.replaceWith(box);
  }
}
/** 나중에 바뀌는 곳까지 저절로 붙임 */
export const watch = root => new MutationObserver(L => { for (const m of L) for (const n of m.addedNodes) if (n.isConnected) dress(n); }).observe(root, { childList: true, subtree: true });
