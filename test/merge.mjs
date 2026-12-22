import { setField, merge, resolve } from '../src/merge.js'; import assert from 'node:assert';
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
const s = JSON.stringify(A); r = merge(A, cp(A)); assert.equal(JSON.stringify(A), s); console.log('합치기 시험 통과');
