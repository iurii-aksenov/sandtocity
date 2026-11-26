import io,numpy as np
from PIL import Image
from pmtiles.reader import MmapSource,Reader
for d in('../apps/web/public/tiles/','../!Temp/wk/out/'):
    f=Reader(MmapSource(open(d+'dubai_1995.pmtiles','rb')))
    for z,x,y in((9,334,219),(9,335,219),(8,167,109),(10,670,439)):
        t=f.get(z,x,y); im=Image.open(io.BytesIO(t)); a=np.asarray(im.convert('RGBA'))
        print(d[-5:],z,x,y,im.mode,a[...,3].min()); print('   ',[a[r,128].tolist() for r in(200,230,240,246,250,253,255)])
