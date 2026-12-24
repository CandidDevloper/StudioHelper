// E-invite video maker: photos, event cards, a map QR code and the studio credit, as a 9:16 video or a PNG card.
(()=>{
  const {$,clip,ease,mix,say}=Kit;
  Kit.layout();Kit.tabs('photos');Kit.brandInit();
  const photos=[];let logo=null;
  const events=[{name:'',date:'',time:'',venue:''}];
  const MAXEV=5;

  const THEMES=[ // centre, edge, accent, light background?
    ['#7a1f38','#1c050c','#e2b866',false],['#1d2b5c','#050814','#e8c477',false],['#14594a','#031712','#d9bd72',false],
    ['#fff8ea','#e6d3ad','#8d6a2f',true],['#54206b','#12041c','#e6c27a',false],['#ffe9e6','#e8b3b4','#9a5b56',true]];
  const TPL={
    wedding:{tag:'Together with their families',msg:'request the pleasure of your company\nat the wedding celebrations',ev:['Haldi','Sangeet','Muhurtham','Reception'],theme:0,border:'corners',col:'#d9b56a',music:'piano'},
    engagement:{tag:'You are warmly invited to the',msg:'engagement ceremony of the couple',ev:['Engagement'],theme:1,border:'double',col:'#d9b56a',music:'piano'},
    birthday:{tag:'Please join us to celebrate',msg:'a very special birthday',ev:['Birthday Party'],theme:4,border:'pearls',col:'#e3a58f',music:'festive'},
    baby:{tag:'You are invited to the',msg:'baby shower celebration',ev:['Baby Shower'],theme:5,border:'vine',col:'#e3a58f',music:'lullaby'},
    house:{tag:'With the blessings of the Almighty',msg:'we invite you to the housewarming\nof our new home',ev:['Griha Pravesham'],theme:2,border:'double',col:'#d9bd72',music:'festive'}};

  const music=Kit.music({select:$('music'),file:$('song'),from:$('sfrom'),beat:$('beatsync')});
  $('beatsync').addEventListener('change',()=>pl.reset());

  // ---------- helpers
  const theme=()=>THEMES[+$('theme').value]||THEMES[0];
  const ink=()=>theme()[3]?'#2b2116':'#fbf3df';
  const accent=()=>theme()[2];
  const fmtDate=s=>{if(!s)return'';const d=new Date(s+'T00:00:00');return isNaN(d)?s:new Intl.DateTimeFormat('en-IN',{weekday:'long',day:'numeric',month:'long',year:'numeric'}).format(d)};
  const evs=()=>events.filter(e=>e.name.trim()||e.date||e.venue.trim());
  const mapText=()=>{const t=$('maplink').value.trim()||(evs().find(e=>e.venue.trim())||{venue:''}).venue.trim().replace(/\s+/g,' ');
    if(!t)return'';return /^https?:\/\//i.test(t)?t:'https://www.google.com/maps/search/?api=1&query='+encodeURIComponent(t)};
  const brand=()=>Kit.brand();
  const hasBrand=()=>$('credit').checked&&(logo||Object.values(brand()).some(Boolean));

  const bgs=new Map();
  function themed(c,W,H){
    const key=[W,H,$('theme').value].join();let o=bgs.get(key);
    if(!o){if(bgs.size>4)bgs.clear();o=document.createElement('canvas');o.width=W;o.height=H;const g=o.getContext('2d'),[a,b,acc]=theme();
      const r=g.createRadialGradient(W/2,H*.4,0,W/2,H/2,H*.72);r.addColorStop(0,a);r.addColorStop(1,b);g.fillStyle=r;g.fillRect(0,0,W,H);
      g.fillStyle=acc;for(let i=0;i<60;i++){g.globalAlpha=.06+(i%5)*.025;g.beginPath();g.arc((i*373.7)%1000/1000*W,(i*617.3)%1000/1000*H,W*(.003+(i%7)*.002),0,7);g.fill()}
      bgs.set(key,o)}
    c.drawImage(o,0,0)}
  function photoBg(c,W,H,img,tint=.5){
    if(!img){themed(c,W,H);return}
    c.drawImage(Kit.soft(img),0,0,W,H);c.fillStyle=`rgba(0,0,0,${tint})`;c.fillRect(0,0,W,H)}
  function fullPhoto(c,W,H,img,u,sc=.08){ // slow push in, photo fills the screen
    c.save();const z=1+sc*u;c.translate(W/2,H/2);c.scale(z,z);c.translate(-W/2,-H/2);Kit.cover(c,img,0,0,W,H);c.restore()}
  function diamond(c,x,y,w,col){c.save();c.strokeStyle=c.fillStyle=col;c.lineWidth=Math.max(2,w*.004);c.beginPath();c.moveTo(x-w/2,y);c.lineTo(x-w*.06,y);c.moveTo(x+w*.06,y);c.lineTo(x+w/2,y);c.stroke();
    c.beginPath();c.moveTo(x,y-w*.03);c.lineTo(x+w*.03,y);c.lineTo(x,y+w*.03);c.lineTo(x-w*.03,y);c.closePath();c.fill();c.restore()}
  // text that eases up into place
  const rise=(q,delay=0,len=.8)=>{const a=ease(clip((q-delay)/len));return {a,dy:(1-a)*.018}};

  // ---------- timeline
  function plan(){
    const sync=music.sync(),per=sync?music.info().period:0,q=x=>per?Math.max(per,Math.round(x/per)*per):x;
    const P=+$('pdur').value||2.6,E=+$('edur').value||3.6,ev=evs(),S=[];
    const add=(type,d,x={})=>S.push({type,d:q(d),...x});
    add('intro',4.6);
    if($('msg').value.trim()||$('hosts').value.trim())add('message',4.2);
    let pi=1;
    ev.forEach((e,k)=>{if(pi<photos.length)add('photo',P,{p:pi++});add('event',E,{e,k})});
    while(pi<photos.length)add('photo',P,{p:pi++});
    if($('qrcard').checked&&(mapText()||$('rsvp').value.trim()))add('venue',5.2);
    if(hasBrand())add('studio',4.2);
    let t=0;for(const s of S){s.t0=t;t+=s.d}
    return {S,total:t};
  }

  // ---------- scenes (all sizes are a share of the width, so preview and export match)
  function scene(c,W,H,s,q,t){
    const ic=ink(),ac=accent(),bimg=photos.length?photos[(s.k??0)%photos.length]:null;
    c.save();
    if(s.type==='intro'){
      const img=photos[0];
      if(img){fullPhoto(c,W,H,img,q/s.d);const g=c.createLinearGradient(0,H*.35,0,H);g.addColorStop(0,'rgba(0,0,0,0)');g.addColorStop(1,'rgba(0,0,0,.82)');c.fillStyle=g;c.fillRect(0,0,W,H);
        const g2=c.createLinearGradient(0,0,0,H*.22);g2.addColorStop(0,'rgba(0,0,0,.5)');g2.addColorStop(1,'rgba(0,0,0,0)');c.fillStyle=g2;c.fillRect(0,0,W,H*.22)}
      else themed(c,W,H);
      const light=img?'#fbf3df':ic,gold=img?'#e8c477':ac;
      let r=rise(q,.3);Kit.para(c,$('tag').value,W/2,H*(.66+r.dy),W*.8,W*.038,{color:gold,alpha:r.a,max:2,shadow:!!img});
      r=rise(q,.8,1);Kit.para(c,$('title').value||'Your names here',W/2,H*(.76+r.dy),W*.84,W*.115,{color:light,alpha:r.a,max:3,lh:1.15,shadow:!!img});
      r=rise(q,1.5);const e0=evs()[0];diamond(c,W/2,H*.875,W*.3,gold);c.globalAlpha=r.a;
      if(e0)Kit.para(c,[fmtDate(e0.date),e0.venue.split('\n')[0]].filter(Boolean).join('\n'),W/2,H*(.915+r.dy),W*.82,W*.04,{color:light,alpha:r.a,max:2,shadow:!!img});
    }else if(s.type==='photo'){
      const img=photos[s.p];fullPhoto(c,W,H,img,q/s.d,.1);
      const g=c.createLinearGradient(0,H*.7,0,H);g.addColorStop(0,'rgba(0,0,0,0)');g.addColorStop(1,'rgba(0,0,0,.55)');c.fillStyle=g;c.fillRect(0,H*.7,W,H*.3);
    }else if(s.type==='message'){
      themed(c,W,H);let r=rise(q,.2);
      diamond(c,W/2,H*(.27+r.dy),W*.34,ac);c.globalAlpha=1;
      r=rise(q,.3);Kit.para(c,$('msg').value,W/2,H*(.42+r.dy),W*.78,W*.056,{color:ic,alpha:r.a,max:5,lh:1.45,shadow:false});
      r=rise(q,1);Kit.para(c,$('title').value,W/2,H*(.56+r.dy),W*.82,W*.095,{color:ac,alpha:r.a,max:3,lh:1.2,shadow:false});
      r=rise(q,1.7);Kit.para(c,$('hosts').value,W/2,H*(.72+r.dy),W*.74,W*.04,{color:ic,alpha:r.a,max:4,lh:1.5,font:'Manrope, system-ui, sans-serif',shadow:false});
      diamond(c,W/2,H*.82,W*.34,ac);
    }else if(s.type==='event'){
      photoBg(c,W,H,bimg,theme()[3]?.35:.5);
      const px=W*.09,py=H*.2,pw=W*.82,ph=H*.6,a=ease(clip(q/.7));
      c.save();c.globalAlpha=.88*a;c.fillStyle=theme()[3]?'rgba(255,250,240,.9)':'rgba(12,6,10,.62)';c.beginPath();c.roundRect(px,py,pw,ph,W*.03);c.fill();
      c.globalAlpha=a;c.strokeStyle=ac;c.lineWidth=Math.max(2,W*.0035);c.beginPath();c.roundRect(px+W*.018,py+W*.018,pw-W*.036,ph-W*.036,W*.02);c.stroke();c.restore();
      let r=rise(q,.25);diamond(c,W/2,H*(.275+r.dy),W*.34,ac);c.globalAlpha=1;
      r=rise(q,.35);Kit.para(c,(s.e.name||'Celebration').toUpperCase(),W/2,H*(.35+r.dy),W*.7,W*.095,{color:ac,alpha:r.a,max:2,lh:1.15,shadow:false});
      r=rise(q,.7);Kit.para(c,fmtDate(s.e.date),W/2,H*(.47+r.dy),W*.7,W*.052,{color:ic,alpha:r.a,max:2,shadow:false});
      r=rise(q,.95);Kit.para(c,s.e.time,W/2,H*(.53+r.dy),W*.7,W*.058,{color:ic,alpha:r.a,max:1,shadow:false,font:'Manrope, system-ui, sans-serif'});
      r=rise(q,1.2);diamond(c,W/2,H*(.585+r.dy),W*.2,ac);c.globalAlpha=1;
      r=rise(q,1.4);Kit.para(c,s.e.venue,W/2,H*(.68+r.dy),W*.7,W*.046,{color:ic,alpha:r.a,max:4,lh:1.4,shadow:false});
    }else if(s.type==='venue'){
      themed(c,W,H);const url=mapText();let r=rise(q,.2);
      Kit.para(c,url?'Scan for the location':'We look forward to seeing you',W/2,H*(.2+r.dy),W*.8,W*.06,{color:ac,alpha:r.a,max:2,shadow:false});
      if(url){const sz=W*.52,x=(W-sz)/2,y=H*.27,a=ease(clip((q-.4)/.7));
        c.save();c.globalAlpha=a;c.fillStyle='#fff';c.beginPath();c.roundRect(x-W*.03,y-W*.03,sz+W*.06,sz+W*.06,W*.03);c.fill();
        try{QR.draw(c,url,x,y,sz,'M',2)}catch{}c.restore()}
      const v=(evs().find(e=>e.venue.trim())||{venue:''}).venue;
      r=rise(q,1);Kit.para(c,v,W/2,H*(.62+r.dy),W*.76,W*.044,{color:ic,alpha:r.a,max:4,lh:1.4,shadow:false});
      r=rise(q,1.5);diamond(c,W/2,H*.73,W*.3,ac);c.globalAlpha=1;
      r=rise(q,1.7);Kit.para(c,$('rsvp').value,W/2,H*(.79+r.dy),W*.8,W*.05,{color:ic,alpha:r.a,max:2,shadow:false,font:'Manrope, system-ui, sans-serif'});
    }else if(s.type==='studio'){
      c.fillStyle='#0b0b0e';c.fillRect(0,0,W,H);photoBg(c,W,H,photos[0],.72);
      const b=brand(),a=ease(clip(q/1.1));c.globalAlpha=a;
      if(logo){const k=Math.min(W*.6/logo.width,H*.24/logo.height),w=logo.width*k,h=logo.height*k;c.drawImage(logo,(W-w)/2,H*.34-h/2,w,h)}
      let y=logo?H*.55:H*.45;
      for(const [k,z] of [['sabove',.026],['sname',.052],['sline',.028],['sinfo',.026]]){if(!b[k])continue;
        Kit.para(c,b[k],W/2,y,W*.84,H*z,{font:k==='sname'?'Marcellus, Georgia, serif':'Manrope, system-ui, sans-serif',color:'#ffedc2',max:2});y+=H*z*1.9}
    }
    c.restore();
  }
  function frame(c,W,H,t){
    c.fillStyle='#000';c.fillRect(0,0,W,H);
    const P=plan();if(!P.S.length)return;
    let s=P.S[0],k=0;for(let i=0;i<P.S.length;i++){s=P.S[i];k=i;if(t<s.t0+s.d)break}
    const q=Math.min(s.d,t-s.t0);
    if(k>0&&q<.6){const p=P.S[k-1];scene(c,W,H,p,p.d,t);c.save();c.globalAlpha=ease(q/.6);scene(c,W,H,s,q,t);c.restore()}
    else scene(c,W,H,s,q,t);
    if(s.type!=='studio'){const shimmer=.8+.2*Math.sin(t*2.2);c.save();c.globalAlpha=shimmer*ease(clip(t/1.2));Kit.border(c,W,H,$('border').value,$('bcol').value);c.restore()}
    if($('spark').checked)Kit.sparkles(c,W,H,t);
    const d=Math.max(clip(1-t/.6),clip((t-(P.total-.8))/.8));if(d>0){c.fillStyle=`rgba(0,0,0,${d})`;c.fillRect(0,0,W,H)}
  }
  const draw=(c,W,H,t)=>frame(c,W,H,t);

  // ---------- the still invitation card (PNG)
  function card(c,W,H){
    themed(c,W,H);const ic=ink(),ac=accent(),ev=evs();
    if(photos[0]){const w=W*.5,h=w*1.08,x=(W-w)/2,y=H*.075;c.save();c.shadowColor='rgba(0,0,0,.5)';c.shadowBlur=W*.03;c.fillStyle=ac;c.beginPath();c.roundRect(x-W*.008,y-W*.008,w+W*.016,h+W*.016,w/2);c.fill();c.shadowColor='transparent';
      c.beginPath();c.roundRect(x,y,w,h,w/2);c.clip();Kit.cover(c,photos[0],x,y,w,h);c.restore()}
    let y=photos[0]?H*.325:H*.12;
    y+=Kit.para(c,$('tag').value,W/2,y+W*.02,W*.8,W*.034,{color:ac,max:2,shadow:false})/2+W*.03;
    y+=Kit.para(c,$('title').value||'Your names here',W/2,y+W*.07,W*.84,W*.105,{color:ic,max:3,lh:1.15,shadow:false})/2+W*.07;
    diamond(c,W/2,y+W*.02,W*.34,ac);y+=W*.06;
    const mh=Kit.para(c,$('msg').value,W/2,y+W*.06,W*.78,W*.04,{color:ic,max:4,lh:1.4,shadow:false});y+=mh+W*.06;
    const colw=ev.length>2?W*.4:W*.7,cols=ev.length>2?2:1,rowH=Math.min(H*.12,(H*.78-y)/Math.ceil(Math.max(1,ev.length)/cols));
    ev.forEach((e,i)=>{const cx=cols===2?W*(i%2?.73:.27):W/2,cy=y+Math.floor(i/cols)*rowH+rowH*.1;
      Kit.para(c,(e.name||'Celebration').toUpperCase(),cx,cy+W*.02,colw,W*.036,{color:ac,max:1,shadow:false});
      Kit.para(c,[fmtDate(e.date),e.time].filter(Boolean).join('\n'),cx,cy+W*.075,colw,W*.027,{color:ic,max:2,lh:1.3,shadow:false,font:'Manrope, system-ui, sans-serif'});
      Kit.para(c,e.venue,cx,cy+W*.14,colw,W*.025,{color:ic,max:3,lh:1.3,shadow:false,alpha:.9})});
    y+=Math.ceil(Math.max(1,ev.length)/cols)*rowH;
    const url=mapText();const by=Math.max(y+W*.03,H*.82);
    if(url){const sz=Math.min(W*.2,H-by-W*.07);try{QR.draw(c,url,W*.08,by,sz,'M',2)}catch{}Kit.para(c,'Scan for the location',W*.08+sz/2,by+sz+W*.02,sz*1.4,W*.02,{color:ic,max:1,shadow:false,font:'Manrope, system-ui, sans-serif'})}
    Kit.para(c,$('hosts').value,url?W*.62:W/2,by+W*.05,url?W*.5:W*.8,W*.027,{color:ic,max:3,lh:1.35,shadow:false});
    Kit.para(c,$('rsvp').value,url?W*.62:W/2,by+W*.14,url?W*.5:W*.8,W*.03,{color:ac,max:2,shadow:false,font:'Manrope, system-ui, sans-serif'});
    Kit.border(c,W,H,$('border').value,$('bcol').value);
  }
  $('png').onclick=async()=>{await Kit.fonts($('title').value+' '+$('msg').value);const cv=document.createElement('canvas');cv.width=1080;cv.height=1920;card(cv.getContext('2d'),1080,1920);
    cv.toBlob(b=>{const a=document.createElement('a');a.href=URL.createObjectURL(b);a.download=(Kit.clean($('name').value||$('title').value)||'invitation')+' card.png';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),6e4)},'image/png');
    say('Invitation card saved to your downloads.')};

  // ---------- inputs
  function thumbs(){
    const host=$('thumbs');host.replaceChildren(...photos.map((p,i)=>{const d=document.createElement('div');d.style.cssText='position:relative';
      const c=document.createElement('canvas');c.width=c.height=120;c.style.cssText='width:60px;height:60px;border-radius:6px;object-fit:cover';Kit.cover(c.getContext('2d'),p,0,0,120,120);
      const x=document.createElement('button');x.type='button';x.textContent='×';x.title='Remove';x.style.cssText='position:absolute;top:-6px;right:-6px;min-height:22px;width:22px;padding:0;border-radius:11px';
      x.onclick=()=>{photos.splice(i,1)[0].close();thumbs();pl.reset()};d.append(c,x);return d}));
  }
  async function addPhotos(files){
    const fs=Kit.sortNames(files);say('Loading photos…');
    for(const f of fs){if(photos.length>=8)break;try{photos.push(await Kit.bound(f,2200))}catch{say('Could not open '+f.name+'.')}}
    thumbs();pl.reset();say(photos.length+' photo'+(photos.length===1?'':'s')+' added.');
  }
  $('files').onclick=()=>{$('files').value=''};$('files').onchange=()=>addPhotos([...$('files').files]);Kit.drop(addPhotos);
  $('logo').onclick=e=>{e.target.value=''};
  $('logo').onchange=async e=>{const f=e.target.files[0];if(!f)return;try{logo?.close();logo=await Kit.bound(f,1200);e.target.closest('.file').querySelector('small').textContent=f.name}catch{say('Could not open that logo.')}pl.show()};

  function evRows(){
    const host=$('events');host.replaceChildren();
    events.forEach((e,i)=>{
      const d=document.createElement('div');d.className='evrow';
      const head=document.createElement('div');head.className='head';const tt=document.createElement('span');tt.textContent='Event '+(i+1);
      const rm=document.createElement('button');rm.type='button';rm.textContent='×';rm.title='Remove this event';
      rm.onclick=()=>{events.splice(i,1);if(!events.length)events.push({name:'',date:'',time:'',venue:''});evRows();pl.reset()};head.append(tt,rm);d.append(head);
      const mk=(label,key,type,ph)=>{const l=document.createElement('label');l.append(label);let i;
        if(type==='area'){i=document.createElement('textarea');i.rows=2}else{i=document.createElement('input');i.type=type||'text'}
        i.value=e[key];if(ph)i.placeholder=ph;i.maxLength=key==='venue'?160:60;
        i.oninput=()=>{e[key]=i.value;pl.show()};l.append(i);return l};
      d.append(mk('Event name','name','text','Muhurtham'),mk('Date','date','date'),mk('Time','time','text','10:30 AM to 12:00 PM'),mk('Venue','venue','area','Hall name, street, city'));
      host.append(d);
    });
    $('addev').hidden=events.length>=MAXEV;
  }
  $('addev').onclick=()=>{if(events.length<MAXEV){events.push({name:'',date:'',time:'',venue:''});evRows();pl.reset()}};
  function applyTpl(k){const t=TPL[k];$('tag').value=t.tag;$('msg').value=t.msg;
    t.ev.forEach((n,i)=>{if(!events[i])events[i]={name:'',date:'',time:'',venue:''};if(!events[i].name)events[i].name=n});
    $('theme').value=t.theme;$('border').value=t.border;$('bcol').value=t.col;$('music').value=t.music;$('music').onchange();evRows();pl.reset()}
  $('kind').onchange=()=>applyTpl($('kind').value);

  const pl=Kit.player({canvas:$('view'),sizes:{normal:[540,960],full:[1080,1920]},seek:$('seek'),clock:$('clock'),play:$('play'),fs:$('fs'),box:$('player'),
    total:()=>plan().total,draw,music,poster:1.8});
  for(const id of ['title','tag','msg','hosts','maplink','rsvp','theme','border','bcol','spark','qrcard','credit','sabove','sname','sline','sinfo'])
    for(const ev of ['input','change'])$(id).addEventListener(ev,()=>pl.show());
  for(const id of ['pdur','edur','qrcard','credit','maplink','rsvp','msg','hosts'])$(id).addEventListener('change',()=>pl.reset());

  Kit.exporter({renderBtn:$('render'),name:$('name'),quality:$('q'),
    getSpec(){pl.pause();if(!$('title').value.trim())throw Error('Type the names or title first (Details tab).');
      const t=mapText();if(t)try{QR.make(t)}catch{throw Error('The map link is too long for a QR code. Use a shorter link.')}
      return {total:()=>plan().total,draw,music,name:$('title').value||'Invite',text:[$('title').value,$('tag').value,$('msg').value,$('hosts').value,$('rsvp').value,...events.flatMap(e=>[e.name,e.venue,e.time]),...Object.values(brand())].join(' '),after:()=>pl.show()}}});

  // opened from Studio Manager
  const h=Kit.handoff('invite');
  if(h){$('title').value=h.title||h.name||'';events[0]={name:h.event||'',date:h.date||'',time:'',venue:h.venue||''};$('name').value=[h.name,h.event,'Invite'].filter(Boolean).join(' ');say('Opened for '+(h.name||'client')+'. Add the photos to begin.')}

  applyTplDefaults();
  function applyTplDefaults(){ // start from the wedding template, keeping anything already filled in
    const t=TPL.wedding;$('tag').value=t.tag;$('msg').value=t.msg;
    if(!events[0].name&&!events[0].date&&!events[0].venue){t.ev.forEach((n,i)=>events[i]={name:n,date:'',time:'',venue:''})}
    else if(!events[0].name)events[0].name='Wedding';
    $('theme').value=t.theme;$('border').value=t.border;$('bcol').value=t.col;
  }
  evRows();pl.reset();
  Kit.fonts('').then(()=>pl.show());
})();
