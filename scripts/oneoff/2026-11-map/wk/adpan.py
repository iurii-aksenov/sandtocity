import numpy as np,math,logging
from sandtocity import country as c, pan, sources as src
from PIL import Image
logging.basicConfig(level=logging.INFO)
src.configure_public();pan.setup();pan.MAX_SCENES=7
lo,la=54.6,24.43;x=c._tile_x(lo,9);y=c._tile_y(la,9)
b=pan.chunk(2004,x,y);np.save('../!Temp/wk/ad2004.npy',b)
q=pan.clean(b,2004);N=b.shape[0]
fx=(lo+180)/360*512-x;fy=(1-math.asinh(math.tan(math.radians(la)))/math.pi)/2*512-y;i,j=int(fy*N),int(fx*N)
print('changed',float((np.nan_to_num(b)!=np.nan_to_num(q)).mean()*100))
r=[]
for v in(b,q):
    m=v[i-60:i+60,j-90:j+90];l,h=np.nanpercentile(b[i-60:i+60,j-90:j+90],(1,99));r.append(np.clip((np.nan_to_num(m)-l)/(h-l)*255,0,255).astype('uint8'))
Image.fromarray(np.hstack(r)).resize((1800,600),0).save('../!Temp/wk/adpan.png')
s=b[i-60:i+60,j-90:j+90];up=np.roll(s,1,0);dn=np.roll(s,-1,0);rt=s/np.minimum(up,dn)
print('ratio pct',np.nanpercentile(rt,[0.5,1,2,5]))
