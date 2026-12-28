// 손금 선 읽기: 바르게 세운 손바닥 그림(왼손 자리, 320×380)에서 어두운 골을 찾고, 손바닥에서 흔한 선의 모양(본)에 맞추어 감정선·두뇌선·생명선·운명선을 따라감. 좌표는 640×760 기준.
// 기기 안에서 계산하며 밖으로 보내는 것이 없음. 본은 공개된 손바닥 사진에 눈으로 그은 선의 좌표이며 사진이나 개인 정보는 들어 있지 않음.
import { SHAPES } from './palmshapes.js';
export const W = 320, H = 380;
/** 손목, 검지 뿌리, 중지 뿌리, 약지 뿌리, 새끼 뿌리(손의 점 0·5·9·13·17)가 놓이는 자리 */
export const BASE = [[330, 680], [210, 250], [290, 235], [372, 255], [450, 300]];
const NA = 12, dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);

// ---------- 어두운 골 ----------
function box(s, r) {
  const o = new Float32Array(s.length), t = new Float32Array(s.length), n = 2 * r + 1, X = x => Math.min(W - 1, Math.max(0, x)), Y = y => Math.min(H - 1, Math.max(0, y)) * W;
  for (let y = 0; y < H; y++) { let a = 0, i = y * W; for (let x = -r; x <= r; x++) a += s[i + X(x)]; for (let x = 0; x < W; x++) { t[i + x] = a / n; a += s[i + X(x + r + 1)] - s[i + X(x - r)]; } }
  for (let x = 0; x < W; x++) { let a = 0; for (let y = -r; y <= r; y++) a += t[Y(y) + x]; for (let y = 0; y < H; y++) { o[y * W + x] = a / n; a += t[Y(y + r + 1) + x] - t[Y(y - r) + x]; } }
  return o;
}
const blur = (s, g) => { const r = Math.max(1, Math.round((Math.sqrt(4 * g * g + 1) - 1) / 2)); return box(box(box(s, r), r), r); };
/** 방향 12가지마다 그 방향으로 뻗은 어두운 골의 세기. 밝기와 피부색이 달라도 견줄 수 있게 둘레의 변화로 나눔 */
export function ridge(px) {
  const g = new Float32Array(W * H); for (let i = 0; i < g.length; i++) g[i] = Math.log(8 + .25 * px[i * 4] + .6 * px[i * 4 + 1] + .15 * px[i * 4 + 2]);
  const m = blur(g, 8), v = blur(g.map((x, i) => Math.min((x - m[i]) ** 2, .02)), 14), out = Array.from({ length: NA }, () => new Float32Array(W * H)), dir = out.map((_, a) => [Math.cos(a * Math.PI / NA), Math.sin(a * Math.PI / NA)]);
  for (const sg of [1.1, 1.8]) {
    const b = blur(g, sg), k = sg * sg;
    for (let y = 2; y < H - 2; y++) for (let x = 2; x < W - 2; x++) {
      const i = y * W + x, xx = (b[i + 1] + b[i - 1] - 2 * b[i]) * k, yy = (b[i + W] + b[i - W] - 2 * b[i]) * k, xy = (b[i + W + 1] + b[i - W - 1] - b[i + W - 1] - b[i - W + 1]) / 4 * k, n = Math.sqrt(v[i]) + .012;
      for (let a = 0; a < NA; a++) { const [c, s] = dir[a], p = xx * s * s + yy * c * c - 2 * xy * s * c, l = xx * c * c + yy * s * s + 2 * xy * s * c, r = (p - Math.abs(l)) / n; if (r > out[a][i]) out[a][i] = r; }
    }
  }
  return out.map((o, a) => { // 선 방향으로 이어 붙여 점과 잔주름을 누름
    const z = new Float32Array(o.length), D = []; for (let k = -5; k <= 5; k++) D.push(Math.round(k * dir[a][1]) * W + Math.round(k * dir[a][0]));
    for (let i = 6 * W; i < o.length - 6 * W; i++) { let q = 0; for (const e of D) q += Math.min(o[i + e], .8); z[i] = q / D.length; } return z;
  });
}
const at = (R, x, y, t) => { if (x < 12 || y < 12 || x >= 628 || y >= 748) return 0; const a = ((Math.round(t / Math.PI * NA) % NA) + NA) % NA; return R[a][(Math.round(y) >> 1) * W + (Math.round(x) >> 1)]; };

// ---------- 본에 맞추기 ----------
/** 점 몇 개를 부드럽게 이어 8화소 간격으로 나눔 */
export function smooth(P, step = 8) {
  const Q = [], o = []; let l = 0, n = 0;
  for (let i = 0; i < P.length - 1; i++) { const a = P[Math.max(0, i - 1)], b = P[i], d = P[i + 1], e = P[Math.min(P.length - 1, i + 2)]; for (let j = 0; j < 25; j++) { const t = j / 25; Q.push([0, 1].map(k => .5 * (2 * b[k] + (d[k] - a[k]) * t + (2 * a[k] - 5 * b[k] + 4 * d[k] - e[k]) * t * t + (3 * b[k] - a[k] - 3 * d[k] + e[k]) * t ** 3))); } }
  Q.push(P.at(-1)); for (let i = 0; i < Q.length; i++) { if (i) l += dist(Q[i], Q[i - 1]); if (l >= n) { o.push(Q[i]); n += step; } } return o;
}
const BAND = 30, DQ = 2, M = BAND / DQ * 2 + 1, MID = (M - 1) / 2, TURN = [-3, -2, -1, 0, 1, 2, 3].map(e => Math.atan2(-e * DQ, 8));
/** 본의 좌우 30화소 안에서 골을 가장 잘 따라가는 길(동적 계획법) */
function fit(R, S, pull = .1) {
  const N = S.length, back = [], pts = []; let prev = null;
  for (let i = 0; i < N; i++) {
    const a = S[Math.max(0, i - 2)], b = S[Math.min(N - 1, i + 2)], h = dist(a, b) || 1, nx = -(b[1] - a[1]) / h, ny = (b[0] - a[0]) / h, th = Math.atan2(b[1] - a[1], b[0] - a[0]), row = new Float32Array(M), br = new Int8Array(M), pp = [];
    for (let j = 0; j < M; j++) {
      const f = (j - MID) * DQ, x = Math.round(S[i][0] + nx * f), y = Math.round(S[i][1] + ny * f); let best = -1e9, bj = 0; pp.push([x, y]);
      if (!i) best = Math.min(at(R, x, y, th), .6);
      else for (let e = -3; e <= 3; e++) { const k = j + e; if (k < 0 || k >= M) continue; const s = prev[k] + Math.min(at(R, x, y, th + TURN[e + 3]), .6) - .025 * Math.abs(e); if (s > best) { best = s; bj = e; } }
      row[j] = best - pull * (f / BAND) ** 2; br[j] = bj;
    }
    prev = row; back.push(br); pts.push(pp);
  }
  let j = 0; for (let k = 1; k < M; k++) if (prev[k] > prev[j]) j = k;
  const s = prev[j] / N, path = new Array(N); for (let i = N - 1; i >= 0; i--) { path[i] = pts[i][j]; if (i) j += back[i][j]; } return { s, path };
}
/** P 가운데 Q에서 r 안에 있는 몫 */
export const near = (P, Q, r = 14) => { let n = 0; for (const p of P) for (const q of Q) if ((p[0] - q[0]) ** 2 + (p[1] - q[1]) ** 2 < r * r) { n++; break; } return n / P.length; };
function best(R, list, keep, dy = [-25, 0, 25]) {
  const c = []; for (const T of list) { const S = smooth(T); for (const d of dy) { const f = fit(R, S.map(p => [p[0], p[1] + d])); f.v = f.s + .0012 * Math.min(S.length, 45); c.push(f); } }
  c.sort((a, b) => b.v - a.v); const z = []; for (const f of c) { if (z.length >= keep) break; if (!z.some(g => near(f.path, g.path, 8) > .9 && near(g.path, f.path, 8) > .9)) z.push(f); } return z;
}
/** 끝에서 골이 이어지는 만큼 더 따라감 */
function follow(R, P, max, min = .3) {
  const o = P.slice(), b = o[Math.max(0, o.length - 6)]; let [x, y] = o.at(-1), th = Math.atan2(y - b[1], x - b[0]);
  for (let n = 0; n < max; n++) { let B = null; for (let e = -3; e <= 3; e++) { const t = th + e * .13; let s = 0; for (let k = 6; k <= 24; k += 6) s += Math.min(.8, at(R, x + Math.cos(t) * k, y + Math.sin(t) * k, t)) / 4; s -= Math.abs(e) * .012; if (!B || s > B.s) B = { s, t }; } if (B.s < min) break; th = B.t; x += Math.cos(th) * 8; y += Math.sin(th) * 8; o.push([x, y]); }
  return o;
}
/** 골이 없는 끝을 잘라냄 */
function trim(R, P) { const n = P.length, v = P.map((p, i) => { const a = P[Math.max(0, i - 1)], b = P[Math.min(n - 1, i + 1)]; return Math.min(.8, at(R, p[0], p[1], Math.atan2(b[1] - a[1], b[0] - a[0]))); }); let e = n; while (e > n * .6 && (v[e - 1] + v[e - 2] + v[e - 3]) / 3 < .12) e--; return P.slice(0, e); }
const grow = (R, P, back) => follow(R, trim(R, follow(R, trim(R, P), 16).reverse()), back).reverse();
/** P 가운데 같은 자리(axis)에서 Q가 밀려나 있는 몫 */
const cross = (P, Q, axis, r, f) => P.filter(p => { let q = Q[0]; for (const z of Q) if (Math.abs(z[axis] - p[axis]) < Math.abs(q[axis] - p[axis])) q = z; return Math.abs(q[axis] - p[axis]) < r && f(p, q); }).length / P.length;

/** 네 선을 찾음. 세기 s가 낮으면 믿을 수 없음. 세 선은 서로 겹치거나 엇갈리지 않게 함께 고름 */
export function trace(px, T = SHAPES, keep = 12) {
  const R = ridge(px), c = { heart: best(R, T.H, keep), head: best(R, T.D, keep), life: best(R, T.L, keep) }; let b = null;
  const HD = c.heart.map(h => c.head.map(e => near(e.path, h.path) + near(h.path, e.path) + cross(e.path, h.path, 0, 12, (p, q) => q[1] > p[1] + 6))), HL = c.heart.map(h => c.life.map(l => near(l.path, h.path)));
  const DL = c.head.map(e => c.life.map(l => .48 * (near(l.path.slice(12), e.path) + near(e.path.slice(e.path.length >> 1), l.path) + cross(e.path, l.path, 1, 10, (p, q) => q[0] > p[0] + 8)) + .06 * Math.min(80, dist(l.path[0], e.path[0])) / 80 + (l.path.at(-1)[1] < e.path.at(-1)[1] ? .1 : 0)));
  c.heart.forEach((h, i) => c.head.forEach((e, j) => c.life.forEach((l, k) => { const v = h.v + e.v + l.v - .48 * (HD[i][j] + HL[i][k]) - DL[j][k]; if (!b || v > b.v) b = { v, heart: h, head: e, life: l }; })));
  const o = { R }; for (const [k, n] of [['heart', 4], ['head', 6], ['life', 5]]) o[k] = { s: b[k].s, path: grow(R, b[k].path, n) };
  const f = best(R, T.F, 8, [-30, 0, 30]).filter(x => near(x.path, o.life.path, 12) < .35 && near(x.path, o.head.path, 12) < .35)[0]; o.fate = f ? { s: f.s, path: grow(R, f.path, 10) } : { s: 0, path: [] };
  return o;
}

/** 사람이 손가락으로 그은 길 P를 가까운 골에 붙임. 멀리 벗어나지 않게 세게 당김. 방향은 trace와 같게 맞춤 */
export function redraw(R, k, P) {
  const a = P[0], b = P.at(-1), back = { heart: a[0] < b[0], head: a[0] > b[0], life: a[1] > b[1], fate: a[1] < b[1] }[k]; if (back) P = P.slice().reverse();
  const Q = [P[0]]; for (const p of P) if (dist(p, Q.at(-1)) > 24) Q.push(p); if (dist(P.at(-1), Q.at(-1)) > 4) Q.push(P.at(-1)); // 손 떨림을 누름
  const S = smooth(Q); return S.length < 9 ? null : { s: 1, path: fit(R, S, 3).path, drawn: true };
}

// ---------- 모양 읽기 ----------
/** 세 선은 이 세기를 넘을 때만 읽음. 공개 사진 시험에서 정함(손금기준서) */
export const MIN = { heart: .3, head: .36, life: .36, fate: .38 };
/** 찾은 선에서 고를 모양을 정함. 못 읽은 것은 넣지 않고, 경계에 가까운 것은 close에 넣어 눈으로 확인하게 함 */
export function shape(o) {
  const ok = k => o[k].s >= MIN[k] && o[k].path.length > 8, s = {}, close = [], m = {}, put = (k, v, cuts, names) => { m[k] = v; s[k] = names[cuts.filter(c => v >= c).length]; if (cuts.some((c, i) => Math.abs(v - c) < put.gap[k])) close.push(k); };
  put.gap = { heart: 10, start: 5, slope: 4, life: 15 };
  const h = o.heart.path, e = o.head.path, l = o.life.path, H1 = ok('heart'), L1 = ok('life'), E1 = ok('head') && (o.head.drawn || !(L1 && near(e, l) > .7));
  if (H1) put('heart', h.at(-1)[0], [232, 272], ['index', 'gap', 'middle']);
  if (H1 && E1 && near(e, h) < .35) s.one = 'two';
  if (E1) { const a = e[0], b = e.at(-1); put('slope', Math.atan2(b[1] - a[1], b[0] - a[0]) * 180 / Math.PI, [16, 44], ['flat', 'gentle', 'steep']); }
  if (E1 && L1) put('start', Math.min(...l.slice(0, 6).map(p => Math.min(...e.map(q => dist(p, q))))), [15, 42], ['join', 'near', 'far']);
  if (L1) put('life', l[0][1], [265, 385], ['high', 'mid', 'low']);
  if (o.fate.drawn) s.fate = L1 && near([o.fate.path[0]], l, 30) ? 'life' : 'wrist';
  else if (o.fate.s >= .2 && L1 && E1 && H1) { // 다른 선과 겹치지 않는 부분만 길게 남을 때
    let run = [], b = []; for (const p of o.fate.path) { const own = p[1] > 340 && p[1] < 670 && [h, e, l].every(q => near([p], q, 14) === 0); if (own) run.push(p); else if (run.length && near([p], e, 14)) continue; else { if (run.length > b.length) b = run; run = []; } }
    if (run.length > b.length) b = run; m.fate = b.length * 8;
    if (b.length >= 14 && o.fate.s >= MIN.fate) { const lo = o.fate.path.reduce((a, p) => p[1] > a[1] ? p : a), q = b.reduce((a, p) => p[1] > a[1] ? p : a); if (near([q], l, 30)) s.fate = 'life'; else if (lo[1] > 560) s.fate = 'wrist'; m.own = b; }
  }
  return { s, close, m, ok: { heart: H1, head: E1, life: L1, fate: !!s.fate } };
}
