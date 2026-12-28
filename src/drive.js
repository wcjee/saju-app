// 구글 드라이브 직접 연결. drive.file 권한만 씀: 이 앱이 만든 파일만 보고 고칠 수 있음. 올리는 내용은 합치기 암호로 이미 잠긴 글임.
export const CLIENT = CLIENT_ID;
const SCOPE = 'https://www.googleapis.com/auth/drive.file', API = 'https://www.googleapis.com/drive/v3/files', UP = 'https://www.googleapis.com/upload/drive/v3/files';
const FOLDER = '사주풀이_앱자료', FTYPE = 'application/vnd.google-apps.folder', KEEP = 14;
let tok = null, gis = null, ready = false; // 연결표는 메모리에만 둠(약 1시간 유효)
export const linked = () => !!tok && tok.until > Date.now();
export const preload = () => gis ||= new Promise((ok, no) => { const s = document.createElement('script'); s.src = 'https://accounts.google.com/gsi/client'; s.async = true; s.onload = () => { ready = true; ok(); }; s.onerror = () => { gis = null; s.remove(); no(new Error('인터넷에 연결되지 않음')); }; document.head.append(s); });
const take = r => { if (!String(r.scope || '').split(' ').includes(SCOPE)) throw new Error('드라이브 사용을 허용해야 합칠 수 있음. 다시 눌러 허용을 고름'); tok = { t: r.access_token, until: Date.now() + (Number(r.expires_in) - 120) * 1000 }; };
export const forget = () => { tok = null; };
export class PopupError extends Error {}
/** 단추를 누른 직후에 불러야 창이 열림 */
export async function connect(hint) {
  if (linked()) return; if (!ready) await preload();
  await new Promise((ok, no) => {
    const o = { client_id: CLIENT, scope: SCOPE, callback: r => { try { if (r.error) throw new Error(r.error === 'access_denied' ? '구글 연결을 허용하지 않음' : `구글 연결 오류(${r.error})`); take(r); ok(); } catch (e) { no(e); } }, error_callback: e => no(e.type === 'popup_closed' ? new PopupError('구글 창이 닫혀 연결하지 못함') : new PopupError('구글 창을 열지 못함')) };
    if (hint) o.login_hint = hint;
    window.google.accounts.oauth2.initTokenClient(o).requestAccessToken({ prompt: '' });
  });
}
// 창이 열리지 않는 기기용: 화면 전체를 구글로 옮겼다가 돌아옴
const back = () => location.origin + location.pathname.replace(/index\.html$/, '');
export function redirect(hint) {
  const state = [...crypto.getRandomValues(new Uint8Array(16))].map(x => x.toString(16).padStart(2, '0')).join(''); sessionStorage.setItem('gstate', state);
  const q = new URLSearchParams({ client_id: CLIENT, redirect_uri: back(), response_type: 'token', scope: SCOPE, state }); if (hint) q.set('login_hint', hint);
  location.assign('https://accounts.google.com/o/oauth2/v2/auth?' + q);
}
/** 돌아온 주소에서 연결표를 꺼내고 주소에서 지움. 돌아온 것이 아니면 null */
export function returned() {
  if (!/^#(.*&)?(access_token|error)=/.test(location.hash)) return null;
  const q = Object.fromEntries(new URLSearchParams(location.hash.slice(1))), st = sessionStorage.getItem('gstate'); sessionStorage.removeItem('gstate'); history.replaceState(null, '', location.pathname + '#/data');
  if (!st || q.state !== st) return { error: '구글에서 돌아온 값이 맞지 않아 쓰지 않음' };
  if (q.error) return { error: '구글 연결을 허용하지 않음' };
  try { take(q); return { ok: true }; } catch (e) { return { error: e.message }; }
}
async function call(url, o = {}) {
  let r; try { r = await fetch(url, { ...o, headers: { ...o.headers, Authorization: 'Bearer ' + tok.t } }); } catch { throw new Error('인터넷에 연결되지 않음'); }
  if (r.ok) return r;
  const b = await r.json().catch(() => ({})), why = b.error?.errors?.[0]?.reason || '';
  if (r.status === 401) { tok = null; throw new Error('구글 연결이 끝남. 합치기를 한 번 더 눌러야 함'); }
  if (/accessNotConfigured|SERVICE_DISABLED/.test(why + JSON.stringify(b))) throw new Error('구글에서 Drive API를 아직 켜지 않음');
  if (/storageQuota/.test(why)) throw new Error('구글 드라이브 저장 공간이 부족함');
  throw new Error(`구글 드라이브 오류(${r.status}${why ? ' ' + why : ''})`);
}
const json = async (u, o) => (await call(u, o)).json();
async function find(kind) { const out = []; let p = ''; do { const r = await json(API + '?' + new URLSearchParams({ q: `appProperties has { key='saju' and value='${kind}' } and trashed = false`, fields: 'nextPageToken,files(id,name,modifiedTime,appProperties)', orderBy: 'modifiedTime', pageSize: '100', ...(p && { pageToken: p }) })); out.push(...r.files); p = r.nextPageToken; } while (p); return out; }
async function create(meta, text) {
  if (text == null) return json(API + '?fields=id', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(meta) });
  const b = 'saju' + crypto.randomUUID(); return json(UP + '?uploadType=multipart&fields=id', { method: 'POST', headers: { 'Content-Type': 'multipart/related; boundary=' + b }, body: `--${b}\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n${JSON.stringify(meta)}\r\n--${b}\r\nContent-Type: text/plain; charset=UTF-8\r\n\r\n${text}\r\n--${b}--` });
}
const put = (id, text) => call(UP + '/' + id + '?uploadType=media', { method: 'PATCH', headers: { 'Content-Type': 'text/plain; charset=UTF-8' }, body: text });
export const account = async () => (await json('https://www.googleapis.com/drive/v3/about?fields=user(emailAddress)')).user?.emailAddress || '';
/** 다른 기기의 자료를 읽음 */
export async function pull(dev) { const L = await find('sync'), out = []; for (const f of L) if (f.appProperties.dev !== dev) out.push({ name: f.name, text: await (await call(`${API}/${f.id}?alt=media`)).text() }); return out; }
/** 이 기기의 자료를 올리고 하루 한 개의 백업을 남김. day: YYMMDD */
export async function push(dev, name, text, day) {
  const mine = (await find('sync')).filter(f => f.appProperties.dev === dev).pop();
  let dir; const folder = async () => dir ||= (await find('folder'))[0]?.id || (await create({ name: FOLDER, mimeType: FTYPE, appProperties: { saju: 'folder' } })).id;
  if (mine) await put(mine.id, text); else await create({ name: `사주풀이_자료_${name}.txt`, parents: [await folder()], appProperties: { saju: 'sync', dev } }, text);
  const B = (await find('backup')).filter(f => f.appProperties.dev === dev), t = B.find(f => f.appProperties.day === day);
  if (t) await put(t.id, text); else { await create({ name: `${day}_사주풀이백업_${name}.txt`, parents: [await folder()], appProperties: { saju: 'backup', dev, day } }, text); for (const f of B.sort((a, b) => a.appProperties.day.localeCompare(b.appProperties.day)).slice(0, Math.max(0, B.length + 1 - KEEP))) await call(`${API}/${f.id}`, { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: '{"trashed":true}' }); }
}

/** 드라이브에 둔 날짜별 백업의 목록(새 것부터)과 내용 */
export const backups = async () => (await find('backup')).map(f => ({ id: f.id, name: f.name, day: f.appProperties.day || '' })).sort((a, b) => b.day.localeCompare(a.day) || a.name.localeCompare(b.name));
export const readBackup = async id => (await call(`${API}/${id}?alt=media`)).text();

// ---------- 관상·손금 사진 ----------
// 앱이 만든 "관상" 폴더에 둠. 위치가 아니라 표시(appProperties)로 찾으므로 사용자가 사주풀이 폴더 안으로 옮겨도 계속 씀
const faceDir = async () => (await json(API + '?' + new URLSearchParams({ q: "appProperties has { key='saju' and value='facedir' } and trashed = false", fields: 'files(id,parents,appProperties)', orderBy: 'createdTime' }))).files[0];
// 손금 폴더는 앱이 만든 관상 폴더 안에 두므로 따로 옮길 필요가 없음
const palmDir = async up => ((await find('palmdir'))[0] || await create({ name: '손금', mimeType: FTYPE, parents: [up], appProperties: { saju: 'palmdir' } })).id;
/** 사진을 올림. kind: face 또는 palm. moved: 폴더를 처음 만든 자리에서 옮겼는지 */
export async function putPhoto(name, blob, kind = 'face') {
  let d = await faceDir();
  if (!d) { d = await json(API + '?fields=id,parents', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ name: '관상', mimeType: FTYPE, appProperties: { saju: 'facedir' } }) }); if (d.parents?.[0]) await call(`${API}/${d.id}`, { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ appProperties: { root: d.parents[0] } }) }); d.appProperties = { root: d.parents?.[0] }; }
  const to = kind === 'palm' ? await palmDir(d.id) : d.id, b = 'saju' + crypto.randomUUID(), body = new Blob([`--${b}\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n${JSON.stringify({ name, parents: [to], appProperties: { saju: kind } })}\r\n--${b}\r\nContent-Type: image/jpeg\r\n\r\n`, blob, `\r\n--${b}--`]);
  const f = await json(UP + '?uploadType=multipart&fields=id', { method: 'POST', headers: { 'Content-Type': 'multipart/related; boundary=' + b }, body }), root = d.appProperties?.root;
  return { id: f.id, dir: to, moved: !!root && d.parents?.[0] !== root };
}
export const getPhoto = async id => (await call(`${API}/${id}?alt=media`)).blob();
export const trashPhoto = id => call(`${API}/${id}`, { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: '{"trashed":true}' }).catch(e => { if (!/\(404/.test(e.message)) throw e; });
