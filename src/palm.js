// 손금: 손을 찾아 바르게 세우고, 사진에서 읽거나 사용자가 고친 모양의 문장을 고름(손금기준서). 선 읽기는 palmline.js. 사진은 기기 밖으로 보내지 않음.
import { open } from './parts.js';
import { BASE, W, H as HT, trace, shape, redraw } from './palmline.js';
export const STD = '2612281226';
const MODEL = 'https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task', HASH = 'fbc2a30080c3c557093b5ddfc334698132eb341044ccee322ccf8bcf3607cde1';
let lm = null;
export const load = () => lm ||= open(MODEL, HASH, 7819105, (v, files, base) => v.HandLandmarker.createFromOptions(files, { baseOptions: base, runningMode: 'IMAGE', numHands: 2 })).catch(e => { lm = null; throw e; });

const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
/** 손의 점 21개(화소 좌표)와 왼손·오른손 표시를 보고 쓸 수 있는 사진인지 판단함. 손바닥은 엄지가 왼손이면 왼쪽, 오른손이면 오른쪽에 있음 */
export function check(P, label) {
  const [a, b] = [P[5], P[17]].map(q => [q[0] - P[0][0], q[1] - P[0][1]]), left = a[0] * b[1] - a[1] * b[0] > 0;
  if (left !== (label === 'Left')) return { error: '손등이 보이거나 손의 방향을 알 수 없음. 손바닥이 보이게 다시 찍어야 함' };
  if ([[8, 5], [12, 9], [16, 13], [20, 17]].filter(([t, m]) => dist(P[t], P[0]) > dist(P[m], P[0]) * 1.3).length < 3) return { error: '손가락이 접혀 있음. 손을 펴고 다시 찍어야 함' };
  if (dist(P[5], P[17]) < 100) return { error: '손이 너무 작게 나옴. 더 가까이에서 다시 찍어야 함' };
  return { hand: left ? 'left' : 'right', warn: dist(P[5], P[17]) / dist(P[0], P[9]) < .5 };
}
export async function detect(cv) {
  const L = await load(), r = L.detect(cv), n = r.landmarks.length;
  if (!n) throw new Error('손을 찾지 못함. 밝은 곳에서 손바닥이 화면에 크게 나오게 다시 찍어야 함');
  if (n > 1) throw new Error('손이 둘 이상 보임. 한 손만 나오게 다시 찍어야 함');
  const P = r.landmarks[0].map(q => [q.x * cv.width, q.y * cv.height]), c = check(P, r.handedness[0][0].categoryName);
  if (c.error) throw new Error(c.error); return { P, ...c };
}
/** 손목에서 가운뎃손가락 뿌리로 가는 방향이 위가 되게 돌린 점과, 손목부터 손가락 뿌리까지의 네모 */
export function frame(P) {
  const a = -Math.PI / 2 - Math.atan2(P[9][1] - P[0][1], P[9][0] - P[0][0]), c = Math.cos(a), n = Math.sin(a), R = P.map(([x, y]) => [x * c - y * n, x * n + y * c]), s = dist(P[0], P[9]);
  const X = [0, 1, 2, 5, 9, 13, 17].map(i => R[i][0]), x = Math.min(...X) - s * .22, y = Math.min(...[5, 9, 13, 17].map(i => R[i][1])) - s * .15;
  return { a, R, x, y, w: Math.max(...X) + s * .22 - x, h: R[0][1] + s * .15 - y };
}
/** 지문이 남지 않게 가릴 손가락 끝마디: [시작점, 끝점, 굵기] */
export const tips = P => [[3, 4, 1.25], [7, 8, 1], [11, 12, 1], [15, 16, 1], [19, 20, 1]].map(([j, t, k]) => [[P[j][0] * .7 + P[t][0] * .3, P[j][1] * .7 + P[t][1] * .3], [P[t][0] * 1.3 - P[j][0] * .3, P[t][1] * 1.3 - P[j][1] * .3], dist(P[5], P[9]) * k]);
/** 손목과 손가락 뿌리 네 점을 표준 자리(BASE)에 가장 가깝게 옮기는 변환 [a, b, c, d, e, f] (x' = ax + cy + e, y' = bx + dy + f) */
export function toBase(P) {
  const Q = [0, 5, 9, 13, 17].map(i => P[i]), n = Q.length, mx = Q.reduce((s, q) => s + q[0], 0) / n, my = Q.reduce((s, q) => s + q[1], 0) / n; let xx = 0, xy = 0, yy = 0;
  for (const [x, y] of Q) { xx += (x - mx) ** 2; xy += (x - mx) * (y - my); yy += (y - my) ** 2; }
  const D = xx * yy - xy * xy, o = [0, 1].map(k => { const m = BASE.reduce((s, q) => s + q[k], 0) / n; let u = 0, v = 0; Q.forEach(([x, y], i) => { u += (x - mx) * (BASE[i][k] - m); v += (y - my) * (BASE[i][k] - m); }); const p = (u * yy - v * xy) / D, q = (v * xx - u * xy) / D; return [p, q, m - p * mx - q * my]; });
  return [o[0][0], o[1][0], o[0][1], o[1][1], o[0][2], o[1][2]];
}
const undo = ([a, b, c, d, e, f]) => { const D = a * d - b * c; return ([x, y]) => [(d * (x - e) - c * (y - f)) / D, (a * (y - f) - b * (x - e)) / D]; };
/** 사진에서 선을 읽음. P는 사진의 점, R은 바르게 세운 그림의 점. 돌려주는 선의 좌표는 바르게 세운 그림의 것임 */
export function find(cv, P, R) {
  const k = 4, c = document.createElement('canvas'); c.width = W * k; c.height = HT * k; const g = c.getContext('2d', { willReadFrequently: true }); g.imageSmoothingQuality = 'high'; g.fillStyle = '#808080'; g.fillRect(0, 0, c.width, c.height);
  g.setTransform(...toBase(P).map(v => v * k / 2)); g.drawImage(cv, 0, 0);
  const s = g.getImageData(0, 0, c.width, c.height).data, px = new Uint8ClampedArray(W * HT * 4); // 4x4칸의 평균으로 줄여 잔무늬를 누름
  for (let y = 0; y < HT; y++) for (let x = 0; x < W; x++) for (let j = 0; j < 3; j++) { let v = 0; for (let b = 0; b < k; b++) for (let a = 0; a < k; a++) v += s[((y * k + b) * W * k + x * k + a) * 4 + j]; px[(y * W + x) * 4 + j] = v / 16; }
  return result(trace(px), R);
}
function result(t, R) { const r = shape(t), back = undo(toBase(R)), lines = {}; for (const q of Object.keys(LINE)) if (r.ok[q]) lines[q] = t[q].path.map(back); return { shape: r.s, close: r.close, lines, t }; }
/** 손가락으로 그은 선 하나를 바꾸고 모양을 다시 정함. P는 바르게 세운 그림의 좌표. 너무 짧으면 null */
export function redo(found, R, k, P) {
  const [a, b, c, d, e, f] = toBase(R), n = redraw(found.t.R, k, P.map(([x, y]) => [a * x + c * y + e, b * x + d * y + f])); return n && result({ ...found.t, [k]: n }, R);
}
export const LINE = { heart: '감정선', head: '두뇌선', life: '생명선', fate: '운명선' }, COLOR = { heart: '#C0392B', head: '#1E7A46', life: '#1F4FA3', fate: '#7D3C98' };
export const HAND = { left: '왼손', right: '오른손' };
export const NAME = { one: '감정선과 두뇌선', heart: '감정선', start: '두뇌선의 시작', slope: '두뇌선의 방향', life: '생명선', fate: '운명선' };
export const ASK = { one: '감정선과 두뇌선이 따로 있음?', heart: '감정선의 엄지 쪽 끝은 어디까지?', start: '두뇌선과 생명선의 시작이 붙어 있음?', slope: '두뇌선은 어느 쪽으로 뻗음?', life: '생명선은 어느 높이에서 시작함?', fate: '운명선이 있음?' };
export const PICK = {
  one: [['two', '따로 있음'], ['one', '한 줄로 이어짐']], heart: [['index', '검지 아래'], ['gap', '검지와 중지 사이'], ['middle', '중지 아래']],
  start: [['join', '붙어 있음'], ['near', '조금 떨어짐'], ['far', '많이 떨어짐']], slope: [['flat', '곧게 가로지름'], ['gentle', '완만하게 내려감'], ['steep', '가파르게 내려감']],
  life: [['high', '검지 쪽으로 높음'], ['mid', '보통'], ['low', '엄지 쪽으로 낮음']], fate: [['wrist', '손목 쪽에서 올라감'], ['life', '생명선에서 갈라짐'], ['none', '없거나 흐림']],
};
// 고르기 그림: 왼손 손바닥. [선 이름, 길]의 묶음이며 첫 줄이 묻는 선임
const H = 'M309 262C270 268 225 255 194 212', D = 'M152 285C195 290 240 305 285 335', L = 'M152 287C195 300 220 345 208 418';
export const OUT = 'M190 440 C185 400 160 370 135 335 C110 300 75 265 60 235 C52 215 75 203 92 220 C115 243 135 262 155 270 C158 230 150 170 142 95 C140 72 170 68 175 92 L192 190 C194 150 192 90 194 50 C195 28 226 28 227 50 L232 188 C236 150 240 100 246 65 C250 44 279 48 277 70 L272 198 C280 170 290 140 300 115 C308 96 333 104 328 126 C320 165 312 210 312 250 C312 320 300 370 292 440 Z';
export const PIC = {
  one: { two: [['heart', H], ['head', D]], one: [['heart', 'M152 285C200 278 255 268 309 262']] },
  heart: { index: [['heart', 'M309 262C265 270 205 262 172 222']], gap: [['heart', 'M309 262C270 268 222 255 193 206']], middle: [['heart', 'M309 262C275 268 235 258 213 226']] },
  start: { join: [['head', D], ['life', L]], near: [['head', 'M155 268C195 275 240 298 285 332'], ['life', 'M150 293C193 304 220 347 208 418']], far: [['head', 'M157 246C195 258 240 288 285 326'], ['life', 'M143 303C188 312 218 350 206 418']] },
  slope: { flat: [['head', 'M152 285C195 284 245 286 298 290']], gentle: [['head', D]], steep: [['head', 'M152 285C200 292 235 330 254 394']] },
  life: { high: [['life', 'M158 244C202 272 224 340 208 418']], mid: [['life', L]], low: [['life', 'M136 312C182 318 214 356 206 418']] },
  fate: { wrist: [['fate', 'M238 428C240 360 226 290 214 222']], life: [['fate', 'M210 369C222 325 221 278 214 222'], ['life', L]], none: [] },
};
const C = 'Cheiro, 1916', M = 'Markun, 1927';
export const TEXT = {
  heart: { index: ['감정선이 검지 아래까지 뻗은 모양입니다. 옛 책에서는 한결같고 낭만적인 애정과 이어 적었습니다.', [['검지 뿌리에 이르면 한결같고 낭만적인 사랑', M]]], gap: ['감정선이 검지와 중지 사이로 향한 모양입니다. 옛 책에서는 차분하고 현실적인 애정과 이어 적었습니다.', [['두 손가락 사이에서 끝나면 실제적인 애정', M]]] },
  start: { join: ['두 선이 한곳에서 시작하는 모양입니다. 옛 책에서는 섬세하고 조심스러운 마음과 이어 적었습니다.', [['생명선과 붙어 있으면 매우 섬세한 기질', C]]], near: ['두 선이 조금 떨어져 시작하는 모양입니다. 옛 책에서는 스스로 생각하고 빠르게 판단하는 힘과 이어 적었습니다.', [['간격이 아주 넓지 않으면 독립된 생각과 빠른 판단', C]]] },
  slope: { flat: ['두뇌선이 곧게 뻗은 모양입니다. 한 책은 현실적이고 차분한 생각과 이어 적었고, 다른 책은 다르게 적어 풀이가 갈립니다.', [['곧으면 침착하고 실제적임', C], ['길고 곧은 선은 다르게 봄', M]]], gentle: ['두뇌선이 완만하게 내려가는 모양입니다. 옛 책에서는 상상력을 잘 다스리는 모양으로 적었습니다.', [['완만하게 굽으면 상상력을 다스림', C], ['조금 기운 것을 좋게 봄', M]]] },
  life: { high: ['생명선이 검지 쪽 높은 곳에서 시작하는 모양입니다. 옛 책에서는 스스로를 다스리는 힘과 목표를 향한 마음에 이어 적었습니다.', [['검지 아래 언덕 쪽으로 높으면 자제력과 포부', C]]] },
  fate: { wrist: ['운명선이 손목 쪽에서 곧게 올라가는 모양입니다. 옛 책에서는 약지 아래의 선도 함께 뚜렷할 때 좋은 모양으로 적었습니다.', [['약지 아래의 태양선이 뚜렷할 때 좋게 봄', C]]], life: ['운명선이 생명선에서 갈라져 올라가는 모양입니다. 옛 책에서는 스스로 애써서 이루는 모양으로 적었습니다.', [['본인의 노력과 실력으로 이룸', C]]] },
};
/** 선마다 옛 책이 무엇을 보는 선으로 적었는지. 수명과 건강을 말한 생명선은 넣지 않음 */
export const ABOUT = { heart: ['옛 책에서는 감정선을 애정과 우정처럼 마음을 주고받는 일을 보는 선으로 적었습니다.', [['마음을 주고받는 사이의 선', M]]], slope: ['옛 책에서는 두뇌선을 생각하는 방식을 보는 선으로 적었습니다.', [['생각의 선이라고도 부름', C]]], fate: ['옛 책에서는 운명선을 하는 일과 이루어 가는 과정을 보는 선으로 적었습니다.', [['하는 일과 이룬 것의 선', M]]] };
export const NONE = '이 모양은 앱에서 풀이하지 않습니다.', LIFE = '생명선의 길이는 수명과 관계가 없습니다. 짧거나 끊겨 보여도 걱정하실 일이 아닙니다.';
export const END = '옛 손금책의 글을 쉽게 옮긴 재미로 보는 풀이입니다. 손금으로 성격, 능력, 건강, 앞날을 알 수 없습니다. AI가 작성한 참고용입니다.';
/** 한 줄로 이어진 손금은 두 선을 나눌 수 없어 감정선과 두뇌선의 물음을 뺌 */
export const clean = s => s.one === 'one' ? Object.fromEntries(Object.entries(s).filter(([k]) => !['heart', 'start', 'slope'].includes(k))) : s;
export const label = (k, v) => PICK[k].find(o => o[0] === v)?.[1] || '';
/** 고른 것만 풀이함. 나쁘게 적힌 모양과 특별한 말이 없는 모양은 가리지 않고 같은 문장으로 알림 */
export const read = shape => { const s = clean(shape); return Object.keys(NAME).filter(k => s[k] && !(k === 'one' && s.one === 'two')).map(k => { const t = TEXT[k]?.[s[k]]; return { k, name: NAME[k], text: t ? t[0] : NONE, src: t ? t[1] : [], label: label(k, s[k]) }; }); };
