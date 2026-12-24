import sys
from PIL import Image
from rembg import remove,new_session
B='/tmp/pt/big/'
# name: file, crop box in fractions
J={'clarinet':('7603230348',(0.02,.10,1,1)),'flute':('26470402914',(.36,.05,.99,.80)),'alto':('4623731124',(.28,.2,.72,.95)),'alto2':('4623731458',(.26,.22,.80,.95)),'tenor':('4925716680',(.10,.42,.46,1)),'trumpet':('49488872357',(0,0,1,1)),'guitar':('5493576767',(.0,.10,1,1)),'bass':('11051657706',(.10,.2,.62,.75)),'piano':('11353991393',(.03,.12,.95,.97))}
s=new_session(sys.argv[1])
for n,(f,b) in J.items():
    im=Image.open(B+f+'.jpg').convert('RGB'); w,h=im.size; im=im.crop((int(b[0]*w),int(b[1]*h),int(b[2]*w),int(b[3]*h)))
    k=max(1,1400/im.height); im=im.resize((int(im.width*k),int(im.height*k)),Image.LANCZOS); im.save(f'{n}-src.png')
    m=remove(im,session=s,only_mask=True); m.save(f'{n}-mask.png'); print(n,im.size,flush=True)
names=list(J); S=Image.new('RGB',(5*330,2*420),(255,0,200))
for i,n in enumerate(names):
    im=Image.open(f'{n}-src.png').convert('RGBA'); im.putalpha(Image.open(f'{n}-mask.png').convert('L')); im.thumbnail((326,416)); S.paste(im,((i%5)*330,(i//5)*420),im)
S.save('cuts.jpg',quality=88)
