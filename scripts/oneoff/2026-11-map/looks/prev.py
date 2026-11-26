import sys,json; sys.path.insert(0,'../!Temp/looks'); sys.path.insert(0,'.')
import fit,numpy as np
from PIL import Image,ImageDraw
def show(region,x,line):
    L=json.load(open(f'../data/{region}/look.json')); a=np.array(line['a']).reshape(3,1,1);b=np.array(line['b']).reshape(3,1,1)
    lo=np.array(L['lo']).reshape(3,1,1);hi=np.array(L['hi']).reshape(3,1,1)
    v=np.clip((x*a+b-lo)/(hi-lo),0,1); v=np.nan_to_num(v); return Image.fromarray((v.transpose(1,2,0)*255).astype('uint8'))
def page(region,jobs,out,crop=None,scale=1.0):
    ims=[]
    for y,refs in jobs:
        x=np.load(f'../!Temp/looks/{region}_{y}.npy'); L=json.load(open(f'../data/{region}/look.json'))['years'][str(y)]
        if refs: n,_,_=fit.fit(region,y,refs); ims+=[(f'{y} old',show(region,x,L)),(f'{y} new',show(region,x,n))]
        else: ims+=[(f'{y} as is',show(region,x,L))]
    w,h=ims[0][1].size
    if crop: ims=[(t,i.crop((int(crop[0]*w),int(crop[1]*h),int(crop[2]*w),int(crop[3]*h)))) for t,i in ims]
    w,h=[int(v*scale) for v in ims[0][1].size]; n=max(1,1560//w); rows=-(-len(ims)//n)
    o=Image.new('RGB',(w*n,h*rows))
    d=ImageDraw.Draw(o)
    for k,(t,i) in enumerate(ims):
        o.paste(i.resize((w,h)),(k%n*w,k//n*h)); d.rectangle([k%n*w,k//n*h,k%n*w+60,k//n*h+12],fill='black'); d.text((k%n*w+2,k//n*h),t,fill='yellow')
    o.save(out,quality=88); print(o.size)
