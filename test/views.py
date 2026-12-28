# 휴대폰과 PC 크기에서 모든 풀이 화면을 열어 가로 넘침, 오류, 본문에 남은 전문 용어를 봄. 사용: views.py 주소 [사진 폴더]
import re,sys
from playwright.sync_api import sync_playwright
U=sys.argv[1]; S=sys.argv[2] if len(sys.argv)>2 else None
HARD=re.compile('억부|조후|용신|십신|일간|월지|비견|겁재|식신|상관|편재|정재|편관|정관|편인|정인|비겁|식상|재성|관성|인성|괘사|원당|변효')
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/opt/pw-browsers/chromium-1243/chrome-linux64/chrome'); bad=0
    for nm,o in {'휴대폰':dict(viewport={'width':360,'height':740},is_mobile=True,has_touch=True),'PC':dict(viewport={'width':1300,'height':850})}.items():
        g=b.new_context(**o).new_page(); er=[]; g.on('pageerror',lambda e:er.append(str(e))); g.on('console',lambda x:er.append(x.text) if x.type=='error' else None); P=lambda s:g.locator('.page '+s)
        def go(h): g.evaluate(f"location.hash='{h}'"); g.wait_for_timeout(120)
        g.goto(U); g.wait_for_selector('.keys')
        for _ in range(2):
            for n in '135790': g.click(f'.keys [data-n="{n}"]')
        g.wait_for_selector('.page'); ids=[]
        for name,rel,y,h in [('가상 갑','친구','1960','10'),('가상 을','직장','1985','')]:
            go('#/add'); P('#i-name').fill(name); P(f'[data-seg="f.rel"][data-v={rel}]').click(); P('[data-seg="f.sex"][data-v=f]').click(); P('[data-seg="f.cal"][data-v=solar]').click()
            for k,v in dict(y=y,m='9',d='20').items(): P('#i-'+k).fill(v)
            if h: P('#i-h').fill(h); P('#i-mi').fill('5')
            else: P('[data-chk=noTime]').check()
            P('#i-pq').fill('강릉'); P('.places button').first.click(); P('[data-act=saveperson]').click(); g.wait_for_selector('.page .pillars'); ids.append(g.evaluate("location.hash.split('/')[2]"))
        i,j=ids; V=[('사주',f'#/p/{i}/chart'),('풀이',f'#/p/{i}/reading'),('풀이_시각모름',f'#/p/{j}/reading'),('오늘',f'#/p/{i}/day'),('다른날',f'#/p/{i}/day/2027-02-28'),('대운',f'#/p/{i}/luck'),('연운',f'#/p/{i}/year'),('상대',f'#/p/{i}/match'),('궁합',f'#/p/{i}/match/{j}'),('하락이수',f'#/yi/heluo/{i}')]
        for h in [f'#/p/{i}/year/{y}' for y in range(2024,2034)]+[f'#/p/{i}/day/2027-03-{d:02}' for d in range(1,11)]: # 다섯 색 모두에서 글자가 보이는지
            go(h); c=P('.year').evaluate('e=>{const s=getComputedStyle(e);return[s.color,s.backgroundColor]}'); L=[sum(map(int,re.findall(r'\d+',x)[:3])) for x in c]; assert abs(L[0]-L[1])>300,(h,c)
        def look(t):
            global bad
            w=g.evaluate("[document.documentElement.scrollWidth-innerWidth,...[...document.querySelectorAll('.page *')].filter(e=>e.scrollWidth>e.clientWidth+1&&e.clientWidth&&getComputedStyle(e).display!='inline').map(e=>e.className+':'+e.innerText.slice(0,20))]"); hard=[x for x in P('.para>.p,.sec>.p,.more>.p,.more>h3,.year,.h2').all_inner_texts() if HARD.search(x)]
            hard=[x for x in hard if x not in P('details .h2').all_inner_texts()]
            if w[0]>0 or len(w)>1 or hard or er: bad+=1; print('실패',nm,t,w,hard,er)
            if S: h=g.evaluate("document.querySelector('.page').scrollHeight"); s=g.viewport_size; g.set_viewport_size({'width':s['width'],'height':min(h,4200)}); g.screenshot(path=f'{S}/{nm}_{t}.png'); g.set_viewport_size(s)
        for t,h in V:
            go(h); look(t)
            for d in P('details').all(): d.evaluate('e=>e.open=true')
            B=P('.mb'); n=B.count(); assert (n>0)==(t in('풀이','풀이_시각모름','오늘','다른날','대운','연운','궁합')),(t,n)
            for q in range(n): x=B.nth(q); x.click(); assert x.inner_text()=='접기' and x.get_attribute('aria-expanded')=='true' and P('#'+x.get_attribute('data-id')).is_visible()
            S0=S; S=None; look(t+' 펼침'); S=S0
        go(f'#/p/{i}/match/{j}'); ks=P('[data-seg=kind]').all_inner_texts(); assert P('[data-seg=kind][aria-pressed=true]').inner_text()=='직장·모임'; tx=set()
        for k in ks: P(f'[data-seg=kind][data-v="{k}"]').click(); g.wait_for_timeout(60); look('관계'); tx.add(P('.para').last.inner_text())
        assert len(tx)==len(ks),tx
        go(f'#/p/{i}/day'); P('.ynav a').last.click(); g.wait_for_timeout(100); assert P('.ynav a').count()==3; P('.ynav a').nth(1).click(); g.wait_for_timeout(100); assert '오늘의 운세' in P('.year').inner_text()
        go('#/yi/cast'); P('#qq').fill('이번 일을 어떻게 할까'); P('[data-v=app]').click(); [P('[data-act=toss]').click() for _ in range(6)]; P('[data-act=oracle]').click(); g.wait_for_timeout(300); look('주역점')
        print(nm,'확인 끝. 관계 종류:',ks)
    sys.exit(1 if bad else 0)
