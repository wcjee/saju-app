# 궁금한 운세: 나이별 자동 체크, 추가 체크와 저장, 풀이 순서를 휴대폰과 PC 크기에서 봄. 사용: want.py 주소 [사진 폴더]
import re,sys,datetime
from playwright.sync_api import sync_playwright
U=sys.argv[1]; S=sys.argv[2] if len(sys.argv)>2 else None; Y=datetime.date.today().year
HARD=re.compile('억부|조후|용신|십신|일간|월지|비견|겁재|식신|상관|편재|정재|편관|정관|편인|정인|비겁|식상|재성|관성|인성')
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/opt/pw-browsers/chromium-1243/chrome-linux64/chrome')
    for nm,o in {'휴대폰':dict(viewport={'width':360,'height':740},is_mobile=True,has_touch=True,device_scale_factor=2),'PC':dict(viewport={'width':1300,'height':850},device_scale_factor=2)}.items():
        g=b.new_context(**o).new_page(); er=[]; g.on('pageerror',lambda e:er.append(str(e))); P=lambda s:g.locator('.page '+s)
        on=lambda:[x.get_attribute('data-want') for x in P('[data-want]:checked').all()]
        order=lambda:[x.get_attribute('data-w') for x in P('[data-w]').all()]
        def shot(t):
            assert g.evaluate("document.documentElement.scrollWidth<=innerWidth"),t
            assert not er,er
            if S: h=g.evaluate("document.querySelector('.page').scrollHeight"); s=g.viewport_size; g.set_viewport_size({'width':s['width'],'height':min(h,3600)}); g.screenshot(path=f'{S}/{nm}_{t}.png'); g.set_viewport_size(s)
        g.goto(U); g.wait_for_selector('.keys')
        for _ in range(2):
            for n in '135790': g.click(f'.keys [data-n="{n}"]')
        g.wait_for_selector('.page')
        def add(name,y,h='10'):
            g.evaluate("location.hash='#/add'"); P('#i-name').fill(name); assert P('[data-want]').count()==0 and '저절로' in P('#want').inner_text()
            P('[data-seg="f.sex"][data-v=f]').click(); P('[data-seg="f.cal"][data-v=solar]').click()
            for k,v in dict(y=y,m='1',d='2').items(): P('#i-'+k).fill(str(v))
            if h: P('#i-h').fill(h); P('#i-mi').fill('5')
            else: P('[data-chk=noTime]').check()
            P('#i-pq').fill('강릉'); P('.places button').first.click()
        def save(): P('[data-act=saveperson]').click(); g.wait_for_selector('.page .pillars'); i=g.evaluate("location.hash.split('/')[2]"); g.evaluate(f"location.hash='#/p/{i}/reading'"); g.wait_for_timeout(150); return i
        YD=['love','money','work','study','health']; AD=['money','health','year','invest','child']
        add('가상 갑',Y-30); assert on()==YD,on(); shot('입력_30세')
        P('#i-y').fill(str(Y-50)); assert on()==AD,on() # 연도를 고치면 따라 바뀜
        P('#i-y').fill(str(Y-30)); P('[data-want=child]').check(); P('[data-want=year]').check(); i=save(); assert order()==YD+['child','year'],order(); shot('풀이_30세')
        bad=[x for x in P('[data-w] .para>.p,[data-w] h3').all_inner_texts() if HARD.search(x)]; assert not bad,bad
        g.evaluate(f"location.hash='#/edit/{i}'"); g.wait_for_timeout(150); assert set(on())==set(YD+['child','year']); P('[data-want=love]').uncheck(); P('[data-chk=corrected]').check(); assert 'love' not in on(); save(); assert order()==YD[1:]+['child','year'],order() # 화면을 다시 그려도 고른 것이 남음
        add('가상 을',Y-50); assert on()==AD; shot('입력_50세'); save(); assert order()==AD; shot('풀이_50세')
        # 저장한 인물의 풀이 화면에서 바로 고르기
        jump=lambda:[x.get_attribute('data-k') for x in P('.jump button').all()]; hh=g.url
        P('[data-want=love]').check(); g.wait_for_timeout(200); assert order()==AD+['love']==jump() and g.url==hh,order(); P('[data-want=invest]').uncheck(); g.wait_for_timeout(200); assert order()==['money','health','year','child','love']==jump()
        P('[data-want=work]').scroll_into_view_if_needed(); y0=P('[data-want=work]').bounding_box()['y']; P('[data-want=work]').check(); g.wait_for_timeout(200); assert abs(P('[data-want=work]').bounding_box()['y']-y0)<3; shot('풀이_바로고르기')
        P('.jump [data-k=love]').click(); g.wait_for_timeout(900); assert -5<P('[data-w=love]').bounding_box()['y']<200,P('[data-w=love]').bounding_box()
        k=g.evaluate("location.hash.split('/')[2]"); g.evaluate(f"location.hash='#/edit/{k}'"); g.wait_for_timeout(150); assert set(on())=={'money','health','year','child','love','work'} # 인물 고치기에도 같이 반영
        g.evaluate(f"location.hash='#/p/{k}/reading'"); g.wait_for_timeout(150)
        # 연운은 고른 항목마다, 대운은 길게 볼 것, 오늘은 해야 할 일과 피해야 할 일
        hard=lambda:[x for x in P('.para>.p,.todo li,[data-w] h3,[data-w] h2').all_inner_texts() if HARD.search(x)]
        g.evaluate(f"location.hash='#/p/{k}/year/{Y+1}'"); g.wait_for_timeout(150); o=order(); assert o[0]=='key' and o[1:6]==['money','health','child','work','love'],o; assert all('이 해에 중요' in P(f'[data-w={x}] h2').inner_text() for x in o[6:]); assert P('[data-want=year]').count()==0; assert P('[data-w=money] h3').all_inner_texts()==['이 해의 모습','해야 할 일','피해야 할 일','달로 나누어 보면']; assert not hard(),hard()
        P('[data-want=study]').check(); g.wait_for_timeout(200); assert 'study' in order() and f'/year/{Y+1}' in g.url; shot('연운'); P('[data-want=study]').uncheck(); g.wait_for_timeout(150)
        g.evaluate(f"location.hash='#/p/{k}/luck'"); g.wait_for_timeout(150); assert order()==['key','flow','years','stage','money','health','work','people','study'],order(); assert not hard(),hard(); shot('대운')
        P('.lrow').first.click(); g.wait_for_timeout(500); assert order()[:5]==['key','flow','years','stage','health'],order() # 어린 때의 10년에는 재물과 일을 넣지 않음
        g.evaluate(f"location.hash='#/p/{k}/day'"); g.wait_for_timeout(150); assert P('.todo').count()==2 and P('.todo li').count()==6; assert not hard(),hard(); shot('오늘')
        g.evaluate(f"location.hash='#/p/{k}/reading'"); g.wait_for_timeout(150)
        for q in on(): P(f'[data-want={q}]').uncheck(); g.wait_for_timeout(80)
        assert order()==[] and '고른 항목이 없음' in P('.body').inner_text()
        add('가상 병',Y-45,''); save(); assert order()==AD and '시간이 포함되지 않아' in P('[data-w=child]').inner_text() and P('[data-w=child] .para').count()==3; shot('풀이_시간모름')
        k=g.evaluate("location.hash.split('/')[2]")
        for c in ['chart','reading','total','day','luck','year','match/'+i]: g.evaluate(f"location.hash='#/p/{k}/{c}'"); g.wait_for_timeout(150); assert P('.note:has-text("출생시간이 포함되지 않음")').count()==1,c
        g.evaluate(f"location.hash='#/p/{i}/reading'"); g.wait_for_timeout(150); assert P('.note:has-text("출생시간이 포함되지 않음")').count()==0 # 시간을 아는 사람에게는 나오지 않음
        g.evaluate(f"location.hash='#/p/{k}/reading'"); g.wait_for_timeout(150)
        P('[data-w=year] a').click(); g.wait_for_timeout(150); assert '/year/' in g.url
        assert not er,er; print('통과',nm)
