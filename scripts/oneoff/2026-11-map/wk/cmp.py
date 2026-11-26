import io,math,numpy as np
from PIL import Image,ImageDraw
from pmtiles.reader import MmapSource,Reader
S='../apps/web/public/tiles/';O='../!Temp/wk/out/'
def view(p,z,lo,la,W=470,H=360):
    f=Reader(MmapSource(open(p,'rb')));n=2**z;mz=f.header()['max_zoom'];k=1
    zz=min(z,mz);s=2**(z-zz);n=2**zz
    cx=(lo+180)/360*n*256*s;cy=(1-math.asinh(math.tan(math.radians(la)))/math.pi)/2*n*256*s
    l,t=int(cx-W/2),int(cy-H/2);im=Image.new('RGBA',(W,H));T=256*s
    for x in range(l//T,(l+W)//T+1):
        for y in range(t//T,(t+H)//T+1):
            d=f.get(zz,x,y)
            if d: im.paste(Image.open(io.BytesIO(d)).convert('RGBA').resize((T,T),2),(x*T-l,y*T-t))
    return im
rows=[]
for yr in (1995,2009,2020):
  for z,lo,la in((9,55.5,24.6),(13,55.4,24.555),(13,56.22,24.85)):
    b=Image.new('RGBA',(470,360),(90,90,90,255))
    for r in('abu_dhabi','east','north'): b.alpha_composite(view(f'{S}{r}_{yr}.pmtiles',z,lo,la))
    pair=[]
    for d in(S,O):
        q=b.copy();q.alpha_composite(view(f'{d}dubai_{yr}.pmtiles',z,lo,la));pair.append(q)
    rows.append((yr,pair))
out=Image.new('RGB',(474*6,364*3),'white')
for i,(yr,pair) in enumerate(rows):
    for j,q in enumerate(pair): out.paste(q.convert('RGB'),((i%3*2+j)*474,i//3*364))
out.save('../!Temp/wk/cmp.jpg',quality=85)
