import sys; from PIL import Image,ImageDraw
M='/Users/iaksenov/Documents/projects/sandtocity/code'
def page(jobs,out,cols=6,W=255):
    import os
    rows=-(-len(jobs)//cols); g=Image.new('RGB',(W*cols,W*rows*2)); d=ImageDraw.Draw(g)
    for k,(p,y) in enumerate(jobs):
        for j,b in enumerate((M+'/apps/web/public','../apps/web/public')):
            f=f'{b}/samples/{p}/{y}.jpg'
            if not os.path.exists(f): continue
            i=Image.open(f).convert('RGB'); s=max(W/i.width,W/i.height); i=i.resize((int(i.width*s)+1,int(i.height*s)+1),Image.LANCZOS); x,z=(i.width-W)//2,(i.height-W)//2
            q=((k%cols)*W,(k//cols*2+j)*W); g.paste(i.crop((x,z,x+W,z+W)),q); d.rectangle([q[0],q[1],q[0]+130,q[1]+12],fill='black'); d.text((q[0]+3,q[1]),f'{p[:14]} {y} {"new" if j else "old"}',fill='yellow')
    g.save(out,quality=86); print(g.size)
if __name__=='__main__':
    page([(a.split(':')[0],int(a.split(':')[1])) for a in sys.argv[2:]],sys.argv[1])
