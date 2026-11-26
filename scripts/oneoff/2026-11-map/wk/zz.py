exec(open('../!Temp/wk/cmp.py').read().split('rows=[]')[0])
o=Image.new('RGB',(3*604,2*404),'white')
for j,y in enumerate((2004,2012)):
    for i,d in enumerate((S,'../!Temp/fine/out10/','../!Temp/fine/out11/')):
        v=view(f'{d}abu_dhabi_{y}.pmtiles',13,54.6,24.43,150,100).convert('RGB').resize((600,400),0);o.paste(v,(i*604,j*404))
o.save('../!Temp/wk/zz.png')
