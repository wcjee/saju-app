# 관상 시험(휴대폰·PC 크기). 드라이브는 가짜 서버. 사용: face.py 주소 얼굴사진 모델파일 [화면 저장 폴더]. 주소의 docs는 CLIENT=test.apps.googleusercontent.com 으로 만듦
import io,json,re,sys,urllib.parse as u
from PIL import Image
from playwright.sync_api import sync_playwright
U,PH,MODEL=sys.argv[1:4]; S=sys.argv[4] if len(sys.argv)>4 else None; F={}; ext=[]; er=[]; n=[0]; mv=[False]
GIS="window.google={accounts:{oauth2:{initTokenClient:o=>({requestAccessToken:()=>setTimeout(()=>window.__pop?o.error_callback({type:'popup_failed_to_open'}):o.callback({access_token:'T',expires_in:3599,scope:o.scope}),30)})}}}"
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
exif=Image.Exif(); exif[0x010F]='TESTCAM'; ph=Image.open(PH).convert('RGB'); buf=io.BytesIO(); ph.save(buf,'JPEG',exif=exif,quality=92); GOOD=buf.getvalue()
def jpg(im): b=io.BytesIO(); im.save(b,'JPEG'); return b.getvalue()
w=ph.width; hd=ph.crop((int(w*.26),0,int(w*.62),int(w*.42))); two=Image.new('RGB',(hd.width*2,hd.height)); two.paste(hd,(0,0)); two.paste(hd,(hd.width,0)); two=two.resize((two.width*2,two.height*2)); TWO=jpg(two); NOFACE=jpg(Image.new('RGB',(600,600),'#789')); 
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/opt/pw-browsers/chromium-1243/chrome-linux64/chrome',args=['--use-fake-ui-for-media-stream','--use-fake-device-for-media-stream'])
    for nm,o in {'휴대폰':dict(viewport={'width':360,'height':740},is_mobile=True,has_touch=True,device_scale_factor=2),'PC':dict(viewport={'width':1300,'height':850})}.items():
        c=b.new_context(**o); F.clear(); ext.clear()
        c.route('**/*',lambda r:(ext.append(r.request.url),r.abort()) if not r.request.url.startswith(U.rsplit('/',2)[0]) else r.continue_())
        c.route('https://accounts.google.com/gsi/client',lambda r:r.fulfill(status=200,content_type='text/javascript',body=GIS)); c.route('https://www.googleapis.com/**',drive)
        got=[]; c.route('https://storage.googleapis.com/**',lambda r:(got.append((r.request.method,r.request.post_data)),r.fulfill(status=200,headers={'access-control-allow-origin':'*'},body=open(MODEL,'rb').read())))
        g=c.new_page(); g.on('pageerror',lambda e:er.append(str(e))); g.on('console',lambda x:er.append(x.text) if x.type=='error' and '404' not in x.text else None); g.on('dialog',lambda d:d.accept()); P=lambda s,**k:g.locator('.page '+s,**k)
        def go(h): g.evaluate(f"location.hash='{h}'"); g.wait_for_timeout(200)
        def look(t):
            w=g.evaluate("[document.documentElement.scrollWidth-innerWidth,...[...document.querySelectorAll('.page *')].filter(e=>e.scrollWidth>e.clientWidth+1&&e.clientWidth&&getComputedStyle(e).display!='inline').map(e=>e.className+':'+e.innerText.slice(0,20))]"); ok(w[0]<=0 and len(w)==1,f'{nm} {t} 가로 넘침 없음 {w}')
            if S: h=g.evaluate("document.querySelector('.page').scrollHeight"); s=g.viewport_size; g.set_viewport_size({'width':s['width'],'height':min(h,4200)}); g.screenshot(path=f'{S}/{nm}_{t}.png'); g.set_viewport_size(s)
        def pick(d): P('#ffilef').set_input_files({'name':'a.jpg','mimeType':'image/jpeg','buffer':d}); g.wait_for_timeout(60); P('[role=status]').wait_for(state='detached',timeout=60000); g.wait_for_timeout(300)
        g.goto(U); g.wait_for_selector('.keys')
        for _ in range(2):
            for k in '135790': g.click(f'.keys [data-n="{k}"]')
        g.wait_for_selector('.page'); go('#/add'); P('#i-name').fill('가상 갑'); P('[data-seg="f.sex"][data-v=f]').click(); P('[data-seg="f.cal"][data-v=solar]').click()
        for k,v in dict(y='1985',m='9',d='20',h='10',mi='5').items(): P('#i-'+k).fill(v)
        P('[data-chk=noPlace]').check(); P('[data-act=saveperson]').click(); g.wait_for_selector('.page .pillars'); pid=g.evaluate("location.hash.split('/')[2]")
        g.locator('.foot:visible a',has_text='관상').click(); g.wait_for_timeout(200); look('넣기'); P('#fw').select_option(pid)
        g.wait_for_timeout(500); pick(NOFACE); ok('찾지 못함' in P('[role=alert]').inner_text(),'얼굴 없음 안내: '+P('[role=alert]').inner_text()); pick(TWO); ok('둘 이상' in P('[role=alert]').inner_text(),'두 얼굴 안내: '+P('[role=alert]').inner_text()+g.url)
        pick(GOOD); ok(g.url.endswith('#/face/new'),'정면 얼굴을 찾음: '+g.inner_text('#toast')); look('고르기')
        P('[data-act=fread]').click(); g.wait_for_timeout(200); ok('머리선' in g.inner_text('#toast') and g.url.endswith('/new'),'머리선을 맞추기 전에는 넘어가지 않음')
        h=P('#fh span'); h.scroll_into_view_if_needed(); x=h.bounding_box(); a0=float(P('#fh').get_attribute('aria-valuenow')); X,Y=x['x']+20,x['y']+20
        if nm=='휴대폰': d=c.new_cdp_session(g); [d.send('Input.dispatchTouchEvent',{'type':t,'touchPoints':[] if t=='touchEnd' else [{'x':X,'y':Y+dy}]}) for t,dy in [('touchStart',0),('touchMove',-12),('touchMove',-25),('touchEnd',0)]]
        else: g.mouse.move(X,Y); g.mouse.down(); g.mouse.move(X,Y-25,steps=4); g.mouse.up()
        a1=float(P('#fh').get_attribute('aria-valuenow')); ok(a1<a0,f'머리선 끌기 {a0} → {a1}'); P('#fh').focus(); g.keyboard.press('ArrowDown')
        for k,v in dict(form='square',brow='long',line='rise',eye='big',nose='mid',cheek='high',lips='even',chin='round',ear='lobe').items(): P(f'[data-seg="fp.{k}"][data-v={v}]').click()
        P('[data-act=fread]').click(); g.wait_for_timeout(300); T=P('.body').inner_text(); ok(all(w in T for w in ['한마디로 보면','쇠의 얼굴이 뜻하는 것','눈보다 긴 눈썹','옛사람이 그렇게 본 까닭','부위끼리의 어울림','세 구간의 길이','맺는말','열두 자리의 이치','AI가 작성한']) and '풀이하지 않' not in T,'고른 모양을 하나로 엮은 풀이가 나옴'); P('details',has_text='차례').first.evaluate('e=>e.open=true'); P('[data-act=fgo]',has_text='맺는말').click(); g.wait_for_timeout(900); ok(P('h2',has_text='맺는말').evaluate('e=>{const r=e.getBoundingClientRect();return r.top>=0&&r.top<innerHeight}'),'차례를 누르면 그 자리로 감'); ok(P('.like img').count()>=6 and g.evaluate("async()=>{for(const i of document.querySelectorAll('.page .like img')){i.loading='eager';await i.decode()}return [...document.querySelectorAll('.page .like img')].every(i=>i.naturalWidth==240)}"),'옛 초상이 보임'); look('풀이')
        for e in P('details').all(): e.evaluate('e=>e.open=true')
        look('풀이_근거'); ok(not [z for z in ext if 'accounts.google' not in z],f'사진을 살피는 동안 밖으로 나간 요청 없음 {ext}'); ok(got==[('GET',None)],'모델은 한 번만 받고 아무것도 보내지 않음'); ok(not F,'보관을 누르기 전에는 저장하지 않음')
        g.evaluate('__pop=1'); P('[data-act=fsave]').click(); g.wait_for_timeout(600); ok('먼저 연결' in g.inner_text('#toast') and P('[data-act=fsave]').count()==1,'구글 창이 막히면 안내하고 풀이는 남음'); g.evaluate('__pop=0')
        P('[data-act=fsave]').click(); g.wait_for_timeout(1200); fs=[f for f in F.values() if f['appProperties']['saju']=='face']; ds=[i for i,f in F.items() if f['appProperties']['saju']=='facedir']
        ok(len(fs)==1 and len(ds)==1 and F[ds[0]]['name']=='관상' and fs[0]['parents']==ds and re.fullmatch(r'\d{10}_관상\.jpg',fs[0]['name']),'관상 폴더에 저장: '+fs[0]['name']); im=Image.open(io.BytesIO(fs[0]['bin'])); ok(im.format=='JPEG' and im.size==ph.size and not dict(im.getexif()),'일반 사진이며 딸린 정보가 빠짐'); ok('한 번 옮겨야' in P('.body').inner_text(),'폴더 옮기기 안내'); look('보관')
        F[ds[0]]['parents']=['SAJU']; go('#/face'); pick(GOOD); P('[data-face=hide]').check(); P('[data-act=fread]').click(); g.wait_for_timeout(200); ok('세 구간의 길이' not in P('.body').inner_text(),'머리선이 가려지면 세 구간을 뺌'); P('[data-act=fsave]').click(); g.wait_for_timeout(1000); fs=[f for f in F.values() if f['appProperties']['saju']=='face']; ok(len(fs)==2 and fs[1]['parents']==ds and '옮겨야' not in P('.body').inner_text(),'폴더를 옮긴 뒤에도 같은 폴더에 저장')
        go('#/face'); pick(GOOD); P('[data-face=hide]').check(); P('[data-act=fread]').click(); g.wait_for_timeout(200); P('[data-act=fkeep]').click(); g.wait_for_timeout(300); ok('사진 없이' in P('.body').inner_text() and len([f for f in F.values() if f['appProperties']['saju']=='face'])==2,'사진 없이 풀이만 보관함'); P('a.btn[href$="/total"]').click(); g.wait_for_timeout(200); ok(P('.have .on').count()==2 and '얼굴형을 고르지 않아' in P('.body').inner_text(),'보관한 관상이 총괄 풀이에 들어감'); look('총괄'); go('#/face'); P('.person').first.click(); g.wait_for_timeout(200); P('[data-act=fdel]').click(); g.wait_for_timeout(300); ok(P('.person').count()==2,'사진 없는 기록 삭제')
        go('#/face'); look('기록'); ok(P('.person').count()==2,'기록 2건'); P('.person').last.click(); g.wait_for_timeout(900); ok(P('#fs').count()==1,'보관한 사진을 드라이브에서 불러옴'); look('기록보기'); P('[data-act=fdel]').click(); g.wait_for_timeout(500); ok(P('.person').count()==1 and sum(bool(f.get('trashed')) for f in F.values())==1,'사진과 기록 삭제')
        c.set_offline(True) if nm=='PC' else None
        go(f'#/edit/{pid}') if nm=='휴대폰' else go('#/face')
        if nm=='휴대폰': P('[data-act=delperson]').click(); g.wait_for_timeout(800); go('#/face'); ok(P('.person').count()==0 and sum(bool(f.get('trashed')) for f in F.values())==2,'인물을 지울 때 사진도 함께 지움')
        else:
            g.reload(); g.wait_for_selector('.keys'); [g.click(f'.keys [data-n="{k}"]') for k in '135790']; g.wait_for_selector('.page'); go('#/face'); pick(GOOD); ok(g.url.endswith('/new'),'인터넷 없이도 얼굴을 찾음'); c.set_offline(False)
            go('#/face'); P('[data-act=fcam]').click(); g.wait_for_timeout(1200); ok(P('#fv').evaluate('v=>v.videoWidth')>0,'PC 카메라 화면'); P('[data-act=fshot]').click(); g.wait_for_timeout(2500); ok('찾지 못함' in P('[role=alert]').inner_text(),'PC 카메라로 찍음(가짜 화면이라 얼굴 없음)')
            P('[data-act=fcam]').click(); g.wait_for_timeout(600); go('#/people'); go('#/face'); ok(P('#fv').count()==0,'화면을 떠나면 카메라를 끔')
        go('#/people'); look('인물')
    print('화면 오류',er); sys.exit(1 if [e for e in er if '불러' not in e and 'ERR_INTERNET' not in e] else 0)
