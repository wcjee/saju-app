import * as C from './core.js';
import * as R from './rules.js';
import * as T from './text.js';
import * as TOTAL from './total.js';
import * as MORE from './more.js';
import * as W from './want.js';
import * as F from './fortune.js';
import { halves, BOOK as HALF } from './halves.js';
import { FORM } from './facetext.js';
import * as DB from './store.js';
import * as G from './drive.js';
import { make as makeFace } from './faceui.js';
import { make as makePalm } from './palmui.js';
import { make as makeTarot } from './tarotui.js';
import { STD as TAROT, cardOf } from './tarot.js';
import { STD as FACESTD } from './face.js';
import { STD as PALMSTD } from './palm.js';
import { lostTab } from './shoot.js';
import { askBox, blocked, always, mood } from './ask.js';
import { findPlaces, nowName } from './places.js';
import { findName } from './find.js';
import YI from '../data/yi.json' with { type: 'json' };
import PLACES from '../data/places.json' with { type: 'json' };
import * as EUM from './eum.js';

const $ = (s, e = document) => e.querySelector(s), app = $('#app');
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const today = () => Math.floor(C.nowReal() / 1440), E = R.E;
const hj = s => `<span class="hj">${s}</span>`;
let toastT; const toast = m => { const t = $('#toast'); t.textContent = m; t.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('on'), 1500 + m.length * 70); };
const IC = { back: '<path d="M15 5l-7 7 7 7"/>', people: '<circle cx="12" cy="8" r="4"/><path d="M4 21c1-5 4-7 8-7s7 2 8 7"/>', chart: '<path d="M5 4v16M10 4v16M15 4v16M20 4v16"/>', yi: '<path d="M4 6h16M4 12h6M14 12h6M4 18h16"/>', face: '<path d="M12 3c5 0 7 3 7 7 0 6-3 11-7 11S5 16 5 10c0-4 2-7 7-7zM8.5 10.5h1.5M14 10.5h1.5M12 11v3.5M9.5 17c1.5 1 3.5 1 5 0"/>', data: '<path d="M4 7c0-4 16-4 16 0v10c0 4-16 4-16 0zM4 7c0 4 16 4 16 0M4 12c0 4 16 4 16 0"/>', edit: '<path d="M5 19l1-4L16 5l3 3L9 18z"/>', del: '<path d="M9 6h11v12H9l-5-6zM12 10l4 4M16 10l-4 4"/>', next: '<path d="M9 5l7 7-7 7"/>', warn: '<path d="M12 4l9 16H3zM12 10v4M12 17v.5"/>' };
const ic = (n, s = 24) => `<svg aria-hidden="true" width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="flex:none">${IC[n]}</svg>`;
const tile = (c, lab = true) => { const e = R.elOf(c); return `<div class="tile e${e}">${hj(c)}${lab ? `<i>${E[e]}</i>` : ''}</div>`; };
const mini = (P, w = 30) => `<div class="mini" style="--w:${w}px" role="img" aria-label="${P.map(p => p ? C.kor(p) : '모름').join(' ')}">${P.map(p => p ? `<div>${tile(p[0], false)}${tile(p[1], false)}</div>` : '<div><div class="q">?</div></div>').join('')}</div>`;
const rev = P => [...P].reverse();
const h2 = (t, s = '') => `<div class="h2"><h2>${t}</h2>${s ? `<span>${s}</span>` : ''}</div>`;
const sec = (...a) => `<section class="sec">${a.join('')}</section>`;
const rows = r => `<div class="rows">${r.filter(Boolean).map(([a, b]) => `<div><span>${a}</span><span>${b}</span></div>`).join('')}</div>`;
const note = (t, b = '') => `<div class="note">${ic('warn')}<div><b>${t}</b>${b ? '<br>' + b : ''}</div></div>`;
const chips = a => `<div class="chips"><i>근거</i>${a.map(x => `<span>${esc(x)}</span>`).join('')}</div>`;
const tag = v => `<span class="tag t${['도움', '부담', '중립'].indexOf(v)}">${v}</span>`;
const seg = (name, opts, on) => `<div class="seg ${name === 'rel' ? 'wrap four' : ['kind', 'f.rel', 'tkind', 'tff'].includes(name) || opts.length > 3 && name.startsWith('fp.') ? 'wrap' : ''}" role="group">${opts.map(([v, t]) => `<button type="button" data-seg="${name}" data-v="${v}" aria-pressed="${v === on}">${t}</button>`).join('')}</div>`;
const AI = '<div class="ai">AI가 작성한 참고용 풀이입니다.</div>';
const head = (t, back, right = '', sub = '') => `<header class="head ${back ? 'sub' : ''}">${back ? `<a class="ib back" href="${back}" aria-label="뒤로">${ic('back')}</a>` : ''}<div class="t"><h1>${t}</h1>${sub ? `<small>${sub}</small>` : ''}</div>${right}</header>`;
let cur = null; // 지금 고른 인물. 앱을 닫거나 잠그면 비움
const foot = on => `<nav class="foot" aria-label="주 메뉴">${[['people', '인물', '#/people'], ['chart', '사주', cur ? `#/p/${cur}/chart` : '#/people'], ['yi', '주역·타로', '#/yi'], ['face', '관상·손금', '#/face'], ['data', '자료', '#/data']].map(([k, t, h]) => `<a href="${h}" ${k === on ? 'aria-current="page"' : ''}>${ic(k)}<span>${t}</span></a>`).join('')}</nav>`;
/** "자세히": 단추와 펼치는 칸. 화면을 다시 그려도 펼친 칸은 그대로 두고, 다른 화면으로 가면 접음 */
let moreN = 0, moreAt = ''; const moreOn = new Set();
const moreIs = k => { if (moreAt !== location.hash) { moreAt = location.hash; moreOn.clear(); } return moreOn.has(k); };
function more(x, w = '') { // [단추, 칸]
  if (!x.more) return ['', '']; const k = w + x.title, on = moreIs(k), id = 'more' + ++moreN;
  return [`<button type="button" class="mb" data-act="more" data-id="${id}" data-k="${esc(k)}" aria-expanded="${on}" aria-controls="${id}" aria-label="${esc(x.title)} 자세히">${on ? '접기' : '자세히'}</button>`, `<div class="more" id="${id}" ${on ? '' : 'hidden'}>${x.more.map(([t, s]) => `<h3>${esc(t)}</h3><p class="p">${esc(s)}</p>`).join('')}${x.why ? chips(x.why) : ''}</div>`];
}
const para = (x, m = more(x, 'p:')) => `<div class="para">${x.items ? `<ul class="todo">${x.items.map(t => `<li>${esc(t)}</li>`).join('')}</ul>` : `<p class="p">${esc(x.text)}</p>`}${m[0]}${m[1]}${chips(x.basis)}</div>`;
const fold = (t, ...a) => sec(`<details><summary>${t}</summary><div>${a.join('')}</div></details>`);
const TERM = [['오행', '세상의 기운을 나무(목)·불(화)·흙(토)·쇠(금)·물(수) 다섯으로 나눈 것'], ['일간', '태어난 날의 윗글자. 사주에서 나를 뜻함'], ['일지', '태어난 날의 아랫글자. 가까운 사람과 지내는 모습을 봄'], ['천간·지지', '간지의 윗글자와 아랫글자. 위는 겉으로 드러나는 일, 아래는 바탕이 되는 마음으로 봄'], ['십신', '나와 다른 글자의 사이를 열 가지로 부르는 이름. 아래 열 가지임'], ...Object.entries(T.SHORT), ['억부', '타고난 힘의 세기를 보고 넘치면 덜고 모자라면 채우는 방법'], ['조후', '태어난 계절을 보고 추우면 따뜻하게, 더우면 시원하게 맞추는 방법'], ['용신', '균형을 잡는 데 도움이 되는 기운'], ['격국', '태어난 달의 기운으로 본 역할의 틀'], ['대운', '10년마다 바뀌는 흐름'], ['연운', '한 해의 흐름'], ['일진', '그날의 간지'], ['합·충', '두 글자가 서로 끌리는 것을 합, 마주 부딪치는 것을 충이라고 함']];
const GLOSS = () => fold('어려운 말 풀이', rows(TERM));
const WAYN = { 억부: '힘의 세기', 조후: '계절' };
const judgeTable = (t, z) => `<table><thead><tr><th>보는 방법</th><th>천간 ${z[0]}</th><th>지지 ${z[1]}</th></tr></thead><tbody>${t.rows.map(q => `<tr><th>${WAYN[q.how]}<br><span class="xs">${q.how} ${E[q.y]}</span></th><td>${tag(q.v[0])}</td><td>${tag(q.v[1])}</td></tr>`).join('')}</tbody></table>`;
const LVC = { 도: 't0', 부: 't1', 섞: 't2' }, lvTag = t => `<span class="tag ${LVC[t[0]]}">${{ 도: '도움이 많음', 부: '부담이 많음', 섞: '섞임' }[t[0]]}</span>`;
const paras = ps => ps.map(x => { const [b, box] = more(x); return sec(`<div class="h2"><h2>${esc(x.title)}</h2>${b}</div>`, para(x, ['', box])); }).join('');

// ---------- 인물 계산 ----------
const opts = p => ({ lon: p.place ? p.place.lon : null, male: p.sex === 'm', mode: DB.S.set.mode, zi: DB.S.set.zi });
const birth = p => ({ ...p.date, ...p.time });
const cache = new Map();
function calc(p) {
  const k = JSON.stringify([p.date, p.time, p.place, p.sex, DB.S.set]); if (cache.has(k)) return cache.get(k);
  const r = C.results(birth(p), opts(p)); if (cache.size > 400) cache.clear(); cache.set(k, r); return r;
}
const chosen = (p, r) => Math.max(0, r.list.findIndex(x => x.key === p.pick));
const CAL = { solar: '양력', lunar: '음력', unknown: '달력 모름' };
const two = n => String(n).padStart(2, '0');
const birthText = p => `${CAL[p.date.cal]} ${C.fmtDate([p.date.y, p.date.m, p.date.d])}${p.date.cal !== 'solar' && p.date.leap === 'yes' ? '(윤)' : ''} ${p.time.noTime ? '시각 모름' : two(p.time.h) + ':' + two(p.time.mi)} · ${p.sex === 'm' ? '남' : '여'} · ${p.place ? esc(nowName(p.place.name)) : '출생지 모름'}`;
const RELS = ['가족', '친척', '친구', '직장', '동호회', '기타'];
const people = () => DB.list('person').sort((a, b) => a.name.localeCompare(b.name, 'ko'));

// ---------- 인물 목록 ----------
let flt = { q: '', rel: '' }; // 이름을 넣거나 관계 단추를 누르기 전에는 저장한 사람을 보여 주지 않음
function listRows() {
  const all = people(), q = flt.q.trim(), L = (q ? findName(all, q) : flt.rel ? all : []).filter(p => !flt.rel || flt.rel === '전체' || p.rel === flt.rel);
  if (all.length && !q && !flt.rel) return '<div class="empty"><p>이름을 넣거나 단추를 누르면 저장한 사람이 여기에 나타남</p></div>';
  if (!L.length) return `<div class="empty"><p>${all.length ? '찾는 사람이 없음' : '아직 저장한 사람이 없음'}</p>${all.length ? '' : `<a class="btn" href="#/add">첫 인물 추가</a><p class="s">${esc(DB.S.devName === 'PC' ? '휴대폰' : 'PC')}에서 저장한 사람은 자동으로 나타나지 않음. ${useG() && DB.S.sync.pass ? '아래의 합치기를 눌러야 보임</p>' : '자료 메뉴에서 합쳐야 보임</p><a class="btn line" href="#/data">다른 기기 자료 가져오기</a>'}`}</div>`;
  return L.map(p => {
    const r = calc(p), x = r.list[chosen(p, r)]; if (!x) return '';
    const n = [p.date.cal === 'unknown' ? '달력 미확인' : p.date.leap === 'unknown' ? '윤달 미확인' : '', p.time.noTime ? '출생시각 모름' : '', r.list.length > 1 ? `결과 ${r.list.length}개` : '', x.chart.clock?.dst ? '서머타임 적용' : ''].filter(Boolean).join(' · ');
    return `<a class="person" href="#/p/${p.id}/chart" ${p.id === cur ? 'aria-current="true"' : ''}><div><b>${esc(p.name)}</b> <span class="r">${esc(p.rel)}</span><div class="b">${birthText(p)}</div>${n ? `<div class="n">${n}</div>` : ''}</div>${mini(rev(x.chart.pillars))}</a>`;
  }).join('') + '<p class="xs" style="padding:14px 20px">기둥은 왼쪽부터 시·일·월·연주 순서임</p>';
}
const pending = () => DB.S.conflicts.length ? `<a class="note" style="border-radius:0" href="#/merge">${ic('warn')}<div><b>다르게 고친 내용 ${DB.S.conflicts.length}건</b><br>남길 내용을 골라야 함</div></a>` : DB.S.sync.pass && useG() ? `<div style="padding:0 20px 12px">${syncBtn(DB.S.dirty.length ? '' : 'soft').replace('>합치기<', `>${DB.S.dirty.length ? `합치기(새 내용 ${DB.S.dirty.length}건)` : '합치기'}<`)}</div>` : DB.S.sync.pass && DB.S.dirty.length ? `<a class="note" style="border-radius:0" href="#/data"><div>아직 합치지 않은 자료 <b>${DB.S.dirty.length}건</b></div>${ic('next', 20)}</a>` : '';
const listView = () => `${head('인물', null, `<a class="ib dark txt" href="#/add" aria-label="인물 추가">추가</a>`)}
<div style="padding:4px 20px 12px;display:flex;flex-direction:column;gap:12px"><div class="f"><input type="search" data-in="q" aria-label="이름으로 찾기" placeholder="이름으로 찾기" autocomplete="off" enterkeyhint="search" value="${esc(flt.q)}"></div>${seg('rel', ['전체', ...RELS].map(x => [x, x]), flt.rel)}</div><div class="body rowsbox">${listRows()}</div>${installBar()}${pending()}`;

// ---------- 인물 입력 ----------
let form = null;
const blank = () => ({ name: '', rel: '가족', sex: '', cal: '', y: '', m: '', d: '', leap: '', noTime: false, h: '', mi: '', corrected: false, place: null, pq: '', noPlace: false, memo: '', want: {} });
const toForm = p => ({ id: p.id, name: p.name, rel: p.rel, sex: p.sex, ...p.date, leap: p.date.leap || '', ...p.time, h: p.time.h ?? '', mi: p.time.mi ?? '', place: p.place && { ...p.place, name: nowName(p.place.name) }, pq: nowName(p.place?.name) || '', noPlace: !p.place, memo: p.memo || '', want: { ...p.want } });
const int = v => String(v).trim() === '' ? NaN : Number(v);
const fb = () => ({ cal: form.cal, y: int(form.y), m: int(form.m), d: int(form.d), leap: form.leap || null, noTime: form.noTime, h: int(form.h), mi: int(form.mi), corrected: form.corrected });
const ageNow = born => W.ageOf(born, C.parts(C.nowReal()));
const formAge = () => { if (!form.cal || !form.y || !form.m || !form.d) return null; const q = C.solarDates(fb(), today()); return q.error || !q.dates.length ? null : ageNow(q.dates[0].date); };
const wantGrid = (a, tog, skip) => { const D = W.defaults(a); return `<div class="want">${[...D, ...Object.keys(W.ITEMS).filter(k => !D.includes(k))].filter(k => k !== skip).map(k => `<label class="chk"><input type="checkbox" data-want="${k}" ${W.isOn(a, tog, k) ? 'checked' : ''}><span>${W.ITEMS[k]}${D.includes(k) ? `<small>${D.indexOf(k) + 1}위</small>` : ''}</span></label>`).join('')}</div>`; };
const wantBox = () => { // 나이에 맞는 다섯 가지를 먼저 체크해 둠
  const a = formAge(); if (a === null) return '<p class="s">위에 출생일을 넣으면 나이에 맞는 다섯 가지가 저절로 체크됨</p>';
  return `<p class="s">만 ${a}세라 ${W.group(a)}의 관심 순위 1~5위를 먼저 체크해 둠. 더 보고 싶은 것을 체크하면 풀이에 함께 나옴.</p>${wantGrid(a, form.want)}`;
};
const needLeap = () => form.cal && form.cal !== 'solar' && C.hasLeap(int(form.y), int(form.m));
function formDate() { // 다른 달력의 날짜와 요일
  if (!form.y || !form.m || !form.d || !form.cal) return '';
  const q = C.solarDates(fb(), today()); if (q.error) return `<div class="box err">${q.error}</div>`;
  return `<div class="box">${q.dates.map(D => {
    const w = C.weekday(...D.date), l = C.solarToLunar(...D.date);
    return D.input === 'solar' ? `<div>양력 ${C.fmtDate(D.date)} ${w}요일은 음력 <b>${C.fmtDate([l.y, l.m, l.d])}${l.leap ? '(윤달)' : ''}</b>임</div>` : `<div>${D.label} ${C.fmtDate([l.y, l.m, l.d])}은 양력 <b>${C.fmtDate(D.date)}</b> ${w}요일임${D.date[0] !== l.y ? `. <b>양력으로는 ${D.date[0]}년</b>이므로 음력 연도로 넣었는지 확인해야 함` : ''}</div>`;
  }).join('')}${q.dates.length > 1 ? `<div>확인될 때까지 ${q.dates.length}가지를 모두 계산함</div>` : q.note ? `<div>한쪽 달력에는 없는 날짜라 다른 쪽만 계산함</div>` : ''}</div>`;
}
const leapBox = () => needLeap() ? `<div class="f"><div class="l">${form.y}년에는 ${form.m}월이 두 번 있음</div>${seg('leap', [['no', '평달'], ['yes', '윤달'], ['unknown', '모름']], form.leap)}</div>` : '';
const placeBox = () => {
  if (form.noPlace || !form.pq.trim() || form.place) return '';
  const { list, sure, miss } = findPlaces(form.pq, PLACES), row = ({ i, p, old }) => `<button type="button" data-act="place" data-i="${i}"><span>${p[0]} ${p[1]}${old ? `<br><small class="xs">${old}</small>` : ''}</span><span class="xs">동경 ${p[2]}도</span></button>`;
  const t = !list.length ? '' : miss ? '시·군·구 이름을 알아보지 못해 이 시·도의 모든 곳을 보여 줌. 아래에서 골라야 함' : sure !== null ? `고르지 않고 저장하면 출생지는 <b>${PLACES[sure][0]} ${PLACES[sure][1]}</b>임` : list.length > 1 ? '맞는 곳이 여럿이라 아래에서 하나를 골라야 함' : '아래 이름이 맞으면 눌러서 고름';
  return `${t && `<p class="s" style="margin-bottom:8px">${t}</p>`}<div class="places">${list.length ? list.map(row).join('') : '<p class="s" style="padding:14px">찾지 못함. 시·군·구 이름을 넣어야 함(예: 서울 도봉구). 동 이름만으로는 찾지 못함</p>'}</div>`;
};
const inp = (k, l, a = '') => `<div class="f"><label for="i-${k}">${l}</label><input id="i-${k}" data-in="f.${k}" value="${esc(form[k])}" autocomplete="off" ${a}></div>`;
const num = 'inputmode="numeric" pattern="[0-9]*"';
const chk = (k, l, s = '') => `<label class="chk"><input type="checkbox" data-chk="${k}" ${form[k] ? 'checked' : ''}><span>${l}${s ? `<small>${s}</small>` : ''}</span></label>`;
const formView = () => `${head(form.id ? '인물 고치기' : '인물 추가', form.id ? `#/p/${form.id}/chart` : '#/people')}<div class="body">
${sec(inp('name', '이름'), `<div class="f"><div class="l">관계</div>${seg('f.rel', RELS.map(x => [x, x]), form.rel)}</div>`, `<div class="f"><div class="l">성별</div>${seg('f.sex', [['m', '남'], ['f', '여']], form.sex)}<span class="xs">대운 방향을 정할 때 필요함</span></div>`)}
<div class="gap"></div>
${sec(h2('출생일'), seg('f.cal', [['solar', '양력'], ['lunar', '음력'], ['unknown', '모름']], form.cal), `<div class="date">${inp('y', '연', num + ' maxlength="4"')}${inp('m', '월', num + ' maxlength="2"')}${inp('d', '일', num + ' maxlength="2"')}</div>`, `<div id="leap">${leapBox()}</div>`, `<div id="fdate" aria-live="polite">${formDate()}</div>`)}
<div class="gap"></div>
${sec(h2('출생시각'), form.noTime ? '' : `<div class="row2">${inp('h', '시(0~23)', num + ' maxlength="2"')}${inp('mi', '분', num + ' maxlength="2"')}</div><p class="s">당시 시계에 보이던 시각을 그대로 넣음. 표준시와 서머타임은 앱이 보정함. 오후 3시는 15로 넣음.</p>`, chk('noTime', '출생시각 모름', '시주를 만들지 않고 연·월·일주만 풀이함'), form.noTime ? '' : chk('corrected', '이미 보정한 시각', '서머타임과 태양시를 모두 반영한 시각일 때만 고름'))}
<div class="gap"></div>
${sec(h2('궁금한 운세', '여러 개 고를 수 있음'), `<div id="want" class="wantbox">${wantBox()}</div>`)}
<div class="gap"></div>
${sec(form.noPlace ? '' : inp('pq', '출생지(시·군·구)', 'placeholder="예: 서울 도봉구, 청주시"'), form.noPlace || form.place ? '' : '<p class="xs">시·도 이름은 줄여 써도 되고, 옛 이름을 넣으면 지금의 행정구역으로 바꿈</p>', `<div id="fplace">${placeBox()}</div>`, chk('noPlace', '출생지 모름', '태양시 보정 없이 계산함. 해외 출생은 지원하지 않음'), `<div class="f"><label for="i-memo">메모</label><textarea id="i-memo" rows="2" data-in="f.memo">${esc(form.memo)}</textarea></div>`, `<div id="ferr"></div>`, `<button class="btn" data-act="saveperson">확인하고 저장</button>`, form.id ? `<button class="btn red" data-act="delperson">이 사람 삭제</button>` : '')}</div>${foot('people')}`;
function formError() {
  if (!form.name.trim()) return ['#i-name', '이름을 넣어야 함']; if (!form.sex) return ['[data-seg="f.sex"]', '성별을 골라야 함'];
  if (!form.cal) return ['[data-seg="f.cal"]', '양력, 음력, 모름 중 하나를 골라야 함'];
  for (const [k, t] of [['y', '연도'], ['m', '월'], ['d', '일']]) if (!Number.isInteger(int(form[k]))) return ['#i-' + k, `태어난 ${t}${k === 'y' ? '를' : '을'} 숫자로 넣어야 함`];
  if (int(form.y) < 1000) return ['#i-y', '연도는 네 자리로 넣어야 함(예: 천구백칠십년은 1970)'];
  if (needLeap() && !form.leap) return ['[data-seg="leap"]', '평달, 윤달, 모름 중 하나를 골라야 함'];
  const ds = C.solarDates(fb(), today()); if (ds.error) return ['#i-y', ds.error];
  if (!form.noTime) for (const [k, t, n] of [['h', '시', 23], ['mi', '분', 59]]) if (!(Number.isInteger(int(form[k])) && int(form[k]) >= 0 && int(form[k]) <= n)) return ['#i-' + k, `${t}를 0~${n} 숫자로 넣거나 출생시각 모름을 골라야 함`.replace('분를', '분을')];
  const q = C.results(fb(), { lon: form.place?.lon ?? null, male: form.sex === 'm', mode: 'sun', zi: false }, today()); if (q.error) return ['#i-h', q.error];
  if (!form.noPlace && !form.place) return ['#i-pq', !form.pq.trim() ? '출생지를 넣거나 출생지 모름을 골라야 함' : findPlaces(form.pq, PLACES).list.length ? '맞는 곳이 여럿이라 목록에서 하나를 골라야 함' : '출생지를 찾지 못함. 시·군·구 이름을 넣거나 출생지 모름을 골라야 함'];
}
const clearErr = () => document.querySelectorAll('.page .bad,.page .ferr').forEach(x => x.classList.contains('ferr') ? x.remove() : x.classList.remove('bad'));
function markErr(sel, msg) { // 빈 칸 바로 아래에 알리고 그 칸으로 옮김
  const t = $('.page ' + sel) || $('.page #ferr'), box = t.closest('.date,.row2') || t.closest('.seg') || t; t.closest('.seg')?.classList.add('bad'); if (t.tagName === 'INPUT') t.classList.add('bad');
  box.insertAdjacentHTML('afterend', `<div class="box err ferr" role="alert">${esc(msg)}</div>`); t.scrollIntoView({ block: 'center' }); t.focus({ preventScroll: true });
}
const setPlace = i => { const p = PLACES[i]; form.place = { name: `${p[0]} ${p[1]}`, lon: p[2] }; form.pq = form.place.name; };
async function savePerson() {
  if (!form.noPlace && !form.place) { const { sure } = findPlaces(form.pq, PLACES); if (sure !== null) { setPlace(sure); const e = $('.page #i-pq'); if (e) e.value = form.pq; upd('#fplace', ''); } } // 한 곳으로 정해지면 고르지 않아도 됨
  const e = formError(); clearErr(); if (e) { markErr(...e); return; }
  const b = fb(), q = C.solarDates(b, today()), L = needLeap(), id = form.id || DB.uid();
  await DB.put('person', id, { name: form.name.trim(), rel: form.rel, sex: form.sex, date: { cal: b.cal, y: b.y, m: b.m, d: b.d, leap: b.cal === 'solar' ? null : L ? b.leap : 'no', solar: q.dates.map(D => C.fmtDate(D.date)) }, time: b.noTime ? { noTime: true } : { noTime: false, h: b.h, mi: b.mi, corrected: b.corrected }, place: form.noPlace ? null : form.place, memo: form.memo.trim(), want: W.tidy(ageNow(q.dates[0].date), form.want), std: C.STANDARD });
  const at = form.place?.name; form = null; toast(at ? `저장함. 출생지는 ${at}` : '저장함'); location.hash = `#/p/${id}/chart`;
}

// ---------- 사주 화면 공통 ----------
const TABS = [['chart', '원국'], ['reading', '풀이'], ['total', '총괄'], ['day', '오늘'], ['luck', '대운'], ['year', '연운'], ['match', '궁합']];
const tabs = (id, on) => `<nav class="tabs" aria-label="보기">${TABS.map(([k, t]) => `<a href="#/p/${id}/${k}" ${k === on ? 'aria-current="page"' : ''}>${t}</a>`).join('')}</nav>`;
function pillars(P) {
  const d = P[2][0], nm = ['시주', '일주', '월주', '연주'];
  return `<div class="pillars">${rev(P).map((p, i) => `<div><h3>${nm[i]}</h3>${p ? `<span class="g">${i === 1 ? '일간' : R.god(d, p[0])}</span>${tile(p[0])}${tile(p[1])}<span class="g">${R.godZ(d, p[1])}</span>` : '<span class="g">없음</span><div class="nohour">시각<br>모름</div>'}</div>`).join('')}</div>`;
}
const picker = (p, r, i) => r.list.length < 2 ? '' : sec(note(`가능한 결과가 ${r.list.length}개임`, [...new Set(r.list.map(x => ({ term: x.near ? `${x.near.name}(${C.fmt(x.near.t)}) 전후 30분 이내라 시각이 조금만 달라도 결과가 바뀜` : `그날 ${x.chart.jie.name} 절입이 있어 시각에 따라 결과가 갈림`, clock: C.in1948Conflict(C.wall(...x.date, p.time.h || 0, p.time.mi || 0)) ? '1948년 서머타임 종료일은 자료가 서로 어긋나 두 결과를 보여줌' : '시계를 고친 날이라 같은 시각이 두 번 있었음', calendar: '달력이나 윤달이 확인되지 않음' })[x.why]).filter(Boolean))].join('<br>')), `<div class="pick">${r.list.map((x, n) => `<label class="opt"><input type="radio" name="pick" data-pick="${esc(x.key)}" ${n === i ? 'checked' : ''}><span>${esc(x.label || '결과 ' + (n + 1))}<small>${C.fmtDate(x.date)}</small></span>${mini(rev(x.chart.pillars), 26)}</label>`).join('')}</div>`, '<p class="xs">고른 결과로 아래 풀이가 바뀌며, 선택은 이 사람에게 저장됨</p>', diffTable(r));
function diffTable(r) {
  const c = r.list.slice(0, 4), it = [['연주', x => C.kor(x.chart.pillars[0])], ['월주', x => C.kor(x.chart.pillars[1])], ['일주', x => C.kor(x.chart.pillars[2])], ['시주', x => x.chart.pillars[3] ? C.kor(x.chart.pillars[3]) : '모름'], ['강약', x => R.judge(x.chart.pillars).grade], ['대운', x => x.chart.luck ? `${x.chart.luck.fwd ? '순행' : '역행'} ${x.chart.luck.num}` : '계산 못함']].map(([n, f]) => [n, c.map(f)]).filter(([, v]) => new Set(v).size > 1);
  return it.length ? `<details><summary>달라지는 항목 견주기</summary><div><table><thead><tr><th>항목</th>${c.map(x => `<th>${esc(x.label)}</th>`).join('')}</tr></thead><tbody>${it.map(([n, v]) => `<tr><th>${n}</th>${v.map(t => `<td>${t}</td>`).join('')}</tr>`).join('')}</tbody></table></div></details>` : '';
}
const MODE = { none: '23:00 적용', half: '23:30 적용', lon: '경도만 보정', sun: '진태양시' };
/** 사주 메뉴 맨 위의 단추: 태어난 시를 나누는 기준. 원국부터 궁합까지 모든 풀이와 모든 사람에게 함께 적용함 */
const SPLIT = { sun: '태어난 곳의 해 위치에 맞춘 시각으로 나눔. 자시는 태양시로 밤 11시부터임', lon: '태어난 곳의 경도만큼 고친 시각으로 나눔', none: '시계 시각을 그대로 나눔. 자시 23:00~01:00, 축시 01:00~03:00, 이렇게 두 시간씩 이어짐', half: '시를 나누는 경계를 30분씩 늦춤. 자시 23:30~01:30, 축시 01:30~03:30, 이렇게 두 시간씩 이어짐' };
function baseBar(p, x) {
  const m = DB.S.set.mode, sun = m === 'lon' ? 'lon' : 'sun', M = x?.chart.methods, k = DB.S.set.zi ? 'zi' : 'mid', L = [p.place && [sun, '태양시'], ['none', '23:00'], ['half', '23:30']].filter(Boolean), two = q => `${C.kor(M[q][k].day)}일 ${C.kor(M[q][k].hour)}시`;
  const t = !M ? '출생시각을 몰라 이 사람의 사주는 어느 기준이나 같음' : p.time.corrected ? '이미 보정한 시각으로 넣어 어느 기준이나 같음' : (!p.place && m === sun ? '출생지를 몰라 지금은 23:00 기준과 같음. ' : '') + (new Set(L.map(q => two(q[0]))).size > 1 ? `기준에 따라 달라짐: ${L.map(q => `${q[1]} <b>${two(q[0])}</b>`).join(', ')}` : `어느 기준이나 ${two('none')}로 같음`);
  return `<section class="base"><b>태어난 시를 나누는 기준</b>${seg('mode', [[sun, '태양시 보정'], ['none', '23:00 적용'], ['half', '23:30 적용']], m)}<p class="xs">${SPLIT[m]}.</p><p class="s">${t}</p></section>`;
}
const phead = p => head(esc(p.name), '#/people', `<a class="ib pdf" href="#/p/${p.id}/pdf" aria-label="PDF로 저장">PDF</a><a class="ib" href="#/edit/${p.id}" aria-label="고치기">${ic('edit')}</a>`, birthText(p));

const dayCut = (m, zi) => m === 'half' ? (zi ? '밤 11시 30분' : '밤 12시 30분') : zi ? '밤 11시' : '자정';
function chartView(p, r, i) {
  const x = r.list[i], c = x.chart, P = c.pillars, J = R.judge(P), inn = R.inner(P), cnt = [0, 0, 0, 0, 0]; P.filter(Boolean).forEach(q => { cnt[R.elOf(q[0])]++; cnt[R.elOf(q[1])]++; });
  let sun = '';
  if (c.methods && p.time.corrected) sun = sec(note('이미 보정한 시각으로 입력함', '앱이 다시 보정하지 않음'));
  else if (c.methods) {
    const k = c.zi ? 'zi' : 'mid', S = c.mode === 'lon' ? 'lon' : 'sun', V = ['none', 'half', ...(p.place ? [S] : [])], v = m => c.methods[m][k], dif = f => new Set(V.map(m => v(m)[f])).size > 1, ch = [dif('day') && '일주', dif('hour') && '시주'].filter(Boolean);
    const card = m => `<div class="${m === c.mode ? 'on' : ''}">${{ none: '보정 전 23:00', half: '보정 전 23:30' }[m] || `보정 후 ${m === 'lon' ? '경도만' : '태양시'}`}<b>${C.fmtTime(c.methods[m].t)}</b>일주 ${hj(v(m).day)}<br>시주 ${hj(v(m).hour)}${m === c.mode ? '<br>대표값' : ''}</div>`;
    const O = []; for (const m of ['none', 'half', 'lon', 'sun']) for (const z of ['mid', 'zi']) { const q = c.methods[m][z]; if (!(z === k && V.includes(m)) && (p.place || m === 'none' || m === 'half') && (q.day !== P[2] || q.hour !== P[3])) O.push(`${MODE[m]}, ${dayCut(m, z === 'zi')} 일주 변경: ${C.kor(q.day)} ${C.kor(q.hour)}`); }
    sun = sec(h2('태양시 보정 전과 후'), '<p class="s">시계 시각과 태어난 곳의 실제 해 위치는 조금 다름. 23:30은 그 차이를 30분으로 어림한 기준임.</p>', c.clock?.dst ? '<p class="s">서머타임 1시간을 먼저 뺀 시각임</p>' : '', p.place ? '' : note('출생지를 몰라 태양시로 보정하지 않음', '출생지를 넣으면 시주가 달라질 수 있음'), `<div class="cmp">${V.map(card).join('')}</div>`, ch.length ? note(`기준에 따라 ${ch.join('와 ')}가 바뀜`, `풀이는 대표값 ${hj(P[2])} ${hj(P[3])}로 함`) : '<p class="s">어느 기준이나 일주와 시주가 같음</p>', O.length ? `<details><summary>다른 방식의 결과</summary><div>${O.map(t => `<p class="s">${t}</p>`).join('')}</div></details>` : '');
  }
  if (c.methods) { // 삼명통회의 초·정. 참고로만 보임
    const k = c.zi ? 'zi' : 'mid', q = c.methods[c.mode][k], half = c.mode === 'half' && !p.time.corrected, H = halves(q, P[2][0], half ? 30 : 0), w = v => `${C.kor(v.hour)[1]}시 ${v.in < 60 ? '앞' : '뒤'} 절반`, S = c.mode === 'lon' ? 'lon' : 'sun';
    const V = p.time.corrected ? [] : [p.place && [S, S === 'lon' ? '경도만 보정' : '태양시'], ['none', '23:00'], ['half', '23:30']].filter(Boolean).map(([m, t]) => [t, w(c.methods[m][k])]), clock = p.time.corrected || c.mode === 'sun' || c.mode === 'lon' ? '보정한 시각으로' : half && c.clock.std === 510 ? '동경 135도 시각으로' : c.clock.dst ? '서머타임을 뺀 시계로' : '시계로';
    sun += sec(h2('태어난 시의 앞·뒤 절반', '참고'), `<p class="p"><b>${H.name}의 ${H.first ? '앞' : '뒤'} 절반</b>에 태어났습니다. ${clock} ${H.range} 사이입니다.</p>`, V.length && new Set(V.map(v => v[1])).size > 1 ? `<p class="s">기준에 따라 달라짐: ${V.map(v => v.join(' ')).join(', ')}</p>` : '',
      '<h3>옛 책에 있는 내용</h3>', `<p class="p">${HALF}</p>`, chips(['삼명통회 권2 논시각']), '<h3>두 기운의 차이</h3>', `<p class="p">${H.diff}</p><p class="p">${H.you}</p><p class="p">${esc(H.self)}</p>`, chips(H.basis),
      `<p class="s">두 기운의 차이는 오행과 하루의 때를 바탕으로 이 앱이 새로 쓴 해석이며 옛 책의 문장이 아님. 사주 글자와 다른 풀이는 이것으로 바뀌지 않음.${H.zi ? ` 자시의 앞 절반은 야자시, 뒤 절반은 조자시라고도 부름. ${c.zi ? `지금은 ${dayCut(half ? 'half' : 'none', true)}에 일주가 바뀌는 기준이라 앞·뒤 절반의 일주가 같음.` : `일주는 앞 절반이면 전날, 뒤 절반이면 다음 날의 것을 씀.`}` : ''}</p>`);
  }
  const u = x.unknown, L = c.luck;
  return picker(p, r, i) + sec(u ? note('출생시간이 포함되지 않음', '태어난 날까지의 여섯 글자(연·월·일주)로만 풀이함. 시간을 알면 풀이가 달라질 수 있음') : '', '<p class="s">태어난 해·달·날·시각을 두 글자씩 적은 것이 사주임. 태어난 날의 윗글자(일간)가 나를 뜻함.</p>', pillars(P), '<p class="xs">지지 아래 십신은 지장간 본기 기준</p>') + sun
    + `<div style="padding:0 20px"><a class="link" href="#/p/${p.id}/basis"><span>계산 근거 모두 보기</span>${ic('next', 22)}</a></div>`
    + (u ? sec(h2('하루 전체를 계산한 결과'), rows([['연주·월주', x.why === 'term' ? '절입으로 갈림' : '하루 내내 같음'], ['일주', C.kor(P[2])], ['대운수', L ? (L.num === L.hi.num ? L.num : `${L.num}~${L.hi.num}`) + `<br>${L.text}~${L.hi.text}` : '계산하지 못함'], ['강약', J.grade + '<br>시주 없이 판정'], ['종격·전왕격', '판정하지 않음']]), '<p class="s">밤 11시 이후나 자정 직후 출생이면 일주가 달라질 수 있음.</p>') : '')
    + sec(h2('오행 글자 수', `${P.filter(Boolean).length * 2}글자`), cnt.map((n, e) => `<div class="bar"><b>${E[e]}</b><div>${n ? `<s class="e${e}"></s>`.repeat(n) : '<span class="s">원국에 없음</span>'}</div><span>${n}</span></div>`).join(''))
    + fold('지지 속에 든 글자(지장간)', '<p class="xs">맨 앞이 본기</p>', rows(rev(P).map((q, n) => q && [['시지', '일지', '월지', '연지'][n] + ' ' + hj(q[1]), hj([...R.H[q[1]]].join(' ')) + '<br>' + [...R.H[q[1]]].map(g => R.god(P[2][0], g)).join(' · ')])))
    + fold('사주 안의 합과 충', inn.list.length ? rows(inn.list) : '<p class="s">합과 충이 없음</p>', inn.warn.length ? `<p class="s">월지나 일간의 뿌리가 ${inn.warn.join('·')}에 들어 강약이 달라질 수 있음.</p>` : '', '<p class="s">합이 되어 오행이 바뀐다고 보지 않음.</p>') + GLOSS()
    + (p.memo ? sec(h2('메모'), `<p class="p" style="white-space:pre-wrap">${esc(p.memo)}</p>`) : '');
}
function basisView(p, r, i) {
  const x = r.list[i], c = x.chart, L = c.luck, o = c.clock, li = (n, t, ...b) => `<li><span>${n}</span><div><b class="k">${t}</b>${b.join('')}</div></li>`, sm = t => `<p class="s">${t}</p>`;
  const clockT = x.unknown || !o ? sm('출생시각을 몰라 그날 전체를 계산함.') : p.time.corrected ? sm('이미 보정한 시각으로 입력하여 표준시와 서머타임을 다시 빼지 않음.') : sm(`${o.std === 540 ? '동경 135도 표준시' : '동경 127도 30분 표준시'}. ${o.dst ? '서머타임 기간이라 1시간을 뺌' : '서머타임을 적용하지 않음'}. 135도 표준시로는 ${C.fmt(o.real)}임.`);
  const k = c.zi ? 'zi' : 'mid', M = c.methods;
  return `${head('계산 근거', `#/p/${p.id}/chart`, '', esc(p.name) + (x.label ? ' · ' + esc(x.label) : ''))}<div class="body">${sec(`<ol class="steps">${li(1, '당시 표준시 확인', clockT)}${li(2, '절입 시각으로 연주·월주 결정', rows([c.ipchun && ['입춘', `${C.fmt(c.ipchun)}<br>연주 ${hj(c.year)}`], [c.jie.name, `${C.fmt(c.jie.t)}<br>월주 ${hj(c.month)}`], ['다음 절입', `${c.next.name} ${C.fmt(c.next.t)}`]]), '<p class="xs">한국천문연구원 24기 시각, 2026-12-17 판. 표의 시각은 모두 동경 135도 표준시임</p>')}${M ? li(3, '태양시 보정', p.place ? rows([[`경도 ${p.place.lon}도`, `${c.lonMin.toFixed(1)}분`], ['균시차', `${c.eot >= 0 ? '+' : ''}${c.eot.toFixed(1)}분`], ['진태양시', C.fmt(M.sun.t)]]) : sm('출생지를 몰라 보정하지 않음.'), c.mode === 'none' && p.place ? sm('23:00 기준을 골라 이 보정은 쓰지 않음.') : c.mode === 'half' ? sm('23:30 기준을 골라 이 보정은 쓰지 않음. 함께 쓰면 같은 차이를 두 번 반영하게 됨.') : '') : ''}${li(M ? 4 : 3, M ? '일주·시주 결정' : '일주 결정', sm(M ? `${p.time.corrected || c.mode === 'sun' || c.mode === 'lon' ? '' : c.mode === 'half' ? `동경 135도 시각을 23:30, 01:30, 03:30부터 두 시간씩 나눔(23:30 적용).${o.std === 510 ? ' 당시 시계는 이미 30분 늦게 맞추어져 있어 그때의 시계로는 23:00부터 나누는 것과 같음.' : ''} ` : '시계 시각을 23:00, 01:00, 03:00부터 두 시간씩 나눔(23:00 적용). '}${dayCut(p.time.corrected ? 'none' : c.mode, c.zi)}에 일주가 바뀌는 기준. 일주 ${C.kor(c.pillars[2])}, 시주 ${C.kor(c.pillars[3])}.` : `그날의 일진 ${C.kor(c.pillars[2])}을 씀. 시주는 만들지 않음.`))}${li(M ? 5 : 4, '대운수 계산', L ? sm(`${'甲丙戊庚壬'.includes(c.year[0]) ? '양년생' : '음년생'} ${c.male ? '남자' : '여자'}이므로 ${L.fwd ? '순행' : '역행'}. ${L.fwd ? '다음' : '앞'} 절입 ${L.edge.name}(${C.fmt(L.edge.t)})까지 ${Math.floor(L.gap / 1440)}일 ${Math.floor(L.gap % 1440 / 60)}시간 ${Math.round(L.gap % 60)}분. 3일을 1년으로 환산해 <b>${L.text}</b>${L.hi && L.hi.text !== L.text ? `~<b>${L.hi.text}</b>` : ''}, 대운수 <b>${L.num}${L.hi && L.hi.num !== L.num ? '~' + L.hi.num : ''}</b>.`) : sm('1920년 소한 전 출생이라 앞 절입 시각이 자료에 없어 계산하지 못함.'))}</ol>`)}
${M && !p.time.corrected ? sec(h2('방식별 비교'), `<table><thead><tr><th style="width:36%">방식</th><th>시각</th><th>자정 기준</th><th>밤 11시 기준</th></tr></thead><tbody>${(p.place ? ['none', 'half', 'lon', 'sun'] : ['none', 'half']).map(m => `<tr class="${m === c.mode ? 'on' : ''}"><th>${MODE[m]}</th><td>${C.fmtTime(M[m].t)}</td><td>${C.kor(M[m].mid.day)}<br>${C.kor(M[m].mid.hour)}</td><td>${C.kor(M[m].zi.day)}<br>${C.kor(M[m].zi.hour)}</td></tr>`).join('')}</tbody></table>`, `<p class="s">굵은 줄의 ${c.zi ? '밤 11시' : '자정'} 기준이 대표값. 위는 일주, 아래는 시주임. 23:30 적용은 일주도 30분 늦게(밤 12시 30분, 밤 11시 30분) 바뀜.</p>`) : ''}
${sec(`<p class="xs">계산기준서 ${C.STANDARD} 판 적용</p>`)}</div>${foot('chart')}`;
}
const yongRow = (t, e, g, s) => `<div class="yong"><div class="tile e${e}">${E[e]}</div><div><b>${t}</b><div class="s">${g} · ${s}</div></div></div>`;
/** 지금 대운과 볼 해. 12월에는 다음 해를 봄(연운 화면과 같음) */
function nowOf(x) { const L = x.chart.luck, t = C.nowReal(), D = C.parts(t), y = C.sajuYearNow(t) + (D[1] === 12 ? 1 : 0), n = C.luckAt(L, t), m = L ? C.luckAt(L, C.ipchun(y)) : -1; return { y, year: y <= 2051 ? C.yearPillar(y) : null, luck: n >= 0 ? L.list[n].gz : null, yearLuck: m >= 0 ? L.list[m].gz : null }; }
const jumps = L => L.length ? `<div class="jump" role="group" aria-label="풀이 바로 가기">${L.map(w => `<button type="button" data-act="wgo" data-k="${w.k}">${w.title}</button>`).join('')}</div><p class="xs">위 이름을 누르면 그 풀이로 바로 감</p>` : '<p class="s">고른 항목이 없음</p>';
const points = (t, L) => `<section class="sec" data-w="key">${h2(t, '사주를 분석해 고름')}${L.map(q => `<h3>${q.title}</h3>${para(q)}`).join('')}</section>`;
const items = (L, more = () => '') => L.map(w => `<section class="sec" data-w="${w.k}">${h2(w.title)}${w.paras.map(q => (q.title && !w.stop ? `<h3>${q.title}</h3>` : '') + para(q)).join('')}${more(w)}</section>`).join('');
function wantView(p, x, J) { // 체크를 바꾸면 바로 저장하고 아래 풀이를 다시 만듦
  const a = ageNow(x.date), now = nowOf(x), L = W.compose(x.chart.pillars, J, W.picked(a, p.want), a, now);
  return sec(h2('궁금한 운세부터 보기', `만 ${a}세`), `<p class="s">체크하면 바로 아래 풀이에 더해지고, 풀면 빠짐. ${W.group(a)}의 관심 순위대로 보여주고, 더 고른 것은 그 뒤에 둠.</p>`, wantGrid(a, p.want), jumps(L))
    + items(L, w => w.k === 'year' && !w.stop ? `<a class="link" href="#/p/${p.id}/year/${now.y}"><span>${now.y}년 자세히 보기</span>${ic('next', 22)}</a>` : '') + '<div class="gap"></div>';
}
const noHour = () => sec(note('출생시간이 포함되지 않음', '태어난 날까지(연·월·일)만으로 풀이함. 시간을 알면 풀이가 달라질 수 있음'));
function readingView(p, r, i) {
  const c = r.list[i].chart, P = c.pillars, J = R.judge(P), D = R.el(J.d), g = R.gyeok(P), t = T.reading(P, J), inn = R.inner(P), yn = b => b ? 1 : 0, G1 = more({ title: '한마디로 보면', more: MORE.grade(P, J), why: [`강약 ${J.grade}`, `득령 ${yn(J.a)}·득지 ${yn(J.b)}·득세 ${yn(J.c)}·보정 ${J.adj}`] });
  return `<section class="sec dark"><div><div style="font-size:15px">한마디로 보면</div><div class="one"><div style="font-size:26px;font-weight:700;line-height:1.35">${T.EASY[J.grade][0]}</div>${G1[0]}</div></div></section>${G1[1].replace('class="more"', 'class="more sec"')}`
    + wantView(p, r.list[i], J) + sec(h2('종합 풀이')) + paras(t.filter(x => !x.topic)) + sec(h2('분야별로 보기'), t.filter(x => x.topic).map(x => `<details><summary>${x.title}</summary><div>${para(x)}</div></details>`).join(''))
    + fold('전문 용어로 본 근거', h2('강약 판정', J.grade), `<div class="grade light">${R.GRADES.map((x, n) => `<div class="${n === J.s ? 'on' : ''}">${x}</div>`).join('')}</div>`, rows([[`득령 ${yn(J.a)}점`, `월지 ${hj(P[1][1])}는 ${R.groupOf(R.godZ(J.d, P[1][1]))}`], [`득지 ${yn(J.b)}점`, `무거운 뿌리 ${J.main}개, 가벼운 뿌리 ${J.sub}개`], [`득세 ${yn(J.c)}점`, `${J.total}글자 중 비겁·인성 ${J.k}개`], [`보정 ${J.adj}점`, `합계 ${J.sum}점`]]), inn.warn.length ? `<p class="s">월지나 뿌리가 ${inn.warn.join('·')}에 들어 강약이 달라질 수 있음.</p>` : '', '<p class="xs">등급 점수는 이 앱의 기준서에서 정한 값이며 고전에 있는 점수가 아님</p>', h2('방법별 용신', '하나로 합치지 않음'), `<div>${J.eok.map((e, n) => yongRow(`억부 용신 · ${E[e]}`, e, R.REL[J.ek[n]], R.where(P, e))).join('')}${J.jo.map(e => yongRow(`조후 용신 · ${E[e]}`, e, R.REL[(e - D + 5) % 5], R.where(P, e))).join('')}${g.map(x => x.sang.length ? x.sang.map(s => yongRow(`격국 · ${x.name}`, s.e, `상신 후보 ${s.rel}`, R.where(P, s.e))).join('') : `<div class="yong"><div><b>격국 · ${x.name}</b><div class="s">월지 밖에서 쓰임을 찾음. 상신 후보는 자동으로 고르지 않음</div></div></div>`).join('')}</div>`, J.cmp === '상충' ? note('억부와 조후가 상충함', '서로 극하는 관계임. 요약은 억부를 기준으로 하고 두 관점을 함께 적음') : J.cmp ? `<p class="s">억부와 조후: ${J.cmp}</p>` : '<p class="s">봄·가을 출생의 조후 용신은 아직 정하지 않음.</p>', J.s >= 2 && J.why.includes(0) ? `<p class="s">다른 견해: 비겁이 많을 때 식상(${E[(D + 1) % 5]})으로 기운을 빼는 것으로도 봄.</p>` : '')
    + GLOSS() + AI + aiBox(p, 'reading', r.list[i]);
}
const two2 = (d, z) => [...new Set([R.god(d, z[0]), R.godZ(d, z[1])])].map(g => T.SHORT[g]).join(', ');
const lrow = (p, l, J, cr, t) => { const w = R.luckTotal(l.gz, J), d = J.d; return `<button class="lrow ${cr ? 'cur' : ''}" data-act="luck" data-k="${esc(l.gz)}" aria-pressed="${t}">${mini([l.gz], 38)}<div><b>${l.ym}${cr ? ' · 지금' : ''}</b><div class="s">만 ${l.age}세(세는 ${+l.ym.slice(0, 4) - p.by + 1}세)</div><div style="font-size:15px">${two2(d, l.gz)}</div></div>${lvTag(w.total)}</button>`; };
let luckSel = null;
function luckView(p, r, i) {
  const x = r.list[i], c = x.chart, L = c.luck, P = c.pillars, J = R.judge(P); if (!L) return sec(note('대운을 계산하지 못함', '1920년 소한 전 출생이라 앞 절입 시각이 자료에 없음'));
  const now = C.luckAt(L, C.nowReal()), by = x.date[0], sel = L.list.find(l => l.gz === luckSel) || L.list[Math.max(0, now)], t = T.luckText(P, J, sel.gz), at = L.list.indexOf(sel), isNow = at === now, LT = F.luckTopics(P, J, sel.gz, sel.age, L.list[at - 1]?.gz, L.list[at + 1]?.gz, Array.from({ length: 10 }, (_, n) => ({ y: +sel.ym.slice(0, 4) + n, gz: C.yearPillar(+sel.ym.slice(0, 4) + n) })));
  return (L.hi && L.hi.text !== L.text ? sec(note('시작 시기가 범위로 나옴', `출생시각을 몰라 ${L.text}~${L.hi.text}임. 아래 연월은 가장 이른 값임`)) : '')
    + `<section class="sec" id="lucktop"><div style="display:flex;gap:16px;align-items:center">${mini([sel.gz], 64)}<div><div class="s">${isNow ? '지금 지나는 10년' : '고른 10년'} · ${sel.ym}부터</div><b style="font-size:22px;line-height:1.3">${two2(J.d, sel.gz)}</b><div>${t.total}</div></div></div></section>${paras(t.paras.filter(q => q.title !== '달라지기 쉬운 것'))}<div class="gap"></div>${points('이 10년에 꼭 살필 점', F.keyPoints(P, J, sel.gz, 'luck'))}<div class="gap"></div>${sec(h2('길게 보고 챙길 것', '10년'), jumps(LT))}${items(LT)}${fold('전문 용어로 본 근거', rows([['간지', `${C.kor(sel.gz)} ${hj(sel.gz)}`], ['십신', `${R.god(J.d, sel.gz[0])} · ${R.godZ(J.d, sel.gz[1])}`]]), judgeTable(t, sel.gz), rows(R.against(P, sel.gz, '대운')))}${GLOSS()}`
    + `<div class="h2" style="padding:14px 20px 10px;border-bottom:1.5px solid var(--ink)"><b>10년씩 보는 흐름</b><span>${L.fwd ? '순행' : '역행'} · 대운수 ${L.num}</span></div>${L.list.map((l, n) => lrow({ by }, l, J, n === now, l === sel)).join('')}<p class="xs" style="padding:14px 20px">누르면 그 10년의 풀이가 위에 나옴. 첫 대운은 출생 ${L.text} 뒤에 시작함. 점수와 순위는 매기지 않음.<br>다른 견해: 천간 5년, 지지 5년으로 나누어 보기도 함.</p>${AI}${aiBox(p, 'luck', x, sel.gz)}`;
}
function yearView(p, r, i, y) {
  const x = r.list[i], c = x.chart, P = c.pillars, J = R.judge(P), now = C.sajuYearNow(C.nowReal()); y = Math.min(2051, Math.max(c.sajuYear, y || (C.parts(C.nowReal())[1] === 12 ? now + 1 : now)));
  const yp = C.yearPillar(y), L = c.luck, t0 = C.ipchun(y), t1 = C.ipchun(y + 1), li = L ? C.luckAt(L, t0) : -1, lk = li >= 0 ? L.list[li] : null, nx = L && L.list.find(l => l.t > t0 && l.t < t1), t = T.yearText(P, J, yp, lk?.gz, nx), e = R.elOf(yp[0]), ag = R.against(P, yp, '연운');
  const a0 = ageNow(x.date), ay = Math.max(0, y - x.date[0]), K = W.picked(a0, p.want), more = F.important(P, J, yp, K, p.want, ay), YT = F.yearTopics(P, J, yp, K, ay, C.monthsOf(y), W.ITEMS, more);
  const a = (n) => n >= c.sajuYear && n <= 2051 ? `<a href="#/p/${p.id}/year/${n}">${n < y ? ic('back', 20) : ''}${n} ${C.kor(C.yearPillar(n))}${n > y ? ic('next', 20) : ''}</a>` : '<span></span>';
  return `<div class="year e${e}"><div class="hj">${yp[0]}<br>${yp[1]}</div><div><b>${y}</b>${two2(J.d, yp)}의 해<br>${T.total(t.total, 'year')}<br>${C.fmt(t0)} 입춘부터</div></div><div class="ynav">${a(y - 1)}${a(y + 1)}</div>`
    + paras(t.paras.filter(q => q.title !== '달라지기 쉬운 것')) + `<div class="gap"></div>` + points('이 해에 꼭 살필 점', F.keyPoints(P, J, yp, 'year', lk?.gz)) + `<div class="gap"></div>` + sec(h2('궁금한 운세로 나누어 보기', `${y}년`), `<p class="s">체크하면 바로 아래에 더해짐.${more.length ? ` 체크하지 않은 ${more.map(k => W.ITEMS[k]).join(', ')}도 이 해에 중요하게 나와 함께 넣음.` : ''} 달은 양력이며, 그 달 초(4~9일 무렵)부터 다음 달 초까지임.</p>`, wantGrid(a0, p.want, 'year'), jumps(YT)) + items(YT) + '<div class="gap"></div>' + fold('전문 용어로 본 근거', h2('사주·대운·연운 겹쳐 보기'), `<div class="over">${rev(P).map((q, n) => `<div>${['시', '일', '월', '연'][n]}${mini([q], 38)}</div>`).join('')}${lk ? `<div>대운${mini([lk.gz], 38)}</div>` : ''}<div>연운${mini([yp], 38)}</div></div>`, nx ? `<p class="s">${nx.ym}에 ${C.kor(nx.gz)} 대운으로 ${lk ? '바뀜' : '첫 대운이 시작됨'}.</p>` : '', ag.length ? rows(ag) : '<p class="s">원국과 이루는 합과 충이 없음</p>', judgeTable(t, yp)) + GLOSS() + AI + aiBox(p, 'year', x, String(y));
}
function dayView(p, r, i, s) { // 오늘의 운세. 날짜는 자정에 바뀜
  const x = r.list[i], P = x.chart.pillars, J = R.judge(P), n0 = today(), m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(s || ''), n = m && C.validSolar(+m[1], +m[2], +m[3]) ? C.dayNo(+m[1], +m[2], +m[3]) : n0, D = C.fromDay(n), z = C.gz(C.dayIdx(n * 1440)), t = F.dayParas(P, J, z), e = R.elOf(z[0]), ds = C.fmtDate(D);
  const a = (k, w) => { const q = C.fromDay(k), nm = k === n0 ? '오늘' : `${q[1]}월 ${q[2]}일`; return `<a href="#/p/${p.id}/day${k === n0 ? '' : '/' + C.fmtDate(q)}">${w < 0 ? ic('back', 20) : ''}${nm}${w > 0 ? ic('next', 20) : ''}</a>`; };
  return `<div class="year e${e}"><div class="hj">${z[0]}<br>${z[1]}</div><div><div>${n === n0 ? '오늘의 운세' : `${D[0]}년`}</div><b style="font-size:32px;margin:4px 0 10px">${D[1]}월 ${D[2]}일 ${C.weekday(...D)}요일</b>${t.line}<br>${T.total(t.total, 'day')}</div></div><div class="ynav">${a(n - 1, -1)}${n !== n0 ? a(n0, 0) : ''}${a(n + 1, 1)}</div>`
    + paras(t.paras) + sec(note('오늘의 운세 기준은 초안임', '확정한 해석기준서에는 하루 운세 규칙이 없어 대운·연운과 같은 방법을 그날에 적용함. 큰 결정은 하루 운세로 정하지 않는 것이 좋음'))
    + fold('전문 용어로 본 근거', rows([['그날의 간지(일진)', `${C.kor(z)} ${hj(z)}`], ['십신', `${R.god(J.d, z[0])} · ${R.godZ(J.d, z[1])}`]]), judgeTable(t, z), rows(R.against(P, z, '일진'))) + GLOSS() + AI + aiBox(p, 'day', x, ds);
}
/** 사주·관상·손금을 합친 총괄 풀이. 관상과 손금은 이 사람에게 보관한 가장 나중 기록을 씀 */
function totalView(p, r, i) {
  const x = r.list[i], c = x.chart, L = c.luck, P = c.pillars, t = C.nowReal(), f = FACE.last(p.id), h = PALM.last(p.id), n = C.luckAt(L, t), D = C.parts(t), y = C.sajuYearNow(t) + (D[1] === 12 ? 1 : 0), m = L ? C.luckAt(L, C.ipchun(y)) : -1, need = [!f && ['face', '관상'], !h.length && ['palm', '손금']].filter(Boolean);
  const S = TOTAL.compose({ P, face: f?.shape, palms: h, now: { luck: n >= 0 ? L.list[n].gz : null, next: L && n >= 0 ? L.list[n + 1] : null, y, year: y <= 2051 ? C.yearPillar(y) : null, yearLuck: m >= 0 ? L.list[m].gz : null, age: D[0] - x.date[0] + 1 } });
  return sec(`<div class="have">${[['사주', true], ['관상', !!f], ['손금', h.length > 0]].map(([k, ok]) => `<span class="${ok ? 'on' : ''}">${k} ${ok ? '넣음' : '아직 없음'}</span>`).join('')}</div>`, need.length ? `<p class="s">${need.map(k => k[1]).join('과 ')}을 보면 이 글에 저절로 더해짐. 지금은 있는 것만으로 풀이함.</p><div class="row2">${need.map(([k, w]) => `<button class="btn line" data-act="tgo" data-v="${k}" data-k="${p.id}">${w} 보기</button>`).join('')}</div>` : '', f && !FORM[f.shape.form] ? '<p class="s">관상에서 얼굴형을 고르지 않아 "마음과 얼굴이 만나는 자리"는 빠짐. 얼굴형을 골라 다시 보관하면 더해짐.</p>' : '')
    + FACE.lay(S) + GLOSS() + `<div class="ai">${TOTAL.END}</div>`;
}
function totalList() { // 관상·손금 메뉴의 총괄: 사람을 고름. 고르기 전에는 이름을 보이지 않음
  const L = people(), p = cur && DB.get(cur);
  return `${head('관상·손금')}<div class="body">${sec(FACE.kinds('total'), note('사주·관상·손금을 합친 풀이입니다', '재미로 보는 글이며 앞날을 알 수 없습니다. 관상이나 손금이 아직 없어도 있는 것만으로 볼 수 있습니다.'), L.length ? `<div class="f"><label for="tw">누구의 총괄 풀이를 볼까요</label><select id="tw" data-in="tw"><option value="">고르기</option>${L.map(x => `<option value="${x.id}">${esc(x.name)} (${esc(x.rel)})</option>`).join('')}</select></div>` : '<p class="s">인물을 먼저 저장해야 함</p>')}${p ? `<a class="person" href="#/p/${p.id}/total"><div><b>${esc(p.name)}</b> <span class="r">${esc(p.rel)}</span><div class="b">${['사주', FACE.last(p.id) && '관상', PALM.last(p.id).length && '손금'].filter(Boolean).join(' · ')}</div></div>${ic('next', 20)}</a>` : ''}</div>${foot('face')}`;
}
let kind = {};
function matchView(p, r, i, oid) {
  const o = oid && DB.get(oid); if (!o || o.id === p.id) { const L = people().filter(x => x.id !== p.id); return sec(h2('누구와의 사이를 볼까요'), '<p class="s">가족, 친구, 직장 동료, 거래 상대 등 저장한 사람이면 누구나 볼 수 있음</p>', L.length ? `<div class="f"><label for="mp">상대</label><select id="mp" data-in="mp"><option value="">고르기</option>${L.map(x => `<option value="${x.id}">${esc(x.name)} (${esc(x.rel)})</option>`).join('')}</select></div>` : '<p class="s">비교할 사람을 먼저 저장해야 함</p>'); }
  const q = calc(o), A = r.list[i], B = q.list[chosen(o, q)], PA = A.chart.pillars, PB = B.chart.pillars, M = R.pairJudge(PA, PB), K = kind[p.id + o.id] || kind[o.id + p.id] || T.kindOf(p.rel, o.rel), nw = C.nowReal(), lk = x => { const l = x.chart.luck, n = C.luckAt(l, nw); return n < 0 ? '아직 시작 전' : `${two2(x.chart.pillars[2][0], l.list[n].gz)}<br>${R.luckTotal(l.list[n].gz, R.judge(x.chart.pillars)).total}`; };
  const who = (x, P) => `<div style="display:flex;flex-direction:column;gap:8px;align-items:center"><b>${esc(x.name)}</b>${mini(rev(P), 36)}</div>`, sup = (n, m, s) => rows(s.map(z => [`${esc(n)}의 ${z.how} ${E[z.y]}`, `${esc(m)}에게 ${z.lv === '없음' ? '드러나지 않음' : `${z.lv} (${z.n}개 중 ${z.k}개)`}`]));
  const el = R.el(PA[2][0]), e2 = R.el(PB[2][0]), rl = [`둘 다 ${E[el]}`, `${E[el]}가 ${E[e2]}를 생함`, `${E[el]}가 ${E[e2]}를 극함`, `${E[e2]}가 ${E[el]}를 극함`, `${E[e2]}가 ${E[el]}를 생함`][M.r].replace(/([목금])가/, '$1이').replace(/(화|토|수)를|([목금])를/, (m, a, b) => a ? a + '를' : b + '을');
  return sec(`<div class="row2">${who(p, PA)}${who(o, PB)}</div>`, `<a class="btn soft" href="#/p/${p.id}/match">상대 바꾸기</a>`, seg('kind', T.KINDS.map(k => [k, k]), K), (!PA[3] || !PB[3]) ? note('출생시간이 포함되지 않음', `${[!PA[3] && p, !PB[3] && o].filter(Boolean).map(z => esc(z.name)).join(', ')}: 태어난 날까지(연·월·일)만으로 봄. 시간을 알면 풀이가 달라질 수 있음`) : '', (r.list.length > 1 || q.list.length > 1) ? '<p class="s">가능한 결과가 여럿인 사람은 원국 화면에서 고른 결과로 봄.</p>' : '')
    + paras(T.pairText(M, K, p.name, o.name))
    + sec(h2('두 사람이 지금 지나는 10년'), rows([[esc(p.name), lk(A)], [esc(o.name), lk(B)]]))
    + sec(note('궁합 기준은 초안임', '아직 확정하지 않은 기준서로 풀이함. 점수나 좋고 나쁨의 등급은 매기지 않으며, 사이가 잘되고 안되고를 정해 주는 것이 아님'))
    + fold('전문 용어로 본 근거', h2('두 사람의 일간', M.gan), `<div style="display:grid;grid-template-columns:72px 1fr 72px;gap:12px;align-items:center">${tile(M.a)}<div style="text-align:center;font-size:16px;line-height:1.6"><b>${rl}</b><br>${esc(p.name)}에게 ${hj(M.b)}은 ${M.ab}<br>${esc(o.name)}에게 ${hj(M.a)}은 ${M.ba}</div>${tile(M.b)}</div>`, h2('용신별로 채우는 정도'), sup(p.name, o.name, M.s1), sup(o.name, p.name, M.s2), h2('그 밖의 합과 충', '앞이 ' + esc(p.name)), rows(M.list), '<p class="s">대부분의 두 사람에게 합과 충이 함께 나타남. 풀이의 결론에는 쓰지 않으며, 합이 되어 오행이 바뀐다고 보지 않음.</p>') + GLOSS() + AI + aiBox(p, 'match', A, o.id + '|' + K, B);
}

// ---------- PDF로 저장 ----------
// PC는 고른 폴더에 바로 저장함. 휴대폰 브라우저는 폴더에 직접 쓸 수 없어 공유 창으로 드라이브에 보냄
const PARTS = [['원국', chartView], ['풀이', readingView], ['총괄', totalView], ['오늘', dayView], ['대운', luckView], ['연운', yearView]];
let pdf = {}, pdfDir = null;
function pdfPage(p) {
  if (pdf.id !== p.id && !pdf.busy) pdf = { id: p.id }; const b = pdf.busy ? 'disabled' : '', mine = pdf.id === p.id;
  return `${head('PDF로 저장', `#/p/${p.id}/chart`, '', esc(p.name))}<div class="body">${sec(h2('담는 내용'), `<p class="p">${PARTS.map(k => k[0]).join(', ')}을 요약과 함께 한 파일로 만듦. 접어 둔 내용도 모두 펼쳐 넣음.</p>`, '<p class="s">오늘은 만드는 날, 대운은 지금 지나는 10년, 연운은 올해(12월에는 다음 해)의 풀이임. 궁합은 넣지 않음.</p>')}
${canDir ? sec(h2('저장할 폴더'), rows([['폴더', pdfDir ? esc(pdfDir.name) : '아직 고르지 않음']]), `<button class="btn" data-act="pdfsave" ${b}>${pdf.busy || (pdfDir ? 'PDF로 저장' : '폴더를 고르고 저장')}</button>`, pdfDir ? `<button class="btn soft" data-act="pdfdir" ${b}>폴더 바꾸기</button>` : '<p class="s">폴더는 처음 한 번만 고름. 다음부터는 그 폴더에 바로 저장함.</p>')
    : sec(h2('만들어 보내기'), pdf.file && mine ? `<button class="btn" data-act="pdfsend">드라이브로 보내기(공유)</button><p class="s">공유 창에서 드라이브(Drive)를 누르고, 위치(Location)에서 저장할 폴더를 고른 뒤 저장(Save)을 누름.</p><button class="btn soft" data-act="pdfdown">이 기기에 내려받기</button>` : `<button class="btn" data-act="pdfmake" ${b}>${pdf.busy || 'PDF 만들기'}</button><p class="s">다 만들면 보내기 단추가 나옴.</p>`)}
${pdf.done && mine ? sec(`<div class="box" role="status">${esc(pdf.done)}</div>`) : ''}${sec('<p class="s">PDF는 암호로 잠기지 않으며 이름과 출생정보가 들어 있음. 다른 사람에게 보낼 때 조심해야 함.</p>')}</div>${foot('chart')}`;
}
async function makePdf() {
  const p = DB.get(cur), r = calc(p), i = chosen(p, r), S = DB.S, say = t => { pdf.busy = t + '…'; if (DB.S && location.hash.endsWith('/pdf')) render(true); }; if (r.error) throw new Error(r.error);
  pdf = { id: p.id }; say('풀이를 모으는 중');
  try {
    const [M, D] = await Promise.all([import('./pdf.js'), import('./pdfdoc.js')]), t = C.parts(C.nowReal()), nm = stamp() + '_사주풀이_' + p.name.replace(/[\\/:*?"<>|\s.]+/g, '_') + '.pdf', birth = birthText({ ...p, place: p.place && { name: p.place.name.replace(/&/g, '') } });
    const o = await M.make(D.build({ name: p.name, birth, made: `${C.fmtDate(t.slice(0, 3))} ${two(t[3])}:${two(t[4])}`, views: PARTS.map(([n, f]) => [n, f(p, r, i)]) }), { title: `${p.name} 사주 풀이`, foot: 'AI가 작성한 참고용 풀이임', say });
    if (DB.S !== S) return null; pdf.file = new File([o.blob], nm, { type: 'application/pdf' }); pdf.info = `${o.pages}쪽, ${o.size}`; return pdf.file;
  } finally { pdf.busy = ''; if (DB.S !== S) pdf = {}; }
}
async function pickPdfDir() { pdfDir = await showDirectoryPicker({ id: 'sajupdf', mode: 'readwrite' }); await DB.kvSet('pdfdir', pdfDir); }
async function savePdf() {
  if (pdf.busy) return; if (!pdfDir) await pickPdfDir();
  if ((await pdfDir.queryPermission({ mode: 'readwrite' })) !== 'granted' && (await pdfDir.requestPermission({ mode: 'readwrite' })) !== 'granted') return toast('폴더를 쓸 수 있게 허용해야 함');
  try {
    const f = await makePdf(); if (!f) return;
    try { const w = await (await pdfDir.getFileHandle(f.name, { create: true })).createWritable(); await w.write(f); await w.close(); } catch (e) { if (e.name !== 'NotFoundError') throw e; pdfDir = null; await DB.kvDel('pdfdir'); throw new Error('고른 폴더가 없어졌음. 폴더를 다시 골라야 함'); }
    pdf.done = `"${pdfDir.name}" 폴더에 저장함: ${f.name} (${pdf.info})`; pdf.file = null; toast('PDF를 저장함');
  } finally { if (DB.S) render(true); }
}
const downPdf = () => { const a = document.createElement('a'); a.href = URL.createObjectURL(pdf.file); a.download = pdf.file.name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 60000); toast('내려받기 폴더에 저장함'); };
async function sendPdf() {
  const f = pdf.file; if (!navigator.canShare?.({ files: [f] })) return downPdf();
  try { await navigator.share({ files: [f] }); } catch (e) { if (e.name === 'AbortError') return toast('보내지 않음'); throw e; }
}

// ---------- AI ----------
const packJ = P => { const J = R.judge(P), t = T.reading(P, J); return { 간지: { 연주: P[0], 월주: P[1], 일주: P[2], 시주: P[3] || '모름' }, 십신: P.map((p, i) => p && { 자리: ['연', '월', '일', '시'][i], 천간: i === 2 ? '일간' : R.god(J.d, p[0]), 지지: R.godZ(J.d, p[1]), 지장간: [...R.H[p[1]]].map(g => g + ' ' + R.god(J.d, g)) }).filter(Boolean), 강약: J.grade, 억부용신: J.eok.map((e, i) => `${E[e]}(${R.REL[J.ek[i]]})`), 조후용신: J.jo.map(e => E[e]), 억부와조후: J.cmp || '조후 미정', 격국: R.gyeok(P).map(g => ({ 이름: g.name, 다루는법: g.way, 상신후보: g.sang.map(s => `${s.rel}(${E[s.e]})`) })), 특수: J.sp || '없음', 합충: R.inner(P).list.map(x => x.join(' ')), 십신별힘: t.filter(x => x.topic).map(x => x.basis[0]) }; };
const packL = (P, z, n) => { const J = R.judge(P); return { 간지: z, 십신: [R.god(J.d, z[0]), R.godZ(J.d, z[1])], 판정: R.luckTotal(z, J).rows.map(r => `${r.how} ${E[r.y]}: 천간 ${r.v[0]}, 지지 ${r.v[1]}`), 종합: R.luckTotal(z, J).total, 원국과작용: R.against(P, z, n).map(x => x.join(' ')) }; };
const aiId = (p, k, x, a) => ['ai', p.id, k, x.key, a || ''].join(':');
const sigOf = (...P) => JSON.stringify([P, '2612221646']); // 간지를 정하는 규칙이 그대로라 기준서 판이 바뀌어도 받아 둔 AI 풀이를 계속 보임
let busy = null;
function aiBox(p, k, x, a, B) {
  const s = DB.get(aiId(p, k, x, a)), sig = sigOf(x.chart.pillars, B?.chart.pillars), ok = s && s.sig === sig; aiBox.last = { p, k, x, a, B };
  const old = ok ? `${s.paras.map(q => `<h3 style="font-size:18px">${esc(q.title)}</h3>${para(q)}`).join('')}${s.dropped?.length ? `<p class="s">검사에 걸려 뺀 문단: ${s.dropped.map(esc).join(' / ')}</p>` : ''}<p class="xs">${new Date(s.at).toLocaleString('ko-KR')}에 작성함. AI가 작성한 참고용 풀이입니다.</p>` : '';
  return `<div class="gap"></div>${sec(h2('AI 상세 풀이', '선택 기능'), old, busy ? `<div class="box" id="aibusy" role="status">${esc(busy)}…</div>` : DB.S.ai.key ? `<button class="btn line" data-act="ai">${ok ? '다시 쓰기' : 'AI로 자세히 풀이하기'}</button>` : '<p class="s">위 풀이는 앱에 들어 있는 문장으로 만들어 인터넷 없이도 나옴. 더 자세한 문장이 필요하면 자료 메뉴에서 AI 키를 넣어야 함.</p>', '<p class="xs">AI에는 간지와 판정값만 보냄. 이름과 출생정보는 보내지 않음</p>')}`;
}
async function runAI() {
  if (busy) return; const { p, k, x, a, B } = aiBox.last, P = x.chart?.pillars; let data, nm;
  if (k === 'reading') { nm = '종합 사주'; data = packJ(P); }
  if (k === 'luck') { nm = '대운 10년'; data = { 원국: packJ(P), 대운: packL(P, a, '대운') }; }
  if (k === 'year') { nm = '연간 운세'; const l = x.chart.luck, n = C.luckAt(l, C.ipchun(+a)); data = { 원국: packJ(P), 대운: n >= 0 ? packL(P, l.list[n].gz, '대운') : '시작 전', 연운: packL(P, C.yearPillar(+a), '연운') }; }
  if (k === 'day') { nm = '오늘의 운세'; data = { 원국: packJ(P), 일진: packL(P, C.gz(C.dayIdx(C.dayNo(...a.split('-').map(Number)) * 1440)), '일진') }; }
  if (k === 'match') { const Q = B.chart.pillars, M = R.pairJudge(P, Q); nm = `두 사람의 관계(${a.split('|')[1]})`; const s = z => z.map(t => `${t.how} ${E[t.y]} ${t.lv}`); data = { 관계의종류: a.split('|')[1], 첫째: packJ(P), 둘째: packJ(Q), 일간관계: M.gan, 첫째가볼때: M.ab, 둘째가볼때: M.ba, 일지관계: M.ji, 첫째용신의채움: s(M.s1), 둘째용신의채움: s(M.s2) }; }
  if (k === 'yi') { nm = '주역점'; data = x.pack; }
  if (k === 'tarot') { nm = '타로 카드'; data = x.pack; }
  if (k === 'heluo') { nm = '하락이수'; data = x.pack; }
  const id = aiId(p, k, x, a), step = s => { busy = s; const b = $('#aibusy'); if (b) b.textContent = s + '…'; };
  busy = '준비하는 중'; render(true);
  let mod; try { mod = await import('./ai.js'); const r = await mod.write(DB.S.ai.key, nm, data, step); if (DB.S) await DB.put('ai', id, { ...r, sig: sigOf(P, B?.chart.pillars), at: Date.now() }); }
  catch (e) { toast(mod ? mod.explain(e) : 'AI 기능을 불러오지 못함. 앱을 닫았다가 다시 열어야 함'); }
  busy = null; if (DB.S) render(true);
}

// ---------- 주역 ----------
const HX = Object.fromEntries(YI.map(h => [h[0], h])), LN = (b, n) => n === 0 ? '괘사' : n === 7 ? (b[0] === '1' ? '용구' : '용육') : (y => n === 1 ? '초' + y : n === 6 ? '상' + y : y + ['', '', '이', '삼', '사', '오'][n])(b[n - 1] === '1' ? '구' : '육');
const hexa = (b, mv = []) => `<div class="hexa" role="img" aria-label="${HX[b][2]}괘">${[5, 4, 3, 2, 1, 0].map(i => `<div class="${b[i] === '1' ? 'y' : 'n'} ${mv.includes(i + 1) ? 'm' : ''}"></div>`).join('')}</div>`;
const hexcol = (b, mv, t, s = '') => `<div class="hexcol"><b>${t}</b>${hexa(b, mv)}<div>${hj(HX[b][1])}<br>${HX[b][2]}괘<br>위 ${R.TRIK[R.triOf(b.slice(3))]} · 아래 ${R.TRIK[R.triOf(b.slice(0, 3))]}${s ? '<br>' + s : ''}</div></div>`;
const gist = (b, n) => HX[b][4][n];
const yitabs = on => `<div style="padding:0 20px 8px">${seg('yitab', [['heluo', '하락이수'], ['cast', '주역점'], ['tarot', '타로']], on)}</div>`;
/** 주역점·타로의 지난 기록: 단추를 눌러야 나옴. 앱을 닫거나 잠그면 다시 감춤 */
const past = new Set(), pastBtn = (k, n) => `<button class="btn soft" data-act="past" data-k="${k}" aria-expanded="${past.has(k)}">${past.has(k) ? '지난 기록 감추기' : `지난 기록 ${n}건 보기`}</button>`;
const FIELDS = ['일', '관계', '배움', '생활'];
let ask = { q: '', field: '일', how: 'hand', v: [] };
const YN = { 6: '6 노음', 7: '7 소양', 8: '8 소음', 9: '9 노양' };
/** 이 질문으로 괘를 볼 수 없는 까닭: none 질문이 없음, danger 힘든 말, stop 보지 않는 질문. 던지기 단추 자리에 까닭을 남겨 두어 멈춘 것처럼 보이지 않게 함 */
const castGate = () => !ask.q.trim() ? 'none' : mood(ask.q) === 'danger' ? 'danger' : blocked(ask.q.trim()) ? 'stop' : '';
const gateBox = g => `${g === 'none' ? note('질문을 먼저 적어야 함', '위의 칸에 질문을 적으면 동전을 던질 수 있음.') : g === 'danger' ? note('지금은 괘를 보지 않음', '괘보다 사람과 이야기하는 것이 먼저입니다.') : note('이 질문으로는 괘를 보지 않음', '질문 아래의 바꾸어 물을 질문을 누르거나 질문을 고치면 이어서 할 수 있음.')}<button class="btn" data-act="askq">${g === 'none' ? '질문 적으러 가기' : '질문으로 돌아가기'}</button>`;
const tossHelp = () => { const n = ask.v.length; return `<p class="s">${n === 6 ? '여섯 번을 모두 던짐. "괘 보기"를 누르면 풀이가 나옴' : n ? `앞으로 ${6 - n}번 더 던지면 풀이를 볼 수 있음` : '동전 세 개를 여섯 번 던져야 풀이를 볼 수 있음'}</p>`; };
const castBox = () => `${h2('동전 던지기', ask.v.length < 6 ? `6번 중 ${ask.v.length + 1}번째` : '모두 던짐')}${seg('how', [['hand', '직접 던져 입력'], ['app', '앱이 던짐']], ask.how)}<div style="display:flex;flex-direction:column;gap:9px">${[5, 4, 3, 2, 1, 0].map(i => { const v = ask.v[i]; return `<div class="cast"><span>${i + 1}번째</span><div class="${v ? (v % 2 ? 'y' : 'n') : 'o'}"></div><span>${v ? YN[v] : ''}</span></div>`; }).join('')}</div>${castGate() ? gateBox(castGate()) : tossHelp() + (ask.v.length < 6 ? (ask.how === 'hand' ? `<b style="font-size:15px">동전 세 개 중 앞면이 몇 개 나왔는가</b><div class="coins">${[0, 1, 2, 3].map(n => `<button data-act="coin" data-n="${n}"><b>${n}개</b>합 ${6 + n}</button>`).join('')}</div>` : `<button class="btn" data-act="toss">${ask.v.length + 1}번째 던지기</button>`) : `<button class="btn" data-act="oracle">괘 보기</button>`)}${ask.v.length ? '<button class="btn soft" data-act="undo">마지막 것 지우기</button>' : ''}`;
const same = q => { const n = s => s.replace(/[\s?.,!]/g, ''); return n(q) ? DB.list('yi').filter(r => n(r.q) === n(q)) : []; };
const sameBox = () => { const s = same(ask.q); return askBox(ask.q, { note, esc, what: '괘', same: s.length ? note(`같은 질문의 기록 ${s.length}건`, '거듭 묻기보다 앞선 결과를 먼저 보는 것이 좋음<br>' + s.map(r => `<a href="#/oracle/${r.id}" style="text-decoration:underline">${new Date(r.at).toLocaleDateString('ko-KR')} ${HX[R.castRead(r.v).a][2]}괘</a>`).join('<br>')) : '' }); };
function askView() {
  const L = DB.list('yi').sort((a, b) => b.at - a.at);
  return `${head('주역·타로')}${yitabs('cast')}<div class="body">${sec(`<div class="f"><label for="qq">한 번에 한 가지만 묻기</label><textarea id="qq" rows="3" data-in="ask" placeholder="예: 이번 일을 어떤 방식으로 진행하는 것이 좋은가">${esc(ask.q)}</textarea></div>`, `<div id="same">${sameBox()}</div>`, always(), `<div class="f"><div class="l">질문 분야</div>${seg('field', FIELDS.map(x => [x, x]), ask.field)}</div>`, '<p class="s">질병, 수명, 투자 수익, 합격, 소송 결과는 주역으로 판단하지 않는 내용입니다. 질문은 이 앱 안에만 저장하고 AI에는 분야와 괘만 보냄.</p>')}<div class="gap"></div><section class="sec" id="cast">${castBox()}</section>${L.length ? '<div class="gap"></div>' + sec(h2('지난 기록', L.length + '건'), pastBtn('yi', L.length)) + (!past.has('yi') ? '' : L.map(r => { const c = R.castRead(r.v); return `<a class="person" href="#/oracle/${r.id}"><div><b>${esc(r.q)}</b><div class="b">${new Date(r.at).toLocaleDateString('ko-KR')} · ${r.field} · ${HX[c.a][2]}${c.n ? ' → ' + HX[c.b][2] : ''}</div></div>${ic('next', 20)}</a>`; }).join('')) : ''}</div>${foot('yi')}`;
}
const RULE = ['변효가 없으면 본괘의 괘사를 읽음', '변효가 1개이면 본괘의 그 효사를 읽음', '변효가 2개이면 본괘의 두 효사를 읽고 위쪽 효를 중심으로 봄', '변효가 3개이면 두 괘의 괘사를 함께 읽음. 초효가 변하면 본괘, 아니면 지괘가 중심임', '변효가 4개이면 지괘의 변하지 않은 두 효사를 읽고 아래쪽 효를 중심으로 봄', '변효가 5개이면 지괘의 변하지 않은 효사를 읽음', '여섯 효가 모두 변하면 지괘의 괘사를 읽음. 건괘는 용구, 곤괘는 용육을 읽음'];
const lineBox = (b, n, t, basis) => sec(h2(t), `<p class="p">${esc(gist(b, n))}.</p>`, chips(basis), `<details><summary>원문 보기</summary><div><p class="hj orig">${HX[b][3][n]}</p></div></details>`);
function oracleView(id) {
  const r = DB.get(id); if (!r) return head('기록이 없음', '#/yi') + foot('yi');
  const c = R.castRead(r.v), b = w => w === '본괘' ? c.a : c.b, N = w => HX[b(w)][2];
  const pack = { 질문분야: r.field, 본괘: `${HX[c.a][1]}(${N('본괘')}) ${gist(c.a, 0)}`, 변효: c.mv.length ? c.mv.map(n => n + '효') : '없음', 지괘: c.n ? `${HX[c.b][1]}(${N('지괘')}) ${gist(c.b, 0)}` : '없음', 읽을구절: c.p.map(([w, n], i) => ({ 중심: i === 0, 자리: `${w} ${LN(b(w), n)}`, 원문: HX[b(w)][3][n], 뜻: gist(b(w), n) })) };
  return `${head('주역점 결과', '#/yi', '', `${r.field} · ${esc(r.q)}`)}<div class="body"><div class="hexbox" style="--hw:112px">${hexcol(c.a, c.mv, '지금(본괘)')}${c.n ? ic('next', 30) + hexcol(c.b, c.mv, '바뀐 뒤(지괘)') : ''}</div>
${c.p[0][0] === '본괘' && c.p[0][1] === 0 ? '' : lineBox(c.a, 0, '지금 상황', [`본괘 ${N('본괘')}`, '괘사'])}
${c.p.map(([w, n], i) => lineBox(b(w), n, i ? '함께 새겨 볼 말' : '가장 중요한 말', [`${w} ${N(w)}`, LN(b(w), n)])).join('')}
${c.n && !c.p.some(([w, n]) => w === '지괘' && n === 0) ? lineBox(c.b, 0, '앞으로 나아갈 방향', [`지괘 ${N('지괘')}`, '괘사']) : ''}
${c.n > 1 && c.n < 6 ? sec(`<details><summary>나머지 구절</summary><div>${c.mv.filter(n => !c.p.some(([w, k]) => w === '본괘' && k === n)).map(n => `<p class="p"><b>${LN(c.a, n)}</b> ${esc(gist(c.a, n))}.</p>`).join('') || '<p class="s">위에서 모두 읽음</p>'}</div></details>`) : ''}
${fold('이 구절을 고른 방법', rows([['동전의 합(아래부터)', r.v.join(' · ')], ['변효', c.mv.length ? c.mv.map(n => n + '효').join(', ') : '없음'], ['읽을 구절', c.p.map(([w, n]) => `${w} ${N(w)}의 ${LN(b(w), n)}`).join('<br>')]]), `<p class="s">${RULE[c.n]}(주희의 규칙). 붉은 효가 변효임.</p>`)}
${sec('<p class="p">괘는 결과를 예언하지 않으며, 지금 살필 점과 취할 태도를 생각하는 자료로 봅니다.</p>')}${AI}${aiBox({ id }, 'yi', { key: 'r', pack, chart: { pillars: r.v } })}${sec('<button class="btn red" data-act="delyi">이 기록 삭제</button>')}</div>${foot('yi')}`;
}
function heluoView(id) {
  const L = people(), p = (id && DB.get(id)) || (cur && DB.get(cur)), sel = `<div class="f"><label for="hp">인물</label><select id="hp" data-in="hp"><option value="">고르기</option>${L.map(x => `<option value="${x.id}" ${p && x.id === p.id ? 'selected' : ''}>${esc(x.name)} (${esc(x.rel)})</option>`).join('')}</select></div>`;
  const wrap = b => `${head('주역·타로')}${yitabs('heluo')}<div class="body">${sec(sel)}${b}</div>${foot('yi')}`;
  if (!p) return wrap(sec('<p class="s">저장한 사람을 고르면 하락이수를 보여줌. 사람과 관계없이 한 가지 일을 물으려면 주역점을 씀.</p>'));
  const r = calc(p), x = r.list[chosen(p, r)], c = x.chart, P = c.pillars;
  if (!P[3]) return wrap(sec(note('출생시각이 있어야 볼 수 있음', '시주까지 모두 수로 바꾸는 방식이기 때문임. 주역점은 쓸 수 있음'), '<button class="btn line" data-act="tocast">주역점 보기</button>', `<a class="btn soft" href="#/edit/${p.id}">출생시각 입력</a>`));
  const lu = C.solarToLunar(...x.date), H = R.heluo(P, p.sex === 'm', c.sajuYear, C.winterHalf(c.clock.real), lu.m % 2 === 1), age = C.parts(C.nowReal())[0] - x.date[0] + 1, now = H.run.findIndex(q => age >= q.from && age <= q.to), S = H.run[now], six = H.run.filter(q => q.nm === '선천'), mid = six[5].to;
  const pack = { 방식: '통행본 하락이수, 참고용', 선천괘: `${HX[H.h][1]}(${HX[H.h][2]}) ${gist(H.h, 0)}`, 선천원당: `${LN(H.h, H.pos)} ${gist(H.h, H.pos)}`, 후천괘: `${HX[H.h2][1]}(${HX[H.h2][2]}) ${gist(H.h2, 0)}`, 후천원당: `${LN(H.h2, H.pos2)} ${gist(H.h2, H.pos2)}` };
  const num = (n, m, k, t) => { let v = n; while (v > m) v -= m; return `${n}${v < n ? ` − ${n - v} = ${v}` : ''} → ${k} → ${hj(t)}`; };
  return wrap(sec(`<div style="display:flex;justify-content:space-between;align-items:center"><b style="font-size:18px">${esc(p.name)}</b>${mini(rev(P))}</div>`, note('참고용', '전해지는 수 체계가 둘이며 대부분 다른 괘가 나옴. 통행본으로 계산했고 원전은 아직 대조하지 못함'), H.special ? note('유파에 따라 결과가 달라질 수 있음', H.special + '에 해당함') : '', `<div class="two">${hexcol(H.h, [H.pos], '선천괘', `원당 ${H.pos}효<br><span class="xs">1~${mid}세</span>`)}${hexcol(H.h2, [H.pos2], '후천괘', `원당 ${H.pos2}효<br><span class="xs">${mid + 1}세부터</span>`)}</div>`, '<p class="xs">나이는 세는나이. 붉은 효가 원당효임</p>')
    + lineBox(H.h, 0, `${mid}세까지의 바탕`, [`선천괘 ${HX[H.h][2]}`, '괘사']) + lineBox(H.h, H.pos, `${mid}세까지 새길 말`, [`선천괘 ${HX[H.h][2]}`, `원당 ${LN(H.h, H.pos)}`]) + lineBox(H.h2, 0, `${mid + 1}세부터의 바탕`, [`후천괘 ${HX[H.h2][2]}`, '괘사']) + lineBox(H.h2, H.pos2, `${mid + 1}세부터 새길 말`, [`후천괘 ${HX[H.h2][2]}`, `원당 ${LN(H.h2, H.pos2)}`])
    + sec(h2('지금 지나는 시기', '참고'), `<div class="ages">${H.run.map((q, n) => `<div class="${q.nm === '후천' ? 'l' : ''} ${n === now ? 'on' : ''}" style="flex:${q.to - q.from + 1}">${q.from}</div>`).join('')}</div>`, S ? `<p class="p">지금은 ${S.from}세부터 ${S.to}세까지의 시기로 봅니다. ${esc(gist(S.nm === '선천' ? H.h : H.h2, S.line))}.</p>${chips([`${S.nm}괘 ${S.line}효`])}` : '', '<p class="s">6년이나 9년씩 나누어 봄. 사주의 대운과 나이 구분이 다르며, 원전 대조 전이라 참고로만 표시함.</p>')
    + fold('괘가 나온 계산', rows([['천수', num(H.t, 25, H.tn, H.tt)], ['지수', num(H.d, 30, H.dn, H.dd)], H.five && ['나온 수가 5일 때', `${H.u} ${H.yang ? '양년생' : '음년생'} ${p.sex === 'm' ? '남자' : '여자'} 규칙`], ['위아래', `${H.yang ? '양년생' : '음년생'} ${p.sex === 'm' ? '남자' : '여자'}, ${(p.sex === 'm') === H.yang ? '천수' : '지수'} 괘가 위`], ['원당효', `${T.KN(H.hour)}시, ${H.day ? '양효' : '음효'}를 아래부터 셈`]])) + AI + aiBox({ id: p.id }, 'heluo', { key: x.key, pack, chart: { pillars: P } }));
}

// ---------- 타로 ----------
const TAROTUI = makeTarot({ $, esc, DB, head, foot, tabs: yitabs, sec, h2, note, chips, seg, fold, rows, ic, toast, upd: (s, h) => upd(s, h), press: b => press(b), aiBox, AI, dropAI: id => dropAI(id), past, pastBtn });

// ---------- 자료 ----------
const when = t => t ? new Date(t).toLocaleString('ko-KR', { dateStyle: 'medium', timeStyle: 'short' }) : '아직 없음';
const canDir = 'showDirectoryPicker' in window && !matchMedia('(pointer:coarse)').matches; let dir = null;
let prompt = null; addEventListener('beforeinstallprompt', e => { e.preventDefault(); prompt = e; if (DB.S) render(true); }); addEventListener('appinstalled', () => { prompt = null; if (DB.S) render(true); });
const installed = () => matchMedia('(display-mode:standalone)').matches || navigator.standalone;
const installBar = () => prompt && !installed() ? `<div style="padding:0 20px 12px"><button class="btn gold" style="width:100%" data-act="install">이 기기에 앱으로 설치</button></div>` : '';
const dataView = () => {
  const s = DB.S, sy = s.sync;
  return `${head('자료')}<div class="body"><section class="sec dark"><div style="display:flex;justify-content:space-between;align-items:center;gap:12px"><div><div style="font-size:15px">아직 합치지 않은 자료</div><div style="font-size:44px;font-weight:700;line-height:1.1">${s.dirty.length}건</div></div>${s.conflicts.length ? `<a class="btn gold" href="#/merge">다른 내용 ${s.conflicts.length}건 고르기</a>` : ''}</div><div style="font-size:15px">마지막으로 받은 시각 ${when(sy.at)}<br>마지막으로 보낸 시각 ${when(sy.sentAt)}</div></section>
${installBar()}
${!sy.pass ? sec(h2('PC·휴대폰 자료 합치기'), '<p class="s">구글 드라이브의 사주풀이 폴더를 거쳐 두 기기의 자료를 합침. 파일은 아래 암호로 잠그므로 두 기기에 같은 암호를 넣어야 함. 비밀번호 6자리와 다르게, 10자 이상으로 정함.</p>', '<div class="f"><label for="sp">합치기 암호</label><input id="sp" type="password" autocomplete="new-password"></div>', '<div class="f"><label for="sp2">한 번 더</label><input id="sp2" type="password" autocomplete="new-password"></div>', '<button class="btn" data-act="setpass">암호 정하기</button>')
    : (useG() ? sec(h2('PC·휴대폰 자료 합치기', esc(s.devName)), syncBtn(), `<p class="s">${G.linked() ? '구글 드라이브에 연결됨. 고친 내용은 잠시 뒤 저절로 합침' : '누르면 구글 드라이브에 연결해 가져오기와 보내기를 한 번에 함. 처음 한 번은 구글 계정을 고르고 허용함'}.</p>`, popFail ? '<div class="box err">구글 창이 열리지 않거나 닫힘. 계속 안 되면 아래 단추를 누름. 구글 화면을 다녀온 뒤 비밀번호를 한 번 더 넣으면 이어서 합침</div><button class="btn line" data-act="gredir">다른 방법으로 연결</button>' : '', s.sync.hint ? `<p class="xs">연결한 계정 ${esc(s.sync.hint)} · <button data-act="gforget" style="text-decoration:underline;min-height:44px">계정 바꾸기</button></p>` : '', '<p class="xs">드라이브의 "사주풀이_앱자료" 폴더에 암호로 잠근 파일을 둠. 앱은 자기가 만든 파일만 볼 수 있음</p>') : '') + (useG() ? '<div style="padding:0 20px 14px"><details><summary>파일로 직접 합치기(예비 방법)</summary><div>' : '') + sec(h2(useG() ? '파일로 합치기' : 'PC·휴대폰 자료 합치기', esc(s.devName)), canDir ? `${rows([['폴더', dir ? esc(dir.name) : '아직 고르지 않음']])}<button class="btn" data-act="syncdir">${dir ? '지금 합치기' : '사주풀이 폴더를 고르고 합치기'}</button><p class="s">다른 기기의 자료를 읽어 합치고, 이 PC의 자료와 날짜별 백업을 같은 폴더에 저장함.</p>` : `<button class="btn" data-act="pull">1. 드라이브에서 가져오기</button><button class="btn line" data-act="push">2. 드라이브로 보내기</button><p class="s">가져오기를 누르면 파일 선택 창이 열림. 드라이브의 사주풀이 폴더에서 이름이 "${DB.TAG}_PC"로 시작하는 파일을 고름. 보내기를 누르면 공유 창에서 드라이브를 고르고 사주풀이 폴더에 저장함.</p>`, '<button class="btn soft" data-act="chpass">합치기 암호 바꾸기</button>', '<input type="file" id="pullf" multiple hidden accept=".txt,text/plain">') + (useG() ? '</div></details></div>' : '')}
<div class="gap"></div>${sec(h2('계산 기준'), '<b style="font-size:16px">밤 11시~자정 출생의 일주</b>', seg('zi', [['0', '자정에 바뀜'], ['1', '밤 11시에 바뀜']], s.set.zi ? '1' : '0'), '<b style="font-size:16px">태어난 시를 나누는 기준</b>', seg('mode', [['sun', '진태양시'], ['lon', '경도만'], ['none', '23:00'], ['half', '23:30']], s.set.mode), '<p class="s">23:00과 23:30은 태양시로 보정하지 않은 시계 시각을 나눔. 고르지 않은 방식도 결과가 다르면 원국 화면에 함께 표시함.</p>')}
<div class="gap"></div>${sec(h2('AI 상세 풀이', '선택 기능'), s.ai.key ? `<p class="s">API 키가 들어 있음(끝 4자리 ${esc(s.ai.key.slice(-4))}). 키는 암호화하여 이 기기에만 두고 합치기 파일에 넣지 않음.</p><button class="btn soft" data-act="delkey">키 지우기</button>` : '<div class="f"><label for="ak">Claude API 키</label><input id="ak" type="password" autocomplete="off" placeholder="sk-ant-..."></div><button class="btn line" data-act="setkey">키 저장</button>', '<p class="s">쓸 때마다 Anthropic에 사용료를 냄. 간지·괘와 판정값, 질문 분야만 보내며 Anthropic이 30일 동안 보관함. 콘솔에서 월 사용 한도를 정해 두는 것이 좋음.</p>')}
<div class="gap"></div>${sec(h2('보안'), rows([['자료 암호화', '켜짐(AES-256)'], ['자동 잠금', '화면을 떠나고 3분 뒤<br>켜 둔 채 10분 동안 쓰지 않을 때']]), '<details><summary>비밀번호 바꾸기</summary><div><div class="f"><label for="p0">지금 비밀번호</label><input id="p0" type="password" inputmode="numeric" maxlength="6"></div><div class="f"><label for="p1">새 비밀번호 6자리</label><input id="p1" type="password" inputmode="numeric" maxlength="6"></div><button class="btn line" data-act="chpin">바꾸기</button></div></details>', '<button class="btn soft" data-act="lock">지금 잠그기</button>', '<a class="link" href="#/restore"><span>지운 자료·백업 되살리기</span>' + ic('next', 22) + '</a>', '<p class="s">비밀번호를 잊으면 이 기기의 자료를 열 방법이 없음. 자료를 자주 합쳐 두면 합치기 암호로 되살릴 수 있음.</p>', '<p class="s">지운 기록은 30일 동안 되살릴 수 있고, 그 뒤 앱을 열 때 내용을 비움. 드라이브의 날짜별 백업에는 최근 14일치가 더 남을 수 있음. 보관한 얼굴·손 사진은 암호로 잠기지 않은 채 구글 드라이브에 있음.</p>')}
<div class="gap"></div>${sec(h2('적용한 자료'), rows([['절입 시각', '천문연 2026-12-17 판'], ['계산기준서', C.STANDARD], ['사주해석기준서', '2612221635'], ['주역해석기준서', '2612221615'], ['궁합기준서', '2612221646 초안'], ['관상기준서', FACESTD], ['손금기준서', PALMSTD], ['총괄기준서', TOTAL.STD], ['타로기준서', TAROT + ' 초안'], ['관심운세기준서', W.STD + ' 초안'], ['운세상세기준서', F.STD + ' 초안'], ['앱 판', VERSION]]), '<details><summary>자료 출처</summary><div><p class="s">절기·음양력: 한국천문연구원. 음양력 표: korean_lunar_calendar. 시·군·구 경도: 통계청 행정구역 경계(2018)의 면적 중심, southkorea-maps. 주역 원문: The Ask Yi I Ching(manpo, CC BY 4.0)의 원문을 정체자로 바꾸고, 어찬주역절중 무영전본 효사(yigua.art, 웹사이트 전재 자료)와 대조함. 우리말 뜻은 새로 씀. 한자 글꼴: Noto Serif KR(SIL OFL). PDF 글꼴: Noto Sans KR(SIL OFL). 관상 구절: 신상전편(ncc.com.tw)과 마의신상(daoisms.com.cn)의 전사본. 얼굴 찾기: MediaPipe(Google, Apache 2.0). 타로 그림: 1909년 William Rider & Son 판(그림 Pamela Colman Smith, 저작권 보호기간 끝남), Holly Voley 스캔을 Taro\'s Tarot(tarostarot.com)에서 받음. 타로 원전: A. E. Waite, The Pictorial Key to the Tarot(1911). 궁금한 운세 순위: 엠브레인 조사(만 19~59세, 2022년 1월 보도)와 알바천국 조사(10~30대 회원 1,608명, 2017년 12월).</p></div></details>')}</div>${foot('data')}`;
};
const FN = { memo: '되돌아본 글·메모', add: '더 뽑은 카드', kind: '물음의 종류', q: '질문', name: '이름', rel: '관계', sex: '성별', date: '출생일', time: '출생시각', place: '출생지', pick: '고른 결과', want: '궁금한 운세', _del: '삭제 여부' };
const fv = (k, v) => k === 'add' && v ? cardOf(v.card).c.name : k === 'date' ? `${CAL[v.cal]} ${C.fmtDate([v.y, v.m, v.d])}${v.leap === 'yes' ? '(윤달)' : ''}` : k === 'time' ? (v.noTime ? '모름' : `${two(v.h)}:${two(v.mi)}${v.corrected ? ' (보정한 시각)' : ''}`) : k === 'place' ? (v ? nowName(v.name) : '모름') : k === 'sex' ? (v === 'm' ? '남' : '여') : k === '_del' ? (v ? '삭제함' : '남겨 둠') : k === 'want' ? Object.entries(v).map(([n, on]) => `${W.ITEMS[n] || n} ${on ? '더함' : '뺌'}`).join(', ') || '나이별 기본 다섯 가지' : typeof v === 'object' ? JSON.stringify(v).slice(0, 80) : v || '(비어 있음)';
// ---------- 되살리기 ----------
let bk = { list: null, open: null, busy: '' };
const KIND = { person: '인물', yi: '주역점', tarot: '타로', face: '관상', palm: '손금' };
const recName = (type, r) => r.name?.v || r.q?.v || (r.who?.v ? DB.get(r.who.v)?.name : '') || KIND[type] || '기록';
function restoreView() {
  const T = DB.trash(), B = bk.open, day = d => /^\d{6}$/.test(d) ? `20${d.slice(0, 2)}. ${+d.slice(2, 4)}. ${+d.slice(4)}.` : d;
  return `${head('되살리기', '#/data')}<div class="body">${sec(h2('지운 기록', T.length + '건'), '<p class="s">지운 지 30일이 지나지 않은 기록임. 사진은 되살리지 못하며 글만 돌아옴.</p>', T.map(x => { const r = DB.S.recs[x.id]; return `<div class="opt"><span><small>${KIND[x.type] || '기록'} · ${when(x.t)}에 지움</small><b>${esc(recName(x.type, r.f))}</b></span><button class="btn soft" data-act="revive" data-id="${x.id}">되살리기</button></div>`; }).join(''))}
<div class="gap"></div>${sec(h2('백업에서 되돌리기'), '<p class="s">잘못 고치거나 지운 것을 예전 백업의 내용으로 되돌림. 고른 기록만 바뀌고, 다음에 합칠 때 다른 기기에도 전해짐.</p>', bk.busy ? `<div class="box" role="status">${bk.busy}…</div>` : B ? `<p class="p"><b>${when(B.at)}</b>에 ${esc(B.name)}에서 만든 백업</p>${B.list.length ? `<div class="swap">${B.list.map(x => { const f = B.recs[x.id].f; return `<label class="chk"><input type="checkbox" data-bk="${x.id}"><span>${esc(recName(x.type, f))}<small>${KIND[x.type] || '기록'} · ${x.gone ? '지금은 없음' : '지금과 다름: ' + [...new Set(x.diff.map(k => FN[k] || '내용'))].join(', ')}</small></span></label>`; }).join('')}</div><button class="btn" data-act="bkput">고른 기록 되돌리기</button>` : '<p class="s">지금의 자료와 다른 것이 없음</p>'}<button class="btn soft" data-act="bkclose">다른 백업 고르기</button>` : `${useG() ? '<button class="btn line" data-act="bklist">구글 드라이브의 백업 보기</button>' : ''}${bk.list ? bk.list.length ? bk.list.map(f => `<button class="opt" data-act="bkopen" data-id="${f.id}"><span><b>${day(f.day)}</b><small>${esc(f.name)}</small></span>열기</button>`).join('') : '<p class="s">드라이브에 백업이 없음</p>' : ''}<button class="btn soft" data-act="bkfile">파일에서 고르기</button><input type="file" id="bkf" hidden accept=".txt,text/plain"><details><summary>합치기 암호를 바꾼 적이 있을 때</summary><div><div class="f"><label for="bkp">그때의 합치기 암호</label><input id="bkp" type="password" autocomplete="off"></div></div></details>`)}</div>${foot('data')}`;
}
async function bkOpen(get) { const pass = val('#bkp'); bk.busy = '백업을 여는 중'; render(true); try { const r = await DB.openBackup(await get(), pass); if (!DB.S) return; if (r.error) toast(r.error); else bk.open = r; } finally { bk.busy = ''; if (DB.S) render(true); } }
/** 사람이나 기록을 지울 때 그것으로 만든 AI 풀이도 지움 */
async function dropAI(id) { for (const k of Object.keys(DB.S.recs)) if (k.startsWith(`ai:${id}:`) || k.startsWith('ai:') && k.includes(`:${id}|`)) if (!DB.S.recs[k].f._del?.v) await DB.remove(k); }
function mergeView() {
  const A = DB.S.conflicts; return `${head('다르게 고친 내용', '#/data', '', A.length + '건')}<div class="body">${A.length ? sec('<p class="p">두 기기에서 서로 다르게 고침. 남길 내용을 고르기 전에는 덮어쓰지 않음.</p>') : sec('<p class="p">고를 내용이 없음</p>')}${A.map((c, i) => { const r = DB.S.recs[c.id], m = r.f[c.k] || { v: false, t: 0 }, n = r.f.name?.v || r.f.q?.v || '기록'; return sec(h2(`${esc(n)} · ${FN[c.k] || '내용'}`), `<button class="opt" data-act="keep" data-i="${i}" data-o="0"><span><small>이 기기 · ${when(m.t)}</small><b>${esc(fv(c.k, m.v))}</b></span>남기기</button><button class="opt" data-act="keep" data-i="${i}" data-o="1"><span><small>${esc(c.from.name)} · ${when(c.other.t)}</small><b>${esc(fv(c.k, c.other.v))}</b></span>남기기</button>`, ['date', 'time', 'place', 'sex'].includes(c.k) ? '<p class="s">고른 값으로 사주를 다시 계산함</p>' : ''); }).join('')}</div>${foot('data')}`;
}
const stamp = () => { const [y, m, d, h, mi] = C.parts(C.nowReal()); return String(y).slice(2) + two(m) + two(d) + two(h) + two(mi); };
const report = (a, extra = '') => { const e = a.filter(x => x.error), ok = a.filter(x => !x.error), cf = DB.S.conflicts.length; toast([ok.length ? `다른 기기 자료 ${ok.length}개에서 ${ok.reduce((s, x) => s + x.changed, 0)}개 항목을 합침` : e.length ? '' : '다른 기기의 자료는 아직 없음', cf ? `다른 내용 ${cf}건을 골라야 함` : '', e.length ? `${e.length}개 파일은 읽지 못함: ${e[0].error}` : '', extra].filter(Boolean).join('. ')); };
async function syncDir() {
  if (!dir) { dir = await showDirectoryPicker({ id: 'saju', mode: 'readwrite' }); await DB.kvSet('dir', dir); }
  if ((await dir.queryPermission({ mode: 'readwrite' })) !== 'granted' && (await dir.requestPermission({ mode: 'readwrite' })) !== 'granted') return toast('폴더를 쓸 수 있게 허용해야 함');
  const mine = `${DB.TAG}_PC_${DB.S.dev.slice(0, 6)}.txt`, files = [];
  for await (const [n, h] of dir.entries()) if (h.kind === 'file' && n.startsWith(DB.TAG) && n !== mine) { const t = await (await h.getFile()).text(), o = DB.peek(t); if (o) files.push({ n, t, o }); }
  files.sort((a, b) => a.o.at - b.o.at); const res = [];
  for (const f of files) res.push({ ...(await DB.importText(f.t)), n: f.n });
  const out = await DB.exportText(), bdir = await dir.getDirectoryHandle('백업', { create: true }), put = async (d, n, t) => { const w = await (await d.getFileHandle(n, { create: true })).createWritable(); await w.write(t); await w.close(); };
  await put(dir, mine, out); await put(bdir, `${stamp()}_사주풀이백업.txt`, out);
  // 같은 기기에서 온 지난 파일은 백업 폴더로 옮김(가장 새 파일은 남김)
  const newest = {}; files.forEach(f => { newest[f.o.dev] = f.n; });
  for (const f of files) if (newest[f.o.dev] !== f.n && !res.find(r => r.n === f.n).error) { await put(bdir, '지난_' + f.o.at + '_' + f.n, f.t); await dir.removeEntry(f.n); }
  await DB.sent(); report(res, 'PC 자료와 백업을 저장함'); render(true);
}
// 구글 드라이브로 합치기: 받기, 합치기, 보내기를 한 번에 함
const useG = () => !!G.CLIENT; let syncing = false, popFail = false, pendingSync = false, autoOff = false;
const syncBtn = (cls = '') => `<button class="btn ${cls}" data-act="gsync" ${syncing ? 'disabled' : ''}>${syncing ? '합치는 중…' : '합치기'}</button>`;
const typing = () => form || /^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement?.tagName);
async function gsync(quiet) {
  if (syncing || !DB.S?.sync.pass) return; syncing = true; if (!quiet) render(true);
  try {
    if (!G.linked()) { if (quiet) return; popFail = false; await G.connect(DB.S.sync.hint); }
    if (!DB.S) return; const S = DB.S;
    if (!S.sync.hint) { S.sync.hint = await G.account(); await DB.save(); }
    const files = (await G.pull(S.dev)).sort((a, b) => (DB.peek(a.text)?.at || 0) - (DB.peek(b.text)?.at || 0)), res = [];
    for (const f of files) { if (DB.S !== S) return; res.push(await DB.importText(f.text)); }
    if (DB.S !== S) return; const r0 = DB.rev, out = await DB.exportText();
    await G.push(S.dev, S.devName, out, stamp().slice(0, 6));
    if (DB.S !== S) return; cache.clear(); const bad = res.filter(x => x.error); autoOff = !!bad.length;
    if (!bad.length && DB.rev === r0) await DB.sent();
    if (!quiet || bad.length || S.conflicts.length) report(res, bad.length ? '' : '이 기기의 자료도 드라이브에 저장함');
  } catch (e) { if (e instanceof G.PopupError) popFail = true; if (DB.S && !quiet) toast('합치지 못함: ' + e.message); }
  finally { syncing = false; if (DB.S && !(quiet && typing())) render(true); }
}
let autoT; const auto = () => { clearTimeout(autoT); autoT = setTimeout(() => { if (DB.S && useG() && !autoOff && G.linked()) gsync(true); }, 3000); }; // 연결돼 있는 동안은 고칠 때마다 저절로 합침
async function push() {
  const f = new File([await DB.exportText()], `${DB.TAG}_휴대폰_${stamp()}.txt`, { type: 'text/plain' });
  if (navigator.canShare?.({ files: [f] })) { try { await navigator.share({ files: [f] }); } catch (e) { if (e.name === 'AbortError') return toast('보내지 않음'); if (e.name !== 'NotAllowedError') throw e; toast('준비됨. 보내기를 한 번 더 눌러야 함'); return; } }
  else { const a = document.createElement('a'); a.href = URL.createObjectURL(f); a.download = f.name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 9000); toast('파일을 내려받음. 드라이브의 사주풀이 폴더에 넣어야 함'); }
  await DB.sent(); render(true);
}

// ---------- 관상·손금 ----------
const KIT = { $, esc, head, foot, sec, h2, seg, note, ic, toast, render: k => render(k), people, stamp, auto, getCur: () => cur, setCur: w => { cur = w || null; } }, FACE = makeFace(KIT), PALM = makePalm({ ...KIT, FACE });

// ---------- 잠금 ----------
let pin = '', pin1 = null, lockMsg = '', isNew = false, working = false;
const lockText = () => working ? '여는 중…' : lockMsg || (isNew ? (pin1 ? '한 번 더 누르세요' : '사용할 비밀번호 6자리를 정하세요') : '비밀번호 6자리를 누르세요');
// 숫자판은 다시 그리지 않음. 빠르게 누를 때 단추가 바뀌면 누름이 사라짐
function lockUpd() { if (!$('.lock .dots')) return lockView(); $('#lockt').textContent = lockText(); const d = $('.lock .dots'); d.setAttribute('aria-label', `${pin.length}자리 입력됨`); [...d.children].forEach((x, i) => x.classList.toggle('on', i < pin.length)); }
function lockView() {
  const c = (x, e) => `<div class="hj e${e}">${x}</div>`;
  app.className = ''; app.innerHTML = `<main class="lock"><div class="art" aria-hidden="true"><div></div>${c('火', 1)}<div></div>${c('木', 0)}${c('土', 2)}${c('金', 3)}<div></div>${c('水', 4)}<div></div></div><div class="in"><div style="text-align:center"><h1 style="font-size:28px">사주풀이</h1><p class="s" id="lockt" role="status">${lockText()}</p><p class="xs">앱 판 ${VERSION}</p></div><div class="dots" role="img" aria-label="${pin.length}자리 입력됨">${[0, 1, 2, 3, 4, 5].map(i => `<span class="${i < pin.length ? 'on' : ''}"></span>`).join('')}</div><div class="keys">${'123456789'.split('').map(n => `<button data-act="key" data-n="${n}">${n}</button>`).join('')}<span></span><button data-act="key" data-n="0">0</button><button class="x" data-act="key" data-n="x" aria-label="지우기">${ic('del', 28)}</button></div>${isNew ? '<p class="xs" style="text-align:center">비밀번호를 잊으면 자료를 열 수 없음. 꼭 기억해 두어야 함</p>' : '<button class="xs" data-act="forgot" style="min-height:44px">비밀번호를 잊음</button>'}</div></main>`;
}
async function key(n) {
  if (working) return; if (n === 'x') pin = pin.slice(0, -1); else if (pin.length < 6) pin += n; lockMsg = ''; lockUpd(); if (pin.length < 6) return;
  const v = pin; pin = '';
  try {
  if (isNew) { if (!pin1) { pin1 = v; return lockUpd(); } if (pin1 !== v) { pin1 = null; lockMsg = '두 번호가 다름. 처음부터 다시 누르세요'; return lockUpd(); } working = true; lockUpd(); await DB.create(v); pin1 = null; }
  else { working = true; lockUpd(); const r = await DB.unlock(v); if (!r.ok) { working = false; lockMsg = r.wait ? `${r.wait}초 뒤에 다시 해야 함` : `비밀번호가 다름(${r.bad}번째)`; return lockUpd(); } }
  working = false; navigator.storage?.persist?.(); dir = (await DB.kvGet('dir').catch(() => null)) || null; pdfDir = (await DB.kvGet('pdfdir').catch(() => null)) || null; render(); if (useG() && DB.S.sync.pass) { if (pendingSync) { pendingSync = false; gsync(); } else if (navigator.onLine) G.preload().catch(() => {}); }
  } catch (e) { console.error(e); working = false; pin1 = null; lockMsg = `열지 못함(${e.message}). 앱을 완전히 닫았다가 다시 열어야 함`; lockUpd(); }
}
/** 화면에 남은 것(고른 인물, 궁합의 상대와 관계, 대운, 펼친 기록)을 비우고 인물 화면에서 다시 시작함. 저장한 자료는 그대로임. 카메라를 쓰다 앱이 닫힌 때만 안내를 보이려고 그 메뉴에 둠 */
let sid = crypto.randomUUID(); // 이번에 연 화면이라는 표시. 뒤로 가기로 잠그기 전의 화면이 나오지 않게 함
function forget() { cur = null; kind = {}; luckSel = null; past.clear(); moreOn.clear(); shown = ''; sid = crypto.randomUUID(); history.replaceState({ s: sid }, '', '#/' + (lostTab() || 'people')); }
async function lock() { await TAROTUI.flush().catch(console.error); bk = { list: null, open: null, busy: '' }; FACE.clear(); PALM.clear(); TAROTUI.clear(); await DB.lock(); form = null; pdf = {}; cache.clear(); ask = { q: '', field: '일', how: 'hand', v: [] }; pin = ''; isNew = false; flt = { q: '', rel: '' }; forget(); lockView(); }
let hid = 0; document.addEventListener('visibilitychange', () => { if (document.hidden) { hid = Date.now(); TAROTUI.flush().catch(console.error); } else if (DB.S && free() && Date.now() - hid > 180000) lock(); else auto(); });
// 켜 둔 채 10분 동안 만지지 않아도 잠금. 풀이를 쓰거나 합치거나 사진을 살피는 동안은 잠그지 않음
const free = () => !busy && !syncing && !pdf.busy && !bk.busy && !FACE.busy() && !PALM.busy(); let used = Date.now();
for (const k of ['pointerdown', 'keydown', 'input', 'wheel', 'touchmove']) document.addEventListener(k, () => { used = Date.now(); }, { passive: true, capture: true });
setInterval(() => { if (DB.S && !document.hidden && free() && Date.now() - used > 600000) lock(); }, 15000);

// ---------- 화면 전환 ----------
let shown = '';
function render(keep) {
  if (!DB.S) return lockView();
  const at = history.state?.s; if (at !== sid) history.replaceState({ s: sid }, '', at ? '#/people' : undefined);
  const [, a, b, c, d] = (location.hash || '#/people').split('/'); let h, cls = '';
  if (a !== 'add' && a !== 'edit') form = null; if (a !== 'face' || b) FACE.leave(); if (a !== 'palm' || b) PALM.leave();
  if (a === 'add') { if (!form || form.id) form = blank(); h = formView(); }
  else if (a === 'edit' && DB.get(b)) { if (!form || form.id !== b) form = toForm(DB.get(b)); h = formView(); }
  else if (a === 'p' && DB.get(b)?.name) {
    const p = DB.get(b), r = calc(p), i = chosen(p, r); cur = b; if (c !== 'luck') luckSel = null;
    if (r.error) h = phead(p) + sec(note('계산할 수 없음', r.error)) + foot('chart');
    else if (c === 'basis') h = basisView(p, r, i);
    else if (c === 'pdf') h = pdfPage(p);
    else { const v = { chart: chartView, reading: readingView, total: totalView, luck: luckView, day: dayView, year: yearView, match: matchView }[c] || chartView; h = `${phead(p)}${baseBar(p, r.list[i])}${tabs(b, c || 'chart')}<div class="body">${r.list.length > 1 && c !== 'chart' ? `<p class="xs" style="padding:12px 20px 0">${esc(r.list[i].label)} 결과로 풀이함. 원국 화면에서 바꿀 수 있음</p>` : ''}${r.list[i].chart && r.list[i].unknown && !['chart', 'match', undefined].includes(c) ? noHour() : ''}${v(p, r, i, c === 'year' ? +d : d)}</div>${foot('chart')}`; }
  } else if (a === 'yi') { if (b === 'heluo' && DB.get(c)?.name) cur = c; h = b === 'heluo' ? heluoView(c) : askView(); } else if (a === 'oracle') h = oracleView(b); else if (a === 'tarot') h = TAROTUI.view(b); else if (a === 'face') h = FACE.view(b); else if (a === 'palm') h = PALM.view(b); else if (a === 'total') h = totalList(); else if (a === 'data') h = dataView(); else if (a === 'merge') h = mergeView(); else if (a === 'restore') h = restoreView();
  else { h = listView() + foot('people'); cls = 'people-page'; }
  const here = location.hash, pg = $('.page', app), sb = $('.side', app), y = keep || here === shown ? [scrollY, pg?.scrollTop, sb?.scrollTop] : [0, 0, sb?.scrollTop];
  const opened = here === shown ? [...document.querySelectorAll('.page details[open]>summary')].map(e => e.textContent) : []; // 다시 그려도 펼쳐 둔 칸은 그대로 둠
  app.className = 'in'; app.innerHTML = `<aside class="side" aria-label="인물 목록">${listView()}${foot(a === 'yi' || a === 'oracle' || a === 'tarot' ? 'yi' : a === 'face' || a === 'palm' || a === 'total' ? 'face' : a === 'data' || a === 'merge' || a === 'restore' ? 'data' : a === 'p' ? 'chart' : 'people')}</aside><main class="page ${cls}">${h}</main>`;
  EUM.dress(app); // 화면 높이가 정해진 뒤에 보던 자리로 되돌림
  if (opened.length) document.querySelectorAll('.page details>summary').forEach(e => { if (opened.includes(e.textContent)) e.parentNode.open = true; });
  shown = here; scrollTo(0, y[0] || 0); $('.page', app).scrollTop = y[1] || 0; $('.side', app).scrollTop = y[2] || 0; if (a === 'face') FACE.draw(); if (a === 'palm') PALM.draw();
}
document.addEventListener('visibilitychange', () => { if (!document.hidden && DB.S && /\/day$/.test(location.hash)) render(true); }); // 날이 바뀐 뒤 다시 열면 오늘로 맞춤
addEventListener('hashchange', () => { flt = { q: '', rel: '' }; render(); if (DB.S?.dirty.length) auto(); });
const upd = (s, h) => { const e = $(s); if (e) e.innerHTML = h; };
const lists = () => document.querySelectorAll('.rowsbox').forEach(e => { e.innerHTML = listRows(); });
document.addEventListener('input', e => {
  const k = e.target.dataset.in; if (!k) return; const v = e.target.value;
  if (k === 'q') { if (flt.q === v) return; flt.q = v; lists(); } // 이름을 누를 때 한글 조합이 끝나며 같은 값이 다시 와도 목록을 바꾸지 않음(누름이 사라지지 않게 함)
  else if (k === 'ask') { const g = castGate(); ask.q = v; upd('#same', sameBox()); if (castGate() !== g) upd('#cast', castBox()); }
  else if (k.startsWith('t.')) TAROTUI.input(k.slice(2), v);
  else if (k === 'hp') { cur = v || null; location.hash = '#/yi/heluo/' + v; } else if (k === 'mp') { if (v) location.hash = `#/p/${cur}/match/${v}`; } else if (k === 'tw') { if (v) location.hash = `#/p/${v}/total`; }
  else if (k.startsWith('f.')) { const f = k.slice(2); if (form[f] === v) return; // 한글 조합이 끝날 때 같은 값으로 다시 오는 신호는 무시함(목록이 바뀌어 누름이 사라지는 것을 막음)
    form[f] = v; if (f === 'pq') { form.place = null; upd('#fplace', placeBox()); } if ('ymd'.includes(f)) { if (!needLeap()) form.leap = ''; upd('#leap', leapBox()); upd('#fdate', formDate()); upd('#want', wantBox()); } clearErr(); }
});
document.addEventListener('change', async e => {
  const t = e.target; if (t.dataset.face) FACE.change(t); if (t.dataset.palm) PALM.change(t);
  if (t.dataset.chk) { form[t.dataset.chk] = t.checked; if (t.dataset.chk === 'noPlace' && t.checked) { form.place = null; form.pq = ''; } render(true); }
  if (t.dataset.want) {
    const k = t.dataset.want, on = t.checked;
    if (form) form.want[k] = on;
    else { const p = DB.get(cur), r = calc(p), a = ageNow(r.list[chosen(p, r)].date); await DB.put('person', p.id, { want: W.tidy(a, { ...p.want, [k]: on }) }); if (!DB.S) return; render(true); $(`.page [data-want="${k}"]`)?.focus({ preventScroll: true }); toast(`${W.ITEMS[k]} 풀이를 ${on ? '더함' : '뺌'}`); auto(); }
  }
  if ('tblank' in t.dataset) TAROTUI.find('blank', t.checked);
  if (t.id === 'bkf' && t.files.length) { const f = t.files[0]; await bkOpen(() => f.text()); }
  if (t.dataset.tsp) TAROTUI.spread(t.dataset.tsp);
  if (t.dataset.pick) { await DB.put('person', cur, { pick: t.dataset.pick }); render(true); }
  if (t.id === 'pullf' && t.files.length) { const fs = await Promise.all([...t.files].map(f => f.text())), a = []; t.value = ''; toast('합치는 중'); fs.sort((x, y) => (DB.peek(x)?.at || 0) - (DB.peek(y)?.at || 0)); for (const f of fs) a.push(await DB.importText(f)); report(a); render(true); }
});
/** 동전 칸을 다시 그리고, 다음에 누를 단추가 화면 밖이면 보이는 곳으로 옮김 */
const recast = () => { upd('#cast', castBox()); const b = $('.page #cast .coins') || $('.page #cast .btn'), r = b.getBoundingClientRect(), f = $('.page .foot').getBoundingClientRect(); if (r.top < 0 || r.bottom > (f.height ? f.top : innerHeight)) b.scrollIntoView({ block: 'center' }); };
const coin3 = () => { const u = crypto.getRandomValues(new Uint8Array(1))[0]; return 6 + (u & 1) + (u >> 1 & 1) + (u >> 2 & 1); };
const val = s => $('.page ' + s)?.value || '';
const ACT = {
  ...FACE.act, ...PALM.act, ...TAROTUI.act, tgo: d => { (d.v === 'face' ? FACE : PALM).setWho(d.k); location.hash = '#/' + d.v; },
  key: d => key(d.n), forgot: async () => { if (confirm('이 기기의 자료를 모두 지우고 처음부터 시작함. 합쳐 둔 파일이 있으면 합치기 암호로 되살릴 수 있음. 지울까요?')) { await DB.wipe(); isNew = true; lockMsg = ''; lockView(); } },
  place: d => { setPlace(+d.i); render(true); },
  saveperson: savePerson, delperson: async () => { if (confirm(`${form.name}의 자료를 삭제할까요?`)) { const id = form.id; form = null; if (cur === id) cur = null; await FACE.personGone(id); await dropAI(id); await DB.remove(id); location.hash = '#/people'; } },
  more: d => { const e = document.getElementById(d.id), on = e.hidden, b = $(`[data-id="${d.id}"]`); moreIs(''); moreOn[on ? 'add' : 'delete'](d.k); e.hidden = !on; b.setAttribute('aria-expanded', on); b.textContent = on ? '접기' : '자세히'; },
  past: d => { past[past.has(d.k) ? 'delete' : 'add'](d.k); render(true); },
  wgo: d => $(`.page [data-w="${d.k}"]`)?.scrollIntoView({ block: 'start', behavior: 'smooth' }),
  luck: d => { luckSel = d.k; render(true); $('#lucktop')?.scrollIntoView({ block: 'center' }); }, ai: runAI,
  coin: d => { ask.v.push(6 + +d.n); recast(); }, toss: () => { ask.v.push(coin3()); recast(); }, undo: () => { ask.v.pop(); recast(); }, askq: () => { const q = $('.page #qq'); if (castGate() === 'none') q.focus({ preventScroll: true }); q.scrollIntoView({ block: 'center' }); },
  oracle: async () => { const q = ask.q.trim(); if (!q) return toast('질문을 먼저 적어야 함'); const why = blocked(q); if (why) { toast(why); return $('.page #same').scrollIntoView({ block: 'center' }); } const id = await DB.put('yi', DB.uid(), { q, field: ask.field, v: ask.v, how: ask.how, at: Date.now(), std: '2612221615' }); ask = { q: '', field: '일', how: ask.how, v: [] }; location.hash = '#/oracle/' + id; },
  delyi: async () => { if (confirm('이 기록을 삭제할까요?')) { const id = location.hash.split('/')[2]; await dropAI(id); await DB.remove(id); location.hash = '#/yi'; } },
  qswap: d => { if (location.hash.startsWith('#/tarot')) return TAROTUI.swap(d.q); ask.q = d.q; $('.page #qq').value = d.q; upd('#same', sameBox()); recast(); },
  revive: async d => { await DB.revive(d.id); cache.clear(); toast('되살림'); render(true); auto(); },
  bklist: async () => { if (!G.linked()) await G.connect(DB.S.sync.hint); if (!DB.S) return; bk.busy = '백업 목록을 받는 중'; render(true); try { bk.list = await G.backups(); } finally { bk.busy = ''; if (DB.S) render(true); } },
  bkopen: d => bkOpen(() => G.readBackup(d.id)), bkfile: () => $('.page #bkf').click(), bkclose: () => { bk.open = null; render(true); },
  bkput: async () => { const ids = [...document.querySelectorAll('.page [data-bk]:checked')].map(e => e.dataset.bk); if (!ids.length) return toast('되돌릴 기록을 골라야 함'); if (!confirm(`${ids.length}건을 백업의 내용으로 되돌릴까요? 지금의 내용은 없어짐`)) return; await DB.restore(bk.open.recs, ids); cache.clear(); bk.open = null; toast(`${ids.length}건을 되돌림`); render(true); auto(); }, tocast: () => { location.hash = '#/yi/cast'; },
  setpass: async () => { const a = val('#sp'), b = val('#sp2'); if (a.length < 10) return toast('10자 이상으로 정해야 함'); if (a !== b) return toast('두 암호가 다름'); DB.S.sync.pass = a; await DB.save(); toast('암호를 정함. 다른 기기에도 같은 암호를 넣어야 함'); render(true); },
  chpass: async () => { if (confirm('합치기 암호를 바꾸면 두 기기 모두 새 암호로 넣어야 함. 바꿀까요?')) { DB.S.sync.pass = ''; await DB.save(); render(true); } },
  gsync: () => gsync(), gredir: () => G.redirect(DB.S.sync.hint), gforget: async () => { DB.S.sync.hint = ''; await DB.save(); G.forget(); render(true); toast('합치기를 누르면 계정을 다시 고름'); },
  pdfsave: savePdf, pdfdir: async () => { await pickPdfDir(); render(true); }, pdfmake: async () => { if (pdf.busy) return; try { if (await makePdf()) pdf.done = `다 만듦: ${pdf.file.name} (${pdf.info})`; } finally { if (DB.S) render(true); } }, pdfsend: sendPdf, pdfdown: downPdf,
  syncdir: syncDir, pull: () => $('.page #pullf').click(), push, lock,
  setkey: async () => { const k = val('#ak').trim(); if (!k.startsWith('sk-ant-')) return toast('sk-ant- 로 시작하는 키를 넣어야 함'); DB.S.ai.key = k; await DB.save(); toast('키를 저장함'); render(true); }, delkey: async () => { DB.S.ai.key = ''; await DB.save(); render(true); },
  chpin: async () => { const b = val('#p1'); if (!/^\d{6}$/.test(b)) return toast('숫자 6자리로 정해야 함'); toast(await DB.changePin(val('#p0'), b) ? '비밀번호를 바꿈' : '지금 비밀번호가 다름'); render(true); },
  keep: async d => { await DB.settle(+d.i, d.o === '1'); render(true); }, install: async () => { const p = prompt; prompt = null; await p.prompt(); render(true); },
};
const SEG = {
  rel: v => { flt.rel = flt.rel === v ? '' : v; document.querySelectorAll('[data-seg=rel]').forEach(x => x.setAttribute('aria-pressed', x.dataset.v === flt.rel)); lists(); }, // 다시 누르면 이름을 감춤
  leap: v => { form.leap = v; upd('#leap', leapBox()); upd('#fdate', formDate()); upd('#want', wantBox()); }, kind: v => { const [, , a, , b] = location.hash.split('/'); kind[a + b] = v; delete kind[b + a]; render(true); },
  ...TAROTUI.seg, yitab: v => { location.hash = { heluo: '#/yi/heluo', cast: '#/yi/cast', tarot: '#/tarot' }[v]; }, how: v => { ask.how = v; recast(); }, field: (v, b) => { ask.field = v; press(b); },
  zi: async v => { DB.S.set.zi = v === '1'; await DB.save(); render(true); }, mode: async v => { DB.S.set.mode = v; await DB.save(); render(true); },
};
const press = b => b.parentNode.querySelectorAll('button').forEach(x => x.setAttribute('aria-pressed', x === b));
// 한글을 조합하는 중에 단추를 누르면 브라우저가 글자를 확정하며 화면을 그 칸으로 끌어올려 누름이 사라짐. 칸이 초점을 잃지 않게 하여 누름이 단추에 닿게 함
let composing = false; document.addEventListener('compositionstart', () => { composing = true; }, true); document.addEventListener('compositionend', () => { composing = false; }, true);
document.addEventListener('mousedown', e => { if (!composing) return; if (document.activeElement?.matches('input,textarea')) { if (e.target.closest('button,a,label')) e.preventDefault(); } else composing = false; }, true);
document.addEventListener('click', async e => {
  const b = e.target.closest('[data-act],[data-seg]'); if (!b) return;
  try {
    if (b.dataset.act) await ACT[b.dataset.act](b.dataset);
    else { const s = b.dataset.seg, v = b.dataset.v; if (s.startsWith('f.')) { clearErr(); form[s.slice(2)] = v; press(b); if (s === 'f.cal') { if (!needLeap()) form.leap = ''; upd('#leap', leapBox()); upd('#fdate', formDate()); upd('#want', wantBox()); } } else if (s.startsWith('fp.')) FACE.pick(s.slice(3), v, b); else if (s.startsWith('pp.')) PALM.pick(s.slice(3), v, b); else await SEG[s](v, b); }
  } catch (x) { if (x.name !== 'AbortError') { console.error(x); toast('처리하지 못함: ' + x.message); } }
});
document.addEventListener('keydown', e => { if (!DB.S && /^\d$/.test(e.key)) key(e.key); else if (!DB.S && e.key === 'Backspace') key('x'); });
EUM.watch(app); // 잠금 화면과 나중에 일부만 바뀌는 곳의 한자에도 음을 붙임
(async () => { const g = G.returned(); if (g?.ok) pendingSync = true; else if (g) lockMsg = g.error; else forget(); try { isNew = !(await DB.exists()); lockView(); } catch (e) { app.innerHTML = `<div class="empty"><b>저장소를 열지 못함</b><p>${esc(e.message)}</p><p class="s">앱을 완전히 닫았다가 다시 열어야 함. 시크릿 창에서는 쓸 수 없음</p></div>`; } if ('serviceWorker' in navigator) { let had = !!navigator.serviceWorker.controller; navigator.serviceWorker.addEventListener('controllerchange', () => { if (had) { if (!DB.S && !working && !pin) location.reload(); else toast('새 판을 받음. 앱을 닫았다가 열면 적용됨'); } had = true; }); navigator.serviceWorker.register('sw.js').catch(() => {}); } })();
