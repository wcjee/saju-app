// 출생지 찾기. "서울특별시 강남구 역삼동"처럼 동까지 넣어도 시·군·구를 찾음
const LONG = [['특별자치시', ''], ['특별자치도', ''], ['특별시', ''], ['광역시', ''], ['충청북도', '충북'], ['충청남도', '충남'], ['전라북도', '전북'], ['전라남도', '전남'], ['경상북도', '경북'], ['경상남도', '경남'], ['경기도', '경기'], ['강원도', '강원'], ['제주도', '제주']];
const CITY = /^(서울|부산|대구|인천|광주|대전|울산|세종)시(?=.|$)/;
const norm = s => { let q = s.replace(/[\s,]/g, ''); for (const [a, b] of LONG) q = q.replace(a, b); return q.replace(CITY, '$1'); };
export function findPlaces(text, places) {
  const q = norm(text); if (!q) return [];
  const all = places.map((p, i) => [p, i, norm(p[0]) + p[1].replace(/\s/g, '')]), hit = all.filter(x => x[2].includes(q));
  if (hit.length) return hit;
  // 동·읍·면까지 넣은 경우: 넣은 글 안에 시·군·구 이름이 들어 있는지 봄
  const full = all.filter(x => q.startsWith(x[2])); if (full.length) return full.sort((a, b) => b[2].length - a[2].length); // 더 자세한 이름을 앞에
  const dos = [...new Set(places.map(p => norm(p[0])))].filter(d => q.startsWith(d)), part = all.filter(([p]) => q.includes(p[1].replace(/\s/g, '')) && (!dos.length || dos.includes(norm(p[0]))));
  part.sort((a, b) => b[2].length - a[2].length);
  return part.length ? part : dos.length ? all.filter(([p]) => dos.includes(norm(p[0]))) : [];
}
