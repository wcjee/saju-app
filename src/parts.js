// 얼굴·손 찾기 부품을 받음. 관상과 손금이 함께 씀. 받은 양을 알리고, 받기가 멈추면 끝없이 기다리지 않고 까닭을 알림
const CACHE = 'sajuface-1', STALL = 25000, MB = 1048576;
const hex = async b => [...new Uint8Array(await crypto.subtle.digest('SHA-256', b))].map(x => x.toString(16).padStart(2, '0')).join('');
const u = f => new URL('face/' + f, location.href.split('#')[0]).href;
const WASM = () => [[u('vision_wasm_internal.js'), 204284], [u('vision_wasm_internal.wasm'), 9574032]];
const fail = (t, reload = false) => Object.assign(new Error(t), { told: true, reload });
/** 정한 시간 안에 끝나지 않으면 멈춘 것으로 봄 */
export const timed = (p, ms, text) => { let t; return Promise.race([p, new Promise((_, no) => { t = setTimeout(() => no(fail(text)), ms); })]).finally(() => clearTimeout(t)); };
/** 지금 하는 일을 화면에 알리는 곳. 사진을 살피는 동안에만 채움 */
export const on = { say: null };

/** 주소 하나를 받아 기기에 둠. 이미 있으면 그것을 씀 */
async function get(url, hash, tick) {
  const c = await caches.open(CACHE), had = await c.match(url); let b;
  if (had) b = await had.arrayBuffer();
  else {
    const stop = new AbortController(); let t; const wait = () => { clearTimeout(t); t = setTimeout(() => stop.abort(), STALL); }; wait();
    try {
      const r = await fetch(url, { credentials: 'omit', referrerPolicy: 'no-referrer', signal: stop.signal }); if (!r.ok) throw new Error('받기 ' + r.status);
      const L = [], q = r.body.getReader(); for (let x; !(x = await q.read()).done;) { wait(); L.push(x.value); tick(x.value.length); }
      b = await new Blob(L).arrayBuffer();
    } catch (e) { console.error(e); throw fail(stop.signal.aborted ? '부품 받기가 도중에 멈춤. 인터넷 연결을 확인하고 다시 해야 함' : '부품을 받지 못함. 인터넷에 연결하고 다시 해야 함'); } finally { clearTimeout(t); }
  }
  if (hash && await hex(b) !== hash) { await c.delete(url); throw fail('받은 부품이 시험한 것과 다름. 다시 해야 함'); }
  if (!had) await c.put(url, new Response(b, { headers: { 'content-type': url.endsWith('.wasm') ? 'application/wasm' : url.endsWith('.js') ? 'text/javascript' : 'application/octet-stream' } })).catch(() => {});
  return b;
}
/** 부품을 모두 받아 찾는 프로그램을 만듦. 0.10.21판은 사용 통계를 보내지 않음. 판을 올릴 때 다시 확인해야 함 */
export async function open(model, hash, size, make) {
  const files = WASM(), c = await caches.open(CACHE), all = [[model, size], ...files], need = (await Promise.all(all.map(async ([url, n]) => await c.match(url) ? 0 : n))).reduce((a, b) => a + b, 0); let got = 0;
  const tick = n => { got += n; on.say?.(`처음 한 번만 부품을 받음: ${(got / MB).toFixed(1)}MB 받음(모두 약 ${Math.ceil(need / MB)}MB)`); }; if (need) tick(0);
  const code = import('@mediapipe/tasks-vision').catch(e => { console.error(e); throw navigator.onLine ? fail('부품을 열지 못함. 앱이 새 판으로 바뀌었을 수 있으니 앱을 새로 열고 다시 해야 함', true) : fail('부품을 받지 못함. 인터넷에 연결하고 다시 해야 함'); });
  const [v, b] = await Promise.all([timed(code, STALL, '부품 받기가 도중에 멈춤. 인터넷 연결을 확인하고 다시 해야 함'), get(model, hash, tick), ...files.map(([url]) => get(url, '', tick))]);
  on.say?.('부품을 켜는 중');
  try { return await timed(make(v, { wasmLoaderPath: files[0][0], wasmBinaryPath: files[1][0] }, { modelAssetBuffer: new Uint8Array(b), delegate: 'CPU' }), 60000, '부품이 켜지지 않음. 앱을 새로 열고 다시 해야 함'); }
  catch (e) { console.error(e); throw fail('부품이 켜지지 않음. 앱을 새로 열고 다시 해야 함', true); }
}
