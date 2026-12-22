# 아이콘: 오방색 다섯 칸
from playwright.sync_api import sync_playwright
def html(n,pad):
    return f'''<style>@font-face{{font-family:HJ;src:url(hanja.woff2)}}body{{margin:0;width:{n}px;height:{n}px;background:#F0BE3C;display:flex;align-items:center;justify-content:center}}div{{font:700 {int(n*(.62-pad))}px HJ;color:#15171C;line-height:1}}</style><div>命</div>'''
import http.server,threading,functools
s=http.server.ThreadingHTTPServer(('127.0.0.1',8901),functools.partial(http.server.SimpleHTTPRequestHandler,directory='public'));threading.Thread(target=s.serve_forever,daemon=True).start()
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/opt/pw-browsers/chromium-1243/chrome-linux64/chrome')
    for name,n,pad in [('icon-192',192,0),('icon-512',512,0),('icon-mask',512,.12)]:
        g=b.new_page(viewport={'width':n,'height':n});g.goto('http://127.0.0.1:8901/');g.set_content(html(n,pad));g.wait_for_timeout(500);g.screenshot(path=f'public/{name}.png')
s.shutdown()
