import json,re,sys
from opencc import OpenCC
sys.path.insert(0,'/mnt/project-files/standards/interpretation-check');import phrases
c=OpenCC('s2t');d=json.load(open('/home/user/manpoai/ask-yi-i-ching/data/iching.json'))['hexagrams']
ko=[l.rstrip('\n').split('|') for l in open('data/yi_ko.txt')]
assert len(ko)==64
fix=lambda s:re.sub('[；：！]',',',c.convert(s)).replace('，',', ').replace(',',', ').replace('  ',' ').replace('。','. ').replace('無','无').replace('？','? ').strip().rstrip(',')
def fixj(t):
    for a,b in('兇凶','於于','鹹咸','徵征','爲為','複復','覆復'): t=t.replace(a,b)
    return t
KEEP={(47,2),(49,2),(55,3),(61,1)}
def merge(n,i,t,src):
    src=re.sub(r'^.*?：','',src).replace('彚','彙').replace('爲','為')
    if (n,i) in KEEP: return fixj(t)
    it=iter(src);r=''.join(next(it) if re.match(r'[\u3400-\u9fff]',ch) else ch for ch in t)
    assert next(it,None) is None,(n,i); return r
w=json.load(open('/home/user/poplolioi11/yigua-wuyingdian-lines/wuying-lines.json'))
o=[];n=0
for h,k in zip(d,ko):
    assert int(k[0])==h['number'] and len(k)==(10 if h['number']<3 else 9),(k[0],len(k))
    t=[h['judgment_zh']]+[l['text_zh'] for l in h['lines']]+([h['all_lines']['text_zh']] if h['number']<3 else [])
    z=[re.sub(r', ?',', ',fix(x)) for x in t]; W=w['hexagrams'][h['number']-1]
    z=[fixj(z[0])]+[merge(h['number'],i+1,x,W['lines'][i]) for i,x in enumerate(z[1:7])]+[fixj(x) for x in z[7:]]
    o.append([h['binary'],{'遁':'遯'}.get(h['name_zh'],fixj(fix(h['name_zh']))),k[1],z,k[2:]]);n+=len(t)
    for x in k[2:]:
        if phrases.check(x): print('금지',k[0],x,phrases.check(x))
print(n);json.dump(o,open('data/yi.json','w'),ensure_ascii=False,separators=(',',':'))
