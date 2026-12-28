# 손금 시험(휴대폰·PC 크기). 드라이브는 가짜 서버. 사용: palm.py 주소 손바닥사진(한 손) 손등사진(두 손) 모델파일 [화면 저장 폴더]. 주소의 docs는 CLIENT=test.apps.googleusercontent.com 으로 만듦
import io,json,re,sys,time,urllib.parse as u
from PIL import Image,ImageOps
from playwright.sync_api import sync_playwright
U,PH,BACK,MODEL=sys.argv[1:5]; S=sys.argv[5] if len(sys.argv)>5 else None; F={}; ext=[]; er=[]; n=[0]
GIS="window.google={accounts:{oauth2:{initTokenClient:o=>({requestAccessToken:()=>setTimeout(()=>o.callback({access_token:'T',expires_in:3599,scope:o.scope}),30)})}}}"
def ok(c,m): print(('통과 ' if c else '실패 ')+m); assert c,m
def drive(r):
    q=r.request; p=u.urlparse(q.url); a=dict(u.parse_qsl(p.query)); H={'access-control-allow-origin':'*','access-control-allow-headers':'*','access-control-allow-methods':'*'}
    if q.method=='OPTIONS': return r.fulfill(status=200,headers=H,body='')
    J=lambda o,s=200:r.fulfill(status=s,headers={**H,'content-type':'application/json'},body=json.dumps(o)); m=re.search(r'/files/([^/]+)$',p.path); b=q.post_data_buffer or b''
    if p.path.endswith('/about'): return J({'user':{'emailAddress':'virtual@example.com'}})
    if q.method=='GET' and m: return r.fulfill(status=200,headers={**H,'content-type':'image/jpeg'},body=F[m[1]]['bin']) if m[1] in F and not F[m[1]].get('trashed') else J({},404)
    if q.method=='GET': k=re.search(r"value='(\w+)'",a['q'])[1]; return J({'files':[{'id':i,'parents':f['parents'],'appProperties':f['appProperties']} for i,f in F.items() if f['appProperties']['saju']==k and not f.get('trashed')]})
    if q.method=='PATCH': d=json.loads(b); f=F[m[1]]; f['appProperties'].update(d.pop('appProperties',{})); f.update(d); return J({})
    n[0]+=1; i='f%d'%n[0]
    if '/upload/' in p.path: w=q.headers['content-type'].split('boundary=')[1].encode(); s=b.split(b'--'+w); F[i]={**json.loads(s[1].split(b'\r\n\r\n',1)[1]),'bin':s[2].split(b'\r\n\r\n',1)[1][:-2]}
    else: F[i]={'parents':['ROOT'],**json.loads(b)}
    J({'id':i,'parents':F[i]['parents']})
def jpg(im,**k): b=io.BytesIO(); im.save(b,'JPEG',quality=92,**k); return b.getvalue()
exif=Image.Exif(); exif[0x010F]='TESTCAM'; ph=Image.open(PH).convert('RGB'); GOOD=jpg(ph,exif=exif); OTHER=jpg(ImageOps.mirror(ph)); bk=Image.open(BACK).convert('RGB'); bk=bk.resize((bk.width*2,bk.height*2)); TWO=jpg(bk); BK=jpg(bk.crop((0,0,bk.width//2,bk.height))); NONE=jpg(Image.new('RGB',(600,600),'#789'))
of=lambda k:[f for f in F.values() if f['appProperties']['saju']==k]
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/opt/pw-browsers/chromium-1243/chrome-linux64/chrome',args=['--use-fake-ui-for-media-stream','--use-fake-device-for-media-stream'])
    for nm,o in {'휴대폰':dict(viewport={'width':360,'height':740},is_mobile=True,has_touch=True,device_scale_factor=2),'PC':dict(viewport={'width':1300,'height':850})}.items():
        c=b.new_context(**o); F.clear(); ext.clear()
        c.route('**/*',lambda r:(ext.append(r.request.url),r.abort()) if not r.request.url.startswith(U.rsplit('/',2)[0]) else r.continue_())
        c.route('https://accounts.google.com/gsi/client',lambda r:r.fulfill(status=200,content_type='text/javascript',body=GIS)); c.route('https://www.googleapis.com/**',drive)
        got=[]; c.route('https://storage.googleapis.com/**',lambda r:(got.append((r.request.method,r.request.post_data)),r.fulfill(status=200,headers={'access-control-allow-origin':'*'},body=open(MODEL,'rb').read())))
        g=c.new_page(); g.on('pageerror',lambda e:er.append(str(e))); g.on('console',lambda x:er.append(x.text) if x.type=='error' and '404' not in x.text else None); g.on('dialog',lambda d:d.accept()); g.set_default_timeout(8000); P=lambda s,**k:g.locator(".page "+s,**k); T=lambda:g.inner_text('#toast')
        def go(h): g.evaluate(f"location.hash='{h}'"); g.wait_for_timeout(200)
        def look(t):
            w=g.evaluate("[document.documentElement.scrollWidth-innerWidth,...[...document.querySelectorAll('.page *')].filter(e=>e.scrollWidth>e.clientWidth+1&&e.clientWidth&&getComputedStyle(e).display!='inline').map(e=>e.className+':'+e.innerText.slice(0,20))]"); ok(w[0]<=0 and len(w)==1,f'{nm} {t} 가로 넘침 없음 {w}')
            if S: h=g.evaluate("document.querySelector('.page').scrollHeight"); s=g.viewport_size; g.set_viewport_size({'width':s['width'],'height':min(h,4200)}); g.screenshot(path=f'{S}/{nm}_{t}.png'); g.set_viewport_size(s)
        def pick(d): P('#pfilef').set_input_files({'name':'a.jpg','mimeType':'image/jpeg','buffer':d}); g.wait_for_timeout(60); P('[role=status]').wait_for(state='detached',timeout=60000); g.wait_for_timeout(300)
        def sel(**k):
            for a,v in k.items():
                if not P(f'[data-act=pfix][data-k={a}][aria-expanded=true]').count(): P(f'[data-act=pfix][data-k={a}]').click(); g.wait_for_timeout(80)
                b=P(f'[data-seg="pp.{a}"][data-v={v}]')
                if b.get_attribute('aria-pressed')!='true': b.click()
                g.wait_for_timeout(80)
        g.goto(U); g.wait_for_selector('.keys')
        for _ in range(2):
            for k in '135790': g.click(f'.keys [data-n="{k}"]')
        g.wait_for_selector('.page'); go('#/add'); P('#i-name').fill('가상 갑'); P('[data-seg="f.sex"][data-v=f]').click(); P('[data-seg="f.cal"][data-v=solar]').click()
        for k,v in dict(y='1985',m='9',d='20',h='10',mi='5').items(): P('#i-'+k).fill(v)
        P('[data-chk=noPlace]').check(); P('[data-act=saveperson]').click(); g.wait_for_selector('.page .pillars'); pid=g.evaluate("location.hash.split('/')[2]")
        g.locator('.foot:visible a',has_text='관상·손금').click(); g.wait_for_timeout(200); look('관상넣기'); P('.kinds a',has_text='손금').first.click(); g.wait_for_timeout(200); look('손금넣기'); ok(g.locator('.foot:visible a[aria-current]').inner_text().strip()=='관상·손금','아래 메뉴 표시')
        P('#pw').select_option(pid); pick(NONE); ok('찾지 못함' in P('[role=alert]').inner_text(),'손 없음: '+P('[role=alert]').inner_text()); pick(TWO); ok('둘 이상' in P('[role=alert]').inner_text(),'두 손: '+P('[role=alert]').inner_text()); pick(BK); ok('손등' in P('[role=alert]').inner_text(),'손등: '+P('[role=alert]').inner_text())
        HAND=lambda:P('[data-seg="pp.hand"][aria-pressed=true]').text_content(); got_=lambda:P('.h2').all_inner_texts()
        t0=time.time(); pick(GOOD); ok(g.url.endswith('#/palm/read'),f'찍자마자 풀이가 나옴 {time.time()-t0:.1f}초'); h1=HAND(); t=P('.body').inner_text(); print(got_()); ok('앱이 사진에서 찾은' in t and all(x in t for x in ['감정선','두뇌선','생명선','수명과 관계가 없습니다','AI가 작성한']),'선을 찾고 풀이함'); look('손금바로풀이')
        P('details summary').first.click(); a=P('#pc').evaluate('c=>c.toDataURL()'); P('[data-palm=mark]').uncheck(); b1=P('#pc').evaluate('c=>c.toDataURL()'); P('[data-palm=bold]').check(); b2=P('#pc').evaluate('c=>c.toDataURL()'); ok(len({a,b1,b2})==3,'찾은 선과 진하게 보기를 켜고 끔'); P('[data-palm=mark]').check()
        P('[data-act=ppen][data-k=heart]').click(); g.wait_for_timeout(100); bx=P('#pc').bounding_box(); q=lambda x,y:(bx['x']+bx['width']*(x if h1=='왼손' else 1-x),bx['y']+bx['height']*y); look('선긋기'); g.wait_for_timeout(100); bx=P('#pc').bounding_box(); ok(bx['y']>=0 and bx['y']+bx['height']<=g.viewport_size['height'],'긋는 동안 사진이 한눈에 보임')
        y0=g.evaluate('scrollY'); g.mouse.move(*q(.85,.35)); g.mouse.down(); [g.mouse.move(*q(.85-.045*i,.35-.018*i)) for i in range(1,12)]; g.mouse.up(); g.wait_for_timeout(200); ok('고침' in T() and P('[data-act=ppen][aria-pressed=true]').count()==0 and '직접 그은' in P('.body').evaluate('e=>e.textContent'),'선을 그으면 풀이가 바뀜: '+got_()[0].replace(chr(10),' ')); look('선그은뒤')
        P('[data-act=pfix][data-k=heart]').click(); g.wait_for_timeout(100); e=g.evaluate("(()=>{const c=document.querySelector('.page [data-part=heart]').getBoundingClientRect(),b=document.querySelector('.page [data-seg=\"pp.heart\"]').getBoundingClientRect();return [c.top,b.bottom,innerHeight]})()"); ok(e[1]-e[0]<e[2],f'고칠 때 사진과 고르기가 한 화면에 들어옴 {[round(x) for x in e]}'); look('손금고치기')
        P('[data-act=pone]').click(); g.wait_for_timeout(100); ok(P('[data-act=pfix][data-k=heart]').count()==0 and P('[data-act=pfix][data-k=one]').count()==1,'한 줄이면 두 선을 묻지 않음'); sel(one='two'); y0=g.evaluate("document.querySelector('.page [data-act=pfix][data-k=start]').getBoundingClientRect().top+scrollY+document.querySelector('.page').scrollTop")
        sel(heart='index',start='near',slope='flat',life='low',fate='life'); t=P('.body').inner_text(); ok(all(x in t for x in ['한결같고 낭만적인','빠르게 판단하는','풀이가 갈립니다','풀이하지 않습니다','수명과 관계가 없습니다','스스로 애써서','AI가 작성한']),'고친 모양으로 풀이가 바뀜')
        for e in P('details').all(): e.evaluate('e=>e.open=true')
        look('손금풀이'); ok(not ext,f'살피는 동안 밖으로 나간 요청 없음 {ext}'); ok(got==[('GET',None)],'모델은 한 번만 받고 아무것도 보내지 않음'); ok(not F,'보관을 누르기 전에는 저장하지 않음')
        P('[data-act=psave]').click(); g.wait_for_timeout(1200); f=of('palm'); d=[i for i,x in F.items() if x['appProperties']['saju']=='facedir']; e=[i for i,x in F.items() if x['appProperties']['saju']=='palmdir']
        ok(len(f)==len(d)==len(e)==1 and F[e[0]]['parents']==d and F[e[0]]['name']=='손금' and f[0]['parents']==e and re.fullmatch(r'\d{10}_손금\.jpg',f[0]['name']),'관상 폴더 안 손금 폴더에 저장: '+f[0]['name'])
        im=Image.open(io.BytesIO(f[0]['bin'])); ok(im.format=='JPEG' and not dict(im.getexif()) and im.size==(P('#pc').evaluate('c=>c.width'),P('#pc').evaluate('c=>c.height')),f'딸린 정보 없이 손바닥만 저장 {im.size}'); look('손금보관')
        if S: im.save(f'{S}/{nm}_저장된사진.jpg')
        go('#/palm'); pick(OTHER); h2=HAND(); ok({h1,h2}=={'왼손','오른손'},f'좌우를 뒤집으면 다른 손으로 봄 {h1} {h2}'); look('다른손고르기'); sel(heart='gap',fate='none'); P('[data-act=psave]').click(); g.wait_for_timeout(1000); ok(len(of('palm'))==2 and len(of('palmdir'))==1 and len(of('facedir'))==1,'두 번째 사진도 같은 폴더에 저장')
        go('#/palm'); look('손금기록'); P('.person').last.click(); g.wait_for_timeout(900); ok(P('#ps').count()==1 and '두 손 견주기' in P('.body').inner_text(),'보관한 사진과 두 손 견주기'); look('손금기록보기'); P('[data-act=pdel]').click(); g.wait_for_timeout(500); ok(P('.person').count()==1 and sum(bool(x.get('trashed')) for x in F.values())==1,'사진과 기록 삭제')
        go('#/face'); ok(P('.person').count()==0,'관상 기록과 섞이지 않음')
        if nm=='PC':
            c.set_offline(True); g.reload(); g.wait_for_selector('.keys'); [g.click(f'.keys [data-n="{k}"]') for k in '135790']; g.wait_for_selector('.page'); go('#/palm'); pick(GOOD); ok(g.url.endswith('/read'),'인터넷 없이도 손을 찾음'); c.set_offline(False)
            go('#/palm'); P('[data-act=pcam]').click(); g.wait_for_timeout(1200); ok(P('#pv').evaluate('v=>v.videoWidth')>0,'PC 카메라 화면'); P('[data-act=pshot]').click(); g.wait_for_timeout(2500); ok('찾지 못함' in P('[role=alert]').inner_text(),'PC 카메라로 찍음(가짜 화면이라 손 없음)')
            P('[data-act=pcam]').click(); g.wait_for_timeout(600); go('#/face'); go('#/palm'); ok(P('#pv').count()==0,'화면을 떠나면 카메라를 끔')
        go(f'#/edit/{pid}'); P('[data-act=delperson]').click(); g.wait_for_timeout(800); go('#/palm'); ok(P('.person').count()==0 and sum(bool(x.get('trashed')) for x in F.values())==2,'인물을 지울 때 손금 사진도 함께 지움')
    er=[e for e in er if 'INFO:' not in e and 'ERR_INTERNET' not in e]; print('화면 오류',er); sys.exit(1 if er else 0)
