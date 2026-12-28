# 실제 브라우저 시험: 두 기기 합치기, 충돌, AI(가짜 응답), 비밀번호 변경, 삭제. 먼저 build.mjs를 돌리고 docs를 8090의 saju-app 폴더로 띄움
import json,sys
from playwright.sync_api import sync_playwright
sys.path.insert(0,'/tmp')
CH='/opt/pw-browsers/chromium-1243/chrome-linux64/chrome'; U='http://127.0.0.1:8090/saju-app/'; PASS='시험용 합치기 암호 1'
def pin(g,n='135790'):
    for c in n: g.click(f'.keys [data-n="{c}"]')
def start(g,n='135790'): g.goto(U); g.wait_for_selector('.keys'); pin(g,n); pin(g,n); g.wait_for_selector('.page')
P=lambda g,s:g.locator('.page '+s)
def go(g,h): g.evaluate(f"location.hash='{h}'"); g.wait_for_timeout(150)
def add(g,name,h='10'):
    go(g,'#/add'); P(g,'#i-name').fill(name); P(g,'[data-seg="f.sex"][data-v=f]').click(); P(g,'[data-seg="f.cal"][data-v=solar]').click()
    for k,v in dict(y='1985',m='9',d='20',h=h,mi='5').items(): P(g,'#i-'+k).fill(v)
    P(g,'#i-pq').fill('강릉'); P(g,'.places button').first.click(); P(g,'[data-act=saveperson]').click(); g.wait_for_selector('.page .pillars'); return g.evaluate("location.hash.split('/')[2]")
def edit(g,i,k,v): go(g,f'#/edit/{i}'); P(g,'#i-'+k).fill(v); P(g,'[data-act=saveperson]').click(); g.wait_for_selector('.page .pillars')
def setpass(g): go(g,'#/data'); P(g,'#sp').fill(PASS); P(g,'#sp2').fill(PASS); P(g,'[data-act=setpass]').click(); g.wait_for_selector('.page [data-act=chpass]')
OPFS="window.showDirectoryPicker=async()=>navigator.storage.getDirectory()"
LS="(async()=>{const o={};const w=async(d,p)=>{for await(const[n,h]of d.entries())h.kind==='file'?o[p+n]=await(await h.getFile()).text():await w(h,p+n+'/')};await w(await navigator.storage.getDirectory(),'');return o})()"
PUT="async([n,t])=>{const f=await(await navigator.storage.getDirectory()).getFileHandle(n,{create:true}),w=await f.createWritable();await w.write(t);await w.close()}"
def wait(g,js,n=80):
    for _ in range(n):
        if g.evaluate(js): return
        g.wait_for_timeout(100)
    raise SystemExit('시간 초과: '+js+' / '+g.locator('body').inner_text()[-400:])
def ok(c,m): print(('통과 ' if c else '실패 ')+m); assert c,m
sent=[]
def ai(route):
    b=json.loads(route.request.post_data); sent.append(b); chk='bad' in json.dumps(b['output_config'])
    n=len(sent)
    if chk: out={'bad':[]}
    elif n==1: out={'paragraphs':[{'title':'성향','text':'차분히 살피는 편으로 봅니다.','basis':['일간']},{'title':'흐름','text':'올해는 반드시 합격합니다.','basis':['일간']}]}
    else: out={'paragraphs':[{'title':'흐름','text':'배운 것을 꾸준히 쓰는 편이 어울리는 것으로 봅니다.','basis':['일간']}]}
    ev=[('message_start',{'message':{'id':'m','type':'message','role':'assistant','model':b['model'],'content':[],'stop_reason':None,'stop_sequence':None,'usage':{'input_tokens':1,'output_tokens':1}}}),('content_block_start',{'index':0,'content_block':{'type':'text','text':''}}),('content_block_delta',{'index':0,'delta':{'type':'text_delta','text':json.dumps(out,ensure_ascii=False)}}),('content_block_stop',{'index':0}),('message_delta',{'delta':{'stop_reason':'end_turn','stop_sequence':None},'usage':{'output_tokens':5}}),('message_stop',{})]
    route.fulfill(status=200,headers={'content-type':'text/event-stream','access-control-allow-origin':'*'},body=''.join(f'event: {t}\ndata: {json.dumps({"type":t,**d},ensure_ascii=False)}\n\n' for t,d in ev))
with sync_playwright() as p:
    b=p.chromium.launch(executable_path=CH); errs=[]
    A=b.new_context(viewport={'width':1300,'height':850}); B=b.new_context(viewport={'width':390,'height':844},has_touch=True,is_mobile=True,accept_downloads=True)
    a=A.new_page(); m=B.new_page(); a.add_init_script(OPFS); m.add_init_script("navigator.canShare=()=>true;navigator.share=async o=>{window.__f=[o.files[0].name,await o.files[0].text()]}")
    for g in (a,m): g.on('pageerror',lambda e:errs.append(str(e))); g.on('console',lambda x:errs.append(x.text) if x.type=='error' else None); g.on('dialog',lambda d:d.accept())
    start(a); start(m,'246802'); i1=add(a,'가상 갑'); i2=add(a,'가상 을'); setpass(a); setpass(m)
    def sync(): P(a,'[data-act=syncdir]').click(); a.wait_for_timeout(1800)
    def push(): go(m,'#/data'); P(m,'[data-act=push]').click(); wait(m,'!!window.__f'); f=m.evaluate('window.__f'); m.evaluate('window.__f=null'); a.evaluate(PUT,f); return f
    def pull(): 
        go(m,'#/data'); fs=[(n,t) for n,t in a.evaluate(LS).items() if n.startswith('사주풀이_자료_PC')]
        P(m,'#pullf').set_input_files([{'name':n,'mimeType':'text/plain','buffer':t.encode()} for n,t in fs]); m.wait_for_timeout(1800)
    sync(); f=a.evaluate(LS); print(list(f)); ok(any(n.startswith('백업/') for n in f) and '가상' not in json.dumps(f,ensure_ascii=False),'PC 저장과 백업, 파일에 이름이 보이지 않음')
    pull(); go(m,'#/people'); P(m,'[data-in=q]').fill('가상'); ok(P(m,'.person').count()==2,'휴대폰이 PC 자료를 받음')
    edit(m,i1,'memo','휴대폰에서 적음'); edit(a,i1,'name','가상 갑 고침'); push(); go(a,'#/data'); sync(); go(a,f'#/p/{i1}/chart'); t=a.locator('.page'); ok('휴대폰에서 적음' in t.inner_text() and '가상 갑 고침' in t.inner_text(),'서로 다른 항목은 자동으로 합침')
    pull(); edit(a,i2,'h','11'); edit(m,i2,'h','22'); push(); go(a,'#/data'); sync(); go(a,'#/merge'); ok(P(a,'[data-act=keep]').count()==2 and '10:05' not in a.locator('.page').inner_text(),'같은 항목을 다르게 고치면 고르게 함'); a.screenshot(path='/tmp/s/merge.png')
    P(a,'[data-act=keep][data-o="1"]').click(); a.wait_for_timeout(300); go(a,'#/data'); sync(); pull(); go(m,'#/merge'); ok(P(m,'[data-act=keep]').count()==0,'고른 결과가 휴대폰에도 충돌 없이 반영됨'); go(m,f'#/p/{i2}/chart'); ok('22:05' in m.locator('.page').inner_text(),'고른 값이 맞음')
    push(); push(); go(a,'#/data'); sync(); k=[n for n in a.evaluate(LS)]; ok(sum(n.startswith('사주풀이_자료_휴대폰') for n in k)==1,'지난 휴대폰 파일은 백업 폴더로 옮김')
    go(a,f'#/edit/{i2}'); P(a,'[data-act=delperson]').click(); a.wait_for_timeout(300); go(a,'#/data'); sync(); pull(); go(m,'#/people'); P(m,'[data-in=q]').fill('가상'); ok(P(m,'.person').count()==1,'삭제도 전달됨')
    bad=json.loads(list(a.evaluate(LS).values())[0]); bad['data']=bad['data'][:-8]+'AAAAAAA='; go(m,'#/data'); P(m,'#pullf').set_input_files([{'name':'x.txt','mimeType':'text/plain','buffer':json.dumps(bad).encode()},{'name':'y.txt','mimeType':'text/plain','buffer':b'hello'}]); m.wait_for_timeout(1200); ok('읽지 못함' in m.inner_text('#toast'),'깨진 파일은 받지 않음: '+m.inner_text('#toast'))
    # AI
    B.route('https://api.anthropic.com/**',ai); P(m,'#ak').fill('sk-ant-test-0000'); P(m,'[data-act=setkey]').click(); m.wait_for_timeout(300); go(m,f'#/p/{i1}/reading'); P(m,'[data-act=ai]').click(); wait(m,"document.querySelector('.page').innerText.includes('꾸준히 쓰는')")
    t=m.locator('.page').inner_text(); ok('합격합니다' not in t,'AI가 쓴 금지 표현을 다시 쓰게 함'); w=json.dumps(sent,ensure_ascii=False); ok(not any(x in w for x in ['가상','1985','강릉','휴대폰에서 적음']),f'AI로 보낸 내용에 이름·출생정보·메모 없음({len(sent)}번 호출)')
    print('AI 요청 키',list(sent[0]))
    m.reload(); m.wait_for_selector('.keys'); pin(m,'246802'); m.wait_for_selector('.page'); go(m,f'#/p/{i1}/reading'); ok('꾸준히 쓰는' in m.locator('.page').inner_text(),'AI 풀이가 저장됨')
    # 거절하는 질문, 비밀번호 변경
    go(m,'#/yi/cast'); P(m,'#qq').fill('이번 투자 수익이 날까'); P(m,'[data-v=app]').click(); [P(m,'[data-act=toss]').click() for _ in range(6)]; P(m,'[data-act=oracle]').click(); m.wait_for_timeout(200); ok('판단하지 않는' in m.inner_text('#toast'),'금지 질문을 받지 않음')
    go(m,'#/data'); P(m,'summary').first.click(); P(m,'#p0').fill('246802'); P(m,'#p1').fill('112233'); P(m,'[data-act=chpin]').click(); m.wait_for_timeout(2500); m.reload(); m.wait_for_selector('.keys'); pin(m,'112233'); m.wait_for_selector('.page',timeout=8000); ok(True,'비밀번호 변경')
    m.reload(); m.wait_for_selector('.keys')
    for _ in range(5): pin(m,'000000'); wait(m,"!document.querySelector('#lockt').innerText.includes('여는')"); 
    pin(m,'112233'); m.wait_for_timeout(600); ok('초 뒤에' in m.inner_text('#lockt'),'5번 틀리면 기다리게 함: '+m.inner_text('#lockt'))
    # 설치 조건
    c=A.new_cdp_session(a); r=c.send('Page.getInstallabilityErrors'); print('설치 조건 오류',r['installabilityErrors'],'화면 오류',errs)
