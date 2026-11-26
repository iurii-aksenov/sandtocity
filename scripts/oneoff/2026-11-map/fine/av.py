import sys;sys.path[:0]=['.','scripts']
import collections
from datetime import date
import fetch_avnir as f
from sandtocity import country as c
g=f.granules();B=c.REGIONS[sys.argv[1]]
print(len(g),'granules over UAE')
tot=0;seen=set()
for y in f.WINTERS:
    mid=date(y,1,15)
    mine=[e for e in g if abs((e['day']-mid).days)<=f.MAX_DAYS and f._share(e['ring'],B)>0.02]
    mine.sort(key=lambda e:abs((e['day']-mid).days))
    print(y,len(mine),'scenes',round(sum(e['mb'] for e in mine)/1e3,1),'GB', sorted({e['day'].isoformat() for e in mine})[:12])
    for e in mine:
        if e['id'] not in seen: seen.add(e['id']);tot+=e['mb']
print('unique',len(seen),'GB',round(tot/1e3,1))
