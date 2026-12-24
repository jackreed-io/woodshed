from PIL import Image,ImageOps,ImageDraw
from rembg import remove,new_session
s=new_session('isnet-general-use')
im=Image.open('/tmp/pt/big/4056449954.jpg').convert('L').crop((15,110,577,740)); k=1300/im.height; im=ImageOps.autocontrast(im.resize((int(im.width*k),1300),Image.LANCZOS),cutoff=(.5,.5)).convert('RGB'); im.save('piano-src.png'); remove(im,session=s,only_mask=True).save('piano-mask.png')
d=ImageDraw.Draw(im)
for x in range(0,im.width,100): d.line((x,0,x,im.height),fill=(0,200,255)); d.text((x+2,2),str(x),fill=(255,255,0))
for y in range(0,im.height,100): d.line((0,y,im.width,y),fill=(0,200,255)); d.text((2,y+2),str(y),fill=(255,255,0))
im.save('g-piano.jpg')
