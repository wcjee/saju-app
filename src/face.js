// 관상: 얼굴의 점에서 모양을 잼(관상기준서 2612231523). 사진은 기기 밖으로 보내지 않음.
export const STD = '2612231523';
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
  const o = { gap: gap > 1.15 ? 'wide' : 'mid', lip: up > .05 ? 'up' : 'mid' }, v = { gap, lip: up };
  if (hair != null && hair < L.brow) {
    const t = L.chin - hair, a = [L.brow - hair, L.nose - L.brow, L.chin - L.nose].map(x => x / t);
    o.three = a.every(x => x >= .3 && x <= .36) ? 'even' : ['top', 'mid', 'low'][a.indexOf(Math.max(...a))]; v.three = a;
  }
  return { shape: o, value: v };
}
export const NAME = { form: '얼굴형', three: '얼굴의 세 구간', head: '이마', brow: '눈썹 길이', line: '눈썹 모양', gap: '눈썹 사이', eye: '눈', nose: '코', cheek: '광대', mouth: '입', lips: '입술', lip: '입꼬리', chin: '턱', ear: '귀' };
export const PICK = {
  form: [['long', '길고 갸름함'], ['round', '둥근 편'], ['square', '네모진 편'], ['thick', '두툼하고 넉넉함'], ['fire', '위는 좁고 아래가 넓음']],
  head: [['high', '머리선이 높음'], ['wide', '넓고 반듯함'], ['mid', '보통']],
  brow: [['long', '눈보다 긴 편'], ['same', '비슷함'], ['short', '짧은 편']], line: [['moon', '초승달처럼 둥긂'], ['flat', '일자에 가까움'], ['rise', '꼬리가 올라감'], ['light', '성긴 편'], ['mid', '보통']],
  eye: [['slim', '가늘고 긴 편'], ['big', '크고 둥근 편'], ['small', '작고 또렷함'], ['mid', '보통']],
  nose: [['full', '코끝이 도톰'], ['high', '곧고 오똑함'], ['small', '작고 반듯함'], ['mid', '보통']], cheek: [['high', '도드라진 편'], ['mid', '보통']],
  mouth: [['big', '큰 편'], ['small', '작은 편'], ['mid', '보통']], lips: [['full', '둘 다 도톰함'], ['even', '위아래가 고름'], ['mid', '보통']],
  chin: [['round', '넓고 둥근 편'], ['square', '네모진 편'], ['mid', '보통']], ear: [['lobe', '귓불이 도톰함'], ['clear', '윤곽이 또렷함'], ['high', '눈썹만큼 높음'], ['mid', '보통']],
};
// 풀이의 문장은 facetext.js와 facewhy.js에, 엮는 규칙은 faceread.js에 있음. 구절은 [원문, 권]으로 적고, 권은 흠정고금도서집성 예술전의 권 번호임
/** 부위끼리의 어울림: [맞는지, 제목, 문장, 근거] */
const H = [
  [s => s.line === 'moon' && s.eye === 'slim', '눈썹과 눈', '둥근 눈썹과 길고 맑은 눈이 함께 있습니다. 옛 책에서는 슬기로워 젊어서 이름이 알려지는 모양이라고 적었습니다.', [['智慧者 眉清目秀 聲價少年知', 631]]],
  [s => s.gap === 'wide' && (s.brow === 'long' || s.line === 'rise'), '눈썹과 눈썹 사이', '눈썹 사이가 트이고 눈썹이 시원하게 뻗었습니다. 옛 책에서는 두 가지가 함께 있는 모양을 특히 높게 보았습니다.', [['印堂廣 雙分入鬢 卿相位何疑', 632]]],
  [s => ['high', 'wide'].includes(s.head) && ['round', 'square'].includes(s.chin), '이마와 턱', '이마가 시원하고 턱이 든든합니다. 옛 책에서는 하늘이 높고 땅이 두터운 모양이라 하여 두루 넉넉하다고 적었습니다.', [['天庭高聳 地閣方圓', 633], ['天高地厚 富貴滿足', 631]]],
  [s => ['full', 'high'].includes(s.nose) && ['round', 'square'].includes(s.chin), '코와 턱', '코와 턱이 서로 받쳐 줍니다. 옛 책에서는 턱이 코를 마주 보면 곳간이 넉넉하다고 적었습니다.', [['地閣相朝甲櫃豐', 631]]],
  [s => ['eye', 'nose', 'mouth'].filter(k => s[k] === 'small').length > 1, '작고 야무진 이목구비', '눈, 코, 입 가운데 여러 곳이 작고 또렷합니다. 옛 책에서는 작더라도 맑고 반듯하면 총명하고 살림도 넉넉하다고 적었습니다.', [['目雖小精且明 鼻雖小梁柱成 口雖小語媚生 如此之人 法主聰明 兼不少衣食', 632]]],
  [s => s.ear === 'lobe' && (s.mouth === 'big' || s.lip === 'up'), '귀와 입', '도톰한 귓불과 좋은 입 모양이 함께 있습니다. 옛 책에서는 귓불이 입을 향하면 넉넉하고 번창한다고 적었습니다.', [['下有垂珠肉色光 更來朝口富榮昌', 634]]],
  [() => true, '하나만 좋아도', '모든 부위가 좋아야 하는 것은 아니라고 했습니다. 귀, 눈썹, 눈, 코, 입 가운데 하나만 잘 갖춰도 십 년의 좋은 때를 누린다고 적었습니다.', [['倘得一官成者 可享十年之貴也', 632]]],
];
export const pairs = shape => H.filter(h => h[0](shape)).map(([, name, text, src]) => ({ name, text, src }));
export const END = '옛 관상서의 글을 쉽게 옮기고 이어 쓴, 재미로 보는 풀이입니다. 얼굴로 성격, 능력, 건강, 앞날을 알 수 없습니다. AI가 작성한 참고용입니다.';
/** 옛 초상: [이름, 한 일, 그림이나 사진의 내력, 출처]. 그림 파일은 public/p-이름.jpg이며 PORTRAITS.md에 출처와 이용 조건을 적음 */
const K = '국가유산청(공공누리 제1유형)', N = '미국 스미스소니언 국립초상화미술관(CC0)';
export const WHO = {
  yichae: ['이채', '조선의 학자', '19세기 초 그림', K], seojs: ['서직수', '조선의 문인', '1796년 이명기·김홍도 그림', K], park: ['박문수', '암행어사로 이름난 조선의 문신', '38세 때의 모습', K],
  yun: ['윤급', '조선의 문신', '18세기 중반 그림', K], yu: ['유언호', '규장각을 세우는 데 함께한 조선의 문신', '1787년 이명기 그림', K], nam: ['남구만', '조선의 영의정', '18세기 초 그림', K],
  song: ['송시열', '조선의 유학자', '그린 때는 확실하지 않음', K], leegs: ['이광사', '조선의 서예가', '1775년 신한평 그림', K], choesj: ['최석정', '수학에도 밝았던 조선의 영의정', '18세기 초 그림', K],
  kangio: ['강이오', '강세황의 손자', '19세기 이재관 그림', K], choe: ['최익현', '조선 말의 학자이자 의병장', '1905년 채용신 그림', K],
  barton: ['클라라 바턴', '미국 적십자사를 세운 사람', '1865년 무렵 사진', N], lincoln: ['링컨', '미국 16대 대통령', '1864년 사진', N], booker: ['부커 워싱턴', '미국의 교육자', '1895년 무렵 사진', N],
};
/** 모양마다 곁들이는 초상. 그림을 재고 눈으로 보아 고른 예시이며, 닮은 사람을 찾는 기능이 아님 */
export const LIKE = {
  form: { long: ['choe', 'lincoln'], round: ['nam'], square: ['park'], thick: ['leegs'] }, head: { high: ['lincoln'], wide: ['barton', 'booker'] }, brow: { long: ['yichae', 'nam'] }, line: { moon: ['song'], flat: ['barton'], rise: ['yichae'], light: ['yun', 'seojs'] },
  gap: { wide: ['kangio', 'park'] }, eye: { slim: ['park', 'choesj'], big: ['yichae', 'seojs'] }, nose: { full: ['leegs', 'booker'], high: ['yu', 'seojs'] }, cheek: { high: ['choe', 'lincoln'] },
  mouth: { big: ['barton', 'lincoln'], small: ['yun'] }, lips: { full: ['seojs', 'booker'], even: ['yu'] }, lip: { up: ['song', 'barton'] }, chin: { round: ['yun'], square: ['booker'] }, ear: { lobe: ['yu', 'lincoln'], clear: ['seojs', 'leegs'], high: ['yichae', 'choesj'] },
};
/** 근거를 적는 말 */
export const cite = ([q, b]) => typeof b === 'string' ? `${q} · ${b}` : `${q} · 신상전편(고금도서집성 예술전 ${b}권)`;
