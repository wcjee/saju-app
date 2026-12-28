// 사진 찍기와 사진 고르기. 관상(p: 'f')과 손금(p: 'p')이 함께 씀. 휴대폰과 PC 모두 앱 안에서 카메라를 켬
import * as DB from './store.js';
import { on, timed } from './parts.js';
const touch = matchMedia('(pointer:coarse)').matches, can = !!navigator.mediaDevices?.getUserMedia, KEY = 'saju-camera';
// 휴대폰의 카메라 앱을 여는 동안 휴대폰이 이 앱을 닫으면 사진이 넘어오지 못함. 그때 까닭을 알리려고 연 때를 적어 둠
let lost = ''; try { const [t, at] = (localStorage.getItem(KEY) || '').split(' '); if (Date.now() - at < 9e5) lost = t; localStorage.removeItem(KEY); } catch { /* 저장소를 못 쓰면 안내만 빠짐 */ }
export const lostTab = () => lost;
const mark = t => { try { t ? localStorage.setItem(KEY, `${t} ${Date.now()}`) : localStorage.removeItem(KEY); } catch { /* 위와 같음 */ } };
document.addEventListener('visibilitychange', () => { if (!document.hidden) mark(''); });
const WHY = { NotAllowedError: '카메라를 쓸 수 있게 허용(Allow)해야 함. 묻는 창이 다시 뜨지 않으면 브라우저나 휴대폰 설정의 권한에서 카메라를 허용으로 바꿔야 함', NotReadableError: '다른 프로그램이 카메라를 쓰고 있어 열지 못함. 그 프로그램을 닫고 다시 해야 함', NotFoundError: '이 기기에서 카메라를 찾지 못함' };

export function make({ $, render, toast, p, tab, name, size, load, work }) {
  let live = null, opening = null, front = false, job = null, err = null; const here = () => DB.S && new RegExp(`^#/${tab}/?$`).test(location.hash);
  const off = () => { opening = null; live?.getTracks().forEach(t => t.stop()); live = null; };
  const bad = e => { off(); err = { text: e.told ? e.message : WHY[e.name] || e.message, reload: e.reload }; if (here()) { render(true); $('.page [role=alert]')?.scrollIntoView({ block: 'nearest' }); } };
  async function open() {
    if (!can) return other(); off(); err = null; lost = ''; const me = opening = {}; render(true);
    try {
      const s = await navigator.mediaDevices.getUserMedia({ video: { ...size, ...(touch ? { facingMode: { ideal: front ? 'user' : 'environment' } } : {}) }, audio: false });
      if (opening !== me || !here()) { s.getTracks().forEach(t => t.stop()); if (opening === me) opening = null; return; }
      opening = null; live = s; s.getVideoTracks()[0].addEventListener('ended', () => { if (live === s) bad(new Error('카메라가 꺼짐. 다시 찍어야 함')); }); render(true);
      load().catch(() => {}); // 자리를 잡는 동안 부품을 미리 받음. 잘못되면 찍은 뒤에 다시 받으며 알림
      setTimeout(() => { if (live === s && here() && !$(`.page #${p}v`)?.videoWidth) bad(new Error('카메라 화면이 나오지 않음. 카메라를 쓰는 다른 프로그램을 닫고 다시 하거나, 사진 고르기를 써야 함')); }, 10000);
    } catch (e) { if (opening === me) { console.error(e); bad(WHY[e.name] ? e : new Error('카메라를 열지 못함. 사진 고르기를 쓸 수 있음')); } }
  }
  const other = () => { off(); err = null; mark(tab); $(`.page #${p}camf`).click(); };
  function shot() {
    const v = $(`.page #${p}v`); if (!v?.videoWidth) return toast('카메라가 켜지는 중임');
    const c = document.createElement('canvas'); c.width = v.videoWidth; c.height = v.videoHeight; c.getContext('2d').drawImage(v, 0, 0); off(); return take(c);
  }
  /** src: 사진 파일 또는 찍은 그림. 살피는 동안 그만둘 수 있고, 잘못되면 까닭을 화면에 남김 */
  async function take(src) {
    off(); err = null; lost = ''; const me = job = { text: '사진을 여는 중' }; render(true);
    const say = on.say = t => { if (job !== me) return; me.text = t; const e = $('.page #busy'); if (e) e.textContent = t; }, paint = () => new Promise(r => setTimeout(r, 50));
    try {
      let b = src; if (src instanceof Blob) try { b = await timed(createImageBitmap(src), 30000, '사진이 너무 커서 열리지 않음. 더 작은 사진을 골라야 함'); } catch (e) { throw e.told ? e : new Error('이 사진 형식은 열 수 없음. JPG 사진을 골라야 함'); }
      if (job !== me) return b.close?.(); await load(); if (job !== me) return b.close?.(); say(name + ' 찾는 중. 몇 초 동안 화면이 움직이지 않을 수 있음'); await paint();
      const go = await work(b); if (job !== me) return; job = null; location.hash = go;
    } catch (e) { if (job === me) { job = null; bad(e); } } finally { if (on.say === say) on.say = null; }
  }
  const btn = (act, t, c = 'line') => `<button class="btn ${c}" data-act="${p}${act}">${t}</button>`;
  return {
    off, take, busy: () => !!job, clear: () => { off(); job = err = null; }, leave: () => { off(); err = null; job = null; },
    html: label => `${live ? `<video id="${p}v" class="face${touch && front ? ' flip' : ''}" autoplay playsinline muted></video>${btn('shot', '찍기', '')}${touch ? btn('turn', '앞뒤 카메라 바꾸기') : ''}${btn('camoff', '그만두기', 'soft')}`
      : opening ? `<div class="box" role="status">카메라를 여는 중. 카메라를 써도 되는지 묻는 창이 뜨면 허용(Allow)을 눌러야 함</div>${btn('camoff', '그만두기', 'soft')}`
      : job ? `<div class="box" role="status" id="busy">${job.text}</div>${btn('camoff', '그만두기', 'soft')}`
      : `${err ? `<div class="box err" role="alert">${err.text}</div>${err.reload ? btn('new', '앱 새로 열기', '') : ''}` : lost === tab ? '<div class="box err" role="alert">카메라를 쓰는 동안 휴대폰이 이 앱을 닫아 사진이 넘어오지 못함. 아래 단추로 앱 안에서 찍거나, 찍어 둔 사진을 골라야 함</div>' : ''}${btn('cam', label, '')}${touch && can ? btn('other', '휴대폰 카메라 앱으로 찍기') : ''}${btn('file', '사진 고르기')}`
    }<input type="file" id="${p}camf" data-${tab}="file" accept="image/*" capture="environment" hidden><input type="file" id="${p}filef" data-${tab}="file" accept="image/*" hidden>`,
    draw: () => { const v = $(`.page #${p}v`); if (v && live && v.srcObject !== live) { v.srcObject = live; v.onloadedmetadata = () => v.scrollIntoView({ block: 'start' }); v.play().catch(() => {}); } },
    act: { [p + 'cam']: open, [p + 'other']: other, [p + 'turn']: () => { front = !front; return open(); }, [p + 'file']: () => { off(); $(`.page #${p}filef`).click(); }, [p + 'camoff']: () => { off(); job = null; render(true); }, [p + 'shot']: shot, [p + 'new']: () => location.reload() },
  };
}
