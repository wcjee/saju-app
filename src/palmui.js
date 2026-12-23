// 손금 화면. ui.js의 공통 부품과 관상 화면의 드라이브 연결을 받아 씀
import * as H from './palm.js';
import * as DB from './store.js';
import * as G from './drive.js';
export function make({ $, esc, head, foot, sec, h2, seg, note, ic, toast, render, people, stamp, auto, FACE }) {
  const { connect, nameOf, day, moveNote, kinds, cam } = FACE;
  const fresh = () => ({ view: null, R: null, hand: '', warn: false, bold: true, guide: true, pick: {}, who: '', res: null, saved: null, busy: '' });
  let st = fresh(), live = null, photo = { id: null, bmp: null, wait: false };
  const stopLive = () => { live?.getTracks().forEach(t => t.stop()); live = null; };
  const clear = () => { stopLive(); st = fresh(); photo = { id: null, bmp: null, wait: false }; };
  const whoSel = () => `<div class="f"><label for="pw">인물(고르지 않아도 됨)</label><select id="pw" data-palm="who"><option value="">고르지 않음</option>${people().map(p => `<option value="${p.id}" ${p.id === st.who ? 'selected' : ''}>${esc(p.name)} (${esc(p.rel)})</option>`).join('')}</select></div>`;
  const END = `<div class="ai">${H.END}</div>`, who = r => `${esc(nameOf(r.who))} · ${H.HAND[r.hand]}`;

  // ---------- 사진 넣기 ----------
  function home() {
    const L = DB.list('palm').sort((a, b) => b.at - a.at);
    return `${head('관상·손금')}<div class="body">${sec(kinds('palm'), note('재미로 보는 풀이입니다', '손금으로 성격, 능력, 건강, 앞날을 알 수 없습니다. 채용이나 거래처럼 사람을 판단하는 일에는 쓰지 않습니다.'), whoSel(),
      live ? '<video id="pv" class="face" autoplay playsinline muted></video><button class="btn" data-act="pshot">찍기</button><button class="btn soft" data-act="pcamoff">그만두기</button>'
        : st.busy ? `<div class="box" role="status">${st.busy}</div>` : `<button class="btn" data-act="pcam">손바닥 사진 찍기</button><button class="btn line" data-act="pfile">사진 고르기</button>`,
      '<input type="file" id="pcamf" data-palm="file" accept="image/*" capture="environment" hidden><input type="file" id="pfilef" data-palm="file" accept="image/*" hidden>',
      '<p class="s">밝은 곳에서 손을 펴고, 손바닥이 화면을 가득 채우게 똑바로 찍음. 한 손씩 찍음. 사진은 이 기기 안에서만 살피며 밖으로 보내지 않음. 다른 사람의 사진은 본인의 허락을 받고 써야 함.</p>')}
${L.length ? '<div class="gap"></div>' + sec(h2('보관한 기록', L.length + '건')) + L.map(r => `<a class="person" href="#/palm/${r.id}"><div><b>${who(r)}</b><div class="b">${day(r.at)}</div></div>${ic('next', 20)}</a>`).join('') : ''}</div>${foot('face')}`;
  }
  async function take(src) { // src: 파일 또는 비디오 장면
    const s = st = { ...fresh(), who: st.who, busy: '손을 찾는 중. 처음 한 번은 부품을 받으므로 시간이 걸림(약 8MB, 관상을 쓴 적이 없으면 약 18MB)' }; render(true);
    try {
      let b; try { b = src instanceof Blob ? await createImageBitmap(src) : src; } catch { throw new Error('이 사진 형식은 열 수 없음. JPG 사진을 골라야 함'); }
      const k = Math.min(1, 1800 / Math.max(b.width, b.height)), cv = document.createElement('canvas'); cv.width = Math.round(b.width * k); cv.height = Math.round(b.height * k);
      cv.getContext('2d').drawImage(b, 0, 0, cv.width, cv.height); b.close?.(); // 다시 그리면서 촬영 위치 같은 딸린 정보가 빠짐
      await new Promise(r => setTimeout(r, 30)); const { P, hand, warn } = await H.detect(cv); if (st !== s) return;
      Object.assign(s, upright(cv, P), { hand, warn, busy: '' }); s.strong = strong(s.view); location.hash = '#/palm/new';
    } catch (e) { if (st !== s) return; st = { ...fresh(), who: s.who }; render(true); toast(e.message); }
  }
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

  // ---------- 모양 고르기 ----------
  const pic = (k, v) => `<svg viewBox="46 118 292 318" aria-hidden="true" ${st.hand === 'right' ? 'style="transform:scaleX(-1)"' : ''}><path class="o" d="${H.OUT}"/>${H.PIC[k][v].map(([c, d]) => `<path stroke="${H.COLOR[c]}" d="${d}"/>`).join('')}</svg>`;
  const ask = k => `<div class="f"><div class="l">${H.ASK[k]}</div><div class="pseg" role="group" aria-label="${H.NAME[k]}">${H.PICK[k].map(([v, t]) => `<button type="button" data-seg="pp.${k}" data-v="${v}" aria-pressed="${st.pick[k] === v}">${pic(k, v)}<span>${t}</span></button>`).join('')}</div></div>`;
  function edit() {
    if (!st.view) return home(); const one = st.pick.one === 'one', keys = Object.keys(H.PICK).filter(k => !one || !['heart', 'start', 'slope'].includes(k));
    return `${head('손금 모양 고르기', '#/palm', '', esc(nameOf(st.who)))}<div class="body">${sec(`<div class="f"><div class="l">찍은 손(앱이 찾음. 다르면 고침)</div>${seg('pp.hand', Object.entries(H.HAND), st.hand)}</div>`, st.warn ? note('손이 비스듬히 찍힘', '안내선이 많이 어긋날 수 있음. 똑바로 다시 찍으면 더 보기 쉬움') : '', '<canvas id="pc" class="face" role="img" aria-label="손바닥 사진"></canvas>',
      `<div class="legend">${Object.entries(H.LINE).map(([k, t]) => `<span><i style="background:${H.COLOR[k]}"></i>${t}</span>`).join('')}</div>`, '<p class="s">색 점선은 선이 있을 만한 자리를 알려 주는 그림이며, 앱이 찾은 실제 선이 아님. 가까이 있는 굵은 주름을 보고 아래에서 고름.</p>',
      `<label class="chk"><input type="checkbox" data-palm="guide" ${st.guide ? 'checked' : ''}><span>안내선 보기</span></label>`, `<label class="chk"><input type="checkbox" data-palm="bold" ${st.bold ? 'checked' : ''}><span>주름을 진하게 보기</span></label>`)}
<div class="gap"></div>${sec(h2('모양 고르기', '모르면 비워 둠'), ...keys.map(ask), one ? '<p class="s">두 선이 한 줄로 이어지면 나누어 볼 수 없어 감정선과 두뇌선은 묻지 않음.</p>' : '', '<button class="btn" data-act="pread">풀이 보기</button>')}</div>${foot('face')}`;
  }
  function draw() {
    const c = $('.page #pc'); if (c && st.view) {
      const plain = c.dataset.plain != null, g = c.getContext('2d'); c.width = st.view.width; c.height = st.view.height; g.drawImage(st.bold && !plain ? st.strong : st.view, 0, 0);
      if (st.guide && !plain) for (const [k, L] of Object.entries(H.guide(st.R))) { // 부드러운 점선
        const p = new Path2D(); p.moveTo(...L[0]); p.bezierCurveTo(...L[1], ...L[2], ...L[3]); const w = Math.max(3, c.width / 130); g.lineCap = 'round'; g.setLineDash([w * 2, w * 2.4]); g.strokeStyle = 'rgba(255,255,255,.9)'; g.lineWidth = w * 1.9; g.stroke(p); g.strokeStyle = H.COLOR[k]; g.lineWidth = w; g.stroke(p); g.setLineDash([]);
      }
    }
    const v = $('.page #pv'); if (v && live && v.srcObject !== live) v.srcObject = live;
    const s = $('.page #ps'); if (s && photo.bmp) { s.width = photo.bmp.width; s.height = photo.bmp.height; s.getContext('2d').drawImage(photo.bmp, 0, 0); }
  }

  // ---------- 풀이 ----------
  function items(shape) {
    const L = H.read(shape), life = `<p class="p">${H.LIFE}</p>`, one = x => sec(h2(x.name), `<p class="p">${x.text}</p>`, x.k === 'life' ? life : '', `<details><summary>근거</summary><div>${[`고른 모양: ${x.label}`, ...x.src.map(([q, b]) => `옛 책의 내용(${b}): ${q}`), ...(x.k === 'life' ? ['생명선과 수명: 시신 60구를 잰 2019년 연구에서 뚜렷한 관련이 없었음'] : [])].map(t => `<p class="s">${t}</p>`).join('')}</div></details>`);
    return L.map(one).join('') + (L.some(x => x.k === 'life') ? '' : sec(h2('생명선'), life));
  }
  function result() {
    if (!st.res) return st.view ? edit() : home();
    return `${head('손금 풀이', '#/palm/new', '', `${esc(nameOf(st.who))} · ${H.HAND[st.hand]}`)}<div class="body">${sec('<canvas id="pc" class="face" data-plain role="img" aria-label="손바닥 사진"></canvas>')}${items(st.res)}${END}
${sec(h2('보관'), st.saved ? `<div class="box">${st.saved.id ? '드라이브의 관상 폴더 안 손금 폴더에 보관함' : '사진 없이 풀이만 이 앱에 보관함'}</div>${st.saved.id ? moveNote(st.saved) : ''}${FACE.toTotal(st.who)}<a class="btn line" href="#/palm">다른 손 보기</a>` : `${whoSel()}<button class="btn" data-act="psave" ${st.busy ? 'disabled' : ''}>${st.busy || '사진 보관'}</button><button class="btn line" data-act="pkeep" ${st.busy ? 'disabled' : ''}>사진 없이 풀이만 보관</button><p class="s">인물을 고르고 보관하면 사주·관상과 합친 총괄 풀이에 쓰임. 사진 보관은 위의 사진과 이 풀이를 함께 남김. 지문이 남지 않게 손가락 끝은 잘라 내거나 회색으로 가림. 사진은 구글 드라이브의 관상 폴더 안 손금 폴더에 일반 사진으로 저장함. 풀이만 보관하면 고른 모양만 이 앱에 남김. 누르지 않고 나가면 남지 않음.</p>`)}</div>${foot('face')}`;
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
    if (st.busy || st.saved) return; const s = st; s.busy = '보관하는 중…'; render(true);
    try {
      await connect(); const b = await new Promise(r => s.view.toBlob(r, 'image/jpeg', .92)), f = await G.putPhoto(stamp() + '_손금.jpg', b, 'palm'); if (!DB.S) return;
      await DB.put('palm', DB.uid(), { who: s.who, at: Date.now(), hand: s.hand, shape: s.res, file: f.id, std: H.STD }); s.saved = f; toast('사진을 보관함'); auto();
    } catch (e) { toast('보관하지 못함: ' + e.message); }
    s.busy = ''; if (st === s && DB.S) render(true);
  }
  /** 사진 없이 고른 모양만 남김 */
  async function keep() {
    if (st.busy || st.saved) return; if (!st.who) return toast('인물을 먼저 골라야 함'); const s = st;
    await DB.put('palm', DB.uid(), { who: s.who, at: Date.now(), hand: s.hand, shape: s.res, file: '', std: H.STD }); s.saved = {}; toast('풀이를 보관함'); auto(); render(true);
  }
  /** 총괄 풀이에 쓸 손금: 손마다 가장 나중 기록 하나 */
  const last = w => { const L = DB.list('palm').filter(r => r.who === w).sort((a, b) => b.at - a.at); if (st.res && st.who === w) L.unshift({ hand: st.hand, shape: st.res, at: Date.now() }); return ['left', 'right'].map(h => L.find(r => r.hand === h)).filter(Boolean); };
  return {
    setWho: w => { st.who = w; }, last, clear, draw, busy: () => !!st.busy, leave: () => { if (live) stopLive(); },
    view: b => !b ? home() : b === 'new' ? edit() : b === 'read' ? result() : saved(b),
    act: {
      pcam: async () => { if (!cam) return $('.page #pcamf').click(); try { live = await navigator.mediaDevices.getUserMedia({ video: { width: { ideal: 1920 }, height: { ideal: 1080 } }, audio: false }); } catch (e) { return toast(e.name === 'NotAllowedError' ? '카메라를 쓸 수 있게 허용해야 함' : '카메라를 찾지 못함. 사진 고르기를 쓸 수 있음'); } if (!DB.S || !/^#\/palm\/?$/.test(location.hash)) return stopLive(); render(true); },
      pfile: () => $('.page #pfilef').click(), pcamoff: () => { stopLive(); render(true); },
      pshot: async () => { const v = $('.page #pv'); if (!v?.videoWidth) return toast('카메라가 켜지는 중임'); const b = await createImageBitmap(v); stopLive(); await take(b); },
      pread: () => { const { ...s } = H.clean(st.pick); if (!H.read(s).length) return toast('모양을 하나 이상 골라야 함'); st.res = s; st.saved = null; location.hash = '#/palm/read'; },
      psave: save, pkeep: keep, pshow: () => show(photo.id),
      pdel: async () => { const id = photo.id, r = DB.get(id); if (!confirm(r.file ? '사진과 기록을 삭제할까요? 사진은 드라이브 휴지통으로 옮김' : '기록을 삭제할까요?')) return; if (r.file) { await connect(); await G.trashPhoto(r.file); } await DB.remove(id); location.hash = '#/palm'; auto(); },
    },
    pick: (k, v, b) => { if (k === 'hand') { st.hand = v; return render(true); } if (st.pick[k] === v) delete st.pick[k]; else st.pick[k] = v; if (k === 'one') return render(true); b.parentNode.querySelectorAll('button').forEach(x => x.setAttribute('aria-pressed', x.dataset.v === st.pick[k])); },
    change: t => { const k = t.dataset.palm; if (k === 'who') st.who = t.value; else if (k === 'guide' || k === 'bold') { st[k] = t.checked; draw(); } else if (k === 'file' && t.files[0]) { const f = t.files[0]; t.value = ''; take(f); } },
  };
}
