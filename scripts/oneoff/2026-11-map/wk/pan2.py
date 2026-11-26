import numpy as np,math
from pathlib import Path
from sandtocity import country as c, pan
from PIL import Image
lo,la=55.52,25.28
x=c._tile_x(lo,9);y=c._tile_y(la,9)
n=512;fx=(lo+180)/360*n-x;fy=(1-math.asinh(math.tan(math.radians(la)))/math.pi)/2*n-y
out=[]
for yr in(2004,2006,2010):
    p=Path(f'../data/dubai/pan_{yr}/{x}_{y}.npy');b=np.load(p);q=pan.clean(b,yr);N=b.shape[0];i,j=int(fy*N),int(fx*N)
    print(yr,'changed %',float((np.nan_to_num(b)!=np.nan_to_num(q)).mean()*100))
    r=[]
    for v in(b,q):
        m=v[i-100:i+100,j-150:j+150];l,h=np.nanpercentile(b[i-100:i+100,j-150:j+150],(1,99));r.append(np.clip((np.nan_to_num(m)-l)/(h-l)*255,0,255).astype('uint8'))
    out.append(np.hstack(r))
Image.fromarray(np.vstack(out)).resize((1800,1800),0).save('../!Temp/wk/pan2.png')
