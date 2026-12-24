import cv2,numpy as np,subprocess,json
from PIL import Image
from art import *
rng=np.random.default_rng(21)
def noise(n,o):
    y=np.zeros(n)
    for f,a in o: xp=np.linspace(0,n,f); y+=np.interp(np.arange(n),xp,rng.normal(0,1,f))*a
    return y
# torn strip: white core of uneven width along the tear, fibres, grain, faint staff lines
w,h=1040,300; y,x=np.mgrid[0:h,0:w].astype(np.float32)
top=34+noise(w,[(7,8),(22,4),(90,1.9),(400,1.1)]); core=top+np.clip(9+noise(w,[(9,6),(40,3),(200,1.3)]),2,26)
fib=cv2.GaussianBlur(rng.normal(0,1,(h,w)).astype(np.float32),(0,0),sigmaX=.8,sigmaY=2.6)*5
a=np.clip((y-top[None,:]+fib*1.2)/1.8+.5,0,1)
paper=np.array((246,236,214),np.float32)+cv2.GaussianBlur(rng.normal(0,1,(h,w)).astype(np.float32),(0,0),1.3)[...,None]*9
st=np.zeros((h,w),np.float32)
for i in range(5): st+=np.exp(-((y-(118+i*26+3*np.sin(x/260)))/1.2)**2)
paper=paper*(1-st[...,None]*.12)
wc=np.clip((core[None,:]-y+fib)/2.5+.5,0,1)[...,None]; rgb=paper*(1-wc)+np.array((255,253,248),np.float32)*wc
rgb*=1-.10*np.exp(-((y-core[None,:]-3)/4)**2)[...,None]
Image.fromarray(np.dstack([np.clip(rgb,0,255),a*255]).astype(np.uint8)).save('torn.webp',quality=80,method=6)
# the band behind the title: amber dots only, see-through
S=json.load(open('/tmp/pt/fl.json')); 
for l in S.values():
    for p,s in l:
        if p.endswith('2925376328'): u=f"https://live.staticflickr.com/{p.replace(chr(92),'')}_{s}_b.jpg"
subprocess.run(['curl','-s','-A','Mozilla/5.0 WoodshedArt/1.0','-o','band.jpg',u]); g=cv2.imread('band.jpg',0); print(g.shape)
H0,W0=g.shape; g=g[int(.12*H0):int(.88*H0),int(.05*W0):int(.95*W0)]; g=cv2.createCLAHE(2.2,(6,6)).apply(g); W1=1500; g=cv2.resize(g,(W1*2,int(g.shape[0]*W1*2/g.shape[1])),interpolation=cv2.INTER_CUBIC)
t=np.clip((cv2.GaussianBlur(g,(0,0),3)/255.-.18)/.75,0,1); d=dots(t*.95,18,45); d=cv2.resize(d.astype(np.float32),None,fx=.5,fy=.5,interpolation=cv2.INTER_AREA)
im=np.zeros((*d.shape,4),np.uint8); im[...,:3]=(242,184,75); im[...,3]=(d*255).astype(np.uint8); Image.fromarray(im).save('band.webp',quality=55,method=6,alpha_quality=55); print(im.shape)
import os
out='/home/claude/woodshed/src/assets/players/'; os.makedirs(out,exist_ok=True)
for n,i in {'clarinet':'clarinet','flute':'flute','alto2':'alto-sax','tenor':'tenor-sax','trumpet':'trumpet','guitar':'guitar','bass':'bass','piano':'piano'}.items():
    Image.fromarray(card(n)).save(out+i+'.webp',quality=66,method=6)
for f in('torn','band'): os.replace(f+'.webp',out+f+'.webp')
