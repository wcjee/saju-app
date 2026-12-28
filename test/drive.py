# 구글 드라이브 합치기 시험. 구글 로그인과 드라이브는 가짜 서버로 흉내 냄. CLIENT=test.apps.googleusercontent.com 으로 만든 docs를 8093의 saju-app 폴더로 띄움
import json,re,urllib.parse as u,time
from playwright.sync_api import sync_playwright
U='http://127.0.0.1:8093/saju-app/'; PASS='시험용 합치기 암호 1'; F={}; log=[]; mode={'popup':'ok','fail':None}
GIS="""window.google={accounts:{oauth2:{initTokenClient:o=>({requestAccessToken:a=>{window.__o=o;setTimeout(()=>{const m=window.__mode||'ok';m==='ok'?o.callback({access_token:'T',expires_in:3599,scope:o.scope}):m==='noscope'?o.callback({access_token:'T',expires_in:3599,scope:''}):o.error_callback({type:m})},50)}})}}}"""
def drive(route):
    q=route.request; p=u.urlparse(q.url); a=dict(u.parse_qsl(p.query)); H={'access-control-allow-origin':'*','access-control-allow-headers':'*','access-control-allow-methods':'*','content-type':'application/json'}
    if q.method=='OPTIONS': return route.fulfill(status=200,headers=H,body='')
    log.append((q.method,p.path)); J=lambda o,s=200:route.fulfill(status=s,headers=H,body=json.dumps(o,ensure_ascii=False))
    if mode['fail']: return J({'error':{'errors':[{'reason':mode['fail'][1]}]}},mode['fail'][0])
    if q.headers.get('authorization')!='Bearer T': return J({},401)
    if p.path.endswith('/about'): return J({'user':{'emailAddress':'virtual@example.com'}})
    m=re.search(r'/files/([^/]+)$',p.path); body=(q.post_data_buffer or b'').decode()
    if q.method=='GET' and m: return route.fulfill(status=200,headers={**H,'content-type':'text/plain; charset=utf-8'},body=F[m[1]]['text'])
    if q.method=='GET':
        k=re.search(r"value='(\w+)'",a['q'])[1]; return J({'files':[{'id':i,'name':f['name'],'appProperties':f['appProperties']} for i,f in F.items() if f['appProperties']['saju']==k and not f.get('trashed')]})
    if q.method=='PATCH' and '/upload/' in p.path: F[m[1]]['text']=body; return J({'id':m[1]})
    if q.method=='PATCH': F[m[1]].update(json.loads(body)); return J({})
    i='f%d'%len(F)
    if '/upload/' in p.path: b=q.headers['content-type'].split('boundary=')[1]; s=body.split('--'+b); F[i]={**json.loads(s[1].split('\r\n\r\n',1)[1]),'text':s[2].split('\r\n\r\n',1)[1][:-2]}
    else: F[i]=json.loads(body)
    J({'id':i})
P=lambda g,s:g.locator('.page '+s)
def ok(c,m): print(('통과 ' if c else '실패 ')+m); assert c,m
def pin(g,n='135790'):
    for c in n: g.click(f'.keys [data-n="{c}"]')
def go(g,h): g.evaluate(f"location.hash='{h}'"); g.wait_for_timeout(150)
def start(c):
    c.route('https://accounts.google.com/gsi/client',lambda r:r.fulfill(status=200,content_type='text/javascript',body=GIS)); c.route('https://www.googleapis.com/**',drive)
    g=c.new_page(); g.on('pageerror',lambda e:er.append(str(e))); g.on('console',lambda m:er.append(m.text) if m.type=='error' and '40' not in m.text else None); g.on('dialog',lambda d:d.accept())
    g.goto(U); g.wait_for_selector('.keys'); pin(g); pin(g); g.wait_for_selector('.page'); return g
def add(g,name):
    go(g,'#/add'); P(g,'#i-name').fill(name); P(g,'[data-seg="f.sex"][data-v=f]').click(); P(g,'[data-seg="f.cal"][data-v=solar]').click()
    for k,v in dict(y='1985',m='9',d='20',h='10',mi='5').items(): P(g,'#i-'+k).fill(v)
    P(g,'[data-chk=noPlace]').check(); P(g,'[data-act=saveperson]').click(); g.wait_for_selector('.page .pillars'); return g.evaluate("location.hash.split('/')[2]")
def setpass(g,w=PASS): go(g,'#/data'); P(g,'#sp').fill(w); P(g,'#sp2').fill(w); P(g,'[data-act=setpass]').click(); g.wait_for_selector('.page [data-act=gsync]'); g.wait_for_timeout(300)
def sync(g): go(g,'#/data'); P(g,'[data-act=gsync]').click(); g.wait_for_timeout(1600); return g.inner_text('#toast')
er=[]
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/opt/pw-browsers/chromium-1243/chrome-linux64/chrome'); A=b.new_context(viewport={'width':1300,'height':850}); B=b.new_context(viewport={'width':360,'height':740},is_mobile=True,has_touch=True)
    a=start(A); m=start(B); i=add(a,'가상 갑'); setpass(a); setpass(m)
    print(sync(a)); ok([f['name'] for f in F.values()][0]=='사주풀이_앱자료' and len(F)==3 and '가상' not in json.dumps(F,ensure_ascii=False),'PC에서 한 번 눌러 폴더·자료·백업 저장, 이름은 보이지 않음'); a.screenshot(path='/tmp/s/g1.png')
    go(m,'#/people'); P(m,'[data-in=q]').fill('가상'); m.screenshot(path='/tmp/s/g0.png'); P(m,'[data-act=gsync]').click(); m.wait_for_timeout(1600); ok(P(m,'.person').count()==1,'휴대폰에서 한 번 눌러 PC 자료가 나옴: '+m.inner_text('#toast')); go(m,'#/data'); m.screenshot(path='/tmp/s/g2.png',full_page=True)
    go(m,f'#/edit/{i}'); P(m,'#i-memo').fill('휴대폰 메모'); P(m,'[data-act=saveperson]').click(); m.wait_for_timeout(4800); go(m,'#/data'); ok('0건' in m.locator('.page').inner_text(),'연결 중에는 고친 뒤 저절로 올림')
    sync(a); go(a,f'#/p/{i}/chart'); ok('휴대폰 메모' in a.locator('.page').inner_text(),'PC에도 반영'); ok(len(F)==5,'파일은 기기마다 하나, 백업은 하루 하나')
    a.evaluate("0"); go(a,f'#/edit/{i}'); P(a,'#i-h').fill('11'); P(a,'[data-act=saveperson]').click(); go(m,f'#/edit/{i}'); P(m,'#i-h').fill('22'); P(m,'[data-act=saveperson]').click(); a.wait_for_timeout(5500); sync(m); sync(a); go(a,'#/merge'); go(m,'#/merge'); n=P(a,'[data-act=keep]').count()+P(m,'[data-act=keep]').count(); ok(n>=2,'같은 항목을 다르게 고치면 고르게 함'); g,h=(a,m) if P(a,'[data-act=keep]').count() else (m,a); P(g,'[data-act=keep][data-o="0"]').click(); g.wait_for_timeout(300); sync(g); sync(h); sync(g); go(g,'#/merge'); go(h,'#/merge'); ok(P(g,'[data-act=keep]').count()+P(h,'[data-act=keep]').count()==0,'고른 뒤 두 기기 모두 정리됨')
    for x in (a,m): x.reload(); x.wait_for_selector('.keys'); pin(x); x.wait_for_selector('.page'); x.wait_for_timeout(400)
    go(m,'#/people'); P(m,'[data-in=q]').fill('가상'); ok(P(m,'.person').count()==1,'다시 열어도 자료·비밀번호·합치기 암호 유지'); sync(m); ok(m.evaluate("__o.login_hint")=='virtual@example.com','다음부터 같은 계정으로 바로 연결')
    mode['fail']=(403,'accessNotConfigured'); ok('Drive API' in sync(m),'Drive API가 꺼진 경우 안내'); mode['fail']=(401,'x'); ok('한 번 더' in sync(m),'연결이 끝난 경우 안내'); mode['fail']=None
    m.evaluate("__mode='noscope'"); ok('허용해야' in sync(m),'권한을 빼면 안내'); m.evaluate("__mode='popup_failed_to_open'"); sync(m); ok(P(m,'[data-act=gredir]').count()==1,'창이 안 열리면 다른 방법 단추'); m.screenshot(path='/tmp/s/g3.png')
    seen=[]
    def auth(r): q=dict(u.parse_qsl(u.urlparse(r.request.url).query)); seen.append(q); r.fulfill(status=302,headers={'location':q['redirect_uri']+'#'+u.urlencode({'state':q['state'],'access_token':'T','expires_in':3599,'scope':q['scope']})})
    B.route('https://accounts.google.com/o/oauth2/**',auth); P(m,'[data-act=gredir]').click(); m.wait_for_selector('.keys'); ok(seen[0]['redirect_uri']==U and 'access_token' not in m.url,'구글을 다녀오면 주소에서 연결표를 지움'); n=len(log); pin(m); m.wait_for_timeout(2000); ok(len(log)>n and '합치지 못함' not in m.inner_text('#toast'),'비밀번호를 넣으면 이어서 합침')
    m.goto(U+'?x#access_token=EVIL&state=zz&scope=https://www.googleapis.com/auth/drive.file&expires_in=999'); m.wait_for_selector('.keys'); ok('쓰지 않음' in m.inner_text('#lockt'),'남이 만든 주소의 연결표는 쓰지 않음')
    c=b.new_context(); g=start(c); setpass(g,'다른 암호 1234567'); ok('암호가 다르' in sync(g),'암호가 다르면 알림: '+g.inner_text('#toast')); print('화면 오류',er)
