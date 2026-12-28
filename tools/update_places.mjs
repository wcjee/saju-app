// data/places.json(2018년 경계)을 2026-07-01 행정구역에 맞춤. 이름은 행정표준코드(code.go.kr, 2026-12-28 확인),
// 새 구의 중심 경도는 OpenStreetMap 경계(© OpenStreetMap contributors, ODbL)에서 가장 큰 땅의 면적 중심으로 구함
import fs from 'node:fs';
const F = new URL('../data/places.json', import.meta.url), P = JSON.parse(fs.readFileSync(F)); if (P.some(p => p[0] === '전남광주')) throw Error('이미 고친 자료임');
const out = [], put = (s, n, l) => out.push([s, n, l]);
for (const [s, n, l] of P) {
  if (s === '광주') put('전남광주', n === '구 모름' ? '광주 구 모름' : n, l); else if (s === '전남') put('전남광주', n, l);
  else if (s === '인천' && n === '중구') { put(s, '제물포구', 126.61); put(s, '영종구', 126.46); }
  else if (s === '인천' && n === '동구') continue;
  else if (s === '인천' && n === '서구') { put(s, '서해구', 126.63); put(s, '검단구', 126.65); }
  else if (s === '인천' && n.startsWith('미추홀구')) put(s, '미추홀구', l);
  else { put(s, n, l); if (s === '경기' && n === '부천시') { put(s, '부천시 소사구', 126.8); put(s, '부천시 오정구', 126.79); put(s, '부천시 원미구', 126.78); }
    if (s === '경기' && n === '화성시') { put(s, '화성시 동탄구', 127.11); put(s, '화성시 만세구', 126.75); put(s, '화성시 병점구', 127.03); put(s, '화성시 효행구', 126.93); } }
}
const order = [...new Set(out.map(p => p[0]))]; out.sort((a, b) => order.indexOf(a[0]) - order.indexOf(b[0]) || !a[1].includes('구 모름') - !b[1].includes('구 모름') || (a[1] < b[1] ? -1 : 1));
fs.writeFileSync(F, JSON.stringify(out)); console.log(P.length, '→', out.length);
