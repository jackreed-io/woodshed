import cv2,numpy as np,sys
rng=np.random.default_rng(7)
W,H=640,800; SS=2
NAVY=(22,24,52); CREAM=(252,243,224)
hexc=lambda h:tuple(int(h[i:i+2],16) for i in (1,3,5))
P={ # polygons in source pixels: 'only' = traced by hand; 'add'/'cut' tidy the automatic mask
'trumpet':dict(only=[[(262,140),(268,88),(330,70),(412,70),(428,125),(448,196),(488,198),(470,230),(464,250),(474,300),(464,360),(505,400),(560,424),(615,428),(645,470),(692,590),(737,740),(762,870),(780,972),(742,996),(712,1020),(704,1100),(716,1300),(700,1400),(285,1400),(262,1250),(180,1160),(128,1060),(104,900),(118,740),(150,640),(196,510),(225,470),(300,430),(345,378),(322,318),(286,304),(274,268),(296,230)]]),
'tenor':dict(only=[[(590,190),(640,128),(700,115),(760,148),(802,210),(804,300),(792,395),(815,440),(845,520),(872,590),(868,640),(900,618),(945,596),(990,608),(992,650),(945,762),(884,812),(852,850),(864,950),(852,1022),(805,1058),(840,1090),(874,1130),(908,1200),(903,1290),(862,1348),(800,1362),(745,1340),(700,1400),(335,1400),(298,1310),(268,1262),(228,1272),(188,1100),(158,950),(148,880),(198,790),(233,700),(255,640),(320,560),(400,480),(500,420),(560,365),(546,290),(590,250)]]),
'bass':dict(only=[[(645,75),(680,40),(718,75),(702,110),(702,215),(735,280),(742,370),(706,392),(706,505),(790,592),(838,660),(832,740),(780,790),(776,850),(800,914),(836,930),(850,1000),(852,1090),(800,1190),(722,1232),(620,1237),(518,1202),(480,1160),(470,1275),(400,1268),(405,1150),(412,1000),(400,940),(340,870),(330,1000),(248,1170),(242,1275),(125,1268),(120,1180),(148,1075),(215,955),(215,870),(200,690),(185,640),(205,560),(238,540),(270,470),(300,380),(395,300),(455,290),(470,240),(422,205),(450,178),(490,142),(560,138),(598,175),(638,212),(602,238),(594,285),(556,330),(600,362),(655,325),(655,110)]]),
'guitar':dict(only=[[(188,215),(212,140),(290,95),(400,70),(460,115),(492,200),(526,300),(545,380),(590,430),(628,470),(665,570),(668,606),(700,598),(760,560),(808,528),(828,440),(812,380),(850,335),(905,370),(908,430),(938,470),(922,530),(858,582),(892,670),(856,692),(890,760),(888,815),(864,862),(850,885),(884,960),(884,1050),(858,1112),(900,1180),(910,1400),(262,1400),(245,1200),(222,1080),(188,950),(160,900),(138,872),(88,890),(68,740),(98,600),(148,490),(212,385),(255,350),(230,290),(195,240)]]),
'clarinet':dict(thr=.42,cut=[[(90,874),(290,878),(345,880),(400,862),(446,838),(453,870),(441,950),(440,1060),(443,1200),(449,1260),(454,1400),(90,1400)],[(797,1180),(788,1260),(782,1400),(900,1400),(900,1180)]],
  add=[(440,832),(470,820),(556,790),(765,858),(797,950),(799,1060),(795,1200),(787,1260),(781,1400),(455,1400),(450,1260),(444,1200),(441,1060),(442,950),(454,860)],
  fill=dict(L=[(780,456),(860,454),(950,441),(1060,440),(1200,443),(1260,449),(1400,454)],R=[(780,765),(858,767),(950,797),(1060,799),(1200,795),(1260,787),(1400,781)],drop=(930,1100,-34),
    reg=[(430,846),(470,856),(515,872),(552,892),(557,950),(549,990),(541,1025),(552,1052),(572,1066),(594,1100),(608,1150),(612,1200),(612,1400),(430,1400)])),
'flute':dict(cut=[[(0,820),(104,820),(97,870),(92,950),(94,1048),(118,1066),(130,1150),(150,1270),(188,1400),(0,1400)],[(0,300),(112,330),(96,392),(56,500),(22,640),(28,730),(72,792),(104,832),(0,832)],[(0,520),(38,520),(20,640),(0,700)]],
  add=[(104,815),(200,800),(470,780),(486,1030),(468,1045),(402,1400),(188,1400),(150,1270),(130,1150),(118,1066),(94,1048),(92,950),(97,870)],
  fill=dict(L=[(780,106),(870,97),(950,92),(1040,94),(1062,118),(1150,130),(1270,150),(1400,188)],R=[(780,468),(900,479),(1000,485),(1030,485),(1045,466),(1100,455),(1250,430),(1400,402)],
    reg=[(80,835),(104,850),(128,900),(142,960),(140,1100),(108,1125),(108,1190),(130,1250),(176,1262),(200,1400),(80,1400)])),
'violin':dict(thr=.43,holes=[[(264,984),(350,1028),(438,1052),(440,1108),(262,1110)],[(262,1133),(440,1135),(424,1150),(262,1152)],[(200,1140),(226,1138),(222,1180),(190,1215)]]),
'alto2':dict(cut=[[(340,180),(445,175),(452,215),(400,290),(352,262)],[(425,450),(560,360),(560,900),(425,900)]],add=[(460,190),(500,205),(590,140),(595,165),(545,250),(540,290),(500,345),(415,365),(375,440),(330,440),(340,370)]),
'piano':dict(only=[[(472,92),(488,48),(540,22),(592,48),(612,100),(604,150),(588,192),(642,218),(668,268),(645,330),(648,400),(695,520),(748,680),(806,850),(850,930),(962,1018),(1016,1085),(1026,1138),(1128,1162),(1128,1300),(560,1300),(396,1240),(402,1200),(350,1188),(282,1110),(258,1008),(200,988),(196,920),(240,780),(256,690),(286,600),(396,500),(462,440),(430,446),(100,484),(98,452),(262,436),(300,408),(350,382),(404,392),(402,300),(440,255),(480,222),(515,215),(500,180),(484,160)],[(258,120),(392,120),(400,306),(298,312),(266,240)]])}
def restore(im,L,R,reg,drop=(0,1,0)):
    """Cloth hidden behind furniture, filled from the same row of the player's other side."""
    h,w=im.shape; y=np.arange(h); l=np.interp(y,*zip(*L)); r=np.interp(y,*zip(*R)); X,Y=np.meshgrid(np.arange(w,dtype=np.float32),y.astype(np.float32))
    Y=(Y+np.interp(y,drop[:2],(0,drop[2]))[:,None]).astype(np.float32)  # folds a little higher or lower, so the two legs aren't twins
    o=cv2.remap(im,(r[:,None]-4-(X-l[:,None])).astype(np.float32),Y,cv2.INTER_LINEAR,borderMode=cv2.BORDER_REPLICATE); a=np.zeros(im.shape,np.uint8); cv2.fillPoly(a,[np.array(reg)],255); a=cv2.GaussianBlur(a,(0,0),4).astype(np.float32)/255
    return (im*(1-a)+o*a).astype(np.uint8)
def mask(n):
    im=cv2.imread(f'{n}-src.png',0); p=P.get(n,{}); im=restore(im,**p['fill']) if 'fill' in p else im; M=np.zeros(im.shape,np.uint8)
    if 'only' in p:
        for q in p['only']: cv2.fillPoly(M,[np.array(q)],255,cv2.LINE_AA)
    else:
        m=cv2.imread(f'{n}-mask.png',0); m=cv2.GaussianBlur(m,(0,0),3); M=((m>255*p.get('thr',.5))*255).astype(np.uint8)
        for q in p.get('cut',[]): cv2.fillPoly(M,[np.array(q)],0)
        for k in('add','add2'):
            if k in p: cv2.fillPoly(M,[np.array(p[k])],255)
        c,_=cv2.findContours(M,cv2.RETR_EXTERNAL,cv2.CHAIN_APPROX_SIMPLE); big=sorted(c,key=cv2.contourArea)[-1:]
        keep=np.zeros_like(M); cv2.drawContours(keep,big if n!='piano' else [x for x in c if cv2.contourArea(x)>3000],-1,255,-1); M=keep
    for q in p.get('holes',[]): cv2.fillPoly(M,[np.array(q)],0)
    return im,M
# scale: figure height in card heights; x,y: where a source point (ax,ay) lands on the card
C={'clarinet':dict(s=.93,a=(560,300),at=(.50,.185),paper='#a99cf2',sun='#ffcf5a',ink='#6c3fd0'),
'flute':dict(s=.96,a=(290,200),at=(.48,.185),paper='#7ccbc3',sun='#ff7d57',ink='#147a86'),
'alto2':dict(s=1.38,a=(330,250),at=(.50,.31),paper='#f3b83f',sun='#f0573a',ink='#c0561b'),
'tenor':dict(s=.80,a=(690,330),at=(.56,.20),paper='#ec7b52',sun='#ffe19a',ink='#a8301f'),
'trumpet':dict(s=.92,a=(410,300),at=(.50,.215),paper='#6a9bf0',sun='#ffb03a',ink='#2447b5'),
'guitar':dict(s=.84,a=(480,300),at=(.44,.21),paper='#f6a37d',sun='#3f9d86',ink='#b4432c'),
'bass':dict(s=.90,a=(560,250),at=(.47,.19),paper='#8cc783',sun='#ffd75e',ink='#22764f'),
'violin':dict(s=.86,a=(400,270),at=(.44,.20),paper='#e2a24a',sun='#ffd75e',ink='#8a4a12'),
'piano':dict(s=1.12,a=(530,130),at=(.60,.155),paper='#f294a6',sun='#4a74dc',ink='#b02f63')}
def screen(w,h,per,ang,dx=0):
    y,x=np.mgrid[0:h,0:w].astype(np.float32); a=np.deg2rad(ang); u=(x*np.cos(a)+y*np.sin(a)+dx)*2*np.pi/per; v=(-x*np.sin(a)+y*np.cos(a))*2*np.pi/per
    return (np.cos(u)+np.cos(v))/4+.5
def dots(t,per,ang,dx=0):
    s=screen(t.shape[1],t.shape[0],per,ang,dx); return np.clip((t-s)*per*.55+.5,0,1)
def mix(base,col,a): return base*(1-a[...,None])+np.array(col,np.float32)*a[...,None]
def card(n):
    c=C[n]; w,h=W*SS,H*SS; paper,sun,ink=map(hexc,(c['paper'],c['sun'],c['ink']))
    im,M=mask(n); k=c['s']*h/1400; ax,ay=c['a']; tx,ty=c['at'][0]*w-ax*k,c['at'][1]*h-ay*k; A=np.float32([[k,0,tx],[0,k,ty]])
    g=cv2.warpAffine(im,A,(w,h),flags=cv2.INTER_AREA if k<1 else cv2.INTER_CUBIC,borderMode=cv2.BORDER_REPLICATE); m=cv2.warpAffine(M,A,(w,h))
    m=cv2.GaussianBlur(m,(0,0),2.2*SS); m=np.clip((m.astype(np.float32)-110)/40,0,1)
    v=g[m>.5]; lo,hi=np.percentile(v,(1.5,99.6 if n=='alto2' else 98.5)); t=np.clip((g.astype(np.float32)-lo)/(hi-lo),0,1); med=np.median(t[m>.5]); t=t**(np.log(.46)/np.log(np.clip(med,.12,.85))) if med<.46 else t
    if n=='alto2': t=t**1.75
    if n=='tenor': t=t**1.2
    cl=cv2.createCLAHE(1.8,(6,6)).apply((t*255).astype(np.uint8)); d=1-cl/255.
    out=np.full((h,w,3),paper,np.float32)
    # background: sun with a dotted edge, and a wash of dots rising from the floor
    y,x=np.mgrid[0:h,0:w].astype(np.float32); cx,cy,r=c['at'][0]*w,(c['at'][1]+.13)*h,.40*w; R=np.hypot(x-cx,y-cy)/r
    out=mix(out,sun,np.clip((1-R)*r/2+.5,0,1)*(R<1.02)); ring=np.clip(1-(R-1)/.55,0,1)*.62*(R>=1); out=mix(out,sun,dots(ring,13*SS,45))
    out=mix(out,ink,dots(np.clip((y/h-.42)/.62,0,1)*.62,11*SS,15)*.9)
    # shadow, cream cut edge, then the print
    sh=cv2.GaussianBlur(cv2.warpAffine(m,np.float32([[1,0,9*SS],[0,1,11*SS]]),(w,h)),(0,0),5*SS); out=mix(out,NAVY,sh*.38)
    ed=cv2.GaussianBlur(cv2.dilate((m*255).astype(np.uint8),cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(13*SS,13*SS))),(0,0),1.2*SS).astype(np.float32)/255; ed=np.clip((ed-.45)*6,0,1)
    out=mix(out,CREAM,ed)
    body=np.full((h,w,3),CREAM,np.float32); body=mix(body,ink,np.clip((d-.12)*.78,0,.62)); d2=np.clip((d-.30)/.62,0,1)**1.05
    body=mix(body,NAVY,dots(d2*1.02,6.4*SS,45)*.96); solid=np.clip((d-.86)/.1,0,1); body=mix(body,NAVY,solid*.9)
    off=np.float32([[1,0,1.5*SS],[0,1,-1*SS]]); out=out*(1-m[...,None])+body*m[...,None]
    gr=cv2.GaussianBlur(rng.normal(0,1,(h,w)).astype(np.float32),(0,0),1.1*SS)*13; out=np.clip(out+gr[...,None],0,255)
    o=cv2.resize(out,(W,H),interpolation=cv2.INTER_AREA).astype(np.uint8); cv2.imwrite(f'card-{n}.png',o[...,::-1]); return o
if __name__=='__main__':
    ns=sys.argv[1:] or list(C); S=np.full((2*(H//2+8),4*(W//2+8),3),24,np.uint8)
    for i,n in enumerate(ns): o=cv2.resize(card(n),(W//2,H//2),interpolation=cv2.INTER_AREA); r,c=divmod(i,4); S[r*(H//2+8):r*(H//2+8)+H//2,c*(W//2+8):c*(W//2+8)+W//2]=o
    cv2.imwrite('sheet.png',S[...,::-1])
