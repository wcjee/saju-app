# 되돌아본 글이 자동 합치기 뒤에도 남는지, 되살리기(지운 기록·드라이브 백업·파일), 쓰지 않을 때의 잠금, 주역점의 질문 안내를 봄. 드라이브는 drive.py의 가짜 서버와 같음. 사용: more.py [사진 폴더]. 8093의 saju-app 폴더를 씀
import re,sys,os
from playwright.sync_api import sync_playwright
SRC=open(os.path.join(os.path.dirname(os.path.abspath(__file__)),'drive.py')).read(); exec(SRC[:SRC.index('with sync_playwright()')])
S=sys.argv[1] if len(sys.argv)>1 else None
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/opt/pw-browsers/chromium-1243/chrome-linux64/chrome')
    for nm,o in {'휴대폰':dict(viewport={'width':360,'height':740},is_mobile=True,has_touch=True,device_scale_factor=2),'PC':dict(viewport={'width':1300,'height':850},device_scale_factor=2)}.items():
        F.clear(); x=b.new_context(**o); x.route('https://www.googleapis.com/**',drive); x.route('https://accounts.google.com/gsi/client',lambda r:r.fulfill(status=200,content_type='text/javascript',body=GIS))
        g=x.new_page(); er=[]; g.on('pageerror',lambda e:er.append(str(e))); g.on('dialog',lambda d:d.accept()); P=lambda s:g.locator('.page '+s); L=lambda s,w=('.page ' if nm=='휴대폰' else '.side '):g.locator(w+s); T=lambda:P('.body').inner_text()
        g.clock.install(); g.goto(U); g.wait_for_selector('.keys')
        def pin(n=1):
            for _ in range(n):
                for c in '135790': g.click(f'.keys [data-n="{c}"]')
            g.wait_for_selector('.page')
        def go(h): g.evaluate(f"location.hash='{h}'"); g.wait_for_timeout(200)
        def shot(t):
            w=g.evaluate("[...document.querySelectorAll('.page *')].filter(e=>e.scrollWidth>e.clientWidth+1&&e.clientWidth&&getComputedStyle(e).display!='inline').map(e=>e.className+':'+e.innerText.slice(0,20))"); assert g.evaluate("document.documentElement.scrollWidth<=innerWidth") and not w,(t,w)
            if S: g.screenshot(path=f'{S}/{nm}_{t}.png')
        def sync(): go('#/data'); P('[data-act=gsync]').click(); P('[data-act=gsync]:enabled').wait_for(); g.wait_for_timeout(300)
        pin(2); go('#/data'); P('#sp').fill(PASS); P('#sp2').fill(PASS); P('[data-act=setpass]').click(); g.wait_for_timeout(200)
        go('#/add'); P('#i-name').fill('가상 갑'); P('[data-seg="f.sex"][data-v=f]').click(); P('[data-seg="f.cal"][data-v=solar]').click()
        for k,v in dict(y='1985',m='9',d='20',h='10',mi='5').items(): P('#i-'+k).fill(v)
        P('[data-chk=noPlace]').check(); P('#i-memo').fill('처음 메모'); P('[data-act=saveperson]').click(); g.wait_for_selector('.page .pillars'); pid=g.evaluate("location.hash.split('/')[2]")
        go('#/tarot'); P('#tq').fill('이번 일을 어떤 마음으로 대하면 좋을까'); P('[data-act=tshuffle]').click(); g.wait_for_timeout(150); P('[data-act=tauto]').click(); P('[data-act=topen]').click(); g.wait_for_selector('.page .lay'); tid=g.evaluate("location.hash.split('/')[2]")
        sync()
        # 글을 적는 도중에 자동 합치기가 돌아도 글이 남음
        go('#/tarot/'+tid); P('#tmemo').fill('먼저 적은 글'); g.clock.run_for(1000); g.wait_for_timeout(200); g.evaluate("dispatchEvent(new HashChangeEvent('hashchange'))"); g.clock.run_for(2700); n=len(log); P('#tmemo').fill('적던 글이 남아야 함'); g.evaluate('document.activeElement.blur()'); g.clock.run_for(400); g.wait_for_timeout(1500); assert len(log)>n and P('#tmemo').input_value()=='적던 글이 남아야 함',len(log)-n; g.clock.run_for(9000); g.wait_for_timeout(500); assert P('#tmemo').input_value()=='적던 글이 남아야 함' and '저장됨' in P('#tsaved').inner_text(); go('#/tarot'); go('#/tarot/'+tid); assert P('#tmemo').input_value()=='적던 글이 남아야 함'
        # 저장 전에 잠가도 남음
        P('#tmemo').fill('잠그기 바로 앞의 글'); go('#/data'); P('[data-act=lock]').click(); g.wait_for_selector('.keys'); pin(); go('#/tarot/'+tid); assert P('#tmemo').input_value()=='잠그기 바로 앞의 글'
        sync()
        # 잘못 고친 뒤 백업에서 되돌림(드라이브). 오늘의 백업은 덮어쓰이므로 어제의 백업처럼 따로 둠
        bid=[i for i,f in F.items() if f['appProperties']['saju']=='backup'][0]; F['old']={**F[bid],'name':'261201_사주풀이백업_시험.txt','appProperties':{**F[bid]['appProperties'],'day':'261201'}}; file=F[bid]['text']
        go('#/edit/'+pid); P('#i-memo').fill('잘못 고침'); P('[data-act=saveperson]').click(); g.wait_for_selector('.page .pillars'); go('#/tarot/'+tid); P('[data-act=tdel]').click(); g.wait_for_timeout(300); sync()
        go('#/restore'); assert '이번 일을' in T(); shot('되살리기'); P('[data-act=bklist]').click(); g.wait_for_selector('.page [data-act=bkopen]'); assert P('[data-act=bkopen]').count()==2; P('[data-act=bkopen][data-id=old]').click(); g.wait_for_selector('.page [data-bk]'); assert P('[data-bk]').count()==2 and '지금은 없음' in T() and '메모' in T(); shot('백업비교')
        P(f'[data-bk="{pid}"]').check(); P('[data-act=bkput]').click(); g.wait_for_timeout(500); go(f'#/p/{pid}/chart'); assert '처음 메모' in T(); go('#/tarot'); assert '지난 기록' not in T() # 고른 것만 돌아옴
        go('#/restore'); P('[data-act=revive]').click(); g.wait_for_timeout(300); go('#/tarot/'+tid); assert P('#tmemo').input_value()=='잠그기 바로 앞의 글'
        # 파일에서
        go('#/edit/'+pid); P('[data-act=delperson]').click(); g.wait_for_timeout(400); go('#/restore'); P('#bkf').set_input_files([{'name':'b.txt','mimeType':'text/plain','buffer':file.encode()}]); g.wait_for_selector('.page [data-bk]'); P(f'[data-bk="{pid}"]').check(); P('[data-act=bkput]').click(); g.wait_for_timeout(400); go('#/people'); L('[data-in=q]').fill('가상'); assert L('.rowsbox .person').count()==1
        P2='틀린 암호 열 자 이상'; go('#/restore'); P('summary').first.click(); P('#bkp').fill(P2); P('#bkf').set_input_files([{'name':'b.txt','mimeType':'text/plain','buffer':file.encode()}]); g.wait_for_timeout(1500); assert '암호가 다르거나' in g.inner_text('#toast')
        sync(); go('#/people'); L('[data-in=q]').fill('가상'); assert L('.rowsbox .person').count()==1 # 합친 뒤에도 다시 사라지지 않음
        # 주역점의 질문 안내
        go('#/yi/cast'); P('#qq').fill('살기 싫다'); assert '109' in P('#same').inner_text(); P('#qq').fill('내년에 승진할 수 있을까'); assert '알 수 없음' in P('#same').inner_text(); shot('주역안내'); P('[data-act=qswap]').first.click(); assert P('#qq').input_value()=='준비하는 동안 어떤 태도가 도움이 될까' and P('[data-act=qswap]').count()==0
        # 다시 그려도 펼친 칸이 남음
        go(f'#/p/{pid}/reading'); P('summary').first.click(); g.evaluate("dispatchEvent(new HashChangeEvent('hashchange'))"); assert P('details[open]').count()==1
        # 30일이 지난 지운 기록은 비움
        go('#/tarot/'+tid); P('[data-act=tdel]').click(); g.wait_for_timeout(300); go('#/restore'); assert P('[data-act=revive]').count()==1
        [g.clock.fast_forward(16*86400*1000) for _ in range(2)]; g.wait_for_timeout(500)
        if g.locator('.keys').count()==0: raise SystemExit('쓰지 않을 때 잠기지 않음')
        pin(); go('#/restore'); assert P('[data-act=revive]').count()==0; go('#/people'); L('[data-in=q]').fill('가상'); assert L('.rowsbox .person').count()==1
        # 9분은 잠기지 않고, 만진 뒤로 다시 셈
        g.clock.run_for(9*60000); assert g.locator('.keys').count()==0; g.mouse.move(5,5); g.mouse.down(); g.mouse.up(); g.clock.run_for(9*60000); assert g.locator('.keys').count()==0; g.clock.run_for(75000); g.wait_for_timeout(200); assert g.locator('.keys').count()==1
        assert not er,er; print('통과',nm); x.close()
