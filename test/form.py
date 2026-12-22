# 입력 화면: 빈 칸 알림과 출생지 찾기
from playwright.sync_api import sync_playwright
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/opt/pw-browsers/chromium-1243/chrome-linux64/chrome'); g=b.new_page(viewport={'width':1300,'height':850}); er=[]; g.on('pageerror',lambda e:er.append(str(e)))
    g.goto('http://127.0.0.1:8090/saju-app/'); g.wait_for_selector('.keys'); g.keyboard.type('135790'); g.keyboard.type('135790'); g.wait_for_selector('.page'); g.evaluate("location.hash='#/add'"); P=lambda s:g.locator('.page '+s); P('#i-name').wait_for()
    save=lambda:P('[data-act=saveperson]').click(); seen=[]
    def err(): save(); assert P('.ferr').count()==1; t=P('.ferr').inner_text(); seen.append(t); assert P('.ferr').is_visible(); bx=P('.ferr').bounding_box(); assert 0<bx['y']<850,bx; return t
    assert '이름' in err(); P('#i-name').fill('가상 인물'); assert '성별' in err(); P('[data-seg="f.sex"][data-v=m]').click(); assert '양력' in err(); P('[data-seg="f.cal"][data-v=lunar]').click()
    assert '연도' in err(); g.screenshot(path='/tmp/s/ferr.png'); P('#i-y').fill('1990'); assert '월' in err(); P('#i-m').fill('5'); assert '일' in err(); P('#i-d').fill('10'); assert '평달' in err(); P('[data-seg=leap][data-v=no]').click()
    assert '시' in err(); P('#i-h').fill('9'); assert '분' in err(); P('#i-mi').fill('0'); assert '출생지' in err(); P('#i-pq').fill('서울 강남구 역삼동'); assert P('.places button').count()==1; g.screenshot(path='/tmp/s/fplace.png'); P('.places button').click(); save(); P('.pillars').wait_for(); print('통과 입력 안내',seen,er)
