// 인물 편집: 한글 조합이 끝나지 않은 채 저장을 눌러도 한 번에 저장되는지 휴대폰과 PC 크기에서 확인. 사용: node test/save.cjs 주소
const { chromium } = require('playwright'), U = process.argv[2];
async function run(b, mob) {
  const c = await b.newContext(mob ? { viewport: { width: 360, height: 640 }, isMobile: true, hasTouch: true } : { viewport: { width: 1300, height: 850 } }), g = await c.newPage(), er = [], nm = mob ? '휴대폰' : 'PC'; g.setDefaultTimeout(8000); g.on('pageerror', e => er.push(String(e)));
  const d = await c.newCDPSession(g), P = s => g.locator('.page ' + s), no = [];
  const press = async s => { const B = P(s).first(); await B.evaluate(e => e.scrollIntoView({ block: 'center' })); await g.waitForTimeout(150); const q = await B.boundingBox(), x = q.x + q.width / 2, y = q.y + q.height / 2; if (mob) return g.touchscreen.tap(x, y); await g.mouse.move(x, y); await g.mouse.down(); await g.waitForTimeout(80); await g.mouse.up(); };
  const ime = async (s, t) => { await press(s); await g.keyboard.press('Control+A'); for (let i = 0; i < t.length; i++) { await d.send('Input.imeSetComposition', { text: t[i], selectionStart: 1, selectionEnd: 1 }); if (i < t.length - 1) await d.send('Input.insertText', { text: t[i] }); } };
  const num = async (s, t) => { await press(s); await g.keyboard.press('Control+A'); await g.keyboard.press('Backspace'); if (t) await g.keyboard.type(t); };
  const SAVE = '[data-act=saveperson]', EDIT = 'a[aria-label="고치기"]', done = () => P('.pillars').waitFor({ timeout: 2500 }).then(() => true, () => false);
  await g.goto(U); await g.waitForSelector('.keys'); for (let k = 0; k < 2; k++) { await g.keyboard.type('135790'); await g.waitForTimeout(500); } await g.waitForSelector('.page');
  // 값이 실제로 남았는지 편집 화면을 다시 열어 봄
  const check = async (what, want) => { if (!await done()) { no.push(what + ': 저장 안 됨'); await g.evaluate("location.hash=location.hash.replace('edit','p')+'/chart'"); return; } await P(EDIT).first().click(); await P('#i-name').waitFor(); for (const [s, v] of Object.entries(want)) { const x = await P(s).inputValue(); if (x !== v) no.push(`${what}: ${s} ${x}`); } };
  await g.evaluate("location.hash='#/add'"); await P('#i-name').waitFor(); await press('[data-seg="f.sex"][data-v=f]'); await press('[data-seg="f.cal"][data-v=solar]');
  for (const [k, v] of Object.entries({ y: '1970', m: '3', d: '9', h: '7', mi: '30', pq: '강릉' })) await P('#i-' + k).fill(v);
  await ime('#i-name', '가상인물'); await press(SAVE); await check('추가', { '#i-name': '가상인물' });
  await ime('#i-name', '가상사람'); await press(SAVE); await check('이름', { '#i-name': '가상사람' });
  await ime('#i-memo', '메모'); await press(SAVE); await check('메모', { '#i-memo': '메모' });
  await ime('#i-pq', '속초'); await press(SAVE); await check('출생지', { '#i-pq': '강원 속초시' });
  await ime('#i-pq', '강릉'); await press('.places button'); await press(SAVE); await check('출생지 목록', { '#i-pq': '강원 강릉시' });
  await ime('#i-name', '가상친구'); await press('[data-seg="f.rel"][data-v="동호회"]'); await press('[data-want]'); await press(SAVE); await check('이름·관계·운세', { '#i-name': '가상친구' }); if (await P('[data-seg="f.rel"][data-v="동호회"]').getAttribute('aria-pressed') !== 'true') no.push('관계가 남지 않음');
  await num('#i-h', ''); await ime('#i-pq', '속초'); await press(SAVE); if (await P('.ferr').count() !== 1) no.push('빈 시각 안내가 없음'); await num('#i-h', '9'); await press(SAVE); await check('안내 뒤', { '#i-h': '9', '#i-pq': '강원 속초시' });
  await ime('#i-name', '가상모임'); await press('.back'); if (!await done()) no.push('뒤로 단추가 안 됨');
  console.log(nm, no.length || er.length ? '실패' : '통과', no, er); if (no.length || er.length) process.exitCode = 1; await c.close();
}
(async () => { const b = await chromium.launch(); await Promise.all([run(b, false), run(b, true)]).catch(e => { console.error(e); process.exitCode = 1; }); await b.close(); })();
