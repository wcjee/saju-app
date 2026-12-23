// 관상: 얼굴의 점에서 모양을 재고 문장을 고름(관상기준서 2612231134). 사진은 기기 밖으로 보내지 않음.
export const STD = '2612231134';
let lm = null;
const MODEL = 'https://storage.googleapis.com/mediapipe-models/face_landmarker/face_landmarker/float16/1/face_landmarker.task', HASH = '64184e229b263107bc2b804c6625db1341ff2bb731874b0bcc2fe6544e0bc9ff', CACHE = 'sajuface-1';
const hex = async b => [...new Uint8Array(await crypto.subtle.digest('SHA-256', b))].map(x => x.toString(16).padStart(2, '0')).join('');
/** 얼굴·손 찾기 모델. 구글의 공식 주소에서 한 번 받아 기기에 두고, 내용이 시험한 것과 같은지 확인함 */
export async function getModel(url, hash) {
  const c = await caches.open(CACHE), had = await c.match(url), r = had || await fetch(url, { credentials: 'omit', referrerPolicy: 'no-referrer' }); if (!r.ok) throw new Error('모델 받기 ' + r.status);
  const b = await r.arrayBuffer(); if (await hex(b) !== hash) { await c.delete(url); throw new Error('모델이 시험한 것과 다름'); }
  if (!had) await c.put(url, new Response(b)).catch(() => {}); return new Uint8Array(b);
}
/** 관상과 손금이 함께 쓰는 실행 파일의 위치 */
export const wasm = () => { const u = f => new URL('face/' + f, location.href.split('#')[0]).href; return { wasmLoaderPath: u('vision_wasm_internal.js'), wasmBinaryPath: u('vision_wasm_internal.wasm') }; };
/** 얼굴 찾기 부품. 처음 쓸 때만 받음(약 13MB). 0.10.21판은 사용 통계를 보내지 않음. 판을 올릴 때 다시 확인해야 함 */
export const load = () => lm ||= (async () => {
  const [{ FaceLandmarker }, modelAssetBuffer] = await Promise.all([import('@mediapipe/tasks-vision'), getModel(MODEL, HASH)]);
  return FaceLandmarker.createFromOptions(wasm(), { baseOptions: { modelAssetBuffer, delegate: 'CPU' }, runningMode: 'IMAGE', numFaces: 2, outputFacialTransformationMatrixes: true });
})().catch(e => { lm = null; console.error(e); throw new Error('얼굴 찾기 부품을 받지 못함. 인터넷에 연결하고 다시 해야 함'); });

const deg = r => r * 180 / Math.PI;
/** 고개 각도. 양수: pitch는 숙임, yaw는 옆으로 돌림 */
export const pose = m => ({ pitch: deg(Math.atan2(m[6], m[10])), yaw: deg(Math.atan2(-m[2], Math.hypot(m[6], m[10]))) });
/** hard: 다시 찍어야 함. soft: 쓸 수는 있으나 위아래 길이가 다르게 나올 수 있음 */
export const poseNote = ({ pitch, yaw }) => {
  const how = pitch > 0 ? '고개가 숙여져 있음. 턱을 조금 들고 다시 찍' : '고개가 젖혀져 있음. 턱을 조금 당기고 다시 찍';
  return Math.abs(yaw) > 10 ? { hard: '얼굴이 옆으로 돌아가 있음. 정면을 보고 다시 찍어야 함' } : Math.abs(pitch) > 15 ? { hard: how + '어야 함' } : Math.abs(pitch) > 5 ? { soft: how + '으면 더 정확함' } : {};
};
/** 사진에서 얼굴 하나를 찾음. 점은 사진의 화소 좌표 */
export async function detect(cv) {
  const L = await load(), r = L.detect(cv), n = r.faceLandmarks.length;
  if (!n) throw new Error('얼굴을 찾지 못함. 밝은 곳에서 얼굴이 화면에 크게 나오게 다시 찍어야 함');
  if (n > 1) throw new Error('얼굴이 둘 이상 보임. 한 사람만 나오게 다시 찍어야 함');
  // 얼굴이 사진 가운데서 벗어나면 고개 각도가 틀리게 나오므로, 얼굴을 가운데 두고 잘라 한 번 더 봄
  const A = r.faceLandmarks[0].map(q => [q.x * cv.width, q.y * cv.height]), h = Math.max(dist(A[10], A[152]), dist(A[234], A[454])), s = h * 2.5, x0 = (A[234][0] + A[454][0]) / 2 - s / 2, y0 = (A[10][1] + A[152][1]) / 2 - s / 2;
  if (dist(A[33], A[263]) < 60) throw new Error('얼굴이 너무 작게 나옴. 더 가까이에서 다시 찍어야 함');
  const c = document.createElement('canvas'); c.width = c.height = 640; const g = c.getContext('2d'); g.fillStyle = '#888'; g.fillRect(0, 0, 640, 640); g.setTransform(640 / s, 0, 0, 640 / s, -x0 * 640 / s, -y0 * 640 / s); g.drawImage(cv, 0, 0);
  const q = L.detect(c); if (q.faceLandmarks.length !== 1) throw new Error('얼굴이 또렷하지 않거나 옆에 다른 얼굴이 있음. 다시 찍어야 함');
  const e = poseNote(pose(q.facialTransformationMatrixes[0].data)); if (e.hard) throw new Error(e.hard);
  return { P: q.faceLandmarks[0].map(t => [t.x * s + x0, t.y * s + y0]), warn: e.soft || '' };
}
const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
export const tilt = P => Math.atan2(P[263][1] - P[33][1], P[263][0] - P[33][0]);
const Y = (P, ...i) => i.reduce((s, k) => s + P[k][1], 0) / i.length;
export const lines = P => ({ brow: Y(P, 105, 334, 66, 296), nose: P[2][1], chin: P[152][1], top: P[10][1] });
/** 똑바로 세운 점과 머리선 높이(모르면 null)에서 세 가지 모양을 정함 */
export function measure(P, hair) {
  const L = lines(P), eye = (dist(P[33], P[133]) + dist(P[362], P[263])) / 2, gap = dist(P[107], P[336]) / eye, w = dist(P[61], P[291]), up = (Y(P, 13, 14) - Y(P, 61, 291)) / w;
  const o = { gap: gap > 1.15 ? 'wide' : gap < .85 ? 'narrow' : 'mid', lip: up > .05 ? 'up' : up < -.05 ? 'down' : 'flat' }, v = { gap, lip: up };
  if (hair != null && hair < L.brow) {
    const t = L.chin - hair, a = [L.brow - hair, L.nose - L.brow, L.chin - L.nose].map(x => x / t);
    o.three = a.every(x => x >= .3 && x <= .36) ? 'even' : ['top', 'mid', 'low'][a.indexOf(Math.max(...a))]; v.three = a;
  }
  return { shape: o, value: v };
}
export const NAME = { three: '얼굴의 세 구간', gap: '눈썹 사이', brow: '눈썹', eye: '눈', nose: '코', mouth: '입', lip: '입꼬리', chin: '턱' };
export const PICK = {
  brow: [['long', '눈보다 긴 편'], ['same', '비슷함'], ['short', '짧은 편']], eye: [['slim', '가늘고 긴 편'], ['big', '크고 둥근 편'], ['mid', '보통']],
  nose: [['full', '코끝이 도톰'], ['slim', '갸름한 편'], ['mid', '보통']], mouth: [['big', '큰 편'], ['small', '작은 편'], ['mid', '보통']], chin: [['round', '넓고 둥근 편'], ['slim', '갸름한 편'], ['mid', '보통']],
};
const S = '신상전편', M = '마의신상';
export const TEXT = {
  three: {
    even: ['이마, 코, 턱의 길이가 고른 얼굴입니다. 옛 책에서는 세 구간이 고르면 한평생 먹고 입는 데 모자람이 없다고 적었습니다.', [['三停平等 一生衣祿無虧', M]]],
    top: ['이마 쪽이 긴 얼굴입니다. 한 책은 좋은 모양으로, 다른 책은 젊은 시절이 바쁜 모양으로 적어 풀이가 갈립니다.', [['上停長老吉昌', S], ['上停長少年忙', M]]],
    mid: ['눈썹에서 코밑까지가 긴 얼굴입니다. 두 책 모두 한창때와 이어진 좋은 모양으로 적었습니다.', [['中停長近君王', S], ['中停長福祿昌', M]]],
    low: ['코밑에서 턱까지가 긴 얼굴입니다. 한 책은 젊은 때, 다른 책은 나이 든 때의 좋은 모양으로 적어 시기가 갈립니다.', [['下停長少吉祥', S], ['下停長老吉祥', M]]],
  },
  gap: { wide: ['눈썹 사이가 넓게 트인 모양입니다. 옛 책에서는 높은 자리에 어울리는 모양으로 적었습니다.', [['印堂廣雙分入鬢', S]]] },
  brow: { long: ['눈썹이 눈보다 긴 모양입니다. 옛 책에서는 맑고 긴 눈썹을 좋게 적었습니다.', [['眉爲保壽官의 설명', S]]] },
  eye: { slim: ['눈매가 길게 뻗은 모양입니다. 옛 책에서는 맑고 긴 눈을 복 있는 모양으로 적었습니다.', [['目秀而長', S]]], big: ['눈이 크고 시원한 모양입니다. 옛 책에서는 재주와 솜씨를 익히는 일과 이어 적었습니다.', [['眼大者多攻藝業', S]]] },
  nose: { full: ['코끝에 살이 있고 도톰한 모양입니다. 옛 책에서는 반듯하고 도톰한 코를 좋게 적었습니다.', [['亦宜豐隆聳直有肉', M]]] },
  mouth: { big: ['입이 크고 반듯한 모양입니다. 옛 책에서는 입은 크고 반듯한 것이 좋다고 적었습니다.', [['口須要方大', S]]] },
  lip: { up: ['입꼬리가 활처럼 살짝 올라간 모양입니다. 옛 책에서는 좋은 입 모양의 하나로 꼽았습니다.', [['如弓稍向上者', S]]] },
  chin: { round: ['턱이 넓고 둥근 모양입니다. 옛 책에서는 턱이 둥글고 두툼한 것을 좋게 적었습니다.', [['地閣爲北嶽 喜旺方圓隆滿', M]]] },
};
export const NONE = '이 부위는 앱에서 풀이하지 않습니다.';
export const END = '옛 관상서의 글을 쉽게 옮긴 재미로 보는 풀이입니다. 얼굴로 성격, 능력, 건강, 앞날을 알 수 없습니다. AI가 작성한 참고용입니다.';
/** 표에 없는 모양은 까닭을 가리지 않고 모두 같은 문장으로 알림. 고르지 않은 부위는 뺌 */
export const read = shape => Object.keys(NAME).filter(k => shape[k]).map(k => { const t = TEXT[k][shape[k]]; return { k, name: NAME[k], text: t ? t[0] : NONE, src: t ? t[1] : [] }; });
