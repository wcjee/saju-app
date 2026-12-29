# 한자 음 표(src/eumdata.js)를 만듦. 사용: python3 -I tools/eum.py hanja.txt table.yml 저장소폴더
# hanja.txt는 libhangul(BSD, 최환진), table.yml은 파이썬 hanja 패키지의 표. 두 표가 다르거나 음이 여럿인 글자는 아래 FIX와 src/eum.js의 구절로 정함
import re,sys,json,collections
H=collections.defaultdict(set); T={}
for l in open(sys.argv[1],encoding='utf8'):
    p=l.rstrip('\n').split(':')
    if l[0]!='#' and len(p)>1 and len(p[0])==len(p[1])==1: H[p[1]].add(p[0])
for l in open(sys.argv[2],encoding='utf8'):
    if m:=re.match(r'"(.+?)": "(.+?)"',l): T[json.loads(f'"{m[1]}"')]=json.loads(f'"{m[2]}"')
FIX=dict(zip('賁怒寧渝則龜宿廓涸瑩咥愬戔丰馮便六','비노녕유즉귀수곽학영질색전풍빙편육'))
D=sys.argv[3]; app=''.join(open(f'{D}/{f}',encoding='utf8').read() for f in ['data/yi.json']+['src/'+x+'.js' for x in 'ai core face faceread facetext facewhy fortune rules text total totaltext ui'.split()])
ks={bytes([a,b]).decode('euc-kr') for a in range(0xCA,0xFE) for b in range(0xA1,0xFF)}
C={c for c in ks|set(app) if '\u3400'<=c<='\u9fff' or c>'\U0001ffff' and c<'\U00030000'}
G=collections.defaultdict(list); no=[]
for c in sorted(C):
    r=FIX.get(c) or T.get(c) or next(iter(sorted(H[c])),None)
    if r: G[r].append(c)
    else: no.append(c)
open(D+'/src/eumdata.js','w',encoding='utf8').write('// tools/eum.py로 만듦. 음 뒤에 그 음의 한자를 이어 적음\nexport default '+json.dumps(' '.join(r+''.join(v) for r,v in sorted(G.items())),ensure_ascii=False)+';\n')
print(len(C),'자, 음 없음:',''.join(no),'두 표가 다름:',''.join(c for c in sorted(C) if c in T and H.get(c) and T[c] not in H[c]))
