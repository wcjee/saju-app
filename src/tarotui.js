// 타로 화면: 질문 적기 → 섞기 → 뒷면 카드에서 직접 고르기 → 풀이 → 지난 기록
import * as X from './tarot.js';
export function make(o) {
  const { $, esc, DB, head, foot, tabs, sec, h2, note, chips, seg, fold, rows, ic, toast, upd, aiBox, AI } = o;
  const blank = () => ({ q: '', a: '', b: '', field: '전체', spread: 'three', rv: true, deck: null, sel: [], daily: '' });
  let st = blank(), fresh = '';
  const day = t => { const d = new Date(t); return [d.getFullYear(), d.getMonth() + 1, d.getDate()].map(n => String(n).padStart(2, '0')).join('-'); };
  const date = t => new Date(t).toLocaleDateString('ko-KR'), list = () => DB.list('tarot').sort((a, b) => b.at - a.at);
  const src = c => `tarot/${c.img}.webp`;
  const pic = (x, cls = '') => `<span class="tc ${cls} ${x.r ? 'rv' : ''}"><img src="${src(x.c)}" width="284" height="511" alt="${esc(x.c.name)} ${x.side}"></span>`;
  const norm = s => s.replace(/[\s?.,!]/g, ''), same = () => norm(st.q) ? list().filter(r => norm(r.q) === norm(st.q)) : [];
  const sameBox = () => { const s = same(); return s.length ? note(`같은 질문의 기록 ${s.length}건`, '마음에 드는 카드가 나올 때까지 거듭 뽑으면 풀이의 뜻이 없어짐. 앞선 기록을 먼저 보는 것이 좋음<br>' + s.slice(0, 5).map(r => `<a href="#/tarot/${r.id}" style="text-decoration:underline">${date(r.at)} ${X.SPREADS[r.spread].name}</a>`).join('<br>')) : ''; };
  const HELP = () => note('지금 많이 힘드신 것 같습니다', '카드보다 사람과 이야기하는 것이 먼저입니다. 자살예방 상담전화 <a href="tel:109" style="text-decoration:underline"><b>109</b></a>는 24시간 받습니다. 급하면 119나 112로 연락해 주세요.');
  const qBox = () => X.crisis(st.q) ? HELP() : sameBox();
  const twoBox = () => st.spread === 'two' ? `<div class="row2"><div class="f"><label for="ta">첫째 길</label><input id="ta" data-in="t.a" maxlength="20" value="${esc(st.a)}" placeholder="예: 지금 자리" autocomplete="off"></div><div class="f"><label for="tb">둘째 길</label><input id="tb" data-in="t.b" maxlength="20" value="${esc(st.b)}" placeholder="예: 새 자리" autocomplete="off"></div></div>` : '';
  const spreads = () => `<div class="pick" role="radiogroup" aria-label="펼침법">${Object.entries(X.SPREADS).map(([k, s]) => `<label class="opt"><input type="radio" name="tsp" data-tsp="${k}" ${st.spread === k ? 'checked' : ''}><span>${s.name}<small>${s.sub}</small></span></label>`).join('')}</div>`;
  function askView() {
    const L = list(), t = L.find(r => r.daily === day(Date.now()));
    return `${head('주역·타로')}${tabs('tarot')}<div class="body">${sec(h2('오늘의 카드', '하루 한 장'), t ? `<a class="link" href="#/tarot/${t.id}"><span>오늘은 ${esc(X.cardOf(t.cards[0]).c.name)} 카드를 뽑음</span>${ic('next', 22)}</a>` : '<button class="btn line" data-act="tdaily">오늘의 카드 고르기</button>')}<div class="gap"></div>
${sec(h2('카드에 묻기'), `<div class="f"><label for="tq">한 번에 한 가지만 묻기</label><textarea id="tq" rows="3" data-in="t.q" placeholder="예: 이번 일을 어떤 마음으로 대하면 좋을까">${esc(st.q)}</textarea></div>`, `<div id="tsame">${qBox()}</div>`, '<p class="s">"될까, 안 될까"보다 "어떻게 하면 좋을까"로 물으면 쓸모 있는 풀이가 나옴. 다른 사람의 속마음은 카드로 알 수 없으므로 내가 할 일을 묻는 편이 좋음.</p>', `<div class="f"><div class="l">질문 분야</div>${seg('tfield', X.FIELDS.map(x => [x, x]), st.field)}</div>`, `<div class="f"><div class="l">카드를 펼치는 방법</div>${spreads()}</div>`, `<div id="ttwo">${twoBox()}</div>`, `<div class="f"><div class="l">거꾸로 나온 카드</div>${seg('trv', [['1', '뜻을 달리 봄'], ['0', '쓰지 않음']], st.rv ? '1' : '0')}<span class="xs">쓰는 사람마다 다름. 쓰지 않으면 모든 카드를 바로 놓고 봄</span></div>`, '<button class="btn" data-act="tshuffle">카드 섞고 고르기</button>', '<p class="xs">병, 수명, 투자 수익, 합격, 소송 결과는 타로로 판단하지 않음. 질문은 이 앱 안에만 암호화해 두고 AI에 보내지 않음</p>')}
${L.length ? `<div class="gap"></div>${sec(h2('지난 기록', L.length + '건'))}${L.map(r => `<a class="person" href="#/tarot/${r.id}"><div><b>${esc(r.q)}</b><div class="b">${date(r.at)} · ${X.SPREADS[r.spread].name} · ${r.cards.slice(0, 3).map(c => X.cardOf(c).c.name).join(', ')}${r.cards.length > 3 ? ' 외' : ''}</div>${r.memo ? '<div class="n">되돌아본 글 있음</div>' : ''}</div>${ic('next', 20)}</a>`).join('')}` : ''}</div>${foot('yi')}`;
  }
  // ---------- 고르기 ----------
  const need = () => X.size(st.spread);
  const bar = () => { const n = st.sel.length, N = need(); return `<p class="p" role="status">${n < N ? `<b>${n + 1}번째 카드</b>를 고름: ${X.SPREADS[st.spread].pos[n][0]}` : '<b>모두 골랐음.</b> 바꾸려면 고른 카드를 다시 누름'}</p><div class="have">${X.SPREADS[st.spread].pos.map(([t], i) => `<span class="${i < n ? 'on' : ''}">${i + 1} ${t}</span>`).join('')}</div>${n < N ? `<div class="row2"><button class="btn soft" data-act="tshuf">다시 섞기</button><button class="btn soft" data-act="tauto">${n ? '나머지 ' : ''}대신 골라 주기</button></div>` : '<button class="btn" data-act="topen">카드 펼쳐 풀이 보기</button>'}`; };
  const deck = () => `<div class="deck">${st.deck.map((_, i) => { const k = st.sel.indexOf(i); return `<button type="button" data-act="tpick" data-i="${i}" aria-pressed="${k >= 0}" aria-label="뒷면 카드 ${i + 1}${k >= 0 ? `, ${k + 1}번째로 고름` : ''}"><i>${k >= 0 ? k + 1 : ''}</i></button>`; }).join('')}</div>`;
  const pickView = () => `${head('카드 고르기', '#/tarot', '', `${X.SPREADS[st.spread].name} · ${esc(st.q)}`)}<div class="body">${sec('<p class="s">물음을 떠올리며 마음이 가는 카드를 누름. 78장의 순서는 이미 정해졌고, 고르는 동안 바뀌지 않음.</p>', `<div id="tbar">${bar()}</div>`, `<div id="tdeck">${deck()}</div>`)}</div>${foot('yi')}`;
  const redraw = () => { upd('.page #tbar', bar()); document.querySelectorAll('.page .deck button').forEach((b, i) => { const k = st.sel.indexOf(i); b.setAttribute('aria-pressed', k >= 0); b.setAttribute('aria-label', `뒷면 카드 ${i + 1}${k >= 0 ? `, ${k + 1}번째로 고름` : ''}`); b.firstChild.textContent = k >= 0 ? k + 1 : ''; }); };
  // ---------- 풀이 ----------
  function resultView(id) {
    const r = DB.get(id); if (!r?.cards) return head('기록이 없음', '#/tarot') + foot('yi');
    const R = X.read(r), an = fresh === id; fresh = ''; const heavy = r.cards.filter(([n]) => [13, 15, 16].includes(n)).map(([n]) => X.CARDS[n].name), D = R.cards.filter(x => x.c.dif);
    const lay = `<div class="lay l-${r.spread} ${an ? 'turn' : ''}">${R.cards.map((x, i) => `<button type="button" data-act="tcgo" data-i="${i}" style="grid-area:c${i};--d:${i * .16}s">${pic(x)}<span class="nm"><b>${i + 1}</b> ${esc(x.c.name)}${x.r ? '<br>거꾸로' : ''}</span></button>`).join('')}</div>`;
    return `${head('타로 풀이', '#/tarot', '', `${r.field} · ${esc(r.q)}`)}<div class="body">${sec(lay, R.cards.length > 1 ? '<p class="xs">카드를 누르면 그 자리의 풀이로 감</p>' : '')}
${sec(h2('한눈에 보기', X.SPREADS[r.spread].name), `<p class="p">${esc(R.sum.text)}</p>`, chips(R.sum.basis), heavy.length ? note(`${heavy.join(', ')} 카드는 겁낼 카드가 아님`, '그림이 무섭지만 나쁜 일을 알리는 뜻이 아니라, 바꾸거나 손볼 곳을 보여 주는 카드로 풀이합니다.') : '')}
${R.cards.map((x, i) => `<section class="sec tcard" data-t="${i}">${h2(`${i + 1}. ${esc(x.pos)}`)}<div class="tread">${pic(x, 'sm')}<div><b class="tn">${esc(x.c.name)}</b><span class="xs">${x.c.en}${r.rv ? ` · ${x.side} 놓임` : ''}</span><p class="tk">${esc(x.key)}</p><p class="s">${esc(x.see)}</p></div></div><p class="p">${esc(x.text)}</p>${x.extra.map(([f, t]) => `<p class="p"><b>${f}</b> ${esc(t)}</p>`).join('')}${chips(x.basis.slice(0, 2))}<details><summary>그림과 원전의 뜻</summary><div>${rows([['그림', esc(x.c.see)], ['원전, 바로', esc(x.c.src)], ['원전, 거꾸로', esc(x.c.rsrc)]])}</div></details></section>`).join('')}
${R.together.length ? sec(h2('카드를 함께 보면'), R.together.map(t => `<div class="para"><h3 style="font-size:17px">${esc(t.title)}</h3><p class="p">${esc(t.text)}</p>${chips(t.basis)}</div>`).join('')) : ''}
${sec(h2('해 볼 일'), `<ul class="todo">${R.todo.map(t => `<li>${esc(t.text)} <span class="xs">(${esc(t.basis)})</span></li>`).join('')}</ul>`)}
${fold('견해가 갈리는 점', D.map(x => `<p class="p"><b>${esc(x.c.name)}</b> ${esc(x.c.dif)}.</p>`).join(''), `<p class="s">거꾸로 나온 카드에 뜻을 따로 두는 사람과 두지 않는 사람이 있음. 이번에는 ${r.rv ? '뜻을 달리 보고' : '모두 바로 놓고'} 풀이함.</p>`, r.spread === 'ten' ? '<p class="s">열 장 펼침은 웨이트의 책에 실린 순서를 따름. 책에서는 묻는 사람을 나타내는 카드를 먼저 한 장 빼 두지만, 앱은 78장을 모두 섞음. 다섯째와 여섯째 자리를 바꾸어 놓는 사람도 있음.</p>' : '', '<p class="s">요즘의 풀이는 웨이트 원전과 다른 곳이 많아, 카드마다 원전의 뜻을 함께 적음. 원전 가운데 병, 죽음, 소송, 혼인의 성패에 관한 뜻은 앱에서 다루지 않아 뺌.</p>')}
${sec(h2('나중에 되돌아보기'), '<p class="s">며칠 뒤 실제로 어땠는지 적어 두면, 맞은 것만 기억하는 치우침을 줄일 수 있음.</p>', `<div class="f"><label for="tmemo">되돌아본 글</label><textarea id="tmemo" rows="3">${esc(r.memo)}</textarea></div>`, `<button class="btn soft" data-act="tmemo" data-id="${id}">글 저장</button>`)}
${sec('<p class="p">카드는 우연히 고른 것이며 앞날을 알려 주지 않습니다. 지금 마음과 할 일을 돌아보는 자료로 봅니다. 건강, 돈, 법에 관한 결정은 해당 전문가에게 확인해야 합니다.</p>', `<p class="xs">${new Date(r.at).toLocaleString('ko-KR')}에 뽑음 · 타로기준서 ${esc(r.std)}</p>`)}${AI}${aiBox({ id }, 'tarot', { key: 'r', pack: X.pack(r), chart: { pillars: r.cards } })}${sec('<button class="btn red" data-act="tdel">이 기록 삭제</button>')}</div>${foot('yi')}`;
  }
  // 그림 78장을 처음 들어올 때 기기에 받아 둠. 인터넷 없이도 그림이 나오게 함
  let got = false;
  async function keep() { if (got || !('caches' in window) || !navigator.onLine) return; got = true; try { const c = await caches.open('sajutarot-1'); for (const x of X.CARDS) { const u = new URL(src(x), location.href.split('#')[0]).href; if (!await c.match(u)) { const r = await fetch(u); if (r.ok) await c.put(u, r); } } } catch (e) { console.warn(e); got = false; } }
  const start = () => { st.deck = X.shuffle(st.rv); st.sel = []; location.hash = '#/tarot/pick'; };
  return {
    clear() { st = blank(); fresh = ''; }, view(b) { keep(); return b === 'pick' ? (st.deck ? pickView() : askView()) : b ? resultView(b) : askView(); },
    input(k, v) { st[k] = v; if (k === 'q') upd('.page #tsame', qBox()); },
    spread(v) { st.spread = v; upd('.page #ttwo', twoBox()); },
    seg: { tfield: (v, b) => { st.field = v; o.press(b); }, trv: (v, b) => { st.rv = v === '1'; o.press(b); } },
    act: {
      tshuffle: () => {
        if (!st.q.trim()) { toast('질문을 먼저 적어야 함'); return $('.page #tq').focus(); }
        if (X.crisis(st.q)) return $('.page #tsame').scrollIntoView({ block: 'center' });
        if (X.refused(st.q)) return toast('타로로 판단하지 않는 내용입니다. 건강은 의료기관, 투자와 소송은 해당 전문가에게 확인해야 함');
        st.daily = ''; start();
      },
      tdaily: () => { st = { ...blank(), rv: st.rv, q: '오늘의 카드', spread: 'one', daily: day(Date.now()) }; start(); },
      tshuf: () => { st.deck = X.shuffle(st.rv); st.sel = []; redraw(); toast('다시 섞음'); },
      tpick: d => { const i = +d.i, k = st.sel.indexOf(i); if (k >= 0) st.sel.splice(k, 1); else if (st.sel.length < need()) st.sel.push(i); else return toast('다 골랐음. 바꾸려면 고른 카드를 먼저 누름'); redraw(); if (st.sel.length === need()) $('.page #tbar').scrollIntoView({ block: 'nearest' }); },
      tauto: () => { while (st.sel.length < need()) { const i = X.pickInt(78); if (!st.sel.includes(i)) st.sel.push(i); } redraw(); },
      topen: async () => {
        if (!st.deck || st.sel.length !== need()) return; const s = st; st = { ...blank(), rv: s.rv };
        const id = await DB.put('tarot', DB.uid(), { q: s.q.trim(), field: s.field, spread: s.spread, cards: s.sel.map(i => s.deck[i]), rv: s.rv, at: Date.now(), std: X.STD, memo: '', ...(s.daily ? { daily: s.daily } : {}), ...(s.spread === 'two' ? { a: s.a.trim(), b: s.b.trim() } : {}) });
        fresh = id; location.replace('#/tarot/' + id);
      },
      tcgo: d => $(`.page [data-t="${d.i}"]`)?.scrollIntoView({ block: 'start', behavior: 'smooth' }),
      tmemo: async d => { await DB.put('tarot', d.id, { memo: $('.page #tmemo').value.trim() }); toast('글을 저장함'); },
      tdel: async () => { if (confirm('이 기록을 삭제할까요?')) { await DB.remove(location.hash.split('/')[2]); location.hash = '#/tarot'; } },
    },
  };
}
