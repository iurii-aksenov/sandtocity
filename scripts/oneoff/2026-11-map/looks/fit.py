import sys,json; sys.path.insert(0,'.')
import numpy as np
from pathlib import Path
D=Path('../data'); O=Path('../!Temp/looks')
def common(L,y,x):
    a=np.array(L['years'][str(y)]['a']).reshape(3,1,1);b=np.array(L['years'][str(y)]['b']).reshape(3,1,1);return x*a+b
def fit(region,y,refs):
    """Line per band from year y's reflectance to the median of refs in the common scale; robust (Huber IRLS)."""
    L=json.load(open(D/region/'look.json')); x=np.load(O/f'{region}_{y}.npy')
    R=[]
    for r in refs:
        p=O/f'{region}_{r}.npy'
        if p.exists(): R.append(common(L,r,np.load(p)))
    R=np.stack(R); med=np.nanmedian(R,0); sd=np.nanstd(R,0).mean(0)
    ok=np.isfinite(x).all(0)&np.isfinite(med).all(0)&(sd<0.02)
    out={}; rep=[]
    for i in range(3):
        u,v=x[i][ok],med[i][ok]
        # equal weight per brightness bin, so the sea or the dunes alone do not decide
        bins=np.clip((v/0.02).astype(int),0,30); cnt=np.bincount(bins,minlength=31); w0=1/np.maximum(cnt[bins],200); w=w0.copy()
        for _ in range(30):
            W=w.sum(); mu,mv=(w*u).sum()/W,(w*v).sum()/W
            a=(w*(u-mu)*(v-mv)).sum()/(w*(u-mu)**2).sum(); b=mv-a*mu
            r=np.abs(a*u+b-v); s=max(1.48*np.median(r),0.004); w=w0*np.where(r<1.5*s,1,1.5*s/np.maximum(r,1e-6))
        rep.append((round(float(a),3),round(float(b),4),round(float(np.median(r)),4)))
    old=L['years'][str(y)]
    return {'a':[r[0] for r in rep],'b':[r[1] for r in rep]},rep,old
if __name__=='__main__':
    S=json.loads(sys.argv[1]) if len(sys.argv)>1 else None
