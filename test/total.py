# 총괄 풀이 화면: 휴대폰과 PC 크기에서 관상·손금이 없을 때와 있을 때, 시각을 모를 때를 봄. 사용: total.py 주소 앱을_둔_폴더 [사진 폴더]
# 기록은 저장 부품(src/store.js)을 같은 주소에 두고 넣음. 앱에는 넣지 않는 시험용임
import os,re,subprocess,sys
from playwright.sync_api import sync_playwright
U,D=sys.argv[1:3]; S=sys.argv[3] if len(sys.argv)>3 else None; os.path.isdir(S or '.') or os.makedirs(S)
subprocess.run(['npx','esbuild','src/store.js','--bundle','--format=esm',f'--outfile={D}/teststore.js','--log-level=error'],check=True)
HARD=re.compile('억부|조후|용신|십신|일간|월지|비견|겁재|식신|상관|편재|정재|편관|정관|편인|정인|비겁|식상|재성|관성|인성')
FACE=dict(form='thick',head='wide',line='moon',eye='slim',nose='full',lips='full',chin='round',ear='lobe',gap='mid'); PALM=dict(one='two',heart='index',start='near',slope='gentle',life='high',fate='life')
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/opt/pw-browsers/chromium-1243/chrome-linux64/chrome'); bad=0
    for nm,o in {'휴대폰':dict(viewport={'width':360,'height':740},is_mobile=True,has_touch=True),'PC':dict(viewport={'width':1300,'height':850})}.items():
        g=b.new_context(**o).new_page(); er=[]; g.on('pageerror',lambda e:er.append(str(e))); g.on('console',lambda x:er.append(x.text) if x.type=='error' else None); P=lambda s:g.locator('.page '+s)
        def go(h): g.evaluate(f"location.hash='{h}'"); g.wait_for_timeout(150)
        def pin(n=1):
            g.wait_for_selector('.keys')
            for _ in range(n):
                for k in '135790': g.click(f'.keys [data-n="{k}"]')
            g.wait_for_selector('.page')
        def look(t):
            global bad
            for d in P('details').all(): d.evaluate('e=>e.open=true')
            w=g.evaluate("[document.documentElement.scrollWidth-innerWidth,...[...document.querySelectorAll('.page *')].filter(e=>e.scrollWidth>e.clientWidth+1&&e.clientWidth&&getComputedStyle(e).display!='inline'&&!e.closest('.wide')).map(e=>e.className+':'+e.innerText.slice(0,20))]")
            hard=[x for x in P('.reading .p').all_inner_texts() if HARD.search(x)]
            if w[0]>0 or [x for x in w[1:] if not x.startswith('page')] or hard or er: bad+=1; print('실패',nm,t,w,hard,er)
            if S:
                h=g.evaluate("document.querySelector('.page').scrollHeight"); s=g.viewport_size; g.set_viewport_size({'width':s['width'],'height':min(h,5000)}); g.screenshot(path=f'{S}/{nm}_{t}.png'); g.set_viewport_size(s)
        g.goto(U); pin(2); ids=[]
        for name,y,h in [('가상 갑','1960','10'),('가상 을','1985','')]:
            go('#/add'); P('#i-name').fill(name); P('[data-seg="f.rel"][data-v=친구]').click(); P('[data-seg="f.sex"][data-v=f]').click(); P('[data-seg="f.cal"][data-v=solar]').click()
            for k,v in dict(y=y,m='9',d='20').items(): P('#i-'+k).fill(v)
            if h: P('#i-h').fill(h); P('#i-mi').fill('5')
            else: P('[data-chk=noTime]').check()
            P('#i-pq').fill('강릉'); P('.places button').first.click(); P('[data-act=saveperson]').click(); g.wait_for_selector('.page .pillars'); ids.append(g.evaluate("location.hash.split('/')[2]"))
        i,j=ids; go(f'#/p/{i}/total'); assert P('.tabs a[aria-current]').inner_text()=='총괄' and P('.have .on').count()==1; assert '얼굴로 보면' not in P('.reading').inner_text(); look('사주만')
        P('[data-act=tgo][data-v=face]').click(); g.wait_for_timeout(150); assert g.evaluate('location.hash')=='#/face' and P('#fw').input_value()==i # 그 사람이 골라진 채 관상으로 감
        go(f'#/p/{j}/total'); assert '출생시간이 포함되지 않음' in P('.body').inner_text(); look('시각모름')
        g.evaluate("""async([i,j,f,h])=>{const D=await import('./teststore.js');if(!await D.unlock('135790'))throw 1;const t=Date.now();await D.put('face','aa1',{who:i,at:t-9,shape:{form:'fire'},file:''});await D.put('face','aa2',{who:i,at:t,shape:f,file:''});await D.put('palm','bb1',{who:i,at:t,hand:'left',shape:h,file:''});await D.put('palm','bb2',{who:i,at:t,hand:'right',shape:{...h,heart:'gap'},file:''});await D.put('face','aa3',{who:j,at:t,shape:{form:'fire',head:'mid'},file:''});await D.save()}""",[i,j,FACE,PALM])
        g.reload(); pin(); go(f'#/p/{i}/total'); t=P('.reading').inner_text(); assert P('.have .on').count()==3 and P('[data-act=tgo]').count()==0
        for w in ['큰 산의 얼굴','얼굴로 보면','손으로 보면(두 손)','손으로 보면(왼손)','손으로 보면(오른손)','함께 보면','삼명통회']: assert w in t,w
        look('모두'); P('.toc button').last.click(); g.wait_for_timeout(200); y=P('.reading .sec[id]').last.bounding_box()['y']; assert -5<y<850,y
        go('#/total'); assert P('.kinds a[aria-current]').inner_text()=='총괄' and '사주 · 관상 · 손금' in P('.body').inner_text(); look('고르기')
        go('#/face/aa2'); assert '사진 없이' in P('.body').inner_text(); P('a.btn[href$="/total"]').click(); g.wait_for_timeout(150); assert P('.have').count()==1
        go('#/palm/bb1'); assert '사진 없이' in P('.body').inner_text(); g.once('dialog',lambda d:d.accept()); P('[data-act=pdel]').click(); g.wait_for_timeout(300); assert g.evaluate('location.hash')=='#/palm' # 드라이브 없이도 지워짐
        go(f'#/p/{j}/total'); assert P('.have .on').count()==2; look('시각모름_관상'); print(nm,'확인 끝')
    os.remove(D+'/teststore.js'); sys.exit(1 if bad else 0)
