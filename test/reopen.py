# 앱을 닫았다가 다시 열거나 잠겼다가 풀면 고른 인물이 남지 않는지, 고르기 전에는 어느 메뉴에도 이름과 기록이 없는지 봄. 사용: reopen.py 주소 [사진 폴더]
# teststore.js(src/store.js를 묶은 것)가 앱 폴더에 있어야 함
import sys
from playwright.sync_api import sync_playwright
U=sys.argv[1]; S=sys.argv[2] if len(sys.argv)>2 else None
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/opt/pw-browsers/chromium-1243/chrome-linux64/chrome')
    for nm,o in {'휴대폰':dict(viewport={'width':360,'height':740},is_mobile=True,has_touch=True,device_scale_factor=2),'PC':dict(viewport={'width':1300,'height':850},device_scale_factor=2)}.items():
        g=b.new_context(**o).new_page(); er=[]; g.on('pageerror',lambda e:er.append(str(e))); P=lambda s:g.locator('.page '+s); A=lambda:g.inner_text('#app'); H=lambda:g.evaluate('location.hash')
        def go(h): g.evaluate(f"location.hash='{h}'"); g.wait_for_timeout(150)
        def shot(t):
            if S: g.screenshot(path=f'{S}/{nm}_{t}.png')
        def pin(n=1):
            g.wait_for_selector('.keys')
            for _ in range(n):
                for c in '135790': g.click(f'.keys [data-n="{c}"]')
            g.wait_for_selector('.page')
        def visible(): return g.evaluate("[...document.querySelectorAll('#app b,#app .person')].filter(e=>e.offsetParent).map(e=>e.innerText).join(' ')") # 접힌 고르기 칸의 이름은 뺌
        def blank(t):
            assert H()=='#/people',(t,H()); g.wait_for_timeout(100); assert '가상' not in visible() and P('.pillars').count()==0,t
            for m in ['사주','주역·타로','관상·손금','자료']: g.locator('.foot:visible a',has_text=m).click(); g.wait_for_timeout(150); assert '가상' not in visible() and P('.pillars').count()==0 and P('.person:visible').count()==0,(t,m)
            for h in ['#/face','#/palm','#/total','#/yi/heluo']: go(h); assert '가상' not in visible() and P('.person:visible').count()==0 and P('select').first.input_value()=='',(t,h)
            for h,q in [('#/yi/cast','#qq'),('#/tarot','#tq')]: go(h); x=P('.body').inner_text(); assert '지난 물음' not in x and '바보' not in x and P('.person').count()==0 and P(q).input_value()=='' and P('[data-act=past]').inner_text()=='지난 기록 1건 보기',(t,h,x)
        g.goto(U); pin(2); ids=[]
        for name in ['가상 갑','가상 을']:
            go('#/add'); P('#i-name').fill(name); P('[data-seg="f.sex"][data-v=f]').click(); P('[data-seg="f.cal"][data-v=solar]').click()
            for k,v in dict(y='1980',m='9',d='20',h='10',mi='5').items(): P('#i-'+k).fill(v)
            P('#i-pq').fill('강릉'); P('.places button').first.click(); P('[data-act=saveperson]').click(); g.wait_for_selector('.page .pillars'); ids.append(H().split('/')[2])
        i,j=ids; g.evaluate("""async([i,j])=>{const D=await import('./teststore.js');if(!await D.unlock('135790'))throw 1;const t=Date.now();for(const[k,w]of[['f1',i],['f2',j],['f3','']])await D.put('face',k,{who:w,at:t,shape:{form:'fire'},file:''});await D.put('palm','p1',{who:i,at:t,hand:'left',shape:{heart:'gap'},file:''});await D.put('yi','y1',{q:'지난 물음 주역',field:'일',v:[7,7,8,8,9,7],how:'app',at:t,std:'2612221615'});const d=new Date();await D.put('tarot','t1',{q:'오늘의 카드',field:'전체',spread:'one',cards:[[0,0]],rv:true,at:t,memo:'',std:'x',daily:[d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-')});await D.save?.()}""",ids)
        g.reload(); pin(); blank('처음')
        for h in [f'#/p/{i}/reading','#/yi/heluo/'+i,'#/face/f1']: go(h); assert '가상' in g.inner_text('.page'); g.reload(); pin(); blank(h) # 보던 화면에서 닫았다가 다시 엶
        go('#/face'); shot('7_관상_처음'); assert '인물을 고르면' in P('.body').inner_text() and P('details.sec summary').inner_text()=='인물을 정하지 않은 기록 1건'
        P('#fw').select_option(i); g.wait_for_timeout(150); assert P('.person:visible').all_inner_texts()[0].startswith('가상 갑') and P('.person:visible').count()==1; shot('8_관상_고름')
        go('#/palm'); assert P('#pw').input_value()==i and P('.person:visible').count()==1; go('#/total'); assert P('.person').count()==1 and '관상 · 손금' in P('.person').inner_text(); go('#/yi/heluo'); assert P('#hp').input_value()==i
        P('#hp').select_option(j); g.wait_for_timeout(150); go('#/palm'); assert P('#pw').input_value()==j and P('.person:visible').count()==0 and '아직 없음' in P('.body').inner_text(); go('#/total'); P('#tw').select_option(i); g.wait_for_timeout(200); assert H()==f'#/p/{i}/total' and '가상 갑' in P('.head').inner_text()
        # 지난 기록은 단추를 눌러야 나옴
        go('#/yi/cast'); shot('9_주역점_처음'); P('[data-act=past]').click(); assert '지난 물음 주역' in P('.person').inner_text(); P('[data-act=past]').click(); assert P('.person').count()==0; P('[data-act=past]').click(); P('.person').click(); g.wait_for_timeout(150); assert H()=='#/oracle/y1'; go('#/yi/cast'); assert P('.person').count()==1; P('#qq').fill('적다 만 물음')
        go('#/tarot'); assert '오늘은 이미' in P('.link').first.inner_text(); P('[data-act=past]').click(); assert P('.person').count()==1; shot('10_타로_펼침'); P('#tq').fill('적다 만 물음')
        # 궁합: 상대를 고르기 전에는 이름이 없고, 고친 관계도 다시 열면 처음으로
        go(f'#/p/{i}/match'); assert '가상 을' not in visible(); shot('11_궁합_처음'); P('#mp').select_option(j); g.wait_for_timeout(200); assert H()==f'#/p/{i}/match/{j}' and '가상 을' in P('.body').inner_text(); P('[data-seg=kind][data-v="사업·거래"]').click(); assert P('[data-seg=kind][aria-pressed=true]').inner_text()=='사업·거래'
        g.evaluate("""()=>{const n=Date.now;Object.defineProperty(document,'hidden',{get:()=>window.__h,configurable:true});window.__h=true;document.dispatchEvent(new Event('visibilitychange'));Date.now=()=>n()+200000;window.__h=false;document.dispatchEvent(new Event('visibilitychange'))}"""); pin(); g.evaluate('history.back()'); g.wait_for_timeout(250); assert H()=='#/people' and P('.pillars').count()==0 and '가상' not in visible(),H(); blank('잠금 뒤') # 뒤로 가도 잠그기 전의 화면이 나오지 않음
        go(f'#/p/{i}/match/{j}'); assert P('[data-seg=kind][aria-pressed=true]').inner_text()=='가족'
        g.locator('.foot:visible a',has_text='인물').click(); g.wait_for_timeout(100); (g.locator('.side ' if nm=='PC' else '.page ').locator('[data-in=q]')).fill('가상 갑'); g.locator('.rowsbox:visible .person').first.click(); g.wait_for_selector('.page .pillars'); assert '가상 갑' in P('.head').inner_text() # 자료는 그대로 있음
        assert not er,er; print('통과 다시 열기',nm)
