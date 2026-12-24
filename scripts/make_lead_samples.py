import subprocess, numpy as np, os
SETS={'cl-':'clarinet','fl-':'flute','as-':'alto-sax','ts-':'tenor-sax','tp-':'trumpet','gt-':'guitar','fd-':'fiddle'}
for d in SETS.values(): os.makedirs('out/'+d,exist_ok=True)
SR=44100
F={n:i for i,n in enumerate(['C','Db','D','Eb','E','F','Gb','G','Ab','A','Bb','B'])}
def rd(f): return np.frombuffer(subprocess.run(['ffmpeg','-v','error','-i',f,'-ac','1','-ar',str(SR),'-f','f32le','-'],capture_output=True,check=True).stdout,np.float32).copy()
def pitch(x,f0):
    # strongest partial near multiples: check the fundamental against its name
    seg=x[int(.5*SR):int(1.3*SR)]*np.hanning(int(1.3*SR)-int(.5*SR)); S=abs(np.fft.rfft(seg,1<<18)); fr=np.fft.rfftfreq(1<<18,1/SR)
    m=(fr>f0*.94)&(fr<f0*1.06); return 1200*np.log2(fr[m][S[m].argmax()]/f0)
for f in sorted(x for x in os.listdir('.') if x[:3] in SETS and x.endswith('.mp3')):
    n=f[3:-4]; midi=F[n[:-1]]+12*(int(n[-1])+1); f0=440*2**((midi-69)/12); x=rd(f); d0=len(x)/SR
    st=np.argmax(abs(x)>0.02*abs(x).max()); x=x[max(0,st-40):]
    cents=pitch(x,f0)
    if f[:3]!='gt-':
        rms=lambda s:np.sqrt((s**2).mean())
        w=int(.25*SR); best=(-1,0,0)
        # search start and length together for the join that matches best in shape and loudness
        for a in range(int(.5*SR),int(1.2*SR),int(.05*SR)):
            A=x[a:a+w]
            hi=min(int(1.7*SR),int(2.75*SR)-a-w); seg=x[a+int(.7*SR):a+hi+w]
            nf=1<<int(np.ceil(np.log2(len(seg)+w))); cc=np.fft.irfft(np.fft.rfft(seg,nf)*np.conj(np.fft.rfft(A,nf)),nf)[:len(seg)-w]
            e=np.sqrt(np.convolve(seg**2,np.ones(w),'valid')[:len(cc)]*(A**2).sum()) if False else np.sqrt((np.cumsum(np.r_[0,seg**2])[w:w+len(cc)]-np.cumsum(np.r_[0,seg**2])[:len(cc)])*(A**2).sum())
            r=cc/e; k=int(r.argmax())
            if r[k]>best[0]: best=(r[k],a,k+int(.7*SR))
        c,a,best=best; y=x[:a+best+w].copy(); t=np.linspace(0,1,w); comp=1/np.sqrt((1-t)**2+t**2+2*t*(1-t)*c)
        while len(y)<8*SR:
            nxt=x[a:a+best+w]; y=np.concatenate([y[:-w],(y[-w:]*(1-t)+nxt[:w]*t)*comp,nxt[w:]])
        y=y[:8*SR]
        # even out the recording's own swell so a long tone stays steady
        k=np.hanning(int(.16*SR)); k/=k.sum(); e=np.sqrt(np.convolve(y**2,k,'same')+1e-9); ref=np.median(e[int(.5*SR):7*SR]); g=(ref/e)**.75; ramp=np.clip((np.arange(len(y))/SR-.15)/.3,0,1); y=y*(1+(g-1)*ramp)
        H=SR//10; env=np.array([rms(y[k:k+H]) for k in np.arange(SR//2,7*SR,H)]); wob=20*np.log10(env.max()/env.min()); ex=np.array([rms(x[k:k+H]) for k in np.arange(SR//2,int(2.4*SR),H)]); print('   wobble dB',round(wob,1),'original',round(20*np.log10(ex.max()/ex.min()),1)); y[-SR//2:]*=np.linspace(1,0,SR//2); out='out/'+SETS[f[:3]]+'/'+n+'.mp3'
    else: y=x; c=1; y[-2000:]*=np.linspace(1,0,2000); out='out/guitar/'+n+'.mp3'
    y=y/abs(y).max()*.8
    subprocess.run(['ffmpeg','-v','error','-y','-f','f32le','-ar',str(SR),'-ac','1','-i','-','-b:a','64k',out],input=y.astype(np.float32).tobytes(),check=True)
    print(f,round(d0,2),'cents',round(cents),'join',round(float(c),3),os.path.getsize(out))
