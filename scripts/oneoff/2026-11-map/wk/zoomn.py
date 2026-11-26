import sys
exec(open('../!Temp/wk/cmp.py').read().split('rows=[]')[0])
r,out,z,lo,la=sys.argv[1],sys.argv[2],int(sys.argv[3]),float(sys.argv[4]),float(sys.argv[5]);ys=sys.argv[6:]
F='../!Temp/fine/out10/'
o=Image.new('RGB',(2*764,len(ys)*524),'white')
for j,y in enumerate(ys):
    for i,d in enumerate(('../!Temp/fine/out10/','../!Temp/fine/out11/')):
        b=Image.new('RGBA',(380,260),(255,0,255,255));b.alpha_composite(view(f'{d}{r}_{y}.pmtiles',z,lo,la,380,260));o.paste(b.convert('RGB').resize((760,520),0),(i*764,j*524))
o.save(out)
