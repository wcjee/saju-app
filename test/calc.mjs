// 검증 사례 100건과 앱 계산을 대조함. 정답은 따로 계산한 파일이며 앱 코드에서 만들지 않음.
import fs from 'node:fs'; import * as C from '../src/core.js';
const R = JSON.parse(fs.readFileSync(new URL('./cases.json', import.meta.url)));
let ok = 0, bad = [];
for (const r of R) {
  const [no, , , cal, date, time, sex, place, lon, act] = r, [y, m, d] = date.split('-').map(Number);
  const b = { cal: cal.startsWith('양') ? 'solar' : 'lunar', y, m, d, leap: cal.includes('윤달') ? 'yes' : 'no', noTime: time === '모름' };
  if (!b.noTime) [b.h, b.mi] = time.split(':').map(Number);
  const opt = { lon: lon === '모름' ? null : +lon, male: sex === '남', mode: 'sun', zi: false }, q = C.results(b, opt), e = [];
  if (act.includes('저장 막')) { q.error ? ok++ : bad.push([no, '막지 않음']); continue; }
  if (q.error) { bad.push([no, q.error]); continue; }
  const L = q.list.filter(x => !x.alt), K = p => p ? C.kor(p) : '해당 없음';
  const cmp = (name, got, want) => { const g = [...new Set(got)].join(' / '); if (g !== want) e.push(`${name}: 앱 ${g} | 정답 ${want}`); };
  cmp('양력', L.map(x => C.fmtDate(x.date)), r[11]);
  { const l = C.solarToLunar(...L[0].date); cmp('음력', [C.fmtDate([l.y, l.m, l.d]) + (l.leap ? ' (윤달)' : '')], r[12]); }
  cmp('일진', [C.kor(C.gz(C.dayIdx(C.wall(...L[0].date))))], r[13].slice(0, 2));
  cmp('표준시', L.map(x => x.chart.clock.std === 540 ? '+9' : '+8:30'), r[16]);
  if (r[17] !== '보류' && !b.noTime) cmp('서머타임', L.map(x => x.chart.clock.dst ? '적용' : '미적용'), r[17]);
  cmp('연주', L.map(x => K(x.chart.year)), r[18]); cmp('월주', L.map(x => K(x.chart.month)), r[19]);
  cmp('일주', L.map(x => K(x.chart.pillars[2])), r[20]);
  if (!b.noTime) {
    if (lon !== '모름') cmp('일주(자)', L.map(x => K(x.chart.methods.sun.zi.day)), r[21]);
    cmp('시주전', L.map(x => K(x.chart.methods.none.mid.hour)), r[22]);
    if (lon !== '모름') cmp('시주', L.map(x => K(x.chart.pillars[3])), r[23]);
  }
  const lt = x => { const l = x.chart.luck, h = l.hi; return `${l.fwd ? '순행' : '역행'} ${l.num}${h && h.num !== l.num ? '~' + h.num : ''} (${l.text}${h && h.text !== l.text ? '~' + h.text : ''})`; };
  cmp('대운', L.map(lt), r[24]);
  if (act.includes('경고')) { const a = q.list.find(x => x.alt), n = r[28] || ''; const t = a && `연주 ${K(a.chart.year)}, 월주 ${K(a.chart.month)}, 대운 ${lt(a)}`; if (!t || !n.includes(t)) e.push(`다른 결과: 앱 ${t} | 정답 ${n}`); }
  else if (q.list.some(x => x.alt)) e.push('필요 없는 절입 경고');
  if (act === '두 결과 표시' && q.list.length < 2) e.push('결과가 하나뿐임');
  e.length ? bad.push([no, ...e]) : ok++;
}
console.log(`일치 ${ok} / ${R.length}`); bad.forEach(b => console.log(b.join('\n   ')));
process.exitCode = bad.length ? 1 : 0;
