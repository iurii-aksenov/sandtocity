"""seam.py out.jpg place:year ... — the frame pasted on its layer at z12, old (published) vs new (toned)."""
import sys, io, json, math
import numpy as np
from PIL import Image, ImageDraw
from pmtiles.reader import MmapSource, Reader
from pmtiles.tile import zxy_to_tileid
M='/Users/iaksenov/Documents/projects/sandtocity/code'; W='/Users/iaksenov/Documents/projects/sandtocity/_worktrees/tone'
sys.path.insert(0, W+'/pipeline'); sys.path.insert(0, W+'/pipeline/scripts')
import export_web_samples as e
Z=12
def px(lon,lat,z=Z):
    n=256*2**z; x=(lon+180)/360*n; s=math.sin(math.radians(lat)); y=(0.5-math.log((1+s)/(1-s))/(4*math.pi))*n; return x,y
def layer(path,x0,y0,x1,y1):
    out=Image.new('RGB',(int(x1-x0),int(y1-y0)),(40,40,40))
    with open(path,'rb') as f:
        r=Reader(MmapSource(f))
        for tx in range(int(x0//256),int(x1//256)+1):
            for ty in range(int(y0//256),int(y1//256)+1):
                d=r.get(Z,tx,ty)
                if d: t=Image.open(io.BytesIO(d)).convert('RGBA'); out.paste(t,(int(tx*256-x0),int(ty*256-y0)),t)
    return out
looks={r:{"r":r} for r in e.REGION_LOOKS}
def comp(base,tiles,p,y):
    a=e.get_area(p); b=a.bbox; reg=e._region_look(b,looks)['r']
    l,t=px(b[0],b[3]); r,bt=px(b[2],b[1]); m=(r-l)*0.35
    L=layer(f'{tiles}/{reg}_{y}.pmtiles',l-m,t-m,r+m,bt+m)
    fr=Image.open(f'{base}/apps/web/public/samples/{p}/{y}.webp').convert('RGBA').resize((int(r-l),int(bt-t)),Image.LANCZOS)
    L.paste(fr,(int(m),int(m)),fr); return L
jobs=[(a.split(':')[0],int(a.split(':')[1])) for a in sys.argv[2:]]
S=330; g=Image.new('RGB',(S*2*min(len(jobs),3),S*(-(-len(jobs)//3)))); d=ImageDraw.Draw(g)
for k,(p,y) in enumerate(jobs):
    for j,(base,tiles) in enumerate(((M,M+'/apps/web/public/tiles'),(W,M+'/!Temp/looks/stage_ad'))):
        im=comp(base,tiles,p,y); s=S/max(im.size); im=im.resize((int(im.width*s),int(im.height*s)),Image.LANCZOS)
        q=((k%3)*2*S+j*S,(k//3)*S); g.paste(im,q); d.rectangle([q[0],q[1],q[0]+150,q[1]+12],fill='black'); d.text((q[0]+3,q[1]),f'{p[:14]} {y} {"new" if j else "old"}',fill='yellow')
g.save(sys.argv[1],quality=85); print(g.size)
