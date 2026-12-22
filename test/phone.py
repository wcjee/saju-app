# 휴대폰 크기, 터치, 한글 조합 입력으로 등록 끝까지. 사용: phone.py 주소
import sys
from playwright.sync_api import sync_playwright
U=sys.argv[1]
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/opt/pw-browsers/chromium-1243/chrome-linux64/chrome'); c=b.new_context(viewport={'width':360,'height':640},is_mobile=True,has_touch=True,device_scale_factor=2); g=c.new_page(); er=[]; g.on('pageerror',lambda e:er.append(str(e)))
    d=c.new_cdp_session(g); P=lambda s:g.locator('.page '+s)
    def ime(sel,t): # 마지막 글자는 조합이 끝나지 않은 상태로 둠
        P(sel).tap()
        for i,ch in enumerate(t):
            d.send('Input.imeSetComposition',{'text':ch,'selectionStart':1,'selectionEnd':1})
            if i<len(t)-1: d.send('Input.insertText',{'text':ch})
    def num(sel,t): P(sel).tap(); g.keyboard.type(t)
    g.goto(U); g.wait_for_selector('.keys')
    for _ in range(2):
        for n in '135790': g.tap(f'.keys [data-n="{n}"]')
    g.wait_for_selector('.page'); P('a[aria-label="인물 추가"]').tap(); P('#i-name').wait_for()
    g.evaluate("window.__ev=[];for(const t of['compositionend','input','mousedown','click'])document.addEventListener(t,e=>__ev.push(t+':'+(e.target.id||e.target.tagName)),true)")
    ime('#i-name','가상인물'); P('[data-seg="f.sex"][data-v=f]').tap(); P('[data-seg="f.cal"][data-v=solar]').tap(); num('#i-y','1970'); num('#i-m','3'); num('#i-d','9'); num('#i-h','7'); num('#i-mi','30')
    ime('#i-pq','강릉'); g.evaluate('__ev.length=0'); print('목록',P('.places button').all_inner_texts()); P('.places button').first.tap(); g.wait_for_timeout(200); print('순서',g.evaluate('__ev')); print('출생지 칸:',P('#i-pq').input_value(),'/ 목록 남음:',P('.places').count())
    ime('#i-memo','메모'); P('[data-act=saveperson]').tap(); g.wait_for_timeout(500); print('저장됨' if P('.pillars').count() else '저장 안 됨: '+' | '.join(P('.err').all_inner_texts()), er)
