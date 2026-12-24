"""See-through pieces of the card art, for mockups and other screens."""
from bg import *
from PIL import Image
import json
OUT='/home/claude/canvas/assets/'; size={}
def cut(n,ink=None,edge=True,dark=NAVY,suffix='',hgt=900):
    im,M=mask(n); ys,xs=np.where(M>40); y0,y1,x0,x1=ys.min(),ys.max(),xs.min(),xs.max(); g=im[y0:y1,x0:x1]; m=M[y0:y1,x0:x1]; k=hgt*2/g.shape[0]; P0=30
    g=cv2.resize(g,None,fx=k,fy=k,interpolation=cv2.INTER_CUBIC); m=cv2.resize(m,(g.shape[1],g.shape[0])); g=cv2.copyMakeBorder(g,P0,P0,P0,P0,cv2.BORDER_REPLICATE); m=cv2.copyMakeBorder(m,P0,P0,P0,P0,cv2.BORDER_CONSTANT)
    m=np.clip((cv2.GaussianBlur(m,(0,0),4).astype(np.float32)-110)/40,0,1); v=g[m>.5]; lo,hi=np.percentile(v,(1.5,99.6 if n=='alto2' else 98.5)); t=np.clip((g.astype(np.float32)-lo)/(hi-lo),0,1); med=np.median(t[m>.5]); t=t**(np.log(.46)/np.log(np.clip(med,.12,.85))) if med<.46 else t
    if n=='alto2': t=t**1.75
    d=1-cv2.createCLAHE(1.8,(6,6)).apply((t*255).astype(np.uint8))/255.; H0,W0=g.shape
    b=np.full((H0,W0,3),(252,247,234),np.float32)
    if ink: b=mix(b,ink,np.clip((d-.12)*.75,0,.6))
    b=mix(b,dark,dots(np.clip((d-.28)/.62,0,1)*1.04,11,45)); b=mix(b,dark,np.clip((d-.86)/.1,0,1)*.92)
    ed=cv2.GaussianBlur(cv2.dilate((m*255).astype(np.uint8),cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(23,23))),(0,0),2).astype(np.float32)/255; a=np.clip((ed-.45)*6,0,1) if edge else m
    out=b*m[...,None]+np.array((255,253,247),np.float32)*(1-m[...,None]); o=np.dstack([out,a*255]); o=cv2.resize(o,None,fx=.5,fy=.5,interpolation=cv2.INTER_AREA).clip(0,255).astype(np.uint8)
    f=f'cut-{n}{suffix}.webp'; Image.fromarray(o).save(OUT+f,quality=72,method=5); size[f]=o.shape[1::-1]
import sys
if len(sys.argv)>1:
    for n in sys.argv[1:]: cut(n)
    sys.exit()
for n in C: cut(n)
for n in ['trumpet','tenor','bass','clarinet']: cut(n,ink=(38,74,255),dark=(20,20,60),suffix='-blue')
# torn sheets, torn on top
def tear(col,name,seed,W1=1500,H1=560):
    r=np.random.default_rng(seed); y,x=np.mgrid[0:H1,0:W1].astype(np.float32); e=46+noise1(W1,[(6,13),(18,6),(90,2.6),(460,1.4)],r); c=e+np.clip(10+noise1(W1,[(8,6),(40,3),(260,1.6)],r),2,28)
    fib=cv2.GaussianBlur(r.normal(0,1,(H1,W1)).astype(np.float32),(0,0),1.1)*6; a=np.clip((y-e+fib)/2+.5,0,1); gr=cv2.GaussianBlur(r.normal(0,1,(H1,W1)).astype(np.float32),(0,0),1.1); gr=gr/gr.std()*4
    p=np.array(hexc(col),np.float32)+gr[...,None]; w=np.clip((c-y+fib)/3+.5,0,1)[...,None]; p=p*(1-w)+(np.array((254,250,241),np.float32)+gr[...,None]*.6)*w
    Image.fromarray(np.dstack([p.clip(0,255),a*255]).astype(np.uint8)).save(OUT+f'tear-{name}.webp',quality=62,method=5); size[f'tear-{name}.webp']=(W1,H1)
for i,(n,c) in enumerate({'cream':'#f4ead3','amber':'#eab04c','coral':'#d8603f','teal':'#3f8f86','violet':'#7f77c4','blue':'#4f79c8','green':'#7fa870','ink':'#171a2e','pink':'#d98394'}.items()): tear(c,n,50+i)
g=cv2.imread('sheet-music.png',0); g=cv2.resize(g,(1600,int(g.shape[0]*1600/g.shape[1])),interpolation=cv2.INTER_AREA); al=255-g
for nm,col in {'ink':(60,46,36),'light':(244,234,211)}.items(): Image.fromarray(np.dstack([np.full((*g.shape,3),col,np.uint8),al])).save(OUT+f'notes-{nm}.webp',quality=60,method=5); size[f'notes-{nm}.webp']=g.shape[::-1]
r=np.random.default_rng(3); t=512; n0=r.normal(0,1,(t,t)).astype(np.float32); n0=np.tile(n0,(3,3)); n0=cv2.GaussianBlur(n0,(0,0),1.1)[t:2*t,t:2*t]; n0/=n0.std(); Image.fromarray((np.array((243,233,210),np.float32)+n0[...,None]*4).clip(0,255).astype(np.uint8)).save(OUT+'paper.webp',quality=70); size['paper.webp']=(t,t)
json.dump({k:list(map(int,v)) for k,v in size.items()},open(OUT+'sizes.json','w')); print(size)
