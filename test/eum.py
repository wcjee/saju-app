# 한자에 음이 붙었는지 휴대폰과 PC 크기에서 모든 화면을 열어 봄. 사용: eum.py 주소 앱을_둔_폴더 [사진 폴더]. 관상·손금 기록은 시험용 부품으로 넣음
import subprocess,sys
from playwright.sync_api import sync_playwright
U,D=sys.argv[1:3]; S=sys.argv[3] if len(sys.argv)>3 else None
subprocess.run(['npx','esbuild','src/store.js','--bundle','--format=esm',f'--outfile={D}/teststore.js','--log-level=error'],check=True)
FACE=dict(form='thick',head='wide',line='moon',eye='slim',nose='full',lips='full',chin='round',ear='lobe',gap='mid'); PALM=dict(one='two',heart='index',start='near',slope='gentle',life='high',fate='life')
BARE="""()=>{const w=document.createTreeWalker(document.querySelector('#app'),4),o=[];while(w.nextNode()){const n=w.currentNode;if(/\\p{Script=Han}/u.test(n.data)&&!n.parentElement.closest('ruby,textarea,option'))o.push(n.parentElement.closest('div,p,li').textContent.trim().slice(0,60))}return[document.querySelectorAll('#app rt').length,o,document.documentElement.scrollWidth-innerWidth,[...document.querySelectorAll('.tile')].filter(e=>e.scrollHeight>e.clientHeight+1).length]}"""
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/opt/pw-browsers/chromium-1243/chrome-linux64/chrome'); bad=0; told=set()
    for nm,o in {'휴대폰':dict(viewport={'width':360,'height':740},is_mobile=True,has_touch=True),'PC':dict(viewport={'width':1300,'height':850})}.items():
        g=b.new_context(**o).new_page(); er=[]; g.on('pageerror',lambda e:er.append(str(e))); g.on('console',lambda x:er.append(x.text) if x.type=='error' else None); P=lambda s:g.locator('.page '+s)
        def look(t):
            global bad
            g.evaluate("document.querySelectorAll('.page details').forEach(e=>e.open=true)"); g.wait_for_timeout(80); n,bare,over,cut=g.evaluate(BARE); told.update(bare); print(nm,t,n)
            if over>0 or cut or er: bad+=1; print('실패',nm,t,over,cut,er)
            if S and g.locator('.page').count(): h=g.evaluate("document.querySelector('.page').scrollHeight"); s=g.viewport_size; g.set_viewport_size({'width':s['width'],'height':min(h,5000)}); g.screenshot(path=f'{S}/{nm}_{t}.png'); g.set_viewport_size(s)
            elif S: g.screenshot(path=f'{S}/{nm}_{t}.png')
            return n
        def go(h): g.evaluate(f"location.hash='{h}'"); g.wait_for_timeout(120)
        g.goto(U); g.wait_for_selector('.keys'); assert look('잠금')==5
        for _ in range(2):
            for n in '135790': g.click(f'.keys [data-n="{n}"]')
        g.wait_for_selector('.page')
        for name,h in [('가상 갑','10'),('가상 을','')]:
            go('#/add'); P('#i-name').fill(name); P('[data-seg="f.sex"][data-v=f]').click(); P('[data-seg="f.cal"][data-v=solar]').click()
            for k,v in dict(y='1960',m='9',d='20').items(): P('#i-'+k).fill(v)
            if h: P('#i-h').fill(h); P('#i-mi').fill('5')
            else: P('[data-chk=noTime]').check()
            P('#i-pq').fill('강릉'); P('.places button').first.click(); P('[data-act=saveperson]').click(); g.wait_for_selector('.page .pillars'); i,j=(g.evaluate("location.hash.split('/')[2]"),locals().get('i'))
        i,j=j,i; assert look('시각모름')
        g.evaluate("async([i,f,h])=>{const D=await import('./teststore.js');if(!await D.unlock('135790'))throw 1;const t=Date.now();await D.put('face','aa1',{who:i,at:t,shape:f,file:''});await D.put('palm','bb1',{who:i,at:t,hand:'left',shape:h,file:''});const s='2612221615';await D.put('yi','cc1',{q:'시험',field:'일',v:[7,8,9,7,8,8],how:'app',at:t,std:s});await D.put('yi','cc2',{q:'시험',field:'일',v:[9,8,7,9,8,7],how:'app',at:t,std:s});await D.save()}",[i,FACE,PALM]); g.reload(); g.wait_for_selector('.keys')
        for n in '135790': g.click(f'.keys [data-n="{n}"]')
        g.wait_for_selector('.page')
        for t,h in [('원국',f'#/p/{i}/chart'),('근거',f'#/p/{i}/basis'),('풀이',f'#/p/{i}/reading'),('총괄',f'#/p/{i}/total'),('오늘',f'#/p/{i}/day'),('대운',f'#/p/{i}/luck'),('연운',f'#/p/{i}/year'),('궁합',f'#/p/{i}/match/{j}'),('하락이수',f'#/yi/heluo/{i}'),('주역점',f'#/oracle/cc1'),('주역점2',f'#/oracle/cc2'),('관상','#/face/aa1'),('손금','#/palm/bb1')]:
            go(h); n=look(t); assert n or t=='손금',t
        go('#/people')
        if nm=='휴대폰': P('[data-in=q]').fill('가상'); g.wait_for_timeout(100); look('인물')
        # 다시 그려도 보던 자리가 그대로이고 음이 두 번 붙지 않는지
        go(f'#/p/{i}/luck'); g.evaluate("(document.querySelector('.page').scrollTop=600,scrollTo(0,600))"); y=g.evaluate("[scrollY,document.querySelector('.page').scrollTop]"); g.evaluate("dispatchEvent(new HashChangeEvent('hashchange'))"); g.wait_for_timeout(100); assert g.evaluate("[scrollY,document.querySelector('.page').scrollTop]")==y; assert g.locator('ruby ruby').count()==0
    print('음이 이미 적혀 있어 달지 않은 곳:',*sorted(told),sep='\n  '); sys.exit(1 if bad else 0)
