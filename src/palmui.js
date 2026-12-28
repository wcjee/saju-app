// 손금 화면. ui.js의 공통 부품과 관상 화면의 드라이브 연결을 받아 씀
import * as H from './palm.js';
import { make as makeShoot } from './shoot.js';
import { small } from './faceui.js';
import * as DB from './store.js';
import * as G from './drive.js';
export function make({ $, esc, head, foot, sec, h2, seg, note, ic, toast, render, people, stamp, auto, getCur, setCur, FACE }) {
  const { connect, nameOf, day, moveNote, kinds, records } = FACE;
  const shoot = makeShoot({ $, render, toast, p: 'p', tab: 'palm', name: '손을', size: { width: { ideal: 1920 }, height: { ideal: 1080 } }, load: H.load, work });
  const fresh = () => ({ view: null, R: null, hand: '', warn: false, bold: false, mark: true, pick: {}, who: '', found: null, open: new Set(), pen: '', path: null, drawn: new Set(), res: null, saved: null, busy: '' });
  let st = fresh(), photo = { id: null, bmp: null, wait: false };
  const clear = () => { shoot.clear(); st = fresh(); photo = { id: null, bmp: null, wait: false }; };
  const whoSel = () => `<div class="f"><label for="pw">인물(고르지 않아도 됨)</label><select id="pw" data-palm="who"><option value="">고르지 않음</option>${people().map(p => `<option value="${p.id}" ${p.id === st.who ? 'selected' : ''}>${esc(p.name)} (${esc(p.rel)})</option>`).join('')}</select></div>`;
  const END = `<div class="ai">${H.END}</div>`, who = r => `${esc(nameOf(r.who))} · ${H.HAND[r.hand]}`;

  // ---------- 사진 넣기 ----------
  function home() {
    if ((!st.view || st.saved) && st.who !== (getCur() || '')) st = { ...fresh(), who: getCur() || '' }; // 관상과 같음
    const L = DB.list('palm').sort((a, b) => b.at - a.at);
    return `${head('관상·손금')}<div class="body">${sec(kinds('palm'), note('재미로 보는 풀이입니다', '손금으로 성격, 능력, 건강, 앞날을 알 수 없습니다. 채용이나 거래처럼 사람을 판단하는 일에는 쓰지 않습니다.'), whoSel(),
      shoot.html('손바닥 사진 찍기'),
      '<p class="s">밝은 곳에서 손을 펴고, 손바닥이 화면을 가득 채우게 똑바로 찍음. 한 손씩 찍음. 찍으면 앱이 선을 찾아 바로 풀이함. 사진을 살피는 일은 이 기기 안에서만 함. 다만 풀이 뒤에 "사진 보관"을 누르면 구글 드라이브에 암호로 잠그지 않은 보통 사진으로 저장됨. 다른 사람의 사진은 본인의 허락을 받고 써야 함.</p>')}
${records(L, st.who, r => `<a class="person" href="#/palm/${r.id}"><div><b>${who(r)}</b><div class="b">${day(r.at)}</div></div>${ic('next', 20)}</a>`)}</div>${foot('face')}`;
  }
  /** 사진에서 손과 선을 찾아 바로 풀이로 보냄 */
  async function work(b) {
    const cv = small(b, 1800), { P, hand, warn } = await H.detect(cv); st = { ...fresh(), who: st.who, ...upright(cv, P), hand, warn }; st.strong = strong(st.view);
    st.found = H.find(cv, P, st.R); st.pick = { ...st.found.shape }; settle(); return '#/palm/read';
  }
  /** 고른 모양을 풀이로 옮김. 하나도 없으면 풀이가 없는 것으로 둠 */
  const settle = () => { const s = H.clean(st.pick); st.res = H.read(s).length ? s : null; };
  /** 손을 바르게 세워 손목부터 손가락 뿌리까지만 자르고, 네모 안에 남은 손가락 끝은 지문이 남지 않게 가림. 보관도 이 그림으로 함 */
  function upright(cv, P) {
    const f = H.frame(P), k = Math.min(1, 1100 / f.w), v = document.createElement('canvas'); v.width = Math.round(f.w * k); v.height = Math.round(f.h * k);
    const g = v.getContext('2d'), c = Math.cos(f.a) * k, n = Math.sin(f.a) * k, at = ([x, y]) => [(x - f.x) * k, (y - f.y) * k]; g.fillStyle = '#F1F2F4'; g.fillRect(0, 0, v.width, v.height);
    g.setTransform(c, n, -n, c, -f.x * k, -f.y * k); g.drawImage(cv, 0, 0); g.setTransform(1, 0, 0, 1, 0, 0);
    const R = f.R.map(at); g.strokeStyle = '#8A8F98'; g.lineCap = 'round'; for (const [a, b, w] of H.tips(R)) { g.lineWidth = w; g.beginPath(); g.moveTo(...a); g.lineTo(...b); g.stroke(); }
    return { view: v, R };
  }
  /** 둘레보다 어두운 곳을 더 어둡게 해 선이 잘 보이게 함. 화면에만 쓰고 보관하지 않음 */
  function strong(v) {
    const mk = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; }, o = mk(v.width, v.height), g = o.getContext('2d', { willReadFrequently: true }), s = mk(Math.max(2, Math.round(v.width / 24)), Math.max(2, Math.round(v.height / 24))), b = mk(v.width, v.height), q = b.getContext('2d', { willReadFrequently: true });
    const sg = s.getContext('2d'); sg.imageSmoothingQuality = q.imageSmoothingQuality = 'high'; sg.drawImage(v, 0, 0, s.width, s.height); q.drawImage(s, 0, 0, b.width, b.height); g.drawImage(v, 0, 0);
    const I = g.getImageData(0, 0, o.width, o.height), d = I.data, e = q.getImageData(0, 0, b.width, b.height).data; for (let i = 0; i < d.length; i += 4) for (let j = 0; j < 3; j++) d[i + j] += (d[i + j] - e[i + j]) * 1.8;
    g.putImageData(I, 0, 0); return o;
  }

  // ---------- 선 그리기와 모양 고치기 ----------
  const pic = (k, v) => `<svg viewBox="46 118 292 318" aria-hidden="true" ${st.hand === 'right' ? 'style="transform:scaleX(-1)"' : ''}><path class="o" d="${H.OUT}"/>${H.PIC[k][v].map(([c, d]) => `<path stroke="${H.COLOR[c]}" d="${d}"/>`).join('')}</svg>`;
  const ask = k => `<div class="f"><div class="l">${H.ASK[k]}</div><div class="pseg" role="group" aria-label="${H.NAME[k]}">${H.PICK[k].map(([v, t]) => `<button type="button" data-seg="pp.${k}" data-v="${v}" aria-pressed="${st.pick[k] === v}">${pic(k, v)}<span>${t}</span></button>`).join('')}</div></div>`;
  /** 모양마다 볼 선 */
  const SEE = { one: ['heart', 'head'], heart: ['heart'], start: ['head', 'life'], slope: ['head'], life: ['life'], fate: ['fate'] };
  /** 고칠 때 볼 부분: [가로 시작, 세로 시작, 폭, 높이]의 몫(왼손 기준) */
  const PART = { one: [0, .12, 1, .5], heart: [.1, .05, .9, .5], start: [0, .12, .75, .45], slope: [0, .15, 1, .55], life: [0, .15, .8, .6], fate: [.1, .15, .8, .85] };
  /** 사진 바로 아래에 고르기를 두어 화면을 오르내리지 않게 함 */
  const fix = k => `<div class="pfix"><canvas class="face" data-part="${k}" role="img" aria-label="${H.NAME[k]} 부분을 크게 본 사진"></canvas>${ask(k)}</div>`;
  const stroke = (g, keys, w) => { g.lineCap = g.lineJoin = 'round'; for (const k of keys) { const L = st.found?.lines[k]; if (!L) continue; const p = new Path2D(); L.forEach((q, i) => i ? p.lineTo(...q) : p.moveTo(...q)); g.strokeStyle = 'rgba(255,255,255,.85)'; g.lineWidth = w * 1.9; g.stroke(p); g.strokeStyle = H.COLOR[k]; g.lineWidth = w; g.stroke(p); } };
  /** 선 다시 긋기: 고칠 선을 고른 뒤 사진의 주름을 따라 그으면 앱이 가까운 주름에 붙이고 모양과 풀이를 다시 정함 */
  const AFTER = { heart: ['heart', 'one'], head: ['slope', 'start', 'one'], life: ['life', 'start'], fate: ['fate'] };
  const spot = e => { const c = $('.page #pc'), r = c.getBoundingClientRect(); return [(e.clientX - r.left) / r.width * c.width, (e.clientY - r.top) / r.height * c.height]; };
  document.addEventListener('pointerdown', e => { if (!st.pen || e.target.id !== 'pc' || !e.isPrimary) return; e.preventDefault(); e.target.setPointerCapture(e.pointerId); st.path = [spot(e)]; });
  document.addEventListener('pointermove', e => {
    const L = st.path, c = $('.page #pc'); if (!L || !c || !e.isPrimary) return; const g = c.getContext('2d'); g.strokeStyle = H.COLOR[st.pen]; g.lineWidth = Math.max(3, c.width / 110); g.lineCap = 'round';
    for (const x of e.getCoalescedEvents?.().length ? e.getCoalescedEvents() : [e]) { const p = spot(x); g.beginPath(); g.moveTo(...L.at(-1)); g.lineTo(...p); g.stroke(); L.push(p); }
  });
  for (const t of ['pointerup', 'pointercancel']) document.addEventListener(t, () => {
    const L = st.path, k = st.pen; if (!L) return; st.path = null; if (!$('.page #pc') || st.saved) return; if (t === 'pointercancel') return draw();
    const n = H.redo(st.found, st.R, k, L); if (!n) { draw(); return toast('선이 너무 짧음. 주름의 처음부터 끝까지 이어서 그어야 함'); }
    st.found = n; for (const q of AFTER[k]) { delete st.pick[q]; if (n.shape[q]) st.pick[q] = n.shape[q]; st.drawn.add(q); } st.pen = ''; st.mark = true; settle(); render(true); toast(`${H.LINE[k]}을 고침. 풀이도 바뀜`);
  });
  const pens = () => `<div class="f"><div class="l">색 선이 주름과 다르면 고칠 선을 누름</div><div class="pens">${Object.entries(H.LINE).map(([k, t]) => `<button type="button" data-act="ppen" data-k="${k}" aria-pressed="${st.pen === k}"><i style="background:${H.COLOR[k]}"></i>${t}</button>`).join('')}</div></div>`;
  function draw() {
    const c = $('.page #pc'); if (c && st.view) { const g = c.getContext('2d'); c.width = st.view.width; c.height = st.view.height; g.drawImage(st.bold || st.pen ? st.strong : st.view, 0, 0); if (st.mark) stroke(g, Object.keys(H.LINE).filter(k => k !== st.pen), Math.max(3, c.width / 150)); }
    if (st.view) for (const c of document.querySelectorAll('.page [data-part]')) {
      const v = st.view, [x, y, w, h] = PART[c.dataset.part], X = (st.hand === 'right' ? 1 - x - w : x) * v.width, Y = y * v.height, g = c.getContext('2d'); c.width = Math.round(w * v.width); c.height = Math.round(h * v.height); g.translate(-X, -Y); g.drawImage(st.strong, 0, 0); if (st.mark) stroke(g, SEE[c.dataset.part], Math.max(2, v.width / 260));
    }
    shoot.draw();
    const s = $('.page #ps'); if (s && photo.bmp) { s.width = photo.bmp.width; s.height = photo.bmp.height; s.getContext('2d').drawImage(photo.bmp, 0, 0); }
  }

  // ---------- 풀이 ----------
  /** live: 방금 찍은 손. 읽은 모양을 그 자리에서 고칠 수 있음. 보관한 기록은 풀이만 보여줌 */
  function items(shape, live) {
    const L = H.read(shape), life = `<p class="p">${H.LIFE}</p>`, F = st.found;
    const how = k => !live ? '고른 모양' : F?.shape[k] !== shape[k] ? '직접 고른 모양' : st.drawn.has(k) ? '직접 그은 선에서 읽은 모양' : F.close.includes(k) ? '앱이 읽은 모양(확인이 필요함)' : '앱이 읽은 모양';
    const btn = (k, t) => live && !st.saved ? `<button class="btn line" data-act="pfix" data-k="${k}" aria-expanded="${st.open.has(k)}">${st.open.has(k) ? '닫기' : t}</button>${st.open.has(k) ? fix(k) + (k === 'heart' ? '<button class="btn soft" data-act="pone">감정선과 두뇌선이 한 줄로 이어져 있음</button>' : '') : ''}` : '';
    const one = x => { const a = H.ABOUT[x.k]; return sec(h2(x.name, x.label), live && F?.close.includes(x.k) && F.shape[x.k] === shape[x.k] ? '<p class="s">다른 모양과 비슷해 헷갈릴 수 있음. 사진과 견주어 보고 다르면 고침.</p>' : '', a ? `<p class="p">${a[0]}</p>` : '', `<p class="p">${x.text}</p>`, x.k === 'life' ? life : '', `<details><summary>근거</summary><div>${[`${how(x.k)}: ${x.label}`, ...[...(a ? a[1] : []), ...x.src].map(([q, b]) => `옛 책의 내용(${b}): ${q}`), ...(x.k === 'life' ? ['생명선과 수명: 시신 60구를 잰 2019년 연구에서 뚜렷한 관련이 없었음'] : [])].map(t => `<p class="s">${t}</p>`).join('')}</div></details>`, btn(x.k, '모양이 다르면 고치기')); };
    const miss = k => sec(h2(H.NAME[k], '읽지 못함'), '<p class="p">사진에서 또렷하게 찾지 못했습니다. 눈으로 보이면 직접 고를 수 있습니다.</p>', k === 'life' ? life : '', btn(k, '직접 고르기'));
    if (!live) return L.map(one).join('') + (L.some(x => x.k === 'life') ? '' : sec(h2('생명선'), life));
    const keys = shape.one === 'one' ? ['one', 'life', 'fate'] : ['heart', 'start', 'slope', 'life', 'fate'], on = k => k === 'one' || !!F.shape[k]; // 읽은 것을 먼저 두고, 고쳐도 자리가 바뀌지 않게 함
    return [...keys.filter(on), ...keys.filter(k => !on(k))].map(k => { const x = L.find(x => x.k === k); return x ? one(x) : miss(k); }).join('');
  }
  function result() {
    if (!st.view) return home(); const F = Object.keys(H.LINE).filter(k => st.found.lines[k]), names = F.map(k => H.LINE[k]).join(', '), s = st.res || {};
    return `${head('손금 풀이', '#/palm', '', `${esc(nameOf(st.who))} · ${H.HAND[st.hand]}`)}<div class="body">${sec(st.warn ? note('손이 비스듬히 찍힘', '선을 잘못 읽을 수 있음. 똑바로 다시 찍으면 더 잘 읽음') : '', F.length ? '' : note('선을 또렷하게 찾지 못함', '밝은 곳에서 그림자 없이 손바닥을 화면에 가득 차게 다시 찍으면 읽을 수 있음. 아래에서 직접 골라도 됨'), `${st.pen ? `<div class="box" role="status">${H.LINE[st.pen]} 고치는 중. 아래 사진에서 그 주름을 처음부터 끝까지 손가락이나 마우스로 따라 그음. 조금 벗어나도 가까운 주름에 맞춤</div>` : ''}<canvas id="pc" class="face${st.pen ? ' pen' : ''}" role="img" aria-label="찾은 선을 그린 손바닥 사진"></canvas>`, st.saved ? '' : pens(),
      st.saved ? `<div class="legend">${F.map(k => `<span><i style="background:${H.COLOR[k]}"></i>${H.LINE[k]}</span>`).join('')}</div>` : '', F.length ? `<p class="s">그려진 색 선은 ${names}임. 앱이 사진에서 찾은 것이라 틀릴 수 있음.</p>` : '',
      `<details><summary>보기 설정과 손 바꾸기</summary><div><label class="chk"><input type="checkbox" data-palm="mark" ${st.mark ? 'checked' : ''}><span>찾은 선 보기</span></label><label class="chk"><input type="checkbox" data-palm="bold" ${st.bold ? 'checked' : ''}><span>주름을 진하게 보기</span></label>${st.saved ? '' : `<div class="f"><div class="l">찍은 손(앱이 찾음. 다르면 고침)</div>${seg('pp.hand', Object.entries(H.HAND), st.hand)}</div>`}</div></details>`)}<div class="gap"></div>${items(s, true)}${END}
${sec(h2('보관'), st.saved ? `<div class="box">${st.saved.id ? '드라이브의 관상 폴더 안 손금 폴더에 보관함' : '사진 없이 풀이만 이 앱에 보관함'}</div>${st.saved.id ? moveNote(st.saved) : ''}${FACE.toTotal(st.who)}<a class="btn line" href="#/palm">다른 손 보기</a>` : `${whoSel()}<button class="btn" data-act="psave" ${st.busy || !st.res ? 'disabled' : ''}>${st.busy || '사진 보관'}</button><button class="btn line" data-act="pkeep" ${st.busy || !st.res ? 'disabled' : ''}>사진 없이 풀이만 보관</button><p class="s">인물을 고르고 보관하면 사주·관상과 합친 총괄 풀이에 쓰임. 사진 보관은 선을 그리지 않은 손바닥 사진과 이 풀이를 함께 남김. 지문이 남지 않게 손가락 끝은 잘라 내거나 회색으로 가림. 사진은 구글 드라이브의 관상 폴더 안 손금 폴더에 일반 사진으로 저장함. 풀이만 보관하면 모양만 이 앱에 남김. 누르지 않고 나가면 남지 않음.</p>`)}</div>${foot('face')}`;
  }
  /** 같은 사람의 다른 손 기록이 있으면 고른 모양을 나란히 보여줌 */
  function pair(r) {
    const o = r.who && DB.list('palm').filter(x => x.who === r.who && x.hand !== r.hand).sort((a, b) => b.at - a.at)[0]; if (!o) return '';
    const [a, b] = r.hand === 'left' ? [r, o] : [o, r], c = [a, b].map(x => H.clean(x.shape)), K = Object.keys(H.NAME).filter(k => c[0][k] || c[1][k]);
    return K.length ? sec(h2('두 손 견주기'), `<table><thead><tr><th>선</th><th>왼손</th><th>오른손</th></tr></thead><tbody>${K.map(k => `<tr><th>${H.NAME[k]}</th>${c.map(s => `<td>${s[k] ? H.label(k, s[k]) : '고르지 않음'}</td>`).join('')}</tr>`).join('')}</tbody></table>`, '<p class="s">서양 책 두 권은 왼손을 타고난 면, 오른손을 길러 온 면으로 적었습니다. 인도 손금 책은 남자는 오른손, 여자는 왼손을 본다고 적어 서로 다릅니다.</p>') : '';
  }
  function saved(id) {
    const r = DB.get(id); if (!r || r.type !== 'palm') return head('기록이 없음', '#/palm') + foot('face');
    if (photo.id !== id) { photo = { id, bmp: null, wait: false }; if (r.file && G.linked()) setTimeout(() => show(id), 0); }
    return `${head('손금 풀이', '#/palm', '', `${who(r)} · ${day(r.at)}`)}<div class="body">${sec(!r.file ? '<p class="s">사진 없이 풀이만 보관한 기록임</p>' : photo.bmp ? '<canvas id="ps" class="face" role="img" aria-label="보관한 사진"></canvas>' : `<button class="btn line" data-act="pshow" ${photo.wait ? 'disabled' : ''}>${photo.wait ? '사진을 받는 중…' : '드라이브에서 사진 보기'}</button>`)}${items(r.shape)}${pair(r)}${END}${sec(FACE.toTotal(r.who), `<button class="btn red" data-act="pdel">${r.file ? '사진과 기록 삭제' : '기록 삭제'}</button>`)}</div>${foot('face')}`;
  }
  async function show(id) {
    if (photo.wait) return; photo.wait = true; const p = photo; render(true);
    try { await connect(); const r = DB.get(id); p.bmp = await createImageBitmap(await G.getPhoto(r.file)); } catch (e) { toast(/\(404/.test(e.message) ? '드라이브에 사진이 없음. 지웠거나 다른 계정으로 연결함' : e.message); }
    p.wait = false; if (photo === p && DB.S) render(true);
  }
  async function save() {
    if (st.busy || st.saved) return; const s = st; s.pen = ''; s.busy = '보관하는 중…'; render(true);
    try {
      await connect(); const b = await new Promise(r => s.view.toBlob(r, 'image/jpeg', .92)), f = await G.putPhoto(stamp() + '_손금.jpg', b, 'palm'); if (!DB.S) return;
      await DB.put('palm', DB.uid(), { who: s.who, at: Date.now(), hand: s.hand, shape: s.res, file: f.id, std: H.STD }); s.saved = f; toast('사진을 보관함'); auto();
    } catch (e) { toast('보관하지 못함: ' + e.message); }
    s.busy = ''; if (st === s && DB.S) render(true);
  }
  /** 사진 없이 고른 모양만 남김 */
  async function keep() {
    if (st.busy || st.saved) return; if (!st.who) return toast('인물을 먼저 골라야 함'); const s = st; s.pen = '';
    await DB.put('palm', DB.uid(), { who: s.who, at: Date.now(), hand: s.hand, shape: s.res, file: '', std: H.STD }); s.saved = {}; toast('풀이를 보관함'); auto(); render(true);
  }
  /** 총괄 풀이에 쓸 손금: 손마다 가장 나중 기록 하나 */
  const last = w => { const L = DB.list('palm').filter(r => r.who === w).sort((a, b) => b.at - a.at); if (st.res && st.who === w) L.unshift({ hand: st.hand, shape: st.res, at: Date.now() }); return ['left', 'right'].map(h => L.find(r => r.hand === h)).filter(Boolean); };
  return {
    setWho: w => { st.who = w; }, last, clear, draw, busy: () => !!st.busy || shoot.busy(), leave: shoot.leave,
    view: b => !b ? home() : b === 'read' ? result() : saved(b),
    act: {
      ...shoot.act,
      pfix: d => { st.open.has(d.k) ? st.open.delete(d.k) : st.open.add(d.k); render(true); },
      ppen: d => { st.pen = st.pen === d.k ? '' : d.k; st.path = null; render(true); $('.page #pc')?.scrollIntoView({ block: 'center' }); },
      pone: () => { st.pick.one = 'one'; st.open.delete('heart'); settle(); render(true); },
      psave: save, pkeep: keep, pshow: () => show(photo.id),
      pdel: async () => { const id = photo.id, r = DB.get(id); if (!confirm(r.file ? '사진과 기록을 삭제할까요? 사진은 드라이브 휴지통으로 옮김' : '기록을 삭제할까요?')) return; if (r.file) { await connect(); await G.trashPhoto(r.file); } await DB.remove(id); location.hash = '#/palm'; auto(); },
    },
    pick: (k, v) => { if (st.busy || st.saved) return; if (k === 'hand') st.hand = v; else { if (st.pick[k] === v) delete st.pick[k]; else st.pick[k] = v; settle(); } render(true); },
    change: t => { const k = t.dataset.palm; if (k === 'who') { st.who = t.value; setCur(t.value); render(true); } else if (k === 'mark' || k === 'bold') { st[k] = t.checked; draw(); } else if (k === 'file' && t.files[0]) { const f = t.files[0]; t.value = ''; shoot.take(f); } },
  };
}
