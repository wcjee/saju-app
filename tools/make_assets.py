# 한자 글꼴 합치기(/tmp/dl/font/*.woff2)와 아이콘 그리기
import glob,sys
from fontTools.ttLib import TTFont
from fontTools.merge import Merger
fs=[]
for f in sorted(glob.glob('/tmp/dl/font/*.woff2')):
    t=TTFont(f); t.flavor=None
    for x in ('GSUB','GPOS','GDEF','STAT','vhea','vmtx','VORG','BASE'):
        if x in t: del t[x]
    print(f,t.sfntVersion.encode(),len(t.getBestCmap())); o=f.replace('woff2','ttf'); t.save(o); fs.append(o)
if 'CFF ' in TTFont(fs[0]): sys.exit('cff')
m=Merger().merge(fs); m.flavor='woff2'; m.save('public/hanja.woff2'); print(len(m.getBestCmap()))
