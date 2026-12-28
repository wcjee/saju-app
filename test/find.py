# 인물 화면의 이름 찾기를 휴대폰과 PC 크기에서 한글 조합 입력으로 확인. 사용: find.py 주소 [사진 폴더]
import sys
from playwright.sync_api import sync_playwright
U=sys.argv[1]; S=sys.argv[2] if len(sys.argv)>2 else None
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/opt/pw-browsers/chromium-1243/chrome-linux64/chrome')
    for nm,o in {'휴대폰':dict(viewport={'width':360,'height':740},is_mobile=True,has_touch=True,device_scale_factor=2),'PC':dict(viewport={'width':1300,'height':850},device_scale_factor=2)}.items():
        c=b.new_context(**o); g=c.new_page(); d=c.new_cdp_session(g); er=[]; g.on('pageerror',lambda e:er.append(str(e))); P=lambda s:g.locator('.page '+s); L=lambda s:g.locator(('.page ' if nm=='휴대폰' else '.side ')+s)
        def shot(t):
            if S: g.screenshot(path=f'{S}/{nm}_{t}.png')
        def go(h): g.evaluate(f"location.hash='{h}'"); g.wait_for_timeout(150)
        def names(): return L('.rowsbox .person b').all_inner_texts()
        def comp(t): d.send('Input.imeSetComposition',{'text':t,'selectionStart':len(t),'selectionEnd':len(t)}); g.wait_for_timeout(40)
        def press(s): s.tap() if nm=='휴대폰' else s.click()
        g.goto(U); g.wait_for_selector('.keys')
        for _ in range(2):
            for n in '135790': g.click(f'.keys [data-n="{n}"]')
        g.wait_for_selector('.page'); assert '아직 저장한 사람이 없음' in L('.rowsbox').inner_text()
        for name,rel in [('김가상','친구'),('김가온','직장'),('박예시','가족')]:
            go('#/add'); P('#i-name').fill(name); P(f'[data-seg="f.rel"][data-v={rel}]').click(); P('[data-seg="f.sex"][data-v=f]').click(); P('[data-seg="f.cal"][data-v=solar]').click()
            for k,v in dict(y='1980',m='9',d='20',h='10',mi='5').items(): P('#i-'+k).fill(v)
            P('#i-pq').fill('강릉'); P('.places button').first.click(); P('[data-act=saveperson]').click(); g.wait_for_selector('.page .pillars')
        go('#/people'); assert names()==[] and '박예시' not in g.inner_text('#app'); assert L('a[aria-label="인물 추가"]').inner_text()=='추가'; shot('1_처음') # 이름을 넣기 전에는 아무도 안 보임
        q=L('[data-in=q]'); a=L('a[aria-label="인물 추가"]').bounding_box(); assert q.bounding_box()['y']>=a['y']+a['height']-1; press(q); seen=[]
        for t in ['ㄱ','기','김']: comp(t); seen.append(names()); assert names()==['김가상','김가온'],(t,names())
        shot('2_한글자'); d.send('Input.insertText',{'text':'김'}); comp('ㄱ'); assert len(names())==2; comp('가'); assert len(names())==2; comp('갓'); assert names()==['김가상']; comp('가'); d.send('Input.insertText',{'text':'가'}); comp('사'); assert names()==['김가상']; comp('상'); assert names()==['김가상']; shot('3_이름')
        press(L('.rowsbox .person').first); g.wait_for_selector('.page .pillars'); assert '김가상' in P('.head').inner_text(); shot('4_인물') # 조합이 끝나지 않은 채 눌러도 열림
        go('#/people'); assert L('[data-in=q]').input_value()=='' and names()==[]
        L('[data-in=q]').fill('없는이름'); assert '찾는 사람이 없음' in L('.rowsbox').inner_text(); L('[data-in=q]').fill('박'); assert names()==['박예시']; L('[data-in=q]').fill(''); assert names()==[]
        assert g.evaluate('document.documentElement.scrollWidth-innerWidth')<=0 and not er,er; print('통과 이름 찾기',nm)
