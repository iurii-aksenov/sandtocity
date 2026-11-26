import os
src=open('../!Temp/wk/cmp.py').read().split('rows=[]')[0]
exec(src)
F='../!Temp/fine/out10/'
def pick(r,y,new):
    if new:
        for p in (f'{F}{r}_{y}.pmtiles' if r!='abu_dhabi' else '',f'{O}{r}_{y}.pmtiles'):
            if p and os.path.exists(p): return p
    return f'{S}{r}_{y}.pmtiles'
BB={'abu_dhabi':(51.55,22.6,56.0,24.95),'east':(56.0,24.65,56.45,25.65),'north':(55.45,25.45,56.2,26.1),'dubai':(54.85,24.75,56.05,25.45)}
def comp(y,new,z,lo,la,W=640,H=520):
    b=Image.new('RGBA',(W,H),(90,90,90,255))
    for r in('abu_dhabi','east','north','dubai'):
        v=view(pick(r,y,new),z,lo,la,W,H); b.alpha_composite(v)
    return b.convert('RGB')
import sys
z,lo,la=int(sys.argv[2]),float(sys.argv[3]),float(sys.argv[4]);ys=sys.argv[5:]
out=Image.new('RGB',(644*2,524*len(ys)),'white')
for j,y in enumerate(ys):
    for i in(0,1): out.paste(comp(y,i,z,lo,la),(i*644,j*524))
out.save(sys.argv[1],quality=86)
