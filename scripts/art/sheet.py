"""Engrave a page of Petzold's Minuet in G (1725, public domain) with VexFlow, for the paper behind the players."""
from playwright.sync_api import sync_playwright
import pathlib,json,glob
vf=next(p for p in ['/home/claude/woodshed/node_modules/vexflow/build/cjs/vexflow.js','/home/claude/woodshed/node_modules/vexflow/build/vexflow.js','/home/claude/woodshed/node_modules/vexflow/build/cjs/vexflow-debug.js'] if pathlib.Path(p).exists())
A="d/5 g/4,8 a/4,8 b/4,8 c/5,8|d/5 g/4 g/4|e/5 c/5,8 d/5,8 e/5,8 f/5,8|g/5 g/4 g/4|c/5 d/5,8 c/5,8 b/4,8 a/4,8|b/4 c/5,8 b/4,8 a/4,8 g/4,8"
bars=(A+"|f/4 g/4,8 a/4,8 b/4,8 g/4,8|a/4,hd|"+A+"|a/4 b/4,8 a/4,8 g/4,8 f/4,8|g/4,hd").split('|')
js="""(bars)=>{const V=window.Vex.Flow;const el=document.getElementById('o');const r=new V.Renderer(el,V.Renderer.Backends.SVG);r.resize(1000,1300);const c=r.getContext();
for(let k=0;k<20;k++){const row=Math.floor(k/3),i=k%3;const w=i?285:370,x=i?380+(i-1)*285:10;const s=new V.Stave(x,10+row*150,w);if(!i){s.addClef('treble').addKeySignature('G');if(!row)s.addTimeSignature('3/4')}s.setContext(c).draw();
const ns=bars[k%16].split(' ').map(t=>{const [p,d='q']=t.split(',');const n=new V.StaveNote({keys:[p],duration:d==='hd'?'hd':d,auto_stem:true});if(d==='hd')V.Dot.buildAndAttach([n]);return n});
const e=ns.filter(n=>n.getDuration()==='8');const bm=[];if(e.length)bm.push(new V.Beam(e,true));V.Formatter.FormatAndDraw(c,s,ns);bm.forEach(b=>b.setContext(c).draw())}}"""
with sync_playwright() as p:
    b=p.chromium.launch(); pg=b.new_page(viewport={'width':1000,'height':1300},device_scale_factor=3); pg.on('pageerror',lambda e:print(e)); pg.set_content('<body style="margin:0;background:#fff"><div id=o></div>'); pg.add_script_tag(path=vf); pg.evaluate(js,bars); pg.screenshot(path='sheet-music.png'); b.close()
