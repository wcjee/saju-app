// PDF 만들기. 글꼴에서 쓴 글자만 뽑아 넣고, 글을 A4 보고서로 앉힘. 기기 안에서만 만들고 밖으로 보내지 않음
import { marks, isHan } from './eum.js';
const CACHE = 'sajupdf-1', MB = 1048576;
const pipe = async (b, t) => new Uint8Array(await new Response(new Blob([b]).stream().pipeThrough(t)).arrayBuffer());
const deflate = b => pipe(b, new CompressionStream('deflate')), te = new TextEncoder();
async function file(n) {
  const url = new URL('pdf/' + n, location.href.split('#')[0]).href, c = await caches.open(CACHE); let r = await c.match(url);
  if (!r) { r = await fetch(url).catch(() => null); if (!r?.ok) throw new Error('글꼴을 받지 못함. 인터넷에 연결하고 다시 눌러야 함(처음 한 번만 받음)'); await c.put(url, r.clone()); }
  return pipe(await r.arrayBuffer(), new DecompressionStream('gzip'));
}

// ---------- 글꼴(TrueType) ----------
function font(buf) {
  const v = new DataView(buf.buffer, buf.byteOffset, buf.byteLength), T = {}, u16 = o => v.getUint16(o), u32 = o => v.getUint32(o);
  for (let i = 0, n = u16(4); i < n; i++) { const o = 12 + i * 16; T[String.fromCharCode(...buf.subarray(o, o + 4))] = [u32(o + 8), u32(o + 12)]; }
  const head = T.head[0], em = u16(head + 18), long = u16(head + 50), num = u16(T.maxp[0] + 4), nh = u16(T.hhea[0] + 34), map = new Map();
  for (let i = 0, c = T.cmap[0], n = u16(c + 2); i < n; i++) {
    const o = c + u32(c + 8 + i * 8), f = u16(o);
    if (f === 12) for (let g = 0, k = u32(o + 12); g < k; g++) { const p = o + 16 + g * 12, a = u32(p), z = u32(p + 4), s = u32(p + 8); for (let x = a; x <= z; x++) map.set(x, s + x - a); }
    if (f === 4) { const k = u16(o + 6) / 2; for (let g = 0; g < k; g++) { const z = u16(o + 14 + g * 2), a = u16(o + 16 + (k + g) * 2), d = u16(o + 16 + (2 * k + g) * 2), rp = o + 16 + (3 * k + g) * 2, r = u16(rp); for (let x = a; x <= z && x < 65535; x++) { const id = r ? u16(rp + r + (x - a) * 2) : x; if (id) map.set(x, r ? (id + d) & 65535 : (x + d) & 65535); } } }
  }
  const loca = g => long ? u32(T.loca[0] + g * 4) : u16(T.loca[0] + g * 2) * 2, adv = g => u16(T.hmtx[0] + Math.min(g, nh - 1) * 4) * 1000 / em;
  const used = new Map(), miss = new Set();
  const gid = c => { let g = map.get(c.codePointAt(0)); if (!g) { miss.add(c); g = map.get(0x25A1) || 0; } used.set(g, c); return g; };
  const wc = new Map(), cw = c => { let w = wc.get(c); if (w == null) wc.set(c, w = adv(map.get(c.codePointAt(0)) || map.get(0x25A1) || 0)); return w; };
  function subset() { // 글자 번호는 그대로 두고 쓰지 않은 글자의 모양만 비움
    const keep = new Set([0]), add = g => { if (keep.has(g) && g) return; keep.add(g); const a = loca(g), z = loca(g + 1); let p = T.glyf[0] + a; if (a === z || v.getInt16(p) >= 0) return; p += 10; for (let f = 32; f & 32;) { f = u16(p); add(u16(p + 2)); p += 4 + (f & 1 ? 4 : 2) + (f & 8 ? 2 : f & 64 ? 4 : f & 128 ? 8 : 0); } };
    for (const g of used.keys()) add(g);
    const L = new DataView(new ArrayBuffer((num + 1) * 4)), G = []; let at = 0;
    for (let g = 0; g < num; g++) { L.setUint32(g * 4, at); if (keep.has(g)) { const b = buf.subarray(T.glyf[0] + loca(g), T.glyf[0] + loca(g + 1)); G.push([at, b]); at += b.length + 3 & ~3; } } L.setUint32(num * 4, at);
    const glyf = new Uint8Array(at); for (const [o, b] of G) glyf.set(b, o);
    const cut = t => buf.slice(T[t][0], T[t][0] + T[t][1]), hd = cut('head'); new DataView(hd.buffer).setUint16(50, 1);
    const S = [['glyf', glyf], ['head', hd], ['hhea', cut('hhea')], ['hmtx', cut('hmtx')], ['loca', new Uint8Array(L.buffer)], ['maxp', cut('maxp')]]; let size = 12 + S.length * 16;
    for (const s of S) { s.push(size); size += s[1].length + 3 & ~3; }
    const out = new Uint8Array(size), o = new DataView(out.buffer); o.setUint32(0, 0x10000); o.setUint16(4, S.length); o.setUint16(6, 64); o.setUint16(8, 2); o.setUint16(10, S.length * 16 - 64);
    S.forEach(([t, b, p], i) => { out.set(te.encode(t), 12 + i * 16); out.set(b, p); let c = 0; for (let k = p; k < p + b.length; k += 4) c = c + o.getUint32(k) >>> 0; o.setUint32(16 + i * 16, c); o.setUint32(20 + i * 16, p); o.setUint32(24 + i * 16, b.length); });
    return out;
  }
  return { gid, cw, adv, used, miss, subset, asc: v.getInt16(T.hhea[0] + 4) * 1000 / em, desc: v.getInt16(T.hhea[0] + 6) * 1000 / em, box: [36, 38, 40, 42].map(o => Math.round(v.getInt16(head + o) * 1000 / em)) };
}

// ---------- 지면 ----------
const W = 595.28, H = 841.89, MX = 56, TOP = 58, BOT = 62, CW = W - MX * 2;
const INK = '#15171C', SUB = '#555B66', LINE = '#D9DCE1', SOFT = '#F1F2F4', EL = ['#1B7464', '#C4302B', '#F0BE3C', '#FFFFFF', '#15171C'], EF = ['#FFFFFF', '#FFFFFF', INK, INK, '#FFFFFF'];
const small = z => Math.max(6, z * .52); // 한자 위에 다는 음의 크기
const rgb = c => [1, 3, 5].map(i => (parseInt(c.slice(i, i + 2), 16) / 255).toFixed(3)).join(' '), n2 = x => x.toFixed(2), hex4 = n => n.toString(16).padStart(4, '0');
class Sheet {
  constructor(r, b) { this.F = { r, b }; this.pages = []; this.add(); }
  add() { this.pages.push([]); this.y = TOP; this.fresh = true; }
  put(s) { this.pages.at(-1).push(s); }
  need(h) { if (this.y + h > H - BOT && !this.fresh) { this.add(); return true; } return false; }
  gap(h) { if (!this.fresh) this.y += h; }
  rect(x, y, w, h, c, stroke) { this.put(stroke ? `${rgb(c)} RG .8 w ${n2(x)} ${n2(H - y - h)} ${n2(w)} ${n2(h)} re S` : `${rgb(c)} rg ${n2(x)} ${n2(H - y - h)} ${n2(w)} ${n2(h)} re f`); }
  width(t, z, f = 'r') { let w = 0; for (const c of t) w += this.F[f].cw(c); return w * z / 1000; }
  /** 한 줄. y는 글자의 밑선, full을 주면 낱말 사이를 벌려 그 너비에 맞춤 */
  line(t, x, y, z, { f = 'r', c = INK, full = 0, e = marks(t) } = {}) {
    const F = this.F[f], sp = [...t].filter(q => q === ' ').length, ex = full && sp ? (full - this.width(t, z, f)) / sp * 1000 / z : 0; let s = '<';
    for (const q of t) { s += hex4(F.gid(q)); if (q === ' ' && ex) s += `>${(-ex).toFixed(1)}<`; }
    this.put(`BT ${rgb(c)} rg /${f} ${z} Tf 1 0 0 1 ${n2(x)} ${n2(H - y)} Tm [${s}>] TJ ET`);
    if (e.some(Boolean)) { const k = small(z); let p = x, i = 0; for (const q of t) { const w = F.cw(q) * z / 1000, r = isHan(q) && e[i++]; if (r) this.put(`BT ${rgb(c)} rg /r ${n2(k)} Tf 1 0 0 1 ${n2(p + (w - this.width(r, k)) / 2)} ${n2(H - y + z * .9 + .4)} Tm <${hex4(this.F.r.gid(r))}> Tj ET`); p += w + (q === ' ' ? ex * z / 1000 : 0); } }
  }
  center(t, x, w, y, z, o = {}) { this.line(t, x + (w - this.width(t, z, o.f)) / 2, y, z, o); }
  /** 낱말 단위로 줄을 나눔. 각 줄은 [글, 문단의 끝인지, 한자의 음] */
  wrap(t, w, z, f = 'r') {
    const out = [];
    for (const para of t.split('\n')) {
      let cur = ''; const from = out.length;
      for (let word of para.split(/ +/).filter(Boolean)) {
        const next = cur ? cur + ' ' + word : word; if (this.width(next, z, f) <= w) { cur = next; continue; }
        if (cur) out.push([cur, false]); while (this.width(word, z, f) > w) { let k = ''; for (const c of word) { if (this.width(k + c, z, f) > w) break; k += c; } k ||= [...word][0]; out.push([k, false]); word = word.slice(k.length); } cur = word;
      }
      if (cur) out.push([cur, true]);
      const e = marks(para); let i = 0; for (const l of out.slice(from)) { const n = [...l[0]].filter(isHan).length; l.push(e.slice(i, i += n)); }
    }
    return out;
  }
  /** 문단. 둘째 줄부터 기호 다음 글자에 맞춤(내어쓰기), 양쪽정렬 */
  text(t, { z = 10.5, f = 'r', c = INK, mark = '', mc = c, x = MX, w = CW, lead = 1.62, after = z * 1.1, keep = 0 } = {}) {
    const h = z * lead, off = mark ? this.width(mark + ' ', z, f) : 0, L = this.wrap(t, w - off, z, f); if (!L.length) return;
    L.forEach(([s, end, e], i) => { const up = e.some(Boolean) ? small(z) * .5 : 0; this.need(up + (i ? h : h * Math.min(2, L.length)) + (i === L.length - 1 || !i && L.length < 3 ? keep : 0)); this.y += up; const y = this.y + h * .72; if (!i && mark) this.line(mark, x, y, z, { f, c: mc }); this.line(s, x + off, y, z, { f, c, e, full: end ? 0 : w - off }); this.y += h; this.fresh = false; });
    this.y += after;
  }
  cells(rows, ws, { z = 9.5, head = false } = {}) {
    const row = (r, hd) => {
      const on = r.on, f = hd || on ? 'b' : 'r', L = r.map((t, i) => this.wrap(String(t), ws[i] - 8, z, i ? f : hd || on ? 'b' : 'r')), n = Math.max(1, ...L.map(l => l.length)), up = L.some(l => l.some(k => k[2].some(Boolean))) ? small(z) * .6 : 0, h = z * 1.5 + up, pad = 5, hh = n * h + pad * 2; if (this.need(hd ? hh + 34 : hh) && head && !hd) row(rows[0], true);
      if (hd) this.rect(MX, this.y, CW, hh, SOFT); else if (on) this.rect(MX, this.y, CW, hh, '#FFF3CF');
      let x = MX; L.forEach((l, i) => { l.forEach(([s, , e], k) => this.line(s, x + 4, this.y + pad + h * k + up + z * 1.11, z, { f, e, c: i || hd ? INK : SUB })); x += ws[i]; });
      this.y += hh; this.fresh = false; this.rect(MX, this.y, CW, .6, hd ? INK : LINE);
    };
    rows.forEach((r, i) => row(r, head && !i)); this.y += 13;
  }
  tile(ch, e, x, y, w, h, lab, z = 20) { this.rect(x, y, w, h, EL[e]); if (e === 3) this.rect(x + .4, y + .4, w - .8, h - .8, INK, true); this.center(ch, x, w, lab ? y + h * .66 : y + h - z * .22, z, { f: 'b', c: EF[e] }); if (lab) this.center(lab, x, w, y + h * .9, 8.5, { c: EF[e] }); }
}
const DRAW = {
  title(d, b) { d.y += 6; for (const [t, z, f, c] of [[b.t, 21, 'b', INK], [b.s, 11, 'r', SUB]]) for (const [s] of d.wrap(t, CW, z, f)) { d.center(s, MX, CW, d.y + z, z, { f, c }); d.y += z * 1.6; } d.fresh = false; d.y += 4; d.rect(MX, d.y, CW, 1.4, INK); d.y += 16; },
  part(d, b) { if (!d.need(270)) d.gap(16); d.rect(MX, d.y, CW, 27, INK); d.line(b.t, MX + 10, d.y + 18.5, 14, { f: 'b', c: '#FFFFFF' }); d.y += 27 + 14; d.fresh = false; },
  h(d, b) { d.need(b.keep ? 150 : 108); d.gap(5); const y = d.y + 14; d.line(b.t, MX, y, 12.5, { f: 'b' }); if (b.s) d.line(b.s, MX + d.width(b.t, 12.5, 'b') + 9, y, 9.5, { c: SUB }); d.y += 21; d.rect(MX, d.y, CW, .8, INK); d.y += 10; d.fresh = false; },
  h3(d, b) { d.need(88); d.text(b.t, { z: 11, f: 'b', after: 4 }); },
  p(d, b) { d.text(b.t, { mark: '○', keep: b.keep }); },
  li(d, b) { d.text(b.t, { mark: '-', x: MX + 10, w: CW - 10, after: b.end ? 11 : 5, keep: b.keep }); },
  why(d, b) { d.y -= 5; d.text(b.t, { mark: '- 근거:', z: 9, c: SUB, x: MX + 12, w: CW - 12, after: 11 }); },
  s(d, b) { d.text(b.t, { mark: '※', z: 9.5, c: SUB, after: 10 }); },
  quote(d, b) { d.need(40); const pg = d.pages.length, y = d.y; d.text(b.t, { z: 10.5, x: MX + 14, w: CW - 14, after: b.s ? 1 : 0 }); if (b.s) d.text(b.s, { z: 8.5, c: SUB, x: MX + 14, w: CW - 14, after: 0 }); const top = d.pages.length === pg ? y : TOP; d.rect(MX + 4, top + 1, 2.4, d.y - top - 3, INK); d.y += 12; },
  rows(d, b) { d.cells(b.r, [CW * .27, CW * .73]); },
  table(d, b) { const n = b.r[0].length, ws = b.w ? b.w.map(k => k * CW) : [CW * (n > 3 ? .16 : .26), ...Array(n - 1).fill(CW * (1 - (n > 3 ? .16 : .26)) / (n - 1))]; d.cells(b.r, ws, { head: true }); },
  bars(d, b) { d.need(b.r.length * 19); for (const [n, e, k, t] of b.r) { d.line(n, MX, d.y + 12, 10.5, { f: 'b' }); if (k) for (let i = 0; i < k; i++) { d.rect(MX + 26 + i * 25, d.y + 1, 21, 14, EL[e]); if (e === 3) d.rect(MX + 26.4 + i * 25, d.y + 1.4, 20.2, 13.2, INK, true); } else d.line(t, MX + 26, d.y + 12, 9.5, { c: SUB }); d.line(String(k), MX + CW - 12, d.y + 12, 10.5); d.y += 19; } d.fresh = false; d.y += 8; },
  pillars(d, b) {
    const w = 74, g = 10, x0 = MX + (CW - w * 4 - g * 3) / 2; d.need(180);
    b.c.forEach((c, i) => { const x = x0 + i * (w + g), y = d.y; d.center(c.h, x, w, y + 11, 10.5, { f: 'b' }); if (!c.c) { d.rect(x, y + 30, w, 121, SUB, true); d.center('시각 모름', x, w, y + 94, 9.5, { c: SUB }); return; } d.center(c.g[0] || '', x, w, y + 25, 9, { c: SUB }); d.tile(...c.c[0].slice(0, 2), x, y + 30, w, 59, c.c[0][2]); d.tile(...c.c[1].slice(0, 2), x, y + 92, w, 59, c.c[1][2]); d.center(c.g[1] || '', x, w, y + 163, 9, { c: SUB }); });
    d.y += 180; d.fresh = false;
  },
  banner(d, b) {
    const w = CW - 74, L = b.l.flatMap((t, i) => d.wrap(t, w, i ? 10.5 : 14, i ? 'r' : 'b').map(([s]) => [s, i])), h = Math.max(82, L.reduce((a, [, i]) => a + (i ? 17 : 23), 0) + 14); d.need(h + 20); d.rect(MX, d.y, CW, h, SOFT);
    b.c.forEach(([c, e], i) => d.tile(c, e, MX + 14, d.y + (h - 72) / 2 + i * 37, 28, 35, '', 18)); let y = d.y + (h - L.reduce((a, [, i]) => a + (i ? 17 : 23), 0)) / 2;
    for (const [s, i] of L) { d.line(s, MX + 60, y + (i ? 12 : 16), i ? 10.5 : 14, { f: i ? 'r' : 'b' }); y += i ? 17 : 23; } d.y += h + 14; d.fresh = false;
  },
};

/** 글 묶음(blocks)을 PDF로. foot는 모든 쪽의 아래에 들어감 */
export async function make(blocks, { title, foot, say = () => {} }) {
  say('글꼴을 준비하는 중'); const [r, b] = (await Promise.all([file('r.bin'), file('b.bin')])).map(font);
  say('지면에 앉히는 중'); await new Promise(k => setTimeout(k, 30)); const d = new Sheet(r, b); blocks.forEach((x, i) => { const nx = blocks[i + 1]?.k; if (nx === 'why' || x.k === 'h' && nx === 'h') x.keep = 26; DRAW[x.k](d, x); }); if (r.miss.size || b.miss.size) console.warn('글꼴에 없는 글자: ' + [...r.miss, ...b.miss].join(''));
  const N = d.pages.length, one = d.pages; for (let i = 0; i < N; i++) { d.pages = [one[i]]; d.rect(MX, H - 44, CW, .6, LINE); d.line(foot, MX, H - 30, 8.5, { c: SUB }); const t = `${i + 1}/${N}`; d.line(t, MX + CW - d.width(t, 9.5, 'b'), H - 30, 9.5, { f: 'b' }); } d.pages = one;
  say('파일로 묶는 중'); const parts = [], at = [0]; let pos = 0; const w = x => { const u = typeof x === 'string' ? te.encode(x) : x; parts.push(u); pos += u.length; };
  w('%PDF-1.7\n'); w(new Uint8Array([37, 226, 227, 207, 211, 10]));
  const obj = (n, s, st) => { at[n] = pos; w(`${n} 0 obj\n`); if (st) { w(`<<${s}/Length ${st.length}>>\nstream\n`); w(st); w('\nendstream'); } else w(s); w('\nendobj\n'); }, pack = async (n, s, u) => obj(n, s + '/Filter/FlateDecode', await deflate(typeof u === 'string' ? te.encode(u) : u));
  const u16 = t => '<FEFF' + [...Array(t.length).keys()].map(i => hex4(t.charCodeAt(i))).join('').toUpperCase() + '>', P0 = 14, now = new Date(), D = `D:${now.toISOString().replace(/\D/g, '').slice(0, 14)}Z`;
  obj(1, '<</Type/Catalog/Pages 2 0 R/Lang(ko-KR)/ViewerPreferences<</DisplayDocTitle true>>>>'); obj(2, `<</Type/Pages/Count ${N}/Kids[${one.map((_, i) => `${P0 + i * 2} 0 R`).join(' ')}]>>`); obj(3, `<</Title${u16(title)}/CreationDate(${D})>>`);
  let n = 4; for (const [k, F] of [['r', r], ['b', b]]) {
    const name = `SAJU${k === 'r' ? 'RG' : 'BD'}+NotoSansKR-${k === 'r' ? 'Regular' : 'Bold'}`, g = [...F.used].sort((a, z) => a[0] - z[0]), uni = c => [...Array(c.length).keys()].map(i => hex4(c.charCodeAt(i))).join(''); let cm = '/CIDInit /ProcSet findresource begin 12 dict begin begincmap /CMapName /U def /CMapType 2 def 1 begincodespacerange <0000> <ffff> endcodespacerange\n';
    for (let i = 0; i < g.length; i += 100) { const q = g.slice(i, i + 100); cm += `${q.length} beginbfchar\n${q.map(([a, c]) => `<${hex4(a)}> <${uni(c)}>`).join('\n')}\nendbfchar\n`; }
    obj(n, `<</Type/Font/Subtype/Type0/BaseFont/${name}/Encoding/Identity-H/DescendantFonts[${n + 1} 0 R]/ToUnicode ${n + 4} 0 R>>`);
    obj(n + 1, `<</Type/Font/Subtype/CIDFontType2/BaseFont/${name}/CIDSystemInfo<</Registry(Adobe)/Ordering(Identity)/Supplement 0>>/CIDToGIDMap/Identity/FontDescriptor ${n + 2} 0 R/DW 1000/W[${g.map(([a]) => `${a}[${Math.round(F.adv(a))}]`).join('')}]>>`);
    obj(n + 2, `<</Type/FontDescriptor/FontName/${name}/Flags 4/FontBBox[${F.box.join(' ')}]/ItalicAngle 0/Ascent ${Math.round(F.asc)}/Descent ${Math.round(F.desc)}/CapHeight 733/StemV ${k === 'r' ? 80 : 140}/FontFile2 ${n + 3} 0 R>>`);
    const s = F.subset(); await pack(n + 3, `/Length1 ${s.length}`, s); await pack(n + 4, '', cm + 'endcmap CMapName currentdict /CMap defineresource pop end end'); n += 5;
  }
  for (let i = 0; i < N; i++) { obj(P0 + i * 2, `<</Type/Page/Parent 2 0 R/MediaBox[0 0 ${W} ${H}]/Resources<</Font<</r 4 0 R/b 9 0 R>>>>/Contents ${P0 + i * 2 + 1} 0 R>>`); await pack(P0 + i * 2 + 1, '', one[i].join('\n')); }
  const x = pos, size = P0 + N * 2; w(`xref\n0 ${size}\n0000000000 65535 f \n${at.slice(1).map(o => String(o).padStart(10, '0') + ' 00000 n \n').join('')}trailer\n<</Size ${size}/Root 1 0 R/Info 3 0 R>>\nstartxref\n${x}\n%%EOF\n`);
  return { blob: new Blob(parts, { type: 'application/pdf' }), pages: N, size: (pos / MB).toFixed(1) + 'MB' };
}
