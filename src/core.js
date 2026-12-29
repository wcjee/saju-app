// 사주 계산. 시각은 모두 '1920-01-01 00:00(동경 135도 표준시)부터의 분'으로 다룸.
import TERMS from '../data/terms.json' with { type: 'json' };
import LUNAR from '../data/lunar.json' with { type: 'json' };

export const STANDARD = '2612291239';
export const G = '甲乙丙丁戊己庚辛壬癸', Z = '子丑寅卯辰巳午未申酉戌亥';
export const GK = '갑을병정무기경신임계', ZK = '자축인묘진사오미신유술해';
export const gz = i => { i = mod(i, 60); return G[i % 10] + Z[i % 12]; };
export const kor = p => GK[G.indexOf(p[0])] + ZK[Z.indexOf(p[1])];
const mod = (a, n) => ((a % n) + n) % n;
const DAY = 1440, EPOCH = Date.UTC(1920, 0, 1) / 86400000;

// ---------- 날짜 ----------
export const dayNo = (y, m, d) => Date.UTC(y, m - 1, d) / 86400000 - EPOCH;
export const fromDay = n => { const t = new Date((n + EPOCH) * 86400000); return [t.getUTCFullYear(), t.getUTCMonth() + 1, t.getUTCDate()]; };
export const wall = (y, m, d, h = 0, mi = 0) => dayNo(y, m, d) * DAY + h * 60 + mi;
export const parts = w => { const n = Math.floor(w / DAY), r = Math.floor(w - n * DAY); return [...fromDay(n), Math.floor(r / 60), r % 60]; };
const p2 = n => String(n).padStart(2, '0');
export const fmtDate = ([y, m, d]) => `${y}-${p2(m)}-${p2(d)}`;
export const fmt = w => { const [y, m, d, h, mi] = parts(Math.floor(w + 1e-6)); return `${y}-${p2(m)}-${p2(d)} ${p2(h)}:${p2(mi)}`; };
export const fmtTime = w => fmt(w).slice(11);
export const weekday = (y, m, d) => '일월화수목금토'[mod(dayNo(y, m, d) + 4, 7)];
export const validSolar = (y, m, d) => { const [a, b, c] = fromDay(dayNo(y, m, d)); return a === y && b === m && c === d; };

// ---------- 음력 ----------
const LMIN = dayNo(1920, 1, 1), LMAX = dayNo(2050, 12, 31);
const mkey = (y, m, l) => y * 100 + m + (l ? 0.5 : 0);
const LIDX = new Map(LUNAR.map((r, i) => [mkey(r[1], r[2], r[3]), i]));
export const hasLeap = (y, m) => LIDX.has(mkey(y, m, 1));
export const leapMonth = y => { for (let m = 1; m <= 12; m++) if (hasLeap(y, m)) return m; return 0; };
export function lunarToSolar(y, m, d, leap) {
  const i = LIDX.get(mkey(y, m, leap));
  if (i === undefined) return { error: leap ? '그 해에는 해당 윤달이 없음' : '지원하지 않는 날짜임' };
  const next = LUNAR[i + 1];
  const len = next ? next[0] - LUNAR[i][0] : 30;
  if (d < 1 || d > 30) return { error: '날짜를 확인해야 함' };
  if (d > len) return { error: `그 달은 ${len}일까지임` };
  const n = LUNAR[i][0] + d - 1;
  if (n < LMIN || n > LMAX) return { error: '음력 1919-11-11~2050-11-18만 받음' };
  return { date: fromDay(n) };
}
export function solarToLunar(y, m, d) {
  const n = dayNo(y, m, d);
  let a = 0, b = LUNAR.length - 1;
  while (a < b) { const c = (a + b + 1) >> 1; if (LUNAR[c][0] <= n) a = c; else b = c - 1; }
  const r = LUNAR[a];
  return { y: r[1], m: r[2], d: n - r[0] + 1, leap: !!r[3] };
}

// ---------- 표준시와 서머타임(계산기준서 Ⅲ). [전환 직전 시계의 시각, 새 차이(분)] ----------
const W = (s) => { const [d, t] = s.split(' '), [y, m, dd] = d.split('-').map(Number), [h, mi] = t.split(':').map(Number); return wall(y, m, dd, h, mi); };
const common = [
  ['1949-04-03 00:00', 60], ['1949-09-11 00:00', 0], ['1950-04-01 00:00', 60], ['1950-09-10 00:00', 0],
  ['1951-05-06 00:00', 60], ['1951-09-09 00:00', 0], ['1954-03-21 00:30', -30],
  ['1955-05-05 00:00', 30], ['1955-09-09 00:00', -30], ['1956-05-20 00:00', 30], ['1956-09-30 00:00', -30],
  ['1957-05-05 00:00', 30], ['1957-09-22 00:00', -30], ['1958-05-04 00:00', 30], ['1958-09-21 00:00', -30],
  ['1959-05-03 00:00', 30], ['1959-09-20 00:00', -30], ['1960-05-01 00:00', 30], ['1960-09-18 00:00', -30],
  ['1961-08-10 00:00', 0], ['1987-05-10 02:00', 60], ['1987-10-11 03:00', 0], ['1988-05-08 02:00', 60], ['1988-10-09 03:00', 0]];
const build = end48 => {
  const seg = [[-Infinity, 0]];
  for (const [w, off] of [['1948-06-01 00:00', 60], [end48, 0], ...common]) seg.push([W(w) - seg[seg.length - 1][1], off]);
  return seg;
};
const ZONES = [build('1948-09-23 00:00'), build('1948-09-13 00:00')]; // 관보 포고, 국제 시간대 자료
const offAt = (seg, real) => { let o = 0; for (const [t, f] of seg) if (real >= t) o = f; return o; };
/** 당시 시계 시각 -> 가능한 실제 순간. 없던 시각이면 빈 배열, 두 번이면 2개. */
export function clockToReal(w) {
  const out = [];
  for (const seg of ZONES) for (const off of [60, 30, 0, -30]) {
    const real = w - off;
    if (offAt(seg, real) === off && !out.some(o => o.off === off)) out.push({ real, off, dst: off === 60 || off === 30, std: off === 60 || off === 0 ? 540 : 510 });
  }
  return out.sort((a, b) => a.real - b.real);
}
export const in1948Conflict = w => w >= W('1948-09-12 23:00') && w < W('1948-09-23 00:00');

// ---------- 절기 ----------
const T = []; { let t = 0; for (const d of TERMS.delta) T.push(t += d); }
export const JIE = []; // {t, name, y}
T.forEach((t, i) => { if (i % 2 === 0) JIE.push({ t, name: TERMS.names[i % 24], y: 1920 + Math.floor(i / 24), k: (i % 24) / 2 }); }); // k: 0 소한 1 입춘 …
export function jieIndex(real) { // 같은 분이면 절입한 것으로 봄
  let a = -1, b = JIE.length - 1;
  while (a < b) { const c = Math.ceil((a + b) / 2); if (JIE[c].t <= real) a = c; else b = c - 1; }
  return a;
}
export const ipchun = y => JIE[(y - 1920) * 12 + 1].t;

// ---------- 태양 위치 ----------
/** 균시차(분). NOAA 태양 위치식(Meeus). */
export function eot(real) {
  const jd = (real - 540) / DAY + EPOCH + 2440587.5, t = (jd - 2451545) / 36525, R = Math.PI / 180;
  const L0 = 280.46646 + t * (36000.76983 + t * 0.0003032), M = (357.52911 + t * (35999.05029 - 0.0001537 * t)) * R;
  const e = 0.016708634 - t * (0.000042037 + 0.0000001267 * t);
  const eps = (23 + (26 + (21.448 - t * (46.815 + t * (0.00059 - t * 0.001813))) / 60) / 60 + 0.00256 * Math.cos((125.04 - 1934.136 * t) * R)) * R;
  const y = Math.tan(eps / 2) ** 2, l = L0 * R;
  return 4 / R * (y * Math.sin(2 * l) - 2 * e * Math.sin(M) + 4 * e * y * Math.sin(M) * Math.cos(2 * l) - 0.5 * y * y * Math.sin(4 * l) - 1.25 * e * e * Math.sin(2 * M));
}

// ---------- 간지 ----------
const DAY0 = 54; // 1920-01-01의 일진 번호. 시험에서 천문연 일진과 대조함
export const dayIdx = w => mod(Math.floor(w / DAY) + DAY0, 60);
/** 일주·시주. zi=true이면 밤 11시에 일주가 바뀜. in: 그 시가 시작된 뒤 지난 분. 60보다 작으면 앞 절반(초), 아니면 뒤 절반(정) */
export function dayHour(w, zi) {
  const m = mod(w, DAY), late = m >= 1380, b = Math.floor((m + 60) / 120) % 12;
  const d = dayIdx(w), stemDay = d + (late ? 1 : 0); // 야자시의 시간 천간은 다음 날 일간 기준
  return { day: gz(d + (late && zi ? 1 : 0)), hour: G[mod((stemDay % 10) % 5 * 2 + b, 10)] + Z[b], in: Math.floor((m + 60) % 120) };
}
function yearMonth(j) {
  const t = JIE[j], y = t.k >= 1 ? t.y : t.y - 1, yi = mod(y - 4, 60);
  const b = (t.k + 1) % 12, s = mod((yi % 10) % 5 * 2 + 2 + mod(b - 2, 12), 10); // 소한=축월
  return { sajuYear: y, yi, year: gz(yi), month: G[s] + Z[b] };
}
/** 입춘부터 열두 달. m: 절입이 든 양력 달, t: 절입 시각, gz: 월건 */
export const monthsOf = y => Array.from({ length: 12 }, (_, i) => { const j = (y - 1920) * 12 + 1 + i; return { m: JIE[j].k + 1, t: JIE[j].t, gz: yearMonth(j).month }; });
const monthIdx = p => { for (let k = 0; k < 60; k++) if (gz(k) === p) return k; };

export function luckOf(real, j, ym, male) {
  const fwd = (ym.yi % 2 === 0) === male;
  const edge = fwd ? JIE[j + 1] : JIE[j];
  if (!edge) return null; // 1920년 소한 전 역행
  const gap = Math.max(0, fwd ? edge.t - real : real - edge.t), yrs = gap / DAY / 3;
  const months = Math.round(yrs * 12), start = real + yrs * 365.2425 * DAY, m0 = monthIdx(ym.month);
  const list = [];
  for (let n = 1; n <= 10; n++) {
    const s = start + (n - 1) * 3652.425 * DAY;
    list.push({ gz: gz(m0 + (fwd ? n : -n)), t: s, ym: fmt(s).slice(0, 7), age: Math.floor((s - real) / DAY / 365.2425 + 1e-6) });
  }
  return { fwd, gap, edge, yrs, num: Math.max(1, Math.round(yrs)), months, text: `${Math.floor(months / 12)}년 ${months % 12}개월`, start, list };
}

/** 실제 순간 하나를 계산. opt: {lon|null, male, mode, zi, corrected}
 * mode: 'sun' 진태양시, 'lon' 경도만, 'none' 시계 시각을 23시·1시…에 나눔, 'half' 시계 시각을 23시 30분·1시 30분…에 나눔.
 * half는 시계와 태양시의 차이를 30분으로 어림한 것이라 태양시 보정과 함께 쓰지 않음. 동경 127도 30분 표준시를 쓰던 때(1954~1961)는
 * 시계가 이미 30분 늦으므로 135도 시각으로 바꾼 뒤 나눔(그때의 시계로는 23시에 나누는 것과 같음) */
export function chart(c, opt, shift = 0) {
  const j = jieIndex(c.real) + shift;
  if (j < 0) return null;
  const ym = yearMonth(j), lonMin = opt.lon == null ? 0 : (opt.lon - 135) * 4, e = opt.lon == null ? 0 : eot(c.real);
  const times = opt.corrected ? { none: c.solar, lon: c.solar, sun: c.solar } : { none: c.real + c.std - 540, lon: c.real + lonMin, sun: c.real + lonMin + e };
  const methods = {};
  for (const k of ['none', 'lon', 'sun']) methods[k] = { t: times[k], mid: dayHour(times[k], false), zi: dayHour(times[k], true) };
  const cut = c.real - 30; methods.half = opt.corrected ? methods.none : { t: c.real, mid: dayHour(cut, false), zi: dayHour(cut, true) };
  const mode = opt.mode === 'half' ? 'half' : opt.lon == null ? 'none' : opt.mode || 'sun', use = methods[mode][opt.zi ? 'zi' : 'mid'];
  return {
    ...ym, pillars: [ym.year, ym.month, use.day, use.hour], methods, mode, zi: !!opt.zi, lonMin, eot: e, clock: c,
    jie: JIE[j], next: JIE[j + 1], ipchun: ym.sajuYear >= 1920 ? ipchun(ym.sajuYear) : null, luck: luckOf(c.real, j, ym, opt.male), male: opt.male,
  };
}

// ---------- 인물 입력 -> 가능한 결과 전부 ----------
/** birth: {cal:'solar'|'lunar'|'unknown', y,m,d, leap:'no'|'yes'|'unknown'|null, noTime, h, mi, corrected} */
export function solarDates(b, today) {
  const { y, m, d } = b, out = [], errs = [];
  if (![y, m, d].every(Number.isInteger)) return { dates: [], error: '연·월·일을 모두 넣어야 함' };
  if (!b.cal) return { dates: [], error: '양력, 음력, 모름 중 하나를 골라야 함' };
  const add = (label, date, input) => { const n = dayNo(...date); if (today != null && n > today) errs.push('오늘보다 뒤의 날짜는 저장할 수 없음'); else out.push({ label, date, input }); };
  if (b.cal !== 'lunar') {
    if (!validSolar(y, m, d)) errs.push('양력에 없는 날짜임');
    else if (dayNo(y, m, d) < LMIN || dayNo(y, m, d) > LMAX) errs.push('양력 1920-01-01~2050-12-31만 받음');
    else add('양력', [y, m, d], 'solar');
  }
  if (b.cal !== 'solar') {
    const L = hasLeap(y, m);
    if (L && !b.leap) return { dates: [], error: '평달, 윤달, 모름 중 하나를 골라야 함' };
    if (!L && b.leap === 'yes') errs.push('그 해에는 해당 윤달이 없음');
    else for (const lp of L ? { no: [0], yes: [1], unknown: [0, 1] }[b.leap] : [0]) {
      const r = lunarToSolar(y, m, d, lp);
      if (r.error) errs.push(r.error); else add(lp ? '음력 윤달' : L ? '음력 평달' : '음력', r.date, lp ? 'leap' : 'lunar');
    }
  }
  return out.length ? { dates: out, note: errs[0] } : { dates: [], error: [...new Set(errs)].join('. ') };
}
/** 가능한 결과 목록. 각 항목 {key,label,why,date,chart|unknown} */
export function results(b, opt, today) {
  const sd = solarDates(b, today);
  if (sd.error) return { list: [], error: sd.error };
  const list = [], many = sd.dates.length > 1;
  let gapErr = null;
  for (const D of sd.dates) {
    const pre = many ? D.label + ' ' : '', kd = many ? D.input : '';
    if (b.noTime) { for (const u of unknownDay(D.date, opt)) list.push({ key: kd + 'd' + u.part, label: (pre + u.label).trim(), why: u.why || (many ? 'calendar' : ''), date: D.date, unknown: u, chart: u.chart }); continue; }
    if (![b.h, b.mi].every(Number.isInteger) || b.h < 0 || b.h > 23 || b.mi < 0 || b.mi > 59) return { list: [], error: '출생시각을 넣거나 모름을 골라야 함' };
    const w = wall(...D.date, b.h, b.mi);
    let cs = clockToReal(w);
    if (b.corrected) { // 서머타임과 태양시를 이미 반영한 시각
      const lm = opt.lon == null ? 0 : (opt.lon - 135) * 4, r = w - lm - (opt.lon == null ? 0 : eot(w - lm));
      cs = [{ real: r, off: 0, dst: false, std: 540, solar: w }];
    }
    if (!cs.length) { gapErr = '그 시각은 시계를 앞당기면서 없어진 시각임. 출생시각을 다시 확인해야 함'; continue; }
    cs.forEach((c, i) => {
      const tl = cs.length < 2 ? '' : c.dst ? '서머타임 적용' : cs.some(x => x.dst) ? '서머타임 미적용' : c.off === 0 ? '표준시 변경 전' : '표준시 변경 뒤';
      const o = { ...opt, corrected: b.corrected }, base = chart(c, o);
      if (!base) return;
      const near = Math.abs(c.real - base.jie.t) <= Math.abs(base.next.t - c.real) ? [base.jie, c.real - base.jie.t, -1] : [base.next, c.real - base.next.t, 1];
      const close = Math.abs(near[1]) <= 30, sideA = near[2] < 0 ? '뒤' : '앞', sideB = near[2] < 0 ? '앞' : '뒤';
      const lab = [pre.trim(), tl].filter(Boolean).join(' · '), k = kd + 't' + i;
      const info = close ? { name: near[0].name, t: near[0].t, diff: near[1] } : null;
      list.push({ key: k, label: [lab, close ? `${near[0].name} ${sideA}` : ''].filter(Boolean).join(' · '), why: close ? 'term' : tl ? 'clock' : many ? 'calendar' : '', date: D.date, chart: base, near: info, clocks: cs.length });
      const alt = close && chart(c, o, near[2]);
      if (alt) list.push({ key: k + 'x', label: [lab, `${near[0].name} ${sideB}`].filter(Boolean).join(' · '), why: 'term', date: D.date, chart: alt, near: info, alt: true, clocks: cs.length });
    });
  }
  return list.length ? { list, note: gapErr || sd.note } : { list: [], error: gapErr || '계산할 수 없는 날짜임' };
}
/** 출생시각 모름: 하루 전체를 훑어 절입으로 갈리면 둘로 나눔 */
function unknownDay(date, opt) {
  const w0 = wall(...date); let a, z;
  for (let m = 0; m < DAY && a == null; m++) { const c = clockToReal(w0 + m); if (c.length) a = c[0]; }
  for (let m = DAY - 1; m >= 0 && z == null; m--) { const c = clockToReal(w0 + m); if (c.length) z = c[c.length - 1]; }
  const day = gz(dayIdx(w0)), segs = [], ja = jieIndex(a.real), jz = jieIndex(z.real);
  const mk = (s, e, j, part, label, why) => {
    const ym = yearMonth(j), l1 = luckOf(s, j, ym, opt.male), l2 = luckOf(e, j, ym, opt.male);
    const [lo, hi] = l1 && l2 ? (l1.yrs <= l2.yrs ? [l1, l2] : [l2, l1]) : [null, null];
    segs.push({ part, label, why, lo, hi, chart: { ...ym, pillars: [ym.year, ym.month, day, null], methods: null, luck: lo && { ...lo, hi }, jie: JIE[j], next: JIE[j + 1], ipchun: ym.sajuYear >= 1920 ? ipchun(ym.sajuYear) : null, clock: a, male: opt.male, lonMin: 0, eot: 0 } });
  };
  if (ja === jz) { if (ja >= 0) mk(a.real, z.real, ja, 0, '', ''); }
  else { const t = JIE[jz]; if (ja >= 0) mk(a.real, t.t - 1, ja, 0, `${t.name} 앞`, 'term'); mk(t.t, z.real, jz, 1, `${t.name} 뒤`, 'term'); }
  return segs;
}
/** 현재 대운과 연운 */
export function nowReal(d = new Date()) { return d.getTime() / 60000 + 540 - EPOCH * DAY; }
export const yearPillar = y => gz(y - 4);
export const sajuYearNow = r => { const y = parts(r)[0]; return r >= ipchun(y) ? y : y - 1; };
export const luckAt = (luck, t) => { if (!luck) return -1; let k = -1; luck.list.forEach((l, i) => { if (t >= l.t) k = i; }); return k; };
/** 동지부터 하지 전까지 태어났는지(하락이수 특례용) */
export function winterHalf(real) { let w = true; for (let i = 11; i < T.length && T[i] <= real; i += 12) w = i % 24 === 23; return w; }
