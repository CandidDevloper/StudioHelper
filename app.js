const $=id=>document.getElementById(id);
let sheets=[],cover=null,own=null,t=0,playing=false,busy=false,stop=false,last=0;
const reel=()=>$('vtype').value==='reel';
const load=async(f,small)=>{const m=document.body.classList.contains('mobile');
  const full=await Photo.bitmap(f),cap=reel()?(small?1000:m?2560:3840):(small?(m?1400:1800):(m?3000:4800));
  const k=Math.min(1,cap/Math.max(full.width,full.height));
  if(k===1)return full;
  const out=await createImageBitmap(full,{resizeWidth:Math.max(1,Math.round(full.width*k)),resizeHeight:Math.max(1,Math.round(full.height*k)),resizeQuality:'high'});full.close();return out};
const kept={}; // original files that a saved project must carry
const bound=async(f,max)=>{const b=await Photo.bitmap(f),k=Math.min(1,max/Math.max(b.width,b.height));if(k===1)return b;
  const o=await createImageBitmap(b,{resizeWidth:Math.round(b.width*k),resizeHeight:Math.round(b.height*k),resizeQuality:'high'});b.close();return o};
// keep full-size pictures only for the listed sheets; the rest use their small preview
async function sharpen(keep){
  if(!reel()){const list=book().list;list.forEach((o,i)=>{if(!keep.includes(i))o.img=o.src=null});keep=keep.flatMap(i=>list[i]?list[i].items:[])}
  for(const [i,s] of sheets.entries())if(!keep.includes(i)&&s.img!==s.small){s.img.close();s.img=s.small}
  for(const i of keep){const s=sheets[i];if(s&&s.img===s.small)s.img=await load(s.file)}
}
// The album is built from whatever sizes are added. Wide images are two-page sheets;
// other images are single pages, placed two to a spread like a printed album.
let bookCache=null,bookKey='';
function book(){
  const mode=$('layout').value,key=mode+'|'+sheets.map(s=>s.id).join();
  if(key===bookKey)return bookCache;
  const aspect=s=>s.small.width/s.small.height,median=a=>[...a].sort((x,y)=>x-y)[a.length>>1];
  const wide=s=>mode==='spread'||(mode==='auto'&&aspect(s)>=1.25),list=[];let waiting=null;
  sheets.forEach((s,i)=>{
    if(wide(s)){if(waiting){list.push(waiting);waiting=null}list.push({type:'sheet',items:[i]})}
    else if(waiting){waiting.items.push(i);waiting.type='pair';list.push(waiting);waiting=null}
    else waiting={type:'single',items:[i]}});
  if(waiting)list.push(waiting);
  const spreads=sheets.filter(wide),page=spreads.length?median(spreads.map(aspect))/2:Math.min(1.5,Math.max(.66,median(sheets.map(aspect))||1.5));
  bookKey=key;return bookCache={list,R:page*2};
}
// one spread picture: the original sheet, or pages composed on paper without cropping
function spreadImage(i){
  const {list,R}=book(),o=list[i],imgs=o.items.map(n=>sheets[n].img);
  if(o.type==='sheet'&&Math.abs(imgs[0].width/imgs[0].height/R-1)<.03)return imgs[0];
  if(o.img&&o.src.every((x,n)=>x===imgs[n]))return o.img;
  const full=o.items.some(n=>sheets[n].img!==sheets[n].small),max=full?(document.body.classList.contains('mobile')?3000:4800):2000;
  const widest=Math.max(...imgs.map(m=>Math.max(m.width,m.height*R)));
  const cv=document.createElement('canvas');cv.width=Math.round(Math.min(max,o.type==='sheet'?widest:widest*2));cv.height=Math.round(cv.width/R);
  const g=cv.getContext('2d');g.imageSmoothingQuality='high';g.fillStyle='#fbf9f5';g.fillRect(0,0,cv.width,cv.height);
  const place=(m,x,w)=>{const pad=Math.abs(m.width/m.height/(w/cv.height)-1)<.03?0:cv.height*.035,k=Math.min((w-2*pad)/m.width,(cv.height-2*pad)/m.height);
    g.drawImage(m,x+(w-m.width*k)/2,(cv.height-m.height*k)/2,m.width*k,m.height*k)};
  if(o.type==='sheet')place(imgs[0],0,cv.width);
  else if(o.type==='pair'){place(imgs[0],0,cv.width/2);place(imgs[1],cv.width/2,cv.width/2)}
  else{ // a lone page: the photo on the right, a soft wash of it on the left
    const m=imgs[0],t=document.createElement('canvas');t.width=96;t.height=96;const tg=t.getContext('2d');tg.filter='blur(5px)';tg.drawImage(m,-8,-8,112,112);
    g.drawImage(t,0,0,cv.width/2,cv.height);g.fillStyle='rgba(251,249,245,.55)';g.fillRect(0,0,cv.width/2,cv.height);
    place(m,cv.width/2,cv.width/2)}
  o.img=cv;o.src=imgs;return cv;
}
let pending=0;
function loading(n){pending+=n;if(pending){playing=false;quiet();$('play').textContent='Play'}
  $('files').disabled=pending>0;$('play').disabled=$('render').disabled=pending>0||!sheets.length}
const ease=x=>x<.5?4*x*x*x:1-Math.pow(-2*x+2,3)/2;
const mix=(a,b,p)=>a+(b-a)*p;

let buildTimeline=function(){
  const clamp=(id,d,lo,hi)=>Math.min(hi,Math.max(lo,+$(id).value||d));
  const H=clamp('hold',3,1,20),T=clamp('turn',1.8,.8,5),L=[];
  const add=(type,d,i)=>L.push({type,d,i});
  if(!sheets.length)return L;
  if(cover){add('cover',2.5,0);add('open',T*1.2,0)}
  const list=book().list,last=list.length-1;
  list.forEach((o,i)=>{
    if($('tour').checked){
      add('rest',.7,i);
      if(o.type!=='single'){add('left',H+2.4,i);add('rest',.5,i)}
      add('right',H+2.4,i);add('rest',.5,i);
    }else{add('in',1,i);add('hold',H,i);add('out',.8,i)}
    if(i<last)add('turn',T,i);
  });
  add('end',2,last);
  if(studio||['sabove','sname','sline','sinfo'].some(id=>$(id).value.trim()))add('studio',6,last);
  return L;
};
let tcache=null,tkey='';
function timeline(){
  const k=[reel(),sheets.map(s=>s.id).join(),$('hold').value,$('turn').value,$('tour').checked,$('layout').value,!!cover,!!studio,
    ['sabove','sname','sline','sinfo'].map(id=>$(id).value.trim()).join('~'),self.tlExtra?tlExtra():''].join('|');
  if(tcache&&k===tkey)return tcache;tkey=k;return tcache=buildTimeline();
}
const total=()=>timeline().reduce((a,s)=>a+s.d,0);

// name, centre colour, edge colour, accent, pattern
const BG=[['Royal maroon','#7a1f38','#1c050c','#e2b866','bokeh'],['Midnight gold','#1d2b5c','#050814','#e8c477','bokeh'],
['Emerald palace','#14594a','#031712','#d9bd72','damask'],['Ivory champagne','#fff8ea','#cdb48c','#8d6a2f','bokeh'],
['Purple velvet','#54206b','#12041c','#e6c27a','curtain'],['Black and gold','#2a2620','#050403','#d9ae55','rays'],
['Rose blush','#ffe9e6','#d99a9c','#fff6ee','bokeh'],['Pearl marble','#ffffff','#d9d6d0','#a8946a','marble'],
['Sapphire stage','#1f5fa8','#04112b','#bfe0ff','rays'],['Red curtain','#a3141f','#2a0206','#ffcf7a','curtain']],OWN=BG.length;
const light=()=>[3,6,7].includes(+$('bg').value);
const UTSAV=OWN+1; // first South Indian background
function paintBackground(c,W,H){
  const v=+$('bg').value;
  if(v===OWN&&own){const k=Math.max(W/own.width,H/own.height);
    c.drawImage(own,(W-own.width*k)/2,(H-own.height*k)/2,own.width*k,own.height*k);border(c,W,H);return}
  if(v>=UTSAV&&v<UTSAV+Utsav.names.length){Utsav.paint(c,W,H,v-UTSAV);border(c,W,H);return}
  const [,a,b,g,kind]=BG[v]||BG[0];
  const r=c.createRadialGradient(W/2,H*.4,0,W/2,H/2,W*.65);r.addColorStop(0,a);r.addColorStop(1,b);
  c.fillStyle=r;c.fillRect(0,0,W,H);
  c.save();c.fillStyle=c.strokeStyle=g;
  if(kind==='bokeh')for(let i=0;i<70;i++){c.globalAlpha=.08+(i%5)*.03;c.beginPath();c.arc((i*373.7)%1000/1000*W,(i*617.3)%1000/1000*H,W*(.002+(i%7)*.0015),0,7);c.fill()}
  if(kind==='rays'){c.globalAlpha=.07;for(let i=-5;i<=5;i++){c.beginPath();c.moveTo(W/2,-H*.2);c.lineTo(W/2+i*W*.16-W*.035,H);c.lineTo(W/2+i*W*.16+W*.035,H);c.fill()}}
  if(kind==='damask'){c.globalAlpha=.14;c.lineWidth=W*.001;const d=W/16;
    for(let y=0;y<H+d;y+=d)for(let x=0;x<W+d;x+=d){c.beginPath();c.moveTo(x,y-d/2);c.quadraticCurveTo(x,y,x+d/2,y);c.quadraticCurveTo(x,y,x,y+d/2);c.quadraticCurveTo(x,y,x-d/2,y);c.quadraticCurveTo(x,y,x,y-d/2);c.stroke()}}
  if(kind==='curtain')for(let i=0;i<14;i++){const x=i*W/14,f=c.createLinearGradient(x,0,x+W/14,0);
    f.addColorStop(0,'rgba(0,0,0,.45)');f.addColorStop(.5,'rgba(255,255,255,.09)');f.addColorStop(1,'rgba(0,0,0,.45)');c.fillStyle=f;c.fillRect(x,0,W/14+1,H)}
  if(kind==='marble'){c.globalAlpha=.22;for(let i=0;i<14;i++){c.lineWidth=W*(.0005+(i%4)*.0006);let x=(i*271)%1000/1000*W,y=0;c.beginPath();c.moveTo(x,y);
    while(y<H){const nx=x+Math.sin(i*3+y/H*9)*W*.05;c.quadraticCurveTo(x+W*.03,y+H*.06,nx,y+H*.14);x=nx;y+=H*.14}c.stroke()}}
  c.restore();border(c,W,H);
}
// painted once per size and style, then reused for every frame
const backs=new Map();let ownVersion=0;
function backdrop(W,H){
  const key=[W,H,$('bg').value,$('border').value,$('bcol').value,ownVersion].join();
  let o=backs.get(key);if(o)return o;
  if(backs.size>5)backs.clear();
  o=document.createElement('canvas');o.width=W;o.height=H;paintBackground(o.getContext('2d'),W,H);backs.set(key,o);return o;
}
function background(c,W,H){c.drawImage(backdrop(W,H),0,0)}
function border(c,W,H){
  const style=$('border').value,col=$('bcol').value;if(style==='none')return;
  const m=W*.02,u=W*.01;
  c.save();c.strokeStyle=c.fillStyle=col;c.lineWidth=W*.0016;c.shadowColor='rgba(0,0,0,.45)';c.shadowBlur=W*.003;
  const box=d=>c.strokeRect(d,d,W-2*d,H-2*d);
  // draws one corner design, mirrored into all four corners
  const corners=fn=>{for(const [x,y,sx,sy] of [[m,m,1,1],[W-m,m,-1,1],[m,H-m,1,-1],[W-m,H-m,-1,-1]]){c.save();c.translate(x,y);c.scale(sx,sy);fn();c.restore()}};
  const dot=(x,y,r)=>{c.beginPath();c.arc(x,y,r,0,7);c.fill()};
  if(style==='double'){box(m);box(m+u*.8)}
  if(style==='frame'){c.lineWidth=u*1.3;box(u*.9);c.lineWidth=W*.0012;box(u*2.2)}
  if(style==='corners'){box(m);corners(()=>{for(const k of [1,.65]){c.beginPath();c.moveTo(u*.7,u*9*k);c.bezierCurveTo(u*.7,u*3*k,u*3*k,u*.7,u*9*k,u*.7);c.stroke()}
    c.beginPath();c.arc(u*3.2,u*3.2,u*1.1,0,7);c.stroke();dot(u*3.2,u*3.2,u*.45);dot(u*9.6,u*.7,u*.3);dot(u*.7,u*9.6,u*.3)})}
  if(style==='pearls'){const step=u*1.5;for(let x=m;x<=W-m;x+=step){dot(x,m,u*.34);dot(x,H-m,u*.34)}
    for(let y=m+step;y<H-m;y+=step){dot(m,y,u*.34);dot(W-m,y,u*.34)}}
  if(style==='deco'){box(m);corners(()=>{for(const k of [2,3.5,5]){c.strokeRect(u*.6,u*.6,u*k,u*k)}
    c.beginPath();for(const [x,y] of [[10,2],[9,9],[2,10]]){c.moveTo(u*.6,u*.6);c.lineTo(u*x,u*y)}c.stroke()})}
  if(style==='vine'){box(m*.7);corners(()=>{for(const flip of [0,1]){c.save();if(flip){c.rotate(Math.PI/2);c.scale(1,-1)}
    c.beginPath();c.moveTo(0,u*.8);c.bezierCurveTo(u*4,u*3,u*8,0,u*14,u*1.2);c.stroke();
    for(let i=1;i<8;i++){c.beginPath();c.ellipse(u*i*1.7,u*(1.5+(i%2?.9:-.4)),u*.8,u*.3,i%2?.6:-.6,0,7);c.fill()}c.restore()}
    for(let p=0;p<6;p++)dot(u*1.8+Math.cos(p*1.05)*u,u*1.8+Math.sin(p*1.05)*u,u*.55)})}
  c.restore();
}

// half: 0 = left page, 1 = right page
function page(c,img,half,x,y,w,h){
  c.drawImage(img,half*img.width/2,0,img.width/2,img.height,x,y,w,h);
}
function fit(img,pw,ph){ // cover photo of any shape, shown whole on one page
  const o=document.createElement('canvas');o.width=Math.min(2400,Math.round(Math.max(img.width,img.height*pw/ph)));o.height=Math.round(o.width*ph/pw);
  const g=o.getContext('2d'),k=Math.min(o.width/img.width,o.height/img.height),K=Math.max(o.width/img.width,o.height/img.height)*1.1;
  g.filter='blur(30px) brightness(.6)';g.drawImage(img,(o.width-img.width*K)/2,(o.height-img.height*K)/2,img.width*K,img.height*K);g.filter='none';
  g.drawImage(img,(o.width-img.width*k)/2,(o.height-img.height*k)/2,img.width*k,img.height*k);
  return o;
}
let coverCache=null,coverKey='';
function coverPage(pw,ph){const k=cover.width+':'+(ph/pw).toFixed(3);
  if(k!==coverKey){coverKey=k;coverCache=fit(cover,pw,ph)}return coverCache}

function shadow(c,x,y,w,h){c.save();c.shadowColor='rgba(0,0,0,.55)';c.shadowBlur=h*.07;c.shadowOffsetY=h*.035;c.fillStyle='#222';c.fillRect(x,y,w,h);c.restore()}
function crease(c,x,y,h){const g=c.createLinearGradient(x-h*.06,0,x+h*.06,0);
  g.addColorStop(0,'transparent');g.addColorStop(.5,'rgba(0,0,0,.28)');g.addColorStop(1,'transparent');
  c.fillStyle=g;c.fillRect(x-h*.06,y,h*.12,h)}

// Bending page: thin strips along a curve, with perspective
function curl(c,p,cx,cy,pw,ph,front,fHalf,back,bHalf){
  const N=90,D=pw*6,S=[];let x=0,z=0;
  for(let i=0;i<N;i++){
    const u=(i+.5)/N;
    const a=Math.max(0,Math.min(Math.PI,Math.PI*p+Math.sin(Math.PI*p)*1.2*(.5-u)));
    const nx=x+Math.cos(a)*pw/N,nz=z+Math.sin(a)*pw/N;
    S.push({i,x0:x,x1:nx,z:(z+nz)/2,a});x=nx;z=nz;
  }
  c.fillStyle=`rgba(0,0,0,${.3*Math.sin(Math.PI*p)})`;
  c.fillRect(cx+Math.min(0,x),cy-ph/2,Math.abs(x),ph);
  S.sort((a,b)=>a.z-b.z);
  for(const s of S){
    const k=D/(D-s.z),h=ph*k,xa=cx+s.x0*k,xb=cx+s.x1*k;
    const isFront=s.x1>=s.x0,img=isFront?front:back,half=isFront?fHalf:bHalf;
    const sw=(half<0?img.width:img.width/2),base=half===1?sw:0;
    const u=isFront?s.i/N:1-(s.i+1)/N;
    const dx=Math.min(xa,xb),dw=Math.abs(xb-xa)+1;
    c.drawImage(img,base+u*sw,0,sw/N,img.height,dx,cy-h/2,dw,h);
    c.fillStyle=`rgba(0,0,0,${(1-Math.abs(Math.cos(s.a)))*.38})`;
    c.fillRect(dx,cy-h/2,dw,h);
  }
}

let studio=null;
function text(c,str,x,y,size,max,alpha,dark,font){if(!str)return;c.save();c.globalAlpha=Math.max(0,alpha);c.textAlign='center';c.textBaseline='middle';
  c.font=size+'px '+(font||'Marcellus, Georgia, serif');if(!dark){c.shadowColor='rgba(0,0,0,.55)';c.shadowBlur=size*.25}
  c.fillStyle=dark?'#2b2116':'#fbf3df';c.fillText(str,x,y,max);c.restore()}
// long titles break onto two balanced lines instead of being squeezed
function heading(c,str,x,y,size,max,alpha,dark){
  c.save();c.font=size+'px Marcellus, Georgia, serif';const words=str.trim().split(/\s+/);let lines=[str.trim()];
  if(c.measureText(lines[0]).width>max&&words.length>1){let best=1e9;
    for(let i=1;i<words.length;i++){const a=words.slice(0,i).join(' '),b=words.slice(i).join(' '),w=Math.max(c.measureText(a).width,c.measureText(b).width);
      if(w<best){best=w;lines=[a,b]}}}
  c.restore();lines.forEach((l,i)=>text(c,l,x,y+(i-(lines.length-1)/2)*size*1.25,size,max,alpha,dark));
  return lines.length*size*1.25;
}
function albumText(c,str,x,y,size,max,alpha){if(!str)return;c.save();c.globalAlpha=Math.max(0,alpha);c.textAlign='center';c.textBaseline='middle';
  c.font=size+'px Marcellus, Georgia, serif';c.shadowColor='rgba(0,0,0,.8)';c.shadowBlur=size*.3;c.fillStyle='#ffedc2';c.fillText(str,x,y,max);c.restore()}
function sparkles(c,W,H,time){
  for(let i=0;i<45;i++){const x=((i*397.3)%1000/1000+.02*Math.sin(time*.5+i))*W,
    y=(1-((i*211.7)%1000/1000+time*(.012+(i%5)*.004))%1)*H,r=W*(.0012+(i%4)*.0007);
    c.fillStyle=`rgba(255,222,140,${.25+.55*Math.abs(Math.sin(time*1.7+i))})`;c.beginPath();c.arc(x,y,r,0,7);c.fill()}
}
function endPage(c,W,H,q,top=0,h0=H,dim=false){
  const a=ease(Math.min(1,q/1.2)),g=1+q*.004,dark=!dim&&light();
  if(dim){c.fillStyle=`rgba(0,0,0,${.55*a})`;c.fillRect(0,0,W,H)}
  c.save();c.translate(0,top);H=h0;
  if(studio){const k=Math.min(W*.6/studio.width,H*.42/studio.height)*g,w=studio.width*k,h=studio.height*k;
    c.globalAlpha=a;c.drawImage(studio,(W-w)/2,H*.34-h/2,w,h);c.globalAlpha=1}
  // only the filled lines are stacked, so there are no gaps
  const lines=[['sabove',.036],['sname',.08],['sline',.038],['sinfo',.034]].filter(([id])=>$(id).value.trim());
  let y=(studio?H*.76:H*.5)-lines.reduce((n,[,z])=>n+z,0)*H*.9;
  for(const [id,z] of lines){text(c,$(id).value,W/2,y+z*H*.9,H*z,W*.84,a,dark,id==='sname'?'':'Manrope, system-ui, sans-serif');y+=z*H*1.8}
  c.restore();
}
function albumEnd(c,W,H,q){
  const top=0,h0=H;
  const a=ease(Math.min(1,q/1.2)),g=1+q*.006;c.fillStyle=`rgba(0,0,0,${.45*a})`;c.fillRect(0,0,W,H);
  c.save();c.translate(0,top);H=h0;
  if(studio){const k=Math.min(W*.7/studio.width,H*.48/studio.height)*g,w=studio.width*k,h=studio.height*k;
    c.globalAlpha=a;c.drawImage(studio,(W-w)/2,H*.34-h/2,w,h);c.globalAlpha=1}
  // only the filled lines are stacked, so there are no gaps
  const lines=[['sabove',.042],['sname',.085],['sline',.045],['sinfo',.042]].filter(([id])=>$(id).value.trim());
  let y=(studio?H*.78:H*.5)-lines.reduce((n,[,z])=>n+z,0)*H*.8;
  for(const [id,z] of lines){albumText(c,$(id).value,W/2,y+z*H*.8,H*z,W*.86,a);y+=z*H*1.6}
  c.restore();
}
function draw(c,W,H,time){
  background(c,W,H);
  const L=timeline();if(!L.length)return;
  let s=L[0],q=time;
  for(const seg of L){s=seg;if(q<=seg.d)break;q-=seg.d}
  const p=Math.min(1,q/s.d);
  const finish=()=>{if($('spark').checked)sparkles(c,W,H,time);
    const dark=Math.max(1-time,time-(total()-1),0);if(dark>0){c.fillStyle=`rgba(0,0,0,${Math.min(1,dark)})`;c.fillRect(0,0,W,H)}};
  if(s.type==='studio'){albumEnd(c,W,H,q);finish();return}
  const img=spreadImage(s.i),ratio=img.height/img.width;
  let bw=Math.min(W*.74,H*.68/ratio);
  const bh=bw*ratio,pw=bw/2,cy=H/2,cx=W/2,y=cy-bh/2;
  const framed=$('border').value!=='none',grand=+$('bg').value>=UTSAV; // close-ups leave room for the decoration
  const fitW=grand?.84:framed?.88:.94,fitH=grand?.79:framed?.85:.92;
  const close=Math.min(W*fitW/bw,H*Math.min(fitH,.9)/bh);
  let zoom=1,fx=0;
  if(s.type==='in')zoom=mix(1,close,ease(p));
  if(s.type==='hold')zoom=close*(1+.012*Math.sin(Math.PI*p));
  if(s.type==='left'||s.type==='right'){
    // camera glides into one page of the open album, rests, then glides back
    const e=ease(Math.max(0,Math.min(1,q/1.2,(s.d-q)/1.2)));
    zoom=mix(1,Math.min(W*fitW/pw,H*fitH/bh),e);fx=(s.type==='left'?-pw/2:pw/2)*e;
  }
  if(s.type==='out')zoom=mix(close,1,ease(p));
  c.save();
  if(framed){const inset=W*.034,side=W*({corners:.08,deco:.08,vine:.05}[$('border').value]||.034);c.beginPath();c.rect(side,inset,W-2*side,H-2*inset);c.clip()}
  c.translate(cx,cy);c.scale(zoom,zoom);c.translate(-cx-fx,-cy);
  if(s.type==='cover'){
    shadow(c,cx-pw/2,y,pw,bh);c.drawImage(coverPage(pw,bh),cx-pw/2,y,pw,bh);
  }else if(s.type==='open'){
    const e=ease(p),sx=cx-pw/2*(1-e);
    shadow(c,sx,y,pw,bh);page(c,img,1,sx,y,pw,bh);
    curl(c,e,sx,cy,pw,bh,coverPage(pw,bh),-1,img,0);
  }else if(s.type==='turn'){
    const n=spreadImage(s.i+1);
    shadow(c,cx-pw,y,bw,bh);page(c,img,0,cx-pw,y,pw,bh);page(c,n,1,cx,y,pw,bh);
    crease(c,cx,y,bh);
    curl(c,ease(p),cx,cy,pw,bh,img,1,n,0);
  }else{
    shadow(c,cx-pw,y,bw,bh);c.drawImage(img,cx-pw,y,bw,bh);crease(c,cx,y,bh);
  }
  c.restore();

  if(time<3&&$('title').value.trim()){const a=Math.max(0,Math.min(1,time/1.2,(3-time)*2)),g=c.createLinearGradient(0,H*.76,0,H);
    g.addColorStop(0,'rgba(0,0,0,0)');g.addColorStop(1,`rgba(0,0,0,${.62*a})`);c.fillStyle=g;c.fillRect(0,H*.76,W,H*.24);
    albumText(c,$('title').value,W/2,H*.92,H*.065,W*.9,a)}
  finish();
}

const view=$('view').getContext('2d');
const fmt=s=>Math.floor(s/60)+':'+String(Math.floor(s%60)).padStart(2,'0');
function show(){const n=total();$('seek').max=n;t=Math.min(t,n);$('seek').value=t;
  $('clock').textContent=fmt(t)+' / '+fmt(n);cueDraw();draw(view,view.canvas.width,view.canvas.height,t||(playing?0:Math.min(1,n)))}
function tick(now){if(!playing)return;t+=(now-last)/1000;last=now;
  if(t>=total()){t=total();playing=false;quiet();$('play').textContent='Play'}
  show();requestAnimationFrame(tick)}
let song=null,actx=null,node=null,nextId=0;
const audio=()=>actx||(actx=new AudioContext({sampleRate:48000}));
function quiet(){if(node){node.stop();node=null}const l=$('listen');if(l)l.textContent='Listen from start'}
function sing(){quiet();cueDraw();if(!song||!playing)return;const [a,b]=cue();if(b<=a)return;
  node=audio().createBufferSource();node.buffer=song;node.loop=true;node.loopStart=a;node.loopEnd=b;node.connect(actx.destination);actx.resume();node.start(0,a+t%(b-a))}
let songToken=0;
async function to48(b){if(b.sampleRate===48000)return b;
  const o=new OfflineAudioContext(b.numberOfChannels,Math.ceil(b.duration*48000),48000),n=o.createBufferSource();n.buffer=b;n.connect(o.destination);n.start();return o.startRendering()}
$('song').onchange=async e=>{const f=e.target.files[0];if(!f)return;const my=++songToken;
  // a long song unpacks to gigabytes of memory, so take only the opening 12 MB of a big MP3
  const mp3=f.type==='audio/mpeg'||/\.mp3$/i.test(f.name),big=f.size>12e6;
  quiet();song=own_song=null;$('music').value='own';delete kept.song;
  if(!mp3&&f.size>60e6){$('status').textContent='That song file is too big. Use an MP3 or a shorter song.';return}
  $('status').textContent='Loading your song…';
  try{const b=await to48(await audio().decodeAudioData(await (mp3&&big?f.slice(0,12e6):f).arrayBuffer()));
    if(my!==songToken)return;own_song=b;kept.song=f;
    if($('music').value!=='own')return;song=own_song;
    $('status').textContent=`Song ready (${fmt(song.duration)}${mp3&&big?' from the start of a long file':''}). Press Play to hear it.`;sing()}
  catch{if(my===songToken)$('status').textContent='Could not open that song. Try a shorter MP3.'}};
const narrow=matchMedia('(max-width: 860px)');
const layout=()=>document.body.classList.toggle('mobile',narrow.matches);
// Original built-in music, composed here, so there is no licence or copyright claim
const made={};let own_song=null,making=Promise.resolve();
// lazy: the built-in song is only composed when it is first needed (Play, Render, or choosing it)
function chooseMusic(lazy){
  const v=$('music').value;quiet();
  if(!MOODS[v]){song=v==='own'?own_song:null;if(v==='own'&&!song&&!lazy)$('song').click();sing();return}
  song=null;if(lazy){cueDraw();return}
  prepareMusic(v);
}
function prepareMusic(v){
  $('status').textContent='Preparing music…';
  making=(made[v]||(made[v]=compose(MOODS[v]))).then(b=>{if($('music').value!==v)return;song=b;$('status').textContent='Music ready.';sing()})
    .catch(()=>{delete made[v];$('status').textContent='Could not create the built-in music. Choose your own song.'});
}
function needMusic(){const v=$('music').value;if(MOODS[v]&&!song)prepareMusic(v);return making}
$('music').onchange=()=>{cueClear();chooseMusic()};chooseMusic(true);
narrow.addEventListener('change',layout);layout();
function swatch(v,name,host){const btn=document.createElement('button');btn.type='button';btn.title=name;btn.setAttribute('aria-label',name);btn.dataset.v=v;
  btn.onclick=()=>{if(busy)return;if(v===OWN&&!own){$('bgfile').click();return}pick(v)};host.append(btn);return btn}
if(reel()){const b=swatch('photo','Soft blur of the photo',$('sw'));b.textContent='Photo';b.className='wide on';$('bg').value='photo'}
[...BG,['My own photo','#666','#666']].forEach(([name,a,b],i)=>{const btn=swatch(i,name,$('sw'));
  btn.style.background=`radial-gradient(circle,${a},${b})`;if(i===OWN)btn.textContent='＋';if(!i&&!reel())btn.className='on'});
// the South Indian ones show a small picture of themselves
Utsav.names.forEach((name,i)=>{const big=document.createElement('canvas');big.width=384;big.height=reel()?682:216;Utsav.paint(big.getContext('2d'),big.width,big.height,i);
  const btn=swatch(UTSAV+i,name,$('sw2')),m=document.createElement('canvas');m.width=192;m.height=reel()?341:108;m.getContext('2d').drawImage(big,0,0,m.width,m.height);btn.append(m)});
function pick(i){$('bg').value=i;for(const b of document.querySelectorAll('#sw button,#sw2 button'))b.classList.toggle('on',b.dataset.v===String(i));show()}
$('border').onchange=$('bcol').onchange=show;
$('play').onclick=()=>{playing=!playing;$('play').textContent=playing?'Pause':'Play';
  if(playing){if(t>=total())t=0;last=performance.now();requestAnimationFrame(tick);needMusic()}sing()};
$('seek').oninput=e=>{t=+e.target.value;show();sing()};

function list(){
  document.body.classList.toggle('empty',!sheets.length);$('clearall').hidden=!sheets.length;
  $('thumbs').replaceChildren(...sheets.map((s,i)=>{
    const d=document.createElement('div'),m=document.createElement('canvas');
    m.width=450;m.height=450*s.img.height/s.img.width;m.getContext('2d').drawImage(s.img,0,0,m.width,m.height);
    const cap=document.createElement('span');cap.textContent=`${i+1}. ${s.name}`;cap.title=s.name;d.append(m,cap);
    for(const [txt,fn] of [['‹',()=>{if(i)[sheets[i-1],sheets[i]]=[sheets[i],sheets[i-1]]}],['×',()=>{const [x]=sheets.splice(i,1);x.small.close()}]]){
      const b=document.createElement('button');b.textContent=txt;b.setAttribute('aria-label',txt==='‹'?'Move earlier':'Remove');b.title=txt==='‹'?'Move earlier':'Remove';
      b.onclick=()=>{if(busy||pending)return;fn();list()};d.append(b)}
    return d}));
  loading(0);show();
}
$('files').onchange=async e=>{
  const fs=e.keep?[...e.target.files]:[...e.target.files].sort((a,b)=>a.name.localeCompare(b.name,undefined,{numeric:true}));
  if(!fs.length)return;loading(1);
  const add=sheets.length&&!e.keep&&!e.replace; // choosing or dropping more photos adds them; opening a project replaces
  if(!add){sheets.forEach(s=>s.small.close());sheets=[]}let bad=[];show();
  for(const [i,f] of fs.entries()){$('status').textContent=`Loading sheet ${i+1} of ${fs.length}`;
    try{const small=await load(f,true);sheets.push({id:++nextId,name:f.name,file:f,small,img:small})}catch(err){bad.push(Photo.why(f,err))}}
  loading(-1);
  if(!add)t=0;list();$('status').textContent=bad.length?'Could not open: '+bad.join(', ')+'. Save them as JPEG and add again.':ready();
};
const ready=()=>{const n=sheets.length;if(reel())return `${n} photo${n===1?'':'s'} ready.`;
  const k=book().list.length;return `${n} image${n===1?'':'s'} ready, ${k} album spread${k===1?'':'s'}.`};
async function pickImage(e,make,use){const f=e.target.files[0];if(!f)return;loading(1);
  try{use(await make(f))}catch(err){$('status').textContent='Could not open '+Photo.why(f,err)+'. Save it as JPEG and add it again.'}
  loading(-1);show()}
$('cover').onchange=e=>pickImage(e,f=>load(f),img=>{cover?.close();cover=img;coverKey='';t=0});
$('bgfile').onchange=e=>pickImage(e,f=>bound(f,3840),img=>{own?.close();own=img;ownVersion++;pick(OWN)});
for(const id of ['bg','hold','turn','tour'])$(id).onchange=show;
$('layout').onchange=()=>{t=0;show();if(sheets.length)$('status').textContent=ready()};
addEventListener('beforeunload',e=>{if(sheets.length)e.preventDefault()});
$('studio').onchange=e=>pickImage(e,f=>bound(f,1600),img=>{studio?.close();studio=img});
// lets the same file be chosen again
for(const el of document.querySelectorAll('input[type=file]'))el.onclick=()=>el.value='';
const fontsReady=()=>Promise.all([document.fonts.load('40px Marcellus',['title','sabove','sname','sline','sinfo'].map(id=>$(id).value).join(' ')+' ₹āē'),document.fonts.load('16px Manrope')]);
document.fonts.load('40px Marcellus').then(show,()=>{});
for(const id of ['title','sabove','sname','sline','sinfo','spark'])$(id).oninput=show;
for(const id of ['sabove','sname','sline','sinfo']){try{$(id).value=localStorage.getItem(id)||''}catch{}
  $(id).onchange=()=>{try{localStorage.setItem(id,$(id).value)}catch{}}}
let video=null,slot='';
$('share').onclick=()=>navigator.share({files:[video]}).catch(e=>{if(e.name!=='AbortError')$('status').textContent='This phone cannot share a file this large. Use Save video.'});
if('serviceWorker' in navigator)navigator.serviceWorker.register('sw.js').catch(()=>{});
// full screen player, like YouTube
const isFull=()=>!!document.fullscreenElement||document.body.classList.contains('full');
function sharp(){const big=isFull();view.canvas.width=big?1920:1280;view.canvas.height=big?1080:720;show()}
function full(){
  if(document.fullscreenElement){document.exitFullscreen();return}
  if(document.body.classList.contains('full')||!$('player').requestFullscreen){document.body.classList.toggle('full');sharp();return}
  $('player').requestFullscreen();
}
$('fs').onclick=full;$('view').ondblclick=full;document.onfullscreenchange=sharp;
document.addEventListener('keydown',e=>{if(busy||e.target.matches('input,select,button'))return;
  if(e.key==='f'||e.key==='F')full();
  if(e.code==='Space'){e.preventDefault();$('play').click()}
  if(e.key==='ArrowRight'||e.key==='ArrowLeft'){t=Math.max(0,t+(e.key==='ArrowRight'?5:-5));show();sing()}
  if(e.key==='Escape'&&document.body.classList.contains('full'))full()});
$('cancel').onclick=()=>stop=true;
$('clearall').onclick=()=>{if(busy||pending)return;if(!confirm('Remove all photos from this video?'))return;sheets.forEach(s=>s.small.close());sheets=[];t=0;list();$('status').textContent='Add your photos to begin.'};

$('render').onclick=async()=>{
  const status=$('status');
  if(!window.VideoEncoder||!window.Mp4Muxer){status.textContent='Rendering needs a recent version of Chrome or Edge.';return}
  const Q=+$('q').value,W=reel()?Q:Q*16/9,H=reel()?Q*16/9:Q,fps=30,bitrate=Q>1080?50e6:Q<1080?8e6:20e6;
  const file=($('name').value.trim()||'album-video').replace(/[\\/:*?"<>|]/g,'')+'.mp4';
  const config={codec:Q>1080?'avc1.640033':Q<1080?'avc1.64001f':'avc1.640028',width:W,height:H,bitrate,framerate:fps};
  let stream=null,handle=null,enc=null,aenc=null,lock=null,dir=null,done=false;
  const next=slot==='render-a.mp4'?'render-b.mp4':'render-a.mp4';
  try{
    needMusic();await making;await fontsReady().catch(()=>{});
    if(!(await VideoEncoder.isConfigSupported(config)).supported)throw Error('This computer cannot encode this quality. Try 1080p.');
    busy=true;stop=false;playing=false;quiet();$('play').textContent='Play';
    for(const el of document.querySelectorAll('input,select,#render,#play'))el.disabled=true;
    $('cancel').hidden=false;$('save').hidden=$('share').hidden=true;$('progress').hidden=false;$('bar').style.width='0';
    navigator.wakeLock?.request('screen').then(l=>lock=l).catch(()=>{});
    // write to app storage while rendering, so long videos don't fill the memory
    try{dir=await navigator.storage.getDirectory();handle=await dir.getFileHandle(next,{create:true});stream=await handle.createWritable()}catch{stream=null}
    const target=stream?new Mp4Muxer.FileSystemWritableFileStreamTarget(stream):new Mp4Muxer.ArrayBufferTarget();
    let ac=null;
    if(song){for(const [codec,name] of [['mp4a.40.2','aac'],['opus','opus']]){
      const cfg={codec,sampleRate:48000,numberOfChannels:2,bitrate:192000};
      if(window.AudioEncoder&&(await AudioEncoder.isConfigSupported(cfg)).supported){ac={cfg,name};break}}
      if(!ac)throw Error('This browser cannot add the song. Use Chrome or Edge.')}
    const mux=new Mp4Muxer.Muxer({target,...(ac&&{audio:{codec:ac.name,sampleRate:48000,numberOfChannels:2}}),video:{codec:'avc',width:W,height:H},fastStart:stream?false:'in-memory'});
    let fail=null;
    enc=new VideoEncoder({output:(c,m)=>mux.addVideoChunk(c,m),error:e=>fail=e});
    enc.configure(config);
    const o=document.createElement('canvas');o.width=W;o.height=H;const c=o.getContext('2d');c.imageSmoothingQuality='high';
    const began=Date.now(),frames=Math.ceil(total()*fps);
    for(let i=0;i<frames&&!stop;i++){
      if(fail)throw fail;
      let q=i/fps,seg;for(seg of timeline()){if(q<=seg.d)break;q-=seg.d}
      await sharpen(seg.type==='photo'?[seg.i-1,seg.i]:seg.type==='turn'||seg.type==='open'?[seg.i,seg.i+1]:[seg.i]);
      draw(c,W,H,i/fps);
      const f=new VideoFrame(o,{timestamp:Math.round(i*1e6/fps),duration:Math.round(1e6/fps)});
      enc.encode(f,{keyFrame:i%60===0});f.close();
      while(enc.encodeQueueSize>4&&!fail)await new Promise(r=>setTimeout(r,4));
      if(i%15===0){$('bar').style.width=i/frames*100+'%';status.textContent=`Rendering ${Math.floor(i/frames*100)}%`+(i?`, about ${Math.ceil((Date.now()-began)/i*(frames-i)/60000)} min left`:'')+'. Keep this screen open.';view.drawImage(o,0,0,view.canvas.width,view.canvas.height);await new Promise(r=>setTimeout(r))}
    }
    if(stop){if(stream)await stream.abort();status.textContent='Render cancelled.'}
    else{
      status.textContent='Pictures done. Finishing the video…';
      await enc.flush();
      if(ac){
        status.textContent='Adding the song…';
        const a=aenc=new AudioEncoder({output:(c,m)=>mux.addAudioChunk(c,m),error:e=>fail=e});a.configure(ac.cfg);
        const [from,to]=cue(),first=Math.floor(from*48000),span=Math.max(1,Math.min(song.length,Math.floor(to*48000))-first);
        const len=Math.floor(total()*48000),n=4800,src=[0,1].map(i=>song.getChannelData(Math.min(i,song.numberOfChannels-1)));
        for(let at=0;at<len&&!stop;at+=n){
          const m=Math.min(n,len-at),d=new Float32Array(m*2);
          for(let ch=0;ch<2;ch++)for(let j=0;j<m;j++)d[ch*m+j]=src[ch][first+(at+j)%span]*Math.min(1,(len-at-j)/144000,from?(at+j)/14400:1);
          const ad=new AudioData({format:'f32-planar',sampleRate:48000,numberOfFrames:m,numberOfChannels:2,timestamp:Math.round(at/48000*1e6),data:d});
          a.encode(ad);ad.close();
          while(a.encodeQueueSize>10&&!fail)await new Promise(r=>setTimeout(r,4));
        }
        if(stop){a.close();throw new DOMException('Render cancelled.','AbortError')}
        await a.flush();a.close();if(fail)throw fail;
      }
      mux.finalize();
      status.textContent='Saving the file…';
      let blob;
      if(stream){await stream.close();blob=await handle.getFile()}else blob=new Blob([target.buffer],{type:'video/mp4'});
      video=new File([blob],file,{type:'video/mp4'});
      if(dir){for(const n of [slot,'render.mp4'])if(n)dir.removeEntry(n).catch(()=>{});slot=stream?next:''}
      const a=$('save');URL.revokeObjectURL(a.href);a.href=URL.createObjectURL(video);a.download=file;a.hidden=false;
      $('share').hidden=!navigator.canShare?.({files:[video]});
      done=true;status.textContent=`Video ready (${Math.round(video.size/1e6)} MB). Select Save video.`+(ac&&ac.name==='opus'?' Note: this browser saved the song as Opus, which some phones and WhatsApp cannot play. Use Chrome or Edge on Windows or Mac for the most compatible file.':'');
    }
  }catch(e){
    if(stream)stream.abort().catch(()=>{});
    status.textContent=e.name==='AbortError'?(stop?'Render cancelled.':'Save cancelled.'):'Render failed: '+e.message;
  }
  if(enc&&enc.state!=='closed')enc.close();
  if(aenc&&aenc.state!=='closed')aenc.close();
  await sharpen([]);
  if(video&&done){$('save').hidden=false;$('share').hidden=!navigator.canShare?.({files:[video]})}
  lock?.release();busy=false;$('cancel').hidden=true;$('progress').hidden=true;
  for(const el of document.querySelectorAll('input,select,#render,#play'))el.disabled=false;
  loading(0);
};
show();

// song trimming: the chosen part plays with the video, repeats if it is shorter, and fades out at the end
function seconds(v){const p=String(v).trim().split(':').map(Number);return p.some(isNaN)?0:p.reduce((n,x)=>n*60+x,0)}
function cue(){const d=song.duration,a=Math.min(Math.max(0,seconds($('sfrom').value)),Math.max(0,d-1));
  let b=seconds($('sto').value);if(!b||b>d||b<a+1)b=d;return self.cueHook?cueHook([a,b]):[a,b]}
let peaks=null,peaksOf=null;
function cueDraw(){
  const box=$('trim');if(!box)return;box.hidden=!song;if(!song)return;
  const cv=$('wave'),g=cv.getContext('2d'),W=cv.width,H=cv.height,d=song.duration,[a,b]=cue();
  if(peaksOf!==song){const data=song.getChannelData(0),step=Math.floor(data.length/140);
    peaks=Array.from({length:140},(_,i)=>{let m=0;for(let j=i*step;j<(i+1)*step;j+=64)m=Math.max(m,Math.abs(data[j]));return m});
    const top=Math.max(...peaks)||1;peaks=peaks.map(v=>v/top);peaksOf=song}
  const video=total(),used=video?Math.min(b,a+video):b;
  g.clearRect(0,0,W,H);
  peaks.forEach((v,i)=>{const at=i/140*d;g.fillStyle=at>=a&&at<used?'#1e4bc6':'#c6cbd3';const h=Math.max(3,v*(H-8));g.fillRect(i*W/140,(H-h)/2,W/140-1.5,h)});
  g.fillStyle='#151a23';g.fillRect(Math.min(W-3,a/d*W),0,3,H);
  $('cueinfo').textContent=`Song ${fmt(d)}. `+(!video?`Starts at ${fmt(a)}.`:b-a>=video?`Video uses ${fmt(a)} to ${fmt(a+video)}.`:`The part from ${fmt(a)} to ${fmt(b)} is shorter than the ${fmt(video)} video, so it repeats.`);
}
const cueChanged=()=>{cueDraw();if(playing)sing();else quiet()};
function cueClear(){$('sfrom').value=$('sto').value='';peaksOf=null}
$('song').addEventListener('change',cueClear);
$('sfrom').onchange=$('sto').onchange=cueChanged;
const wave=$('wave');
function pickStart(e){if(!song||busy)return;const r=wave.getBoundingClientRect(),a=Math.floor(Math.max(0,Math.min(1,(e.clientX-r.left)/r.width))*song.duration);
  $('sfrom').value=fmt(a);if(seconds($('sto').value)<=a)$('sto').value='';cueDraw()}
wave.onpointerdown=e=>{wave.setPointerCapture(e.pointerId);pickStart(e)};
wave.onpointermove=e=>{if(wave.hasPointerCapture(e.pointerId))pickStart(e)};
wave.onpointerup=cueChanged;
$('listen').onclick=()=>{if(!song)return;if(node&&!playing){quiet();return}
  playing=false;$('play').textContent='Play';quiet();const [a,b]=cue();
  node=audio().createBufferSource();node.buffer=song;node.connect(actx.destination);actx.resume();const n=node;n.onended=()=>{if(node===n){node=null;$('listen').textContent='Listen from start'}};n.start(0,a,b-a);$('listen').textContent='Stop listening'};

// tabs, file names, drag and drop
function tab(name){for(const b of document.querySelectorAll('[data-tab]'))b.setAttribute('aria-selected',b.dataset.tab===name);
  for(const p of document.querySelectorAll('[data-panel]'))p.hidden=p.dataset.panel!==name}
for(const b of document.querySelectorAll('[data-tab]'))b.onclick=()=>tab(b.dataset.tab);
tab('media');
const named=(id,name)=>{const el=$(id).closest('.file')?.querySelector('small');if(el&&name)el.textContent=name};
for(const id of ['cover','studio','song','bgfile'])$(id).addEventListener('change',e=>named(id,e.target.files[0]?.name));
$('emptyadd').onclick=()=>$('files').click();
for(const type of ['dragover','drop'])addEventListener(type,e=>e.preventDefault());
addEventListener('drop',async e=>{const files=await Photo.filter(e.dataTransfer.files);
  if(files.length&&!busy&&!pending)$('files').onchange({target:{files}})});

// hand-off from Studio Manager (same browser): fills the title and video name for the chosen client
try{const h=JSON.parse(localStorage.getItem('handoff-v1')||'null');
  if(h&&h.tool===(reel()?'reel':'album')&&Date.now()-h.ts<216e5){localStorage.removeItem('handoff-v1');
    const c=h.client||{};$('title').value=c.title||c.name||'';$('name').value=[c.name,c.event].filter(Boolean).join(' ');
    if($('event')&&c.eventKey&&$('event').querySelector(`option[value="${c.eventKey}"]`)){$('event').value=c.eventKey;setTimeout(()=>$('event').onchange&&$('event').onchange())}
    $('status').textContent='Opened for '+(c.name||'client')+'. Add the photos to begin.';show()}}catch{}
