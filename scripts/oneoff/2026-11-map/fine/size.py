import sys;sys.path.insert(0,'.')
import urllib.request
from sandtocity import country as c, pan
from sandtocity.config import Area, season_range
c.use_landsat_fine()
import collections
rows=set()
for x,y in c.chunks(c.DUBAI_BBOX): rows|=set(pan._path_rows(Area('a','a',c._tile_lonlat(x,y,c.CHUNK_Z))))
print(sorted(rows))
tot=0
for yr in (2003,2010,2014):
    a,b=(d.replace('-','') for d in season_range(yr).split('/'));s=[q for pr in rows for q in pan.scenes('LE07' if yr<2013 else 'LC08',*pr) if a<=q.split('/')[-1].split('_')[3]<=b]
    q=s[0];n=0
    for band in ('B8','BQA'):
        r=urllib.request.Request(f'{pan.BUCKET}/{q}_{band}.TIF',method='HEAD');n+=int(urllib.request.urlopen(r).headers['Content-Length'])
    print(yr,len(s),'winter scenes; whole scene B8+BQA MB',n/1e6)
