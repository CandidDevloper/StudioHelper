// South Indian festive backgrounds and reel transitions, painted here so there is nothing to license
// and everything works offline. No words are drawn. Sizes follow the shorter side, so both wide
// album videos and tall reels look right.
const Utsav=(()=>{
  const TAU=Math.PI*2;
  const rng=seed=>()=>{seed=(seed*16807)%2147483647;return seed/2147483647};
  const cv=(w,h)=>{const o=document.createElement('canvas');o.width=Math.max(1,Math.round(w));o.height=Math.max(1,Math.round(h));return o};
  const lin=(c,x0,y0,x1,y1,stops)=>{const g=c.createLinearGradient(x0,y0,x1,y1);stops.forEach((s,i)=>g.addColorStop(i/(stops.length-1),s));return g};
  const GOLD=['#6b4a12','#c9962f','#fff0b0','#d6a63c','#7a5314'];
  const brass=(c,x,w)=>lin(c,x-w/2,0,x+w/2,0,GOLD);
  const disc=(c,x,y,r,col)=>{c.fillStyle=col;c.beginPath();c.arc(x,y,r,0,TAU);c.fill()};
  const oval=(c,x,y,rx,ry,a,col)=>{c.fillStyle=col;c.beginPath();c.ellipse(x,y,rx,ry,a,0,TAU);c.fill()};
  function glow(c,x,y,r,col){const g=c.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,col);g.addColorStop(1,'rgba(0,0,0,0)');c.fillStyle=g;c.fillRect(x-r,y-r,2*r,2*r)}
  function base(c,W,H,mid,edge,cy=.45){const g=c.createRadialGradient(W/2,H*cy,0,W/2,H/2,Math.hypot(W,H)*.6);g.addColorStop(0,mid);g.addColorStop(1,edge);c.fillStyle=g;c.fillRect(0,0,W,H)}
  function vignette(c,W,H,a=.5){const g=c.createRadialGradient(W/2,H/2,Math.min(W,H)*.35,W/2,H/2,Math.hypot(W,H)*.56);g.addColorStop(0,'rgba(0,0,0,0)');g.addColorStop(1,`rgba(0,0,0,${a})`);c.fillStyle=g;c.fillRect(0,0,W,H)}
  const shade=(c,u,fn)=>{c.save();c.shadowColor='rgba(0,0,0,.45)';c.shadowBlur=u*1.2;c.shadowOffsetY=u*.6;fn();c.restore()};

  // ---------- flowers and leaves
  // tip points down when angle is 0
  function leaf(c,x,y,len,wid,a,tone=['#7fae2c','#3f7d1c','#1d4a10']){
    c.save();c.translate(x,y);c.rotate(a);
    const side=s=>{c.beginPath();c.moveTo(0,0);c.bezierCurveTo(s*wid,len*.2,s*wid*.8,len*.7,0,len);c.lineTo(0,0)};
    side(-1);c.fillStyle=lin(c,-wid,0,0,len,[tone[0],tone[1]]);c.fill();
    side(1);c.fillStyle=lin(c,0,0,wid,len,[tone[1],tone[2]]);c.fill();
    c.strokeStyle='rgba(225,240,150,.6)';c.lineWidth=Math.max(.6,wid*.07);c.beginPath();c.moveTo(0,0);c.lineTo(0,len*.93);
    for(let i=1;i<5;i++){const t=len*i/6;c.moveTo(0,t);c.lineTo(-wid*.45,t+len*.1);c.moveTo(0,t);c.lineTo(wid*.45,t+len*.1)}c.stroke();c.restore();
  }
  const TONES={orange:['#a63f00','#e8720c','#ffa51f','#ffd04a'],yellow:['#a86d00','#e3a400','#ffcb1f','#ffec7a'],
    red:['#5c0414','#a30e2c','#d62345','#ff6a7f'],pink:['#8c1f52','#d0447f','#f27aa8','#ffc2d8'],white:['#b9b59a','#e8e4cf','#fffdf0','#ffffff']};
  function flower(c,x,y,r,tone='orange'){
    const t=TONES[tone];
    [[1,11],[.76,9],[.52,7],[.3,5]].forEach(([k,n],ring)=>{const rr=r*k;for(let i=0;i<n;i++){const a=i/n*TAU+ring*.5;disc(c,x+Math.cos(a)*rr*.68,y+Math.sin(a)*rr*.68,rr*.38,t[ring])}disc(c,x,y,rr*.6,t[ring])});
  }
  // a short bunch of jasmine buds
  function bud(c,x,y,r){for(let i=0;i<5;i++){const a=i*TAU/5+x;oval(c,x+Math.cos(a)*r*.55,y+Math.sin(a)*r*.55,r*.62,r*.3,a,i%2?'#fffef4':'#e9e8cf')}disc(c,x,y,r*.32,'#fffff8')}
  const quad=(a,b,d,t)=>[(1-t)*(1-t)*a[0]+2*(1-t)*t*b[0]+t*t*d[0],(1-t)*(1-t)*a[1]+2*(1-t)*t*b[1]+t*t*d[1]];
  // flowers along a hanging curve
  function garland(c,x0,y0,x1,y1,sag,r,tones){
    const mid=[(x0+x1)/2,(y0+y1)/2+sag*2],n=Math.max(3,Math.round(Math.hypot(x1-x0,sag*2.4)/(r*1.15)));
    for(let i=0;i<=n;i++){const [x,y]=quad([x0,y0],mid,[x1,y1],i/n),k=tones[Math.floor(i/2)%tones.length];
      if(k==='jasmine'){bud(c,x,y,r*.75);bud(c,x+r*.3,y+r*.35,r*.6)}else flower(c,x,y,r,k)}
  }
  // one vertical flower string
  function string(c,x,y0,len,r,tones,end){
    c.strokeStyle='rgba(150,170,90,.8)';c.lineWidth=Math.max(1,r*.12);c.beginPath();c.moveTo(x,y0);c.lineTo(x,y0+len);c.stroke();
    for(let y=y0,i=0;y<y0+len;y+=r*1.25,i++){const k=tones[Math.floor(i/3)%tones.length];if(k==='jasmine'){bud(c,x-r*.2,y,r*.7);bud(c,x+r*.25,y+r*.55,r*.65)}else flower(c,x,y,r*.82,k)}
    if(end==='leaf')leaf(c,x,y0+len,r*4,r*1.1,0);else if(end==='bell')bell(c,x,y0+len,r*1.8);else flower(c,x,y0+len+r,r*1.25,'red');
  }
  function bell(c,x,y,r){
    c.fillStyle=brass(c,x,r*2);c.beginPath();c.moveTo(x-r*.35,y);c.bezierCurveTo(x-r*.7,y+r*.4,x-r*.5,y+r*1.2,x-r,y+r*1.6);c.lineTo(x+r,y+r*1.6);c.bezierCurveTo(x+r*.5,y+r*1.2,x+r*.7,y+r*.4,x+r*.35,y);c.closePath();c.fill();
    c.fillRect(x-r*1.08,y+r*1.55,r*2.16,r*.2);disc(c,x,y+r*1.95,r*.22,'#d6a63c');disc(c,x,y,r*.28,'#e8c15a');
  }
  // the mango leaf thoranam, in swags across the top
  function thoranam(c,x0,x1,y,u,swags,flowers=true){
    const w=(x1-x0)/swags,sag=u*4;
    for(let s=0;s<swags;s++){const a=[x0+s*w,y],d=[x0+(s+1)*w,y],m=[a[0]+w/2,y+sag*2],n=Math.max(4,Math.round(w/(u*3.1)));
      shade(c,u,()=>{for(let i=0;i<=n;i++){const [px,py]=quad(a,m,d,i/n);leaf(c,px,py,u*(i%2?9:11),u*2.1,(i%2?.07:-.07))}});
      c.strokeStyle='#c9962f';c.lineWidth=u*.55;c.beginPath();c.moveTo(a[0],a[1]);c.quadraticCurveTo(m[0],m[1],d[0],d[1]);c.stroke();
      if(flowers)garland(c,a[0],a[1],d[0],d[1],sag,u*1.15,['orange','orange','yellow','yellow'])}
    for(let s=0;s<=swags;s++){const x=x0+s*w;flower(c,x,y,u*2.6,'red');flower(c,x,y,u*1.4,'yellow');string(c,x,y+u*2,u*9,u*1.05,['jasmine','orange'],'bell')}
  }

  // ---------- temple and home objects
  // h is the full height; (x,y) is the middle of the foot
  function lamp(c,x,y,h){
    const u=h/100;glow(c,x,y-h*.9,h*.55,'rgba(255,170,50,.42)');
    shade(c,u*2,()=>{c.fillStyle=brass(c,x,u*34);
      for(const [w,top,ht] of [[34,4,4],[26,9,5],[16,13,4]]){c.beginPath();c.ellipse(x,y-u*top+u*ht*.4,u*w/2,u*ht*.6,0,0,TAU);c.fill();c.fillRect(x-u*w/2,y-u*top+u*ht*.3,u*w,u*ht*.5)}
      c.fillStyle=brass(c,x,u*7);c.fillRect(x-u*3,y-u*70,u*6,u*58);
      c.fillStyle=brass(c,x,u*18);for(const [at,w] of [[22,13],[30,8],[46,15],[56,9],[66,12]])oval(c,x,y-u*at,u*w/2,u*2.6,0,brass(c,x,u*w));
      c.fillStyle=brass(c,x,u*40);c.beginPath();c.moveTo(x-u*20,y-u*77);c.quadraticCurveTo(x-u*14,y-u*67,x,y-u*68);c.quadraticCurveTo(x+u*14,y-u*67,x+u*20,y-u*77);c.closePath();c.fill();
      oval(c,x,y-u*77,u*20,u*2.2,0,'#f6d77a');
      c.fillStyle=brass(c,x,u*8);c.fillRect(x-u*2,y-u*90,u*4,u*14);disc(c,x,y-u*91,u*4,'#e2b347');disc(c,x,y-u*97,u*2.4,'#f6d77a')});
    for(const dx of [-18,-9,9,18]){const fx=x+u*dx,fy=y-u*78;glow(c,fx,fy-u*4,u*9,'rgba(255,190,60,.75)');
      c.fillStyle=lin(c,0,fy,0,fy-u*10,['#ff7a00','#ffd23c','#fff8d0']);c.beginPath();c.moveTo(fx,fy);c.quadraticCurveTo(fx-u*3.4,fy-u*3,fx,fy-u*11);c.quadraticCurveTo(fx+u*3.4,fy-u*3,fx,fy);c.fill()}
  }
  function banana(c,x,y,h,dir){
    const u=h/100,top=y-h*.62;
    c.fillStyle=lin(c,x-u*5,0,x+u*5,0,['#4c6b1e','#a9c45a','#5e7d26']);c.beginPath();c.moveTo(x-u*5,y);c.lineTo(x-u*2.6,top);c.lineTo(x+u*2.6,top);c.lineTo(x+u*5,y);c.fill();
    c.strokeStyle='rgba(60,80,20,.5)';c.lineWidth=u*.5;for(let k=1;k<9;k++){c.beginPath();c.moveTo(x-u*4.6,y-k*h*.068);c.quadraticCurveTo(x,y-k*h*.068-u*2,x+u*4.6,y-k*h*.068-u*3);c.stroke()}
    for(const [a,len] of [[-2.5,42],[-.55,40],[-2.0,46],[-1.1,44],[-1.6,40],[-2.95,34],[-.1,32]]){
      const ex=x+Math.cos(a)*u*len,ey=top+Math.sin(a)*u*len+u*len*.28,mx=x+Math.cos(a)*u*len*.55,my=top+Math.sin(a)*u*len*.85;
      const nx=-(ey-top),ny=ex-x,l=Math.hypot(nx,ny)||1,w=u*9;
      c.fillStyle=lin(c,x,top,ex,ey,['#2f6b17','#5f9e28','#9cc53f']);c.beginPath();c.moveTo(x,top);c.quadraticCurveTo(mx+nx/l*w,my+ny/l*w,ex,ey);c.quadraticCurveTo(mx-nx/l*w,my-ny/l*w,x,top);c.fill();
      c.strokeStyle='#d9e88a';c.lineWidth=u*.5;c.beginPath();c.moveTo(x,top);c.quadraticCurveTo(mx,my,ex,ey);c.stroke();
      c.strokeStyle='rgba(20,50,8,.45)';c.lineWidth=u*.3;c.beginPath();for(let i=2;i<9;i++){const [px,py]=quad([x,top],[mx,my],[ex,ey],i/10);c.moveTo(px,py);c.lineTo(px+nx/l*w*.38,py+ny/l*w*.38+u);c.moveTo(px,py);c.lineTo(px-nx/l*w*.38,py-ny/l*w*.38+u)}c.stroke()}
    const bx=x+dir*u*7;for(let row=0;row<4;row++)for(let i=0;i<4-row/2;i++){const px=bx+(i-1.5+row*.25)*u*2.6,py=top+u*(5+row*4.2);oval(c,px,py,u*1.2,u*3,-dir*.25,lin(c,px-u,0,px+u,0,['#c69a12','#ffe25a','#d8ab18']))}
    oval(c,bx,top+u*27,u*2.6,u*5,0,'#7a1630');
  }
  function pillar(c,x,y0,y1,w){
    shade(c,w*.08,()=>{c.fillStyle=lin(c,x-w/2,0,x+w/2,0,['#3b1d0c','#8a5327','#d79a55','#8a5327','#33190a']);c.fillRect(x-w*.32,y0,w*.64,y1-y0)});
    c.strokeStyle='rgba(40,18,6,.6)';c.lineWidth=w*.025;for(const k of [-.18,-.06,.06,.18]){c.beginPath();c.moveTo(x+w*k,y0+w*1.3);c.lineTo(x+w*k,y1-w*1.5);c.stroke()}
    const ring=(y,ww,hh)=>{c.fillStyle=brass(c,x,ww);c.fillRect(x-ww/2,y,ww,hh);c.fillStyle='rgba(50,20,0,.45)';for(let i=0;i<8;i++)c.fillRect(x-ww/2+ww*(i+.25)/8,y+hh*.25,ww/20,hh*.5)};
    ring(y0,w*1.25,w*.22);ring(y0+w*.3,w,w*.18);ring(y0+w*.6,w*.8,w*.35);ring(y0+w*1.15,w*.9,w*.14);
    ring(y1-w*1.45,w*.8,w*.14);ring(y1-w*.9,w*.95,w*.4);ring(y1-w*.4,w*1.3,w*.4);
  }
  function kalasam(c,x,y,s){c.fillStyle=brass(c,x,s);oval(c,x,y-s*.25,s*.5,s*.26,0,brass(c,x,s));oval(c,x,y-s*.62,s*.28,s*.16,0,brass(c,x,s*.6));c.fillStyle='#f6d77a';c.beginPath();c.moveTo(x-s*.1,y-s*.72);c.lineTo(x,y-s*1.2);c.lineTo(x+s*.1,y-s*.72);c.fill()}
  // a temple tower; y is the ground
  function gopuram(c,x,y,w,h,col,edge){
    const tiers=7,bh=h*.2;c.fillStyle=col;c.fillRect(x-w/2,y-bh,w,bh);
    c.fillStyle='rgba(255,190,90,.55)';c.beginPath();c.moveTo(x-w*.07,y);c.lineTo(x-w*.07,y-bh*.5);c.arc(x,y-bh*.5,w*.07,Math.PI,0);c.lineTo(x+w*.07,y);c.fill();
    let top=y-bh,ww=w*.92;const th=h*.66/tiers;
    for(let i=0;i<tiers;i++){const nw=ww*.89;c.fillStyle=col;c.beginPath();c.moveTo(x-ww/2,top);c.lineTo(x-nw/2,top-th);c.lineTo(x+nw/2,top-th);c.lineTo(x+ww/2,top);c.fill();
      c.fillStyle=edge;c.fillRect(x-ww/2-w*.02,top-th*.1,ww+w*.04,th*.14);
      const n=Math.max(3,9-i);for(let k=0;k<n;k++){const px=x-ww*.4+ww*.8*k/(n-1);disc(c,px,top-th*.62,th*.13,edge);c.fillRect(px-th*.13,top-th*.62,th*.26,th*.4)}
      top-=th;ww=nw}
    c.fillStyle=col;c.beginPath();c.moveTo(x-ww/2,top);c.bezierCurveTo(x-ww*.55,top-h*.1,x+ww*.55,top-h*.1,x+ww/2,top);c.fill();
    c.strokeStyle=edge;c.lineWidth=w*.012;c.stroke();for(let k=-2;k<=2;k++)kalasam(c,x+k*ww*.19,top-h*.065,w*.075);
  }
  function lotus(c,x,y,r,tone=['#ffd9e6','#f07aa5','#b0366b']){
    const petal=(a,len,wid,col)=>{c.save();c.translate(x,y);c.rotate(a);c.fillStyle=lin(c,0,0,0,-len,col);c.beginPath();c.moveTo(0,0);c.bezierCurveTo(-wid,-len*.35,-wid*.6,-len*.8,0,-len);c.bezierCurveTo(wid*.6,-len*.8,wid,-len*.35,0,0);c.fill();c.restore()};
    for(const a of [-1.45,-1,-.55,.55,1,1.45])petal(a,r*.95,r*.3,[tone[2],tone[1],tone[0]]);
    for(const a of [-.68,-.3,.3,.68])petal(a,r*1.05,r*.33,[tone[2],tone[1],tone[0]]);
    petal(0,r*1.15,r*.36,[tone[1],tone[0],'#fff6f9']);oval(c,x,y+r*.02,r*.32,r*.1,0,'#f2b92e');
  }
  function mandala(c,x,y,r,col,petals=16){
    c.save();c.translate(x,y);c.strokeStyle=c.fillStyle=col;c.lineWidth=Math.max(1,r*.008);
    const ring=(rr,n,len,wid)=>{for(let i=0;i<n;i++){c.save();c.rotate(i/n*TAU);c.beginPath();c.moveTo(0,-rr);c.bezierCurveTo(-wid,-rr-len*.4,-wid*.5,-rr-len*.8,0,-rr-len);c.bezierCurveTo(wid*.5,-rr-len*.8,wid,-rr-len*.4,0,-rr);c.stroke();disc(c,0,-rr-len*.45,r*.012,col);c.restore()}};
    for(const k of [.16,.19,.45,.48,.74,.77]){c.beginPath();c.arc(0,0,r*k,0,TAU);c.stroke()}
    ring(0,8,r*.16,r*.06);ring(r*.2,petals,r*.24,r*.07);ring(r*.49,petals*2,r*.24,r*.055);ring(r*.78,petals*3,r*.2,r*.04);
    for(let i=0;i<petals*4;i++){const a=i/(petals*4)*TAU;disc(c,Math.cos(a)*r*1.03,Math.sin(a)*r*1.03,r*.012,col)}c.restore();
  }
  function feather(c,x,y,len,a){
    c.save();c.translate(x,y);c.rotate(a);const R=rng(Math.round(len)+7);
    c.strokeStyle='#b9a45a';c.lineWidth=len*.012;c.beginPath();c.moveTo(0,0);c.quadraticCurveTo(len*.08,-len*.5,0,-len*.92);c.stroke();
    for(let i=0;i<150;i++){const t=.25+R()*.68,s=i%2?1:-1,sp=len*(.07+.2*Math.sin(Math.PI*Math.min(1,(t-.2)/.85)));
      c.strokeStyle=['#1f7a4d','#2f9c6a','#0f6a6e','#8a9a2c','#1d5f8c'][i%5];c.globalAlpha=.75;c.lineWidth=len*.004;c.beginPath();c.moveTo(len*.04*Math.sin(t*3),-len*t);c.quadraticCurveTo(s*sp*.6,-len*t-len*.03,s*sp*(.6+R()*.6),-len*t-len*(.06+R()*.12));c.stroke()}
    c.globalAlpha=1;const ey=-len*.93;
    for(const [rx,ry,col,dy] of [[.15,.19,'#2c7a3f',0],[.12,.155,'#d0a22c',.008],[.092,.12,'#137f86',.018],[.062,.082,'#1a2f86',.032],[.03,.038,'#0a1030',.04]])oval(c,0,ey+len*dy,len*rx,len*ry,0,col);
    c.restore();
  }
  // woven zari band with temple points; dir 1 points down, -1 points up
  function zari(c,x,y,w,h,dir){
    c.fillStyle=lin(c,0,y,0,y+h,['#8a6420','#f3d585','#b88a2e','#fbe7a4','#8a6420']);c.fillRect(x,y,w,h);
    c.fillStyle='rgba(90,10,30,.75)';c.fillRect(x,y+h*.16,w,h*.07);c.fillRect(x,y+h*.77,w,h*.07);
    const s=h*.42,n=Math.ceil(w/s);for(let i=0;i<n;i++){const px=x+i*s+s/2;c.fillStyle='rgba(90,10,30,.7)';c.beginPath();c.moveTo(px,y+h*.3);c.lineTo(px+s*.33,y+h*.5);c.lineTo(px,y+h*.7);c.lineTo(px-s*.33,y+h*.5);c.fill();disc(c,px,y+h*.5,s*.09,'#ffe9a8')}
    const t=h*.55,m=Math.ceil(w/t),edge=dir>0?y+h:y;c.fillStyle=lin(c,0,edge,0,edge+dir*t,['#d9ad4a','#f8e29a']);
    for(let i=0;i<m;i++){const px=x+i*t;c.beginPath();c.moveTo(px,edge);for(let k=1;k<=3;k++){c.lineTo(px+t*.12*k,edge+dir*t*.3*k);c.lineTo(px+t*.12*k+t*.02,edge+dir*t*.3*k)}c.lineTo(px+t*.64,edge+dir*t*.9);for(let k=3;k>=1;k--)c.lineTo(px+t-t*.12*k,edge+dir*t*.3*k);c.lineTo(px+t,edge);c.fill()}
  }
  function petals(c,W,H,u,n,seed,band){const R=rng(seed);for(let i=0;i<n;i++){const x=R()*W,y=H-R()*R()*band;oval(c,x,y,u*(1+R()*.8),u*(.55+R()*.4),R()*3,['#e8720c','#ffb81f','#c4163a','#ff8a2a','#fffbe8'][i%5])}}
  const bokeh=(c,W,H,u,col,n,seed)=>{const R=rng(seed);for(let i=0;i<n;i++){c.globalAlpha=.05+R()*.16;disc(c,R()*W,R()*H,u*(.4+R()*2.2),col)}c.globalAlpha=1};

  // ---------- the twelve backgrounds: name, painter
  const BG=[
    ['Mango thoranam',(c,W,H,u)=>{base(c,W,H,'#8e1c34','#2a0510');mandala(c,W/2,H*.52,Math.min(W,H)*.52,'rgba(232,190,100,.16)');bokeh(c,W,H,u,'#ffd27a',50,11);
      for(const s of [0,1]){const x=s?W-u*3:u*3;string(c,x,u*4,H*.72,u*1.5,['orange','jasmine','yellow'],'leaf');string(c,x+(s?-1:1)*u*4.5,u*4,H*.42,u*1.1,['jasmine','red'],'bell')}
      thoranam(c,0,W,u*2.5,u,W>H?5:3);petals(c,W,H,u,W>H?130:80,3,u*9)}],
    ['Marigold mandapam',(c,W,H,u)=>{base(c,W,H,'#d9620a','#571403',.55);bokeh(c,W,H,u,'#ffe08a',60,5);
      const n=W>H?5:3,len=H*(W>H?.3:.14);for(const s of [0,1])for(let i=0;i<n;i++){const x=s?W-u*(3+i*4.6):u*(3+i*4.6);string(c,x,0,len+(n-i)*H*(W>H?.11:.04),u*1.5,i%2?['yellow','yellow','orange']:['orange','orange','red'],'leaf')}
      shade(c,u,()=>{const s=W>H?4:2;for(let i=0;i<s;i++){garland(c,i*W/s,u*1.5,(i+1)*W/s,u*1.5,u*6,u*2.3,['orange','yellow']);garland(c,i*W/s,u,(i+1)*W/s,u,u*3,u*1.8,['red','jasmine'])}for(let i=0;i<=s;i++)flower(c,i*W/s,u*2,u*4,'yellow')});
      garland(c,0,H-u,W,H-u,-u*1.5,u*2,['orange','yellow','red'])}],
    ['Jasmine and rose',(c,W,H,u)=>{base(c,W,H,'#135c46','#021a12');bokeh(c,W,H,u,'#e9ffd0',45,9);
      const n=Math.round(W/(u*6.5));for(let i=0;i<=n;i++){const x=i*W/n,edge=Math.abs(i/n-.5)*2;string(c,x,0,H*(.035+Math.pow(edge,4)*(W>H?.7:.28))+(i%2)*u*3,u*1.15,['jasmine','jasmine','jasmine','pink'])}
      shade(c,u,()=>garland(c,-u,u,W+u,u,u*1.2,u*2.2,['red','jasmine','pink','jasmine']));
      for(const s of [0,1]){const x=s?W-u*7:u*7;shade(c,u*2,()=>{for(const a of [-1.9,-.8,.8,1.9])leaf(c,x,H-u*6,u*11,u*3,a);flower(c,x,H-u*6,u*5.5,'red');flower(c,x+(s?-7:7)*u,H-u*3,u*3.5,'pink');flower(c,x+(s?-1:1)*u,H-u*12,u*3,'white')})}}],
    ['Carved temple hall',(c,W,H,u)=>{base(c,W,H,'#5a2a10','#150703');glow(c,W/2,H*.45,Math.max(W,H)*.45,'rgba(255,170,60,.28)');mandala(c,W/2,H*.5,Math.min(W,H)*.46,'rgba(255,205,120,.14)');
      const pw=u*(W>H?9:7.5);c.strokeStyle=brass(c,W/2,W);c.lineWidth=u*2;c.beginPath();c.moveTo(pw,u*26);c.bezierCurveTo(pw,u*4,W*.3,u*14,W/2,u*3);c.bezierCurveTo(W*.7,u*14,W-pw,u*4,W-pw,u*26);c.stroke();
      c.lineWidth=u*.5;c.beginPath();c.moveTo(pw,u*30);c.bezierCurveTo(pw,u*8,W*.3,u*18,W/2,u*6);c.bezierCurveTo(W*.7,u*18,W-pw,u*8,W-pw,u*30);c.stroke();
      for(const x of [pw*.7,W-pw*.7])pillar(c,x,0,H,pw);zari(c,0,H-u*3.2,W,u*3.2,-1);
      shade(c,u,()=>garland(c,pw,u*5,W/2,u*3,u*6,u*1.5,['orange','orange','jasmine']));shade(c,u,()=>garland(c,W/2,u*3,W-pw,u*5,u*6,u*1.5,['orange','orange','jasmine']));
      string(c,W/2,u*3,u*6,u*1.2,['jasmine'],'bell')}],
    ['Gopuram at dusk',(c,W,H,u)=>{c.fillStyle=lin(c,0,0,0,H,['#1b0f3d','#6b1f4f','#d4552a','#f7ad3d','#8a3414']);c.fillRect(0,0,W,H);glow(c,W/2,H*.72,Math.max(W,H)*.4,'rgba(255,225,140,.55)');
      const R=rng(21);for(let i=0;i<70;i++){c.globalAlpha=R()*.8;disc(c,R()*W,R()*H*.32,u*.22,'#fff6d8')}c.globalAlpha=1;
      const wide=W>H,gh=wide?H*.86:H*.3,gw=gh*.55;for(const [x,k] of wide?[[u*13,1],[W-u*13,1]]:[[W*.2,.9],[W*.8,.9]])gopuram(c,x,H,gw*k,gh*k,'#2a0d1e','#c88a2e');
      gopuram(c,W/2,H,gw*.5,gh*.45,'rgba(60,20,40,.75)','rgba(230,170,80,.7)');c.fillStyle='#1c0814';c.fillRect(0,H-u*3,W,u*3);
      for(let i=0;i<Math.ceil(W/(u*6));i++){const x=u*3+i*u*6;glow(c,x,H-u*3.6,u*3,'rgba(255,190,70,.8)');disc(c,x,H-u*3.4,u*.6,'#fff0b0')}
      thoranam(c,0,W,u*1.5,u*.8,wide?6:3)}],
    ['Kuthu vilakku',(c,W,H,u)=>{base(c,W,H,'#4a0f16','#0d0203',.62);mandala(c,W/2,H*.5,Math.min(W,H)*.55,'rgba(255,190,90,.12)');bokeh(c,W,H,u,'#ffb347',90,31);
      const wide=W>H,h=wide?H*.58:H*.24;for(const [x,k] of wide?[[u*11,1],[W-u*11,1]]:[[W*.14,1],[W*.86,1]])lamp(c,x,H-u*4,h*k);
      for(let i=0;i<(wide?3:1);i++)for(const s of [0,1]){const x=W/2+(s?1:-1)*(wide?W*.16+i*u*12:W*.16);glow(c,x,H-u*5,u*7,'rgba(255,170,50,.6)');oval(c,x,H-u*4,u*3.2,u*1.3,0,brass(c,x,u*6.4));disc(c,x,H-u*5.6,u*.8,'#ffdf6a')}
      petals(c,W,H,u,70,17,u*6);for(let i=0,n=wide?6:3;i<n;i++)garland(c,i*W/n,u,(i+1)*W/n,u,u*4,u*1.4,['jasmine','orange']);
      for(let i=1,n=wide?6:3;i<n;i++)string(c,i*W/n,u,u*6,u*1.1,['orange'],'bell')}],
    ['Kanjivaram silk',(c,W,H,u)=>{base(c,W,H,'#a3143f','#3d0318');c.globalAlpha=.07;for(let x=0;x<W;x+=u*.7){c.fillStyle='#ffd9a0';c.fillRect(x,0,u*.16,H)}c.globalAlpha=1;
      const s=u*9;for(let row=0,y=s;y<H;y+=s*.8,row++)for(let x=(row%2)*s/2;x<W+s;x+=s){c.globalAlpha=.3;for(let k=0;k<8;k++){const a=k*TAU/8;oval(c,x+Math.cos(a)*u,y+Math.sin(a)*u,u*.75,u*.3,a,'#f0cd74')}disc(c,x,y,u*.45,'#fff0b0');c.globalAlpha=1}
      zari(c,0,0,W,u*9,1);zari(c,0,H-u*9,W,u*9,-1);vignette(c,W,H,.35)}],
    ['Banana tree entrance',(c,W,H,u)=>{c.fillStyle=lin(c,0,0,0,H,['#f4d9a0','#e8a95c','#8a3c16']);c.fillRect(0,0,W,H);glow(c,W/2,H*.42,Math.max(W,H)*.5,'rgba(255,246,215,.75)');
      mandala(c,W/2,H*.5,Math.min(W,H)*.48,'rgba(130,50,20,.14)');c.fillStyle=lin(c,0,H-u*7,0,H,['#7a2a14','#3c1006']);c.fillRect(0,H-u*7,W,u*7);zari(c,0,H-u*7,W,u*1.6,1);
      const wide=W>H,h=wide?H*.92:H*.42;shade(c,u*2,()=>{banana(c,wide?u*9:u*4,H-u*2,h,1);banana(c,wide?W-u*9:W-u*4,H-u*2,h,-1)});
      thoranam(c,0,W,u*2,u,wide?5:3);petals(c,W,H,u,90,41,u*5)}],
    ['Lotus pond',(c,W,H,u)=>{c.fillStyle=lin(c,0,0,0,H,['#07142f','#123b63','#0d5966','#062b30']);c.fillRect(0,0,W,H);glow(c,W/2,H*.3,Math.max(W,H)*.45,'rgba(150,200,255,.22)');bokeh(c,W,H,u,'#bfe8ff',60,51);
      c.strokeStyle='rgba(170,225,255,.14)';c.lineWidth=u*.3;const R=rng(5);for(let i=0;i<90;i++){const x=R()*W,y=H*(.68+R()*.32);c.beginPath();c.moveTo(x,y);c.quadraticCurveTo(x+u*4,y-u*.8,x+u*8,y);c.stroke()}
      const pads=W>H?[[6,6,9],[18,3,7],[30,2,4.5]]:[[8,6,8],[25,3,6]];
      for(const s of [0,1])for(const [dx,dy,r] of pads){const x=s?W-u*dx:u*dx,y=H-u*dy;oval(c,x,y,u*r*1.35,u*r*.42,0,'#1c5c38');oval(c,x,y-u*.3,u*r*1.15,u*r*.32,0,'#2e7a46');shade(c,u,()=>lotus(c,x+(s?-1:1)*u*2,y-u*1.5,u*r*.85))}
      for(let i=0,n=W>H?6:3;i<n;i++)garland(c,i*W/n,u,(i+1)*W/n,u,u*4,u*1.3,['pink','jasmine']);for(let i=0,n=W>H?6:3;i<=n;i++){string(c,i*W/n,u,u*(i%2?7:12),u*1,['jasmine'],'bell')}}],
    ['Kolam courtyard',(c,W,H,u)=>{base(c,W,H,'#9c3a22','#3a0e07');const R=rng(61);for(let i=0;i<1400;i++){c.globalAlpha=.08+R()*.1;disc(c,R()*W,R()*H,u*(.15+R()*.4),R()>.5?'#2a0802':'#e9916a')}c.globalAlpha=1;
      const r=Math.min(W,H)*(W>H?.34:.3);for(const [x,y] of [[0,0],[W,0],[0,H],[W,H]]){mandala(c,x,y,r,'rgba(255,252,240,.85)',12);glow(c,x,y,r*.5,'rgba(255,200,120,.25)')}
      c.strokeStyle='rgba(255,250,235,.8)';c.lineWidth=u*.35;c.strokeRect(u*2,u*2,W-u*4,H-u*4);
      const step=u*4;for(let x=r+step;x<W-r;x+=step)for(const y of [u*4.5,H-u*4.5]){disc(c,x,y,u*.45,'#fffaf0');c.beginPath();c.arc(x,y,u*1.6,0,TAU);c.stroke()}
      for(let y=r+step;y<H-r;y+=step)for(const x of [u*4.5,W-u*4.5]){disc(c,x,y,u*.45,'#fffaf0');c.beginPath();c.arc(x,y,u*1.6,0,TAU);c.stroke()}
      for(const [x,y] of [[u*7,H/2],[W-u*7,H/2]]){flower(c,x,y,u*3,'orange');flower(c,x,y,u*1.6,'yellow')}}],
    ['Peacock court',(c,W,H,u)=>{base(c,W,H,'#0e5a68','#03121f');mandala(c,W/2,H*.5,Math.min(W,H)*.5,'rgba(215,180,90,.16)');bokeh(c,W,H,u,'#8ff0d8',50,71);
      const wide=W>H,len=wide?H*.5:H*.22;shade(c,u,()=>{for(const s of [0,1]){const x=s?W+u*2:-u*2,d=s?-1:1;for(const [a,k] of [[.12,.95],[.5,1.1],[.9,1],[1.3,.85]])feather(c,x,H+u*3,len*k,d*a)}});
      zari(c,0,0,W,u*4,1);for(let i=0,n=wide?5:3;i<n;i++)garland(c,i*W/n,u*6,(i+1)*W/n,u*6,u*3.5,u*1.2,['jasmine','jasmine','orange']);for(let i=1,n=wide?5:3;i<n;i++)string(c,i*W/n,u*6,u*5,u*1,['jasmine'],'bell')}],
    ['Temple bells and roses',(c,W,H,u)=>{base(c,W,H,'#4b1456','#10021a');glow(c,W/2,H*.4,Math.max(W,H)*.45,'rgba(255,180,100,.2)');bokeh(c,W,H,u,'#ffd9a0',80,81);
      const n=Math.round(W/(u*9));shade(c,u,()=>{for(let i=0;i<=n;i++){const x=i*W/n,edge=Math.abs(i/n-.5)*2,len=H*(.04+edge*edge*(W>H?.3:.12))+(i%2)*u*4;
        c.strokeStyle=brass(c,x,u);c.lineWidth=u*.35;c.setLineDash([u*.9,u*.5]);c.beginPath();c.moveTo(x,0);c.lineTo(x,len);c.stroke();c.setLineDash([]);flower(c,x,len*.55,u*1.3,i%2?'pink':'orange');bell(c,x,len,u*2)}});
      zari(c,0,0,W,u*3,1);shade(c,u,()=>garland(c,-u,H-u*2,W+u,H-u*2,-u*2,u*2.6,['red','pink','jasmine']))}],
  ];
  const paint=(c,W,H,i)=>{c.save();BG[i][1](c,W,H,Math.min(W,H)/100);vignette(c,W,H,.28);c.restore()};

  // ---------- reel transitions: A is the photo going out, B the one coming in, p goes 0 to 1
  const ease=x=>x<.5?4*x*x*x:1-Math.pow(-2*x+2,3)/2,clamp=x=>Math.min(1,Math.max(0,x));
  const made=new Map();
  function sprite(key,w,h,draw){let o=made.get(key);if(!o){if(made.size>12)made.clear();o=cv(w,h);draw(o.getContext('2d'));made.set(key,o)}return o}
  function door(W,H){return sprite('door'+W+'x'+H,W/2,H,c=>{const w=W/2,u=W/100;
    c.fillStyle=lin(c,0,0,w,0,['#2c1206','#6e3514','#8d4a1f','#5a2a0f']);c.fillRect(0,0,w,H);
    const R=rng(9);c.strokeStyle='rgba(30,10,2,.35)';c.lineWidth=u*.25;for(let i=0;i<60;i++){const x=R()*w;c.beginPath();c.moveTo(x,0);c.bezierCurveTo(x+u*2,H*.3,x-u*2,H*.6,x+u,H);c.stroke()}
    const rows=Math.round(H/(w*.62)),ph=H/rows;
    for(let r=0;r<rows;r++){const y=r*ph;c.strokeStyle=brass(c,w/2,w);c.lineWidth=u*.9;c.strokeRect(u*4,y+u*4,w-u*8,ph-u*8);c.lineWidth=u*.3;c.strokeRect(u*6.5,y+u*6.5,w-u*13,ph-u*13);
      mandala(c,w/2,y+ph/2,Math.min(w,ph)*.3,'rgba(240,200,110,.85)',8);for(const x of [u*4,w-u*4])for(const yy of [y+u*4,y+ph-u*4]){disc(c,x,yy,u*1.5,'#b98a30');disc(c,x-u*.4,yy-u*.4,u*.55,'#fff0b0')}}
    c.strokeStyle=brass(c,w-u,u*3);c.lineWidth=u*2;c.beginPath();c.moveTo(w-u,0);c.lineTo(w-u,H);c.stroke();
    c.lineWidth=u*1.1;c.strokeStyle='#e2b347';c.beginPath();c.arc(w-u*8,H/2,u*3.6,0,TAU);c.stroke();disc(c,w-u*8,H/2-u*3.6,u*1.6,'#f6d77a')})}
  const T={
    doors(c,A,B,p,W,H){const shut=p<.42?ease(p/.42):p<.58?1:1-ease((p-.58)/.42);c.drawImage(p<.5?A:B,0,0);
      const d=door(W,H),w=W/2,off=(1-shut)*w;c.save();c.shadowColor='rgba(0,0,0,.7)';c.shadowBlur=W*.06;c.drawImage(d,-off,0,w,H);c.translate(W,0);c.scale(-1,1);c.drawImage(d,-off,0,w,H);c.restore()},
    thoranam(c,A,B,p,W,H){const u=W/100,drop=u*24,y=-drop+ease(p)*(H+drop*2);
      c.drawImage(A,0,0);if(y>0){c.save();c.beginPath();c.rect(0,0,W,y+u*3);c.clip();c.drawImage(B,0,0);c.restore()}
      const s=sprite('thoranam'+W,W,u*30,g=>thoranam(g,0,W,u*4,u,3));if(p>0&&p<1)c.drawImage(s,0,y-u*4)},
    silk(c,A,B,p,W,H){const band=W*.5,x=-band+ease(p)*(W+band*1.1);c.drawImage(A,0,0);const edge=x+band*.5;
      if(edge>0){c.save();c.beginPath();c.rect(0,0,edge,H);c.clip();c.drawImage(B,0,0);c.restore()}
      const s=sprite('silk'+W+'x'+H,band,H,g=>{g.fillStyle=lin(g,0,0,band,0,['#6d0526','#c01e52','#8a0a34','#d02c60','#6d0526']);g.fillRect(0,0,band,H);
        const u=W/100;for(let y=u*5;y<H;y+=u*9)for(let px=u*12;px<band-u*10;px+=u*9){disc(g,px+((y/(u*9))%2)*u*4,y,u*.8,'#e8c063')}
        for(const [px,d] of [[0,1],[band-u*7,-1]]){g.save();g.translate(px+u*7,0);g.rotate(Math.PI/2);zari(g,0,0,H,u*7,d);g.restore()}});
      if(p>0&&p<1){c.save();c.shadowColor='rgba(0,0,0,.6)';c.shadowBlur=W*.05;c.drawImage(s,x,0);c.restore()}},
    petals(c,A,B,p,W,H){const u=W/100,R=rng(91);c.drawImage(A,0,0);c.save();c.globalAlpha=ease(clamp((p-.25)*2));c.drawImage(B,0,0);c.restore();
      if(p<=0||p>=1)return;const flowers=['orange','yellow','red','pink','white'].map(k=>sprite('petal'+k+W,u*9,u*9,g=>flower(g,u*4.5,u*4.5,u*4.2,k)));
      for(let i=0;i<150;i++){const x=R()*W,delay=R()*.45,speed=1.6+R()*.8,size=u*(5+R()*9),y=-H*.15+(p-delay)*speed*H*1.1;if(y<-size||y>H+size)continue;
        c.save();c.translate(x+Math.sin(p*7+i)*u*4,y);c.rotate(p*5*(R()-.5)+i);if(i%3)c.drawImage(flowers[i%5],-size/2,-size/2,size,size);else oval(c,0,0,size*.45,size*.24,0,TONES[['orange','red','pink'][i%3+0]||'yellow'][2]);c.restore()}},
    lotus(c,A,B,p,W,H){c.drawImage(A,0,0);if(p<=0)return;const e=ease(p),r=e*Math.hypot(W,H)*.85,path=()=>{c.beginPath();for(let i=0;i<8;i++){const a=i/8*TAU+e*.9,b=a+TAU/16,n=a+TAU/8;
        if(!i)c.moveTo(W/2+Math.cos(a)*r*.68,H/2+Math.sin(a)*r*.68);c.quadraticCurveTo(W/2+Math.cos(b)*r*1.18,H/2+Math.sin(b)*r*1.18,W/2+Math.cos(n)*r*.68,H/2+Math.sin(n)*r*.68)}c.closePath()};
      c.save();path();c.clip();c.drawImage(B,0,0);c.restore();if(p<1){c.save();path();c.strokeStyle=c.shadowColor='#ffd97a';c.shadowBlur=W*.05;c.lineWidth=W*.016*(1-e*.6);c.stroke();c.restore()}},
    deepam(c,A,B,p,W,H){c.drawImage(A,0,0);c.save();c.globalAlpha=ease(clamp((p-.3)/.4));c.drawImage(B,0,0);c.restore();
      const k=Math.sin(Math.PI*clamp(p));if(k<=0)return;c.save();c.globalCompositeOperation='lighter';
      glow(c,W/2,H*(1-ease(p)),Math.hypot(W,H)*.62,`rgba(255,170,60,${k*.95})`);glow(c,W/2,H*(1-ease(p)),W*.7,`rgba(255,240,190,${k*.9})`);
      const R=rng(13);for(let i=0;i<45;i++){c.globalAlpha=k*R();disc(c,R()*W,(R()*1.3-p*.3)*H,W*(.006+R()*.022),'#ffd27a')}c.restore()},
    jasmine(c,A,B,p,W,H){const shut=p<.45?ease(p/.45):p<.55?1:1-ease((p-.55)/.45);c.drawImage(p<.5?A:B,0,0);if(shut<=0)return;
      const u=W/100,s=sprite('jas'+W+'x'+H,W/2+u*6,H,g=>{g.fillStyle=lin(g,0,0,W/2,0,['#062a1d','#11533a','#062a1d']);g.fillRect(0,0,W/2,H);bokeh(g,W/2,H,u,'#d8ffc4',60,33);
        const R=rng(29);for(let i=0;i<6;i++){const x=u*3+i*u*9;shade(g,u,()=>string(g,x,-u*3-R()*u*12,H+u*8,u*(i%2?2:2.5),i%2?['jasmine','jasmine','jasmine','red']:['jasmine','jasmine','orange','jasmine','jasmine','pink']))}
        shade(g,u,()=>{garland(g,0,u*4,W/4,u*4,u*8,u*3,['red','jasmine']);garland(g,W/4,u*4,W/2,u*4,u*8,u*3,['red','jasmine'])})});
      const off=(1-shut)*(W/2+u*8);c.drawImage(s,-off,0);c.save();c.translate(W,0);c.scale(-1,1);c.drawImage(s,-off,0);c.restore()},
    kolam(c,A,B,p,W,H){c.drawImage(A,0,0);if(p<=0)return;const e=ease(p),r=e*Math.hypot(W,H)*.56;
      c.save();c.beginPath();c.arc(W/2,H/2,r,0,TAU);c.clip();c.drawImage(B,0,0);c.restore();
      if(p<1){const m=sprite('mandala'+W,W,W,g=>mandala(g,W/2,W/2,W*.47,'#ffe6a6',16)),d=Math.max(1,r*2.15);c.save();c.globalAlpha=Math.sin(Math.PI*p);c.translate(W/2,H/2);c.rotate(e*1.6);c.shadowColor='#ffb62e';c.shadowBlur=W*.03;c.drawImage(m,-d/2,-d/2,d,d);c.restore()}},
  };
  return {names:BG.map(b=>b[0]),paint,transitions:T};
})();
