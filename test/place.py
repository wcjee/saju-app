# 출생지 칸: 줄인 이름·정식 이름·옛 이름, 고르지 않고 저장, 여러 곳일 때 알림. 휴대폰과 PC 크기. 사용: place.py 주소
import sys
from playwright.sync_api import sync_playwright
U=sys.argv[1]
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/opt/pw-browsers/chromium-1243/chrome-linux64/chrome')
    for nm,o in [('휴대폰',dict(viewport={'width':360,'height':740},is_mobile=True,has_touch=True)),('PC',dict(viewport={'width':1300,'height':850}))]:
        g=b.new_context(device_scale_factor=2,**o).new_page(); er=[]; g.on('pageerror',lambda e:er.append(str(e))); P=lambda s:g.locator('.page '+s)
        g.goto(U); g.wait_for_selector('.keys')
        for _ in range(2):
            for n in '135790': g.click(f'.keys [data-n="{n}"]')
        g.wait_for_selector('.page')
        def new(q):
            g.evaluate("location.hash='#/people'"); g.wait_for_timeout(150); g.evaluate("location.hash='#/add'"); P('#i-name').wait_for(); P('#i-name').fill('가상'); P('[data-seg="f.sex"][data-v=m]').click(); P('[data-seg="f.cal"][data-v=solar]').click()
            for k,v in dict(y='1970',m='3',d='9',h='7',mi='30',pq=q).items(): P('#i-'+k).fill(v)
        def saved(): P('[data-act=saveperson]').click(); P('.pillars').wait_for(); return g.locator('.page').inner_text()
        for q,w in [('서울특별시 도봉구','서울 도봉구'),('서울 도봉구','서울 도봉구'),('충청도 청원시','충북 청주시'),('청원군 오창면','충북 청주시 청원구'),('부산직할시 해운대구','부산 해운대구'),('인천시 북구 계산동','인천 계양구'),('전라남도 여수시','전남광주 여수시')]:
            new(q); 
            if q=='충청도 청원시': P('#fplace').scroll_into_view_if_needed(); g.screenshot(path=f'/tmp/s/place_{nm}.png')
            t=saved(); assert w in t,(nm,q,t[:200])
        new('인천 남구'); P('[data-act=saveperson]').click(); assert '여럿' in P('.ferr').inner_text(); P('.places button').first.click(); assert P('#i-pq').input_value()=='인천 미추홀구'; assert '인천 미추홀구' in saved()
        new('없는곳'); P('[data-act=saveperson]').click(); assert '찾지 못함' in P('.ferr').inner_text()
        new(''); P('[data-act=saveperson]').click(); assert '출생지를 넣거나' in P('.ferr').inner_text()
        P('[data-chk=noPlace]').click(); assert '출생지 모름' in saved(); assert not er,er; print('통과',nm)
