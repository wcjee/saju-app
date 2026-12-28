// 이름 찾기. 한글을 자모로 풀어 견주므로 글자를 조합하는 동안(ㄱ → 기 → 김)에도 목록이 이어짐
const CHO = [...'ㄱㄲㄴㄷㄸㄹㅁㅂㅃㅅㅆㅇㅈㅉㅊㅋㅌㅍㅎ'], JUNG = [...'ㅏㅐㅑㅒㅓㅔㅕㅖㅗㅘㅙㅚㅛㅜㅝㅞㅟㅠㅡㅢㅣ'], JONG = ['', ...'ㄱㄲㄳㄴㄵㄶㄷㄹㄺㄻㄼㄽㄾㄿㅀㅁㅂㅄㅅㅆㅇㅈㅊㅋㅌㅍㅎ'];
const PAIR = { ㄳ: 'ㄱㅅ', ㄵ: 'ㄴㅈ', ㄶ: 'ㄴㅎ', ㄺ: 'ㄹㄱ', ㄻ: 'ㄹㅁ', ㄼ: 'ㄹㅂ', ㄽ: 'ㄹㅅ', ㄾ: 'ㄹㅌ', ㄿ: 'ㄹㅍ', ㅀ: 'ㄹㅎ', ㅄ: 'ㅂㅅ', ㅘ: 'ㅗㅏ', ㅙ: 'ㅗㅐ', ㅚ: 'ㅗㅣ', ㅝ: 'ㅜㅓ', ㅞ: 'ㅜㅔ', ㅟ: 'ㅜㅣ', ㅢ: 'ㅡㅣ' };
const clean = s => [...String(s ?? '').normalize('NFC').toLowerCase().replace(/\s/g, '')];
const syl = ch => { const n = ch.charCodeAt(0) - 0xAC00; return n >= 0 && n < 11172 ? [CHO[n / 588 | 0], JUNG[(n % 588) / 28 | 0], JONG[n % 28]] : [ch]; };
const jamo = a => a.flatMap(syl).map(x => PAIR[x] || x).join('');
/** 이름의 몇째 글자부터 맞는지. 맞지 않으면 -1 */
export function matchAt(name, q) {
  const N = clean(name), Q = clean(q); if (!Q.length) return -1;
  const first = N.map(c => syl(c)[0]).join(''), k = Q.map(c => PAIR[c] || c).join('');
  if ([...k].every(c => CHO.includes(c)) && first.includes(k)) return first.indexOf(k); // 첫소리만 넣은 때(ㄱㄷ → 길동)
  const t = jamo(Q); return N.findIndex((_, i) => jamo(N.slice(i)).startsWith(t));
}
/** 이름이 맞는 사람만. 첫 글자부터 맞는 사람을 앞에 둠 */
export const findName = (people, q) => people.map(p => [p, matchAt(p.name, q)]).filter(x => x[1] >= 0).sort((a, b) => !!a[1] - !!b[1]).map(x => x[0]);
