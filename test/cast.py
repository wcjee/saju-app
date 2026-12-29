# 주역점이 멈춘 것처럼 보이는 곳이 없는지 봄: 다음에 누를 단추가 늘 화면 안에 있는지, 볼 수 없는 질문이면 그 까닭이 던지기 칸에 남는지. 사용: cast.py 주소 [사진 폴더]
import sys
from playwright.sync_api import sync_playwright
U=sys.argv[1]; S=sys.argv[2] if len(sys.argv)>2 else None
SEEN="(s=>{const e=document.querySelector('.page '+s);if(!e)return false;const r=e.getBoundingClientRect(),f=document.querySelector('.page .foot').getBoundingClientRect();return r.top>=0&&r.bottom<=(f.height?f.top:innerHeight)+1})"
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/opt/pw-browsers/chromium-1243/chrome-linux64/chrome')
    for nm,o in {'휴대폰':dict(viewport={'width':360,'height':640},is_mobile=True,has_touch=True,device_scale_factor=2),'PC':dict(viewport={'width':1300,'height':640},device_scale_factor=2)}.items():
        g=b.new_context(**o).new_page(); er=[]; g.on('pageerror',lambda e:er.append(str(e))); g.on('console',lambda m:er.append(m.text) if m.type=='error' else None); P=lambda s:g.locator('.page '+s)
        def press(s): (P(s).first.tap() if nm=='휴대폰' else P(s).first.click()); g.wait_for_timeout(60)
        def seen(s,t): assert g.evaluate(SEEN+f"({s!r})"),(nm,t,s,'화면 밖')
        def shot(t):
            if S: g.screenshot(path=f'{S}/{nm}_{t}.png')
        g.goto(U); g.wait_for_selector('.keys')
        for _ in range(2):
            for c in '135790': g.click(f'.keys [data-n="{c}"]')
        g.wait_for_selector('.page'); H=lambda:g.evaluate('location.hash'); go=lambda h:(g.evaluate(f"location.hash='{h}'"),g.wait_for_timeout(120)); T=lambda:P('#cast').inner_text()
        go('#/yi/cast'); assert '질문을 먼저' in T() and P('.coins').count()==0; shot('1_질문없음'); press('[data-act=askq]'); seen('#qq','질문으로'); assert g.evaluate("document.activeElement.id")=='qq'
        # 볼 수 없는 질문: 까닭이 남아 있고, 바꾸어 물을 질문을 누르면 이어짐
        g.keyboard.type('이번 투자 수익이 날까'); assert '괘를 보지 않음' in T() and P('.coins').count()==0; P('#cast').scroll_into_view_if_needed(); shot('2_막는질문'); press('[data-act=askq]'); seen('#qq','돌아가기'); press('[data-act=qswap]'); assert '여섯 번 던져야' in T(); seen('.coins','바꾼 뒤')
        for how,q in [('hand',''),('app','이번 일을 어떤 방식으로 진행하는 것이 좋은가')]:
            if q: go('#/yi/cast'); P('#qq').fill(q)
            press(f'[data-seg=how][data-v={how}]')
            for k in range(6):
                s='[data-act=toss]' if how=='app' else '.coins'; seen(s,k); assert f'6번 중 {k+1}번째' in T() and (k==0 or f'앞으로 {6-k}번' in T())
                if k==1: shot('3_'+how)
                press(s if how=='app' else f'[data-act=coin][data-n="{k%4}"]')
            seen('[data-act=oracle]','괘 보기'); shot('4_다던짐_'+how)
            if how=='app': # 다 던진 뒤 질문을 막는 것으로 고쳤다가 되돌려도 던진 것이 남음
                P('#qq').fill('소송에서 이길까'); assert P('[data-act=oracle]').count()==0 and '괘를 보지 않음' in T(); P('#qq').fill(q); assert P('[data-act=oracle]').count()==1; press('[data-act=undo]'); assert '6번 중 6번째' in T(); press('[data-act=toss]')
            press('[data-act=oracle]'); g.wait_for_timeout(400); assert H().startswith('#/oracle/') and P('.hexa').count()>=1; shot('5_결과_'+how)
        go('#/yi/cast'); P('#qq').fill('죽고 싶다'); assert '사람과 이야기' in T() and '109' in P('#same').inner_text() and P('.coins,[data-act=toss]').count()==0
        assert not er,er; print('통과 주역점',nm)
