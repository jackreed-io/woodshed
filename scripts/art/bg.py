import art; from art import *
torn=cv2.imread('/home/claude/woodshed/src/assets/players/torn.webp',-1)
w,h=W*SS,H*SS; yy,xx=np.mgrid[0:h,0:w].astype(np.float32)
def noise1(n,o,r):
    y=np.zeros(n,np.float32)
    for f,a in o: y+=np.interp(np.arange(n),np.linspace(0,n,f),r.normal(0,1,f))*a
    return y
def grainy(col,r,amp=7,big=5):
    f=cv2.GaussianBlur(r.normal(0,1,(h,w)).astype(np.float32),(0,0),1.4); f/=f.std(); b=cv2.resize(r.normal(0,1,(10,8)).astype(np.float32),(w,h),interpolation=cv2.INTER_CUBIC)
    return np.array(col,np.float32)+(f*amp*.6+b*big*.28)[...,None]
def sheet(out,col,p,ang,r,side=1,amp=7):
    """lay a sheet of colored paper torn along a line through p (fractions) at ang degrees; the paper is on `side`"""
    a=np.deg2rad(ang); nx,ny=-np.sin(a),np.cos(a); d=((xx-p[0]*w)*nx+(yy-p[1]*h)*ny)*side; t=(xx-p[0]*w)*np.cos(a)+(yy-p[1]*h)*np.sin(a)
    L=int(2.4*h); idx=np.clip(t+L/2,0,L-1).astype(np.int32); e=noise1(L,[(9,20),(30,8),(130,3.4),(700,2)],r)[idx]; c=np.clip(noise1(L,[(12,9),(60,5),(420,2.4)],r)+17,3,44)[idx]
    fib=cv2.GaussianBlur(r.normal(0,1,(h,w)).astype(np.float32),(0,0),1.7)*9; d=d-e+fib
    al=np.clip(d/3+.5,0,1); sh=cv2.GaussianBlur(np.roll(al,(8,5),(0,1)),(0,0),11); out=out*(1-(sh*.34)[...,None])+np.array(NAVY,np.float32)*(sh*.34)[...,None]
    core=np.clip((c-d)/5+.5,0,1); pc=grainy(col,r,amp); wh=np.array((252,248,238),np.float32)+(fib*.8)[...,None]; body=pc*(1-core[...,None])+wh*core[...,None]
    return out*(1-al[...,None])+body*al[...,None]
def lines(out,ink,y0,gap,a,ang=0):
    t=np.deg2rad(ang); v=yy*np.cos(t)-xx*np.sin(t); m=np.zeros((h,w),np.float32)
    for k in range(5): m=np.maximum(m,np.exp(-((v-(y0+k*gap))/2.1)**2))
    return mix(out,ink,m*a)
def shade(c,k): c=np.array(c,float); return tuple(np.clip(c*k if k<1 else c+(255-c)*(k-1),0,255))
# paper, second sheet, ink: calmer, fewer colors
PAL={'clarinet':('#7f77c4','#e9b949','#4b3a94'),'flute':('#5fa39d','#e88a66','#1d6a70'),'alto2':('#dfa23a','#c9503a','#94431a'),'tenor':('#cf6847','#eab04c','#8c2f20'),'trumpet':('#5c82c4','#e6a23c','#27458f'),'guitar':('#4d8d7d','#e7a183','#1f5a4e'),'bass':('#7fa870','#e3c158','#2f6640'),'violin':('#b98452','#e9c46a','#6a3d14'),'piano':('#d98394','#4d6fb8','#8f2f52')}
SPLIT={'clarinet':(.50,-24),'flute':(.46,17),'alto2':(.55,-13),'tenor':(.45,25),'trumpet':(.47,21),'guitar':(.53,-19),'bass':(.44,-14),'violin':(.48,18),'piano':(.54,23)}
MSPLIT={'clarinet':(.40,14),'flute':(.44,-12),'alto2':(.47,11),'tenor':(.40,-15),'trumpet':(.43,-13),'guitar':(.44,13),'bass':(.42,12),'violin':(.43,13),'piano':(.46,-12)}
def background(n,kind,r):
    p,s,ink=map(hexc,PAL[n]); i=list(C).index(n); f=1 if i%2 else -1
    if kind=='flat': return grainy(p,r,8,7)
    if kind=='torn':
        o=grainy(p,r,8,6); return sheet(o,s,(.5,SPLIT[n][0]),SPLIT[n][1],r)
    if kind=='strips':
        o=grainy(p,r,8,5); o=sheet(o,shade(p,.72),(.5,.30),f*-9,r); o=sheet(o,s,(.5,.56),f*13,r); return o
    if kind=='music':
        o=grainy((236,220,186),r,8,8); g=cv2.imread('sheet-music.png',0); k=.70; ang=f*4.5
        A=cv2.getRotationMatrix2D((1500,60+(i%3)*450),ang,k); A[0,2]+=w*.5-(1500-(i*173)%520+180); A[1,2]+=h*.13-(60+(i%3)*450)
        m=1-cv2.warpAffine(g,A,(w,h),flags=cv2.INTER_AREA,borderValue=255).astype(np.float32)/255; m*=np.clip(.86+cv2.GaussianBlur(r.normal(0,1,(h,w)).astype(np.float32),(0,0),2)*1.1,0,1)
        o=mix(o,(74,56,44),m*.88); v=np.hypot((xx/w-.5)*1.5,(yy/h-.32)*1.5); o*=(1-.16*np.clip(v-.45,0,1))[...,None]
        return sheet(o,p,(.5,MSPLIT[n][0]),MSPLIT[n][1],r)
    if kind=='photo':
        im,M=mask(n); g=im.astype(np.float32); z={'clarinet':(575,700,3.0),'flute':(330,590,2.6),'alto2':(480,280,2.6),'tenor':(720,1000,2.4),'trumpet':(350,680,3.0),'guitar':(760,760,2.4),'bass':(690,850,2.6),'piano':(300,430,2.4)}[n]
        k=z[2]*h/1400; A=np.float32([[k,0,w*.5-z[0]*k],[0,k,h*.40-z[1]*k]]); b=cv2.warpAffine(im,A,(w,h),flags=cv2.INTER_CUBIC,borderMode=cv2.BORDER_REFLECT); b=cv2.GaussianBlur(b,(0,0),5).astype(np.float32); lo,hi=np.percentile(b,(3,97)); t=1-np.clip((b-lo)/(hi-lo),0,1)
        return mix(grainy(p,r,7,5),shade(p,.62),dots(t*.86,22*SS,45))
def figure(n,out):
    c=C[n]; ink=hexc(PAL[n][2]); im,M=mask(n); k=c['s']*h/1400; ax,ay=c['a']; A=np.float32([[k,0,c['at'][0]*w-ax*k],[0,k,c['at'][1]*h-ay*k]])
    g=cv2.warpAffine(im,A,(w,h),flags=cv2.INTER_AREA if k<1 else cv2.INTER_CUBIC,borderMode=cv2.BORDER_REPLICATE); m=cv2.warpAffine(M,A,(w,h)); m=np.clip((cv2.GaussianBlur(m,(0,0),2.2*SS).astype(np.float32)-110)/40,0,1)
    v=g[m>.5]; lo,hi=np.percentile(v,(1.5,99.6 if n=='alto2' else 98.5)); t=np.clip((g.astype(np.float32)-lo)/(hi-lo),0,1); med=np.median(t[m>.5]); t=t**(np.log(.46)/np.log(np.clip(med,.12,.85))) if med<.46 else t
    if n=='alto2': t=t**1.75
    if n=='tenor': t=t**1.2
    d=1-cv2.createCLAHE(1.8,(6,6)).apply((t*255).astype(np.uint8))/255.
    sh=cv2.GaussianBlur(cv2.warpAffine(m,np.float32([[1,0,7*SS],[0,1,9*SS]]),(w,h)),(0,0),6*SS); out=mix(out,NAVY,sh*.55)
    ed=cv2.GaussianBlur(cv2.dilate((m*255).astype(np.uint8),cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(11*SS,11*SS))),(0,0),1.2*SS).astype(np.float32)/255; out=mix(out,(255,252,244),np.clip((ed-.45)*6,0,1))
    b=mix(np.full((h,w,3),CREAM,np.float32),ink,np.clip((d-.12)*.62,0,.5)); b=mix(b,NAVY,dots(np.clip((d-.30)/.62,0,1)**1.05*1.02,6.4*SS,45)*.96); b=mix(b,NAVY,np.clip((d-.86)/.1,0,1)*.9)
    return out*(1-m[...,None])+b*m[...,None]
def make(n,kind):
    r=np.random.default_rng(100+list(C).index(n)); o=np.clip(figure(n,background(n,kind,r)),0,255); return cv2.resize(o,(W,H),interpolation=cv2.INTER_AREA).astype(np.uint8)
def dressed(o,name):
    o=o[:int(W*4.7/4)].copy(); s=cv2.resize(torn,(W+4,150)); a=s[:,2:-2,3:]/255.; y=o.shape[0]-148; o[y:]=(o[y:]*(1-a[:148])+s[:148,2:-2,2::-1]*a[:148]).astype(np.uint8); cv2.putText(o,name,(38,o.shape[0]-42),cv2.FONT_HERSHEY_DUPLEX,1.5,(22,26,54),4,cv2.LINE_AA); return o
if __name__=='__main__':
    T={'clarinet':'Clarinet','tenor':'Tenor sax','trumpet':'Trumpet','guitar':'Guitar','bass':'Bass'}
    for kd in ['torn','flat','strips','music']:
        cells=[cv2.resize(dressed(make(n,kd),t),(330,388),interpolation=cv2.INTER_AREA) for n,t in T.items()]; S=np.full((408,5*342+8,3),(20,22,27),np.uint8)
        for i,c in enumerate(cells): S[10:398,8+i*342:338+i*342]=c
        cv2.imwrite(f'opt-{kd}.png',S[...,::-1])
    cv2.imwrite('opts.png',np.vstack([cv2.imread(f'opt-{k}.png') for k in ['torn','flat','strips','music']]))
