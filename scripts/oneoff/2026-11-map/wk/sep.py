import sys;sys.argv=['x']
exec(open('../!Temp/wk/cmp.py').read().split('rows=[]')[0])
out=Image.new('RGB',(474*4,364*2),'white')
for j,yr in enumerate((1995,2009)):
    for i,r in enumerate(('abu_dhabi','east','north','dubai')):
        b=Image.new('RGBA',(470,360),(255,0,255,255));b.alpha_composite(view(f'{S if r!="dubai" else O}{r}_{yr}.pmtiles',9,55.9,24.6));out.paste(b.convert('RGB'),(i*474,j*364))
out.save('../!Temp/wk/sep.jpg',quality=85)
