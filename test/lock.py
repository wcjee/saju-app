# 잠금 화면: 두 손으로 빠르게 누르기, 저장소 연결이 끊긴 뒤 열기, 저장소 오류
from playwright.sync_api import sync_playwright
FAST="n=>{const b=[...n].map(c=>document.querySelector(`.keys [data-n=\"${c}\"]`));b.forEach(x=>x.click())}"
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/opt/pw-browsers/chromium-1243/chrome-linux64/chrome'); g=b.new_page(viewport={'width':360,'height':740}); er=[]; g.on('pageerror',lambda e:er.append(str(e)))
    g.add_init_script("const o=IDBFactory.prototype.open;IDBFactory.prototype.open=function(...a){if(window.__fail)throw new Error('시험 오류');const r=o.apply(this,a);r.addEventListener('success',()=>{window.__db=r.result});return r}")
    g.goto('http://127.0.0.1:8090/saju-app/'); g.wait_for_selector('.keys'); g.evaluate(FAST,'135790'); assert '한 번 더' in g.inner_text('#lockt'); g.evaluate(FAST,'135790'); g.wait_for_selector('.page'); print('통과 빠르게 누르기'); print(g.inner_text('.page .rowsbox'))
    g.reload(); g.wait_for_selector('.keys'); g.evaluate('window.__db.close()'); g.evaluate(FAST,'135790'); g.wait_for_selector('.page',timeout=8000); print('통과 연결이 끊긴 뒤 열기')
    g.reload(); g.wait_for_selector('.keys'); g.evaluate('window.__db.close();window.__fail=1'); g.evaluate(FAST,'135790'); g.wait_for_timeout(1500); print('저장소 오류 안내:',g.inner_text('#lockt')); g.evaluate('window.__fail=0'); g.evaluate(FAST,'135790'); g.wait_for_selector('.page',timeout=8000); print('통과 오류 뒤 다시 열기',er)
