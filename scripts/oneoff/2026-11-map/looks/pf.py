import sys; sys.path.insert(0,'.')
import json,numpy as np
from pathlib import Path
from PIL import Image,ImageDraw
from sandtocity import tone,look
M=Path('/Users/iaksenov/Documents/projects/sandtocity/code')
C={a['id']:a for a in json.load(open(M/'apps/web/public/samples/catalog.json'))['areas']}
from sandtocity import country as c
def region(b):
    for r in('dubai','abu_dhabi','north','east'):
        k=c.REGIONS[r]
        if r=='dubai': hit=b[0]<k[2] and b[2]>k[0] and b[1]<k[3] and b[3]>k[1]
        else:
            x,y=(b[0]+b[2])/2,(b[1]+b[3])/2; hit=k[0]<=x<=k[2] and k[1]<=y<=k[3]
        if hit: return r
def toned(a,y):
    i=np.asarray(Image.open(M/f'apps/web/public/samples/{a["id"]}/{y}.jpg').convert('RGB'))
    t=tone.load(str(M/f'!Temp/looks/tone/{region(a["bbox"])}/{y}.npz')); b=a['bbox']
    l,tt=look._px(b[0],b[3],9); r,bb=look._px(b[2],b[1],9)
    return i,(np.clip(tone.apply(i,t,(l,tt,r,bb))+.5,0,255).astype("uint8") if t else i)
def page(jobs,out,cols=8,W=195,H=195):
    o=Image.new('RGB',(W*cols,H*-(-len(jobs)*2//cols)));d=ImageDraw.Draw(o);k=0
    for p,y in jobs:
        for lab,v in zip(('old','new'),toned(C[p],y)):
            i=Image.fromarray(v);s=max(W/i.width,H/i.height);i=i.resize((int(i.width*s)+1,int(i.height*s)+1),Image.LANCZOS);x,z=(i.width-W)//2,(i.height-H)//2
            q=(k%cols*W,k//cols*H);o.paste(i.crop((x,z,x+W,z+H)),q);d.rectangle([q[0],q[1],q[0]+120,q[1]+11],fill='black');d.text((q[0]+2,q[1]),f'{p[:12]} {y} {lab}',fill='yellow');k+=1
    o.save(out,quality=86);print(o.size,region(C[jobs[0][0]]['bbox']))
