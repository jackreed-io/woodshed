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
import os
os.replace('torn.webp','/home/claude/woodshed/src/assets/players/torn.webp')
