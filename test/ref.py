import sys,random,json;sys.path[:0]=['/mnt/project-files/standards/interpretation-check']
import rules as R,gunghap as U,yi as Y
random.seed(7);L=list(R.charts());S=random.sample(L,12000);S3=random.sample(list(R.charts(False)),3000);o=[]
for g,j in S+S3:
    r=R.judge(g,j);P=[a+b for a,b in zip(g,j)]
    q=random.choice(S)
    p=U.pair((g,j),q)
    x=[P,r['등급'],r['특수'],sorted(r['_e']),sorted(r['_j']),[r['득령'],r['득지'],r['득세'],r['보정']],[r['분포'][k] for k in R.REL],[a[0]for a in R.gyeok(g,j)],[a+b for a,b in zip(*q)],[*p['일간'],p['일지'],p['채움1'],p['채움2'],len(p['목록'])]]
    if len(P)==4:
        m=random.random()<.5;y=random.randint(1920,2050);w=random.random()<.5;om=random.random()<.5
        h=Y.heluo(P,m,Y.yuan(y),winter=w,yangmonth=om);x.append([m,y,w,om,h['천수'],h['지수'],h['선천'],h['원당'],h['후천'],h['후천원당'],[list(t) for t in h['대운']]])
    o.append(x)
C=[]
for n in range(4096):
    v=[6+(n>>(2*i)&3) for i in range(6)];a,b,mv,p=Y.read(v);C.append([v,a,b,mv,p])
json.dump([o,C],open('/tmp/ref.json','w'))
