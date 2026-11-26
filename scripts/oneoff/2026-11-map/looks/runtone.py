import sys; sys.path.insert(0,'.')
from pathlib import Path
from sandtocity import tone
import functools,time
tone.mosaic=functools.lru_cache(maxsize=12)(tone.mosaic)
T=Path('/Users/iaksenov/Documents/projects/sandtocity/code/apps/web/public/tiles'); O=Path('/Users/iaksenov/Documents/projects/sandtocity/code/data')
for r in sys.argv[1:] or tone.YEARS:
    for y in tone.YEARS[r]: tone.build(r,y,T,O/r/'tone'/f'{y}.npz')
    tone.mosaic.cache_clear(); print(r,time.strftime('%T'),flush=True)
