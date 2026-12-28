import { setField, merge, resolve, purge, lost, bring } from '../src/merge.js'; import assert from 'node:assert';
const mk = () => ({}), set = (s, id, k, v, d) => setField(s[id] ||= { type: 'p', f: {} }, k, v, d, 1), cp = x => structuredClone(x);
let A = mk(), B = mk();
set(A, 'x', 'n', '가', 'a'); let r = merge(B, cp(A)); assert.equal(r.changed, 1);
set(B, 'x', 'n', '나', 'b'); r = merge(A, cp(B)); assert.equal(A.x.f.n.v, '나'); assert.equal(r.conflicts.length, 0);
set(A, 'x', 'n', '다', 'a'); r = merge(B, cp(A)); assert.equal(B.x.f.n.v, '다'); assert.equal(r.conflicts.length, 0); // 번갈아 고침
set(A, 'x', 'n', '라', 'a'); set(B, 'x', 'n', '마', 'b'); set(B, 'x', 'm', '메모', 'b');
r = merge(A, cp(B)); assert.equal(r.conflicts.length, 1); assert.equal(A.x.f.n.v, '라'); assert.equal(A.x.f.m.v, '메모');
resolve(A, r.conflicts[0], true, 'a', 2); assert.equal(A.x.f.n.v, '마'); r = merge(B, cp(A)); assert.equal(r.conflicts.length, 0);
set(A, 'x', '_del', true, 'a'); r = merge(B, cp(A)); assert.equal(B.x.f._del.v, true); assert.equal(r.conflicts.length, 0); // 본 자료의 삭제
A = mk(); B = mk(); set(A, 'y', 'n', '1', 'a'); merge(B, cp(A)); set(A, 'y', '_del', true, 'a'); set(B, 'y', 'n', '2', 'b');
const B0 = cp(B), A0 = cp(A);
r = merge(B, cp(A)); assert.equal(r.conflicts[0].k, '_del'); assert.ok(!B.y.f._del?.v);
resolve(B, r.conflicts[0], false, 'b', 3); r = merge(A, cp(B)); assert.equal(r.conflicts.length, 0); assert.equal(A.y.f._del.v, false); assert.equal(A.y.f.n.v, '2');
A = cp(A0); r = merge(A, cp(B0)); assert.equal(r.conflicts[0].k, '_del'); resolve(A, r.conflicts[0], true, 'a', 3); assert.equal(A.y.f._del.v, false); assert.equal(A.y.f.n.v, '2');
A = cp(A0); r = merge(A, cp(B0)); resolve(A, r.conflicts[0], false, 'a', 3); B = cp(B0); r = merge(B, cp(A)); assert.equal(r.conflicts.length, 0); assert.equal(B.y.f._del.v, true);
// 같은 것을 여러 번 합쳐도 그대로임
const s = JSON.stringify(A); r = merge(A, cp(A)); assert.equal(JSON.stringify(A), s); // 지운 지 오래된 기록 비우기: 변경 횟수는 그대로, 합쳐도 되살아나지 않음
A = mk(); B = mk(); set(A, 'z', 'n', '가', 'a'); set(A, 'w', 'n', '나', 'a'); merge(B, cp(A)); set(A, 'z', '_del', true, 'a'); const Z = cp(B);
assert.equal(purge(A, 0), 0); assert.equal(purge(A, 9), 1); assert.equal(A.z.f.n.v, null); assert.equal(A.w.f.n.v, '나'); assert.equal(purge(A, 9), 0);
r = merge(B, cp(A)); assert.equal(r.conflicts.length, 0); assert.equal(B.z.f._del.v, true); r = merge(A, cp(B)); assert.equal(A.z.f.n.v, null);
// 비운 뒤, 삭제를 모르던 기기에서 고친 것을 남기면 내용이 모두 살아남
B = cp(Z); set(B, 'z', 'm', '고침', 'b'); { const A1 = cp(A), B1 = cp(B); r = merge(A1, cp(B)); assert.equal(r.conflicts[0].k, '_del'); resolve(A1, r.conflicts[0], true, 'a', 4); assert.equal(A1.z.f.n.v, '가'); assert.equal(A1.z.f.m.v, '고침');
  r = merge(B1, cp(A)); resolve(B1, r.conflicts[0], false, 'b', 4); assert.equal(B1.z.f.n.v, '가'); }
// 백업에서 되돌리기: 지운 것과 고친 것이 모두 돌아오고, 다른 기기도 충돌 없이 따름
A = mk(); B = mk(); for (const [k, v] of [['p', '가'], ['q', '나'], ['t', '다']]) set(A, k, 'n', v, 'a'); merge(B, cp(A)); const old = cp(A);
set(A, 'p', '_del', true, 'a'); set(A, 'q', 'n', '잘못', 'a'); merge(B, cp(A)); purge(A, 9); assert.deepEqual(lost(A, old).map(x => [x.id, x.gone]), [['p', true], ['q', false]]);
for (const x of ['p', 'q']) bring(A, x, old[x], 'a', 5); assert.equal(lost(A, old).length, 0); r = merge(B, cp(A)); assert.equal(r.conflicts.length, 0); assert.equal(B.p.f.n.v, '가'); assert.equal(B.p.f._del.v, false); assert.equal(B.q.f.n.v, '나');
{ const N = mk(); bring(N, 'p', old.p, 'n', 5); r = merge(N, cp(old)); assert.equal(r.conflicts.length, 0); assert.equal(N.p.f.n.v, '가'); } // 자료를 모두 지운 기기에서 되살림
console.log('합치기 시험 통과');
