# 사주 메뉴 맨 위의 "태어난 시를 나누는 기준" 단추가 모든 풀이 화면과 궁합에 함께 적용되는지 봄. 사용: split.py 주소 [사진 폴더]
import sys
from playwright.sync_api import sync_playwright
U=sys.argv[1]; S=sys.argv[2] if len(sys.argv)>2 else None
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/opt/pw-browsers/chromium-1243/chrome-linux64/chrome')
    for nm,o in {'휴대폰':dict(viewport={'width':360,'height':740},is_mobile=True,has_touch=True,device_scale_factor=2),'PC':dict(viewport={'width':1300,'height':850},device_scale_factor=2)}.items():
        g=b.new_context(**o).new_page(); er=[]; g.on('pageerror',lambda e:er.append(str(e))); P=lambda s:g.locator('.page '+s)
        def go(h): g.evaluate(f"location.hash='{h}'"); g.wait_for_timeout(150)
        def pin():
            for n in '135790': g.click(f'.keys [data-n="{n}"]')
        def use(v): P(f'.base [data-v={v}]').click(); g.wait_for_timeout(150); assert P('.base [aria-pressed=true]').get_attribute('data-v')==v
        def shot(t):
            if S: g.screenshot(path=f'{S}/{nm}_{t}.png')
        g.goto(U); g.wait_for_selector('.keys'); pin(); pin(); g.wait_for_selector('.page'); ids=[]
        for name,h,mi,place in [('가상 갑','1','10','강릉'),('가상 을','9','15','부산 중구'),('가상 병','','','강릉'),('가상 정','23','20','')]:
            go('#/add'); P('#i-name').fill(name); P('[data-seg="f.sex"][data-v=f]').click(); P('[data-seg="f.cal"][data-v=solar]').click()
            for k,v in dict(y='1990',m='4',d='17').items(): P('#i-'+k).fill(v)
            if h: P('#i-h').fill(h); P('#i-mi').fill(mi)
            else: P('[data-chk=noTime]').check()
            if place: P('#i-pq').fill(place); P('.places button').first.click()
            else: P('[data-chk=noPlace]').check()
            P('[data-act=saveperson]').click(); g.wait_for_selector('.page .pillars'); ids.append(g.evaluate("location.hash.split('/')[2]"))
        i,j,k,l=ids; hour=lambda:''.join(P('.pillars>div').first.locator('.tile .hj').evaluate_all('L=>L.map(e=>{const c=e.cloneNode(true);c.querySelectorAll("rt").forEach(x=>x.remove());return c.textContent})'))
        go(f'#/p/{i}/chart'); R={}
        assert P('.base').bounding_box()['y']<P('.tabs').bounding_box()['y']
        for v in ['none','half','sun']: use(v); R[v]=hour(); shot('원국_'+v); assert P('.cmp>div').count()==3 and P('.cmp .on').count()==1
        assert R['none'][1]=='丑' and R['half'][1]=='子',R
        for v,want in dict(none='축시의 앞 절반',half='자시의 뒤 절반').items(): use(v); t=P('.sec',).filter(has_text='태어난 시의 앞·뒤 절반').inner_text(); assert want in t and '기준에 따라 달라짐' in t,t
        P('.sec').filter(has_text='태어난 시의 앞·뒤 절반').scroll_into_view_if_needed(); shot('앞뒤절반')
        T={}
        for v in ['none','half']:
            go(f'#/p/{i}/chart'); use(v)
            for t in ['chart','reading','total','day','luck','year',f'match/{j}','basis']:
                go(f'#/p/{i}/{t}'); T[v,t]=P('').first.inner_text() if 0 else g.locator('.page .body').inner_text(); w=g.evaluate("[document.documentElement.scrollWidth-innerWidth,[...document.querySelectorAll('.page *')].filter(e=>e.scrollWidth>e.clientWidth+1&&e.clientWidth&&getComputedStyle(e).display!='inline').map(e=>e.className).join()]"); assert w[0]<=0 and not w[1],(t,w)
                if t!='basis': assert P('.base [aria-pressed=true]').get_attribute('data-v')==v,t
                if t in('luck','year',f'match/{j}','basis','day'): shot(t.split('/')[0]+'_'+v)
        same=[t for t in ['chart','reading','total','day','luck','year',f'match/{j}','basis'] if T['none',t]==T['half',t]]; print(nm,R,'두 기준에서 글이 같은 화면:',same); assert not same
        # 궁합은 상대에게도 같은 기준을 씀
        def pair(): go(f'#/p/{i}/match/{j}'); return P('.mini[role=img]').nth(1).get_attribute('aria-label').split()[0]
        pair(); use('none'); a=pair(); use('half'); c=pair(); assert a[1]=='사' and c[1]=='진',(a,c)
        go(f'#/p/{k}/chart'); assert '출생시각을 몰라' in P('.base').inner_text() and '앞·뒤 절반' not in g.locator('.page .body').inner_text(); go(f'#/p/{l}/chart'); shot('출생지모름'); assert P('.cmp>div').count()==2 and hour()[1]=='亥'; use('none'); assert hour()[1]=='子'
        go('#/data'); assert P('[data-seg=mode][aria-pressed=true]').inner_text()=='23:00'; go(f'#/p/{i}/chart'); use('half') # 자료 메뉴와 같은 설정
        g.reload(); g.wait_for_selector('.keys'); pin(); g.wait_for_selector('.page'); go(f'#/p/{i}/chart'); assert P('.base [aria-pressed=true]').get_attribute('data-v')=='half' and hour()==R['half']; assert not er,er; print('통과 시 나누는 기준',nm)
