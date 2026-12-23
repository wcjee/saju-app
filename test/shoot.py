# 사진 찍기가 멈추지 않는지 보는 시험(관상·손금, 휴대폰·PC 크기). 카메라와 부품 받기를 일부러 잘못되게 함
# 사용: shoot.py 주소 얼굴사진 얼굴모델 손모델 휴대폰|PC [화면 저장 폴더]. 받기가 멈춘 것을 25초 기다리므로 1분쯤 걸림
import sys
from playwright.sync_api import sync_playwright
U,PH,MODEL,HAND,NM=sys.argv[1:6]; S=sys.argv[6] if len(sys.argv)>6 else None
def ok(c,m): print(('통과 ' if c else '실패 ')+m); assert c,m
CAM="""window.__cam='ok';const md=navigator.mediaDevices,real=md.getUserMedia.bind(md);window.__asked=[];md.getUserMedia=async o=>{__asked.push(JSON.stringify(o.video.facingMode||''));
if(__cam=='wait')return new Promise(()=>{});if(__cam=='deny')throw new DOMException('x','NotAllowedError');if(__cam=='used')throw new DOMException('x','NotReadableError');if(__cam=='blank')return new MediaStream([Object.assign(document.createElement('canvas'),{width:0}).captureStream(0).getVideoTracks()[0]]);return real({video:true})}"""
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/opt/pw-browsers/chromium-1243/chrome-linux64/chrome',args=['--use-fake-ui-for-media-stream','--use-fake-device-for-media-stream'])
    for nm,o in {'휴대폰':dict(viewport={'width':360,'height':740},is_mobile=True,has_touch=True,device_scale_factor=2),'PC':dict(viewport={'width':1300,'height':850})}.items():
        if nm!=NM: continue
        c=b.new_context(**o,service_workers='block'); c.add_init_script(CAM); how=['ok']; held=[]
        def model(r):
            if how[0]=='hang': return held.append(r)
            if how[0]=='down': return r.abort()
            r.fulfill(status=200,headers={'access-control-allow-origin':'*'},body=open(HAND if 'hand' in r.request.url else MODEL,'rb').read())
        c.route('https://storage.googleapis.com/**',model); g=c.new_page(); P=lambda s,**k:g.locator('.page '+s,**k)
        def go(h): g.evaluate(f"location.hash='{h}'"); g.wait_for_timeout(200)
        def shot(t):
            ok(g.evaluate("document.documentElement.scrollWidth<=innerWidth"),f'{nm} {t} 가로 넘침 없음')
            if S: g.screenshot(path=f'{S}/찍기_{nm}_{t}.png')
        def unlock(n):
            g.wait_for_selector('.keys')
            for _ in range(n):
                for k in '135790': g.click(f'.keys [data-n="{k}"]')
            g.wait_for_selector('.page')
        g.goto(U); unlock(2)
        go('#/face'); F=lambda:P('#ffilef').set_input_files(PH)
        how[0]='down'; F(); P('[role=alert]').wait_for(timeout=9000); ok('인터넷' in P('[role=alert]').inner_text(),nm+' 부품을 못 받으면 알림')
        how[0]='hang'; F(); g.wait_for_timeout(1500); ok('MB' in P('#busy').inner_text(),nm+' 받은 양이 보임: '+P('#busy').inner_text()); shot('받는중'); P('[data-act=fcamoff]').click(); ok(P('[data-act=fcam]').count()==1,nm+' 받다가 그만둘 수 있음')
        F(); P('[role=alert]').wait_for(timeout=30000); ok('도중에 멈춤' in P('[role=alert]').inner_text(),nm+' 받기가 멈추면 스스로 끝내고 알림'); shot('멈춤알림')
        how[0]='ok'; F(); g.wait_for_url('**/face/new',timeout=40000); ok(P('#fh').count()==1,nm+' 다시 하면 이어서 됨')
        for tab,x,what in (('face','f','관상'),('palm','p','손금')):
            C=lambda a:P(f'[data-act={x}{a}]'); T=f'{nm} {what}: '; go('#/'+tab)
            g.evaluate("__cam='wait'"); C('cam').click(); ok('허용(Allow)' in P('[role=status]').inner_text(),T+'허용을 기다리는 동안 안내가 보임'); shot(what+'_여는중'); C('camoff').click(); ok(C('cam').count()==1,T+'기다리다 그만둘 수 있음')
            g.evaluate("__cam='deny'"); C('cam').click(); ok('허용' in P('[role=alert]').inner_text() and C('file').count()==1,T+'막혀 있으면 까닭이 화면에 남음'); shot(what+'_막힘')
            g.evaluate("__cam='used'"); C('cam').click(); ok('다른 프로그램' in P('[role=alert]').inner_text(),T+'다른 프로그램이 쓰는 카메라')
            g.evaluate("__cam='blank'"); C('cam').click(); g.wait_for_timeout(300); C('shot').click(); P('[role=alert]').wait_for(timeout=12000); ok('나오지 않음' in P('[role=alert]').inner_text(),T+'화면이 안 나오면 스스로 멈추고 알림')
            g.evaluate("__cam='ok';__asked=[]"); C('cam').click(); g.wait_for_timeout(1000); ok(P(f'#{x}v').evaluate('v=>v.videoWidth')>0,T+'카메라 화면'); shot(what+'_카메라')
            if nm=='휴대폰':
                C('turn').click(); g.wait_for_timeout(700); ok(g.evaluate('__asked.join()')=='{"ideal":"environment"},{"ideal":"user"}' and P(f'#{x}v').evaluate('v=>v.videoWidth')>0,T+'앞뒤 카메라 바꾸기')
            else: ok(C('turn').count()==0,T+'앞뒤 바꾸기 단추 없음')
            box=g.evaluate(f"(()=>{{const v=document.querySelector('.page #{x}v').getBoundingClientRect(),b=document.querySelector('.page [data-act={x}shot]').getBoundingClientRect();return [v.top,b.bottom,innerHeight]}})()"); ok(box[0]>=0 and box[1]<box[2]-60,T+f'카메라 화면과 찍기 단추가 한눈에 보임 {box}')
            C('shot').click(); P('[role=alert]').wait_for(timeout=40000); ok('찾지 못함' in P('[role=alert]').inner_text(),T+'찍은 뒤 끝까지 살핌: '+P('[role=alert]').inner_text())
        if nm=='휴대폰':
            g.evaluate("localStorage.setItem('saju-camera','face '+Date.now())"); go('#/face'); g.reload(); unlock(1); ok('넘어오지 못함' in P('[role=alert]').inner_text(),'휴대폰이 앱을 닫아 사진을 잃으면 알림'); shot('사진잃음')
            g.evaluate("window.__c=0;document.querySelector('.page #fcamf').click=()=>{__c++};0"); P('[data-act=fother]').click(); g.wait_for_timeout(200); ok(g.evaluate("__c==1&&localStorage.getItem('saju-camera').startsWith('face ')"),'휴대폰 카메라 앱으로 찍기')
        c.close()
    b.close()
