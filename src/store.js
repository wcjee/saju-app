// 암호화 저장소. 비밀번호에서 만든 열쇠로 전체 자료를 AES-GCM으로 암호화해 이 기기의 IndexedDB에 둠.
import { setField, merge, resolve, ahead, purge, lost, bring } from './merge.js';
const ITER = 600000, te = new TextEncoder(), td = new TextDecoder();
const b64 = u => { let s = ''; const a = new Uint8Array(u); for (let i = 0; i < a.length; i += 8192) s += String.fromCharCode(...a.subarray(i, i + 8192)); return btoa(s); };
const ub64 = s => Uint8Array.from(atob(s), c => c.charCodeAt(0));
const rnd = n => crypto.getRandomValues(new Uint8Array(n));
export const uid = () => [...rnd(8)].map(x => x.toString(16).padStart(2, '0')).join('');
let dbp; const db = () => dbp ||= new Promise((ok, no) => { const r = indexedDB.open('saju', 1); r.onupgradeneeded = () => r.result.createObjectStore('kv'); r.onsuccess = () => { const d = r.result; d.onclose = () => { dbp = null; }; d.onversionchange = () => { d.close(); dbp = null; }; ok(d); }; r.onerror = () => { dbp = null; no(r.error); }; r.onblocked = () => { dbp = null; no(new Error('다른 창이 자료를 쓰고 있음')); }; });
// 안드로이드가 쉬는 앱의 저장소 연결을 끊는 일이 있어, 끊겼으면 한 번 다시 연결함
const begin = async m => { try { return (await db()).transaction('kv', m); } catch { dbp = null; return (await db()).transaction('kv', m); } };
const tx = async (m, f) => { const t = await begin(m); return new Promise((ok, no) => { const q = f(t.objectStore('kv')); t.oncomplete = () => ok(q.result); t.onerror = t.onabort = () => no(t.error); }); };
export const kvGet = k => tx('readonly', s => s.get(k)); export const kvSet = (k, v) => tx('readwrite', s => s.put(v, k)); export const kvDel = k => tx('readwrite', s => s.delete(k));
async function derive(pass, salt) { const k = await crypto.subtle.importKey('raw', te.encode(pass.normalize('NFC')), 'PBKDF2', false, ['deriveKey']); return crypto.subtle.deriveKey({ name: 'PBKDF2', hash: 'SHA-256', salt, iterations: ITER }, k, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']); }
const seal = async (key, o) => { const iv = rnd(12); return { iv: b64(iv), data: b64(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, te.encode(JSON.stringify(o)))) }; };
const open = async (key, b) => JSON.parse(td.decode(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: ub64(b.iv) }, key, ub64(b.data))));

let key = null, salt = null; export let S = null;
/** 지운 기록의 내용을 두는 기간. 지나면 내용을 비움 */
export const KEEP = 30 * 864e5;
export const exists = async () => !!(await kvGet('vault'));
const fresh = () => ({ v: 1, dev: uid(), devName: matchMedia('(pointer:coarse)').matches ? '휴대폰' : 'PC', recs: {}, conflicts: [], dirty: [], sync: { pass: '', at: 0, sentAt: 0 }, set: { mode: 'sun', zi: false }, ai: { key: '' } });
export async function create(pin) { salt = rnd(16); key = await derive(pin, salt); S = fresh(); await save(); }
let q = Promise.resolve();
export function save() { const run = async () => { if (!key) return; await kvSet('vault', { v: 1, salt: b64(salt), ...(await seal(key, S)) }); }; return (q = q.then(run, run)); }
export async function unlock(pin) {
  const f = (await kvGet('fail')) || { n: 0, until: 0 }, now = Date.now();
  if (f.until > now) return { wait: Math.ceil((f.until - now) / 1000) };
  const v = await kvGet('vault'), s = ub64(v.salt), k = await derive(pin, s);
  try { S = await open(k, v); } catch { f.n++; if (f.n >= 5) f.until = now + Math.min(3600, 30 * 2 ** (f.n - 5)) * 1000; await kvSet('fail', f); return { bad: f.n, wait: f.until > now ? Math.ceil((f.until - now) / 1000) : 0 }; }
  salt = s; key = k; await kvDel('fail'); if (purge(S.recs, now - KEEP, id => S.conflicts.some(c => c.id === id))) await save(); return { ok: true };
}
export function lock() { const w = q; key = null; S = null; return w; }
export async function changePin(oldPin, pin) { const v = await kvGet('vault'); try { await open(await derive(oldPin, ub64(v.salt)), v); } catch { return false; } salt = rnd(16); key = await derive(pin, salt); await save(); return true; }
export async function wipe() { key = null; S = null; await tx('readwrite', s => s.clear()); }

// ---------- 기록 ----------
export let rev = 0; // 고칠 때마다 늘어남. 보내는 사이에 고친 것이 있는지 봄
const touch = id => { rev++; if (!S.dirty.includes(id)) S.dirty.push(id); };
export const list = type => Object.entries(S.recs).filter(([, r]) => r.type === type && !r.f._del?.v).map(([id, r]) => ({ id, ...Object.fromEntries(Object.entries(r.f).map(([k, o]) => [k, o.v])) }));
export const get = id => { const r = S.recs[id]; return r && !r.f._del?.v ? { id, type: r.type, ...Object.fromEntries(Object.entries(r.f).map(([k, o]) => [k, o.v])) } : null; };
export async function put(type, id, fields) { const r = S.recs[id] ||= { type, f: {} }; let c = false; for (const k in fields) if (fields[k] !== undefined && setField(r, k, fields[k], S.dev, Date.now())) c = true; if (c) { touch(id); await save(); } return id; }
export const remove = id => put(S.recs[id].type, id, { _del: true });

// ---------- 합치기 파일 ----------
export const TAG = '사주풀이_자료';
const dkeys = new Map(); // 같은 암호·같은 salt의 열쇠를 다시 만들지 않음
const dk = async (p, s) => { const id = p + '|' + b64(s); if (!dkeys.has(id)) { if (dkeys.size > 20) dkeys.clear(); dkeys.set(id, await derive(p, s)); } return dkeys.get(id); };
let mySalt = null;
export async function exportText() { mySalt ||= rnd(16); const k = await dk(S.sync.pass, mySalt); return JSON.stringify({ app: 'saju-sync', v: 1, dev: S.dev, name: S.devName, at: Date.now(), salt: b64(mySalt), ...(await seal(k, { recs: S.recs, conf: S.conflicts.length })) }); }
export const peek = t => { try { const o = JSON.parse(t); return o.app === 'saju-sync' && o.data ? o : null; } catch { return null; } };
export async function importText(t) {
  const o = peek(t); if (!o) return { error: '사주풀이 자료 파일이 아님' };
  let d; try { d = await open(await dk(S.sync.pass, ub64(o.salt)), o); } catch { return { error: '합치기 암호가 다르거나 파일이 손상됨' }; }
  const r = merge(S.recs, d.recs, { dev: o.dev, name: o.name, at: o.at });
  // 상대가 아직 모르는 내용만 보낼 자료로 남김
  if (o.dev !== S.dev) S.dirty = Object.keys(S.recs).filter(id => ahead(S.recs[id], d.recs[id]));
  for (const c of r.conflicts) { const i = S.conflicts.findIndex(x => x.id === c.id && x.k === c.k && x.from.dev === c.from.dev); if (i >= 0) S.conflicts[i] = c; else S.conflicts.push(c); }
  // 이미 해결된 충돌은 지움: 상대의 최신본에 더는 충돌이 없으면 남기지 않음
  S.conflicts = S.conflicts.filter(x => x.from.dev !== o.dev || r.conflicts.some(c => c.id === x.id && c.k === x.k));
  S.sync.at = Date.now(); await save(); return { ...r, name: o.name, at: o.at, dev: o.dev };
}
/** 지운 지 30일 안이라 되살릴 수 있는 기록 */
export const trash = () => Object.entries(S.recs).filter(([, r]) => r.type !== 'ai' && r.f._del?.v && Object.entries(r.f).some(([k, o]) => k !== '_del' && o.v !== null)).map(([id, r]) => ({ id, type: r.type, t: r.f._del.t, name: r.f.name?.v || r.f.q?.v || '' })).sort((a, b) => b.t - a.t);
export const revive = id => put(S.recs[id].type, id, { _del: false });
/** 백업 파일을 열어 지금과 다른 기록을 찾음. pass를 비우면 지금의 합치기 암호를 씀 */
export async function openBackup(t, pass) {
  const o = peek(t); if (!o) return { error: '사주풀이 백업 파일이 아님' }; if (!pass && !S.sync.pass) return { error: '그때의 합치기 암호를 넣어야 함' };
  let d; try { d = await open(await dk(pass || S.sync.pass, ub64(o.salt)), o); } catch { return { error: '합치기 암호가 다르거나 파일이 손상됨. 암호를 바꾼 적이 있으면 그때의 암호를 넣어야 함' }; }
  return { at: o.at, name: o.name, recs: d.recs, list: lost(S.recs, d.recs) };
}
export async function restore(recs, ids) { for (const id of ids) { bring(S.recs, id, recs[id], S.dev, Date.now()); S.conflicts = S.conflicts.filter(c => c.id !== id); touch(id); } await save(); }
export async function settle(i, useOther) { const c = S.conflicts[i]; resolve(S.recs, c, useOther, S.dev, Date.now()); touch(c.id); S.conflicts.splice(i, 1); await save(); }
export async function sent() { S.dirty = []; S.sync.sentAt = Date.now(); await save(); }
