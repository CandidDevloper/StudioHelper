// Shared helpers for the newer tools (Before / After, E-invite): music, preview player, MP4 export.
// Everything runs on this device. Needs music.js, beats.js and mp4-muxer.js to be loaded first.
const Kit=(()=>{
  const $=id=>document.getElementById(id);
  const clip=(v,a=0,b=1)=>Math.min(b,Math.max(a,v));
  const ease=x=>x<.5?4*x*x*x:1-Math.pow(-2*x+2,3)/2;
  const mix=(a,b,p)=>a+(b-a)*p;
  const fmt=s=>Math.floor(s/60)+':'+String(Math.floor(s%60)).padStart(2,'0');
  const seconds=v=>{const p=String(v).trim().split(':').map(Number);return p.some(isNaN)?0:p.reduce((n,x)=>n*60+x,0)};
  const say=t=>{const e=$('status');if(e)e.textContent=t};
  const wait=ms=>new Promise(r=>setTimeout(r,ms));
  const clean=s=>String(s||'').replace(/[\\/:*?"<>|#&']/g,'').trim();

  function layout(){const q=matchMedia('(max-width: 860px)'),f=()=>document.body.classList.toggle('mobile',q.matches);q.addEventListener('change',f);f()}

  // image that is never larger than max pixels on its long side
  async function bound(f,max){const b=await Photo.bitmap(f),k=Math.min(1,max/Math.max(b.width,b.height));if(k===1)return b;
    const o=await createImageBitmap(b,{resizeWidth:Math.round(b.width*k),resizeHeight:Math.round(b.height*k),resizeQuality:'high'});b.close();return o}

  function tabs(first){
    const show=name=>{for(const b of document.querySelectorAll('[data-tab]'))b.setAttribute('aria-selected',b.dataset.tab===name);
      for(const p of document.querySelectorAll('[data-panel]'))p.hidden=p.dataset.panel!==name};
    for(const b of document.querySelectorAll('[data-tab]'))b.onclick=()=>show(b.dataset.tab);
    show(first);
  }
  // the studio lines are shared with the Album and Reel makers (same browser storage)
  const BRAND=['sabove','sname','sline','sinfo'];
  function brandInit(){for(const id of BRAND){const el=$(id);if(!el)continue;try{el.value=localStorage.getItem(id)||''}catch{}
    el.addEventListener('change',()=>{try{localStorage.setItem(id,el.value)}catch{}})}}
  const brand=()=>Object.fromEntries(BRAND.map(id=>[id,($(id)?.value||'').trim()]));
  // client chosen in Studio Manager, valid for six hours
  function handoff(tool){try{const h=JSON.parse(localStorage.getItem('handoff-v1')||'null');
    if(h&&h.tool===tool&&Date.now()-h.ts<216e5){localStorage.removeItem('handoff-v1');return h.client||{}}}catch{}return null}
  const fonts=text=>Promise.all([document.fonts.load('40px Marcellus',(text||'')+' ₹āē'),document.fonts.load('16px Manrope')]).catch(()=>{});

  // ---------- drawing helpers
  function cover(c,img,x,y,w,h){const k=Math.max(w/img.width,h/img.height),iw=w/k,ih=h/k;c.drawImage(img,(img.width-iw)/2,(img.height-ih)/2,iw,ih,x,y,w,h)}
  const softCache=new WeakMap();
  function soft(img){let o=softCache.get(img);if(o)return o;
    const cv=(src,w,h,f)=>{const n=document.createElement('canvas');n.width=w;n.height=h;const g=n.getContext('2d'),k=Math.max(w/src.width,h/src.height)*1.08;g.filter=f;g.drawImage(src,(w-src.width*k)/2,(h-src.height*k)/2,src.width*k,src.height*k);return n};
    o=cv(cv(img,72,128,'none'),360,640,'blur(10px) brightness(.55) saturate(1.3)');softCache.set(img,o);return o}
  function lines(c,text,maxW){const out=[];for(const para of String(text||'').split('\n')){let cur='';
    for(const w of para.split(/\s+/).filter(Boolean)){const t=cur?cur+' '+w:w;if(c.measureText(t).width>maxW&&cur){out.push(cur);cur=w}else cur=t}
    out.push(cur)}return out.filter((l,i,a)=>l||a.length===1)}
  // writes centred text, shrinking the type until it fits max lines; returns the height used
  function para(c,text,x,y,maxW,size,{font='Marcellus, Georgia, serif',color='#fbf3df',max=3,lh=1.3,alpha=1,min=.5,shadow=true}={}){
    if(!String(text||'').trim())return 0;
    let s=size,ls;for(;;){c.font=s+'px '+font;ls=lines(c,text,maxW);if(ls.length<=max||s<=size*min)break;s*=.92}
    c.save();c.globalAlpha=Math.max(0,alpha);c.textAlign='center';c.textBaseline='middle';c.fillStyle=color;
    if(shadow){c.shadowColor='rgba(0,0,0,.55)';c.shadowBlur=s*.25}
    ls.forEach((l,i)=>c.fillText(l,x,y+(i-(ls.length-1)/2)*s*lh,maxW));c.restore();return ls.length*s*lh}
  function pill(c,text,x,y,size,fill,ink,alpha=1){c.save();c.globalAlpha=Math.max(0,alpha);c.font='800 '+size+'px Manrope, system-ui, sans-serif';
    const w=c.measureText(text).width+size*1.6,h=size*1.9;c.fillStyle=fill;c.beginPath();c.roundRect(x,y,w,h,h/2);c.fill();
    c.fillStyle=ink;c.textBaseline='middle';c.textAlign='left';c.fillText(text,x+size*.8,y+h/2+size*.04);c.restore();return w}
  function sparkles(c,W,H,time){for(let i=0;i<45;i++){const x=((i*397.3)%1000/1000+.02*Math.sin(time*.5+i))*W,y=(1-((i*211.7)%1000/1000+time*(.012+(i%5)*.004))%1)*H,r=W*(.0012+(i%4)*.0007);
    c.fillStyle=`rgba(255,222,140,${.25+.55*Math.abs(Math.sin(time*1.7+i))})`;c.beginPath();c.arc(x,y,r,0,7);c.fill()}}
  // decorative borders (same designs as the Album maker)
  function border(c,W,H,style,col){
    if(style==='none')return;const m=W*.02,u=W*.01;
    c.save();c.strokeStyle=c.fillStyle=col;c.lineWidth=W*.0028;c.shadowColor='rgba(0,0,0,.45)';c.shadowBlur=W*.004;
    const box=d=>c.strokeRect(d,d,W-2*d,H-2*d);
    const corners=fn=>{for(const [x,y,sx,sy] of [[m,m,1,1],[W-m,m,-1,1],[m,H-m,1,-1],[W-m,H-m,-1,-1]]){c.save();c.translate(x,y);c.scale(sx,sy);fn();c.restore()}};
    const dot=(x,y,r)=>{c.beginPath();c.arc(x,y,r,0,7);c.fill()};
    if(style==='double'){box(m);box(m+u*.8)}
    if(style==='frame'){c.lineWidth=u*1.3;box(u*.9);c.lineWidth=W*.0022;box(u*2.2)}
    if(style==='corners'){box(m);corners(()=>{for(const k of [1,.65]){c.beginPath();c.moveTo(u*.7,u*9*k);c.bezierCurveTo(u*.7,u*3*k,u*3*k,u*.7,u*9*k,u*.7);c.stroke()}
      c.beginPath();c.arc(u*3.2,u*3.2,u*1.1,0,7);c.stroke();dot(u*3.2,u*3.2,u*.45);dot(u*9.6,u*.7,u*.3);dot(u*.7,u*9.6,u*.3)})}
    if(style==='pearls'){const step=u*1.5;for(let x=m;x<=W-m;x+=step){dot(x,m,u*.34);dot(x,H-m,u*.34)}for(let y=m+step;y<H-m;y+=step){dot(m,y,u*.34);dot(W-m,y,u*.34)}}
    if(style==='deco'){box(m);corners(()=>{for(const k of [2,3.5,5])c.strokeRect(u*.6,u*.6,u*k,u*k);
      c.beginPath();for(const [x,y] of [[10,2],[9,9],[2,10]]){c.moveTo(u*.6,u*.6);c.lineTo(u*x,u*y)}c.stroke()})}
    if(style==='vine'){box(m*.7);corners(()=>{for(const flip of [0,1]){c.save();if(flip){c.rotate(Math.PI/2);c.scale(1,-1)}
      c.beginPath();c.moveTo(0,u*.8);c.bezierCurveTo(u*4,u*3,u*8,0,u*14,u*1.2);c.stroke();
      for(let i=1;i<8;i++){c.beginPath();c.ellipse(u*i*1.7,u*(1.5+(i%2?.9:-.4)),u*.8,u*.3,i%2?.6:-.6,0,7);c.fill()}c.restore()}
      for(let p=0;p<6;p++)dot(u*1.8+Math.cos(p*1.05)*u,u*1.8+Math.sin(p*1.05)*u,u*.55)})}
    c.restore();
  }

  // ---------- music
  function music({select,file,from,beat}){
    let actx=null,song=null,own=null,node=null,token=0;const made={};
    const m={change(){}};
    const audio=()=>actx||(actx=new AudioContext({sampleRate:48000}));
    const hint=()=>MOODS[select.value]?.bpm;
    const raw=()=>{if(!song)return[0,0];const d=song.duration;return[clip(seconds(from.value),0,Math.max(0,d-1)),d]};
    const info=()=>{if(!song)return null;const [a,b]=raw();return Beat.info(song,a,b,hint())};
    const to48=async b=>{if(b.sampleRate===48000)return b;const o=new OfflineAudioContext(b.numberOfChannels,Math.ceil(b.duration*48000),48000),n=o.createBufferSource();n.buffer=b;n.connect(o.destination);n.start();return o.startRendering()};
    Object.assign(m,{
      get song(){return song},
      info,
      sync:()=>!!(beat&&beat.checked&&info()),
      cue(){const [a,b]=raw();if(m.sync()){const i=info();return[Math.min(a+i.phase,b-1),b]}return[a,b]},
      stop(){if(node){try{node.stop()}catch{}node=null}},
      start(t){m.stop();if(!song)return;const [a,b]=m.cue();if(b<=a)return;node=audio().createBufferSource();node.buffer=song;node.loop=true;node.loopStart=a;node.loopEnd=b;node.connect(actx.destination);actx.resume();node.start(0,a+t%(b-a))},
      async ensure(){const v=select.value;if(MOODS[v]&&!song)await load(v)},
    });
    async function load(v){const my=++token;say('Preparing music…');
      try{const b=await(made[v]||(made[v]=compose(MOODS[v])));if(my!==token||select.value!==v)return;song=b;say('Music ready.');m.change()}
      catch{delete made[v];say('Could not create the built-in music. Choose your own song.')}}
    select.onchange=()=>{from.value='';m.stop();const v=select.value;++token;
      if(MOODS[v]){song=null;load(v)}
      else if(v==='own'){song=own;if(!own)file.click();else m.change()}
      else{song=null;m.change()}};
    file.onclick=()=>{file.value=''};
    file.onchange=async()=>{const f=file.files[0];if(!f)return;const my=++token;
      const mp3=f.type==='audio/mpeg'||/\.mp3$/i.test(f.name),big=f.size>12e6;
      m.stop();song=own=null;select.value='own';from.value='';
      if(!mp3&&f.size>60e6){say('That song file is too big. Use an MP3 or a shorter song.');return}
      say('Loading your song…');
      try{const b=await to48(await audio().decodeAudioData(await(mp3&&big?f.slice(0,12e6):f).arrayBuffer()));
        if(my!==token)return;own=song=b;say(`Song ready (${fmt(b.duration)}).`);m.change()}
      catch{if(my===token)say('Could not open that song. Try a shorter MP3.')}};
    return m;
  }

  // ---------- preview player. sizes: {normal:[w,h], full:[w,h]}
  function player({canvas,sizes,seek,clock,play,fs,box,total,draw,music,poster=0}){
    const c=canvas.getContext('2d');let t=0,playing=false,last=0;
    function show(){const [w,h]=document.fullscreenElement===box?sizes.full:sizes.normal;if(canvas.width!==w){canvas.width=w;canvas.height=h}
      const n=total();seek.max=n;t=Math.min(t,n);seek.value=t;clock.textContent=fmt(t)+' / '+fmt(n);draw(c,canvas.width,canvas.height,t||(playing?0:Math.min(poster,n)),'preview')}
    function tick(now){if(!playing)return;t+=(now-last)/1000;last=now;
      if(t>=total()){t=total();playing=false;music.stop();play.textContent='Play'}show();if(playing)requestAnimationFrame(tick)}
    const api={show,
      get t(){return t},get playing(){return playing},
      reset(){t=0;show();if(playing)music.start(t)},
      pause(){playing=false;music.stop();play.textContent='Play'},
      restartAudio(){if(playing)music.start(t)}};
    play.onclick=()=>{playing=!playing;play.textContent=playing?'Pause':'Play';
      if(playing){if(t>=total())t=0;last=performance.now();requestAnimationFrame(tick);music.ensure().then(()=>{if(playing)music.start(t)})}else music.stop()};
    seek.oninput=()=>{t=+seek.value;show();if(playing)music.start(t)};
    fs.onclick=()=>{document.fullscreenElement?document.exitFullscreen():box.requestFullscreen&&box.requestFullscreen()};
    document.addEventListener('fullscreenchange',show);
    document.addEventListener('keydown',e=>{if(e.target.matches('input,select,button,textarea'))return;if(e.code==='Space'){e.preventDefault();play.click()}});
    music.change=()=>{show();api.restartAudio()};
    return api;
  }

  // ---------- MP4 export. draw(c,W,H,seconds,'render'). ctl.stop = true cancels. Returns {file,opus} or null.
  async function render({W,H,fps=30,total,draw,music,bitrate,name,ctl,progress}){
    if(!window.VideoEncoder||!window.Mp4Muxer)throw Error('Rendering needs a recent version of Chrome or Edge.');
    const big=Math.max(W,H),config={codec:big>2000?'avc1.640033':big<1300?'avc1.64001f':'avc1.640028',width:W,height:H,bitrate,framerate:fps};
    if(!(await VideoEncoder.isConfigSupported(config)).supported)throw Error('This computer cannot encode this quality. Try 720p.');
    await music.ensure();const song=music.song;
    if(typeof total==='function')total=total(); // measured now, because beat timing needs the loaded music
    let ac=null;
    if(song){for(const [codec,n] of [['mp4a.40.2','aac'],['opus','opus']]){const cfg={codec,sampleRate:48000,numberOfChannels:2,bitrate:192000};
      if(window.AudioEncoder&&(await AudioEncoder.isConfigSupported(cfg)).supported){ac={cfg,name:n};break}}
      if(!ac)throw Error('This browser cannot add the song. Use Chrome or Edge.')}
    const target=new Mp4Muxer.ArrayBufferTarget(),
      mux=new Mp4Muxer.Muxer({target,...(ac&&{audio:{codec:ac.name,sampleRate:48000,numberOfChannels:2}}),video:{codec:'avc',width:W,height:H},fastStart:'in-memory'});
    let fail=null,lock=null,aenc=null;
    const enc=new VideoEncoder({output:(c,m)=>mux.addVideoChunk(c,m),error:e=>fail=e});enc.configure(config);
    navigator.wakeLock?.request('screen').then(l=>lock=l).catch(()=>{});
    try{
      const o=document.createElement('canvas');o.width=W;o.height=H;const c=o.getContext('2d');c.imageSmoothingQuality='high';
      const frames=Math.ceil(total*fps),began=Date.now();
      for(let i=0;i<frames&&!ctl.stop;i++){
        if(fail)throw fail;
        draw(c,W,H,i/fps,'render');
        const f=new VideoFrame(o,{timestamp:Math.round(i*1e6/fps),duration:Math.round(1e6/fps)});
        enc.encode(f,{keyFrame:i%60===0});f.close();
        while(enc.encodeQueueSize>4&&!fail)await wait(4);
        if(i%10===0){progress(i/frames,i?Math.ceil((Date.now()-began)/i*(frames-i)/60000):null,o);await wait(0)}
      }
      if(ctl.stop)return null;
      await enc.flush();if(fail)throw fail;
      if(ac){
        aenc=new AudioEncoder({output:(c,m)=>mux.addAudioChunk(c,m),error:e=>fail=e});aenc.configure(ac.cfg);
        const [from,to]=music.cue(),first=Math.floor(from*48000),span=Math.max(1,Math.min(song.length,Math.floor(to*48000))-first),
          len=Math.floor(total*48000),n=4800,fade=Math.min(144000,Math.floor(len*.15)),src=[0,1].map(i=>song.getChannelData(Math.min(i,song.numberOfChannels-1)));
        for(let at=0;at<len&&!ctl.stop;at+=n){
          const m=Math.min(n,len-at),d=new Float32Array(m*2);
          for(let ch=0;ch<2;ch++)for(let j=0;j<m;j++)d[ch*m+j]=src[ch][first+(at+j)%span]*Math.min(1,(len-at-j)/fade,from?(at+j)/14400:1);
          const ad=new AudioData({format:'f32-planar',sampleRate:48000,numberOfFrames:m,numberOfChannels:2,timestamp:Math.round(at/48000*1e6),data:d});
          aenc.encode(ad);ad.close();
          while(aenc.encodeQueueSize>10&&!fail)await wait(4);
        }
        if(ctl.stop)return null;
        await aenc.flush();if(fail)throw fail;
      }
      mux.finalize();
      return {file:new File([target.buffer],clean(name||'video')+'.mp4',{type:'video/mp4'}),opus:!!(ac&&ac.name==='opus')};
    }finally{
      if(enc.state!=='closed')enc.close();if(aenc&&aenc.state!=='closed')aenc.close();lock?.release();
    }
  }

  // wires the usual Render / Cancel / Save / Share controls of a page
  function exporter({renderBtn,getSpec,name,quality,busyEls=[]}){
    let video=null;const ctl={stop:false};
    $('cancel').onclick=()=>{ctl.stop=true};
    $('share').onclick=()=>navigator.share({files:[video]}).catch(e=>{if(e.name!=='AbortError')say('This phone cannot share a file this large. Use Save video.')});
    renderBtn.onclick=async()=>{
      let spec;try{spec=getSpec()}catch(e){say(e.message);return}
      const Q=+quality.value,W=Q,H=Math.round(Q*16/9);ctl.stop=false;
      const lock=[...document.querySelectorAll('input,select,button.primary,#play')];lock.forEach(e=>e.disabled=true);
      $('cancel').hidden=false;$('save').hidden=$('share').hidden=true;$('progress').hidden=false;$('bar').style.width='0';
      const preview=$('view').getContext('2d');
      try{
        await fonts(spec.text);
        const r=await render({W,H,total:spec.total,draw:spec.draw,music:spec.music,bitrate:Q>=1080?12e6:6e6,name:name.value||spec.name||'video',ctl,
          progress:(p,eta,o)=>{$('bar').style.width=p*100+'%';say(`Rendering ${Math.floor(p*100)}%`+(eta?`, about ${eta} min left`:'')+'. Keep this screen open.');preview.drawImage(o,0,0,$('view').width,$('view').height)}});
        if(!r)say('Render cancelled.');
        else{video=r.file;const a=$('save');URL.revokeObjectURL(a.href);a.href=URL.createObjectURL(video);a.download=video.name;a.hidden=false;
          $('share').hidden=!navigator.canShare?.({files:[video]});
          say(`Video ready (${Math.max(1,Math.round(video.size/1e6))} MB). Select Save video.`+(r.opus?' Note: the song was saved as Opus, which some phones and WhatsApp cannot play. Use Chrome or Edge on Windows or Mac for the most compatible file.':''))}
      }catch(e){say('Render failed: '+e.message)}
      lock.forEach(e=>e.disabled=false);$('cancel').hidden=true;$('progress').hidden=true;spec.after&&spec.after();
    };
  }

  // drag and drop of image files anywhere on the page
  function drop(cb){for(const t of ['dragover','drop'])addEventListener(t,e=>e.preventDefault());
    addEventListener('drop',async e=>{const f=await Photo.filter(e.dataTransfer.files);if(f.length)cb(f)})}
  const sortNames=fs=>[...fs].sort((a,b)=>a.name.localeCompare(b.name,undefined,{numeric:true}));

  return {layout,$,clip,ease,mix,fmt,seconds,say,wait,clean,bound,tabs,brandInit,brand,handoff,fonts,cover,soft,lines,para,pill,sparkles,border,music,player,render,exporter,drop,sortNames};
})();
