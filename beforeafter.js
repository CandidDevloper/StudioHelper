// Before / After reveal reel: each pair is an unedited photo and its final edit, revealed with a wipe.
(()=>{
  const {$,clip,ease,mix,say,fmt}=Kit;
  Kit.layout();Kit.tabs('photos');Kit.brandInit();
  const MAX=8,pairs=[];let logo=null;
  const num=(id,d,a,b)=>clip(+$(id).value||d,a,b);
  const ready=()=>pairs.filter(p=>p.b&&p.a);
  const gold='#e8c477';

  const music=Kit.music({select:$('music'),file:$('song'),from:$('sfrom'),beat:$('beatsync')});
  $('beatsync').addEventListener('change',()=>{pl.reset();tempo()});
  function tempo(){const i=music.info();$('beatinfo').textContent=i?`Tempo about ${Math.round(i.bpm)} beats per minute. ${music.sync()?'Reveals are timed to the beat.':'Reveals are not timed to the beat.'}`:'Pick a song and the tempo will show here.'}

  // ---------- timeline: one block per pair, then the studio page
  function plan(){
    const H1=num('hb',1.2,.3,6),R=num('rv',2.4,.8,8),H2=num('ha',2,.5,8),sync=music.sync(),per=sync?music.info().period:0;
    const q=x=>per?Math.max(per,Math.round(x/per)*per):x;
    const segs=[];let t=0;
    ready().forEach((p,i)=>{const h1=q(H1),r=q(R),h2=q(H2);segs.push({i,t0:t,h1,r,h2,d:h1+r+h2});t+=h1+r+h2});
    const b=Kit.brand(),end=$('endcard').checked&&(logo||Object.values(b).some(Boolean))&&segs.length?{t0:t,d:q(5)}:null;
    if(end)t+=end.d;
    return {segs,end,total:t};
  }

  // ---------- one pair on screen
  function box(W,H,img){
    if($('fit').value==='fill')return {x:0,y:0,w:W,h:H,fill:true};
    const ar=img.width/img.height,mw=W*.92,mh=H*.66;let w=mw,h=w/ar;if(h>mh){h=mh;w=h*ar}
    return {x:(W-w)/2,y:H*.5-h/2,w,h,fill:false};
  }
  function beatPhase(t){const i=music.info();if(!i||!music.song||!$('pulse').checked)return null;
    const off=music.sync()?0:i.phase;return (((t-off)/i.period)%1+1)%1}
  function scene(c,W,H,seg,local,t){
    const p=ready()[seg.i],B=box(W,H,p.a);
    const prog=local<seg.h1?0:local<seg.h1+seg.r?ease((local-seg.h1)/seg.r):1;
    c.drawImage(Kit.soft(p.a),0,0,W,H);
    c.save();
    const ph=beatPhase(t),s=ph===null?1:1+.016*Math.exp(-7*ph);c.translate(W/2,H/2);c.scale(s,s);c.translate(-W/2,-H/2);
    if(!B.fill){c.shadowColor='rgba(0,0,0,.6)';c.shadowBlur=W*.05;c.shadowOffsetY=W*.015;c.fillStyle='#111';c.fillRect(B.x,B.y,B.w,B.h);c.shadowColor='transparent'}
    Kit.cover(c,p.b,B.x,B.y,B.w,B.h);
    const kind=$('reveal').value;
    c.save();c.beginPath();
    if(kind==='slider')c.rect(B.x,B.y,B.w*prog,B.h);
    else if(kind==='vertical')c.rect(B.x,B.y,B.w,B.h*prog);
    else if(kind==='curtain')c.rect(B.x+B.w*(1-prog)/2,B.y,B.w*prog,B.h);
    else c.arc(B.x+B.w/2,B.y+B.h/2,prog*Math.hypot(B.w,B.h)/2,0,Math.PI*2);
    c.clip();Kit.cover(c,p.a,B.x,B.y,B.w,B.h);c.restore();
    // the sliding handle
    const col=$('hcol').value;
    if((kind==='slider'||kind==='vertical')&&prog>0&&prog<1){
      c.save();c.strokeStyle=c.fillStyle=col;c.shadowColor=col;c.shadowBlur=W*.03;c.lineWidth=Math.max(3,W*.004);
      const r=W*.036;let gx,gy;
      c.beginPath();
      if(kind==='slider'){gx=B.x+B.w*prog;gy=B.y+B.h/2;c.moveTo(gx,B.y);c.lineTo(gx,B.y+B.h)}else{gx=B.x+B.w/2;gy=B.y+B.h*prog;c.moveTo(B.x,gy);c.lineTo(B.x+B.w,gy)}
      c.stroke();c.shadowBlur=W*.015;c.beginPath();c.arc(gx,gy,r,0,7);c.fill();
      c.fillStyle='#1a1410';c.shadowColor='transparent';const a=r*.42;
      c.beginPath();
      if(kind==='slider'){c.moveTo(gx-a*1.5,gy);c.lineTo(gx-a*.4,gy-a);c.lineTo(gx-a*.4,gy+a);c.moveTo(gx+a*1.5,gy);c.lineTo(gx+a*.4,gy-a);c.lineTo(gx+a*.4,gy+a)}
      else{c.moveTo(gx,gy-a*1.5);c.lineTo(gx-a,gy-a*.4);c.lineTo(gx+a,gy-a*.4);c.moveTo(gx,gy+a*1.5);c.lineTo(gx-a,gy+a*.4);c.lineTo(gx+a,gy+a*.4)}
      c.fill();c.restore();
    }
    // badge
    if($('badge').checked){const size=W*.032,bx=B.fill?W*.05:B.x+B.w*.04,by=B.fill?H*.06:B.y+B.h*.025,
        ab=clip(1-(prog-.45)*10),aa=clip((prog-.5)*10);
      Kit.pill(c,$('lb').value||'BEFORE',bx,by,size,'rgba(10,10,14,.72)','#fff',ab);
      Kit.pill(c,$('la').value||'AFTER',bx,by,size,col,'#1a1410',aa)}
    c.restore();
    // a short white flash when the reveal lands
    if($('pulse').checked&&music.song){const x=local-(seg.h1+seg.r);if(x>=0&&x<.2){c.fillStyle=`rgba(255,248,230,${.28*(1-x/.2)})`;c.fillRect(0,0,W,H)}}
  }
  function endCard(c,W,H,q,lastSeg){
    const p=ready()[lastSeg.i];c.drawImage(Kit.soft(p.a),0,0,W,H);
    const a=ease(Math.min(1,q/1.2));c.fillStyle=`rgba(0,0,0,${.5*a})`;c.fillRect(0,0,W,H);
    const b=Kit.brand();c.save();c.globalAlpha=a;
    if(logo){const k=Math.min(W*.6/logo.width,H*.24/logo.height),w=logo.width*k,h=logo.height*k;c.drawImage(logo,(W-w)/2,H*.34-h/2,w,h)}
    const rows=[['sabove',.026],['sname',.052],['sline',.028],['sinfo',.026]].filter(([k])=>b[k]);
    let y=(logo?H*.55:H*.45);
    for(const [k,z] of rows){Kit.para(c,b[k],W/2,y,W*.84,H*z,{font:k==='sname'?'Marcellus, Georgia, serif':'Manrope, system-ui, sans-serif',color:'#ffedc2',max:2});y+=H*z*1.9}
    c.restore();
  }
  function frame(c,W,H,t,mode){
    c.fillStyle='#000';c.fillRect(0,0,W,H);
    const P=plan();
    if(!P.segs.length)return;
    const last=P.segs[P.segs.length-1];
    if(P.end&&t>=P.end.t0)endCard(c,W,H,t-P.end.t0,last);
    else{
      let seg=P.segs[0];for(const s of P.segs){seg=s;if(t<s.t0+s.d)break}
      const local=t-seg.t0;
      if(seg.i>0&&local<.5){const prev=P.segs[seg.i-1];scene(c,W,H,prev,prev.d,t);c.save();c.globalAlpha=ease(local/.5);scene(c,W,H,seg,local,t);c.restore()}
      else scene(c,W,H,seg,local,t);
      // studio mark
      const b=Kit.brand();
      if(logo){const k=Math.min(W*.2/logo.width,H*.05/logo.height),w=logo.width*k,h=logo.height*k;c.globalAlpha=.9;c.drawImage(logo,W-w-W*.05,H*.035,w,h);c.globalAlpha=1}
      if(b.sname)Kit.para(c,b.sname,W/2,H*.945,W*.8,W*.036,{color:gold,alpha:.85,max:1});
    }
    if(P.total>0){const title=$('title').value.trim();
      if(title&&t<3.4){const a=clip(Math.min((t-.2)/.7,(3.4-t)*1.6)),g=c.createLinearGradient(0,0,0,H*.24);g.addColorStop(0,`rgba(0,0,0,${.7*a})`);g.addColorStop(1,'rgba(0,0,0,0)');
        c.fillStyle=g;c.fillRect(0,0,W,H*.24);Kit.para(c,title,W/2,H*.085,W*.84,W*.07,{alpha:a,max:2})}
      if($('spark').checked)Kit.sparkles(c,W,H,t);
      const fadeIn=clip(1-t/.5),fadeOut=clip((t-(P.total-.7))/.7),d=Math.max(fadeIn,fadeOut);
      if(d>0){c.fillStyle=`rgba(0,0,0,${d})`;c.fillRect(0,0,W,H)}}
  }
  function placeholder(c,W,H){c.fillStyle='#14161a';c.fillRect(0,0,W,H)}
  const draw=(c,W,H,t,mode)=>{if(!ready().length){placeholder(c,W,H);return}frame(c,W,H,t,mode)};

  // ---------- pair rows
  function thumb(img){const c=document.createElement('canvas');c.width=c.height=88;Kit.cover(c.getContext('2d'),img,0,0,88,88);return c}
  function rows(){
    const host=$('pairs');host.replaceChildren();
    pairs.forEach((p,i)=>{
      const d=document.createElement('div');d.className='pairrow';
      const head=document.createElement('div');head.className='head';const tt=document.createElement('span');tt.textContent='Pair '+(i+1);
      const rm=document.createElement('button');rm.type='button';rm.textContent='×';rm.title=rm.ariaLabel='Remove this pair';
      rm.onclick=()=>{p.b?.close();p.a?.close();pairs.splice(i,1);if(!pairs.length)pairs.push({});rows();refresh()};
      head.append(tt,rm);d.append(head);
      for(const [key,label,nameKey] of [['b','Before (unedited)','bn'],['a','After (final edit)','an']]){
        const l=document.createElement('label');l.className='file';const sp=document.createElement('span');sp.append(label);
        const sm=document.createElement('small');sm.textContent=p[nameKey]||'Choose a photo';sp.append(sm);
        const bt=document.createElement('b');bt.textContent=p[key]?'Change':'Browse';
        const inp=document.createElement('input');inp.type='file';inp.accept='image/jpeg,image/png,image/webp';
        inp.onclick=()=>{inp.value=''};
        inp.onchange=async()=>{const f=inp.files[0];if(!f)return;sm.textContent='Loading…';
          try{const img=await Kit.bound(f,2000);p[key]?.close();p[key]=img;p[nameKey]=f.name;rows();refresh()}
          catch{sm.textContent='Could not open that photo. Save it as JPEG or PNG.'}};
        l.append(sp,bt,inp);
        if(p[key]){l.insertBefore(thumb(p[key]),bt)}
        d.append(l);
      }
      host.append(d);
    });
    $('addpair').hidden=pairs.length>=MAX;
  }
  async function bulk(files){
    const fs=Kit.sortNames(files);say('Loading photos…');const bad=[];
    for(let i=0;i<fs.length;i+=2){
      if(pairs.length&&!pairs[pairs.length-1].b&&!pairs[pairs.length-1].a)pairs.pop();
      if(pairs.length>=MAX)break;
      const p={};try{p.b=await Kit.bound(fs[i],2000);p.bn=fs[i].name;if(fs[i+1]){p.a=await Kit.bound(fs[i+1],2000);p.an=fs[i+1].name}}catch{bad.push(fs[i].name)}
      pairs.push(p);
    }
    rows();refresh();
    const left=pairs.filter(p=>p.b&&!p.a).length;
    say(bad.length?'Could not open: '+bad.join(', ')+'.':left?'One photo has no partner yet. Add its edited version.':ready().length+' pair'+(ready().length===1?'':'s')+' ready.');
  }
  $('many').onclick=()=>{$('many').value=''};
  $('many').onchange=()=>bulk([...$('many').files]);
  Kit.drop(fs=>bulk(fs));
  $('addpair').onclick=()=>{if(pairs.length<MAX){pairs.push({});rows()}};
  $('logo').onchange=async e=>{const f=e.target.files[0];if(!f)return;try{logo?.close();logo=await Kit.bound(f,1200);e.target.closest('.file').querySelector('small').textContent=f.name}catch{say('Could not open that logo.')}pl.show()};
  $('logo').onclick=e=>{e.target.value=''};

  function refresh(){
    const n=ready().length;document.body.classList.toggle('empty',!n);
    $('play').disabled=$('render').disabled=!n;pl.reset();tempo();
    if(n)say(n+' pair'+(n===1?'':'s')+' ready. Press Play.');
  }
  const pl=Kit.player({canvas:$('view'),sizes:{normal:[540,960],full:[1080,1920]},seek:$('seek'),clock:$('clock'),play:$('play'),fs:$('fs'),box:$('player'),
    total:()=>plan().total,draw,music,poster:1.4});
  const origChange=music.change;music.change=()=>{tempo();origChange()};
  for(const id of ['reveal','fit','badge','lb','la','hcol','hb','rv','ha','pulse','spark','title','endcard','sabove','sname','sline','sinfo'])
    for(const ev of ['input','change'])$(id).addEventListener(ev,()=>pl.show());
  for(const id of ['hb','rv','ha','endcard'])$(id).addEventListener('change',()=>pl.reset());

  Kit.exporter({renderBtn:$('render'),name:$('name'),quality:$('q'),
    getSpec(){if(!ready().length)throw Error('Add at least one before and after pair.');pl.pause();
      return {total:plan().total,draw,music,name:$('name').value||'Before After',text:[$('title').value,$('lb').value,$('la').value,...Object.values(Kit.brand())].join(' '),after:()=>pl.show()}}});

  // opened from Studio Manager
  const h=Kit.handoff('beforeafter');if(h){$('title').value=h.title||h.name||'';$('name').value=[h.name,h.event,'Before After'].filter(Boolean).join(' ');say('Opened for '+(h.name||'client')+'. Add the photos to begin.')}

  pairs.push({});rows();refresh();
  Kit.fonts($('title').value+' '+Object.values(Kit.brand()).join(' ')).then(()=>pl.show());
})();
