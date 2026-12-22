"""앱 자료표 생성: 절기, 음력 달, 시군구 경도, 주역 원문 -> data/*.json"""
import csv,json,sys,datetime as D,glob
sys.path.insert(0,'/tmp/k/w')
from korean_lunar_calendar import KoreanLunarCalendar as K
# 절기: 1920-01-01 00:00(+9h) 부터의 분
base=D.datetime(1920,1,1); J=[];N=[]
for r in csv.reader(open(glob.glob('/mnt/project-files/reference/*.csv')[0],encoding='utf-8-sig')):
    if r and r[0].isdigit():
        J.append(int((D.datetime(int(r[0]),int(r[2]),int(r[3]))+D.timedelta(hours=int(r[4]),minutes=int(r[5]))-base).total_seconds()//60));N.append(r[1])
seq=N[:24]; assert all(N[i]==seq[i%24] for i in range(len(N))),len(N)==133*24
json.dump(dict(names=seq,base="1920-01-01T00:00+09:00",delta=[J[0]]+[b-a for a,b in zip(J,J[1:])]),open('data/terms.json','w'),ensure_ascii=False,separators=(',',':'))
# 음력: 양력 날짜를 하루씩 훑어 음력 매월 1일을 모음
c=K();M=[];d=D.date(1919,12,1);end=D.date(2051,1,31)
while d<=end:
    if c.setSolarDate(d.year,d.month,d.day):
        if c.lunarDay==1: M.append([(d-D.date(1920,1,1)).days,c.lunarYear,c.lunarMonth,1 if c.isIntercalation else 0])
    d+=D.timedelta(1)
print('lunar months',len(M),M[0],M[-1])
json.dump(M,open('data/lunar.json','w'),separators=(',',':'))
# 시군구 중심 경도(면적 중심)
g=json.load(open('/home/user/southkorea/southkorea-maps/kostat/2018/json/skorea-municipalities-2018-geo.json'))
S={'11':'서울','21':'부산','22':'대구','23':'인천','24':'광주','25':'대전','26':'울산','29':'세종','31':'경기','32':'강원','33':'충북','34':'충남','35':'전북','36':'전남','37':'경북','38':'경남','39':'제주'}
def cen(poly):
    A=X=Y=0;r=poly[0]
    for (x1,y1,*_),(x2,y2,*_) in zip(r,r[1:]): k=x1*y2-x2*y1;A+=k;X+=(x1+x2)*k;Y+=(y1+y2)*k
    return abs(A/2),X/(3*A),Y/(3*A)
P=[]
for f in g['features']:
    p=f['properties'];t=f['geometry'];ps=[t['coordinates']] if t['type']=='Polygon' else t['coordinates']
    cs=[cen(q) for q in ps];a=sum(c[0] for c in cs)
    big=max(cs)  # 섬이 많은 곳은 가장 큰 땅의 중심
    nm=p['name'];P.append([S[str(p['code'])[:2]],nm,round(big[1],2),str(p['code'])])
print(len(P),P[:3],[x for x in P if x[1] in('유성구','연제구','옹진군','울릉군','신안군')])
json.dump(P,open('data/places_raw.json','w'),ensure_ascii=False)
