// 자료 합치기. 필드마다 기기별 변경 횟수(vv)를 두어, 양쪽에서 따로 고친 것만 충돌로 봄.
const J = JSON.stringify;
export const norm = v => J(v, (k, x) => x && typeof x === 'object' && !Array.isArray(x) ? Object.fromEntries(Object.entries(x).sort(([a], [b]) => a < b ? -1 : 1)) : x);
export const cmpvv = (a, b) => { let x = false, y = false; for (const k of new Set([...Object.keys(a), ...Object.keys(b)])) { const d = (a[k] || 0) - (b[k] || 0); if (d > 0) x = true; if (d < 0) y = true; } return x && y ? 'both' : x ? 'mine' : y ? 'theirs' : 'same'; };
const joinvv = (a, b) => { const o = { ...a }; for (const k in b) o[k] = Math.max(o[k] || 0, b[k]); return o; };
export function setField(rec, k, v, dev, t) { const o = rec.f[k]; if (o && norm(o.v) === norm(v)) return false; rec.f[k] = { v, vv: { ...(o ? o.vv : {}), [dev]: ((o && o.vv[dev]) || 0) + 1 }, t }; return true; }
/** 상대 자료를 내 자료에 합침. 돌려주는 값: 바뀐 필드 수와 충돌 목록 */
export function merge(mine, theirs, from) {
  let changed = 0; const conflicts = [];
  for (const [id, r] of Object.entries(theirs)) {
    if (!mine[id]) { mine[id] = structuredClone(r); changed++; continue; }
    const m = mine[id];
    const md = m.f._del?.v, td = r.f._del?.v;
    if (!!md !== !!td) { // 한쪽만 삭제: 삭제한 쪽이 못 본 수정이 있으면 묻고, 없으면 삭제를 따름
      const [del, live] = md ? [m, r] : [r, m];
      const restored = cmpvv(live.f._del?.vv || {}, del.f._del.vv) === 'mine'; // 삭제를 알고도 되살린 것
      const unseen = Object.keys(live.f).some(k => k !== '_del' && ['mine', 'both'].includes(cmpvv(live.f[k].vv, del.f[k]?.vv || {})));
      if (!restored && unseen) { conflicts.push({ id, k: '_del', other: structuredClone(r.f._del || { v: false, vv: {}, t: 0 }), rec: structuredClone(r), from }); continue; }
    }
    for (const [k, o] of Object.entries(r.f)) {
      const c = m.f[k]; if (!c) { m.f[k] = structuredClone(o); changed++; continue; }
      const s = cmpvv(c.vv, o.vv);
      if (s === 'theirs') { m.f[k] = structuredClone(o); changed++; }
      else if (s === 'both') { if (norm(c.v) === norm(o.v)) c.vv = joinvv(c.vv, o.vv); else conflicts.push({ id, k, other: structuredClone(o), from }); }
    }
  }
  return { changed, conflicts };
}
/** 충돌 해결. useOther이면 상대 값을, 아니면 내 값을 남기고 양쪽보다 새 것으로 표시함 */
export function resolve(mine, c, useOther, dev, t) {
  const m = mine[c.id]; if (!m) return;
  if (c.k === '_del') {
    const myDel = !!m.f._del?.v, del = useOther ? !!c.other.v : myDel;
    for (const [k, o] of Object.entries(c.rec.f)) if (k !== '_del') { const a = m.f[k]; if (o.v === null && c.other.v && a) continue; if (!a || cmpvv(a.vv, o.vv) === 'theirs' || a.v === null && cmpvv(a.vv, o.vv) === 'same') m.f[k] = structuredClone(o); } // 비운 값이 살아 있는 값을 덮지 않게 함
    m.f._del = { v: del, vv: joinvv(m.f._del?.vv || {}, c.other.vv), t }; m.f._del.vv[dev] = (m.f._del.vv[dev] || 0) + 1; return;
  }
  const a = m.f[c.k], vv = joinvv(a.vv, c.other.vv); vv[dev] = (vv[dev] || 0) + 1;
  m.f[c.k] = { v: useOther ? c.other.v : a.v, vv, t };
}
/** 지운 지 오래된 기록의 내용을 비움. 변경 횟수는 남겨 다른 기기에서 되살아나지 않게 함. 돌려주는 값: 비운 기록 수 */
export function purge(recs, before, skip = () => false) {
  let n = 0;
  for (const [id, r] of Object.entries(recs)) { if (!r.f._del?.v || r.f._del.t > before || skip(id)) continue; let c = false; for (const k in r.f) if (k !== '_del' && r.f[k].v !== null) { r.f[k] = { ...r.f[k], v: null }; c = true; } if (c) n++; }
  return n;
}
/** 백업에는 있으나 지금은 없거나 다른 기록 */
export function lost(mine, old) {
  const out = [];
  for (const [id, r] of Object.entries(old)) {
    if (r.f._del?.v || r.type === 'ai') continue; const m = mine[id], gone = !m || !!m.f._del?.v;
    const diff = gone ? [] : Object.keys(r.f).filter(k => k !== '_del' && norm(r.f[k].v) !== norm(m.f[k]?.v ?? null)); if (gone || diff.length) out.push({ id, type: r.type, gone, diff });
  }
  return out;
}
/** 백업의 기록 하나로 되돌림. 모든 기기에서 가장 새 것으로 여기도록 변경 횟수를 올림 */
export function bring(mine, id, old, dev, t) {
  const m = mine[id] ||= { type: old.type, f: {} }, up = (k, v, vv) => { m.f[k] = { v, vv: { ...vv, [dev]: (vv[dev] || 0) + 1 }, t }; };
  for (const [k, o] of Object.entries(old.f)) { const c = m.f[k]; if (k === '_del' || c && norm(c.v) === norm(o.v)) continue; up(k, structuredClone(o.v), joinvv(c?.vv || {}, o.vv)); }
  if (m.f._del?.v) up('_del', false, m.f._del.vv);
}
/** 상대가 아직 모르는 내용이 있는지 */
export const ahead = (m, r) => !r || Object.entries(m.f).some(([k, o]) => !r.f[k] || ['mine', 'both'].includes(cmpvv(o.vv, r.f[k].vv)));
