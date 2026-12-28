# PDF 저장 시험: PC(폴더에 바로 저장)와 휴대폰(만들어 공유). 사용: pdf.py 주소 저장할폴더 앱을_둔_폴더(관상·손금 기록을 넣는 시험용 부품을 둠)
import base64,subprocess,sys,re,pdfplumber
from playwright.sync_api import sync_playwright
U,OUT,D=sys.argv[1:4]
subprocess.run(['npx','esbuild','src/store.js','--bundle','--format=esm',f'--outfile={D}/teststore.js','--log-level=error'],check=True)
FACE=dict(form='thick',head='wide',line='moon',eye='slim',nose='full',lips='full',chin='round',ear='lobe',gap='mid'); PALM=dict(one='two',heart='index',start='near',slope='gentle',life='high',fate='life')
def b64(g,js): return base64.b64decode(g.evaluate("async()=>{const f=await("+js+")();const u=new Uint8Array(await f.arrayBuffer());let s='';for(let i=0;i<u.length;i+=8192)s+=String.fromCharCode(...u.subarray(i,i+8192));return btoa(s)}"))
OPFS="window.showDirectoryPicker=async()=>{window.picks=(window.picks||0)+1;return navigator.storage.getDirectory()};navigator.canShare=()=>true;navigator.share=async d=>{window.sent=d.files[0]}"
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/opt/pw-browsers/chromium-1243/chrome-linux64/chrome')
    for nm,o in {'휴대폰':dict(viewport={'width':360,'height':740},is_mobile=True,has_touch=True),'PC':dict(viewport={'width':1300,'height':850})}.items():
        g=b.new_context(**o).new_page(); g.add_init_script(OPFS); er=[]; g.on('pageerror',lambda e:er.append(str(e))); g.on('console',lambda x:er.append(x.text) if x.type in('error','warning') else None); P=lambda s:g.locator('.page '+s)
        g.goto(U); g.wait_for_selector('.keys')
        for _ in range(2):
            for n in '135790': g.click(f'.keys [data-n="{n}"]')
        g.wait_for_selector('.page')
        for name,y,h in [('가상 갑','1960','10'),('가상:을','1985','')]:
            g.evaluate("location.hash='#/add'"); g.wait_for_timeout(120); P('#i-name').fill(name); P('[data-seg="f.sex"][data-v=f]').click(); P('[data-seg="f.cal"][data-v=solar]').click()
            for k,v in dict(y=y,m='9',d='20').items(): P('#i-'+k).fill(v)
            if h: P('#i-h').fill(h); P('#i-mi').fill('5')
            else: P('[data-chk=noTime]').check()
            P('#i-pq').fill('강릉'); P('.places button').first.click(); P('[data-act=saveperson]').click(); g.wait_for_selector('.page .pillars')
            i=g.evaluate("location.hash.split('/')[2]")
            if h: # 관상과 손금 기록이 있는 사람
                g.evaluate("async([i,f,h])=>{const D=await import('./teststore.js');if(!await D.unlock('135790'))throw 1;const t=Date.now();await D.put('face','aa1',{who:i,at:t,shape:f,file:''});await D.put('palm','bb1',{who:i,at:t,hand:'left',shape:h,file:''});await D.save()}",[i,FACE,PALM]); g.reload(); g.wait_for_selector('.keys')
                for n in '135790': g.click(f'.keys [data-n="{n}"]')
                g.wait_for_selector('.page'); g.evaluate("i=>{location.hash='#/p/'+i+'/chart'}",i); g.wait_for_selector('.ib.pdf') # 다시 열면 인물을 새로 골라야 함
            P('.ib.pdf').click(); g.wait_for_selector('.page [data-act=pdfsave],.page [data-act=pdfmake]'); g.screenshot(path=f'{OUT}/{nm}_화면.png')
            if nm=='PC': P('[data-act=pdfsave]').click(); g.wait_for_selector('.page .box',timeout=60000); d=P('.box').inner_text(); f=re.search(r'\S+\.pdf',d)[0]; raw=b64(g,"async()=>(await(await navigator.storage.getDirectory()).getFileHandle('"+f+"')).getFile()"); assert g.evaluate('window.picks')==1 # 폴더는 한 번만 고름
            else: P('[data-act=pdfmake]').click(); g.wait_for_selector('.page [data-act=pdfsend]',timeout=60000); g.screenshot(path=f'{OUT}/{nm}_보내기.png'); P('[data-act=pdfsend]').click(); g.wait_for_function('window.sent'); f=g.evaluate('window.sent.name'); raw=b64(g,'async()=>window.sent'); g.evaluate('window.sent=null')
            assert re.fullmatch(r'\d{10}_사주풀이_가상_[갑을]\.pdf',f),f
            path=f'{OUT}/{nm}_{f}'; open(path,'wb').write(raw)
            with pdfplumber.open(path) as d:
                N=len(d.pages); T=[q.extract_text() for q in d.pages]
                for i,t in enumerate(T): assert f'{i+1}/{N}' in t and 'AI가 작성한 참고용' in t
                for i,q in enumerate(d.pages): assert all(c['x1']<=541 and c['bottom']<825 for c in q.chars),i+1
            A='\n'.join(T); assert ('얼굴로 보면' in A)==bool(h); at=[A.index(k) for k in ['요약','Ⅰ. 원국','Ⅱ. 풀이','Ⅲ. 총괄','Ⅳ. 오늘','Ⅴ. 대운','Ⅵ. 연운','붙임. 어려운']]; assert at==sorted(at)
            bad=[w for w in ['□','체크하면','누르면','undefined','펼침','API','AI 키'] if w in A]; assert not bad,(bad,[l for l in A.split('\n') if any(w in l for w in bad)])
            assert not er,er; print(nm,f,N,'쪽',len(raw)//1024,'KB')
