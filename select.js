// Photo selection: make one small web page for the client to choose photos on, then bring the choices back
// and copy the matching original photos into a new folder. All of it happens on this computer.
(()=>{
  const $=id=>document.getElementById(id);
  const wait=ms=>new Promise(r=>setTimeout(r,ms));
  const clean=s=>String(s||'').replace(/[\\/:*?"<>|#&']/g,'').replace(/\s+/g,' ').trim();
  const keys={studio:'sname',phone:'wa-phone'};
  for(const [id,k] of Object.entries(keys)){try{$(id).value=localStorage.getItem(k)||''}catch{}$(id).addEventListener('change',()=>{try{localStorage.setItem(k,$(id).value)}catch{}})}

  // tabs
  for(const b of document.querySelectorAll('#tabs button'))b.onclick=()=>{
    for(const x of document.querySelectorAll('#tabs button'))x.classList.toggle('on',x===b);
    $('make').hidden=b.dataset.t!=='make';$('back').hidden=b.dataset.t!=='back'};

  // opened from Studio Manager
  try{const h=JSON.parse(localStorage.getItem('handoff-v1')||'null');
    if(h&&h.tool==='select'&&Date.now()-h.ts<216e5){localStorage.removeItem('handoff-v1');$('name1').value=h.client.name||'';$('event').value=h.client.event||'';}}catch{}

  // ================= 1. make the page
  let files=[],stop=false,outUrl=null,logo='',busy=false;
  const sizeOf=n=>n>=1e9?(n/1e9).toFixed(1)+' GB':Math.max(1,Math.round(n/1e6))+' MB';
  for(const [id,t] of Object.entries(ClientPage.T)){let g=[...$('theme').children].find(x=>x.label===t[0]);if(!g){g=document.createElement('optgroup');g.label=t[0];$('theme').append(g)}g.append(new Option(t[1],id))}
  try{logo=localStorage.getItem('sel-logo')||''}catch{}
  $('logo').onchange=async()=>{const f=$('logo').files[0];if(!f)return;try{logo=draw(await Photo.bitmap(f),400,'image/png');localStorage.setItem('sel-logo',logo)}catch{$('mstatus').textContent='Could not keep that logo for next time.'}preview()};
  function draw(bmp,px,type='image/jpeg',q=.9){const k=Math.min(1,px/Math.max(bmp.width,bmp.height)),c=document.createElement('canvas');c.width=Math.round(bmp.width*k)||1;c.height=Math.round(bmp.height*k)||1;
    const g=c.getContext('2d');g.imageSmoothingQuality='high';g.drawImage(bmp,0,0,c.width,c.height);bmp.close();return c.toDataURL(type,q)}
  const dataUrl=b=>new Promise((ok,no)=>{const r=new FileReader();r.onload=()=>ok(r.result);r.onerror=no;r.readAsDataURL(b)});
  // the large picture: the untouched original where a browser can show it, otherwise a full-size JPEG
  async function large(f,high){const k=await Photo.sniff(f);
    if(!high&&['jpeg','png','webp'].includes(k))return {blob:f.slice(0,f.size,'image/'+k),ext:k==='jpeg'?'jpg':k};
    const url=draw(await Photo.bitmap(f),high?2560:1e6,'image/jpeg',high?.92:.97);return {blob:await (await fetch(url)).blob(),ext:'jpg'}}
  const info=()=>{const t=ClientPage.T[$('theme').value],v=id=>$(id).value.trim();
    const n1=v('name1')||'Your event',n2=v('name2');
    return {id:Date.now().toString(36),theme:$('theme').value,name1:n1,name2:n2,join:t[8],event:v('event'),date:v('date'),studio:v('studio'),logo,
      title:[n2?n1+' '+t[8]+' '+n2:n1,v('event')].filter(Boolean).join(' '),
      phone:v('phone').replace(/\D/g,'').replace(/^0+/,'').replace(/^(\d{10})$/,'91$1'),max:Math.max(1,+$('max').value||40)}};
  async function take(list){
    const arr=await Photo.filter(list),rel=f=>f.webkitRelativePath?f.webkitRelativePath.split('/').slice(1).join('/'):f.name;
    arr.sort((a,b)=>rel(a).localeCompare(rel(b),undefined,{numeric:true}));
    const seen=new Map();for(const f of arr)seen.set(f.name,(seen.get(f.name)||0)+1);
    files=arr.map(f=>({file:f,name:seen.get(f.name)>1?rel(f):f.name}));
    $('count').textContent=files.length?`${files.length} photos chosen (${sizeOf(arr.reduce((n,f)=>n+f.size,0))}).`:'No photos found.';
    $('make-btn').disabled=$('preview-btn').disabled=!files.length;$('done').hidden=true;
    if(!$('name1').value&&arr[0]?.webkitRelativePath)$('name1').value=arr[0].webkitRelativePath.split('/')[0];
  }
  $('files').onclick=()=>{$('files').value=''};$('folder').onclick=()=>{$('folder').value=''};
  $('files').onchange=()=>take($('files').files);$('folder').onchange=()=>take($('folder').files);
  for(const t of ['dragover','drop'])addEventListener(t,e=>e.preventDefault());
  addEventListener('drop',e=>{if($('make').hidden)return;const f=[...e.dataTransfer.files];if(f.length)take(f)});
  async function preview(){if(!files.length||busy)return;$('mstatus').textContent='Making the preview…';
    const items=[];for(const x of files.slice(0,8))try{const t=draw(await Photo.bitmap(x.file),700);items.push({n:x.name,t,f:t})}catch{}
    $('pv').srcdoc=ClientPage.parts({...info(),preview:true,items}).join('');$('pv').hidden=false;
    $('mstatus').textContent='Preview shows the first 8 photos, at reduced quality.'}
  $('preview-btn').onclick=preview;$('theme').onchange=()=>{if(!$('pv').hidden)preview()};
  $('cancel-btn').onclick=()=>{stop=true};
  $('make-btn').onclick=async()=>{
    const mode=$('quality').value;let dir=null;
    if(mode==='folder'){if(!window.showDirectoryPicker){$('mstatus').textContent='Folder mode needs Chrome or Edge on a computer.';return}
      try{const d=await showDirectoryPicker({mode:'readwrite'});dir=await d.getDirectoryHandle((clean(info().title)||'Selection')+' '+Date.now().toString(36),{create:true})}catch{return}}
    const write=async(d,name,data)=>{const w=await (await d.getFileHandle(name,{create:true})).createWritable();await w.write(data);await w.close()};
    busy=true;stop=false;$('make-btn').disabled=true;$('cancel-btn').hidden=false;$('mbar').hidden=false;$('done').hidden=true;
    const items=[],bad=[],list=files.slice(),pack=info();
    try{const photos=dir&&await dir.getDirectoryHandle('photos',{create:true});
      for(let i=0;i<list.length&&!stop;i++){
        $('mstatus').textContent=`Photo ${i+1} of ${list.length}`;$('mbar').firstElementChild.style.width=(i/list.length*100)+'%';
        try{const big=await large(list[i].file,mode==='high'),t=draw(await Photo.bitmap(list[i].file),600);let f;
          if(dir){const n=String(i+1).padStart(4,'0')+'.'+big.ext;await write(photos,n,big.blob);f='photos/'+n}else f=await dataUrl(big.blob);
          items.push({n:list[i].name,t,f})}catch{bad.push(list[i].name)}
        await wait(0)}
      if(stop||!items.length)$('mstatus').textContent=stop?'Cancelled.':'No photo could be processed.';
      else{const out=new Blob(ClientPage.parts({...pack,items}),{type:'text/html'});
        const missed=bad.length?` ${bad.length} could not be processed: ${bad.slice(0,5).join(', ')}.`:'';
        if(dir){await write(dir,'Choose photos.html',out);$('mstatus').textContent=`Saved in folder "${dir.name}". Send the whole folder.`+missed}
        else{const file=new File([out],(clean(pack.title)||'Selection')+' - choose photos.html',{type:'text/html'});
          if(outUrl)URL.revokeObjectURL(outUrl);outUrl=URL.createObjectURL(file);$('dl').href=outUrl;$('dl').download=file.name;$('done').hidden=false;
          $('shr').hidden=!navigator.canShare?.({files:[file]});$('shr').onclick=()=>navigator.share({files:[file]}).catch(()=>{});
          $('dsize').textContent=`File size ${sizeOf(file.size)}.`+(file.size>200e6?' A phone may fail to open a file this large. Use folder mode or High quality.':'');
          $('mstatus').textContent=`Done: ${items.length} photos.`+missed}}
    }catch(e){$('mstatus').textContent='Something went wrong: '+e.message}
    busy=false;$('make-btn').disabled=false;$('cancel-btn').hidden=true;$('mbar').hidden=true;
  };

  // ================= 2. bring the choices back
  let got=null,src=null; // got: {title, items:[{name,note}]}, src: Map of lower-case path -> file handle
  const FS=!!window.showDirectoryPicker;$('nofs').hidden=FS;
  function show(title,items){
    got={title,items};src=null;$('found').hidden=false;$('ftitle').textContent=`${items.length} photo${items.length===1?'':'s'} chosen${title?' for '+title:''}`;
    $('copy').disabled=true;$('srcdir').hidden=!FS;$('cstatus').textContent='';paintList();
  }
  function paintList(){
    $('flist').replaceChildren(...got.items.map((it,i)=>{const d=document.createElement('div');const l=document.createElement('span');l.textContent=`${i+1}. ${it.name}`+(it.note?`  (${it.note})`:'');
      const r=document.createElement('span');if(src){const f=find(it.name);r.textContent=f?'Found':'Not found';r.className=f?'ok':'miss'}d.append(l,r);return d}));
  }
  function parseText(t){
    const lines=String(t).split(/\r?\n/),items=[];let title='';
    for(const ln of lines){const m=ln.match(/^\s*\d+[.)]\s+(.+?)(?:\s+\|\s*(.*))?\s*$/);if(m)items.push({name:m[1].trim(),note:(m[2]||'').trim()});
      const h=ln.match(/^Photo selection:\s*(.*)$/i);if(h)title=h[1].trim()}
    return {title,items};
  }
  function read(text,fromFile){
    try{if(fromFile||/^\s*[{]/.test(text)){const j=JSON.parse(text);if(!j||!Array.isArray(j.items))throw 0;
        show(String(j.title||''),j.items.map(x=>({name:String(x.name||x.n||'').slice(0,300),note:String(x.note||'').slice(0,200)})).filter(x=>x.name));$('bstatus').textContent='';return}}catch{}
    const r=parseText(text);if(!r.items.length){$('bstatus').textContent='No photo names found. Open the selection.json file, or paste the whole message.';return}
    show(r.title,r.items);$('bstatus').textContent='';
  }
  $('selfile').onclick=()=>{$('selfile').value=''};
  $('selfile').onchange=async()=>{const f=$('selfile').files[0];if(f)read(await f.text(),/\.json$/i.test(f.name))};
  $('parse').onclick=()=>read($('paste').value,false);

  const norm=s=>String(s).toLowerCase().replace(/\\/g,'/');
  const base=s=>norm(s).split('/').pop();
  function find(name){if(!src)return null;const n=norm(name);if(src.has(n))return src.get(n);
    if(!n.includes('/'))return src.byBase.get(n)||null;
    for(const [path,h] of src)if(path.endsWith('/'+n))return h; // the chosen folder is one level higher
    return null}
  async function scan(dir,prefix,map,byBase){
    for await(const [name,h] of dir.entries()){
      if(h.kind==='directory')await scan(h,prefix+name+'/',map,byBase);
      else{map.set(norm(prefix+name),h);if(!byBase.has(norm(name)))byBase.set(norm(name),h)}}
  }
  $('srcdir').onclick=async()=>{
    try{const dir=await showDirectoryPicker({mode:'read'});$('cstatus').textContent='Looking through the folder…';
      const map=new Map(),byBase=new Map();await scan(dir,'',map,byBase);map.byBase=byBase;src=map;paintList();
      const n=got.items.filter(i=>find(i.name)).length;$('copy').disabled=!n;
      $('cstatus').textContent=`${n} of ${got.items.length} photos found in "${dir.name}".`+(n<got.items.length?' The ones marked Not found are in a different folder, or were renamed.':'')}
    catch(e){if(e.name!=='AbortError')$('cstatus').textContent='Could not open that folder: '+e.message}
  };
  $('copy').onclick=async()=>{
    try{const dest=await showDirectoryPicker({mode:'readwrite'});
      const folder=await dest.getDirectoryHandle(clean('Album_Selected '+(got.title||'')).replace(/ /g,'_').replace(/_$/,'')||'Album_Selected',{create:true});
      $('copy').disabled=true;$('cbar').hidden=false;let done=0,missing=[];const pad=String(got.items.length).length,used=new Set();
      for(const [i,it] of got.items.entries()){
        const h=find(it.name);if(!h){missing.push(it.name);continue}
        const f=await h.getFile(),wanted=($('number').checked?String(i+1).padStart(Math.max(3,pad),'0')+'_':'')+f.name;
        let out=wanted;for(let n=2;used.has(out.toLowerCase());n++)out=wanted.replace(/(\.[^.]*)?$/,` (${n})$1`);
        used.add(out.toLowerCase());
        const w=await (await folder.getFileHandle(out,{create:true})).createWritable();await w.write(f);await w.close();done++;
        $('cstatus').textContent=`Copying ${done} of ${got.items.length}…`;$('cbar').firstElementChild.style.width=((i+1)/got.items.length*100)+'%';
      }
      const note=await (await folder.getFileHandle('Notes.txt',{create:true})).createWritable();await note.write(listText(missing));await note.close();
      $('cstatus').textContent=`Done. ${done} photos copied into "${folder.name}" inside "${dest.name}".`+(missing.length?` ${missing.length} were not found (listed in Notes.txt).`:'');
    }catch(e){$('cstatus').textContent=e.name==='AbortError'?'Cancelled.':'Could not copy: '+e.message}
    $('cbar').hidden=true;$('copy').disabled=false;
  };
  function listText(missing=[]){return (got.title?got.title+'\n':'')+got.items.map((it,i)=>`${i+1}. ${it.name}${it.note?' | '+it.note:''}`).join('\n')+(missing.length?'\n\nNot found:\n'+missing.join('\n'):'')+'\n'}
  $('copylist').onclick=()=>navigator.clipboard.writeText(listText()).then(()=>{$('cstatus').textContent='List copied.'},()=>{$('cstatus').textContent='Could not copy. Use Save the list instead.'});
  $('savelist').onclick=()=>{const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([listText()],{type:'text/plain'}));a.download=(clean(got.title)||'selection')+' list.txt';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),6e4)};
})();
