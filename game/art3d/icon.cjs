// the first letter of the title logo, as an icon: icon2.cjs OUTDIR
const {chromium}=require('playwright'),fs=require('fs'),D=process.argv[2];(async()=>{const b=await chromium.launch();const p=await b.newPage({viewport:{width:900,height:400}});await p.goto('http://localhost:5173/?dev&nt');await p.waitForTimeout(1200);
const r=await p.evaluate(async()=>{await document.fonts.load('400px "Abril Fatface"');const BG='#5e0f20',BONE='#f7efdf',RED='#e5342b',INK='#120d14',out={},mk=N=>{const c=document.createElement('canvas');c.width=c.height=N;return c};
// H: height of the paper, as a share of the canvas
const tile=(x,N,H,o={})=>{const h=H*N,w=h*.88,P=[[.01,.03],[.99,.0],[.965,1],[.03,.955]].map(([a,b])=>[(a-.5)*w,(b-.5)*h]);const path=(dx,dy)=>{x.beginPath();P.forEach(([a,b],i)=>i?x.lineTo(a+dx,b+dy):x.moveTo(a+dx,b+dy));x.closePath();x.fill()};
x.save();x.translate(N/2,N/2);x.rotate(-.06);if(!o.mono){x.fillStyle=INK;path(h*.035,h*.04)}x.fillStyle=o.mono?'#fff':BONE;path(0,0);x.font=`${h*1.32}px "Abril Fatface"`;x.textAlign='left';x.textBaseline='alphabetic';const m=x.measureText('e'),W=m.actualBoundingBoxRight+m.actualBoundingBoxLeft,A=m.actualBoundingBoxAscent,B=m.actualBoundingBoxDescent;if(o.mono)x.globalCompositeOperation='destination-out';x.fillStyle=o.mono?'#000':RED;x.fillText('e',-W/2+m.actualBoundingBoxLeft,(A-B)/2);x.restore()};
{const c=mk(1024),x=c.getContext('2d');x.fillStyle=BG;x.fillRect(0,0,1024,1024);tile(x,1024,.76);out.icon=c.toDataURL()}
{const c=mk(1024),x=c.getContext('2d');tile(x,1024,.47);out['icon-fg']=c.toDataURL()}
{const c=mk(1024),x=c.getContext('2d');tile(x,1024,.47,{mono:1});out['icon-mono']=c.toDataURL()}
{const c=mk(800),x=c.getContext('2d');tile(x,800,.72);out.splash=c.toDataURL()}return out});
for(const k in r)fs.writeFileSync(D+'/'+k+'.png',Buffer.from(r[k].split(',')[1],'base64'));await b.close()})()
