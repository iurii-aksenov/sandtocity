import numpy as np,glob
from scipy import ndimage as nd
from sandtocity import country as c
from PIL import Image
lo,la=55.52,25.28
x=c._tile_x(lo,9);y=c._tile_y(la,9)
import math
n=512;fx=(lo+180)/360*n-x;fy=(1-math.asinh(math.tan(math.radians(la)))/math.pi)/2*n-y
for yr in(2002,2004,2006,2010,2014):
    b=np.load(f'../data/dubai/pan_{yr}/{x}_{y}.npy');N=b.shape[0];i,j=int(fy*N),int(fx*N)
    cl=nd.grey_closing(np.nan_to_num(b,nan=np.nanmedian(b)),size=(5,1));r=b/cl
    land=b>np.nanpercentile(b,20)
    w=r[i-300:i+300,j-300:j+300]
    print(yr,N,'nan%',np.isnan(b).mean()*100,'share<.9 .85 .8 .7 .6:',[round(float((w<t).mean()*100),3) for t in(.9,.85,.8,.7,.6)])
    if yr==2004:
        k=np.argwhere(w<.6)[:3];print(k)
        a,d=k[0]+[i-300,j-300];print(np.round(b[a-5:a+6,d-3:d+9]).astype(int))
        m=b[i-130:i+130,j-190:j+190];Image.fromarray(np.clip((m-np.percentile(m,1))/(np.percentile(m,99)-np.percentile(m,1))*255,0,255).astype('uint8')).resize((1140,780),0).save('../!Temp/wk/pan.png')
