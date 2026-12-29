// 한자 음 달기: 괘 이름 64개, 구절에 따라 달라지는 음, 두음, 이미 음이 적힌 곳, 줄을 나눈 뒤의 순서
import fs from 'node:fs'; import assert from 'node:assert'; import { marks, find, isHan } from '../src/eum.js';
const rd = t => { const m = marks(t); let k = 0; return [...t].map(c => isHan(c) ? m[k++] || '☒' : c).join(''); };
const YI = JSON.parse(fs.readFileSync(new URL('../data/yi.json', import.meta.url))), old = { 履: '이', 離: '이', 旅: '여' };
for (const h of YI) { assert.equal(rd(h[1]), old[h[1]] || h[2]); for (const q of h[3]) assert(!rd(q).includes('☒'), q); }
for (const [z, k] of Object.entries({ '利見大人': '이견대인', '用說桎梏': '용탈질곡', '不節若': '부절약', '臀无膚, 其行次且': '둔무부, 기행자저', '王用亨于岐山': '왕용향우기산', '王假有廟': '왕격유묘', '師出以律, 否臧凶': '사출이률, 부장흉', '先否後喜': '선비후희', '小人否': '소인부', '日中見沫': '일중견매', '笑言啞啞': '소언액액', '天機流動 可以觀智': '천기유동 가이관지', '대운 戊寅 정인': '대운 무인 정인', '일간 辛 신약': '일간 신 신약' })) assert.equal(rd(z), k);
for (const t of ['경인(庚寅)', '정축 丁丑', '甲子(갑자)', '없음']) assert.equal(find(t).length, 0, t);
assert.equal(find('震', '', '진괘').length, 0); assert.equal(find('離', '', '리괘').length, 0); assert.equal(marks('甲子(갑자) 乙丑').join(), ',,을,축');
for (const f of fs.readdirSync(new URL('../src/', import.meta.url)).filter(f => /js$/.test(f) && !/^(eum|pdfdoc)/.test(f))) for (const m of fs.readFileSync(new URL('../src/' + f, import.meta.url), 'utf8').matchAll(/\p{Script=Han}+/gu)) assert(!rd(m[0]).includes('☒'), f + m[0]);
console.log('한자 음 시험 통과');
