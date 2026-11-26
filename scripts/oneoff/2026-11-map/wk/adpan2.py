import numpy as np,math
from sandtocity import country as c, pan
from PIL import Image
b=np.load('../!Temp/wk/ad2004.npy');q=pan.clean(b,2004)
lo,la=54.6,24.43;x=c._tile_x(lo,9);y=c._tile_y(la,9);N=b.shape[0]
fx=(lo+180)/360*512-x;fy=(1-math.asinh(math.tan(math.radians(la)))/math.pi)/2*512-y;i,j=int(fy*N),int(fx*N)
print('changed',float((np.nan_to_num(b)!=np.nan_to_num(q)).mean()*100), 'nan same', bool((np.isnan(b)==np.isnan(q)).all()))
r=[]
for v in(b,q):
    m=v[i-60:i+60,j-90:j+90];l,h=np.nanpercentile(b[i-60:i+60,j-90:j+90],(1,99));r.append(np.clip((np.nan_to_num(m)-l)/(h-l)*255,0,255).astype('uint8'))
Image.fromarray(np.hstack(r)).resize((1800,600),0).save('../!Temp/wk/adpan.png')
