// 관상 화면. ui.js의 공통 부품을 받아 씀
import * as F from './face.js';
import { compose } from './faceread.js';
import * as DB from './store.js';
import * as G from './drive.js';
export function make({ $, esc, head, foot, sec, h2, seg, note, ic, toast, render, people, stamp, auto }) {
  const fresh = () => ({ cv: null, pts: null, view: null, hair: null, hide: false, pick: {}, who: '', res: null, saved: null, warn: '', busy: '' });
  let st = fresh(), live = null, photo = { id: null, bmp: null, wait: false, dir: null };
  const stopLive = () => { live?.getTracks().forEach(t => t.stop()); live = null; };
  const clear = () => { stopLive(); st = fresh(); photo = { id: null, bmp: null, wait: false, dir: null }; };
  const cam = !matchMedia('(pointer:coarse)').matches && !!navigator.mediaDevices?.getUserMedia; // PC는 카메라 화면을 앱 안에 띄움
  const nameOf = w => w ? DB.get(w)?.name || '삭제한 인물' : '인물 정하지 않음';
  const day = t => new Date(t).toLocaleDateString('ko-KR');
  const whoSel = () => `<div class="f"><label for="fw">인물(고르지 않아도 됨)</label><select id="fw" data-face="who"><option value="">고르지 않음</option>${people().map(p => `<option value="${p.id}" ${p.id === st.who ? 'selected' : ''}>${esc(p.name)} (${esc(p.rel)})</option>`).join('')}</select></div>`;
  const END = `<div class="ai">${F.END}</div>`;

  /** 관상, 손금, 총괄 풀이를 오가는 단추 */
  const kinds = on => `<nav class="tabs kinds" aria-label="종류">${[['face', '관상'], ['palm', '손금'], ['total', '총괄']].map(([k, t]) => `<a href="#/${k}" ${k === on ? 'aria-current="page"' : ''}>${t}</a>`).join('')}</nav>`;

  // ---------- 사진 넣기 ----------
  function home() {
    const L = DB.list('face').sort((a, b) => b.at - a.at);
    return `${head('관상·손금')}<div class="body">${sec(kinds('face'), note('재미로 보는 풀이입니다', '얼굴로 성격, 능력, 건강, 앞날을 알 수 없습니다. 채용이나 거래처럼 사람을 판단하는 일에는 쓰지 않습니다.'), whoSel(),
      live ? '<video id="fv" class="face" autoplay playsinline muted></video><button class="btn" data-act="fshot">찍기</button><button class="btn soft" data-act="fcamoff">그만두기</button>'
        : st.busy ? `<div class="box" role="status">${st.busy}</div>` : `<button class="btn" data-act="fcam">사진 찍기</button><button class="btn line" data-act="ffile">사진 고르기</button>`,
      '<input type="file" id="fcamf" data-face="file" accept="image/*" capture="environment" hidden><input type="file" id="ffilef" data-face="file" accept="image/*" hidden>',
      '<p class="s">안경을 벗고 앞머리를 올린 뒤, 입을 다물고 정면을 보고 찍음. 사진은 이 기기 안에서만 살피며 밖으로 보내지 않음. 다른 사람의 사진은 본인의 허락을 받고 써야 함.</p>')}
${L.length ? '<div class="gap"></div>' + sec(h2('보관한 기록', L.length + '건')) + L.map(r => `<a class="person" href="#/face/${r.id}"><div><b>${esc(nameOf(r.who))}</b><div class="b">${day(r.at)}</div></div>${ic('next', 20)}</a>`).join('') : ''}</div>${foot('face')}`;
  }
  async function take(src) { // src: 파일 또는 비디오
    const s = st = { ...fresh(), who: st.who, busy: '사진을 살피는 중. 처음 한 번은 부품 약 13MB를 받으므로 시간이 걸림' }; render(true);
    try {
      let b; try { b = src instanceof Blob ? await createImageBitmap(src) : src; } catch { throw new Error('이 사진 형식은 열 수 없음. JPG 사진을 골라야 함'); }
      const k = Math.min(1, 1280 / Math.max(b.width, b.height)), cv = document.createElement('canvas'); cv.width = Math.round(b.width * k); cv.height = Math.round(b.height * k);
      cv.getContext('2d').drawImage(b, 0, 0, cv.width, cv.height); b.close?.(); // 다시 그리면서 촬영 위치 같은 딸린 정보가 빠짐
      await new Promise(r => setTimeout(r, 30)); const { P, warn } = await F.detect(cv); if (st !== s) return;
      Object.assign(s, upright(cv, P), { cv, warn, busy: '' }); location.hash = '#/face/new';
    } catch (e) { if (st !== s) return; st = { ...fresh(), who: s.who }; render(true); toast(e.message); }
  }
  /** 눈이 수평이 되게 돌리고 얼굴 둘레만 잘라 보여 줄 그림과 그 위의 점을 만듦 */
  function upright(cv, P) {
    const a = -F.tilt(P), c = Math.cos(a), n = Math.sin(a), R = P.map(([x, y]) => [x * c - y * n, x * n + y * c]), L = F.lines(R), H = L.chin - L.brow, cx = (R[234][0] + R[454][0]) / 2, w = Math.max(R[454][0] - R[234][0], H) * 1.5, y0 = L.brow - H * .95, h = H * 2.15, k = Math.min(1, 900 / w), x0 = cx - w / 2;
    const v = document.createElement('canvas'); v.width = Math.round(w * k); v.height = Math.round(h * k); const g = v.getContext('2d'); g.fillStyle = '#F1F2F4'; g.fillRect(0, 0, v.width, v.height); g.setTransform(k * c, k * n, -k * n, k * c, -x0 * k, -y0 * k); g.drawImage(cv, 0, 0);
    return { view: v, pts: R.map(([x, y]) => [(x - x0) * k, (y - y0) * k]) };
  }

  // ---------- 머리선과 모양 고르기 ----------
  const hairY = () => st.hair ?? F.lines(st.pts).top, limit = y => Math.max(st.view.height * .02, Math.min(F.lines(st.pts).brow - st.view.height * .03, y));
  function edit() {
    if (!st.view) return home();
    return `${head('모양 고르기', '#/face', '', esc(nameOf(st.who)))}<div class="body">${st.warn ? sec(note('세 구간과 입꼬리는 다르게 나올 수 있음', st.warn), '<a class="btn soft" href="#/face">다른 사진 쓰기</a>') : ''}${sec(h2('머리선 맞추기'), `<div class="facebox" style="aspect-ratio:${st.view.width}/${st.view.height}"><canvas id="fc" class="face" role="img" aria-label="고른 사진"></canvas>${st.hide ? '' : '<div class="hairline" id="fh" role="slider" tabindex="0" aria-label="머리선 높이" aria-orientation="vertical" aria-valuemin="0" aria-valuemax="100"><span>머리선</span></div>'}</div>`,
      `<p class="s">노란 선의 손잡이를 끌어 머리카락이 시작되는 곳에 맞춤. 흰 선은 눈썹, 코밑, 턱끝임.</p>`, `<label class="chk"><input type="checkbox" data-face="hide" ${st.hide ? 'checked' : ''}><span>앞머리나 모자에 가려 보이지 않음<small>얼굴의 세 구간은 풀이하지 않음</small></span></label>`)}
<div class="gap"></div>${sec(h2('모양 고르기', '모르면 비워 둠'), ...Object.entries(F.PICK).map(([k, o]) => `<div class="f"><div class="l">${F.NAME[k]}</div>${seg('fp.' + k, o, st.pick[k])}</div>`), '<button class="btn" data-act="fread">풀이 보기</button>')}</div>${foot('face')}`;
  }
  function draw() {
    const c = $('.page #fc'); if (c && st.view) {
      c.width = st.view.width; c.height = st.view.height; const g = c.getContext('2d'), L = F.lines(st.pts); g.drawImage(st.view, 0, 0);
      if (c.dataset.plain == null) { g.lineWidth = Math.max(2, c.width / 260); for (const y of [L.brow, L.nose, L.chin]) { g.strokeStyle = 'rgba(0,0,0,.45)'; g.strokeRect(0, y - g.lineWidth, c.width, g.lineWidth * 2); g.strokeStyle = '#fff'; g.beginPath(); g.moveTo(0, y); g.lineTo(c.width, y); g.stroke(); } }
    }
    line(); const v = $('.page #fv'); if (v && live && v.srcObject !== live) v.srcObject = live;
    const s = $('.page #fs'); if (s && photo.bmp) { s.width = photo.bmp.width; s.height = photo.bmp.height; s.getContext('2d').drawImage(photo.bmp, 0, 0); }
  }
  const line = () => { const h = $('.page #fh'); if (h && st.view) { const p = hairY() / st.view.height * 100; h.style.top = p + '%'; h.setAttribute('aria-valuenow', Math.round(p)); } };
  let drag = null;
  document.addEventListener('pointerdown', e => { const h = e.target.closest?.('#fh'); if (!h || !st.view) return; e.preventDefault(); h.focus({ preventScroll: true }); h.setPointerCapture(e.pointerId); drag = { y: e.clientY, v: hairY(), k: st.view.height / h.parentNode.clientHeight }; });
  document.addEventListener('pointermove', e => { if (drag && st.view) { st.hair = limit(drag.v + (e.clientY - drag.y) * drag.k); line(); } });
  for (const t of ['pointerup', 'pointercancel']) document.addEventListener(t, () => { if (drag && st.view) st.hair = hairY(); drag = null; });
  document.addEventListener('keydown', e => { if (e.target.id !== 'fh' || !st.view) return; const d = { ArrowUp: -1, ArrowDown: 1, Enter: 0, ' ': 0 }[e.key]; if (d == null) return; e.preventDefault(); st.hair = limit(hairY() + d * st.view.height * .005); line(); });

  // ---------- 풀이 ----------
  const pct = x => Math.round(x * 100) + '%';
  function measured(k, v) { // 잰 값을 쉬운 말로
    if (!v) return ''; if (k === 'three' && v.three) return `이마 ${pct(v.three[0])}, 코 ${pct(v.three[1])}, 턱 ${pct(v.three[2])}`;
    return k === 'gap' ? `눈썹 사이는 눈 길이의 ${v.gap.toFixed(2)}배` : k === 'lip' ? v.lip > .05 ? `입꼬리는 입술 가운데보다 입 너비의 ${(v.lip * 100).toFixed(1)}% 위` : '' : '';
  }
  const BAND = { three: '세 구간이 모두 30~36%이면 고른 편', gap: '눈 길이의 1.15배를 넘으면 넓은 편', lip: '입 너비의 5%를 넘게 올라가면 올라간 편' };
  const portrait = k => { const [n, job, when] = F.WHO[k]; return `<figure class="like"><img src="p-${k}.jpg" alt="${n}의 초상" width="240" height="288" loading="lazy"><figcaption><b>${n}</b>${job}<small>${when}</small></figcaption></figure>`; };
  const basis = (k, shape, val) => k in BAND ? `${measured(k, val) ? '잰 값: ' + measured(k, val) + '. ' : ''}나누는 기준: ${BAND[k]}(앱의 제안값)` : (o => o ? `고른 모양: ${F.NAME[k]} ${o[1]}` : '')(F.PICK[k].find(o => o[0] === shape[k]));
  /** 종합 풀이의 글 목록을 화면으로. 굵은 선이 있는 글이 옛 책의 말, 나머지는 해설 */
  const show1 = (L, shape, val) => L.map(x => Array.isArray(x) ? `<blockquote class="old">${x[0]}<small>${F.cite([x[1], x[2]])}</small></blockquote>`
    : x.t ? `<h3>${x.t}</h3>` : x.c ? `<div class="chips"><i>근거</i>${x.c.map(t => `<span>${esc(t)}</span>`).join('')}</div>` : x.h ? `<p class="p${x.big ? ' big' : ''}">${x.l ? `<b class="lb">${x.l}</b>` : ''}${x.h}</p>`
    : x.H ? `<div class="wide"><table><thead><tr>${x.H.map(c => `<th>${c}</th>`).join('')}</tr></thead><tbody>${x.R.map(r => `<tr>${r.map((c, i) => i ? `<td>${c}</td>` : `<th>${c}</th>`).join('')}</tr>`).join('')}</tbody></table></div>`
    : x.like ? `<div class="angle"><b>비슷한 모양의 옛 초상</b><div class="likes">${x.like.map(portrait).join('')}</div></div>`
    : x.src ? x.src.map(s => `<p class="s">${F.cite(s)}</p>`).join('') : x.basis ? x.basis.map(k => basis(k, shape, val)).filter(Boolean).map(t => `<p class="s">${t}</p>`).join('')
    : x.more ? `<details><summary>${x.more}</summary><div>${show1(x.L, shape, val)}</div></details>` : '').join('');
  function items(shape, val) {
    const W = [...new Set(Object.keys(F.LIKE).flatMap(k => F.LIKE[k][shape[k]] || []))];
    return lay(compose(shape), shape, val, W.length ? sec(`<p class="s">옛 초상은 모양을 알아보기 쉽게 곁들인 예이며, 그 인물과 닮았거나 그 인물처럼 된다는 뜻이 아님. 얼굴 둘레만 잘라 씀. 출처: ${[...new Set(W.map(k => F.WHO[k][3]))].join(', ')}</p>`) : '');
  }
  /** 절의 목록을 차례와 함께 화면으로. 총괄 풀이도 같이 씀 */
  function lay(L, shape = {}, val, tail = '') {
    const open = L.filter(x => !x.fold);
    return `<div class="reading">${sec('<p class="s">굵은 선이 있는 글은 옛 책의 말이고, 나머지는 그 뜻을 AI가 이어 쓴 해설임.</p>', `<details><summary>차례</summary><div class="toc">${open.map(x => `<button data-act="fgo" data-v="${L.indexOf(x)}">${x.t}</button>`).join('')}</div></details>`)}`
      + L.map((x, i) => x.fold ? `<section class="sec fold"><details><summary>${x.t}</summary><div>${show1(x.L, shape, val)}</div></details></section>` : `<section class="sec" id="fr${i}">${h2(x.t, x.s)}${show1(x.L, shape, val)}</section>`).join('') + tail + '</div>';
  }
  function result() {
    if (!st.res) return st.view ? edit() : home();
    return `${head('관상 풀이', '#/face/new', '', esc(nameOf(st.who)))}<div class="body">${sec('<canvas id="fc" class="face" data-plain role="img" aria-label="고른 사진"></canvas>', st.warn ? '<p class="s">고개가 기울어진 사진이라 세 구간과 입꼬리는 다르게 나올 수 있음.</p>' : '')}${items(st.res.shape, st.res.value)}${END}
${sec(h2('보관'), st.saved ? `<div class="box">${st.saved.id ? '드라이브의 관상 폴더에 보관함' : '사진 없이 풀이만 이 앱에 보관함'}</div>${st.saved.id ? moveNote(st.saved) : ''}${toTotal(st.who)}<a class="btn line" href="#/face">다른 사진 보기</a>` : `${whoSel()}<button class="btn" data-act="fsave" ${st.busy ? 'disabled' : ''}>${st.busy || '사진 보관'}</button><button class="btn line" data-act="fkeep" ${st.busy ? 'disabled' : ''}>사진 없이 풀이만 보관</button><p class="s">인물을 고르고 보관하면 사주·손금과 합친 총괄 풀이에 쓰임. 사진 보관은 사진과 이 풀이를 함께 남김. 사진은 구글 드라이브의 관상 폴더에 일반 사진으로 저장함. 풀이만 보관하면 고른 모양만 이 앱에 남김. 누르지 않고 나가면 남지 않음.</p>`)}</div>${foot('face')}`;
  }
  const toTotal = w => w && DB.get(w) ? `<a class="btn" href="#/p/${w}/total">총괄 풀이 보기</a>` : '';
  const moveNote = s => s.moved ? '' : note('폴더를 한 번 옮겨야 함', `지금 관상 폴더는 드라이브의 맨 위에 있음. <ol><li>드라이브(Drive)를 엶</li><li>"관상" 폴더 옆의 점 세 개(⋮)를 누름</li><li>이동(Move)을 누르고 "사주풀이" 폴더를 고름</li></ol>옮긴 뒤에도 사진은 그 폴더에 계속 저장됨. <a href="https://drive.google.com/drive/my-drive" target="_blank" rel="noopener noreferrer" style="text-decoration:underline">드라이브 열기</a>`);
  function saved(id) {
    const r = DB.get(id); if (!r || r.type !== 'face') return head('기록이 없음', '#/face') + foot('face');
    if (photo.id !== id) { photo = { id, bmp: null, wait: false }; if (r.file && G.linked()) setTimeout(() => show(id), 0); }
    return `${head('관상 풀이', '#/face', '', `${esc(nameOf(r.who))} · ${day(r.at)}`)}<div class="body">${sec(!r.file ? '<p class="s">사진 없이 풀이만 보관한 기록임</p>' : photo.bmp ? '<canvas id="fs" class="face" role="img" aria-label="보관한 사진"></canvas>' : `<button class="btn line" data-act="fshow" ${photo.wait ? 'disabled' : ''}>${photo.wait ? '사진을 받는 중…' : '드라이브에서 사진 보기'}</button>`)}${items(r.shape)}${END}${sec(toTotal(r.who), `<button class="btn red" data-act="fdel">${r.file ? '사진과 기록 삭제' : '기록 삭제'}</button>`)}</div>${foot('face')}`;
  }
  async function connect() { try { await G.connect(DB.S.sync.hint); } catch (e) { throw e instanceof G.PopupError ? new Error(e.message + '. 자료(Data) 메뉴에서 먼저 연결한 뒤 다시 해야 함') : e; } if (!DB.S) throw new Error('앱이 잠김'); if (!DB.S.sync.hint) { DB.S.sync.hint = await G.account(); await DB.save(); } }
  async function show(id) {
    if (photo.wait) return; photo.wait = true; const p = photo; render(true);
    try { await connect(); const r = DB.get(id); p.bmp = await createImageBitmap(await G.getPhoto(r.file)); } catch (e) { toast(/\(404/.test(e.message) ? '드라이브에 사진이 없음. 지웠거나 다른 계정으로 연결함' : e.message); }
    p.wait = false; if (photo === p && DB.S) render(true);
  }
  async function save() {
    if (st.busy || st.saved) return; const s = st; s.busy = '보관하는 중…'; render(true);
    try {
      await connect(); const b = await new Promise(r => s.cv.toBlob(r, 'image/jpeg', .9)), f = await G.putPhoto(stamp() + '_관상.jpg', b); if (!DB.S) return;
      await DB.put('face', DB.uid(), { who: s.who, at: Date.now(), shape: s.res.shape, file: f.id, std: F.STD }); s.saved = f; toast('사진을 보관함'); auto();
    } catch (e) { toast('보관하지 못함: ' + e.message); }
    s.busy = ''; if (st === s && DB.S) render(true);
  }
  /** 사진 없이 고른 모양만 남김. 드라이브에 연결하지 않아도 됨 */
  async function keep() {
    if (st.busy || st.saved) return; if (!st.who) return toast('인물을 먼저 골라야 함'); const s = st;
    await DB.put('face', DB.uid(), { who: s.who, at: Date.now(), shape: s.res.shape, file: '', std: F.STD }); s.saved = {}; toast('풀이를 보관함'); auto(); render(true);
  }
  /** 인물을 지울 때 그 사람의 관상·손금 기록도 지울지 물음 */
  async function personGone(id) {
    const L = [...DB.list('face'), ...DB.list('palm')].filter(r => r.who === id); if (!L.length || !confirm(`이 사람의 관상·손금 기록 ${L.length}건과 사진도 함께 지울까요? 취소를 누르면 기록과 사진은 남김`)) return;
    try { if (L.some(r => r.file)) await connect(); for (const r of L) { if (r.file) await G.trashPhoto(r.file); await DB.remove(r.id); } } catch (e) { toast('사진은 지우지 못함: ' + e.message + '. 관상·손금 메뉴의 기록에서 지울 수 있음'); }
  }
  return {
    connect, lay, toTotal, setWho: w => { st.who = w; }, last: w => st.res && st.who === w ? { shape: st.res.shape, at: Date.now() } : DB.list('face').filter(r => r.who === w).sort((a, b) => b.at - a.at)[0], nameOf, day, moveNote, kinds, cam, clear, draw, personGone, busy: () => !!st.busy, leave: () => { if (live) { stopLive(); } },
    view: b => !b ? home() : b === 'new' ? edit() : b === 'read' ? result() : saved(b),
    act: {
      fcam: async () => { if (!cam) return $('.page #fcamf').click(); try { live = await navigator.mediaDevices.getUserMedia({ video: { width: { ideal: 1280 }, height: { ideal: 960 } }, audio: false }); } catch (e) { return toast(e.name === 'NotAllowedError' ? '카메라를 쓸 수 있게 허용해야 함' : '카메라를 찾지 못함. 사진 고르기를 쓸 수 있음'); } if (!DB.S || !/^#\/face\/?$/.test(location.hash)) return stopLive(); render(true); },
      ffile: () => $('.page #ffilef').click(), fcamoff: () => { stopLive(); render(true); },
      fshot: async () => { const v = $('.page #fv'); if (!v?.videoWidth) return toast('카메라가 켜지는 중임'); const b = await createImageBitmap(v); stopLive(); await take(b); },
      fread: () => { if (st.hair == null && !st.hide) { $('.page #fh')?.scrollIntoView({ block: 'center' }); return toast('노란 머리선을 먼저 맞추거나, 보이지 않음을 골라야 함'); } const m = F.measure(st.pts, st.hide ? null : st.hair); st.res = { shape: { ...m.shape, ...st.pick }, value: m.value }; st.saved = null; location.hash = '#/face/read'; },
      fgo: d => $('.page #fr' + d.v)?.scrollIntoView({ block: 'start' }), fsave: save, fkeep: keep, fshow: () => show(photo.id),
      fdel: async () => { const id = photo.id, r = DB.get(id); if (!confirm(r.file ? '사진과 기록을 삭제할까요? 사진은 드라이브 휴지통으로 옮김' : '기록을 삭제할까요?')) return; if (r.file) { await connect(); await G.trashPhoto(r.file); } await DB.remove(id); location.hash = '#/face'; auto(); },
    },
    pick: (k, v, b) => { st.pick[k] = v; b.parentNode.querySelectorAll('button').forEach(x => x.setAttribute('aria-pressed', x === b)); },
    change: t => { const k = t.dataset.face; if (k === 'who') st.who = t.value; else if (k === 'hide') { st.hide = t.checked; render(true); } else if (k === 'file' && t.files[0]) { const f = t.files[0]; t.value = ''; take(f); } },
  };
}
