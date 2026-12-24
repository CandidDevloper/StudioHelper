// 9:16 photo reel, event templates, project save and reopen
const clip=(v,a=0,b=1)=>Math.min(b,Math.max(a,v));
const albumDraw=draw,albumBuild=buildTimeline;
const num=(id,d,a,b)=>clip(+$(id).value||d,a,b);
// beat sync: photo changes are snapped to whole beats of the song
const syncOn=()=>!!($('beatsync')&&$('beatsync').checked&&song&&reel());
const beatInfo=(a,b)=>song?Beat.info(song,a,b,MOODS[$('music').value]?.bpm):null;
const rawCue=()=>{const d=song.duration,a=Math.min(Math.max(0,seconds($('sfrom').value)),Math.max(0,d-1));let b=seconds($('sto').value);if(!b||b>d||b<a+1)b=d;return[a,b]};
self.cueHook=([a,b])=>{if(!syncOn())return[a,b];const i=beatInfo(a,b);return i?[Math.min(a+i.phase,b-1),b]:[a,b]};
self.tlExtra=()=>syncOn()?'b'+song.length+$('sfrom').value+$('sto').value:'';
const beatSlot=x=>{if(!syncOn())return x;const [a,b]=rawCue(),i=beatInfo(a,b);return i?Math.max(i.period,Math.round(x/i.period)*i.period):x};
buildTimeline=function(){
  if(!reel())return albumBuild();
  const T=num('turn',1.8,.8,5),H=num('hold',3,1,20),L=sheets.map((s,i)=>({type:'photo',d:beatSlot(T+H),i}));
  if(L.length&&(studio||['sabove','sname','sline','sinfo'].some(id=>$(id).value.trim())))L.push({type:'studio',d:6,i:sheets.length-1});
  return L;
};
// soft background, made once per photo (works without canvas filter support too)
const blurred=new WeakMap();
function soft(s){let o=blurred.get(s.small);if(o)return o;
  const cover=(src,w,h,f)=>{const n=document.createElement('canvas');n.width=w;n.height=h;const g=n.getContext('2d'),k=Math.max(w/src.width,h/src.height)*1.08;g.filter=f;g.drawImage(src,(w-src.width*k)/2,(h-src.height*k)/2,src.width*k,src.height*k);return n};
  o=cover(cover(s.small,72,128,'none'),360,640,'blur(10px) brightness(.55) saturate(1.3)');blurred.set(s.small,o);return o}
const decorated=()=>$('bg').value!=='photo'&&!(+$('bg').value===OWN&&!own);
function back(c,i,u,W,H){const z=Math.max(1,(decorated()?1.03:1.1)-.005*u);c.drawImage(decorated()?backdrop(W,H):soft(sheets[i]),W*(1-z)/2,H*(1-z)/2,W*z,H*z)}
// photos close to 9:16 fill the screen; other shapes are shown whole, always on the same centre line
function front(c,i,u,W,H,frame){
  const m=sheets[i].img,r=(m.width/m.height)/(W/H),deco=decorated(),fill=!deco&&!frame&&Math.min(r,1/r)>=.8;
  const k=fill?Math.max(W/m.width,H/m.height):Math.min(W*(deco?.8:frame?.84:.92)/m.width,H*(deco?.62:frame?.68:.8)/m.height),w=m.width*k,h=m.height*k,z=1+.006*u;
  c.save();c.translate(W/2,H*(deco?.52:.5));c.scale(z,z);if(!fill){c.shadowColor='rgba(0,0,0,.55)';c.shadowBlur=W*.05;c.shadowOffsetY=W*.015}
  if(frame){const b=W*.022;c.fillStyle='#fffaf0';c.fillRect(-w/2-b,-h/2-b,w+2*b,h+4*b);c.shadowColor='transparent'}
  if(deco&&!frame){const b=W*.014;c.fillStyle='#d9ad4a';c.fillRect(-w/2-b,-h/2-b,w+2*b,h+2*b);c.shadowColor='transparent';c.fillStyle='#fff3c4';c.fillRect(-w/2-b*.45,-h/2-b*.45,w+b*.9,h+b*.9)}
  c.drawImage(m,-w/2,-h/2,w,h);c.restore()}
const layers=[0,1].map(()=>document.createElement('canvas'));
function scene(n,i,u,W,H){const o=layers[n];if(o.width!==W||o.height!==H){o.width=W;o.height=H}
  const g=o.getContext('2d');g.imageSmoothingQuality='high';back(g,i,u,W,H);front(g,i,u,W,H);return o}
const gold='#f0d9a6';
const FX={
  ...Utsav.transitions,
  fade(c,A,B,p,W,H){c.drawImage(A,0,0);c.save();c.globalAlpha=ease(p);c.drawImage(B,0,0);c.restore()},
  shutter(c,A,B,p,W,H){c.drawImage(A,0,0);const w=W/9;
    for(let n=0;n<9;n++){const e=ease(clip(p*1.7-n*.085)),y=(n%2?1:-1)*(1-e)*H;
      c.drawImage(B,n*w,0,w,H,n*w,y,w+1,H);if(e>0&&e<1){c.fillStyle=gold;c.fillRect(n*w,y,W*.004,H)}}},
  tiles(c,A,B,p,W,H){c.fillStyle='#07070c';c.fillRect(0,0,W,H);const w=W/4,h=H/7;
    for(let x=0;x<4;x++)for(let y=0;y<7;y++){const e=ease(clip((p-(x+y)/18)*2)),s=Math.abs(Math.cos(e*Math.PI)),dx=x*w+w*(1-s)/2;
      c.drawImage(e<.5?A:B,x*w,y*h,w,h,dx,y*h,w*s+1,h+1);c.fillStyle=`rgba(0,0,0,${(1-s)*.6})`;c.fillRect(dx,y*h,w*s+1,h+1)}},
  whip(c,A,B,p,W,H){const out=p<.5,q=out?p*2:(1-p)*2,a=q*q*q;
    for(let n=0;n<6;n++){c.save();c.globalAlpha=n?.22*q:1;c.translate(W/2,H/2);c.rotate((out?1:-1)*(a*.45+n*a*.04));
      const z=1+a*1.6+n*a*.12;c.scale(z,z);c.drawImage(out?A:B,-W/2,-H/2);c.restore()}
    c.fillStyle=`rgba(255,244,214,${clip(1-Math.abs(p-.5)*7)})`;c.fillRect(0,0,W,H)},
  diamond(c,A,B,p,W,H){c.drawImage(A,0,0);const r=ease(p)*(W+H)*.52;
    const path=()=>{c.beginPath();c.moveTo(W/2,H/2-r);c.lineTo(W/2+r,H/2);c.lineTo(W/2,H/2+r);c.lineTo(W/2-r,H/2);c.closePath()};
    c.save();path();c.clip();c.drawImage(B,0,0);c.restore();
    c.save();c.strokeStyle=c.shadowColor=gold;c.shadowBlur=W*.05;c.lineWidth=W*.012*(1-p);if(p>0&&p<1){path();c.stroke()}c.restore()}
};
function prints(c,i,u,prev,p,W,H){
  const tilt=n=>(n%2?1:-1)*.035,put=(n,v,y,z,r)=>{c.save();c.translate(W/2,H/2+y);c.rotate(r);c.scale(z,z);c.translate(-W/2,-H/2);front(c,n,v,W,H,true);c.restore()};
  back(c,i,u,W,H);
  if(p<1&&prev>=0){c.save();c.globalAlpha=1-p;back(c,prev,u,W,H);c.restore();put(prev,prev?8:0,0,1-.06*p,tilt(prev))}
  const e=1-Math.pow(1-p,3);put(i,u,-(1-e)*H,1+(1-e)*.5,tilt(i)+(1-e)*.6);
}
function reelDraw(c,W,H,time){
  c.fillStyle='#000';c.fillRect(0,0,W,H);const L=timeline();if(!L.length)return;
  let s=L[0],q=time;for(const g of L){s=g;if(q<=g.d)break;q-=g.d}
  const T=num('turn',1.8,.8,5),style=$('style').value;
  if(s.type==='studio'){back(c,s.i,q,W,H);endPage(c,W,H,q,(H-W*1.3)/2,W*1.3,true)}
  else{const p=clip(q/T),j=s.i-1;
    if(style==='prints')prints(c,s.i,q,j,p,W,H);
    else if(j>=0&&p<1)(FX[style]||FX.fade)(c,scene(0,j,s.d+q,W,H),scene(1,s.i,q,W,H),p,W,H);
    else{back(c,s.i,q,W,H);front(c,s.i,q,W,H)}}
  if($('spark').checked)sparkles(c,W,H,time);
  if(time<3.2&&$('title').value.trim()){const a=clip(Math.min((time-.3)/.8,(3.2-time)*2));
    const g=c.createLinearGradient(0,H*.62,0,H);g.addColorStop(0,'rgba(0,0,0,0)');g.addColorStop(1,`rgba(0,0,0,${.75*a})`);c.fillStyle=g;c.fillRect(0,H*.62,W,H*.38);
    heading(c,$('title').value,W/2,H*.84,W*.075,W*.84,a)}
  const dark=Math.max(1-time*2,time-(total()-1),0);if(dark>0){c.fillStyle=`rgba(0,0,0,${clip(dark)})`;c.fillRect(0,0,W,H)}
}
draw=(c,W,H,time)=>reel()?reelDraw(c,W,H,time):albumDraw(c,W,H,time);
sharp=function(){const big=isFull(),a=big?1920:1280,b=big?1080:720;view.canvas.width=reel()?b:a;view.canvas.height=reel()?a:b;show()};
document.onfullscreenchange=sharp;
$('vtype').onchange=()=>{t=0;document.body.classList.toggle('reel',reel());sharp()};
$('style').onchange=()=>{t=0;show()};

// event templates: background, border, border colour, music, reel style, sample title
const EVENTS={wedding:[0,'corners','#d9b56a','piano','fade','Priya weds Arjun'],
  birthday:[4,'pearls','#e3a58f','festive','tiles','Happy 1st Birthday'],
  baby:[6,'vine','#fffaf0','lullaby','prints','Our Little Star'],
  house:[2,'double','#d9b56a','festive','fade','Our New Home'],
  party:[5,'deco','#d5dbe4','festive','whip','Celebration Night'],
  // South Indian ceremonies (backgrounds start after the own-photo slot)
  muhurtham:[UTSAV+0,'none','#d9b56a','festive','doors','Priya weds Arjun'],
  reception:[UTSAV+11,'double','#d9b56a','piano','silk','Wedding Reception'],
  nichayam:[UTSAV+6,'none','#d9b56a','piano','lotus','Nichayathartham'],
  nalangu:[UTSAV+1,'none','#d9b56a','festive','petals','Haldi and Nalangu'],
  valaikappu:[UTSAV+2,'none','#fffaf0','lullaby','jasmine','Valaikappu'],
  grihapravesam:[UTSAV+7,'none','#d9b56a','festive','thoranam','Gruhapravesam'],
  naming:[UTSAV+8,'none','#fffaf0','lullaby','lotus','Naming Ceremony'],
  earpiercing:[UTSAV+10,'none','#d9b56a','festive','petals','Ear Piercing Ceremony'],
  halfsaree:[UTSAV+9,'none','#d9b56a','piano','kolam','Half Saree Function'],
  upanayanam:[UTSAV+3,'double','#d9b56a','piano','thoranam','Upanayanam'],
  sashtiapthapoorthi:[UTSAV+5,'none','#d9b56a','piano','deepam','Sashtiapthapoorthi'],
  temple:[UTSAV+4,'none','#d9b56a','festive','doors','Temple Festival']};
$('event').onchange=()=>{const v=EVENTS[$('event').value];if(!v)return;
  let [bg,br,col,music,style,hint]=v;const grand=bg>=UTSAV;
  if(reel()&&!grand)bg='photo'; // the older reel templates keep the soft photo background
  if(reel()){$('turn').value=grand?1.6:1;$('hold').value=4}$('border').value=br;$('bcol').value=col;$('style').value=style;$('music').value=music;$('title').placeholder=hint;pick(bg);cueClear();chooseMusic(true)};

// project file: 4-byte header length, JSON header, then the original files back to back
const IDS=['beatsync','vtype','layout','sfrom','sto','event','style','bg','border','bcol','music','title','sabove','sname','sline','sinfo','spark','hold','turn','tour','q','name'];
for(const id of ['cover','bgfile','studio'])$(id).addEventListener('change',e=>{if(e.target.files[0])kept[id]=e.target.files[0]});
$('psave').onclick=()=>{if(busy||pending||!sheets.length){$('status').textContent='Add your photos first, then save the project.';return}
  const files=[...sheets.map(s=>['sheet',s.file]),...Object.entries(kept).filter(([k])=>k!=='song'||$('music').value==='own')];
  const head=new Blob([JSON.stringify({v:1,set:{bgv:2,...Object.fromEntries(IDS.filter(id=>$(id)).map(id=>[id,$(id).type==='checkbox'?$(id).checked:$(id).value]))},
    files:files.map(([role,f])=>({role,name:f.name,type:f.type,size:f.size}))})]);
  const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([new Uint32Array([head.size]),head,...files.map(x=>x[1])]));
  a.download=($('name').value.trim()||'project').replace(/[\\/:*?"<>|]/g,'')+'.albumproj';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),60000);
  $('status').textContent='Project saved to your downloads.'};
$('popen').onchange=async e=>{const f=e.target.files[0];if(!f||busy||pending)return;
  try{const n=new Uint32Array(await f.slice(0,4).arrayBuffer())[0];if(!n||n>f.size-4)throw 0;
    const h=JSON.parse(await f.slice(4,4+n).text());if(!h||h.v!==1||!h.set||!Array.isArray(h.files))throw 0;
    const ROLES=['sheet','cover','bgfile','studio','song'];
    let at=4+n;const files=h.files.map(m=>{if(!(m.size>=0)||!ROLES.includes(m.role))throw 0;const file=new File([f.slice(at,at+=m.size)],String(m.name),{type:String(m.type)});return{role:m.role,file}});
    if(at!==f.size)throw 0;
    if(h.set.vtype&&h.set.vtype!==$('vtype').value){$('status').textContent=`This is ${h.set.vtype==='reel'?'a reel':'an album'} project. Open it in ${h.set.vtype==='reel'?'Reel maker':'Album maker'}.`;return}
    cover?.close();own?.close();studio?.close();cover=own=studio=song=own_song=null;coverKey='';for(const k in kept)delete kept[k];
    const apply=()=>{for(const id of IDS)if($(id)&&id in h.set)$(id)[$(id).type==='checkbox'?'checked':'value']=h.set[id]};
    apply();document.body.classList.toggle('reel',reel());
    for(const {role,file} of files)if(role!=='sheet'){kept[role]=file;await $(role).onchange({target:{files:[file]}})}
    await $('files').onchange({target:{files:files.filter(x=>x.role==='sheet').map(x=>x.file)},keep:true});
    apply();if(reel()&&!h.set.bgv)$('bg').value='photo'; // older reel projects never showed a background
    for(const k in kept)named(k,kept[k].name);pick($('bg').value);if(h.set.music!=='own'||own_song)chooseMusic(true);t=0;sharp();
  }catch{$('status').textContent='Could not open that project file.'}};

if(reel())sharp();

$('beatsync')?.addEventListener('change',()=>{t=0;show();sing()});
