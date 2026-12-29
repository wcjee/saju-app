# 타로: 질문 확인, 카드 고르기, 다섯 가지 펼침, 물음에 잇는 말, 한 장 더, 풀이, 기록, 인터넷 없이 그림이 나오는지를 휴대폰과 PC 크기에서 봄. 사용: tarot.py 주소 [사진 폴더]
import sys
from playwright.sync_api import sync_playwright
U=sys.argv[1]; S=sys.argv[2] if len(sys.argv)>2 else None
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/opt/pw-browsers/chromium-1243/chrome-linux64/chrome')
    for nm,o in {'휴대폰':dict(viewport={'width':360,'height':740},is_mobile=True,has_touch=True,device_scale_factor=2),'PC':dict(viewport={'width':1300,'height':850},device_scale_factor=2)}.items():
        x=b.new_context(**o); g=x.new_page(); er=[]; g.on('pageerror',lambda e:er.append(str(e))); g.on('console',lambda m:er.append(m.text) if m.type=='error' else None); P=lambda s:g.locator('.page '+s); g.on('dialog',lambda d:d.accept())
        def shot(t,full=True):
            w=g.evaluate("[...document.querySelectorAll('.page *')].filter(e=>e.scrollWidth>e.clientWidth+1&&e.clientWidth&&getComputedStyle(e).display!='inline'&&!e.closest('.deck')).map(e=>e.className+':'+e.innerText.slice(0,20))")
            assert g.evaluate("document.documentElement.scrollWidth<=innerWidth") and not w,(t,w); assert not er,er
            if S:
                g.wait_for_timeout(1200); h=g.evaluate("document.querySelector('.page').scrollHeight"); s=g.viewport_size
                if full: g.set_viewport_size({'width':s['width'],'height':min(h,5200)})
                g.screenshot(path=f'{S}/{nm}_{t}.png'); g.set_viewport_size(s)
        g.goto(U); g.wait_for_selector('.keys')
        for _ in range(2):
            for n in '135790': g.click(f'.keys [data-n="{n}"]')
        g.wait_for_selector('.page')
        g.locator('nav.foot:visible a:has-text("타로")').first.click(); P('[data-seg=yitab][data-v=tarot]').click(); g.wait_for_timeout(200); assert g.url.endswith('#/tarot')
        go=P('[data-act=tshuffle]'); toast=lambda:g.locator('#toast').inner_text()
        go.click(); assert '질문을 먼저' in toast()
        P('#tq').fill('이 주식의 수익이 날까'); assert '알 수 없음' in P('#tsame').inner_text(); shot('막는질문'); go.click(); assert '판단하지 않는' in toast() and g.url.endswith('#/tarot')
        P('#tsame [data-act=qswap]').first.click(); assert '놓치기 쉬운' in P('#tq').input_value() and P('#tsame [data-act=qswap]').count()==0 # 권하는 질문으로 바꿈
        P('#tq').fill('죽고 싶다'); assert '109' in P('#tsame').inner_text() and P('#tsame [data-act=qswap]').count()==0; go.click(); g.wait_for_timeout(100); assert g.url.endswith('#/tarot')
        P('#tq').fill('너무 힘들다 어떻게 쉴까'); assert '109' in P('#tsame').inner_text()
        P('#tq').fill('둘 중 어느 쪽이 나을까'); assert P('[data-seg=tkind][aria-pressed=true]').inner_text()=='고르기'
        P('[data-tsp=two]').check(); P('#ta').fill('주식 사기'); assert '견주지 않음' in P('#tab').inner_text(); go.click(); g.wait_for_timeout(100); assert g.url.endswith('#/tarot'); P('#ta').fill('')
        Q='이번 일을 어떤 마음으로 대하면 좋을까'
        P('#tq').fill(Q); shot('질문')
        def start(sp,q,field=None):
            P('#tq').fill(q); P(f'[data-tsp={sp}]').check()
            if field: P(f'[data-seg=tfield][data-v="{field}"]').click()
        start('three',Q,'일·배움'); go.click(); g.wait_for_timeout(200); assert P('.deck button').count()==78
        for i in (5,30,60): P('.deck button').nth(i).click(position={'x':8,'y':40})
        assert P('.deck [aria-pressed=true]').count()==3; P('.deck button').nth(70).click(position={'x':8,'y':40}); assert '다 골랐음' in toast() and P('.deck [aria-pressed=true]').count()==3
        P('.deck button').nth(30).click(position={'x':8,'y':50}); assert P('.deck [aria-pressed=true]').count()==2 and P('[data-act=topen]').count()==0; P('.deck button').nth(31).click(position={'x':8,'y':40}); shot('고르기',False)
        P('[data-act=topen]').click(); g.wait_for_selector('.page .lay'); assert P('.tcard').count()==3; g.wait_for_timeout(500)
        def imgs(): g.wait_for_timeout(500); a=g.evaluate("[...document.querySelectorAll('.page .tc img')].map(e=>e.naturalWidth)"); assert a and all(a),a
        def apart(n): # 펼친 카드가 서로 겹치지 않는지
            g.wait_for_timeout(2200); B=[e.bounding_box() for e in P('.lay button').all()]; assert len(B)==n and all(a['x']+a['width']<=c['x']+1 or c['x']+c['width']<=a['x']+1 or a['y']+a['height']<=c['y']+1 or c['y']+c['height']<=a['y']+1 for i,a in enumerate(B) for c in B[i+1:]),B
        imgs(); apart(3); shot('세장'); t1=P('.lay').inner_text(); u=g.url
        P('.lay button').nth(2).click(); g.wait_for_timeout(900); assert -5<P('[data-t="2"]').bounding_box()['y']<400
        assert '물음에 이어 보면' in P('.body').inner_text() and '이어 가기' in P('.body').inner_text(); P('#tmemo').fill('생각보다 편안했음'); g.evaluate("dispatchEvent(new HashChangeEvent('hashchange'))"); assert P('#tmemo').input_value()=='생각보다 편안했음'; g.wait_for_timeout(1000) # 저장 전에 화면이 다시 그려져도 글이 남음
        g.evaluate("location.hash='#/tarot'"); g.wait_for_timeout(200); assert P('.person').count()==0; P('[data-act=past]').click(); assert '되돌아본 글' in P('.person').first.inner_text()
        P('#tq').fill(Q+'?'); assert '같은 질문의 기록 1건' in P('#tsame').inner_text(); P('#tsame a').click(); g.wait_for_timeout(200); assert P('.lay').inner_text()==t1 and P('#tmemo').input_value()=='생각보다 편안했음' # 다시 열어도 같은 카드
        for d in P('details').all(): d.evaluate('e=>e.open=true')
        P('#tmorebox [data-act=tmore]').nth(1).click(); g.wait_for_timeout(200); assert P('.deck button').count()==75; P('.deck button').nth(9).click(position={'x':8,'y':40}); P('[data-act=topen]').click(); g.wait_for_selector('.page #tmore'); g.wait_for_timeout(300); assert g.url==u and P('.lay').inner_text()==t1 and P('#tmorebox').count()==0 and '지금의 모습' in P('#tmore').inner_text(); shot('한장더')
        for sp,n in (('two',5),('rel',5),('ten',10)):
            g.evaluate("location.hash='#/tarot'"); g.wait_for_timeout(200); start(sp,{'two':'남는 것과 옮기는 것, 각각 무엇을 살필까','rel':'친구와 어떻게 화해할까','ten':'올해 하던 일을 어떻게 이어 갈까'}[sp])
            if sp=='two': P('#ta').fill('남기'); P('#tb').fill('옮기기')
            go.click(); g.wait_for_timeout(150); P('[data-act=tauto]').click(); assert P('.deck [aria-pressed=true]').count()==n; P('[data-act=topen]').click(); g.wait_for_selector('.page .lay'); assert P('.tcard').count()==n; imgs(); apart(n)
            if sp=='two': assert '첫째 길(남기)의 모습' in P('.body').inner_text()
            shot(X:={'two':'두갈래','rel':'두사람','ten':'열장'}[sp])
            for d in P('details').all(): d.evaluate('e=>e.open=true')
            if sp=='rel': assert '속마음은 카드로 알 수 없' in P('.body').inner_text() and '나와 상대' in P('.body').inner_text()
            S0=S; S=None; shot('펼침'); S=S0
        g.evaluate("location.hash='#/tarot'"); g.wait_for_timeout(200); P('#tq').fill('적다 만 물음'); P('[data-act=tdaily]').click(); g.wait_for_timeout(150); P('.deck button').nth(3).click(position={'x':8,'y':40}); P('[data-act=topen]').click(); g.wait_for_selector('.page .lay'); assert all(k in P('.tcard').inner_text() for k in ('일·배움','사람 사이','살림·돈')); shot('오늘의카드')
        g.evaluate("location.hash='#/tarot'"); g.wait_for_timeout(200); assert P('#tq').input_value()=='적다 만 물음'; assert '오늘은' in P('.link').first.inner_text() and P('[data-act=tdaily]').count()==0 and P('.person').count()==5
        P('[data-in="t.find"]').fill('화해'); assert P('.person').count()==1; P('[data-in="t.find"]').fill(''); P('[data-tblank]').check(); assert P('.person').count()==4; P('[data-tblank]').uncheck(); P('[data-seg=tff][data-v="일·배움"]').click(); assert P('.person').count()==1; P('[data-seg=tff][data-v=전체]').click()
        # 쓰지 않음을 고르면 거꾸로 나온 카드가 없음
        start('ten','다른 물음'); P('[data-seg=trv][data-v="0"]').click(); go.click(); g.wait_for_timeout(100); P('[data-act=tauto]').click(); P('[data-act=topen]').click(); g.wait_for_selector('.page .lay'); assert P('.tc.rv').count()==0
        P('[data-act=tdel]').click(); g.wait_for_timeout(300); assert P('.person').count()==5
        # 인터넷 없이
        g.wait_for_function("caches.open('sajutarot-1').then(c=>c.keys()).then(k=>k.length===78)",timeout=30000); g.wait_for_timeout(500); x.set_offline(True); g.reload(); g.wait_for_selector('.keys')
        for n in '135790': g.click(f'.keys [data-n="{n}"]')
        g.wait_for_selector('.page'); g.evaluate(f"location.hash='{u.split('#')[1]}'"); g.wait_for_selector('.page .lay'); assert P('.lay').inner_text()==t1; imgs(); assert not er,er; x.set_offline(False)
        print('통과',nm)
