// 풀이 화면을 보고서의 글 묶음으로 바꿈. 화면과 같은 글을 쓰므로 풀이가 바뀌면 PDF도 저절로 바뀜
const SKIP = 'svg,img,input,figure,.angle,.gap,.ynav,.jump,.jump+.xs,.want,.ai,a.link,a.btn,button:not(.lrow),.places';
const BLK = /^(DIV|P|SECTION|H[1-6]|LI|TR|TABLE|UL|B|SMALL)$/;
const HANGUL = '갑을병정무기경신임계자축인묘진사오미신유술해', HANJA = '甲乙丙丁戊己庚辛壬癸子丑寅卯辰巳午未申酉戌亥';
const kor = z => [...z].map(c => HANGUL[HANJA.indexOf(c)] || c).join('');
const el = t => +([...t.classList].find(c => /^e[0-4]$/.test(c)) || 'e4')[1];
const minis = m => [...m.children].map(q => [...q.querySelectorAll('.tile .hj')].map(x => x.textContent).join('')).filter(Boolean).map(z => `${kor(z)}(${z})`).join(' ');
/** 줄바꿈을 살린 글. brk는 덩어리마다 줄을 나눌지 */
function txt(n, brk = false) {
  let s = ''; for (const c of n.childNodes) {
    if (c.nodeType === 3) s += c.data.replace(/\s+/g, ' '); else if (c.nodeType !== 1 || c.matches(SKIP)) continue;
    else if (c.tagName === 'BR') s += '\n'; else if (c.classList.contains('mini')) s += minis(c); else if (c.classList.contains('lb')) s += `[${txt(c)}] `;
    else s += brk && BLK.test(c.tagName) ? `\n${txt(c, brk)}\n` : txt(c, brk);
  }
  return s;
}
const tidy = s => s.split('\n').map(x => x.replace(/ +/g, ' ').trim()).filter(Boolean).join('\n');
const flat = (n, j = ' ') => tidy(txt(n)).replace(/\n/g, j), lines = n => tidy(txt(n, true)).split('\n').filter(Boolean);
/** 화면을 누르라는 안내는 종이에 필요 없으므로 뺌 */
const HINT = /체크하면|누르면|저절로 더해짐|고른 결과로 아래|화면에서/, calm = s => s.replace(/\.\./g, '.').split(/(?<=[.])\s+/).filter(x => !HINT.test(x)).join(' ');

function walk(n, out) {
  for (const c of n.childNodes) {
    if (c.nodeType === 3) { const t = c.data.trim(); if (t) out.push({ k: 's', t }); continue; }
    if (c.nodeType !== 1 || c.matches(SKIP) || c.querySelector(':scope>.toc,:scope>div>.toc') || c.classList.contains('gloss')) continue;
    const K = c.classList, has = k => K.contains(k), q = (s, e = c) => [...e.querySelectorAll(s)];
    if (c.tagName === 'SECTION' && /^AI 상세 풀이/.test(c.querySelector('h2')?.textContent || '') && !c.querySelector('h3')) continue; // 받아 둔 AI 풀이가 없음
    if (c.tagName === 'DETAILS') { const s = flat(c.querySelector('summary')); if (s !== '어려운 말 풀이') { out.push({ k: 'h', t: s }); walk(c.querySelector('summary').nextElementSibling, out); } }
    else if (has('year') || c.id === 'lucktop') { const t = q('.tile'), z = t.length ? t.map(x => [x.textContent, el(x)]) : [...c.querySelector('.hj').textContent.trim()].map(x => [x, el(c)]); let L = lines(c).filter(x => !/^[一-龥]+$/.test(x) && !/^[가-힣]{2}\([^)]+\)$/.test(x)); if (/^\d{4}$/.test(L[0])) L = [L[0] + '년 ' + (L[1] || ''), ...L.slice(2)]; else if (L.length > 1) L = [L[1], L[0], ...L.slice(2)]; out.push({ k: 'banner', c: z, l: L }); }
    else if (has('h2')) { const s = q(':scope>span')[0]; out.push({ k: 'h', t: flat(c.firstElementChild), s: s ? flat(s) : '' }); }
    else if (c.tagName === 'H3') out.push({ k: 'h3', t: flat(c) });
    else if (c.tagName === 'UL' || c.tagName === 'OL') { const L = [...c.children]; L.forEach((x, i) => out.push({ k: 'li', t: flat(x), end: i === L.length - 1 })); }
    else if (has('chips')) out.push({ k: 'why', t: q('span').map(x => flat(x)).join(' · ') });
    else if (has('note')) { const b = c.querySelector('b'), t = flat(b), r = calm(lines(c).join('\n').replace(t, '').trim().replace(/\n/g, '. ')); out.push({ k: 's', t: t + (r ? ': ' + r : '') }); }
    else if (has('rows')) out.push({ k: 'rows', r: [...c.children].map(x => [flat(x.children[0]), tidy(txt(x.children[1]))]) });
    else if (c.tagName === 'TABLE') out.push({ k: 'table', r: q('tr').map(r => Object.assign([...r.children].map(x => tidy(txt(x))), { on: r.classList.contains('on') })) });
    else if (has('pillars')) out.push({ k: 'pillars', c: [...c.children].map(p => { const t = q('.tile', p); return { h: flat(p.querySelector('h3')), g: q('.g', p).map(x => flat(x)), c: t.length ? t.map(x => [x.querySelector('.hj').textContent, el(x), flat(x.querySelector('i'))]) : null }; }) });
    else if (has('bar')) { const s = q('s'), r = [flat(c.querySelector('b')), s[0] ? el(s[0]) : 0, s.length, flat(c.querySelector('div'))]; if (out.at(-1)?.k === 'bars') out.at(-1).r.push(r); else out.push({ k: 'bars', r: [r] }); }
    else if (has('cmp')) out.push({ k: 'rows', r: [...c.children].map(x => { const L = lines(x); return [L[0], L.slice(1).join(' · ')]; }) });
    else if (has('grade')) out.push({ k: 's', t: '강약 등급: ' + [...c.children].map(x => x.classList.contains('on') ? `[${flat(x)}]` : flat(x)).join(' · ') });
    else if (has('over')) { const L = [...c.children]; out.push({ k: 'table', w: Array(L.length).fill(1 / L.length), r: [L.map(x => x.firstChild.data), L.map(x => minis(x.querySelector('.mini')) || '모름')] }); }
    else if (has('yong')) { const r = [flat(c.querySelector('b')), flat(c.querySelector('.s'))], l = out.at(-1); if (l?.y) l.r.push(r); else out.push({ k: 'rows', y: 1, r: [r] }); }
    else if (has('lrow')) { const D = c.children[1].children, r = Object.assign([flat(D[0]), minis(c.children[0]), flat(D[1]), flat(D[2]), flat(c.children[2])], { on: K.contains('cur') }), l = out.at(-1); if (l?.L) l.r.push(r); else out.push({ k: 'table', L: 1, w: [.18, .14, .23, .28, .17], r: [['시작', '간지', '나이', '기운', '흐름'], r] }); }
    else if (has('have')) out.push({ k: 's', t: [...c.children].map(x => flat(x)).join(' · ') });
    else if (has('pick')) out.push({ k: 'table', w: [.3, .22, .48], r: [['가능한 결과', '날짜', '사주(시·일·월·연)'], ...q('.opt').map(o => { const s = o.querySelector('small'), d = flat(s); s.remove(); return Object.assign([flat(o.querySelector('span')), d, minis(o.querySelector('.mini'))], { on: o.querySelector('input').hasAttribute('checked') }); })] });
    else if (c.tagName === 'BLOCKQUOTE') { const s = c.querySelector('small'), t = s ? flat(s) : ''; s?.remove(); out.push({ k: 'quote', t: flat(c), s: t }); }
    else if (has('dark')) { const L = lines(c); out.push({ k: 'h', t: L[0] }, { k: 'p', t: L.slice(1).join(' ') }); }
    else if (c.tagName === 'P') { const small = has('s') || has('xs'), t = small ? calm(flat(c, '. ')) : tidy(txt(c)); if (t) out.push({ k: small ? 's' : 'p', t }); }
    else walk(c, out);
  }
  return out;
}
const NUM = ['Ⅰ', 'Ⅱ', 'Ⅲ', 'Ⅳ', 'Ⅴ', 'Ⅵ', 'Ⅶ', 'Ⅷ'];
/** views: [이름, 화면 HTML] 목록. 맨 앞에 요약, 맨 뒤에 어려운 말 풀이를 붙임 */
export function build({ name, birth, made, views }) {
  const V = views.map(([t, h]) => { const e = document.createElement('template'); e.innerHTML = h; return [t, e.content]; }), at = t => V.find(v => v[0] === t)?.[1], S = [];
  const keys = e => e ? [...e.querySelectorAll('[data-w=key] h3')].map(x => flat(x)).join(', ') : '', ban = (e, s) => { const b = e?.querySelector(s); if (!b) return ''; const o = { childNodes: [b] }; return walk(o, [])[0].l; };
  const P = at('원국')?.querySelector('.pillars'), a = P && [...P.children].map(p => { const z = [...p.querySelectorAll('.tile .hj')].map(x => x.textContent).join(''); return flat(p.querySelector('h3')) + ' ' + (z ? `${kor(z)}(${z})` : '모름'); }).reverse();
  if (a) S.push(['사주', a.join(', ')]);
  const D = at('풀이')?.querySelector('.dark'); if (D) S.push(['한마디로 보면', lines(D).slice(1).join(' ')]);
  for (const [t, s, k] of [['오늘', '.year'], ['대운', '#lucktop', '꼭 살필 점'], ['연운', '.year', '꼭 살필 점']]) { const l = ban(at(t), s); if (l) S.push([t, l.join('\n') + (k && keys(at(t)) ? `\n${k}: ${keys(at(t))}` : '')]); }
  const out = [{ k: 'title', t: `${name} 사주 풀이`, s: `${birth}\n${made} 작성` }, { k: 'part', t: '요약' }, { k: 'rows', r: S }];
  if (P?.querySelector('.nohour')) out.push({ k: 's', t: '출생시간이 포함되지 않음: 태어난 날까지(연·월·일)만으로 풀이함. 시간을 알면 풀이가 달라질 수 있음' });
  out.push({ k: 's', t: `담은 내용: ${V.map(v => v[0]).join(', ')}. AI가 작성한 참고용 풀이이며, 앞날을 정해 주는 것이 아님.` });
  V.forEach(([t, e], i) => { out.push({ k: 'part', t: `${NUM[i]}. ${t}` }); walk(e, out); });
  const g = V.flatMap(v => [...v[1].querySelectorAll('details')]).find(x => flat(x.querySelector('summary')) === '어려운 말 풀이'); if (g) { out.push({ k: 'part', t: '붙임. 어려운 말 풀이' }); walk(g.querySelector('summary').nextElementSibling, out); }
  return out;
}
