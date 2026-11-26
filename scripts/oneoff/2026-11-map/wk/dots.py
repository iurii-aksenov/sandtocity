import numpy as np,math
from scipy import ndimage as nd
from sandtocity import country as c, pan
b=np.load('../!Temp/wk/ad2004.npy');q=pan.clean(b,2004)
p=np.where(np.isfinite(q),q,np.inf);up=np.roll(p,1,0);dn=np.roll(p,-1,0);lf=np.roll(p,1,1);rt=np.roll(p,-1,1)
r=q/np.minimum(np.minimum(up,dn),np.minimum(lf,rt))
dots=np.isfinite(r)&(r<0.9);print('dots',dots.sum(),dots.mean()*100)
k=np.argwhere(dots)[1000:1003]
for a,d in k:
    print(np.round(q[a-3:a+4,d-4:d+5]).astype(int)); print(np.isnan(b[a-6:a+7,d]).astype(int))
